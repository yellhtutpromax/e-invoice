import { invitationPayload } from './invitationCrypto.js';

export function customerIdFromPayload(payload) {
  const data = payload?.data ?? payload;
  const value = payload?.['Customer ID'] ?? data?.['Customer ID'] ?? data?.CustomerID ?? data?.customerId;
  const customerId = typeof value === 'string' ? value.trim() : typeof value === 'number' && Number.isSafeInteger(value) ? String(value) : '';
  if (!customerId || customerId.length > 50 || [...customerId].some(character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) {
    throw new Error('The invitation token must contain a valid Customer ID.');
  }
  return customerId;
}

// The browser uses invitation data only for display. The backend verifies the
// original token again before accepting any database update.
export async function readCustomerInvitation(search) {
  const tokens = new URLSearchParams(search).getAll('t');
  if (tokens.length !== 1 || !tokens[0].trim()) {
    throw new Error('Please open your complete invitation link containing ?t= followed by the JWT token.');
  }
  const token = tokens[0].trim();
  try {
    const secret = process.env.REACT_JWT_SECRET;
    if (!secret) throw new Error('Configure REACT_JWT_SECRET in .env.local to open invitations.');
    const payload = invitationPayload(token, secret);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Invalid invitation payload.');
    const now = Date.now() / 1000;
    for (const claim of ['exp', 'nbf', 'iat']) {
      if (payload[claim] !== undefined && (typeof payload[claim] !== 'number' || !Number.isFinite(payload[claim]))) throw new Error('Invalid invitation timestamp.');
    }
    if (payload.exp !== undefined && now >= payload.exp) throw new Error('The invitation has expired.');
    if (payload.nbf !== undefined && now < payload.nbf) throw new Error('The invitation is not active yet.');
    if (['admin-document-download', 'admin-registration'].includes(payload.aud)) throw new Error('This token is not a customer invitation.');
    customerIdFromPayload(payload);
    return { token, payload };
  } catch (error) {
    if (/^(Configure |The invitation |This token )/.test(error.message)) throw error;
    throw new Error('The invitation token could not be read. Please open your complete invitation link.');
  }
}

export function customerInvitationHeaders(token) {
  const invitationToken = typeof token === 'string' && token.trim()
    ? token.trim()
    : new URLSearchParams(window.location.search).get('t')?.trim();
  if (!invitationToken) throw new Error('The customer invitation token is required.');
  return { 'X-Customer-Invitation': invitationToken };
}

