import { useRef, useState } from 'react';
import Icon from './Icon';
import { validatePdf } from '../../utils/validateCustomer';
import { customerInvitationHeaders } from '../../utils/jwt';
import { customerApiUrl } from '../../utils/customerApiUrl';

export default function PdfUpload({ name, label, file, existingFile, removed, onClearStored, onUndoClear, error, onChange, onError, onValidating, disabled, invitationToken }) {
  const input = useRef(null);
  const version = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [checking, setChecking] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const displayed = file || (!removed && existingFile);

  async function choose(fileList) {
    if (disabled || !fileList?.length) return;
    const selection = ++version.current;
    const selected = fileList[0];
    onChange(null); onError(''); setDownloadError(''); setChecking(true); onValidating(true);
    const message = fileList.length > 1 ? 'Please choose one PDF only.' : await validatePdf(selected);
    if (selection !== version.current) return;
    setChecking(false); onValidating(false);
    if (message) { onError(message); if (input.current) input.current.value = ''; }
    else onChange(selected);
  }
  function resetSelection() {
    version.current += 1;
    onChange(null); onError(''); setDownloadError(''); setChecking(false); onValidating(false);
    if (input.current) input.current.value = '';
  }
  function clear() {
    if (disabled) return;
    const clearStored = !file && existingFile && !removed;
    resetSelection();
    if (clearStored) onClearStored();
  }
  async function download() {
    if (disabled || downloading || !displayed) return;
    setDownloading(true); setDownloadError('');
    try {
      let blob = file;
      if (!blob) {
        const response = await fetch(customerApiUrl(existingFile.downloadUrl), { cache: 'no-store', headers: customerInvitationHeaders(invitationToken) });
        if (!response.ok || !response.headers.get('content-type')?.includes('application/pdf')) {
          const result = await response.json().catch(() => ({}));
          throw new Error(result.error?.message || 'The document could not be downloaded.');
        }
        blob = await response.blob();
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = displayed.name;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (issue) { setDownloadError(issue.message || 'The document could not be downloaded.'); }
    finally { setDownloading(false); }
  }
  return <div>
    <p id={`${name}-label`} className="mb-2 text-[15px] font-semibold text-slate-700">{label}</p>
    <div onDragOver={event => { event.preventDefault(); if (!disabled) setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); choose(event.dataTransfer.files); }} className={`relative rounded-2xl border border-dashed transition focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-offset-2 ${error ? 'border-red-300 bg-red-50/40' : dragging ? 'border-blue-500 bg-blue-50' : displayed ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/40'} ${disabled ? 'opacity-60' : ''}`}>
      <label className={`flex min-h-[158px] flex-col items-center justify-center px-5 py-6 text-center ${disabled ? '' : 'cursor-pointer'}`}>
        <input ref={input} type="file" name={name} id={name} accept=".pdf,application/pdf" disabled={disabled || checking} aria-labelledby={`${name}-label`} aria-describedby={`${name}-hint${error ? ` ${name}-error` : ''}`} aria-invalid={Boolean(error)} className="sr-only" onChange={event => choose(event.target.files)} />
        <span className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl border bg-white ${displayed ? 'border-emerald-100 text-emerald-600' : 'border-slate-200 text-blue-600'}`}><Icon name={displayed ? 'document' : 'upload'} /></span>
        {displayed ? <>
          <span className="max-w-full break-all text-base font-medium text-slate-800">{displayed.name}</span>
          <span className="mt-1 text-sm text-emerald-700">{displayed.size != null && `${(displayed.size / (1024 * 1024)).toFixed(2)} MB · `}{file ? 'Ready to upload' : 'Uploaded'}</span>
          <span className="mt-2 text-sm font-medium text-blue-600">Click to replace PDF</span>
        </> : <>
          <span className="text-base text-slate-600">{checking ? 'Checking your PDF…' : <><span className="font-semibold text-blue-600">Click to upload</span> or drag and drop</>}</span>
        </>}
        <span id={`${name}-hint`} className="mt-2 text-sm text-slate-600">One PDF · Maximum 5 MB</span>
      </label>
      {displayed && <div className="flex justify-center gap-4 border-t border-emerald-100 px-4 py-3">
        <button type="button" onClick={download} disabled={disabled || downloading} className="text-sm font-semibold text-blue-700 disabled:opacity-60">{downloading ? 'Downloading…' : 'Download'}</button>
        <button type="button" onClick={clear} disabled={disabled} className="text-sm font-semibold text-red-600 disabled:opacity-60">Clear</button>
      </div>}
    </div>
    {removed && !file && <p role="status" className="mt-2 text-sm text-amber-700">Document will be removed when you submit. <button type="button" onClick={onUndoClear} disabled={disabled} className="font-semibold underline">Undo</button></p>}
    {error && <div className="mt-2 flex items-start justify-between gap-3"><p id={`${name}-error`} className="text-sm text-red-600">{error}</p><button type="button" disabled={disabled} onClick={resetSelection} className="shrink-0 text-sm font-medium text-slate-600 underline">Clear error</button></div>}
    {downloadError && <p role="alert" className="mt-2 text-sm text-red-600">{downloadError}</p>}
  </div>;
}
