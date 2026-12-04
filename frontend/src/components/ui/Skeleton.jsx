export function SkeletonBox({ height = 24, width = '100%', className = '' }) {
  return (
    <div
      className={`qf-skeleton ${className}`.trim()}
      style={{ height, width }}
      aria-hidden="true"
    />
  );
}

export function SkeletonCardGrid({ count = 4 }) {
  return (
    <div className="row g-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div className="col-12 col-md-6" key={idx}>
          <div className="qf-card p-4 d-flex flex-column gap-3">
            <SkeletonBox height={22} width="40%" />
            <SkeletonBox height={28} width="80%" />
            <SkeletonBox height={18} width="65%" />
            <div className="d-flex gap-2 mt-2">
              <SkeletonBox height={36} width="110px" />
              <SkeletonBox height={36} width="110px" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

