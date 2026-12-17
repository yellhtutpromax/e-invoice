// Standalone example: no npm packages needed. Run: node example.js
const crypto = require('node:crypto');

// Paste the SAME secret used as REACT_JWT and your encrypted token below.
const secretKey = 'MySecretKeyMes0ft@2026_1234567890_0987654321';
const encryptedToken = 'eyJhbGciOiJBMjU2S1ciLCJlbmMiOiJBMjU2R0NNIiwidHlwIjoiSldUIiwiY3R5IjoiSldUIn0.s51ZzLcwe4urH37SAmxR22nQeP7p_Gh3_qEE1-PESjL3mcv-c50__Q.rEwF7WyZF-45sv6o.vzUAAhuDuUXl2A9D5bd7nQu5l2AZteRNmYdz2CrTstFot5pGqHppfXloogG2wAWyU8FL4eEHnc_dFvYdpyxkaTYzlqFrRD0lzIxDf5k_M3X_Klgm2Ga8qHkY4pgBdYUi9KP_OZgqrinow8dr0ixPIGXmv_tvdGlj1KnnDA95rcL4qojj3Io2Hd0POaEv8ZJefLs0d8Gm67zI3iKXmlImPiD0BGdcYs0E-9iVCRHYweoAVrPf0H8oMj9xHu6dCSJUkxBABswP0APJZVTQr3U5JUMBswe5GAD7IFe5qxXEkapQVIIivFwYq-VMRMHDZajkI7M_px8HZBzQWXTakitDOWytywC5bH73634v_3p0KHUqbX_T9g-Ri85zZxXS3OR0KcjAPmlgcWpDP718CdFV9owCSXouvRAZ6L2BCVcEi3RCdJ5-ppRYbgT1u_t_kJD0BHbN9Z5SwO0Tp_uZx28qvbSTbT-UssmaJ8Fl835Tcj-1bXZWOP59zF2Ny0T8CDOLVOFGbesab-UG_Mt458ZGOciCtofSqnFkAHN1C9StC-z3VxYxlWo-nvU6keUR0jJY1Fakf74CecGwMhHMCygQSCpM_7UwSkhfCGci8zNmk4PqeoDSMy1aXtlTWR42GH65ueBEJWdMCKl-rLQ2vGDhqEPjt2wggsRluoWwwB7zzOfLQcxN5qXJTyrBpxJ6m8fkqggBEjPeuYKvBRFszH3ZOb8BFpLDqWiiM97mEaRRq9NqvFBwnkNVmCN2unFBTk2heNe7ke9amENs7joz6gqhzGjXV_XuGA3mYXd16cozJNElBJ5ODwrRVxuut1vLFpz6iKOs2X6rgKzSKRuWWHhw67glQ7hGJhsX007cLLWb0FkYMhJqCNC_6Tg1Yb8ayiHWqeY8-Tk52QZg4B-HQFZq0M70HkZO1Ju7Kz9pkD-33cFrwbcVFAi786D2sisblitejlevWjApQOLTkITQHPuM8cTHX5EkpRmsbti-B1q0myMaPEmwRB_3HLlnpQLvU0PeKzk2V-DeOlSkUMdKkwqt4SCjMNQv3aewy2hvf5568RcP-bMfiqe1Pik_uqa6U6K8Mz694XupSE0ILRFpYBVbY0IMsLulH3BhZ-B8fR8TqdGv5XWPs-5VBl9yPrv6_nnhxAto2cAMz9G9K5WRmMJGzM9UKVCl2y1ejWai-8b87nHTaiFAB8aX8wFLkhKaYmYJeYsIEYSDjD0M85O6PfGBT_e79GvR9qXwIaz6kHdXra96jabT_yOddeV1pxvpvQ72MO-5LKn-524Hi4L-3QIMoyenNiUAYSF0hLFUUDOMlvbfE5CXLIVF57N2jHPfbYn1nXFhokxMo1T27eSHubzfpubN6oT8qLGsnV7X4m-NUu3XI9ZJkOn-J8veI5PUSPzsSghtcMgyxHGCDZ49BoRsStEgoEpWAy0b6-ikiD4gsitTCH90hqDM6gszrv5Cgj4iMteIWrYgMdJ3MSwThDbfMhflSxK2HMO-M4gTG-nUQn4vcfAKG-hGlzMmqjkclmtaU0eBMNZd6CyXXTPCU4APBBVRN20R6qry-DH6uUmMQ65J-BUhnqJ3koP9AkZQAwjzeJ3g2NY6LOVkpKC-s95DK3bpjLgj1FK4JErP1UIKXu3FbaKClUqh9Zj_ua5h8Gp4MhAHMDkMb6Tqj9tmMfitIK0piijy0XK6GMCdKsdoPzIbMRH1MRsY7wU336Y4XkmZSsMfu4MzYJ6-ICX61iPTII5DLYCrfP26Wb06uUu2eHrm6ydQ6eYRvEpgQv0c9WX_nmFkiAMgjzQP5rhZ_VDlDFsB3wAn4v4wGELYX7N7d0z4AVYRWUo0mTB-vnsvfqqcUhnlUS3SPmBzXXtAUJnfMd0SXjDz8GxSIzS2w66aU0HM1_mDoKg8HEbQJgsyJJwU44IAKAJdxFc_BNaYYZj99KzPJhKL701KAA2ZoOQIR4VSH-CyNoO24Ijd3bx7wwvzXG-fe9W29QR1Bkl3EHUJN7hcezQhj7StcqO4-7zdIwApH7ulbph2bgx-Mr7wSxWZf-S2dXHMTKRO8X6S30bATOOLXH2cKaiizONXelz6VHyGmL6CfUyEaRpNaeqtMQ2onVfzOnz9ejTa-N5JYGXsZ-vthrpwdOilKKgMmDiTHUE2DA4CxnLzZSDG7UuVXmMWnaXoxhoJM6MdcLrt7up4PQAACr8.i68s-v_IAyCDNHpHuMVHeA';

function decryptJwe(token, secret) {
  const parts = token.split('.');
  if (parts.length !== 5 || parts.some(part => !/^[A-Za-z0-9_-]*$/.test(part))) {
    throw new Error('Expected a complete five-part encrypted token.');
  }
  const [headerPart, wrappedPart, ivPart, ciphertextPart, tagPart] = parts;
  const header = JSON.parse(Buffer.from(headerPart, 'base64url').toString('utf8'));
  if (header.crit !== undefined || header.zip !== undefined) throw new Error('Unsupported JWE header.');
  const kek = crypto.createHash('sha256').update(secret, 'utf8').digest();
  let cek;
  if (header.alg === 'A256KW') {
    const unwrap = crypto.createDecipheriv('aes256-wrap', kek, Buffer.alloc(8, 0xa6));
    cek = Buffer.concat([unwrap.update(Buffer.from(wrappedPart, 'base64url')), unwrap.final()]);
  } else if (header.alg === 'dir' && !wrappedPart) cek = kek;
  else throw new Error('Unsupported JWE key algorithm.');

  const iv = Buffer.from(ivPart, 'base64url');
  const ciphertext = Buffer.from(ciphertextPart, 'base64url');
  const tag = Buffer.from(tagPart, 'base64url');
  const aad = Buffer.from(headerPart, 'ascii');
  let plaintext;
  if (header.enc === 'A256GCM') {
    if (cek.length !== 32 || iv.length !== 12 || tag.length !== 16) throw new Error('Invalid GCM parameters.');
    const decipher = crypto.createDecipheriv('aes-256-gcm', cek, iv);
    decipher.setAAD(aad);
    decipher.setAuthTag(tag);
    plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } else if (['A128CBC-HS256', 'A256CBC-HS512'].includes(header.enc)) {
    const is512 = header.enc === 'A256CBC-HS512';
    const half = is512 ? 32 : 16;
    if (cek.length !== half * 2 || iv.length !== 16 || tag.length !== half) throw new Error('Invalid CBC parameters.');
    const al = Buffer.alloc(8);
    al.writeBigUInt64BE(BigInt(aad.length) * 8n);
    const expected = crypto.createHmac(is512 ? 'sha512' : 'sha256', cek.subarray(0, half))
      .update(Buffer.concat([aad, iv, ciphertext, al])).digest().subarray(0, half);
    if (!crypto.timingSafeEqual(tag, expected)) throw new Error('Invalid authentication tag.');
    const decipher = crypto.createDecipheriv(is512 ? 'aes-256-cbc' : 'aes-128-cbc', cek.subarray(half), iv);
    plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } else throw new Error('Unsupported JWE encryption algorithm.');
  return new TextDecoder('utf-8', { fatal: true }).decode(plaintext).trim();
}

function verifyAndDecodeJwt(token, secret) {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Expected a three-part signed JWT after decryption.');
  const [headerPart, payloadPart, signaturePart] = parts;
  const header = JSON.parse(Buffer.from(headerPart, 'base64url').toString('utf8'));
  if (header.alg !== 'HS256' || header.crit !== undefined) throw new Error('Unsupported JWT signing algorithm.');
  const expected = crypto.createHmac('sha256', secret).update(`${headerPart}.${payloadPart}`).digest();
  const supplied = Buffer.from(signaturePart, 'base64url');
  if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) {
    throw new Error('Invalid JWT signature. Check that the secret matches REACT_JWT.');
  }
  return JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'));
}

function decryptUpdatedData(input, secret) {
  if (!secret) throw new Error('Enter the secret key.');
  let token = input.trim();
  if (/^https?:\/\//i.test(token)) {
    const tokens = new URL(token).searchParams.getAll('t');
    if (tokens.length !== 1 || !tokens[0]) throw new Error('The URL must contain one t parameter.');
    token = tokens[0].trim();
  }
  const decrypted = decryptJwe(token, secret);
  // Current emails contain a signed JWT. Older tokens may contain JSON directly.
  const payload = decrypted.startsWith('{') ? JSON.parse(decrypted)
    : verifyAndDecodeJwt(decrypted.startsWith('"') ? JSON.parse(decrypted) : decrypted, secret);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Invalid token payload.');
  const now = Date.now() / 1000;
  for (const claim of ['exp', 'nbf']) {
    if (payload[claim] !== undefined && (typeof payload[claim] !== 'number' || !Number.isFinite(payload[claim]))) {
      throw new Error(`Invalid ${claim} claim.`);
    }
  }
  if (payload.exp !== undefined && now >= payload.exp) throw new Error('Token has expired.');
  if (payload.nbf !== undefined && now < payload.nbf) throw new Error('Token is not active yet.');
  // The email token stores the updated user's database fields in "data".
  // return payload.data ?? payload;
  return payload;
}

if (require.main === module) {
  try {
    if (secretKey === 'PASTE_YOUR_SECRET_KEY_HERE' || encryptedToken === 'PASTE_YOUR_ENCRYPTED_TOKEN_OR_FULL_URL_HERE') {
      throw new Error('Fill in secretKey and encryptedToken at the top of example.js first.');
    }
    console.log(JSON.stringify(decryptUpdatedData(encryptedToken, secretKey), null, 2));
  } catch (error) {
    console.error(`Decryption failed: ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = { decryptUpdatedData };
