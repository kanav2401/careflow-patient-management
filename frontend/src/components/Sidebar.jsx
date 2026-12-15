import { Activity, BedDouble, LogOut, Menu, X } from 'lucide-react'

const NAV_ITEMS = [
  { key: 'overview', label: 'Overview', icon: Activity },
  { key: 'admitted', label: 'Admitted Patients', icon: BedDouble },
  { key: 'discharged', label: 'Discharged Patients', icon: LogOut },
]

export default function Sidebar({ activeView, onNavigate, isOpen, onClose }) {
  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <img src="/logo.svg" alt="CareFlow logo" className="sidebar-logo" />
          <div>
            <h1 className="sidebar-title">CareFlow</h1>
            <span className="sidebar-subtitle">Patient Management</span>
          </div>
          <button
            type="button"
            className="sidebar-close"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`nav-item ${activeView === item.key ? 'nav-item-active' : ''}`}
              onClick={() => {
                onNavigate(item.key)
                onClose()
              }}
              aria-current={activeView === item.key ? 'page' : undefined}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="sidebar-section-label">Hospital Administration</span>
          <p className="sidebar-footer-text">Manage admissions, discharges and patient records efficiently.</p>
        </div>
      </aside>
    </>
  )
}
