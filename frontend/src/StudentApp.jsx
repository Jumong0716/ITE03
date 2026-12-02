import { useState, useEffect } from 'react';
import api from './api';
import StudentForm from './components/StudentForm';
import StudentList from './components/StudentList';
import StudentBrowser from './components/StudentBrowser';
import './StudentApp.css';
import './account.css';

const emptyForm = {
  firstname: '',
  middlename: '',
  lastname: '',
  contact_number: '',
  course: '',
  year: '',
};

const years = { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th' };

function App({ user, onBack }) {
  const isAdmin = user.role === 'admin';

  const [students, setStudents] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [page, setPage] = useState('home');
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [profile, setProfile] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  const loadStudents = (manual = false) => {
    setRefreshing(true);
    setError('');
    if (manual) setMessage('');

    return api.get('/students')
      .then((res) => {
        setStudents(res.data);
        if (manual) setMessage('Student list refreshed.');
      })
      .catch(() => {
        setError('Could not load students. Is Laravel running?');
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // CREATE and UPDATE (admin only)
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;

    setError('');
    setMessage('');

    try {
      const res = editingId
        ? await api.put(`/students/${editingId}`, form)
        : await api.post('/students', form);
      const data = res.data;

      if (editingId) {
        setStudents(students.map((s) => (s.id === editingId ? data : s)));
        setMessage('Student updated successfully.');
        setPage('manage');
      } else {
        setStudents([...students, data]);
        setMessage('Student added successfully.');
      }
      setForm(emptyForm);
      setEditingId(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reach the server.');
    }
  };

  // UPDATE (admin only)
  const handleEdit = (student) => {
    if (!isAdmin) return;

    setForm({
      firstname: student.firstname,
      middlename: student.middlename || '',
      lastname: student.lastname,
      contact_number: student.contact_number,
      course: student.course,
      year: String(student.year),
    });
    setEditingId(student.id);
    setMessage('');
    setError('');
    setPage('add');
  };

  const handleCancel = () => {
    setForm(emptyForm);
    setEditingId(null);
    setPage('manage');
  };

  const goTo = (next) => {
    // Normal users can only open the home and students pages
    if (!isAdmin && (next === 'add' || next === 'manage')) return;

    if (next === 'add' && editingId) {
      setEditingId(null);
      setForm(emptyForm);
    }
    setMessage('');
    setError('');
    setPage(next);
  };

  // DELETE (admin only)
  const handleDelete = async (id) => {
    setDeleteTarget(null);
    if (!isAdmin) return;

    try {
      await api.delete(`/students/${id}`);
      setStudents(students.filter((s) => s.id !== id));
      setMessage('Student deleted successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete the student.');
    }
  };

  const q = search.trim().toLowerCase();
  const filtered = students.filter((s) =>
    `${s.firstname} ${s.middlename || ''} ${s.lastname} ${s.course} ${s.contact_number} ${s.year}`
      .toLowerCase()
      .includes(q)
  );

  // Safety net: a normal user can never see the add or manage pages
  const currentPage = !isAdmin && (page === 'add' || page === 'manage') ? 'students' : page;

  const titles = {
    home: ['Register', `${students.length} students enrolled`],
    students: ['Students', `${students.length} records`],
    add: [
      editingId ? 'Edit student' : 'Add student',
      editingId ? 'Update the details below' : 'Fill in the details',
    ],
    manage: ['Manage students', 'Edit or delete records'],
  };

  const cards = [
    ['students', 'Students', 'Browse every record, search by name or course, and read a full file.'],
    ...(isAdmin
      ? [
          ['add', 'Add student', 'Enroll a new student with their personal and course details.'],
          ['manage', 'Manage students', 'Edit details or remove records when something changes.'],
        ]
      : []),
  ];

  const navItem = (key, label) => (
    <button
      className={`nav-item ${currentPage === key ? 'active' : ''}`}
      onClick={() => goTo(key)}
    >
      {label}
    </button>
  );

  return (
    <div className="shell">
      <header className="topbar">
        <button className="brand" onClick={() => goTo('home')} title="Back to home">
          <span className="logo">H</span>
          <span>Hogwarts</span>
        </button>

        <nav>
          {navItem('home', 'Home')}
          {navItem('students', 'Students')}
          {isAdmin && navItem('add', 'Add student')}
          {isAdmin && navItem('manage', 'Manage')}
        </nav>

        <div className="account-chip">
          <span className="account-avatar">{(user.name || '?')[0].toUpperCase()}</span>
          <div className="account-info">
            <span className="account-name">{user.name}</span>
            <span className="account-email">{user.email}</span>
          </div>
          <span className={`role-badge ${isAdmin ? 'admin' : 'user'}`}>
            {isAdmin ? 'Admin' : 'Read-only'}
          </span>
          <button className="btn" onClick={onBack}>Account</button>
        </div>
      </header>

      <main className="content">
        <div className="page-head">
          <h1>{titles[currentPage][0]}</h1>
          <p>{titles[currentPage][1]}</p>
        </div>

        {!isAdmin && currentPage !== 'home' && (
          <div className="notice ok">
            You are logged in as a user. You have read-only access to student records.
          </div>
        )}

        {message && <div className="notice ok">{message}</div>}
        {error && <div className="notice bad">{error}</div>}

        {currentPage === 'home' && (
          <>
            <p className="home-lead">
              {isAdmin
                ? "Add new enrollments, find anyone in seconds, and keep every student's details up to date."
                : 'Browse student records and find anyone in seconds. You have read-only access.'}
            </p>
            <section className="home-cards">
              {cards.map(([target, title, text]) => (
                <button key={target} className="home-card" onClick={() => goTo(target)}>
                  <h2>{title}</h2>
                  <p>{text}</p>
                  <span className="go">Open →</span>
                </button>
              ))}
            </section>
          </>
        )}

        {isAdmin && currentPage === 'add' && (
          <StudentForm
            form={form}
            editingId={editingId}
            onChange={handleChange}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
          />
        )}

        {(currentPage === 'students' || currentPage === 'manage') && (
          <div className="toolbar">
            <div className="search-box">
              <input
                className="search"
                type="search"
                placeholder="Search by name, course, or contact"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {currentPage === 'students' && (
              <button
                className="btn"
                onClick={() => loadStudents(true)}
                disabled={refreshing}
              >
                {refreshing ? 'Refreshing...' : 'Refresh'}
              </button>
            )}

            <span className="result-count">
              Showing {filtered.length} of {students.length}
            </span>
          </div>
        )}

        {currentPage === 'students' && (loading ? (
          <p>Loading...</p>
        ) : (
          <StudentBrowser
            students={filtered}
            allStudents={students}
            selectedId={selectedId}
            onSelect={setSelectedId}
            isAdmin={isAdmin}
            onEdit={handleEdit}
            onDelete={setDeleteTarget}
          />
        ))}

        {currentPage === 'manage' && (loading ? (
          <p>Loading...</p>
        ) : (
          <StudentList
            students={filtered}
            allStudents={students}
            onSelect={setProfile}
            showActions
            onEdit={handleEdit}
            onDelete={setDeleteTarget}
          />
        ))}

        <footer>
          <span>Student Records • Ulysses Pogi</span>
          <span>Hogwarts • Laravel API + React</span>
        </footer>
      </main>

      {profile && (
        <div className="overlay" onClick={() => setProfile(null)}>
          <div className="profile" onClick={(e) => e.stopPropagation()}>
            <button className="profile-close" onClick={() => setProfile(null)} aria-label="Close">×</button>
            <div className="profile-top">
              <div className="avatar">{(profile.firstname[0] + profile.lastname[0]).toUpperCase()}</div>
              <h3>{profile.firstname} {profile.middlename} {profile.lastname}</h3>
              <p>{profile.course} · {years[profile.year]} year</p>
            </div>
            <dl className="profile-grid">
              <div><dt>Student ID</dt><dd>#{students.findIndex((s) => s.id === profile.id) + 1}</dd></div>
              <div><dt>Contact number</dt><dd>{profile.contact_number}</dd></div>
              <div><dt>First name</dt><dd>{profile.firstname}</dd></div>
              <div><dt>Middle name</dt><dd>{profile.middlename || '—'}</dd></div>
              <div><dt>Last name</dt><dd>{profile.lastname}</dd></div>
              <div><dt>Course</dt><dd>{profile.course}</dd></div>
              <div><dt>Year level</dt><dd>{years[profile.year]} year</dd></div>
            </dl>
            <div className="profile-actions">
              <button className="btn" onClick={() => setProfile(null)}>Close</button>
              {isAdmin && (
                <button className="btn solid" onClick={() => { setProfile(null); handleEdit(profile); }}>
                  Edit profile
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {isAdmin && deleteTarget && (
        <div className="overlay" onClick={() => setDeleteTarget(null)}>
          <div className="dialog" onClick={(e) => e.stopPropagation()}>
            <h3>Delete this record?</h3>
            <p>
              <strong>{deleteTarget.firstname} {deleteTarget.lastname}</strong> will be
              permanently removed from the database. This cannot be undone.
            </p>
            <div className="dialog-actions">
              <button className="btn" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button className="btn red-solid" onClick={() => handleDelete(deleteTarget.id)}>
                Delete record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;