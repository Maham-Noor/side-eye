// @vitest-environment node
import { APICallError, DefaultChatTransport, readUIMessageStream, simulateReadableStream } from 'ai'
import { MockLanguageModelV4 } from 'ai/test'
import { pretendSite } from '../../tests/support/pretend-site'
import { withBackup } from './critic-model'
import { inspectPageInput, pageReport } from './inspect-page'
import { streamReview, type ReviewMessage } from './review'

type Site = Awaited<ReturnType<typeof pretendSite>>
type StreamResult = Awaited<ReturnType<MockLanguageModelV4['doStream']>>
type Chunk = StreamResult['stream'] extends ReadableStream<infer T> ? T : never
let site: Site

beforeAll(async () => {
  site = await pretendSite((request, response) => {
    if (request.url === '/') {
      response.writeHead(200, { 'content-type': 'text/html' })
      response.end('<html lang="en"><title>A page about chairs</title><h1>Chairs</h1>')
    } else if (request.url === '/blank') {
      response.writeHead(200, { 'content-type': 'text/html' }).end('<title>App</title><div id="root"></div>')
    } else response.writeHead(404).end()
  })
})
afterAll(() => site.close())

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
}
const stream = (...chunks: Chunk[]) => ({ stream: simulateReadableStream({ chunks }) })
const call = (input: object) =>
  stream(
    { type: 'tool-input-start', id: '1', toolName: 'inspectPage' },
    { type: 'tool-input-delta', id: '1', delta: JSON.stringify(input) },
    { type: 'tool-input-end', id: '1' },
    { type: 'tool-call', toolCallId: '1', toolName: 'inspectPage', input: JSON.stringify(input) },
    { type: 'finish', finishReason: { unified: 'tool-calls', raw: undefined }, usage },
  )
const verdict = stream.bind(null,
  { type: 'text-start', id: 'a' },
  { type: 'text-delta', id: 'a', delta: 'Lovely chairs.' },
  { type: 'text-end', id: 'a' },
  { type: 'finish', finishReason: { unified: 'stop', raw: undefined }, usage },
)

/** Reads the response the way the browser does, and keeps every step along the way. */
async function review(model: Parameters<typeof streamReview>[0]['model']) {
  const response = streamReview({ url: 'http://chairs.test/', model })
  const transport = new DefaultChatTransport<ReviewMessage>({ fetch: async () => response })
  const chunks = await transport.sendMessages({
    chatId: 'test', messages: [], trigger: 'submit-message', messageId: undefined, abortSignal: undefined,
  })
  const states: string[] = []
  const errors: string[] = []
  let message: ReviewMessage | undefined
  for await (message of readUIMessageStream<ReviewMessage>({ stream: chunks, onError: (error) => errors.push(String(error)) })) {
    const look = message.parts.find((part) => part.type === 'tool-inspectPage')
    if (look && states.at(-1) !== look.state) states.push(look.state)
  }
  return { message, states, errors, look: message?.parts.find((part) => part.type === 'tool-inspectPage') }
}

beforeAll(() => void vi.spyOn(console, 'error').mockImplementation(() => {}))

test('the AI calls the tool, the tool reads the real page, and the AI gives a verdict', async () => {
  const model = new MockLanguageModelV4({
    doStream: [call({ url: 'http://chairs.test/', hunch: 'Too many chairs.' }), verdict()],
  })
  const { message, states, look } = await review(model)

  expect(states).toEqual(['input-streaming', 'input-available', 'output-available'])
  expect(look?.input).toEqual({ url: 'http://chairs.test/', hunch: 'Too many chairs.' })
  expect(look?.output).toMatchObject({ title: 'A page about chairs', headline: 'Chairs', words: 1 })
  expect(pageReport.safeParse(look?.output).success).toBe(true)
  expect(message?.parts.at(-1)).toMatchObject({ type: 'text', text: 'Lovely chairs.' })

  const [first, second] = model.doStreamCalls
  expect(first?.toolChoice).toEqual({ type: 'tool', toolName: 'inspectPage' })
  expect(second?.toolChoice).toEqual({ type: 'none' })
  expect(JSON.stringify(second?.prompt)).toContain('A page about chairs')
})

test('a page that will not open becomes a readable tool error, and the AI is not asked again', async () => {
  const model = new MockLanguageModelV4({ doStream: [call({ url: 'http://chairs.test/gone' }), verdict()] })
  const { states, look } = await review(model)
  expect(states).toEqual(['input-streaming', 'input-available', 'output-error'])
  expect(look?.errorText).toBe('There is no page at that address (404).')
  expect(model.doStreamCalls).toHaveLength(1)
})

test('input that does not fit the schema never reaches the page', async () => {
  const model = new MockLanguageModelV4({ doStream: [call({ url: 'ftp://chairs.test' }), verdict()] })
  const { look } = await review(model)
  expect(look?.state).toBe('output-error')
  expect(look?.errorText).toBe('The critic misread that address.')
})

test('trouble with the AI is explained without giving anything away', async () => {
  const fail = (statusCode: number) =>
    new MockLanguageModelV4({
      doStream: async () => {
        throw new APICallError({
          message: 'secret details', url: 'https://ai.test', requestBodyValues: {}, statusCode, isRetryable: false,
        })
      },
    })
  expect((await review(fail(429))).errors.join()).toContain('too many pages to look at')
  const { errors } = await review(fail(400))
  expect(errors.join()).toContain('lost its train of thought')
  expect(errors.join()).not.toContain('secret')
})

test('a blank page is reported, and the AI is not asked to judge it', async () => {
  const model = new MockLanguageModelV4({ doStream: [call({ url: 'http://chairs.test/blank' }), verdict()] })
  const { look } = await review(model)
  expect(look?.output).toMatchObject({ words: 0 })
  expect(model.doStreamCalls).toHaveLength(1)
})

test('a busy model is replaced by the backup, and any other failure is not', async () => {
  const failing = (statusCode: number) =>
    new MockLanguageModelV4({
      doStream: async () => {
        throw new APICallError({ message: 'no', url: 'https://ai.test', requestBodyValues: {}, statusCode, isRetryable: false })
      },
    })
  const backup = () => new MockLanguageModelV4({ doStream: [call({ url: 'http://chairs.test/' }), verdict()] })

  const { look, message } = await review(withBackup(failing(429), backup()))
  expect(look?.state).toBe('output-available')
  expect(message?.parts.at(-1)).toMatchObject({ text: 'Lovely chairs.' })

  const unused = backup()
  await review(withBackup(failing(400), unused))
  expect(unused.doStreamCalls).toHaveLength(0)
})

test('the input schema needs a web address, and a hunch is optional', () => {
  expect(inspectPageInput.safeParse({ url: 'https://example.com' }).success).toBe(true)
  expect(inspectPageInput.safeParse({ hunch: 'Hm.' }).success).toBe(false)
  expect(inspectPageInput.safeParse({ url: 'javascript:alert(1)' }).success).toBe(false)
})
