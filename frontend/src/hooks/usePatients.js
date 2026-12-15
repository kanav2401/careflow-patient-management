import { useCallback, useEffect, useRef, useState } from 'react'
import { patientApi } from '../api/patientApi'

const DEFAULT_OPTIONS = {
  genders: [],
  wards: [],
  departments: [],
  doctorsByDepartment: {},
  statuses: [],
}

export function usePatients(filters) {
  const [patients, setPatients] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, total_pages: 0 })
  const [stats, setStats] = useState({ total: 0, admitted: 0, discharged: 0, todays_admissions: 0 })
  const [options, setOptions] = useState(DEFAULT_OPTIONS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const requestIdRef = useRef(0)

  const fetchOptions = useCallback(async () => {
    try {
      const response = await patientApi.getOptions()
      const data = response.data?.data || {}
      setOptions({
        genders: data.genders || [],
        wards: data.wards || [],
        departments: data.departments || [],
        doctorsByDepartment: data.doctors_by_department || {},
        statuses: data.statuses || [],
      })
    } catch {
      setOptions(DEFAULT_OPTIONS)
    }
  }, [])

  const fetchStats = useCallback(async () => {
    try {
      const response = await patientApi.getStats()
      if (response.data?.success) {
        setStats(response.data.data)
      }
    } catch {
      // stats failure is non-blocking
    }
  }, [])

  const fetchPatients = useCallback(async () => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError(null)
    try {
      const params = {}
      if (filters.search) params.search = filters.search
      if (filters.ward) params.ward = filters.ward
      if (filters.department) params.department = filters.department
      if (filters.doctor) params.doctor = filters.doctor
      if (filters.status) params.status = filters.status
      params.page = filters.page
      params.limit = filters.limit

      const response = await patientApi.getPatients(params)
      if (requestId !== requestIdRef.current) return
      const data = response.data?.data
      if (response.data?.success && data) {
        setPatients(data.patients || [])
        setPagination(data.pagination || { page: 1, limit: filters.limit, total: 0, total_pages: 0 })
      } else {
        setError(response.data?.message || 'Failed to load patients')
      }
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setError(err?.message || 'Failed to load patients')
      setPatients([])
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false)
      }
    }
  }, [filters])

  useEffect(() => {
    fetchOptions()
  }, [fetchOptions])

  useEffect(() => {
    fetchPatients()
  }, [fetchPatients])

  const refresh = useCallback(() => {
    fetchPatients()
    fetchStats()
  }, [fetchPatients, fetchStats])

  const createPatient = useCallback(
    async (payload) => {
      const response = await patientApi.createPatient(payload)
      if (response.data?.success) {
        refresh()
      }
      return response.data
    },
    [refresh]
  )

  const updatePatient = useCallback(
    async (id, payload) => {
      const response = await patientApi.updatePatient(id, payload)
      if (response.data?.success) {
        refresh()
      }
      return response.data
    },
    [refresh]
  )

  const deletePatient = useCallback(
    async (id) => {
      const response = await patientApi.deletePatient(id)
      if (response.data?.success) {
        refresh()
      }
      return response.data
    },
    [refresh]
  )

  const dischargePatient = useCallback(
    async (id) => {
      const response = await patientApi.dischargePatient(id)
      if (response.data?.success) {
        refresh()
      }
      return response.data
    },
    [refresh]
  )

  return {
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
  }
}
