import React, { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './AdminMenuPage.css'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'
const categories = [
  'Mocktails', 'Milkshakes', 'Soups', 'Sandwiches', 'Momos', 'Burger',
  'Fries', 'Pizza', 'Corns', 'Maggie', 'Pasta', 'Paratha',
]
const emptyForm = {
  name: '',
  category: 'Pizza',
  description: '',
  price: '',
  image: '',
  time: '15 min',
  isAvailable: true,
  recommended: false,
  vegetarian: true,
}
const MAX_BANNER_PHOTO_SIZE = 1024 * 1024
const bannerPhotoTypes = ['image/jpeg', 'image/png', 'image/webp']
const fallbackBannerImage = 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=85'

const readPhotoDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(reader.result)
  reader.onerror = () => reject(new Error(`Unable to read ${file.name}.`))
  reader.readAsDataURL(file)
})

const AdminMenuPage = () => {
  const [user, setUser] = useState(null)
  const [items, setItems] = useState([])
  const [offers, setOffers] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [bannerPhotoError, setBannerPhotoError] = useState('')
  const [bannerPhotoNotice, setBannerPhotoNotice] = useState('')
  const [savingBannerOfferId, setSavingBannerOfferId] = useState(null)

  useEffect(() => {
    try {
      setUser(JSON.parse(localStorage.getItem('user') || 'null'))
    } catch (readError) {
      console.error('Failed to read signed-in user:', readError)
      setUser(null)
    }
  }, [])

  const fetchItems = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${API_URL}/menu`)
      const data = await response.json()
      if (!response.ok || !data.success || !Array.isArray(data.data)) {
        throw new Error(data.message || 'Could not load menu items.')
      }
      setItems(data.data)
    } catch (fetchError) {
      console.error('Failed to load menu items for admin:', fetchError)
      setError(fetchError.message || 'Could not load menu items.')
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchOffers = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/offers`)
      const data = await response.json()
      if (!response.ok || !data.success || !Array.isArray(data.data)) {
        throw new Error(data.message || 'Could not load offer banner photos.')
      }
      setOffers(data.data)
    } catch (fetchError) {
      console.error('Failed to load offer banner photos for admin:', fetchError)
      setBannerPhotoError(fetchError.message || 'Could not load offer banner photos.')
    }
  }, [])

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchItems()
      fetchOffers()
    }
    else setLoading(false)
  }, [fetchItems, fetchOffers, user])

  const updateForm = (event) => {
    const { name, value, type, checked } = event.target
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
  }

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
  }

  const editItem = (item) => {
    setForm({
      name: item.name || '',
      category: item.category || 'Pizza',
      description: item.description || '',
      price: item.price ?? '',
      image: item.image || '',
      time: item.time || '15 min',
      isAvailable: item.isAvailable !== false,
      recommended: Boolean(item.recommended),
      vegetarian: item.vegetarian !== false,
    })
    setEditingId(item._id)
    setNotice('')
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const saveItem = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${API_URL}/menu${editingId ? `/${encodeURIComponent(editingId)}` : ''}`, {
        method: editingId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ ...form, price: Number(form.price) }),
      })
      const data = await response.json()
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Could not save this menu item.')
      }
      resetForm()
      setNotice(editingId ? 'Menu item updated.' : 'Menu item added.')
      await fetchItems()
    } catch (saveError) {
      console.error('Failed to save menu item:', saveError)
      setError(saveError.message || 'Could not save this menu item.')
    } finally {
      setSaving(false)
    }
  }

  const deleteItem = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return
    setError('')
    setNotice('')
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${API_URL}/menu/${encodeURIComponent(item._id)}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      const data = await response.json()
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Could not delete this menu item.')
      }
      if (editingId === item._id) resetForm()
      setNotice('Menu item deleted.')
      await fetchItems()
    } catch (deleteError) {
      console.error('Failed to delete menu item:', deleteError)
      setError(deleteError.message || 'Could not delete this menu item.')
    }
  }

  const saveBannerPhoto = async (offer, event) => {
    const input = event.target
    const file = input.files && input.files[0]
    input.value = ''
    if (!file) return

    if (!bannerPhotoTypes.includes(file.type) || file.size > MAX_BANNER_PHOTO_SIZE) {
      setBannerPhotoError('Choose a JPG, PNG, or WebP photo no larger than 1 MB.')
      setBannerPhotoNotice('')
      return
    }

    setSavingBannerOfferId(offer._id)
    setBannerPhotoError('')
    setBannerPhotoNotice('')
    try {
      const dataUrl = await readPhotoDataUrl(file)
      const token = localStorage.getItem('token')
      const response = await fetch(`${API_URL}/offers/${encodeURIComponent(offer._id)}/banner-photo`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ dataUrl }),
      })
      const data = await response.json()
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Could not save this banner photo.')
      }
      setOffers((currentOffers) => currentOffers.map((currentOffer) => (
        currentOffer._id === offer._id
          ? {
            ...currentOffer,
            hasBannerPhoto: true,
            bannerPhotoVersion: data.data.bannerPhotoVersion,
          }
          : currentOffer
      )))
      setBannerPhotoNotice(`Banner photo updated for ${offer.title}.`)
    } catch (saveError) {
      console.error('Failed to save offer banner photo:', saveError)
      setBannerPhotoError(saveError.message || 'Could not save this banner photo.')
    } finally {
      setSavingBannerOfferId(null)
    }
  }

  const removeBannerPhoto = async (offer) => {
    setSavingBannerOfferId(offer._id)
    setBannerPhotoError('')
    setBannerPhotoNotice('')
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${API_URL}/offers/${encodeURIComponent(offer._id)}/banner-photo`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      const data = await response.json()
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Could not remove this banner photo.')
      }
      setOffers((currentOffers) => currentOffers.map((currentOffer) => (
        currentOffer._id === offer._id ? { ...currentOffer, hasBannerPhoto: false } : currentOffer
      )))
      setBannerPhotoNotice(`Uploaded banner photo removed for ${offer.title}.`)
    } catch (removeError) {
      console.error('Failed to remove offer banner photo:', removeError)
      setBannerPhotoError(removeError.message || 'Could not remove this banner photo.')
    } finally {
      setSavingBannerOfferId(null)
    }
  }

  if (!user || user.role !== 'admin') {
    return (
      <main className="admin-menu-page">
        <section className="admin-menu-access">
          <p className="admin-menu-eyebrow">Coffee Shot</p>
          <h1>Admin access required</h1>
          <p>Sign in with an administrator account to manage the menu.</p>
          <Link to="/login">Go to login</Link>
        </section>
      </main>
    )
  }

  return (
    <main className="admin-menu-page">
      <div className="admin-menu-shell">
        <header className="admin-menu-header">
          <div>
            <p className="admin-menu-eyebrow">Coffee Shot · Admin</p>
            <h1>Menu management</h1>
            <p>Add, update, or remove dishes. Changes appear on the customer menu.</p>
          </div>
          <Link to="/menu">View customer menu ↗</Link>
        </header>

        <section className="admin-menu-editor" aria-labelledby="menu-editor-title">
          <h2 id="menu-editor-title">{editingId ? 'Edit menu item' : 'Add a menu item'}</h2>
          <form onSubmit={saveItem}>
            <div className="admin-menu-fields">
              <label>Item name
                <input name="name" value={form.name} onChange={updateForm} required maxLength="100" />
              </label>
              <label>Category
                <select name="category" value={form.category} onChange={updateForm}>
                  {[...new Set([...categories, ...items.map((item) => item.category).filter(Boolean)])]
                    .map((category) => <option key={category} value={category}>{category}</option>)}
                </select>
              </label>
              <label>Price (₹)
                <input name="price" type="number" min="0" step="1" value={form.price} onChange={updateForm} required />
              </label>
              <label>Serving time
                <input name="time" value={form.time} onChange={updateForm} />
              </label>
              <label className="admin-menu-wide">Description
                <textarea name="description" value={form.description} onChange={updateForm} required rows="3" />
              </label>
              <label className="admin-menu-wide">Image URL
                <input name="image" type="url" value={form.image} onChange={updateForm} placeholder="https://..." />
              </label>
            </div>
            <div className="admin-menu-options">
              <label><input name="isAvailable" type="checkbox" checked={form.isAvailable} onChange={updateForm} /> Available to customers</label>
              <label><input name="recommended" type="checkbox" checked={form.recommended} onChange={updateForm} /> Recommend this item</label>
              <label><input name="vegetarian" type="checkbox" checked={form.vegetarian} onChange={updateForm} /> Vegetarian</label>
            </div>
            {error && <p className="admin-menu-error" role="alert">{error}</p>}
            {notice && <p className="admin-menu-notice" role="status">{notice}</p>}
            <div className="admin-menu-form-actions">
              <button type="submit" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add item'}</button>
              {editingId && <button className="admin-menu-cancel" type="button" onClick={resetForm}>Cancel edit</button>}
            </div>
          </form>
        </section>

        <section className="admin-menu-list" aria-labelledby="menu-list-title">
          <div className="admin-menu-list-heading">
            <h2 id="menu-list-title">Current menu</h2>
            <span>{items.length} items</span>
          </div>
          {loading ? <p>Loading menu…</p> : items.length === 0 ? <p>No menu items yet.</p> : (
            <div className="admin-menu-table-wrap">
              <table>
                <thead><tr><th>Item</th><th>Category</th><th>Price</th><th>Availability</th><th>Actions</th></tr></thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item._id}>
                      <td>{item.name}</td>
                      <td>{item.category}</td>
                      <td>₹{item.price}</td>
                      <td>{item.isAvailable === false ? 'Hidden' : 'Available'}</td>
                      <td className="admin-menu-row-actions">
                        <button type="button" onClick={() => editItem(item)}>Edit</button>
                        <button className="admin-menu-delete" type="button" onClick={() => deleteItem(item)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="admin-banner-photos" aria-labelledby="admin-banner-photos-title">
          <div className="admin-menu-list-heading">
            <div>
              <h2 id="admin-banner-photos-title">Offers banner photos</h2>
              <p>Upload or replace the photo used for each offer in the customer menu banner.</p>
            </div>
            <span>{offers.length} offers</span>
          </div>
          {bannerPhotoError && <p className="admin-menu-error" role="alert">{bannerPhotoError}</p>}
          {bannerPhotoNotice && <p className="admin-menu-notice" role="status">{bannerPhotoNotice}</p>}
          {offers.length === 0 ? <p>No offers available to add banner photos to.</p> : (
            <div className="admin-banner-photo-list">
              {offers.map((offer) => {
                const saving = savingBannerOfferId === offer._id
                const bannerPhotoBusy = Boolean(savingBannerOfferId)
                const previewImage = offer.hasBannerPhoto
                  ? `${API_URL}/offers/${encodeURIComponent(offer._id)}/banner-photo?v=${offer.bannerPhotoVersion}`
                  : offer.image || fallbackBannerImage

                return (
                  <article className="admin-banner-photo-card" key={offer._id}>
                    <img src={previewImage} alt={`${offer.title} banner preview`} />
                    <div className="admin-banner-photo-info">
                      <h3>{offer.title}</h3>
                      <label>
                        {offer.hasBannerPhoto ? 'Replace banner photo' : 'Upload banner photo'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          aria-label={`${offer.hasBannerPhoto ? 'Replace' : 'Upload'} banner photo for ${offer.title}`}
                          disabled={bannerPhotoBusy}
                          onChange={(event) => saveBannerPhoto(offer, event)}
                        />
                      </label>
                      {offer.hasBannerPhoto && (
                        <button type="button" disabled={bannerPhotoBusy} onClick={() => removeBannerPhoto(offer)}>
                          {saving ? 'Saving…' : 'Remove uploaded photo'}
                        </button>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
          <p className="admin-banner-photo-help">Use JPG, PNG, or WebP images up to 1 MB. Existing offer images remain as the fallback.</p>
        </section>
      </div>
    </main>
  )
}

export default AdminMenuPage
