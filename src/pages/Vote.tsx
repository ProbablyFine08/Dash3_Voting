import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.tsx";
import CandidateSelect from "../components/CandidateSelect.tsx";

type Candidate = { id: string; name: string };
type Position = { id: string; title: string; candidates?: Candidate[] };
type Election = {
  id: string;
  title: string;
  hasVoted: boolean;
  positions?: Position[];
};
type Pick = { first: string; second: string };

export default function Vote() {
  const { user, logout } = useAuth();
  const [elections, setElections] = useState<Election[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [picks, setPicks] = useState<Record<string, Pick>>({});
  const [message, setMessage] = useState("");

  const load = () =>
    fetch("/api/elections", { credentials: "include" })
      .then((r) => {
        if (!r.ok)
          throw new Error(`Could not load elections (error ${r.status})`);
        return r.json();
      })
      .then((d) => {
        setElections(d.elections ?? []);
        setLoadError("");
      })
      .catch((err) => {
        setLoadError(err.message);
        setElections([]);
      });

  useEffect(() => {
    load();
  }, []);

  const setPick = (positionId: string, which: keyof Pick, value: string) =>
    setPicks((prev) => {
      const cur = prev[positionId] ?? { first: "", second: "" };
      const next = { ...cur, [which]: value };
      if (which === "first" && next.second === value) next.second = "";
      return { ...prev, [positionId]: next };
    });

  const complete = (e: Election) => {
    const positions = e.positions ?? [];
    return (
      positions.length > 0 &&
      positions.every((p) => picks[p.id]?.first && picks[p.id]?.second)
    );
  };

  const submit = async (e: Election) => {
    if (!window.confirm("Submit your ballot? You cannot change it afterward."))
      return;
    const r = await fetch("/api/votes", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        electionId: e.id,
        picks: (e.positions ?? []).map((p) => ({
          positionId: p.id,
          first: picks[p.id].first,
          second: picks[p.id].second,
        })),
      }),
    });
    const d = await r.json().catch(() => ({}));
    setMessage(
      r.ok
        ? "Your ballot has been recorded. Thank you!"
        : (d.error ?? "Could not submit ballot"),
    );
    load();
  };

  return (
    <div>
      <header>
        <Link to="/">← Dashboard</Link> <span>Hi, {user?.username}</span>{" "}
        <button onClick={logout}>Log out</button>
      </header>

      <h1>Vote</h1>

      {message && <p role="status">{message}</p>}
      {loadError && <p role="alert">{loadError}</p>}
      {elections === null && <p>Loading…</p>}
      {elections?.length === 0 && !loadError && (
        <p>No election available yet.</p>
      )}

      {elections?.map((e) => (
        <section key={e.id}>
          <h2>{e.title}</h2>

          {e.hasVoted ? (
            <p>You have already voted in this election.</p>
          ) : (e.positions ?? []).length === 0 ? (
            <p>This election has no positions yet.</p>
          ) : (
            <>
              {(e.positions ?? []).map((p) => {
                const pick = picks[p.id] ?? { first: "", second: "" };
                const candidates = p.candidates ?? [];
                return (
                  <fieldset key={p.id}>
                    <legend>{p.title}</legend>

                    <CandidateSelect
                      label="1st pick"
                      options={candidates}
                      value={pick.first}
                      onChange={(id) => setPick(p.id, "first", id)}
                    />

                    <CandidateSelect
                      label="2nd pick"
                      options={candidates.filter((c) => c.id !== pick.first)}
                      value={pick.second}
                      onChange={(id) => setPick(p.id, "second", id)}
                    />
                  </fieldset>
                );
              })}

              <button disabled={!complete(e)} onClick={() => submit(e)}>
                Submit ballot
              </button>
            </>
          )}
        </section>
      ))}
    </div>
  );
}
