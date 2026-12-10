import { act, renderHook, waitFor } from '@testing-library/react'
import useCustomerEventLaunchRequests from './useCustomerEventLaunchRequests'

const makeResponse = (data) => Promise.resolve({
  ok: true,
  status: 200,
  json: () => Promise.resolve(data),
})

describe('useCustomerEventLaunchRequests', () => {
  const originalFetch = global.fetch

  afterEach(() => {
    global.fetch = originalFetch
    localStorage.clear()
  })

  test('refreshes request statuses from the signed-in customer endpoint', async () => {
    localStorage.setItem('token', 'customer-token')
    const pendingRequest = { _id: 'request-1', status: 'pending', title: 'Coffee tasting' }
    const approvedRequest = { ...pendingRequest, status: 'approved', adminNotes: 'Approved by admin' }
    global.fetch = jest.fn()
      .mockImplementationOnce(() => makeResponse({ success: true, data: [pendingRequest] }))
      .mockImplementationOnce(() => makeResponse({ success: true, data: [approvedRequest] }))

    const { result } = renderHook(() => useCustomerEventLaunchRequests())

    await waitFor(() => expect(result.current.requests[0]?.status).toBe('pending'))
    expect(global.fetch.mock.calls[0][0]).toMatch(/\/event-launch-requests\/my$/)
    expect(global.fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer customer-token')

    await act(async () => {
      await result.current.refresh()
    })

    expect(result.current.requests[0]).toMatchObject({
      status: 'approved',
      adminNotes: 'Approved by admin',
    })
  })
})
