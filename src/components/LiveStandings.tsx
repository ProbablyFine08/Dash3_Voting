import { useEffect, useState } from 'react';

type Row = {
  name: string; town: string | null; first: number; second: number;
  points: number; multiplier: number; score: number; leading: boolean;
};
type Pos = {
  id: string; title: string; seats: number; usesMultiplier: boolean;
  noVotes: boolean; tie: boolean; rows: Row[];
};
type Payload =
  | { visible: false }
  | { visible: true; eligible: number; ballots: number; positions: Pos[]; updatedAt: string };

export default function LiveStandings() {
  const [data, setData] = useState<Payload | null>(null);

  useEffect(() => {
    let stopped = false;
    const load = () => {
      if (document.hidden) return;                       // don't poll from a background tab
      fetch('/api/results', { credentials: 'include' })
        .then(r => (r.ok ? r.json() : { visible: false }))
        .then(d => { if (!stopped) setData(d); })
        .catch(() => {});
    };
    load();
    const timer = setInterval(load, 10_000);
    return () => { stopped = true; clearInterval(timer); };
  }, []);

  if (!data || !data.visible) return null;

  const pct = data.eligible ? Math.round((data.ballots / data.eligible) * 100) : 0;

  return (
    <section className="standings">
      <h2>Live standings</h2>
      <p className="turnout">
        {data.ballots} of {data.eligible} students have voted ({pct}%) · updated{' '}
        {new Date(data.updatedAt).toLocaleTimeString('en-PH')}
      </p>

      <div className="standings-grid">
        {data.positions.map(p => (
          <div key={p.id} className="standing-card">
            <h3>
              {p.title} <small>({p.seats} {p.seats === 1 ? 'seat' : 'seats'})</small>
            </h3>

            {p.noVotes ? (
              <p>No votes yet.</p>
            ) : (
              <>
                {p.tie && <p className="tie">Tie for the last seat. Decide a tie-break rule.</p>}
                <table>
                  <thead>
                    <tr>
                      <th>Candidate</th><th>1st</th><th>2nd</th><th>Pts</th>
                      {p.usesMultiplier && <th>×</th>}
                      <th>Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.rows.map(r => (
                      <tr key={r.name} className={r.leading ? 'leading' : ''}>
                        <td>
                          {r.leading && '🏆 '}{r.name}
                          {p.usesMultiplier && r.town && <small> · {r.town}</small>}
                        </td>
                        <td>{r.first}</td>
                        <td>{r.second}</td>
                        <td>{r.points}</td>
                        {p.usesMultiplier && <td>{r.multiplier}</td>}
                        <td><strong>{r.score}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}