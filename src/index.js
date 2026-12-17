'use strict';
/* eslint-disable no-console */

require('dotenv').config();

const path = require('path');
const express = require('express');
const session = require('express-session');
const { sequelize } = require('./db');
const { loadUser } = require('./middlewares/auth');
const { PASSWORD_RULES } = require('./utils/validation');
const authRouter = require('./routes/auth.routes');
const profileRouter = require('./routes/profile.routes');

const PORT = Number(process.env.PORT) || 3000;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(express.urlencoded({ extended: false }));

app.use(
  session({
    name: 'sid',
    secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: WEEK_MS,
    },
  }),
);

app.use(loadUser);

app.use((req, res, next) => {
  res.locals.passwordRules = PASSWORD_RULES.map((rule) => rule.message);
  res.locals.flash = req.session.flash || null;

  if (req.session.flash) {
    delete req.session.flash;
  }

  next();
});

app.use(authRouter);
app.use('/profile', profileRouter);

app.use((req, res) => {
  res.status(404).render('404');
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).render('message', {
    title: 'Something went wrong',
    message: 'Please try again later.',
  });
});

async function start() {
  await sequelize.sync();

  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  start().catch((err) => {
    console.error('Failed to start the server:', err);
    process.exit(1);
  });
}

module.exports = { app };
