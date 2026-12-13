// Create React App loads this file in Node, outside the browser bundle.
const customerProxy = require('../server/customerProxy');
module.exports = app => app.use(customerProxy);
