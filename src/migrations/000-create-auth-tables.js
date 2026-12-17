import { DataTypes } from 'sequelize';

const timestamps = {
  createdAt: { type: DataTypes.DATE, allowNull: false },
  updatedAt: { type: DataTypes.DATE, allowNull: false },
};

const primaryKey = {
  type: DataTypes.INTEGER,
  primaryKey: true,
  allowNull: false,
  autoIncrement: true,
};

export async function up({ context: db }) {
  await db.sequelize.transaction(async (transaction) => {
    if (!(await db.tableExists('users', { transaction }))) {
      await db.createTable(
        'users',
        {
          id: primaryKey,
          name: { type: DataTypes.STRING, allowNull: false },
          email: { type: DataTypes.STRING, allowNull: false, unique: true },
          passwordHash: { type: DataTypes.STRING, allowNull: false },
          activationToken: { type: DataTypes.STRING },
          activationTokenExpiresAt: { type: DataTypes.DATE },
          isActivated: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
          },
          ...timestamps,
        },
        { transaction },
      );
    }

    if (!(await db.tableExists('tokens', { transaction }))) {
      await db.createTable(
        'tokens',
        {
          id: primaryKey,
          userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: 'users', key: 'id' },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
          },
          refreshTokenHash: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
          },
          expiresAt: { type: DataTypes.DATE, allowNull: false },
          ...timestamps,
        },
        { transaction },
      );
    }
  });
}

export function down() {
  throw new Error(
    'The baseline can adopt existing tables. Restore a backup to remove it.',
  );
}
