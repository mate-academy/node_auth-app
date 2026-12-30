import 'dotenv/config';
import { client } from './src/utils/db.js';
import './src/models/Token.js';
import './src/models/User.js';

client.sync({ force: true });
