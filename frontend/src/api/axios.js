import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      return Promise.reject(error.response.data)
    }
    if (error.code === 'ECONNABORTED') {
      return Promise.reject({
        success: false,
        message: 'Request timed out. Please try again.',
        errors: {},
      })
    }
    return Promise.reject({
      success: false,
      message: 'Unable to connect to the server. Please check your connection and try again.',
      errors: {},
    })
  }
)

export default api
