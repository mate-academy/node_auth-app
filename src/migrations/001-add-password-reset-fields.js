import { DataTypes } from 'sequelize';
import { addMissingUserColumns } from '../utils/migrationColumns.js';

export const up = ({ context: db }) =>
  addMissingUserColumns(db, {
    passwordResetTokenHash: { type: DataTypes.STRING, allowNull: true },
    passwordResetTokenExpiresAt: { type: DataTypes.DATE, allowNull: true },
  });

export function down() {
  throw new Error(
    'This migration can adopt existing columns. Restore a backup to remove it.',
  );
}
