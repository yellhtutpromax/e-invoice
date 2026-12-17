import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { Simulate } from 'react-dom/test-utils';
import Home from './Home';
import { emptyCustomer } from '../constants/onboarding';
import { customerFromInvitation, submitCustomer } from '../services/customerSubmission';
import { readCustomerInvitation } from '../utils/jwt';

jest.mock('../utils/jwt', () => ({ readCustomerInvitation: jest.fn() }));
jest.mock('react-router-dom', () => ({ useLocation: () => ({ search: '' }) }));
jest.mock('../services/customerSubmission', () => ({ customerFromInvitation: jest.fn(), submitCustomer: jest.fn() }));
jest.mock('../components/onboarding/PdfUpload', () => () => null);
jest.mock('../components/onboarding/AlertModal', () => () => null);
beforeEach(() => jest.resetAllMocks());

test('Other selections show independent text inputs and listed selections hide and clear them', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  readCustomerInvitation.mockResolvedValue({ token: 'test', payload: {} });
  customerFromInvitation.mockReturnValue({ ...emptyCustomer, customerId: 'TEST-1',
    companyName: 'Test', tradeLicenseNumber: 'LIC', licenseAuthority: 'Authority', address: 'Street',
    trn: '123456789012345', tin: '1234567890', email: 'test@example.com', city: 'Dubai', stateCode: 'DXB' });
  submitCustomer.mockRejectedValueOnce(new Error('Please try again')).mockResolvedValue({ files: {} });
  const change = (selector, name, value) => {
    act(() => Simulate.change(container.querySelector(selector), { target: { name, value } }));
  };
  try {
    await act(async () => root.render(<Home />));
    expect(container.querySelector('input[name="otherCity"]')).toBeNull();
    expect(container.querySelector('input[name="otherState"]')).toBeNull();
    expect([...container.querySelector('select[name="stateCode"]').options].some(option => option.value === 'OTH')).toBe(false);
    change('select[name="city"]', 'city', 'Other');
    expect(container.querySelector('input[name="otherCity"]').required).toBe(true);
    expect(container.querySelector('input[name="otherState"]')).toBeNull();
    change('select[name="countryCode"]', 'countryCode', 'IN');
    change('select[name="city"]', 'city', 'Other');
    change('input[name="otherCity"]', 'otherCity', 'My custom city');
    expect(container.querySelector('input[name="otherState"]').required).toBe(true);
    change('input[name="otherState"]', 'otherState', 'My custom state');
    await act(async () => Simulate.submit(container.querySelector('form')));
    expect(submitCustomer.mock.calls[0][0]).toEqual(expect.objectContaining({ otherCity: 'My custom city', otherState: 'My custom state' }));
    expect(container.querySelector('form')).not.toBeNull();
    change('select[name="countryCode"]', 'countryCode', 'AE');
    change('select[name="city"]', 'city', 'Dubai');
    change('select[name="stateCode"]', 'stateCode', 'DXB');
    expect(container.querySelector('input[name="otherCity"]')).toBeNull();
    expect(container.querySelector('input[name="otherState"]')).toBeNull();
    await act(async () => Simulate.submit(container.querySelector('form')));
    expect(submitCustomer.mock.calls[1][0]).toEqual(expect.objectContaining({ otherCity: '', otherState: '' }));
  } finally {
    act(() => root.unmount());
    container.remove();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});

test('authority groups support Other text and tax errors appear once without duplicate hints', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  readCustomerInvitation.mockResolvedValue({ token: 'test', payload: {} });
  customerFromInvitation.mockReturnValue({ ...emptyCustomer, customerId: 'TEST-1',
    companyName: 'Test', tradeLicenseNumber: 'LIC', licenseAuthority: 'Existing custom authority', address: 'Street',
    trn: '123456789012345', tin: '1234567890', email: 'test@example.com', city: 'Dubai', stateCode: 'DXB' });
  submitCustomer.mockRejectedValueOnce(new Error('Please try again')).mockResolvedValue({ files: {} });
  const change = (selector, name, value) => act(() => Simulate.change(container.querySelector(selector), { target: { name, value } }));
  try {
    await act(async () => root.render(<Home />));
    const select = container.querySelector('select[name="licenseAuthoritySelection"]');
    expect([...select.querySelectorAll('optgroup')].map(group => group.label)).toEqual(['Mainland', 'Free Zone']);
    expect(container.querySelector('input[name="licenseAuthority"]').value).toBe('Existing custom authority');
    const mainland = select.querySelector('optgroup[label="Mainland"] option').value;
    change('select[name="licenseAuthoritySelection"]', 'licenseAuthoritySelection', mainland);
    expect(container.querySelector('input[name="licenseAuthority"]')).toBeNull();
    change('select[name="licenseAuthoritySelection"]', 'licenseAuthoritySelection', 'Other');
    expect(container.querySelector('input[name="licenseAuthority"]').value).toBe('');
    await act(async () => Simulate.submit(container.querySelector('form')));
    expect(submitCustomer).not.toHaveBeenCalled();
    expect(container.querySelectorAll('#licenseAuthority-error')).toHaveLength(1);
    change('input[name="licenseAuthority"]', 'licenseAuthority', 'My new issuing authority');
    for (const name of ['trn', 'tin']) {
      change(`input[name="${name}"]`, name, '123');
      act(() => Simulate.blur(container.querySelector(`input[name="${name}"]`), { target: { name, value: '123' } }));
      expect(container.querySelector(`#${name}-hint`)).toBeNull();
      const error = container.querySelector(`#${name}-error`);
      expect(error).not.toBeNull();
      expect(container.textContent.split(error.textContent)).toHaveLength(2);
    }
    expect(container.querySelector('#peppolId-hint')).toBeNull();
    expect(container.querySelector('input[name="peppolId"]')).not.toBeNull();
    change('input[name="trn"]', 'trn', '123456789012345');
    change('input[name="tin"]', 'tin', '1234567890');
    await act(async () => Simulate.submit(container.querySelector('form')));
    expect(submitCustomer.mock.calls[0][0].licenseAuthority).toBe('My new issuing authority');
    const freeZone = select.querySelector('optgroup[label="Free Zone"] option').value;
    change('select[name="licenseAuthoritySelection"]', 'licenseAuthoritySelection', freeZone);
    expect(container.querySelector('input[name="licenseAuthority"]')).toBeNull();
    await act(async () => Simulate.submit(container.querySelector('form')));
    expect(submitCustomer.mock.calls[1][0].licenseAuthority).toBe(freeZone);
  } finally {
    act(() => root.unmount());
    container.remove();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});

test.each([
  ['without warnings', []],
  ['with an email warning', [{ code: 'ADMIN_EMAIL_FAILED', message: 'Your details were saved, but the admin email was not confirmed.' }]],
])('a confirmed submission replaces the form and progress with a success message %s', async (_, warnings) => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  readCustomerInvitation.mockResolvedValue({ token: 'test', payload: {} });
  customerFromInvitation.mockReturnValue({ ...emptyCustomer, customerId: 'TEST-1',
    companyName: 'Test', tradeLicenseNumber: 'LIC', licenseAuthority: 'Authority', address: 'Street',
    trn: '123456789012345', tin: '1234567890', email: 'test@example.com', city: 'Dubai', stateCode: 'DXB' });
  let finishSubmission;
  submitCustomer.mockImplementation(() => new Promise(resolve => { finishSubmission = resolve; }));
  try {
    await act(async () => root.render(<Home />));
    await act(async () => Simulate.submit(container.querySelector('form')));
    expect(container.querySelector('form')).not.toBeNull();
    expect(container.querySelector('button[type="submit"]').disabled).toBe(true);
    await act(async () => finishSubmission({ files: {}, warnings }));
    expect(container.querySelector('form')).toBeNull();
    expect(container.querySelector('aside')).toBeNull();
    expect(container.querySelector('input, select, textarea')).toBeNull();
    expect(container.querySelector('button[type="submit"]')).toBeNull();
    const heading = container.querySelector('#submission-success-title');
    expect(heading.textContent).toBe('Registration submitted successfully');
    expect(document.activeElement).toBe(heading);
    expect(container.textContent).toContain('You can now close this page.');
    if (warnings.length) expect(container.textContent).toContain(warnings[0].message);
    expect(submitCustomer).toHaveBeenCalledTimes(1);
  } finally {
    act(() => root.unmount());
    container.remove();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});
