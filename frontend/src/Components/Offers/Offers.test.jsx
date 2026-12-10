import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Offers from './Offers'

const offers = [
  {
    _id: 'offer-1',
    title: 'Weekend Brunch',
    description: 'Save on a cafe favorite this weekend.',
    discountPercent: 20,
    validUntil: '2035-12-31T23:59:00.000Z',
    isActive: true,
    menuItemId: {
      _id: 'item-1',
      name: 'Iced Latte',
      price: 180,
      image: '',
      isAvailable: true,
    },
  },
  {
    _id: 'offer-expired',
    title: 'Expired Deal',
    description: 'This deal has ended.',
    discountPercent: 10,
    validUntil: '2020-01-01T00:00:00.000Z',
    isActive: true,
  },
  {
    _id: 'offer-paused',
    title: 'Paused Deal',
    description: 'This offer is paused.',
    discountPercent: 10,
    validUntil: '2035-12-31T23:59:00.000Z',
    isActive: false,
  },
]

describe('Customer offers page', () => {
  const originalFetch = global.fetch

  afterEach(() => {
    global.fetch = originalFetch
  })

  test('shows active admin-created offers and links the associated menu item', async () => {
    global.fetch = jest.fn(() => Promise.resolve({
      ok: true,
      json: () => Promise.resolve({ success: true, data: offers }),
    }))

    render(<MemoryRouter><Offers /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: 'Weekend Brunch' })).toBeInTheDocument()
    expect(screen.getByText('20% OFF')).toBeInTheDocument()
    expect(screen.getByText('For Iced Latte')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /View item/ })).toHaveAttribute(
      'href',
      '/description?itemId=item-1'
    )
    expect(screen.queryByText('Expired Deal')).not.toBeInTheDocument()
    expect(screen.queryByText('Paused Deal')).not.toBeInTheDocument()
  })

  test('shows an empty state when no active admin offers are available', async () => {
    global.fetch = jest.fn(() => Promise.resolve({
      ok: true,
      json: () => Promise.resolve({ success: true, data: offers.slice(1) }),
    }))

    render(<MemoryRouter><Offers /></MemoryRouter>)

    expect(await screen.findByText('There are no active offers right now. Please check back soon.')).toBeInTheDocument()
  })
})
