import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { config } from './utils/config.js';
import { authRouter } from './routes/auth.route.js';
import { profileRouter } from './routes/profile.router.js';
import { errorMiddleware } from './middlewares/error.middleware.js';
import { ApiError } from './exceptions/api.error.js';

export const app = express();

app.disable('x-powered-by');

app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  res.set('X-Content-Type-Options', 'nosniff');
  next();
});
app.use(cors({ origin: config.clientOrigin, credentials: true }));

app.use((req, res, next) => {
  const origin = req.get('Origin');
  const browserRequest = origin || req.get('Sec-Fetch-Site');

  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    browserRequest &&
    origin !== config.clientOrigin
  ) {
    throw ApiError.forbidden('Request origin is not allowed');
  }

  next();
});
app.use(express.json({ limit: '16kb' }));
app.use(cookieParser());

app.use('/auth', authRouter);
app.use('/profile', profileRouter);
app.use((req, res) => res.status(404).json({ message: 'Not found' }));
app.use(errorMiddleware);
