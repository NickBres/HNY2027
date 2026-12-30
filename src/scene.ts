// World units: at the start the screen is 2 high at z=0, y up, and the camera looks straight along -z.
export const FOCAL = 3.487
export const FLOOR_Y = -.9
export const TOP_Y = 1.25
export const APEX_Y = 1.15
export const BASE_Y = -.74
export const CONE_R = .78
export const STAR_R = .15
// In front of the decorations, so the star is always in sight.
export const STAR_Z = .24
// Camera framing of the finished tree, with room for the greeting above and below.
const TREE_HALF = 1.75
const TREE_CENTER = .24

export type View = { aspect: number; half: number; cy: number; dist: number }

export const mix = (a: number, b: number, t: number) => a+(b-a)*t
export const clamp01 = (x: number) => Math.min(1,Math.max(0,x))
export const smooth = (x: number) => { x = clamp01(x); return x*x*(3-2*x) }

export function frameView(aspect: number, zoom: number): View {
  const half = mix(1,Math.max(TREE_HALF,1/aspect),zoom)
  return {aspect,half,cy:mix(0,TREE_CENTER,zoom),dist:FOCAL*half}
}

// Cone radius at s: 0 is the top of a strand, 1 its bottom. The shaders carry the same formula.
export const coneRadius = (s: number) => CONE_R*(.02+.98*Math.pow(s,1.08))

// Point of the light sheet. u runs across the curtain (-.5 to .5), roll bends it from flat (0) to a closed cone (1).
// The front of the sheet stays near z=0, where the people and the star play.
export function sheetPoint(u: number, s: number, bottom: number, width: number, roll: number, spin: number, out: Float32Array) {
  const radius = coneRadius(s)
  const y = mix(mix(TOP_Y,bottom,s),mix(APEX_Y,BASE_Y,s),smooth(roll*1.3))
  if (roll<.001) {
    out[0] = width*u
    out[1] = y
    out[2] = 0
    return
  }
  const span = mix(width,2*Math.PI*radius,smooth(roll))
  const bend = span/(2*Math.PI*roll)
  const angle = 2*Math.PI*u*roll+spin
  out[0] = bend*Math.sin(angle)
  out[1] = y
  out[2] = bend*(Math.cos(angle)-1)+roll*(radius-CONE_R)
}

export function random(seed: number) {
  const x = Math.sin(seed*127.1+311.7)*43758.5453
  return x-Math.floor(x)
}
