import { validateCustomer } from './validateCustomer';
import { emptyCustomer } from '../constants/onboarding';

const customer = {
  ...emptyCustomer, customerId: 'TEST-1', companyName: 'Test',
  tradeLicenseNumber: 'LIC-1', licenseAuthority: 'Authority',
  trn: '123456789012345', tin: '1234567890', email: 'test@example.com',
};

test('UAE tax IDs require the exact digit counts', () => {
  expect(validateCustomer(customer).trn).toBeUndefined();
  expect(validateCustomer(customer).tin).toBeUndefined();
  for (const trn of ['1234', '1234567890123456', 'AB3456789012345']) {
    expect(validateCustomer({ ...customer, trn }).trn).toMatch(/exactly 15 digits/);
  }
  for (const tin of ['1234', '12345678901', 'AB34567890']) {
    expect(validateCustomer({ ...customer, tin }).tin).toMatch(/exactly 10 digits/);
  }
});

test('other countries accept local text tax IDs without UAE length restrictions', () => {
  for (const countryCode of ['IN', 'GB', 'US']) {
    const errors = validateCustomer({ ...customer, countryCode, trn: 'LOCAL-VAT-123456789012345', tin: 'AB/123-XY' });
    expect(errors.trn).toBeUndefined();
    expect(errors.tin).toBeUndefined();
  }
});

test('switching the country changes validation without modifying the entered tax IDs', () => {
  const foreign = { ...customer, countryCode: 'IN', trn: 'IN-12345', tin: 'AB-987' };
  expect(validateCustomer(foreign).trn).toBeUndefined();
  expect(validateCustomer({ ...foreign, countryCode: 'AE' }).trn).toMatch(/15 digits/);
  expect(validateCustomer({ ...foreign, countryCode: 'AE' }).tin).toMatch(/10 digits/);
  expect(foreign.trn).toBe('IN-12345');
});

test('email is required and must be valid for every country; tax IDs remain required', () => {
  for (const countryCode of ['AE', 'IN']) {
    for (const email of ['', '   ']) expect(validateCustomer({ ...customer, countryCode, email }).email).toBe('Email address is required.');
    expect(validateCustomer({ ...customer, countryCode, email: 'invalid' }).email).toBe('Enter a valid email address.');
    expect(validateCustomer({ ...customer, countryCode, email: ' test@example.com ' }).email).toBeUndefined();
    expect(validateCustomer({ ...customer, countryCode, trn: '' }).trn).toMatch(/required/);
    expect(validateCustomer({ ...customer, countryCode, tin: '' }).tin).toMatch(/required/);
  }
});

test('PEPPOL ID accepts user-entered text with no mandatory prefix or digit format', () => {
  for (const peppolId of ['', 'ABC/123-XY', '0088:company.example', '123', 'custom ID']) {
    expect(validateCustomer({ ...customer, peppolId }).peppolId).toBeUndefined();
  }
  expect(validateCustomer({ ...customer, peppolId: 'a'.repeat(51) }).peppolId).toMatch(/50 characters/);
});

test('custom city and state text are required only for their own Other selections', () => {
  const base = { ...customer, city: 'Dubai', stateCode: 'DXB' };
  expect(validateCustomer(base).otherCity).toBeUndefined();
  expect(validateCustomer(base).otherState).toBeUndefined();
  const other = { ...base, countryCode: 'IN', city: 'Other', stateCode: 'OTH' };
  expect(validateCustomer(other).otherCity).toMatch(/enter your city/);
  expect(validateCustomer(other).otherState).toMatch(/enter your state/);
  const entered = { ...other, otherCity: 'Custom City / منطقة', otherState: 'Custom Region - 1' };
  expect(validateCustomer(entered).otherCity).toBeUndefined();
  expect(validateCustomer(entered).otherState).toBeUndefined();
});
