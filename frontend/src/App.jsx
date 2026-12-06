import { useEffect, useRef, useState } from 'react';
import api from './api';
import StudentApp from './StudentApp';
import BookCover from './BookCover';
import './App.css';
import './account.css';

// Must match --flip-ms in App.css
const FLIP_MS = 1000;
// How many vertical strips the turning page is cut into so it can bend
const SEGMENTS = 10;

function BrandPanel() {
  return (
    <header className="auth-brand">
      <div className="brand-row">
        <span className="logo">H</span>
        <span>Hogwarts</span>
      </div>
      <p>Student register</p>
    </header>
  );
}

function AuthBook() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '', email: '', password: '', password_confirmation: ''
  });
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showRecords, setShowRecords] = useState(false);
  const [flip, setFlip] = useState('');     // '' | 'to-login' | 'to-register' while the page is turning
  const [leafW, setLeafW] = useState(0);    // width of the turning page in px (for the bending strips)
  const flipTimer = useRef(null);
  const leafRef = useRef(null);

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
    return () => clearTimeout(flipTimer.current);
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
      <main className="auth-screen">
        <BrandPanel />
        <section className="auth-panel">
          <div className="auth-form">
            <div className="avatar-sq">{(user.name || '?')[0].toUpperCase()}</div>
            <h1>Welcome, {user.name}</h1>
            <p className="lead">You are signed in.</p>

            <div className="user-info">
              <p><strong>Name</strong> <span>{user.name}</span></p>
              <p><strong>Email</strong> <span>{user.email}</span></p>
              <p><strong>Role</strong> <span>{user.role}</span></p>
            </div>

            {user.role === 'admin' ? (
              <div className="role-panel admin">
                <h2>Administrator</h2>
                <p>You can create, update, and delete student records.</p>
              </div>
            ) : (
              <div className="role-panel user">
                <p>You have read-only access to student records.</p>
              </div>
            )}

            <div className="card-actions">
              <button className="btn-records" onClick={() => setShowRecords(true)}>
                <span>Open student records</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
              <button className="btn" onClick={handleLogout}>Log out</button>
            </div>
          </div>
        </section>
      </main>
    );
  }

  const switchMode = (key) => {
    // ignore the current side and clicks while a page is mid-turn
    if (key === mode || flip) return;

    setError('');
    setMessage('');
    setMode(key);

    // phones / reduced-motion: no 3D turn, so nothing to lock
    const noMotion = window.matchMedia(
      '(max-width: 760px), (prefers-reduced-motion: reduce)'
    ).matches;
    if (noMotion) return;

    setLeafW(leafRef.current ? leafRef.current.offsetWidth : 0);
    setFlip(`to-${key}`);
    flipTimer.current = setTimeout(() => setFlip(''), FLIP_MS);
  };

  // While turning, the page is rebuilt as a chain of thin strips, each hinged
  // on the one before it, so the sheet can curl instead of staying rigid.
  // (Strips are visual copies only: inert + hidden from screen readers.)
  const curlStrips = (i = 0) => {
    if (i >= SEGMENTS) return null;
    const segW = leafW / SEGMENTS;
    const faceW = segW + 0.75; // tiny overlap hides hairline seams between strips
    return (
      <div
        className="seg"
        key={i}
        style={{ width: segW, left: i === 0 ? 0 : '100%' }}
        aria-hidden="true"
        inert=""
      >
        <div className="face face-front" style={{ width: faceW }}>
          <div className="slice page page-right" style={{ width: leafW, transform: `translateX(${-i * segW}px)` }}>
            {formPage('register')}
          </div>
        </div>
        <div className="face face-back" style={{ width: faceW }}>
          <div className="slice page page-left" style={{ width: leafW, transform: `translateX(${-(SEGMENTS - 1 - i) * segW}px)` }}>
            {formPage('login')}
          </div>
        </div>
        {curlStrips(i + 1)}
      </div>
    );
  };

  // one labelled line on the parchment
  const field = (label, props) => (
    <label className="field">
      <span>{label}</span>
      <input {...props} value={form[props.name]} onChange={handleChange} required />
    </label>
  );

  const formPage = (formMode) => {
    const active = mode === formMode;
    return (
      <div className="auth-form">
        <h1>{formMode === 'login' ? 'Sign in' : 'Create account'}</h1>
        <span className="orn" aria-hidden="true"><i /><b>✦</b><i /></span>
        <p className="lead">
          {formMode === 'login'
            ? 'Enter your details to open the register.'
            : 'Register to request access to student records.'}
        </p>

        {active && message && <p className="success">{message}</p>}
        {active && error && <p className="error">{error}</p>}

        <form onSubmit={handleSubmit}>
          {formMode === 'register' && field('Full name', { name: 'name', placeholder: 'e.g. Harry Potter', autoComplete: 'name' })}
          {field('Email address', { type: 'email', name: 'email', placeholder: 'you@example.com', autoComplete: 'email' })}
          {field('Password', {
            type: 'password', name: 'password', placeholder: 'At least 8 characters',
            autoComplete: formMode === 'register' ? 'new-password' : 'current-password'
          })}
          {formMode === 'register' && field('Confirm password', {
            type: 'password', name: 'password_confirmation', placeholder: 'Repeat your password', autoComplete: 'new-password'
          })}

          <button className="btn solid" type="submit" disabled={loading || !active}>
            {loading && active ? 'Please wait...' :
              formMode === 'login' ? 'Sign in' : 'Register'}
          </button>
        </form>
      </div>
    );
  };

  // The welcome page that shows while the other side of the book holds the form
  const introPage = (visibleIn) => (
    <div className="intro" aria-hidden={mode !== visibleIn}>
      <span className="intro-rule" aria-hidden="true" />
      <h2>Start your journey at Hogwarts</h2>
      <p className="intro-text">
        Every great story begins with a single page. Enroll new students,
        find any record in seconds, and keep the whole register in order.
      </p>
      <ul className="intro-list">
        <li>Enroll new students in moments</li>
        <li>Search by name, course or year</li>
        <li>Keep every file accurate and up to date</li>
      </ul>
      <p className="intro-turn">
        {visibleIn === 'login' ? 'New to the school?' : 'Already enrolled?'}{' '}
        <button
          className="link"
          type="button"
          tabIndex={mode === visibleIn ? 0 : -1}
          onClick={() => switchMode(visibleIn === 'login' ? 'register' : 'login')}
        >
          Turn the page →
        </button>
      </p>
    </div>
  );

  return (
    <main className="auth-screen">
      <BrandPanel />

      <div className="book-wrap">
        {/* bookmarks stuck into the side of the book switch between the two pages */}
        <div className="bookmarks" role="tablist" aria-label="Sign in or register">
          {[['login', 'Sign in'], ['register', 'Register']].map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={mode === key}
              className={`bookmark ${mode === key ? 'active' : ''}`}
              onClick={() => switchMode(key)}
            >
              <span>{label}</span>
            </button>
          ))}
        </div>

      <div className="book" data-mode={mode} data-flip={flip}>
        <section className="page page-left base">{introPage('register')}</section>
        <section className="page page-right base">{introPage('login')}</section>

        {/* shadows the turning page casts on the pages underneath */}
        <span className="shade shade-left" aria-hidden="true" />
        <span className="shade shade-right" aria-hidden="true" />

        <div className="leaf-lift" ref={leafRef}>
          <div className="leaf" data-mode={mode}>
            {flip ? curlStrips() : (
              <>
                <div className="face face-front page page-right">{formPage('register')}</div>
                <div className="face face-back page page-left">{formPage('login')}</div>
              </>
            )}
          </div>
        </div>
      </div>
      </div>
    </main>
  );
}

// The closed book shows first; once it has been opened the login book is revealed.
export default function App() {
  const [showCover, setShowCover] = useState(true);

  return (
    <>
      {showCover && <BookCover onDone={() => setShowCover(false)} />}
      {/* inert keeps keyboard focus off the form while the cover is up */}
      <div inert={showCover}>
        <AuthBook />
      </div>
    </>
  );
}