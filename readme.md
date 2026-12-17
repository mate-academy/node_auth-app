# Auth application
Implement an application that allows user to:
- Register using name, email and password (only non authenticated)
  - Inform the users about the rules for a password and check them
  - send and activation email
- Actvation page (only non authenticated)
  - the user should be activated only after email confirmation
  - redirect to Profile after the activation
- Login with valid credentials (email and password) (only non authenticated)
  - If user is not active ask them to activate their email
  - Redirect to profile after login
- Logout (only authenticated)
  - Redirect to login after logging out
- Password reset (only non authenticated)
  - Ask for an email
  - Show email sent page
  - add Reset Password confirmation page (with `password` and `confirmation` fields that must be equal)
  - Show Success page with a link to login
- Profile page (only authenticated)
  - You can change a name
  - It allows to change a password (require an old one, `new password` and `confirmation`)
  - To change an email you should type the password, confirm the new email and notify the old email about the change
- 404 for all the other pages

## (Optional) Advanced tasks
- Implement Sign-up with Google, Facebook, Github (use Passport.js lib)
- Profile page should allow to add/remove any social account
- Add authentication to your Accounting App

## Local setup

Use Node.js 22, PostgreSQL, and an SMTP server or a local mail catcher.

1. Install the project dependencies with `npm ci`.
2. Copy `.env.example` to `.env`. Create an empty PostgreSQL database and a role with permissions to manage its schema. Set the database and SMTP settings in `.env`.
3. Generate an independent secret for each JWT variable. Run `openssl rand -hex 32` twice, keeping the results private.
4. Run `npm run db:migrate` and then `npm run dev`. The API listens on port 3005 by default.
5. Start the React client on port 5173. For local testing, keep the same hostname on both URLs (for example, `localhost`).

### Updating an existing database

Back up the database, stop the old API, and run `npm run db:migrate` before starting the new API. The migration command also works for an empty database and for databases created with the former sync command. It adds missing schema elements and leaves existing rows in place. The unique email index compares lowercase addresses. If an existing database contains emails that differ only by case, migration stops and the account owner must resolve the conflicting records before retrying. It never merges or deletes accounts.

Existing users sign in again after deployment because tokens issued before the upgrade lack the new session identifier. Restore the backup if a rollback must also restore the pre-upgrade schema.

### Sessions and email

Access tokens last 15 minutes. A session lasts at most 30 days from login or activation. Refresh rotates its token within that session. Logout revokes the current session, and changing or resetting a password revokes all sessions and pending account-change links. Confirmation of a new email invalidates password reset links for the old address and queues a notice to that address.

Activation links expire after 24 hours. Reset and email change links expire after 30 minutes. A new link replaces the prior link when a request is accepted. Activation resend and forgot-password requests send at most one new link per account per minute. The recovery responses are generic. Registration reports an existing account as a conflict. Activation, reset, and old-address notification emails are sent by the running API process after the database write. If mail delivery fails, activation and reset can be requested again after the cooldown. Email address change sends the confirmation before returning success.

For deployment, set `NODE_ENV=production`, use HTTPS and host the API and SPA on the same site, and set `CLIENT_HOST` to the exact SPA origin with no trailing slash. Set up SPA fallback and exclude full email-link URL paths from access logs. Rate limits use process memory and the address seen by Express. Place shared limits at the gateway for multiple instances and configure the proxy and its trust boundary for the deployment. Expired session rows can be removed with regular database maintenance.

## Checks

```sh
npm test
```

The PostgreSQL integration test requires an empty, disposable local database named `auth_test_*`. It refuses to run on a nonempty database and uses an in-memory mail capture.

```sh
AUTH_TEST_DB_HOST=127.0.0.1 AUTH_TEST_DB_NAME=auth_test_local \
AUTH_TEST_DB_USER=postgres npm run test:integration
```

Use `AUTH_TEST_DB_PORT` and `AUTH_TEST_DB_PASSWORD` if needed. Set `AUTH_TEST_ADOPT_SCHEMA=1` on a separate fresh test database to test adoption of the previous schema and preservation of an existing account.
