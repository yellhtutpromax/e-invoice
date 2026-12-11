'use strict';

// Reports are user data. Saving them must never reload the page mid-write.
function configureDevServer(config) {
  // Keep React's source hot updates, but never navigate away for static writes.
  config.liveReload = false;
  const entries = Array.isArray(config.static) ? config.static : [config.static];
  entries.filter(Boolean).forEach(entry => {
    entry.watch = false;
  });
  return config;
}

module.exports = configureDevServer;

if (require.main === module) {
  process.env.NODE_ENV = 'development';
  process.env.BABEL_ENV = 'development';
  const configPath = require.resolve('react-scripts/config/webpackDevServer.config');
  const createConfig = require(configPath);
  require.cache[configPath].exports = (...args) => configureDevServer(createConfig(...args));
  require('react-scripts/scripts/start');
}
