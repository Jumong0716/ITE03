const years = { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th' };

function StudentBrowser({ students, allStudents, selectedId, onSelect, isAdmin, onEdit, onDelete }) {
  if (students.length === 0) {
    return (
      <div className="block">
        <p className="empty">No student records found.</p>
      </div>
    );
  }

  const selected = students.find((s) => s.id === selectedId) || students[0];
  const number = allStudents.findIndex((s) => s.id === selected.id) + 1;
  const fullName = [selected.firstname, selected.middlename, selected.lastname]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="browser">
      <div className="browser-list" role="listbox" aria-label="Students">
        {students.map((s) => (
          <button
            key={s.id}
            role="option"
            aria-selected={s.id === selected.id}
            className={`browser-item ${s.id === selected.id ? 'sel' : ''}`}
            onClick={() => onSelect(s.id)}
          >
            <span className="mini-avatar">
              {(s.firstname[0] + s.lastname[0]).toUpperCase()}
            </span>
            <span className="bi-text">
              <strong>{s.lastname}, {s.firstname}</strong>
              <span>{s.course} · {years[s.year]} year</span>
            </span>
          </button>
        ))}
      </div>

      <section className="detail">
        <div className="detail-eyebrow">Student record · #{number}</div>
        <h2>{fullName}</h2>
        <p className="detail-sub">{selected.course} · {years[selected.year]} year</p>

        <dl className="detail-grid">
          <div><dt>First name</dt><dd>{selected.firstname}</dd></div>
          <div><dt>Middle name</dt><dd>{selected.middlename || '—'}</dd></div>
          <div><dt>Last name</dt><dd>{selected.lastname}</dd></div>
          <div><dt>Contact number</dt><dd>{selected.contact_number}</dd></div>
          <div><dt>Course</dt><dd>{selected.course}</dd></div>
          <div><dt>Year level</dt><dd>{years[selected.year]} year</dd></div>
        </dl>

        {isAdmin && (
          <div className="detail-actions">
            <button className="btn solid" onClick={() => onEdit(selected)}>Edit record</button>
            <button className="btn" onClick={() => onDelete(selected)}>Delete</button>
          </div>
        )}
      </section>
    </div>
  );
}

export default StudentBrowser;