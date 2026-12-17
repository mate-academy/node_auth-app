'use strict';

const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const { authRouter } = require('./routes/auth.router');
const { profileRouter } = require('./routes/profile.router');
const { loadUser } = require('./middlewares/auth.middleware');
const { catchError } = require('./utils/catchError');
const { PASSWORD_RULES } = require('./utils/validation');

const createServer = () => {
  const app = express();

  app.disable('x-powered-by');
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));
  app.locals.passwordRules = PASSWORD_RULES.map((rule) => rule.text);

  app.use(express.static(path.join(__dirname, 'public')));
  app.use(express.urlencoded({ extended: false }));
  app.use(cookieParser());
  app.use(catchError(loadUser));

  app.use(authRouter);
  app.use('/profile', profileRouter);

  app.use((req, res) => {
    res.status(404).render('message', {
      title: 'Page not found',
      text: 'There is no such page.',
      link: { href: '/', label: 'Go to the main page' },
    });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    // eslint-disable-next-line no-console
    console.error(error);

    res.status(500).render('message', {
      title: 'Something went wrong',
      text: 'Please try again a bit later.',
      link: { href: '/', label: 'Go to the main page' },
    });
  });

  return app;
};

module.exports = {
  createServer,
};
