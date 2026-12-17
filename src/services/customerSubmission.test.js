import { customerFromInvitation, submitCustomer } from './customerSubmission';
import { emptyCustomer } from '../constants/onboarding';

jest.mock('../utils/jwt', () => ({
  customerIdFromPayload: payload => payload['Customer ID'],
  customerInvitationHeaders: () => ({ 'X-Customer-Invitation': 'test-token' }),
}));
jest.mock('../utils/validateCustomer', () => ({ validateCustomer: () => ({}), validatePdf: async () => '' }));

const originalFetch = global.fetch;
afterEach(() => { global.fetch = originalFetch; });

test('corporate certificate metadata is restored from an invitation', () => {
  const customer = customerFromInvitation({ 'Customer ID': 'TEST-1', data: {
    CountryCode: 'AE', documents: { corporateCertificate: { name: 'TEST-1.pdf' } },
  } });
  expect(customer.documents.corporateCertificate.downloadUrl).toBe('/api/customers/TEST-1/documents/corporateCertificate');
});

test('corporate upload and clear use the backend multipart field names', async () => {
  const customer = { ...emptyCustomer, customerId: 'TEST-1' };
  const pdf = new File(['%PDF-test'], 'corporate.pdf', { type: 'application/pdf' });
  global.fetch = jest.fn(async () => ({ ok: true, json: async () => ({
    success: true, transaction: 'committed', customerId: 'TEST-1', status: 'updated',
    files: { corporateCertificate: { name: 'TEST-1.pdf' } },
  }) }));
  const result = await submitCustomer(customer, { corporateCertificate: pdf }, {}, { invitationToken: 'test-token' });
  expect(global.fetch.mock.calls[0][1].body.get('corporateCertificate')).toBe(pdf);
  expect(result.files.corporateCertificate.name).toBe('TEST-1.pdf');
  await submitCustomer(customer, {}, { corporateCertificate: true }, { invitationToken: 'test-token' });
  expect(global.fetch.mock.calls[1][1].body.get('removeCorporateCertificate')).toBe('true');
});

test('CityOther and StateOther round trip through invitation and multipart payload only for Other', async () => {
  const customer = customerFromInvitation({ 'Customer ID': 'TEST-1', data: {
    CountryCode: 'IN', City: 'Other', StateCode: 'OTH', CityOther: 'Custom City', StateOther: 'Custom State',
  } });
  expect(customer.city).toBe('Other');
  expect(customer.otherCity).toBe('Custom City');
  expect(customer.otherState).toBe('Custom State');
  const topLevel = customerFromInvitation({ 'Customer ID': 'TEST-1', CityOther: 'Top City', StateOther: 'Top State',
    data: { CountryCode: 'IN', City: 'Other', StateCode: 'OTH' } });
  expect(topLevel.otherCity).toBe('Top City');
  expect(topLevel.otherState).toBe('Top State');
  global.fetch = jest.fn(async () => ({ ok: true, json: async () => ({
    success: true, transaction: 'committed', customerId: 'TEST-1', status: 'updated', files: {},
  }) }));
  await submitCustomer(customer, {}, {}, { invitationToken: 'test-token' });
  const body = global.fetch.mock.calls[0][1].body;
  expect(body.get('CityOther')).toBe('Custom City');
  expect(body.get('StateOther')).toBe('Custom State');
  await submitCustomer({ ...customer, city: 'Dubai', stateCode: 'DXB' }, {}, {}, { invitationToken: 'test-token' });
  const known = global.fetch.mock.calls[1][1].body;
  expect(known.get('CityOther')).toBe('');
  expect(known.get('StateOther')).toBe('');
});
