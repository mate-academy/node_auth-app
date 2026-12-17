'use strict';

const { Sequelize } = require('sequelize');

const sqliteOptions = {
  dialect: 'sqlite',
  storage: process.env.SQLITE_PATH || 'database.sqlite',
  logging: false,
};

const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, { logging: false })
  : new Sequelize(sqliteOptions);

module.exports = { sequelize };
