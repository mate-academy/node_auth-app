'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../db');

const User = sequelize.define('user', {
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  passwordHash: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  activationTokenHash: {
    type: DataTypes.STRING,
  },
  resetTokenHash: {
    type: DataTypes.STRING,
  },
  resetTokenExpiresAt: {
    type: DataTypes.DATE,
  },
});

module.exports = { User };
