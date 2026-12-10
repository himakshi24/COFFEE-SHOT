import { useCallback, useEffect, useState } from 'react'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'

const useCustomerEventLaunchRequests = () => {
  const [requests, setRequests] = useState([])
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(localStorage.getItem('token')))
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')))
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    const token = localStorage.getItem('token')
    setIsAuthenticated(Boolean(token))
    if (!token) {
      setRequests([])
      setError('')
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${API_URL}/event-launch-requests/my`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const result = await response.json()

      if (response.status === 401) {
        setIsAuthenticated(false)
        throw new Error('Your session expired. Sign in again to check request status.')
      }
      if (!response.ok || !result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || 'Could not load your event requests.')
      }

      setRequests(result.data)
    } catch (fetchError) {
      console.error('Failed to load customer event launch requests:', fetchError)
      setError(fetchError.message || 'Could not load your event requests.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const addRequest = useCallback((request) => {
    if (!request || !request._id) {
      throw new Error('The saved event request was missing its ID.')
    }
    setRequests((current) => [request, ...current])
  }, [])

  return { requests, isAuthenticated, loading, error, refresh, addRequest }
}

export default useCustomerEventLaunchRequests
