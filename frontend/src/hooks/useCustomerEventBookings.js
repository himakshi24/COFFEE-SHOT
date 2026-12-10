import { useCallback, useEffect, useState } from 'react'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'

const useCustomerEventBookings = () => {
  const [bookings, setBookings] = useState([])
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(localStorage.getItem('token')))
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')))
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    const token = localStorage.getItem('token')
    setIsAuthenticated(Boolean(token))
    if (!token) {
      setBookings([])
      setError('')
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${API_URL}/event-bookings/my`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const result = await response.json()

      if (response.status === 401) {
        setIsAuthenticated(false)
        throw new Error('Your session expired. Sign in again to check booking status.')
      }
      if (!response.ok || !result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || 'Could not load your event bookings.')
      }

      setBookings(result.data)
    } catch (fetchError) {
      console.error('Failed to load customer event bookings:', fetchError)
      setError(fetchError.message || 'Could not load your event bookings.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { bookings, isAuthenticated, loading, error, refresh }
}

export default useCustomerEventBookings
