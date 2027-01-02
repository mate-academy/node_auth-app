'use strict';

import 'dotenv/config';
import express from 'express';
import { authRouter } from './routes/auth.route.js';
import cors from 'cors';
import { userRouter } from './routes/user.route.js';
import { errorMiddleWare } from './middlewares/errorMiddleware.js';
import cookieParser from 'cookie-parser';
import { client } from './utils/db.js';

const PORT = process.env.PORT || 3005;

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use(
  cors({
    origin: process.env.CLIENT_HOST,
    credentials: true,
  }),
);

app.use(authRouter);
app.use('/users', userRouter);

app.use(errorMiddleWare);

async function start() {
  await client.sync();

  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log('server is running');
  });
}

start();
