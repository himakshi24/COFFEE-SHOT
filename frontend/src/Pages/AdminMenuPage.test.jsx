import React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AdminMenuPage from './AdminMenuPage'

const initialItems = [
  {
    _id: 'item-1',
    name: 'Classic Onion',
    category: 'Pizza',
    description: 'Onion pizza.',
    price: 100,
    isAvailable: true,
  },
]
const initialOffers = [
  {
    _id: 'offer-1',
    title: 'Weekend Coffee Deal',
    image: '',
    hasBannerPhoto: false,
  },
]

describe('admin menu management', () => {
  const originalFetch = global.fetch
  const originalScrollTo = window.scrollTo

  beforeEach(() => {
    localStorage.setItem('user', JSON.stringify({ role: 'admin' }))
    localStorage.setItem('token', 'admin-token')
    window.scrollTo = jest.fn()
  })

  afterEach(() => {
    localStorage.clear()
    global.fetch = originalFetch
    window.scrollTo = originalScrollTo
  })

  test('updates menu items through the admin-only API', async () => {
    global.fetch = jest.fn((url, options = {}) => {
      if (options.method === 'PUT') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ success: true, data: { ...initialItems[0], price: 120 } }),
        })
      }
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          success: true,
          data: url.endsWith('/offers') ? initialOffers : initialItems,
        }),
      })
    })

    render(<MemoryRouter><AdminMenuPage /></MemoryRouter>)

    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByLabelText('Price (₹)'), { target: { value: '120' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringMatching(/\/menu\/item-1$/),
        expect.objectContaining({
          method: 'PUT',
          headers: expect.objectContaining({ Authorization: 'Bearer admin-token' }),
          body: expect.stringContaining('"price":120'),
        })
      )
    })
    expect(await screen.findByRole('status')).toHaveTextContent('Menu item updated.')
  })

  test('uploads a photo for an offer banner', async () => {
    global.fetch = jest.fn((url, options = {}) => {
      if (options.method === 'PUT' && url.endsWith('/banner-photo')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ success: true, data: { bannerPhotoVersion: 123 } }),
        })
      }

      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          success: true,
          data: url.endsWith('/offers') ? initialOffers : initialItems,
        }),
      })
    })

    render(<MemoryRouter><AdminMenuPage /></MemoryRouter>)
    fireEvent.change(await screen.findByLabelText('Upload banner photo for Weekend Coffee Deal'), {
      target: { files: [new File(['photo'], 'banner.jpg', { type: 'image/jpeg' })] },
    })

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringMatching(/\/offers\/offer-1\/banner-photo$/),
        expect.objectContaining({
          method: 'PUT',
          headers: expect.objectContaining({ Authorization: 'Bearer admin-token' }),
          body: expect.stringMatching(/"dataUrl":"data:image\/jpeg;base64,/),
        })
      )
    })
    expect(await screen.findByRole('status')).toHaveTextContent('Banner photo updated for Weekend Coffee Deal.')
  })
})
