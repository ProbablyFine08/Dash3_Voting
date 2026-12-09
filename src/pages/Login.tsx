import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [studentNumber, setStudentNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const onSubmit = async (e: FormEvent) => {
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
      <input placeholder="Student number" value={studentNumber}
             onChange={e => setStudentNumber(e.target.value)} inputMode="numeric" maxLength={9} required />
      <input type="password" placeholder="Password" value={password}
             onChange={e => setPassword(e.target.value)} required />
      <button type="submit">Log in</button>
      {error && <p role="alert">{error}</p>}
      <p>No account yet? <Link to="/register">Register</Link></p>
    </form>
  );
}