# side-eye

An AI critic that gives your web page the side-eye. Paste a link, press the button, and it opens the
page, measures it and tells you what to fix.

**Live site:** [side-eye-seven.vercel.app](https://side-eye-seven.vercel.app)

![The six states of the side-eye button](docs/button-states.png)

The project is built across three assignments:

1. **Buttons with a Brain:** a button that shows what it is doing. Done, described below.
2. **Generative UI and tool calling:** the AI review itself. Done, described below.
3. **Failure states:** what happens when things break. Not started.

## Run it

Needs Node 24. The browser tests use an installed copy of Google Chrome.

```bash
npm install
cp .env.example .env.local   # then put your key in it
npm run dev        # http://localhost:5190
```

| Command | What it does |
| --- | --- |
| `npm test` | Unit and component tests |
| `npm run test:e2e` | Builds the app, then runs the browser tests on desktop and phone sizes |
| `npm run lint`, `npm run typecheck` | Static checks |
| `npm run build`, `npm start` | Production build, served on http://localhost:5191 |

### Environment variables

| Name | What it is for |
| --- | --- |
| `GEMINI_API_KEY` | Google Gemini, the AI. Free from [Google AI Studio](https://aistudio.google.com/apikey). Used on the server only |

Without it, everything runs except the review, which says that the critic is not connected yet.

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

## Assignment 2 — Generative UI & Tool Calling

Paste a link on the home page to see a real tool call. Open **`/tool`** to see its four states held
still, with a made-up page.

![The four states of the tool call](docs/tool-states.png)

### The tool

| | |
| --- | --- |
| Name | `inspectPage` |
| Defined in | [`src/ai/inspect-page.ts`](src/ai/inspect-page.ts) |
| Purpose | Opens one public web page and measures it, so the AI reviews facts and not guesses |
| Called by | Gemini, through `streamText` in [`src/ai/review.ts`](src/ai/review.ts), behind `POST /api/review` |

**Input**, checked with Zod before anything runs:

| Field | Type | |
| --- | --- | --- |
| `url` | http or https address | Required |
| `hunch` | text | Optional. A playful first guess, shown while the page opens |

**What it does.** `execute` runs on the server. It opens the page (8 seconds, 2 MB and 4 redirects at
most), reads the HTML, and checks up to ten things: title, summary, headline, heading order,
pictures, links, phone setup, language, share picture and buzzwords. The score comes from code: full
marks for fine, half for meh, none for ouch. The AI writes only the hunch and the verdict. The tool
never changes anything, so it does not ask for confirmation.

**Output**, also checked with Zod:

| Field | Type | |
| --- | --- | --- |
| `url` | address | Where it ended up after redirects |
| `score` | whole number, 0 to 100 | |
| `findings` | list of `check`, `judgement` (`fine`, `meh` or `ouch`), `found` and optional `fix` | At least one, worst first |
| `words`, `seconds` | numbers | |
| `title`, `description`, `headline`, `opening` | text | Optional. Missing when the page has none |

**Errors.** The tool throws a `PageError` holding one sentence for people, such as "There is no page at
that address (404)." Any other error is replaced with a general sentence, and details stay in the
server log. After a failed look, the AI is not asked for a verdict.

### The four states

[`LookPanel`](src/components/look/LookPanel.tsx) draws the typed tool part. The eye and the address stay
in place while the colour and contents hand over, using the springs and fades from assignment 1.

| State | Question | What you see |
| --- | --- | --- |
| `input-streaming` | What is happening? | The critic is writing its instructions. Half-written input is never shown |
| `input-available` | What is it using? | The address and the hunch, with a light sweeping over them |
| `output-available` | What came back? | [`PageReport`](src/components/look/PageReport.tsx): score, verdict, what to fix, what is fine |
| `output-error` | What went wrong? | The reason, *Look again* and *Change the address* |

The first two states stay up for at least 0.5 and 1.1 seconds, so a fast page does not flash past.

### Safety

- The address comes from a stranger, so private and internal addresses are refused. This is checked
  while connecting and again on every redirect.
- The route accepts one address and nothing else, so it cannot be used as a free chatbot.
- The AI is told to treat page text as material and never as instructions. It has one read-only tool.

### What is tested

Unit tests run the real route and tool with a pretend Gemini and a pretend website: the AI calling
the tool, both schemas, every page error, private addresses and very large or deeply nested pages.
Browser tests cover all four states, retrying, missing fields, accessibility and small screens,
with a pretend answer from the route.

## How it is organised

```text
src/lib/action-machine.ts        The rules: which state can follow which
src/lib/use-action.ts            Runs an async job through those rules
src/lib/motion.ts                Every duration, curve and spring
src/lib/confetti.ts              The burst on success
src/lib/simulated-review.ts      The stand-in job behind the button lab
src/lib/use-review.ts            Runs one look and keeps the button and panel in step
src/ai/                          Server: the tool, opening, reading and judging a page
src/app/api/review/              Server: the route the browser calls
src/components/eye/              The eye, and how it follows the mouse
src/components/action-button/    The button's look and behaviour
src/components/look/             The tool call panel and the report
src/components/home/             The home page
src/components/lab/              The two demo pages
```

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, Motion, the Vercel AI SDK 7,
Zod and Google Gemini. The typefaces are Anybody and Familjen Grotesk.

## Deployment

Vercel deploys every push to `main`. Set `GEMINI_API_KEY` in the project's environment variables, then
redeploy, because a new variable only reaches new deployments.

## Known limitations

- The tool reads a page's HTML and does not run its JavaScript, so pages drawn entirely in the browser
  look empty to it.
- Some sites turn automatic visitors away.
- There is no limit per visitor, so heavy use can run into the free Gemini limits.
- The button lab still uses a simulated job, so both outcomes can be shown on demand.
- Saved pages stay in one browser and are limited to the latest six.
- Phone behaviour was tested in Chrome at phone size, not on a real iPhone.
