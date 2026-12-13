const http = require('node:http');
const https = require('node:https');
const settings = require('../src/constants/settings.js').default;

// Server-only: never prefix the shared administrative token with REACT_APP_.
module.exports = function customerProxy(req, res, next) {
  const requestUrl = new URL(req.originalUrl || req.url, 'http://localhost');
  const pathname = requestUrl.pathname;
  if (!pathname.startsWith('/api/customers/')) return next();
  res.setHeader('Cache-Control', 'private, no-store');
  const fail = (status, message) => {
    if (res.headersSent) return res.destroy();
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, error: { message } }));
  };
  const customerId = settings.customerId;
  const route = /^\/api\/customers\/([^/]+)(?:\/documents\/(tradeLicense|vatCertificate))?\/?$/.exec(pathname);
  let matchesCustomer = false;
  try { matchesCustomer = Boolean(route) && decodeURIComponent(route[1]) === customerId; } catch { /* Invalid URL encoding. */ }
  const read = ['GET', 'HEAD'].includes(req.method) && matchesCustomer;
  const lookup = read && !route[2];
  const download = read && Boolean(route[2]);
  const update = req.method === 'POST' && pathname === '/api/customers/update';
  if (!lookup && !update && !download) return fail(404, 'This customer endpoint is unavailable.');
  if (requestUrl.search) return fail(400, 'Query parameters are not supported by this endpoint.');
  let target;
  try {
    target = new URL(pathname, process.env.CUSTOMER_API_URL);
    if (!['http:', 'https:'].includes(target.protocol)) throw new Error();
  } catch { return fail(503, 'Configure CUSTOMER_API_URL on the website server.'); }
  const token = process.env.CUSTOMER_API_TOKEN;
  if (!token) return fail(503, 'Configure CUSTOMER_API_TOKEN on the website server.');
  // Reject cross-site browser submissions to this local development relay.
  if (req.headers.origin) {
    try {
      if (new URL(req.headers.origin).host !== req.headers.host) throw new Error();
    } catch { return fail(403, 'This website origin is not allowed.'); }
  }
  const chunks = [];
  let size = 0;
  req.on('data', chunk => {
    size += chunk.length;
    if (size <= 11 * 1024 * 1024) chunks.push(chunk);
    else if (!res.writableEnded) fail(413, 'The request is too large. Each PDF must be 5 MB or smaller.');
  });
  req.on('error', () => fail(400, 'The request was interrupted.'));
  req.on('end', async () => {
    if (res.writableEnded) return;
    const body = Buffer.concat(chunks);
    if (update) {
      try {
        const form = await new Request('http://localhost/update', {
          method: 'POST', body, headers: { 'Content-Type': req.headers['content-type'] || '' },
        }).formData();
        const ids = [...form.getAll('CustomerID'), ...form.getAll('customerId')];
        if (ids.length !== 1 || ids[0] !== customerId) return fail(403, 'The customer ID does not match this test registration.');
      } catch { return fail(400, 'Submit a valid multipart form.'); }
    }
  const headers = { Authorization: `Bearer ${token}`, Accept: download ? 'application/pdf' : 'application/json' };
    if (update) {
      headers['Content-Type'] = req.headers['content-type'];
      headers['Content-Length'] = body.length;
    }
    const upstream = (target.protocol === 'https:' ? https : http).request(target, {
      method: req.method, headers,
    }, response => {
      res.statusCode = response.statusCode;
      for (const name of ['content-type', 'content-disposition', 'content-length', 'x-request-id', 'retry-after']) {
        if (response.headers[name]) res.setHeader(name, response.headers[name]);
      }
      response.on('error', () => res.destroy());
      response.pipe(res);
    });
    upstream.setTimeout(60000, () => upstream.destroy(new Error('timeout')));
    upstream.on('error', () => fail(502, update
      ? 'The backend connection was interrupted. Verify the customer before submitting again.'
      : 'Unable to reach the customer backend. Please try again.'));
    res.on('close', () => upstream.destroy());
    upstream.end(update ? body : undefined);
  });
};
