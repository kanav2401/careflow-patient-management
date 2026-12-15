import { Pencil, UserCheck, Trash2 } from 'lucide-react'
import { formatDate } from '../utils/formatDate'

export default function PatientCard({ patient, onEdit, onDelete, onDischarge }) {
  return (
    <article className="patient-card">
      <div className="patient-card-header">
        <div>
          <h3 className="patient-card-name">{patient.name}</h3>
          <span className="patient-card-id">ID #{patient.id}</span>
        </div>
        <span className={`status-badge status-${patient.status.toLowerCase()}`}>
          {patient.status}
        </span>
      </div>

      <dl className="patient-card-details">
        <div>
          <dt>Age / Gender</dt>
          <dd>
            {patient.age} yrs · {patient.gender}
          </dd>
        </div>
        <div>
          <dt>Ward</dt>
          <dd>{patient.ward}</dd>
        </div>
        <div>
          <dt>Department</dt>
          <dd>{patient.department}</dd>
        </div>
        <div>
          <dt>Doctor</dt>
          <dd>{patient.doctor}</dd>
        </div>
        <div>
          <dt>Admission Date</dt>
          <dd>{formatDate(patient.admission_date)}</dd>
        </div>
      </dl>

      <div className="patient-card-actions">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onEdit(patient)}>
          <Pencil size={15} />
          Edit
        </button>
        {patient.status === 'Admitted' && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onDischarge(patient)}
          >
            <UserCheck size={15} />
            Discharge
          </button>
        )}
        <button
          type="button"
          className="btn btn-danger btn-sm"
          onClick={() => onDelete(patient)}
        >
          <Trash2 size={15} />
          Delete
        </button>
      </div>
    </article>
  )
}
