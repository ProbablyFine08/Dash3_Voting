import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

router.post('/', requireAuth, async (req, res) => {
  const { electionId, picks } = req.body ?? {};
  if (typeof electionId !== 'string' || !Array.isArray(picks)) {
    return res.status(400).json({ error: 'Invalid ballot' });
  }

  const { data: election } = await supabase
    .from('elections')
    .select('opens_at, closes_at, positions(id, candidates(id))')
    .eq('id', electionId).maybeSingle();

  const now = new Date();
  if (!election || now < new Date(election.opens_at) || now > new Date(election.closes_at)) {
    return res.status(400).json({ error: 'Election is not open' });
  }

  const positions = election.positions as { id: string; candidates: { id: string }[] }[];
  if (picks.length !== positions.length) {
    return res.status(400).json({ error: 'Please vote for every position' });
  }

  const userId = (req as any).userId;
  const seen = new Set<string>();
  const rows: any[] = [];

  for (const pick of picks) {
    const pos = positions.find(p => p.id === pick?.positionId);
    const valid = new Set(pos?.candidates.map(c => c.id));
    if (
      !pos || seen.has(pos.id) ||
      pick.first === pick.second ||
      !valid.has(pick.first) || !valid.has(pick.second)
    ) return res.status(400).json({ error: 'Invalid ballot' });

    seen.add(pos.id);
    rows.push(
      { position_id: pos.id, candidate_id: pick.first,  user_id: userId, rank: 1 },
      { position_id: pos.id, candidate_id: pick.second, user_id: userId, rank: 2 },
    );
  }

  const { error } = await supabase.from('votes').insert(rows);
  if (error?.code === '23505') return res.status(409).json({ error: 'You already voted' });
  if (error) return res.status(500).json({ error: 'Server error' });

  res.sendStatus(201);
});

export default router;