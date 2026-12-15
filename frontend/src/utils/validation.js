const NAME_PATTERN = /^[A-Za-z]+(?: [A-Za-z]+)*$/

export function validatePatientForm(form, options) {
  const errors = {}

  const name = (form.name || '').trim()
  if (!name) {
    errors.name = 'Name is required'
  } else if (!NAME_PATTERN.test(name)) {
    errors.name = 'Name must contain letters and spaces only'
  }

  const ageRaw = form.age
  if (ageRaw === '' || ageRaw === null || ageRaw === undefined) {
    errors.age = 'Age is required'
  } else {
    const age = Number(ageRaw)
    if (!Number.isInteger(age) || age < 0 || age > 120) {
      errors.age = 'Age must be a whole number between 0 and 120'
    }
  }

  if (!form.gender) {
    errors.gender = 'Gender is required'
  } else if (options.genders && !options.genders.includes(form.gender)) {
    errors.gender = 'Please select a valid gender'
  }

  if (!form.ward) {
    errors.ward = 'Ward is required'
  } else if (options.wards && !options.wards.includes(form.ward)) {
    errors.ward = 'Please select a valid ward'
  }

  if (!form.department) {
    errors.department = 'Department is required'
  } else if (options.departments && !options.departments.includes(form.department)) {
    errors.department = 'Please select a valid department'
  }

  if (!form.doctor) {
    errors.doctor = 'Doctor is required'
  } else {
    const doctors = options.doctorsByDepartment?.[form.department] || []
    if (doctors.length > 0 && !doctors.includes(form.doctor)) {
      errors.doctor = 'Selected doctor does not belong to the selected department'
    }
  }

  if (!form.admissionDate) {
    errors.admissionDate = 'Admission date is required'
  } else {
    const selected = new Date(`${form.admissionDate}T00:00:00`)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (Number.isNaN(selected.getTime())) {
      errors.admissionDate = 'Please enter a valid date'
    } else if (selected > today) {
      errors.admissionDate = 'Admission date cannot be a future date'
    }
  }

  return errors
}

export function getMaxAdmissionDate() {
  const now = new Date()
  const istOffset = 5.5 * 60 * 60 * 1000
  const ist = new Date(now.getTime() + istOffset + now.getTimezoneOffset() * 60 * 1000)
  const year = ist.getFullYear()
  const month = String(ist.getMonth() + 1).padStart(2, '0')
  const day = String(ist.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
