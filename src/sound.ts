import type { Card } from './card'

// Measured from the files: pitch, gain to equal loudness, and silence before the attack.
const CRYSTALS = [
  {name:'crystal-1',hz:2277,gain:2,skip:.07},
  {name:'crystal-2',hz:2245,gain:1.07,skip:0},
  {name:'crystal-3',hz:2207,gain:2.6,skip:.02},
  {name:'crystal-4',hz:2309,gain:1.08,skip:.19}
]
// G major pentatonic, the key of the ambience. Each bounce climbs one note.
const BOUNCE_HZ = [1175,1319,1568,1760,1976,2349,3136]
const TINKLE_HZ = [2349,2637,3136,3520,3951,4699]
const BOUNCE_GAIN = 1.1
const AMBIENCE_GAIN = 3
const LIT_GAIN = 2
const FLY_GAIN = 1.4
// Two semitones down: back in key, and long enough for the whole climb.
const FLY_RATE = .891
const WRITING_GAIN = 2.2
// The writing loop starts quietly, so enter after that part.
const WRITING_SKIP = 1.1
// The first touch often hits the star before the finger lifts and unlocks the sound.
const LATE_HIT = .4
const FADE = .15
// Strands ring when they move faster than this, at most one every few hundredths of a second.
const RING_SPEED = .3
const RING_FULL = 2
const RING_GAP = .05
const RING_GAIN = .16

type Play = { gain: number; rate?: number; skip?: number; pan?: number; loop?: boolean }

// Browsers keep audio silent until the first tap, click or key.
export class Sound {
  private context = new AudioContext()
  private out = this.context.createDynamicsCompressor()
  private buffers = new Map<string, AudioBuffer>()
  private ambience?: GainNode
  private writing?: GainNode
  private hits = 0
  private fresh = 0
  private phase = 'play'
  private wait = 0

  constructor() {
    this.out.connect(this.context.destination)
    for (const name of ['ambience','fly','tree-lit','writing',...CRYSTALS.map(c => c.name)]) this.load(name)
    const wake = () => { if (!document.hidden && this.context.state!=='running') this.context.resume().catch(() => {}) }
    for (const type of ['pointerdown','pointerup','keydown']) addEventListener(type,wake)
    document.addEventListener('visibilitychange',() => document.hidden ? this.context.suspend() : wake())
  }

  // A missing file only leaves its own sound out.
  private async load(name: string) {
    try {
      const response = await fetch(`./sounds/${name}.mp3`)
      if (!response.ok) throw new Error(`${name}: ${response.status}`)
      this.buffers.set(name,await this.context.decodeAudioData(await response.arrayBuffer()))
    } catch (error) { console.error(error) }
  }

  private play(name: string, {gain,rate = 1,skip = 0,pan = 0,loop = false}: Play): GainNode | undefined {
    const buffer = this.buffers.get(name)
    if (!buffer) return
    const {context} = this
    const source = context.createBufferSource(), level = context.createGain(), side = context.createStereoPanner()
    source.buffer = buffer
    source.loop = loop
    source.playbackRate.value = rate
    level.gain.value = gain
    side.pan.value = pan
    source.connect(level).connect(side).connect(this.out)
    source.start(0,skip)
    return level
  }

  private crystal(hz: number, gain: number, pan: number) {
    const c = CRYSTALS[Math.floor(Math.random()*CRYSTALS.length)]
    this.play(c.name,{gain:gain*c.gain,rate:hz/c.hz,skip:c.skip,pan})
  }

  update(dt: number, {game,strands,isWriting,side}: Card) {
    const {hits,phase,star} = game
    const entered = phase!==this.phase
    this.fresh = hits>this.hits ? LATE_HIT : this.fresh-dt
    this.hits = hits
    this.phase = phase
    if (this.context.state!=='running') return
    this.ambience ??= this.play('ambience',{gain:AMBIENCE_GAIN,loop:true})
    if (this.fresh>0 && hits) {
      this.fresh = 0
      this.crystal(BOUNCE_HZ[Math.min(hits,BOUNCE_HZ.length)-1],BOUNCE_GAIN,side(star.x)*.6)
    }
    if (entered && phase==='crown') this.play('fly',{gain:FLY_GAIN,rate:FLY_RATE})
    if (entered && phase==='show') this.play('tree-lit',{gain:LIT_GAIN})
    if (isWriting && !this.writing) this.writing = this.play('writing',{gain:WRITING_GAIN,skip:WRITING_SKIP,loop:true})
    if (!isWriting && this.writing) {
      this.writing.gain.setTargetAtTime(0,this.context.currentTime,FADE)
      this.writing = undefined
    }
    this.wait -= dt
    if (this.wait>0 || !strands.count) return
    this.wait = RING_GAP
    const {speed,x} = strands.motion(Math.floor(Math.random()*strands.count))
    const force = Math.min(1,speed/RING_FULL)
    if (speed<RING_SPEED || Math.random()>.25+force) return
    this.crystal(TINKLE_HZ[Math.floor(Math.random()*TINKLE_HZ.length)],RING_GAIN*(.25+.75*force),side(x)*.8)
  }
}
