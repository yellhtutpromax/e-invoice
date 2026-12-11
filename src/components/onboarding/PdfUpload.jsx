import { useRef, useState } from 'react';
import Icon from './Icon';
import { validatePdf } from '../../utils/validateCustomer';
export default function PdfUpload({ name, label, file, error, onChange, onError, onValidating, disabled }) {
  const input = useRef(null);
  const version = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [checking, setChecking] = useState(false);
  async function choose(fileList) {
    if (disabled || !fileList?.length) return;
    const selection = ++version.current;
    const selected = fileList[0];
    onChange(null); onError(''); setChecking(true); onValidating(true);
    const message = fileList.length > 1 ? 'Please choose one PDF only.' : await validatePdf(selected);
    if (selection !== version.current) return;
    setChecking(false); onValidating(false);
    if (message) { onError(message); if (input.current) input.current.value = ''; }
    else onChange(selected);
  }
  function remove() {
    version.current += 1;
    onChange(null); onError(''); setChecking(false); onValidating(false);
    if (input.current) input.current.value = '';
  }
  return <div>
    <p id={`${name}-label`} className="mb-2 text-[15px] font-semibold text-slate-700">{label}</p>
    <div onDragOver={event => { event.preventDefault(); if (!disabled) setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); choose(event.dataTransfer.files); }} className={`relative rounded-2xl border border-dashed transition focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-offset-2 ${error ? 'border-red-300 bg-red-50/40' : dragging ? 'border-blue-500 bg-blue-50' : file ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/40'} ${disabled ? 'opacity-60' : ''}`}>
      <label className={`flex min-h-[158px] flex-col items-center justify-center px-5 py-6 text-center ${disabled ? '' : 'cursor-pointer'}`}>
        <input ref={input} type="file" name={name} id={name} accept=".pdf,application/pdf" disabled={disabled || checking} aria-labelledby={`${name}-label`} aria-describedby={`${name}-hint${error ? ` ${name}-error` : ''}`} aria-invalid={Boolean(error)} className="sr-only" onChange={event => choose(event.target.files)} />
        <span className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl border bg-white ${file ? 'border-emerald-100 text-emerald-600' : 'border-slate-200 text-blue-600'}`}><Icon name={file ? 'document' : 'upload'} /></span>
        {file ? <><span className="max-w-full break-all px-4 text-base font-medium text-slate-800">{file.name}</span><span className="mt-1 text-sm text-emerald-700">{(file.size / (1024 * 1024)).toFixed(2)} MB · Ready to upload</span></> : <><span className="text-base text-slate-600">{checking ? 'Checking your PDF…' : <><span className="font-semibold text-blue-600">Click to upload</span> or drag and drop</>}</span><span id={`${name}-hint`} className="mt-2 text-sm text-slate-600">One PDF · Maximum 5 MB</span></>}
      </label>
      {file && <button type="button" onClick={remove} disabled={disabled} aria-label={`Remove ${label}`} className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"><Icon name="close" className="h-4 w-4" /></button>}
    </div>
    {file && <span id={`${name}-hint`} className="sr-only">One PDF, maximum 5 MB.</span>}
    {error && <div className="mt-2 flex items-start justify-between gap-3"><p id={`${name}-error`} className="text-sm text-red-600">{error}</p>{!file && <button type="button" disabled={disabled} onClick={remove} className="shrink-0 text-sm font-medium text-slate-600 underline hover:text-slate-800">Clear</button>}</div>}
  </div>;
}
