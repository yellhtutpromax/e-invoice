const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const proxy = require('./customerProxy');
let upstream;
let relay;
let base;
let forwarded = [];
const original = { ...process.env };
const listen = server => new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const close = server => new Promise(resolve => server.close(resolve));
before(async () => {
  upstream = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => {
      forwarded.push({ path: req.url, auth: req.headers.authorization, contentType: req.headers['content-type'], body: Buffer.concat(chunks).toString() });
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ success: true, data: { CustomerID: '6950' } }));
    });
  });
  await listen(upstream);
  process.env.CUSTOMER_API_URL = `http://127.0.0.1:${upstream.address().port}`;
  process.env.CUSTOMER_API_TOKEN = 'test-token-for-upstream';
  process.env.CUSTOMER_ID = '6950';
  relay = http.createServer((req, res) => proxy(req, res, () => { res.statusCode = 404; res.end(); }));
  await listen(relay);
  base = `http://127.0.0.1:${relay.address().port}`;
});
after(async () => {
  await Promise.all([close(upstream), close(relay)]);
  for (const key of ['CUSTOMER_API_URL', 'CUSTOMER_API_TOKEN', 'CUSTOMER_ID']) {
    if (original[key] === undefined) delete process.env[key];
    else process.env[key] = original[key];
  }
});
test('forwards the fixed customer lookup with server-only auth and no cache', async () => {
  const response = await fetch(`${base}/api/customers/6950`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.equal((await response.json()).data.CustomerID, '6950');
  assert.equal(forwarded.at(-1).auth, 'Bearer test-token-for-upstream');
});
test('preserves multipart text and PDF bytes', async () => {
  const body = new FormData();
  body.set('CustomerID', '6950');
  body.set('CustomerName', 'Example LLC');
  body.set('tradeLicense', new Blob(['%PDF-1.7\nexample'], { type: 'application/pdf' }), 'licence.pdf');
  const response = await fetch(`${base}/api/customers/update`, { method: 'POST', body });
  assert.equal(response.status, 200);
  assert.match(forwarded.at(-1).contentType, /multipart\/form-data; boundary=/);
  assert.match(forwarded.at(-1).body, /%PDF-1.7\nexample/);
});
test('blocks other customer IDs, exports, wrong multipart IDs, and cross-origin calls', async () => {
  const count = forwarded.length;
  assert.equal((await fetch(`${base}/api/customers/other`)).status, 404);
  assert.equal((await fetch(`${base}/api/customers/export`, { method: 'POST' })).status, 404);
  const body = new FormData(); body.set('CustomerID', 'other');
  assert.equal((await fetch(`${base}/api/customers/update`, { method: 'POST', body })).status, 403);
  assert.equal((await fetch(`${base}/api/customers/6950`, { headers: { Origin: 'https://other.example' } })).status, 403);
  assert.equal(forwarded.length, count);
});
