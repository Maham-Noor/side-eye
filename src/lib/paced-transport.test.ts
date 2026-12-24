import type { UIMessageChunk } from 'ai'
import { pace } from './paced-transport'

test('keeps every step in order, and on screen long enough to read', async () => {
  const chunks: UIMessageChunk[] = [
    { type: 'tool-input-start', toolCallId: '1', toolName: 'inspectPage' },
    { type: 'tool-input-available', toolCallId: '1', toolName: 'inspectPage', input: {} },
    { type: 'tool-output-available', toolCallId: '1', output: {} },
    { type: 'finish' },
  ]
  const source = new ReadableStream<UIMessageChunk>({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(chunk))
      controller.close()
    },
  })
  const seen: { chunk: UIMessageChunk; at: number }[] = []
  const reader = source.pipeThrough(pace()).getReader()
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    seen.push({ chunk: next.value, at: performance.now() })
  }

  expect(seen.map(({ chunk }) => chunk)).toEqual(chunks)
  const gaps = seen.slice(1).map(({ at }, i) => at - (seen[i]?.at ?? 0))
  expect(gaps[0]).toBeGreaterThan(450)
  expect(gaps[1]).toBeGreaterThan(1050)
  expect(gaps[2]).toBeLessThan(200)
})
