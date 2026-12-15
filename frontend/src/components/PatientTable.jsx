import { Pencil, UserCheck, Trash2 } from 'lucide-react'
import { formatDate } from '../utils/formatDate'

export default function PatientTable({ patients, onEdit, onDelete, onDischarge }) {
  return (
    <div className="table-wrapper">
      <table className="patient-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Patient Name</th>
            <th>Age</th>
            <th>Gender</th>
            <th>Ward</th>
            <th>Department</th>
            <th>Doctor</th>
            <th>Admission Date</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {patients.map((patient) => (
            <tr key={patient.id}>
              <td className="cell-id">#{patient.id}</td>
              <td className="cell-name">{patient.name}</td>
              <td>{patient.age}</td>
              <td>{patient.gender}</td>
              <td>{patient.ward}</td>
              <td>{patient.department}</td>
              <td>{patient.doctor}</td>
              <td>{formatDate(patient.admission_date)}</td>
              <td>
                <span className={`status-badge status-${patient.status.toLowerCase()}`}>
                  {patient.status}
                </span>
              </td>
              <td>
                <div className="action-buttons">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => onEdit(patient)}
                    aria-label={`Edit ${patient.name}`}
                    title="Edit patient"
                  >
                    <Pencil size={16} />
                  </button>
                  {patient.status === 'Admitted' && (
                    <button
                      type="button"
                      className="icon-btn icon-btn-success"
                      onClick={() => onDischarge(patient)}
                      aria-label={`Discharge ${patient.name}`}
                      title="Discharge patient"
                    >
                      <UserCheck size={16} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    onClick={() => onDelete(patient)}
                    aria-label={`Delete ${patient.name}`}
                    title="Delete patient"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
