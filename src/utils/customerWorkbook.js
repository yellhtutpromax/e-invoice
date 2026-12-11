import { read, utils, write } from 'xlsx';
import { excelColumns, toExcelRow } from '../constants/onboarding';

export const REPORT_NAME = 'Customers_E_Invoice.xlsx';
const DETAIL_SHEET = 'Customer Details';
const detailColumns = [
  'Customer ID', 'Email', 'E-invoicing phase', 'Havelock ASP name', 'Note',
  'Trade Licence File', 'VAT Certificate File',
];

const text = value => String(value ?? '').trim();
const identity = value => text(value).toLowerCase();

function cellValue(sheet, row, column) {
  return text(sheet[utils.encode_cell({ r: row, c: column })]?.v);
}

function hasHeaders(sheet, columns) {
  return columns.every((label, column) => cellValue(sheet, 0, column) === label);
}

function populatedRows(sheet) {
  const rows = new Set();
  Object.keys(sheet).forEach(address => {
    if (address.startsWith('!')) return;
    const cell = sheet[address];
    if (cell && (cell.f || text(cell.v))) rows.add(utils.decode_cell(address).r);
  });
  return [...rows].sort((a, b) => a - b);
}

function setTextRow(sheet, row, values) {
  values.forEach((value, column) => {
    const address = utils.encode_cell({ r: row, c: column });
    const cell = { ...sheet[address], t: 's', v: text(value), z: '@' };
    // All customer inputs are literal text, including strings beginning with =.
    ['f', 'F', 'w', 'h', 'r'].forEach(key => delete cell[key]);
    sheet[address] = cell;
  });
  const range = sheet['!ref'] ? utils.decode_range(sheet['!ref']) : { s: { r: 0, c: 0 }, e: { r: 0, c: 0 } };
  range.s.r = 0; range.s.c = 0;
  range.e.r = Math.max(range.e.r, row);
  range.e.c = Math.max(range.e.c, values.length - 1);
  sheet['!ref'] = utils.encode_range(range);
}

function newSheet(columns) {
  const sheet = {};
  setTextRow(sheet, 0, columns);
  sheet['!cols'] = columns.map(label => ({ wch: label.includes('File') || label === 'Address' || label === 'Note' ? 55 : Math.max(22, label.length + 4) }));
  sheet['!rows'] = [{ hpt: 24 }];
  return sheet;
}

function newWorkbook() {
  const workbook = utils.book_new();
  utils.book_append_sheet(workbook, newSheet(excelColumns), 'Customers');
  utils.book_append_sheet(workbook, newSheet(detailColumns), DETAIL_SHEET);
  return workbook;
}

export function validateCustomerWorkbook(contents) {
  const bytes = new Uint8Array(contents);
  if (bytes.length < 4 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new Error('The report is empty or is not a valid XLSX file.');
  const workbook = read(bytes, { type: 'array' });
  const hasCustomers = workbook.SheetNames.some(name => hasHeaders(workbook.Sheets[name], excelColumns));
  if (!hasCustomers || !workbook.Sheets[DETAIL_SHEET] || !hasHeaders(workbook.Sheets[DETAIL_SHEET], detailColumns)) {
    throw new Error('The report did not pass its workbook validation.');
  }
  return true;
}

function workbookBytes(workbook) {
  const bytes = new Uint8Array(write(workbook, { type: 'array', bookType: 'xlsx', compression: true, cellStyles: true }));
  validateCustomerWorkbook(bytes);
  return bytes;
}

export function createEmptyCustomerWorkbook() {
  return workbookBytes(newWorkbook());
}

function findRecord(sheet, email, column) {
  const matches = populatedRows(sheet).filter(row => row > 0 && identity(cellValue(sheet, row, column)) === identity(email));
  if (matches.length > 1) throw new Error(`The workbook contains more than one record for ${email}. Resolve the duplicate emails before saving.`);
  return matches[0] ?? null;
}

function nextRow(sheet) {
  const rows = populatedRows(sheet);
  return Math.max(1, (rows[rows.length - 1] ?? 0) + 1);
}

function findCustomerSheet(workbook) {
  if (workbook.Sheets.Customers && hasHeaders(workbook.Sheets.Customers, excelColumns)) return workbook.Sheets.Customers;
  const candidates = workbook.SheetNames.map(name => workbook.Sheets[name]).filter(sheet => hasHeaders(sheet, excelColumns));
  if (candidates.length === 1) return candidates[0];
  if (candidates.length > 1) throw new Error('More than one sheet contains customer records. Name the intended master sheet Customers before saving.');
  if (workbook.SheetNames.length === 1 && !populatedRows(workbook.Sheets[workbook.SheetNames[0]]).length) {
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    setTextRow(sheet, 0, excelColumns);
    return sheet;
  }
  throw new Error('The existing workbook does not have the expected 15 customer columns in its first row. It has not been overwritten.');
}

// Prepare everything in memory before any file is overwritten.
export function prepareCustomerWorkbook(existingBytes, customer, invitation) {
  let workbook;
  if (existingBytes?.byteLength) {
    try {
      const bytes = new Uint8Array(existingBytes);
      if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new Error('Not an XLSX archive');
      workbook = read(existingBytes, { type: 'array', cellStyles: true, cellNF: true });
    } catch {
      throw new Error('The existing workbook could not be read as an XLSX file. It has not been overwritten. Close it in Excel and check that it opens correctly.');
    }
  } else {
    workbook = newWorkbook();
  }

  const sheet = findCustomerSheet(workbook);
  const email = text(customer.email);
  const matchEmail = invitation.status === 'invited' ? invitation.matchEmail : email;
  if (!email || !matchEmail || identity(matchEmail) !== identity(email)) throw new Error('The customer email does not match the invitation. Please reload the invitation link.');
  const match = findRecord(sheet, matchEmail, excelColumns.indexOf('Email'));
  const row = match ?? nextRow(sheet);
  const existingId = match === null ? '' : cellValue(sheet, row, 0);
  if (existingId && customer.customerId.trim() && identity(existingId) !== identity(customer.customerId)) {
    throw new Error('The Customer ID differs from the existing record for this email. Check the workbook or invitation before saving.');
  }
  const customerId = existingId || text(customer.customerId);
  if (customerId && populatedRows(sheet).some(otherRow => otherRow > 0 && otherRow !== row && identity(cellValue(sheet, otherRow, 0)) === identity(customerId))) {
    throw new Error('This Customer ID already belongs to another email. Please check the workbook before saving.');
  }

  let details = workbook.Sheets[DETAIL_SHEET];
  if (details && !hasHeaders(details, detailColumns)) throw new Error('The Customer Details sheet has unexpected columns. It has not been overwritten.');
  if (!details) {
    details = newSheet(detailColumns);
    utils.book_append_sheet(workbook, details, DETAIL_SHEET);
  }
  const detailMatch = findRecord(details, matchEmail, 1);
  const detailRow = detailMatch ?? nextRow(details);
  const existingPaths = {
    tradeLicense: detailMatch === null ? '' : cellValue(details, detailRow, 5),
    vatCertificate: detailMatch === null ? '' : cellValue(details, detailRow, 6),
  };

  return {
    customerId, email, action: match === null ? 'created' : 'updated',
    finish(filePaths) {
      const newPaths = Object.values(filePaths).map(identity);
      if (newPaths.length && populatedRows(details).some(otherRow => otherRow > 0 && otherRow !== detailRow &&
        [5, 6].some(column => newPaths.includes(identity(cellValue(details, otherRow, column)))))) {
        throw new Error('A PDF filename is already linked to another customer. Use a unique Customer ID before saving.');
      }
      const record = toExcelRow({ ...customer, customerId });
      setTextRow(sheet, row, excelColumns.map(column => record[column]));
      const paths = { ...existingPaths, ...filePaths };
      // Keep the master schema unchanged; store the remaining form fields here.
      setTextRow(details, detailRow, [customerId, email, customer.einvoicingPhase,
        customer.havelockAspName, customer.note, paths.tradeLicense, paths.vatCertificate]);
      const rows = populatedRows(sheet);
      sheet['!autofilter'] = { ref: `A1:O${rows[rows.length - 1] + 1}` };
      return workbookBytes(workbook);
    },
  };
}

export function customerPdfName(customerId, email) {
  const value = text(customerId) || identity(email);
  // Reversible encoding prevents path traversal and sanitization collisions.
  let name = encodeURIComponent(value).replace(/%40/gi, '@');
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)) {
    name = `%${name.charCodeAt(0).toString(16).toUpperCase()}${name.slice(1)}`;
  }
  if (!name || name.length > 200) throw new Error('The Customer ID or email is too long to use as a PDF filename. Please use a shorter Customer ID.');
  return `${name}.pdf`;
}
