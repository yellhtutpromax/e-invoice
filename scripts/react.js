// CRA exposes only REACT_APP_* by default. Inject the explicitly requested
// REACT_JWT_SECRET name so .env.local remains the single token key setting.
const command = process.argv[2];
if (!['start', 'build'].includes(command)) throw new Error('Expected start or build.');
process.env.NODE_ENV = command === 'build' ? 'production' : 'development';
process.env.BABEL_ENV = process.env.NODE_ENV;
const envPath = require.resolve('react-scripts/config/env');
const getClientEnvironment = require(envPath);
require.cache[envPath].exports = publicUrl => {
  const config = getClientEnvironment(publicUrl);
  const secret = process.env.REACT_JWT_SECRET;
  if (!secret) throw new Error('Configure REACT_JWT_SECRET in .env.local.');
  config.raw.REACT_JWT_SECRET = secret;
  config.stringified['process.env'].REACT_JWT_SECRET = JSON.stringify(secret);
  return config;
};
require(`react-scripts/scripts/${command}`);
