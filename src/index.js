import 'dotenv/config';
import express from 'express';
import { sequelize } from './db.js';
import './models/user.js';
import { authRouter } from './routes/auth.route.js';
import cookieParser from 'cookie-parser';
import { attachUser } from './middlewares/auth.middleware.js';

const PORT = process.env.PORT || 3005;
const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(attachUser);
app.use(authRouter);

await sequelize.sync({ alter: true });

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Server running on ${PORT}`);
});
