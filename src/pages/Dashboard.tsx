import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.tsx";
import LiveStandings from "../components/LiveStandings.tsx";

type Election = {
  id: string;
  title: string;
  opens_at: string;
  closes_at: string;
  hasVoted: boolean;
};

function statusOf(e: Election) {
  const now = new Date();
  if (e.hasVoted) return "You have voted ✓";
  if (now < new Date(e.opens_at))
    return "Opens " + new Date(e.opens_at).toLocaleString("en-PH");
  if (now > new Date(e.closes_at)) return "Voting closed";
  return "Open until " + new Date(e.closes_at).toLocaleString("en-PH");
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [elections, setElections] = useState<Election[] | null>(null);

  useEffect(() => {
    fetch("/api/elections", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : { elections: [] }))
      .then((d) => setElections(d.elections ?? []))
      .catch(() => setElections([]));
  }, []);

  return (
    <div className="dashboard">
      <header className="dash-header">
        <h1>Dashboard</h1>
        <div>
          <span>Hi, {user?.username}</span>{" "}
          <button onClick={logout}>Log out</button>
        </div>
      </header>

      <div className="cards">
        <Link to="/vote" className="card">
          <h2>Vote</h2>
          {elections === null && <p>Loading…</p>}
          {elections?.length === 0 && <p>No election available yet.</p>}
          {elections?.map((e) => (
            <p key={e.id}>
              <strong>{e.title}</strong>
              <br />
              {statusOf(e)}
            </p>
          ))}
        </Link>
      </div>
      <LiveStandings />
    </div>
  );
}
