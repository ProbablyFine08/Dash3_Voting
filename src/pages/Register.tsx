import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API_URL } from '../lib/api.ts';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', studentNumber: '', claimCode: '', password: '' });
  const [error, setError] = useState('');

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const r = await fetch(`${API_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (r.ok) return navigate('/login');
    const d = await r.json().catch(() => ({}));
    setError(d.error ?? 'Registration failed');
  };

  return (
    <form onSubmit={onSubmit}>
      <h2>Register</h2>
      <input placeholder="Username" value={form.username} onChange={set('username')} required />
      <input placeholder="Student number" value={form.studentNumber} onChange={set('studentNumber')}
             inputMode="numeric" maxLength={9} required />
      <input placeholder="Claim code" value={form.claimCode} onChange={set('claimCode')} required />
      <input type="password" placeholder="Password (8+ characters)" value={form.password}
             onChange={set('password')} minLength={8} required />
      <button type="submit">Create account</button>
      {error && <p role="alert">{error}</p>}
      <p>Already registered? <Link to="/login">Log in</Link></p>
    </form>
  );
}