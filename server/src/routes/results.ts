import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

const adminNumbers = () =>
  (process.env.ADMIN_STUDENT_NUMBERS ?? '').split(',').map(s => s.trim()).filter(Boolean);

router.get('/', requireAuth, async (req, res) => {
  // who is asking?
  const { data: me } = await supabase
    .from('users').select('student_number').eq('id', (req as any).userId).maybeSingle();

  const everyone = process.env.RESULTS_VISIBILITY === 'everyone';
  if (!everyone && !adminNumbers().includes(me?.student_number ?? '')) {
    return res.json({ visible: false });
  }

  const [resultsQ, positionsQ, rosterQ] = await Promise.all([
    supabase.from('results').select('*'),
    supabase.from('positions').select('id, sort_order, uses_multiplier'),
    supabase.from('roster').select('*', { count: 'exact', head: true }),
  ]);
  if (resultsQ.error || !resultsQ.data) {
    console.error('results query failed:', resultsQ.error);
    return res.status(500).json({ error: 'Server error' });
  }

  const meta = new Map((positionsQ.data ?? []).map((p: any) => [p.id, p]));
  const grouped: Record<string, any[]> = {};
  for (const r of resultsQ.data) (grouped[r.position_id] ??= []).push(r);

  const positions = Object.entries(grouped)
    .map(([id, list]) => {
      const seats = Number(list[0].seats);
      const noVotes = list.every(r => Number(r.raw_points) === 0);
      const leaders = noVotes ? [] : list.filter(r => Number(r.place) <= seats);

      const sorted = [...list].sort(
        (a, b) =>
          Number(b.final_score) - Number(a.final_score) ||
          Number(b.first_picks) - Number(a.first_picks) ||
          String(a.name).localeCompare(String(b.name))
      );

      return {
        id,
        title: list[0].position as string,
        seats,
        sortOrder: Number(meta.get(id)?.sort_order ?? 0),
        usesMultiplier: !!meta.get(id)?.uses_multiplier,
        noVotes,
        tie: leaders.length > seats,                       // more people tied for the seats than seats available
        ballots: list.reduce((s, r) => s + Number(r.first_picks), 0),
        rows: sorted.slice(0, Math.max(5, leaders.length)).map(r => ({
          name: r.name as string,
          town: (r.town ?? null) as string | null,
          first: Number(r.first_picks),
          second: Number(r.second_picks),
          points: Number(r.raw_points),
          multiplier: Number(r.multiplier),
          score: Math.round(Number(r.final_score) * 1000) / 1000,
          leading: !noVotes && Number(r.place) <= seats,
        })),
      };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);

  res.json({
    visible: true,
    eligible: rosterQ.count ?? 0,
    ballots: positions[0]?.ballots ?? 0,   // one 1st pick per ballot, so this equals ballots cast
    positions,
    updatedAt: new Date().toISOString(),
  });
});

export default router;