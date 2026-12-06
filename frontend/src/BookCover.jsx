import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './BookCover.css';

// Change these two to rename the book
const SCHOOL = 'Hogwarts';
const KICKER = 'The Official Register of';

// Must match the timings at the top of BookCover.css
const SHEETS = 5;       // pages that flip past before the login page shows
const SEGS = 8;         // strips each page is cut into so it can bend (must match the 8 in BookCover.css)
const LEAVE_AT = 2350;  // ms after the click when the whole scene starts to fade
const LEAVE_MS = 600;   // length of that fade

// Original crest (inline SVG so it can use the page's MedievalSharp font)
function Crest() {
  return (
    <svg className="cv-crest" viewBox="0 0 400 440" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="cvGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset="0.35" stopColor="#e5bd54" />
          <stop offset="0.65" stopColor="#a8791f" />
          <stop offset="1" stopColor="#f0d27a" />
        </linearGradient>
        <clipPath id="cvShield">
          <path d="M110 135 H290 V272 C290 330 250 366 200 394 C150 366 110 330 110 272 Z" />
        </clipPath>
        <path id="cvRibbon" d="M44 352 Q200 440 356 352" fill="none" />
      </defs>

      {/* scrollwork */}
      {[0, 1].map((side) => (
        <g key={side} transform={side ? 'translate(400 0) scale(-1 1)' : undefined} fill="none" strokeLinecap="round">
          <g stroke="#24140a" strokeWidth="17">
            <path d="M112 150 C68 128 36 170 52 216 C64 250 98 262 90 294 C86 312 64 314 62 298" />
            <path d="M110 300 C84 330 94 372 130 382 C146 386 150 372 140 366" />
            <path d="M112 112 C90 96 66 104 64 124" />
          </g>
          <g stroke="url(#cvGold)" strokeWidth="9">
            <path d="M112 150 C68 128 36 170 52 216 C64 250 98 262 90 294 C86 312 64 314 62 298" />
            <path d="M110 300 C84 330 94 372 130 382 C146 386 150 372 140 366" />
            <path d="M112 112 C90 96 66 104 64 124" />
          </g>
        </g>
      ))}

      {/* mortarboard */}
      <path d="M160 86 v24 c0 15 80 15 80 0 v-24 z" fill="#1d2433" stroke="#24140a" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="200,36 276,66 200,96 124,66" fill="url(#cvGold)" stroke="#24140a" strokeWidth="4" strokeLinejoin="round" />
      <path d="M200 66 L266 74 V112" fill="none" stroke="#24140a" strokeWidth="7" strokeLinecap="round" />
      <path d="M200 66 L266 74 V112" fill="none" stroke="url(#cvGold)" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M260 108 h12 l3 24 h-18 z" fill="url(#cvGold)" stroke="#24140a" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="200" cy="66" r="6" fill="#7f1b2c" stroke="#24140a" strokeWidth="2.5" />

      {/* shield */}
      <g clipPath="url(#cvShield)">
        <rect x="110" y="135" width="90" height="128" fill="#8c1d35" />
        <rect x="200" y="135" width="90" height="128" fill="#1f6a43" />
        <rect x="110" y="263" width="90" height="135" fill="#e0a82e" />
        <rect x="200" y="263" width="90" height="135" fill="#2c78b8" />

        {/* star */}
        <polygon
          points="155,174 161.5,191.1 179.7,192 165.5,203.4 170.3,221 155,211 139.7,221 144.5,203.4 130.3,192 148.5,191.1"
          fill="#f3dc90" stroke="#24140a" strokeWidth="2" strokeLinejoin="round"
        />
        {/* leaf */}
        <path d="M245 172 C277 190 277 224 245 240 C213 224 213 190 245 172 Z" fill="#dfeadb" stroke="#24140a" strokeWidth="2" />
        <path d="M245 180 V236" stroke="#1f6a43" strokeWidth="2.5" />
        {/* flame */}
        <path d="M155 294 C172 316 184 326 178 348 C173 362 137 362 132 346 C128 330 142 322 148 306 C150 314 154 316 155 294 Z" fill="#7f1b2c" stroke="#24140a" strokeWidth="2" strokeLinejoin="round" />
        {/* sparkle */}
        <path d="M245 296 L255 321 L281 330 L255 339 L245 364 L235 339 L209 330 L235 321 Z" fill="#f4f1e6" stroke="#24140a" strokeWidth="2" strokeLinejoin="round" />
      </g>
      <path d="M110 135 H290 V272 C290 330 250 366 200 394 C150 366 110 330 110 272 Z" fill="none" stroke="#24140a" strokeWidth="13" strokeLinejoin="round" />
      <path d="M110 135 H290 V272 C290 330 250 366 200 394 C150 366 110 330 110 272 Z" fill="none" stroke="url(#cvGold)" strokeWidth="7" strokeLinejoin="round" />
      <path d="M200 135 V394 M110 263 H290" stroke="url(#cvGold)" strokeWidth="5" />

      {/* centre emblem: open book */}
      <rect x="170" y="233" width="60" height="60" rx="4" fill="url(#cvGold)" stroke="#24140a" strokeWidth="3.5" />
      <path d="M180 252 q10 -6 20 2 q10 -8 20 -2 v24 q-10 -6 -20 2 q-10 -8 -20 -2 z" fill="#7f1b2c" stroke="#24140a" strokeWidth="2" strokeLinejoin="round" />
      <path d="M200 254 V278" stroke="#f3dc90" strokeWidth="2" />

      {/* ribbon + motto */}
      <use href="#cvRibbon" stroke="#24140a" strokeWidth="40" strokeLinecap="butt" />
      <use href="#cvRibbon" stroke="url(#cvGold)" strokeWidth="33" strokeLinecap="butt" />
      <text fontSize="19" letterSpacing="3" fill="#7f1b2c" textAnchor="middle" fontFamily="var(--display)">
        <textPath href="#cvRibbon" startOffset="50%" dy="6">SCIENTIA EST LUX</textPath>
      </text>
    </svg>
  );
}

// A page is a chain of thin strips, each hinged on the one before it,
// so the sheet can curl while it turns instead of staying flat.
function Strips({ i = 0 }) {
  if (i >= SEGS) return null;
  return (
    <span className="cv-seg" style={{ '--k': i, '--kb': SEGS - 1 - i, left: i === 0 ? 0 : '100%' }}>
      <span className="cv-face cv-sf"><span className="cv-slice cv-slice-front" /></span>
      <span className="cv-face cv-sb"><span className="cv-slice cv-slice-back" /></span>
      <Strips i={i + 1} />
    </span>
  );
}

export default function BookCover({ onDone }) {
  const [phase, setPhase] = useState('closed'); // closed -> opening -> leaving
  const [geo, setGeo] = useState(null);          // where the real login book sits (null on phones)
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Line the open book up with the real login book (11px = its border + padding)
  // so nothing jumps or changes size when the cover fades away.
  useLayoutEffect(() => {
    const measure = () => {
      const el = document.querySelector('.auth-screen .book');
      if (!el || window.matchMedia('(max-width: 760px)').matches) return setGeo(null);
      const r = el.getBoundingClientRect();
      const w = r.width - 22;
      const h = r.height - 22;
      const closedMidY = window.innerHeight / 2 - 14;   // closed book sits centred on screen
      setGeo({ x: r.left + 11, y: r.top + 11, w, h, dy: closedMidY - (r.top + r.height / 2) });
    };
    measure();
    window.addEventListener('resize', measure);
    document.fonts?.ready.then(measure);                // heading font changes the layout height
    return () => window.removeEventListener('resize', measure);
  }, []);

  const open = () => {
    if (phase !== 'closed') return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const leaveAt = reduce ? 0 : LEAVE_AT;
    setPhase('opening');
    timers.current.push(setTimeout(() => setPhase('leaving'), leaveAt));
    timers.current.push(setTimeout(onDone, leaveAt + LEAVE_MS));
  };

  return (
    <div
      className={`cv-stage ${geo ? 'cv-aligned' : ''}`}
      data-phase={phase}
      style={geo ? { '--bx': `${geo.x}px`, '--by': `${geo.y}px`, '--bw': `${geo.w}px`, '--bh': `${geo.h}px`, '--dy': `${geo.dy}px` } : undefined}
    >
      <div className="cv-book">
        <span className="cv-board" />
        <span className="cv-frame" />
        <span className="cv-block cv-block-left" />
        <span className="cv-block cv-block-right" />

        {Array.from({ length: SHEETS }, (_, i) => (
          <div
            className="cv-sheet"
            key={i}
            style={{ '--i': i, '--z0': 20 - i, '--z1': 6 + i }}
            aria-hidden="true"
          >
            <Strips />
          </div>
        ))}

        <div className="cv-cover">
          <button
            type="button"
            className="cv-face cv-front cv-leather"
            onClick={open}
            aria-label="Open the Student Management System"
          >
            <span className="cv-kicker cv-gold">{KICKER}</span>
            <span className="cv-school cv-gold">{SCHOOL}</span>
            <Crest />
            <span className="cv-title">
              <span className="cv-big cv-gold">Student</span>
              <span className="cv-mid">
                <i /><span className="cv-gold">Management</span><i />
              </span>
              <span className="cv-big cv-gold">System</span>
            </span>
          </button>
          <span className="cv-face cv-inside cv-leather" aria-hidden="true" />
        </div>
      </div>

      <p className="cv-hint" aria-hidden="true">Click to open</p>
    </div>
  );
}