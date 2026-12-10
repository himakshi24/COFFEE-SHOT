import React, { useEffect, useState } from 'react'
import './LaunchEvent.css'

const MAX_PHOTOS = 5
const MAX_PHOTO_SIZE = 1024 * 1024
const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const initialForm = {
  eventGroupName: '',
  peopleNames: '',
  peopleCount: '',
  date: '',
  time: '',
  eventType: '',
  location: '',
  contactNumber: '',
  email: '',
}

const LaunchEvent = ({ onRequestSubmit, children }) => {
  const [form, setForm] = useState(initialForm)
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [photos, setPhotos] = useState([])
  const [photoError, setPhotoError] = useState('')
  const [photoPreviews, setPhotoPreviews] = useState([])

  useEffect(() => {
    const previewUrls = photos.map((photo) => URL.createObjectURL(photo))
    setPhotoPreviews(previewUrls)

    return () => previewUrls.forEach((url) => URL.revokeObjectURL(url))
  }, [photos])

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
  }

  const updatePhotos = (event) => {
    const selectedPhotos = Array.from(event.target.files || [])
    const nextPhotos = [...photos, ...selectedPhotos]

    if (nextPhotos.length > MAX_PHOTOS) {
      setPhotoError(`You can add up to ${MAX_PHOTOS} event photos.`)
      event.target.value = ''
      return
    }

    const invalidPhoto = selectedPhotos.find((photo) => (
      !ALLOWED_PHOTO_TYPES.includes(photo.type) || photo.size > MAX_PHOTO_SIZE
    ))

    if (invalidPhoto) {
      setPhotoError('Choose JPG, PNG, or WebP photos smaller than 1 MB each.')
      event.target.value = ''
      return
    }

    setPhotoError('')
    setPhotos(nextPhotos)
    event.target.value = ''
  }

  const removePhoto = (indexToRemove) => {
    setPhotos((currentPhotos) => currentPhotos.filter((_, index) => index !== indexToRemove))
    setPhotoError('')
  }

  const submitRequest = async (event) => {
    event.preventDefault()
    if (photoError) return

    let photoData
    try {
      photoData = await Promise.all(photos.map((photo) => new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve({ name: photo.name, dataUrl: reader.result })
        reader.onerror = () => reject(new Error(`Unable to read ${photo.name}.`))
        reader.readAsDataURL(photo)
      })))
    } catch (error) {
      setPhotoError(error.message)
      return
    }

    try {
      setSubmitting(true)
      await onRequestSubmit({ ...form, photos: photoData })
      setSubmitted(true)
      setForm(initialForm)
      setPhotos([])
    } catch {
      setSubmitted(false)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="launch-event-page">
      <section className="launch-event-intro" aria-labelledby="launch-event-title">
        <p className="launch-event-eyebrow">Make it yours at Coffee Shot</p>
        <h1 id="launch-event-title">Launch an<br /><em>event.</em></h1>
        <p>Tell us about your group and we will help shape a memorable table, tasting, or celebration.</p>
      </section>

      <section className="launch-event-form-section" aria-labelledby="launch-form-title">
        <div className="launch-event-form-heading">
          <p className="launch-event-eyebrow">Event request</p>
          <h2 id="launch-form-title">Bring your people together.</h2>
        </div>
        <form className="launch-event-form" onSubmit={submitRequest}>
          <label>Event group name
            <input name="eventGroupName" value={form.eventGroupName} onChange={updateField} placeholder="e.g. The Sunday Club" required />
          </label>
          <label>Names of people in event group
            <textarea name="peopleNames" value={form.peopleNames} onChange={updateField} placeholder="Add names separated by commas" rows="3" required />
          </label>
          <label>Number of people
            <input name="peopleCount" type="number" min="1" max="500" value={form.peopleCount} onChange={updateField} placeholder="e.g. 12" required />
          </label>
          <label>Date
            <input name="date" type="date" value={form.date} onChange={updateField} required />
          </label>
          <label>Time
            <input name="time" type="time" value={form.time} onChange={updateField} required />
          </label>
          <label>Type of event
            <select name="eventType" value={form.eventType} onChange={updateField} required>
              <option value="">Choose event type</option>
              <option value="birthday">Birthday</option>
              <option value="work-meetup">Work meetup</option>
              <option value="private-party">Private party</option>
              <option value="workshop">Workshop</option>
              <option value="music-event">Music event</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label>Location
            <input name="location" value={form.location} onChange={updateField} placeholder="e.g. Coffee Shot, Koramangala" required />
          </label>
          <label>Contact number
            <input name="contactNumber" type="tel" inputMode="tel" pattern="[0-9+ ()-]{7,}" value={form.contactNumber} onChange={updateField} placeholder="e.g. +91 98765 43210" required />
          </label>
          <label>Email ID
            <input name="email" type="email" value={form.email} onChange={updateField} placeholder="you@example.com" required />
          </label>
          <div className="launch-event-photos">
            <label htmlFor="launch-event-photo-input">Event photos for the gallery (optional)</label>
            <input
              id="launch-event-photo-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={updatePhotos}
              aria-describedby="launch-event-photos-help"
            />
            <span id="launch-event-photos-help" className="launch-event-photo-help">
              Add up to {MAX_PHOTOS} JPG, PNG, or WebP photos, up to 1 MB each. Photos appear in the public gallery if your event is approved.
            </span>
            {photos.length > 0 && (
              <span className="launch-event-photo-list">
                {photos.map((photo, index) => (
                  <span className="launch-event-photo-item" key={`${photo.name}-${index}`}>
                    <img src={photoPreviews[index]} alt={`Preview of ${photo.name}`} />
                    <span>{photo.name}</span>
                    <button type="button" onClick={() => removePhoto(index)} aria-label={`Remove ${photo.name}`}>Remove</button>
                  </span>
                ))}
              </span>
            )}
          </div>
          {photoError && <p className="launch-event-photo-error" role="alert">{photoError}</p>}
          <button className="launch-request-button" type="submit" disabled={submitting}>
            {submitting ? 'Sending request...' : 'Send request to admin'}
            {!submitting && <span aria-hidden="true">↗</span>}
          </button>
          {submitted && <p className="launch-request-success" role="status">Request sent to the Coffee Shot admin team.</p>}
        </form>
      </section>
      {children}
    </main>
  )
}

export default LaunchEvent
