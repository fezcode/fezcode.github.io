import * as T from 'three';
const {cats}=KIT,$=s=>document.querySelector(s),still=KIT.still,FACE='"Sofia Sans Extra Condensed"';
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';'),small=()=>innerWidth<=820;
const CL=50,Z=i=>-14-i*CL,SCR=4.4,OPEN=1.1,END=1.6;            // scroll lengths in viewports
const total=OPEN+cats.length*SCR+END;$('#track').style.height=(total+1)*100+'vh';

// words on the page: one block per winner, one label per nominee
$('#cards').innerHTML=cats.map((c,i)=>{const w=c.items[0];return`<article data-i="${i}"><p class="cat">${c.cat} of the year</p><h2>${esc(w.title)}</h2><div class="cols"><div><p class="by">${esc(w.by)}</p><p>${w.kind?w.kind+', r':'R'}eleased ${w.rel}<br>Logged ${w.logged}</p></div><div>${w.note?`<p class="note">${esc(w.note)}</p>`:''}<a href="${w.log}">Read the log</a></div><div class="also"><p>Also nominated</p><ul>${c.items.slice(1).map((n,k)=>`<li><button data-go="${i},${k+1}" aria-label="Walk back to ${esc(n.title)}"><img src="${n.src}" alt=""></button></li>`).join('')}</ul></div></div></article>`}).join('');
$('#tags').innerHTML=cats.map((c,i)=>c.items.slice(1).map((n,k)=>`<div class="tag ${k%2?'r':'l'}" data-n="${i},${k+1}"><b>${esc(n.title)}</b><span>${[n.by,n.rel].filter(Boolean).map(esc).join(', ')}</span></div>`).join('')).join('');
document.querySelectorAll('.yy').forEach(e=>e.textContent=KIT.y);document.querySelectorAll('header a[href^="?"]').forEach(a=>a.setAttribute('aria-current',a.textContent==KIT.y));$('#nav').innerHTML=cats.map((c,i)=>`<button data-go="${i},0">${c.cat}</button>`).join('');
$('#finale ul').innerHTML=cats.map((c,i)=>`<li><button data-go="${i},0"><span>${c.cat}</span>${esc(c.items[0].title)}</button></li>`).join('');

let R;try{R=new T.WebGLRenderer({canvas:$('#gl'),antialias:true,powerPreference:'high-performance'})}catch{document.body.classList.add('nogl')}
if(R)start();
async function start(){
await Promise.all([document.fonts.load(`900 100px ${FACE}`,'Heatş'),document.fonts.load('400 20px "Sofia Sans Condensed"')]);
R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.NoToneMapping;
const S=new T.Scene();S.background=new T.Color('#020304');S.fog=new T.FogExp2('#020304',.0205);
const cam=new T.PerspectiveCamera(40,1,.1,140),mir=new T.PerspectiveCamera(40,1,.1,140);
const pic=src=>new Promise(ok=>{const im=new Image;im.onload=()=>ok(im);im.src=src});
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const tx=(c,srgb=true)=>{const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
// soft coloured light thrown by a picture
function halo(im){const[a,x]=canvas(8,8);x.imageSmoothingQuality='high';const[m,y]=canvas(64,64);y.imageSmoothingQuality='high';y.drawImage(im,0,0,64,64);x.drawImage(m,0,0,8,8);const d=x.getImageData(0,0,8,8).data;let c=[0,0,0];for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)c[k]+=Math.pow(d[i+k]/255,2.2)/64;
 const lum=c[0]*.25+c[1]*.6+c[2]*.15,g=Math.min(5,Math.max(.7,.22/lum));c=c.map(v=>v*g);
 const[b,z]=canvas(128,128);z.imageSmoothingQuality='high';z.drawImage(a,0,0,128,128);const id=z.getImageData(0,0,128,128),p=id.data;for(let j=0;j<128;j++)for(let i=0;i<128;i++){const u=(i-63.5)/64,v=(j-63.5)/64,r=Math.hypot(u,v),f=Math.pow(Math.max(0,1-r),2.1)*Math.pow(g,.45),o=(j*128+i)*4;p[o]*=f;p[o+1]*=f;p[o+2]*=f;p[o+3]=255}z.putImageData(id,0,0);return{t:tx(b),c:new T.Color(...c)}}
function word(ls,tint){const fs=360,[m,g0]=canvas(8,8);g0.font=`900 ${fs}px ${FACE}`;const w=Math.max(...ls.map(l=>g0.measureText(l).width)),lh=fs*.80,cap=fs*.71;const[c,g]=canvas(Math.ceil(w+24),Math.ceil(cap+(ls.length-1)*lh+fs*.03));g.font=`900 ${fs}px ${FACE}`;g.fillStyle='#fff';ls.forEach((l,i)=>g.fillText(l,12,cap+i*lh));
 const mt=new T.MeshBasicMaterial({map:tx(c),transparent:true,color:tint,depthWrite:false});const me=new T.Mesh(new T.PlaneGeometry(1,1),mt);me.userData.r=c.width/c.height;return me}
const set=(m,x,h,z)=>{m.scale.set(h*m.userData.r,h,1);m.position.set(x,h/2,z);return m};

// concrete, cast in panels
const[cc,cg]=canvas(512,1024);cg.fillStyle='#8b8d8c';cg.fillRect(0,0,512,1024);let seed=9;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
for(let i=0;i<900;i++){const r=10+rnd()*90,x=rnd()*512,y=rnd()*1024,q=cg.createRadialGradient(x,y,0,x,y,r),l=rnd()<.5?0:255;q.addColorStop(0,`rgba(${l},${l},${l},.05)`);q.addColorStop(1,`rgba(${l},${l},${l},0)`);cg.fillStyle=q;cg.fillRect(x-r,y-r,r*2,r*2)}
for(let i=0;i<26000;i++){cg.fillStyle=`rgba(0,0,0,${rnd()*.14})`;cg.fillRect(rnd()*512,rnd()*1024,1+rnd()*1.6,1+rnd()*1.6)}
cg.fillStyle='rgba(0,0,0,.42)';for(let y=0;y<1024;y+=256)cg.fillRect(0,y,512,3);for(let y=128;y<1024;y+=256)for(const x of[90,422]){cg.beginPath();cg.arc(x,y,7,0,7);cg.fill()}
const ct=tx(cc);ct.wrapS=ct.wrapT=T.RepeatWrapping;const conc=new T.MeshStandardMaterial({map:ct,bumpMap:ct,bumpScale:1.2,roughness:.92,metalness:0,color:'#9a9d9e'});
const LEN=cats.length*CL+70,nP=Math.ceil(LEN/6.25);const pier=new T.InstancedMesh(new T.BoxGeometry(1.5,11,1.15),conc,nP*2),beam=new T.InstancedMesh(new T.BoxGeometry(19,1.1,1.15),conc,nP);const M=new T.Matrix4;
for(let i=0;i<nP;i++){const z=6-i*6.25;pier.setMatrixAt(i*2,M.makeTranslation(-6.6,5.5,z));pier.setMatrixAt(i*2+1,M.makeTranslation(6.6,5.5,z));beam.setMatrixAt(i,M.makeTranslation(0,9.4,z))}pier.frustumCulled=beam.frustumCulled=false;S.add(pier,beam);
const wt=ct.clone();wt.repeat.set(LEN/6,2);wt.needsUpdate=true;const wm=conc.clone();wm.map=wm.bumpMap=wt;for(const s of[-1,1]){const w=new T.Mesh(new T.PlaneGeometry(LEN,12),wm);w.rotation.y=-s*Math.PI/2;w.position.set(s*9.6,6,10-LEN/2);S.add(w)}

// the works: slabs of light standing in the water
const works=[],words=[];const edge=new T.MeshStandardMaterial({color:'#0b0c0d',roughness:.6});
async function slab(it,h,x,z,ry,o){const im=await pic(it.src),r=im.width/im.height;let H=h*(r>.9?.74:1),W=H*r;if(W>h*.95){W=h*.95;H=W/r}
 const c=canvas(Math.min(1100,im.width),Math.round(Math.min(1100,im.width)/r));c[1].imageSmoothingQuality='high';c[1].drawImage(im,0,0,c[0].width,c[0].height);const f=new T.MeshBasicMaterial({map:tx(c[0])}),g=new T.Group;const box=new T.Mesh(new T.BoxGeometry(W,H,.14),[edge,edge,edge,edge,f,edge]);const lift=.16;box.position.y=H/2+lift;
 const hl=halo(im),q=new T.Mesh(new T.PlaneGeometry(W*3.6,H*2.9),new T.MeshBasicMaterial({map:hl.t,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:true,opacity:.95}));q.position.set(0,H/2+lift,-.35);g.add(q,box);g.position.set(x,0,z);g.rotation.y=ry;S.add(g);const w={it,g,W,H,c:hl.c,p:new T.Vector3(x,H*.55,z),n:new T.Vector3(Math.sin(ry),0,Math.cos(ry)),pw:h>3.3?1.7:1,...o};works.push(w);return w}
const jobs=[];cats.forEach((c,i)=>{const z=Z(i);
 const w=set(word([c.cat],'#8f9698'),0,5.2,z-3);w.position.x=0;words.push({m:w,z:z-3,near:7,op:.9,far:1});S.add(w);
 c.items.slice(1).forEach((it,k)=>{const s=k%2?1:-1;jobs.push(slab(it,2.9,s*2.95,z-11-k*5.6,-s*.52,{i,k:k+1,s}))});
 jobs.push(slab(c.items[0],3.5,-2.35,z-41,0,{i,k:0,win:1}).then(w=>{const t=new T.Color('#f4f3ee').lerp(w.c.clone().multiplyScalar(1.6),.16),m=word(c.items[0].lines,t),r=m.userData.r;let h=c.items[0].lines.length>1?3.1:2.6;if(h*r>5.9)h=5.9/r;set(m,.05+h*r/2,h,z-42.2);words.push({m,z:z-42.2,near:5.5,op:1,title:1,i,top:h});S.add(m)}))});
const t0=set(word(['Fezcode','Awards',String(KIT.y)],'#e9ebe8'),0,7.2,-11);words.push({m:t0,z:-11,near:6,op:1,hero:1});S.add(t0);
const zE=Z(cats.length)-14;cats.forEach((c,i)=>jobs.push(slab(c.items[0],2.7,(i-1.5)*2.7,zE-Math.abs(i-1.5)*-.5,-(i-1.5)*.16,{end:1,i,k:-1})));
await Promise.all(jobs);
const lights=Array.from({length:6},()=>{const l=new T.PointLight(0xffffff,0,17,1.7);S.add(l);return l});const heroL=new T.PointLight('#c7d6df',26,22,1.6);heroL.position.set(0,3.4,-8.5);S.add(heroL);
S.add(new T.AmbientLight('#9fb0bb',.035));

// black water: a mirrored render, broken up by slow waves
const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,samples:0});
const wu={uR:{value:rt.texture},uT:{value:still?40:0},uS:{value:new T.Vector2},uC:{value:new T.Vector3},uD:{value:Array.from({length:8},()=>new T.Vector3(0,0,-99))}};
const water=new T.Mesh(new T.PlaneGeometry(40,LEN+60),new T.ShaderMaterial({uniforms:wu,vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:`
uniform sampler2D uR;uniform float uT;uniform vec2 uS;uniform vec3 uC,uD[8];varying vec3 w;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float H(vec2 v){return n(v*vec2(1.1,1.9)+vec2(uT*.13,uT*.2))*.011+n(v*vec2(3.1,5.2)-vec2(uT*.21,uT*.15))*.0036+n(v*vec2(8.,14.)+vec2(uT*.35,-uT*.3))*.0009;}
void main(){vec2 p=w.xz;float d=length(w-uC),e=.02;float a=H(p);vec2 s=vec2(H(p+vec2(e,0.))-a,H(p+vec2(0.,e))-a)/e;
 for(int i=0;i<8;i++){float g=uT-uD[i].z;if(g<0.||g>8.)continue;vec2 v=p-uD[i].xy;float r=length(v)+1e-4,q=r-g*.75;s+=v/r*sin(q*17.)*exp(-q*q*8.)*exp(-g*.55)*.05*smoothstep(0.,.2,g);}
 vec2 u=gl_FragCoord.xy/uS;u.y=1.-u.y;vec2 o=vec2(s.x*.55,s.y*1.25)*smoothstep(.4,5.,d);float l=1.1+smoothstep(2.,30.,d)*1.6;
 vec3 c=vec3(0.);for(int i=0;i<5;i++){float k=float(i)-2.;c+=textureLod(uR,clamp(u+o*(1.+k*.12)+vec2(0.,k*.0035),.002,.998),l).rgb;}c/=5.;
 float f=1.-normalize(uC-w).y;c*=mix(.32,.9,pow(clamp(f,0.,1.),2.2));
 gl_FragColor=vec4(c+vec3(.0008,.0011,.0014),1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(h(gl_FragCoord.xy+fract(uT)*37.)-.5)*.010;}`}));
water.rotation.x=-Math.PI/2;water.position.z=20-(LEN+60)/2;S.add(water);

// the walk: scroll position -> camera
const keys=[];const K=(s,z,x,y=0)=>keys.push({s,z,x,y});
const hold=()=>small()?15:9.6;
function path(){keys.length=0;K(0,6.5,0);K(OPEN*.5,4,0);cats.forEach((c,i)=>{const a=OPEN+i*SCR,z=Z(i),h=hold();K(a,z+5,0);const px=small()?.15:.55;
  c.items.slice(1).forEach((_,k)=>{const s=k%2?1:-1;K(a+.55+k*.5,z-11-k*5.6+(small()?7.6:5.8),s*-px*.6,s*(small()?-.16:-.1))});
  K(a+3.05,z-41+h,small()?-2.35:1.05);K(a+4.05,z-41+h-.7,small()?-2.35:1.05)});K(total-.55,zE+(small()?17:11),0);K(total,zE+(small()?16:10),0)}
function at(s){let i=0;while(i<keys.length-2&&s>keys[i+1].s)i++;const a=keys[i],b=keys[i+1],p=keys[i-1]||a,q=keys[i+2]||b,t=Math.min(1,Math.max(0,(s-a.s)/(b.s-a.s)));
 const f=k=>{const m=(b[k]-a[k])/(b.s-a.s),m0=(a[k]-p[k])/(a.s-p.s||1),m1=(q[k]-b[k])/(q.s-b.s||1);const lim=(u,v)=>u*v<=0?0:2*u*v/(u+v);const d=b.s-a.s,A=lim(m0,m)*d,B=lim(m,m1)*d;return(2*t*t*t-3*t*t+1)*a[k]+(t*t*t-2*t*t+t)*A+(-2*t*t*t+3*t*t)*b[k]+(t*t*t-t*t)*B};return{z:f('z'),x:f('x'),y:f('y')}}
let vh=innerHeight,shift=0;const DPR=Math.min(1.75,devicePixelRatio||1);let q=1;
function size(){vh=innerHeight;const w=innerWidth;R.setPixelRatio(DPR*q);R.setSize(w,vh,false);const b=R.getDrawingBufferSize(new T.Vector2);wu.uS.value.copy(b);rt.setSize(Math.round(b.x*.5),Math.round(b.y*.5));cam.fov=small()?46:40;cam.aspect=w/vh;path();words.filter(x=>x.title).forEach(x=>x.m.visible=!small());if(small()){t0.scale.set(4.6*t0.userData.r,4.6,1);t0.position.y=2.3}else set(t0,0,5.5,-11)}
size();addEventListener('resize',size);
const seek=v=>{for(let s=0;s<total;s+=.01)if(at(s).z<=v)return s;return total};
function go(i,k){const s=k?OPEN+i*SCR+.55+(k-1)*.5:OPEN+i*SCR+3.35;scrollTo({top:s*vh,behavior:still||Math.abs(s-cur)>5?'auto':'smooth'})}
let cur=scrollY/vh,last=performance.now(),mx=0,my=0,ex=0,ey=0,di=0,drip=2,drift=false,slow=16;const V=new T.Vector3,ray=new T.Raycaster,pl=new T.Plane(new T.Vector3(0,1,0),0);let lp=new T.Vector3(99,0,0);
const drop=(x,z)=>wu.uD.value[di++%8].set(x,z,wu.uT.value);
addEventListener('pointermove',e=>{mx=e.clientX/innerWidth*2-1;my=1-e.clientY/vh*2;if(still)return;ray.setFromCamera({x:mx,y:my},cam);if(ray.ray.intersectPlane(pl,V)&&V.distanceTo(cam.position)<16&&V.distanceTo(lp)>.7){lp.copy(V);drop(V.x,V.z)}});
const stop=()=>{if(drift){drift=false;document.body.classList.remove('drift');$('#drift').textContent='Drift through'}};['wheel','touchstart'].forEach(n=>addEventListener(n,stop,{passive:true}));
addEventListener('keydown',e=>{if(e.key==='Escape'||e.key.startsWith('Arrow')||e.key===' ')stop()});
addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b){stop();const[i,k]=b.dataset.go.split(',').map(Number);go(i,k)}else if(e.target.closest('#drift')){if(drift)stop();else{drift=true;pos=scrollY;document.body.classList.add('drift');$('#drift').textContent='Stop drifting'}}else stop()});
const cards=[...document.querySelectorAll('#cards article')],tags=[...document.querySelectorAll('.tag')],navs=[...$('#nav').children];let pos=0;
const vis=(el,o)=>{o=Math.max(0,Math.min(1,o));el.style.opacity=o;el.style.visibility=o<.01?'hidden':'visible';el.inert=o<.5};
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
function frame(now){const dt=Math.min(.05,(now-last)/1000);slow=slow*.96+(now-last)*.04;last=now;if(slow>26&&q>.55&&now>5000){q*=.85;slow=16;size()}
 if(drift){pos+=dt*vh*.075;scrollTo(0,pos);if(pos>=document.documentElement.scrollHeight-vh-2)stop()}
 const tgt=scrollY/vh;cur+=(tgt-cur)*(still?1:1-Math.exp(-dt*4.2));if(!still)wu.uT.value+=dt;const tm=wu.uT.value;if(tm>drip&&!still){drop(cam.position.x+(Math.random()-.5)*7,cam.position.z-4-Math.random()*7);drip=tm+2.5+Math.random()*4}
 const k=at(cur);ex+=(mx-ex)*.035;ey+=(my-ey)*.035;cam.position.set(k.x+ex*.22,1.5+ey*.1+Math.sin(tm*.5)*.02,k.z);cam.rotation.set(0,k.y-ex*.018,0);
 // lens shift keeps verticals upright and sets where the waterline sits
 const i=Math.floor((cur-OPEN)/SCR),loc=cur-OPEN-i*SCR;const inC=i>=0&&i<cats.length,card=inC?sm(2.75,3.05,loc)*(1-sm(4.08,4.32,loc)):0,ends=sm(total-1.05,total-.6,cur);shift+=((small()?-.10-.42*Math.max(card,ends):-.12-.14*card)-shift)*(1-Math.exp(-dt*5));
 cam.updateProjectionMatrix();cam.projectionMatrix.elements[9]=shift;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();cam.updateMatrixWorld();
 mir.position.set(cam.position.x,-cam.position.y,cam.position.z);mir.rotation.copy(cam.rotation);mir.projectionMatrix.copy(cam.projectionMatrix);mir.projectionMatrix.elements[9]=-shift;mir.projectionMatrixInverse.copy(mir.projectionMatrix).invert();mir.updateMatrixWorld();wu.uC.value.copy(cam.position);
 for(const w of words){const d=cam.position.z-w.z;w.m.material.opacity=w.op*sm(1.2,w.near,d)*(w.title?sm(19,11.5,d):w.far?sm(19.5,12,d):1)*(w.hero?sm(0,1,now/2200):1);w.m.visible=(!w.title||!small())&&w.m.material.opacity>.003}
 heroL.intensity=26*sm(0,1,now/2600);
 const near=works.map(w=>({w,d:cam.position.z-w.g.position.z})).filter(o=>o.d>-2&&o.d<46).sort((a,b)=>a.d-b.d);for(const w of works)w.g.visible=false;near.forEach(o=>o.w.g.visible=true);
 lights.forEach((l,j)=>{const o=near[j];if(!o){l.intensity=0;return}l.color.copy(o.w.c);l.position.copy(o.w.p).addScaledVector(o.w.n,1.5);l.intensity=150*o.w.pw*sm(-2,2,o.d)*(j===5?.0:1)*(j===4?.6:1)});
 words.forEach(w=>{if(w.title)w.m.material.opacity*=.34});water.visible=false;R.setRenderTarget(rt);R.render(S,mir);R.setRenderTarget(null);water.visible=true;words.forEach(w=>{if(w.title)w.m.material.opacity/=.34});R.render(S,cam);
 cards.forEach((c,j)=>{vis(c,j===i?card:0);if(j===i&&!small()){const w=words.find(w=>w.title&&w.i===j);V.set(w.m.position.x-w.m.scale.x/2+.06,w.top+.16,w.z).project(cam);c.firstChild.style.transform=`translate(${(V.x*.5+.5)*innerWidth}px,calc(${(.5-V.y*.5)*vh}px - 100%))`}else c.firstChild.style.transform=''});vis($('#finale'),ends);vis($('#intro'),1-sm(.12,.5,cur));
 tags.forEach(t=>{const w=works.find(w=>!w.end&&`${w.i},${w.k}`===t.dataset.n),d=cam.position.z-w.g.position.z;let o=0;if(d>1.5&&d<13&&!drift|0||d>1.5&&d<13){o=sm(2.6,4.2,d)*sm(9.6,7.2,d)}if(o>.01){V.set(w.p.x+(small()?0:-w.s*(w.W/2*.86+.22)),small()?-.02:w.H*.32,w.p.z+(small()?0:.5)).project(cam);t.style.transform=`translate(${(V.x*.5+.5)*innerWidth}px,${(.5-V.y*.5)*vh}px)`}vis(t,o)});
 navs.forEach((n,j)=>n.setAttribute('aria-current',j===i&&cur<total-1));$('#bar').style.transform=`scaleX(${cur/total})`;
 requestAnimationFrame(frame)}
window.__fps=()=>1000/slow;const hs=new URLSearchParams(location.hash.slice(1));if(hs.has('s')){scrollTo(0,+hs.get('s')*vh);cur=+hs.get('s')}
document.body.classList.add('ready');requestAnimationFrame(t=>{last=t;frame(t)});
}
