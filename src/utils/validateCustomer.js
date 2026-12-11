import { MAX_PDF_SIZE, PEPPOL_PATTERN } from '../constants/onboarding';
import { countryDb, cityByCountryCode } from '../constants/locations';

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
    tin: 'TIN', peppolId: 'PEPPOL ID', address: 'Address', email: 'Email',
    countryCode: 'Country', city: 'City',
  };
  Object.entries(required).forEach(([key, label]) => {
    if (!customer[key].trim()) errors[key] = `${label} is required.`;
  });
  if (customer.peppolId && !PEPPOL_PATTERN.test(customer.peppolId.trim())) errors.peppolId = 'Use 4 digits, a dash, then 10 digits (0989-2876534256).';
  if (customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())) errors.email = 'Enter a valid email address.';
  if (customer.countryCode && !countryDb[customer.countryCode]) errors.countryCode = 'Please select a country.';
  if (customer.city && !(cityByCountryCode[customer.countryCode] || []).includes(customer.city)) errors.city = 'Please choose a city for this country.';
  if (customer.city === 'Other' && !customer.otherCity.trim()) errors.otherCity = 'Please enter your city.';
  return errors;
}
