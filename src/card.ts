import { Gpu, type Pass, type Target } from './gpu'
import { APEX_Y, BASE_Y, CONE_R, STAR_R, frameView, type View } from './scene'
import { Field, type Touch } from './field'
import { Game } from './game'
import { NODES, Strands } from './strands'
import { INSTANCE_FLOATS, FINISH, Ornaments } from './ornaments'
import { MESHES, VERTEX_FLOATS, type MeshName } from './meshes'
import { SPARK_FLOATS, Sparks } from './sparks'
import { engrave } from './letters'
import * as code from './shaders'

const SAMPLES = 4
const BEAD_SIZE = .0088
const SNOW = 420
const GLOW_LEVELS = 6
const GLOW_SPREAD = .62
const ROOM_WIDTH = 1024
const STAR_FINALE_SCALE = 1.2
// The greeting: share of the free space it may fill, its widest share of the screen, and when each line is written.
const LINES = [
  {text:'2027',above:true,fill:.94,wide:.74,start:0,time:1.8},
  {text:'Happy New Year',above:false,fill:.94,wide:1,start:1.4,time:3}
]
const FLOATS = Float32Array.BYTES_PER_ELEMENT

type Program = { use: () => void; at: (name: string) => WebGLUniformLocation | null }
type Model = { vao: WebGLVertexArrayObject; instances: WebGLBuffer; count: number; data: Float32Array }
type Line = typeof LINES[number] & { texture: WebGLTexture; shape: number }
type Slate = { framebuffer: WebGLFramebuffer; buffers: WebGLRenderbuffer[] }

export class Card extends Gpu {
  readonly game = new Game()
  readonly strands = new Strands()
  isWriting = false
  private ornaments = new Ornaments()
  private sparks = new Sparks()
  private field = new Field()
  private sceneView: View = frameView(16/9,0)

  private shrink!: Pass
  private grow!: Pass
  private shafts!: Pass
  private compose!: Pass
  private bead!: Program
  private mesh!: Program
  private ribbon!: Program
  private pearl!: Program
  private sky!: Program
  private ground!: Program
  private spark!: Program
  private snow!: Program
  private glint!: Program
  private script!: Program
  private lines: Line[] = []
  private models: Model[] = []
  private empty!: WebGLVertexArrayObject
  private sparkVao!: WebGLVertexArrayObject
  private sparkBuffer!: WebGLBuffer
  private starData = new Float32Array(INSTANCE_FLOATS)

  private room!: WebGLTexture
  private simulation: WebGLTexture | null = null
  private slates: Slate[] = []
  private canvasSlate!: Slate
  private mirrorSlate!: Slate
  private mirrored!: Target
  private resolved!: Target
  private downs: Target[] = []
  private ups: Target[] = []
  private rays!: Target
  private pixels: [number, number] = [1,1]
  private samples = 1
  private aspect = 0


  constructor(canvas: HTMLCanvasElement) {
    super(canvas)
    const gl = this.gl
    this.shrink = this.pass(code.shrink)
    this.grow = this.pass(code.grow)
    this.shafts = this.pass(code.shafts)
    this.compose = this.pass(code.compose)
    this.bead = this.program(code.beadVertex,code.beadFragment)
    this.mesh = this.program(code.meshVertex,code.meshFragment)
    this.ribbon = this.program(code.ribbonVertex,code.ribbonFragment)
    this.pearl = this.program(code.pearlVertex,code.pearlFragment)
    this.sky = this.program(code.skyVertex,code.skyFragment)
    this.ground = this.program(code.floorVertex,code.floorFragment)
    this.spark = this.program(code.sparkVertex,code.sparkFragment)
    this.snow = this.program(code.snowVertex,code.snowFragment)
    this.glint = this.program(code.glintVertex,code.sparkFragment)
    this.script = this.program(code.lettersVertex,code.lettersFragment)
    gl.uniform1i(this.script.at('letters'),3)
    this.empty = gl.createVertexArray()!
    for (const [name,data] of this.ornaments.batches) this.models.push(this.model(name,data))
    this.models.push(this.model('star',this.starData))
    this.sparkVao = gl.createVertexArray()!
    this.sparkBuffer = gl.createBuffer()!
    gl.bindVertexArray(this.sparkVao)
    gl.bindBuffer(gl.ARRAY_BUFFER,this.sparkBuffer)
    gl.bufferData(gl.ARRAY_BUFFER,this.sparks.data.byteLength,gl.DYNAMIC_DRAW)
    this.attributes([4,4],0,SPARK_FLOATS,1)
    gl.bindVertexArray(null)
    gl.bindBuffer(gl.ARRAY_BUFFER,null)
    this.bakeRoom()
    const supported: Int32Array = gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)
    this.samples = Math.min(SAMPLES,supported[0] ?? 0)
  }

  private program(vertex: string, fragment: string): Program {
    const gl = this.gl
    const handle = this.link(vertex,fragment)
    const places = new Map<string, WebGLUniformLocation | null>()
    const at = (name: string) => {
      if (!places.has(name)) places.set(name,gl.getUniformLocation(handle,name))
      return places.get(name)!
    }
    for (const [unit,name] of ['sim','room','live','mirrorImage'].entries()) gl.uniform1i(at(name),unit)
    return {at,use:() => gl.useProgram(handle)}
  }

  private attributes(sizes: number[], first: number, stride: number, divisor: number) {
    const gl = this.gl
    let offset = 0
    sizes.forEach((size,i) => {
      gl.enableVertexAttribArray(first+i)
      gl.vertexAttribPointer(first+i,size,gl.FLOAT,false,stride*FLOATS,offset*FLOATS)
      gl.vertexAttribDivisor(first+i,divisor)
      offset += size
    })
  }

  private model(name: MeshName, data: Float32Array): Model {
    const gl = this.gl
    const vao = gl.createVertexArray()!
    const vertices = gl.createBuffer()!, instances = gl.createBuffer()!
    const mesh = new Float32Array(MESHES[name].data)
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER,vertices)
    gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW)
    this.attributes([3,3,2],0,VERTEX_FLOATS,0)
    gl.bindBuffer(gl.ARRAY_BUFFER,instances)
    gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW)
    this.attributes([4,4,4],3,INSTANCE_FLOATS,1)
    gl.bindVertexArray(null)
    gl.bindBuffer(gl.ARRAY_BUFFER,null)
    return {vao,instances,count:mesh.length/VERTEX_FLOATS,data}
  }

  // The room never changes, so it survives every resize.
  private bakeRoom() {
    const gl = this.gl
    const target = this.target(ROOM_WIDTH,ROOM_WIDTH/2,gl.RGBA16F,true)
    this.pass(code.room)(target,[])
    this.room = target.texture
    gl.bindTexture(gl.TEXTURE_2D,this.room)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT)
    gl.generateMipmap(gl.TEXTURE_2D)
    this.keepTargets()
  }

  // Call once the font is ready.
  engrave() {
    const gl = this.gl
    this.lines = LINES.map(line => {
      const {width,height,data} = engrave(line.text)
      const {texture} = this.target(width,height,gl.RGBA16F,true)
      gl.bindTexture(gl.TEXTURE_2D,texture)
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,width,height,gl.RGBA,gl.FLOAT,data)
      gl.generateMipmap(gl.TEXTURE_2D)
      return {...line,texture,shape:width/height}
    })
    this.keepTargets()
  }

  // Centre and half size of a line on the screen (-1 to 1): between the star, or the tree, and the screen edge.
  private place({above,fill,wide,shape}: Line) {
    const {half,cy,aspect,dist} = this.sceneView
    const tree = above ? (APEX_Y+STAR_R*2.2-cy)/half*dist/(dist+CONE_R) : (cy-BASE_Y+.06)/half
    const room = (1-tree)/2
    const height = Math.min(room*fill,wide*aspect/shape)
    return {y:(tree+room)*(above ? 1 : -1),height,width:height*shape/aspect}
  }

  private greet(clock: number) {
    const gl = this.gl
    const {greeting,ink} = this.game
    if (!greeting || !ink) return
    gl.disable(gl.DEPTH_TEST)
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    this.begin(this.script,clock,0)
    gl.uniform1f(this.script.at('ink'),ink)
    gl.activeTexture(gl.TEXTURE3)
    for (const line of this.lines) {
      const {y,width,height} = this.place(line)
      gl.bindTexture(gl.TEXTURE_2D,line.texture)
      gl.uniform4f(this.script.at('frame'),0,y,width,height)
      gl.uniform1f(this.script.at('written'),(greeting-line.start)/line.time*1.2)
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
    }
    gl.enable(gl.DEPTH_TEST)
    gl.blendFunc(gl.ONE,gl.ONE)
  }

  // Place on the screen from left (-1) to right (1).
  side = (x: number) => Math.max(-1,Math.min(1,x/(this.sceneView.aspect*this.sceneView.half)))

  private writeDust(dt: number) {
    this.isWriting = false
    const {half,aspect,cy} = this.sceneView
    for (const line of this.lines) {
      const t = (this.game.greeting-line.start)/line.time*1.2
      if (t<=0 || t>=1 || !this.game.greeting) continue
      this.isWriting = true
      const {y,width} = this.place(line)
      this.sparks.write({x:(t*2-1)*width*aspect*half,y:y*half+cy,z:0,vx:0,vy:0},dt)
    }
  }

  // Off-screen surface with depth. Without a color texture it is multisampled and resolved later.
  private slate(width: number, height: number, color?: Target): Slate {
    const gl = this.gl
    const buffers: WebGLRenderbuffer[] = []
    const framebuffer = color?.framebuffer ?? gl.createFramebuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer)
    const attach = (format: number, point: number) => {
      const buffer = gl.createRenderbuffer()!
      buffers.push(buffer)
      gl.bindRenderbuffer(gl.RENDERBUFFER,buffer)
      if (color) gl.renderbufferStorage(gl.RENDERBUFFER,format,width,height)
      else gl.renderbufferStorageMultisample(gl.RENDERBUFFER,this.samples,format,width,height)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,point,gl.RENDERBUFFER,buffer)
    }
    if (!color) attach(gl.RGBA16F,gl.COLOR_ATTACHMENT0)
    attach(gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT)
    gl.bindRenderbuffer(gl.RENDERBUFFER,null)
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)
      throw new Error('GPU render target unavailable. Check graphics acceleration.')
    const slate = {framebuffer,buffers}
    this.slates.push(slate)
    return slate
  }

  protected releaseTargets() {
    const gl = this.gl
    for (const {framebuffer,buffers} of this.slates) {
      gl.deleteFramebuffer(framebuffer)
      for (const buffer of buffers) gl.deleteRenderbuffer(buffer)
    }
    this.slates = []
    if (this.simulation) gl.deleteTexture(this.simulation)
    this.simulation = null
    super.releaseTargets()
  }

  // aspect comes from the page: a quality change must not move the strands.
  resize(width: number, height: number, aspect: number) {
    const gl = this.gl
    this.releaseTargets()
    this.canvas.width = width
    this.canvas.height = height
    this.sceneView = frameView(aspect,this.game.zoom)
    this.pixels = [width,height]
    if (aspect!==this.aspect) {
      this.aspect = aspect
      this.strands.resize(aspect,this.game)
      this.ornaments.reset()
      this.field.resize(aspect)
    }
    this.simulation = gl.createTexture()!
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D,this.simulation)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,NODES,this.strands.count)

    const half = (n: number, level: number) => Math.max(1,Math.round(n/2**level))
    this.canvasSlate = this.slate(width,height)
    this.resolved = this.target(width,height,gl.RGBA16F)
    this.mirrored = this.target(half(width,1),half(height,1),gl.RGBA16F,true)
    this.mirrorSlate = this.slate(half(width,1),half(height,1),this.mirrored)
    this.downs = Array.from({length:GLOW_LEVELS},(_,i) => this.target(half(width,i+1),half(height,i+1),gl.RGBA16F))
    this.ups = Array.from({length:GLOW_LEVELS-1},(_,i) => this.target(half(width,i+1),half(height,i+1),gl.RGBA16F))
    this.rays = this.target(half(width,2),half(height,2),gl.RGBA16F)
  }

  private upload(clock: number) {
    const gl = this.gl
    const {star,crown} = this.game
    const size = STAR_R*(1+(STAR_FINALE_SCALE-1)*crown)
    // Tumble around the view axis with a slight sway that shows its depth.
    const roll = -star.turn/2, sway = Math.sin(clock*.8)*.22
    this.starData.set([star.x,star.y,star.z,size,Math.sin(sway)*Math.sin(roll),Math.sin(sway)*Math.cos(roll),Math.cos(sway)*Math.sin(roll),Math.cos(sway)*Math.cos(roll),1,.6,.16,FINISH.star])
    for (const {instances,data} of this.models) {
      gl.bindBuffer(gl.ARRAY_BUFFER,instances)
      gl.bufferSubData(gl.ARRAY_BUFFER,0,data)
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,this.sparkBuffer)
    gl.bufferSubData(gl.ARRAY_BUFFER,0,this.sparks.data)
    gl.bindBuffer(gl.ARRAY_BUFFER,null)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D,this.simulation)
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,NODES,this.strands.count,gl.RGBA,gl.FLOAT,this.strands.data)
  }

  private begin(program: Program, clock: number, mirror: number) {
    const gl = this.gl
    const {game,sceneView:view} = this
    program.use()
    gl.uniform3f(program.at('eye'),0,view.cy,view.dist)
    gl.uniform1f(program.at('aspect'),view.aspect)
    gl.uniform1f(program.at('mirror'),mirror)
    gl.uniform1f(program.at('clock'),clock%3600)
    gl.uniform1f(program.at('lit'),game.lit)
    gl.uniform1f(program.at('roll'),game.roll)
    gl.uniform1f(program.at('spin'),game.spin)
    gl.uniform4f(program.at('star'),game.star.x,game.star.y,game.star.z,game.star.glow)
    // Half a pixel, per unit of distance.
    gl.uniform1f(program.at('pixelSize'),view.half/(view.dist*this.pixels[1]))
  }

  private solids(clock: number, mirror: number) {
    const gl = this.gl
    this.begin(this.mesh,clock,mirror)
    for (const {vao,count,data} of this.models) {
      gl.bindVertexArray(vao)
      gl.drawArraysInstanced(gl.TRIANGLES,0,count,data.length/INSTANCE_FLOATS)
    }
    gl.bindVertexArray(this.empty)
    if (this.game.lit>0) {
      this.begin(this.ribbon,clock,mirror)
      gl.drawArrays(gl.TRIANGLES,0,code.RINGS*code.RING_STEPS*code.RIBBON_ACROSS*6)
      this.begin(this.pearl,clock,mirror)
      gl.drawArrays(gl.TRIANGLES,0,code.PEARL_ROWS*code.PEARLS*6)
    }
    this.begin(this.bead,clock,mirror)
    gl.uniform1f(this.bead.at('beadSize'),BEAD_SIZE)
    gl.drawArrays(gl.TRIANGLES,0,this.strands.count*code.BEADS*6)
  }

  private dust(clock: number, mirror: number) {
    const gl = this.gl
    this.begin(this.spark,clock,mirror)
    gl.bindVertexArray(this.sparkVao)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.sparks.count)
  }

  private draw(clock: number) {
    const gl = this.gl
    const [width,height] = this.pixels
    for (const [unit,texture] of [this.simulation,this.room,this.ups[0].texture].entries()) {
      gl.activeTexture(gl.TEXTURE0+unit)
      gl.bindTexture(gl.TEXTURE_2D,texture)
    }
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    gl.clearColor(0,0,0,1)

    gl.bindFramebuffer(gl.FRAMEBUFFER,this.mirrorSlate.framebuffer)
    gl.viewport(0,0,this.mirrored.width,this.mirrored.height)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    this.solids(clock,1)
    gl.enable(gl.BLEND)
    gl.depthMask(false)
    gl.blendFunc(gl.ONE,gl.ONE)
    this.dust(clock,1)
    gl.disable(gl.BLEND)
    gl.activeTexture(gl.TEXTURE3)
    gl.bindTexture(gl.TEXTURE_2D,this.mirrored.texture)
    gl.generateMipmap(gl.TEXTURE_2D)

    gl.bindFramebuffer(gl.FRAMEBUFFER,this.canvasSlate.framebuffer)
    gl.viewport(0,0,width,height)
    gl.depthMask(true)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.depthMask(false)
    gl.disable(gl.DEPTH_TEST)
    gl.bindVertexArray(this.empty)
    this.begin(this.sky,clock,0)
    gl.drawArrays(gl.TRIANGLES,0,3)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
    this.begin(this.ground,clock,0)
    gl.uniform2f(this.ground.at('pixels'),1/width,1/height)
    gl.drawArrays(gl.TRIANGLES,0,6)
    gl.disable(gl.BLEND)
    gl.enable(gl.DEPTH_TEST)
    gl.depthMask(true)
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
    this.solids(clock,0)
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE)
    gl.depthMask(false)
    gl.bindVertexArray(this.empty)
    this.greet(clock)
    this.begin(this.snow,clock,0)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,SNOW)
    this.begin(this.glint,clock,0)
    gl.uniform1f(this.glint.at('beadSize'),BEAD_SIZE)
    gl.drawArrays(gl.TRIANGLES,0,this.strands.count*code.GLINTS_PER_STRAND*6)
    this.dust(clock,0)

    // The post passes expect default state.
    gl.disable(gl.BLEND)
    gl.disable(gl.DEPTH_TEST)
    gl.depthMask(true)
    gl.clearColor(0,0,0,0)
    gl.bindVertexArray(null)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.canvasSlate.framebuffer)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.resolved.framebuffer)
    gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT,gl.NEAREST)
  }

  private finish() {
    const {downs,ups,game,sceneView:view} = this
    downs.forEach((to,i) => this.shrink(to,[i ? downs[i-1].texture : this.resolved.texture],{first:Number(i===0)}))
    for (let i=ups.length-1; i>=0; i--)
      this.grow(ups[i],[downs[i].texture,(ups[i+1] ?? downs[i+1]).texture],{spread:GLOW_SPREAD})
    const k = view.dist/(view.dist-game.star.z)/view.half
    this.shafts(this.rays,[ups[0].texture],{
      starX:game.star.x*k/view.aspect*.5+.5, starY:(game.star.y-view.cy)*k*.5+.5, starGlow:game.star.glow*(.35+.75*game.crown)
    })
    this.compose(null,[this.resolved.texture,ups[0].texture,this.rays.texture])
  }

  render(clock: number, dt: number, touch: Touch) {
    const {game,field} = this
    field.update(dt,this.sceneView,touch)
    game.update(dt,field,this.sceneView)
    const view = this.sceneView = frameView(this.sceneView.aspect,game.zoom)
    this.strands.update(dt,clock,game,field,view)
    this.ornaments.update(dt,clock,game,this.strands,field,view)
    this.writeDust(dt)
    this.sparks.update(dt,game)
    this.upload(clock)
    this.draw(clock)
    this.finish()
  }
}
