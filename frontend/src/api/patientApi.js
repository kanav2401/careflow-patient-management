import api from './axios'

export const patientApi = {
  getOptions: () => api.get('/options'),

  getPatients: (params = {}) => api.get('/patients', { params }),

  getPatient: (id) => api.get(`/patients/${id}`),

  getStats: () => api.get('/patients/stats'),

  createPatient: (data) => api.post('/patients', data),

  updatePatient: (id, data) => api.put(`/patients/${id}`, data),

  deletePatient: (id) => api.delete(`/patients/${id}`),

  dischargePatient: (id) => api.patch(`/patients/${id}/discharge`),
}
