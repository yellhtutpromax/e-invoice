export const PEPPOL_PATTERN = /^\d{4}-\d{10}$/;
export const MAX_PDF_SIZE = 5 * 1024 * 1024;

export const emptyCustomer = {
  customerId: '', companyName: '', tradeLicenseNumber: '', licenseAuthority: '',
  trn: '', tin: '', peppolId: '', address: '', countryCode: 'AE', city: '',
  otherCity: '', stateCode: '', contactPersonName: '', phone1: '', phone2: '',
  email: '', einvoicingPhase: '', havelockAspName: '', note: '',
};
