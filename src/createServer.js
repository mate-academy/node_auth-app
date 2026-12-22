'use strict';

import express from 'express';
import { authRouter } from './routes/auth.route.js';
import { usersRouter } from './routes/user.route.js';
import { errorMiddleware } from './middlewares/error.middleware.js';
import cookieParser from 'cookie-parser';
import cors from 'cors';

export const createServer = () => {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_URL,
      credentials: true,
    }),
  );
  app.use(cookieParser());
  app.use(express.json());

  app.use('/auth', authRouter);
  app.use('/users', usersRouter);

  app.use(errorMiddleware);

  return app;
};
