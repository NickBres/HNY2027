import { CONE_R, mix, random, smooth, type View } from './scene'
import { HANG, type MeshName } from './meshes'
import type { Strands } from './strands'
import type { Field } from './field'
import type { Game } from './game'

// Per instance: position 3, size, rotation quaternion 4, colour 3, finish.
export const INSTANCE_FLOATS = 12
export const FINISH = { glass:0, satin:1, glitter:2, stripes:3, painted:4, gold:5, cane:6, crystal:7, star:9 } as const

const COUNT = 78
const KIND_SHIFT = 4
const GRAVITY = 6
const SWING_DAMP = 1.5
const PUSH = 3
const DRAG = 9
// The flat curtain on an upright screen is narrow: smaller pieces leave the star visible.
const NARROW_SIZE = .62
const GOLDEN = .61803399
const COLORS = { red:[.72,.006,.012], gold:[1,.56,.12], green:[.005,.27,.05], blue:[.008,.045,.6], violet:[.2,.012,.42], silver:[.82,.88,.95] }

type Kind = { mesh: MeshName; finish: number; color: number[]; size: number }
const KINDS: Kind[] = [
  {mesh:'ball',finish:FINISH.glass,color:COLORS.red,size:.07},
  {mesh:'finial',finish:FINISH.glass,color:COLORS.gold,size:.056},
  {mesh:'ball',finish:FINISH.painted,color:COLORS.blue,size:.068},
  {mesh:'bell',finish:FINISH.gold,color:COLORS.gold,size:.058},
  {mesh:'ball',finish:FINISH.stripes,color:COLORS.red,size:.064},
  {mesh:'flake',finish:FINISH.crystal,color:COLORS.silver,size:.066},
  {mesh:'ball',finish:FINISH.glass,color:COLORS.green,size:.066},
  {mesh:'cane',finish:FINISH.cane,color:COLORS.red,size:.082},
  {mesh:'ball',finish:FINISH.glitter,color:COLORS.gold,size:.06},
  {mesh:'finial',finish:FINISH.painted,color:COLORS.red,size:.054},
  {mesh:'ball',finish:FINISH.satin,color:COLORS.violet,size:.064},
  {mesh:'star',finish:FINISH.glass,color:COLORS.red,size:.064},
  {mesh:'ball',finish:FINISH.painted,color:COLORS.red,size:.074}
]

// Small pieces near the tip. They sit all around it, so one or two face the room while the tree turns.
const TIP: { kind: Kind; u: number; s: number }[] = [
  {kind:{mesh:'ball',finish:FINISH.glass,color:COLORS.red,size:.044},u:-.05,s:.1},
  {kind:{mesh:'ball',finish:FINISH.glitter,color:COLORS.gold,size:.038},u:.13,s:.055},
  {kind:{mesh:'ball',finish:FINISH.painted,color:COLORS.blue,size:.044},u:.3,s:.105},
  {kind:{mesh:'ball',finish:FINISH.glass,color:COLORS.green,size:.04},u:.48,s:.06},
  {kind:{mesh:'ball',finish:FINISH.satin,color:COLORS.violet,size:.042},u:-.24,s:.06}
]

type Ornament = { kind: Kind; slot: number; u: number; s: number; size: number; yaw: number; seed: number
  x: number; y: number; z: number; vx: number; vy: number; vz: number }

// Decorations hang from the strands on a short wire and swing like pendulums.
export class Ornaments {
  readonly batches = new Map<MeshName, Float32Array>()
  private items: Ornament[] = []
  private point = new Float32Array(4)
  private placed = false

  constructor() {
    const used = new Map<MeshName, number>()
    const add = (kind: Kind, u: number, s: number, size: number) => {
      const slot = used.get(kind.mesh) ?? 0
      const i = this.items.length
      used.set(kind.mesh,slot+1)
      this.items.push({kind,slot,u,s,size,yaw:(random(i+3)-.5)*1.2,seed:random(i+5),x:0,y:0,z:0,vx:0,vy:0,vz:0})
    }
    for (let i=0; i<COUNT; i++) {
      // Neighbours on the wall are 8, 13, 21 or 34 apart in this order. The shift keeps them from matching.
      const kind = KINDS[(i+Math.floor(i/KINDS.length)*KIND_SHIFT)%KINDS.length]
      add(kind,(i*GOLDEN)%1-.5,mix(.2,.93,Math.pow((i+.5)/COUNT,.62)),kind.size*(.85+.35*random(i+9)))
    }
    for (const {kind,u,s} of TIP) add(kind,u,s,kind.size)
    for (const [name,count] of used) this.batches.set(name,new Float32Array(count*INSTANCE_FLOATS))
  }

  reset() {
    this.placed = false
  }

  update(dt: number, clock: number, game: Game, strands: Strands, field: Field, view: View) {
    const {point} = this
    const fit = mix(Math.min(1,Math.max(NARROW_SIZE,view.aspect)),1,game.roll)
    for (const item of this.items) {
      const {u} = item, size = item.size*fit
      strands.sample(u,item.s,game.roll,point)
      const angle = 2*Math.PI*u*game.roll+game.spin
      const cone = smooth(game.roll*1.5)
      // Keep clear of the strands, and of the wider cone below the hook.
      const wire = size*(HANG+.35)
      const out = size*mix(.9,.8,cone)+wire*.3*cone+.012
      const hx = point[0]+Math.sin(angle)*out, hy = point[1], hz = point[2]+Math.cos(angle)*out
      if (!this.placed) { item.x = hx; item.y = hy-wire; item.z = hz; item.vx = item.vy = item.vz = 0 }
      const front = hz>-CONE_R*.8 ? 1 : 0
      field.read(item.x,item.y,item.z,view)
      const m = field.level*front
      const ax = (-field.gx*PUSH+field.fx*DRAG)*m+Math.sin(clock*.8+item.seed*40)*.12
      const ay = -GRAVITY+field.fy*DRAG*.4*m
      const az = Math.sin(clock*.6+item.seed*70)*.1
      const calm = Math.exp(-SWING_DAMP*dt)
      item.vx = (item.vx+ax*dt)*calm
      item.vy = (item.vy+ay*dt)*calm
      item.vz = (item.vz+az*dt)*calm
      let x = item.x+item.vx*dt, y = item.y+item.vy*dt, z = item.z+item.vz*dt
      const dx = x-hx, dy = y-hy, dz = z-hz
      const length = Math.hypot(dx,dy,dz) || 1
      const nx = dx/length, ny = dy/length, nz = dz/length
      x = hx+nx*wire; y = hy+ny*wire; z = hz+nz*wire
      if (dt>0) { item.vx = (x-item.x)/dt; item.vy = (y-item.y)/dt; item.vz = (z-item.z)/dt }
      item.x = x; item.y = y; item.z = z
      const twist = angle+item.yaw+Math.sin(clock*.5+item.seed*30)*.35
      this.write(item,size,-nx,-ny,-nz,twist)
    }
    this.placed = true
  }

  // Rotation: turn around y, then lean so local up points along the wire.
  private write({kind,slot,x,y,z}: Ornament, size: number, ux: number, uy: number, uz: number, twist: number) {
    const data = this.batches.get(kind.mesh)!
    const o = slot*INSTANCE_FLOATS
    const w = 1+uy, l = Math.hypot(uz,ux,w) || 1
    const ax = uz/l, az = -ux/l, aw = w/l
    const s = Math.sin(twist/2), c = Math.cos(twist/2)
    data[o] = x; data[o+1] = y; data[o+2] = z; data[o+3] = size
    data[o+4] = ax*c-az*s
    data[o+5] = aw*s
    data[o+6] = az*c+ax*s
    data[o+7] = aw*c
    data.set(kind.color,o+8)
    data[o+11] = kind.finish
  }
}
