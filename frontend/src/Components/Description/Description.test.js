import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Description from './Description'

const originalFetch = global.fetch

beforeEach(() => {
  window.sessionStorage.clear()
  global.fetch = jest.fn((url) => {
    if (String(url).endsWith('/menu')) {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          success: true,
          data: [{
            _id: 'item-1',
            name: 'Olive Delight',
            description: 'Olives, cheese and a crisp base.',
            price: 180,
            isAvailable: true,
            menuOffer: { title: 'Lunch deal', discountPercent: 15 },
          }],
        }),
      })
    }

    if (String(url).includes('/orders/available-tables')) {
      return Promise.resolve({
        ok: true,
        json: async () => ({ success: true, data: { availableTables: [1] } }),
      })
    }

    if (String(url).includes('/menu-reviews')) {
      return Promise.resolve({
        ok: true,
        json: async () => ({ success: true, data: [] }),
      })
    }

    return Promise.reject(new Error(`Unexpected request: ${url}`))
  })
})

afterEach(() => {
  window.sessionStorage.clear()
  if (originalFetch) {
    global.fetch = originalFetch
  } else {
    delete global.fetch
  }
})

test('shows an active menu offer as a lower product and cart total', async () => {
  render(
    <MemoryRouter initialEntries={['/description?itemId=item-1']}>
      <Description />
    </MemoryRouter>
  )

  expect(await screen.findByText('₹153')).toBeInTheDocument()
  expect(screen.getByText('Lunch deal · 15% OFF')).toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: /add to cart/i }))

  expect(screen.getByRole('button', { name: /total ₹153/i })).toBeInTheDocument()
  expect(screen.getByText(/offer savings:/i)).toHaveTextContent('₹27')
})
