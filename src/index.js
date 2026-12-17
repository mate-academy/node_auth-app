import { app } from './app.js';
import { client } from './utils/db.js';
import { config, validateConfig } from './utils/config.js';

async function start() {
  try {
    validateConfig();
  } catch (error) {
    console.error(
      error instanceof TypeError
        ? 'CLIENT_HOST must be a valid origin.'
        : error.message,
    );
    process.exitCode = 1;

    return;
  }

  try {
    await client.authenticate();

    const server = app.listen(config.port, () => {
      process.stdout.write('Authentication API started\n');
    });

    server.on('error', () => {
      console.error('Could not start the HTTP server');
      process.exitCode = 1;
      void client.close();
    });
  } catch {
    console.error(
      'Database connection failed. Check the database configuration.',
    );
    process.exitCode = 1;
  }
}

await start();
