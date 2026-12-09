import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  const { data: elections, error } = await supabase
    .from('elections')
    .select('id, title, opens_at, closes_at, positions(id, title, sort_order, candidates(id, name))')
    .order('opens_at');
  if (error) return res.status(500).json({ error: 'Server error' });

  const { data: myVotes } = await supabase
    .from('votes')
    .select('positions!inner(election_id)')
    .eq('user_id', (req as any).userId);
  const voted = new Set((myVotes ?? []).map((v: any) => v.positions.election_id));

  res.json({
    elections: (elections ?? []).map((e: any) => ({
      ...e,
      hasVoted: voted.has(e.id),
      positions: [...e.positions].sort((a, b) => a.sort_order - b.sort_order),
    })),
  });
});

export default router;