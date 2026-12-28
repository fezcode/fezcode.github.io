{
const $=s=>document.querySelector(s),still=matchMedia('(prefers-reduced-motion:reduce)').matches,W=DATA.works,CATS=[...new Set(W.map(w=>w.cat))];
const FEZ='';
let cur=0;const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';');
function label(){const w=W[cur],g=W.filter(x=>x.cat===w.cat);
 $('#label').innerHTML=`<p class="cat">${w.win?FEZ+`${w.cat} of the year`:`Nominated for ${w.cat.toLowerCase()} of the year`}</p><h1 class="${w.title.length>18?'long':''}">${esc(w.title)}</h1><p class="by">${w.by?esc(w.by)+'<br>':''}${w.rel?`Released ${w.rel}, logged ${w.log}`:`Logged ${w.log}`}</p>${w.note?`<p class="note">${esc(w.note)}</p>`:''}<p class="link"><a href="${w.href}">Read the log</a></p><h2>${g.length} nominees</h2><ul>${g.map(x=>`<li><button data-w="${W.indexOf(x)}" aria-pressed="${x===w}" aria-label="${esc(x.title)}${x.win?', winner':''}"><img src="${x.src}" alt="" style="aspect-ratio:${x.sq?1:'2/3'}"></button><span>${x.win?FEZ:''}${esc(x.title)}</span></li>`).join('')}</ul>`;
 $('#cap').textContent=w.title+(w.by?', '+w.by:'');[...$('#cats').children].forEach((b,i)=>b.setAttribute('aria-current',CATS[i]===w.cat))}
$('#cats').innerHTML=CATS.map(c=>`<button data-w="${W.findIndex(w=>w.cat===c&&w.win)}">${c}</button>`).join('');

const cv=$('#gl'),gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
const HEAD=`#version 300 es
precision highp float;out vec4 o_;uniform sampler2D uA,uB,uSA,uSB;uniform vec2 uR,uC,uArt,uEye,uAim;uniform float uS,uY,uT,uMix,uUp,uRough,uHour;uniform vec3 uDrop[8];
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
`;
let U={},prog;
if(gl){const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error('SHADER',gl.getShaderInfoLog(x));return x};prog=gl.createProgram();
 gl.attachShader(prog,sh(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1);gl_Position=vec4(p,0,1);}'));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,HEAD+FRAG));gl.linkProgram(prog);gl.useProgram(prog);
 for(const n of['uA','uB','uSA','uSB','uR','uC','uArt','uEye','uAim','uS','uY','uT','uMix','uUp','uRough','uHour','uDrop'])U[n]=gl.getUniformLocation(prog,n);['uA','uB','uSA','uSB'].forEach((n,i)=>gl.uniform1i(U[n],i))}else document.body.classList.add('nogl');

const tex={};
function load(i){return tex[i]??=new Promise(ok=>{const im=new Image;im.onload=()=>{let w=im.width,h=im.height,k=Math.max(1,Math.min(4,1100/h));const wide=w/h>2;const c=document.createElement('canvas'),x=c.getContext('2d');
  c.width=wide?900:Math.round(w*k);c.height=wide?900:Math.round(h*k);x.fillStyle='#0a0e14';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';wide?x.drawImage(im,60,450-390*h/w,780,780*h/w):x.drawImage(im,0,0,c.width,c.height);
  const up=(src,mip)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);return t};
  const a=document.createElement('canvas'),b=document.createElement('canvas');a.width=a.height=9;b.width=b.height=64;let ax=a.getContext('2d'),bx=b.getContext('2d');ax.imageSmoothingQuality=bx.imageSmoothingQuality='high';
  const s=document.createElement('canvas');s.width=s.height=72;const sx=s.getContext('2d');sx.imageSmoothingQuality='high';sx.drawImage(c,0,0,72,72);ax.drawImage(s,0,0,9,9);bx.drawImage(a,0,0,64,64);
  ok({t:up(c),s:up(b),r:c.width/c.height})};im.src=W[i].src})}

let sit=0,tm,aimS=DATA.aim;let A=null,B=null,mixT=1,mixS=0,rect=null;
async function hang(i,quiet){if(i===cur&&B&&!quiet)return;cur=i;const l=$('#label');
 if(!quiet&&!still){l.classList.add('out');await new Promise(r=>setTimeout(r,220))}if(cur!==i)return;label();l.classList.remove('out');l.scrollTop=0;
 if(!gl){$('#flat').src=W[i].src;return}
 const t=await load(i);if(cur!==i)return;A=B||t;B=t;mixS=performance.now();mixT=quiet||still?1:0;
 load((i+1)%W.length);load((i+W.length-1)%W.length)}
const step=d=>hang((cur+d+W.length)%W.length);

function fit(r){const s=$('#stage').getBoundingClientRect();let h=s.height,w=h*r;if(w>s.width){w=s.width;h=w/r}
 const SQ=r>.9?.86:1;w*=SQ;h*=SQ;return{x:s.left+s.width/2,y:DATA.floor?s.bottom-h/2:s.top+s.height/2,w,h,base:s.bottom,unit:s.height}}
let res=Math.min(1.5,devicePixelRatio||1),slow=0,last=0,t0=performance.now(),eye={x:0,y:0},aim={x:0,y:0},drops=Array.from({length:8},()=>[0,0,-99]),di=0,nextDrip=3,T=still?40:0;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
let hour=null;const clock=()=>{const d=new Date;const h=d.getHours()+d.getMinutes()/60;return h>8&&h<18?h:10};
function frame(now){requestAnimationFrame(frame);if(!B)return;const dt=now-last;last=now;if(dt<200){slow=slow*.95+dt*.05;if(slow>30&&res>.6&&now-t0>3000){res*=.85;slow=16}}
 if(!still)T+=Math.min(.05,dt/1000);const cw=innerWidth,ch=innerHeight,w=Math.round(cw*res),h=Math.round(ch*res);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);
 if(mixT<1)mixT=Math.min(1,(now-mixS)/1500);const m=ease(mixT),f=fit(A.r+(B.r-A.r)*m);
 if(!rect||still)rect=f;else for(const k in f)rect[k]+=(f[k]-rect[k])*(1-Math.exp(-Math.min(dt,50)/260));
 const S=2/rect.unit;eye.x+=(aim.x-eye.x)*.04;eye.y+=(aim.y-eye.y)*.04;
 const up=still?1:Math.min(1,(now-t0)/2600);
 if(DATA.floor&&T>nextDrip){drop((Math.random()-.5)*3.4,.4+Math.random()*2.2);nextDrip=T+4+Math.random()*6}
 [[A.t],[B.t],[A.s],[B.s]].forEach(([t],i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)});
 gl.uniform2f(U.uR,w,h);gl.uniform2f(U.uC,rect.x*res,(ch-rect.y)*res);gl.uniform2f(U.uArt,rect.w*S,rect.h*S);gl.uniform1f(U.uS,S/res);gl.uniform1f(U.uY,rect.h*S/2+.13);
 gl.uniform2f(U.uEye,eye.x*.5,eye.y*.12);gl.uniform2f(U.uAim,innerWidth>820?(aimS+=((sit?0:DATA.aim)-aimS)*.03)*cw*S:0,0);gl.uniform1f(U.uT,T);gl.uniform1f(U.uMix,m);gl.uniform1f(U.uUp,up*up*(3-2*up));gl.uniform1f(U.uRough,1);gl.uniform1f(U.uHour,hour??clock());gl.uniform3fv(U.uDrop,drops.flat());
 gl.drawArrays(gl.TRIANGLES,0,3)}
function drop(x,z){drops[di++%8]=[x,z,T]}
function onWater(cx,cy){const S=2/rect.unit,x=(cx-rect.x)*S,y=(rect.y-cy)*S+rect.h*S/2+.13;if(y>-.02)return null;const ey=1.35,t=ey/(ey-y);return[eye.x*.5+t*(x-eye.x*.5),4.6*(1-t)]}
let lp=null;addEventListener('pointermove',e=>{aim.x=e.clientX/innerWidth*2-1;aim.y=1-e.clientY/innerHeight*2;if(!DATA.floor||!rect||still)return;const p=onWater(e.clientX,e.clientY);if(p&&(!lp||Math.hypot(p[0]-lp[0],p[1]-lp[1])>.42)){lp=p;drop(...p)}});

function sitting(on){if(on===!!sit)return;sit=on;document.body.classList.toggle('sit',on);$('#ui').inert=on;clearInterval(tm);if(on)tm=setInterval(()=>step(1),24000);else $('#sit').focus({preventScroll:true})}
addEventListener('click',e=>{if(sit)return sitting(false);const b=e.target.closest('[data-w]');if(b){const n=+b.dataset.w,k=b.closest('ul');hang(n).then(()=>k&&document.querySelector(`#label [data-w="${n}"]`)?.focus({preventScroll:true}));return}if(e.target.closest('#sit')){sitting(true);return}
 if(DATA.floor&&rect&&!e.target.closest('button,a,input')){const p=onWater(e.clientX,e.clientY);p&&drop(...p)}});
addEventListener('keydown',e=>{if(e.target.matches?.('input'))return;if(e.key==='ArrowRight'){e.preventDefault();step(1)}else if(e.key==='ArrowLeft'){e.preventDefault();step(-1)}else if(sit){e.preventDefault();sitting(false)}});
let acc=0,lock=0;addEventListener('wheel',e=>{if(e.target.closest('#label')&&innerWidth<=820)return;const n=performance.now();if(sit||n<lock)return;acc+=e.deltaY+e.deltaX;if(Math.abs(acc)>70){step(Math.sign(acc));acc=0;lock=n+1100}},{passive:true});let tx0=0,ty0=0;addEventListener('touchstart',e=>{tx0=e.touches[0].clientX;ty0=e.touches[0].clientY},{passive:true});addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-tx0;if(Math.abs(d)>60&&Math.abs(d)>1.5*Math.abs(e.changedTouches[0].clientY-ty0))step(-Math.sign(d))});
const r=$('#hour');if(r){const show=()=>{const v=hour??clock(),m=Math.round(v*60);r.value=v;$('#time').textContent=`${m/60|0}:${String(m%60).padStart(2,'0')}`};r.oninput=()=>{hour=+r.value;show()};setInterval(()=>hour??show(),30000);show()}
const q=new URLSearchParams(location.hash.slice(1));if(q.has('h')){hour=+q.get('h');r&&(r.value=hour,r.oninput())}if(q.has('sit'))sitting(true);if(q.has('fast'))t0-=5000;
hang(+(q.get('w')||0),true);if(gl)requestAnimationFrame(frame);
}
