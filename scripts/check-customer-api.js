const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env.local') });
const http = require('node:http');
const proxy = require('../server/customerProxy');
const settings = require('../src/constants/settings.js').default;
const server = http.createServer((req, res) => proxy(req, res, () => { res.statusCode = 404; res.end(); }));
server.listen(0, '127.0.0.1', async () => {
  try {
    const customerId = settings.customerId;
    const bases = [{ label: 'current code', url: `http://127.0.0.1:${server.address().port}` }];
    if (process.argv.includes('--running')) bases.push({ label: 'running frontend', url: `http://127.0.0.1:${process.env.PORT || 3001}` });
    for (const base of bases) {
      const response = await fetch(`${base.url}/api/customers/${encodeURIComponent(customerId)}`, { signal: AbortSignal.timeout(20000) });
      const result = await response.json();
      console.log(JSON.stringify({ server: base.label, status: response.status, success: result.success, customerId: result.data?.CustomerID, error: result.error?.message }));
      if (!response.ok || !result.success) { process.exitCode = 1; continue; }
      for (const field of ['tradeLicense', 'vatCertificate']) {
        if (!result.documents?.[field]) continue;
        const download = await fetch(`${base.url}/api/customers/${encodeURIComponent(customerId)}/documents/${field}`, { signal: AbortSignal.timeout(20000) });
        const pdf = download.ok && download.headers.get('content-type')?.includes('application/pdf');
        const bytes = pdf ? Buffer.from(await download.arrayBuffer()) : null;
        const error = !pdf ? await download.json().catch(() => ({})) : null;
        console.log(JSON.stringify({ server: base.label, document: field, status: download.status, validPdf: Boolean(pdf && bytes.subarray(0, 5).toString() === '%PDF-'), error: error?.error?.message }));
        if (!pdf) process.exitCode = 1;
      }
    }
  } catch (error) { console.error(error.message); process.exitCode = 1; }
  finally { server.close(); }
});
