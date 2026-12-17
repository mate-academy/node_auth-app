'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../db');

const Token = sequelize.define(
  'Token',
  {
    refreshToken: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
  },
  {
    tableName: 'tokens',
  },
);

module.exports = {
  Token,
};
