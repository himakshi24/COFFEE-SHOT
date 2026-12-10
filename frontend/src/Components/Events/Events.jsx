import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import CustomerEventLaunchRequests from '../CustomerEventLaunchRequests/CustomerEventLaunchRequests'
import CustomerEventBookings from '../CustomerEventBookings/CustomerEventBookings'
import useCustomerEventLaunchRequests from '../../hooks/useCustomerEventLaunchRequests'
import useCustomerEventBookings from '../../hooks/useCustomerEventBookings'
import './Events.css'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'
const EVENT_IMAGE_FALLBACK = 'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=900&q=85'

const EventCard = ({ event, previous = false, onBookEvent, onViewGallery }) => (
  <article className="event-card">
    <div className="event-card-image-wrap">
      <img src={event.image || EVENT_IMAGE_FALLBACK} alt="" className="event-card-image" />
      <span className={`event-card-label ${previous ? 'is-previous' : ''}`}>{previous ? 'Previous event' : 'Book now'}</span>
    </div>
    <div className="event-card-content">
      <h3>{event.name}</h3>
      {event.description && <p className="event-card-description">{event.description}</p>}
      <div className="event-card-detail"><span aria-hidden="true">◷</span><span>{event.date} · {event.time}</span></div>
      <div className="event-card-detail"><span aria-hidden="true">⌖</span><span>{event.location}</span></div>
      {event.rating && <div className="event-card-rating"><span aria-hidden="true">★</span> {event.rating} attendee rating</div>}
      {event.photoCount > 0 && <button className="event-gallery-button" type="button" onClick={() => onViewGallery(event)}>View gallery ({event.photoCount})</button>}
      {!previous && <button className="event-book-button" type="button" onClick={() => onBookEvent(event)}>Book now <span aria-hidden="true">↗</span></button>}
    </div>
  </article>
)

const reviewStars = [1, 2, 3, 4, 5]

const Events = () => {
  const [activeSlide, setActiveSlide] = useState(0)
  const [eventReviews, setEventReviews] = useState([])
  const [reviewEventId, setReviewEventId] = useState('')
  const [reviewCustomer, setReviewCustomer] = useState('')
  const [reviewMessage, setReviewMessage] = useState('')
  const [reviewRating, setReviewRating] = useState(5)
  const [editingReviewId, setEditingReviewId] = useState(null)
  const [events, setEvents] = useState([])
  const [eventsLoading, setEventsLoading] = useState(true)
  const [eventsError, setEventsError] = useState('')
  const [galleryEvent, setGalleryEvent] = useState(null)
  const [galleryPhotos, setGalleryPhotos] = useState([])
  const [galleryLoading, setGalleryLoading] = useState(false)
  const [galleryError, setGalleryError] = useState('')
  const launchRequests = useCustomerEventLaunchRequests()
  const eventBookings = useCustomerEventBookings()
  const currentUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null')
    } catch (error) {
      return null
    }
  }, [])
  const now = Date.now()
  const upcomingEvents = events.filter((event) => event.scheduledAt.getTime() >= now)
  const pastEvents = events.filter((event) => event.scheduledAt.getTime() < now).reverse()
  const featuredEvents = upcomingEvents.filter((event) => event.isFeatured)
  const reviewableEvents = events

  const fetchEventReviews = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/event-reviews`)
      const data = await response.json()

      if (!response.ok || !data.success || !Array.isArray(data.data)) {
        return
      }

      const eventMap = new Map(
        events.map((eventItem) => [String(eventItem._id || eventItem.id), eventItem.name])
      )

      const mappedReviews = data.data.map((review) => {
        const eventId = review.eventId && typeof review.eventId === 'object' ? review.eventId._id : review.eventId
        const reviewUserId = review.userId && typeof review.userId === 'object' ? review.userId._id : review.userId
        const eventName = review.eventId && typeof review.eventId === 'object'
          ? review.eventId.title
          : eventMap.get(String(eventId || '')) || 'Event'

        return {
          id: review._id || review.id,
          eventId: String(eventId || ''),
          userId: reviewUserId ? String(reviewUserId) : '',
          customer: review.customer,
          rating: Number(review.rating),
          message: review.message,
          adminReply: review.adminReply || '',
          eventName,
        }
      })

      setEventReviews(mappedReviews)
    } catch (error) {
      console.error('Failed to fetch event reviews:', error)
    }
  }, [events])

  useEffect(() => {
    if (featuredEvents.length < 2) return undefined
    const timer = window.setInterval(() => setActiveSlide((current) => (current + 1) % featuredEvents.length), 5000)
    return () => window.clearInterval(timer)
  }, [featuredEvents.length])

  useEffect(() => {
    const fetchEvents = async () => {
      setEventsLoading(true)
      setEventsError('')
      try {
        const response = await fetch(`${API_URL}/events`)
        const data = await response.json()

        if (!response.ok || !data.success || !Array.isArray(data.data)) {
          throw new Error(data.message || 'Unable to load events.')
        }

        const mappedEvents = data.data.map((event) => {
          const eventDate = new Date(event.date)
          if (!Number.isFinite(eventDate.getTime())) return null

          return {
            ...event,
            id: event._id,
            _id: event._id,
            name: event.title,
            date: eventDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
            time: eventDate.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
            scheduledAt: eventDate,
            location: event.location,
            image: event.image || '',
          }
        }).filter(Boolean)

        setEvents(mappedEvents)
      } catch (error) {
        console.error('Failed to fetch events:', error)
        setEventsError(error.message || 'Unable to load events.')
      } finally {
        setEventsLoading(false)
      }
    }

    fetchEvents()
  }, [])

  useEffect(() => {
    setActiveSlide((current) => Math.min(current, Math.max(featuredEvents.length - 1, 0)))
  }, [featuredEvents.length])

  useEffect(() => {
    if (!events.length) {
      setReviewEventId('')
      return
    }

    setReviewEventId((current) => (
      events.some((event) => String(event._id || event.id) === current)
        ? current
        : String(events[0]._id || events[0].id)
    ))
  }, [events])

  useEffect(() => {
    fetchEventReviews()
  }, [fetchEventReviews])

  const currentFeaturedEvent = featuredEvents[activeSlide]

  const viewEventGallery = async (eventItem) => {
    setGalleryEvent(eventItem)
    setGalleryPhotos([])
    setGalleryError('')
    setGalleryLoading(true)

    try {
      const eventId = eventItem._id || eventItem.id
      const response = await fetch(`${API_URL}/events/${eventId}/photos`)
      const data = await response.json()

      if (!response.ok || !data.success || !Array.isArray(data.data)) {
        throw new Error(data.message || 'Unable to load event photos.')
      }

      setGalleryPhotos(data.data)
    } catch (error) {
      setGalleryError(error.message)
    } finally {
      setGalleryLoading(false)
    }
  }

  const getAuthHeaders = useCallback(() => {
    const token = localStorage.getItem('token')

    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }
  }, [])

  const handleBookEvent = async (eventItem) => {
    const token = localStorage.getItem('token')
    const savedUser = localStorage.getItem('user')
    const user = savedUser ? JSON.parse(savedUser) : null

    if (!token) {
      window.alert('Please log in before booking an event.')
      window.location.href = '/login'
      return
    }

    try {
      const response = await fetch(`${API_URL}/event-bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          eventId: eventItem._id || eventItem.id,
          name: user?.name || 'Guest',
          email: user?.email || '',
          phone: '',
          guestCount: 1,
          message: `Booking request for ${eventItem.name}`,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Booking request failed.')
      }

      await eventBookings.refresh()
      window.alert(data.message || 'Booking request sent successfully.')
    } catch (error) {
      window.alert(error.message)
    }
  }

  const submitEventReview = async (event) => {
    event.preventDefault()
    if (!reviewableEvents.length || !reviewCustomer.trim() || !reviewMessage.trim()) return

    if (!localStorage.getItem('token')) {
      window.alert('Please log in before posting or editing a review.')
      return
    }

    try {
      const payload = {
        eventId: reviewEventId,
        customer: reviewCustomer.trim(),
        rating: reviewRating,
        message: reviewMessage.trim(),
      }

      const response = await fetch(
        editingReviewId ? `${API_URL}/event-reviews/${editingReviewId}` : `${API_URL}/event-reviews`,
        {
          method: editingReviewId ? 'PUT' : 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(payload),
        }
      )

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Unable to save the review.')
      }

      setReviewCustomer('')
      setReviewMessage('')
      setReviewRating(5)
      setEditingReviewId(null)
      await fetchEventReviews()
      window.alert(data.message || 'Review saved successfully.')
    } catch (error) {
      window.alert(error.message)
    }
  }

  const deleteEventReview = async (reviewId) => {
    if (!localStorage.getItem('token')) {
      window.alert('Please log in before deleting a review.')
      return
    }

    try {
      const response = await fetch(`${API_URL}/event-reviews/${reviewId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete the review.')
      }

      await fetchEventReviews()
      if (editingReviewId === reviewId) {
        setEditingReviewId(null)
        setReviewCustomer('')
        setReviewMessage('')
        setReviewRating(5)
      }
    } catch (error) {
      window.alert(error.message)
    }
  }

  const canManageReview = (review) => {
    const userId = currentUser?.id || currentUser?._id

    if (!userId) {
      return false
    }

    return String(review.userId || '') === String(userId)
  }

  const editEventReview = (review) => {
    setEditingReviewId(review.id)
    setReviewEventId(review.eventId)
    setReviewCustomer(review.customer)
    setReviewMessage(review.message)
    setReviewRating(review.rating)
    document.getElementById('event-review-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  return (
    <main className="events-page">
      <section className="events-intro" aria-labelledby="events-title">
        <p className="events-eyebrow">Gather at Coffee Shot</p>
        <h1 id="events-title">Good coffee.<br /><em>Good company.</em></h1>
        <p>There is always room for one more at the table. Find your next evening, contest, or reason to linger.</p>
        {eventsLoading && <p className="events-load-message" role="status">Loading events...</p>}
        {eventsError && <p className="events-load-error" role="alert">{eventsError}</p>}
      </section>

      {currentFeaturedEvent && (
        <section className="contest-slider" aria-label="Featured events">
          <div
            className="contest-slide"
            style={{ backgroundImage: `linear-gradient(90deg, rgba(32, 34, 30, .78), rgba(32, 34, 30, .12)), url(${currentFeaturedEvent.image || EVENT_IMAGE_FALLBACK})` }}
          >
            <div className="contest-copy">
              <p className="events-eyebrow">Featured event</p>
              <h2>{currentFeaturedEvent.name}</h2>
              <p>{currentFeaturedEvent.description}</p>
              <p className="featured-event-meta">{currentFeaturedEvent.date} · {currentFeaturedEvent.time}<br />{currentFeaturedEvent.location}</p>
              <button className="event-book-button" type="button" onClick={() => handleBookEvent(currentFeaturedEvent)}>Book now <span aria-hidden="true">↗</span></button>
            </div>
            {featuredEvents.length > 1 && (
              <div className="contest-controls">
                <button type="button" aria-label="Previous featured event" onClick={() => setActiveSlide((activeSlide - 1 + featuredEvents.length) % featuredEvents.length)}>←</button>
                {featuredEvents.map((event, index) => <button key={event.id} className={index === activeSlide ? 'is-active' : ''} type="button" aria-label={`Show featured event ${index + 1}`} onClick={() => setActiveSlide(index)} />)}
                <button type="button" aria-label="Next featured event" onClick={() => setActiveSlide((activeSlide + 1) % featuredEvents.length)}>→</button>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="events-section" aria-labelledby="previous-events-title">
        <div className="events-section-heading"><div><p className="events-eyebrow">Memories from the table</p><h2 id="previous-events-title">Past events</h2></div>{pastEvents.length > 0 && <span>Swipe to explore →</span>}</div>
        {pastEvents.length > 0 ? (
          <div className="events-card-track">{pastEvents.map((event) => <EventCard event={event} previous key={event.id} onBookEvent={handleBookEvent} onViewGallery={viewEventGallery} />)}</div>
        ) : !eventsLoading && <p className="events-empty-message">No past events yet.</p>}
        <div className="event-review-area">
          <div className="event-review-heading"><div><p className="events-eyebrow">Share your event experience</p><h3>Ratings &amp; reviews</h3></div><span>{eventReviews.length} customer reviews</span></div>
          <div className="event-review-layout">
            <form className="event-review-form" id="event-review-form" onSubmit={submitEventReview}>
              <label>Event<select value={reviewEventId} onChange={(event) => setReviewEventId(event.target.value)} disabled={!reviewableEvents.length}><option value="" disabled>Select an event</option>{reviewableEvents.map((eventOption) => <option key={eventOption._id || eventOption.id} value={String(eventOption._id || eventOption.id)}>{eventOption.name}</option>)}</select></label>
              <label>Your name<input value={reviewCustomer} onChange={(event) => setReviewCustomer(event.target.value)} placeholder="Enter your name" required /></label>
              <label>Rating<div className="event-review-stars">{reviewStars.map((star) => <button className={star <= reviewRating ? 'is-filled' : ''} key={star} type="button" aria-label={`${star} star${star === 1 ? '' : 's'}`} onClick={() => setReviewRating(star)}>★</button>)}</div></label>
              <label>Your review<textarea value={reviewMessage} onChange={(event) => setReviewMessage(event.target.value)} placeholder="Tell us about the event" rows="3" required ></textarea></label>
              <button className="event-review-submit" type="submit" disabled={!reviewableEvents.length}>{editingReviewId ? 'Save review' : 'Post review'} <span aria-hidden="true">↗</span></button>
            </form>
            <div className="event-review-list">
              {eventReviews.map((review) => (
                <article className="event-review" key={review.id}>
                  <div className="event-review-topline">
                    <strong>{review.customer}</strong>
                    <span>{reviewStars.map((star) => <span className={star <= review.rating ? 'is-filled' : ''} key={star}>★</span>)}</span>
                  </div>
                  <small>{review.eventName}</small>
                  <p>{review.message}</p>
                  {review.adminReply && (
                    <div className="event-review-reply">
                      <strong>CoffeeShot response</strong>
                      <p>{review.adminReply}</p>
                    </div>
                  )}
                  {canManageReview(review) && (
                    <div className="event-review-actions">
                      <button type="button" onClick={() => editEventReview(review)}>Edit</button>
                      <button type="button" onClick={() => deleteEventReview(review.id)}>Delete</button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="events-section recent-events-section" aria-labelledby="recent-events-title">
        <div className="events-section-heading">
          <div><p className="events-eyebrow">Happening soon</p><h2 id="recent-events-title">Upcoming events</h2></div>
          <Link className="launch-event-button" to="/launch">Launch an event request <span aria-hidden="true">↗</span></Link>
        </div>
        {upcomingEvents.length > 0 ? (
          <div className="events-card-track">{upcomingEvents.map((event) => <EventCard event={event} key={event.id} onBookEvent={handleBookEvent} onViewGallery={viewEventGallery} />)}</div>
        ) : !eventsLoading && <p className="events-empty-message">No upcoming events at the moment. Please check back soon.</p>}
        <div className="recent-events-host-stack">
          <CustomerEventLaunchRequests
            requests={launchRequests.requests}
            isAuthenticated={launchRequests.isAuthenticated}
            loading={launchRequests.loading}
            error={launchRequests.error}
            onRefresh={launchRequests.refresh}
          />
          <CustomerEventBookings
            bookings={eventBookings.bookings}
            isAuthenticated={eventBookings.isAuthenticated}
            loading={eventBookings.loading}
            error={eventBookings.error}
            onRefresh={eventBookings.refresh}
          />
        </div>
      </section>
      {galleryEvent && (
        <div className="event-gallery-overlay">
          <section className="event-gallery-dialog" role="dialog" aria-modal="true" aria-labelledby="event-gallery-title">
            <div className="event-gallery-heading">
              <h2 id="event-gallery-title">{galleryEvent.name} gallery</h2>
              <button type="button" aria-label="Close event gallery" onClick={() => setGalleryEvent(null)}>×</button>
            </div>
            {galleryLoading && <p role="status">Loading event photos…</p>}
            {galleryError && <p className="event-gallery-error" role="alert">{galleryError}</p>}
            {!galleryLoading && !galleryError && (
              <div className="event-gallery-grid">
                {galleryPhotos.map((photo, index) => (
                  <img
                    key={photo.id}
                    src={`${API_URL}/events/${galleryEvent._id || galleryEvent.id}/photos/${photo.id}`}
                    alt={`${galleryEvent.name}, gallery item ${index + 1}`}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  )
}

export default Events
