import { APEX_Y, BASE_Y, CONE_R, FLOOR_Y, STAR_R, STAR_Z, clamp01, coneRadius, mix, smooth, type View } from './scene.ts'
import type { Field } from './field'

export const BOUNCES = 7
export const SHOW_SECONDS = 30
export const GREETING_SECONDS = 5

const GRAVITY = 1.9
const FLOOR_BOUNCE = .55
const WALL_BOUNCE = .7
const AIR = .25
const ROLL_FRICTION = 1.6
const MAX_SPEED = 3.4
// Near the side walls the star drifts back, so it never rests where nobody can reach it.
const EDGE_ZONE = .7
const EDGE_DRIFT = .9
// The waiting star pulses to be noticed.
const PULSE_SPEED = 3.4
const PULSE_LOW = .55
const PULSE_HIGH = 1.7
const HIT_LEVEL = .3
const HIT_COOLDOWN = .5
const HIT_AWAY = 1.2
const HIT_UP = 1.75
const HIT_FLOW = .45
// Rolled share after h of n hits is (h/n)^ROLL_CURVE: slow at first, fast at the end.
const ROLL_CURVE = 2.2
const ROLL_SPEED = 1.7
const ROLL_MINIMUM = .03
const ZOOM_TIME = 3
const FLY_DELAY = .8
const FLY_TIME = 6
const FLY_TURNS = 2
const SPIN_SPEED = .16
const INK_FADE = 1.5
const UNLIGHT_TIME = 3
const UNROLL_TIME = 9
const CROWN_Y = APEX_Y+STAR_R*.95

export type Phase = 'play' | 'crown' | 'show' | 'unroll'

// The star, the count of hits, and the journey curtain - tree - star on top - curtain.
export class Game {
  phase: Phase = 'play'
  hits = 0
  roll = 0
  zoom = 0
  spin = 0
  // Height share of the tree that shines in colour, and how firmly the star sits on top.
  lit = 0
  crown = 0
  burst = 0
  // Seconds since the greeting began, and how strongly it shows.
  greeting = 0
  ink = 0
  star = {x:.35,y:1.35,z:STAR_Z,vx:-.25,vy:0,turn:.3,turning:-1,glow:1}
  private time = 0
  private cooldown = 1
  private from = {x:0,y:0,z:0}

  update(dt: number, field: Field, view: View) {
    this.time += dt
    this.burst = 0
    if (this.phase==='play') this.play(dt,field,view)
    else if (this.phase==='crown') this.fly(dt)
    else if (this.phase==='show') {
      this.spin += SPIN_SPEED*dt
      this.star.glow = 1+.15*Math.sin(this.time*1.7)
      if (this.time>=GREETING_SECONDS) { this.greeting += dt; this.ink = 1 }
      if (this.time>SHOW_SECONDS) this.release()
    } else this.unroll(dt,view)
  }

  private enter(phase: Phase) {
    this.phase = phase
    this.time = 0
  }

  private play(dt: number, field: Field, view: View) {
    const {star} = this
    this.move(dt,view)
    this.cooldown -= dt
    if (this.cooldown<=0 && this.hits<BOUNCES) this.touch(field,view)
    const goal = Math.pow(clamp01(this.hits/BOUNCES),ROLL_CURVE)
    const step = (goal-this.roll)*(1-Math.exp(-ROLL_SPEED*dt))
    this.roll = goal>this.roll ? Math.min(goal,this.roll+Math.max(step,ROLL_MINIMUM*dt)) : this.roll+step
    if (this.roll>=1) {
      this.from = {x:star.x,y:star.y,z:star.z}
      this.enter('crown')
    }
  }

  private touch(field: Field, view: View) {
    const {star} = this
    let level = 0, gx = 0, gy = 0, fx = 0, fy = 0
    for (const [ox,oy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) {
      field.read(star.x+ox*STAR_R,star.y+oy*STAR_R,star.z,view)
      level = Math.max(level,field.level)
      gx += field.gx; gy += field.gy
      if (Math.hypot(field.fx,field.fy)>Math.hypot(fx,fy)) { fx = field.fx; fy = field.fy }
    }
    if (level<HIT_LEVEL) return
    const steep = Math.hypot(gx,gy)
    const awayX = steep>.5 ? -gx/steep : Math.random()*2-1
    const awayY = steep>.5 ? -gy/steep : 0
    star.vx = star.vx*.3+awayX*HIT_AWAY+fx*HIT_FLOW
    star.vy = Math.max(HIT_UP*.6,HIT_UP+awayY*HIT_AWAY*.5+fy*HIT_FLOW)
    star.turning = -star.vx*4+(Math.random()-.5)*3
    star.glow = 1.6
    this.cooldown = HIT_COOLDOWN
    this.hits++
    this.burst = 1
  }

  private move(dt: number, view: View) {
    const {star} = this
    const scale = view.dist/(view.dist-star.z)
    const side = view.aspect*view.half/scale-STAR_R
    const top = view.cy+view.half/scale-STAR_R
    const floor = FLOOR_Y+STAR_R*.88
    star.vy -= GRAVITY*dt
    const air = Math.exp(-AIR*dt)
    star.vx *= air
    star.vy *= air
    const speed = Math.hypot(star.vx,star.vy)
    if (speed>MAX_SPEED) { star.vx *= MAX_SPEED/speed; star.vy *= MAX_SPEED/speed }
    star.x += star.vx*dt
    star.y += star.vy*dt
    if (Math.abs(star.x)>side*EDGE_ZONE) star.vx -= Math.sign(star.x)*EDGE_DRIFT*dt
    if (Math.abs(star.x)>side) {
      star.x = Math.sign(star.x)*side
      star.vx = -Math.sign(star.x)*Math.abs(star.vx)*WALL_BOUNCE
    }
    if (star.y>top && star.vy>0) star.vy *= -WALL_BOUNCE
    if (star.y<floor) {
      star.y = floor
      star.vy = star.vy<-.2 ? -star.vy*FLOOR_BOUNCE : 0
      star.vx *= Math.exp(-ROLL_FRICTION*dt)
      star.turning = mix(star.turning,-star.vx/STAR_R,1-Math.exp(-8*dt))
    }
    star.turn += star.turning*dt
    const moving = clamp01(Math.hypot(star.vx,star.vy)/1.3)
    const pulse = this.phase==='play' ? mix(PULSE_LOW,PULSE_HIGH,Math.pow(.5+.5*Math.sin(this.time*PULSE_SPEED),2)) : 0
    const glow = Math.max(.1+.9*moving,pulse)
    star.glow = mix(star.glow,glow,1-Math.exp(-(glow>star.glow ? 8 : 3)*dt))
  }

  // Up around the tree in a spiral. The lights turn on as the star passes them.
  private fly(dt: number) {
    const {star} = this
    this.zoom = smooth(this.time/ZOOM_TIME)
    const t = clamp01((this.time-FLY_DELAY)/FLY_TIME)
    const rise = smooth(t)
    const y = mix(BASE_Y+.1,CROWN_Y,rise)
    const s = clamp01((APEX_Y-y)/(APEX_Y-BASE_Y))
    const radius = (coneRadius(s)+.24)*(1-smooth((rise-.88)/.12))
    const angle = rise*FLY_TURNS*2*Math.PI
    const join = smooth(t*5)
    const x = mix(this.from.x,radius*Math.sin(angle),join)
    const z = mix(this.from.z,radius*Math.cos(angle)-CONE_R,join)
    const next = mix(this.from.y,y,join)
    star.vx = (x-star.x)/Math.max(dt,.001)
    star.vy = (next-star.y)/Math.max(dt,.001)
    star.x = x; star.y = next; star.z = z
    // Settle upright: whole turns only.
    star.turn = mix(star.turn%(2*Math.PI),0,1-Math.exp(-2.5*dt))
    star.glow = mix(star.glow,t>0 ? 1.3 : .5,1-Math.exp(-3*dt))
    this.crown = smooth((t-.85)/.15)
    this.lit = Math.max(this.lit,join*clamp01((y-BASE_Y)/(APEX_Y-BASE_Y)))
    if (t>=1) {
      star.vx = star.vy = star.turn = 0
      this.burst = 3
      this.lit = 1
      this.enter('show')
    }
  }

  private release() {
    const {star} = this
    star.vx = Math.random()<.5 ? -.7 : .7
    star.vy = 1.1
    star.turning = -star.vx*3
    this.spin = Math.atan2(Math.sin(this.spin),Math.cos(this.spin))
    this.enter('unroll')
  }

  private unroll(dt: number, view: View) {
    this.star.z = mix(this.star.z,STAR_Z,1-Math.exp(-4*dt))
    this.move(dt,view)
    this.crown = Math.max(0,this.crown-2*dt)
    this.ink = 1-clamp01(this.time/INK_FADE)
    this.lit = 1-clamp01(this.time/UNLIGHT_TIME)
    this.spin *= Math.exp(-1.2*dt)
    const t = (this.time-UNLIGHT_TIME*.6)/UNROLL_TIME
    this.roll = 1-smooth(t)
    this.zoom = 1-smooth(t*1.4)
    if (t>=1) {
      this.greeting = this.hits = this.roll = this.zoom = this.spin = 0
      this.cooldown = HIT_COOLDOWN
      this.enter('play')
    }
  }
}
