import { DataTypes, col, fn, QueryTypes } from 'sequelize';

export async function up({ context: db }) {
  await db.sequelize.transaction(async (transaction) => {
    const [collision] = await db.sequelize.query(
      'SELECT 1 FROM users GROUP BY lower(email) HAVING count(*) > 1 LIMIT 1',
      { type: QueryTypes.SELECT, transaction },
    );

    if (collision) {
      throw new Error(
        'Resolve case-insensitive email duplicates before this migration.',
      );
    }

    await db.addIndex('users', [fn('lower', col('email'))], {
      name: 'users_email_lower_unique',
      unique: true,
      transaction,
    });

    await db.addColumn(
      'tokens',
      'sessionId',
      {
        type: DataTypes.UUID,
        allowNull: true,
        unique: true,
      },
      { transaction },
    );
  });
}

export async function down({ context: db }) {
  await db.sequelize.transaction(async (transaction) => {
    await db.removeIndex('users', 'users_email_lower_unique', { transaction });
    await db.removeColumn('tokens', 'sessionId', { transaction });
  });
}
