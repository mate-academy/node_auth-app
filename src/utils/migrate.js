import { fileURLToPath } from 'node:url';
import { Umzug, SequelizeStorage } from 'umzug';
import { client } from './db.js';

export const migrator = new Umzug({
  migrations: {
    glob: fileURLToPath(new URL('../migrations/*.js', import.meta.url)),
  },
  context: client.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize: client }),
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const applied = await migrator.up();

    process.stdout.write(
      `Migrations applied: ${applied.map(({ name }) => name).join(', ') || 'none'}\n`,
    );
  } catch (error) {
    const reason =
      error.cause?.message ===
      'Resolve case-insensitive email duplicates before this migration.'
        ? error.cause.message
        : 'Check the database connection, permissions and schema.';

    console.error(`Migration failed. ${reason}`);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}
