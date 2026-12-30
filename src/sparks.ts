import { FLOOR_Y, STAR_R } from './scene'
import type { Game } from './game'

// Per spark: position 3, size, colour 3, seed.
export const SPARK_FLOATS = 8
const MAX = 900
const TRAIL_RATE = 170
const FLARE_SIZE = .5
const WRITE_RATE = 240
const WRITE_SIZE = .12
const BURST = 90
const GRAVITY = .55
const DRAG = 1.4

type Source = { x: number; y: number; z: number; vx: number; vy: number }

// Glitter dust: a trail behind the moving star and a burst on every hit.
export class Sparks {
  readonly data = new Float32Array(MAX*SPARK_FLOATS)
  readonly count = MAX
  private motion = new Float32Array(MAX*5)
  private next = 1
  private owed = 0
  private flare = 0

  private emit(star: Source, speed: number, life: number, size = STAR_R) {
    const i = this.next
    this.next = (i+1)%MAX || 1
    const angle = Math.random()*2*Math.PI, reach = Math.sqrt(Math.random())*size*.8
    const d = i*SPARK_FLOATS, m = i*5
    this.data[d] = star.x+Math.cos(angle)*reach
    this.data[d+1] = star.y+Math.sin(angle)*reach
    this.data[d+2] = star.z+(Math.random()-.5)*.1
    this.data[d+7] = Math.random()
    const push = speed*(.2+Math.random())
    this.motion[m] = Math.cos(angle)*push+star.vx*.25
    this.motion[m+1] = Math.sin(angle)*push+star.vy*.25
    this.motion[m+2] = (Math.random()-.4)*push
    this.motion[m+3] = this.motion[m+4] = life*(.4+Math.random())
  }

  // Dust that falls from the point writing the greeting.
  write(source: Source, dt: number) {
    this.owed += WRITE_RATE*dt
    while (this.owed>=1) { this.owed--; this.emit(source,.3,1.2,WRITE_SIZE) }
  }

  update(dt: number, game: Game) {
    const {star} = game
    this.owed += TRAIL_RATE*(game.phase==='show' ? .12 : Math.min(1.5,Math.max(.2,Math.hypot(star.vx,star.vy))))*dt
    while (this.owed>=1) { this.owed--; this.emit(star,.12,1.1) }
    for (let i=0; i<game.burst*BURST; i++) this.emit(star,game.burst>1 ? 1.5 : .8,1.3)
    // Slot 0 is a flare that beats with the waiting star.
    this.flare += ((game.phase==='play' ? star.glow : 0)-this.flare)*(1-Math.exp(-10*dt))
    const f = this.flare
    this.data.set([star.x,star.y,star.z+.12,f>.02 ? FLARE_SIZE*(.7+.3*f) : 0,f*.15,f*.085,f*.025,0])
    const drag = Math.exp(-DRAG*dt)
    for (let i=1; i<MAX; i++) {
      const d = i*SPARK_FLOATS, m = i*5
      const life = this.motion[m+3] -= dt
      if (life<=0) { this.data[d+3] = 0; continue }
      const age = life/this.motion[m+4]
      this.motion[m] *= drag
      this.motion[m+1] = (this.motion[m+1]-GRAVITY*dt)*drag
      this.motion[m+2] *= drag
      this.data[d] += this.motion[m]*dt
      const y = this.data[d+1]
      this.data[d+1] = Math.max(y<FLOOR_Y ? -Infinity : FLOOR_Y,y+this.motion[m+1]*dt)
      this.data[d+2] += this.motion[m+2]*dt
      const seed = this.data[d+7]
      const bright = age*(1.5+2.5*Math.pow(.5+.5*Math.sin(life*(18+seed*30)),4))
      this.data[d+3] = .006+.016*seed*seed
      this.data[d+4] = bright
      this.data[d+5] = bright*(.45+.3*age)
      this.data[d+6] = bright*(.1+.35*age*age)
    }
  }
}
