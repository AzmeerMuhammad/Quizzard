export default function Card({
  children,
  tint = '',
  interactive = false,
  className = '',
  padding = 'p-4',
  ...rest
}) {
  const tintClass = tint ? `qf-tint-${tint}` : '';
  const interactiveClass = interactive ? 'qf-card-interactive' : '';

  return (
    <div
      className={`qf-card ${tintClass} ${interactiveClass} ${padding} ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );
}

