import React, { useEffect, useState } from 'react'
import './Contact.css'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'

const Contact = () => {
  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchCafeDetails = async () => {
      try {
        const response = await fetch(`${API_URL}/cafe-details`)
        const result = await response.json()
        if (!response.ok || !result.success || !result.data) {
          throw new Error(result.message || 'Unable to load cafe details.')
        }
        setDetails(result.data)
      } catch (fetchError) {
        console.error('Failed to load cafe details:', fetchError)
        setError(fetchError.message || 'Unable to load cafe details.')
      } finally {
        setLoading(false)
      }
    }

    fetchCafeDetails()
  }, [])

  const mapUrl = details?.mapUrl
    || (details?.address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(details.address)}`
      : '')

  return (
    <main className="contact-page">
      <section className="contact-hero" aria-labelledby="contact-title">
        <div>
          
          <p className="contact-eyebrow">Come say hello</p>
          <h1 id="contact-title">Find your<br /><em>coffee corner.</em></h1>
          <p className="contact-intro">
            Questions, collaborations, or simply looking for your next table?
            We would love to hear from you.
          </p>
          {loading && <p className="contact-data-message" role="status">Loading cafe details...</p>}
          {error && <p className="contact-data-error" role="alert">{error}</p>}
        </div>
        <div className="contact-hero-note" aria-hidden="true">
          <span>CS</span>
          <p>Coffee<br />on. shot.</p>
        </div>
      </section>

      {details && (
        <>
          <section className="contact-grid" aria-label={`${details.cafeName} contact details`}>
            <article className="contact-card contact-location-card">
              <span className="contact-card-number">01</span>
              <p className="contact-card-label">Main location</p>
              <h2>Visit the<br /><em>first table.</em></h2>
              <address>{details.address}</address>
              {mapUrl && (
                <a className="contact-map-link" href={mapUrl} target="_blank" rel="noreferrer">
                  Open in Google Maps <span aria-hidden="true">↗</span>
                </a>
              )}
            </article>

            <article className="contact-card contact-details-card">
              <span className="contact-card-number">02</span>
              <p className="contact-card-label">{details.cafeName} contact</p>
              <div className="contact-detail-row">
                <span>Phone</span>
                <a href={`tel:${details.phone}`}>{details.phone}</a>
              </div>
              <div className="contact-detail-row">
                <span>Email</span>
                <a href={`mailto:${details.email}`}>{details.email}</a>
              </div>
              <div className="contact-detail-row">
                <span>Opening hours</span>
                <span className="contact-opening-hours">{details.openingHours}</span>
              </div>
            </article>
          </section>

          <div className="contact-franchise-banner" aria-label="Franchise opportunity">
            <div className="contact-ad-brief">
              <p>{details.franchiseMessage}</p>
              <a href={`mailto:${details.email}`} className="contact-get-in-touch">Get in touch</a>
            </div>
          </div>
        </>
      )}
    </main>
  )
}

export default Contact