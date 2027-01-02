import { DataTypes } from 'sequelize';
import { client } from '../utils/db.js';

export const User = client.define('user', {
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
    allowNull: true,
  },
  resetTokenExpiresAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  pendingEmail: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  emailChangeToken: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  emailChangeExpiresAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  newEmail: {
    type: DataTypes.STRING,
    allowNull: true,
  },
});
