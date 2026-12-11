export const PEPPOL_PATTERN = /^\d{4}-\d{10}$/;
export const MAX_PDF_SIZE = 5 * 1024 * 1024;

export const emptyCustomer = {
  customerId: '', companyName: '', tradeLicenseNumber: '', licenseAuthority: '',
  trn: '', tin: '', peppolId: '', address: '', countryCode: 'AE', city: '',
  otherCity: '', stateCode: '', contactPersonName: '', phone1: '', phone2: '',
  email: '', einvoicingPhase: '', havelockAspName: '', note: '',
};

// This order matches the backend's master worksheet exactly.
export const excelColumns = [
  'Customer ID', 'Customer Name', 'Address', 'City', 'State Code', 'Country Code',
  'Contact Person Name', 'Phone1', 'Phone2', 'Email', 'TRN Number', 'TIN Number',
  'Trade License Number', 'License Authority', 'PEPPOL ID',
];

export function toExcelRow(customer) {
  const values = [
    customer.customerId, customer.companyName, customer.address,
    customer.city === 'Other' ? customer.otherCity : customer.city,
    customer.stateCode, customer.countryCode, customer.contactPersonName,
    customer.phone1, customer.phone2, customer.email, customer.trn, customer.tin,
    customer.tradeLicenseNumber, customer.licenseAuthority, customer.peppolId,
  ];
  return Object.fromEntries(excelColumns.map((column, index) => [column, values[index].trim()]));
}
