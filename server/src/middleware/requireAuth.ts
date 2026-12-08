import type { Request, Response, NextFunction } from 'express';
import { supabase } from '../lib/supabase.js';
import { sha256 } from '../lib/crypto.js';

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.session;
  if (!token) return res.sendStatus(401);

  const { data: s } = await supabase
    .from('sessions')
    .select('user_id, expires_at, users(username)')
    .eq('token_hash', sha256(token))
    .maybeSingle();

  if (!s || new Date(s.expires_at) < new Date()) return res.sendStatus(401);

  (req as any).userId = s.user_id;
  (req as any).username = (s as any).users?.username;
  next();
}