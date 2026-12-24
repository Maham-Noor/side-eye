import { DefaultChatTransport, type UIMessage, type UIMessageChunk } from 'ai'

/** How long each step stays on screen at least, so a fast page does not flash past. */
const holds: Partial<Record<UIMessageChunk['type'], number>> = {
  'tool-input-start': 500,
  'tool-input-available': 1100,
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Passes everything on unchanged and in order, but never rushes past a step. */
export function pace() {
  let nextAt = 0
  return new TransformStream<UIMessageChunk, UIMessageChunk>({
    async transform(chunk, controller) {
      const early = nextAt - performance.now()
      if (early > 0) await wait(early)
      controller.enqueue(chunk)
      nextAt = performance.now() + (holds[chunk.type] ?? 0)
    },
  })
}

export class PacedTransport<Message extends UIMessage> extends DefaultChatTransport<Message> {
  protected override processResponseStream(stream: ReadableStream<Uint8Array>) {
    return super.processResponseStream(stream).pipeThrough(pace())
  }
}
