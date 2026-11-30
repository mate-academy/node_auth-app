'use strict';

require('dotenv').config();

const { sequelize } = require('./config/database');
const { sessionStore } = require('./config/session');
const { app } = require('./app');

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await sequelize.authenticate();

    // eslint-disable-next-line no-console
    console.log('Database connection established successfully!');

    await sequelize.sync({ alter: true });

    // eslint-disable-next-line no-console
    console.log('Database tables synchronized successfully!');

    await sessionStore.sync();

    // eslint-disable-next-line no-console
    console.log('Session store synchronized successfully!');

    app.listen(PORT, () => {
      // eslint-disable-next-line no-console
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Unable to start application:', error);
  }
}

start();
