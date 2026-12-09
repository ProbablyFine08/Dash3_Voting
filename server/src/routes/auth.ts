import { Router } from 'express';
import argon2 from 'argon2';
import { supabase } from '../lib/supabase.js';
import { sha256, newToken } from '../lib/crypto.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();
const SESSION_MS = 2 * 60 * 60 * 1000;

router.post('/register', async (req, res) => {
  const { username, studentNumber, claimCode, password } = req.body ?? {};
  if (
    typeof username !== 'string' || !/^[A-Za-z0-9_.-]{3,30}$/.test(username) ||
    !/^\d{9}$/.test(studentNumber) ||
    typeof password !== 'string' || password.length < 8
  ) return res.status(400).json({ error: 'Invalid input' });

  const { data: row } = await supabase
    .from('roster').select('section, claim_code')
    .eq('student_number', studentNumber).maybeSingle();

  if (!row || row.section !== process.env.SECTION || row.claim_code !== String(claimCode ?? '').trim().toUpperCase()) {
    return res.status(403).json({ error: 'Not eligible' });   // same message for every failure
  }

  const { error } = await supabase.from('users').insert({
    username,
    student_number: studentNumber,
    password_hash: await argon2.hash(password),
  });
  if (error) {
    return res.status(error.code === '23505' ? 409 : 500)
      .json({ error: error.code === '23505' ? 'Already registered or username taken' : 'Server error' });
  }
  res.sendStatus(201);
});

router.post('/login', async (req, res) => {
  const { studentNumber, password } = req.body ?? {};

  // Edit 2: reject malformed input before touching the database
  if (!/^\d{9}$/.test(studentNumber) || typeof password !== 'string') {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const { data: user } = await supabase
    .from('users').select('id, username, password_hash')
    .eq('student_number', studentNumber).maybeSingle();

  if (!user || !(await argon2.verify(user.password_hash, password))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = newToken();
  await supabase.from('sessions').insert({
    token_hash: sha256(token),
    user_id: user.id,
    expires_at: new Date(Date.now() + SESSION_MS).toISOString(),
  });

  res.cookie('session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_MS,
  });
  res.json({ user: { username: user.username } });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: { username: (req as any).username } });
});

router.post('/logout', requireAuth, async (req, res) => {
  await supabase.from('sessions').delete().eq('token_hash', sha256(req.cookies.session));
  res.clearCookie('session');
  res.sendStatus(204);
});

export default router;