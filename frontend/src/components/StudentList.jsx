import StudentItem from './StudentItem';

const COLUMNS = [
  ['number', 'ID', 'num'],
  ['name', 'Full name', ''],
  ['contact', 'Contact', ''],
  ['course', 'Course', ''],
  ['year', 'Year', 'num'],
];

function StudentList({
  students, allStudents, showActions, onEdit, onDelete, onSelect,
  sort, onSort, page = 1, pageSize = 10, total, onPage, hasFilters, onClearFilters,
}) {
  if (students.length === 0 && total === 0) {
    return (
      <div className="block">
        <div className="empty">
          <p>{hasFilters ? 'No students match your search or filters.' : 'No student records found.'}</p>
          {hasFilters && (
            <button className="btn" onClick={onClearFilters}>Clear search and filters</button>
          )}
        </div>
      </div>
    );
  }

  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="block">
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {COLUMNS.map(([key, label, cls]) => {
                const active = sort?.key === key;
                return (
                  <th
                    key={key}
                    className={cls}
                    aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  >
                    <button className={`th-sort ${active ? 'on' : ''}`} onClick={() => onSort(key)}>
                      {label}
                      <span className="arrow" aria-hidden="true">
                        {active ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}
                      </span>
                    </button>
                  </th>
                );
              })}
              {showActions && <th className="right">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {students.map((student) => (
              <StudentItem
                key={student.id}
                student={student}
                number={allStudents.findIndex((s) => s.id === student.id) + 1}
                onSelect={onSelect}
                showActions={showActions}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </tbody>
        </table>
      </div>

      <div className="pager">
        <span>Showing {from}–{to} of {total}</span>
        {pages > 1 && (
          <div className="pager-buttons">
            <button className="btn" onClick={() => onPage(page - 1)} disabled={page <= 1}>← Previous</button>
            <span className="pager-page">Page {page} of {pages}</span>
            <button className="btn" onClick={() => onPage(page + 1)} disabled={page >= pages}>Next →</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default StudentList;