import { useEffect, useState } from 'react';
import api from './api';
import './App.css';

export default function App() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '', email: '', password: '', password_confirmation: ''
  });
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setLoading(true);

    try {
      const endpoint = mode === 'register' ? '/register' : '/login';
      const response = await api.post(endpoint, form);

      localStorage.setItem('auth_token', response.data.token);
      setUser(response.data.user);
      setMessage(response.data.message);
      setForm({
        name: '', email: '', password: '', password_confirmation: ''
      });
    } catch (err) {
      const data = err.response?.data;
      setError(
        data?.message ||
        Object.values(data?.errors || {}).flat().join(' ') ||
        'Authentication failed. Please check your details.'
      );
    } finally {
      setLoading(false);
    }
  };

  const loadUser = async () => {
    try {
      const response = await api.get('/user');
      setUser(response.data);
    } catch {
      localStorage.removeItem('auth_token');
      setUser(null);
    }
  };

  useEffect(() => {
    if (localStorage.getItem('auth_token')) {
      loadUser();
    }
  }, []);

  const handleLogout = async () => {
    try {
      await api.post('/logout');
      setMessage('You have logged out successfully.');
    } catch {
      setError('Logout request failed.');
    } finally {
      localStorage.removeItem('auth_token');
      setUser(null);
      setMode('login');
    }
  };

  if (user) {
    return (
      <main className="container">
        <section className="card">
          <div className="brand-row">
            <span className="logo">V</span>
            <span>Veritas</span>
          </div>
          <div className="avatar">{(user.name || '?')[0].toUpperCase()}</div>
          <h1>Welcome!</h1>
          <p>You are successfully authenticated.</p>
          <div className="user-info">
            <p><strong>Name:</strong> {user.name}</p>
            <p><strong>Email:</strong> {user.email}</p>
          </div>
          <button className="btn solid" onClick={handleLogout}>Logout</button>
        </section>
      </main>
    );
  }

  return (
    <main className="container">
      <section className="card">
        <div className="brand-row">
          <span className="logo">V</span>
          <span>Veritas</span>
        </div>
        <h1>{mode === 'login' ? 'Login' : 'Create Account'}</h1>
        <p>React and Laravel Authentication</p>

        {message && <p className="success">{message}</p>}
        {error && <p className="error">{error}</p>}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <input
              name="name"
              placeholder="Full name"
              value={form.name}
              onChange={handleChange}
              required
            />
          )}

          <input
            type="email"
            name="email"
            placeholder="Email address"
            value={form.email}
            onChange={handleChange}
            required
          />

          <input
            type="password"
            name="password"
            placeholder="Password (minimum 8 characters)"
            value={form.password}
            onChange={handleChange}
            required
          />

          {mode === 'register' && (
            <input
              type="password"
              name="password_confirmation"
              placeholder="Confirm password"
              value={form.password_confirmation}
              onChange={handleChange}
              required
            />
          )}

          <button className="btn solid" type="submit" disabled={loading}>
            {loading ? 'Please wait...' :
              mode === 'login' ? 'Login' : 'Register'}
          </button>
        </form>

        <p className="switch">
          {mode === 'login'
            ? "Don't have an account?"
            : 'Already have an account?'}
          {' '}
          <button
            className="link"
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError('');
              setMessage('');
            }}
          >
            {mode === 'login' ? 'Register' : 'Login'}
          </button>
        </p>
      </section>
    </main>
  );
}