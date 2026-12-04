import { useState, useEffect, useMemo } from 'react';
import api from './api';
import echo from './lib/echo';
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

const PAGE_SIZE = 10;
const DEFAULT_COURSES = ['BSIT', 'BSCS', 'BSIS', 'BSCE', 'BSED', 'BSBA', 'BSN', 'BSHM'];
const PHONE_OK = /^(09\d{9}|\+639\d{9})$/;

const fullNameOf = (s) => [s.firstname, s.middlename, s.lastname].filter(Boolean).join(' ');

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
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [sort, setSort] = useState({ key: 'number', dir: 'asc' });
  const [courseFilter, setCourseFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [pageNum, setPageNum] = useState(1);
  const [formKey, setFormKey] = useState(0); // bump to reset + refocus the form after an add

  // How the Students page shows the records: 'cards' or 'table' (remembered)
  const [studentsView, setStudentsView] = useState(() =>
    localStorage.getItem('students_view') === 'table' ? 'table' : 'cards'
  );

  const changeView = (view) => {
    setStudentsView(view);
    setPageNum(1);
    localStorage.setItem('students_view', view);
  };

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

  // WebSocket: listen for student record changes and reload the latest list
  useEffect(() => {
    const channel = echo.private('student-records');

    channel.listen('.student.record.changed', (event) => {
      console.log('Student record event received:', event);

      // Reload the latest records from the existing API.
      loadStudents();
    });

    return () => {
      echo.leave('student-records');
    };
  }, []);

  // success messages fade out on their own
  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(() => setMessage(''), 4500);
    return () => clearTimeout(t);
  }, [message]);

  // Esc closes the profile card and the delete dialog
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setProfile(null);
        setDeleteTarget(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setFieldErrors((errs) => {
      if (!errs[name]) return errs;
      const rest = { ...errs };
      delete rest[name];
      return rest;
    });
  };

  // CREATE and UPDATE (admin only)
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAdmin || saving) return;

    setError('');
    setMessage('');

    const clean = {
      firstname: form.firstname.trim(),
      middlename: form.middlename.trim(),
      lastname: form.lastname.trim(),
      contact_number: form.contact_number.replace(/[\s-]/g, ''),
      course: form.course.trim().toUpperCase(),
      year: form.year,
    };

    // quick checks before bothering the server
    if (!PHONE_OK.test(clean.contact_number)) {
      setFieldErrors({ contact_number: 'Use 11 digits starting with 09 (e.g. 09171234567).' });
      setError('Please fix the highlighted fields.');
      return;
    }
    const duplicate = students.find(
      (s) =>
        s.id !== editingId &&
        s.firstname.toLowerCase() === clean.firstname.toLowerCase() &&
        s.lastname.toLowerCase() === clean.lastname.toLowerCase() &&
        s.contact_number === clean.contact_number
    );
    if (duplicate) {
      setError(`${fullNameOf(duplicate)} with this contact number is already in the register.`);
      return;
    }

    setFieldErrors({});
    setSaving(true);

    try {
      const res = editingId
        ? await api.put(`/students/${editingId}`, clean)
        : await api.post('/students', clean);
      const data = res.data;

      if (editingId) {
        setStudents(students.map((s) => (s.id === editingId ? data : s)));
        setMessage(`${fullNameOf(data)} was updated.`);
        setPage('manage');
      } else {
        setStudents([...students, data]);
        setMessage(`${fullNameOf(data)} was added. You can enroll another student below.`);
        setFormKey((k) => k + 1);
      }
      setForm(emptyForm);
      setEditingId(null);
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) {
        setFieldErrors(
          Object.fromEntries(Object.entries(data.errors).map(([k, v]) => [k, v[0]]))
        );
        setError('Please fix the highlighted fields.');
      } else {
        setError(data?.message || 'Could not reach the server.');
      }
    } finally {
      setSaving(false);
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
    setFieldErrors({});
    setFormKey((k) => k + 1);
    setPage('add');
  };

  const handleCancel = () => {
    setForm(emptyForm);
    setEditingId(null);
    setFieldErrors({});
    setPage('manage');
  };

  const handleClear = () => {
    setForm(emptyForm);
    setFieldErrors({});
    setError('');
    setFormKey((k) => k + 1);
  };

  const goTo = (next) => {
    // Normal users can only open the home and students pages
    if (!isAdmin && (next === 'add' || next === 'manage')) return;

    if (next === 'add' && editingId) {
      setEditingId(null);
      setForm(emptyForm);
      setFieldErrors({});
    }
    setMessage('');
    setError('');
    setPage(next);
  };

  // DELETE (admin only)
  const handleDelete = async (target) => {
    if (!isAdmin || deleting) return;
    setDeleting(true);

    try {
      await api.delete(`/students/${target.id}`);
      setStudents(students.filter((s) => s.id !== target.id));
      setMessage(`${fullNameOf(target)} was deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      setDeleteTarget(null);
      setError(err.response?.data?.message || 'Could not delete the student.');
    } finally {
      setDeleting(false);
    }
  };

  // Safety net: a normal user can never see the add or manage pages
  const currentPage = !isAdmin && (page === 'add' || page === 'manage') ? 'students' : page;

  const q = search.trim().toLowerCase();
  const filtered = students.filter((s) =>
    `${s.firstname} ${s.middlename || ''} ${s.lastname} ${s.course} ${s.contact_number} ${s.year}`
      .toLowerCase()
      .includes(q)
  );

  // Extra filters, sorting and paging (used by the Manage table and the Students table view)
  const existingCourses = useMemo(
    () => [...new Set(students.map((s) => s.course))].sort(),
    [students]
  );
  const courseSuggestions = useMemo(
    () => [...new Set([...DEFAULT_COURSES, ...existingCourses])].sort(),
    [existingCourses]
  );
  const yearCounts = students.reduce((acc, s) => ({ ...acc, [s.year]: (acc[s.year] || 0) + 1 }), {});

  const managed = filtered
    .filter((s) => courseFilter === 'all' || s.course === courseFilter)
    .filter((s) => yearFilter === 'all' || String(s.year) === yearFilter);

  // Manage uses the course/year filters; the Students page only uses the search box
  const tableSource = currentPage === 'manage' ? managed : filtered;

  const sortValue = {
    number: (s) => students.findIndex((x) => x.id === s.id),
    name: (s) => `${s.lastname} ${s.firstname}`.toLowerCase(),
    contact: (s) => s.contact_number,
    course: (s) => s.course.toLowerCase(),
    year: (s) => Number(s.year),
  }[sort.key];
  const sorted = [...tableSource].sort((a, b) => {
    const [x, y] = [sortValue(a), sortValue(b)];
    const r = x < y ? -1 : x > y ? 1 : 0;
    return sort.dir === 'asc' ? r : -r;
  });
  const lastPage = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(pageNum, lastPage);
  const pageRows = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const hasFilters =
    q !== '' ||
    (currentPage === 'manage' && (courseFilter !== 'all' || yearFilter !== 'all'));

  const handleSort = (key) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
    setPageNum(1);
  };
  const clearFilters = () => {
    setSearch('');
    setCourseFilter('all');
    setYearFilter('all');
    setPageNum(1);
  };

  const titles = {
    home: ['Register', `${students.length} students enrolled`],
    students: ['Students', `${students.length} records`],
    add: [
      editingId ? 'Edit student' : 'Add student',
      editingId ? 'Update the details below' : 'Fill in the details',
    ],
    manage: ['Manage students', `${students.length} records · edit or delete`],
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
            key={formKey}
            form={form}
            editingId={editingId}
            original={students.find((s) => s.id === editingId)}
            courses={courseSuggestions}
            errors={fieldErrors}
            saving={saving}
            onChange={handleChange}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
            onClear={handleClear}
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
                onChange={(e) => { setSearch(e.target.value); setPageNum(1); }}
              />
            </div>

            {currentPage === 'manage' && (
              <select
                className="filter-select"
                value={courseFilter}
                onChange={(e) => { setCourseFilter(e.target.value); setPageNum(1); }}
                aria-label="Filter by course"
              >
                <option value="all">All courses</option>
                {existingCourses.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            )}

            {currentPage === 'students' && (
              <div className="view-toggle" role="group" aria-label="Choose how students are shown">
                <button
                  type="button"
                  className={`vt ${studentsView === 'cards' ? 'on' : ''}`}
                  aria-pressed={studentsView === 'cards'}
                  onClick={() => changeView('cards')}
                >
                  Cards
                </button>
                <button
                  type="button"
                  className={`vt ${studentsView === 'table' ? 'on' : ''}`}
                  aria-pressed={studentsView === 'table'}
                  onClick={() => changeView('table')}
                >
                  Table
                </button>
              </div>
            )}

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
              Showing {currentPage === 'manage' ? sorted.length : filtered.length} of {students.length}
            </span>
          </div>
        )}

        {currentPage === 'manage' && (
          <div className="chips" role="group" aria-label="Filter by year level">
            {[['all', 'All years', students.length], ...Object.entries(years).map(([k, v]) => [k, `${v} year`, yearCounts[k] || 0])].map(
              ([key, label, count]) => (
                <button
                  key={key}
                  className={`chip ${yearFilter === key ? 'on' : ''}`}
                  aria-pressed={yearFilter === key}
                  onClick={() => { setYearFilter(key); setPageNum(1); }}
                >
                  {label} <span className="chip-count">{count}</span>
                </button>
              )
            )}
            {hasFilters && (
              <button className="chip clear" onClick={clearFilters}>Clear filters</button>
            )}
          </div>
        )}

        {currentPage === 'students' && (loading ? (
          <p>Loading...</p>
        ) : studentsView === 'cards' ? (
          <StudentBrowser
            students={filtered}
            allStudents={students}
            isAdmin={isAdmin}
            onEdit={handleEdit}
            onDelete={setDeleteTarget}
          />
        ) : (
          <StudentList
            students={pageRows}
            allStudents={students}
            onSelect={setProfile}
            showActions={isAdmin}
            onEdit={handleEdit}
            onDelete={setDeleteTarget}
            sort={sort}
            onSort={handleSort}
            page={safePage}
            pageSize={PAGE_SIZE}
            total={sorted.length}
            onPage={setPageNum}
            hasFilters={hasFilters}
            onClearFilters={clearFilters}
          />
        ))}

        {currentPage === 'manage' && (loading ? (
          <p>Loading...</p>
        ) : (
          <StudentList
            students={pageRows}
            allStudents={students}
            onSelect={setProfile}
            showActions
            onEdit={handleEdit}
            onDelete={setDeleteTarget}
            sort={sort}
            onSort={handleSort}
            page={safePage}
            pageSize={PAGE_SIZE}
            total={sorted.length}
            onPage={setPageNum}
            hasFilters={hasFilters}
            onClearFilters={clearFilters}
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
        <div className="overlay" onClick={() => !deleting && setDeleteTarget(null)}>
          <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="del-title" onClick={(e) => e.stopPropagation()}>
            <h3 id="del-title">Delete this record?</h3>
            <p>
              <strong>{deleteTarget.firstname} {deleteTarget.lastname}</strong> will be
              permanently removed from the database. This cannot be undone.
            </p>
            <div className="dialog-actions">
              <button className="btn" onClick={() => setDeleteTarget(null)} disabled={deleting} autoFocus>Cancel</button>
              <button className="btn red-solid" onClick={() => handleDelete(deleteTarget)} disabled={deleting}>
                {deleting ? 'Deleting...' : 'Delete record'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;