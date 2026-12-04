const TONE_MAP = {
  neutral: { bg: 'var(--paper)', color: 'var(--ink)' },
  primary: { bg: 'var(--primary)', color: '#FFFFFF' },
  accent: { bg: 'var(--accent)', color: 'var(--ink)' },
  sun: { bg: 'var(--sun)', color: 'var(--ink)' },
  mint: { bg: 'var(--mint)', color: 'var(--ink)' },
  rose: { bg: 'var(--rose)', color: '#FFFFFF' },
  lilac: { bg: 'var(--lilac)', color: 'var(--ink)' },
  peach: { bg: 'var(--peach)', color: 'var(--ink)' },
  sky: { bg: 'var(--sky)', color: 'var(--ink)' },
};

export default function Badge({ children, tone = 'neutral', className = '' }) {
  const palette = TONE_MAP[tone] || TONE_MAP.neutral;
  return (
    <span
      className={`qf-badge ${className}`.trim()}
      style={{ backgroundColor: palette.bg, color: palette.color }}
    >
      {children}
    </span>
  );
}

