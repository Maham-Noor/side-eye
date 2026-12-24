// @vitest-environment node
import { POST } from './route'

const send = (body: string) => POST(new Request('http://localhost/api/review', { method: 'POST', body }))

beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}))
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

test.each(['', 'nonsense', '{}', '{"url":7}', '{"url":"not a link"}', '{"url":"javascript:alert(1)"}'])(
  'refuses %j before asking the AI anything',
  async (body) => {
    const response = await send(body)
    expect(response.status).toBe(400)
    expect(await response.text()).toBe('That is not a web address we can open.')
  },
)

test('without a key it says so politely', async () => {
  vi.stubEnv('GEMINI_API_KEY', ' ')
  const response = await send('{"url":"example.com"}')
  expect(response.status).toBe(503)
  expect(await response.text()).toBe('The critic is not connected yet.')
})
