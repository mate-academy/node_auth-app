'use strict';

const express = require('express');
const { router } = require('./routes/authRoutes');
const { sessionMiddleware } = require('./config/session');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(sessionMiddleware);

app.use('/auth', router);

module.exports = { app };
