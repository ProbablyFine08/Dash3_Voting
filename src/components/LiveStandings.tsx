import { useEffect, useState } from 'react';
import { API_URL } from '../lib/api.ts';
import './LiveStandings.css';

type Row = {
  name: string;
  town: string | null;
  first: number;
  second: number;
  points: number;
  multiplier: number;
  score: number;
  leading: boolean;
};

type Pos = {
  id: string;
  title: string;
  seats: number;
  usesMultiplier: boolean;
  noVotes: boolean;
  tie: boolean;
  rows: Row[];
};

type Payload =
  | { visible: false }
  | { visible: true; eligible: number; ballots: number; positions: Pos[]; updatedAt: string };

export default function LiveStandings() {
  const [data, setData] = useState<Payload | null>(null);

  useEffect(() => {
    let stopped = false;

    const load = () => {
      if (document.hidden) return;                        // skip polling from a background tab
      fetch(`${API_URL}/api/results`, { credentials: 'include' })
        .then(r => (r.ok ? r.json() : { visible: false }))
        .then(d => { if (!stopped) setData(d); })
        .catch(() => {});                                 // keep showing the last good data
    };

    load();
    const timer = setInterval(load, 10_000);              // refresh every 10 seconds
    return () => { stopped = true; clearInterval(timer); };
  }, []);

  // students who aren't allowed to see standings get nothing rendered
  if (!data || !data.visible) return null;

  const pct = data.eligible ? Math.round((data.ballots / data.eligible) * 100) : 0;

  return (
    <section className="ls">
      <h2 className="ls-title">Live standings</h2>

      <div>
        <p className="ls-turnout">
          {data.ballots} of {data.eligible} students have voted ({pct}%) · updated{' '}
          {new Date(data.updatedAt).toLocaleTimeString('en-PH')}
        </p>
        <div className="ls-bar" aria-hidden="true">
          <div className="ls-bar-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="ls-grid">
        {data.positions.map(p => (
          <div key={p.id} className="ls-card">
            <h3 className="ls-card-title">
              {p.title}{' '}
              <span className="ls-seats">
                ({p.seats} {p.seats === 1 ? 'seat' : 'seats'})
              </span>
            </h3>

            {p.noVotes ? (
              <p className="ls-empty">No votes yet.</p>
            ) : (
              <>
                {p.tie && (
                  <p className="ls-tie">Tie for the last seat. Decide a tie-break rule.</p>
                )}
                <div className="ls-table-wrap">
                  <table className="ls-table">
                    <thead>
                      <tr>
                        <th>Candidate</th>
                        <th>1st</th>
                        <th>2nd</th>
                        <th>Pts</th>
                        {p.usesMultiplier && <th>×</th>}
                        <th>Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {p.rows.map(r => (
                        <tr key={r.name} className={r.leading ? 'ls-row--leading' : ''}>
                          <td>
                            <span className="ls-name">
                              {r.leading && '🏆 '}{r.name}
                            </span>
                            {p.usesMultiplier && r.town && (
                              <span className="ls-town"> · {r.town}</span>
                            )}
                          </td>
                          <td>{r.first}</td>
                          <td>{r.second}</td>
                          <td>{r.points}</td>
                          {p.usesMultiplier && <td>{r.multiplier}</td>}
                          <td className="ls-score">{r.score}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}