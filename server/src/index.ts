import express from 'express';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';

import authRoutes from './routes/auth.js';
import voteRoutes from './routes/votes.js';
import electionRoutes from './routes/elections.js';
import resultsRoutes from './routes/results.js';

import cors from 'cors';

const app = express();

app.set('trust proxy', 1);

app.use(express.json());
app.use(cookieParser());

app.use(
  cors({
    origin: [
      'https://dash3vote.vercel.app',
      'https://dash3vote-c68e09w4r-probably-fine1.vercel.app',
    ],
    credentials: true,
  })
);

app.use('/api/results', resultsRoutes);

app.use('/api/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
}));

app.use('/api/auth/register', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
}));

app.use('/api/auth', authRoutes);
app.use('/api/votes', voteRoutes);
app.use('/api/elections', electionRoutes);

// Health check route
app.get('/', (_req, res) => {
  res.json({
    status: 'online',
    message: 'Dash3 Voting API running'
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on ${PORT}`);
});