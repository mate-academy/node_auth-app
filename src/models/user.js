import { DataTypes } from 'sequelize';
import { client } from '../utils/db.js';

export const User = client.define('user', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    allowNull: false,
    unique: true,
    autoIncrement: true,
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
  passwordHash: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  activationToken: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  activationTokenExpiresAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  isActivated: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  passwordResetTokenHash: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  passwordResetTokenExpiresAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  pendingEmail: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  emailChangeTokenHash: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  emailChangeTokenExpiresAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
});
