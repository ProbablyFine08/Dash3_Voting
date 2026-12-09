import { useState, type SubmitEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';

export default function Login() {
  // 1. all hooks first
  const { login, user, loading } = useAuth();
  const navigate = useNavigate();
  const [studentNumber, setStudentNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // 2. redirects after the hooks
  if (loading) return <p>Loading…</p>;
  if (user) return <Navigate to="/" replace />;

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    try {
      await login(studentNumber, password);
      navigate('/', { replace: true });
    } catch {
      setError('Invalid student number or password');
    }
  };

  return (
    <form onSubmit={onSubmit}>
      <h2>Login</h2>
      <input
        placeholder="Student number"
        value={studentNumber}
        onChange={e => setStudentNumber(e.target.value)}
        inputMode="numeric"
        maxLength={9}
        required
      />
      <input
        type="password"
        placeholder="Your code"
        value={password}
        onChange={e => setPassword(e.target.value)}
        required
      />
      <button type="submit">Log in</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}