import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Home from './pages/Home';
import { fetchCustomer, submitCustomer } from './services/customerSubmission';
import { emptyCustomer } from './constants/onboarding';

jest.mock('react-router-dom', () => ({ useLocation: () => ({ search: '?customerId=6950&jwt=ignored' }) }));
jest.mock('./services/customerSubmission', () => ({ fetchCustomer: jest.fn(), submitCustomer: jest.fn() }));
const customer = { ...emptyCustomer, customerId: '6950', companyName: 'Example LLC', tradeLicenseNumber: 'TL01', licenseAuthority: 'Authority', trn: '001', tin: '002', peppolId: '0989-2876534256', countryCode: 'AE', city: 'Dubai' };
// jsdom does not implement the browser's native dialog methods.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
});
beforeEach(() => { jest.clearAllMocks(); });

test('loads the static parameter on mount, prefills the form, and submits the same customer', async () => {
  fetchCustomer.mockResolvedValue(customer);
  submitCustomer.mockResolvedValue({ success: true, customerId: '6950', transaction: 'committed', status: 'updated', warnings: [] });
  render(<Home />);
  expect(await screen.findByDisplayValue('Example LLC')).toBeInTheDocument();
  expect(fetchCustomer).toHaveBeenCalledWith('6950', expect.objectContaining({ signal: expect.anything() }));
  expect(screen.queryByText(/save to your computer/i)).not.toBeInTheDocument();
  expect(screen.getByLabelText('Email address')).toHaveAttribute('readonly');
  fireEvent.click(screen.getByRole('button', { name: /submit registration/i }));
  await waitFor(() => expect(submitCustomer).toHaveBeenCalledWith(customer, { tradeLicense: null, vatCertificate: null }));
  expect(await screen.findByRole('dialog')).toHaveTextContent('Registration updated successfully');
  expect(screen.getByDisplayValue('Example LLC')).toBeInTheDocument();
});

test('locks submission after failed lookup and retries', async () => {
  fetchCustomer.mockRejectedValueOnce(new Error('Customer unavailable')).mockResolvedValueOnce(customer);
  render(<Home />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Customer unavailable');
  expect(screen.getByRole('button', { name: /submit registration/i })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: /try again/i }));
  expect(await screen.findByDisplayValue('Example LLC')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /submit registration/i })).toBeEnabled();
});
