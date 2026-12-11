export default function Field({ name, label, required, error, hint, children, className = '', ...props }) {
  const describedBy = [error && `${name}-error`, hint && `${name}-hint`].filter(Boolean).join(' ') || undefined;
  const shared = { id: name, name, required, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy, className: `onboarding-input ${error ? 'onboarding-input-error' : ''}`, ...props };
  return <div className={className}>
    <label htmlFor={name} className="mb-2 block text-[15px] font-semibold text-slate-700">{label}{required && <span className="ml-1 text-blue-600" aria-hidden="true">*</span>}</label>
    {children ? children(shared) : <input type="text" maxLength={250} {...shared} />}
    {hint && <p id={`${name}-hint`} className="mt-2 text-sm leading-relaxed text-slate-600">{hint}</p>}
    {error && <p id={`${name}-error`} className="mt-2 text-sm text-red-600">{error}</p>}
  </div>;
}
