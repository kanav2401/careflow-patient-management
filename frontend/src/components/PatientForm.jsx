import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { X } from 'lucide-react'
import { validatePatientForm, getMaxAdmissionDate } from '../utils/validation'

const EMPTY_FORM = {
  name: '',
  age: '',
  gender: '',
  ward: '',
  department: '',
  doctor: '',
  admissionDate: '',
  status: 'Admitted',
}

function patientToForm(patient) {
  return {
    name: patient.name || '',
    age: patient.age ?? '',
    gender: patient.gender || '',
    ward: patient.ward || '',
    department: patient.department || '',
    doctor: patient.doctor || '',
    admissionDate: patient.admission_date ? patient.admission_date.slice(0, 10) : '',
    status: patient.status || 'Admitted',
  }
}

function formToPayload(form) {
  return {
    name: form.name.trim(),
    age: Number(form.age),
    gender: form.gender,
    ward: form.ward,
    department: form.department,
    doctor: form.doctor,
    admission_date: form.admissionDate,
    status: form.status,
  }
}

export default function PatientForm({ isOpen, patient, options, onClose, onSubmit }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [serverErrors, setServerErrors] = useState({})

  const isEdit = Boolean(patient)

  useEffect(() => {
    if (isOpen) {
      setForm(patient ? patientToForm(patient) : EMPTY_FORM)
      setErrors({})
      setServerErrors({})
      setSubmitting(false)
    }
  }, [isOpen, patient])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting) onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [isOpen, submitting, onClose])

  if (!isOpen) return null

  const doctorOptions = options.doctorsByDepartment?.[form.department] || []

  const handleChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value }
      if (field === 'department' && prev.doctor) {
        const allowed = options.doctorsByDepartment?.[value] || []
        if (!allowed.includes(prev.doctor)) {
          next.doctor = ''
        }
      }
      return next
    })
    setErrors((prev) => ({ ...prev, [field]: undefined }))
    setServerErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validationErrors = validatePatientForm(form, options)
    setErrors(validationErrors)
    setServerErrors({})
    if (Object.keys(validationErrors).length > 0) return

    setSubmitting(true)
    try {
      const result = await onSubmit(formToPayload(form), patient?.id)
      if (result?.success) {
        toast.success(isEdit ? 'Patient updated successfully' : 'Patient added successfully')
        onClose()
      } else {
        const apiErrors = result?.errors || {}
        const mapped = {}
        const fieldMap = {
          name: 'name',
          age: 'age',
          gender: 'gender',
          ward: 'ward',
          department: 'department',
          doctor: 'doctor',
          admission_date: 'admissionDate',
          status: 'status',
        }
        Object.entries(apiErrors).forEach(([key, message]) => {
          mapped[fieldMap[key] || key] = message
        })
        if (Object.keys(mapped).length > 0) {
          setServerErrors(mapped)
        } else {
          toast.error(result?.message || 'Failed to save patient')
        }
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to save patient')
    } finally {
      setSubmitting(false)
    }
  }

  const fieldError = (field) => errors[field] || serverErrors[field]

  return (
    <div className="modal-overlay" onClick={() => !submitting && onClose()} role="presentation">
      <div
        className="modal patient-form-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="patient-form-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h3 id="patient-form-title">{isEdit ? 'Edit Patient' : 'Add New Patient'}</h3>
            <p>{isEdit ? 'Update the patient details below.' : 'Fill in the details to register a new patient.'}</p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close form"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="patient-name">
                Full Name <span className="required">*</span>
              </label>
              <input
                id="patient-name"
                type="text"
                placeholder="e.g. Rahul Verma"
                value={form.name}
                onChange={(event) => handleChange('name', event.target.value)}
                className={fieldError('name') ? 'input-error' : ''}
                autoComplete="off"
              />
              {fieldError('name') && <span className="field-error">{fieldError('name')}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="patient-age">
                Age <span className="required">*</span>
              </label>
              <input
                id="patient-age"
                type="number"
                min="0"
                max="120"
                placeholder="e.g. 30"
                value={form.age}
                onChange={(event) => handleChange('age', event.target.value)}
                className={fieldError('age') ? 'input-error' : ''}
              />
              {fieldError('age') && <span className="field-error">{fieldError('age')}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="patient-gender">
                Gender <span className="required">*</span>
              </label>
              <select
                id="patient-gender"
                value={form.gender}
                onChange={(event) => handleChange('gender', event.target.value)}
                className={fieldError('gender') ? 'input-error' : ''}
              >
                <option value="">Select gender</option>
                {options.genders.map((gender) => (
                  <option key={gender} value={gender}>
                    {gender}
                  </option>
                ))}
              </select>
              {fieldError('gender') && <span className="field-error">{fieldError('gender')}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="patient-ward">
                Ward <span className="required">*</span>
              </label>
              <select
                id="patient-ward"
                value={form.ward}
                onChange={(event) => handleChange('ward', event.target.value)}
                className={fieldError('ward') ? 'input-error' : ''}
              >
                <option value="">Select ward</option>
                {options.wards.map((ward) => (
                  <option key={ward} value={ward}>
                    {ward}
                  </option>
                ))}
              </select>
              {fieldError('ward') && <span className="field-error">{fieldError('ward')}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="patient-department">
                Department <span className="required">*</span>
              </label>
              <select
                id="patient-department"
                value={form.department}
                onChange={(event) => handleChange('department', event.target.value)}
                className={fieldError('department') ? 'input-error' : ''}
              >
                <option value="">Select department</option>
                {options.departments.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
              {fieldError('department') && <span className="field-error">{fieldError('department')}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="patient-doctor">
                Doctor <span className="required">*</span>
              </label>
              <select
                id="patient-doctor"
                value={form.doctor}
                onChange={(event) => handleChange('doctor', event.target.value)}
                disabled={!form.department}
                className={fieldError('doctor') ? 'input-error' : ''}
              >
                <option value="">
                  {form.department ? 'Select doctor' : 'Select department first'}
                </option>
                {doctorOptions.map((doctor) => (
                  <option key={doctor} value={doctor}>
                    {doctor}
                  </option>
                ))}
              </select>
              {fieldError('doctor') && <span className="field-error">{fieldError('doctor')}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="patient-admission-date">
                Admission Date <span className="required">*</span>
              </label>
              <input
                id="patient-admission-date"
                type="date"
                value={form.admissionDate}
                max={getMaxAdmissionDate()}
                onChange={(event) => handleChange('admissionDate', event.target.value)}
                className={fieldError('admissionDate') ? 'input-error' : ''}
              />
              {fieldError('admissionDate') && (
                <span className="field-error">{fieldError('admissionDate')}</span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="patient-status">Status</label>
              <select
                id="patient-status"
                value={form.status}
                onChange={(event) => handleChange('status', event.target.value)}
              >
                {options.statuses.map((statusOption) => (
                  <option key={statusOption} value={statusOption}>
                    {statusOption}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : isEdit ? 'Update Patient' : 'Save Patient'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
