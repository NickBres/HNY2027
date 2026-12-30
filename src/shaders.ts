import { APEX_Y, BASE_Y, CONE_R, FLOOR_Y, FOCAL } from './scene'
import { NODES } from './strands'
import { PART } from './meshes'
import { FINISH } from './ornaments'

const float = (value: number) => value.toFixed(5)
export const BEADS = 124
const BIG_EVERY = 7
export const GLINTS_PER_STRAND = Math.ceil(BEADS/BIG_EVERY)
export const RINGS = 5
export const RING_STEPS = 180
export const RIBBON_ACROSS = 6
export const PEARL_ROWS = 4
export const PEARLS = 150

const hash = `
float hash(float n) { return fract(sin(n*127.1+311.7)*43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
`

// Equirectangular room: +z (towards the viewer) in the middle, seam behind the tree.
const directionToUv = `
vec2 roomUv(vec3 d) { return vec2(atan(d.x,d.z)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.1415927+.5); }
`

// Dark festive room baked once: tall windows, warm lamps and many small fairy lights.
export const room = `
${hash}
float box(vec2 p, vec2 center, vec2 size, float soft) {
  vec2 d = abs(p-center)-size;
  return 1.-smoothstep(-soft,soft,max(d.x,d.y));
}
void main() {
  vec2 p = (uv-.5)*vec2(6.2831853,3.1415927);
  vec3 col = mix(vec3(.012,.016,.035),vec3(.03,.045,.1),smoothstep(-.8,1.2,p.y));
  vec2 pane = p-vec2(-.95,.42);
  float window = box(p,vec2(-.95,.42),vec2(.3,.42),.02);
  window *= smoothstep(.012,.028,abs(pane.x))*smoothstep(.012,.028,abs(pane.y-.05));
  col += window*vec3(2.6,3.4,5.)*(.6+.8*uv.y);
  col += box(p,vec2(1.1,.5),vec2(.16,.34),.05)*vec3(6.,3.4,1.4);
  col += box(p,vec2(.1,1.12),vec2(.7,.07),.04)*vec3(3.5,3.3,3.);
  col += box(p,vec2(2.3,.3),vec2(.2,.5),.05)*vec3(3.,1.3,.5);
  col += box(p,vec2(-2.4,.2),vec2(.2,.5),.05)*vec3(.9,1.5,3.);
  for (int layer=0; layer<2; layer++) {
    float n = layer==0 ? 4. : 6.;
    vec2 q = p*n/3.1415927*vec2(1.,1.6)+float(layer)*7.3;
    vec2 cell = floor(q);
    float h = hash2(cell);
    vec2 at = fract(q)-.5-.3*(vec2(hash2(cell+3.),hash2(cell+8.))-.5)*2.;
    float dot_ = 1.-smoothstep(.04,.12,length(at));
    vec3 tint = h<.55 ? vec3(1.,.62,.25) : h<.75 ? vec3(.5,.7,1.) : h<.88 ? vec3(1.,.2,.15) : vec3(.25,1.,.4);
    col += dot_*step(.66,hash2(cell+17.))*tint*5.*smoothstep(1.35,.9,abs(p.y));
  }
  result = vec4(col,1.);
}`

// Shared by everything drawn in 3D. mirror=1 draws the world upside down for the floor reflection.
const scene = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec3 eye;
uniform float aspect, mirror, clock, lit, roll, spin, starTurn;
uniform vec4 star;
uniform sampler2D sim, room, live;
const float PI = 3.1415927;
const float FLOOR = ${float(FLOOR_Y)};
const float NEAR = .1, FAR = 30.;
const vec3 GOLD = vec3(1.,.62,.2);
${hash}
vec4 clip(vec3 p, float flip) {
  if (flip>.5) p.y = 2.*FLOOR-p.y;
  vec3 v = p-eye;
  return vec4(v.x*${float(FOCAL)}/aspect,v.y*${float(FOCAL)},-v.z>0. ? (v.z*(FAR+NEAR)+2.*FAR*NEAR)/(NEAR-FAR) : v.z,-v.z);
}
vec4 project(vec3 p) { return clip(p,mirror); }
vec3 viewer() { return mirror>.5 ? vec3(eye.x,2.*FLOOR-eye.y,eye.z) : eye; }
float heightShare(float y) { return clamp((y-(${float(BASE_Y)}))/(${float(APEX_Y-BASE_Y)}),0.,1.); }
// Lights below the climbing star shine in colour, with a bright front.
float festive(float y) { return lit<=0. ? 0. : smoothstep(0.,.06,lit*1.07-heightShare(y)); }
vec3 bulb(float h) {
  return h<.2 ? vec3(1.,.09,.05) : h<.4 ? vec3(.08,.75,.16) : h<.6 ? vec3(.1,.28,1.) : h<.82 ? vec3(1.,.52,.1) : vec3(.95,.2,.7);
}
`
const vertexHead = scene
const fragmentHead = `${scene}
layout(location=0) out vec4 result;
${directionToUv}
vec3 reflection(vec3 P, vec3 R, float rough) {
  vec3 still = textureLod(room,roomUv(R),1.+rough*6.).rgb;
  // Rays that leave away from the viewer meet the real lights around this pixel, taken from the last frame.
  float behind = smoothstep(.45,-.35,R.z);
  vec4 at = clip(P,0.);
  vec2 here = at.xy/at.w*.5+.5;
  vec2 reach = R.xy/(abs(R.z)+.7)*.2*vec2(1./aspect,1.);
  vec3 around = min(textureLod(live,here+reach,0.).rgb,vec3(5.));
  return mix(still,around*1.15+still*.25,behind);
}
// Light on a surface: room and live reflections, plus the star as a moving golden lamp.
vec3 shade(vec3 P, vec3 N, vec3 base, float metal, float rough, float coat) {
  vec3 V = normalize(viewer()-P);
  if (dot(N,V)<0.) N = -N;
  float nv = max(dot(N,V),.03);
  vec3 F0 = mix(vec3(.04),base,metal);
  float graze = pow(1.-nv,5.);
  vec3 F = F0+(max(vec3(1.-rough),F0)-F0)*graze;
  vec3 R = reflect(-V,N);
  vec3 ambient = textureLod(room,roomUv(N),6.).rgb+.35*min(textureLod(live,clip(P,0.).xy/clip(P,0.).w*.5+.5,0.).rgb,vec3(1.5));
  vec3 color = reflection(P,R,rough)*F+base*(1.-metal)*ambient;
  float gloss = coat*(.05+.95*graze);
  color = color*(1.-gloss)+gloss*reflection(P,R,.02);
  vec3 L = star.xyz+vec3(0.,0.,.12)-P;
  float d2 = dot(L,L);
  L /= sqrt(d2);
  vec3 H = normalize(L+V);
  float nl = max(dot(N,L),0.), nh = max(dot(N,H),0.);
  float a = max(rough*rough,.03);
  float spread = nh*nh*(a*a-1.)+1.;
  float peak = min(a*a/(PI*spread*spread),30.);
  vec3 light = GOLD*star.w*.4/(d2+.04);
  color += light*nl*(base*(1.-metal)*.5+(F*peak+coat*.05*peak)*.25);
  // Soft cool key from the upper left shapes the forms.
  vec3 K = normalize(vec3(-.55,.6,.75));
  color += vec3(.5,.62,.85)*max(dot(N,K),0.)*base*(1.-metal)*.55;
  return color;
}
`

// Beads follow the rope simulation. Every seventh one is a large cut stone.
const strung = `
uniform float beadSize, pixelSize;
struct Bead { vec3 at; float size, energy, big, seed; };
vec3 node(int k, int row) { return texelFetch(sim,ivec2(clamp(k,0,${NODES-1}),row),0).xyz; }
Bead beadAt(int row, int bead) {
  Bead o;
  float t = (float(bead)+hash(float(row)*1.31))/${float(BEADS)}*${float(NODES-1)};
  int k = int(t);
  float f = t-float(k);
  vec3 a = node(k-1,row), b = node(k,row), c = node(k+1,row), d = node(k+2,row);
  o.at = .5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);
  o.energy = mix(texelFetch(sim,ivec2(k,row),0).w,texelFetch(sim,ivec2(min(k+1,${NODES-1}),row),0).w,f);
  o.seed = hash(float(row*${BEADS}+bead)*.0137+float(row));
  int place = (bead+row*3)%${BIG_EVERY};
  o.big = place==0 ? 1. : 0.;
  o.size = beadSize*(place==0 ? 1.95 : place%2==0 ? .72 : .9)*mix(1.,.62+.38*float(bead)/${float(BEADS)},roll);
  o.size = max(o.size,pixelSize*(eye.z-o.at.z)*.75);
  return o;
}
`
// Swinging strands turn the stones, so moving crystals flash.
const sparkle = `
float turning(vec3 at, float seed) { return seed*6.283+at.x*31.+at.z*47.+clock*(.25+.35*seed); }
float flashing(float turn, float seed) { return pow(.5+.5*sin(turn*3.+seed*40.),26.); }
`

export const beadVertex = `${vertexHead}
${strung}
out vec2 q;
flat out vec3 world;
flat out vec4 look;
flat out float seed;
void main() {
  int id = gl_VertexID/6;
  int row = id/${BEADS};
  Bead bead = beadAt(row,id%${BEADS});
  world = bead.at;
  seed = bead.seed;
  float strand = mix(.4,1.,hash(float(row)*2.17+.3));
  look = vec4(bead.energy,bead.big,festive(world.y),mix(strand,1.,.7*lit)*(1.-.75*smoothstep(-.12,1.3,-world.z)));
  vec2 corner = vec2[6](vec2(-1.,-1.),vec2(1.,-1.),vec2(1.,1.),vec2(-1.,-1.),vec2(1.,1.),vec2(-1.,1.))[gl_VertexID%6];
  q = corner*1.08;
  gl_Position = project(world+vec3(q*bead.size,0.));
}`

export const beadFragment = `${fragmentHead}
${sparkle}
in vec2 q;
flat in vec3 world;
flat in vec4 look;
flat in float seed;
void main() {
  // Large stones have an eight-sided outline, small beads are round.
  float angle = atan(q.y,q.x);
  float sector = 2.*PI/8.;
  float side = floor(angle/sector)+.5;
  float r = mix(length(q),length(q)*cos(angle-side*sector)*1.06,look.y);
  float cover = 1.-smoothstep(1.-fwidth(length(q))*1.2,1.,r);
  if (cover<.05) discard;
  vec3 V = normalize(viewer()-world);
  float turn = turning(world,seed);
  // Cut faces: a flat table in the middle, a ring of crown facets around it.
  float table = 1.-smoothstep(.34,.42,r);
  float tilt = side*sector;
  vec3 crown = vec3(cos(tilt)*.72,sin(tilt)*.72,.69);
  vec3 smooth_ = vec3(q,sqrt(max(0.,1.-dot(q,q)*.98)));
  vec3 face = normalize(mix(smooth_,mix(crown,vec3(0.,0.,1.),table),mix(.35,.9,look.y)));
  float c = cos(turn*.5), s = sin(turn*.5);
  vec3 spun = normalize(vec3(face.x*c+face.z*s*.6,face.y,face.z*mix(1.,abs(c),.35)-face.x*s*.6));
  vec3 mirrored = textureLod(room,roomUv(reflect(-V,spun)),1.5).rgb;
  // Red, green and blue bend differently: tiny rainbows.
  vec3 through;
  through.r = textureLod(room,roomUv(refract(-V,spun,.72)*vec3(1.,1.,-1.)),1.5).r;
  through.g = textureLod(room,roomUv(refract(-V,spun,.66)*vec3(1.,1.,-1.)),1.5).g;
  through.b = textureLod(room,roomUv(refract(-V,spun,.59)*vec3(1.,1.,-1.)),1.5).b;
  // Inner facets light up one after another while the stone turns.
  float inner = pow(.5+.5*sin(turn*2.+side*2.4+table*1.9),5.);
  float core = exp(-r*r*3.5);
  vec2 spotAt = q-vec2(-.3,.36);
  float spot = exp(-dot(spotAt,spotAt)*22.);
  float rim = smoothstep(.55,.95,r);
  vec3 cool = mix(vec3(.66,.83,1.),vec3(1.,.92,.78),seed*seed);
  float flash = flashing(turn,seed);
  float wave = .5+.5*sin(world.x*1.6-clock*.55+world.y*1.1);
  wave *= wave;
  vec3 col = through*.2+mirrored*.22;
  col += cool*(inner*mix(.16,.62,look.y)+spot*(.75+.8*wave)+rim*.07);
  col += cool*flash*(1.8+4.5*look.y)*(core+inner*.5);
  // Touched strands and strands near the star light up in gold.
  vec3 toStar = star.xyz-world;
  float near = star.w*.05/(dot(toStar,toStar)+.022);
  vec3 warm = mix(vec3(1.,.46,.1),vec3(1.,.8,.5),core);
  col += warm*(look.x*2.6+near)*(.12+core*.8+inner*.7+spot+flash*2.);
  if (look.z>0.) {
    float blink = .55+.45*sin(clock*(.8+seed*1.6)+seed*50.);
    vec3 led = bulb(hash(seed*91.7));
    float lamp = step(.42,hash(seed*37.1));
    col = mix(col,col*.4+mix(vec3(1.,.72,.36)*.1,led*3.4*blink,lamp)*(.12+core*1.2+inner*.3)+vec3(.8)*core*core*core*lamp*blink*.35,look.z);
  }
  col *= look.w;
  result = vec4(col,cover);
}`

// Four-pointed glints over the large stones while they flash.
export const glintVertex = `${vertexHead}
${strung}
${sparkle}
out vec2 q;
flat out vec3 color;
void main() {
  int id = gl_VertexID/6;
  int row = id/${GLINTS_PER_STRAND};
  int bead = (id%${GLINTS_PER_STRAND})*${BIG_EVERY}+(${BIG_EVERY}-(row*3)%${BIG_EVERY})%${BIG_EVERY};
  gl_Position = vec4(2.,2.,2.,1.);
  if (bead>=${BEADS}) return;
  Bead stone = beadAt(row,bead);
  float flash = flashing(turning(stone.at,stone.seed),stone.seed);
  // Only some stones throw a glint, and none on the far side of the tree.
  if (flash<.25 || hash(stone.seed*53.)<.45 || stone.at.z<-.95) return;
  vec3 tint = mix(vec3(.7,.86,1.),vec3(1.,.86,.62),stone.seed);
  color = mix(tint,GOLD*1.4,clamp(stone.energy,0.,1.))*flash*.85*(1.-.55*lit);
  vec2 corner = vec2[6](vec2(-1.,-1.),vec2(1.,-1.),vec2(1.,1.),vec2(-1.,-1.),vec2(1.,1.),vec2(-1.,1.))[gl_VertexID%6];
  q = corner;
  gl_Position = project(stone.at+vec3(corner*stone.size*(2.+3.5*flash),.02));
}`

export const meshVertex = `${vertexHead}
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 surface;
layout(location=3) in vec4 place;
layout(location=4) in vec4 rotation;
layout(location=5) in vec4 paint;
out vec3 world, local, N;
out vec2 part;
flat out vec4 look;
vec3 turn(vec4 r, vec3 v) { return v+2.*cross(r.xyz,cross(r.xyz,v)+r.w*v); }
void main() {
  local = position;
  world = place.xyz+turn(rotation,position)*place.w;
  N = turn(rotation,normal);
  part = surface;
  look = paint;
  gl_Position = project(world);
}`

export const meshFragment = `${fragmentHead}
in vec3 world, local, N;
in vec2 part;
flat in vec4 look;
// Loose glitter: every small cell tilts its own way.
vec3 flakes(vec3 n, float scale, float amount) {
  vec3 cell = floor(local*scale);
  float h = dot(cell,vec3(1.,57.,113.));
  return normalize(n+amount*(vec3(hash(h),hash(h+3.1),hash(h+7.7))-.5));
}
void main() {
  vec3 n = normalize(N);
  int finish = int(look.w+.5);
  vec3 base = look.rgb;
  vec3 col;
  float longitude = atan(local.x,local.z);
  if (part.x>${float(PART.velvet-.5)}) {
    vec3 V = normalize(viewer()-world);
    float rim = pow(1.-abs(dot(n,V)),2.);
    col = shade(world,n,vec3(.62,.01,.02),0.,.45,.35)+vec3(.5,.03,.04)*rim*.5;
  } else if (finish==${FINISH.star}) {
    vec3 sparkle = flakes(n,64.,.22);
    col = shade(world,sparkle,vec3(1.,.6,.16),1.,.2,.4);
    float ridge = (part.x>.5 ? 1.5 : .5+.5*part.y)*(.7+.5*n.y+.35*n.x);
    float shine = pow(max(0.,dot(sparkle,normalize(vec3(sin(clock*.9),cos(clock*.7),2.)))),30.);
    col += vec3(1.,.42,.06)*(.05+star.w*.95)*ridge+vec3(1.,.85,.55)*shine*(.3+star.w*.8);
  } else if (part.x>.5 || finish==${FINISH.gold}) {
    vec3 metal = vec3(1.,.63,.22);
    if (part.x>.5) col = shade(world,n,metal,1.,.16,0.);
  } else if (finish==${FINISH.glass}) {
    // Mirror glass, tinted, under a clear layer.
    col = shade(world,n,base,1.,.05,1.)+shade(world,n,base,0.,.6,0.)*.16;
  } else if (finish==${FINISH.satin}) {
    col = shade(world,n,mix(base,vec3(1.),.04),.8,.36,.1)+shade(world,n,base,0.,.8,0.)*.4;
  } else if (finish==${FINISH.glitter}) {
    col = shade(world,flakes(n,34.,.75),base,1.,.18,.2)+base*.05;
  } else if (finish==${FINISH.stripes}) {
    float band = fract((longitude/6.2831853)*6.+local.y*.55);
    float edge = fwidth(longitude*.95+local.y*.55)*1.2;
    float white = band>.5 ? 1. : 0.;
    float line = smoothstep(.05,.03,min(abs(band-.5),min(band,1.-band)));
    if (edge>1.) line = 0.;
    vec3 candy = mix(vec3(.72,.01,.02),vec3(.92,.9,.86),white);
    col = mix(shade(world,n,candy,0.,.25,1.),shade(world,flakes(n,40.,.5),vec3(1.,.62,.2),1.,.2,.3),line);
  } else if (finish==${FINISH.painted}) {
    // Gold bands with a zigzag and dots around the middle.
    float y = local.y;
    float zig = abs(fract(longitude/6.2831853*12.)-.5)*.34;
    float gold = smoothstep(.05,.035,abs(abs(y)-.36))+smoothstep(.055,.035,abs(y+zig-.085));
    vec2 dotAt = vec2((fract(longitude/6.2831853*12.)-.5)*.52,abs(y)-.52);
    gold = clamp(gold+smoothstep(.075,.055,length(dotAt)),0.,1.);
    vec3 glass = shade(world,n,base,1.,.07,1.)+shade(world,n,base,0.,.6,0.)*.2;
    col = mix(glass,shade(world,flakes(n,46.,.2),vec3(1.,.63,.2),1.,.25,.2)+vec3(.09,.045,.008),gold);
  } else if (finish==${FINISH.cane}) {
    float band = fract(part.y*8.+atan(n.z,n.x)*.159155);
    vec3 candy = mix(vec3(.9,.88,.84),vec3(.75,.01,.02),smoothstep(.0,.05,band)*smoothstep(.55,.5,band));
    col = shade(world,n,candy,0.,.2,1.);
  } else {
    vec3 V = normalize(viewer()-world);
    vec3 bent = refract(-V,n,.7);
    col = shade(world,flakes(n,18.,.3),vec3(.75,.88,1.),.6,.08,1.)+textureLod(room,roomUv(bent),2.).rgb*vec3(.5,.7,.9)+vec3(.1,.16,.24);
  }
  result = vec4(col,1.);
}`

const coneFormula = `
vec3 cone(float s, float angle, float lift) {
  float radius = ${float(CONE_R)}*(.02+.98*pow(s,1.08))+lift;
  return vec3(radius*sin(angle),mix(${float(APEX_Y)},${float(BASE_Y)},s),radius*cos(angle)-${float(CONE_R)});
}
float swag(float angle, float phase) { return .009*sin(angle*6.+phase)+.035*sin(angle+phase*2.1); }
float shown(float s) { return clamp((lit*1.25-(1.-s))*4.5,0.,1.); }
`

// Satin ribbon wound around the finished tree. It unrolls behind the climbing star.
export const ribbonVertex = `${vertexHead}
${coneFormula}
out vec3 world, N;
out vec2 at;
void main() {
  const int QUADS = ${RING_STEPS*RIBBON_ACROSS};
  int quad = gl_VertexID/6;
  int ring = quad/QUADS;
  quad %= QUADS;
  ivec2 corner = ivec2[6](ivec2(0,0),ivec2(1,0),ivec2(1,1),ivec2(0,0),ivec2(1,1),ivec2(0,1))[gl_VertexID%6];
  float s = .2+.178*float(ring);
  float along = float(quad/${RIBBON_ACROSS}+corner.x)/${float(RING_STEPS)};
  float v = float(quad%${RIBBON_ACROSS}+corner.y)/${float(RIBBON_ACROSS)}*2.-1.;
  float angle = min(along,shown(s))*2.*PI;
  float phase = float(ring)*1.7;
  float half_ = .016+.012*s;
  float level = s+swag(angle,phase);
  float puff = .036+.03*(1.-s)+.02*(1.-v*v)+.006*sin(angle*23.+phase);
  world = cone(level+v*half_,angle+spin,puff);
  N = normalize(vec3(sin(angle+spin),.38-v*.85,cos(angle+spin)));
  at = vec2(angle/(2.*PI)*floor(14.+s*34.),v);
  gl_Position = project(world);
}`

export const ribbonFragment = `${fragmentHead}
in vec3 world, N;
in vec2 at;
void main() {
  float stripe = fract(at.x+at.y*.22);
  float edge = fwidth(at.x+at.y*.22);
  float white = smoothstep(.5-edge,.5+edge,stripe)*(1.-smoothstep(1.-edge,1.,stripe));
  float trim = smoothstep(.8,.86,abs(at.y));
  vec3 satin = shade(world,normalize(N),mix(vec3(.72,.008,.018),vec3(.9,.87,.82),white),.1,.3,.55);
  vec3 gold = shade(world,normalize(N),vec3(1.,.62,.2),1.,.22,0.);
  result = vec4(mix(satin,gold,trim),1.);
}`

// Garlands of gold pearls between the ribbons, drawn as true spheres on flat quads.
export const pearlVertex = `${vertexHead}
${coneFormula}
out vec2 q;
flat out vec3 world;
void main() {
  int id = gl_VertexID/6;
  int ring = id/${PEARLS};
  float s = .29+.178*float(ring);
  float along = (float(id%${PEARLS})+.5)/${float(PEARLS)};
  float angle = along*2.*PI;
  world = cone(s-.02*cos(angle*9.+float(ring))+swag(angle,float(ring)*1.7+.8),angle+spin,.034);
  float size = along<shown(s) ? .009+.0065*s : 0.;
  vec2 corner = vec2[6](vec2(-1.,-1.),vec2(1.,-1.),vec2(1.,1.),vec2(-1.,-1.),vec2(1.,1.),vec2(-1.,1.))[gl_VertexID%6];
  q = corner*1.08;
  gl_Position = project(world+vec3(q*size,0.));
}`

export const pearlFragment = `${fragmentHead}
in vec2 q;
flat in vec3 world;
void main() {
  float r = length(q);
  float cover = 1.-smoothstep(1.-fwidth(r)*1.2,1.,r);
  if (cover<.05) discard;
  result = vec4(shade(world,vec3(q,sqrt(max(0.,1.-r*r))),vec3(1.,.6,.18),1.,.12,.3),cover);
}`

export const skyVertex = `${vertexHead}
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position = vec4(uv*2.-1.,0.,1.);
}`

// Night behind the lights: deep blue, out-of-focus lamps and a halo that follows the star.
export const skyFragment = `${fragmentHead}
in vec2 uv;
void main() {
  vec2 p = (uv*2.-1.)*vec2(aspect,1.);
  vec3 col = mix(vec3(.003,.004,.01),vec3(.006,.01,.027),smoothstep(-1.2,1.2,p.y));
  for (int layer=0; layer<2; layer++) {
    float n = layer==0 ? 2.1 : 3.7;
    vec2 g = p*n+vec2(clock*.012*float(layer+1),float(layer)*5.3);
    vec2 cell = floor(g);
    for (int i=0; i<9; i++) {
      vec2 c = cell+vec2(float(i%3-1),float(i/3-1));
      float h = hash2(c+float(layer)*31.);
      if (h<.7) continue;
      vec2 at = c+.5+.7*(vec2(hash2(c+4.),hash2(c+9.))-.5);
      float size = .16+.3*hash2(c+13.);
      float d = length(g-at)/size;
      float disc = (1.-smoothstep(.86,1.,d))*(.55+.45*d*d);
      vec3 tint = h<.78 ? vec3(1.,.5,.18) : h<.9 ? vec3(.3,.5,1.) : vec3(1.,.2,.14);
      col += disc*tint*(.011+.008*sin(clock*.5+h*60.));
    }
  }
  vec4 s = clip(star.xyz,0.);
  vec2 away = p-s.xy/s.w*vec2(aspect,1.);
  float d = length(away);
  // Slowly turning beams once the star is on top.
  float bearing = atan(away.y,away.x);
  float beams = pow(.5+.5*sin(bearing*5.+clock*.11),7.)+.7*pow(.5+.5*sin(bearing*8.-clock*.07+1.),9.);
  col += GOLD*star.w*smoothstep(.93,1.,lit)*beams*.16*exp(-d*2.1)*smoothstep(0.,.2,d);
  col += GOLD*star.w*(.03/(d*d*5.+.16));
  result = vec4(col,1.);
}`

// Polished floor. The mirrored scene is already drawn in screen space, so it only needs blur and ripples.
export const floorVertex = `${vertexHead}
out vec3 world;
void main() {
  vec2 corner = vec2[6](vec2(-1.,0.),vec2(1.,0.),vec2(1.,1.),vec2(-1.,0.),vec2(1.,1.),vec2(-1.,1.))[gl_VertexID];
  world = vec3(corner.x*30.,FLOOR,mix(eye.z-.2,-14.,corner.y));
  gl_Position = clip(world,0.);
}`

export const floorFragment = `${fragmentHead}
in vec3 world;
uniform sampler2D mirrorImage;
uniform vec2 pixels;
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+1.),f.x),f.y);
}
void main() {
  vec2 here = gl_FragCoord.xy*pixels;
  float grain = noise(world.xz*vec2(9.,22.))-.5;
  vec2 bend = vec2(grain,noise(world.xz*vec2(14.,30.)+7.)-.5)*vec2(.004,.012);
  vec3 seen = vec3(0.);
  float total = 0.;
  for (int i=-3; i<=3; i++) {
    float w = exp(-float(i*i)*.16);
    seen += w*textureLod(mirrorImage,here+bend+vec2(0.,float(i)*.007),1.6).rgb;
    total += w;
  }
  seen /= total;
  vec3 V = normalize(eye-world);
  float fresnel = .22+.78*pow(1.-V.y,4.);
  vec3 L = star.xyz-world;
  vec3 pool = GOLD*star.w*.03*L.y/pow(dot(L,L)+.03,1.5);
  float glow = exp(-dot(world.xz-vec2(0.,-.5),world.xz-vec2(0.,-.5))*.5);
  vec3 col = seen*fresnel*.8+(vec3(.0035,.005,.012)+vec3(.012,.017,.034)*glow+pool*(.6+grain*.5));
  float fog = smoothstep(-1.5,-5.,world.z);
  result = vec4(col,1.-fog);
}`

export const sparkVertex = `${vertexHead}
layout(location=0) in vec4 place;
layout(location=1) in vec4 paint;
out vec2 q;
flat out vec3 color;
void main() {
  q = vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  color = paint.rgb;
  gl_Position = place.w>0. ? project(place.xyz+vec3(q*place.w,0.)) : vec4(2.,2.,2.,1.);
}`

export const sparkFragment = `${fragmentHead}
in vec2 q;
flat in vec3 color;
void main() {
  float r = length(q);
  float cross_ = exp(-abs(q.x)*22.)*exp(-abs(q.y)*3.)+exp(-abs(q.y)*22.)*exp(-abs(q.x)*3.);
  float fade = max(0.,1.-r);
  result = vec4(color*(exp(-r*r*18.)*1.5+cross_*.9)*fade,1.);
}`

export const snowVertex = `${vertexHead}
uniform float pixelSize;
out vec2 q;
flat out float bright;
void main() {
  float id = float(gl_InstanceID);
  float a = hash(id), b = hash(id+.37), c = hash(id+.71);
  float speed = .07+.1*b;
  float y = 1.9-mod(clock*speed+a*3.2,3.2);
  vec3 p = vec3((hash(id+.13)-.5)*2.6*max(aspect,1.)*1.5+.12*sin(clock*(.3+c)+id),y,mix(-3.2,1.1,c));
  float size = max(.004+.008*b*b,pixelSize*(eye.z-p.z)*.8);
  bright = (.12+.3*b)*(.4+.6*lit)*smoothstep(FLOOR,FLOOR+.2,y);
  q = vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  gl_Position = project(p+vec3(q*size,0.));
}`

export const snowFragment = `${fragmentHead}
in vec2 q;
flat in float bright;
void main() {
  float r = length(q);
  result = vec4(vec3(.75,.87,1.)*bright*exp(-r*r*2.6)*max(0.,1.-r),1.);
}`

// Post passes use the core header: samplers a, b, c and pixel.
export const shrink = `
uniform float first;
vec3 tap(vec2 o) {
  vec3 c = texture(a,uv+o*pixel*.5).rgb;
  // Weigh down single hot pixels so tiny crystals do not flicker in the glow.
  return first>.5 ? c/(1.+max(c.r,max(c.g,c.b))*.35) : c;
}
void main() {
  vec3 col = tap(vec2(0.))*.25+(tap(vec2(-1.,-1.))+tap(vec2(1.,-1.))+tap(vec2(-1.,1.))+tap(vec2(1.,1.)))*.125
    +(tap(vec2(-2.,0.))+tap(vec2(2.,0.))+tap(vec2(0.,-2.))+tap(vec2(0.,2.)))*.0625;
  result = vec4(col,1.);
}`

export const grow = `
uniform float spread;
void main() {
  vec2 o = pixel*1.4;
  vec3 wide = texture(b,uv).rgb*4.+(texture(b,uv+vec2(o.x,0.)).rgb+texture(b,uv-vec2(o.x,0.)).rgb+texture(b,uv+vec2(0.,o.y)).rgb+texture(b,uv-vec2(0.,o.y)).rgb)*2.
    +texture(b,uv+o).rgb+texture(b,uv-o).rgb+texture(b,uv+vec2(o.x,-o.y)).rgb+texture(b,uv+vec2(-o.x,o.y)).rgb;
  result = vec4(mix(texture(a,uv).rgb,wide/16.,spread),1.);
}`

// Light shafts: smear the bright image away from the star, so strands in front break the light.
export const shafts = `
uniform float starX, starY, starGlow;
void main() {
  vec2 from = vec2(starX,starY);
  vec2 stride = (from-uv)*.8/28.;
  float jitter = fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 p = uv+stride*jitter;
  vec3 sum = vec3(0.);
  float weight = 1.;
  for (int i=0; i<28; i++) {
    vec2 d = (p-from)*vec2(pixel.y/pixel.x,1.);
    sum += max(texture(a,p).rgb-.35,0.)*weight*exp(-dot(d,d)*22.);
    weight *= .955;
    p += stride;
  }
  result = vec4(sum/28.*starGlow,1.);
}`

export const compose = `
vec3 film(vec3 x) { return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main() {
  vec3 col = texture(a,uv).rgb*.86+texture(b,uv).rgb*.27+texture(c,uv).rgb;
  vec2 p = uv-.5;
  col *= 1.-dot(p,p)*.55;
  col = pow(film(col*1.05),vec3(1./2.2));
  float grain = fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  result = vec4(col+(grain-.5)/255.,1.);
}`


// The greeting: gold letters in front of everything, written from left to right by a glowing point.
export const lettersVertex = `${vertexHead}
uniform vec4 frame;
out vec2 at;
out vec3 world;
void main() {
  vec2 corner = vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vec2 screen = frame.xy+corner*frame.zw;
  at = vec2(corner.x,-corner.y)*.5+.5;
  world = vec3(screen*vec2(aspect,1.)*eye.z/${float(FOCAL)}+vec2(0.,eye.y),0.);
  gl_Position = vec4(screen,0.,1.);
}`

export const lettersFragment = `${fragmentHead}
uniform sampler2D letters;
uniform float written, ink;
in vec2 at;
in vec3 world;
void main() {
  vec4 map = texture(letters,at);
  vec2 size = vec2(textureSize(letters,0));
  vec2 spot = at*size;
  float shown = smoothstep(0.,.05,written-at.x);
  vec3 n = normalize(vec3(map.xy*1.15,1.));
  // Loose glitter in the gold. Every grain flashes on its own.
  vec2 cell = floor(spot/3.5);
  float grain = hash2(cell);
  vec3 rough = normalize(n+.34*(vec3(grain,hash2(cell+5.),hash2(cell+11.))-.5));
  vec3 col = shade(world,rough,vec3(1.,.6,.17),1.,.2,.5);
  // Warm core, light from above, and a slow shine that wanders across the letters.
  float bevel = .5+.5*dot(n,normalize(vec3(-.35,.8,.45)));
  col += vec3(1.,.4,.055)*(.1+.85*bevel*bevel);
  float sweep = fract(clock*.13)*2.2-.6;
  float shine = exp(-pow((at.x+at.y*.12-sweep)*9.,2.));
  col += vec3(1.,.8,.45)*shine*(.3+1.2*bevel);
  col += vec3(1.,.9,.7)*pow(.5+.5*sin(clock*(1.5+2.*grain)+grain*90.),40.)*step(.6,grain)*4.*smoothstep(.55,.1,length(fract(spot/3.5)-.5));
  float head = exp(-abs(written-at.x)*24.)*step(written,1.15);
  col += vec3(1.,.72,.36)*head*4.;
  // Four-pointed glints sit on the metal here and there.
  vec3 glint = vec3(0.);
  vec2 tile = floor(spot/46.);
  for (int i=0; i<9; i++) {
    vec2 c = tile+vec2(float(i%3-1),float(i/3-1));
    vec2 p = (c+.2+.6*vec2(hash2(c+1.),hash2(c+2.)))*46.;
    float on = textureLod(letters,p/size,0.).z*step(p.x/size.x,written);
    float beat = pow(.5+.5*sin(clock*(.7+hash2(c+3.))+hash2(c+4.)*40.),18.);
    vec2 q = (spot-p)/34.;
    glint += (exp(-dot(q,q)*90.)*1.6+exp(-abs(q.x)*30.)*exp(-abs(q.y)*5.)+exp(-abs(q.y)*30.)*exp(-abs(q.x)*5.))*on*beat*max(0.,1.-length(q));
  }
  float cover = map.z*shown*ink;
  // A soft shadow keeps the letters readable over the reflections. It fades before the edge of the quad.
  float shadow = map.w*map.w*.72*shown*ink;
  result = vec4(col*cover+vec3(1.,.42,.1)*map.w*map.w*map.w*.05*shown*ink+vec3(1.,.86,.6)*glint*2.2*ink,1.-(1.-cover)*(1.-shadow));
}`
