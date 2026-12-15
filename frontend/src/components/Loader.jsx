export default function Loader({ rows = 5 }) {
  return (
    <div className="loader-container" aria-busy="true" aria-label="Loading patients">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="skeleton-row">
          <div className="skeleton skeleton-avatar" />
          <div className="skeleton skeleton-line skeleton-line-short" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-badge" />
        </div>
      ))}
    </div>
  )
}
