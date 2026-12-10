export default function Card({
  children,
  tint = "",
  interactive = false,
  className = "",
  padding = "p-4",
  ...rest
}) {
  // Explicit padding on the caller wins; competing utility classes depend on CSS order.
  const basePadding = /(?:^|\s)p-\d(?:\s|$)/.test(className) ? "" : padding;
  const tintClass = tint ? `qf-tint-${tint}` : "";
  const interactiveClass = interactive ? "qf-card-interactive" : "";

  return (
    <div
      className={`qf-card ${tintClass} ${interactiveClass} ${basePadding} ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );
}
