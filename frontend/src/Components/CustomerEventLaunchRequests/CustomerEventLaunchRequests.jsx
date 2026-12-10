import React from 'react'
import { Link } from 'react-router-dom'
import './CustomerEventLaunchRequests.css'

const STATUS_LABELS = {
  pending: 'Awaiting review',
  approved: 'Approved',
  rejected: 'Not approved',
  unknown: 'Status unavailable',
}

const formatUpdatedAt = (request) => {
  const date = new Date(request.updatedAt || request.createdAt)
  if (!Number.isFinite(date.getTime())) return 'Update time unavailable'
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

const CustomerEventLaunchRequests = ({
  requests,
  isAuthenticated,
  loading,
  error,
  onRefresh,
}) => (
  <section className="customer-launch-requests" aria-labelledby="customer-launch-requests-title">
    <header className="customer-launch-requests-heading">
      <div>
        <p className="customer-launch-requests-eyebrow">Host view</p>
        <h2 id="customer-launch-requests-title">Your event requests</h2>
        <p>Check the latest response from the Coffee Shot team.</p>
      </div>
      {isAuthenticated && (
        <button type="button" className="customer-launch-refresh" onClick={onRefresh} disabled={loading}>
          <span aria-hidden="true" className={loading ? 'customer-launch-refresh-icon is-spinning' : 'customer-launch-refresh-icon'}>↻</span>
          Refresh
        </button>
      )}
    </header>

    {!isAuthenticated ? (
      <p className="customer-launch-requests-note">
        <Link to="/login">Sign in</Link> to view the status of your event requests.
      </p>
    ) : (
      <>
        {error && <p className="customer-launch-requests-error" role="alert">{error}</p>}
        {loading ? (
          <p className="customer-launch-requests-note" role="status">Loading your requests...</p>
        ) : requests.length > 0 ? (
          <div className="customer-launch-request-list">
            {requests.map((request) => {
              const status = STATUS_LABELS[request.status] ? request.status : 'unknown'
              return (
                <article className="customer-launch-request-card" key={request._id}>
                  <div className="customer-launch-request-title">
                    <div>
                      <span className="customer-launch-request-type">{request.title || request.hostName}</span>
                      <h3>{request.hostName}</h3>
                    </div>
                    <span className={`customer-launch-request-status is-${status}`}>
                      {STATUS_LABELS[status]}
                    </span>
                  </div>
                  <div className="customer-launch-request-meta">
                    <span><span className="customer-launch-status-icon" aria-hidden="true">◷</span>{request.date || 'Date not provided'}</span>
                    {request.time && <span><span className="customer-launch-status-icon" aria-hidden="true">◷</span>{request.time}</span>}
                    {request.location && <span><span className="customer-launch-status-icon" aria-hidden="true">⌖</span>{request.location}</span>}
                    {request.expectedGuests > 0 && (
                      <span><span className="customer-launch-status-icon" aria-hidden="true">♧</span>{request.expectedGuests} guests</span>
                    )}
                  </div>
                  {request.adminNotes && status !== 'pending' && (
                    <p className="customer-launch-request-note">{request.adminNotes}</p>
                  )}
                  <p className="customer-launch-request-updated">
                    Last updated {formatUpdatedAt(request)}
                  </p>
                </article>
              )
            })}
          </div>
        ) : (
          <p className="customer-launch-requests-note">You haven’t submitted any event requests yet.</p>
        )}
      </>
    )}
  </section>
)

export default CustomerEventLaunchRequests
