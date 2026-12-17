export const MAX_PDF_SIZE = 5 * 1024 * 1024;
export const CUSTOMER_DOCUMENTS = [
  { name: 'tradeLicense', label: 'Trade licence', removeField: 'removeTradeLicense' },
  { name: 'vatCertificate', label: 'VAT certificate', removeField: 'removeVatCertificate' },
  { name: 'corporateCertificate', label: 'Corporate Certificate', removeField: 'removeCorporateCertificate' },
];
export const emptyCustomerFiles = Object.fromEntries(CUSTOMER_DOCUMENTS.map(({ name }) => [name, null]));

export const emptyCustomer = {
  customerId: '', companyName: '', tradeLicenseNumber: '', licenseAuthority: '',
  trn: '', tin: '', peppolId: '', address: '', countryCode: 'AE', city: '',
  otherCity: '', stateCode: '', otherState: '', contactPersonName: '', phone1: '', phone2: '',
  email: '', einvoicingPhase: '', havelockAspName: '', note: '',
};
