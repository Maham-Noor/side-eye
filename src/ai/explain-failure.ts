import { APICallError, InvalidToolInputError, RetryError } from 'ai'
import { PageError } from './fetch-page'

/**
 * Turns any failure into a sentence for the person using the app. Only messages
 * we wrote ourselves are passed on, so nothing internal can leak.
 */
export function explainFailure(error: unknown): string {
  if (error instanceof PageError) return error.message
  if (RetryError.isInstance(error)) return explainFailure(error.lastError)
  if (InvalidToolInputError.isInstance(error)) return 'The critic misread that address.'
  if (APICallError.isInstance(error) && (error.statusCode === 429 || error.statusCode === 503)) {
    return 'The critic has too many pages to look at. Give it a minute.'
  }
  return 'The critic lost its train of thought.'
}
