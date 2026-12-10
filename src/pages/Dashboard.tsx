import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import LiveStandings from '../components/LiveStandings.tsx';
import { API_URL } from '../lib/api.ts';
import './Dashboard.css';

type Election = {
  id: string;
  title: string;
  opens_at: string;
  closes_at: string;
  hasVoted: boolean;
};

function statusOf(e: Election): { text: string; done: boolean } {
  const now = new Date();
  if (e.hasVoted) return { text: 'You have voted ✓', done: true };
  if (now < new Date(e.opens_at))
    return { text: 'Opens ' + new Date(e.opens_at).toLocaleString('en-PH'), done: false };
  if (now > new Date(e.closes_at)) return { text: 'Voting closed', done: false };
  return { text: 'Open until ' + new Date(e.closes_at).toLocaleString('en-PH'), done: false };
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [elections, setElections] = useState<Election[] | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/api/elections`, { credentials: 'include' })
      .then(r => (r.ok ? r.json() : { elections: [] }))
      .then(d => setElections(d.elections ?? []))
      .catch(() => setElections([]));
  }, []);

  return (
    <main className="dash-page">
      <header className="dash-header">
        <h1 className="dash-title">Dashboard</h1>
        <div className="dash-user">
          <span className="dash-greeting">Hi, {user?.username}</span>
          <button onClick={logout}>Log out</button>
        </div>
      </header>

      <div className="dash-cards">
        <Link to="/vote" className="dash-card">
          <h2 className="dash-card-title">Vote</h2>
          {elections === null && <p className="dash-muted">Loading…</p>}
          {elections?.length === 0 && <p className="dash-muted">No election available yet.</p>}
          {elections?.map(e => {
            const s = statusOf(e);
            return (
              <div key={e.id} className="dash-election">
                <p className="dash-election-name">{e.title}</p>
                <p className={`dash-status ${s.done ? 'dash-status--done' : ''}`}>{s.text}</p>
              </div>
            );
          })}
        </Link>
      </div>

      <LiveStandings />
    </main>
  );
}