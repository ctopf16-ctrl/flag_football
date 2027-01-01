// League Night from above: a painted city lot under the streetlamps, camera, ball, flags and who does what. It only reads the game state from the shared rules
// in ../3d/engine.js and never changes one. World units are yards: x = downfield, z = across, y = up.
(function(){
const T3=THREE,{Vector3:V3}=T3,PI=Math.PI,{SCALE}=FIGURE,PH=SCALE;
const lerp=(a,b,t)=>a+(b-a)*t,damp=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt)),wrap=a=>{a=(a+PI)%(2*PI);return a<0?a+PI:a-PI},ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
let ren,scn,cam,sun,fill,W2=1,H2=1,DPR=1,lay,lx,time=0,ready=false;
const {HOME,AWAY,REF,FLAG,INK,BONE,CAST,MUTE}=CREW;

const {FX0,FX1,FZ,TOWERS,SUN,cvs,scuff,stampWear}=WORLD;
// ===== marks on the ground: line of scrimmage, line to gain, routes, rings, aim =====
let losM,ltgM,routeG,ringM,dotM,retM,landM,trailM,ribM,ballM,fxM;const RT=[],m4=new T3.Matrix4(),tc=new T3.Color(),tv=new V3(),tw=new V3(),tq=new T3.Quaternion(),UP=new V3(0,1,0);
const basic=(c,o,x)=>new T3.MeshBasicMaterial(Object.assign({color:c,transparent:true,opacity:o,depthWrite:false},x));
const flat=(c,o,w,h,y)=>{const m=new T3.Mesh(new T3.PlaneGeometry(w,h),basic(c,o));m.rotation.x=-PI/2;m.position.y=y;m.renderOrder=1;scn.add(m);return m};
function ribbon(pts,w){const P2=[];for(let i=0;i<pts.length;i++){const a=pts[i-1],b=pts[i],c=pts[i+1];if(a&&c){const r=Math.min(1,dist(a,b)/2,dist(b,c)/2),p=add(b,mul(unit(sub(a,b)),r)),q=add(b,mul(unit(sub(c,b)),r));for(let j=0;j<=8;j++){const t=j/8;P2.push(add(mul(p,(1-t)*(1-t)),add(mul(b,2*t*(1-t)),mul(q,t*t))))}}else P2.push(b)}
 const pos=[],s=[],idx=[];let L=0;P2.forEach((p,i)=>{const d=unit(sub(P2[Math.min(P2.length-1,i+1)],P2[Math.max(0,i-1)]));if(i)L+=dist(P2[i-1],p);pos.push(p[1]+d[0]*w,0,p[0]-d[1]*w,p[1]-d[0]*w,0,p[0]+d[1]*w);s.push(L,L);if(i){const k=i*2;idx.push(k-2,k-1,k,k-1,k+1,k)}});
 return{pos,s,idx,L,end:P2[P2.length-1],dir:unit(sub(P2[P2.length-1],P2[P2.length-2]))}}
const rMat=c=>new T3.ShaderMaterial({transparent:true,depthWrite:false,side:T3.DoubleSide,uniforms:{c:{value:new T3.Color(c)},r:{value:0},d:{value:0},o:{value:1}},vertexShader:'attribute float s;varying float v;void main(){v=s;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 c;uniform float r,d,o;varying float v;void main(){if(v>r||v<.7||o<.35)discard;if(d>.5&&fract(v*.55)>.6)discard;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'});
let routeP=null,routeAt=0;
function buildRoutes(){routeP=P;routeAt=time;RT.forEach(m=>{routeG.remove(m);m.geometry.dispose();m.material.dispose()});RT.length=0;if(!P)return;
 const mk=(pts,c,dash,stop,w=.17,u=0)=>{if(!u)mk(pts,'#0a0e24',dash,stop,.29,1); // a dark edge under every line
  if(pts.length<2||dist(pts[0],pts[1])<.05)return;const R=ribbon(pts.map(q=>[q[0]-12.5,q[1]]),w),{pos,s,idx:ix,end:e,dir:d}=R,n=[d[1],-d[0]],b=pos.length/3,V=p=>{pos.push(p[1],0,p[0]);s.push(R.L)};
  if(stop){const l=u?.98:.85,a=add(e,mul(n,l)),z=sub(e,mul(n,l)),f=mul(d,w);V(add(a,f));V(sub(a,f));V(add(z,f));V(sub(z,f));ix.push(b,b+1,b+2,b+1,b+3,b+2)}else{const l=u?1:.72,t=u?1.55:1.25,g0=sub(e,mul(d,u?.14:0));V(add(e,mul(d,t)));V(add(g0,mul(n,l)));V(sub(g0,mul(n,l)));ix.push(b,b+1,b+2)}
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(pos,3));g.setAttribute('s',new T3.Float32BufferAttribute(s,1));g.setIndex(ix);const m=new T3.Mesh(g,rMat(c));m.material.uniforms.d.value=dash?1:0;m.frustumCulled=false;m.renderOrder=u?1.5:2;m.position.y=u?0:.01;routeG.add(m);RT.push(m)};
 IDS.forEach(id=>mk(fullPath(P,id,3,99),COLORS[id],P.runners.includes(id)&&P.cat!=='PASS',P.paths[id].stop))}
const RIB=12;
function marks(){
 losM=flat('#58a8ff',.95,.24,25,.02);ltgM=flat('#ffd800',1,.34,25,.022);routeG=new T3.Group();routeG.position.y=.04;scn.add(routeG);
 const ring=(a,b,n)=>{const g=new T3.RingGeometry(a,b,n||44);g.rotateX(-PI/2);return g};
 ringM=new T3.InstancedMesh(ring(1,1.32,20),basic('#fff',1),16);ringM.frustumCulled=false;ringM.setColorAt(0,tc.set('#fff'));ringM.renderOrder=3;scn.add(ringM);
 dotM=new T3.InstancedMesh(new T3.BoxGeometry(.36,.36,.36),new T3.MeshBasicMaterial({color:'#fff',depthTest:false,transparent:true}),16);dotM.frustumCulled=false;dotM.renderOrder=8;scn.add(dotM);
 {const g=ring(.95,1.25,20),t=[g.toNonIndexed()];for(let i=0;i<4;i++){const b=new T3.PlaneGeometry(.75,.28);b.rotateX(-PI/2);b.translate(1.6,0,0);b.rotateY(i*PI/2);t.push(b.toNonIndexed())}const pos=[];t.forEach(b=>pos.push(...b.attributes.position.array));const G2=new T3.BufferGeometry();G2.setAttribute('position',new T3.Float32BufferAttribute(pos,3));retM=new T3.Mesh(G2,basic('#fff',1,{depthTest:false}))}retM.renderOrder=7;scn.add(retM);landM=new T3.Mesh(ring(.76,1,20),basic('#ffe14a',1));landM.renderOrder=2;scn.add(landM);
 // ball
 const pr=[];for(let i=0;i<=18;i++){const t=i/18*PI;pr.push(new T3.Vector2(Math.pow(Math.sin(t),.82)*.17,-Math.cos(t)*.31))}
 ballM=new T3.Mesh(new T3.LatheGeometry(pr,18),new T3.MeshLambertMaterial({map:cvs(128,64,(g,w,h)=>{g.fillStyle='#8a4320';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(0,9,w,5);g.fillRect(0,h-14,w,5);for(const x of[20,84]){g.fillRect(x,19,5,26);for(let i=0;i<5;i++)g.fillRect(x-7,20+i*5.4,19,3)}})}));ballM.castShadow=true;ballM.scale.setScalar(1.35);scn.add(ballM);
 // ball trail and the players' flags are ribbons rebuilt every frame
 const rib=(n,k,mat)=>{const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(new Float32Array(n*k*6),3).setUsage(T3.DynamicDrawUsage));const nn=new Float32Array(n*k*6);for(let i=1;i<nn.length;i+=3)nn[i]=1;g.setAttribute('normal',new T3.BufferAttribute(nn,3));const a=new Float32Array(n*k*2),ix=[];for(let r=0;r<n;r++)for(let i=0;i<k;i++){const b=(r*k+i)*2;a[b]=a[b+1]=i/(k-1);if(i)ix.push(b-2,b-1,b,b-1,b+1,b)}g.setAttribute('a',new T3.BufferAttribute(a,1));g.setIndex(ix);const m=new T3.Mesh(g,mat);m.frustumCulled=false;scn.add(m);return m};
 ribM=rib(RIB,6,new T3.MeshLambertMaterial({color:FLAG,side:T3.DoubleSide,emissive:'#6a4e00'}));ribM.castShadow=true;
 trailM=rib(1,22,new T3.ShaderMaterial({transparent:true,depthWrite:false,side:T3.DoubleSide,uniforms:{o:{value:0}},vertexShader:'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float o;varying float v;void main(){float k=floor(v*7.)/7.;if(k*o<.12||fract(v*7.)<.18)discard;gl_FragColor=vec4(1.,.55+.45*k,.2+.8*k,1.);}'}));trailM.renderOrder=4;
 fxM=new T3.InstancedMesh(new T3.BoxGeometry(1,1,1),new T3.MeshBasicMaterial(),MAXP);fxM.frustumCulled=false;fxM.setColorAt(0,tc.set('#fff'));scn.add(fxM)}
const MAXP=420;
function strip(mesh,r,pts,w){const pa=mesh.geometry.attributes.position,k=pts.length;for(let i=0;i<k;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(k-1,i+1)],p=pts[i];tv.subVectors(b,a);tw.subVectors(cam.position,p).cross(tv);const l=tw.length();if(l>1e-5)tw.multiplyScalar(w/l);else tw.set(w,0,0);const j=(r*k+i)*2;pa.setXYZ(j,p.x+tw.x,p.y+tw.y,p.z+tw.z);pa.setXYZ(j+1,p.x-tw.x,p.y-tw.y,p.z-tw.z)}pa.needsUpdate=true}

// ===== blocky effects: grit, dust, stars, streaks, sweat, confetti =====
const PT=[],PF=[],ST=[],rn=k=>(Math.random()-.5)*k,pick=a=>a[Math.random()*a.length|0];let stop=0,conf=0,wasB=0,wasS=0,sweatT=0;
const spawn=p=>{if(PT.length>=MAXP)PT.shift();PT.push(Object.assign({y:.1,vx:0,vy:0,vz:0,g:19,s:.14,rx:Math.random()*6,ry:Math.random()*6,vr:rn(16),max:p.life},p))};
const GRIT=['#8c92bd','#b4b9de','#5c6290','#2a2c4e','#6a6f9e'];
const crumb=(x,z,vx,vz,n,up)=>{for(let i=0;i<n;i++)spawn({x:x+rn(.4),z:z+rn(.4),vx:vx*(.3+Math.random()*.7)+rn(2.4),vz:vz*(.3+Math.random()*.7)+rn(2.4),vy:up*(.6+Math.random()*.9),life:.3+Math.random()*.3,s:.1+Math.random()*.11,c:pick(GRIT)})};
const puff=(x,z,vx,vz,s,n)=>{for(let i=0;i<(n||1);i++){if(PF.length>=60)PF.shift();const q=n>2?1.5:.5;PF.push({x:x+rn(q),y:.2+Math.random()*(n>2?.6:.2),z:z+rn(q),vx:vx+rn(1.6),vz:vz+rn(1.6),t:0,d:.26+Math.random()*.16,s:s*(.24+Math.random()*.26)})}};
const star=(x,y,z,s,c)=>{if(ST.length<12)ST.push({x,y,z,s,c:c||'#ffffff',t:0,d:.2,a:Math.random()*2})};
const burstFx=(x,y,z,n,sp,cols)=>{for(let i=0;i<n;i++){const a=i/n*2*PI+rn(.3),e=rn(1.3);spawn({x,y,z,vx:Math.cos(a)*sp,vy:sp*.35+e*3,vz:Math.sin(a)*sp,g:7,life:.22+Math.random()*.16,s:.2,c:pick(cols),k:1})}};
// the big shove of a juke: dust and grit fly the other way from the foot that did it
Body.onPush=(b,x,z,d)=>{if(!b.live)return;puff(x,z,b.vx*.2,-d*3.2,.5,3);crumb(x,z,b.vx*.2,-d*5.5,7,3.8)};
Body.onStep=(b,x,z,sp,acc)=>{if(!b.live||sp<1.9)return;const hard=clamp((acc-8)/14,0,1),l=Math.hypot(b.vx,b.vz)||1,ux=b.vx/l,uz=b.vz/l;
 if(hard>.15||b.focus)crumb(x,z,-ux*(1.6+hard*3),-uz*(1.6+hard*3),1+Math.round(hard*4),2.4+hard*2.4);
 if(hard>.35||b.focus&&sp>3.4)puff(x-ux*.2,z-uz*.2,-ux*1.6,-uz*1.6,.34+hard*.3,hard>.5?3:1);
 if(hard>.25||Math.random()<.12)scuff(x,z,Math.atan2(b.vz,b.vx),.4+hard*.9,.15+hard*.1,.2+hard*.25);
 if(window.LSND)LSND.step(b.focus?1:.42,hard,sp)};
function particles(dt){FX.forEach(f=>{if(f.flag||Math.random()<.4)return;crumb(G.los+f.d,f.a-12.5,f.vx*.12,0,1,3.2)});FX.length=0;POPS.length=0;
 const A0=CARRIER&&G.phase==='run'?slot(CARRIER):null,hy=1.8;
 if(A0){const l=A0.sp||1,ux=A0.vx/l,uz=A0.vz/l;
  if(stutter>0&&wasS<=0)puff(A0.x+ux*.8,A0.z,ux*2.5,0,.5,4);
  if(burst>0&&wasB<=0){puff(A0.x,A0.z,-ux*4,-uz*4,.7,6);star(A0.x-ux,1,A0.z-uz,1.5,'#7fe3ff')}
  if(burst>0)if(Math.random()<dt*45)spawn({x:A0.x-ux*.9+rn(.6),y:.5+Math.random()*3,z:A0.z-uz*.9+rn(1.6),vx:-ux*3,vz:-uz*3,g:0,life:.16,s:.09,L:1.5+Math.random()*1.3,h:Math.atan2(-uz,ux),c:Math.random()<.5?'#ffffff':'#7fe3ff'});
  wasB=burst;wasS=stutter}else wasB=wasS=0;
 if(conf>0){conf-=dt;const c=C;for(let i=0;i<3;i++)if(Math.random()<dt*42)spawn({x:c.x+rn(26),y:8+Math.random()*3,z:c.z+rn(18),vx:rn(4),vy:-1,vz:rn(3),g:2.2,fl:1,life:2.4,s:.24,c:pick(['#ffd800','#ff3b3b','#3f7bff','#ffffff','#38d66b','#ff7ad9']),vr:rn(18)})}
 // tired players throw off drops of sweat
 if((sweatT+=dt)>.16){sweatT=0;act.forEach(A=>{if(!A.on||A.b.gas<.3||A.sp>3||A.b.prone>.4||Math.random()>A.b.gas*.5)return;tv.copy(A.b.f.p[3]).multiplyScalar(PH);const d=Math.random()<.5?-1:1;spawn({x:tv.x+d*.5,y:tv.y+.4,z:tv.z,vx:d*2,vy:3.2,vz:rn(1),g:13,life:.4,s:.13,c:'#9fe8ff'})})}
 const o=particles.o||(particles.o=new T3.Object3D());let n=0;for(let i=PT.length-1;i>=0;i--){const p=PT[i];p.life-=dt;if(p.life<=0){PT.splice(i,1);continue}p.vy-=p.g*dt;const d=Math.exp(-(p.fl?1.6:p.k?5:.8)*dt);p.vx*=d;p.vz*=d;if(p.fl)p.vy=Math.max(p.vy,-3.4);p.x+=p.vx*dt+(p.fl?Math.sin(p.life*7+p.rx)*dt*1.6:0);p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.07){p.y=.07;p.vy=p.vx=p.vz=0;p.vr=0}
  p.rx+=p.vr*dt;p.ry+=p.vr*.7*dt;const k=p.fl||p.L?1:Math.min(1,p.life/(p.max*.35));o.position.set(p.x,p.y,p.z);if(p.L){o.rotation.set(0,p.h,0);o.scale.set(p.L*Math.min(1,p.life/p.max*1.6),p.s,p.s)}else{o.rotation.set(p.rx,p.ry,0);o.scale.set(p.s*k,p.s*k*(p.fl?1.3:1),p.s*k*(p.fl?.15:1))}o.updateMatrix();fxM.setMatrixAt(n,o.matrix);fxM.setColorAt(n,tc.set(p.c));n++}
 fxM.count=n;fxM.instanceMatrix.needsUpdate=true;fxM.instanceColor.needsUpdate=true;
 n=0;for(let i=PF.length-1;i>=0;i--){const p=PF[i];p.t+=dt;const u=p.t/p.d;if(u>=1){PF.splice(i,1);continue}const d=Math.exp(-5*dt);p.vx*=d;p.vz*=d;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=1.1*dt;o.position.set(p.x,p.y,p.z);o.quaternion.copy(cam.quaternion);o.scale.setScalar(p.s*(u<.35?.6+u*1.6:1.16*(1-(u-.35)/.65)+.12));o.updateMatrix();brM.setMatrixAt(n,o.matrix);brM.setColorAt(n,tc.set(u<.3?'#fff6d8':u<.65?'#d9c79a':'#a08a5e'));n++}
 brM.count=n;brM.instanceMatrix.needsUpdate=true;brM.instanceColor.needsUpdate=true;
 n=0;for(let i=ST.length-1;i>=0;i--){const p=ST[i];p.t+=dt;const u=p.t/p.d;if(u>=1){ST.splice(i,1);continue}o.position.set(p.x,p.y,p.z);o.quaternion.copy(cam.quaternion);o.rotateZ(p.a+u*.5);o.scale.setScalar(p.s*(u<.3?.5+u/.3*.5:1-(u-.3)/.7*.85));o.updateMatrix();stM.setMatrixAt(n,o.matrix);stM.setColorAt(n,tc.set((u*8|0)%2?'#ffffff':p.c));n++}
 stM.count=n;stM.instanceMatrix.needsUpdate=true;stM.instanceColor.needsUpdate=true}

// ===== the sideline and the lights =====
let brM,shM,stM;
function sprites(){const inst=(g,m,n)=>{const o=new T3.InstancedMesh(g,m,n);o.frustumCulled=false;o.setColorAt(0,tc.set('#fff'));scn.add(o);return o};
 brM=inst(new T3.CircleGeometry(1,8),new T3.MeshBasicMaterial(),60);
 const s=new T3.Shape();for(let i=0;i<16;i++){const a=i/16*2*PI,r=i%2?.42:i%4?.72:1;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
 stM=inst(new T3.ShapeGeometry(s),new T3.MeshBasicMaterial({depthTest:false,transparent:true}),12);stM.renderOrder=9;
 const g=new T3.CircleGeometry(1,14);g.rotateX(-PI/2);shM=new T3.InstancedMesh(g,basic('#04122a',.5),40);shM.frustumCulled=false;shM.renderOrder=1;scn.add(shM)}
let nsh=0;
// one hard oval under everyone, the way a sprite is pinned to the ground. It shrinks when he jumps
function floodShadow(A){if(nsh>=40)return;const b=A.b,pr=b.prone||0,k=1/(1+(b.hop||0)*.9),r=.55*PH*k,l=1+pr*.7,a=b.h,x=A.x+(A.px||0),z=A.z+(A.pz||0)+(b.lagO||0)*PH;m4.makeRotationY(a);m4.scale(tw.set(r,1,r*.72*l));m4.setPosition(x+Math.sin(a)*pr*.6,.028,z+Math.cos(a)*pr*.6);shM.setMatrixAt(nsh++,m4)}

// ===== camera: tilted and close, always holding everyone who matters =====
const CALM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,FOV=24,PIT=.78;
const C={x:10,z:0,h:26,p:PIT,w:0,y:0,vx:0,vz:0,vh:0,vp:0,vw:0,vy:0,sh:0,gx:10,gz:0,gh:26};let cut=true,wasPh='';
// F is the framing the camera is heading for. It holds until someone who matters would be crowded out, then moves only as far as it has to,
// so a snap, a handoff or a juke doesn't drag the whole field around.
const F={x:0,z:0,h:26,x0:0,z0:0,h0:26,ball:null};let line={L:0,lo:-6,hi:6};
const keepIn=(a,lo,hi)=>lo>hi?(lo+hi)/2:clamp(a,lo,hi);
// What the tilted camera really sees of the ground: WK yards across for each yard of h (times the screen shape), NB yards of h below the middle, FT above it.
const HF=FOV*PI/360,WK=Math.sin(PIT),SD=Math.sin(PIT)**2/(2*Math.tan(HF)),SR=Math.sin(PIT)*Math.cos(PIT)/(2*Math.tan(HF)),NB=SR-SD/Math.tan(PIT+HF),FT=SD/Math.tan(PIT-HF)-SR;
const NEAR=13.6,WIDE=28,LOSAT=.35; // NEAR: the near sideline (12.5) and a strip past it stay in view. WIDE: the h that shows the field from sideline to sideline. LOSAT: how far across the screen the line of scrimmage sits
const nearZ=(z,h)=>Math.max(z,NEAR-NB*h);
// pull back for a deep ball and the camera backs off with you: it always shows the spot you're aiming at and some ground past it
const aimView=L=>{if(!aim||G.phase!=='live')return null;const y=aimTarget(aim)[1];return{hi:L+Math.min(66,y+4+Math.max(0,y)*.16),out:clamp((y-14)*.14,0,4.5)}};
const lineup=(asp,min)=>{const h=Math.max(min,WIDE,36/asp),w=h*asp*WK;return{x:line.L+w*(.5-LOSAT),h}}; // room behind the quarterback, open ground on the right
const RUNH=25,runZ=(z,at,h)=>Math.min(nearZ(z,h),Math.max(z,at-3.6+FT*h)); // near sideline in view, unless that would cut off whoever has the ball on the far side
function goal(){const ph=G.phase,asp=W2/H2,L=G.los,fit=(h,w)=>Math.max(h,w/asp/WK); // h, w: yards that must be visible down and across the screen. .72: a low camera sees less of the width
 if(ph==='title'){const off=asp>1.4?2.55:0;return{x:TT.x-Math.cos(TT.w)*off,z:TT.z+Math.sin(TT.w)*off,h:asp>1.4?22:28,p:.3,w:TT.w,y:asp>1.4?1.54:0,r:9}}
 if(ph==='call'||ph==='final'){line={L,lo:-6,hi:6};const l=lineup(asp,26),fin=ph==='final';F.x=fin?clamp(L-1,2,68):l.x;F.z=fin?-1.3:nearZ(2,l.h);F.h=fin?fit(19,30):l.h;return{x:F.x,z:F.z,h:F.h,p:PIT,r:2.8}}
 if(ph==='pre'||cut&&P&&QBP&&ph!=='dead'){const zs=IDS.map(i=>P.pos[i][0]-12.5);line={L,lo:Math.min(...zs,-6),hi:Math.max(...zs,6)};const l=lineup(asp,clamp(line.hi-line.lo+9,23,30));F.x=l.x;F.h=line.h=l.h;F.z=nearZ(Math.max((line.lo+line.hi)/2*.9-1.3,line.hi+2-F.h*NB),F.h);if(ph==='pre')return{x:F.x,z:F.z,h:F.h,p:PIT,r:2.8+clamp((Math.abs(C.x-F.x)-8)*.15,0,1.2)}}
 if(ph==='dead'){const t=time-deadAt;if(tdOn){const A=slot(carr()||'Q'),u=ss(.1,.6,t);F.x=A.x;F.z=clamp(A.z,-10.5,10.5)+.3;F.h=fit(18,17); // the scorer stands between the big word and the buttons
   return{x:F.x,z:F.z,h:F.h,p:lerp(PIT,.52,u),w:.34*u*(A.z>0?-1:1)+Math.sin(t*.4)*.07*u,y:2.9*u,r:3}}
  const s=loose&&loose.spot||ballPos;F.h=fit(24,22);F.x=keepIn(F.x,s.x-2,s.x+3);F.z=runZ(clamp(keepIn(F.z,s.z*.88-.8,s.z*.88+.8),-10,10),s.z,F.h);return{x:F.x,z:F.z,h:F.h,p:PIT-.05,y:.5,r:1.9}}
 const front=h=>h*asp*WK*.15,back=h=>h*asp*WK*.5-7; // how far the camera may sit ahead of the runner
 if(CARRIER){const c=carrierObj().pos,h=fit(RUNH,27.5),x=L+c[1],z=(c[0]-12.5)*.74;F.h=h;F.x=keepIn(F.x,x+front(h),x+back(h));F.z=runZ(clamp(keepIn(F.z,z-1.6,z+1.6),-7,7),c[0]-12.5,h);return{x:F.x,z:F.z,h,p:PIT,r:2.9,rz:2.2}}
 if(BALL.st==='air'){if(F.ball!==BALL){F.ball=BALL;F.x0=F.x;F.z0=F.z;F.h0=F.h} // slide over to where a runner would be framed, so the catch itself changes nothing
  const f=ss(0,.85,clamp((T-BALL.t0)/BALL.T,0,1)),h=lerp(F.h0,Math.min(F.h0,fit(RUNH,27.5)),f),x=L+BALL.to[1],z=(BALL.to[0]-12.5)*.74;F.x=lerp(F.x0,keepIn(F.x0,x+front(h),x+back(h)),f);F.z=lerp(F.z0,runZ(clamp(keepIn(F.z0,z-1.6,z+1.6),-7,7),BALL.to[0]-12.5,h),f);return{x:F.x,z:F.z,h,p:PIT,r:2.9}}
 let lo=L+QBP.pos[1]-4,hi=L+13,zl=-6,zh=6;IDS.forEach(i=>{const p=OFF[i].pos;hi=Math.max(hi,Math.min(L+32,L+p[1]+3.5));zl=Math.min(zl,p[0]-12.5);zh=Math.max(zh,p[0]-12.5)});
 const av=aimView(L),k=asp*WK*.95,far=Math.max(44,48/asp);F.h=clamp((hi-lo)/k,Math.max(WIDE,line.h||0),far);if(av){F.h=clamp(Math.max(F.h+av.out,(av.hi-lo)/k,(av.hi-L)/.8/k),F.h,52);hi=Math.max(hi,av.hi)}
 const h=F.h,w=h*k*.5;F.x=keepIn(F.x,hi-w,lo+w);F.z=nearZ(keepIn(F.z,zh+1.9-h*NB,zl-3+h*.55),h);return{x:F.x,z:F.z,h,p:PIT,r:av?2.9:2.4,rh:av?2.7:0}}
// The camera chases a softened copy of the goal, so it eases into a move as well as out of it
function sd(k,vk,to,r,dt){const w=r*2,x=C[k]-to,e=1/(1+w*dt+.48*w*w*dt*dt+.235*(w*dt)**3),t=(C[vk]+w*x)*dt;C[vk]=(C[vk]-w*t)*e;C[k]=to+(x+t)*e}
function moveCam(dt){const ph0=G.phase;const g=SCENE.dbg.spy?SCENE.dbg.spy(time):DEF.frame(goal(),W2/H2,WK);g.w=g.w||0;g.y=g.y||0;if(cut){Object.assign(C,{x:g.x,z:g.z,h:g.h,p:g.p,w:g.w,y:g.y,gx:g.x,gz:g.z,gh:g.h,vx:0,vz:0,vh:0,vp:0,vw:0,vy:0});cut=false}
 else if(dt>0){const rz=g.rz||g.r;C.gx=damp(C.gx,g.x,g.r*2.6,dt);C.gz=damp(C.gz,g.z,rz*2.6,dt);C.gh=damp(C.gh,g.h,g.rh?7:4,dt);sd('x','vx',C.gx,g.r,dt);sd('z','vz',C.gz,rz,dt);sd('h','vh',C.gh,g.rh||(ph0==='dead'?2:1.6),dt);sd('p','vp',g.p,1.9,dt);sd('w','vw',g.w,1.9,dt);sd('y','vy',g.y,2,dt)}
 if(shake>0){if(!CALM&&shake>3)C.sh=Math.max(C.sh,shake*.018);shake=0}C.sh*=Math.exp(-7*dt);const s=Math.sin(time*34)*C.sh,s2=Math.cos(time*29)*C.sh; // only a pulled flag, a sack or a score
 const d=C.h*Math.sin(C.p)/(2*Math.tan(FOV*PI/360)),r=Math.cos(C.p)*d;cam.position.set(C.x+Math.sin(C.w)*r+s,Math.sin(C.p)*d+C.y,C.z+Math.cos(C.w)*r+s2);cam.lookAt(C.x+s,C.y,C.z+s2);cam.updateMatrixWorld();
 const e=clamp(C.h*W2/H2*.56,9,34),S=sun.shadow.camera;sun.target.position.set(C.x,0,C.z);sun.position.set(C.x+SUN.x*60,SUN.y*60,C.z+SUN.z*60);if(Math.abs(S.right-e)>e*.06){S.left=-e;S.right=e;S.top=e*.8;S.bottom=-e*.8;S.updateProjectionMatrix()}}

// ===== players =====
const act=new Map();let scorer=null;const carr=()=>CARRIER||scorer; // a catch in the end zone ends the play before the game names a ball carrier
const LEN_=1.42*PH/1.36,sq=new T3.Quaternion(),sp0=new V3(),ss0=new V3();let ballPos=new V3(5,.3,0),ballV=new V3(),prevB=new V3(),blendFrom=new V3(),blendT=9,holdKey='',loose=null,spin=0,deadAt=0,snapAt=-9,tdOn=false,how='',thrT=9,thrTo=[0,0],pulled=null,frame=0,used=0;
function slot(k){let A=act.get(k);if(!A){const X_=k==='ref'||k[0]==='s'||k[0]==='b',D=!X_&&(k[0]==='D'||k==='R')||k[0]==='b',c=CAST[k],b=new Body(),f=b.f;f.style=c[2];f.num=c[3];f.stubble=c[4];f.stripe=k==='ref';A={k,D,b,x:G.los+(D?8:-7),z:D?(+k[1]||0)*4-8:0,vx:0,vz:0,sp:0,h:D?-PI/2:PI/2,ox:0,oz:0,o:null,gx:0,gz:0,side:1};
  const K=k==='ref'?REF:D?AWAY:HOME;f.col=Object.assign({},K,{skin:c[0],hair:c[1],beard:c[1],gear:k==='ref'?INK:D?BONE:HOME.trim,grime:'#2a2f22'},c[5]);act.set(k,A)}
 if(!DEF.on&&COLORS[k]&&k!=='Q'&&A.g!==COLORS[k]){A.g=COLORS[k];A.b.f.col=Object.assign({},A.b.f.col,{gear:MUTE[COLORS[k]]||COLORS[k]})}return A} // cap, headband or wrist tape in his letter's colour
const fresh=()=>{act.forEach(A=>{A.b.f.sweat=A.b.f.dirt=A.b.gas=0});stampWear(true)}; // clean shirts at kickoff
function relay(A,k){const B=k==='R'?act.get('D4'):k==='D4'?act.get('R'):null;if(B&&A.fr!==frame-1&&B.fr===frame-1){Object.assign(A,{x:B.x,z:B.z,h:B.h,vx:B.vx,vz:B.vz,o:null})}} // the fifth defender and the rusher are one spot on the roster
function vel(A,nx,nz,dt){if(dt>0){const k=1-Math.exp(-22*dt);A.vx+=(clamp((nx-A.x)/dt,-14,14)-A.vx)*k;A.vz+=(clamp((nz-A.z)/dt,-14,14)-A.vz)*k}A.x=nx;A.z=nz;A.sp=Math.hypot(A.vx,A.vz)}
function follow(A,o,al,dt){const p=o._p||o.pos;let gx=G.los+lerp(p[1],o.pos[1],al),gz=lerp(p[0],o.pos[0],al)-12.5; // exactly where the game has him, plus an offset that fades when the lineup changes
 if(A.o!==o){A.o=o;A.ox=A.x-gx;A.oz=A.z-gz}else{const jx=gx-A.gx,jz=gz-A.gz;if(A.jump){A.jump=0;A.ox-=jx-A.vx*dt;A.oz-=jz-A.vz*dt}else if(Math.hypot(jx,jz)>.7){A.ox-=jx;A.oz-=jz}}A.gx=gx;A.gz=gz;
 const od=Math.hypot(A.ox,A.oz);if(od>0){const s=Math.min(od,(G.phase==='pre'?Math.min(9.5,1+od*3.6):A.soft>0?Math.max(1.6,od*5):Math.max(9,od*9))*dt);if(A.soft>0)A.soft-=dt;A.ox-=A.ox/od*s;A.oz-=A.oz/od*s}vel(A,gx+A.ox,gz+A.oz,dt)}
function walk(A,x,z,dt,sp){const dx=x-A.x,dz=z-A.z,d=Math.hypot(dx,dz),v=Math.min(sp||6,d*3)*(1-A.b.prone);A.fx=damp(A.fx||0,d>.02?dx/d*v:0,7,dt);A.fz=damp(A.fz||0,d>.02?dz/d*v:0,7,dt);A.o=null;vel(A,A.x+A.fx*dt,A.z+A.fz*dt,dt)}
function coast(A,o,dt){if(!A.dead){A.dead=1;const s=Math.min(1,8/(len(o.vel)||1));A.fx=(o.vel[1]||0)*s;A.fz=(o.vel[0]||0)*s}const k=Math.exp(-2.3*dt);A.fx*=k;A.fz*=k;vel(A,A.x+A.fx*dt,A.z+A.fz*dt,dt)}
// ----- catching. The rules only say where the ball comes down and who gets it, so this works out how he goes and gets it:
// hands up early, a layout if he won't get there on his feet, both hands on the ball, then in to his ribs.
let grab=null;const near2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function shortBy(o,to,left){const g={pos:o.pos.slice(),vel:o.vel.slice()};for(let n=Math.round(left/DT);n>0;n--)seek(g,to,Math.min(7.4,o.speed*1.05),15,.45);return near2(g.pos,to)} // how far off he'll be when it lands, run with the rules' own steps
function reachFor(k,to,from,dive){const A=slot(k),x=G.los+to[1],z=to[0]-12.5,dx=x-A.x,dz=z-A.z,d=Math.hypot(dx,dz)||1;
 return{k,dive,x,z,ux:dx/d,uz:dz/d,ox:A.x,oz:A.z,fx:G.los+from[1]-x,fz:from[0]-12.5-z,t:0,s:-1,got:false,v:0}}
function watchBall(dt){const ph=G.phase;
 if(ph==='air'&&BALL.st==='air'){const left=BALL.t0+BALL.T-T,o=OFF[BALL.intended];
  if(!grab||grab.ball!==BALL){grab=null;if(o&&left<.42&&left>.03&&(T>=BALL.rxAt||left<.3)){const gap=shortBy(o,BALL.to,left);if(gap<3){const dive=gap>1;if(!dive||left<.37&&T>=BALL.rxAt){grab=reachFor(o.id,BALL.to,BALL.from,dive);grab.ball=BALL;grab.left=left;grab.gap=gap}}}}
  else{grab.t+=dt;grab.rem=Math.max(0,left)}}
 else if(grab){grab.t+=dt;if(grab.s>=0)grab.s+=dt;if(ph==='pre'||ph==='live'||ph==='title'||ph==='final'||grab.s<0||ph==='run'&&!grab.dive&&grab.s>.5)grab=null}}
function landed(){ // the ball just got there
 const b=BALL.to?BALL:grab&&grab.ball,down=IDS.find(i=>OFF[i].state==='down'),d=DEFS.findIndex(d=>d.hasBall),who=how==='int'&&d>=0?'D'+d:carr()&&(CARRIER?BALL.catchD!==undefined:1)?carr():null,k=who||down;
 if(k&&(!grab||grab.k!==k)){const to=b&&b.to||(OFF[k]?OFF[k].pos:DEFS[d].pos);grab=reachFor(k,to,b&&b.from||QBP.pos,k===down);grab.t=0}
 if(!grab)return;const A=slot(grab.k);grab.s=0;grab.got=!!who;if(down===grab.k&&!grab.dive){grab.dive=true;grab.t=0}
 if(grab.dive&&G.phase==='run'){grab.dive=false;A.b.lay=0} // got there on his feet after all
 if(who&&!grab.dive&&G.phase==='run'){A.soft=.4;OFF[who]._p=OFF[who].pos.slice();A.jump=1} // the rules put him right on the ball; let him drift there
 grab.ex=grab.x-grab.ux*LEN_-A.x;grab.ez=grab.z-grab.uz*LEN_-A.z;const e=Math.hypot(grab.ex,grab.ez);if(e>1.5){grab.ex*=1.5/e;grab.ez*=1.5/e}grab.v=clamp(Math.hypot(A.vx,A.vz),3,8)*.6}
function layout(A,c,dt){ // laid out: in the air, hands first, then sliding, then onto his side with the ball held up off the ground
 const g=grab,w=g.t;let nx=A.x,nz=A.z;
 if(g.s<0){const go=Math.max(0,Math.min(4,Math.hypot(g.x-g.ox,g.z-g.oz)-LEN_)),u=clamp(g.t/Math.max(.05,g.left),0,1);nx=g.ox+g.ux*go*u;nz=g.oz+g.uz*go*u}
 else if(dt>0){const k=1-Math.exp(-13*dt),e=g.v*Math.exp(-5.5*g.s)*dt;nx+=g.ex*k+g.ux*e;nz+=g.ez*k+g.uz*e;g.ex*=1-k;g.ez*=1-k}
 A.o=null;vel(A,nx,nz,dt);const s=Math.max(0,g.s),up=g.s>1.3;c.pose='stand';c.keep=0;c.turn=20;
 if(up){c.prone=0;c.hands=g.got?'carry':null;return Math.atan2(g.ux,g.uz)}
 A.mv=null;if(g.s<.12)ghost(A,GCOL.dive,dt);c.prone=1;c.pr=ss(0,.3,w);c.air=.36*Math.sin(PI*clamp(w/.46,0,1));c.down=0;
 const tuck=ss(.1,.42,s),turn=g.got?ss(.34,.8,s):0;c.roll=g.got&&s>.34?A.b.side*1.75:0;
 if(g.got||s<.16){c.hands='hug';c.at=(g.at||(g.at=new V3())).set(0,lerp(lerp(.66,.36,tuck),.03,turn),lerp(lerp(.1,.17,tuck),.25,turn))}
 if(g.got)c.look=null;return Math.atan2(g.ux,g.uz)}
function meet(A,c,h,dt){ // on his feet: chest to the ball if he can, over the shoulder if he's running away from it
 const g=grab,s=g.s,rel=wrap(Math.atan2(g.fx,g.fz)-h),far=g.gap?clamp((g.gap-.45)*.3,0,.14):0,deep=Math.abs(rel)>2,sd=rel>0?1:-1,a=deep?sd*.5:clamp(rel,-1.15,1.15);
 c.aim=h+a*(deep?.6:.75);
 if(s<0||s<.09){const p=A.b.f.p[2],ang=h+a,up=A.mv&&A.mv.n==='leap',r=up?.3:(deep?.46:.43)+far;c.hands='meet';c.pt=(g.pt||(g.pt=new V3())).set(p.x+A.vx*dt/PH+Math.sin(ang)*r,p.y+(up?.46:g.ball&&g.ball.bullet?.08:.22),p.z+A.vz*dt/PH+Math.cos(ang)*r);g.deep=deep;FLIGHT.reach(c.pt,p,PH,s)}
 else if(g.got){c.hands='hug';c.at=(g.at||(g.at=new V3())).set(0,lerp(.1,-.04,ss(.09,.3,s)),lerp(.34,.23,ss(.09,.3,s)))}}
function coast(A,o,dt){if(!A.dead){A.dead=1;const s=Math.min(1,8/(len(o.vel)||1));A.fx=(o.vel[1]||0)*s;A.fz=(o.vel[0]||0)*s}const k=Math.exp(-2.3*dt);A.fx*=k;A.fz*=k;vel(A,A.x+A.fx*dt,A.z+A.fz*dt,dt)}
// the rules let bodies overlap a little. On screen, whoever doesn't have the ball gives way by up to half a yard
function put(A,h,c,dt,fixed){let px=0,pz=0;const over=G.phase==='dead',near=over?1.7:1.35,cap=over?1.9:.55;if(!fixed&&!c.prone)act.forEach(B=>{if(B===A||B.fr<frame-1)return;const dx=A.x-B.x,dz=A.z-B.z,d=Math.hypot(dx,dz),R0=B.b.prone>.5&&over?2.3:near;if(d<R0&&d>.01){const k=(R0-d)*(over?1:.55)/d;px+=dx*k;pz+=dz*k}});const m=Math.hypot(px,pz);if(m>cap){px*=cap/m;pz*=cap/m}A.px=damp(A.px||0,px,7,dt);A.pz=damp(A.pz||0,pz,7,dt);
 A.fr=frame;A.h=h;A.b.step(A.x+A.px,A.z+A.pz,h,c,dt);A.on=1;FIGURE.add(A.b.f);floodShadow(A);used++;const f=A.b.f;f.sweat=Math.min(1,f.sweat+dt*A.b.gas*.035);if(c.prone&&G.phase!=='title')f.dirt=Math.min(1,f.dirt+dt*.5)}
// ---- moves: the rules only say he juked, stuttered or burst. Which move that looks like depends on who is near
const MV={juke:.38,spin:.52,hurdle:.58,stutter:.36,burst:.5,leap:.62},GCOL={juke:'#4f8dff',spin:'#35e0ff',hurdle:'#ffd23f',burst:'#ffb52e',leap:'#7fb2ff',dive:'#7fb2ff',lunge:'#ff4b3e',hot:'#ff8a2a'};
let jk0=0,st0=0,bu0=0,trick=0;const GH=[];
const start=(A,n,d)=>{A.mv={n,t:0,d:d<0?-1:1};if(n==='juke')FEET.start(A,'chop',d);else A.ft=null},foes=(A,f)=>{for(const o of DEFS.concat(RUSH.active?[RUSH]:[])){const dx=G.los+o.pos[1]-A.x,dz=o.pos[0]-12.5-A.z;f(o,dx,dz,Math.hypot(dx,dz))}};
function moves(A,dt){ // the ball carrier
 if(juke>jk0+.02){let n='',d=jukeDir||1;foes(A,(o,dx,dz,r)=>{if(dx>-.2&&dx<3&&Math.abs(dz)<1.2&&(o.state==='lunge'||o.state==='down'||r<1.8))n='hurdle';else if(!n&&r<3&&dz*d<0)n='spin'});if(!n)n=++trick%3===0?'spin':'juke';start(A,n,d)}
 else if(stutter>st0+.02)start(A,'stutter',1);else if(burst>bu0+.02)start(A,'burst',1);
 if(!A.mv)foes(A,(o,dx,dz,r)=>{if(o.state==='down'&&o.wasSt==='lunge'&&r<2.3&&!A.mv)start(A,Math.abs(dz)<1.1&&dx>-.6?'hurdle':'spin',dz>0?-1:1)}); // he dived and missed
 jk0=juke;st0=stutter;bu0=burst}
function moving(A,c,dt){FEET.tick(A,c,dt);const m=A.mv;if(!m)return null;m.t+=dt;const u=m.t/MV[m.n];if(u>=1){A.mv=null;return null}c.move=m.n;c.mt=u;c.md=m.d;if(GCOL[m.n]&&u>.06&&u<.8)ghost(A,GCOL[m.n],dt);return m.n}
function ghost(A,col,dt){A.gt=(A.gt||0)+dt;if(A.gt<.042||!FIGURE.snap||!FIGURE.addGhost)return;A.gt=0;if(GH.length>9)GH.shift();GH.push({s:FIGURE.snap(A.b.f),c:col,t:0})}
function ghosts(dt){for(let i=GH.length-1;i>=0;i--){const g=GH[i];g.t+=dt;if(g.t>.27||!FIGURE.addGhost){GH.splice(i,1);continue}FIGURE.addGhost(g.s,g.c,.85*(1-g.t/.3))}}
const M=(x,y,z,o)=>(o||new V3()).set(x/PH,y/PH,z/PH),body=k=>slot(k).b,look=new V3();
const TT={x:12,z:0,w:.8,t:0,u:0,n:0,k:'X',fly:null},SHOW=[{x:14,k:'X',w:.72,len:2.35,a:.72,b:1.34},{x:38,k:'Z',w:.98,len:2.3,a:.92,b:1.52},{x:24,k:'Y',w:.62,len:2.35,a:.86,b:1.5}];
function title(dt){ // attract mode: a leaping catch, a spin past somebody, a hurdle over somebody, and around again
 ghosts(dt*.4);let s=SHOW[TT.n%3];if(TT.u>s.len){TT.n++;TT.u=0;s=SHOW[TT.n%3];cut=true;GH.length=0;act.forEach(A=>{A.b.fresh=1;A.mv=null})}
 dt*=lerp(.78,.24,ss(s.a-.12,s.a+.05,TT.u)*(1-ss(s.b-.1,s.b+.15,TT.u)));TT.t+=dt;const u=TT.u+=dt,x=s.x+u*7.2;let z=0;TT.k=s.k;TT.fly=null;
 const go=(k,nx,nz,c,h)=>{const A=slot(k);if(Math.abs(nx-A.x)>3||A.b.fresh){A.x=nx;A.z=nz;A.vx=k===s.k?7.2:0;A.vz=0}A.o=null;A.dead=0;vel(A,nx,nz,dt);put(A,h==null?A.sp>.6?Math.atan2(A.vx,A.vz):A.h:h,c||{},dt,1);return A},mv=(n,a,d)=>{const t=(u-a)/MV[n];return t>0&&t<1?{move:n,mt:t,md:d}:{}};
 if(TT.n%3===0){const T1=1.06,c=mv('leap',T1-.31,1);if(u<T1){c.hands=u>T1-.42?'catch':null;c.ball=M(ballPos.x,ballPos.y,ballPos.z);c.look=c.ball}else c.hands='carry';
  const A=go('X',x,0,c,PI/2);if(c.move)ghost(A,GCOL.leap,dt*.6);if(u<T1){const f=u/T1;A.b.f.palm(1,tv);A.b.f.palm(-1,tw);tv.add(tw).multiplyScalar(PH*.5);TT.fly=new V3(lerp(x-13,tv.x,f),lerp(3.6,Math.max(tv.y,2.6),f)+4.6*f*(1-f)*(1+f),lerp(5,tv.z,f))}
  const e=mv('leap',T1-.22,-1);e.reach=M(x-.2,2.2*PH,-.2);e.reachSide=1;e.look=M(ballPos.x,ballPos.y,ballPos.z);go('D3',x-1.5-ss(1.1,2.2,u)*2.2,-1.75,e,PI/2);go('D0',x-4.4,.9,{},PI/2);go('Q',x-13-u*6,4.4,{pose:'gun'},PI/2)}
 else if(TT.n%3===1){z=2.7*ss(.86,1.32,u);const A=go('Z',x,z,Object.assign(mv('spin',.98,1),{hands:'carry'}),PI/2);if(u>.98&&u<1.44)ghost(A,GCOL.spin,dt*.6);
  const d=5.4-u*4.7,late=u>1.16,c={pose:'dready',reach:M(x-.2,.95*PH,z-.3),reachSide:-1,bend:.25,look:M(x,1.4*PH,z)};if(late){c.prone=1;c.air=.22*Math.max(0,1-(u-1.16)*4);c.down=u>1.4?1:0}go('D1',late?s.x+1.16*7.2-.05-(u<1.42?(u-1.16)*4:1.04):x+d,-.5-.5*ss(.7,1.1,u),c,-PI/2);go('D2',x-3.6,-1.5,{},PI/2);go('X',x-5,2.2,{},PI/2)}
 else{const A=go('Y',x,0,Object.assign(mv('hurdle',.9,1),{hands:'carry'}),PI/2);if(u>.9&&u<1.45)ghost(A,GCOL.hurdle,dt*.6);
  const px=s.x+1.2*7.2,dv=u>.88,c={pose:'dready',look:M(x,1,0)};if(dv){c.prone=1;c.air=.3*Math.sin(PI*clamp((u-.88)/.3,0,1));c.down=u>1.2?1:0}go('D2',px+Math.max(-.1,(1.16-u)*4.2),.12,c,-PI/2);go('D3',x-3.2,-1.7,{},PI/2);go('D0',x-4.2,1.6,{},PI/2);go('Z',x-5.6,-3.4,{},PI/2)}
 TT.x=x+.2;TT.z=z*.6;TT.w=s.w+Math.sin(TT.t*.5)*.14}
function sideline(dt){ // the ref follows the ball, everyone else waits for their turn
 const ph=G.phase,L=G.los,bx=['live','air','run','dead'].includes(ph)?ballPos.x:L+1.5,A=slot('ref');if(Math.abs(A.x-bx)>26){A.x=bx;A.z=-13.7}if(A.z<-15||A.z>-13)A.z=-13.7;walk(A,clamp(bx,-9,79),-13.7,dt,6.4);const st=A.sp>1.2;put(A,st?Math.atan2(A.vx,A.vz):Math.atan2(ballPos.x-A.x,ballPos.z-A.z),{pose:tdOn&&time-deadAt>.15?'td':ph==='pre'||ph==='live'?'ref':'stand',look:M(ballPos.x,1,ballPos.z,V)},dt,1);
 if(q>1||!QBV.on&&C.z-C.h*.6>-12.4)return;const c=L<35?18:52;[['s0',-3.4,-.35,'fold'],['s1',-1.7,.1,'stand'],['s2',1.2,-.2,'hips'],['b0',4.6,0,'hips'],['b1',6.1,.2,'fold']].forEach(([k,dx,dz,pose])=>{const S=slot(k);S.x=c+dx;S.z=-14.6+dz;S.vx=S.vz=S.sp=0;S.o=null;const up=ph==='dead'&&(k[0]==='s'?tdOn:/int|sack|safety/.test(how));put(S,Math.atan2(ballPos.x-S.x,ballPos.z-S.z),{pose:up?'cele'+(1+(dx>0?2:0)+(dz>0?1:0)):ph==='pre'?pose:pose==='hips'?'idle1':pose,look:M(ballPos.x,1,ballPos.z,V)},dt,1)})}
const V=new V3();
function players(al,dt){
 const ph=G.phase,L=G.los,eng=P&&QBP&&['pre','live','air','run','dead'].includes(ph);used=0;nsh=0;frame++;FIGURE.begin();act.forEach(A=>A.on=0);let nr=0;
 const ring=(A,c,s,pulse)=>{if(nr>=16)return;const q=s*(pulse?1+Math.sin(time*10)*.09:1)*QBV.ring(A,cam);m4.makeScale(q,1,q);m4.setPosition(A.x,.035,A.z+(A.b.lagO||0)*PH);ringM.setMatrixAt(nr,m4);ringM.setColorAt(nr,tc.set(c));nr++};
 watchBall(dt);if(ph==='title')title(dt);
 else if(!eng){ // between plays: they jog back and catch their breath
  const hx=clamp(L-6,-7,66),w=G.home-G.away;['Q','X','Y','Z','C'].forEach((k,i)=>{const A=slot(k),a=i/5*2*PI+.5;A.dead=0;if(Math.hypot(A.x-hx,A.z)>22){A.x=hx-4;A.z=Math.sin(a)*3}const cl=ph==='final'&&w>0,rr=cl?3:1.75;walk(A,hx+Math.cos(a)*rr,Math.sin(a)*rr,dt,6.4);const inn=cl?.25:Math.atan2(hx-A.x,-A.z);put(A,A.sp>1?Math.atan2(A.vx,A.vz):inn,{pose:ph==='final'?w>0?'cele'+(i+1)%5:w<0?'sad':'idle'+i%3:A.sp>.7?'stand':'huddle',ct:time},dt)});
  for(let i=0;i<5;i++){const k='D'+i,A=slot(k);relay(A,k);A.dead=0;const x=clamp(L+6,4,78)+Math.sin(i*2.1)*1.3,z=-8+i*4;if(Math.hypot(A.x-x,A.z-z)>22){A.x=x+4;A.z=z}walk(A,x,z,dt,6);put(A,A.sp>1?Math.atan2(A.vx,A.vz):-PI/2,{pose:ph==='final'?w<0?'cele'+(i+1)%5:w>0?'mad':'hips':A.b.gas>.22&&i%2===0?'gassed':['idle0','breathe','idle1','hips','idle2'][i],ct:time},dt)}}
 else{
  const dead=ph==='dead',t=time-deadAt,bad=dead&&/int|sack|safety/.test(how),qA=slot('Q'),cA=carr()?slot(carr()):null,bl=M(ballPos.x,ballPos.y,ballPos.z,look);
  const near=A=>{let b=null,m=1e9;act.forEach(B=>{if(!B.D||!B.on2)return;const d=Math.hypot(B.x-A.x,B.z-A.z);if(d<m){m=d;b=B}});return[b,m]};
  if(cA&&ph==='run')moves(cA,dt);else jk0=st0=bu0=0;ghosts(dt);celeAt=grab&&grab.dive&&grab.s>=0&&tdOn?1.75:tdOn?celeAt:.5;const ct=t-celeAt,fd=dead&&pending&&pending.type==='gain'&&(G.line===35&&pending.X>=35||pending.X-G.los>=15);if(!tdOn)spiked=0;
  ['Q'].concat(IDS).forEach(id=>{const o=id==='Q'?QBP:OFF[id],A=slot(id),isC=carr()===id,mine=grab&&grab.k===id,lay=mine&&grab.dive&&(!dead||grab.s>=0)&&!(tdOn&&grab.s>1.3);let h=PI/2,c={look:bl};if(ph==='pre'){A.mv=null;A.it=A.sp<.5?(A.it||0)+dt:0}
   if(!lay&&tdOn&&!isC&&t>.25){const k=IDS.indexOf(id)+1,T0=cA||A,ci=IDS.indexOf(carr())+1;A.dead=0;if(T0!==A){walk(A,T0.x+Math.cos(PI+(k-(k>ci?1:0))/3*PI)*(2.7-.4*(k%2)),Math.max(-11.5,T0.z)-.3+Math.sin(PI+(k-(k>ci?1:0))/3*PI)*2,dt,7.5)}else coast(A,o,dt)}
   else if(lay)A.dead=0;else if(dead&&(A.o===o||A.dead))coast(A,o,dt);else{A.dead=0;follow(A,o,al,dt)}
   const dir=Math.atan2(A.vx,A.vz),down=o.state==='down'&&!lay&&!(tdOn&&t>1.2);
   if(id==='Q'){c.pose='gun';
    if(ph==='pre'){c.look=null;h=A.sp>1?dir:PI/2}
    else if(BALL.st==='qb'&&ph==='live'){c.hands='chest';c.keep=A.sp<4.5?1:0;c.look=null;h=PI/2;if(A.vx<-1){h=PI/2-.62;c.low=.05;c.aim=PI/2-.1}else if(A.sp>3)h=PI/2+wrap(dir-PI/2)*.6;if(time-snapAt<.22)c.hands=null;
     if(aim){const to=aimTarget(aim),a=Math.atan2(L+to[1]-A.x,to[0]-12.5-A.z);c.look=M(L+to[1],1.5,to[0]-12.5);if(to[1]<o.pos[1]-1)h=PI/2;else{h=a-.35;c.aim=a-1.3;c.hands='cock'}}
     else{const r=P.runners.find(i=>canHand(i)&&dist(OFF[i].pos,o.pos)<2.4);if(r){const R=slot(r);c.hands='give';c.gs=-1;c.ball=M(R.x,1.05*PH,R.z);c.look=c.ball}else{const q=P.prog[Math.floor(T/1.1)%Math.max(1,P.prog.length)];if(q)c.look=M(slot(q).x,1.9,slot(q).z)}}}
    else if(!isC&&thrT<.5){const a=Math.atan2(L+thrTo[1]-A.x,thrTo[0]-12.5-A.z);h=a-.1;c.aim=a+.4;c.hands='throw';c.t=thrT;if(BALL.bullet&&thrT<.2)ghost(A,GCOL.hot,dt)}
    else if(isC)h=dir;else{c.pose='stand';h=A.sp>1.4?dir:Math.atan2(ballPos.x-A.x,ballPos.z-A.z)}}
   else{c.pose=ph==='pre'&&id!=='C'&&(A.it<1.3||(time*.31+IDS.indexOf(id)*.27)%1>.8)?'idle'+IDS.indexOf(id)%3:'ready';
    if(ph==='pre'){c.look=null;if(id==='C'){c.pose=A.sp<.8?'center':'ready';if(A.sp<.5){c.reach=M(A.x+BALLX,.5,A.z);c.reachSide=-1}}h=A.sp>1.2&&Math.hypot(A.ox,A.oz)>.4?dir:PI/2}
    else{if(id==='C'&&time-snapAt<.16){c.pose='center'}else c.pose='breathe';h=A.sp>.9?dir:BALL.st==='held'||dead?A.h:Math.atan2(qA.x-A.x,qA.z-A.z);if(!isC&&A.sp>3&&BALL.st==='qb'&&T<1.1)c.look=null;
     if(!isC&&BALL.st==='held'&&!dead&&A.sp<2){c.pose='dready'}
     if(ph==='live'&&BALL.st==='qb'&&canHand(id)&&dist(o.pos,QBP.pos)<3){c.hands='pocket';A.side=A.z<qA.z?-1:1;A.b.side=A.side}
     if(BALL.st==='air'&&BALL.intended===id&&!dead&&!lay&&!A.mv){const left=BALL.t0+BALL.T-T,gap=dist(o.pos,BALL.to);if(left<.3&&gap<1.1&&(BALL.apex>7||near(A)[1]<2.2))start(A,'leap',BALL.to[0]-o.pos[0])}}}
   if(mine&&!lay&&!grab.dive&&grab.s<.32){if(A.sp<2.2)h=Math.atan2(grab.fx,grab.fz);if(grab.s<0||!dead||grab.got||grab.s<.25)meet(A,c,h,dt)}
   if(isC&&(BALL.st==='held'||dead)&&!(tdOn&&ct>0)){if(!A.carrying){A.carrying=1;const[n]=near(A);if(!lay)A.b.side=n?((n.x-A.x)*Math.cos(dir)-(n.z-A.z)*Math.sin(dir)>0?-1:1):A.z>0?-1:1}if(!(mine&&grab.s>=0&&(lay||grab.s<.3))){c.hands='carry';c.look=null}if(ph==='run'){const mv=moving(A,c,dt),[n,nd]=near(A);if(mv)h=A.vx>-1?PI/2+wrap(dir-PI/2)*(mv==='burst'?1:.35):dir;
     else if(n&&nd<1.9){A.gd=((A.gd||0)+dt/.5)%1;c.move='guard';c.mt=A.gd;c.md=n.z>A.z?1:-1}
     else if(G.line===70&&A.x>59&&nd>4.5||A.x>66&&nd>3){A.hs=((A.hs||0)+dt/.6)%1;c.move='highstep';c.mt=A.hs;c.md=1}else A.gd=0}}else{A.carrying=0;if(!isC)moving(A,c,dt)}
   if(lay)h=layout(A,c,dt);
   if(down){c.prone=1;c.down=t>.12?1:0;h=A.h;if(dead&&t>.75){c.prone=0}}
   if(dead&&!down&&!lay){if(tdOn){A.mv=null;if(isC){if(ct<=0){c.move='highstep';c.mt=t/.5%1;c.md=1}else{c.pose='cele0';c.ct=ct;c.look=null;h=wrap(A.h);if(!spiked&&ct>=SPIKE){spiked=1;loose=new V3(Math.sin(A.b.h)*2.4,-17,Math.cos(A.b.h)*2.4);loose.spot={x:ballPos.x,z:ballPos.z};loose.w=new V3(6,3,-9);loose.n=0;shake=3;boom=1}}}else{if(A.sp<1.6){c.pose='cele'+(1+Math.max(0,IDS.indexOf(id))%4);c.ct=Math.max(0,ct-.12*(IDS.indexOf(id)+1));if(cA)h=Math.atan2(cA.x-A.x,cA.z-A.z)}}}else if(bad&&!isC)c.pose=A.sp<1?'sad':null;else if(A.sp<.8)c.ct=t,c.pose=isC?fd?'cele4':A.b.gas>.2?'breathe':'idle0':A.b.gas>.32&&IDS.indexOf(id)%2?'gassed':'hips'}
   put(A,h,c,dt,isC||id==='Q');A.b.flags.forEach(F=>{if(!o.flagless)F.gone=0});
   if(!dead){if(ph==='run'){if(isC)ring(A,DEF.on?'#ff3b30':'#ffffff',.78)}else if(DEF.on);else if(id!=='Q'){const hf=ph==='live'&&BALL.st==='qb'&&canHand(id);ring(A,hf?FLAG:o.esc?'#ffffff':COLORS[id],hf?.95:.76,hf)}else if(ph==='live'&&BALL.st==='qb'&&(aim?aim.bullet:nextBullet))ring(A,'#ff7a3d',.82)}});
  const D=DEFS.map((d,i)=>['D'+i,d]);if(RUSH.active)D.push(['R',RUSH]);act.forEach(A=>{if(A.D)A.on2=0});
  D.forEach(([k,o])=>{const A=slot(k);A.on2=1;relay(A,k);const lunging=o.state==='lunge';
   if(tdOn&&t>.45&&cA&&o.state!=='down'){const i=k==='R'?4:+k[1],w=-PI/2-.1-i*.38;walk(A,Math.min(78,cA.x)+Math.sin(w)*(5+i%2),cA.z*.7+Math.cos(w)*5.2,dt,3.6)} // they trudge off and leave him the stage
   else if(dead&&A.o===o&&!(lunging&&t<.12))coast(A,o,dt);else{A.dead=0;follow(A,o,al,dt)}
   const dir=Math.atan2(A.vx,A.vz),toQ=Math.atan2(qA.x-A.x,qA.z-A.z);let h=toQ;const c={pose:'dready',look:bl};if(ph==='pre'){A.it=A.sp<.5?(A.it||0)+dt:0;if(k!=='R'&&(A.it<1||(time*.23+(+k[1]||0)*.21)%1>.84))c.pose='idle'+(+k[1]||0)%3}
   if(ph==='pre'&&A.sp>1.2&&Math.hypot(A.ox,A.oz)>.4)h=dir;
   else if(CARRIER||BALL.st==='air'&&o.breakAt!=null&&T>=o.breakAt||k==='R'&&ph!=='pre'){if(A.sp>1.1)h=dir;else if(cA)h=Math.atan2(cA.x-A.x,cA.z-A.z)}
   else if(o.turned&&A.sp>1.8||A.sp>3&&A.vx<.5)h=dir;
   if(h===toQ&&A.vx>.7&&!dead){c.keep=1;c.low=.07;c.bend=.1} // backpedal: low, chest over the toes
   const tg=cA||(BALL.st==='qb'?qA:null);
   if(lunging||o.state==='down'){c.prone=1;h=lunging&&o.lv?Math.atan2(o.lv[1],o.lv[0]):A.h;if(lunging){c.air=.38*Math.sin(PI*clamp(1-o.t/.24,0,1));c.snappy=1;if(!dead)ghost(A,GCOL.lunge,dt)}else c.down=1}
   else if(tg&&!dead){const dx=tg.x-A.x,dz=tg.z-A.z,d=Math.hypot(dx,dz);if(d<2.4&&d>.1){const side=dx*Math.cos(A.h)-dz*Math.sin(A.h)>0?1:-1;c.reach=M(tg.x,.95*PH,tg.z);c.reachSide=side;c.bend=.25}}
   if(BALL.st==='air'&&!dead&&dist(o.pos,BALL.to)<1.9&&BALL.t0+BALL.T-T<.3){c.hands='catch';c.ball=bl;if(!A.mv&&BALL.apex>5)start(A,'leap',1)}if(!dead)moving(A,c,dt);else A.mv=null;
   if(grab&&grab.k===k&&grab.got&&grab.s<.4)meet(A,c,h,dt);
   if(dead){if(A.sp<.8)h=tdOn&&cA?Math.atan2(cA.x-A.x,cA.z-A.z):A.h;else if(tdOn)h=dir;c.pose=A.sp<1?'hips':null;if(o.hasFlag){c.prone=lunging&&t<.4?1:0;c.down=c.prone;if(t>.35)c.pose='flagup'}else if(o.state==='down'||lunging)c.prone=t<.6?1:0;else if(o.hasBall){if(!(grab&&grab.k===k&&grab.s<.4))c.hands='carry';c.pose='stand'}else if(tdOn){c.pose=A.sp<1?'mad':null;c.ct=t}else if(bad&&t>.3){c.pose=A.sp<1?'cele'+(1+(+k[1]||0)%4):null;c.ct=t-.3}}
   put(A,h,c,dt);o.wasSt=o.state;if(DEF.on){if(o===DEF.me&&!dead)ring(A,'#ffd23f',.92)}else if(k==='R'&&!dead&&(ph==='pre'||BALL.st==='qb'))ring(A,'#ff3b30',.84);
   if(o.hasFlag&&!pulled&&dead){const v=(cA||qA).b,F0=v.flags.slice().sort((a,b)=>a.p[0].distanceTo(A.b.f.p[0])-b.p[0].distanceTo(A.b.f.p[0]))[0];pulled={F:{s:1,init:1,p:F0.p.map(p=>p.clone()),o:F0.o.map(p=>p.clone())},A,t:0,from:F0.p[0].clone()};F0.gone=1}})}
 if(ph!=='dead'&&ph!=='call')pulled=null;
 if(ph!=='title')sideline(dt);
 ringM.count=nr;shM.count=nsh;shM.instanceMatrix.needsUpdate=true;ringM.instanceMatrix.needsUpdate=true;ringM.instanceColor.needsUpdate=true;FIGURE.end();
 // flags
 let r=0;const pts=strip.p||(strip.p=Array.from({length:6},()=>new V3())),draw=F=>{if(r<RIB){F.p.forEach((p,i)=>pts[i].copy(p).multiplyScalar(PH));strip(ribM,r++,pts,.068)}};
 act.forEach(A=>{if(A.on&&!A.D&&A.k!=='ref'&&A.k[0]!=='s')A.b.flags.forEach(F=>{if(!F.gone)draw(F)})});
 if(pulled&&pulled.A.on){pulled.t+=dt;const b=pulled.A.b;b.f.palm(-1,tv);tw.copy(pulled.from).lerp(tv,ss(0,.12,pulled.t));Body.chain(pulled.F,tw.clone(),b.vx,b.vz,null,time,dt);draw(pulled.F)}
 ribM.geometry.setDrawRange(0,r*5*6)}
const BALLX=.98,SPIKE=.38;let celeAt=.5,spiked=0,boom=0,hotM=null;const HOT=[];

// ===== ball =====
const BR0=.24,tk=new V3(),tj=new V3();
function drop(){if(!BALL.to){loose=new V3(0,1,0);loose.spot={x:ballPos.x,z:ballPos.z};loose.w=new V3(3,0,3);loose.n=0;return} // nobody has it. Off somebody's hands it dies and falls; otherwise it keeps going the way it was thrown
 const D=BALL.T,vx=(BALL.to[1]-BALL.from[1])/D,vz=(BALL.to[0]-BALL.from[0])/D,hit=grab&&(!grab.dive||grab.gap===undefined||grab.gap<2.2)||DEFS.some(d=>near2(d.pos,BALL.to)<1.1),r=()=>Math.random()-.5;
 loose=hit?new V3(vx*.24+r()*2,grab&&grab.dive?1.2:1.5,vz*.24+r()*2):new V3(vx*.92,(-.7-.75*BALL.apex)/D,vz*.92);loose.spot={x:G.los+BALL.to[1],z:BALL.to[0]-12.5};loose.w=new V3(r()*16,r()*4,r()*16);loose.w.addScaledVector(tk.set(vz,0,-vx).normalize(),hit?5:9);loose.n=0}
function tumble(dt){for(let n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;n>0;n--){loose.y-=15*h;ballPos.addScaledVector(loose,h);
  if(Math.abs(ballPos.z)>17.8&&ballPos.y<2.5){ballPos.z=17.8*Math.sign(ballPos.z);loose.z*=-.3;loose.x*=.6}
  tk.set(0,1,0).applyQuaternion(ballM.quaternion);const low=BR0+.17*Math.abs(tk.y); // it sits lower on its side than on its nose
  if(ballPos.y<low){const v=-loose.y;ballPos.y=low;
   if(boom){boom=0;loose.y=11.5;loose.w.set(9,2,-12);crumb(ballPos.x,ballPos.z,0,0,14,3.4);puff(ballPos.x,ballPos.z,0,0,.5,4)}
   else if(v>1.1){const k=.4+Math.random()*.22,j=v*.28;loose.y=v*k;loose.x=loose.x*.62+(Math.random()-.5)*j;loose.z=loose.z*.62+(Math.random()-.5)*j;loose.w.set(loose.z*4+(Math.random()-.5)*v*2.4,(Math.random()-.5)*v*1.5,-loose.x*4+(Math.random()-.5)*v*2.4);crumb(ballPos.x,ballPos.z,loose.x*.4,loose.z*.4,Math.min(9,2+Math.round(v)),1+v*.16);if(!loose.n++&&window.LSND)LSND.hit(.3)}
   else{loose.y=0;const d=Math.exp(-3.2*h);loose.x*=d;loose.z*=d;tj.copy(tk).setY(0);if(tj.lengthSq()<1e-3)tj.set(1,0,0);tj.normalize();tq.setFromUnitVectors(tk,tj);sq.identity().slerp(tq,1-Math.exp(-9*h));ballM.quaternion.premultiply(sq);const sp=(loose.x*-tj.z+loose.z*tj.x)/BR0;loose.w.copy(tj).multiplyScalar(-sp*.6)}}
  const w=loose.w.length();if(w>.01)ballM.quaternion.premultiply(sq.setFromAxisAngle(tk.copy(loose.w).divideScalar(w),w*h)).normalize()}}
function ball(al,dt){const ph=G.phase,eng=P&&QBP&&['pre','live','air','run','dead'].includes(ph);prevB.copy(ballPos);landM.visible=false;let vis=true,ax=null,key='';
 const held=(A,mode)=>{const f=A.b.f;if(mode==='carry'&&grab&&grab.k===A.k&&grab.s>=0&&grab.s<(grab.dive?1.3:.3))mode='both';if(mode==='chest'||mode==='both'){f.palm(1,tv);f.palm(-1,tw);tv.add(tw).multiplyScalar(.5)}else if(mode==='carry'){const s=A.b.side,i=s>0?5:8;f.palm(s,tv);tw.set(s*.055,-.14,.1).applyQuaternion(f.q[i]).add(f.p[i]);tv.lerp(tw,.6);ax=tw.set(0,1,0).applyQuaternion(f.q[i]).clone()}else f.palm(-1,tv);tv.multiplyScalar(PH);key=A.k+(mode==='carry'?'c':mode==='both'?'b':'');if(!ax)ax=mode==='cock'?new V3(Math.sin(A.b.h),.25,Math.cos(A.b.h)).normalize():new V3(Math.cos(A.b.h),.5,-Math.sin(A.b.h)).normalize()};
 if(loose){tumble(dt);tv.copy(ballPos);key='l'}
 else if(!eng){if(ph==='title'){if(TT.fly){tv.copy(TT.fly);key='a'}else held(slot(TT.k),'carry')}else vis=false}
 else if(ph==='pre'){const A=slot('C');tv.set(A.x+BALLX,.27,A.z);ax=new V3(1,0,0);key='g'}
 else if(BALL.st==='air'&&!(ph==='dead'&&(scorer||how==='int'))){const now=Math.max(0,T-DT+al*DT),f=clamp((now-BALL.t0)/BALL.T,0,1);let hand=null;if(grab&&grab.ball===BALL&&ph==='air'){const b=slot(grab.k).b.f;b.palm(1,sp0);b.palm(-1,ss0);sp0.add(ss0).multiplyScalar(.5*PH);hand=sp0}tv.copy(FLIGHT.step(BALL,now,ballPos,BALL.apex>7?2.9:1.8,hand));ax=FLIGHT.dir();key='a';landM.visible=ph==='air';landM.position.set(G.los+BALL.to[1],.045,BALL.to[0]-12.5);const q=.55+(1-f)*1.4;landM.scale.set(q,1,q);landM.material.opacity=.2+.6*f}
 else{const dB=ph==='dead'&&DEFS.findIndex(d=>d.hasBall),I=dB>=0&&dB!==false?slot('D'+dB):null;if(I)held(I,'carry');else if(tdOn&&time-deadAt>celeAt)held(slot(carr()||BALL.holder),'spike');else if(BALL.st==='held'||scorer)held(slot(BALL.holder||scorer),'carry');else held(slot('Q'),aim?'cock':'chest')}
 if(!vis){ballM.visible=trailM.visible=false;holdKey='';return}
 if(key!==holdKey){if(holdKey&&key!=='a'&&key!=='l'&&key!=='g'){blendFrom.copy(ballPos);blendT=0}else blendT=9;holdKey=key}
 blendT+=dt;const bd=holdKey[0]==='Q'&&time-snapAt<.3?.24:.13;if(blendT<bd){const f=ss(0,1,blendT/bd);tv.lerpVectors(blendFrom,tv.clone(),f);if(bd>.2)tv.y+=Math.sin(f*PI)*.35}
 ballPos.copy(tv);ballM.visible=true;ballM.scale.setScalar(1.36);ballM.position.copy(ballPos);
 if(loose);else if(ax&&key==='a'){spin+=dt*24;ballM.quaternion.setFromUnitVectors(UP,ax).multiply(tq.setFromAxisAngle(UP,spin))}else if(ax){tq.setFromUnitVectors(UP,ax);ballM.quaternion.slerp(tq,1-Math.exp(-(key.slice(-1)==='b'?12:25)*dt))}else{ballV.subVectors(ballPos,prevB);if(ballV.lengthSq()>1e-6)ballM.quaternion.setFromUnitVectors(UP,ballV.normalize());spin+=dt*24;ballM.quaternion.multiply(tq.setFromAxisAngle(UP,spin))}
 // a bullet leaves hot copies of the ball behind it
 if(!hotM){hotM=new T3.InstancedMesh(ballM.geometry,new T3.MeshBasicMaterial({color:'#ff8a2a',transparent:true,opacity:.42,depthWrite:false}),7);hotM.frustumCulled=false;scn.add(hotM)}
 if(key==='a'&&ph==='air'&&BALL.bullet){HOT.push([ballPos.clone(),ballM.quaternion.clone()]);if(HOT.length>14)HOT.shift()}else HOT.length=0;hotM.count=0;for(let i=HOT.length-3;i>=0&&hotM.count<6;i-=2){const k=1.2*(.35+.65*i/HOT.length);m4.compose(HOT[i][0],HOT[i][1],tw.set(k,k,k));hotM.setMatrixAt(hotM.count++,m4)}hotM.instanceMatrix.needsUpdate=true;
 const fly=key==='a'&&ph==='air',tr=FLIGHT.trail(fly,dt);trailM.visible=!!tr;if(tr){strip(trailM,0,tr,.085);trailM.material.uniforms.o.value=damp(trailM.material.uniforms.o.value,fly?1:0,10,dt)}else trailM.material.uniforms.o.value=0}
function aiming(){const on=!!(aim&&G.phase==='live'&&BALL.st==='qb');dotM.visible=retM.visible=on;if(!on)return;const to=aimTarget(aim),f0=QBP.pos,ar=ballArc(f0,to,aim.bullet),back=to[1]<f0[1]-1,c=back?(G.rushOn?'#ffffff':'#ff7a64'):aim.bullet?'#ff7a3d':'#ffffff';dotM.visible=!back;
 for(let i=0;i<16;i++){const f=(i+time*1.8%1)/16,s=.55+.6*f;m4.makeScale(s,s,s);m4.setPosition(G.los+lerp(f0[1],to[1],f),lerp(1.86,.6,f)*PH+ar.apex/8*1.5*4*f*(1-f),lerp(f0[0],to[0],f)-12.5);dotM.setMatrixAt(i,m4)}dotM.instanceMatrix.needsUpdate=true;dotM.material.color.set(c);retM.material.color.set(c);retM.position.set(G.los+to[1],.06,to[0]-12.5);const q=1+Math.sin(time*9)*.05;retM.scale.set(q,1,q)}

// ===== the letters over the receivers =====
const proj=(x,y,z)=>{tv.set(x,y,z).project(cam);return[(tv.x+1)/2*W2,(1-tv.y)/2*H2]};let tagA=0;
// letters are drawn dot by dot on the same grid as the picture, so no font has to match
const DOT={X:['1100011','1110111','0111110','0011100','0111110','1110111','1100011'],Y:['1100011','1110111','0111110','0011100','0011100','0011100','0011100'],Z:['1111111','1111111','0001110','0011100','0111000','1111111','1111111'],C:['0111111','1111111','1100000','1100000','1100000','1111111','0111111'],
 R:['11110','10001','11110','10100','10010','10001'],T:['11111','00100','00100','00100','00100','00100'],H:['10001','10001','11111','10001','10001','10001'],W:['10001','10001','10101','10101','11011','10001'],B:['11110','10001','11110','10001','10001','11110'],S:['01111','10000','01110','00001','00001','11110'],F:['11111','10000','11110','10000','10000','10000'],E:['11111','10000','11110','10000','10000','11111'],A:['01110','10001','11111','10001','10001','10001']};
function overlay(dt){lx.setTransform(DPR,0,0,DPR,0,0);lx.clearRect(0,0,W2,H2);if(DEF.on){tagA=0;return DEF.mark(lx,proj,W2,H2,time,'#ffd23f')}const ph=G.phase,on=P&&QBP&&(ph==='pre'||ph==='live'&&BALL.st==='qb');tagA=on?1:0;if(!P||!QBP||!['pre','live','air','run'].includes(ph))return;
 const u=Math.max(1,H2/(POST.size?POST.size[1]:300)),HD=2.03*PH,sn=v=>Math.round(v/u)*u,box=(x,y,w,h,c)=>{lx.fillStyle=c;lx.fillRect(x,y,w*u,h*u)};
 if(on&&QBV.on)IDS.forEach(id=>{const A=slot(id),[tx,ty,r2]=QBV.tag((x,y,z)=>proj(x,HD-.55,z),A,cam,W2,H2,6.5*u),v=Math.max(1/DPR,Math.round(r2/6.5*DPR)/DPR),x=Math.round((tx-6.5*v)*DPR)/DPR,y=Math.round((ty-6.5*v)*DPR)/DPR,c=COLORS[id],g=DOT[DL(id)],bx=(a,b,w,h,k)=>{lx.fillStyle=k;lx.fillRect(x+a*v,y+b*v,w*v,h*v)};bx(-1,0,15,13,'#0a0e24');bx(0,-1,13,15,'#0a0e24');bx(0,0,13,13,c);bx(0,0,13,1,'rgba(255,255,255,.6)');bx(0,11,13,2,'rgba(0,0,0,.3)');
  if(g){const w=g[0].length,o=(13-w)>>1;g.forEach((r,j)=>{for(let i=0;i<w;i++)if(r[i]==='1')bx(o+i,j+2+(w<7?1:0),1,1,'#0a0e24')})}else{lx.fillStyle='#0a0e24';lx.font=`${8*v}px "Press Start 2P",monospace`;lx.textAlign='center';lx.textBaseline='top';lx.fillText(DL(id),x+6.5*v,y+2*v)}});
 else if(on)IDS.forEach(id=>{const A=slot(id),[X1,Y1]=proj(A.x+(A.px||0),HD,A.z+(A.pz||0)),hi=Y1<H2*.17,[X0,Y0]=hi?proj(A.x+(A.px||0)-1.5,1.5,A.z+(A.pz||0)):[X1,Y1],x=sn(X0-(hi?13:6.5)*u),y=sn(Y0-(hi?6:15)*u),c=COLORS[id],g=DOT[DL(id)];box(x-u,y,15,13,'#0a0e24');box(x,y-u,13,15,'#0a0e24');box(x,y,13,13,c);box(x,y,13,1,'rgba(255,255,255,.6)');box(x,y+11*u,13,2,'rgba(0,0,0,.3)');
  if(g){const w=g[0].length,o=(13-w)>>1;g.forEach((r,j)=>{for(let i=0;i<w;i++)if(r[i]==='1')box(x+(o+i)*u,y+(j+2+(w<7?1:0))*u,1,1,'#0a0e24')})}else{lx.fillStyle='#0a0e24';lx.font=`${8*u}px "Press Start 2P",monospace`;lx.textAlign='center';lx.textBaseline='top';lx.fillText(DL(id),x+6.5*u,y+2*u)}});
 // the arrow over whoever has the ball
 const k=ph==='run'?CARRIER:ph==='live'&&BALL.st==='qb'?'Q':'';if(k){const A=slot(k),hd=A.b.f.p[3],[X0,Y0]=proj(hd.x*PH,(hd.y+.42)*PH,hd.z*PH),b=(time*5|0)%2,x=sn(X0),y=sn(Y0-(9-b)*u);for(let i=0;i<6;i++)box(x-(6-i)*u,y+(i-1)*u,13-2*i,2,'#0a0e24');for(let i=0;i<5;i++)box(x-(4.5-i|0)*u,y+i*u-0,9-2*i,1,i?'#ffd800':'#fff3a0')}}

// ===== frame =====
let perfN=0,perfT=0,q=0,qPrev=0,qHold=false;const QS=[1,.75,.58];
function sizeGL(){const lim=Math.sqrt(3.8e6/(W2*H2));ren.setPixelRatio(Math.min(DPR,2,Math.max(1,lim))*QS[q]);ren.setSize(W2,H2,false);POST.resize(W2,H2,ren.getPixelRatio())}
let shMap=0;function setQ(n){q=n;const m=q?1024:shMap||(shMap=sun.shadow.mapSize.x);if(sun.shadow.mapSize.x!==m){sun.shadow.mapSize.set(m,m);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}sizeGL()}
// slow frames: draw fewer pixels. If that doesn't help, the screen itself is capped, so go back to full sharpness
function perf(dt){if(qHold||document.hidden||dt>.09)return;perfN++;perfT+=dt;if(perfN<90)return;const a=perfT/perfN;perfN=perfT=0;if(qPrev&&a>qPrev*.93){qHold=true;setQ(q-1);return}if(a>.0235&&q<QS.length-1){qPrev=a;setQ(q+1)}else qPrev=0}
const ray=new T3.Raycaster(),plane=new T3.Plane(new V3(0,1,0),-1.5);
window.SCENE={
 init(){ren=new T3.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'});ren.shadowMap.enabled=true;ren.shadowMap.type=T3.PCFSoftShadowMap;lay=$('#lay');lx=lay.getContext('2d');scn=new T3.Scene();cam=new T3.PerspectiveCamera(FOV,1,2,260);
  WORLD.init(ren,scn);sun=WORLD.sun;fill=WORLD.fill;POST.init(ren);FIGURE.build(scn);marks();sprites();scn.traverse(o=>{if(o.isMesh)o.frustumCulled=false});ready=true;cv.addEventListener('webglcontextlost',e=>e.preventDefault())},
 fontsReady(){WORLD.paint();FIGURE.numbers()},
 resize(){if(!ready)return;const s=$('#stage');W2=Math.max(1,s.clientWidth);H2=Math.max(1,s.clientHeight);DPR=Math.min(2.5,devicePixelRatio||1);lay.width=Math.round(W2*DPR);lay.height=Math.round(H2*DPR);cam.aspect=W2/H2;cam.updateProjectionMatrix();cut=true;q=0;qPrev=0;qHold=false;perfN=perfT=0;setQ(0)},
 before(){IDS.forEach(i=>{const o=OFF[i];if(o)o._p=o.pos.slice()});if(QBP)QBP._p=QBP.pos.slice();DEFS.forEach(d=>d._p=d.pos.slice());if(RUSH)RUSH._p=RUSH.pos.slice()},
 pickGround(nx,ny){ray.setFromCamera(new T3.Vector2(nx*H2/W2*2-1,1-ny*2),cam);const h=ray.ray.intersectPlane(plane,tv)||tv;return[h.z+12.5,h.x-G.los]}, // measured near the waist, because people tap bodies
 render(rdt,gdt,al){if(!ready)return;const ph=G.phase;
  if(ph==='dead'&&wasPh!=='dead'){deadAt=time;const p=pending;how=p?p.type:'';loose=null;pulled=null;if(flash>0){tdOn=true;flash=0;shake=6;stop=.12;conf=3.2;if(!CARRIER)scorer=IDS.slice().sort((a,b)=>dist(OFF[a].pos,BALL.to)-dist(OFF[b].pos,BALL.to))[0];const c=OFF[carr()]?OFF[carr()].pos:QBP.pos;crumb(G.los+c[1],c[0]-12.5,5,0,16,5);puff(G.los+c[1],c[0]-12.5,3,0,.8,8);star(G.los+c[1],2.6,c[0]-12.5,3.2,'#ffd800');burstFx(G.los+c[1],2.4,c[0]-12.5,18,14,['#ffd800','#ffffff','#ff8a1e'])}
   celeAt=.5;if(wasPh==='air'||wasPh==='live'&&how==='inc'){landed();if(how==='inc'){drop();FX.length=0}}else grab=null;if(p&&!tdOn&&(p.type==='gain'||p.type==='sack')){const A=act.get(carr()||'Q');if(A){stop=.07;shake=Math.max(shake,p.type==='sack'?4:2.4);star(A.x+.9,3.1,A.z-.6,1.3,'#ffd800');burstFx(A.x+.5,2.4,A.z-.4,7,8,['#ffd800','#ffffff']);puff(A.x,A.z,0,0,.6,4)}}if(window.LSND&&act.get(carr()||'Q'))LSND.breath(.5+act.get(carr()||'Q').b.gas,.7);if(p)try{if(IS_TOUCH&&navigator.vibrate)navigator.vibrate(p.type==='gain'?18:[25,40,25])}catch(e){}}
  if(ph==='run'&&wasPh==='air')landed();
  if(ph!=='dead'){if(ph!=='call')loose=null;tdOn=false;scorer=null;how=''}
  if(ph==='live'&&wasPh==='pre')snapAt=time;if(ph==='air'&&wasPh==='live'){thrT=0;thrTo=BALL.to} // a quick catch replaces BALL while he is still following through
  if(ph!==wasPh&&(ph==='title'||wasPh==='title')){cut=true;fresh();act.forEach(A=>{if(wasPh==='title'){A.x=-999;A.b.fresh=1}})}if(ph==='call'&&wasPh==='final')fresh();if(ph==='call'&&wasPh!=='call')stampWear();const lv=ph==='live'||ph==='air'||ph==='run'||ph==='dead';act.forEach(A=>{A.b.live=lv;A.b.focus=A.k===(carr()||'Q')});if((ph==='call'||ph==='pre')&&wasPh!==ph&&Math.abs(C.x-G.los-7)>(ph==='call'?22:12))cut=true;wasPh=ph;
  if(ph!=='dead'){stop=0;conf=0}stop-=rdt;const slow=stop>0?.04:ph==='dead'&&tdOn&&time-deadAt<.35?.5:1,dt=Math.min(.05,(['live','air','run','dead'].includes(ph)?gdt:rdt)*slow);time+=dt;thrT+=dt;
  if(P!==routeP)buildRoutes();const pre=ph==='pre';routeG.visible=!DEF.on&&(pre||ph==='live'&&time-snapAt<.35);routeG.position.x=G.los;RT.forEach(m=>{m.material.uniforms.r.value=(time-routeAt)*34;m.material.uniforms.o.value=pre?.95:clamp(1-(time-snapAt)/.35,0,1)});
  const play=['pre','live','air','run','dead'].includes(ph);losM.visible=play;ltgM.visible=(play||ph==='call')&&G.line===35&&G.mode!=='pat'&&!G.practice;losM.position.x=G.los;ltgM.position.x=35;
  players(al,dt);ball(al,dt);landM.material.opacity=1;aiming();particles(dt);const qcut=cut;moveCam(rdt);QBV.frame({cam,sun,SUN,dt:rdt,cut:qcut,W:W2,H:H2,fov:FOV,near:2,td:tdOn,carrier:carr(),ballPos,loose,slot,time});WORLD.update(rdt,time,{phase:ph,ballPos,td:tdOn,cam});perf(rdt);POST.render(ren,scn,cam,rdt,time);overlay(rdt)}};
SCENE.dbg={get grab(){return grab},get loose(){return loose},C,F,act,slot,get cam(){return cam},get ren(){return ren},ballPos,get time(){return time},cut(){cut=true}};
})();
