import { fetchCustomer, submitCustomer } from './customerSubmission';
import { emptyCustomer } from '../constants/onboarding';

const record = {
  CustomerID: '6950', CustomerName: 'Example LLC', TradeLicenseNumber: 'TL01',
  LicenseAuthority: 'Dubai Economy', TRNNumber: '00123', TINNumber: '00456',
  PEPPOLID: '0989-2876534256', CountryCode: 'AE', City: 'Dubai', Email: null,
};
const response = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
beforeEach(() => { global.fetch = jest.fn(); });
afterEach(() => { delete global.fetch; });

test('fetches an encoded ID and maps nullable canonical fields without JWT processing', async () => {
  fetch.mockResolvedValue(response({ success: true, data: { ...record, CustomerID: 'A/B', City: 'Custom city' } }));
  const customer = await fetchCustomer('A/B');
  expect(fetch).toHaveBeenCalledWith('/api/customers/A%2FB', expect.objectContaining({ cache: 'no-store' }));
  expect(customer).toMatchObject({ customerId: 'A/B', companyName: 'Example LLC', email: '', city: 'Other', otherCity: 'Custom city' });
});

test('posts only supported multipart fields and keeps actual Other city text', async () => {
  fetch.mockResolvedValue(response({ success: true, transaction: 'committed', customerId: '6950', status: 'updated', warnings: [] }));
  const customer = { ...emptyCustomer, customerId: '6950', companyName: 'Example LLC', tradeLicenseNumber: 'TL', licenseAuthority: 'Authority', trn: '001', tin: '002', peppolId: '0989-2876534256', city: 'Other', otherCity: 'Custom city', email: 'test@example.com' };
  await submitCustomer(customer, {});
  const [path, options] = fetch.mock.calls[0];
  expect(path).toBe('/api/customers/update');
  expect(options.method).toBe('POST');
  expect(options.headers).toBeUndefined();
  expect(options.body.get('City')).toBe('Custom city');
  expect(options.body.get('TRNNumber')).toBe('001');
  expect([...options.body.keys()]).toHaveLength(13);
  expect(options.body.has('Email')).toBe(false);
  expect(options.body.has('tradeLicense')).toBe(false);
});

test('maps backend field and document validation errors', async () => {
  fetch.mockResolvedValue(response({ success: false, error: { message: 'Check inputs', details: { fields: { PEPPOLID: 'Invalid ID' }, files: { tradeLicense: 'Invalid PDF' } } } }, 422));
  await expect(fetchCustomer('6950')).rejects.toMatchObject({ message: 'Check inputs', fields: { peppolId: 'Invalid ID' }, files: { tradeLicense: 'Invalid PDF' } });
});

test('does not accept a missing or mismatched customer', async () => {
  fetch.mockResolvedValue(response({ success: true, data: { ...record, CustomerID: 'another' } }));
  await expect(fetchCustomer('6950')).rejects.toThrow('invalid customer record');
});

test('reports unavailable service and unreadable responses', async () => {
  fetch.mockRejectedValueOnce(new Error('offline'));
  await expect(fetchCustomer('6950')).rejects.toThrow('Unable to reach');
  fetch.mockResolvedValueOnce({ ok: true, json: async () => { throw new Error('HTML'); } });
  await expect(fetchCustomer('6950')).rejects.toThrow('unreadable response');
});
