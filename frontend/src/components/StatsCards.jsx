import { BedDouble, CalendarCheck, LogOut, Users } from 'lucide-react'

export default function StatsCards({ stats }) {
  const cards = [
    {
      label: 'Total Patients',
      value: stats.total,
      icon: Users,
      accent: 'stat-blue',
    },
    {
      label: 'Currently Admitted',
      value: stats.admitted,
      icon: BedDouble,
      accent: 'stat-teal',
    },
    {
      label: 'Discharged Patients',
      value: stats.discharged,
      icon: LogOut,
      accent: 'stat-slate',
    },
    {
      label: "Today's Admissions",
      value: stats.todays_admissions,
      icon: CalendarCheck,
      accent: 'stat-amber',
    },
  ]

  return (
    <div className="stats-grid">
      {cards.map((card) => (
        <div key={card.label} className="stat-card">
          <div className={`stat-icon ${card.accent}`}>
            <card.icon size={22} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{card.value}</span>
            <span className="stat-label">{card.label}</span>
          </div>
        </div>
      ))}
    </div>
  )
}
