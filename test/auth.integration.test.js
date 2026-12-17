import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';

const testDatabase = process.env.AUTH_TEST_DB_NAME;
const testHost = process.env.AUTH_TEST_DB_HOST;

test(
  'account lifecycle and session revocation on PostgreSQL',
  { skip: !testDatabase },
  async (t) => {
    assert.match(testDatabase, /^auth_test_[a-z0-9_]+$/);

    assert.ok(
      testHost === '127.0.0.1' || testHost?.startsWith('/'),
      'Use a local test database',
    );

    Object.assign(process.env, {
      DB_HOST: testHost,
      DB_PORT: process.env.AUTH_TEST_DB_PORT || '5432',
      DB_NAME: testDatabase,
      DB_USER: process.env.AUTH_TEST_DB_USER || 'postgres',
      DB_PASSWORD: process.env.AUTH_TEST_DB_PASSWORD || '',
      CLIENT_HOST: 'http://localhost:5173',
      JWT_ACCESS_SECRET: randomBytes(32).toString('hex'),
      JWT_REFRESH_SECRET: randomBytes(32).toString('hex'),
      NODE_ENV: 'test',
    });

    const { client } = await import('../src/utils/db.js');

    t.after(() => client.close());

    const db = client.getQueryInterface();
    const tables = await db.showAllTables();

    assert.equal(tables.length, 0, 'Use an empty, disposable database');

    const { migrator } = await import('../src/utils/migrate.js');
    const adoptSchema = process.env.AUTH_TEST_ADOPT_SCHEMA === '1';

    if (adoptSchema) {
      const { SequelizeStorage } = await import('umzug');
      const storage = new SequelizeStorage({ sequelize: client });

      for (const name of [
        '000-create-auth-tables.js',
        '001-add-password-reset-fields.js',
        '002-add-email-change-fields.js',
      ]) {
        const { up } = await import(`../src/migrations/${name}`);

        await up({ context: db });
        await storage.logMigration({ name });
      }

      await db.bulkInsert('users', [
        {
          name: 'Existing user',
          email: 'Existing@example.test',
          passwordHash: 'fixture-only',
          isActivated: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);
    }

    const applied = await migrator.up();

    assert.equal(applied.length, adoptSchema ? 1 : 4);
    assert.equal((await migrator.up()).length, 0);

    assert.ok(
      (await db.showIndex('users')).some(
        ({ name }) => name === 'users_email_lower_unique',
      ),
    );

    const { User } = await import('../src/models/user.js');

    if (adoptSchema) {
      assert.equal(
        await User.count({ where: { email: 'Existing@example.test' } }),
        1,
      );
    }

    const { emailService } = await import('../src/services/email.service.js');
    const mail = {
      activation: undefined,
      reset: undefined,
      change: undefined,
      changeRequested: undefined,
      notice: undefined,
    };

    emailService.queueActivation = (email, token) => {
      mail.activation = token;
    };

    emailService.queuePasswordReset = (email, token) => {
      mail.reset = token;
    };

    emailService.sendEmailChange = async (email, token) => {
      mail.change = token;
    };

    emailService.queueEmailChangeRequested = (oldEmail, newEmail) => {
      mail.changeRequested = { oldEmail, newEmail };
    };

    emailService.queueEmailChanged = (oldEmail, newEmail) => {
      mail.notice = { oldEmail, newEmail };
    };

    const { app } = await import('../src/app.js');
    const server = app.listen(0, '127.0.0.1');

    t.after(() => new Promise((resolve) => server.close(resolve)));
    await once(server, 'listening');

    const base = 'http://127.0.0.1:' + server.address().port;

    const original = 'student@example.test';
    const nextEmail = 'updated@example.test';
    const password = 'Example-password-1';
    const nextPassword = 'Example-password-2';
    const resetPassword = 'Example-password-3';

    async function request(
      path,
      {
        method = 'POST',
        body,
        cookie,
        access: bearer,
        origin,
        status,
        raw,
      } = {},
    ) {
      const headers = {};

      if (cookie) {
        headers.Cookie = cookie;
      }

      if (bearer) {
        headers.Authorization = 'Bearer ' + bearer;
      }

      if (origin) {
        headers.Origin = origin;
      }

      if (body !== undefined || raw !== undefined) {
        headers['Content-Type'] = 'application/json';
      }

      const response = await fetch(base + path, {
        method,
        headers,
        body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
      });

      if (status !== undefined) {
        assert.equal(response.status, status, method + ' ' + path);
      }

      if (response.status === 204) {
        return { status: response.status };
      }

      const data = await response.json();
      const refresh = response.headers
        .getSetCookie()
        .find(
          (value) =>
            value.startsWith('refreshToken=') &&
            value.includes('HttpOnly') &&
            value.includes('Path=/auth') &&
            !value.startsWith('refreshToken=;'),
        );

      return { status: response.status, data, cookie: refresh?.split(';')[0] };
    }

    const registrations = await Promise.all([
      request('/auth/register', {
        body: { name: 'Student', email: 'Student@example.test', password },
      }),
      request('/auth/register', {
        body: { name: 'Student', email: original, password },
      }),
    ]);

    assert.deepEqual(
      registrations.map(({ status }) => status).sort(),
      [201, 409],
    );

    await request('/auth/login', {
      body: { email: original, password },
      status: 403,
    });

    const firstLink = mail.activation;

    await User.update(
      { activationTokenExpiresAt: new Date(0) },
      { where: { email: original } },
    );

    await request('/auth/resend-activation', {
      body: { email: original },
      status: 200,
    });
    assert.ok(mail.activation && mail.activation !== firstLink);

    const activations = await Promise.all([
      request('/auth/activate', { body: { token: mail.activation } }),
      request('/auth/activate', { body: { token: mail.activation } }),
    ]);

    assert.deepEqual(
      activations.map(({ status }) => status).sort(),
      [200, 400],
    );

    const active = activations.find(({ status }) => status === 200);

    assert.ok(active.cookie);

    assert.deepEqual(Object.keys(active.data.user).sort(), [
      'email',
      'id',
      'name',
    ]);

    for (const path of [
      '/auth/register',
      '/auth/resend-activation',
      '/auth/activate',
      '/auth/login',
      '/auth/forgot-password',
      '/auth/reset-password',
    ]) {
      await request(path, { access: active.data.accessToken, status: 403 });
      await request(path, { cookie: active.cookie, status: 403 });
    }

    await request('/auth/logout', { status: 401 });

    await request('/auth/logout', {
      cookie: active.cookie,
      status: 401,
    });

    await request('/auth/logout', {
      access: active.data.accessToken,
      cookie: 'refreshToken=invalid',
      status: 401,
    });

    await request('/auth/refresh', {
      cookie: active.cookie,
      origin: 'https://other.example.test',
      status: 403,
    });

    const refreshes = await Promise.all([
      request('/auth/refresh', { cookie: active.cookie }),
      request('/auth/refresh', { cookie: active.cookie }),
    ]);

    assert.deepEqual(refreshes.map(({ status }) => status).sort(), [200, 401]);

    const refreshed = refreshes.find(({ status }) => status === 200);

    await request('/auth/logout', {
      access: refreshed.data.accessToken,
      cookie: active.cookie,
      status: 401,
    });

    await request('/profile', {
      method: 'GET',
      access: refreshed.data.accessToken,
      status: 200,
    });

    await request('/auth/logout', {
      access: refreshed.data.accessToken,
      cookie: refreshed.cookie,
      status: 204,
    });
    await request('/auth/refresh', { cookie: refreshed.cookie, status: 401 });

    await request('/profile', {
      method: 'GET',
      access: refreshed.data.accessToken,
      status: 401,
    });

    const racingSession = await request('/auth/login', {
      body: { email: original, password },
      status: 200,
    });

    const [racingRefresh, racingLogout] = await Promise.all([
      request('/auth/refresh', { cookie: racingSession.cookie }),
      request('/auth/logout', {
        access: racingSession.data.accessToken,
        cookie: racingSession.cookie,
      }),
    ]);

    const refreshWon = racingRefresh.status === 200;

    assert.equal(racingRefresh.status, refreshWon ? 200 : 401);
    assert.equal(racingLogout.status, refreshWon ? 401 : 204);

    await request('/profile', {
      method: 'GET',
      access: racingSession.data.accessToken,
      status: refreshWon ? 200 : 401,
    });

    const second = await request('/auth/login', {
      body: { email: 'STUDENT@example.test', password },
      status: 200,
    });
    const access = second.data.accessToken;

    await request('/profile', { method: 'GET', access, status: 200 });
    await request('/profile/name', { method: 'PATCH', access, status: 400 });

    await request('/profile/name', {
      method: 'PATCH',
      access,
      raw: '{',
      status: 400,
    });

    await request('/profile/name', {
      method: 'PATCH',
      access,
      body: { name: 'A'.repeat(256) },
      status: 400,
    });

    const renamed = await request('/profile/name', {
      method: 'PATCH',
      access,
      body: { name: ' New name ' },
      status: 200,
    });

    assert.equal(renamed.data.user.name, 'New name');

    await request('/profile/email', {
      access,
      body: { email: nextEmail, password },
      status: 200,
    });

    const oldChange = mail.change;

    assert.deepEqual(mail.changeRequested, {
      oldEmail: original,
      newEmail: nextEmail,
    });

    const changes = await Promise.all([
      request('/profile/password', {
        method: 'PATCH',
        access,
        body: {
          oldPassword: password,
          password: nextPassword,
          confirmation: nextPassword,
        },
      }),
      request('/profile/password', {
        method: 'PATCH',
        access,
        body: {
          oldPassword: password,
          password: nextPassword,
          confirmation: nextPassword,
        },
      }),
    ]);

    assert.equal(changes.filter(({ status }) => status === 204).length, 1);
    assert.ok(changes.every(({ status }) => [204, 400, 401].includes(status)));

    await request('/auth/confirm-email-change', {
      body: { token: oldChange },
      status: 400,
    });
    await request('/profile', { method: 'GET', access, status: 401 });

    await request('/auth/forgot-password', {
      body: { email: original },
      status: 200,
    });

    const oldReset = mail.reset;
    const current = await request('/auth/login', {
      body: { email: original, password: nextPassword },
      status: 200,
    });

    const occupiedEmail = 'occupied@example.test';

    await request('/profile/email', {
      access: current.data.accessToken,
      body: { email: occupiedEmail, password: nextPassword },
      status: 200,
    });

    await request('/auth/register', {
      body: { name: 'Another student', email: occupiedEmail, password },
      status: 201,
    });

    await request('/auth/confirm-email-change', {
      body: { token: mail.change },
      status: 409,
    });

    await request('/profile/email', {
      access: current.data.accessToken,
      body: { email: nextEmail, password: nextPassword },
      status: 200,
    });

    await request('/auth/confirm-email-change', {
      body: { token: mail.change },
      status: 200,
    });

    await request('/auth/confirm-email-change', {
      body: { token: mail.change },
      status: 400,
    });
    assert.deepEqual(mail.notice, { oldEmail: original, newEmail: nextEmail });

    await request('/auth/reset-password', {
      body: {
        token: oldReset,
        password: resetPassword,
        confirmation: resetPassword,
      },
      status: 400,
    });

    await request('/auth/forgot-password', {
      body: { email: nextEmail },
      status: 200,
    });

    await request('/profile/email', {
      access: current.data.accessToken,
      body: { email: original, password: nextPassword },
      status: 200,
    });

    const resets = await Promise.all([
      request('/auth/reset-password', {
        body: {
          token: mail.reset,
          password: resetPassword,
          confirmation: resetPassword,
        },
      }),
      request('/auth/reset-password', {
        body: {
          token: mail.reset,
          password: resetPassword,
          confirmation: resetPassword,
        },
      }),
    ]);

    assert.deepEqual(resets.map(({ status }) => status).sort(), [200, 400]);

    await request('/auth/confirm-email-change', {
      body: { token: mail.change },
      status: 400,
    });
    await request('/auth/refresh', { cookie: current.cookie, status: 401 });

    await request('/profile', {
      method: 'GET',
      access: current.data.accessToken,
      status: 401,
    });

    await request('/auth/login', {
      body: { email: nextEmail, password: resetPassword },
      status: 200,
    });
  },
);
