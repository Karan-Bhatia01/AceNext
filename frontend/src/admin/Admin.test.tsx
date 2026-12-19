// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import Admin from './Admin'
import { api } from '../lib/api'
import Community from './Community'

vi.mock('../lib/api', () => ({ api: vi.fn(), errorMessage: () => 'Administrator access required' }))
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})
function show(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin/*" element={<Admin />} />
      </Routes>
    </MemoryRouter>,
  )
}
it('denies direct navigation without fetching private data', async () => {
  vi.mocked(api).mockRejectedValue(new Error())
  show('/admin/users')
  await screen.findByText('Administrator access required')
  expect(api).toHaveBeenCalledTimes(1)
})
it('loads overview and navigates to the editor', async () => {
  vi.mocked(api).mockImplementation(async (path) =>
    path === '/admin/access'
      ? { admin: true }
      : path.startsWith('/admin/analytics')
        ? { daily: [], types: [], usage: [], engagement: [], totals: { score: null } }
        : path === '/admin/companies'
          ? [{ id: '1', name: 'Example' }]
          : [],
  )
  show('/admin')
  await screen.findByText('Overview', { selector: 'h1' })
  fireEvent.click(screen.getByText('Questions'))
  fireEvent.click(await screen.findByText('New question'))
  expect(screen.getByText('Save draft').hasAttribute('disabled')).toBe(true)
})
it('shows the answer only on demand', async () => {
  vi.mocked(api)
    .mockResolvedValueOnce({
      announcements: [],
      questions: [{ id: 'one', question: 'Example?', publish_at: '2026-01-01' }],
    })
    .mockResolvedValueOnce({ answer: 'Test answer', explanation: 'Explanation' })
  render(
    <MemoryRouter>
      <Community />
    </MemoryRouter>,
  )
  fireEvent.click(await screen.findByText('Show answer'))
  await screen.findByText('Test answer')
  expect(api).toHaveBeenLastCalledWith(
    '/community/questions/one',
    expect.objectContaining({ method: 'POST' }),
  )
})
