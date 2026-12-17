import { MAX_PDF_SIZE } from '../constants/onboarding';
import { countryDb, citiesForCountry, statesForCountry } from '../constants/locations';

export async function validatePdf(file) {
  if (!file) return '';
  if (!/\.pdf$/i.test(file.name) || (file.type && file.type !== 'application/pdf')) return 'Please choose a PDF file.';
  if (!file.size) return 'This file is empty. Please choose a valid PDF.';
  if (file.size > MAX_PDF_SIZE) return 'The PDF must be 5 MB or smaller.';
  try {
    const signature = new TextDecoder().decode(await file.slice(0, 5).arrayBuffer());
    return signature === '%PDF-' ? '' : 'This file is not a valid PDF. Please choose another file.';
  } catch {
    return 'This file could not be read. Please choose it again.';
  }
}

export function validateCustomer(customer) {
  const errors = {};
  const required = {
    companyName: 'Company name', tradeLicenseNumber: 'Trade licence number',
    licenseAuthority: 'Licence issuing authority', trn: 'VAT number (TRN)',
    tin: 'TIN', email: 'Email address', address: 'Address', countryCode: 'Country', city: 'City',
  };
  if (!customer.customerId.trim()) errors.customerId = 'An existing customer ID is required.';
  const limits = { companyName: 100, tradeLicenseNumber: 50, licenseAuthority: 100, trn: 50, tin: 50, peppolId: 50, address: 100, countryCode: 10, stateCode: 10, contactPersonName: 50, phone1: 50, phone2: 50, email: 256, city: 100, otherCity: 100, einvoicingPhase: 100, havelockAspName: 255, note: 2000 };
  Object.entries(limits).forEach(([key, max]) => {
    if (customer[key].trim().length > max) errors[key] = `Use ${max} characters or fewer.`;
  });
  Object.entries(required).forEach(([key, label]) => {
    if (!customer[key].trim()) errors[key] = `${label} is required.`;
  });
  if (customer.city === 'Other' && !customer.otherCity.trim()) errors.otherCity = 'Please enter your city.';
  if (customer.countryCode !== 'AE' && customer.stateCode === 'OTH') {
    if (!(customer.otherState || '').trim()) errors.otherState = 'Please enter your state.';
    else if (customer.otherState.trim().length > 100) errors.otherState = 'Use 100 characters or fewer.';
  }
  if (customer.countryCode === 'AE') {
    if (customer.trn.trim() && !/^[0-9]{15}$/.test(customer.trn.trim())) errors.trn = 'TRN must contain exactly 15 digits for the UAE customers.';
    if (customer.tin.trim() && !/^[0-9]{10}$/.test(customer.tin.trim())) errors.tin = 'TIN must contain exactly 10 digits for the UAE customers.';
  }
  if (customer.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())) errors.email = 'Enter a valid email address.';
  if (customer.countryCode && !countryDb[customer.countryCode]) errors.countryCode = 'Please select a country.';
  if (customer.city && !citiesForCountry(customer.countryCode).includes(customer.city)) errors.city = 'Please choose a city for this country.';
  const states = statesForCountry(customer.countryCode);
  if (states.length && !states.some(([, code]) => code === customer.stateCode)) errors.stateCode = 'Please select a state for this country.';
  return errors;
}
