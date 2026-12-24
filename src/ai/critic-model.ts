import { createGoogle } from '@ai-sdk/google'
import { APICallError, wrapLanguageModel, type LanguageModelMiddleware } from 'ai'

type Model = ReturnType<typeof wrapLanguageModel>

const isBusy = (error: unknown) =>
  APICallError.isInstance(error) && (error.statusCode === 429 || (error.statusCode ?? 0) >= 500)

/** Asks a second model when the first is too busy to start answering. */
export function withBackup(model: Model, backup: Model) {
  const middleware: LanguageModelMiddleware = {
    specificationVersion: 'v4',
    wrapStream: async ({ doStream, params }) => {
      try {
        return await doStream()
      } catch (error) {
        if (!isBusy(error)) throw error
        return backup.doStream(params)
      }
    },
  }
  return wrapLanguageModel({ model, middleware })
}

export function criticModel(apiKey: string) {
  const google = createGoogle({ apiKey })
  return withBackup(google('gemini-3.5-flash-lite'), google('gemini-3.1-flash-lite'))
}
