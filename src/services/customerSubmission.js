import { emptyCustomer } from '../constants/onboarding';
import { cityByCountryCode, countryDb } from '../constants/locations';
import { validateCustomer, validatePdf } from '../utils/validateCustomer';

// Only these fields are accepted by POST /api/customers/update.
const updateFields = {
  customerId: 'CustomerID', companyName: 'CustomerName',
  tradeLicenseNumber: 'TradeLicenseNumber', licenseAuthority: 'LicenseAuthority',
  trn: 'TRNNumber', tin: 'TINNumber', peppolId: 'PEPPOLID', address: 'Address',
  countryCode: 'CountryCode', city: 'City', stateCode: 'StateCode',
  contactPersonName: 'ContactPersonName', phone1: 'Phone1', phone2: 'Phone2', email: 'Email',
  einvoicingPhase: 'EInvoicingPhase',
  havelockAspName: 'HavelockASPName', note: 'Note',
};


async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(path, { ...options, cache: 'no-store' });
  } catch (cause) {
    if (cause.name === 'AbortError') throw cause;
    throw new Error(options.method === 'POST'
      ? 'The server connection was interrupted. Verify the customer before submitting again.'
      : 'Unable to reach the customer service. Please try again.');
  }
  let result;
  try { result = await response.json(); }
  catch {
    throw new Error(options.method === 'POST'
      ? 'The server returned an unreadable update response. Verify the customer before submitting again.'
      : 'The customer service returned an unreadable response.');
  }
  if (!response.ok || result.success !== true) {
    const error = new Error(result.error?.message || `Customer request failed (${response.status}).`);
    error.code = result.error?.code;
    const details = result.error?.details || {};
    error.fields = Object.fromEntries(Object.entries(details.fields || {}).map(([key, message]) => [
      Object.keys(updateFields).find(field => updateFields[field] === key) || key, message,
    ]));
    error.files = details.files || {};
    if (details.action) error.message += ` ${details.action}`;
    throw error;
  }
  return result;
}

export async function fetchCustomer(customerId, { signal } = {}) {
  const result = await request(`/api/customers/${encodeURIComponent(customerId)}`, { signal });
  if (!result.data || typeof result.data !== 'object' || Array.isArray(result.data) || String(result.data.CustomerID) !== customerId) {
    throw new Error('The customer service returned an invalid customer record.');
  }
  const customer = { ...emptyCustomer, documents: result.documents || {} };
  for (const [field, column] of Object.entries(updateFields)) {
    customer[field] = result.data[column] == null ? '' : String(result.data[column]).trim();
  }
  const country = customer.countryCode;
  const code = country.toUpperCase();
  customer.countryCode = countryDb[code] ? code : Object.keys(countryDb).find(key => countryDb[key].toLowerCase() === country.toLowerCase()) || '';
  const knownCity = (cityByCountryCode[customer.countryCode] || []).find(city => city.toLowerCase() === customer.city.toLowerCase());
  if (customer.city && !knownCity) {
    customer.otherCity = customer.city;
    customer.city = 'Other';
  } else customer.city = knownCity || '';
  return customer;
}

export async function submitCustomer(customer, files, removedFiles = {}) {
  if (Object.keys(validateCustomer(customer)).length) throw new Error('Please correct the highlighted customer fields.');
  const body = new FormData();
  for (const [field, column] of Object.entries(updateFields)) {
    const value = field === 'city' && customer.city === 'Other' ? customer.otherCity : customer[field];
    body.append(column, value.trim());
  }
  for (const field of ['tradeLicense', 'vatCertificate']) {
    const issue = await validatePdf(files[field]);
    if (issue) throw new Error(issue);
    if (files[field]) body.append(field, files[field]);
    else if (removedFiles[field]) body.append(field === 'tradeLicense' ? 'removeTradeLicense' : 'removeVatCertificate', 'true');
  }
  // The browser supplies the multipart boundary; the server relay adds auth.
  const result = await request('/api/customers/update', { method: 'POST', body });
  if (result.transaction !== 'committed' || result.customerId !== customer.customerId || !['updated', 'updated_with_warnings'].includes(result.status)) {
    throw new Error('The server did not confirm the update. Verify the customer before submitting again.');
  }
  return result;
}
