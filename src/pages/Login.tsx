import { useState, type SubmitEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import './Login.css';

export default function Login() {
  console.log(import.meta.env.VITE_API_URL);
  const { login, user, loading } = useAuth();
  const navigate = useNavigate();
  const [studentNumber, setStudentNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (loading) {
    return (
      <main className="login-page">
        <p className="login-loading">Loading…</p>
      </main>
    );
  }
  if (user) return <Navigate to="/" replace />;

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    try {
      await login(studentNumber, password);
      navigate('/', { replace: true });
    } catch {
      setError('Invalid student number or code');
    }
  };

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={onSubmit}>
        <div className="login-head">
          <h1 className="login-title">Log in</h1>
          <p className="login-subtitle">Use your student number and the code you were given.</p>
        </div>

        <div className="login-field">
          <label htmlFor="login-student" className="login-label">Student number</label>
          <input
            id="login-student"
            value={studentNumber}
            onChange={e => setStudentNumber(e.target.value)}
            inputMode="numeric"
            maxLength={9}
            autoComplete="username"
            required
          />
        </div>

        <div className="login-field">
          <label htmlFor="login-code" className="login-label">Code</label>
          <input
            id="login-code"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </div>

        {error && <p role="alert" className="login-error">{error}</p>}

        <button type="submit" className="btn-primary login-submit">Log in</button>
      </form>
    </main>
  );
}