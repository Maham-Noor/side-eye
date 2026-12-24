import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MotionProvider } from '@/components/MotionProvider'
import type { ActionPhase } from '@/lib/action-machine'
import { ActionButton } from './ActionButton'

const labels = {
  idle: 'Look at it',
  loading: 'Looking…',
  success: 'Seen it',
  error: 'Try again',
  disabled: 'Paste a link first',
}

function show(phase: ActionPhase, props: Partial<Parameters<typeof ActionButton>[0]> = {}) {
  const onPress = vi.fn()
  const view = render(
    <MotionProvider>
      <ActionButton phase={phase} labels={labels} onPress={onPress} {...props} />
    </MotionProvider>,
  )
  return { onPress, ...view }
}

test.each([
  ['idle', 'Look at it', 'idle'],
  ['loading', 'Looking…', 'loading'],
  ['success', 'Seen it', 'success'],
  ['error', 'Try again', 'error'],
] as const)('%s is named "%s"', (phase, name, mood) => {
  show(phase)
  expect(screen.getByRole('button', { name })).toHaveAttribute('data-mood', mood)
})

test.each([
  ['idle', ''],
  ['loading', 'Looking…'],
  ['success', 'Seen it'],
  ['error', 'Try again'],
] as const)('while %s, screen readers hear "%s"', (phase, message) => {
  show(phase)
  expect(screen.getByRole('status').textContent).toBe(message)
})

test('uses the longer announcement when there is one', () => {
  show('error', { announcements: { error: 'The page did not answer. You can try again.' } })
  expect(screen.getByRole('status')).toHaveTextContent('The page did not answer.')
})

test('can be pressed at rest and after a failure only', async () => {
  const user = userEvent.setup()
  for (const [phase, presses] of [['idle', 1], ['loading', 0], ['success', 0], ['error', 1]] as const) {
    const { onPress, unmount } = show(phase)
    await user.click(screen.getByRole('button'))
    expect(onPress).toHaveBeenCalledTimes(presses)
    unmount()
  }
})

test('while disabled it explains itself, stays focusable and does not submit', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
  const onDisabledPress = vi.fn()
  render(
    <MotionProvider>
      <form onSubmit={onSubmit}>
        <ActionButton
          phase="idle"
          labels={labels}
          type="submit"
          disabled
          onDisabledPress={onDisabledPress}
        />
      </form>
    </MotionProvider>,
  )
  const button = screen.getByRole('button', { name: 'Paste a link first' })
  await user.tab()
  expect(button).toHaveFocus()
  await user.keyboard('{Enter}')
  expect(onDisabledPress).toHaveBeenCalled()
  expect(onSubmit).not.toHaveBeenCalled()
})

test('opens its eye on hover', async () => {
  const user = userEvent.setup()
  show('idle')
  await user.hover(screen.getByRole('button'))
  expect(screen.getByRole('button')).toHaveAttribute('data-mood', 'alert')
})
