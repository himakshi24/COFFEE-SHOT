import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Events from './Events'

const response = (data) => Promise.resolve({
  ok: true,
  status: 200,
  json: () => Promise.resolve(data),
})

describe('customer events page', () => {
  const originalFetch = global.fetch

  afterEach(() => {
    global.fetch = originalFetch
    localStorage.clear()
  })

  test('shows admin-managed events in the featured, upcoming, and past sections', async () => {
    const adminEvents = [
      {
        _id: 'past-event',
        title: 'Past Admin Event',
        description: 'A completed admin-created event.',
        date: '2020-05-10T10:00:00.000Z',
        location: 'Old Town Cafe',
      },
      {
        _id: 'upcoming-event',
        title: 'Featured Admin Event',
        description: 'A workshop published from the admin panel.',
        date: '2035-05-10T10:00:00.000Z',
        location: 'Main Cafe',
        isFeatured: true,
      },
    ]
    global.fetch = jest.fn((url) => (
      url.endsWith('/events')
        ? response({ success: true, data: adminEvents })
        : response({ success: true, data: [] })
    ))

    render(<MemoryRouter><Events /></MemoryRouter>)

    expect(await screen.findAllByRole('heading', { name: 'Featured Admin Event' })).toHaveLength(2)
    expect(screen.getAllByText('A workshop published from the admin panel.')).toHaveLength(2)
    expect(screen.getByRole('heading', { name: 'Past Admin Event' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument()
    expect(screen.queryByText('Coffee & Canvas')).not.toBeInTheDocument()
  })

  test('shows an empty state instead of sample events when the API has no events', async () => {
    global.fetch = jest.fn((url) => (
      url.endsWith('/events')
        ? response({ success: true, data: [] })
        : response({ success: true, data: [] })
    ))

    render(<MemoryRouter><Events /></MemoryRouter>)

    expect(await screen.findByText('No upcoming events at the moment. Please check back soon.')).toBeInTheDocument()
    expect(screen.getByText('No past events yet.')).toBeInTheDocument()
    expect(screen.queryByText('Coffee & Canvas')).not.toBeInTheDocument()
  })

  test('shows the latest launch and booking decisions for the signed-in customer', async () => {
    localStorage.setItem('token', 'customer-token')
    localStorage.setItem('user', JSON.stringify({ _id: 'customer-1' }))
    const launchRequest = {
      _id: 'launch-1',
      title: 'Coffee Tasting Night',
      hostName: 'Coffee Friends',
      date: '2035-09-10',
      time: '18:00',
      location: 'Main Cafe',
      expectedGuests: 12,
      status: 'approved',
      adminNotes: 'Approved by admin',
      createdAt: '2035-08-01T10:00:00.000Z',
      updatedAt: '2035-08-02T10:00:00.000Z',
    }
    const booking = {
      _id: 'booking-1',
      eventId: { _id: 'event-1', title: 'Coffee Tasting Night', date: '2035-09-10T18:00:00.000Z', location: 'Main Cafe' },
      guestCount: 2,
      status: 'rejected',
      createdAt: '2035-08-01T10:00:00.000Z',
      updatedAt: '2035-08-02T10:00:00.000Z',
    }
    global.fetch = jest.fn((url) => {
      if (url.endsWith('/event-launch-requests/my')) {
        return response({ success: true, data: [launchRequest] })
      }
      if (url.endsWith('/event-bookings/my')) {
        return response({ success: true, data: [booking] })
      }
      return response({ success: true, data: [] })
    })

    render(<MemoryRouter><Events /></MemoryRouter>)

    expect(await screen.findByText('Approved by admin')).toBeInTheDocument()
    expect(screen.getByText('Not approved')).toBeInTheDocument()
    expect(screen.getByText('Coffee Friends')).toBeInTheDocument()
  })
})
