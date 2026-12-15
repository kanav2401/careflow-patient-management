import { useEffect, useState } from 'react'
import { RotateCcw, Search } from 'lucide-react'
import { useDebounce } from '../hooks/useDebounce'

export default function PatientFilters({ options, filters, onFilterChange, onClearFilters }) {
  const [searchInput, setSearchInput] = useState(filters.search || '')
  const debouncedSearch = useDebounce(searchInput, 400)

  useEffect(() => {
    if (debouncedSearch !== (filters.search || '')) {
      onFilterChange('search', debouncedSearch)
    }
  }, [debouncedSearch])

  useEffect(() => {
    setSearchInput(filters.search || '')
  }, [filters.search])

  const hasActiveFilters = Boolean(
    filters.search || filters.ward || filters.department || filters.doctor || filters.status
  )

  const doctorOptions = filters.department
    ? options.doctorsByDepartment?.[filters.department] || []
    : []

  return (
    <div className="filters-panel">
      <div className="search-box">
        <Search size={18} className="search-icon" />
        <input
          type="text"
          className="search-input"
          placeholder="Search patients by name..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          aria-label="Search patients by name"
        />
      </div>

      <div className="filter-grid">
        <div className="filter-field">
          <label htmlFor="filter-ward">Ward</label>
          <select
            id="filter-ward"
            value={filters.ward}
            onChange={(event) => onFilterChange('ward', event.target.value)}
          >
            <option value="">All Wards</option>
            {options.wards.map((ward) => (
              <option key={ward} value={ward}>
                {ward}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-department">Department</label>
          <select
            id="filter-department"
            value={filters.department}
            onChange={(event) => onFilterChange('department', event.target.value)}
          >
            <option value="">All Departments</option>
            {options.departments.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-doctor">Doctor</label>
          <select
            id="filter-doctor"
            value={filters.doctor}
            onChange={(event) => onFilterChange('doctor', event.target.value)}
            disabled={!filters.department}
          >
            <option value="">{filters.department ? 'All Doctors' : 'Select department first'}</option>
            {doctorOptions.map((doctor) => (
              <option key={doctor} value={doctor}>
                {doctor}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-status">Status</label>
          <select
            id="filter-status"
            value={filters.status}
            onChange={(event) => onFilterChange('status', event.target.value)}
          >
            <option value="">All Statuses</option>
            {options.statuses.map((statusOption) => (
              <option key={statusOption} value={statusOption}>
                {statusOption}
              </option>
            ))}
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <button type="button" className="btn btn-ghost btn-clear-filters" onClick={onClearFilters}>
          <RotateCcw size={15} />
          Clear Filters
        </button>
      )}
    </div>
  )
}
