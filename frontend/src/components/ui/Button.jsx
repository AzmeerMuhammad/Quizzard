export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  loading = false,
  disabled = false,
  ...rest
}) {
  const variantClass = `qf-btn-${variant}`;
  const sizeClass = size === 'sm' ? 'qf-btn-sm' : size === 'lg' ? 'qf-btn-lg' : '';

  return (
    <button
      type={type}
      className={`qf-btn ${variantClass} ${sizeClass} ${className}`.trim()}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && (
        <span
          className="spinner-border spinner-border-sm"
          role="status"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
}

