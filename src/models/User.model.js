'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../db');

const User = sequelize.define(
  'User',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    activationToken: {
      type: DataTypes.STRING,
    },
    resetToken: {
      type: DataTypes.STRING,
    },
    resetTokenExpiresAt: {
      type: DataTypes.DATE,
    },
    pendingEmail: {
      type: DataTypes.STRING,
    },
    emailChangeToken: {
      type: DataTypes.STRING,
    },
    emailChangeTokenExpiresAt: {
      type: DataTypes.DATE,
    },
  },
  {
    tableName: 'users',
  },
);

module.exports = {
  User,
};
