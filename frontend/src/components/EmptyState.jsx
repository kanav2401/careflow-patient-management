import { SearchX, Users } from 'lucide-react'

export default function EmptyState({ hasFilters, onClearFilters }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        {hasFilters ? <SearchX size={40} /> : <Users size={40} />}
      </div>
      <h3>{hasFilters ? 'No patients found' : 'No patients yet'}</h3>
      <p>
        {hasFilters
          ? 'Try adjusting your search or filters to find what you are looking for.'
          : 'Get started by adding your first patient to the system.'}
      </p>
      {hasFilters && (
        <button type="button" className="btn btn-secondary" onClick={onClearFilters}>
          Clear Filters
        </button>
      )}
    </div>
  )
}
