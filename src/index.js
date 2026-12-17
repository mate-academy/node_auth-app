/* eslint-disable no-console */

'use strict';

const { PORT, APP_URL, getMissingEnv } = require('./config');
const { sequelize } = require('./db');
const { createServer } = require('./createServer');

require('./models/models');

const start = async () => {
  const missingEnv = getMissingEnv();

  if (missingEnv.length > 0) {
    console.error(`Missing env variables: ${missingEnv.join(', ')}`);
    process.exitCode = 1;

    return;
  }

  await sequelize.sync();

  createServer().listen(PORT, () => {
    console.log(`Server is running on ${APP_URL}`);
  });
};

start().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
