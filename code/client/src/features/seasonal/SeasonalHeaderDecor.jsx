import './seasonalTheme.css';

const BULB_COLORS = ['#ef4444', '#fbbf24', '#22c55e', '#38bdf8'];
const BULB_CLASSES = ['sf-bulb-a', 'sf-bulb-b', 'sf-bulb-c'];
const LANTERN_CLASSES = ['sf-lantern-swing', 'sf-lantern-swing b', 'sf-lantern-swing c'];

export function SeasonalLogoPin({ theme }) {
  if (theme === 'noel') {
    return (
      <svg className="sf-santa-hat-logo" viewBox="0 0 40 32" fill="none" aria-hidden="true">
        <path d="M5 25 Q18 -2 36 14 L29 25 Z" fill="#dc2626" />
        <circle cx="36" cy="16" r="4.5" fill="#ffffff" />
        <rect x="2" y="21" width="30" height="7" rx="3.5" fill="#ffffff" />
      </svg>
    );
  }
  if (theme === 'tet') {
    return (
      <svg className="sf-tet-logo-pin" viewBox="0 0 36 34" fill="none" aria-hidden="true">
        <g transform="translate(18, 16)">
          <circle cx="0" cy="-7" r="5" fill="#facc15" />
          <circle cx="6.7" cy="-2.2" r="5" fill="#fde047" />
          <circle cx="4.1" cy="5.7" r="5" fill="#facc15" />
          <circle cx="-4.1" cy="5.7" r="5" fill="#fde047" />
          <circle cx="-6.7" cy="-2.2" r="5" fill="#facc15" />
          <circle cx="0" cy="0" r="3" fill="#b91c1c" />
        </g>
        <path d="M18 22 L12 31 M20 22 L26 30" stroke="#dc2626" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  return null;
}

export default function SeasonalHeaderDecor({ theme }) {
  if (theme === 'noel') {
    return (
      <div className="sf-string-lights" aria-hidden="true">
        <svg viewBox="0 0 1440 22" preserveAspectRatio="none">
          <path
            d="M0 3 Q60 17 120 3 T240 3 T360 3 T480 3 T600 3 T720 3 T840 3 T960 3 T1080 3 T1200 3 T1320 3 T1440 3"
            stroke="#334155"
            strokeWidth="1.6"
            fill="none"
          />
          {Array.from({ length: 24 }, (_, i) => {
            const x = 30 + i * 60;
            const y = i % 2 === 0 ? 11 : 10;
            const col = BULB_COLORS[i % BULB_COLORS.length];
            return (
              <g key={i}>
                <rect x={x - 2} y={y - 4} width="4" height="4" fill="#475569" />
                <circle cx={x} cy={y + 2} r="4.2" fill={col} style={{ color: col }} className={BULB_CLASSES[i % BULB_CLASSES.length]} />
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  if (theme === 'tet') {
    return (
      <div className="sf-lantern-garland" aria-hidden="true">
        <svg viewBox="0 0 1440 46" preserveAspectRatio="none">
          <path d="M0 3 Q120 14 240 3 T480 3 T720 3 T960 3 T1200 3 T1440 3" stroke="#d97706" strokeWidth="1.6" fill="none" />
          {Array.from({ length: 12 }, (_, i) => (
            <g key={i} transform={`translate(${60 + i * 120}, 6)`}>
              <g className={LANTERN_CLASSES[i % LANTERN_CLASSES.length]}>
                <line x1="0" y1="0" x2="0" y2="7" stroke="#fbbf24" strokeWidth="1.4" />
                <rect x="-5" y="6" width="10" height="3" rx="1" fill="#fbbf24" />
                <ellipse cx="0" cy="18" rx="10" ry="10.5" fill="#dc2626" stroke="#fde047" strokeWidth="1.2" />
                <ellipse cx="0" cy="18" rx="4.5" ry="10.2" fill="none" stroke="#991b1b" strokeWidth="0.9" opacity="0.55" />
                <rect x="-4" y="27" width="8" height="2.8" rx="1" fill="#fbbf24" />
                <line x1="0" y1="30" x2="0" y2="39" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
              </g>
            </g>
          ))}
        </svg>
      </div>
    );
  }

  return null;
}
