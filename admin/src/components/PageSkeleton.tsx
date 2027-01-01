/** Shimmer placeholder shown while an admin page or its data loads (no spinner). */
export default function PageSkeleton() {
  return (
    <div className="skeleton-page" aria-busy="true" aria-label="লোড হচ্ছে">
      <div className="skeleton" style={{ height: 34, width: 210 }} />
      <div className="skeleton-grid">
        <div className="skeleton" style={{ height: 92 }} />
        <div className="skeleton" style={{ height: 92 }} />
        <div className="skeleton" style={{ height: 92 }} />
        <div className="skeleton" style={{ height: 92 }} />
      </div>
      <div className="skeleton" style={{ height: 240 }} />
    </div>
  )
}
