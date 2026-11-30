'use strict';

const express = require('express');
const { router } = require('./routes/authRoutes');
const { sessionMiddleware } = require('./config/session');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(sessionMiddleware);

app.use('/', router); // см. пояснение ниже

// 404 для всех остальных путей: строго ПОСЛЕ роутера
app.use((req, res) => {
  res.status(404).send('<h1>404</h1><p>Page not found</p>');
});

// обработчик ошибок (4 аргумента обязательны)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  // eslint-disable-next-line no-console
  console.error(err);
  res.status(500).send('Internal server error');
});

module.exports = { app };
