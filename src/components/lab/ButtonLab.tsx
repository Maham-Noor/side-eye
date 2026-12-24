'use client'

import { ButtonFace } from '@/components/action-button/ButtonFace'
import { CopyLinkButton, SavePageButton } from '@/components/action-button/PageActions'
import { Eye, type Mood } from '@/components/eye/Eye'
import { Stage } from './Stage'

const labels = {
  idle: 'Give it the side-eye',
  loading: 'Looking…',
  success: 'Seen it',
  error: 'Try again',
  disabled: 'Paste a link first',
}

const states: { mood: Mood; name: string; says: string }[] = [
  { mood: 'idle', name: 'Idle', says: 'Half-lidded and unimpressed. Ready when you are.' },
  { mood: 'alert', name: 'Hover and focus', says: 'The eye opens and follows your mouse. Press now.' },
  { mood: 'loading', name: 'Loading', says: 'It reads line by line. More clicks do nothing.' },
  { mood: 'success', name: 'Success', says: 'A wink, a check and confetti, then back to idle.' },
  { mood: 'error', name: 'Error', says: 'The lid droops. It waits here until you retry.' },
  { mood: 'disabled', name: 'Disabled', says: 'Asleep. The label says what is missing.' },
]

const choices = [
  {
    moment: 'Press',
    setting: 'Spring, 700 stiffness, 32 damping',
    why: 'Stiff enough to feel attached to your finger.',
  },
  {
    moment: 'Eyelid and lift',
    setting: 'Spring, 380 stiffness, 28 damping',
    why: 'A spring can turn around midway, so quick hovers never jump.',
  },
  {
    moment: 'Label change',
    setting: '140 ms out, 240 ms in',
    why: 'The old word leaves quickly and the new one lands softly, so they never fight.',
  },
  {
    moment: 'Colour change',
    setting: '320 ms, cubic-bezier(0.22, 1, 0.36, 1)',
    why: 'The slowest part, so the colour finishes just after the word that explains it.',
  },
  {
    moment: 'Success check',
    setting: 'Spring, 520 stiffness, 18 damping',
    why: 'The only bounce in the system, saved for good news.',
  },
  {
    moment: 'Waiting',
    setting: 'Loading for at least 500 ms, success for 1.6 s',
    why: 'Fast answers do not flicker, and there is time to read the result.',
  },
]

export function ButtonLab() {
  return (
    <main className="pb-20">
      <div className="px-5 pt-10 sm:px-10">
        <h1 className="display text-[min(8.4vw,9.5rem)]">
          Buttons
          <br />
          with a brain
        </h1>
      </div>

      <Stage />

      <section aria-labelledby="states" className="mt-20 px-5 sm:px-10">
        <h2 id="states" className="sr-only">
          Every state, held still
        </h2>
        <ul>
          {states.map(({ mood, name, says }) => (
            <li
              key={mood}
              className="grid items-center gap-x-8 gap-y-4 border-t-2 border-ink py-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto]"
            >
              <h3 className="display-narrow text-5xl sm:text-6xl">{name}</h3>
              <p className="max-w-[34ch] text-balance">{says}</p>
              <div aria-hidden="true">
                <ButtonFace mood={mood} labels={labels} icon={<Eye mood={mood} />} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="others"
        className="mt-16 grid gap-6 rounded-r-[2.5rem] bg-orchid px-5 py-12 sm:mr-10 sm:px-10 lg:grid-cols-[1fr_auto] lg:items-end"
      >
        <div>
          <h2 id="others" className="display-narrow text-4xl sm:text-5xl">
            Same brain, smaller jobs
          </h2>
          <p className="mt-3 max-w-[56ch]">
            These two do real work: one saves example.com in this browser, the other copies a link
            to it. They share every spring and fade with the big one.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <SavePageButton url="https://example.com/" />
          <CopyLinkButton url="https://example.com/" />
        </div>
      </section>

      <section aria-labelledby="choices" className="mt-20 px-5 sm:px-10">
        <h2 id="choices" className="display-narrow text-4xl sm:text-5xl">
          Why it moves like this
        </h2>
        <dl className="mt-8 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {choices.map(({ moment, setting, why }) => (
            <div key={moment}>
              <dt className="text-xl font-bold">{moment}</dt>
              <dd className="mt-1 font-semibold text-ink-soft">{setting}</dd>
              <dd className="mt-1 max-w-[40ch]">{why}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-10 max-w-[64ch]">
          With reduced motion on, nothing slides, spins or follows the mouse, and there is no confetti. Labels and colours
          still fade, the eye changes pose at once, and the loading ring gently dims and brightens.
          Turn on the switch above to see it.
        </p>
      </section>
    </main>
  )
}
