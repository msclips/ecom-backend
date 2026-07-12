'use strict';

// Process entry point: import the Express app and start listening.

const config = require('./config');
const app = require('./app');

app.listen(config.port, () => {
  // eslint-disable-next-line no-console
  console.log(`FreshCart API listening on http://localhost:${config.port}`);
});
