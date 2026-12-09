import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';

type Election = {
  id: string;
  title: string;
  hasVoted: boolean;
  candidates: { id: string; name: string }[];
};

export default function Vote() {
  const { user, logout } = useAuth();
  const [elections, setElections] = useState<Election[]>([]);
  const [message, setMessage] = useState('');

  const load = () =>
    fetch('/api/elections', { credentials: 'include' })
      .then(r => r.json())
      .then(d => setElections(d.elections ?? []));

  useEffect(() => { load(); }, []);

  const cast = async (electionId: string, candidateId: string) => {
    const r = await fetch('/api/votes', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ electionId, candidateId }),
    });
    const d = await r.json().catch(() => ({}));
    setMessage(r.ok ? 'Vote recorded!' : d.error ?? 'Could not vote');
    load();
  };

  return (
    <div>
      <header>
        <span>Hi, {user?.username}</span>
        <button onClick={logout}>Log out</button>
      </header>

      {message && <p role="status">{message}</p>}

      {elections.map(e => (
        <section key={e.id}>
          <h3>{e.title}</h3>
          {e.hasVoted ? (
            <p>You have already voted in this election.</p>
          ) : (
            e.candidates.map(c => (
              <button key={c.id} onClick={() => cast(e.id, c.id)}>{c.name}</button>
            ))
          )}
        </section>
      ))}
    </div>
  );
}