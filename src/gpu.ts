const vertex = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`

const header = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
out vec4 result;
uniform sampler2D a, b, c;
uniform vec2 pixel;
`

export type Target = { texture: WebGLTexture; framebuffer: WebGLFramebuffer; width: number; height: number }
export type Pass = (to: Target | null, sources: WebGLTexture[], params?: Record<string, number>) => void

// WebGL2 basics: render targets and full-screen passes.
export abstract class Gpu {
  protected gl: WebGL2RenderingContext
  private buffers: Target[] = []

  constructor(protected canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'})
    if (!gl) throw new Error('WebGL2 unavailable.')
    // Phones often offer only the half-float extension. The card renders to nothing larger than RGBA16F.
    const full = gl.getExtension('EXT_color_buffer_float'), half = gl.getExtension('EXT_color_buffer_half_float')
    if (!full && !half) throw new Error('Floating-point WebGL2 textures unavailable.')
    this.gl = gl
  }

  protected target(width: number, height: number, format: number, mipmaps = false): Target {
    const gl = this.gl
    const texture = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texStorage2D(gl.TEXTURE_2D,mipmaps ? 1+Math.floor(Math.log2(Math.max(width,height))) : 1,format,width,height)
    const framebuffer = gl.createFramebuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0)
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw new Error('GPU render target unavailable.')
    gl.clear(gl.COLOR_BUFFER_BIT)
    const target = {texture,framebuffer,width,height}
    this.buffers.push(target)
    return target
  }

  protected link(vertexCode: string, fragmentCode: string): WebGLProgram {
    const gl = this.gl
    const program = gl.createProgram()!
    for (const [kind,source] of [[gl.VERTEX_SHADER,vertexCode],[gl.FRAGMENT_SHADER,fragmentCode]] as const) {
      const shader = gl.createShader(kind)!
      gl.shaderSource(shader,source)
      gl.compileShader(shader)
      gl.attachShader(program,shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program,gl.LINK_STATUS))
      throw new Error('Shader failed: '+gl.getProgramInfoLog(program)+gl.getAttachedShaders(program)?.map(s => gl.getShaderInfoLog(s)))
    gl.useProgram(program)
    return program
  }

  protected pass(source: string): Pass {
    const gl = this.gl
    const program = this.link(vertex,header+source)
    const places = new Map<string, WebGLUniformLocation | null>()
    const at = (name: string) => {
      if (!places.has(name)) places.set(name,gl.getUniformLocation(program,name))
      return places.get(name)!
    }
    for (const [i,name] of ['a','b','c'].entries()) gl.uniform1i(at(name),i)
    return (to,sources,params = {}) => {
      const {width,height} = to ?? this.canvas
      gl.bindFramebuffer(gl.FRAMEBUFFER,to?.framebuffer ?? null)
      gl.viewport(0,0,width,height)
      gl.useProgram(program)
      sources.forEach((texture,i) => {
        gl.activeTexture(gl.TEXTURE0+i)
        gl.bindTexture(gl.TEXTURE_2D,texture)
      })
      gl.uniform2f(at('pixel'),1/width,1/height)
      for (const [name,value] of Object.entries(params)) gl.uniform1f(at(name),value)
      gl.drawArrays(gl.TRIANGLES,0,3)
    }
  }

  protected releaseTargets() {
    for (const {framebuffer,texture} of this.buffers) {
      this.gl.deleteFramebuffer(framebuffer)
      this.gl.deleteTexture(texture)
    }
    this.buffers = []
  }

  // Targets made so far survive releaseTargets.
  protected keepTargets() {
    this.buffers = []
  }
}
