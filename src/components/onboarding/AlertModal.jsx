import { useEffect, useRef } from 'react';
import Icon from './Icon';
export default function AlertModal({ modal, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (modal && !dialog.open) dialog.showModal();
    if (!modal && dialog.open) dialog.close();
  }, [modal]);
  return <dialog ref={ref} aria-labelledby="alert-title" aria-describedby="alert-message" onCancel={event => { event.preventDefault(); onClose(); }} className="onboarding-dialog rounded-3xl bg-white p-0 shadow-2xl">
    {modal && <div className="p-7 min-[500px]:p-9">
      <div className={`mb-6 flex h-14 w-14 items-center justify-center rounded-2xl ${modal.kind === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}><Icon name={modal.kind === 'success' ? 'check' : 'info'} className="h-7 w-7" /></div>
      <h2 id="alert-title" className="text-2xl font-semibold tracking-tight text-slate-900">{modal.title}</h2>
      <p id="alert-message" className="mt-3 text-base leading-7 text-slate-600">{modal.message}</p>
      <button type="button" autoFocus onClick={onClose} className="mt-7 w-full rounded-xl bg-blue-600 px-5 py-3.5 text-base font-semibold text-white transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">{modal.button || 'Got it'}</button>
    </div>}
  </dialog>;
}
