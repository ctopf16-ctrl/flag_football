// The field from above: grass, camera, ball, flags and who does what. It only reads the game state from the shared rules
// in ../3d/engine.js and never changes one. World units are yards: x = downfield, z = across, y = up.
(function(){
const T3=THREE,{Vector3:V3}=T3,PI=Math.PI,{SCALE}=FIGURE,PH=SCALE;
const lerp=(a,b,t)=>a+(b-a)*t,damp=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt)),wrap=a=>{a=(a+PI)%(2*PI);return a<0?a+PI:a-PI},ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
let ren,scn,cam,sun,W2=1,H2=1,DPR=1,lay,lx,time=0,ready=false;
const HOME={jersey:'#fbfbf6',trim:'#2456ee',shorts:'#2456ee',sock:'#fbfbf6',numc:'#2456ee'},AWAY={jersey:'#dd3140',trim:'#ffffff',shorts:'#24202e',sock:'#24202e',numc:'#ffffff',shoe:'#f2f2ee'};
const FLAG='#ffd21f';
// the same people every play: [skin, hair colour, style, number]
const CAST={Q:['#e3b084','#6b4423','band',0],X:['#8d5a34','#15110f','cap',1],Y:['#5f3a22','#1c120d','afro',2],Z:['#b97a4b','#17110e','locs',3],C:['#f0c39c','#8a4a22','beanie',4],
 D0:['#6d4427','#120e0c','high',8],D1:['#eab98f','#3a2516','band',9],D2:['#c98d5d','#1d1410','tail',10],D3:['#4f3120','#0e0b0a','crop',11],D4:['#f3cba6','#a8713a','crop',12],R:['#7b4e2f','#120e0c','beanie',13]};

// ===== grass =====
const FX0=-13,FX1=83,FZ=15.5;let fieldTex;
function cvs(w,h,f,rep){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());if(rep)t.wrapS=t.wrapT=T3.RepeatWrapping;return t}
function paintField(){const c=fieldTex.image,g=c.getContext('2d'),k=c.width/(FX1-FX0),X=x=>(x-FX0)*k,Z=z=>(z+FZ)*k;
 g.globalAlpha=1;g.fillStyle='#458658';g.fillRect(0,0,c.width,c.height);
 for(let x=0;x<70;x+=5){g.fillStyle=x/5%2?'#559a66':'#5fa66f';g.fillRect(X(x),Z(-12.5),5*k+1,25*k)}
 g.fillStyle='#2f58d0';g.fillRect(X(-10),Z(-12.5),10*k,25*k);g.fillStyle='#c93d49';g.fillRect(X(70),Z(-12.5),10*k,25*k);
 const line=(x,z,w,h,a)=>{g.globalAlpha=a;g.fillStyle='#ffffff';g.fillRect(X(x),Z(z),w*k,h*k)};
 line(-10.25,-12.8,90.5,.3,.95);line(-10.25,12.5,90.5,.3,.95);line(-10.25,-12.8,.25,25.6,.95);line(80,-12.8,.25,25.6,.95);
 for(let x=0;x<=70;x+=5){const gl=x===0||x===70;line(x-(gl?.15:.055),-12.5,gl?.3:.11,25,gl?1:x%10?.38:.62)}
 g.fillStyle='#fff';g.globalAlpha=.5;g.textAlign='center';g.textBaseline='middle';g.font=`800 ${2.5*k}px Unbounded,"Arial Black",sans-serif`;
 for(let x=10;x<70;x+=10){const n=String(x<=35?x:70-x);for(const z of[-9.3,9.3]){g.save();g.translate(X(x),Z(z));g.scale(.86,1);g.fillText(n[0],-1.62*k,.1*k);g.fillText(n[1],1.62*k,.1*k);g.restore()}}
 g.globalAlpha=1;fieldTex.needsUpdate=true}
function grass(){
 const det=cvs(256,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);let r=9;const rnd=()=>(r=r*16807%2147483647)/2147483647;for(let i=0;i<5200;i++){const v=rnd();g.strokeStyle=v<.5?`rgba(0,0,0,${.08+v*.2})`:`rgba(255,255,255,${(v-.4)*.26})`;g.lineWidth=1+rnd();const x=rnd()*w,y=rnd()*h;for(const[ox,oy]of[[0,0],[w,0],[-w,0],[0,h],[0,-h]]){g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(x+ox+(r%9-4)*.6,y+oy-3-(r%7));g.stroke()}}},1);det.colorSpace='';
 const mat=m=>{m.onBeforeCompile=s=>{s.uniforms.uDet={value:det};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vGr;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGr=(modelMatrix*vec4(position,1.)).xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vGr;uniform sampler2D uDet;').replace('#include <color_fragment>','#include <color_fragment>\nfloat gd=texture2D(uDet,vGr*.31).r*.6+texture2D(uDet,vGr.yx*.083).r*.4;diffuseColor.rgb*=.8+gd*.4;')};return m};
 const big=Math.min(4096,ren.capabilities.maxTextureSize),fw=FX1-FX0;fieldTex=cvs(big,Math.round(big*FZ*2/fw),()=>{});
 const f=new T3.Mesh(new T3.PlaneGeometry(fw,FZ*2),mat(new T3.MeshLambertMaterial({map:fieldTex})));f.rotation.x=-PI/2;f.position.set((FX0+FX1)/2,0,0);f.receiveShadow=true;scn.add(f);
 const o=new T3.Mesh(new T3.PlaneGeometry(320,240),mat(new T3.MeshLambertMaterial({color:'#458658'})));o.rotation.x=-PI/2;o.position.set(35,-.05,0);o.receiveShadow=true;scn.add(o)}

// ===== marks on the ground: line of scrimmage, line to gain, routes, rings, aim =====
let losM,ltgM,routeG,ringM,dotM,retM,landM,trailM,ribM,ballM,fxM;const RT=[],m4=new T3.Matrix4(),tc=new T3.Color(),tv=new V3(),tw=new V3(),tq=new T3.Quaternion(),UP=new V3(0,1,0);
const basic=(c,o,x)=>new T3.MeshBasicMaterial(Object.assign({color:c,transparent:true,opacity:o,depthWrite:false},x));
const flat=(c,o,w,h,y)=>{const m=new T3.Mesh(new T3.PlaneGeometry(w,h),basic(c,o));m.rotation.x=-PI/2;m.position.y=y;m.renderOrder=1;scn.add(m);return m};
function ribbon(pts,w){const P2=[];for(let i=0;i<pts.length;i++){const a=pts[i-1],b=pts[i],c=pts[i+1];if(a&&c){const r=Math.min(1,dist(a,b)/2,dist(b,c)/2),p=add(b,mul(unit(sub(a,b)),r)),q=add(b,mul(unit(sub(c,b)),r));for(let j=0;j<=8;j++){const t=j/8;P2.push(add(mul(p,(1-t)*(1-t)),add(mul(b,2*t*(1-t)),mul(q,t*t))))}}else P2.push(b)}
 const pos=[],s=[],idx=[];let L=0;P2.forEach((p,i)=>{const d=unit(sub(P2[Math.min(P2.length-1,i+1)],P2[Math.max(0,i-1)]));if(i)L+=dist(P2[i-1],p);pos.push(p[1]+d[0]*w,0,p[0]-d[1]*w,p[1]-d[0]*w,0,p[0]+d[1]*w);s.push(L,L);if(i){const k=i*2;idx.push(k-2,k-1,k,k-1,k+1,k)}});
 return{pos,s,idx,L,end:P2[P2.length-1],dir:unit(sub(P2[P2.length-1],P2[P2.length-2]))}}
const rMat=c=>new T3.ShaderMaterial({transparent:true,depthWrite:false,side:T3.DoubleSide,uniforms:{c:{value:new T3.Color(c)},r:{value:0},d:{value:0},o:{value:1}},vertexShader:'attribute float s;varying float v;void main(){v=s;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 c;uniform float r,d,o;varying float v;void main(){if(v>r)discard;if(d>.5&&fract(v*.8)>.55)discard;gl_FragColor=vec4(c,o*smoothstep(.3,1.3,v));\n#include <colorspace_fragment>\n}'});
let routeP=null,routeAt=0;
function buildRoutes(){routeP=P;routeAt=time;RT.forEach(m=>{routeG.remove(m);m.geometry.dispose();m.material.dispose()});RT.length=0;if(!P)return;
 const mk=(pts,c,dash,stop)=>{if(pts.length<2||dist(pts[0],pts[1])<.05)return;const R=ribbon(pts.map(q=>[q[0]-12.5,q[1]]),.15),{pos,s,idx:ix,end:e,dir:d}=R,n=[d[1],-d[0]],b=pos.length/3,V=p=>{pos.push(p[1],0,p[0]);s.push(R.L)};
  if(stop){const a=add(e,mul(n,.75)),z=sub(e,mul(n,.75)),f=mul(d,.15);V(add(a,f));V(sub(a,f));V(add(z,f));V(sub(z,f));ix.push(b,b+1,b+2,b+1,b+3,b+2)}else{V(add(e,mul(d,1)));V(add(e,mul(n,.6)));V(sub(e,mul(n,.6)));ix.push(b,b+1,b+2)}
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(pos,3));g.setAttribute('s',new T3.Float32BufferAttribute(s,1));g.setIndex(ix);const m=new T3.Mesh(g,rMat(c));m.material.uniforms.d.value=dash?1:0;m.frustumCulled=false;m.renderOrder=2;routeG.add(m);RT.push(m)};
 IDS.forEach(id=>mk(fullPath(P,id,3,99),COLORS[id],P.runners.includes(id)&&P.cat!=='PASS',P.paths[id].stop))}
const RIB=12;
function marks(){
 losM=flat('#ffffff',.5,.16,25,.02);ltgM=flat(FLAG,.95,.22,25,.022);routeG=new T3.Group();routeG.position.y=.04;scn.add(routeG);
 const ring=(a,b,n)=>{const g=new T3.RingGeometry(a,b,n||44);g.rotateX(-PI/2);return g};
 ringM=new T3.InstancedMesh(ring(.86,1),basic('#fff',.95),16);ringM.frustumCulled=false;ringM.setColorAt(0,tc.set('#fff'));ringM.renderOrder=3;scn.add(ringM);
 dotM=new T3.InstancedMesh(new T3.SphereGeometry(.15,10,8),new T3.MeshBasicMaterial({color:'#fff',depthTest:false,transparent:true}),16);dotM.frustumCulled=false;dotM.renderOrder=8;scn.add(dotM);
 retM=new T3.Mesh(ring(.95,1.2),basic('#fff',1,{depthTest:false}));retM.renderOrder=7;scn.add(retM);landM=new T3.Mesh(ring(.82,1),basic('#fff',.8));landM.renderOrder=2;scn.add(landM);
 // ball
 const pr=[];for(let i=0;i<=18;i++){const t=i/18*PI;pr.push(new T3.Vector2(Math.pow(Math.sin(t),.82)*.17,-Math.cos(t)*.31))}
 ballM=new T3.Mesh(new T3.LatheGeometry(pr,18),new T3.MeshLambertMaterial({map:cvs(128,64,(g,w,h)=>{g.fillStyle='#a2512a';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(0,9,w,5);g.fillRect(0,h-14,w,5);for(const x of[20,84]){g.fillRect(x,19,5,26);for(let i=0;i<5;i++)g.fillRect(x-7,20+i*5.4,19,3)}})}));ballM.castShadow=true;ballM.scale.setScalar(1.2);scn.add(ballM);
 // ball trail and the players' flags are ribbons rebuilt every frame
 const rib=(n,k,mat)=>{const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(new Float32Array(n*k*6),3).setUsage(T3.DynamicDrawUsage));const nn=new Float32Array(n*k*6);for(let i=1;i<nn.length;i+=3)nn[i]=1;g.setAttribute('normal',new T3.BufferAttribute(nn,3));const a=new Float32Array(n*k*2),ix=[];for(let r=0;r<n;r++)for(let i=0;i<k;i++){const b=(r*k+i)*2;a[b]=a[b+1]=i/(k-1);if(i)ix.push(b-2,b-1,b,b-1,b+1,b)}g.setAttribute('a',new T3.BufferAttribute(a,1));g.setIndex(ix);const m=new T3.Mesh(g,mat);m.frustumCulled=false;scn.add(m);return m};
 ribM=rib(RIB,6,new T3.MeshLambertMaterial({color:FLAG,side:T3.DoubleSide,emissive:'#5a4300'}));ribM.castShadow=true;
 trailM=rib(1,22,new T3.ShaderMaterial({transparent:true,depthWrite:false,side:T3.DoubleSide,uniforms:{o:{value:0}},vertexShader:'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float o;varying float v;void main(){gl_FragColor=vec4(1.,1.,1.,v*v*.6*o);}'}));trailM.userData.p=[];trailM.renderOrder=4;
 fxM=new T3.InstancedMesh(new T3.BoxGeometry(1,1,.14),new T3.MeshLambertMaterial(),160);fxM.frustumCulled=false;fxM.setColorAt(0,tc.set('#fff'));scn.add(fxM)}
function strip(mesh,r,pts,w){const pa=mesh.geometry.attributes.position,k=pts.length;for(let i=0;i<k;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(k-1,i+1)],p=pts[i];tv.subVectors(b,a);tw.subVectors(cam.position,p).cross(tv);const l=tw.length();if(l>1e-5)tw.multiplyScalar(w/l);else tw.set(w,0,0);const j=(r*k+i)*2;pa.setXYZ(j,p.x+tw.x,p.y+tw.y,p.z+tw.z);pa.setXYZ(j+1,p.x-tw.x,p.y-tw.y,p.z-tw.z)}pa.needsUpdate=true}

// ===== bits of turf, and a little confetti for a touchdown =====
const PT=[];
const spawn=p=>{if(PT.length>=160)PT.shift();PT.push(Object.assign({y:.1,vx:0,vy:0,vz:0,g:12,s:.1,rx:Math.random()*6,ry:Math.random()*6,vr:(Math.random()-.5)*12,max:p.life},p))};
function particles(dt){FX.forEach(f=>{if(f.flag||Math.random()<.35)return;spawn({x:G.los+f.d,z:f.a-12.5,vx:f.vx*.08,vz:(Math.random()-.5)*2.4,vy:1.2+Math.random()*2,life:.35+Math.random()*.3,s:.07+Math.random()*.06,c:Math.random()<.5?'#3f7f52':'#7cc08a'})});FX.length=0;POPS.length=0;
 const o=particles.o||(particles.o=new T3.Object3D());let n=0;for(let i=PT.length-1;i>=0;i--){const p=PT[i];p.life-=dt;if(p.life<=0){PT.splice(i,1);continue}p.vy-=p.g*dt;const d=Math.exp(-(p.conf?1.6:.6)*dt);p.vx*=d;p.vz*=d;if(p.conf&&p.vy<-2)p.vy=-2;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.04){p.y=.04;p.vy=p.vx=p.vz=0;p.vr=0}
  p.rx+=p.vr*dt;p.ry+=p.vr*.7*dt;const k=Math.min(1,p.life/(p.max*.35));o.position.set(p.x,p.y,p.z);o.rotation.set(p.rx,p.ry,0);o.scale.set(p.s*k,p.s*(p.conf?1.5:1)*k,p.s*k);o.updateMatrix();fxM.setMatrixAt(n,o.matrix);fxM.setColorAt(n,tc.set(p.c));n++}
 fxM.count=n;fxM.instanceMatrix.needsUpdate=true;fxM.instanceColor.needsUpdate=true}
function confetti(x,z){const c=['#ffffff','#2456ee',FLAG];for(let i=0;i<90;i++){const a=Math.random()*7,r=2+Math.random()*7;spawn({x,z,y:2.5,vx:Math.cos(a)*r,vz:Math.sin(a)*r,vy:6+Math.random()*8,g:9,life:1.6+Math.random()*1.4,s:.2,c:c[i%3],conf:1})}}

// ===== camera: nearly straight down, always holding everyone who matters =====
const CALM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,FOV=24;
const C={x:10,z:0,h:26,p:1.16,w:0,vx:0,vz:0,vh:0,vp:0,vw:0,sh:0};let cut=true,wasPh='';
function goal(){const ph=G.phase,asp=W2/H2,L=G.los,fit=(h,w)=>Math.max(h,w/asp); // h, w: yards that must be visible down and across the screen
 if(ph==='title')return{x:TT.x+(asp>1.4?-2.6:0),z:TT.z+.2,h:asp>1.4?9.6:13,p:.8,w:TT.w,r:9};
 if(ph==='call'||ph==='final')return{x:clamp(L+6,2,68),z:3.2,h:fit(25,34),p:1.16,r:3.6};
 if(ph==='pre'){const zs=IDS.map(i=>OFF[i].pos[0]-12.5),lo=Math.min(...zs,-6),hi=Math.max(...zs,6),h=fit(clamp(hi-lo+7.5,20,28),34);return{x:L+h*asp*.5-Math.max(9,h*asp*.2),z:(lo+hi)/2*.9-.9,h,p:1.16,r:4}}
 if(ph==='dead'){const c=ballPos;return{x:c.x+.4,z:clamp(c.z*.86,-9.5,9.5)+.4,h:fit(tdOn?13.5:17,22),p:tdOn?1.02:1.12,r:2.6}}
 if(CARRIER){const c=carrierObj(),h=fit(18.5,26);return{x:L+c.pos[1]+h*asp*.13,z:clamp((c.pos[0]-12.5)*.72,-6.5,6.5),h,p:1.14,r:5}}
 let lo=L+QBP.pos[1]-5.5,hi=L+15,zl=-6,zh=6;IDS.forEach(i=>{const p=OFF[i].pos;hi=Math.max(hi,Math.min(L+32,L+p[1]+4));zl=Math.min(zl,p[0]-12.5);zh=Math.max(zh,p[0]-12.5)});
 if(aim){const t=aimTarget(aim);hi=Math.max(hi,Math.min(L+44,L+t[1]+4))}
 if(BALL.st==='air'){const f=clamp((T-BALL.t0)/BALL.T,0,1),tx=L+BALL.to[1],tz=BALL.to[0]-12.5;lo=lerp(lo,Math.min(tx-12,ballPos.x-3),ss(0,.7,f));hi=Math.max(tx+7,lo+20);zl=lerp(zl,tz-8,f);zh=lerp(zh,tz+8,f)}
 const h=clamp(Math.max(zh-zl+7,(hi-lo)/asp),20,34);return{x:(lo+hi)/2,z:clamp((zl+zh)/2,-5,5)-.7,h:fit(h,30),p:1.16,r:BALL.st==='air'?4.6:4}}
function sd(k,vk,to,r,dt){const w=r*2,x=C[k]-to,e=1/(1+w*dt+.48*w*w*dt*dt+.235*(w*dt)**3),t=(C[vk]+w*x)*dt;C[vk]=(C[vk]-w*t)*e;C[k]=to+(x+t)*e}
function moveCam(dt){const g=goal();g.w=g.w||0;if(cut){Object.assign(C,{x:g.x,z:g.z,h:g.h,p:g.p,w:g.w,vx:0,vz:0,vh:0,vp:0,vw:0});cut=false}else if(dt>0){sd('x','vx',g.x,g.r,dt);sd('z','vz',g.z,g.r,dt);sd('h','vh',g.h,g.r*.7,dt);sd('p','vp',g.p,2.4,dt);sd('w','vw',g.w,2,dt)}
 if(shake>0){if(!CALM)C.sh=Math.max(C.sh,shake*.03);shake=0}C.sh*=Math.exp(-9*dt);const s=Math.sin(time*63)*C.sh,s2=Math.cos(time*57)*C.sh;
 const d=C.h*Math.sin(C.p)/(2*Math.tan(FOV*PI/360)),r=Math.cos(C.p)*d;cam.position.set(C.x+Math.sin(C.w)*r+s,Math.sin(C.p)*d,C.z+Math.cos(C.w)*r+s2);cam.lookAt(C.x+s,0,C.z+s2);cam.updateMatrixWorld();
 const e=clamp(C.h*W2/H2*.56,9,34),S=sun.shadow.camera;sun.target.position.set(C.x,0,C.z);sun.position.set(C.x+SUN.x*60,SUN.y*60,C.z+SUN.z*60);if(Math.abs(S.right-e)>e*.06){S.left=-e;S.right=e;S.top=e*.8;S.bottom=-e*.8;S.updateProjectionMatrix()}}
const SUN=new V3(-.42,1,-.5).normalize();

// ===== players =====
const act=new Map();let scorer=null;const carr=()=>CARRIER||scorer; // a catch in the end zone ends the play before the game names a ball carrier
let ballPos=new V3(5,.3,0),ballV=new V3(),prevB=new V3(),blendFrom=new V3(),blendT=9,holdKey='',loose=null,spin=0,deadAt=0,snapAt=-9,tdOn=false,how='',thrT=9,thrTo=[0,0],pulled=null,frame=0,used=0;
function slot(k){let A=act.get(k);if(!A){const D=k[0]==='D'||k==='R',c=CAST[k],b=new Body();b.f.style=c[2];b.f.num=c[3];A={k,D,b,x:G.los+(D?8:-7),z:D?(+k[1]||0)*4-8:0,vx:0,vz:0,sp:0,h:D?-PI/2:PI/2,ox:0,oz:0,o:null,gx:0,gz:0,side:1};act.set(k,A)}
 const c=CAST[k],K=A.D?AWAY:HOME,g=A.D?'#ffffff':k==='Q'?'#2456ee':COLORS[k];if(A.g!==g){A.g=g;A.b.f.col=Object.assign({},K,{skin:c[0],hair:c[1],gear:g,shoe:A.D?AWAY.shoe:k==='Q'?'#ffffff':g})}return A}
function relay(A,k){const B=k==='R'?act.get('D4'):k==='D4'?act.get('R'):null;if(B&&A.fr!==frame-1&&B.fr===frame-1){Object.assign(A,{x:B.x,z:B.z,h:B.h,vx:B.vx,vz:B.vz,o:null})}} // the fifth defender and the rusher are one spot on the roster
function vel(A,nx,nz,dt){if(dt>0){const k=1-Math.exp(-22*dt);A.vx+=(clamp((nx-A.x)/dt,-12,12)-A.vx)*k;A.vz+=(clamp((nz-A.z)/dt,-12,12)-A.vz)*k}A.x=nx;A.z=nz;A.sp=Math.hypot(A.vx,A.vz)}
function follow(A,o,al,dt){const p=o._p||o.pos;let gx=G.los+lerp(p[1],o.pos[1],al),gz=lerp(p[0],o.pos[0],al)-12.5; // exactly where the game has him, plus an offset that fades when the lineup changes
 if(A.o!==o){A.o=o;A.ox=A.x-gx;A.oz=A.z-gz}else{const jx=gx-A.gx,jz=gz-A.gz;if(Math.hypot(jx,jz)>.7){A.ox-=jx;A.oz-=jz}}A.gx=gx;A.gz=gz;
 const od=Math.hypot(A.ox,A.oz);if(od>0){const s=Math.min(od,(G.phase==='pre'?Math.min(9.5,1+od*3.6):Math.max(9,od*9))*dt);A.ox-=A.ox/od*s;A.oz-=A.oz/od*s}vel(A,gx+A.ox,gz+A.oz,dt)}
function walk(A,x,z,dt,sp){const dx=x-A.x,dz=z-A.z,d=Math.hypot(dx,dz),v=Math.min(sp||6,d*3);A.fx=damp(A.fx||0,d>.02?dx/d*v:0,7,dt);A.fz=damp(A.fz||0,d>.02?dz/d*v:0,7,dt);A.o=null;vel(A,A.x+A.fx*dt,A.z+A.fz*dt,dt)}
function coast(A,o,dt){if(!A.dead){A.dead=1;const s=Math.min(1,8/(len(o.vel)||1));A.fx=(o.vel[1]||0)*s;A.fz=(o.vel[0]||0)*s}const k=Math.exp(-2.3*dt);A.fx*=k;A.fz*=k;vel(A,A.x+A.fx*dt,A.z+A.fz*dt,dt)}
// the rules let bodies overlap a little. On screen, whoever doesn't have the ball gives way by up to half a yard
function put(A,h,c,dt,fixed){let px=0,pz=0;const over=G.phase==='dead',R0=over?1.6:1.35,cap=over?1.5:.55;if(!fixed&&!c.prone)act.forEach(B=>{if(B===A||B.fr<frame-1)return;const dx=A.x-B.x,dz=A.z-B.z,d=Math.hypot(dx,dz);if(d<R0&&d>.01){const k=(R0-d)*(over?1:.55)/d;px+=dx*k;pz+=dz*k}});const m=Math.hypot(px,pz);if(m>cap){px*=cap/m;pz*=cap/m}A.px=damp(A.px||0,px,7,dt);A.pz=damp(A.pz||0,pz,7,dt);
 A.fr=frame;A.h=h;A.b.step(A.x+A.px,A.z+A.pz,h,c,dt);A.on=1;FIGURE.add(A.b.f);used++}
const M=(x,y,z,o)=>(o||new V3()).set(x/PH,y/PH,z/PH),body=k=>slot(k).b,look=new V3();
const TT={x:35,z:0,w:0,t:0};
function title(dt){ // five players on an easy run around midfield
 TT.t+=dt;const at=(u,o)=>{const R=5.2,L=22,per=2*L+2*PI*R;u=((u%per)+per)%per;let x,z,h;if(u<L){x=-L/2+u;z=R;h=0}else if(u<L+PI*R){const a=(u-L)/R;x=L/2+Math.sin(a)*R;z=Math.cos(a)*R;h=a}else if(u<2*L+PI*R){x=L/2-(u-L-PI*R);z=-R;h=PI}else{const a=(u-2*L-PI*R)/R;x=-L/2-Math.sin(a)*R;z=-Math.cos(a)*R;h=PI+a}return[35+x+Math.sin(h)*o,z+Math.cos(h)*o,h+PI/2]};
 const S=[['Q',0,0],['X',1.9,1.5],['Y',1.5,-1.5],['Z',-1.7,1.35],['C',-2,-1.4]],v=5.6;S.forEach(([k,u,o],i)=>{const A=slot(k),q=at(TT.t*v+u+Math.sin(TT.t*.7+i*2)*.35,o+Math.sin(TT.t*.5+i)*.2);A.o=null;A.dead=0;vel(A,q[0],q[1],dt);put(A,Math.atan2(A.vx,A.vz),{hands:k==='Q'?'carry':null},dt)});const q=at(TT.t*v+.4,0);TT.x=q[0];TT.z=q[1];TT.w=Math.sin(TT.t*.13)*.35;}
function players(al,dt){
 const ph=G.phase,L=G.los,eng=P&&QBP&&['pre','live','air','run','dead'].includes(ph);used=0;frame++;FIGURE.begin();act.forEach(A=>A.on=0);let nr=0;
 const ring=(A,c,s,pulse)=>{if(nr>=16)return;const q=s*(pulse?1+Math.sin(time*10)*.09:1);m4.makeScale(q,1,q);m4.setPosition(A.x,.035,A.z);ringM.setMatrixAt(nr,m4);ringM.setColorAt(nr,tc.set(c));nr++};
 if(ph==='title')title(dt);
 else if(!eng){ // between plays: they jog back and catch their breath
  const hx=clamp(L-5.5,-7,66),w=G.home-G.away;['Q','X','Y','Z','C'].forEach((k,i)=>{const A=slot(k),a=i/5*2*PI+.5;A.dead=0;if(Math.hypot(A.x-hx,A.z)>22){A.x=hx-4;A.z=Math.sin(a)*3}walk(A,hx+Math.cos(a)*1.5,Math.sin(a)*1.5,dt,7);const inn=Math.atan2(hx-A.x,-A.z);put(A,A.sp>1?Math.atan2(A.vx,A.vz):inn,{pose:ph==='final'?w>0?'party':w<0?'sad':'hips':'huddle'},dt)});
  for(let i=0;i<5;i++){const k='D'+i,A=slot(k);relay(A,k);A.dead=0;const x=clamp(L+6,4,78)+Math.sin(i*2.1)*1.3,z=-8+i*4;if(Math.hypot(A.x-x,A.z-z)>22){A.x=x+4;A.z=z}walk(A,x,z,dt,6);put(A,A.sp>1?Math.atan2(A.vx,A.vz):-PI/2,{pose:ph==='final'&&w<0?'party':['hips','breathe','stand'][i%3]},dt)}}
 else{
  const dead=ph==='dead',t=time-deadAt,bad=dead&&/int|sack|safety/.test(how),qA=slot('Q'),cA=carr()?slot(carr()):null,bl=M(ballPos.x,ballPos.y,ballPos.z,look);
  const near=A=>{let b=null,m=1e9;act.forEach(B=>{if(!B.D||!B.on2)return;const d=Math.hypot(B.x-A.x,B.z-A.z);if(d<m){m=d;b=B}});return[b,m]};
  ['Q'].concat(IDS).forEach(id=>{const o=id==='Q'?QBP:OFF[id],A=slot(id),isC=carr()===id;let h=PI/2,c={look:bl};
   if(tdOn&&!isC&&t>.25){const k=IDS.indexOf(id)+1,T0=cA||A;A.dead=0;if(T0!==A){walk(A,T0.x+Math.cos(k*1.3+2)*1.9,T0.z+Math.sin(k*1.3+2)*1.9,dt,7.5)}else coast(A,o,dt)}
   else if(dead&&A.o===o)coast(A,o,dt);else{A.dead=0;follow(A,o,al,dt)}
   const dir=Math.atan2(A.vx,A.vz),down=o.state==='down';
   if(id==='Q'){c.pose='gun';
    if(ph==='pre'){c.look=null;h=A.sp>1?dir:PI/2}
    else if(BALL.st==='qb'&&ph==='live'){c.hands='chest';c.keep=1;c.look=null;h=PI/2;if(A.sp>3&&A.vx>-1.5)h=PI/2+wrap(dir-PI/2)*.6;if(time-snapAt<.22)c.hands=null;
     if(aim){const to=aimTarget(aim),a=Math.atan2(L+to[1]-A.x,to[0]-12.5-A.z);c.look=M(L+to[1],1,to[0]-12.5);if(to[1]<o.pos[1]-1)h=PI/2;else{h=a-.35;c.aim=a-1.3;c.hands='cock'}}
     else{const r=P.runners.find(i=>canHand(i)&&dist(OFF[i].pos,o.pos)<2.4);if(r){const R=slot(r);c.hands='give';c.gs=-1;c.ball=M(R.x,1.9,R.z);c.look=c.ball}else{const q=P.prog[Math.floor(T/1.1)%Math.max(1,P.prog.length)];if(q)c.look=M(slot(q).x,2,slot(q).z)}}}
    else if(!isC&&thrT<.5){const a=Math.atan2(L+thrTo[1]-A.x,thrTo[0]-12.5-A.z);h=a-.1;c.aim=a+.4;c.hands='throw';c.t=thrT}
    else if(isC)h=dir;else{c.pose='stand';h=A.sp>1.4?dir:Math.atan2(ballPos.x-A.x,ballPos.z-A.z)}}
   else{c.pose='ready';
    if(ph==='pre'){c.look=null;if(id==='C'){c.pose=A.sp<.8?'center':'ready';if(A.sp<.5){c.reach=M(A.x+BALLX,.35,A.z);c.reachSide=-1}}h=A.sp>1.2&&Math.hypot(A.ox,A.oz)>.4?dir:PI/2}
    else{if(id==='C'&&time-snapAt<.16){c.pose='center'}else c.pose='breathe';h=A.sp>.9?dir:BALL.st==='held'||dead?A.h:Math.atan2(qA.x-A.x,qA.z-A.z);if(!isC&&A.sp>3&&BALL.st==='qb'&&T<1.1)c.look=null;
     if(!isC&&BALL.st==='held'&&!dead&&A.sp<2){c.pose='dready'}
     if(ph==='live'&&BALL.st==='qb'&&canHand(id)&&dist(o.pos,QBP.pos)<3){c.hands='pocket';A.side=A.z<qA.z?-1:1;A.b.side=A.side}
     if(BALL.st==='air'&&BALL.intended===id&&!dead){const left=BALL.t0+BALL.T-T,gap=dist(o.pos,BALL.to);if(left<.46&&gap<2.7){c.hands='catch';c.ball=bl;if(left<.17&&gap>1){c.prone=1;c.air=.35;h=Math.atan2(L+BALL.to[1]-A.x,BALL.to[0]-12.5-A.z)}else if(A.sp<2.2)h=Math.atan2(ballPos.x-A.x,ballPos.z-A.z)}}}}
   if(isC&&(BALL.st==='held'||dead)&&!(tdOn&&t>.3)){if(!A.carrying){A.carrying=1;const[n]=near(A);A.b.side=n?((n.x-A.x)*Math.cos(dir)-(n.z-A.z)*Math.sin(dir)>0?-1:1):A.z>0?-1:1}c.hands='carry';c.look=null;if(ph==='run'){if(stutter>0)c.low=.1;if(juke>0){c.low=.08;c.twist=-jukeDir*.35}}}else A.carrying=0;
   if(down){c.prone=1;c.down=t>.12?1:0;h=A.h;if(dead&&t>.75){c.prone=0}}
   if(dead&&!down){if(tdOn){if(isC){c.pose='party';if(A.sp<1.2)h=A.h+dt*3.2}else{if(A.sp<1.3){c.pose='party';if(cA)h=Math.atan2(cA.x-A.x,cA.z-A.z)}}}else if(bad&&!isC)c.pose=A.sp<1?'sad':null;else if(A.sp<.8)c.pose=isC?'stand':'hips'}
   put(A,h,c,dt,isC||id==='Q');A.b.flags.forEach(F=>{if(!o.flagless)F.gone=0});
   if(!dead){if(ph==='run'){if(isC)ring(A,'#ffffff',1.05)}else if(id!=='Q'){const hf=ph==='live'&&BALL.st==='qb'&&canHand(id);ring(A,hf?FLAG:o.esc?'#ffffff':COLORS[id],hf?1.25:1.02,hf)}else if(ph==='live'&&BALL.st==='qb'&&(aim?aim.bullet:nextBullet))ring(A,'#ff7a3d',1.1)}});
  const D=DEFS.map((d,i)=>['D'+i,d]);if(RUSH.active)D.push(['R',RUSH]);act.forEach(A=>{if(A.D)A.on2=0});
  D.forEach(([k,o])=>{const A=slot(k);A.on2=1;relay(A,k);const lunging=o.state==='lunge';
   if(dead&&A.o===o&&!(lunging&&t<.12))coast(A,o,dt);else{A.dead=0;follow(A,o,al,dt)}
   const dir=Math.atan2(A.vx,A.vz),toQ=Math.atan2(qA.x-A.x,qA.z-A.z);let h=toQ;const c={pose:'dready',look:bl};
   if(ph==='pre'&&A.sp>1.2&&Math.hypot(A.ox,A.oz)>.4)h=dir;
   else if(CARRIER||BALL.st==='air'&&o.breakAt!=null&&T>=o.breakAt||k==='R'&&ph!=='pre'){if(A.sp>1.1)h=dir;else if(cA)h=Math.atan2(cA.x-A.x,cA.z-A.z)}
   else if(o.turned&&A.sp>1.8||A.sp>3&&A.vx<.5)h=dir;
   const tg=cA||(BALL.st==='qb'?qA:null);
   if(lunging||o.state==='down'){c.prone=1;h=lunging&&o.lv?Math.atan2(o.lv[1],o.lv[0]):A.h;if(lunging){c.air=.38*Math.sin(PI*clamp(1-o.t/.24,0,1));c.snappy=1}else c.down=1}
   else if(tg&&!dead){const dx=tg.x-A.x,dz=tg.z-A.z,d=Math.hypot(dx,dz);if(d<2.4&&d>.1){const side=dx*Math.cos(A.h)-dz*Math.sin(A.h)>0?1:-1;c.reach=M(tg.x,1.75,tg.z);c.reachSide=side;c.bend=.25}}
   if(BALL.st==='air'&&!dead&&dist(o.pos,BALL.to)<1.7&&BALL.t0+BALL.T-T<.3){c.hands='catch';c.ball=bl}
   if(dead){if(A.sp<.8)h=A.h;c.pose=A.sp<1?'hips':null;if(o.hasFlag){c.prone=lunging&&t<.4?1:0;c.down=c.prone;if(t>.35)c.pose='flagup'}else if(o.state==='down'||lunging)c.prone=t<.6?1:0;else if(o.hasBall){c.hands='carry';c.pose='stand'}else if(tdOn)c.pose=A.sp<1?'sad':null;else if(bad&&t>.3)c.pose=A.sp<1?'party':null}
   put(A,h,c,dt);if(k==='R'&&!dead&&(ph==='pre'||BALL.st==='qb'))ring(A,'#ff3b30',1.12);
   if(o.hasFlag&&!pulled&&dead){const v=(cA||qA).b,F0=v.flags.slice().sort((a,b)=>a.p[0].distanceTo(A.b.f.p[0])-b.p[0].distanceTo(A.b.f.p[0]))[0];pulled={F:{s:1,init:1,p:F0.p.map(p=>p.clone()),o:F0.o.map(p=>p.clone())},A,t:0,from:F0.p[0].clone()};F0.gone=1}})}
 if(ph!=='dead'&&ph!=='call')pulled=null;
 ringM.count=nr;ringM.instanceMatrix.needsUpdate=true;ringM.instanceColor.needsUpdate=true;FIGURE.end();
 // flags
 let r=0;const pts=strip.p||(strip.p=Array.from({length:6},()=>new V3())),draw=F=>{if(r<RIB){F.p.forEach((p,i)=>pts[i].copy(p).multiplyScalar(PH));strip(ribM,r++,pts,.095)}};
 act.forEach(A=>{if(A.on&&!A.D)A.b.flags.forEach(F=>{if(!F.gone)draw(F)})});
 if(pulled&&pulled.A.on){pulled.t+=dt;const b=pulled.A.b;b.f.palm(-1,tv);tw.copy(pulled.from).lerp(tv,ss(0,.12,pulled.t));Body.chain(pulled.F,tw.clone(),b.vx,b.vz,null,time,dt);draw(pulled.F)}
 ribM.geometry.setDrawRange(0,r*5*6)}
const BALLX=.92;

// ===== ball =====
function ball(al,dt){const ph=G.phase,eng=P&&QBP&&['pre','live','air','run','dead'].includes(ph);prevB.copy(ballPos);landM.visible=false;let vis=true,ax=null,key='';
 const held=(A,mode)=>{const f=A.b.f;if(mode==='chest'){f.palm(1,tv);f.palm(-1,tw);tv.add(tw).multiplyScalar(.5)}else if(mode==='carry'){const s=A.b.side,i=s>0?5:8;f.palm(s,tv);tw.set(s*.05,-.14,.085).applyQuaternion(f.q[i]).add(f.p[i]);tv.lerp(tw,.6);ax=tw.set(0,1,0).applyQuaternion(f.q[i]).clone()}else f.palm(-1,tv);tv.multiplyScalar(PH);key=A.k+(mode==='carry'?'c':'');if(!ax)ax=mode==='cock'?new V3(Math.sin(A.b.h),.25,Math.cos(A.b.h)).normalize():new V3(Math.cos(A.b.h),.5,-Math.sin(A.b.h)).normalize()};
 if(!eng){if(ph==='title')held(slot('Q'),'carry');else vis=false}
 else if(ph==='pre'){const A=slot('C');tv.set(A.x+BALLX,.2,A.z);ax=new V3(1,0,0);key='g'}
 else if(ph==='dead'&&loose){loose.y-=17*dt;tv.copy(ballPos).addScaledVector(loose,dt);if(tv.y<.2){tv.y=.2;loose.y=Math.abs(loose.y)*.48;loose.x*=.66;loose.z=loose.z*.66+(Math.random()-.5)}key='l'}
 else if(BALL.st==='air'&&!(ph==='dead'&&(scorer||how==='int'))){const f=clamp((Math.max(0,T-DT+al*DT)-BALL.t0)/BALL.T,0,1),y=lerp(3.1,2.5,f)+BALL.apex/8*1.5*4*f*(1-f);tv.set(G.los+lerp(BALL.from[1],BALL.to[1],f),y,lerp(BALL.from[0],BALL.to[0],f)-12.5);key='a';landM.visible=ph==='air';landM.position.set(G.los+BALL.to[1],.045,BALL.to[0]-12.5);const q=.7+(1-f)*1.5;landM.scale.set(q,1,q);landM.material.opacity=.2+.6*f}
 else{const dB=ph==='dead'&&DEFS.findIndex(d=>d.hasBall),I=dB>=0&&dB!==false?slot('D'+dB):null;if(I)held(I,'carry');else if(BALL.st==='held'||scorer)held(slot(BALL.holder||scorer),tdOn&&time-deadAt>.3?'cock':'carry');else held(slot('Q'),aim?'cock':'chest')}
 if(!vis){ballM.visible=trailM.visible=false;holdKey='';return}
 if(key!==holdKey){if(holdKey&&key!=='a'&&key!=='l'&&key!=='g'){blendFrom.copy(ballPos);blendT=0}else if(key==='a'){blendFrom.copy(ballPos);blendT=.06}else blendT=9;holdKey=key}
 blendT+=dt;const bd=holdKey[0]==='Q'&&time-snapAt<.3?.24:.13;if(blendT<bd){const f=ss(0,1,blendT/bd);tv.lerpVectors(blendFrom,tv.clone(),f);if(bd>.2)tv.y+=Math.sin(f*PI)*.35}
 ballPos.copy(tv);ballM.visible=true;ballM.position.copy(ballPos);
 if(ax){tq.setFromUnitVectors(UP,ax);ballM.quaternion.slerp(tq,1-Math.exp(-25*dt))}else{ballV.subVectors(ballPos,prevB);if(ballV.lengthSq()>1e-6)ballM.quaternion.setFromUnitVectors(UP,ballV.normalize());spin+=dt*24;ballM.quaternion.multiply(tq.setFromAxisAngle(UP,spin))}
 const tr=trailM.userData.p,fly=key==='a'&&ph==='air';if(fly)tr.push(ballPos.clone());if((!fly||tr.length>22)&&tr.length)tr.shift();trailM.visible=tr.length>2;if(trailM.visible){strip(trailM,0,Array.from({length:22},(_,i)=>tr[Math.max(0,Math.min(tr.length-1,tr.length-22+i))]),.13);trailM.material.uniforms.o.value=damp(trailM.material.uniforms.o.value,fly?1:0,10,dt)}}
function aiming(){const on=!!(aim&&G.phase==='live'&&BALL.st==='qb');dotM.visible=retM.visible=on;if(!on)return;const to=aimTarget(aim),f0=QBP.pos,ar=ballArc(f0,to,aim.bullet),back=to[1]<f0[1]-1,c=back?(G.rushOn?'#ffffff':'#ff7a64'):aim.bullet?'#ff7a3d':'#ffffff';dotM.visible=!back;
 for(let i=0;i<16;i++){const f=(i+time*1.8%1)/16,s=.55+.6*f;m4.makeScale(s,s,s);m4.setPosition(G.los+lerp(f0[1],to[1],f),lerp(3,1,f)+ar.apex/8*1.5*4*f*(1-f),lerp(f0[0],to[0],f)-12.5);dotM.setMatrixAt(i,m4)}dotM.instanceMatrix.needsUpdate=true;dotM.material.color.set(c);retM.material.color.set(c);retM.position.set(G.los+to[1],.06,to[0]-12.5);const q=1+Math.sin(time*9)*.05;retM.scale.set(q,1,q)}

// ===== the letters over the receivers =====
const proj=(x,y,z)=>{tv.set(x,y,z).project(cam);return[(tv.x+1)/2*W2,(1-tv.y)/2*H2]};let tagA=0;
function overlay(dt){lx.setTransform(DPR,0,0,DPR,0,0);lx.clearRect(0,0,W2,H2);const ph=G.phase,on=P&&QBP&&(ph==='pre'||ph==='live'&&BALL.st==='qb');tagA=damp(tagA,on?1:0,on?9:14,dt);if(!P||!QBP||tagA<.02||!['pre','live','air','run'].includes(ph))return;
 const r=clamp(H2/34,10,19);IDS.forEach(id=>{const A=slot(id),[x0,y0]=proj(A.x-1.35,1.3,A.z),y=y0,x=x0-r*.7;lx.globalAlpha=tagA;lx.beginPath();lx.arc(x,y,r,0,7);lx.fillStyle=COLORS[id];lx.fill();lx.fillStyle='#11151c';lx.font=`800 ${r*1.05}px Unbounded,"Arial Black",sans-serif`;lx.textAlign='center';lx.textBaseline='middle';lx.fillText(DL(id),x,y+r*.06)});lx.globalAlpha=1}

// ===== frame =====
let perfN=0,perfT=0,q=0,qPrev=0,qHold=false;const QS=[1,.75,.58];
function sizeGL(){const lim=Math.sqrt(3.8e6/(W2*H2));ren.setPixelRatio(Math.min(DPR,2,Math.max(1,lim))*QS[q]);ren.setSize(W2,H2,false)}
function setQ(n){q=n;const m=q>1?1024:2048;if(sun.shadow.mapSize.x!==m){sun.shadow.mapSize.set(m,m);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}sizeGL()}
// slow frames: draw fewer pixels. If that doesn't help, the screen itself is capped, so go back to full sharpness
function perf(dt){if(qHold||document.hidden||dt>.09)return;perfN++;perfT+=dt;if(perfN<90)return;const a=perfT/perfN;perfN=perfT=0;if(qPrev&&a>qPrev*.93){qHold=true;setQ(q-1);return}if(a>.0235&&q<QS.length-1){qPrev=a;setQ(q+1)}else qPrev=0}
const ray=new T3.Raycaster(),plane=new T3.Plane(new V3(0,1,0),-1);
window.SCENE={
 init(){ren=new T3.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});ren.shadowMap.enabled=true;ren.shadowMap.type=T3.PCFSoftShadowMap;lay=$('#lay');lx=lay.getContext('2d');scn=new T3.Scene();cam=new T3.PerspectiveCamera(FOV,1,2,260);
  sun=new T3.DirectionalLight('#fff3df',2.75);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{near:20,far:100});sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;sun.shadow.radius=2.5;scn.add(sun,sun.target,new T3.HemisphereLight('#e6f3ff','#86a78a',1.55));
  grass();FIGURE.build(scn);marks();ready=true;cv.addEventListener('webglcontextlost',e=>e.preventDefault())},
 fontsReady(){paintField();FIGURE.numbers()},
 resize(){if(!ready)return;const s=$('#stage');W2=Math.max(1,s.clientWidth);H2=Math.max(1,s.clientHeight);DPR=Math.min(2.5,devicePixelRatio||1);sizeGL();lay.width=Math.round(W2*DPR);lay.height=Math.round(H2*DPR);cam.aspect=W2/H2;cam.updateProjectionMatrix();cut=true},
 before(){IDS.forEach(i=>{const o=OFF[i];if(o)o._p=o.pos.slice()});if(QBP)QBP._p=QBP.pos.slice();DEFS.forEach(d=>d._p=d.pos.slice());if(RUSH)RUSH._p=RUSH.pos.slice()},
 pickGround(nx,ny){ray.setFromCamera(new T3.Vector2(nx*H2/W2*2-1,1-ny*2),cam);const h=ray.ray.intersectPlane(plane,tv)||tv;return[h.z+12.5,h.x-G.los]}, // measured at waist height, because people tap bodies
 render(rdt,gdt,al){if(!ready)return;const ph=G.phase;
  if(ph==='dead'&&wasPh!=='dead'){deadAt=time;const p=pending;how=p?p.type:'';loose=null;pulled=null;if(flash>0){tdOn=true;flash=0;if(!CARRIER)scorer=IDS.slice().sort((a,b)=>dist(OFF[a].pos,BALL.to)-dist(OFF[b].pos,BALL.to))[0];const c=OFF[carr()]?OFF[carr()].pos:QBP.pos;confetti(G.los+c[1],c[0]-12.5)}
   else if(p&&p.type==='inc')loose=new V3(clamp((BALL.to[1]-BALL.from[1])*.2,-4,4),2.6,clamp((BALL.to[0]-BALL.from[0])*.2,-3,3));if(p)try{if(IS_TOUCH&&navigator.vibrate)navigator.vibrate(p.type==='gain'?18:[25,40,25])}catch(e){}}
  if(ph!=='dead'){loose=null;tdOn=false;scorer=null;how=''}
  if(ph==='live'&&wasPh==='pre')snapAt=time;if(ph==='air'&&wasPh==='live'){thrT=0;thrTo=BALL.to} // a quick catch replaces BALL while he is still following through
  if(ph!==wasPh&&(ph==='title'||wasPh==='title'))cut=true;if(ph==='pre'&&wasPh!=='pre'&&Math.abs(C.x-G.los)>32)cut=true;wasPh=ph;
  const slow=ph==='dead'&&time-deadAt<.12?.3:1,dt=Math.min(.05,(['live','air','run','dead'].includes(ph)?gdt:rdt)*slow);time+=dt;thrT+=dt;
  if(P!==routeP)buildRoutes();const pre=ph==='pre';routeG.visible=pre||ph==='live'&&time-snapAt<.35;routeG.position.x=G.los;RT.forEach(m=>{m.material.uniforms.r.value=(time-routeAt)*34;m.material.uniforms.o.value=pre?.95:clamp(1-(time-snapAt)/.35,0,1)});
  const play=['pre','live','air','run','dead'].includes(ph);losM.visible=play;ltgM.visible=(play||ph==='call')&&G.line===35&&G.mode!=='pat'&&!G.practice;losM.position.x=G.los;ltgM.position.x=35;
  players(al,dt);ball(al,dt);aiming();particles(dt);moveCam(rdt);ren.render(scn,cam);overlay(rdt);perf(rdt)}};
SCENE.dbg={C,act,slot,get cam(){return cam},get ren(){return ren},ballPos,get time(){return time},cut(){cut=true}};
})();
