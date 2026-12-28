// shared by every draft: data for the chosen year, header, card text, smoothed scrolling
const KIT=(()=>{const Q=new URLSearchParams(location.search),y=Q.get('y')==='2025'?2025:Q.get('y')==='2026'?2026:window.DEF||2025,cats=YEARS[y];
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';');
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
cats.forEach((c,i)=>c.items.forEach((w,k)=>{w.i=i;w.k=k;w.cat=c.cat;w.id=c.cat.toLowerCase();w.log='https://fezcode.com/discovery/'+w.dir+'/'+w.slug;w.when=dateOf(w);if(!w.lines){const a=w.title.split(' ');if(w.title.length<9||a.length<2)w.lines=[w.title];else{let b=1,d=1e9;for(let j=1;j<a.length;j++){const e=Math.abs(a.slice(0,j).join(' ').length-a.slice(j).join(' ').length);if(e<d){d=e;b=j}}w.lines=[a.slice(0,b).join(' '),a.slice(b).join(' ')]}}}));
function dateOf(w){return `${w.kind?w.kind+', r':'R'}eleased ${w.rel||'date unknown'}, logged ${w.logged}`}
const also=(c,sel=1)=>`<ul class="also">${c.items.slice(sel).map(n=>`<li><img src="${n.src}" alt=""><span>${esc(n.title)}</span></li>`).join('')}</ul>`;
const card=(c,o={})=>{const w=c.items[0];return`<p class="cat">${c.cat} of the year</p><h2>${esc(w.title)}</h2><p class="by">${esc(w.by)}</p><p class="when">${w.when}</p>${w.note?`<p class="note">${esc(w.note)}</p>`:''}<p class="go"><a href="${w.log}">Read the log</a></p>${o.also===0?'':`<h3>Also nominated</h3>${also(c)}`}`};
const head=(o={})=>{const h=document.createElement('header');h.className='top';h.innerHTML=`<b><a href="index.html">Fezcode Awards</a></b>${o.nav===0?'':`<nav class="c" aria-label="Categories">${cats.map(c=>`<a href="#${c.cat.toLowerCase()}">${c.cat}</a>`).join('')}</nav>`}<nav aria-label="Year">${[2025,2026].map(v=>`<a href="?y=${v}" ${v===y?'aria-current="true"':''}>${v}</a>`).join('')}</nav>`;document.body.prepend(h);
 const L=$$('.c a',h);if(o.go)L.forEach((a,i)=>a.addEventListener('click',e=>{e.preventDefault();o.go(i)}));return i=>L.forEach((a,k)=>a.setAttribute('aria-current',k===i))};
// smoothed scroll position in pixels, handed to fn(pos, dt, time)
const loop=(fn,k=6)=>{let p=scrollY,l=performance.now(),t=still?30:0;const f=n=>{const dt=Math.min(.05,(n-l)/1000);l=n;const d=scrollY-p;p=still||Math.abs(d)>innerHeight*6?scrollY:p+d*(1-Math.exp(-dt*k));if(!still)t+=dt;fn(p,dt,t);requestAnimationFrame(f)};requestAnimationFrame(f)};
const H=new URLSearchParams(location.hash.slice(1));if(H.has('s'))addEventListener('load',()=>setTimeout(()=>scrollTo(0,H.get('s')*innerHeight),50));
const goTo=v=>scrollTo({top:v*innerHeight,behavior:still?'auto':'smooth'});
document.title=`Fezcode Awards ${y} (draft)`;
return{y,cats,all:cats.flatMap(c=>c.items),$,$$,esc,still,clamp,sm,mix,also,card,head,loop,goTo,small:()=>innerWidth<=820}})();
// tiny full-screen shader helper
function GLSL(cv,frag,names){const gl=cv.getContext('webgl2',{antialias:false,alpha:true,premultipliedAlpha:false});if(!gl)return null;const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error('SHADER',gl.getShaderInfoLog(x));return x},p=gl.createProgram();
gl.attachShader(p,sh(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1);gl_Position=vec4(p,0,1);}'));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;out vec4 o_;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
${frag}`));gl.linkProgram(p);gl.useProgram(p);const U={};names.split(' ').forEach(n=>U[n]=gl.getUniformLocation(p,n));
return{gl,U,p,tex(src,unit,mip=1){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(mip)gl.generateMipmap(gl.TEXTURE_2D);return t},bind(t,u){gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t)},size(w,h){if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h)},draw(){gl.drawArrays(gl.TRIANGLES,0,3)}}}
const loadImg=src=>new Promise(ok=>{const i=new Image;i.onload=()=>ok(i);i.src=src});
