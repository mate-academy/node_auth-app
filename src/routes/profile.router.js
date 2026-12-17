'use strict';

const express = require('express');
const profileController = require('../controllers/profile.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { catchError } = require('../utils/catchError');

const profileRouter = express.Router();

profileRouter.use(requireAuth);

profileRouter.get('/', profileController.show);
profileRouter.post('/name', catchError(profileController.updateName));
profileRouter.post('/password', catchError(profileController.updatePassword));
profileRouter.post('/email', catchError(profileController.updateEmail));

module.exports = {
  profileRouter,
};
