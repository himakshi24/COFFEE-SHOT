import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './Offers.css'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'
const fallbackImage = 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=85'

const isCurrentOffer = (offer, now = Date.now()) => (
  Boolean(offer.title)
  && offer.isActive !== false
  && Number.isFinite(new Date(offer.validUntil).getTime())
  && new Date(offer.validUntil).getTime() >= now
  && (!offer.menuItemId || offer.menuItemId.isAvailable !== false)
)

const OfferCard = ({ offer }) => {
  const menuItem = offer.menuItemId && typeof offer.menuItemId === 'object'
    ? offer.menuItemId
    : null
  const image = offer.hasBannerPhoto
    ? `${API_URL}/offers/${encodeURIComponent(offer._id)}/banner-photo?v=${offer.bannerPhotoVersion}`
    : offer.image || menuItem?.image || fallbackImage
  const expiry = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(offer.validUntil))

  return (
    <article className="offer-card">
      <div className="offer-card-image-wrap">
        <img src={image} alt={menuItem?.name || offer.title} className="offer-card-image" />
        <span className="offer-card-label">{offer.discountPercent}% OFF</span>
      </div>
      <div className="offer-card-content">
        <div className="offer-card-title-row">
          <h3>{offer.title}</h3>
          {menuItem && <strong>₹{Number(menuItem.price || 0)}</strong>}
        </div>
        {menuItem && <p className="offer-card-menu-item">For {menuItem.name}</p>}
        <p>{offer.description}</p>
        <div className="offer-card-meta">
          <span>Valid until {expiry}</span>
          {menuItem && menuItem.isAvailable !== false
            ? <Link to={`/description?itemId=${encodeURIComponent(menuItem._id)}`}>View item ↗</Link>
            : <span>Limited-time offer</span>}
        </div>
      </div>
    </article>
  )
}

const Offers = () => {
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    const fetchOffers = async () => {
      try {
        const response = await fetch(`${API_URL}/offers`)
        const data = await response.json()
        if (!response.ok || !data.success || !Array.isArray(data.data)) {
          throw new Error(data.message || 'Could not load current offers.')
        }

        const currentOffers = data.data
          .filter((offer) => isCurrentOffer(offer))
          .sort((first, second) => new Date(first.validUntil) - new Date(second.validUntil))
        if (isMounted) setOffers(currentOffers)
      } catch (fetchError) {
        console.error('Failed to load customer offers:', fetchError)
        if (isMounted) setError(fetchError.message || 'Could not load current offers.')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    fetchOffers()
    return () => {
      isMounted = false
    }
  }, [])

  return (
    <main className="description-page">
      <section className="description-intro" aria-labelledby="offers-title">
        <p className="description-eyebrow">Fresh from Coffee Shot</p>
        <h1 id="offers-title">GREAT <span>OFFERS</span></h1>
        <p className="description-lead">Explore current promotions selected by Coffee Shot. Offers are available until their expiry date.</p>
      </section>

      <section className="description-section customer-offers-section" aria-labelledby="current-offers-title">
        <div className="description-section-heading">
          <div>
            <p className="description-eyebrow">Today’s picks</p>
            <h2 id="current-offers-title">Current Offers</h2>
          </div>
          {!loading && offers.length > 0 && (
            <span className="description-scroll-hint">{offers.length} offer{offers.length === 1 ? '' : 's'} available</span>
          )}
        </div>

        {loading ? (
          <p className="customer-offers-state" role="status">Loading current offers...</p>
        ) : error ? (
          <p className="customer-offers-state is-error" role="alert">{error}</p>
        ) : offers.length > 0 ? (
          <div className="customer-offers-grid">
            {offers.map((offer) => <OfferCard key={offer._id} offer={offer} />)}
          </div>
        ) : (
          <p className="customer-offers-state">There are no active offers right now. Please check back soon.</p>
        )}
      </section>
    </main>
  )
}

export default Offers
