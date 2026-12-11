import { decodeJwt, jwtVerify } from 'jose';
import { emptyCustomer } from '../constants/onboarding';
import { cityByCountryCode, countryDb, stateCodeByCityName } from '../constants/locations';

const aliases = {
  customerId: ['Customer ID', 'customerId', 'customer_id'],
  companyName: ['Customer Name', 'companyName', 'company_name', 'customerName', 'customer_name'],
  address: ['Address', 'address'],
  city: ['City', 'city'],
  stateCode: ['State Code', 'stateCode', 'state_code'],
  countryCode: ['Country Code', 'countryCode', 'country_code', 'country'],
  contactPersonName: ['Contact Person Name', 'contactPersonName', 'contact_person_name'],
  phone1: ['Phone1', 'phone1', 'phone', 'phone_number'],
  phone2: ['Phone2', 'phone2'],
  email: ['Email', 'email'],
  trn: ['TRN Number', 'trn', 'trnNumber', 'trn_number', 'vatNumber', 'vat_number'],
  tin: ['TIN Number', 'tin', 'tinNumber', 'tin_number'],
  tradeLicenseNumber: ['Trade License Number', 'tradeLicenseNumber', 'trade_license_number', 'tradeLicenceNumber'],
  licenseAuthority: ['License Authority', 'licenseAuthority', 'license_authority', 'licenceIssuingAuthority'],
  peppolId: ['PEPPOL ID', 'peppolId', 'peppol_id'],
  einvoicingPhase: ['E-invoicing phase', 'einvoicingPhase', 'einvoicing_phase', 'eInvoicingPhase'],
  havelockAspName: ['Havelock ASP name', 'havelockAspName', 'havelock_asp_name'],
  note: ['Note', 'note'],
};

async function verifyToken(token) {
  const secret = process.env.REACT_APP_JWT_SECRET;
  if (typeof secret !== 'string' || !secret.trim()) throw new Error('The invitation cannot be verified because REACT_APP_JWT_SECRET is not configured. Please contact the sender.');
  if (!window.crypto?.subtle) throw new Error('Invitation verification requires HTTPS or localhost and a browser with Web Crypto support.');
  // Match the backend's raw UTF-8 secret exactly. Do not trim or base64-decode it.
  return jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ['HS256'] });
}

function invitationError(error) {
  if (error.code === 'ERR_JWT_EXPIRED') return 'This invitation has expired. Please request a new link from the sender.';
  if (error.code === 'ERR_JWS_SIGNATURE_VERIFICATION_FAILED') return 'The invitation signature could not be verified. The token may have changed or the secret may not match. Please request a new link.';
  if (error.code === 'ERR_JOSE_ALG_NOT_ALLOWED') return 'This invitation must use the HS256 signing algorithm. Please request a compatible link.';
  if (error.code === 'ERR_JWT_CLAIM_VALIDATION_FAILED' && error.claim === 'nbf') return 'This invitation is not active yet. Please check with the sender.';
  if (error.code?.startsWith('ERR_') || error instanceof SyntaxError || error instanceof TypeError) return 'The invitation token could not be verified. Please request a new link from the sender.';
  return error.message;
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// Client-side verification for this local workflow. REACT_APP_* values are public
// in a React build; this is not a server-side authentication boundary.
export async function readInvitation(search) {
  const params = new URLSearchParams(search);
  const key = ['jwt', 'token', ''].find(name => params.has(name));
  if (key === undefined) return { status: 'new', token: '', matchEmail: '', customer: { ...emptyCustomer } };
  const token = params.get(key).trim();
  try {
    if (!token || token.length > 32768) throw new Error('The invitation token is missing or invalid.');
    const parts = token.split('.');
    if (parts.length === 5) throw new Error('This invitation is encrypted. Please request a compatible invitation link from the sender.');
    if (parts.length !== 3 || !/^[A-Za-z0-9_-]+$/.test(parts[2])) throw new Error('The invitation token is not a readable JWT.');
    const { payload } = await verifyToken(token);
    const source = isObject(payload.customer) ? payload.customer : isObject(payload.data) ? payload.data : payload;
    const customer = { ...emptyCustomer };
    Object.entries(aliases).forEach(([field, keys]) => {
      const value = keys.map(name => source[name]).find(item => typeof item === 'string' || typeof item === 'number');
      if (value !== undefined) customer[field] = String(value).trim();
    });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) throw new Error('This invitation does not contain a valid customer email. Please request a new link.');
    const country = customer.countryCode;
    const code = country.toUpperCase();
    customer.countryCode = countryDb[code] ? code : /^united arab emirates?$/i.test(country) ? 'AE' : Object.keys(countryDb).find(item => countryDb[item].toLowerCase() === country.toLowerCase()) || '';
    const cities = cityByCountryCode[customer.countryCode] || [];
    const knownCity = cities.find(city => city.toLowerCase() === customer.city.toLowerCase());
    if (customer.city && !knownCity) {
      customer.otherCity = customer.city;
      customer.city = 'Other';
    } else {
      customer.city = knownCity || '';
    }
    if (customer.city === 'Other') customer.stateCode = 'OTH';
    else if (customer.countryCode === 'AE') customer.stateCode = stateCodeByCityName[customer.city] || '';
    return { status: 'invited', token, matchEmail: customer.email, customer };
  } catch (error) {
    return { status: 'invalid', token: '', matchEmail: '', customer: { ...emptyCustomer }, error: invitationError(error) };
  }
}

export function invitationStillActive(token) {
  try {
    // Clock check for an invitation that has already passed jwtVerify.
    const payload = decodeJwt(token);
    const now = Date.now() / 1000;
    return (payload.exp === undefined || payload.exp > now) && (payload.nbf === undefined || payload.nbf <= now);
  } catch {
    return false;
  }
}
