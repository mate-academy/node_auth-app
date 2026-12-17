export async function addMissingUserColumns(db, columns) {
  await db.sequelize.transaction(async (transaction) => {
    const existing = await db.describeTable('users', { transaction });

    for (const [name, definition] of Object.entries(columns)) {
      if (!Object.hasOwn(existing, name)) {
        await db.addColumn('users', name, definition, { transaction });
      }
    }
  });
}
