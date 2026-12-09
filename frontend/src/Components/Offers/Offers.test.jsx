import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Offers from './Offers'

const menuItems = [
  { _id: 'item-1', name: 'Iced Latte', description: 'Chilled espresso with milk.', price: 180, category: 'coffee' },
  { _id: 'item-2', name: 'Blueberry Muffin', description: 'Freshly baked blueberry muffin.', price: 120, category: 'dessert' },
]

describe('Offers page menu items', () => {
  const originalFetch = global.fetch

  beforeEach(() => {
    global.fetch = jest.fn(() => Promise.resolve({
      json: () => Promise.resolve({ data: menuItems }),
    }))
  })

  afterEach(() => {
    global.fetch = originalFetch
  })

  test('shows menu items without offer metadata as daily deals', async () => {
    render(
      <MemoryRouter>
        <Offers />
      </MemoryRouter>
    )

    expect(await screen.findByRole('link', { name: 'View Iced Latte offer details' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View Blueberry Muffin offer details' })).toBeInTheDocument()
    expect(screen.getAllByText('Daily Deal')).toHaveLength(2)
  })
})
