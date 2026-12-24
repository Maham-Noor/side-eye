# side-eye

A critic that gives your web page the side-eye. Paste a link, press the button, and a pair of
unimpressed eyes takes a look.

**Live site:** [side-eye-seven.vercel.app](https://side-eye-seven.vercel.app)

![The six states of the side-eye button](docs/button-states.png)

The project is built across three assignments:

1. **Buttons with a Brain:** a button that shows what it is doing. Done, described below.
2. **Generative UI and tool calling:** the AI review itself. Not started.
3. **Failure states:** what happens when things break. Not started.

**The review is simulated for now.** The button waits a random time and sometimes fails on purpose.
No page is opened and no AI is called until the second assignment.

## Run it

Needs Node 24. The browser tests use an installed copy of Google Chrome.

```bash
npm install
npm run dev        # http://localhost:5190
```

| Command | What it does |
| --- | --- |
| `npm test` | Unit and component tests |
| `npm run test:e2e` | Builds the app, then runs the browser tests on desktop and phone sizes |
| `npm run lint`, `npm run typecheck` | Static checks |
| `npm run build`, `npm start` | Production build, served on http://localhost:5191 |

No environment variables are needed yet.

## Assignment 1 — Buttons with a Brain

Open **`/lab`** to see it. *Make it succeed* and *Make it fail* trigger each outcome, *Leave it to
chance* fails about 1 time in 5, and every state is shown held still further down the page. The home
page uses the same button in the real flow.

### The states

| State | What the eye does | Label |
| --- | --- | --- |
| Idle | Half-lidded, looking sideways | Give it the side-eye |
| Hover or focus | Opens. Follows the mouse on hover | Give it the side-eye |
| Loading | Reads line by line inside a turning ring | Looking… |
| Success | Closes, a check lands on the lid, and confetti goes up | Seen it |
| Error | The lid droops. Stays until you retry | Try again |
| Disabled | Asleep | Paste a link first |

*Save page* and *Copy link* are smaller buttons with the same behaviour and motion. They do real
work: one saves to this browser, the other writes to the clipboard.

### Motion choices

The values are in [`src/lib/motion.ts`](src/lib/motion.ts), and the confetti is in
[`src/lib/confetti.ts`](src/lib/confetti.ts).

| Moment | Setting | Why |
| --- | --- | --- |
| Press | Spring, 700 stiffness, 32 damping | Stiff enough to feel attached to your finger |
| Eyelid | Spring, 380 stiffness, 28 damping | A spring can turn around midway, so quick hovers never jump |
| Label | 140 ms out, 240 ms in | The old word leaves quickly and the new one lands softly |
| Colour | 320 ms, `cubic-bezier(0.22, 1, 0.36, 1)` | The slowest fade, so it finishes just after the word that explains it |
| Success check | Spring, 520 stiffness, 18 damping | The only visible bounce, saved for good news |
| Confetti | 2.6 s. The throw dies out, then paper tumbles and spiral ribbons drift down | A reward for finishing. It ignores clicks and removes itself |
| Loading | At least 500 ms | A fast answer does not flicker |
| Success | Held for 1.6 s | Time to read it, without holding anyone up |

- **Only `transform` and `opacity` move.** Every label and colour is always there, stacked in one
  grid cell. The longest label sets the size, so the button never changes size or shifts the page.
- **Any change can be interrupted.** No part of the button is added or removed, so each one simply
  heads for its new position from wherever it is.
- **One job at a time.** A small state machine allows a start only from idle or error. It is checked
  outside React's rendering, because two clicks can land before the first one is drawn.

### Reduced motion

When the system asks for reduced motion, nothing slides, spins or follows the mouse, and there is
no confetti. Labels and colours still fade, the eye changes pose at once, and the loading ring gently dims and brightens.
The lab has a switch to preview this without changing system settings.

### Accessibility

- A real `<button>` that works with Tab, Enter and Space, with a 3 px focus outline.
- Loading, success and failure are announced to screen readers.
- It keeps keyboard focus while loading, because it uses `aria-disabled` and not `disabled`.
- Every text colour has at least 4.5:1 contrast with each colour behind it, checked by a test.

### What is tested

The browser tests run against the production build and fail if the page logs any error. They cover
both outcomes and the retry, confetti, twelve fast clicks starting one job, keyboard use, constant size with
no layout shift, quick hovering, reduced motion, automated accessibility checks (axe) and a 320 px
wide screen.

## How it is organised

```text
src/lib/action-machine.ts        The rules: which state can follow which
src/lib/use-action.ts            Runs an async job through those rules
src/lib/motion.ts                Every duration, curve and spring
src/lib/confetti.ts              The burst on success
src/lib/simulated-review.ts      The demo stand-in for a review
src/components/eye/              The eye, and how it follows the mouse
src/components/action-button/    The button's look and behaviour
src/components/home/             The home page
src/components/lab/              The demo page
```

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4 and Motion. The typefaces are Anybody and
Familjen Grotesk.

## Known limitations

- Reviews are simulated, as described above.
- Saved pages stay in one browser and are limited to the latest six.
- Phone behaviour was tested in Chrome at phone size, not on a real iPhone.
