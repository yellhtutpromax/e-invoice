// Static React hosting for npm run serve and cPanel / Passenger.
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '.env.local') });
const express = require('express');
const app = express();
const build = path.join(__dirname, 'build');

app.disable('x-powered-by');
app.use(express.static(build));
app.get('*', (req, res) => res.sendFile(path.join(build, 'index.html')));
app.listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1');
