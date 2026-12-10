import React from 'react'
import { Link } from 'react-router-dom'
import './CustomerEventBookings.css'

const STATUS_LABELS = {
  pending: 'Awaiting approval',
  approved: 'Approved',
  rejected: 'Not approved',
  cancelled: 'Cancelled',
  unknown: 'Status unavailable',
}

const formatUpdatedAt = (booking) => {
  const date = new Date(booking.updatedAt || booking.createdAt)
  if (!Number.isFinite(date.getTime())) return 'Update time unavailable'
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

const CustomerEventBookings = ({ bookings, isAuthenticated, loading, error, onRefresh }) => (
  <section className="customer-event-bookings" aria-labelledby="customer-event-bookings-title">
    <header className="customer-event-bookings-heading">
      <div>
        <p className="events-eyebrow">Your reservations</p>
        <h3 id="customer-event-bookings-title">Event booking status</h3>
        <p>Check whether your event booking has been approved.</p>
      </div>
      {isAuthenticated && (
        <button type="button" className="customer-bookings-refresh" onClick={onRefresh} disabled={loading}>
          <span aria-hidden="true" className={loading ? 'customer-bookings-refresh-icon is-spinning' : 'customer-bookings-refresh-icon'}>↻</span>
          Refresh
        </button>
      )}
    </header>

    {!isAuthenticated ? (
      <p className="customer-event-bookings-note"><Link to="/login">Sign in</Link> to view your event bookings.</p>
    ) : (
      <>
        {error && <p className="customer-event-bookings-error" role="alert">{error}</p>}
        {loading ? (
          <p className="customer-event-bookings-note" role="status">Loading your bookings...</p>
        ) : bookings.length > 0 ? (
          <div className="customer-event-booking-list">
            {bookings.map((booking) => {
              const status = STATUS_LABELS[booking.status] ? booking.status : 'unknown'
              const event = booking.eventId && typeof booking.eventId === 'object' ? booking.eventId : null
              return (
                <article className="customer-event-booking-card" key={booking._id}>
                  <div className="customer-event-booking-title">
                    <h4>{event?.title || 'Event unavailable'}</h4>
                    <span className={`customer-event-booking-status is-${status}`}>
                      {STATUS_LABELS[status]}
                    </span>
                  </div>
                  <div className="customer-event-booking-meta">
                    {event?.date && <span><span className="customer-booking-status-icon" aria-hidden="true">◷</span>{new Date(event.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>}
                    {event?.location && <span><span className="customer-booking-status-icon" aria-hidden="true">⌖</span>{event.location}</span>}
                    <span><span className="customer-booking-status-icon" aria-hidden="true">♧</span>{booking.guestCount || 1} guest{Number(booking.guestCount || 1) === 1 ? '' : 's'}</span>
                    <span><span className="customer-booking-status-icon" aria-hidden="true">◷</span>Updated {formatUpdatedAt(booking)}</span>
                  </div>
                  {booking.message && <p className="customer-event-booking-message">{booking.message}</p>}
                </article>
              )
            })}
          </div>
        ) : (
          <p className="customer-event-bookings-note">You haven’t booked any events yet.</p>
        )}
      </>
    )}
  </section>
)

export default CustomerEventBookings
