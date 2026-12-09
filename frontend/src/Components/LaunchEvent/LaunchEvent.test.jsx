import React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import LaunchEvent from './LaunchEvent'

beforeAll(() => {
  URL.createObjectURL = jest.fn(() => 'blob:event-photo')
  URL.revokeObjectURL = jest.fn()
})

test('includes uploaded event photos with the launch request', async () => {
  const onRequestSubmit = jest.fn().mockResolvedValue({})
  const { container } = render(<LaunchEvent onRequestSubmit={onRequestSubmit} />)

  fireEvent.change(screen.getByLabelText(/event group name/i), { target: { value: 'Coffee Friends' } })
  fireEvent.change(screen.getByLabelText(/names of people/i), { target: { value: 'Ari, Sam' } })
  fireEvent.change(screen.getByLabelText(/number of people/i), { target: { value: '2' } })
  fireEvent.change(screen.getByLabelText(/date/i), { target: { value: '2026-12-20' } })
  fireEvent.change(screen.getByLabelText(/time/i), { target: { value: '17:00' } })
  fireEvent.change(screen.getByLabelText(/type of event/i), { target: { value: 'workshop' } })
  fireEvent.change(screen.getByLabelText(/location/i), { target: { value: 'Coffee Shot' } })
  fireEvent.change(screen.getByLabelText(/contact number/i), { target: { value: '+91 98765 43210' } })
  fireEvent.change(screen.getByLabelText(/email id/i), { target: { value: 'host@example.com' } })
  fireEvent.change(screen.getByLabelText(/event photos/i), {
    target: { files: [new File(['photo'], 'event.jpg', { type: 'image/jpeg' })] },
  })

  fireEvent.submit(container.querySelector('form'))

  await waitFor(() => expect(onRequestSubmit).toHaveBeenCalled())
  expect(onRequestSubmit.mock.calls[0][0].photos).toHaveLength(1)
  expect(onRequestSubmit.mock.calls[0][0].photos[0].dataUrl).toMatch(/^data:image\/jpeg;base64,/)
})
