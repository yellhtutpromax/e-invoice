import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import logo from '../assets/images/logo/MesoftLogo.png';
import uaeFlag from '../assets/images/uae-flag.png';
import Field from '../components/onboarding/Field';
import Icon from '../components/onboarding/Icon';
import AlertModal from '../components/onboarding/AlertModal';
import PdfUpload from '../components/onboarding/PdfUpload';
import { countryOptions, countryFlag, cityByCountryCode, stateCodeByCityName } from '../constants/locations';
import { readInvitation, invitationStillActive } from '../utils/invitation';
import { validateCustomer, validatePdf } from '../utils/validateCustomer';
import { authorizePublicFolder, submitCustomer, supportsLocalSave } from '../services/customerSubmission';
import { loadPublicFolder } from '../services/publicFolderAccess';
import { emptyCustomer } from '../constants/onboarding';
import '../assets/css/onboarding.css';

const sections = [
  { id: 'business', title: 'Business details', subtitle: 'Company & tax information', icon: 'building', fields: ['companyName', 'tradeLicenseNumber', 'licenseAuthority', 'trn', 'tin', 'peppolId'] },
  { id: 'contact', title: 'Contact information', subtitle: 'How we can reach you', icon: 'user', fields: ['email'] },
  { id: 'location', title: 'Business address', subtitle: 'Where your business is based', icon: 'pin', fields: ['address', 'countryCode', 'city'] },
  { id: 'documents', title: 'Supporting documents', subtitle: 'Documents & additional details', icon: 'document', fields: [] },
];

function SectionHeading({ number, title, description }) {
  return <div className="mb-7 flex items-start gap-3.5 border-b border-slate-100 pb-6"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-bold text-blue-600">{number}</span><div><h2 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h2><p className="mt-1 text-[15px] leading-5 text-slate-600">{description}</p></div></div>;
}

export default function Home() {
  const location = useLocation();
  return <OnboardingForm key={location.search} search={location.search} />;
}

function OnboardingForm({ search }) {
  const [invitation, setInvitation] = useState({ status: 'loading', token: '', matchEmail: '', customer: { ...emptyCustomer } });
  const [customer, setCustomer] = useState({ ...emptyCustomer });
  const [files, setFiles] = useState({ tradeLicense: null, vatCertificate: null });
  const [errors, setErrors] = useState({});
  const [fileErrors, setFileErrors] = useState({});
  const [validating, setValidating] = useState({});
  const [busy, setBusy] = useState(false);
  const [uploadResetKey, setUploadResetKey] = useState(0);
  const [folder, setFolder] = useState(null);
  const [choosingFolder, setChoosingFolder] = useState(false);
  const [restoringFolder, setRestoringFolder] = useState(true);
  const [saveResult, setSaveResult] = useState(null);
  const [modal, setModal] = useState(null);
  const form = useRef(null);
  const submitting = useRef(false);
  const invalid = invitation.status === 'invalid';
  const loadingInvitation = invitation.status === 'loading';
  const locked = invalid || loadingInvitation;
  const invited = invitation.status === 'invited';
  const checkingFiles = Object.values(validating).some(Boolean);
  const currentIssues = validateCustomer(customer);
  const complete = sections.slice(0, 3).filter(section => section.fields.every(field => customer[field].trim() && !currentIssues[field]) && (section.id !== 'location' || !currentIssues.otherCity)).length;
  const progress = Math.round(complete / 3 * 100);

  useEffect(() => {
    let active = true;
    readInvitation(search).then(result => {
      if (!active) return;
      setInvitation(result);
      setCustomer(result.customer);
      if (result.status === 'invalid') setModal({ title: "Can't decrypt invitation", message: `${result.error} Please use a valid invitation link, or start a new registration.` });
    });
    return () => { active = false; };
  }, [search]);

  useEffect(() => {
    let active = true;
    loadPublicFolder().then(remembered => {
      if (active) { setFolder(previous => previous || remembered); setRestoringFolder(false); }
    });
    return () => { active = false; };
  }, []);

  function update(event) {
    setSaveResult(null);
    const { name, value } = event.target;
    setCustomer(previous => {
      const next = { ...previous, [name]: value };
      if (name === 'countryCode') Object.assign(next, { city: '', otherCity: '', stateCode: '' });
      if (name === 'city') {
        next.otherCity = '';
        next.stateCode = value === 'Other' ? 'OTH' : next.countryCode === 'AE' ? stateCodeByCityName[value] || '' : '';
      }
      return next;
    });
    setErrors(previous => {
      const next = { ...previous };
      delete next[name];
      if (name === 'countryCode') { delete next.city; delete next.otherCity; delete next.stateCode; }
      if (name === 'city') { delete next.otherCity; delete next.stateCode; }
      return next;
    });
  }

  function blur(event) {
    const { name, value } = event.target;
    const trimmed = value.trim();
    setCustomer(previous => ({ ...previous, [name]: trimmed }));
    const message = validateCustomer({ ...customer, [name]: trimmed })[name];
    setErrors(previous => ({ ...previous, [name]: message }));
  }

  const field = (name, label, props = {}) => <Field key={name} name={name} label={label} value={customer[name]} onChange={update} onBlur={blur} error={errors[name]} {...props} />;

  function startNew() {
    const url = new URL(window.location.href);
    ['jwt', 'token', ''].forEach(key => url.searchParams.delete(key));
    window.location.replace(url.toString());
  }

  async function chooseFolder() {
    if (choosingFolder || busy || locked) return;
    setChoosingFolder(true);
    try {
      setFolder(await authorizePublicFolder(folder));
    } catch (error) {
      if (error.name !== 'AbortError') setModal({ title: 'Unable to select folder', message: error.message });
    } finally {
      setChoosingFolder(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting.current || locked || checkingFiles || choosingFolder || restoringFolder) return;
    if (invited && !invitationStillActive(invitation.token)) {
      setModal({ title: 'Your invitation has expired', message: 'Please request a new link from the sender. Your information has not been submitted.' });
      return;
    }
    const issues = validateCustomer(customer);
    setErrors(issues);
    if (Object.keys(issues).length) {
      requestAnimationFrame(() => form.current?.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }
    submitting.current = true;
    setBusy(true);
    try {
      // Ask for browser access directly from this click, before reading files.
      const publicFolder = await authorizePublicFolder(folder);
      setFolder(publicFolder);
      const uploadIssues = {};
      for (const [name, file] of Object.entries(files)) {
        const message = await validatePdf(file);
        if (message) uploadIssues[name] = message;
      }
      setFileErrors(previous => ({ ...previous, ...uploadIssues }));
      if (Object.keys(uploadIssues).length || Object.values(fileErrors).some(Boolean)) {
        setModal({ title: 'Please check your documents', message: 'Remove or replace the highlighted files. Each document must be a single PDF of 5 MB or smaller.' });
        return;
      }
      const result = await submitCustomer(customer, files, invitation, publicFolder);
      setSaveResult(result);
      setCustomer({ ...emptyCustomer });
      setFiles({ tradeLicense: null, vatCertificate: null });
      setErrors({});
      setFileErrors({});
      setValidating({});
      setUploadResetKey(previous => previous + 1);
      setInvitation({ status: 'new', token: '', matchEmail: '', customer: { ...emptyCustomer } });
      setModal({ kind: 'success', title: 'Registration saved successfully', message: 'Your information and selected PDFs have been saved. The form has been cleared and is ready for a new registration.', button: 'Done' });
    } catch (error) {
      if (error.name !== 'AbortError') setModal({ title: 'Unable to save', message: error.message });
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return <div className="onboarding-page min-h-screen text-slate-800">
    <header className="onboarding-header border-b border-slate-200/80 bg-white/95">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-5 px-5 py-5 min-[800px]:px-10">
        <a href="/" aria-label="Mesoft home" className="shrink-0"><img src={logo} alt="Mesoft" className="h-9 w-auto object-contain min-[600px]:h-10" /></a>
        <span className="hidden h-7 w-px bg-slate-200 min-[600px]:block" />
        <span className="hidden flex-1 text-base font-medium text-slate-600 min-[600px]:block">E-invoicing onboarding</span>
        <span className="flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50/70 px-3.5 py-2 text-[13px] font-medium text-blue-700"><span className="h-1.5 w-1.5 rounded-full bg-blue-500" />Customer portal</span>
      </div>
    </header>

    <main className="mx-auto max-w-[1320px] px-5 pb-12 pt-10 min-[800px]:px-10 min-[1100px]:pt-14">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
        <div><div className="mb-3 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.18em] text-blue-600"><span className="h-px w-6 bg-blue-500" />A simpler start to e-invoicing</div>
          <h1 className="max-w-[700px] text-[32px] font-semibold leading-[1.2] tracking-[-0.035em] text-slate-900 min-[800px]:text-[42px]">Let’s get your business<br className="hidden min-[600px]:block" /> ready for e-invoicing<span className="text-blue-600">.</span></h1>
          <p className="mt-4 max-w-[620px] text-base leading-6 text-slate-600">{invited ? 'We’ve filled in your details from your invitation. Review and complete your business profile below.' : 'Tell us a little about your business. Complete your profile and share your supporting documents.'}</p>
        </div>
        <span role="status" className="mb-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">{loadingInvitation ? 'Reading invitation…' : invited ? 'Invited customer' : invalid ? 'Invalid invitation' : 'New registration'}</span>
      </div>

      {invalid && <div role="alert" className="mb-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5"><div className="flex items-start gap-3"><Icon name="info" className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" /><div><p className="text-base font-semibold text-amber-900">We couldn’t read your invitation</p><p className="mt-1 text-base text-amber-800">Please request a valid link from the sender, or start a new registration.</p></div></div><button type="button" onClick={startNew} className="rounded-lg border border-amber-300 bg-white px-4 py-2.5 text-base font-semibold text-amber-900 hover:bg-amber-100">Start a new registration</button></div>}

      {saveResult && <div role="status" className="mb-7 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-800">
        <Icon name="check" className="mt-0.5 h-6 w-6 shrink-0" />
        <div><p className="text-base font-semibold">Registration saved successfully</p><p className="mt-1 text-base leading-6">Your record was {saveResult.action}. The form has been cleared.</p></div>
      </div>}
      <div className="grid items-start gap-8 min-[1100px]:grid-cols-[280px_minmax(0,1fr)] min-[1200px]:gap-12">
        <aside className="hidden min-[1100px]:sticky min-[1100px]:top-28 min-[1100px]:block">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
            <div className="flex items-center justify-between"><h2 className="text-base font-semibold text-slate-800">Your registration</h2><span className="text-sm font-semibold text-blue-600">{progress}%</span></div>
            <div role="progressbar" aria-label="Required information completed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="mb-6 mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600 transition-all duration-300" style={{ width: `${progress}%` }} /></div>
            <nav aria-label="Registration sections" className="space-y-1">{sections.map((section, index) => <a key={section.id} href={`#${section.id}`} className="group flex items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-blue-50"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${index === 0 ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-500 group-hover:bg-blue-100 group-hover:text-blue-600'}`}><Icon name={section.icon} className="h-[18px] w-[18px]" /></span><span><span className="block text-[15px] font-semibold text-slate-700">{section.title}</span><span className="mt-0.5 block text-[13px] text-slate-500">{section.subtitle}</span></span></a>)}</nav>
          </div>
          <div className="mt-5 rounded-2xl bg-[#e9f1fe] p-5"><span className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-blue-600"><Icon name="document" className="h-[18px] w-[18px]" /></span><h3 className="text-base font-semibold text-slate-800">Before you begin</h3><p className="mt-2 text-sm leading-6 text-slate-600">Keep your trade licence and VAT certificate handy. Upload each document as a PDF, up to 5 MB.</p><span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-blue-700"><Icon name="check" className="h-3.5 w-3.5" />All fields marked * are required</span></div>
        </aside>

        <form ref={form} noValidate onSubmit={handleSubmit} className="min-w-0 space-y-6" aria-label="Customer registration" aria-busy={busy}>
          <section aria-labelledby="local-save-title" className="rounded-2xl border border-blue-100 bg-white p-5 min-[800px]:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3"><Icon name="document" className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" /><div>
                <h2 id="local-save-title" className="text-base font-semibold text-slate-800">Save to your computer</h2>
                <p className="mt-1 max-w-md text-sm leading-6 text-slate-600">Saves directly to your public/reports folder after browser access is allowed. Folder access is remembered for future visits.</p>
              </div></div>
              <button type="button" disabled={locked || busy || choosingFolder || restoringFolder || !supportsLocalSave()} onClick={chooseFolder} className="shrink-0 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60">{restoringFolder ? 'Restoring access…' : choosingFolder ? 'Requesting access…' : 'Allow folder access'}</button>
            </div>
            {folder && <p role="status" className="mt-4 flex items-center gap-2 text-sm text-emerald-700"><Icon name="check" className="h-4 w-4" />Remembered: {folder.name}/reports/Customers_E_Invoice.xlsx</p>}
            {!supportsLocalSave() && <p role="alert" className="mt-4 text-sm leading-6 text-amber-700">Use desktop Chrome or Edge on HTTPS or localhost to select and save to a local folder.</p>}
          </section>
          {Object.values(errors).some(Boolean) && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-base text-red-700">Please complete the highlighted fields before submitting.</div>}
          {invited && <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 px-5 py-4 text-[15px] leading-6 text-blue-800"><Icon name="info" className="mt-0.5 h-[18px] w-[18px] shrink-0" /><p>Your details have been prefilled. Please check that everything is up to date.{customer.customerId && <span className="mt-1 block break-all text-sm text-blue-600">Customer ID: {customer.customerId}</span>}</p></div>}
          <fieldset disabled={locked || busy || choosingFolder} className="min-w-0 space-y-6 disabled:opacity-70">
            <section id="business" className="onboarding-card">
              <SectionHeading number="01" title="Business details" description="Your registered company and tax information." />
              <div className="grid gap-x-6 gap-y-6 min-[650px]:grid-cols-2">
                {field('companyName', 'Company name', { required: true, className: 'min-[650px]:col-span-2', autoComplete: 'organization', placeholder: 'Enter your registered company name' })}
                {field('tradeLicenseNumber', 'Trade licence number', { required: true, placeholder: 'Enter licence number' })}
                {field('licenseAuthority', 'Licence issuing authority', { required: true, placeholder: 'Enter issuing authority' })}
                {field('trn', 'VAT number (TRN)', { required: true, placeholder: 'Enter your TRN' })}
                {field('tin', 'TIN', { required: true, placeholder: 'Enter tax identification number' })}
                {field('peppolId', 'PEPPOL ID', { required: true, className: 'min-[650px]:col-span-2', placeholder: '0989-2876534256', pattern: '\\d{4}-\\d{10}', maxLength: 15, hint: '4 digits, a dash, then 10 digits. For example: 0989-2876534256.' })}
              </div>
            </section>
            <section id="contact" className="onboarding-card">
              <SectionHeading number="02" title="Contact information" description="The contact details associated with your business." />
              <div className="grid gap-x-6 gap-y-6 min-[650px]:grid-cols-2">
                {field('contactPersonName', 'Contact person name', { autoComplete: 'name', placeholder: 'Full name' })}
                {field('email', 'Email address', { type: 'email', required: true, readOnly: invited, autoComplete: 'email', placeholder: 'name@company.com', hint: invited ? 'This invitation is linked to this email address.' : 'Use your business email address.' })}
                {field('phone1', 'Phone number', { type: 'tel', autoComplete: 'tel', maxLength: 40, placeholder: '+971 50 000 0000' })}
                {field('phone2', 'Alternative phone number', { type: 'tel', maxLength: 40, placeholder: 'Optional' })}
              </div>
            </section>
            <section id="location" className="onboarding-card">
              <SectionHeading number="03" title="Business address" description="The registered address of your company." />
              <div className="grid gap-x-6 gap-y-6 min-[650px]:grid-cols-2">
                <Field name="address" label="Address" required error={errors.address} className="min-[650px]:col-span-2">{props => <textarea {...props} value={customer.address} onChange={update} onBlur={blur} rows={3} maxLength={2000} autoComplete="street-address" placeholder="Building, street, area and PO Box" />}</Field>
                <Field name="countryCode" label="Country" required error={errors.countryCode}>{props => <div className="relative">{customer.countryCode === 'AE' && <img src={uaeFlag} alt="" className="pointer-events-none absolute left-3.5 top-[17px] h-3.5 w-5 rounded-sm object-cover" />}<select {...props} value={customer.countryCode} onChange={update} autoComplete="country" style={customer.countryCode === 'AE' ? { paddingLeft: '2.7rem' } : undefined}><option value="">Select country</option>{countryOptions.map(([code, label]) => <option key={code} value={code}>{code === 'AE' && customer.countryCode === 'AE' ? '' : `${countryFlag(code)} `}{label}</option>)}</select></div>}</Field>
                <Field name="city" label="City / Emirate" required error={errors.city}>{props => <select {...props} value={customer.city} onChange={update} disabled={!customer.countryCode} autoComplete="address-level2"><option value="">Select city / emirate</option>{(cityByCountryCode[customer.countryCode] || []).map(city => <option key={city} value={city}>{city}</option>)}</select>}</Field>
                {customer.city === 'Other' && field('otherCity', 'Your city', { required: true, placeholder: 'Enter city name' })}
                {customer.city && field('stateCode', 'State code', { readOnly: customer.countryCode === 'AE' || customer.city === 'Other', placeholder: 'Enter state code, if applicable', hint: customer.city === 'Other' ? 'Other locations use the state code OTH.' : customer.countryCode === 'AE' ? 'Filled automatically from your selected emirate.' : 'Enter the state code used for your business, if applicable.', maxLength: 20 })}
              </div>
            </section>
            <section id="documents" className="onboarding-card">
              <SectionHeading number="04" title="Supporting documents" description="Upload clear copies of your business documents, if available." />
              <div className="grid gap-6 min-[650px]:grid-cols-2">{[['tradeLicense', 'Trade licence'], ['vatCertificate', 'VAT certificate']].map(([name, label]) => <PdfUpload key={`${name}-${uploadResetKey}`} name={name} label={label} file={files[name]} error={fileErrors[name]} disabled={locked || busy} onChange={file => setFiles(previous => ({ ...previous, [name]: file }))} onError={message => setFileErrors(previous => ({ ...previous, [name]: message }))} onValidating={value => setValidating(previous => ({ ...previous, [name]: value }))} />)}</div>
              <div className="my-8 h-px bg-slate-100" />
              <h3 className="text-base font-semibold text-slate-800">A few more details <span className="ml-1 text-sm font-normal text-slate-500">(optional)</span></h3>
              <div className="mt-5 grid gap-x-6 gap-y-6 min-[650px]:grid-cols-2">
                {field('einvoicingPhase', 'E-invoicing phase', { placeholder: 'Enter your e-invoicing phase' })}
                {field('havelockAspName', 'Havelock ASP name', { placeholder: 'Enter ASP name' })}
                <Field name="note" label="Note" className="min-[650px]:col-span-2">{props => <textarea {...props} value={customer.note} onChange={update} rows={3} maxLength={4000} placeholder="Anything else you’d like us to know?" />}</Field>
              </div>
            </section>
            <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-5 min-[650px]:flex-row min-[650px]:items-center min-[800px]:p-7">
              <div className="flex items-start gap-2.5"><Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 hidden" /><p className="max-w-[340px] text-sm leading-6 text-slate-600">Your report will be saved to public/reports. Your browser may ask for folder access.<br /><span className="text-slate-500">Fields marked <span className="text-blue-600">*</span> are required.</span></p></div>
              <button type="submit" disabled={locked || busy || checkingFiles || choosingFolder || restoringFolder || !supportsLocalSave()} className="flex w-full shrink-0 items-center justify-center gap-5 rounded-xl bg-blue-600 px-7 py-3.5 text-base font-semibold text-white shadow-[0_4px_12px_0_rgba(37,99,235,0.18)] transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60 min-[650px]:w-auto">{loadingInvitation ? 'Reading invitation…' : busy ? 'Saving…' : checkingFiles ? 'Checking PDF…' : 'Submit registration'}{busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Icon name="arrow" className="h-[18px] w-[18px]" />}</button>
            </div>
          </fieldset>
        </form>
      </div>
      <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-6 text-[13px] text-slate-500"><span>© {new Date().getFullYear()} Mesoft Business Solutions LLC</span><span>E-invoicing customer onboarding</span></footer>
    </main>
    <AlertModal modal={modal} onClose={() => setModal(null)} />
  </div>;
}
