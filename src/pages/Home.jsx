import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import logo1 from '../assets/images/logo/logo1.png';
import logo2 from '../assets/images/logo/logo2.png';
import Field from '../components/onboarding/Field';
import Icon from '../components/onboarding/Icon';
import AlertModal from '../components/onboarding/AlertModal';
import PdfUpload from '../components/onboarding/PdfUpload';
import { countryDb, citiesForCountry, defaultCityForCountry, statesForCountry } from '../constants/locations';
import { licenseAuthorities, licenseAuthorityGroups } from '../constants/data';
import { validateCustomer, validatePdf } from '../utils/validateCustomer';
import { customerFromInvitation, submitCustomer } from '../services/customerSubmission';
import { CUSTOMER_DOCUMENTS, emptyCustomer, emptyCustomerFiles } from '../constants/onboarding';
import { readCustomerInvitation } from '../utils/jwt';
import '../assets/css/onboarding.css';

const sections = [
  { id: 'business', title: 'Business details', subtitle: 'Company & tax information', icon: 'building', fields: ['companyName', 'tradeLicenseNumber', 'licenseAuthority', 'trn', 'tin'] },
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
  const [activeSection, setActiveSection] = useState(sections[0].id);
  const [invitationToken, setInvitationToken] = useState('');
  const [loadStatus, setLoadStatus] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [customer, setCustomer] = useState({ ...emptyCustomer });
  const [licenseAuthorityOther, setLicenseAuthorityOther] = useState(false);
  const [files, setFiles] = useState({ ...emptyCustomerFiles });
  const [removedFiles, setRemovedFiles] = useState({});
  const [errors, setErrors] = useState({});
  const [fileErrors, setFileErrors] = useState({});
  const [validating, setValidating] = useState({});
  const [busy, setBusy] = useState(false);
  const [uploadResetKey, setUploadResetKey] = useState(0);
  const [saveResult, setSaveResult] = useState(null);
  const [modal, setModal] = useState(null);
  const form = useRef(null);
  const successHeading = useRef(null);
  const submitting = useRef(false);
  const loadingCustomer = loadStatus === 'loading';
  const locked = loadStatus !== 'ready';
  const checkingFiles = Object.values(validating).some(Boolean);
  const currentIssues = validateCustomer(customer);
  const complete = sections.slice(0, 3).filter(section => section.fields.every(field => customer[field].trim() && !currentIssues[field]) && (section.id !== 'location' || (!currentIssues.stateCode && !currentIssues.otherCity && !currentIssues.otherState))).length;
  const progress = Math.round(complete / 3 * 100);
  const states = statesForCountry(customer.countryCode);
  const isUae = customer.countryCode === 'AE';
  const showOtherAuthority = licenseAuthorityOther || Boolean(customer.licenseAuthority &&
    (customer.licenseAuthority === 'Other' || !licenseAuthorities.includes(customer.licenseAuthority)));

  useEffect(() => {
    let frame;
    const updateActiveSection = () => {
      frame = undefined;
      const cards = sections.map(section => form.current?.querySelector(`#${section.id}`)).filter(Boolean);
      if (!cards.length) return;
      // Use the same top offset as the section anchor spacing.
      let current = cards[0];
      for (const card of cards) {
        if (card.getBoundingClientRect().top <= 130) current = card;
      }
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = cards[cards.length - 1];
      }
      setActiveSection(current.id);
    };
    const scheduleUpdate = () => {
      if (frame === undefined) frame = requestAnimationFrame(updateActiveSection);
    };
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleUpdate) : null;
    if (form.current) observer?.observe(form.current);
    scheduleUpdate();
    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      observer?.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadStatus('loading');
    setLoadError('');
    readCustomerInvitation(search).then(invitation => {
      if (cancelled) return;
      setCustomer(customerFromInvitation(invitation.payload));
      setInvitationToken(invitation.token);
      setLoadStatus('ready');
    }).catch(error => {
      if (cancelled) return;
      setLoadError(error.message);
      setLoadStatus('error');
      setModal({ title: "Can't read invitation", message: error.message });
    });
    return () => { cancelled = true; };
  }, [search, loadAttempt]);

  useEffect(() => {
    if (!saveResult) return;
    successHeading.current?.focus({ preventScroll: true });
    successHeading.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
  }, [saveResult]);

  function update(event, rawValue = event.target.value, position = event.target.selectionStart) {
    setSaveResult(null);
    const input = event.target;
    const { name } = input;
    let value = rawValue;
    if (isUae && ['trn', 'tin'].includes(name)) {
      const digits = value.replace(/\D/g, '').slice(0, name === 'trn' ? 15 : 10);
      const cursor = Math.min(digits.length, value.slice(0, position ?? value.length).replace(/\D/g, '').length);
      value = digits;
      requestAnimationFrame(() => {
        if (document.activeElement === input) input.setSelectionRange(cursor, cursor);
      });
    }
    setCustomer(previous => {
      const next = { ...previous, [name]: value };
      if (name === 'countryCode') {
        const city = defaultCityForCountry(value);
        const options = statesForCountry(value);
        Object.assign(next, { city, otherCity: '', otherState: '', stateCode: options.length === 1 ? options[0][1] : '' });
      }
      if (name === 'city' && value !== 'Other') {
        next.otherCity = '';
      }
      if (name === 'stateCode' && value !== 'OTH') next.otherState = '';
      return next;
    });
    setErrors(previous => {
      const next = { ...previous };
      delete next[name];
      if (name === 'countryCode') {
        delete next.city; delete next.otherCity; delete next.stateCode; delete next.otherState;
        const issues = validateCustomer({ ...customer, countryCode: value });
        for (const taxField of ['trn', 'tin']) {
          if (customer[taxField].trim() || previous[taxField]) next[taxField] = issues[taxField];
        }
      }
      if (name === 'city') delete next.otherCity;
      if (name === 'stateCode') delete next.otherState;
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

  function chooseLicenseAuthority(event) {
    const value = event.target.value;
    setLicenseAuthorityOther(value === 'Other');
    update({ target: { name: 'licenseAuthority', value: value === 'Other' ? '' : value } });
  }

  const field = (name, label, props = {}) => <Field maxLength={['tradeLicenseNumber', 'trn', 'tin'].includes(name) ? 50 : 255} key={name} name={name} label={label} value={customer[name]} onChange={update} onBlur={blur} error={errors[name]} {...props} />;

  async function handleSubmit(event) {
    event.preventDefault();
    if (saveResult || submitting.current || locked || checkingFiles) return;
    const issues = validateCustomer(customer);
    setErrors(issues);
    if (Object.keys(issues).length) {
      requestAnimationFrame(() => form.current?.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }
    submitting.current = true;
    setBusy(true);
    try {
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
      const result = await submitCustomer(customer, files, removedFiles, { invitationToken });
      setCustomer(previous => ({ ...previous, documents: Object.fromEntries(Object.entries(result.files || {}).map(([name, document]) => [name, document?.name ? document : null])) }));
      setRemovedFiles({});
      setSaveResult(result);
      setFiles({ ...emptyCustomerFiles });
      setErrors({});
      setFileErrors({});
      setValidating({});
      setUploadResetKey(previous => previous + 1);
      setModal(null);
    } catch (error) {
      setErrors(error.fields || {});
      setFileErrors(previous => ({ ...previous, ...error.files }));
      setModal({ title: 'Unable to update registration', message: error.message });
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return <div className="onboarding-page flex min-h-screen flex-col text-slate-800">
    <header className="onboarding-header border-b border-slate-200/80 bg-white/95">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-5 px-5 pb-5 pt-3 min-[800px]:px-10">
          <a href="/" aria-label="Mesoft home" className="shrink-0">
            <img src={logo1} alt="Mesoft" className="w-full object-contain " />
          </a>
          <a href="/" aria-label="Mesoft home" className="shrink-0">
            <img src={logo2} alt="Mesoft" className="w-full object-contain " />
          </a>
      </div>
    </header>

    <main className="mx-auto w-full max-w-[1320px] flex-1 px-5 pb-12 pt-10 min-[800px]:px-10 min-[1100px]:pt-14">


      {loadingCustomer && <p role="status" className="mb-7 text-base text-slate-600">Loading your registration…</p>}
      {loadError && <div role="alert"
                         className="mb-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <p className="text-base text-amber-900">{loadError}</p><button type="button" onClick={() => setLoadAttempt(attempt => attempt + 1)} className="rounded-lg border border-amber-300 bg-white px-4 py-2.5 text-base font-semibold text-amber-900">Try again</button></div>}

      {saveResult ? <section aria-labelledby="submission-success-title" className="mx-auto my-8 max-w-2xl rounded-3xl border border-emerald-100 bg-white px-6 py-12 text-center shadow-sm min-[650px]:px-12 min-[650px]:py-16">
        <span className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600" aria-hidden="true"><Icon name="check" className="h-10 w-10" /></span>
        <h1 ref={successHeading} id="submission-success-title" tabIndex={-1} className="text-2xl font-semibold tracking-tight text-slate-900 outline-none min-[650px]:text-3xl">Registration updated successfully. </h1>
        <p className="mt-4 text-base leading-7 text-slate-600">Thank you. Your business details and documents have been saved.</p>
        <p className="mt-2 text-base leading-7 text-slate-600">You can now close this page.</p>
        {saveResult.warnings?.length > 0 && <div role="status" className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-left text-sm leading-6 text-amber-900">{saveResult.warnings.map((warning, index) => <p key={index}>{typeof warning === 'string' ? warning : warning.message}</p>)}</div>}
      </section> : <div className="grid items-start gap-8 min-[1100px]:grid-cols-[280px_minmax(0,1fr)] min-[1200px]:gap-12">
        <aside className="hidden min-[1100px]:sticky min-[1100px]:top-28 min-[1100px]:block">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
            <div className="flex items-center justify-between"><h2 className="text-base font-semibold text-slate-800">Your progress</h2><span className="text-sm font-semibold text-blue-600">{progress}%</span></div>
            <div role="progressbar" aria-label="Required information completed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="mb-6 mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600 transition-all duration-300" style={{ width: `${progress}%` }} /></div>
            <nav aria-label="Registration sections" className="space-y-1">{sections.map(section => {
              const active = activeSection === section.id;
              return <a key={section.id} href={`#${section.id}`} aria-current={active ? 'location' : undefined} onClick={() => setActiveSection(section.id)} className={`group flex items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-blue-50 ${active ? 'bg-blue-50' : ''}`}><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${active ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-500 group-hover:bg-blue-100 group-hover:text-blue-600'}`}><Icon name={section.icon} className="h-[18px] w-[18px]" /></span><span><span className={`block text-[15px] font-semibold ${active ? 'text-blue-700' : 'text-slate-700'}`}>{section.title}</span><span className="mt-0.5 block text-[13px] text-slate-500">{section.subtitle}</span></span></a>;
            })}</nav>
          </div>
          <div className="mt-5 rounded-2xl bg-[#e9f1fe] p-5 hidden"><span className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-blue-600"><Icon name="document" className="h-[18px] w-[18px]" /></span><h3 className="text-base font-semibold text-slate-800">Before you begin</h3><p className="mt-2 text-sm leading-6 text-slate-600">Keep your trade licence and VAT certificate handy. Upload each document as a PDF, up to 5 MB.</p><span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-blue-700"><Icon name="check" className="h-3.5 w-3.5" />All fields marked * are required</span></div>
        </aside>

        <form ref={form} noValidate onSubmit={handleSubmit} className="min-w-0 space-y-6" aria-label="Customer registration" aria-busy={busy || loadingCustomer}>
          {Object.values(errors).some(Boolean) && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-base text-red-700">Please complete the highlighted fields before submitting.</div>}
          {loadStatus === 'ready' && (
            <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 px-5 py-4 text-[15px] leading-6 text-blue-800">
              <Icon name="info" className="mt-0.5 h-[18px] w-[18px] shrink-0" />
              <div>
                <p>Your details have been prefilled. Please check that everything is up to date.</p>
                <p className="mt-2">Please update your details only if something has changed.</p>
                {customer.customerId && (
                  <p className="mt-1 break-all text-sm text-blue-600 hidden">
                    Customer ID: {customer.customerId}
                  </p>
                )}
              </div>
            </div>
          )}
          <fieldset disabled={locked || busy} className="min-w-0 space-y-6 disabled:opacity-70">
            <section id="business" className="onboarding-card">
              <SectionHeading number="01" title="Business details" description="Your registered company and tax information." />
              <div className="grid gap-x-6 gap-y-6 min-[650px]:grid-cols-2">
                {field('companyName', 'Company name', { required: true, maxLength: 100, className: 'min-[650px]:col-span-2', autoComplete: 'organization', placeholder: 'Enter your registered company name' })}
                {field('peppolId', 'PEPPOL ID', { maxLength: 50, placeholder: 'Enter PEPPOL ID',  })}
                {field('tradeLicenseNumber', 'Trade licence number', { required: true, placeholder: 'Enter licence number' })}
                <Field name="licenseAuthoritySelection" label="Licence issuing authority" required error={showOtherAuthority ? undefined : errors.licenseAuthority} className={showOtherAuthority ? 'min-[650px]:col-start-1' : ''}>{props => <select {...props} value={showOtherAuthority ? 'Other' : customer.licenseAuthority} onChange={chooseLicenseAuthority}>
                  <option value="">Select issuing authority</option>
                  {licenseAuthorityGroups.map(group => <optgroup key={group.label} label={group.label}>{group.options.map(authority => <option key={authority} value={authority}>{authority}</option>)}</optgroup>)}
                  <option value="Other">Other</option>
                </select>}</Field>
                {showOtherAuthority && field('licenseAuthority', 'Other licence issuing authority', { required: true, maxLength: 100, placeholder: 'Enter issuing authority' })}
                {field('trn', 'VAT number (TRN)', { required: true, className: 'min-[650px]:col-start-1', placeholder: isUae ? 'Enter 15-digit TRN' : 'Enter VAT number (TRN)', inputMode: isUae ? 'numeric' : 'text', pattern: isUae ? '[0-9]{15}' : undefined, maxLength: isUae ? 15 : 50 })}
                {field('tin', 'TIN', { required: true, className: 'min-[650px]:col-start-2', placeholder: isUae ? 'Enter 10-digit TIN' : 'Enter TIN', inputMode: isUae ? 'numeric' : 'text', pattern: isUae ? '[0-9]{10}' : undefined, maxLength: isUae ? 10 : 50 })}
              </div>
            </section>
            <section id="contact" className="onboarding-card">
              <SectionHeading number="02" title="Contact information" description="Review and update your business contact details." />
              <div className="grid gap-x-6 gap-y-6 min-[650px]:grid-cols-2">
                {field('contactPersonName', 'Contact person name', { maxLength: 50, autoComplete: 'name', placeholder: 'Full name' })}
                {field('email', 'Email address', { required: true, maxLength: 256, type: 'email', autoComplete: 'email', placeholder: 'name@company.com' })}
                {field('phone1', 'Phone number', { type: 'tel', autoComplete: 'tel', maxLength: 50, placeholder: '+971 50 000 0000' })}
                {field('phone2', 'Alternative phone number', { type: 'tel', maxLength: 50, placeholder: 'Optional' })}
              </div>
            </section>
            <section id="location" className="onboarding-card">
              <SectionHeading number="03" title="Business address" description="The registered address of your company." />
              <div className="grid gap-x-6 gap-y-6 min-[650px]:grid-cols-2">
                <Field name="address" label="Address" required error={errors.address} className="min-[650px]:col-span-2">{props => <textarea {...props} value={customer.address} onChange={update} onBlur={blur} rows={3} maxLength={100} autoComplete="street-address" placeholder="Building, street, area and PO Box" />}</Field>
                <Field name="countryCode" label="Country" required error={errors.countryCode} className="min-[650px]:col-span-2">{props => <select {...props} value={customer.countryCode} onChange={update} onBlur={blur} autoComplete="country"><option value="">Select country</option>{Object.entries(countryDb).map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select>}</Field>
                <Field name="state"  label="State" required error={errors.stateCode}>{props => <select {...props} name="stateCode" value={customer.stateCode} onChange={update} disabled={!states.length} autoComplete="address-level1"><option value="" disabled>Select state</option>{states.map(([name, code]) => <option key={code} value={code}>{name}</option>)}</select>}</Field>
                {!isUae && customer.stateCode === 'OTH' && field('otherState', 'State (Other)', { required: true, maxLength: 100, placeholder: 'Enter your state', autoComplete: 'address-level1' })}
                <Field name="city" label="City" required error={errors.city}>{props => <select {...props} value={customer.city} onChange={update} onBlur={blur} disabled={!customer.countryCode} autoComplete="address-level2"><option value="">Select city</option>{citiesForCountry(customer.countryCode).map(city => <option key={city} value={city}>{city}</option>)}</select>}</Field>
                {customer.city === 'Other' && field('otherCity', 'City (Other)', { required: true, maxLength: 100, placeholder: 'Enter your city', autoComplete: 'address-level2' })}
                {field('stateCode', 'State Code', { readOnly: true, placeholder: 'Set from the selected state', maxLength: 10 })}
              </div>
            </section>
            <section id="documents" className="onboarding-card">
              <SectionHeading number="04" title="Supporting documents" description="Upload clear copies of your business documents, if available." />
              <div className="grid gap-6 min-[650px]:grid-cols-3">{CUSTOMER_DOCUMENTS.map(({ name, label }) => <PdfUpload key={`${name}-${uploadResetKey}`} name={name} label={label} file={files[name]} existingFile={customer.documents?.[name]} invitationToken={invitationToken} removed={removedFiles[name]} onClearStored={() => { setRemovedFiles(previous => ({ ...previous, [name]: true })); setSaveResult(null); }} onUndoClear={() => setRemovedFiles(previous => ({ ...previous, [name]: false }))} error={fileErrors[name]} disabled={locked || busy} onChange={file => { setFiles(previous => ({ ...previous, [name]: file })); if (file) setRemovedFiles(previous => ({ ...previous, [name]: false })); setSaveResult(null); }} onError={message => setFileErrors(previous => ({ ...previous, [name]: message }))} onValidating={value => setValidating(previous => ({ ...previous, [name]: value }))} />)}</div>
              <div className="my-8 h-px bg-slate-100" />
              <h3 className="text-base hidden font-semibold text-slate-800">A few more details <span className="ml-1 text-sm font-normal text-slate-500">(optional)</span></h3>
              <div className="mt-5 gap-x-6 gap-y-6 min-[650px]:grid-cols-2 hidden">
                {field('einvoicingPhase', 'E-invoicing phase', { maxLength: 100, placeholder: 'Enter your e-invoicing phase' })}
                {field('havelockAspName', 'Havelock ASP name', { placeholder: 'Enter ASP name' })}
                <Field name="note" label="Note" className="min-[650px]:col-span-2">{props => <textarea {...props} value={customer.note} onChange={update} rows={3} maxLength={2000} placeholder="Anything else you’d like us to know?" />}</Field>
              </div>
            </section>
            <div className="flex flex-col items-end justify-end gap-5 rounded-2xl border border-slate-200 bg-white p-5 min-[650px]:flex-row min-[650px]:items-center min-[800px]:p-7">
              <button type="submit" disabled={locked || busy || checkingFiles} className="flex w-full shrink-0 items-center justify-center gap-5 rounded-xl bg-blue-600 px-7 py-3.5 text-base font-semibold text-white shadow-[0_4px_12px_0_rgba(37,99,235,0.18)] transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60 min-[650px]:w-auto">{loadingCustomer ? 'Loading registration…' : busy ? 'Submitting…' : checkingFiles ? 'Checking PDF…' : 'Submit'}{busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Icon name="arrow" className="h-[18px] w-[18px]" />}</button>
            </div>
          </fieldset>
        </form>
      </div>}
    </main>
    <footer className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 px-5 pb-6 pt-6 min-[800px]:px-10 text-[13px] text-slate-500"><span>© {new Date().getFullYear()} Al huda Group Of Company UAE.</span><span>UAE E-Invoicing Compliance Update</span></footer>
    <AlertModal modal={modal} onClose={() => setModal(null)} />
  </div>;
}
