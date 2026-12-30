const SIZE = 200
const PAD = 60
// Thickens the hairlines of the script so they survive on a small phone.
const STROKE = 7
const BEVEL = 11
const SMOOTHING = 3
const FAR = 1e4
export const FONT = `${SIZE}px 'Great Vibes', cursive`

export type Letters = { width: number; height: number; data: Float32Array }

// Distance in pixels to the nearest cell where solid is 0 (two-pass chamfer).
function distance(solid: Float32Array, w: number, h: number) {
  const d = solid.map(v => v>0 ? FAR : 0)
  const near = (i: number, x: number, y: number, step: number) => {
    const side = (dx: number, dy: number, cost: number) => {
      const c = x+dx, r = y+dy
      if (c>=0 && c<w && r>=0 && r<h) d[i] = Math.min(d[i],d[r*w+c]+cost)
    }
    side(-step,0,1); side(0,-step,1); side(-step,-step,1.414); side(step,-step,1.414)
  }
  for (let i=0; i<w*h; i++) near(i,i%w,Math.floor(i/w),1)
  for (let i=w*h-1; i>=0; i--) near(i,i%w,Math.floor(i/w),-1)
  return d
}

// Text as chiselled metal. Per pixel: slope x and y (up), coverage, and a soft halo around the letters.
export function engrave(text: string): Letters {
  const canvas = document.createElement('canvas')
  const pen = canvas.getContext('2d',{willReadFrequently:true})!
  pen.font = FONT
  const box = pen.measureText(text)
  const width = canvas.width = Math.ceil(box.actualBoundingBoxLeft+box.actualBoundingBoxRight)+2*PAD
  const height = canvas.height = Math.ceil(box.actualBoundingBoxAscent+box.actualBoundingBoxDescent)+2*PAD
  pen.font = FONT
  pen.lineWidth = STROKE
  pen.lineJoin = 'round'
  const x = PAD+box.actualBoundingBoxLeft, y = PAD+box.actualBoundingBoxAscent
  pen.fillText(text,x,y)
  pen.strokeText(text,x,y)
  const {data:pixels} = pen.getImageData(0,0,width,height)
  const cover = Float32Array.from({length:width*height},(_,i) => pixels[i*4+3]/255)
  const outside = distance(cover.map(v => v>.5 ? 0 : 1),width,height)
  let relief = distance(cover.map(v => v>.5 ? 1 : 0),width,height).map(v => { const t = 1-Math.min(1,v/BEVEL); return Math.sqrt(1-t*t)*BEVEL })
  const at = (x: number, y: number) => relief[Math.min(height-1,Math.max(0,y))*width+Math.min(width-1,Math.max(0,x))]
  for (let n=0; n<SMOOTHING; n++) relief = relief.map((v,i) => {
    const x = i%width, y = Math.floor(i/width)
    return (v*4+at(x-1,y)+at(x+1,y)+at(x,y-1)+at(x,y+1))/8
  })
  const data = new Float32Array(width*height*4)
  for (let i=0; i<width*height; i++) {
    const x = i%width, y = Math.floor(i/width)
    data[i*4] = (at(x-1,y)-at(x+1,y))/2
    data[i*4+1] = (at(x,y+1)-at(x,y-1))/2
    data[i*4+2] = cover[i]
    data[i*4+3] = Math.max(0,1-outside[i]/PAD)
  }
  return {width,height,data}
}
