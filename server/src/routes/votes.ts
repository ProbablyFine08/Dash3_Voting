import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

router.post('/', requireAuth, async (req, res) => {
  const { electionId, candidateId } = req.body ?? {};

  const { data: election } = await supabase
    .from('elections').select('opens_at, closes_at').eq('id', electionId).maybeSingle();
  const now = new Date();
  if (!election || now < new Date(election.opens_at) || now > new Date(election.closes_at)) {
    return res.status(400).json({ error: 'Election is not open' });
  }

  const { data: cand } = await supabase
    .from('candidates').select('id').eq('id', candidateId).eq('election_id', electionId).maybeSingle();
  if (!cand) return res.status(400).json({ error: 'Invalid candidate' });

  const { error } = await supabase.from('votes').insert({
    election_id: electionId,
    candidate_id: candidateId,
    user_id: (req as any).userId,
  });
  if (error?.code === '23505') return res.status(409).json({ error: 'You already voted' });
  if (error) return res.status(500).json({ error: 'Server error' });

  res.sendStatus(201);
});

export default router;