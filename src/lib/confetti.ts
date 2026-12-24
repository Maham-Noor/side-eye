/**
 * A burst of paper, ribbons and tiny eyeballs, thrown up from an element.
 *
 * It lives outside React on purpose: it is over in under three seconds and
 * nothing depends on it. The pieces sit in a fixed layer that ignores the mouse,
 * move with transform and opacity only, and are removed when they have landed.
 */
const duration = 2600
const steps = 26

const colours = ['persimmon', 'orchid', 'butter', 'mint', 'cherry'].map(
  (name) => `var(--color-${name})`,
)

type Shape = {
  width: number
  height: number
  viewBox: string
  draw: (colour: string) => string
  /** Falling speed in pixels a second. Long, light things fall slowly. */
  fall: number
  /** Flat paper tumbles over itself. Ribbons hang and turn around their length. */
  moves: 'tumbles' | 'twirls'
}

const points = (count: number, at: (progress: number) => [number, number]) =>
  Array.from({ length: count + 1 }, (_, i) => at(i / count).map((n) => n.toFixed(1)))

const line = (all: string[][]) => `M${all.map((point) => point.join(' ')).join('L')}`

/**
 * A curled ribbon seen from the side. The half of each turn that faces away is
 * drawn first and darker, which is what makes it read as a spiral.
 */
function spiral(turns: number, length: number) {
  const half = 1 / (turns * 2)
  const side = (first: number) =>
    Array.from({ length: turns }, (_, turn) =>
      line(
        points(8, (progress) => {
          const at = (turn * 2 + first + progress) * half
          return [10 + 7 * Math.cos(at * turns * 2 * Math.PI), 3 + at * (length - 6)]
        }),
      ),
    ).join('')
  const [front, back] = [side(0), side(1)]
  return (colour: string) => `
    <g fill="none" stroke-width="5" stroke-linecap="round">
      <path d="${back}" stroke="color-mix(in srgb, ${colour} 62%, var(--color-ink))" />
      <path d="${front}" stroke="${colour}" />
    </g>`
}

const wave = (turns: number, width: number, length: number) =>
  line(
    points(turns * 8, (progress) => [
      width / 2 + (width / 2 - 3) * Math.sin(progress * turns * 2 * Math.PI),
      3 + progress * (length - 6),
    ]),
  )

const stroke = (d: string, width: number) => (colour: string) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" />`

const fill = (d: string) => (colour: string) => `<path d="${d}" fill="${colour}" />`

const shapes = {
  strip: { width: 9, height: 17, viewBox: '0 0 9 17', draw: fill('M0 0h9v17H0z'), fall: 300, moves: 'tumbles' },
  dot: { width: 10, height: 10, viewBox: '0 0 10 10', draw: fill('M5 0a5 5 0 1 1 0 10A5 5 0 0 1 5 0'), fall: 340, moves: 'tumbles' },
  triangle: { width: 14, height: 13, viewBox: '0 0 14 13', draw: fill('M7 0l7 13H0z'), fall: 320, moves: 'tumbles' },
  star: {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    draw: fill('M12 1l3.2 7.1 7.7.8-5.8 5.2 1.7 7.6L12 17.8l-6.8 3.9 1.7-7.6L1.1 8.9l7.7-.8z'),
    fall: 320,
    moves: 'tumbles',
  },
  ring: { width: 15, height: 15, viewBox: '0 0 16 16', draw: stroke('M8 2.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11', 4), fall: 330, moves: 'tumbles' },
  squiggle: { width: 12, height: 28, viewBox: '0 0 12 28', draw: stroke(wave(2, 12, 28), 3.5), fall: 260, moves: 'tumbles' },
  eye: {
    width: 19,
    height: 19,
    viewBox: '0 0 20 20',
    draw: () =>
      '<circle cx="10" cy="10" r="8.5" fill="#fff" stroke="var(--color-ink)" stroke-width="2.5" /><circle cx="12.5" cy="11" r="3.8" fill="var(--color-ink)" />',
    fall: 380,
    moves: 'tumbles',
  },
  spiral: { width: 19, height: 48, viewBox: '0 0 20 50', draw: spiral(4, 50), fall: 230, moves: 'twirls' },
  longSpiral: { width: 19, height: 78, viewBox: '0 0 20 82', draw: spiral(6, 82), fall: 200, moves: 'twirls' },
  streamer: { width: 20, height: 92, viewBox: '0 0 20 92', draw: stroke(wave(3, 20, 92), 4), fall: 190, moves: 'twirls' },
} satisfies Record<string, Shape>

/** One handful. A burst takes from it in order, so every burst has every shape. */
const handful: Shape[] = [
  shapes.spiral,
  shapes.strip,
  shapes.eye,
  shapes.star,
  shapes.strip,
  shapes.squiggle,
  shapes.dot,
  shapes.streamer,
  shapes.triangle,
  shapes.strip,
  shapes.ring,
  shapes.longSpiral,
  shapes.eye,
  shapes.strip,
]

const between = (min: number, max: number) => min + Math.random() * (max - min)
const either = (value: number) => (Math.random() < 0.5 ? -value : value)

function makePiece(shape: Shape, colour: string) {
  const piece = document.createElement('span')
  const scale = between(0.8, 1.15)
  const width = shape.width * scale
  const height = shape.height * scale
  Object.assign(piece.style, {
    position: 'absolute',
    left: `${-width / 2}px`,
    top: `${-height / 2}px`,
    width: `${width}px`,
    height: `${height}px`,
  })
  // Only the fixed drawings above end up here, never anything a person typed.
  piece.innerHTML = `<svg viewBox="${shape.viewBox}" width="100%" height="100%" style="display:block">${shape.draw(colour)}</svg>`
  return piece
}

/**
 * The path of light things thrown in the air: the throw dies out quickly, then
 * each piece drifts down at its own steady speed, swaying from side to side.
 */
function makeFlight(shape: Shape, power: number): Keyframe[] {
  const angle = between(-0.9, -0.1) * Math.PI
  const speed = between(0.4, 1) * power
  const drag = between(2.6, 3.4)
  const fall = shape.fall * between(0.85, 1.2)
  const sway = between(8, 26)
  const swaySpeed = between(3, 6)
  const phase = between(0, Math.PI * 2)
  const isRibbon = shape.moves === 'twirls'
  const start = isRibbon ? between(-70, 70) : between(0, 360)
  const spin = either(isRibbon ? between(20, 90) : between(180, 620))
  const flipX = isRibbon ? 0 : either(between(500, 1500))
  const flipY = either(isRibbon ? between(500, 1000) : between(0, 700))

  return Array.from({ length: steps + 1 }, (_, step) => {
    const progress = step / steps
    const time = (progress * duration) / 1000
    const thrown = (1 - Math.exp(-drag * time)) / drag
    const drift = sway * Math.min(time, 1) * Math.sin(swaySpeed * time + phase)
    const x = Math.cos(angle) * speed * thrown + drift
    const y = Math.sin(angle) * speed * thrown + fall * (time - thrown)
    return {
      transform:
        `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) ` +
        `rotateZ(${(start + spin * progress).toFixed(0)}deg) ` +
        `rotateX(${(flipX * progress).toFixed(0)}deg) rotateY(${(flipY * progress).toFixed(0)}deg)`,
      opacity: progress < 0.75 ? 1 : (1 - progress) / 0.25,
    }
  })
}

export function throwConfetti(from: Element, size: 'large' | 'small' = 'large') {
  // Some browsers and test environments cannot animate this way. Nothing is lost.
  if (typeof from.animate !== 'function') return

  const box = from.getBoundingClientRect()
  const layer = document.createElement('div')
  layer.setAttribute('aria-hidden', 'true')
  layer.dataset.confetti = ''
  Object.assign(layer.style, {
    position: 'fixed',
    inset: '0',
    overflow: 'hidden',
    pointerEvents: 'none',
    zIndex: '50',
  })
  const origin = document.createElement('div')
  Object.assign(origin.style, {
    position: 'absolute',
    left: `${box.left + box.width / 2}px`,
    top: `${box.top + box.height / 2}px`,
  })
  layer.append(origin)

  const [count, power] = size === 'large' ? [70, 1700] : [24, 950]
  const flights = Array.from({ length: count }, (_, index) => {
    const shape = handful[index % handful.length]!
    const piece = makePiece(shape, colours[Math.floor(Math.random() * colours.length)]!)
    origin.append(piece)
    return { piece, frames: makeFlight(shape, power) }
  })
  document.body.append(layer)

  const landings = flights.map(
    ({ piece, frames }) => piece.animate(frames, { duration, fill: 'forwards' }).finished,
  )
  void Promise.allSettled(landings).then(() => layer.remove())
}
