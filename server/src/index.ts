import express from 'express';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import voteRoutes from './routes/votes.js';
import electionRoutes from './routes/elections.js';
import resultsRoutes from './routes/results.js';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/results', resultsRoutes);

app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }));
app.use('/api/auth/register', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }));
app.set('trust proxy', 1);
app.use('/api/elections', electionRoutes);

app.use('/api/auth', authRoutes);
app.use('/api/votes', voteRoutes);

app.listen(Number(process.env.PORT) || 3000, () =>
  console.log(`API on http://localhost:${process.env.PORT || 3000}`));