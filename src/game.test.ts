import assert from 'node:assert/strict'
import { BOUNCES, GREETING_SECONDS, Game, SHOW_SECONDS } from './game.ts'
import { frameView } from './scene.ts'

// A finger that is always on the star, on an upright phone.
const field = {level:1,gx:0,gy:0,fx:0,fy:0,read() {}} as any
const game = new Game(), view = frameView(390/844,0), dt = 1/60
const seconds: Record<string, number> = {}
let greeting = 0, most = 0
for (let t=0; t<120 && !(game.phase==='play' && seconds.unroll); t+=dt) {
  if (game.phase==='crown') assert.equal(game.hits,BOUNCES)
  seconds[game.phase] = (seconds[game.phase] ?? 0)+dt
  if (game.ink===1) greeting += dt
  most = Math.max(most,game.hits)
  game.update(dt,field,view)
}
assert.equal(most,BOUNCES)
assert.ok(Math.abs(seconds.show-SHOW_SECONDS)<.1,`tree stays ${seconds.show}`)
assert.ok(Math.abs(greeting-(SHOW_SECONDS-GREETING_SECONDS))<.1,`greeting stays ${greeting}`)
assert.equal(game.phase,'play')
assert.equal(game.hits,0)
console.log('ok',seconds)
