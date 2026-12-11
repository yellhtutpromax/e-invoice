import { customerPdfName, prepareCustomerWorkbook, validateCustomerWorkbook, REPORT_NAME } from '../utils/customerWorkbook';
import { validateCustomer, validatePdf } from '../utils/validateCustomer';
import { invitationStillActive } from '../utils/invitation';
import { rememberPublicFolder } from './publicFolderAccess';

export function supportsLocalSave() {
  return window.isSecureContext && typeof window.showDirectoryPicker === 'function';
}

export async function selectPublicFolder() {
  if (!supportsLocalSave()) throw new Error('Local folder saving requires desktop Chrome or Edge on HTTPS or localhost. Please open this page in a supported browser.');
  // Invoke directly from the folder button, while user activation is available.
  const folder = await window.showDirectoryPicker({ id: 'customer-public-folder', mode: 'readwrite' });
  if (folder.name.toLowerCase() !== 'public') throw new Error('Please select the public folder inside your project. Reports will be saved inside that folder.');
  await rememberPublicFolder(folder);
  return folder;
}

export async function authorizePublicFolder(folder) {
  if (!folder) return selectPublicFolder();
  // Reuse an existing grant without calling either permission UI or a picker.
  if (await folder.queryPermission({ mode: 'readwrite' }) === 'granted') return folder;
  // Only renew a missing grant, directly from the submit click.
  if (await folder.requestPermission({ mode: 'readwrite' }) !== 'granted') {
    throw new Error('Allow read/write access to the saved public folder in your browser to save the report.');
  }
  return folder;
}

async function readFile(directory, name) {
  try {
    const handle = await directory.getFileHandle(name);
    const file = await handle.getFile();
    return { handle, original: await file.arrayBuffer() };
  } catch (error) {
    if (error.name === 'NotFoundError') return { handle: null, original: null };
    throw error;
  }
}

function sameBytes(first, second) {
  if (first.byteLength !== second.byteLength) return false;
  const a = new Uint8Array(first);
  const b = new Uint8Array(second);
  return a.every((value, index) => value === b[index]);
}

async function assertUnchanged(target) {
  const current = await readFile(target.directory, target.name);
  // Creating a missing file handle produces an empty placeholder.
  const unchanged = target.original === null
    ? current.original === null || (target.created && current.original.byteLength === 0)
    : current.original !== null && sameBytes(target.original, current.original);
  if (!unchanged) {
    target.externalChange = true;
    throw new Error('A report or PDF changed while saving. No update was completed. Close other copies and try again.');
  }
}

async function stageFile(target) {
  target.handle = target.handle || await target.directory.getFileHandle(target.name, { create: true });
  target.created = target.original === null;
  target.stream = await target.handle.createWritable();
  await target.stream.write(target.contents);
}

async function restoreFiles(targets) {
  await Promise.allSettled(targets.filter(target => target.stream && !target.closed).map(target => target.stream.abort()));
  let restored = true;
  for (const target of [...targets].reverse()) {
    try {
      if (target.externalChange) continue;
      if (target.attemptedClose && target.original !== null) {
        const stream = await target.handle.createWritable();
        try { await stream.write(target.original); await stream.close(); }
        catch (error) { await stream.abort().catch(() => {}); throw error; }
      } else if (target.created) {
        await target.directory.removeEntry(target.name);
      }
    } catch {
      restored = false;
    }
  }
  return restored;
}

async function saveToFolder(folder, customer, files, invitation) {
  if (await folder.queryPermission({ mode: 'readwrite' }) !== 'granted') throw new Error('Folder access is no longer available. Choose your public folder again to allow saving.');
  if (invitation.status === 'invalid') throw new Error('Please use a valid invitation or start a new registration.');
  if (invitation.status === 'invited' && !invitationStillActive(invitation.token)) throw new Error('Your invitation has expired. Please request a new link.');
  if (Object.keys(validateCustomer(customer)).length) throw new Error('Please complete all required customer fields.');
  for (const file of Object.values(files)) {
    const issue = await validatePdf(file);
    if (issue) throw new Error(issue);
  }

  const reports = await folder.getDirectoryHandle('reports', { create: true });
  const originalReport = await readFile(reports, REPORT_NAME);
  const plan = prepareCustomerWorkbook(originalReport.original, customer, invitation);
  const paths = {};
  const targets = [];
  if (files.tradeLicense || files.vatCertificate) {
    const filename = customerPdfName(plan.customerId, plan.email);
    const directory = await reports.getDirectoryHandle('files', { create: true });
    for (const [key, subfolder] of [['tradeLicense', 'trade_licence'], ['vatCertificate', 'vat_certificate']]) {
      if (!files[key]) continue;
      const fileDirectory = await directory.getDirectoryHandle(subfolder, { create: true });
      const existing = await readFile(fileDirectory, filename);
      targets.push({ ...existing, directory: fileDirectory, name: filename, contents: files[key] });
      paths[key] = `reports/files/${subfolder}/${filename}`;
    }
  }
  targets.push({ ...originalReport, directory: reports, name: REPORT_NAME, contents: plan.finish(paths) });

  // Create each target only when it is ready to commit. In particular, do not
  // leave an empty workbook placeholder while the PDFs are still being saved.
  try {
    for (const target of targets) await assertUnchanged(target);
    for (const target of targets) {
      await assertUnchanged(target);
      await stageFile(target);
      await assertUnchanged(target);
      target.attemptedClose = true;
      await target.stream.close();
      target.closed = true;
      const saved = await readFile(target.directory, target.name);
      const expected = target.contents instanceof Blob ? await target.contents.arrayBuffer() : target.contents;
      if (!saved.original || !sameBytes(expected, saved.original)) throw new Error('The saved file did not pass its read-back check. Please try saving again.');
      if (target.name === REPORT_NAME) validateCustomerWorkbook(saved.original);
    }
  } catch (error) {
    const restored = await restoreFiles(targets);
    if (!restored) throw new Error('Saving failed and some files could not be restored. Check the selected reports folder before trying again.');
    if (error.name === 'Error') throw error;
    throw new Error('The files could not be saved. Close the workbook in Excel, check folder access, and try again. Your previous files were retained.');
  }
  return { action: plan.action, reportPath: `public/reports/${REPORT_NAME}`, files: paths };
}

export async function submitCustomer(customer, files, invitation, folder) {
  if (!folder) throw new Error('Choose your local public folder before saving.');
  if (!supportsLocalSave()) throw new Error('Please use desktop Chrome or Edge on HTTPS or localhost to save locally.');
  // Serialize read/modify/write across tabs from this origin.
  if (navigator.locks) return navigator.locks.request('mesoft-customer-excel', () => saveToFolder(folder, customer, files, invitation));
  return saveToFolder(folder, customer, files, invitation);
}
