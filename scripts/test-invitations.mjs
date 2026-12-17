import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { CompactEncrypt, SignJWT } from 'jose';
import { readCustomerInvitation } from '../src/utils/jwt.js';

const secret = 'invitation-regression-test-key-only';
process.env.REACT_JWT_SECRET = secret;
const key = createHash('sha256').update(secret).digest();
const payload = { 'Customer ID': 'TEST-101', data: { CustomerName: 'Test شركة' }, exp: Math.floor(Date.now() / 1000) + 3600 };
const sign = (claims, signingSecret = secret) => new SignJWT(claims).setProtectedHeader({ alg: 'HS256' }).sign(new TextEncoder().encode(signingSecret));
const encrypt = (content, alg, enc) => new CompactEncrypt(new TextEncoder().encode(content)).setProtectedHeader({ alg, enc }).encrypt(key);
const signed = await sign(payload);
const fixtures = [signed];
for (const enc of ['A256GCM', 'A128CBC-HS256', 'A256CBC-HS512']) {
  for (const content of [JSON.stringify(payload), signed, JSON.stringify(signed)]) {
    fixtures.push(await encrypt(content, 'A256KW', enc));
    if (enc !== 'A256CBC-HS512') fixtures.push(await encrypt(content, 'dir', enc));
  }
}
const expired = await sign({ ...payload, exp: 1 });
const future = await sign({ ...payload, nbf: Math.floor(Date.now() / 1000) + 3600 });
const invalid = [
  await sign(payload, 'wrong-secret'),
  await sign({ ...payload, 'Customer ID': '' }),
  await sign({ ...payload, aud: 'admin-registration' }),
  await sign({ ...payload, exp: 'invalid' }),
  await encrypt(await sign(payload, 'wrong-secret'), 'A256KW', 'A256GCM'),
  'eyJhbGciOiJ',
];
for (const token of fixtures.filter(value => value.split('.').length === 5)) {
  const parts = token.split('.');
  parts[4] = (parts[4][0] === 'A' ? 'B' : 'A') + parts[4].slice(1);
  invalid.push(parts.join('.'));
}

// HTTP IP/DNS pages have no SubtleCrypto. Exercise the actual reader with no
// crypto global; hostname and scheme must have no effect on verification.
const originalCrypto = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
Object.defineProperty(globalThis, 'crypto', { configurable: true, value: undefined });
let checks = 0;
try {
  for (const origin of ['http://localhost:3000', 'http://196.1.1.154:3000', 'http://portal.example', 'https://196.1.1.154:3000', 'https://portal.example']) {
    for (const token of fixtures) {
      const url = new URL('/', origin);
      url.searchParams.set('t', token);
      assert.deepEqual(await readCustomerInvitation(url.search), { token, payload });
      checks++;
    }
  }
  for (const token of invalid) {
    await assert.rejects(readCustomerInvitation('?t=' + token));
    checks++;
  }
  await assert.rejects(readCustomerInvitation('?t=' + expired), /expired/);
  await assert.rejects(readCustomerInvitation('?t=' + future), /not active/);
  for (const search of ['', '?t=', '?t=' + signed + '&t=' + signed]) await assert.rejects(readCustomerInvitation(search), /complete invitation/);
  checks += 5;
} finally {
  if (originalCrypto) Object.defineProperty(globalThis, 'crypto', originalCrypto);
  else delete globalThis.crypto;
}
console.log(`Passed ${checks} invitation checks without Web Crypto (signed, encrypted, tampered, expired, and invalid links).`);
