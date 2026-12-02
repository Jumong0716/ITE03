import { useState } from 'react';

const PHONE_OK = /^(09\d{9}|\+639\d{9})$/;
const YEARS = [
  ['1', '1st'],
  ['2', '2nd'],
  ['3', '3rd'],
  ['4', '4th'],
];
const REQUIRED = ['firstname', 'lastname', 'contact_number', 'course', 'year'];

function StudentForm({
  form, editingId, original, courses = [], errors = {}, saving,
  onChange, onSubmit, onCancel, onClear,
}) {
  const [touched, setTouched] = useState({});
  const touch = (name) => setTouched((t) => ({ ...t, [name]: true }));

  // keep only digits and a leading + in the contact number
  const handleContact = (e) =>
    onChange({
      target: { name: 'contact_number', value: e.target.value.replace(/[^\d+]/g, '') },
    });

  const phoneProblem =
    errors.contact_number ||
    (touched.contact_number && form.contact_number && !PHONE_OK.test(form.contact_number)
      ? 'Use 11 digits starting with 09 (e.g. 09171234567).'
      : '');

  const fullName = [form.firstname, form.middlename, form.lastname]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(' ');
  const initials =
    ((form.firstname.trim()[0] || '') + (form.lastname.trim()[0] || '')).toUpperCase() || '?';
  const filled = REQUIRED.filter((k) =>
    k === 'contact_number' ? PHONE_OK.test(form[k]) : String(form[k]).trim() !== ''
  ).length;
  const yearLabel = YEARS.find(([v]) => v === String(form.year))?.[1];

  // when editing, "Save changes" only lights up once something is different
  const changed = editingId && original
    ? Object.keys(form).some((k) => String(form[k] ?? '').trim() !== String(original[k] ?? '').trim())
    : true;

  const err = (name) =>
    errors[name] ? (
      <span className="field-error" role="alert">{errors[name]}</span>
    ) : null;

  return (
    <div className="form-layout">
      <form onSubmit={onSubmit} className="block student-form" noValidate={false}>
        <fieldset className="form-section">
          <legend>Personal information</legend>
          <p className="section-hint">Enter the name as it appears on official school records.</p>
          <div className="fields cols-3">
            <label><span className="lbl">First name <span className="req">*</span></span>
              <input
                name="firstname" value={form.firstname} onChange={onChange}
                autoComplete="off" autoFocus required
                aria-invalid={!!errors.firstname} className={errors.firstname ? 'invalid' : ''}
              />
              {err('firstname')}
            </label>
            <label><span className="lbl">Middle name <span className="opt">(optional)</span></span>
              <input
                name="middlename" value={form.middlename} onChange={onChange}
                autoComplete="off" aria-invalid={!!errors.middlename}
                className={errors.middlename ? 'invalid' : ''}
              />
              {err('middlename')}
            </label>
            <label><span className="lbl">Last name <span className="req">*</span></span>
              <input
                name="lastname" value={form.lastname} onChange={onChange}
                autoComplete="off" required
                aria-invalid={!!errors.lastname} className={errors.lastname ? 'invalid' : ''}
              />
              {err('lastname')}
            </label>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend>Contact and enrollment</legend>
          <p className="section-hint">How to reach the student and where they are enrolled.</p>
          <div className="fields cols-2">
            <label><span className="lbl">Contact number <span className="req">*</span></span>
              <input
                name="contact_number" type="tel" inputMode="numeric" maxLength={13}
                value={form.contact_number} onChange={handleContact}
                onBlur={() => touch('contact_number')}
                placeholder="e.g. 09171234567" autoComplete="off" required
                aria-invalid={!!phoneProblem} className={phoneProblem ? 'invalid' : ''}
              />
              {phoneProblem && <span className="field-error" role="alert">{phoneProblem}</span>}
            </label>
            <label><span className="lbl">Course <span className="req">*</span></span>
              <input
                name="course" list="course-options" value={form.course} onChange={onChange}
                placeholder="Pick or type, e.g. BSIT" autoComplete="off" required
                aria-invalid={!!errors.course} className={errors.course ? 'invalid' : ''}
              />
              <datalist id="course-options">
                {courses.map((c) => <option key={c} value={c} />)}
              </datalist>
              {err('course')}
            </label>
          </div>

          <div className="year-group" role="radiogroup" aria-label="Year level">
            <span className="year-label">Year level <span className="req">*</span></span>
            <div className="year-pick">
              {YEARS.map(([value, label]) => (
                <label key={value} className={String(form.year) === value ? 'on' : ''}>
                  <input
                    type="radio" name="year" value={value}
                    checked={String(form.year) === value}
                    onChange={onChange} required
                  />
                  <span>{label} year</span>
                </label>
              ))}
            </div>
            {err('year')}
          </div>
        </fieldset>

        <div className="form-footer">
          <span className="form-note"><span className="req">*</span> Required field</span>
          <div className="form-buttons">
            {editingId ? (
              <button type="button" className="btn" onClick={onCancel}>Cancel</button>
            ) : (
              <button type="button" className="btn" onClick={onClear} disabled={filled === 0 && !form.middlename}>
                Clear form
              </button>
            )}
            <button
              type="submit" className="btn solid"
              disabled={saving || !changed}
              title={!changed ? 'Change something first' : undefined}
            >
              {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add student'}
            </button>
          </div>
        </div>
      </form>

      <aside className="student-preview" aria-label="Student preview">
        <div className="preview-eyebrow">{editingId ? 'Editing' : 'Live preview'}</div>
        <div className="preview-avatar">{initials}</div>
        <h3 className={fullName ? '' : 'ghost'}>{fullName || 'New student'}</h3>
        <p className={form.course || yearLabel ? '' : 'ghost'}>
          {form.course.trim() ? form.course.trim().toUpperCase() : 'Course'}
          {' · '}
          {yearLabel ? `${yearLabel} year` : 'Year level'}
        </p>
        <p className={form.contact_number ? 'mono' : 'ghost'}>
          {form.contact_number || 'Contact number'}
        </p>
        <div className="preview-progress" aria-label={`${filled} of ${REQUIRED.length} required fields filled`}>
          <div className="bar"><span style={{ width: `${(filled / REQUIRED.length) * 100}%` }} /></div>
          <small>{filled === REQUIRED.length ? 'Ready to save' : `${filled} of ${REQUIRED.length} required fields`}</small>
        </div>
      </aside>
    </div>
  );
}

export default StudentForm;