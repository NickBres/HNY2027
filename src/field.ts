import { clamp01, smooth, type View } from './scene'

const HEIGHT = 48
// Finger size as a share of the screen height, and seconds until a still finger stops counting as motion.
const RADIUS = .055
const FADE = 1
const FLOW_FLOOR = 4
const MAX_FLOW = 4

// Finger or mouse, 0 to 1 from the top left. The last position makes a fast swipe leave no gaps.
export type Touch = { x: number; y: number; lastX: number; lastY: number; age: number }

// Motion mask of the finger, in screen space: level, its slope and the speed of its moving front, in world units at z=0.
export class Field {
  width = 1
  height = 1
  level = 0
  gx = 0
  gy = 0
  fx = 0
  fy = 0
  private cells = new Float32Array(5)
  private previous = new Float32Array(1)
  private mask = new Float32Array(1)

  resize(aspect: number) {
    const height = this.height = HEIGHT
    const width = this.width = Math.max(8,Math.round(HEIGHT*aspect))
    this.mask = new Float32Array(width*height)
    this.cells = new Float32Array(width*height*5)
    this.previous = new Float32Array(width*height)
  }

  // Distance to the swept path, with one soft cell on each side of the edge.
  private paint({x,y,lastX,lastY,age}: Touch) {
    const {width:w,height:h,mask} = this
    const level = clamp01(1-age/FADE)
    const fromX = lastX*w, fromY = (1-lastY)*h
    const wayX = x*w-fromX, wayY = (1-y)*h-fromY
    const long = Math.max(wayX*wayX+wayY*wayY,1e-4)
    for (let row=0; row<h; row++) for (let column=0; column<w; column++) {
      const dx = column+.5-fromX, dy = row+.5-fromY
      const t = clamp01((dx*wayX+dy*wayY)/long)
      mask[row*w+column] = level*smooth((RADIUS*h+1-Math.hypot(dx-wayX*t,dy-wayY*t))/2)
    }
  }

  update(frame: number, view: View, touch: Touch) {
    this.paint(touch)
    const {width:w,height:h,cells,previous,mask} = this
    const dt = Math.max(.008,frame)
    const slope = h/(4*view.half)
    const at = (x: number, y: number) => mask[Math.min(h-1,Math.max(0,y))*w+Math.min(w-1,Math.max(0,x))]
    for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
      const i = y*w+x, o = i*5
      const m = at(x,y)
      const gx = (at(x+1,y)-at(x-1,y))*slope
      const gy = (at(x,y+1)-at(x,y-1))*slope
      // Only a rising mask shows direction: the fading tail behind a person always falls.
      const rise = Math.max(0,m-previous[i])/dt
      const flow = -rise/(gx*gx+gy*gy+FLOW_FLOOR)
      previous[i] = m
      cells[o] = m
      cells[o+1] = gx
      cells[o+2] = gy
      cells[o+3] = Math.max(-MAX_FLOW,Math.min(MAX_FLOW,gx*flow))
      cells[o+4] = Math.max(-MAX_FLOW,Math.min(MAX_FLOW,gy*flow))
    }
  }

  // Projects a world point to the screen and samples there. Results land in the public fields.
  read(x: number, y: number, z: number, view: View) {
    const k = view.dist/(view.dist-z)/view.half
    const u = clamp01(x*k/view.aspect*.5+.5)*(this.width-1)
    const v = clamp01((y-view.cy)*k*.5+.5)*(this.height-1)
    const x0 = Math.min(this.width-2,Math.floor(u)), y0 = Math.min(this.height-2,Math.floor(v))
    if (x0<0 || y0<0) return
    const a = u-x0, b = v-y0
    const c = this.cells
    const p = (y0*this.width+x0)*5, q = p+this.width*5
    const w00 = (1-a)*(1-b), w10 = a*(1-b), w01 = (1-a)*b, w11 = a*b
    this.level = c[p]*w00+c[p+5]*w10+c[q]*w01+c[q+5]*w11
    this.gx = c[p+1]*w00+c[p+6]*w10+c[q+1]*w01+c[q+6]*w11
    this.gy = c[p+2]*w00+c[p+7]*w10+c[q+2]*w01+c[q+7]*w11
    this.fx = c[p+3]*w00+c[p+8]*w10+c[q+3]*w01+c[q+8]*w11
    this.fy = c[p+4]*w00+c[p+9]*w10+c[q+4]*w01+c[q+9]*w11
  }
}
