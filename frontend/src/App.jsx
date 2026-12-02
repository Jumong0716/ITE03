import { useEffect, useState } from 'react';
import api from './api';
import StudentApp from './StudentApp';
import './App.css';
import './account.css';

export default function App() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '', email: '', password: '', password_confirmation: ''
  });
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showRecords, setShowRecords] = useState(false);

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
      setShowRecords(false);
      setMode('login');
    }
  };

  // Student records page (only after login)
  if (user && showRecords) {
    return <StudentApp user={user} onBack={() => setShowRecords(false)} />;
  }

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
            <p><strong>Role:</strong> {user.role}</p>
          </div>

          {user.role === 'admin' ? (
            <div className="role-panel admin">
              <h2>Admin Controls</h2>
              <p>You can create, update, and delete student records.</p>
            </div>
          ) : (
            <div className="role-panel user">
              <p>You have read-only access to student records.</p>
            </div>
          )}

          <div className="card-actions">
            <button className="btn-records" onClick={() => setShowRecords(true)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M3 10h18M9 4v16" />
              </svg>
              <span>Open Student Records</span>
              <svg className="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
            <button className="btn" onClick={handleLogout}>Logout</button>
          </div>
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