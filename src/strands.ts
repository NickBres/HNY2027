import { mix, random, sheetPoint, smooth, type View } from './scene'
import type { Field } from './field'
import type { Game } from './game'

export const NODES = 26
const RING_NODE = 20
const DENSITY = 44
const MIN_COUNT = 90
const MAX_COUNT = 420
const OVERHANG = 1.12
const SUBSTEPS = 4
const ITERATIONS = 2
const GRAVITY = 5
const HOLD_CURTAIN = 1.6
const HOLD_TREE = 60
const DAMP_CURTAIN = .9
const DAMP_TREE = 5
const LAYER_DEPTH = .3
// People: push down the slope of the mask, drag along its moving front, press back into the wall.
const PUSH = 1.5
const DRAG = 9
const PRESS = 5
const TREE_RESPONSE = 3
const STAR_REACH = .34
const STAR_DRAG = 13
const STAR_PULL = 9
const GLOW_RISE = 9
const GLOW_FADE = 1.1

// Hanging light strands as inextensible ropes. A weak spring pulls each node to its place in the curtain or tree.
export class Strands {
  count = 0
  // Per node: x, y, z, glow. Uploaded as a texture, one row per strand.
  data = new Float32Array(0)
  width = 0
  private velocity = new Float32Array(0)
  private goal = new Float32Array(0)
  private force = new Float32Array(0)
  private rest = new Float32Array(0)
  private bottom = new Float32Array(0)
  private layer = new Float32Array(0)
  private point = new Float32Array(3)

  resize(aspect: number, game: Game) {
    this.width = 2*aspect*OVERHANG
    this.count = Math.round(Math.min(MAX_COUNT,Math.max(MIN_COUNT,this.width*DENSITY)))
    const nodes = this.count*NODES
    this.data = new Float32Array(nodes*4)
    this.velocity = new Float32Array(nodes*3)
    this.goal = new Float32Array(nodes*3)
    this.force = new Float32Array(nodes*3)
    this.rest = new Float32Array(nodes)
    this.bottom = Float32Array.from({length:this.count},(_,i) => -.62-.22*random(i)-.05*Math.sin(i*.21))
    this.layer = Float32Array.from({length:this.count},(_,i) => -random(i+.5)*LAYER_DEPTH)
    this.aim(game)
    for (let i=0; i<nodes; i++) this.data.set(this.goal.subarray(i*3,i*3+3),i*4)
  }

  // u of a strand, evenly spread so the closed cone has no seam.
  private across(i: number) {
    return (i+.5)/this.count-.5
  }

  // Strands hang in several layers. The layers close up as the tree forms.
  private depth(i: number, roll: number) {
    return this.layer[i]*mix(1,.12,roll)
  }

  private aim({roll,spin}: Game) {
    const {goal,rest,point} = this
    for (let i=0; i<this.count; i++) {
      const u = this.across(i)
      const depth = this.depth(i,roll)
      for (let k=0; k<NODES; k++) {
        const n = i*NODES+k
        sheetPoint(u,k/(NODES-1),this.bottom[i],this.width,roll,spin,point)
        goal[n*3] = point[0]
        goal[n*3+1] = point[1]
        goal[n*3+2] = point[2]+depth*Math.min(1,k*.2)
        if (k) rest[n] = Math.hypot(goal[n*3]-goal[n*3-3],goal[n*3+1]-goal[n*3-2],goal[n*3+2]-goal[n*3-1])
      }
    }
  }

  update(dt: number, clock: number, game: Game, field: Field, view: View) {
    this.aim(game)
    const {data,velocity,goal,force,rest,count} = this
    const {roll,star} = game
    const firm = roll*roll
    const hold = mix(HOLD_CURTAIN,HOLD_TREE,firm)
    const response = mix(1,TREE_RESPONSE,firm)
    const fade = Math.exp(-GLOW_FADE*dt), rise = 1-Math.exp(-GLOW_RISE*dt)
    const starScale = view.dist/(view.dist-star.z)
    const starX = star.x*starScale, starY = (star.y-view.cy)*starScale
    const starSpeed = Math.hypot(star.vx,star.vy)
    const pull = STAR_PULL*Math.min(1,starSpeed)
    for (let i=0; i<count; i++) for (let k=1; k<NODES; k++) {
      const n = i*NODES+k, p = n*4, f = n*3
      const x = data[p], y = data[p+1], z = data[p+2]
      // A slow draught keeps the crystals moving and glinting.
      const sway = (1-.8*firm)*k/NODES
      let ax = Math.sin(clock*.7+x*1.9+k*.12)*.1*sway
      let ay = 0
      let az = Math.sin(clock*.9+x*3.1-k*.2)*.16*sway
      let glow = 0
      // The far side of the rolled sheet is out of reach.
      const front = 1-smooth((-z-.35)/.5)*Math.min(1,roll*4)
      if (front>.01) {
        field.read(x,y,z,view)
        if (field.level>.02) {
          const m = field.level*front*response
          ax += (-field.gx*PUSH+field.fx*DRAG)*m
          ay += (-field.gy*PUSH*.3+field.fy*DRAG*.4)*m
          az -= PRESS*m
          glow = Math.min(1,field.level*front*(.35+.5*Math.hypot(field.fx,field.fy)))
        }
        const scale = view.dist/(view.dist-z)
        const dx = starX-x*scale, dy = starY-(y-view.cy)*scale
        const near = Math.exp(-(dx*dx+dy*dy)/(STAR_REACH*STAR_REACH))*front*(1-game.crown)
        if (near>.01) {
          ax += (star.vx*STAR_DRAG+dx*pull*4)*near
          ay += (star.vy*STAR_DRAG*.4+dy*pull)*near
          glow = Math.max(glow,near*star.glow*1.3)
        }
      }
      force[f] = ax
      force[f+1] = ay-GRAVITY*(1-firm)
      force[f+2] = az
      data[p+3] = Math.max(data[p+3]*fade,mix(data[p+3],glow,rise))
    }
    const h = dt/SUBSTEPS
    const damping = Math.exp(-mix(DAMP_CURTAIN,DAMP_TREE,firm)*h)
    for (let step=0; step<SUBSTEPS; step++) {
      for (let i=0; i<count; i++) {
        const row = i*NODES
        for (let a=0; a<3; a++) data[row*4+a] = goal[row*3+a]
        for (let k=1; k<NODES; k++) {
          const p = (row+k)*4, v = (row+k)*3
          for (let a=0; a<3; a++) {
            velocity[v+a] = (velocity[v+a]+(force[v+a]+(goal[v+a]-data[p+a])*hold)*h)*damping
            data[p+a] += velocity[v+a]*h
          }
        }
        for (let iteration=0; iteration<ITERATIONS; iteration++) for (let k=1; k<NODES; k++) {
          const p = (row+k)*4, q = p-4, v = (row+k)*3
          const dx = data[p]-data[q], dy = data[p+1]-data[q+1], dz = data[p+2]-data[q+2]
          const length = Math.sqrt(dx*dx+dy*dy+dz*dz) || 1e-6
          const fix = (length-rest[row+k])/length
          const lower = k===1 ? 1 : .5, upper = 1-lower
          data[p] -= dx*fix*lower; data[p+1] -= dy*fix*lower; data[p+2] -= dz*fix*lower
          data[q] += dx*fix*upper; data[q+1] += dy*fix*upper; data[q+2] += dz*fix*upper
          velocity[v] -= dx*fix*lower/h; velocity[v+1] -= dy*fix*lower/h; velocity[v+2] -= dz*fix*lower/h
          velocity[v-3] += dx*fix*upper/h; velocity[v-2] += dy*fix*upper/h; velocity[v-1] += dz*fix*upper/h
        }
      }
    }
  }

  // Speed and place of the lower part of one strand.
  motion(i: number) {
    const n = i*NODES+RING_NODE, v = this.velocity
    return {speed:Math.hypot(v[n*3],v[n*3+1],v[n*3+2]),x:this.data[n*4]}
  }

  // Front layer position on the live sheet, so decorations hang clear of every strand.
  sample(u: number, s: number, roll: number, out: Float32Array) {
    const i = Math.min(this.count-1,Math.max(0,Math.round((u+.5)*this.count-.5)))
    const t = s*(NODES-1), k = Math.min(NODES-2,Math.floor(t)), f = t-k
    const p = (i*NODES+k)*4
    for (let a=0; a<4; a++) out[a] = mix(this.data[p+a],this.data[p+4+a],f)
    out[2] -= this.depth(i,roll)
  }
}
