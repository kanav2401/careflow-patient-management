import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { usePatients } from '../hooks/usePatients'
import { useDebounce } from '../hooks/useDebounce'
import StatsCards from '../components/StatsCards'
import PatientFilters from '../components/PatientFilters'
import PatientTable from '../components/PatientTable'
import PatientCard from '../components/PatientCard'
import PatientForm from '../components/PatientForm'
import ConfirmModal from '../components/ConfirmModal'
import Pagination from '../components/Pagination'
import Loader from '../components/Loader'
import EmptyState from '../components/EmptyState'
import ErrorState from '../components/ErrorState'
import Sidebar from '../components/Sidebar'
import Navbar from '../components/Navbar'

const VIEW_STATUS = {
  overview: '',
  admitted: 'Admitted',
  discharged: 'Discharged',
}

const PAGE_SIZE_OPTIONS = [5, 10, 20]

export default function Dashboard() {
  const [activeView, setActiveView] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [ward, setWard] = useState('')
  const [department, setDepartment] = useState('')
  const [doctor, setDoctor] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)

  const [formOpen, setFormOpen] = useState(false)
  const [editingPatient, setEditingPatient] = useState(null)
  const [confirmState, setConfirmState] = useState(null)
  const [confirmLoading, setConfirmLoading] = useState(false)

  const debouncedSearch = useDebounce(search, 400)

  const filters = useMemo(
    () => ({
      search: debouncedSearch,
      ward,
      department,
      doctor,
      status: statusFilter,
      page,
      limit,
    }),
    [debouncedSearch, ward, department, doctor, statusFilter, page, limit]
  )

  const {
    patients,
    pagination,
    stats,
    options,
    loading,
    error,
    refresh,
    createPatient,
    updatePatient,
    deletePatient,
    dischargePatient,
  } = usePatients(filters)

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, ward, department, doctor, statusFilter, limit])

  useEffect(() => {
    if (!loading && patients.length === 0 && page > 1) {
      setPage((prev) => prev - 1)
    }
  }, [loading, patients.length, page])

  const handleNavigate = useCallback((view) => {
    setActiveView(view)
    setStatusFilter(VIEW_STATUS[view] || '')
    setPage(1)
  }, [])

  const handleFilterChange = useCallback((field, value) => {
    if (field === 'search') setSearch(value)
    if (field === 'ward') setWard(value)
    if (field === 'department') {
      setDepartment(value)
      setDoctor('')
    }
    if (field === 'doctor') setDoctor(value)
    if (field === 'status') setStatusFilter(value)
  }, [])

  const handleClearFilters = useCallback(() => {
    setSearch('')
    setWard('')
    setDepartment('')
    setDoctor('')
    setStatusFilter(VIEW_STATUS[activeView] || '')
    setPage(1)
  }, [activeView])

  const openAddForm = () => {
    setEditingPatient(null)
    setFormOpen(true)
  }

  const openEditForm = (patient) => {
    setEditingPatient(patient)
    setFormOpen(true)
  }

  const handleFormSubmit = async (payload, patientId) => {
    if (patientId) {
      return updatePatient(patientId, payload)
    }
    return createPatient(payload)
  }

  const requestDelete = (patient) => {
    setConfirmState({
      type: 'delete',
      patient,
      title: 'Delete Patient',
      description: `Are you sure you want to permanently delete ${patient.name}? This action cannot be undone.`,
      confirmLabel: 'Delete',
      variant: 'danger',
      icon: 'delete',
    })
  }

  const requestDischarge = (patient) => {
    setConfirmState({
      type: 'discharge',
      patient,
      title: 'Discharge Patient',
      description: `${patient.name} will be marked as discharged. The patient record will remain available in the system.`,
      confirmLabel: 'Discharge',
      variant: 'primary',
      icon: 'discharge',
    })
  }

  const handleConfirm = async () => {
    if (!confirmState) return
    setConfirmLoading(true)
    try {
      if (confirmState.type === 'delete') {
        const result = await deletePatient(confirmState.patient.id)
        if (result?.success) {
          toast.success('Patient deleted successfully')
        } else {
          toast.error(result?.message || 'Failed to delete patient')
        }
      } else {
        const result = await dischargePatient(confirmState.patient.id)
        if (result?.success) {
          toast.success('Patient discharged successfully')
        } else {
          toast.error(result?.message || 'Failed to discharge patient')
        }
      }
      setConfirmState(null)
    } catch (err) {
      toast.error(err?.message || 'Operation failed')
    } finally {
      setConfirmLoading(false)
    }
  }

  const hasActiveFilters = Boolean(
    search || ward || department || doctor || (statusFilter && statusFilter !== VIEW_STATUS[activeView])
  )

  const filterProps = {
    search,
    ward,
    department,
    doctor,
    status: statusFilter,
  }

  return (
    <div className="app-layout">
      <Sidebar
        activeView={activeView}
        onNavigate={handleNavigate}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="main-content">
        <Navbar activeView={activeView} onMenuToggle={() => setSidebarOpen(true)} />

        <main className="dashboard">
          <section className="dashboard-header">
            <div>
              <h2 className="dashboard-title">
                {activeView === 'overview' && 'Patient Overview'}
                {activeView === 'admitted' && 'Admitted Patients'}
                {activeView === 'discharged' && 'Discharged Patients'}
              </h2>
              <p className="dashboard-subtitle">
                Manage patient admissions, discharges and records in one place.
              </p>
            </div>
            <div className="dashboard-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={refresh}
                disabled={loading}
                aria-label="Refresh patient records"
              >
                <RefreshCw size={16} className={loading ? 'spin' : ''} />
                Refresh
              </button>
              <button type="button" className="btn btn-primary" onClick={openAddForm}>
                <Plus size={18} />
                Add Patient
              </button>
            </div>
          </section>

          <StatsCards stats={stats} />

          <section className="patients-section">
            <div className="section-header">
              <h3>Patient Records</h3>
              <div className="page-size-control">
                <label htmlFor="page-size">Rows per page</label>
                <select
                  id="page-size"
                  value={limit}
                  onChange={(event) => setLimit(Number(event.target.value))}
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <PatientFilters
              options={options}
              filters={filterProps}
              onFilterChange={handleFilterChange}
              onClearFilters={handleClearFilters}
            />

            <div className="patients-table-container card">
              {loading ? (
                <Loader />
              ) : error ? (
                <ErrorState message={error} onRetry={refresh} />
              ) : patients.length === 0 ? (
                <EmptyState hasFilters={hasActiveFilters} onClearFilters={handleClearFilters} />
              ) : (
                <>
                  <div className="desktop-table">
                    <PatientTable
                      patients={patients}
                      onEdit={openEditForm}
                      onDelete={requestDelete}
                      onDischarge={requestDischarge}
                    />
                  </div>
                  <div className="mobile-cards">
                    {patients.map((patient) => (
                      <PatientCard
                        key={patient.id}
                        patient={patient}
                        onEdit={openEditForm}
                        onDelete={requestDelete}
                        onDischarge={requestDischarge}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>

            {!loading && !error && patients.length > 0 && (
              <Pagination pagination={pagination} onPageChange={setPage} />
            )}
          </section>

          <footer className="dashboard-footer">
            <p>CareFlow · Patient Admission Management System · Built for hospital administration</p>
          </footer>
        </main>
      </div>

      <PatientForm
        isOpen={formOpen}
        patient={editingPatient}
        options={options}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <ConfirmModal
        isOpen={Boolean(confirmState)}
        title={confirmState?.title}
        description={confirmState?.description}
        confirmLabel={confirmState?.confirmLabel}
        variant={confirmState?.variant}
        icon={confirmState?.icon}
        loading={confirmLoading}
        onConfirm={handleConfirm}
        onCancel={() => !confirmLoading && setConfirmState(null)}
      />
    </div>
  )
}
