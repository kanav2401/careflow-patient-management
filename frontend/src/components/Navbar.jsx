import { Menu, UserRound } from 'lucide-react'
import { formatToday } from '../utils/formatDate'

const PAGE_TITLES = {
  overview: 'Overview',
  admitted: 'Admitted Patients',
  discharged: 'Discharged Patients',
}

export default function Navbar({ activeView, onMenuToggle }) {
  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="navbar-menu-btn"
          onClick={onMenuToggle}
          aria-label="Toggle navigation menu"
        >
          <Menu size={22} />
        </button>
        <div>
          <h2 className="navbar-title">{PAGE_TITLES[activeView] || 'Overview'}</h2>
          <span className="navbar-date">{formatToday()}</span>
        </div>
      </div>
      <div className="navbar-right">
        <span className="navbar-role">Hospital Staff</span>
        <div className="navbar-avatar" aria-label="Hospital staff profile">
          <UserRound size={20} />
        </div>
      </div>
    </header>
  )
}
