type Vec = [number, number, number]

// Interleaved triangles: position 3, normal 3, part, along. Part picks the material in the shader.
export const VERTEX_FLOATS = 8
export const PART = { body:0, gold:1, velvet:2 } as const

const TAU = 2*Math.PI
const STEM_TOP = 1.32

function normalize([x,y,z]: Vec): Vec {
  const l = Math.hypot(x,y,z) || 1
  return [x/l,y/l,z/l]
}
const cross = (a: Vec, b: Vec): Vec => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]

class Mesh {
  readonly data: number[] = []

  private grid(rows: number, columns: number, part: number, at: (r: number, c: number) => {p: Vec; n: Vec; along: number}) {
    const put = (r: number, c: number) => {
      const {p,n,along} = at(r,c)
      this.data.push(...p,...n,part,along)
    }
    for (let r=0; r<rows; r++) for (let c=0; c<columns; c++) {
      put(r,c); put(r+1,c); put(r+1,c+1)
      put(r,c); put(r+1,c+1); put(r,c+1)
    }
  }

  // Turns a radius and height profile around y. detail points per segment, rounded with a Catmull-Rom curve.
  lathe(profile: [number, number][], part: number, {sides = 40, detail = 5, ridges = 0, depth = 0, offset = [0,0,0] as Vec} = {}) {
    const last = profile.length-1
    const curve = (t: number): [number, number] => {
      const i = Math.min(last-1,Math.floor(t)), f = t-i
      const point = (k: number) => profile[Math.min(last,Math.max(0,k))]
      const blend = (a: number) => {
        const [p,q,r,s] = [point(i-1)[a],point(i)[a],point(i+1)[a],point(i+2)[a]]
        return .5*(2*q+(r-p)*f+(2*p-5*q+4*r-s)*f*f+(3*q-p-3*r+s)*f*f*f)
      }
      return [Math.max(0,blend(0)),blend(1)]
    }
    const rows = last*detail
    const place = (r: number, c: number): Vec => {
      const [radius,y] = curve(Math.min(last,Math.max(0,r/detail)))
      const angle = c/sides*TAU
      const bulge = radius*(1+depth*Math.cos(angle*ridges))
      return [bulge*Math.sin(angle)+offset[0],y+offset[1],bulge*Math.cos(angle)+offset[2]]
    }
    this.grid(rows,sides,part,(r,c) => {
      const p = place(r,c)
      const angle = c/sides*TAU
      const a = curve(Math.max(0,(r-.3)/detail)), b = curve(Math.min(last,(r+.3)/detail))
      const dr = b[0]-a[0], dy = b[1]-a[1]
      const lean = ridges ? depth*ridges*Math.sin(angle*ridges) : 0
      const tangent: Vec = [Math.cos(angle),0,-Math.sin(angle)]
      const n = normalize([-dy*Math.sin(angle)-dy*lean*tangent[0],dr,-dy*Math.cos(angle)-dy*lean*tangent[2]])
      return {p,n,along:p[1]}
    })
    return this
  }

  // Sweeps an ellipse along a path in the xy plane. flat is the half width along z.
  tube(path: (t: number) => Vec, segments: number, thick: number, flat: number, part: number, {sides = 12, taper = 0, closed = false, width = (_: number): number => 1} = {}) {
    const step = 1/segments
    const frame = (t: number) => {
      const wrap = (v: number) => closed ? (v+1)%1 : Math.min(1,Math.max(0,v))
      const a = path(wrap(t-step*.5)), b = path(wrap(t+step*.5))
      const along = normalize([b[0]-a[0],b[1]-a[1],b[2]-a[2]])
      return cross([0,0,1],along)
    }
    this.grid(segments,sides,part,(r,c) => {
      const t = r*step
      const center = path(t), side = frame(t)
      const angle = c/sides*TAU
      const slim = Math.sqrt(Math.max(.0001,1-taper*Math.pow(Math.abs(2*t-1),6)))*width(t)
      const u = Math.cos(angle), v = Math.sin(angle)
      const p: Vec = [center[0]+side[0]*u*thick*slim,center[1]+side[1]*u*thick*slim,center[2]+v*flat*slim]
      return {p,n:normalize([side[0]*u/thick,side[1]*u/thick,v/flat]),along:t}
    })
    return this
  }

  // Ridged metal cap and wire loop that every hanging piece shares.
  cap(y: number, radius = .17) {
    this.lathe([[radius*1.12,y-.03],[radius*1.12,y+.02],[radius,y+.04],[radius*.95,y+.17],[radius*.7,y+.2],[0,y+.2]],PART.gold,{sides:48,detail:3,ridges:12,depth:.05})
    this.tube(t => [Math.sin(t*TAU)*.09,y+.28+Math.cos(t*TAU)*.1,0],20,.018,.018,PART.gold,{sides:6,closed:true})
    return this
  }

  bow(y: number, z: number, size: number) {
    for (const side of [-1,1]) {
      // Puffed loops, pinched at the knot, and two flat tails.
      this.tube(t => [side*size*t*.92,y+size*.24*Math.sin(t*2.2),z+size*.05*Math.sin(t*3)],20,size*.31,size*.15,PART.velvet,
        {sides:16,width:t => .22+.78*Math.pow(Math.sin(Math.min(1,.06+t*.94)*Math.PI),.6)-.2*t})
      this.tube(t => [side*size*(.06+.5*t+.08*Math.sin(t*5)),y-size*(.95*t),z+size*.03*Math.sin(t*6)],16,size*.12,size*.03,PART.velvet,{sides:10,width:t => .6+.5*t})
    }
    this.lathe([[0,.17],[.12,.12],[.17,0],[.12,-.12],[0,-.17]].map(([r,h]) => [r*size,h*size]),PART.velvet,{sides:14,detail:3,offset:[0,y,z]})
    return this
  }

  facet(a: Vec, b: Vec, c: Vec, outward: Vec, part: number) {
    let n = normalize(cross([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[c[0]-a[0],c[1]-a[1],c[2]-a[2]]))
    if (n[0]*outward[0]+n[1]*outward[1]+n[2]*outward[2]<0) n = [-n[0],-n[1],-n[2]]
    for (const p of [a,b,c]) this.data.push(...p,...n,part,Math.hypot(p[0],p[1]))
  }

  // Five-pointed star: each point has a raised ridge, and a bevelled rim catches the light.
  star(inner: number, depth: number) {
    const rim = .055
    const corner = (i: number, scale: number, z: number): Vec => {
      const r = (i%2 ? inner : 1)*scale, a = i/10*TAU
      return [Math.sin(a)*r,Math.cos(a)*r,z]
    }
    for (const face of [1,-1]) for (let i=0; i<10; i++) {
      const a = corner(i,.9,face*rim), b = corner(i+1,.9,face*rim)
      const edgeA = corner(i,1,0), edgeB = corner(i+1,1,0)
      const out: Vec = [0,0,face]
      this.facet([0,0,face*depth],a,b,out,PART.body)
      const rimOut: Vec = [a[0]+b[0],a[1]+b[1],face*.4]
      this.facet(a,edgeA,edgeB,rimOut,PART.gold)
      this.facet(a,edgeB,b,rimOut,PART.gold)
    }
    return this
  }

  snowflake() {
    const thick = .055, flat = .075
    for (let arm=0; arm<6; arm++) {
      const a = arm/6*TAU
      const along = (r: number, side: number): Vec => [Math.sin(a)*r+Math.cos(a)*side,Math.cos(a)*r-Math.sin(a)*side,0]
      const rod = (from: Vec, to: Vec, size: number) =>
        this.tube(t => [from[0]+(to[0]-from[0])*t,from[1]+(to[1]-from[1])*t,0],6,thick*size,flat*size,PART.body,{sides:4,taper:1})
      rod([0,0,0],along(1,0),1)
      for (const side of [-1,1]) {
        rod(along(.42,0),along(.68,side*.27),.8)
        rod(along(.68,0),along(.88,side*.2),.7)
        rod(along(.2,0),along(.32,side*.16),.7)
      }
    }
    return this
  }
}

const round = (steps: number): [number, number][] =>
  Array.from({length:steps+1},(_,i) => [Math.sin(i/steps*Math.PI),Math.cos(i/steps*Math.PI)])

// Every hanging mesh is about one unit in radius, with its wire loop near STEM_TOP.
export const MESHES = {
  ball: new Mesh().lathe(round(12),PART.body,{sides:48,detail:2}).cap(.98),
  finial: new Mesh().lathe([[0,.98],[.2,.94],[.34,.8],[.26,.66],[.5,.52],[.78,.24],[.8,-.05],[.6,-.36],[.32,-.6],[.2,-.78],[.24,-.88],[.12,-1.02],[.05,-1.4],[0,-1.75]],
    PART.body,{sides:48,detail:4,ridges:12,depth:.018}).cap(.96,.14),
  bell: new Mesh().lathe([[0,.92],[.2,.9],[.42,.74],[.52,.42],[.58,.05],[.72,-.35],[.96,-.62],[1.02,-.7],[.98,-.76],[.88,-.7],[.66,-.36],[.5,.05],[.4,.5],[0,.7]],PART.gold,{sides:48,detail:4})
    .lathe([[0,.2],[.14,.14],[.2,0],[.14,-.14],[0,-.2]],PART.gold,{sides:18,detail:3,offset:[0,-.78,0]}).bow(.98,.3,.8).cap(.9,.1),
  cane: new Mesh().tube(t => {
    const straight = .62, r = .36
    if (t<straight) return [r,-1.15+t/straight*1.75,0]
    const a = (t-straight)/(1-straight)*Math.PI*1.08
    return [r*Math.cos(a),.6+r*Math.sin(a)*1.1,0]
  },56,.17,.17,PART.body,{sides:16,taper:1}).bow(.1,.24,.62),
  star: new Mesh().star(.46,.3),
  flake: new Mesh().snowflake().cap(1,.08)
}
export type MeshName = keyof typeof MESHES
export const HANG = STEM_TOP
