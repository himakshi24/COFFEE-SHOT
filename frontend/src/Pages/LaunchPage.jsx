import { useNavigate } from 'react-router-dom'
import LaunchEvent from '../Components/LaunchEvent/LaunchEvent'
import CustomerEventLaunchRequests from '../Components/CustomerEventLaunchRequests/CustomerEventLaunchRequests'
import useCustomerEventLaunchRequests from '../hooks/useCustomerEventLaunchRequests'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'

const LaunchPage = () => {
  const navigate = useNavigate()
  const { requests, isAuthenticated, loading, error, refresh, addRequest } = useCustomerEventLaunchRequests()

  const sendRequestToAdmin = async (request) => {
    const token = localStorage.getItem('token')

    if (!token) {
      navigate('/login')
      throw new Error('Sign in before submitting an event request.')
    }

    try {
      const response = await fetch(`${API_URL}/event-launch-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          hostName: request.eventGroupName,
          email: request.email,
          phone: request.contactNumber,
          title: request.eventGroupName,
          description: request.peopleNames,
          date: request.date,
          time: request.time,
          location: request.location,
          expectedGuests: Number(request.peopleCount || 0),
          photos: request.photos,
        }),
      })

      const data = await response.json()

      if (!response.ok || !data.success || !data.data) {
        throw new Error(data.message || 'Event launch request failed.')
      }

      addRequest(data.data)
      return data
    } catch (error) {
      alert(error.message)
      throw error
    }
  }

  return (
    <LaunchEvent onRequestSubmit={sendRequestToAdmin}>
      <CustomerEventLaunchRequests
        requests={requests}
        isAuthenticated={isAuthenticated}
        loading={loading}
        error={error}
        onRefresh={refresh}
      />
    </LaunchEvent>
  )
}

export default LaunchPage
