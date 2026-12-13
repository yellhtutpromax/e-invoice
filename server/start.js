const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env.local') });
const express = require('express');
const app = express();
app.disable('x-powered-by');
app.use(require('./customerProxy'));
app.use(express.static(path.resolve(__dirname, '../build')));
app.get('*', (req, res) => res.sendFile(path.resolve(__dirname, '../build/index.html')));
// Temporary static-customer integration; keep behind authenticated access when hosted.
app.listen(Number(process.env.PORT || 3001), '127.0.0.1', () => {
  console.log(`Customer portal: http://localhost:${process.env.PORT || 3001}`);
});
