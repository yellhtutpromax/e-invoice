import { aeskw, cbc, gcm } from '@noble/ciphers/aes.js';
import { concatBytes, equalBytes } from '@noble/ciphers/utils.js';
import { hmac } from '@noble/hashes/hmac.js';
import { sha256, sha512 } from '@noble/hashes/sha2.js';

const encode = value => new TextEncoder().encode(value);
const decode = bytes => new TextDecoder('utf-8', { fatal: true }).decode(bytes);

function base64url(value) {
  if (!/^[A-Za-z0-9_-]*$/.test(value) || value.length % 4 === 1) throw new Error('Invalid token encoding.');
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), character => character.charCodeAt(0));
}

function headerFrom(value) {
  const header = JSON.parse(decode(base64url(value)));
  if (!header || typeof header !== 'object' || Array.isArray(header) || header.crit !== undefined || header.zip !== undefined || header.b64 !== undefined) {
    throw new Error('Unsupported invitation header.');
  }
  return header;
}

// These primitives do not require crypto.subtle, which is unavailable on HTTP
// IP/DNS origins. Authenticate every JWE/JWS before exposing its payload.
function decrypt(token, secret) {
  const [protectedHeader, wrappedKey, ivPart, ciphertextPart, tagPart] = token.split('.');
  const header = headerFrom(protectedHeader);
  const kek = sha256(encode(secret));
  let key;
  if (header.alg === 'A256KW') key = aeskw(kek).decrypt(base64url(wrappedKey));
  else if (header.alg === 'dir' && wrappedKey === '') key = kek;
  else throw new Error('Unsupported invitation key algorithm.');

  const iv = base64url(ivPart);
  const ciphertext = base64url(ciphertextPart);
  const tag = base64url(tagPart);
  const aad = encode(protectedHeader);
  if (header.enc === 'A256GCM') {
    if (key.length !== 32 || iv.length !== 12 || tag.length !== 16) throw new Error('Invalid GCM parameters.');
    return decode(gcm(key, iv, aad).decrypt(concatBytes(ciphertext, tag))).trim();
  }
  if (header.enc === 'A128CBC-HS256' || header.enc === 'A256CBC-HS512') {
    const half = header.enc === 'A256CBC-HS512' ? 32 : 16;
    if (key.length !== half * 2 || iv.length !== 16 || tag.length !== half) throw new Error('Invalid CBC parameters.');
    const al = new Uint8Array(8);
    new DataView(al.buffer).setUint32(4, aad.length * 8, false);
    const expected = hmac(half === 32 ? sha512 : sha256, key.subarray(0, half), concatBytes(aad, iv, ciphertext, al)).subarray(0, half);
    if (!equalBytes(tag, expected)) throw new Error('Invalid invitation authentication tag.');
    return decode(cbc(key.subarray(half), iv).decrypt(ciphertext)).trim();
  }
  throw new Error('Unsupported invitation encryption algorithm.');
}

export function invitationPayload(token, secret) {
  let content = token;
  const parts = token.split('.');
  if (parts.length === 5) {
    content = decrypt(token, secret);
    if (content.startsWith('"')) content = JSON.parse(content);
    if (typeof content !== 'string') throw new Error('Invalid invitation content.');
    if (content.startsWith('{')) return JSON.parse(content);
  }
  const signed = content.split('.');
  if (signed.length !== 3 || signed.some(part => !part)) throw new Error('Invalid signed invitation.');
  const header = headerFrom(signed[0]);
  if (header.alg !== 'HS256') throw new Error('Unsupported invitation signing algorithm.');
  const expected = hmac(sha256, encode(secret), encode(`${signed[0]}.${signed[1]}`));
  if (!equalBytes(base64url(signed[2]), expected)) throw new Error('Invalid invitation signature.');
  return JSON.parse(decode(base64url(signed[1])));
}
