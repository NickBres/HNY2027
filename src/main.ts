import { Card } from './card'
import { FONT } from './letters'
import { Sound } from './sound'
import type { Touch } from './field'

const MAX_SCALE = 2
const MIN_SCALE = .75
const MAX_PIXELS = 2.2e6
// Browsers may repeat a frame time, and the strand solver divides by the step.
const MIN_STEP = .001
const MAX_STEP = .05
const PAUSE = .25
// Below about 28 fps the picture gets smaller. Phones in low-power mode run at 30 and stay sharp.
const SLOW_FRAME = .036

const canvas = document.querySelector('canvas')!
const {classList} = document.body
const touch: Touch = {x:.5,y:.5,lastX:.5,lastY:.5,age:Infinity}

function move({clientX,clientY,isPrimary,type}: PointerEvent) {
  if (!isPrimary) return
  touch.x = clientX/innerWidth
  touch.y = clientY/innerHeight
  // A new touch, or a mouse after a pause, starts here instead of sweeping in from the old place.
  if (type==='pointerdown' || touch.age>PAUSE) { touch.lastX = touch.x; touch.lastY = touch.y }
  touch.age = 0
}
addEventListener('pointerdown',move)
addEventListener('pointermove',move)
canvas.addEventListener('webglcontextlost',event => event.preventDefault())
canvas.addEventListener('webglcontextrestored',() => location.reload())

function start() {
  const card = new Card(canvas), sound = new Sound()
  document.fonts.load(FONT,'Happy New Year 2027').finally(() => card.engrave())
  let size = '', quality = 1, average = 0, last = 0
  const tick = (now: number) => {
    const frame = last ? (now-last)/1000 : 1/60
    last = now
    // ponytail: only steps down. Step back up if phones prove to recover from one slow stretch.
    if (frame<PAUSE) average += (frame-average)*.03
    if (average>SLOW_FRAME) { quality *= .8; average = 0 }
    const {clientWidth:w,clientHeight:h} = canvas
    const best = Math.min(devicePixelRatio,MAX_SCALE,Math.sqrt(MAX_PIXELS/Math.max(1,w*h)))
    const scale = Math.max(Math.min(best,MIN_SCALE),best*quality)
    const wanted = [w,h,scale].join()
    if (w && h) {
      if (wanted!==size) {
        size = wanted
        card.resize(Math.round(w*scale),Math.round(h*scale),w/h)
      }
      const dt = Math.min(MAX_STEP,Math.max(MIN_STEP,frame))
      card.render(now/1000,dt,touch)
      sound.update(dt,card)
      touch.lastX = touch.x
      touch.lastY = touch.y
      touch.age += dt
      // For screen readers.
      if (card.game.greeting) classList.add('greet')
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

try {
  start()
} catch (error) {
  // No usable WebGL2: the greeting still arrives.
  console.error(error)
  classList.add('greet','plain')
}
