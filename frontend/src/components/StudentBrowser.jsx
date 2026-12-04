import './StudentCards.css';

const years = { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th' };

function StudentBrowser({ students, allStudents, isAdmin, onEdit, onDelete }) {
  if (students.length === 0) {
    return (
      <div className="block">
        <p className="empty">No student records found.</p>
      </div>
    );
  }

  return (
    <div className="cards-grid">
      {students.map((s) => {
        const number = allStudents.findIndex((x) => x.id === s.id) + 1;
        const fullName = [s.firstname, s.middlename, s.lastname].filter(Boolean).join(' ');
        const initials = (s.firstname[0] + s.lastname[0]).toUpperCase();

        return (
          <article className="student-card" key={s.id}>
            <div className="sc-head">
              <span className="sc-avatar">{initials}</span>
              <div className="sc-title">
                <div className="sc-num">Student #{number}</div>
                <h3 className="sc-name">{fullName}</h3>
              </div>
            </div>

            <div className="sc-badges">
              <span className="badge">{s.course}</span>
              <span className="badge neutral">{years[s.year]} year</span>
            </div>

            <dl className="sc-contact">
              <dt>Contact number</dt>
              <dd>{s.contact_number}</dd>
            </dl>

            {isAdmin && (
              <div className="sc-actions">
                <button className="act edit" onClick={() => onEdit(s)}>Edit</button>
                <button className="act delete" onClick={() => onDelete(s)}>Delete</button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

export default StudentBrowser;