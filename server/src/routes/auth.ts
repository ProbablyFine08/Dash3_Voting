import { Router } from 'express';
import crypto from 'node:crypto';
import { supabase } from '../lib/supabase.js';
import { sha256, newToken } from '../lib/crypto.js';
import { requireAuth } from '../middleware/requireAuth.js';

const safeEqual = (a: string, b: string) =>
  crypto.timingSafeEqual(
    crypto.createHash('sha256').update(a).digest(),
    crypto.createHash('sha256').update(b).digest(),
  );

const router = Router();
const SESSION_MS = 2 * 60 * 60 * 1000;

router.post('/login', async (req, res) => {
  const { studentNumber, password } = req.body ?? {};
  if (!/^\d{9}$/.test(studentNumber) || typeof password !== 'string') {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  // 1. Is this student on the roster, in the right section, with the right code?
  const { data: row } = await supabase
    .from('roster').select('section, claim_code')
    .eq('student_number', studentNumber).maybeSingle();

  if (
    !row ||
    row.section !== process.env.SECTION ||
    !safeEqual(row.claim_code, password.trim().toUpperCase())
  ) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  // 2. Find the user row, or create it on first login
  let { data: user } = await supabase
    .from('users').select('id, username').eq('student_number', studentNumber).maybeSingle();

  if (!user) {
    await supabase.from('users')
      .insert({ student_number: studentNumber, username: studentNumber });
    ({ data: user } = await supabase
      .from('users').select('id, username').eq('student_number', studentNumber).maybeSingle());
  }
  if (!user) return res.status(500).json({ error: 'Server error' });

  // 3. Start the session (same as before)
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

export default router;