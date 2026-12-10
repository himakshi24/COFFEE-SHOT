import React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import Description from '../Description/Description'
import Menu from './Menu'

const menuItems = [
  { _id: 'item-1', name: 'First Item', description: 'First description', price: 100, category: 'coffee', time: '20 min' },
  { _id: 'item-2', name: 'Second Item', description: 'Second description', price: 200, category: 'tea', time: '10 min' },
]

describe('menu item description navigation', () => {
  const originalFetch = global.fetch

  beforeEach(() => {
    window.sessionStorage.removeItem('coffeeShotCart')
    window.sessionStorage.removeItem('coffeeShotOrderTimerEndAt')
    global.fetch = jest.fn((url) => Promise.resolve(url.endsWith('/orders')
      ? { ok: true, json: () => Promise.resolve({ success: true }) }
      : { json: () => Promise.resolve(url.endsWith('/offers') ? { data: [] } : { data: menuItems }) }))
  })

  afterEach(() => {
    window.sessionStorage.removeItem('coffeeShotCart')
    window.sessionStorage.removeItem('coffeeShotOrderTimerEndAt')
    global.fetch = originalFetch
  })

  test('keeps the cart total when adding items from different descriptions', async () => {
    render(
      <MemoryRouter initialEntries={['/menu']}>
        <Routes>
          <Route path="/menu" element={<Menu />} />
          <Route path="/description" element={<><Description /><Link to="/menu">Back to menu</Link></>} />
        </Routes>
      </MemoryRouter>
    )

    fireEvent.click(await screen.findByRole('link', { name: 'View Second Item details' }))
    expect(await screen.findByRole('heading', { name: 'Second Item' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Add to cart/ }))

    fireEvent.click(screen.getByRole('link', { name: 'Back to menu' }))
    fireEvent.click(await screen.findByRole('link', { name: 'View First Item details' }))
    expect(await screen.findByRole('heading', { name: 'First Item' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Add to cart/ }))

    const cartTab = screen.getByRole('button', { name: /View cart, 2 items, total ₹300/ })
    expect(cartTab).toBeInTheDocument()
    expect(cartTab).toHaveTextContent('₹300')
    expect(screen.getByText('30 min')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Order now' }))
    expect(await screen.findByRole('heading', { name: 'Estimated total serving time' })).toBeInTheDocument()
    const initialTimer = screen.getByRole('timer')
    expect(initialTimer.textContent).toMatch(/^\d+:\d{2}$/)
    const initialMinutes = Number(initialTimer.textContent.split(':')[0])

    fireEvent.click(screen.getByRole('link', { name: 'Back to menu' }))
    fireEvent.click(await screen.findByRole('link', { name: 'View First Item details' }))
    expect(await screen.findByRole('heading', { name: 'First Item' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Add to cart/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Order now' }))

    await waitFor(() => {
      const extendedTimer = screen.getByRole('timer')
      expect(Number(extendedTimer.textContent.split(':')[0])).toBeGreaterThan(initialMinutes)
    })
  })

  test('uses the uploaded offer photo in the menu banner', async () => {
    global.fetch = jest.fn((url) => Promise.resolve({
      ok: true,
      json: () => Promise.resolve(url.endsWith('/offers')
        ? {
          success: true,
          data: [{
            _id: 'offer-1',
            title: 'Weekend Coffee Deal',
            description: 'A coffee offer.',
            hasBannerPhoto: true,
            bannerPhotoVersion: 123,
          }],
        }
        : { data: menuItems }),
    }))

    render(<MemoryRouter><Menu /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: 'Weekend Coffee Deal' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Cafe offers' }).querySelector('.offer-slide-image').src).toContain(
      '/offers/offer-1/banner-photo?v=123'
    )
  })

  test('shows the mock banner when there are no offers', async () => {
    render(<MemoryRouter><Menu /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: 'A little coffee. A better pause.' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Cafe offers' }).querySelector('.offer-slide-image').src).toContain(
      '/menu-banner-mock.svg'
    )
  })

  test('shows menu items even when offers fail to load', async () => {
    global.fetch = jest.fn((url) => url.endsWith('/offers')
      ? Promise.reject(new Error('Offers unavailable'))
      : Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ success: true, data: menuItems }),
      }))

    render(<MemoryRouter><Menu /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: 'All menu' })).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'View First Item details' })).toBeInTheDocument()
  })

  test('shows an offer label on the linked menu item', async () => {
    const menuWithOffer = [{
      ...menuItems[0],
      menuOffer: { title: 'Weekend Brunch', discountPercent: 20 },
    }]
    global.fetch = jest.fn((url) => Promise.resolve({
      ok: true,
      json: () => Promise.resolve(url.endsWith('/offers')
        ? { success: true, data: [] }
        : { success: true, data: menuWithOffer }),
    }))

    render(<MemoryRouter><Menu /></MemoryRouter>)

    expect(await screen.findByText('Weekend Brunch')).toBeInTheDocument()
    expect(screen.getByText('20% OFF')).toBeInTheDocument()
  })
})
