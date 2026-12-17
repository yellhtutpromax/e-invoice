import { CUSTOMER_DOCUMENTS, emptyCustomer } from '../constants/onboarding';
import { citiesForCountry, countryDb, defaultCityForCountry, statesForCountry } from '../constants/locations';
import { validateCustomer, validatePdf } from '../utils/validateCustomer';
import { customerIdFromPayload, customerInvitationHeaders } from '../utils/jwt';
import { customerApiUrl } from '../utils/customerApiUrl';

// Only these fields are accepted by POST /api/customers/update.
const updateFields = {
  customerId: 'CustomerID', companyName: 'CustomerName',
  tradeLicenseNumber: 'TradeLicenseNumber', licenseAuthority: 'LicenseAuthority',
  trn: 'TRNNumber', tin: 'TINNumber', peppolId: 'PEPPOLID', address: 'Address',
  countryCode: 'CountryCode', city: 'City', stateCode: 'StateCode', otherCity: 'CityOther', otherState: 'StateOther',
  contactPersonName: 'ContactPersonName', phone1: 'Phone1', phone2: 'Phone2', email: 'Email',
  einvoicingPhase: 'EInvoicingPhase',
  havelockAspName: 'HavelockASPName', note: 'Note',
};

function customerDocuments(documents, customerId) {
  return Object.fromEntries(CUSTOMER_DOCUMENTS.map(({ name: field }) => [field, documents?.[field] ? {
    ...documents[field], downloadUrl: `/api/customers/${encodeURIComponent(customerId)}/documents/${field}`,
  } : null]));
}

async function updateCustomer(body, invitationToken) {
  let response;
  try {
    response = await fetch(customerApiUrl('/api/customers/update'), {
      method: 'POST', body, headers: customerInvitationHeaders(invitationToken),
    });
  } catch {
    throw new Error('The server connection was interrupted. Verify the customer before submitting again.');
  }
  let result;
  try { result = await response.json(); }
  catch {
    throw new Error('The server returned an unreadable update response. Verify the customer before submitting again.');
  }
  if (!response.ok || result.success !== true) {
    const error = new Error(result.error?.message || `Customer request failed (${response.status}).`);
    error.code = result.error?.code;
    error.status = response.status;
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

export function customerFromInvitation(payload) {
  const data = payload.data ?? payload;
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('The invitation contains invalid customer details.');
  const customerId = customerIdFromPayload(payload);
  const customer = { ...emptyCustomer, documents: customerDocuments(data.documents, customerId) };
  // Accept database column names, form names, and the spaced labels in email tokens.
  const normalize = key => key.toLowerCase().replace(/[^a-z0-9]/g, '');
  const values = Object.fromEntries(Object.entries(data).map(([key, value]) => [normalize(key), value]));
  const aliases = { companyName: ['CompanyName', 'Company Name'], trn: ['TRN', 'VAT Number'], tin: ['TIN'], countryCode: ['Country'], stateCode: ['State'] };
  for (const [field, column] of Object.entries(updateFields)) {
    const key = [column, field, ...(aliases[field] || [])].map(normalize).find(name => values[name] != null);
    customer[field] = key === undefined ? '' : String(values[key]).trim();
  }
  customer.customerId = customerId;
  // Also accept the extra location keys at the top level of existing tokens.
  if (!customer.otherCity && typeof payload.CityOther === 'string') customer.otherCity = payload.CityOther.trim();
  if (!customer.otherState && typeof payload.StateOther === 'string') customer.otherState = payload.StateOther.trim();
  const country = customer.countryCode;
  const code = country.toUpperCase();
  customer.countryCode = countryDb[code] ? code : Object.keys(countryDb).find(key => countryDb[key].toLowerCase() === country.toLowerCase()) || '';
  const cities = citiesForCountry(customer.countryCode);
  const knownCity = cities.find(city => city.toLowerCase() === customer.city.toLowerCase());
  const defaultCity = defaultCityForCountry(customer.countryCode);
  customer.city = knownCity || (!customer.city || defaultCity === 'Other' ? defaultCity : '');
  if (customer.city !== 'Other') customer.otherCity = '';
  const states = statesForCountry(customer.countryCode);
  const savedStateCode = customer.stateCode.toUpperCase();
  customer.stateCode = states.some(([, code]) => code === savedStateCode)
    ? savedStateCode
    : states.length === 1 ? states[0][1] : '';
  if (customer.stateCode !== 'OTH') customer.otherState = '';
  return customer;
}

export async function submitCustomer(customer, files, removedFiles = {}, { invitationToken } = {}) {
  if (Object.keys(validateCustomer(customer)).length) throw new Error('Please correct the highlighted customer fields.');
  const body = new FormData();
  for (const [field, column] of Object.entries(updateFields)) {
    const value = field === 'otherCity' && customer.city !== 'Other' ? ''
      : field === 'otherState' && customer.stateCode !== 'OTH' ? '' : customer[field];
    body.append(column, value.trim());
  }
  for (const { name: field, removeField } of CUSTOMER_DOCUMENTS) {
    const issue = await validatePdf(files[field]);
    if (issue) throw new Error(issue);
    if (files[field]) body.append(field, files[field]);
    else if (removedFiles[field]) body.append(removeField, 'true');
  }
  // The browser calls the separate backend with its customer invitation.
  const result = await updateCustomer(body, invitationToken);

  if (result.transaction !== 'committed' || result.customerId !== customer.customerId || !['updated', 'updated_with_warnings'].includes(result.status)) {
    throw new Error('The server did not confirm the update. Verify the customer before submitting again.');
  }
  result.files = customerDocuments(result.files, customer.customerId);
  // The backend sends admin email after its commit and returns any warning.
  return result;
}
