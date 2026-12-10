import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import CandidateSelect from '../components/CandidateSelect.tsx';
import { API_URL } from '../lib/api.ts';
import './Vote.css';

type Candidate = { id: string; name: string };
type Position = { id: string; title: string; candidates?: Candidate[] };
type Election = { id: string; title: string; hasVoted: boolean; positions?: Position[] };
type Pick = { first: string; second: string };
type Banner = { text: string; ok: boolean };

export default function Vote() {
  const { user, logout } = useAuth();
  const [elections, setElections] = useState<Election[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [picks, setPicks] = useState<Record<string, Pick>>({});
  const [banner, setBanner] = useState<Banner | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const load = () =>
    fetch(`${API_URL}/api/elections`, { credentials: 'include' })
      .then(r => {
        if (!r.ok) throw new Error(`Could not load elections (error ${r.status})`);
        return r.json();
      })
      .then(d => { setElections(d.elections ?? []); setLoadError(''); })
      .catch(err => { setLoadError(err.message); setElections([]); });

  useEffect(() => { load(); }, []);

  const setPick = (positionId: string, which: keyof Pick, value: string) =>
    setPicks(prev => {
      const cur = prev[positionId] ?? { first: '', second: '' };
      const next = { ...cur, [which]: value };
      if (which === 'first' && next.second === value) next.second = '';
      return { ...prev, [positionId]: next };
    });

  const complete = (e: Election) => {
    const positions = e.positions ?? [];
    return positions.length > 0 && positions.every(p => picks[p.id]?.first && picks[p.id]?.second);
  };

  const missing = (e: Election) =>
    (e.positions ?? [])
      .filter(p => !(picks[p.id]?.first && picks[p.id]?.second))
      .map(p => p.title);

  const submit = async (e: Election) => {
    setSubmitting(true);
    setBanner(null);
    try {
      const r = await fetch(`${API_URL}/api/votes`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          electionId: e.id,
          picks: (e.positions ?? []).map(p => ({
            positionId: p.id,
            first: picks[p.id].first,
            second: picks[p.id].second,
          })),
        }),
      });
      const d = await r.json().catch(() => ({}));
      setBanner({
        ok: r.ok,
        text: r.ok
          ? 'Your ballot has been recorded. Thank you!'
          : d.error ?? `Could not submit ballot (error ${r.status})`,
      });
      await load();
    } catch {
      setBanner({ ok: false, text: 'Could not reach the server. Check your connection and try again.' });
    } finally {
      setSubmitting(false);
      setConfirming(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <main className="vote-page">
      <header className="vote-header">
        <Link to="/" className="vote-back">← Dashboard</Link>
        <div className="vote-user">
          <span className="vote-greeting">Hi, {user?.username}</span>
          <button onClick={logout}>Log out</button>
        </div>
      </header>

      <h1 className="vote-title">Vote</h1>

      {banner && (
        <p
          role={banner.ok ? 'status' : 'alert'}
          className={`vote-banner ${banner.ok ? 'vote-banner--ok' : 'vote-banner--error'}`}
        >
          {banner.text}
        </p>
      )}
      {loadError && <p role="alert" className="vote-banner vote-banner--error">{loadError}</p>}
      {elections === null && <p className="vote-empty">Loading…</p>}
      {elections?.length === 0 && !loadError && <p className="vote-empty">No election available yet.</p>}

      {elections?.map(e => (
        <section key={e.id} className="vote-election">
          <h2 className="vote-election-title">{e.title}</h2>

          {e.hasVoted ? (
            <p className="vote-done">You have already voted in this election. ✓</p>
          ) : (e.positions ?? []).length === 0 ? (
            <p className="vote-empty">This election has no positions yet.</p>
          ) : (
            <>
              {(e.positions ?? []).map(p => {
                const pick = picks[p.id] ?? { first: '', second: '' };
                const candidates = p.candidates ?? [];
                return (
                  <div key={p.id} role="group" aria-labelledby={`pos-${p.id}`} className="vote-position">
                    <h3 id={`pos-${p.id}`} className="vote-position-title">{p.title}</h3>
                    <div className="vote-picks">
                      <CandidateSelect
                        label="1st pick"
                        options={candidates}
                        value={pick.first}
                        onChange={id => setPick(p.id, 'first', id)}
                      />
                      <CandidateSelect
                        label="2nd pick"
                        options={candidates.filter(c => c.id !== pick.first)}
                        value={pick.second}
                        onChange={id => setPick(p.id, 'second', id)}
                      />
                    </div>
                  </div>
                );
              })}

              <div className="vote-actions">
                {missing(e).length > 0 && (
                  <p className="vote-missing">Still needed: {missing(e).join(', ')}</p>
                )}

                {!confirming ? (
                  <button
                    className="btn-primary"
                    disabled={!complete(e) || submitting}
                    onClick={() => setConfirming(true)}
                  >
                    Review &amp; submit
                  </button>
                ) : (
                  <div className="vote-confirm">
                    <p>Submit your ballot? You cannot change it afterward.</p>
                    <div className="vote-confirm-buttons">
                      <button className="btn-primary" disabled={submitting} onClick={() => submit(e)}>
                        {submitting ? 'Submitting…' : 'Yes, submit'}
                      </button>
                      <button disabled={submitting} onClick={() => setConfirming(false)}>
                        Go back
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      ))}
    </main>
  );
}