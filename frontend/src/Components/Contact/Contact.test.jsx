import React from 'react'
import { render, screen } from '@testing-library/react'
import Contact from './Contact'

const makeResponse = (data) => Promise.resolve({
  ok: true,
  status: 200,
  json: () => Promise.resolve(data),
})

describe('customer contact page', () => {
  const originalFetch = global.fetch

  afterEach(() => {
    global.fetch = originalFetch
  })

  test('shows cafe details managed from the admin panel', async () => {
    global.fetch = jest.fn(() => makeResponse({
      success: true,
      data: {
        cafeName: 'Coffee Shot North',
        address: '12 Sample Street, Nagpur',
        mapUrl: 'https://maps.google.com/?q=sample',
        phone: '+91 11111 22222',
        email: 'hello@example.com',
        openingHours: 'Monday - Friday\n09:00 AM to 06:00 PM',
        franchiseMessage: 'Franchise enquiries are welcome.',
      },
    }))

    render(<Contact />)

    expect(await screen.findByText('12 Sample Street, Nagpur')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '+91 11111 22222' })).toHaveAttribute('href', 'tel:+91 11111 22222')
    expect(screen.getByRole('link', { name: 'hello@example.com' })).toHaveAttribute('href', 'mailto:hello@example.com')
    expect(screen.getByText(/Monday - Friday/)).toHaveTextContent(/Monday - Friday\s+09:00 AM to 06:00 PM/)
    expect(screen.getByText('Franchise enquiries are welcome.')).toBeInTheDocument()
  })
})
