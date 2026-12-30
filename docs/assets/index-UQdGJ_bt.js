(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var er=`#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`,lr=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
out vec4 result;
uniform sampler2D a, b, c;
uniform vec2 pixel;
`,ea=class{canvas;gl;buffers=[];constructor(e){this.canvas=e;let t=e.getContext(`webgl2`,{alpha:!1,antialias:!1,depth:!1,stencil:!1,powerPreference:`high-performance`});if(!t)throw Error(`WebGL2 unavailable.`);let n=t.getExtension(`EXT_color_buffer_float`),r=t.getExtension(`EXT_color_buffer_half_float`);if(!n&&!r)throw Error(`Floating-point WebGL2 textures unavailable.`);this.gl=t}target(e,t,n,r=!1){let i=this.gl,a=i.createTexture();i.bindTexture(i.TEXTURE_2D,a),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,r?i.LINEAR_MIPMAP_LINEAR:i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),i.texStorage2D(i.TEXTURE_2D,r?1+Math.floor(Math.log2(Math.max(e,t))):1,n,e,t);let o=i.createFramebuffer();if(i.bindFramebuffer(i.FRAMEBUFFER,o),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,a,0),i.checkFramebufferStatus(i.FRAMEBUFFER)!==i.FRAMEBUFFER_COMPLETE)throw Error(`GPU render target unavailable.`);i.clear(i.COLOR_BUFFER_BIT);let s={texture:a,framebuffer:o,width:e,height:t};return this.buffers.push(s),s}link(e,t){let n=this.gl,r=n.createProgram();for(let[i,a]of[[n.VERTEX_SHADER,e],[n.FRAGMENT_SHADER,t]]){let e=n.createShader(i);n.shaderSource(e,a),n.compileShader(e),n.attachShader(r,e),n.deleteShader(e)}if(n.linkProgram(r),!n.getProgramParameter(r,n.LINK_STATUS))throw Error(`Shader failed: `+n.getProgramInfoLog(r)+n.getAttachedShaders(r)?.map(e=>n.getShaderInfoLog(e)));return n.useProgram(r),r}pass(e){let t=this.gl,n=this.link(er,lr+e),r=new Map,i=e=>(r.has(e)||r.set(e,t.getUniformLocation(n,e)),r.get(e));for(let[e,n]of[`a`,`b`,`c`].entries())t.uniform1i(i(n),e);return(e,r,a={})=>{let{width:o,height:s}=e??this.canvas;t.bindFramebuffer(t.FRAMEBUFFER,e?.framebuffer??null),t.viewport(0,0,o,s),t.useProgram(n),r.forEach((e,n)=>{t.activeTexture(t.TEXTURE0+n),t.bindTexture(t.TEXTURE_2D,e)}),t.uniform2f(i(`pixel`),1/o,1/s);for(let[e,n]of Object.entries(a))t.uniform1f(i(e),n);t.drawArrays(t.TRIANGLES,0,3)}}releaseTargets(){for(let{framebuffer:e,texture:t}of this.buffers)this.gl.deleteFramebuffer(e),this.gl.deleteTexture(t);this.buffers=[]}keepTargets(){this.buffers=[]}},q=3.487,i=-.9,a=1.25,o=1.15,s=-.74,c=.78,l=.15,u=.24,d=1.75,f=.24,p=(e,t,n)=>e+(t-e)*n,m=e=>Math.min(1,Math.max(0,e)),h=e=>(e=m(e))*e*(3-2*e);function g(e,t){let n=p(1,Math.max(d,1/e),t);return{aspect:e,half:n,cy:p(0,f,t),dist:q*n}}var _=e=>c*(.02+.98*e**1.08);function v(e,t,n,r,i,l,u){let d=_(t),f=p(p(a,n,t),p(o,s,t),h(i*1.3));if(i<.001){u[0]=r*e,u[1]=f,u[2]=0;return}let m=p(r,2*Math.PI*d,h(i))/(2*Math.PI*i),g=2*Math.PI*e*i+l;u[0]=m*Math.sin(g),u[1]=f,u[2]=m*(Math.cos(g)-1)+i*(d-c)}function y(e){let t=Math.sin(e*127.1+311.7)*43758.5453;return t-Math.floor(t)}var b=48,x=.055,S=1,C=4,w=4,T=class{width=1;height=1;level=0;gx=0;gy=0;fx=0;fy=0;cells=new Float32Array(5);previous=new Float32Array(1);mask=new Float32Array(1);resize(e){let t=this.height=b,n=this.width=Math.max(8,Math.round(b*e));this.mask=new Float32Array(n*t),this.cells=new Float32Array(n*t*5),this.previous=new Float32Array(n*t)}paint({x:e,y:t,lastX:n,lastY:r,age:i}){let{width:a,height:o,mask:s}=this,c=m(1-i/S),l=n*a,u=(1-r)*o,d=e*a-l,f=(1-t)*o-u,p=Math.max(d*d+f*f,1e-4);for(let e=0;e<o;e++)for(let t=0;t<a;t++){let n=t+.5-l,r=e+.5-u,i=m((n*d+r*f)/p);s[e*a+t]=c*h((x*o+1-Math.hypot(n-d*i,r-f*i))/2)}}update(e,t,n){this.paint(n);let{width:r,height:i,cells:a,previous:o,mask:s}=this,c=Math.max(.008,e),l=i/(4*t.half),u=(e,t)=>s[Math.min(i-1,Math.max(0,t))*r+Math.min(r-1,Math.max(0,e))];for(let e=0;e<i;e++)for(let t=0;t<r;t++){let n=e*r+t,i=n*5,s=u(t,e),d=(u(t+1,e)-u(t-1,e))*l,f=(u(t,e+1)-u(t,e-1))*l,p=-(Math.max(0,s-o[n])/c)/(d*d+f*f+C);o[n]=s,a[i]=s,a[i+1]=d,a[i+2]=f,a[i+3]=Math.max(-4,Math.min(w,d*p)),a[i+4]=Math.max(-4,Math.min(w,f*p))}}read(e,t,n,r){let i=r.dist/(r.dist-n)/r.half,a=m(e*i/r.aspect*.5+.5)*(this.width-1),o=m((t-r.cy)*i*.5+.5)*(this.height-1),s=Math.min(this.width-2,Math.floor(a)),c=Math.min(this.height-2,Math.floor(o));if(s<0||c<0)return;let l=a-s,u=o-c,d=this.cells,f=(c*this.width+s)*5,p=f+this.width*5,h=(1-l)*(1-u),g=l*(1-u),_=(1-l)*u,v=l*u;this.level=d[f]*h+d[f+5]*g+d[p]*_+d[p+5]*v,this.gx=d[f+1]*h+d[f+6]*g+d[p+1]*_+d[p+6]*v,this.gy=d[f+2]*h+d[f+7]*g+d[p+2]*_+d[p+7]*v,this.fx=d[f+3]*h+d[f+8]*g+d[p+3]*_+d[p+8]*v,this.fy=d[f+4]*h+d[f+9]*g+d[p+4]*_+d[p+9]*v}},E=1.9,D=.55,O=.7,k=3.4,A=.7,j=.9,M=3.4,N=.55,P=1.7,F=.3,I=.5,ee=1.2,te=1.75,ne=.45,re=2.2,ie=.03,ae=3,oe=.8,se=6,ce=2,le=.16,ue=1.5,de=3,et=9,tt=o+l*.95,nt=class{phase=`play`;hits=0;roll=0;zoom=0;spin=0;lit=0;crown=0;burst=0;greeting=0;ink=0;star={x:.35,y:1.35,z:u,vx:-.25,vy:0,turn:.3,turning:-1,glow:1};time=0;cooldown=1;from={x:0,y:0,z:0};update(e,t,n){this.time+=e,this.burst=0,this.phase===`play`?this.play(e,t,n):this.phase===`crown`?this.fly(e):this.phase===`show`?(this.spin+=le*e,this.star.glow=1+.15*Math.sin(this.time*1.7),this.time>=5&&(this.greeting+=e,this.ink=1),this.time>30&&this.release()):this.unroll(e,n)}enter(e){this.phase=e,this.time=0}play(e,t,n){let{star:r}=this;this.move(e,n),this.cooldown-=e,this.cooldown<=0&&this.hits<7&&this.touch(t,n);let i=m(this.hits/7)**+re,a=(i-this.roll)*(1-Math.exp(-1.7*e));this.roll=i>this.roll?Math.min(i,this.roll+Math.max(a,ie*e)):this.roll+a,this.roll>=1&&(this.from={x:r.x,y:r.y,z:r.z},this.enter(`crown`))}touch(e,t){let{star:n}=this,r=0,i=0,a=0,o=0,s=0;for(let[c,u]of[[0,0],[1,0],[-1,0],[0,1],[0,-1]])e.read(n.x+c*l,n.y+u*l,n.z,t),r=Math.max(r,e.level),i+=e.gx,a+=e.gy,Math.hypot(e.fx,e.fy)>Math.hypot(o,s)&&(o=e.fx,s=e.fy);if(r<F)return;let c=Math.hypot(i,a),u=c>.5?-i/c:Math.random()*2-1,d=c>.5?-a/c:0;n.vx=n.vx*.3+u*ee+o*ne,n.vy=Math.max(te*.6,te+d*ee*.5+s*ne),n.turning=-n.vx*4+(Math.random()-.5)*3,n.glow=1.6,this.cooldown=I,this.hits++,this.burst=1}move(e,t){let{star:n}=this,r=t.dist/(t.dist-n.z),a=t.aspect*t.half/r-l,o=t.cy+t.half/r-l,s=i+l*.88;n.vy-=E*e;let c=Math.exp(-.25*e);n.vx*=c,n.vy*=c;let u=Math.hypot(n.vx,n.vy);u>k&&(n.vx*=k/u,n.vy*=k/u),n.x+=n.vx*e,n.y+=n.vy*e,Math.abs(n.x)>a*A&&(n.vx-=Math.sign(n.x)*j*e),Math.abs(n.x)>a&&(n.x=Math.sign(n.x)*a,n.vx=-Math.sign(n.x)*Math.abs(n.vx)*O),n.y>o&&n.vy>0&&(n.vy*=-.7),n.y<s&&(n.y=s,n.vy=n.vy<-.2?-n.vy*D:0,n.vx*=Math.exp(-1.6*e),n.turning=p(n.turning,-n.vx/l,1-Math.exp(-8*e))),n.turn+=n.turning*e;let d=m(Math.hypot(n.vx,n.vy)/1.3),f=this.phase===`play`?p(N,P,(.5+.5*Math.sin(this.time*M))**2):0,h=Math.max(.1+.9*d,f);n.glow=p(n.glow,h,1-Math.exp(-(h>n.glow?8:3)*e))}fly(e){let{star:t}=this;this.zoom=h(this.time/ae);let n=m((this.time-oe)/se),r=h(n),i=p(s+.1,tt,r),a=(_(m((o-i)/(o-s)))+.24)*(1-h((r-.88)/.12)),l=r*ce*2*Math.PI,u=h(n*5),d=p(this.from.x,a*Math.sin(l),u),f=p(this.from.z,a*Math.cos(l)-c,u),g=p(this.from.y,i,u);t.vx=(d-t.x)/Math.max(e,.001),t.vy=(g-t.y)/Math.max(e,.001),t.x=d,t.y=g,t.z=f,t.turn=p(t.turn%(2*Math.PI),0,1-Math.exp(-2.5*e)),t.glow=p(t.glow,n>0?1.3:.5,1-Math.exp(-3*e)),this.crown=h((n-.85)/.15),this.lit=Math.max(this.lit,u*m((i-s)/(o-s))),n>=1&&(t.vx=t.vy=t.turn=0,this.burst=3,this.lit=1,this.enter(`show`))}release(){let{star:e}=this;e.vx=Math.random()<.5?-.7:.7,e.vy=1.1,e.turning=-e.vx*3,this.spin=Math.atan2(Math.sin(this.spin),Math.cos(this.spin)),this.enter(`unroll`)}unroll(e,t){this.star.z=p(this.star.z,u,1-Math.exp(-4*e)),this.move(e,t),this.crown=Math.max(0,this.crown-2*e),this.ink=1-m(this.time/ue),this.lit=1-m(this.time/de),this.spin*=Math.exp(-1.2*e);let n=(this.time-de*.6)/et;this.roll=1-h(n),this.zoom=1-h(n*1.4),n>=1&&(this.greeting=this.hits=this.roll=this.zoom=this.spin=0,this.cooldown=I,this.enter(`play`))}},rt=20,it=44,at=90,ot=420,st=1.12,L=4,ct=2,lt=5,ut=1.6,dt=60,en=.9,tn=5,nn=.3,R=1.5,rn=9,an=5,on=3,sn=.34,cn=13,ln=9,un=class{count=0;data=new Float32Array;width=0;velocity=new Float32Array;goal=new Float32Array;force=new Float32Array;rest=new Float32Array;bottom=new Float32Array;layer=new Float32Array;point=new Float32Array(3);resize(e,t){this.width=2*e*st,this.count=Math.round(Math.min(ot,Math.max(at,this.width*it)));let n=this.count*26;this.data=new Float32Array(n*4),this.velocity=new Float32Array(n*3),this.goal=new Float32Array(n*3),this.force=new Float32Array(n*3),this.rest=new Float32Array(n),this.bottom=Float32Array.from({length:this.count},(e,t)=>-.62-.22*y(t)-.05*Math.sin(t*.21)),this.layer=Float32Array.from({length:this.count},(e,t)=>-y(t+.5)*nn),this.aim(t);for(let e=0;e<n;e++)this.data.set(this.goal.subarray(e*3,e*3+3),e*4)}across(e){return(e+.5)/this.count-.5}depth(e,t){return this.layer[e]*p(1,.12,t)}aim({roll:e,spin:t}){let{goal:n,rest:r,point:i}=this;for(let a=0;a<this.count;a++){let o=this.across(a),s=this.depth(a,e);for(let c=0;c<26;c++){let l=a*26+c;v(o,c/25,this.bottom[a],this.width,e,t,i),n[l*3]=i[0],n[l*3+1]=i[1],n[l*3+2]=i[2]+s*Math.min(1,c*.2),c&&(r[l]=Math.hypot(n[l*3]-n[l*3-3],n[l*3+1]-n[l*3-2],n[l*3+2]-n[l*3-1]))}}}update(e,t,n,r,i){this.aim(n);let{data:a,velocity:o,goal:s,force:c,rest:l,count:u}=this,{roll:d,star:f}=n,m=d*d,g=p(ut,dt,m),_=p(1,on,m),v=Math.exp(-1.1*e),y=1-Math.exp(-9*e),b=i.dist/(i.dist-f.z),x=f.x*b,S=(f.y-i.cy)*b,C=Math.hypot(f.vx,f.vy),w=ln*Math.min(1,C);for(let e=0;e<u;e++)for(let o=1;o<26;o++){let s=e*26+o,l=s*4,u=s*3,g=a[l],b=a[l+1],C=a[l+2],T=(1-.8*m)*o/26,E=Math.sin(t*.7+g*1.9+o*.12)*.1*T,D=0,O=Math.sin(t*.9+g*3.1-o*.2)*.16*T,k=0,A=1-h((-C-.35)/.5)*Math.min(1,d*4);if(A>.01){if(r.read(g,b,C,i),r.level>.02){let e=r.level*A*_;E+=(-r.gx*R+r.fx*rn)*e,D+=(-r.gy*R*.3+r.fy*rn*.4)*e,O-=an*e,k=Math.min(1,r.level*A*(.35+.5*Math.hypot(r.fx,r.fy)))}let e=i.dist/(i.dist-C),t=x-g*e,a=S-(b-i.cy)*e,o=Math.exp(-(t*t+a*a)/(sn*sn))*A*(1-n.crown);o>.01&&(E+=(f.vx*cn+t*w*4)*o,D+=(f.vy*cn*.4+a*w)*o,k=Math.max(k,o*f.glow*1.3))}c[u]=E,c[u+1]=D-lt*(1-m),c[u+2]=O,a[l+3]=Math.max(a[l+3]*v,p(a[l+3],k,y))}let T=e/L,E=Math.exp(-p(en,tn,m)*T);for(let e=0;e<L;e++)for(let e=0;e<u;e++){let t=e*26;for(let e=0;e<3;e++)a[t*4+e]=s[t*3+e];for(let e=1;e<26;e++){let n=(t+e)*4,r=(t+e)*3;for(let e=0;e<3;e++)o[r+e]=(o[r+e]+(c[r+e]+(s[r+e]-a[n+e])*g)*T)*E,a[n+e]+=o[r+e]*T}for(let e=0;e<ct;e++)for(let e=1;e<26;e++){let n=(t+e)*4,r=n-4,i=(t+e)*3,s=a[n]-a[r],c=a[n+1]-a[r+1],u=a[n+2]-a[r+2],d=Math.sqrt(s*s+c*c+u*u)||1e-6,f=(d-l[t+e])/d,p=e===1?1:.5,m=1-p;a[n]-=s*f*p,a[n+1]-=c*f*p,a[n+2]-=u*f*p,a[r]+=s*f*m,a[r+1]+=c*f*m,a[r+2]+=u*f*m,o[i]-=s*f*p/T,o[i+1]-=c*f*p/T,o[i+2]-=u*f*p/T,o[i-3]+=s*f*m/T,o[i-2]+=c*f*m/T,o[i-1]+=u*f*m/T}}}motion(e){let t=e*26+rt,n=this.velocity;return{speed:Math.hypot(n[t*3],n[t*3+1],n[t*3+2]),x:this.data[t*4]}}sample(e,t,n,r){let i=Math.min(this.count-1,Math.max(0,Math.round((e+.5)*this.count-.5))),a=t*25,o=Math.min(24,Math.floor(a)),s=a-o,c=(i*26+o)*4;for(let e=0;e<4;e++)r[e]=p(this.data[c+e],this.data[c+4+e],s);r[2]-=this.depth(i,n)}},z={body:0,gold:1,velvet:2},B=2*Math.PI;function V([e,t,n]){let r=Math.hypot(e,t,n)||1;return[e/r,t/r,n/r]}var dn=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],e=class{data=[];grid(e,t,n,r){let i=(e,t)=>{let{p:i,n:a,along:o}=r(e,t);this.data.push(...i,...a,n,o)};for(let n=0;n<e;n++)for(let e=0;e<t;e++)i(n,e),i(n+1,e),i(n+1,e+1),i(n,e),i(n+1,e+1),i(n,e+1)}lathe(e,t,{sides:n=40,detail:r=5,ridges:i=0,depth:a=0,offset:o=[0,0,0]}={}){let s=e.length-1,c=t=>{let n=Math.min(s-1,Math.floor(t)),r=t-n,i=t=>e[Math.min(s,Math.max(0,t))],a=e=>{let[t,a,o,s]=[i(n-1)[e],i(n)[e],i(n+1)[e],i(n+2)[e]];return .5*(2*a+(o-t)*r+(2*t-5*a+4*o-s)*r*r+(3*a-t-3*o+s)*r*r*r)};return[Math.max(0,a(0)),a(1)]},l=s*r,u=(e,t)=>{let[l,u]=c(Math.min(s,Math.max(0,e/r))),d=t/n*B,f=l*(1+a*Math.cos(d*i));return[f*Math.sin(d)+o[0],u+o[1],f*Math.cos(d)+o[2]]};return this.grid(l,n,t,(e,t)=>{let o=u(e,t),l=t/n*B,d=c(Math.max(0,(e-.3)/r)),f=c(Math.min(s,(e+.3)/r)),p=f[0]-d[0],m=f[1]-d[1],h=i?a*i*Math.sin(l*i):0,g=[Math.cos(l),0,-Math.sin(l)];return{p:o,n:V([-m*Math.sin(l)-m*h*g[0],p,-m*Math.cos(l)-m*h*g[2]]),along:o[1]}}),this}tube(e,t,n,r,i,{sides:a=12,taper:o=0,closed:s=!1,width:c=e=>1}={}){let l=1/t,u=t=>{let n=e=>s?(e+1)%1:Math.min(1,Math.max(0,e)),r=e(n(t-l*.5)),i=e(n(t+l*.5));return dn([0,0,1],V([i[0]-r[0],i[1]-r[1],i[2]-r[2]]))};return this.grid(t,a,i,(t,i)=>{let s=t*l,d=e(s),f=u(s),p=i/a*B,m=Math.sqrt(Math.max(1e-4,1-o*Math.abs(2*s-1)**6))*c(s),h=Math.cos(p),g=Math.sin(p);return{p:[d[0]+f[0]*h*n*m,d[1]+f[1]*h*n*m,d[2]+g*r*m],n:V([f[0]*h/n,f[1]*h/n,g/r]),along:s}}),this}cap(e,t=.17){return this.lathe([[t*1.12,e-.03],[t*1.12,e+.02],[t,e+.04],[t*.95,e+.17],[t*.7,e+.2],[0,e+.2]],z.gold,{sides:48,detail:3,ridges:12,depth:.05}),this.tube(t=>[Math.sin(t*B)*.09,e+.28+Math.cos(t*B)*.1,0],20,.018,.018,z.gold,{sides:6,closed:!0}),this}bow(e,t,n){for(let r of[-1,1])this.tube(i=>[r*n*i*.92,e+n*.24*Math.sin(i*2.2),t+n*.05*Math.sin(i*3)],20,n*.31,n*.15,z.velvet,{sides:16,width:e=>.22+.78*Math.sin(Math.min(1,.06+e*.94)*Math.PI)**.6-.2*e}),this.tube(i=>[r*n*(.06+.5*i+.08*Math.sin(i*5)),e-.95*i*n,t+n*.03*Math.sin(i*6)],16,n*.12,n*.03,z.velvet,{sides:10,width:e=>.6+.5*e});return this.lathe([[0,.17],[.12,.12],[.17,0],[.12,-.12],[0,-.17]].map(([e,t])=>[e*n,t*n]),z.velvet,{sides:14,detail:3,offset:[0,e,t]}),this}facet(e,t,n,r,i){let a=V(dn([t[0]-e[0],t[1]-e[1],t[2]-e[2]],[n[0]-e[0],n[1]-e[1],n[2]-e[2]]));a[0]*r[0]+a[1]*r[1]+a[2]*r[2]<0&&(a=[-a[0],-a[1],-a[2]]);for(let r of[e,t,n])this.data.push(...r,...a,i,Math.hypot(r[0],r[1]))}star(e,t){let n=(t,n,r)=>{let i=(t%2?e:1)*n,a=t/10*B;return[Math.sin(a)*i,Math.cos(a)*i,r]};for(let e of[1,-1])for(let r=0;r<10;r++){let i=n(r,.9,e*.055),a=n(r+1,.9,e*.055),o=n(r,1,0),s=n(r+1,1,0),c=[0,0,e];this.facet([0,0,e*t],i,a,c,z.body);let l=[i[0]+a[0],i[1]+a[1],e*.4];this.facet(i,o,s,l,z.gold),this.facet(i,s,a,l,z.gold)}return this}snowflake(){for(let e=0;e<6;e++){let t=e/6*B,n=(e,n)=>[Math.sin(t)*e+Math.cos(t)*n,Math.cos(t)*e-Math.sin(t)*n,0],r=(e,t,n)=>this.tube(n=>[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,0],6,.055*n,.075*n,z.body,{sides:4,taper:1});r([0,0,0],n(1,0),1);for(let e of[-1,1])r(n(.42,0),n(.68,e*.27),.8),r(n(.68,0),n(.88,e*.2),.7),r(n(.2,0),n(.32,e*.16),.7)}return this}},tr={ball:new e().lathe((e=>Array.from({length:13},(t,n)=>[Math.sin(n/e*Math.PI),Math.cos(n/e*Math.PI)]))(12),z.body,{sides:48,detail:2}).cap(.98),finial:new e().lathe([[0,.98],[.2,.94],[.34,.8],[.26,.66],[.5,.52],[.78,.24],[.8,-.05],[.6,-.36],[.32,-.6],[.2,-.78],[.24,-.88],[.12,-1.02],[.05,-1.4],[0,-1.75]],z.body,{sides:48,detail:4,ridges:12,depth:.018}).cap(.96,.14),bell:new e().lathe([[0,.92],[.2,.9],[.42,.74],[.52,.42],[.58,.05],[.72,-.35],[.96,-.62],[1.02,-.7],[.98,-.76],[.88,-.7],[.66,-.36],[.5,.05],[.4,.5],[0,.7]],z.gold,{sides:48,detail:4}).lathe([[0,.2],[.14,.14],[.2,0],[.14,-.14],[0,-.2]],z.gold,{sides:18,detail:3,offset:[0,-.78,0]}).bow(.98,.3,.8).cap(.9,.1),cane:new e().tube(e=>{if(e<.62)return[.36,-1.15+e/.62*1.75,0];let t=(e-.62)/.38*Math.PI*1.08;return[.36*Math.cos(t),.6+.36*Math.sin(t)*1.1,0]},56,.17,.17,z.body,{sides:16,taper:1}).bow(.1,.24,.62),star:new e().star(.46,.3),flake:new e().snowflake().cap(1,.08)},nr=1.32,H={glass:0,satin:1,glitter:2,stripes:3,painted:4,gold:5,cane:6,crystal:7,star:9},rr=78,ir=4,ar=3,or=9,sr=.62,cr=.61803399,t={red:[.72,.006,.012],gold:[1,.56,.12],green:[.005,.27,.05],blue:[.008,.045,.6],violet:[.2,.012,.42],silver:[.82,.88,.95]},U=[{mesh:`ball`,finish:H.glass,color:t.red,size:.07},{mesh:`finial`,finish:H.glass,color:t.gold,size:.056},{mesh:`ball`,finish:H.painted,color:t.blue,size:.068},{mesh:`bell`,finish:H.gold,color:t.gold,size:.058},{mesh:`ball`,finish:H.stripes,color:t.red,size:.064},{mesh:`flake`,finish:H.crystal,color:t.silver,size:.066},{mesh:`ball`,finish:H.glass,color:t.green,size:.066},{mesh:`cane`,finish:H.cane,color:t.red,size:.082},{mesh:`ball`,finish:H.glitter,color:t.gold,size:.06},{mesh:`finial`,finish:H.painted,color:t.red,size:.054},{mesh:`ball`,finish:H.satin,color:t.violet,size:.064},{mesh:`star`,finish:H.glass,color:t.red,size:.064},{mesh:`ball`,finish:H.painted,color:t.red,size:.074}],ur=[{kind:{mesh:`ball`,finish:H.glass,color:t.red,size:.044},u:-.05,s:.1},{kind:{mesh:`ball`,finish:H.glitter,color:t.gold,size:.038},u:.13,s:.055},{kind:{mesh:`ball`,finish:H.painted,color:t.blue,size:.044},u:.3,s:.105},{kind:{mesh:`ball`,finish:H.glass,color:t.green,size:.04},u:.48,s:.06},{kind:{mesh:`ball`,finish:H.satin,color:t.violet,size:.042},u:-.24,s:.06}],dr=class{batches=new Map;items=[];point=new Float32Array(4);placed=!1;constructor(){let e=new Map,t=(t,n,r,i)=>{let a=e.get(t.mesh)??0,o=this.items.length;e.set(t.mesh,a+1),this.items.push({kind:t,slot:a,u:n,s:r,size:i,yaw:(y(o+3)-.5)*1.2,seed:y(o+5),x:0,y:0,z:0,vx:0,vy:0,vz:0})};for(let e=0;e<rr;e++){let n=U[(e+Math.floor(e/U.length)*ir)%U.length];t(n,e*cr%1-.5,p(.2,.93,((e+.5)/rr)**.62),n.size*(.85+.35*y(e+9)))}for(let{kind:e,u:n,s:r}of ur)t(e,n,r,e.size);for(let[t,n]of e)this.batches.set(t,new Float32Array(n*12))}reset(){this.placed=!1}update(e,t,n,r,i,a){let{point:o}=this,s=p(Math.min(1,Math.max(sr,a.aspect)),1,n.roll);for(let c of this.items){let{u:l}=c,u=c.size*s;r.sample(l,c.s,n.roll,o);let d=2*Math.PI*l*n.roll+n.spin,f=h(n.roll*1.5),m=u*(nr+.35),g=u*p(.9,.8,f)+m*.3*f+.012,_=o[0]+Math.sin(d)*g,v=o[1],y=o[2]+Math.cos(d)*g;this.placed||(c.x=_,c.y=v-m,c.z=y,c.vx=c.vy=c.vz=0);let b=+(y>-.78*.8);i.read(c.x,c.y,c.z,a);let x=i.level*b,S=(-i.gx*ar+i.fx*or)*x+Math.sin(t*.8+c.seed*40)*.12,C=-6+i.fy*or*.4*x,w=Math.sin(t*.6+c.seed*70)*.1,T=Math.exp(-1.5*e);c.vx=(c.vx+S*e)*T,c.vy=(c.vy+C*e)*T,c.vz=(c.vz+w*e)*T;let E=c.x+c.vx*e,D=c.y+c.vy*e,O=c.z+c.vz*e,k=E-_,A=D-v,j=O-y,M=Math.hypot(k,A,j)||1,N=k/M,P=A/M,F=j/M;E=_+N*m,D=v+P*m,O=y+F*m,e>0&&(c.vx=(E-c.x)/e,c.vy=(D-c.y)/e,c.vz=(O-c.z)/e),c.x=E,c.y=D,c.z=O;let I=d+c.yaw+Math.sin(t*.5+c.seed*30)*.35;this.write(c,u,-N,-P,-F,I)}this.placed=!0}write({kind:e,slot:t,x:n,y:r,z:i},a,o,s,c,l){let u=this.batches.get(e.mesh),d=t*12,f=1+s,p=Math.hypot(c,o,f)||1,m=c/p,h=-o/p,g=f/p,_=Math.sin(l/2),v=Math.cos(l/2);u[d]=n,u[d+1]=r,u[d+2]=i,u[d+3]=a,u[d+4]=m*v-h*_,u[d+5]=g*_,u[d+6]=h*v+m*_,u[d+7]=g*v,u.set(e.color,d+8),u[d+11]=e.finish}},W=900,ei=170,ti=.5,ni=240,ri=.12,ii=90,ai=.55,oi=class{data=new Float32Array(W*8);count=W;motion=new Float32Array(W*5);next=1;owed=0;flare=0;emit(e,t,n,r=l){let i=this.next;this.next=(i+1)%W||1;let a=Math.random()*2*Math.PI,o=Math.sqrt(Math.random())*r*.8,s=i*8,c=i*5;this.data[s]=e.x+Math.cos(a)*o,this.data[s+1]=e.y+Math.sin(a)*o,this.data[s+2]=e.z+(Math.random()-.5)*.1,this.data[s+7]=Math.random();let u=t*(.2+Math.random());this.motion[c]=Math.cos(a)*u+e.vx*.25,this.motion[c+1]=Math.sin(a)*u+e.vy*.25,this.motion[c+2]=(Math.random()-.4)*u,this.motion[c+3]=this.motion[c+4]=n*(.4+Math.random())}write(e,t){for(this.owed+=ni*t;this.owed>=1;)this.owed--,this.emit(e,.3,1.2,ri)}update(e,t){let{star:n}=t;for(this.owed+=ei*(t.phase===`show`?.12:Math.min(1.5,Math.max(.2,Math.hypot(n.vx,n.vy))))*e;this.owed>=1;)this.owed--,this.emit(n,.12,1.1);for(let e=0;e<t.burst*ii;e++)this.emit(n,t.burst>1?1.5:.8,1.3);this.flare+=((t.phase===`play`?n.glow:0)-this.flare)*(1-Math.exp(-10*e));let r=this.flare;this.data.set([n.x,n.y,n.z+.12,r>.02?ti*(.7+.3*r):0,r*.15,r*.085,r*.025,0]);let a=Math.exp(-1.4*e);for(let t=1;t<W;t++){let n=t*8,r=t*5,o=this.motion[r+3]-=e;if(o<=0){this.data[n+3]=0;continue}let s=o/this.motion[r+4];this.motion[r]*=a,this.motion[r+1]=(this.motion[r+1]-ai*e)*a,this.motion[r+2]*=a,this.data[n]+=this.motion[r]*e;let c=this.data[n+1];this.data[n+1]=Math.max(c<-.9?-1/0:i,c+this.motion[r+1]*e),this.data[n+2]+=this.motion[r+2]*e;let l=this.data[n+7],u=s*(1.5+2.5*(.5+.5*Math.sin(o*(18+l*30)))**4);this.data[n+3]=.006+.016*l*l,this.data[n+4]=u,this.data[n+5]=u*(.45+.3*s),this.data[n+6]=u*(.1+.35*s*s)}}},G=60,si=7,ci=11,li=3,ui=1e4,K=`200px 'Great Vibes', cursive`;function di(e,t,n){let r=e.map(e=>e>0?ui:0),i=(e,i,a,o)=>{let s=(o,s,c)=>{let l=i+o,u=a+s;l>=0&&l<t&&u>=0&&u<n&&(r[e]=Math.min(r[e],r[u*t+l]+c))};s(-o,0,1),s(0,-o,1),s(-o,-o,1.414),s(o,-o,1.414)};for(let e=0;e<t*n;e++)i(e,e%t,Math.floor(e/t),1);for(let e=t*n-1;e>=0;e--)i(e,e%t,Math.floor(e/t),-1);return r}var n=e=>e.toFixed(5),r=`
float hash(float n) { return fract(sin(n*127.1+311.7)*43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
`,ta=`
${r}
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
}`,J=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec3 eye;
uniform float aspect, mirror, clock, lit, roll, spin, starTurn;
uniform vec4 star;
uniform sampler2D sim, room, live;
const float PI = 3.1415927;
const float FLOOR = ${n(i)};
const float NEAR = .1, FAR = 30.;
const vec3 GOLD = vec3(1.,.62,.2);
${r}
vec4 clip(vec3 p, float flip) {
  if (flip>.5) p.y = 2.*FLOOR-p.y;
  vec3 v = p-eye;
  return vec4(v.x*${n(q)}/aspect,v.y*${n(q)},-v.z>0. ? (v.z*(FAR+NEAR)+2.*FAR*NEAR)/(NEAR-FAR) : v.z,-v.z);
}
vec4 project(vec3 p) { return clip(p,mirror); }
vec3 viewer() { return mirror>.5 ? vec3(eye.x,2.*FLOOR-eye.y,eye.z) : eye; }
float heightShare(float y) { return clamp((y-(${n(s)}))/(${n(o-s)}),0.,1.); }
// Lights below the climbing star shine in colour, with a bright front.
float festive(float y) { return lit<=0. ? 0. : smoothstep(0.,.06,lit*1.07-heightShare(y)); }
vec3 bulb(float h) {
  return h<.2 ? vec3(1.,.09,.05) : h<.4 ? vec3(.08,.75,.16) : h<.6 ? vec3(.1,.28,1.) : h<.82 ? vec3(1.,.52,.1) : vec3(.95,.2,.7);
}
`,Y=`${J}
layout(location=0) out vec4 result;

vec2 roomUv(vec3 d) { return vec2(atan(d.x,d.z)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.1415927+.5); }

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
`,na=`
uniform float beadSize, pixelSize;
struct Bead { vec3 at; float size, energy, big, seed; };
vec3 node(int k, int row) { return texelFetch(sim,ivec2(clamp(k,0,25),row),0).xyz; }
Bead beadAt(int row, int bead) {
  Bead o;
  float t = (float(bead)+hash(float(row)*1.31))/${n(124)}*${n(25)};
  int k = int(t);
  float f = t-float(k);
  vec3 a = node(k-1,row), b = node(k,row), c = node(k+1,row), d = node(k+2,row);
  o.at = .5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);
  o.energy = mix(texelFetch(sim,ivec2(k,row),0).w,texelFetch(sim,ivec2(min(k+1,25),row),0).w,f);
  o.seed = hash(float(row*124+bead)*.0137+float(row));
  int place = (bead+row*3)%7;
  o.big = place==0 ? 1. : 0.;
  o.size = beadSize*(place==0 ? 1.95 : place%2==0 ? .72 : .9)*mix(1.,.62+.38*float(bead)/${n(124)},roll);
  o.size = max(o.size,pixelSize*(eye.z-o.at.z)*.75);
  return o;
}
`,ra=`
float turning(vec3 at, float seed) { return seed*6.283+at.x*31.+at.z*47.+clock*(.25+.35*seed); }
float flashing(float turn, float seed) { return pow(.5+.5*sin(turn*3.+seed*40.),26.); }
`,ia=`${J}
${na}
out vec2 q;
flat out vec3 world;
flat out vec4 look;
flat out float seed;
void main() {
  int id = gl_VertexID/6;
  int row = id/124;
  Bead bead = beadAt(row,id%124);
  world = bead.at;
  seed = bead.seed;
  float strand = mix(.4,1.,hash(float(row)*2.17+.3));
  look = vec4(bead.energy,bead.big,festive(world.y),mix(strand,1.,.7*lit)*(1.-.75*smoothstep(-.12,1.3,-world.z)));
  vec2 corner = vec2[6](vec2(-1.,-1.),vec2(1.,-1.),vec2(1.,1.),vec2(-1.,-1.),vec2(1.,1.),vec2(-1.,1.))[gl_VertexID%6];
  q = corner*1.08;
  gl_Position = project(world+vec3(q*bead.size,0.));
}`,aa=`${Y}
${ra}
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
}`,oa=`${J}
${na}
${ra}
out vec2 q;
flat out vec3 color;
void main() {
  int id = gl_VertexID/6;
  int row = id/18;
  int bead = (id%18)*7+(7-(row*3)%7)%7;
  gl_Position = vec4(2.,2.,2.,1.);
  if (bead>=124) return;
  Bead stone = beadAt(row,bead);
  float flash = flashing(turning(stone.at,stone.seed),stone.seed);
  // Only some stones throw a glint, and none on the far side of the tree.
  if (flash<.25 || hash(stone.seed*53.)<.45 || stone.at.z<-.95) return;
  vec3 tint = mix(vec3(.7,.86,1.),vec3(1.,.86,.62),stone.seed);
  color = mix(tint,GOLD*1.4,clamp(stone.energy,0.,1.))*flash*.85*(1.-.55*lit);
  vec2 corner = vec2[6](vec2(-1.,-1.),vec2(1.,-1.),vec2(1.,1.),vec2(-1.,-1.),vec2(1.,1.),vec2(-1.,1.))[gl_VertexID%6];
  q = corner;
  gl_Position = project(stone.at+vec3(corner*stone.size*(2.+3.5*flash),.02));
}`,sa=`${J}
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
}`,ca=`${Y}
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
  if (part.x>${n(z.velvet-.5)}) {
    vec3 V = normalize(viewer()-world);
    float rim = pow(1.-abs(dot(n,V)),2.);
    col = shade(world,n,vec3(.62,.01,.02),0.,.45,.35)+vec3(.5,.03,.04)*rim*.5;
  } else if (finish==${H.star}) {
    vec3 sparkle = flakes(n,64.,.22);
    col = shade(world,sparkle,vec3(1.,.6,.16),1.,.2,.4);
    float ridge = (part.x>.5 ? 1.5 : .5+.5*part.y)*(.7+.5*n.y+.35*n.x);
    float shine = pow(max(0.,dot(sparkle,normalize(vec3(sin(clock*.9),cos(clock*.7),2.)))),30.);
    col += vec3(1.,.42,.06)*(.05+star.w*.95)*ridge+vec3(1.,.85,.55)*shine*(.3+star.w*.8);
  } else if (part.x>.5 || finish==${H.gold}) {
    vec3 metal = vec3(1.,.63,.22);
    if (part.x>.5) col = shade(world,n,metal,1.,.16,0.);
  } else if (finish==${H.glass}) {
    // Mirror glass, tinted, under a clear layer.
    col = shade(world,n,base,1.,.05,1.)+shade(world,n,base,0.,.6,0.)*.16;
  } else if (finish==${H.satin}) {
    col = shade(world,n,mix(base,vec3(1.),.04),.8,.36,.1)+shade(world,n,base,0.,.8,0.)*.4;
  } else if (finish==${H.glitter}) {
    col = shade(world,flakes(n,34.,.75),base,1.,.18,.2)+base*.05;
  } else if (finish==${H.stripes}) {
    float band = fract((longitude/6.2831853)*6.+local.y*.55);
    float edge = fwidth(longitude*.95+local.y*.55)*1.2;
    float white = band>.5 ? 1. : 0.;
    float line = smoothstep(.05,.03,min(abs(band-.5),min(band,1.-band)));
    if (edge>1.) line = 0.;
    vec3 candy = mix(vec3(.72,.01,.02),vec3(.92,.9,.86),white);
    col = mix(shade(world,n,candy,0.,.25,1.),shade(world,flakes(n,40.,.5),vec3(1.,.62,.2),1.,.2,.3),line);
  } else if (finish==${H.painted}) {
    // Gold bands with a zigzag and dots around the middle.
    float y = local.y;
    float zig = abs(fract(longitude/6.2831853*12.)-.5)*.34;
    float gold = smoothstep(.05,.035,abs(abs(y)-.36))+smoothstep(.055,.035,abs(y+zig-.085));
    vec2 dotAt = vec2((fract(longitude/6.2831853*12.)-.5)*.52,abs(y)-.52);
    gold = clamp(gold+smoothstep(.075,.055,length(dotAt)),0.,1.);
    vec3 glass = shade(world,n,base,1.,.07,1.)+shade(world,n,base,0.,.6,0.)*.2;
    col = mix(glass,shade(world,flakes(n,46.,.2),vec3(1.,.63,.2),1.,.25,.2)+vec3(.09,.045,.008),gold);
  } else if (finish==${H.cane}) {
    float band = fract(part.y*8.+atan(n.z,n.x)*.159155);
    vec3 candy = mix(vec3(.9,.88,.84),vec3(.75,.01,.02),smoothstep(.0,.05,band)*smoothstep(.55,.5,band));
    col = shade(world,n,candy,0.,.2,1.);
  } else {
    vec3 V = normalize(viewer()-world);
    vec3 bent = refract(-V,n,.7);
    col = shade(world,flakes(n,18.,.3),vec3(.75,.88,1.),.6,.08,1.)+textureLod(room,roomUv(bent),2.).rgb*vec3(.5,.7,.9)+vec3(.1,.16,.24);
  }
  result = vec4(col,1.);
}`,la=`
vec3 cone(float s, float angle, float lift) {
  float radius = ${n(c)}*(.02+.98*pow(s,1.08))+lift;
  return vec3(radius*sin(angle),mix(${n(o)},${n(s)},s),radius*cos(angle)-${n(c)});
}
float swag(float angle, float phase) { return .009*sin(angle*6.+phase)+.035*sin(angle+phase*2.1); }
float shown(float s) { return clamp((lit*1.25-(1.-s))*4.5,0.,1.); }
`,ua=`${J}
${la}
out vec3 world, N;
out vec2 at;
void main() {
  const int QUADS = 1080;
  int quad = gl_VertexID/6;
  int ring = quad/QUADS;
  quad %= QUADS;
  ivec2 corner = ivec2[6](ivec2(0,0),ivec2(1,0),ivec2(1,1),ivec2(0,0),ivec2(1,1),ivec2(0,1))[gl_VertexID%6];
  float s = .2+.178*float(ring);
  float along = float(quad/6+corner.x)/${n(180)};
  float v = float(quad%6+corner.y)/${n(6)}*2.-1.;
  float angle = min(along,shown(s))*2.*PI;
  float phase = float(ring)*1.7;
  float half_ = .016+.012*s;
  float level = s+swag(angle,phase);
  float puff = .036+.03*(1.-s)+.02*(1.-v*v)+.006*sin(angle*23.+phase);
  world = cone(level+v*half_,angle+spin,puff);
  N = normalize(vec3(sin(angle+spin),.38-v*.85,cos(angle+spin)));
  at = vec2(angle/(2.*PI)*floor(14.+s*34.),v);
  gl_Position = project(world);
}`,da=`${Y}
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
}`,eo=`${J}
${la}
out vec2 q;
flat out vec3 world;
void main() {
  int id = gl_VertexID/6;
  int ring = id/150;
  float s = .29+.178*float(ring);
  float along = (float(id%150)+.5)/${n(150)};
  float angle = along*2.*PI;
  world = cone(s-.02*cos(angle*9.+float(ring))+swag(angle,float(ring)*1.7+.8),angle+spin,.034);
  float size = along<shown(s) ? .009+.0065*s : 0.;
  vec2 corner = vec2[6](vec2(-1.,-1.),vec2(1.,-1.),vec2(1.,1.),vec2(-1.,-1.),vec2(1.,1.),vec2(-1.,1.))[gl_VertexID%6];
  q = corner*1.08;
  gl_Position = project(world+vec3(q*size,0.));
}`,to=`${Y}
in vec2 q;
flat in vec3 world;
void main() {
  float r = length(q);
  float cover = 1.-smoothstep(1.-fwidth(r)*1.2,1.,r);
  if (cover<.05) discard;
  result = vec4(shade(world,vec3(q,sqrt(max(0.,1.-r*r))),vec3(1.,.6,.18),1.,.12,.3),cover);
}`,no=`${J}
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position = vec4(uv*2.-1.,0.,1.);
}`,ro=`${Y}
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
}`,io=`${J}
out vec3 world;
void main() {
  vec2 corner = vec2[6](vec2(-1.,0.),vec2(1.,0.),vec2(1.,1.),vec2(-1.,0.),vec2(1.,1.),vec2(-1.,1.))[gl_VertexID];
  world = vec3(corner.x*30.,FLOOR,mix(eye.z-.2,-14.,corner.y));
  gl_Position = clip(world,0.);
}`,ao=`${Y}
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
}`,oo=`${J}
layout(location=0) in vec4 place;
layout(location=1) in vec4 paint;
out vec2 q;
flat out vec3 color;
void main() {
  q = vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  color = paint.rgb;
  gl_Position = place.w>0. ? project(place.xyz+vec3(q*place.w,0.)) : vec4(2.,2.,2.,1.);
}`,so=`${Y}
in vec2 q;
flat in vec3 color;
void main() {
  float r = length(q);
  float cross_ = exp(-abs(q.x)*22.)*exp(-abs(q.y)*3.)+exp(-abs(q.y)*22.)*exp(-abs(q.x)*3.);
  float fade = max(0.,1.-r);
  result = vec4(color*(exp(-r*r*18.)*1.5+cross_*.9)*fade,1.);
}`,co=`${J}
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
}`,lo=`${Y}
in vec2 q;
flat in float bright;
void main() {
  float r = length(q);
  result = vec4(vec3(.75,.87,1.)*bright*exp(-r*r*2.6)*max(0.,1.-r),1.);
}`,uo=`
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
}`,es=`
uniform float spread;
void main() {
  vec2 o = pixel*1.4;
  vec3 wide = texture(b,uv).rgb*4.+(texture(b,uv+vec2(o.x,0.)).rgb+texture(b,uv-vec2(o.x,0.)).rgb+texture(b,uv+vec2(0.,o.y)).rgb+texture(b,uv-vec2(0.,o.y)).rgb)*2.
    +texture(b,uv+o).rgb+texture(b,uv-o).rgb+texture(b,uv+vec2(o.x,-o.y)).rgb+texture(b,uv+vec2(-o.x,o.y)).rgb;
  result = vec4(mix(texture(a,uv).rgb,wide/16.,spread),1.);
}`,ts=`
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
}`,ns=`
vec3 film(vec3 x) { return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main() {
  vec3 col = texture(a,uv).rgb*.86+texture(b,uv).rgb*.27+texture(c,uv).rgb;
  vec2 p = uv-.5;
  col *= 1.-dot(p,p)*.55;
  col = pow(film(col*1.05),vec3(1./2.2));
  float grain = fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  result = vec4(col+(grain-.5)/255.,1.);
}`,rs=`${J}
uniform vec4 frame;
out vec2 at;
out vec3 world;
void main() {
  vec2 corner = vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vec2 screen = frame.xy+corner*frame.zw;
  at = vec2(corner.x,-corner.y)*.5+.5;
  world = vec3(screen*vec2(aspect,1.)*eye.z/${n(q)}+vec2(0.,eye.y),0.);
  gl_Position = vec4(screen,0.,1.);
}`,is=`${Y}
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
}`,as=4,os=.0088,ss=420,cs=6,ls=.62,us=1024,ds=[{text:`2027`,above:!0,fill:.94,wide:.74,start:0,time:1.8},{text:`Happy New Year`,above:!1,fill:.94,wide:1,start:1.4,time:3}],X=Float32Array.BYTES_PER_ELEMENT,ec=class extends ea{game=new nt;strands=new un;isWriting=!1;ornaments=new dr;sparks=new oi;field=new T;sceneView=g(16/9,0);shrink;grow;shafts;compose;bead;mesh;ribbon;pearl;sky;ground;spark;snow;glint;script;lines=[];models=[];empty;sparkVao;sparkBuffer;starData=new Float32Array(12);room;simulation=null;slates=[];canvasSlate;mirrorSlate;mirrored;resolved;downs=[];ups=[];rays;pixels=[1,1];samples=1;aspect=0;constructor(e){super(e);let t=this.gl;this.shrink=this.pass(uo),this.grow=this.pass(es),this.shafts=this.pass(ts),this.compose=this.pass(ns),this.bead=this.program(ia,aa),this.mesh=this.program(sa,ca),this.ribbon=this.program(ua,da),this.pearl=this.program(eo,to),this.sky=this.program(no,ro),this.ground=this.program(io,ao),this.spark=this.program(oo,so),this.snow=this.program(co,lo),this.glint=this.program(oa,so),this.script=this.program(rs,is),t.uniform1i(this.script.at(`letters`),3),this.empty=t.createVertexArray();for(let[e,t]of this.ornaments.batches)this.models.push(this.model(e,t));this.models.push(this.model(`star`,this.starData)),this.sparkVao=t.createVertexArray(),this.sparkBuffer=t.createBuffer(),t.bindVertexArray(this.sparkVao),t.bindBuffer(t.ARRAY_BUFFER,this.sparkBuffer),t.bufferData(t.ARRAY_BUFFER,this.sparks.data.byteLength,t.DYNAMIC_DRAW),this.attributes([4,4],0,8,1),t.bindVertexArray(null),t.bindBuffer(t.ARRAY_BUFFER,null),this.bakeRoom();let n=t.getInternalformatParameter(t.RENDERBUFFER,t.RGBA16F,t.SAMPLES);this.samples=Math.min(as,n[0]??0)}program(e,t){let n=this.gl,r=this.link(e,t),i=new Map,a=e=>(i.has(e)||i.set(e,n.getUniformLocation(r,e)),i.get(e));for(let[e,t]of[`sim`,`room`,`live`,`mirrorImage`].entries())n.uniform1i(a(t),e);return{at:a,use:()=>n.useProgram(r)}}attributes(e,t,n,r){let i=this.gl,a=0;e.forEach((e,o)=>{i.enableVertexAttribArray(t+o),i.vertexAttribPointer(t+o,e,i.FLOAT,!1,n*X,a*X),i.vertexAttribDivisor(t+o,r),a+=e})}model(e,t){let n=this.gl,r=n.createVertexArray(),i=n.createBuffer(),a=n.createBuffer(),o=new Float32Array(tr[e].data);return n.bindVertexArray(r),n.bindBuffer(n.ARRAY_BUFFER,i),n.bufferData(n.ARRAY_BUFFER,o,n.STATIC_DRAW),this.attributes([3,3,2],0,8,0),n.bindBuffer(n.ARRAY_BUFFER,a),n.bufferData(n.ARRAY_BUFFER,t.byteLength,n.DYNAMIC_DRAW),this.attributes([4,4,4],3,12,1),n.bindVertexArray(null),n.bindBuffer(n.ARRAY_BUFFER,null),{vao:r,instances:a,count:o.length/8,data:t}}bakeRoom(){let e=this.gl,t=this.target(us,us/2,e.RGBA16F,!0);this.pass(ta)(t,[]),this.room=t.texture,e.bindTexture(e.TEXTURE_2D,this.room),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.REPEAT),e.generateMipmap(e.TEXTURE_2D),this.keepTargets()}engrave(){let e=this.gl;this.lines=ds.map(t=>{let{width:n,height:r,data:i}=function(e){let t=document.createElement(`canvas`),n=t.getContext(`2d`,{willReadFrequently:!0});n.font=K;let r=n.measureText(e),i=t.width=Math.ceil(r.actualBoundingBoxLeft+r.actualBoundingBoxRight)+120,a=t.height=Math.ceil(r.actualBoundingBoxAscent+r.actualBoundingBoxDescent)+120;n.font=K,n.lineWidth=si,n.lineJoin=`round`;let o=G+r.actualBoundingBoxLeft,s=G+r.actualBoundingBoxAscent;n.fillText(e,o,s),n.strokeText(e,o,s);let{data:c}=n.getImageData(0,0,i,a),l=Float32Array.from({length:i*a},(e,t)=>c[t*4+3]/255),u=di(l.map(e=>e>.5?0:1),i,a),d=di(l.map(e=>+(e>.5)),i,a).map(e=>{let t=1-Math.min(1,e/ci);return Math.sqrt(1-t*t)*ci}),f=(e,t)=>d[Math.min(a-1,Math.max(0,t))*i+Math.min(i-1,Math.max(0,e))];for(let e=0;e<li;e++)d=d.map((e,t)=>{let n=t%i,r=Math.floor(t/i);return(e*4+f(n-1,r)+f(n+1,r)+f(n,r-1)+f(n,r+1))/8});let p=new Float32Array(i*a*4);for(let e=0;e<i*a;e++){let t=e%i,n=Math.floor(e/i);p[e*4]=(f(t-1,n)-f(t+1,n))/2,p[e*4+1]=(f(t,n+1)-f(t,n-1))/2,p[e*4+2]=l[e],p[e*4+3]=Math.max(0,1-u[e]/G)}return{width:i,height:a,data:p}}(t.text),{texture:a}=this.target(n,r,e.RGBA16F,!0);return e.bindTexture(e.TEXTURE_2D,a),e.texSubImage2D(e.TEXTURE_2D,0,0,0,n,r,e.RGBA,e.FLOAT,i),e.generateMipmap(e.TEXTURE_2D),{...t,texture:a,shape:n/r}}),this.keepTargets()}place({above:e,fill:t,wide:n,shape:r}){let{half:i,cy:a,aspect:u,dist:d}=this.sceneView,f=e?(o+l*2.2-a)/i*d/(d+c):(a-s+.06)/i,p=(1-f)/2,m=Math.min(p*t,n*u/r);return{y:(f+p)*(e?1:-1),height:m,width:m*r/u}}greet(e){let t=this.gl,{greeting:n,ink:r}=this.game;if(n&&r){t.disable(t.DEPTH_TEST),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA),this.begin(this.script,e,0),t.uniform1f(this.script.at(`ink`),r),t.activeTexture(t.TEXTURE3);for(let e of this.lines){let{y:r,width:i,height:a}=this.place(e);t.bindTexture(t.TEXTURE_2D,e.texture),t.uniform4f(this.script.at(`frame`),0,r,i,a),t.uniform1f(this.script.at(`written`),(n-e.start)/e.time*1.2),t.drawArrays(t.TRIANGLE_STRIP,0,4)}t.enable(t.DEPTH_TEST),t.blendFunc(t.ONE,t.ONE)}}side=e=>Math.max(-1,Math.min(1,e/(this.sceneView.aspect*this.sceneView.half)));writeDust(e){this.isWriting=!1;let{half:t,aspect:n,cy:r}=this.sceneView;for(let i of this.lines){let a=(this.game.greeting-i.start)/i.time*1.2;if(a<=0||a>=1||!this.game.greeting)continue;this.isWriting=!0;let{y:o,width:s}=this.place(i);this.sparks.write({x:(a*2-1)*s*n*t,y:o*t+r,z:0,vx:0,vy:0},e)}}slate(e,t,n){let r=this.gl,i=[],a=n?.framebuffer??r.createFramebuffer();r.bindFramebuffer(r.FRAMEBUFFER,a);let o=(a,o)=>{let s=r.createRenderbuffer();i.push(s),r.bindRenderbuffer(r.RENDERBUFFER,s),n?r.renderbufferStorage(r.RENDERBUFFER,a,e,t):r.renderbufferStorageMultisample(r.RENDERBUFFER,this.samples,a,e,t),r.framebufferRenderbuffer(r.FRAMEBUFFER,o,r.RENDERBUFFER,s)};if(n||o(r.RGBA16F,r.COLOR_ATTACHMENT0),o(r.DEPTH_COMPONENT24,r.DEPTH_ATTACHMENT),r.bindRenderbuffer(r.RENDERBUFFER,null),r.checkFramebufferStatus(r.FRAMEBUFFER)!==r.FRAMEBUFFER_COMPLETE)throw Error(`GPU render target unavailable. Check graphics acceleration.`);let s={framebuffer:a,buffers:i};return this.slates.push(s),s}releaseTargets(){let e=this.gl;for(let{framebuffer:t,buffers:n}of this.slates){e.deleteFramebuffer(t);for(let t of n)e.deleteRenderbuffer(t)}this.slates=[],this.simulation&&e.deleteTexture(this.simulation),this.simulation=null,super.releaseTargets()}resize(e,t,n){let r=this.gl;this.releaseTargets(),this.canvas.width=e,this.canvas.height=t,this.sceneView=g(n,this.game.zoom),this.pixels=[e,t],n!==this.aspect&&(this.aspect=n,this.strands.resize(n,this.game),this.ornaments.reset(),this.field.resize(n)),this.simulation=r.createTexture(),r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D,this.simulation),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.NEAREST),r.texStorage2D(r.TEXTURE_2D,1,r.RGBA32F,26,this.strands.count);let i=(e,t)=>Math.max(1,Math.round(e/2**t));this.canvasSlate=this.slate(e,t),this.resolved=this.target(e,t,r.RGBA16F),this.mirrored=this.target(i(e,1),i(t,1),r.RGBA16F,!0),this.mirrorSlate=this.slate(i(e,1),i(t,1),this.mirrored),this.downs=Array.from({length:cs},(n,a)=>this.target(i(e,a+1),i(t,a+1),r.RGBA16F)),this.ups=Array.from({length:5},(n,a)=>this.target(i(e,a+1),i(t,a+1),r.RGBA16F)),this.rays=this.target(i(e,2),i(t,2),r.RGBA16F)}upload(e){let t=this.gl,{star:n,crown:r}=this.game,i=l*(1+.19999999999999996*r),a=-n.turn/2,o=Math.sin(e*.8)*.22;this.starData.set([n.x,n.y,n.z,i,Math.sin(o)*Math.sin(a),Math.sin(o)*Math.cos(a),Math.cos(o)*Math.sin(a),Math.cos(o)*Math.cos(a),1,.6,.16,H.star]);for(let{instances:e,data:n}of this.models)t.bindBuffer(t.ARRAY_BUFFER,e),t.bufferSubData(t.ARRAY_BUFFER,0,n);t.bindBuffer(t.ARRAY_BUFFER,this.sparkBuffer),t.bufferSubData(t.ARRAY_BUFFER,0,this.sparks.data),t.bindBuffer(t.ARRAY_BUFFER,null),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,this.simulation),t.texSubImage2D(t.TEXTURE_2D,0,0,0,26,this.strands.count,t.RGBA,t.FLOAT,this.strands.data)}begin(e,t,n){let r=this.gl,{game:i,sceneView:a}=this;e.use(),r.uniform3f(e.at(`eye`),0,a.cy,a.dist),r.uniform1f(e.at(`aspect`),a.aspect),r.uniform1f(e.at(`mirror`),n),r.uniform1f(e.at(`clock`),t%3600),r.uniform1f(e.at(`lit`),i.lit),r.uniform1f(e.at(`roll`),i.roll),r.uniform1f(e.at(`spin`),i.spin),r.uniform4f(e.at(`star`),i.star.x,i.star.y,i.star.z,i.star.glow),r.uniform1f(e.at(`pixelSize`),a.half/(a.dist*this.pixels[1]))}solids(e,t){let n=this.gl;this.begin(this.mesh,e,t);for(let{vao:e,count:t,data:r}of this.models)n.bindVertexArray(e),n.drawArraysInstanced(n.TRIANGLES,0,t,r.length/12);n.bindVertexArray(this.empty),this.game.lit>0&&(this.begin(this.ribbon,e,t),n.drawArrays(n.TRIANGLES,0,32400),this.begin(this.pearl,e,t),n.drawArrays(n.TRIANGLES,0,3600)),this.begin(this.bead,e,t),n.uniform1f(this.bead.at(`beadSize`),os),n.drawArrays(n.TRIANGLES,0,this.strands.count*124*6)}dust(e,t){let n=this.gl;this.begin(this.spark,e,t),n.bindVertexArray(this.sparkVao),n.drawArraysInstanced(n.TRIANGLE_STRIP,0,4,this.sparks.count)}draw(e){let t=this.gl,[n,r]=this.pixels;for(let[e,n]of[this.simulation,this.room,this.ups[0].texture].entries())t.activeTexture(t.TEXTURE0+e),t.bindTexture(t.TEXTURE_2D,n);t.enable(t.DEPTH_TEST),t.depthFunc(t.LEQUAL),t.clearColor(0,0,0,1),t.bindFramebuffer(t.FRAMEBUFFER,this.mirrorSlate.framebuffer),t.viewport(0,0,this.mirrored.width,this.mirrored.height),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),this.solids(e,1),t.enable(t.BLEND),t.depthMask(!1),t.blendFunc(t.ONE,t.ONE),this.dust(e,1),t.disable(t.BLEND),t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,this.mirrored.texture),t.generateMipmap(t.TEXTURE_2D),t.bindFramebuffer(t.FRAMEBUFFER,this.canvasSlate.framebuffer),t.viewport(0,0,n,r),t.depthMask(!0),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),t.depthMask(!1),t.disable(t.DEPTH_TEST),t.bindVertexArray(this.empty),this.begin(this.sky,e,0),t.drawArrays(t.TRIANGLES,0,3),t.enable(t.BLEND),t.blendFunc(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA),this.begin(this.ground,e,0),t.uniform2f(this.ground.at(`pixels`),1/n,1/r),t.drawArrays(t.TRIANGLES,0,6),t.disable(t.BLEND),t.enable(t.DEPTH_TEST),t.depthMask(!0),t.enable(t.SAMPLE_ALPHA_TO_COVERAGE),this.solids(e,0),t.disable(t.SAMPLE_ALPHA_TO_COVERAGE),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE),t.depthMask(!1),t.bindVertexArray(this.empty),this.greet(e),this.begin(this.snow,e,0),t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,ss),this.begin(this.glint,e,0),t.uniform1f(this.glint.at(`beadSize`),os),t.drawArrays(t.TRIANGLES,0,this.strands.count*18*6),this.dust(e,0),t.disable(t.BLEND),t.disable(t.DEPTH_TEST),t.depthMask(!0),t.clearColor(0,0,0,0),t.bindVertexArray(null),t.bindFramebuffer(t.READ_FRAMEBUFFER,this.canvasSlate.framebuffer),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,this.resolved.framebuffer),t.blitFramebuffer(0,0,n,r,0,0,n,r,t.COLOR_BUFFER_BIT,t.NEAREST)}finish(){let{downs:e,ups:t,game:n,sceneView:r}=this;e.forEach((t,n)=>this.shrink(t,[n?e[n-1].texture:this.resolved.texture],{first:Number(n===0)}));for(let n=t.length-1;n>=0;n--)this.grow(t[n],[e[n].texture,(t[n+1]??e[n+1]).texture],{spread:ls});let i=r.dist/(r.dist-n.star.z)/r.half;this.shafts(this.rays,[t[0].texture],{starX:n.star.x*i/r.aspect*.5+.5,starY:(n.star.y-r.cy)*i*.5+.5,starGlow:n.star.glow*(.35+.75*n.crown)}),this.compose(null,[this.resolved.texture,t[0].texture,this.rays.texture])}render(e,t,n){let{game:r,field:i}=this;i.update(t,this.sceneView,n),r.update(t,i,this.sceneView);let a=this.sceneView=g(this.sceneView.aspect,r.zoom);this.strands.update(t,e,r,i,a),this.ornaments.update(t,e,r,this.strands,i,a),this.writeDust(t),this.sparks.update(t,r),this.upload(e),this.draw(e),this.finish()}},Z=[{name:`crystal-1`,hz:2277,gain:2,skip:.07},{name:`crystal-2`,hz:2245,gain:1.07,skip:0},{name:`crystal-3`,hz:2207,gain:2.6,skip:.02},{name:`crystal-4`,hz:2309,gain:1.08,skip:.19}],tc=[1175,1319,1568,1760,1976,2349,3136],nc=[2349,2637,3136,3520,3951,4699],rc=1.1,ic=3,ac=2,oc=1.4,sc=.891,cc=2.2,lc=1.1,uc=.4,dc=.15,el=.3,tl=2,nl=.05,rl=.16,il=class{context=new AudioContext;out=this.context.createDynamicsCompressor();buffers=new Map;ambience;writing;hits=0;fresh=0;phase=`play`;wait=0;constructor(){this.out.connect(this.context.destination);for(let e of[`ambience`,`fly`,`tree-lit`,`writing`,...Z.map(e=>e.name)])this.load(e);let e=()=>{!document.hidden&&this.context.state!==`running`&&this.context.resume().catch(()=>{})};for(let t of[`pointerdown`,`pointerup`,`keydown`])addEventListener(t,e);document.addEventListener(`visibilitychange`,()=>document.hidden?this.context.suspend():e())}async load(e){try{let t=await fetch(`./sounds/${e}.mp3`);if(!t.ok)throw Error(`${e}: ${t.status}`);this.buffers.set(e,await this.context.decodeAudioData(await t.arrayBuffer()))}catch(e){console.error(e)}}play(e,{gain:t,rate:n=1,skip:r=0,pan:i=0,loop:a=!1}){let o=this.buffers.get(e);if(!o)return;let{context:s}=this,c=s.createBufferSource(),l=s.createGain(),u=s.createStereoPanner();return c.buffer=o,c.loop=a,c.playbackRate.value=n,l.gain.value=t,u.pan.value=i,c.connect(l).connect(u).connect(this.out),c.start(0,r),l}crystal(e,t,n){let r=Z[Math.floor(Math.random()*Z.length)];this.play(r.name,{gain:t*r.gain,rate:e/r.hz,skip:r.skip,pan:n})}update(e,{game:t,strands:n,isWriting:r,side:i}){let{hits:a,phase:o,star:s}=t,c=o!==this.phase;if(this.fresh=a>this.hits?uc:this.fresh-e,this.hits=a,this.phase=o,this.context.state!==`running`||(this.ambience??=this.play(`ambience`,{gain:ic,loop:!0}),this.fresh>0&&a&&(this.fresh=0,this.crystal(tc[Math.min(a,tc.length)-1],rc,i(s.x)*.6)),c&&o===`crown`&&this.play(`fly`,{gain:oc,rate:sc}),c&&o===`show`&&this.play(`tree-lit`,{gain:ac}),r&&!this.writing&&(this.writing=this.play(`writing`,{gain:cc,skip:lc,loop:!0})),!r&&this.writing&&(this.writing.gain.setTargetAtTime(0,this.context.currentTime,dc),this.writing=void 0),this.wait-=e,this.wait>0||!n.count))return;this.wait=nl;let{speed:l,x:u}=n.motion(Math.floor(Math.random()*n.count)),d=Math.min(1,l/tl);l<el||Math.random()>.25+d||this.crystal(nc[Math.floor(Math.random()*nc.length)],rl*(.25+.75*d),i(u)*.8)}},Q=document.querySelector(`canvas`),{classList:al}=document.body,$={x:.5,y:.5,lastX:.5,lastY:.5,age:1/0};function ol({clientX:e,clientY:t,isPrimary:n,type:r}){n&&($.x=e/innerWidth,$.y=t/innerHeight,(r===`pointerdown`||$.age>.25)&&($.lastX=$.x,$.lastY=$.y),$.age=0)}addEventListener(`pointerdown`,ol),addEventListener(`pointermove`,ol),Q.addEventListener(`webglcontextlost`,e=>e.preventDefault()),Q.addEventListener(`webglcontextrestored`,()=>location.reload());function sl(){let e=new ec(Q),t=new il;document.fonts.load(K,`Happy New Year 2027`).finally(()=>e.engrave());let n=``,r=1,i=0,a=0,o=s=>{let c=a?(s-a)/1e3:1/60;a=s,c<.25&&(i+=(c-i)*.03),i>.036&&(r*=.8,i=0);let{clientWidth:l,clientHeight:u}=Q,d=Math.min(devicePixelRatio,2,Math.sqrt(22e5/Math.max(1,l*u))),f=Math.max(Math.min(d,.75),d*r),p=[l,u,f].join();if(l&&u){p!==n&&(n=p,e.resize(Math.round(l*f),Math.round(u*f),l/u));let r=Math.min(.05,Math.max(.001,c));e.render(s/1e3,r,$),t.update(r,e),$.lastX=$.x,$.lastY=$.y,$.age+=r,e.game.greeting&&al.add(`greet`)}requestAnimationFrame(o)};requestAnimationFrame(o)}try{sl()}catch(e){console.error(e),al.add(`greet`,`plain`)}