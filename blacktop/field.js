// Blacktop: a fenced city lot at night, camera, ball, flags and who does what. It only reads the game state from the shared rules
// in ../3d/engine.js and never changes one. World units are yards: x = downfield, z = across, y = up.
(function(){
const T3=THREE,{Vector3:V3}=T3,PI=Math.PI,{SCALE}=FIGURE,PH=SCALE;
const lerp=(a,b,t)=>a+(b-a)*t,damp=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt)),wrap=a=>{a=(a+PI)%(2*PI);return a<0?a+PI:a-PI},ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
let ren,scn,cam,sun,fill,W2=1,H2=1,DPR=1,lay,lx,time=0,ready=false;
const {HOME,AWAY,REF,FLAG,INK,BONE,CAST,MUTE}=CREW;

const {FX0,FX1,FZ,TOWERS,SUN,cvs,scuff,stampWear}=WORLD;
// ===== marks on the ground: line of scrimmage, line to gain, routes, rings, aim =====
let losM,ltgM,routeG,ringM,dotM,retM,landM,trailM,ribM,ballM,fxM,starM,lineM,rippM,shM,ctM,brM;const LIME='#c8ff2e';const RT=[],m4=new T3.Matrix4(),tc=new T3.Color(),tv=new V3(),tw=new V3(),tq=new T3.Quaternion(),UP=new V3(0,1,0);
const basic=(c,o,x)=>new T3.MeshBasicMaterial(Object.assign({color:c,transparent:true,opacity:o,depthWrite:false},x));
const flat=(c,o,w,h,y)=>{const m=new T3.Mesh(new T3.PlaneGeometry(w,h),basic(c,o));m.rotation.x=-PI/2;m.position.y=y;m.renderOrder=1;scn.add(m);return m};
function ribbon(pts,w){const P2=[];for(let i=0;i<pts.length;i++){const a=pts[i-1],b=pts[i],c=pts[i+1];if(a&&c){const r=Math.min(1,dist(a,b)/2,dist(b,c)/2),p=add(b,mul(unit(sub(a,b)),r)),q=add(b,mul(unit(sub(c,b)),r));for(let j=0;j<=8;j++){const t=j/8;P2.push(add(mul(p,(1-t)*(1-t)),add(mul(b,2*t*(1-t)),mul(q,t*t))))}}else P2.push(b)}
 const pos=[],s=[],u=[],idx=[];let L=0;P2.forEach((p,i)=>{const d=unit(sub(P2[Math.min(P2.length-1,i+1)],P2[Math.max(0,i-1)]));if(i)L+=dist(P2[i-1],p);pos.push(p[1]+d[0]*w,0,p[0]-d[1]*w,p[1]-d[0]*w,0,p[0]+d[1]*w);s.push(L,L);u.push(-1,1);if(i){const k=i*2;idx.push(k-2,k-1,k,k-1,k+1,k)}});
 return{pos,s,u,idx,L,end:P2[P2.length-1],dir:unit(sub(P2[P2.length-1],P2[P2.length-2]))}}
const NOI='float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}';
// spray paint: a solid core, a ragged edge and a mist of specks around it
const rMat=c=>new T3.ShaderMaterial({transparent:true,depthWrite:false,side:T3.DoubleSide,uniforms:{c:{value:new T3.Color(c)},r:{value:0},d:{value:0},o:{value:1}},vertexShader:'attribute float s,u;varying vec3 v;varying vec2 g;void main(){v=vec3(s,u,0.);g=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:NOI+'uniform vec3 c;uniform float r,d,o;varying vec3 v;varying vec2 g;void main(){if(v.x>r)discard;float n=n2(g*9.),e=abs(v.y)+(n-.5)*.26,a=smoothstep(.62,.46,e);a*=.8+.2*n2(g*3.1);a=max(a,step(.8,h2(floor(g*17.)))*smoothstep(1.,.5,abs(v.y))*.55);if(d>.5)a*=smoothstep(.62,.5,fract(v.x*.62)+(n-.5)*.12);float tip=smoothstep(.9,0.,abs(v.x-r));gl_FragColor=vec4(mix(c,vec3(1.),tip*.7),a*o*smoothstep(.3,1.1,v.x));\n#include <colorspace_fragment>\n}'});
let routeP=null,routeAt=0;
function buildRoutes(){routeP=P;routeAt=time;RT.forEach(m=>{routeG.remove(m);m.geometry.dispose();m.material.dispose()});RT.length=0;if(!P)return;
 const mk=(pts,c,dash,stop)=>{if(pts.length<2||dist(pts[0],pts[1])<.05)return;const R=ribbon(pts.map(q=>[q[0]-12.5,q[1]]),.27),{pos,s,u,idx:ix,end:e,dir:d}=R,n=[d[1],-d[0]],b=pos.length/3,V=p=>{pos.push(p[1],0,p[0]);s.push(R.L);u.push(0)};
  if(stop){const a=add(e,mul(n,.8)),z=sub(e,mul(n,.8)),f=mul(d,.14);V(add(a,f));V(sub(a,f));V(add(z,f));V(sub(z,f));ix.push(b,b+1,b+2,b+1,b+3,b+2)}else{V(add(e,mul(d,1)));V(add(e,mul(n,.62)));V(sub(e,mul(n,.62)));ix.push(b,b+1,b+2)}
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(pos,3));g.setAttribute('s',new T3.Float32BufferAttribute(s,1));g.setAttribute('u',new T3.Float32BufferAttribute(u,1));g.setIndex(ix);const m=new T3.Mesh(g,rMat(c));m.material.uniforms.d.value=dash?1:0;m.frustumCulled=false;m.renderOrder=2;routeG.add(m);RT.push(m)};
 IDS.forEach(id=>mk(fullPath(P,id,3,99),COLORS[id],P.runners.includes(id)&&P.cat!=='PASS',P.paths[id].stop))}
const RIB=12;
function marks(){
  const stroke=cvs(64,1024,(g,w,h)=>{let r=11;const rn=()=>(r=r*16807%2147483647)/2147483647;g.fillStyle='#fff';for(let y=0;y<h;y+=2){const e=6+Math.sin(y*.05)*3+rn()*6,f=6+Math.sin(y*.037+2)*3+rn()*6;g.globalAlpha=.72+rn()*.28;g.fillRect(e+6,y,w-e-f-12,2.4)}g.globalAlpha=1;for(let i=0;i<260;i++)g.fillRect(rn()*w,rn()*h,1+rn()*2,1+rn()*3);g.globalCompositeOperation='destination-out';for(let i=0;i<240;i++){g.globalAlpha=rn()*.7;g.fillRect(12+rn()*40,rn()*h,1+rn()*2,6+rn()*40)}});
 losM=flat('#f3efe4',.8,.36,25,.02);losM.material.map=stroke;ltgM=flat(LIME,1,.5,25,.022);ltgM.material.map=stroke;routeG=new T3.Group();routeG.position.y=.04;scn.add(routeG);
 
 // one turn of a loaded brush: fat where it lands, dry and split where it lifts
 const brush=cvs(256,256,(g,w)=>{let r=5;const rn=()=>(r=r*16807%2147483647)/2147483647;g.lineCap='butt';for(let k=0;k<26;k++){const R0=94+k*.95,dry=rn(),a0=.5+rn()*.12,len=5.35+rn()*.5+(dry<.4?.35:0);for(let i=0;i<120;i++){const u=i/120,a=a0+u*len,edge=Math.abs(k-13)/13,wd=1-.55*u*u;if(edge>wd||u>.55&&rn()<(u-.5)*1.15*dry)continue;g.strokeStyle='#fff';g.globalAlpha=.95;g.lineWidth=1.5;g.beginPath();g.arc(w/2,w/2,R0+Math.sin(a*2+1)*1.6,a,a+len/120*1.15);g.stroke()}}for(let i=0;i<34;i++){const a=.4+rn()*6,q=94+rn()*30;g.globalAlpha=.9;g.beginPath();g.arc(w/2+Math.cos(a)*q,w/2+Math.sin(a)*q,.6+rn()*1.7,0,7);g.fillStyle='#fff';g.fill()}});
 const bg=()=>{const g=new T3.PlaneGeometry(2.3,2.3);g.rotateX(-PI/2);return g},bm=(c,o,x)=>basic(c,o,Object.assign({map:brush},x));
 ringM=new T3.InstancedMesh(bg(),bm('#fff',1),16);ringM.frustumCulled=false;ringM.setColorAt(0,tc.set('#fff'));ringM.renderOrder=3;scn.add(ringM);
 dotM=new T3.InstancedMesh(new T3.SphereGeometry(.11,10,8),new T3.MeshBasicMaterial({color:'#fff',depthTest:false,transparent:true}),16);dotM.frustumCulled=false;dotM.renderOrder=8;scn.add(dotM);
 retM=new T3.Mesh(bg(),bm('#fff',1,{depthTest:false}));retM.renderOrder=7;scn.add(retM);landM=new T3.Mesh(bg(),bm(LIME,.9));landM.renderOrder=2;scn.add(landM);
 // ball
 const pr=[];for(let i=0;i<=18;i++){const t=i/18*PI;pr.push(new T3.Vector2(Math.pow(Math.sin(t),.82)*.17,-Math.cos(t)*.31))}
 ballM=new T3.Mesh(new T3.LatheGeometry(pr,18),new T3.MeshLambertMaterial({map:cvs(128,64,(g,w,h)=>{g.fillStyle='#8a4320';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(0,9,w,5);g.fillRect(0,h-14,w,5);for(const x of[20,84]){g.fillRect(x,19,5,26);for(let i=0;i<5;i++)g.fillRect(x-7,20+i*5.4,19,3)}})}));ballM.castShadow=true;ballM.scale.setScalar(1.05);scn.add(ballM);
 // ball trail and the players' flags are ribbons rebuilt every frame
 const rib=(n,k,mat)=>{const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(new Float32Array(n*k*6),3).setUsage(T3.DynamicDrawUsage));const nn=new Float32Array(n*k*6);for(let i=1;i<nn.length;i+=3)nn[i]=1;g.setAttribute('normal',new T3.BufferAttribute(nn,3));const a=new Float32Array(n*k*2),ix=[];for(let r=0;r<n;r++)for(let i=0;i<k;i++){const b=(r*k+i)*2;a[b]=a[b+1]=i/(k-1);if(i)ix.push(b-2,b-1,b,b-1,b+1,b)}g.setAttribute('a',new T3.BufferAttribute(a,1));g.setIndex(ix);const m=new T3.Mesh(g,mat);m.frustumCulled=false;scn.add(m);return m};
 ribM=rib(RIB,6,new T3.MeshLambertMaterial({color:FLAG,side:T3.DoubleSide,emissive:'#41600a'}));ribM.castShadow=true;
 trailM=rib(1,22,new T3.ShaderMaterial({transparent:true,depthWrite:false,side:T3.DoubleSide,uniforms:{o:{value:0}},vertexShader:'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float o;varying float v;void main(){gl_FragColor=vec4(mix(vec3(.55,1.,.1),vec3(1.),v),step(.12,v)*(.25+.6*v)*o);}'}));trailM.userData.p=[];trailM.renderOrder=4;
 fxM=new T3.InstancedMesh(new T3.SphereGeometry(.5,6,4),new T3.MeshLambertMaterial(),240);fxM.frustumCulled=false;fxM.setColorAt(0,tc.set('#fff'));scn.add(fxM)}
function strip(mesh,r,pts,w){const pa=mesh.geometry.attributes.position,k=pts.length;for(let i=0;i<k;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(k-1,i+1)],p=pts[i];tv.subVectors(b,a);tw.subVectors(cam.position,p).cross(tv);const l=tw.length();if(l>1e-5)tw.multiplyScalar(w/l);else tw.set(w,0,0);const j=(r*k+i)*2;pa.setXYZ(j,p.x+tw.x,p.y+tw.y,p.z+tw.z);pa.setXYZ(j+1,p.x-tw.x,p.y-tw.y,p.z-tw.z)}pa.needsUpdate=true}

// ===== what feet do to wet asphalt: spray, ripples, chalk that stays all game, breath in the cold. And the comic marks: speed lines, impact stars =====
const PT=[],BR=[],RP=[],LN=[],ST=[];
const spawn=p=>{if(PT.length>=240)PT.shift();PT.push(Object.assign({y:.05,vx:0,vy:0,vz:0,g:15,s:.05,rx:Math.random()*6,ry:Math.random()*6,vr:(Math.random()-.5)*20,max:p.life},p))};
const WET=['#dff1f2','#8fd6d0','#ffb25e','#5b7680'];
// n drops thrown up from one spot. party: paint colours instead of water
const crumb=(x,z,vx,vz,n,up,party)=>{for(let i=0;i<n;i++)spawn({x:x+(Math.random()-.5)*.3,z:z+(Math.random()-.5)*.3,vx:vx*(.3+Math.random()*.7)+(Math.random()-.5)*2.2,vz:vz*(.3+Math.random()*.7)+(Math.random()-.5)*2.2,vy:up*(.5+Math.random()*.9),life:.25+Math.random()*.35,s:.035+Math.random()*(party?.1:.05),c:party?[LIME,'#ff8a2a','#1fb8ad','#f4efe2'][i%4]:WET[Math.random()*4|0]})};
const ripple=(x,z,k)=>{if(RP.length>=24)RP.shift();RP.push({x,z,k,t:0,a:Math.random()*6})};
const star=(x,y,z,k,c)=>{if(ST.length<6)ST.push({x,y,z,k,c:c||LIME,t:0,a:Math.random()*2})};
const speedLines=(A,n,len_)=>{const l=Math.hypot(A.vx,A.vz);if(l<2)return;const dx=A.vx/l,dz=A.vz/l;for(let i=0;i<n;i++){if(LN.length>=48)LN.shift();const o=(Math.random()-.5)*1.9,b=.5+Math.random()*1.4;LN.push({x:A.x-dx*b-dz*o,y:.15+Math.random()*2.9,z:A.z-dz*b+dx*o,dx,dz,vx:A.vx*.35,vz:A.vz*.35,l:len_*(.55+Math.random()*.8),w:.05+Math.random()*.08,t:0,d:.13+Math.random()*.12,c:Math.random()<.24?LIME:'#ffffff'})}};
Body.onStep=(b,x,z,sp,acc)=>{if(!b.live||sp<2.2)return;const hard=clamp((acc-9)/16,0,1),l=Math.hypot(b.vx,b.vz)||1;
 crumb(x,z,-b.vx/l*(1+hard*3)-b.ax*.05*hard,-b.vz/l*(1+hard*3)-b.az*.05*hard,(hard>.12?2:Math.random()<.5?1:0)+Math.round(hard*9),1.3+hard*2.7);
 if(hard>.3||b.focus&&sp>3.5)ripple(x,z,.35+hard*.75);
 if(hard>.22||Math.random()<.14)scuff(x,z,Math.atan2(b.vz-b.az*.1*hard,b.vx-b.ax*.1*hard),.3+hard*.95,.07+hard*.1,.14+hard*.34);
 if(window.LSND)LSND.step(b.focus?1:.42,hard,sp)};
let lineT=0,pullSeen=null,jk=0;const bx=new V3(),by=new V3(),bz=new V3(),m5=new T3.Matrix4();
function particles(dt){FX.forEach(f=>{if(f.flag||Math.random()<.3)return;crumb(G.los+f.d,f.a-12.5,f.vx*.12,0,1,2.6)});FX.length=0;POPS.length=0;
 const cr=CARRIER&&G.phase==='run'?slot(CARRIER):null;
 if(cr){if(burst>0){lineT-=dt;if(lineT<=0){lineT=.022;speedLines(cr,2,2.6)}}if(juke>0&&jk<=0){speedLines(cr,5,1.7);ripple(cr.x,cr.z,1.35);crumb(cr.x,cr.z,0,-jukeDir*3.4,12,3)}}jk=juke;
 if(pulled&&pulled!==pullSeen){const f=pulled.from;star(f.x*PH,f.y*PH+.45,f.z*PH,1,LIME)}pullSeen=pulled;
 const o=particles.o||(particles.o=new T3.Object3D());let n=0;for(let i=PT.length-1;i>=0;i--){const p=PT[i];p.life-=dt;if(p.life<=0){PT.splice(i,1);continue}p.vy-=p.g*dt;const d=Math.exp(-.8*dt);p.vx*=d;p.vz*=d;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.03){p.y=.03;p.vy=p.vx=p.vz=0;p.vr=0;p.flat=1}
  p.rx+=p.vr*dt;p.ry+=p.vr*.7*dt;const k=Math.min(1,p.life/(p.max*.3));o.position.set(p.x,p.y,p.z);o.rotation.set(p.rx,p.ry,0);if(p.flat){o.rotation.set(0,p.ry,0);o.scale.set(p.s*k*1.9,p.s*.2,p.s*k*1.5)}else o.scale.setScalar(p.s*k*1.35);o.updateMatrix();fxM.setMatrixAt(n,o.matrix);fxM.setColorAt(n,tc.set(p.c));n++}
 const done=(m,k)=>{m.count=k;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true};done(fxM,n);
 // ripples: light on the water, spreading out
 n=0;for(let i=RP.length-1;i>=0;i--){const p=RP[i];p.t+=dt;const f=p.t/.45;if(f>=1){RP.splice(i,1);continue}const q=p.k*(.25+.9*(1-(1-f)*(1-f)));m4.makeRotationY(p.a);m4.scale(tw.set(q,1,q));m4.setPosition(p.x,.03,p.z);rippM.setMatrixAt(n,m4);const c=.55*(1-f);rippM.setColorAt(n,tc.setRGB(c*.8,c,c*.98));n++}done(rippM,n);
 // speed lines: ink strokes that hang in the air for a moment
 n=0;for(let i=LN.length-1;i>=0;i--){const p=LN[i];p.t+=dt;const f=p.t/p.d;if(f>=1){LN.splice(i,1);continue}p.x+=p.vx*dt;p.z+=p.vz*dt;bx.set(p.dx,0,p.dz);bz.set(cam.position.x-p.x,cam.position.y-p.y,cam.position.z-p.z).normalize();by.crossVectors(bz,bx).normalize();bz.crossVectors(bx,by);m4.makeBasis(bx,by,bz);const e=p.l*Math.sin(PI*Math.min(1,f*.8+.2));m4.scale(tw.set(e,p.w*(1-f*.6),1));m4.setPosition(p.x-p.dx*f*.9,p.y,p.z-p.dz*f*.9);lineM.setMatrixAt(n,m4);lineM.setColorAt(n,tc.set(p.c));n++}done(lineM,n);
 // impact stars
 n=0;for(let i=ST.length-1;i>=0;i--){const p=ST[i];p.t+=dt;if(p.t>.34){ST.splice(i,1);continue}const f=p.t/.34,q=p.k*(f<.25?.4+f*4.2:1.45-(f-.25)*.35)*(f>.72?1-(f-.72)/.28:1);for(let j=0;j<3;j++){m4.makeRotationFromQuaternion(cam.quaternion);m5.makeRotationZ(p.a+j*.35);m4.multiply(m5);const r=q*[1.75,1.5,.85][j];m4.scale(tw.set(r,r,1));tw.copy(cam.position).sub(tv.set(p.x,p.y,p.z)).normalize();m4.setPosition(p.x+tw.x*(.4+j*.05),p.y+tw.y*(.4+j*.05),p.z+tw.z*(.4+j*.05));starM.setMatrixAt(n,m4);starM.setColorAt(n,tc.set(['#0a0c0f',p.c,'#ffffff'][j]));n++}}done(starM,n);
 // breath
 act.forEach(A=>{if(!A.on)return;const b=A.b;if(b.gas>.12&&A.sp<3&&b.prone<.4){A.br=(A.br||0)+dt*(.35+b.gas*.6);if(A.br>1){A.br=0;tv.set(0,.09,.13).applyQuaternion(b.f.q[3]).add(b.f.p[3]).multiplyScalar(PH);if(BR.length<40)BR.push({x:tv.x,y:tv.y,z:tv.z,vx:Math.sin(b.h)*.9,vz:Math.cos(b.h)*.9,t:0,k:.5+b.gas*.5})}}});
 n=0;for(let i=BR.length-1;i>=0;i--){const p=BR[i];p.t+=dt;if(p.t>1.1){BR.splice(i,1);continue}const d=Math.exp(-2.4*dt);p.vx*=d;p.vz*=d;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=.25*dt;o.position.set(p.x,p.y,p.z);o.quaternion.copy(cam.quaternion);o.scale.setScalar(.22+p.t*.65);o.updateMatrix();brM.setMatrixAt(n,o.matrix);const c=.13*p.k*ss(0,.12,p.t)*(1-p.t/1.1);brM.setColorAt(n,tc.setRGB(c*1.15,c,c*.8));n++}done(brM,n)}

// ===== sprites and shadows =====
function sprites(){
 const link=cvs(64,64,(g,w)=>{g.clearRect(0,0,w,w);g.strokeStyle='#a9b0b5';g.lineWidth=4;g.beginPath();g.moveTo(0,0);g.lineTo(w,w);g.moveTo(w,0);g.lineTo(0,w);g.stroke()},1);
 for(const z of[-18.2,18.2]){const t=link.clone();t.repeat.set(98/.42,2.5/.42);t.needsUpdate=true;const f=new T3.Mesh(new T3.PlaneGeometry(98,2.5),new T3.MeshLambertMaterial({map:t,transparent:true,opacity:.5,side:T3.DoubleSide,depthWrite:false}));f.position.set(35,1.25,z);scn.add(f)}
 const soft=cvs(64,64,(g,w)=>{const q=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,'#fff');q.addColorStop(.4,'#888');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,w,w)});
 const inst=(geo,mat,n,ord)=>{const m=new T3.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.renderOrder=ord;m.setColorAt(0,tc.set('#000'));m.count=0;scn.add(m);return m},glow=o=>new T3.MeshBasicMaterial(Object.assign({blending:T3.AdditiveBlending,transparent:true,depthWrite:false},o));
 brM=inst(new T3.PlaneGeometry(1,1),glow({map:soft}),40,9);
 const rip=cvs(128,128,(g,w)=>{g.fillStyle='#000';g.fillRect(0,0,w,w);g.strokeStyle='#fff';[[58,3],[44,1.5],[30,.8]].forEach(([r,l])=>{g.lineWidth=l;for(let i=0;i<9;i++){g.globalAlpha=i%3?.95:.35;g.beginPath();g.arc(w/2,w/2,r,i*.698,i*.698+.62);g.stroke()}})});
 const rg=new T3.PlaneGeometry(2,2);rg.rotateX(-PI/2);rippM=inst(rg,glow({map:rip}),24,2);
 const lg=new T3.BufferGeometry();lg.setAttribute('position',new T3.Float32BufferAttribute([.5,0,0,.2,.5,0,.2,-.5,0,-.5,0,0],3));lg.setIndex([1,2,0,1,3,2]);lineM=inst(lg,new T3.MeshBasicMaterial({side:T3.DoubleSide,transparent:true,depthWrite:false}),48,6);
 const sp=[0,0,0],ix=[];for(let i=0;i<22;i++){const a=i/22*2*PI,r=i%2?.46:[1,.8,.92][i%3]*.98;sp.push(Math.cos(a)*r*.62,Math.sin(a)*r*.62,0);ix.push(0,i+1,(i+1)%22+1)}const st=new T3.BufferGeometry();st.setAttribute('position',new T3.Float32BufferAttribute(sp,3));st.setIndex(ix);starM=inst(st,new T3.MeshBasicMaterial({depthTest:false,depthWrite:false,transparent:true}),18,10);
 // shadows are cut out of flat ink: a blob where he stands, and one long shape for each lamp behind him
 const sh=cvs(256,128,(g,w,h)=>{const im=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/w,v=(y/h-.5)*2,wd=u<.1?u*3.6:u<.62?.36+.34*Math.sin((u-.1)/.52*PI):.36*Math.sqrt(Math.max(0,1-Math.pow((u-.78)/.2,2))),k=Math.abs(v)<wd?1:0,ht=(x+y)%8<4&&(x-y+256)%8<4;im.data[(y*w+x)*4+3]=k*(u<.45||ht?255:110)*(1-u*.55)}g.putImageData(im,0,0)});
 const sg=new T3.PlaneGeometry(1,1);sg.translate(.5,0,0);sg.rotateX(-PI/2);shM=new T3.InstancedMesh(sg,new T3.MeshBasicMaterial({map:sh,color:'#020306',transparent:true,opacity:.42,depthWrite:false}),60);shM.frustumCulled=false;shM.renderOrder=1;scn.add(shM);
 const cg=new T3.RingGeometry(.001,1,20,1);cg.rotateX(-PI/2);ctM=new T3.InstancedMesh(cg,new T3.MeshBasicMaterial({color:'#010204',transparent:true,opacity:.6,depthWrite:false}),24);ctM.frustumCulled=false;ctM.renderOrder=1;ctM.count=0;scn.add(ctM)}
let nsh=0;const sq=new T3.Quaternion(),sp0=new V3(),ss0=new V3();
function floodShadow(A){const b=A.b,hop=(b.hop||0)*PH;if(nsh===0)ctM.count=0;if(ctM.count<24){const q=.62*(1-clamp(hop*.35,0,.55)),l=1+b.prone*.9;sq.setFromAxisAngle(UP,b.h-PI/2);m4.compose(sp0.set(A.x+(A.px||0),.024,A.z+(A.pz||0)),sq,ss0.set(q*l,1,q*.8));ctM.setMatrixAt(ctM.count++,m4);ctM.instanceMatrix.needsUpdate=true}
 for(let i=0;i<TOWERS.length;i++){if(i===0||nsh>=60)continue;const dx=A.x-TOWERS[i][0],dz=A.z-TOWERS[i][1],d=Math.hypot(dx,dz);if(d>48)continue;const l=clamp(d*.11,1.6,4)*(1-.5*b.prone);sq.setFromAxisAngle(UP,Math.atan2(-dz,dx));m4.compose(sp0.set(A.x+dx/d*(hop*.6-.15),.026,A.z+dz/d*(hop*.6-.15)),sq,ss0.set(l,1,.95));shM.setMatrixAt(nsh++,m4)}}

// ===== camera: low, loose, always holding everyone who matters =====
const CALM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,FOV=27,PIT=.9;
const C={x:10,z:0,h:24,p:.9,w:0,rl:0,pu:0,vx:0,vz:0,vh:0,vp:0,vw:0,vrl:0,vpu:0,sh:0,gx:10,gz:0,gh:24};let cut=true,wasPh='';
// F is the framing the camera is heading for. It stays where it is until someone who matters would be crowded out, and then it
// moves only as far as it has to. So a snap, a handoff or a juke doesn't drag the whole lot around.
const F={x:0,z:0,h:22,x0:0,z0:0,ball:null},RUNH=16.4,RUNW=26;let line={L:0,lo:-6,hi:6};
const holdIn=(a,lo,hi)=>lo>hi?(lo+hi)/2:clamp(a,lo,hi);
const lineup=(asp,min)=>{const h=Math.max(min,33/asp);return{x:line.L+h*asp*.5-Math.max(11.6,h*asp*.27),h}}; // the offense on the left, open ground on the right
function goal(){const ph=G.phase,asp=W2/H2,L=G.los,fit=(h,w)=>Math.max(h,w/asp); // h, w: yards that must be visible down and across the screen
 if(ph==='title'){const off=asp>1.4?1.8:0;return{x:TT.x-Math.cos(TT.w)*off,z:TT.z+Math.sin(TT.w)*off,h:asp>1.4?19:25,p:.27,w:TT.w}}
 if(ph==='call'||ph==='final'){line={L,lo:-6,hi:6};const l=lineup(asp,22);F.x=ph==='final'?clamp(L-1,2,68):l.x;F.z=ph==='final'?-1.2:2.8;F.h=ph==='final'?fit(17.5,28):l.h;return{x:F.x,z:F.z,h:F.h,p:ph==='final'?.7:PIT,r:2.6}}
 if(ph==='pre'||cut&&P&&QBP&&ph!=='dead'){const zs=IDS.map(i=>P.pos[i][0]-12.5);line={L,lo:Math.min(...zs,-5.5),hi:Math.max(...zs,5.5)};const l=lineup(asp,clamp(line.hi-line.lo+6.5,19.5,27));F.x=l.x;F.h=l.h;F.z=(line.lo+line.hi)/2*.92-.1;if(ph==='pre')return{x:F.x,z:F.z,h:F.h,p:PIT,r:2.6+clamp((Math.abs(C.x-F.x)-8)*.15,0,1.2)}}
 const c=CARRIER&&carrierObj().pos,front=h=>h*asp*.14,back=h=>h*asp*.5-7.6; // how far the camera may sit ahead of the runner
 if(ph==='dead'){const t=time-deadAt,b=loose&&loose.spot||ballPos;
  if(tdOn){const A=carr()&&act.get(carr()),q=A||ballPos,s=q.z>0?-1:1,w=CALM?0:s*Math.min(.8,Math.max(0,t-.25)*.24);F.h=fit(14.5,19);F.x=q.x;F.z=clamp(q.z,-10.5,10);return{x:F.x-Math.sin(w)*1.1,z:F.z-Math.cos(w)*1.1,h:F.h,p:.58,w,r:2}} // he stays between the big word and the buttons
  F.h=fit(16.5,23);F.x=holdIn(F.x,b.x-2,b.x+3);F.z=clamp(holdIn(F.z,b.z*.88-1,b.z*.88+.6),-9.5,9.5);return{x:F.x,z:F.z,h:F.h,p:PIT-.06,r:1.7}}
 if(c){const h=fit(RUNH,RUNW),x=L+c[1],z=(c[0]-12.5)*.8-.4;F.h=h;F.x=holdIn(F.x,x+front(h),x+back(h));F.z=clamp(holdIn(F.z,z-1.3,z+1.3),-7.5,7);return{x:F.x,z:F.z,h,p:PIT-.02,r:2.7+clamp((C.x-x-back(C.h))*.6,0,2.5),rz:2.1}}
 if(BALL.st==='air'){if(F.ball!==BALL){F.ball=BALL;F.x0=F.x;F.z0=F.z} // slide over to where a runner would be framed, so the catch itself changes nothing
  const f=ss(0,.85,clamp((T-BALL.t0)/BALL.T,0,1)),h=F.h-(F.h-fit(RUNH,RUNW))*f,x=L+BALL.to[1],z=(BALL.to[0]-12.5)*.8-.4;F.x=lerp(F.x0,holdIn(F.x0,x+front(h),x+back(h)),f);F.z=lerp(F.z0,clamp(holdIn(F.z0,z-1.3,z+1.3),-7.5,7),f);return{x:F.x,z:F.z,h,p:PIT,r:2.7}}
 let lo=L+QBP.pos[1]-4.6,hi=L+13,zl=-5.5,zh=5.5;IDS.forEach(i=>{const p=OFF[i].pos;hi=Math.max(hi,Math.min(L+32,L+p[1]+3.2));zl=Math.min(zl,p[0]-12.5);zh=Math.max(zh,p[0]-12.5)});
 if(aim){const t=aimTarget(aim);hi=Math.max(hi,Math.min(L+44,L+t[1]+3.2))}
 const h=F.h=clamp(Math.max(F.h,(hi-lo)/asp/.96),19.5,Math.max(35,35/asp)),w=h*asp*.48;F.x=holdIn(F.x,hi-w,lo+w);F.z=holdIn(F.z,zh+2-h*.5,zl-2+h*.5);return{x:F.x,z:F.z,h,p:PIT,r:2.3}}
// The camera chases a softened copy of the goal, so it eases into a move as well as out of it
function sd(k,vk,to,r,dt){const w=r*2,x=C[k]-to,e=1/(1+w*dt+.48*w*w*dt*dt+.235*(w*dt)**3),t=(C[vk]+w*x)*dt;C[vk]=(C[vk]-w*t)*e;C[k]=to+(x+t)*e}
function moveCam(dt){const ph0=G.phase,spy=SCENE.dbg.spy,g=spy?spy(time):goal();g.w=g.w||0;
 // the frame leans into a cut and pushes in on a move. Never while someone is aiming
 let rl=0,pu=0;if(!CALM&&!spy&&ph0==='run'&&CARRIER){const A=slot(CARRIER);rl=clamp(A.vz*.0022,-.016,.016);pu=juke>0?1:stutter>0?.5:0}
 if(ph0==='title'&&!CALM)rl=Math.sin(time*.23)*.02;
 if(cut){Object.assign(C,{x:g.x,z:g.z,h:g.h,p:g.p,w:g.w,rl,pu:0,gx:g.x,gz:g.z,gh:g.h,vx:0,vz:0,vh:0,vp:0,vw:0,vrl:0,vpu:0});cut=false}
 else if(dt>0){const rz=g.rz||g.r,r=g.r||9;C.gx=damp(C.gx,g.x,r*2.6,dt);C.gz=damp(C.gz,g.z,(rz||9)*2.6,dt);C.gh=damp(C.gh,g.h,4,dt);sd('x','vx',C.gx,r,dt);sd('z','vz',C.gz,rz||9,dt);sd('h','vh',C.gh,ph0==='title'?6:ph0==='dead'?1.9:1.5,dt);sd('p','vp',g.p,1.6,dt);sd('w','vw',g.w,ph0==='dead'||ph0==='title'?1.6:ph0==='call'?3:8,dt);sd('rl','vrl',rl,1.8,dt);sd('pu','vpu',pu,pu>0?4:1.8,dt)}
 if(shake>0){if(!CALM&&shake>3)C.sh=Math.max(C.sh,shake*.012);shake=0}C.sh*=Math.exp(-7*dt);const s=Math.sin(time*31)*C.sh,s2=Math.cos(time*27)*C.sh,fl=CALM||spy?0:.035; // only a pulled flag, a sack or a score shakes it, and only a nudge. fl: a hand-held float, an inch or two
 const H_=C.h*(1-C.pu*.035),d=H_*Math.sin(C.p)/(2*Math.tan(FOV*PI/360)),r=Math.cos(C.p)*d,ex=Math.sin(time*.61)*fl*2.2,ez=Math.sin(time*.47+1)*fl*2;cam.position.set(C.x+Math.sin(C.w)*r+s+ex,Math.sin(C.p)*d+Math.sin(time*.8)*fl*1.4,C.z+Math.cos(C.w)*r+s2+ez);cam.lookAt(C.x+s,ph0==='title'?1.55:tdOn?1.2*ss(1.1,.6,C.p):0,C.z+s2);if(C.rl)cam.rotateZ(C.rl);cam.updateMatrixWorld();
 const e=clamp(C.h*W2/H2*.62,10,38),S=sun.shadow.camera;sun.target.position.set(C.x,0,C.z-(ph0==='title'?0:1));sun.position.copy(SUN).multiplyScalar(60).add(sun.target.position);if(Math.abs(S.right-e)>e*.06){S.left=-e;S.right=e;S.top=e*.85;S.bottom=-e*.85;S.updateProjectionMatrix()}}

// ===== players =====
const act=new Map();let scorer=null;const carr=()=>CARRIER||scorer; // a catch in the end zone ends the play before the game names a ball carrier
let hitT=0,ballPos=new V3(5,.3,0),ballV=new V3(),prevB=new V3(),blendFrom=new V3(),blendT=9,holdKey='',loose=null,spin=0,deadAt=0,snapAt=-9,tdOn=false,how='',thrT=9,thrTo=[0,0],pulled=null,frame=0,used=0;
function slot(k){let A=act.get(k);if(!A){const X_=k==='ref'||k[0]==='s'||k[0]==='b',D=!X_&&(k[0]==='D'||k==='R')||k[0]==='b',c=CAST[k],b=new Body(),f=b.f;f.style=c[2];f.num=c[3];f.stubble=c[4];f.stripe=k==='ref';A={k,D,b,x:G.los+(D?8:-7),z:D?(+k[1]||0)*4-8:0,vx:0,vz:0,sp:0,h:D?-PI/2:PI/2,ox:0,oz:0,o:null,gx:0,gz:0,side:1};
  const K=k==='ref'?REF:D?AWAY:HOME;f.col=Object.assign({},K,{skin:c[0],hair:c[1],beard:c[1],gear:k==='ref'?INK:D?BONE:HOME.trim,grime:'#2a2f22'},c[5]);act.set(k,A)}
 if(COLORS[k]&&k!=='Q'&&A.g!==COLORS[k]){A.g=COLORS[k];A.b.f.col=Object.assign({},A.b.f.col,{gear:MUTE[COLORS[k]]||COLORS[k]})}return A} // cap, headband or wrist tape in his letter's colour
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
let grab=null;const BL=1.42*SCALE/1.36; // his length from hip to fingertips, laid out
const near2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function shortBy(o,to,left){const g={pos:o.pos.slice(),vel:o.vel.slice()};for(let n=Math.round(left/DT);n>0;n--)seek(g,to,Math.min(7.4,o.speed*1.05),15,.45);return near2(g.pos,to)} // how far off he'll be when it lands, run with the rules' own steps
function reachFor(k,to,from,dive){const A=slot(k),x=G.los+to[1],z=to[0]-12.5,dx=x-A.x,dz=z-A.z,d=Math.hypot(dx,dz)||1;
 return{k,dive,x,z,ux:dx/d,uz:dz/d,ox:A.x,oz:A.z,fx:G.los+from[1]-x,fz:from[0]-12.5-z,t:0,s:-1,got:false,v:0}}
function watchBall(dt){const ph=G.phase;
 if(ph==='air'&&BALL.st==='air'){const left=BALL.t0+BALL.T-T,o=OFF[BALL.intended];
  if(!grab||grab.ball!==BALL){grab=null;if(o&&left<.42&&left>.03&&(T>=BALL.rxAt||left<.3)){const gap=shortBy(o,BALL.to,left);if(gap<3){const dive=gap>1.1;if(!dive||left<.37&&T>=BALL.rxAt){grab=reachFor(o.id,BALL.to,BALL.from,dive);grab.ball=BALL;grab.left=left;grab.gap=gap}}}}
  else{grab.t+=dt;grab.rem=Math.max(0,left)}}
 else if(grab){grab.t+=dt;if(grab.s>=0)grab.s+=dt;if(ph==='pre'||ph==='live'||ph==='title'||ph==='final'||grab.s<0||ph==='run'&&!grab.dive&&grab.s>.5)grab=null}}
function landed(){ // the ball just got there
 const b=BALL.to?BALL:grab&&grab.ball,down=IDS.find(i=>OFF[i].state==='down'),d=DEFS.findIndex(d=>d.hasBall),who=how==='int'&&d>=0?'D'+d:carr()&&(CARRIER?BALL.catchD!==undefined:1)?carr():null,k=who||down;
 if(k&&(!grab||grab.k!==k)){const to=b&&b.to||(OFF[k]?OFF[k].pos:DEFS[d].pos);grab=reachFor(k,to,b&&b.from||QBP.pos,k===down);grab.t=0}
 if(!grab)return;const A=slot(grab.k);grab.s=0;grab.wet=1;grab.got=!!who;if(down===grab.k&&!grab.dive){grab.dive=true;grab.t=0}
 if(grab.dive&&G.phase==='run'){grab.dive=false;A.b.lay=0} // got there on his feet after all
 if(who&&!grab.dive&&G.phase==='run'){A.soft=.4;OFF[who]._p=OFF[who].pos.slice();A.jump=1} // the rules put him right on the ball; let him drift there
 grab.ex=grab.x-grab.ux*BL-A.x;grab.ez=grab.z-grab.uz*BL-A.z;const e=Math.hypot(grab.ex,grab.ez);if(e>1.5){grab.ex*=1.5/e;grab.ez*=1.5/e}grab.v=clamp(Math.hypot(A.vx,A.vz),3,8)*.6}
function layout(A,c,dt){ // laid out: in the air, hands first, then sliding, then onto his side with the ball held up off the grass
 const g=grab,w=g.t;let nx=A.x,nz=A.z;
 if(g.s<0){const go=Math.max(0,Math.min(3.5,Math.hypot(g.x-g.ox,g.z-g.oz)-BL)),u=clamp(g.t/Math.max(.05,g.left),0,1);nx=g.ox+g.ux*go*u;nz=g.oz+g.uz*go*u}
 else if(dt>0){const k=1-Math.exp(-13*dt),e=g.v*Math.exp(-5.5*g.s)*dt;nx+=g.ex*k+g.ux*e;nz+=g.ez*k+g.uz*e;g.ex*=1-k;g.ez*=1-k}
 if(g.wet&&g.s>.09){g.wet=0;ripple(nx,nz,1.3);crumb(nx,nz,g.ux*3,g.uz*3,9,2.2)}
 A.o=null;vel(A,nx,nz,dt);const s=Math.max(0,g.s),up=g.s>1.3;c.pose='stand';c.keep=0;c.turn=20;
 if(up){c.prone=0;c.hands=g.got?'carry':null;return Math.atan2(g.ux,g.uz)}
 c.prone=1;c.pr=ss(0,.3,w);c.air=.36*Math.sin(PI*clamp(w/.46,0,1));c.down=0;
 const tuck=ss(.1,.42,s),turn=g.got?ss(.34,.8,s):0;c.roll=g.got&&s>.34?A.b.side*1.75:0;
 if(g.got||s<.16){c.hands='hug';c.at=(g.at||(g.at=new V3())).set(0,lerp(lerp(.66,.36,tuck),.03,turn),lerp(lerp(.1,.17,tuck),.25,turn))}
 if(g.got)c.look=null;return Math.atan2(g.ux,g.uz)}
function meet(A,c,h,dt){ // on his feet: chest to the ball if he can, over the shoulder if he's running away from it. Some go up for it, some stick out one hand
 const g=grab,s=g.s,rel=wrap(Math.atan2(g.fx,g.fz)-h),far=g.gap?clamp((g.gap-.45)*.3,0,.14):0,deep=Math.abs(rel)>2,sd=rel>0?1:-1,a=deep?sd*.5:clamp(rel,-1.15,1.15),one=g.mode==='one'&&!A.D,up=g.mode==='leap'&&!A.D;
 c.aim=h+a*(deep?.6:.75);
 if(s<0||s<.09){const p=A.b.f.p[2],ang=h+a+(one?sd*.35:0),r=(deep?.46:.43)+far;c.pt=(g.pt||(g.pt=new V3())).set(p.x+A.vx*dt/PH+Math.sin(ang)*r,p.y+(up?.46:one?.3:g.ball&&g.ball.bullet?.08:.2),p.z+A.vz*dt/PH+Math.cos(ang)*r);g.deep=deep;
  if(one){if(!g.hand)g.hand=sd;c.hands='give';c.gs=g.hand;c.ball=c.pt}else c.hands='meet'}
 else if(g.got){c.hands='hug';c.at=(g.at||(g.at=new V3())).set(0,lerp(.1,-.04,ss(.09,.3,s)),lerp(.34,.23,ss(.09,.3,s)))}}
// the rules let bodies overlap a little. On screen, whoever doesn't have the ball gives way by up to half a yard
function put(A,h,c,dt,fixed){let px=0,pz=0;const over=G.phase==='dead',near=over?1.3:1.02,cap=over?1.5:.45;if(!fixed&&!c.prone)act.forEach(B=>{if(B===A||B.fr<frame-1)return;const dx=A.x-B.x,dz=A.z-B.z,d=Math.hypot(dx,dz),R0=B.b.prone>.5&&over?1.9:near;if(d<R0&&d>.01){const k=(R0-d)*(over?1:.55)/d;px+=dx*k;pz+=dz*k}});const S_=A.st;if(S_){S_.t+=dt;const u=S_.t/S_.dur;if(u>=1||c.prone)A.st=null;else if(u>0){const s=Math.sin(PI*Math.pow(u,.7));pz+=S_.md*.75*s;c.bend=(c.bend||0)+.55*s;c.low=(c.low||0)+.2*s;c.twist=S_.md*.45*s;if(s>.45){c.reach=M(A.x+Math.sin(h)*.55,.12,A.z+Math.cos(h)*.3+S_.md*.45);c.reachSide=S_.md*Math.sin(h)<0?1:-1}}}
 const m=Math.hypot(px,pz);if(m>cap){px*=cap/m;pz*=cap/m}A.px=damp(A.px||0,px,7,dt);A.pz=damp(A.pz||0,pz,7,dt);
 A.fr=frame;A.h=h;A.b.step(A.x+A.px,A.z+A.pz,h,c,dt);A.on=1;FIGURE.add(A.b.f);floodShadow(A);used++;const f=A.b.f;f.sweat=Math.min(1,f.sweat+dt*A.b.gas*.035);if(c.prone&&G.phase!=='title')f.dirt=Math.min(1,f.dirt+dt*.5)}
const M=(x,y,z,o)=>(o||new V3()).set(x/PH,y/PH,z/PH),body=k=>slot(k).b,look=new V3();
const TT={x:12,z:0,w:0,t:0};
function title(dt){ // one runner comes at the camera and leaves three of them behind: a spin, a hurdle, a crossover. Slow motion, then slower
 const T0=8.2,near=[2.35,4.75,6.6].reduce((m,q)=>Math.min(m,Math.abs((TT.u||0)-q)),9);dt*=lerp(.3,.62,ss(.25,1.1,near));TT.t+=dt;const u=TT.t%T0;if(u<TT.u){cut=true;ghosts=[];act.forEach(A=>{A.b.fresh=1;A.mv=A.st=null})}TT.u=u;
 const X_=w=>6+w*6.9,Zr=w=>-.7+1.9*ss(2.05,2.75,w)-1.2*ss(3.1,4.5,w)-1.5*ss(6.35,6.85,w)+1.3*ss(7,8.2,w)+Math.sin(w*2.3)*.18,go=(k,nx,nz)=>{const A=slot(k);if(Math.abs(nx-A.x)>3){A.x=nx;A.z=nz;A.vx=k[0]==='D'?-3:6.9;A.vz=0}A.o=null;A.dead=0;vel(A,nx,nz,dt);return A};
 const x=X_(u),z=Zr(u),H=go('X',x,z);TT.x=x+.2;TT.z=z*.7;TT.w=.98+Math.sin(TT.t*.23)*.16;if(W2/H2>1.4){TT.x-=Math.cos(TT.w)*1.1;TT.z+=Math.sin(TT.w)*1.1}H.b.side=-1;
 const c={hands:'carry',look:M(x+9,1.7,z+4)};if(u<TT.u0||TT.u0===undefined)TT.n=0;TT.u0=u;[[2.1,'spin',1],[4.42,'hurdle',1],[6.38,'juke',-1]].forEach(([q,n,md],i)=>{if(u>=q&&TT.n===i){TT.n=i+1;move(H,n,md)}});moving(H,c,dt);put(H,Math.atan2(H.vx,H.vz),c,dt,1);
 [['D0',2.35,-.25,'reach'],['D1',4.75,-1.35,'dive'],['D2',6.6,.1,'stumble']].forEach(([k,q,z0,how],i)=>{const e=u-q,nx=X_(q)+(e<0?1:.55)*-e*2.6*(e<0?1:ss(1.6,0,e))+.25-(e>0?Math.min(e,1.6)*.35:0),near_=ss(1.6,.2,Math.abs(e)),A=go(k,nx,z0+(how==='reach'&&e>-.4?.5*ss(-.4,.4,e):0)+Math.sin(q+u)*.1),c={pose:'dready',look:M(H.x,1.4,H.z)};
  if(how==='dive'){if(e>-.42){c.prone=1;c.snappy=1;c.air=.3*Math.max(0,1-Math.abs(e+.2)/.25);c.down=e>.1?1:0;c.reach=M(H.x,.5,H.z)}}
  else if(near_>.1){c.reach=M(H.x,1.2,H.z);c.reachSide=how==='reach'?1:-1;c.bend=.3*near_}
  if(how==='stumble'&&e>-.2&&!A.st&&e<0)A.st={t:0,dur:.9,md:1};put(A,Math.atan2(H.x-A.x,H.z-A.z),c,dt,1)});
 [['D3',-2.6,-1.5,-1],['Y',-4.6,2.6,1]].forEach(([k,dx,dz,sd],i)=>{const A=go(k,x+dx+Math.sin(u*.9+i)*.35,z*.5+dz+Math.sin(u*1.4+i*2)*.2),c={};if(k==='D3'){c.reach=M(H.x,1.2,H.z);c.reachSide=1;c.look=M(H.x,1.4,H.z)}put(A,Math.atan2(A.vx,A.vz),c,dt,1)})}
const CREWL=[['s0',-4.2,-.2,'fold'],['s1',-2.6,.25,'idle0'],['s3',-.9,-.15,'idle2'],['s2',.8,.1,'idle1'],['b0',4.3,.1,'hips'],['s4',5.7,-.2,'idle0'],['b1',7.1,.2,'fold']];
function sideline(dt){ // the ref follows the ball. The crew along the fence follows everything
 const ph=G.phase,L=G.los,bx=['live','air','run','dead'].includes(ph)?ballPos.x:L+1.5,A=slot('ref');if(Math.abs(A.x-bx)>26){A.x=bx;A.z=-13.7}if(A.z<-15||A.z>-13)A.z=-13.7;walk(A,clamp(bx,-9,79),-13.7,dt,6.4);const st=A.sp>1.2;put(A,st?Math.atan2(A.vx,A.vz):Math.atan2(ballPos.x-A.x,ballPos.z-A.z),{pose:tdOn&&time-deadAt>.15?'td':ph==='pre'||ph==='live'?'ref':'stand',look:M(ballPos.x,1,ballPos.z,V)},dt,1);
 if(q>1||C.z-C.h*.8>-12.4)return;const c=L<35?18:52,ho=time-hypeT;CREWL.forEach(([k,dx,dz,pose],i)=>{if(!CAST[k])return;const S=slot(k);S.x=c+dx;S.z=-14.9+dz;S.vx=S.vz=S.sp=0;S.o=null;const up=ph==='dead'?(k[0]==='s'?tdOn:/int|sack|safety/.test(how)):ho>.06*i&&ho<1.1+.12*i&&k[0]==='s';if(up!==S.up){S.up=up;S.upT=time}
  put(S,Math.atan2(ballPos.x-S.x,ballPos.z-S.z),{pose:up?'cele'+(1+i%4):pose,ct:time-(S.upT||0)+i*.13,look:M(ballPos.x,1,ballPos.z,V)},dt,1)})}

// ----- street moves. The rules only know a juke, a stutter and a burst; how each one looks is picked here, by who is in the way
let jk0=0,st0=0,bu0=0,lastMv='',hypeT=-9,catchOf=null,catchMode='two',ghosts=[],gT=0;const DUR={juke:.46,spin:.5,hurdle:.56,stutter:.5,burst:.6,leap:.62},TINT={spin:LIME,burst:LIME,juke:'#0b0d12',hurdle:LIME,leap:'#0b0d12'};
function move(A,n,md){A.mv={n,t:0,dur:DUR[n]||.5,md:md<0?-1:1};if((n==='spin'||n==='hurdle')&&G.phase==='run'){hypeT=time;if(window.ooh)ooh(1)}}
function moving(A,c,dt){const m=A.mv;if(!m)return;m.t+=dt;if(m.t>=m.dur){A.mv=null;return}c.move=m.n;c.mt=m.t/m.dur;c.md=m.md}
const foes=A=>DEFS.map((o,i)=>[o,'D'+i]).concat(RUSH&&RUSH.active?[[RUSH,'R']]:[]).map(([o,k])=>{const B=slot(k),dx=B.x-A.x,dz=B.z-A.z;return{B,dx,dz,d:Math.hypot(dx,dz),low:o.state==='lunge'||o.state==='down'}}).sort((a,b)=>a.d-b.d);
function runner(A,c,dt){const F=foes(A),ahead=F.find(f=>f.dx>.1&&f.dx<2.4&&Math.abs(f.dz)<.7);
 if(juke>jk0+.05){const md=jukeDir<0?-1:1,left=F.find(f=>f.d<2.1&&f.dz*md<.2&&f.dx>-.5),n=ahead&&(ahead.low||ahead.d<1.7&&Math.abs(ahead.dz)<.4)?'hurdle':left&&lastMv!=='spin'?'spin':lastMv==='juke'&&Math.random()<.45?'spin':'juke';lastMv=n;move(A,n,md);F.forEach(f=>{if(f.d<2.9&&f.dx>-1&&!f.low&&!f.B.st)f.B.st={t:-.07,dur:.8,md:-md}})}
 else if(stutter>st0+.05){move(A,'stutter',A.b.side);F.forEach(f=>{if(f.d<2.2&&f.dx>0&&!f.low&&!f.B.st)f.B.st={t:-.05,dur:.55,md:f.dz<0?-1:1}})}
 else if(burst>bu0+.05)move(A,'burst',1);
 else if(ahead&&ahead.low&&ahead.dx<1.5&&time-(A.hT||-9)>1&&!(A.mv&&A.mv.n==='spin')){A.hT=time;move(A,'hurdle',1)}
 moving(A,c,dt);if(c.move)return;
 if(A.x>61.5&&A.sp>3&&!F.some(f=>f.d<3.4&&f.dx>-3)){c.move='highstep';c.mt=time*1.5%1;c.md=1;return}
 const g=F[0];if(g&&g.d<2.3&&!g.low){c.move='guard';c.mt=time*1.8%1;c.md=g.dz<0?-1:1}}
function trails(dt){ghosts=ghosts.filter(g=>(g.t+=dt)<g.l);if(!FIGURE.snap||!FIGURE.addGhost)return;gT+=dt;const k=G.phase==='title'?'X':carr(),A=k&&act.get(k),c=A&&A.mv&&TINT[A.mv.n];if(c&&gT>.045&&dt>0){gT=0;ghosts.push({s:FIGURE.snap(A.b.f),t:0,l:.32,c,a:c===LIME?.3:.26});if(ghosts.length>7)ghosts.shift()}ghosts.forEach(g=>{if(g.t>.02)FIGURE.addGhost(g.s,g.c,g.a*Math.pow(1-g.t/g.l,1.3))})}
const idle=(A,i,on)=>((time*.13+i*.37)%1)<on?'idle'+(i+Math.floor(time*.13+i*.37))%3:null; // now and then somebody can't stand still
const CELE0=.3,SPIKE=.45; // he celebrates this long after the whistle, and the ball leaves his hand this long after that
const V=new V3();
function players(al,dt){
 const ph=G.phase,L=G.los,eng=P&&QBP&&['pre','live','air','run','dead'].includes(ph);used=0;nsh=0;frame++;FIGURE.begin();act.forEach(A=>A.on=0);let nr=0;
 const ring=(A,c,s,pulse)=>{if(nr>=16)return;const q=s*(pulse?1+Math.sin(time*10)*.09:1);m4.makeScale(q,1,q);m4.setPosition(A.x,.035,A.z);ringM.setMatrixAt(nr,m4);ringM.setColorAt(nr,tc.set(c));nr++};
 watchBall(dt);if(ph==='title')title(dt);
 else if(!eng){ // between plays: they jog back and catch their breath
  const hx=clamp(L-6,-7,66),w=G.home-G.away;['Q','X','Y','Z','C'].forEach((k,i)=>{const A=slot(k),a=i/5*2*PI+.5;A.dead=0;if(Math.hypot(A.x-hx,A.z)>22){A.x=hx-4;A.z=Math.sin(a)*3}const won=ph==='final'&&w>0,rr=won?2.7:1.5;walk(A,hx+Math.cos(a)*rr,Math.sin(a)*rr,dt,5.6);const inn=won?.3:Math.atan2(hx-A.x,-A.z);put(A,A.sp>1?Math.atan2(A.vx,A.vz):inn,{pose:ph==='final'?w>0?'cele'+(k==='Q'?1:1+i%4):w<0?'sad':'hips':A.sp>.7?'stand':k==='Q'?'idle1':idle(A,i,.6)||'huddle',ct:time+i*.4,look:k==='Q'||ph==='final'?null:M(slot('Q').x,1.6,slot('Q').z)},dt)});
  for(let i=0;i<5;i++){const k='D'+i,A=slot(k);relay(A,k);A.dead=0;const x=clamp(L+6,4,78)+Math.sin(i*2.1)*1.3,z=-8+i*4;if(Math.hypot(A.x-x,A.z-z)>22){A.x=x+4;A.z=z}walk(A,x,z,dt,6);put(A,A.sp>1?Math.atan2(A.vx,A.vz):-PI/2,{pose:ph==='final'&&w<0?'cele'+(1+i%4):ph==='final'&&w>0?'sad':A.b.gas>.22&&i%2===0?'gassed':idle(A,i+2,.62)||['hips','breathe','fold'][i%3],ct:time+i*.5},dt)}}
 else{
  const dead=ph==='dead',t=time-deadAt,bad=dead&&/int|sack|safety/.test(how),qA=slot('Q'),cA=carr()?slot(carr()):null,bl=M(ballPos.x,ballPos.y,ballPos.z,look);
  const near=A=>{let b=null,m=1e9;act.forEach(B=>{if(!B.D||!B.on2)return;const d=Math.hypot(B.x-A.x,B.z-A.z);if(d<m){m=d;b=B}});return[b,m]};
  ['Q'].concat(IDS).forEach(id=>{const o=id==='Q'?QBP:OFF[id],A=slot(id),isC=carr()===id,mine=grab&&grab.k===id,lay=mine&&grab.dive&&(!dead||grab.s>=0)&&!(tdOn&&grab.s>1.3);let h=PI/2,c={look:bl};
   if(!lay&&tdOn&&!isC&&t>.25){const k=IDS.indexOf(id)+1,T0=cA||A;A.dead=0;if(T0!==A){walk(A,T0.x+Math.cos(k*1.3+2)*1.9,T0.z+Math.sin(k*1.3+2)*1.7,dt,7.5)}else coast(A,o,dt)}
   else if(lay)A.dead=0;else if(dead&&(A.o===o||A.dead))coast(A,o,dt);else{A.dead=0;follow(A,o,al,dt)}
   const dir=Math.atan2(A.vx,A.vz),down=o.state==='down'&&!lay;
   if(id==='Q'){c.pose='gun';c.arm='side';
    if(ph==='pre'){c.look=null;if(A.sp<.5&&time%7<2.6)c.pose='idle0';h=A.sp>1?dir:PI/2}
    else if(BALL.st==='qb'&&ph==='live'){c.hands='chest';c.keep=1;c.look=null;h=PI/2;if(A.sp>3&&A.vx>-1.5)h=PI/2+wrap(dir-PI/2)*.6;if(time-snapAt<.22)c.hands=null;
     if(aim){const to=aimTarget(aim),a=Math.atan2(L+to[1]-A.x,to[0]-12.5-A.z);c.look=M(L+to[1],1,to[0]-12.5);if(to[1]<o.pos[1]-1)h=PI/2;else{h=a-.35;c.aim=a-1.3;c.hands='cock'}}
     else{const r=P.runners.find(i=>canHand(i)&&dist(OFF[i].pos,o.pos)<2.4);if(r){const R=slot(r);c.hands='give';c.gs=-1;c.ball=M(R.x,1.45,R.z);c.look=c.ball}else{const q=P.prog[Math.floor(T/1.1)%Math.max(1,P.prog.length)];if(q)c.look=M(slot(q).x,1.9,slot(q).z)}}}
    else if(!isC&&thrT<.5){const a=Math.atan2(L+thrTo[1]-A.x,thrTo[0]-12.5-A.z);h=a-.1;c.aim=a+.4;c.hands='throw';c.t=thrT}
    else if(isC)h=dir;else{c.pose='stand';h=A.sp>1.4?dir:Math.atan2(ballPos.x-A.x,ballPos.z-A.z)}}
   else{c.pose='ready';
    if(ph==='pre'){c.look=null;if(id==='C'){c.pose=A.sp<.8?'center':'ready';if(A.sp<.5){c.reach=M(A.x+BALLX,.35,A.z);c.reachSide=-1}}else if(A.sp<.4)c.pose=idle(A,IDS.indexOf(id),.5)||'ready';h=A.sp>1.2&&Math.hypot(A.ox,A.oz)>.4?dir:PI/2}
    else{if(id==='C'&&time-snapAt<.16){c.pose='center'}else c.pose='breathe';h=A.sp>.9?dir:BALL.st==='held'||dead?A.h:Math.atan2(qA.x-A.x,qA.z-A.z);if(!isC&&A.sp>3&&BALL.st==='qb'&&T<1.1)c.look=null;
     if(!isC&&BALL.st==='held'&&!dead&&A.sp<2){c.pose='dready'}
     if(ph==='live'&&BALL.st==='qb'&&canHand(id)&&dist(o.pos,QBP.pos)<3){c.hands='pocket';A.side=A.z<qA.z?-1:1;A.b.side=A.side}
     if(BALL.st==='air'&&BALL.intended===id&&!dead){const left=BALL.t0+BALL.T-T,gap=dist(o.pos,BALL.to);if(catchOf!==BALL){catchOf=BALL;const e=Math.random();catchMode=Math.abs(BALL.to[0]-12.5)>10.3?'toe':!BALL.bullet&&BALL.T>.95&&e<.55?'leap':e>.62?'one':'two'}
      if(mine)grab.mode=catchMode;if(left<.36&&left>.1&&gap<1.3&&catchMode==='leap'&&!A.mv&&!lay)move(A,'leap',1);
      if(catchMode==='toe'&&left<.4&&gap<2){c.low=.04;c.bend=.3}}}}
   if(mine&&!lay&&!grab.dive&&grab.s<.32){if(A.sp<2.2)h=Math.atan2(grab.fx,grab.fz);if(grab.s<0||!dead||grab.got||grab.s<.25)meet(A,c,h,dt)}
   if(isC&&(BALL.st==='held'||dead)&&!(tdOn&&t>CELE0)){if(!A.carrying){A.carrying=1;if(catchMode==='toe'&&catchOf&&ph==='run'&&BALL.st==='held'&&time-snapAt>.6&&!A.mv&&Math.abs(A.z)>9.5)move(A,'stutter',A.z<0?1:-1);const[n]=near(A);if(!lay)A.b.side=n?((n.x-A.x)*Math.cos(dir)-(n.z-A.z)*Math.sin(dir)>0?-1:1):A.z>0?-1:1}if(!(mine&&grab.s>=0&&(lay||grab.s<.3))){c.hands='carry';c.look=null}if(ph==='run'){runner(A,c,dt);if(c.move==='stutter'&&stutter>0)c.hands='chest'}else{moving(A,c,dt);if(tdOn&&!c.move&&A.sp>2){c.move='highstep';c.mt=time*1.5%1;c.md=1}}}else{A.carrying=0;if(id!=='Q')moving(A,c,dt)}
   if(down){c.prone=1;c.down=t>.12?1:0;h=A.h;if(dead&&t>.75){c.prone=0}}
   if(lay){c.move=null;h=layout(A,c,dt)}
   else if(dead&&!down){if(tdOn){if(isC){if(t>CELE0){c.pose=t>2.6?'cele1':'cele0';c.ct=t>2.6?t-2.6:t-CELE0;c.look=t<1.3?null:bl;if(A.sp<1.2)h=A.h}}else{if(A.sp<1.3&&cA){if(!A.dap)A.dap=time;const s=time-A.dap;h=Math.atan2(cA.x-A.x,cA.z-A.z);c.look=M(cA.x,1.9,cA.z);if(t>1.1&&s>.1&&s<.65){c.pose='idle0';c.reach=M((A.x+cA.x)/2,1.75+Math.sin(s*9)*.12,(A.z+cA.z)/2);c.reachSide=-1}else{c.pose='cele'+(1+IDS.indexOf(id)%4);c.ct=s}}}}else if(bad&&!isC)c.pose=A.sp<1?'sad':null;else if(A.sp<.8)c.pose=isC?A.b.gas>.2?'breathe':'idle1':A.b.gas>.32&&IDS.indexOf(id)%2?'gassed':'hips'}
   put(A,h,c,dt,isC||id==='Q');A.b.flags.forEach(F=>{if(!o.flagless)F.gone=0});
   if(!dead){if(ph==='run'){if(isC)ring(A,'#ffffff',.78)}else if(id!=='Q'){const hf=ph==='live'&&BALL.st==='qb'&&canHand(id);ring(A,hf?FLAG:o.esc?'#ffffff':COLORS[id],hf?.95:.76,hf)}else if(ph==='live'&&BALL.st==='qb'&&(aim?aim.bullet:nextBullet))ring(A,'#ff7a3d',.82)}});
  const D=DEFS.map((d,i)=>['D'+i,d]);if(RUSH.active)D.push(['R',RUSH]);act.forEach(A=>{if(A.D)A.on2=0});
  D.forEach(([k,o])=>{const A=slot(k);A.on2=1;relay(A,k);const lunging=o.state==='lunge';
   if(dead&&A.o===o&&!(lunging&&t<.12))coast(A,o,dt);else{A.dead=0;follow(A,o,al,dt)}
   const dir=Math.atan2(A.vx,A.vz),toQ=Math.atan2(qA.x-A.x,qA.z-A.z);let h=toQ;const c={pose:'dready',look:bl};
   if(ph==='pre'&&A.sp<.4&&A.x-L>4)c.pose=idle(A,(k.charCodeAt(1)||0)%5+1,.35)||'dready';
   if(ph==='pre'&&A.sp>1.2&&Math.hypot(A.ox,A.oz)>.4)h=dir;
   else if(CARRIER||BALL.st==='air'&&o.breakAt!=null&&T>=o.breakAt||k==='R'&&ph!=='pre'){if(A.sp>1.1)h=dir;else if(cA)h=Math.atan2(cA.x-A.x,cA.z-A.z)}
   else if(o.turned&&A.sp>1.8||A.sp>3&&A.vx<.5)h=dir;
   const tg=cA||(BALL.st==='qb'?qA:null);
   if(lunging||o.state==='down'){c.prone=1;h=lunging&&o.lv?Math.atan2(o.lv[1],o.lv[0]):A.h;if(lunging){c.air=.38*Math.sin(PI*clamp(1-o.t/.24,0,1));c.snappy=1}else c.down=1}
   else if(tg&&!dead){const dx=tg.x-A.x,dz=tg.z-A.z,d=Math.hypot(dx,dz);if(d<2&&d>.1){const side=dx*Math.cos(A.h)-dz*Math.sin(A.h)>0?1:-1;c.reach=M(tg.x,1.28,tg.z);c.reachSide=side;c.bend=.25}}
   if(BALL.st==='air'&&!dead&&dist(o.pos,BALL.to)<1.7&&BALL.t0+BALL.T-T<.3){c.hands='catch';c.ball=bl;if(!A.mv&&Math.random()<.2)move(A,'leap',1)}moving(A,c,dt);
   if(grab&&grab.k===k&&grab.got&&grab.s<.4)meet(A,c,h,dt);
   if(dead){if(A.sp<.8)h=A.h;c.pose=A.sp<1?'hips':null;if(o.hasFlag){c.prone=lunging&&t<.4?1:0;c.down=c.prone;if(t>.35)c.pose='flagup'}else if(o.state==='down'||lunging)c.prone=t<.6?1:0;else if(o.hasBall){if(!(grab&&grab.k===k&&grab.s<.4))c.hands='carry';c.pose='stand'}else if(tdOn){c.pose=A.sp<1?(k.charCodeAt(1)%2?'mad':'sad'):null;c.ct=t}else if(bad&&t>.3){c.pose=A.sp<1?'cele'+(1+(k.charCodeAt(1)||2)%4):null;c.ct=t}}
   put(A,h,c,dt);if(k==='R'&&!dead&&(ph==='pre'||BALL.st==='qb'))ring(A,'#ff3b30',.84);
   if(o.hasFlag&&!pulled&&dead){const v=(cA||qA).b,F0=v.flags.slice().sort((a,b)=>a.p[0].distanceTo(A.b.f.p[0])-b.p[0].distanceTo(A.b.f.p[0]))[0];pulled={F:{s:1,init:1,p:F0.p.map(p=>p.clone()),o:F0.o.map(p=>p.clone())},A,t:0,from:F0.p[0].clone()};F0.gone=1}})}
 if(ph!=='dead'&&ph!=='call')pulled=null;if(ph!=='dead')act.forEach(A=>A.dap=0);jk0=juke;st0=stutter;bu0=burst;trails(dt);
 if(ph!=='title')sideline(dt);
 ringM.count=nr;shM.count=nsh;shM.instanceMatrix.needsUpdate=true;ringM.instanceMatrix.needsUpdate=true;ringM.instanceColor.needsUpdate=true;FIGURE.end();
 // flags
 let r=0;const pts=strip.p||(strip.p=Array.from({length:6},()=>new V3())),draw=F=>{if(r<RIB){F.p.forEach((p,i)=>pts[i].copy(p).multiplyScalar(PH));strip(ribM,r++,pts,.068)}};
 act.forEach(A=>{if(A.on&&!A.D&&A.k!=='ref'&&A.k[0]!=='s')A.b.flags.forEach(F=>{if(!F.gone)draw(F)})});
 if(pulled&&pulled.A.on){pulled.t+=dt;const b=pulled.A.b;b.f.palm(-1,tv);tw.copy(pulled.from).lerp(tv,ss(0,.12,pulled.t));Body.chain(pulled.F,tw.clone(),b.vx,b.vz,null,time,dt);draw(pulled.F)}
 ribM.geometry.setDrawRange(0,r*5*6)}
const BALLX=.68;

// ===== ball =====
const BR0=.165,tk=new V3(),tj=new V3();
function drop(){ // nobody has it. Off somebody's hands it dies and falls; otherwise it keeps going the way it was thrown
 if(!BALL.to){loose=new V3((Math.random()-.5)*2,1,(Math.random()-.5)*2);loose.spot={x:ballPos.x,z:ballPos.z};loose.w=new V3(4,1,3);loose.n=0;return}
 const D=BALL.T,vx=(BALL.to[1]-BALL.from[1])/D,vz=(BALL.to[0]-BALL.from[0])/D,hit=grab&&(!grab.dive||grab.gap===undefined||grab.gap<2.2)||DEFS.some(d=>near2(d.pos,BALL.to)<1.1),r=()=>Math.random()-.5;
 loose=hit?new V3(vx*.24+r()*2,grab&&grab.dive?1.2:1.5,vz*.24+r()*2):new V3(vx*.92,(-.7-.75*BALL.apex)/D,vz*.92);loose.spot={x:G.los+BALL.to[1],z:BALL.to[0]-12.5};loose.w=new V3(r()*16,r()*4,r()*16);loose.w.addScaledVector(tk.set(vz,0,-vx).normalize(),hit?5:9);loose.n=0}
function tumble(dt){for(let n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;n>0;n--){loose.y-=12.5*h;ballPos.addScaledVector(loose,h);
  if(Math.abs(ballPos.z)>17.8&&ballPos.y<2.5){ballPos.z=17.8*Math.sign(ballPos.z);loose.z*=-.3;loose.x*=.6}
  tk.set(0,1,0).applyQuaternion(ballM.quaternion);const low=BR0+.11*Math.abs(tk.y); // it sits lower on its side than on its nose
  if(ballPos.y<low){const v=-loose.y;ballPos.y=low;
   if(v>1.1){const k=loose.b?loose.b*Math.pow(.86,loose.n):.44+Math.random()*.22,j=v*.28;loose.y=v*k;loose.x=loose.x*.62+(Math.random()-.5)*j;loose.z=loose.z*.62+(Math.random()-.5)*j;loose.w.set(loose.z*4+(Math.random()-.5)*v*2.4,(Math.random()-.5)*v*1.5,-loose.x*4+(Math.random()-.5)*v*2.4);crumb(ballPos.x,ballPos.z,loose.x*.4,loose.z*.4,Math.min(9,2+Math.round(v)),1+v*.16);if(!loose.n++&&window.LSND)LSND.hit(.3)}
   else{loose.y=0;const d=Math.exp(-3.2*h);loose.x*=d;loose.z*=d;tj.copy(tk).setY(0);if(tj.lengthSq()<1e-3)tj.set(1,0,0);tj.normalize();tq.setFromUnitVectors(tk,tj);sq.identity().slerp(tq,1-Math.exp(-9*h));ballM.quaternion.premultiply(sq);const sp=(loose.x*-tj.z+loose.z*tj.x)/BR0;loose.w.copy(tj).multiplyScalar(-sp*.6)}}
  const w=loose.w.length();if(w>.01)ballM.quaternion.premultiply(sq.setFromAxisAngle(tk.copy(loose.w).divideScalar(w),w*h)).normalize()}}
function ball(al,dt){const ph=G.phase,eng=P&&QBP&&['pre','live','air','run','dead'].includes(ph);prevB.copy(ballPos);landM.visible=false;let vis=true,ax=null,key='';
 if(ph==='dead'&&tdOn&&!loose&&carr()&&BALL.st!=='qb'&&time-deadAt>CELE0+SPIKE&&G.mode!=='pat'){loose=new V3(1.4,-15,(Math.random()-.5)*2);loose.b=.6;loose.n=0;loose.w=new V3(5,2,-14);loose.spot={x:ballPos.x,z:ballPos.z};crumb(ballPos.x,ballPos.z,1,0,8,2.4)}
 const held=(A,mode)=>{const f=A.b.f;if(mode==='carry'&&grab&&grab.k===A.k&&grab.s>=0&&grab.s<(grab.dive?1.3:.3))mode=grab.hand&&grab.s<.09?'snag':'both';if(mode==='snag')f.palm(grab.hand,tv);else if(mode==='chest'||mode==='both'){f.palm(1,tv);f.palm(-1,tw);tv.add(tw).multiplyScalar(.5)}else if(mode==='carry'){const s=A.b.side,i=s>0?5:8;f.palm(s,tv);tw.set(s*.05,-.14,.085).applyQuaternion(f.q[i]).add(f.p[i]);tv.lerp(tw,.6);ax=tw.set(0,1,0).applyQuaternion(f.q[i]).clone()}else f.palm(-1,tv);tv.multiplyScalar(PH);key=A.k+(mode==='carry'?'c':mode==='both'?'b':mode==='snag'?'s':'');if(!ax)ax=mode==='cock'?new V3(Math.sin(A.b.h),.25,Math.cos(A.b.h)).normalize():new V3(Math.cos(A.b.h),.5,-Math.sin(A.b.h)).normalize()};
 if(loose){tumble(dt);tv.copy(ballPos);key='l'}
 else if(!eng){if(ph==='title')held(slot('X'),'carry');else vis=false}
 else if(ph==='pre'){const A=slot('C');tv.set(A.x+BALLX,.15,A.z);ax=new V3(1,0,0);key='g'}
 else if(BALL.st==='air'&&!(ph==='dead'&&(scorer||how==='int'))){const f=clamp((Math.max(0,T-DT+al*DT)-BALL.t0)/BALL.T,0,1),y=lerp(2.55,1.85,f)+BALL.apex/8*1.5*4*f*(1-f);tv.set(G.los+lerp(BALL.from[1],BALL.to[1],f),y,lerp(BALL.from[0],BALL.to[0],f)-12.5);if(grab&&grab.ball===BALL&&ph==='air'){const b=slot(grab.k).b.f;if(grab.hand)b.palm(grab.hand,sp0).multiplyScalar(PH);else{b.palm(1,sp0);b.palm(-1,ss0);sp0.add(ss0).multiplyScalar(.5*PH)}const m=sp0.distanceTo(tv),k=ss(.62,1,f);tv.lerp(sp0,k*ss(5,3,m));if(grab.deep&&!grab.dive)tv.y+=Math.sin(k*PI)*.45}key='a';landM.visible=ph==='air';landM.position.set(G.los+BALL.to[1],.045,BALL.to[0]-12.5);const q=.55+(1-f)*1.4;landM.scale.set(q,1,q);landM.material.opacity=.2+.6*f}
 else{const dB=ph==='dead'&&DEFS.findIndex(d=>d.hasBall),I=dB>=0&&dB!==false?slot('D'+dB):null;if(I)held(I,'carry');else if(BALL.st==='held'||scorer){const A=slot(BALL.holder||scorer);held(A,ph==='dead'&&tdOn&&time-deadAt>CELE0?'one':ph==='run'&&A.mv&&A.mv.n==='stutter'&&stutter>0?'chest':'carry')}else held(slot('Q'),aim?'cock':'chest')}
 if(!vis){ballM.visible=trailM.visible=false;holdKey='';return}
 if(key!==holdKey){if(holdKey&&key!=='a'&&key!=='l'&&key!=='g'){blendFrom.copy(ballPos);blendT=0}else if(key==='a'){blendFrom.copy(ballPos);blendT=.06}else blendT=9;holdKey=key}
 blendT+=dt;const bd=holdKey[0]==='Q'&&time-snapAt<.3?.24:.13;if(blendT<bd){const f=ss(0,1,blendT/bd);tv.lerpVectors(blendFrom,tv.clone(),f);if(bd>.2)tv.y+=Math.sin(f*PI)*.35}
 ballPos.copy(tv);ballM.visible=true;ballM.position.copy(ballPos);
 if(loose);else if(ax){tq.setFromUnitVectors(UP,ax);ballM.quaternion.slerp(tq,1-Math.exp(-(key.slice(-1)==='b'?11:25)*dt))}else{ballV.subVectors(ballPos,prevB);if(ballV.lengthSq()>1e-6)ballM.quaternion.setFromUnitVectors(UP,ballV.normalize());spin+=dt*24;ballM.quaternion.multiply(tq.setFromAxisAngle(UP,spin))}
 const tr=trailM.userData.p,fly=key==='a'&&ph==='air';if(fly)tr.push(ballPos.clone());if((!fly||tr.length>22)&&tr.length)tr.shift();trailM.visible=tr.length>2;if(trailM.visible){strip(trailM,0,Array.from({length:22},(_,i)=>tr[Math.max(0,Math.min(tr.length-1,tr.length-22+i))]),.085);trailM.material.uniforms.o.value=damp(trailM.material.uniforms.o.value,fly?1:0,10,dt)}}
function aiming(){const on=!!(aim&&G.phase==='live'&&BALL.st==='qb');dotM.visible=retM.visible=on;if(!on)return;const to=aimTarget(aim),f0=QBP.pos,ar=ballArc(f0,to,aim.bullet),back=to[1]<f0[1]-1,c=back?(G.rushOn?'#ffffff':'#ff5a3c'):aim.bullet?'#ff8a2a':LIME;dotM.visible=!back;
 for(let i=0;i<16;i++){const f=(i+time*1.8%1)/16,s=.95+.75*f;m4.makeScale(s,s,s);m4.setPosition(G.los+lerp(f0[1],to[1],f),lerp(2.4,.8,f)+ar.apex/8*1.5*4*f*(1-f),lerp(f0[0],to[0],f)-12.5);dotM.setMatrixAt(i,m4)}dotM.instanceMatrix.needsUpdate=true;dotM.material.color.set(c);retM.material.color.set(c);retM.position.set(G.los+to[1],.06,to[0]-12.5);const q=1+Math.sin(time*9)*.05;retM.scale.set(q,1,q)}

// ===== the letters over the receivers =====
const proj=(x,y,z)=>{tv.set(x,y,z).project(cam);return[(tv.x+1)/2*W2,(1-tv.y)/2*H2]};let tagA=0;
function overlay(dt){lx.setTransform(DPR,0,0,DPR,0,0);lx.clearRect(0,0,W2,H2);const ph=G.phase,on=P&&QBP&&(ph==='pre'||ph==='live'&&BALL.st==='qb');tagA=damp(tagA,on?1:0,on?9:14,dt);if(!P||!QBP||tagA<.02||!['pre','live','air','run'].includes(ph))return;
 // slapped-on stickers: white border, his colour, a letter leaning forward
 const r=clamp(H2/36,10.5,18);IDS.forEach((id,i)=>{const A=slot(id),[x0,y0]=proj(A.x-1.05,1.7,A.z),x=clamp(x0-r*.7,r*1.3,W2-r*1.3),y=clamp(y0,r*1.3,H2-r*1.3),k=.7+.3*tagA;lx.save();lx.globalAlpha=tagA;lx.translate(x,y);lx.rotate([-.1,.07,-.05,.09][i%4]);lx.transform(k,0,-.2*k,k,0,0);const box=(e,c,ox)=>{lx.fillStyle=c;lx.fillRect(-r*.86-e+(ox||0),-r-e+(ox||0),r*1.72+e*2,r*2+e*2)};
  box(r*.2,'rgba(4,6,9,.75)',r*.2);box(r*.2,'#f6f2e6');box(0,COLORS[id]);lx.fillStyle='#0a0c10';lx.font=`italic 800 ${r*1.95}px "Barlow Condensed","Arial Narrow",sans-serif`;lx.textAlign='center';lx.textBaseline='middle';lx.fillText(DL(id),0,r*.08);lx.restore()});lx.globalAlpha=1}

// ===== frame =====
let perfN=0,perfT=0,q=0,qPrev=0,qHold=false;const QS=[1,.75,.58];
function sizeGL(){const lim=Math.sqrt(3.8e6/(W2*H2));ren.setPixelRatio(Math.min(DPR,2,Math.max(1,lim))*QS[q]);ren.setSize(W2,H2,false);POST.resize(W2,H2,ren.getPixelRatio())}
function setQ(n){q=n;const m=q>1?1024:2048;if(sun.shadow.mapSize.x!==m){sun.shadow.mapSize.set(m,m);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}sizeGL()}
// slow frames: draw fewer pixels. If that doesn't help, the screen itself is capped, so go back to full sharpness
function perf(dt){if(qHold||document.hidden||dt>.09)return;perfN++;perfT+=dt;if(perfN<90)return;const a=perfT/perfN;perfN=perfT=0;if(qPrev&&a>qPrev*.93){qHold=true;setQ(q-1);return}if(a>.0235&&q<QS.length-1){qPrev=a;setQ(q+1)}else qPrev=0}
const ray=new T3.Raycaster(),plane=new T3.Plane(new V3(0,1,0),-.9);
window.SCENE={
 init(){ren=new T3.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});ren.shadowMap.enabled=true;ren.shadowMap.type=T3.PCFSoftShadowMap;lay=$('#lay');lx=lay.getContext('2d');scn=new T3.Scene();cam=new T3.PerspectiveCamera(FOV,1,2,220);
  WORLD.init(ren,scn);sun=WORLD.sun;fill=WORLD.fill;POST.init(ren);FIGURE.build(scn);marks();sprites();ready=true;cv.addEventListener('webglcontextlost',e=>e.preventDefault())},
 fontsReady(){WORLD.paint();FIGURE.numbers()},
 resize(){if(!ready)return;const s=$('#stage');W2=Math.max(1,s.clientWidth);H2=Math.max(1,s.clientHeight);DPR=Math.min(2.5,devicePixelRatio||1);lay.width=Math.round(W2*DPR);lay.height=Math.round(H2*DPR);cam.aspect=W2/H2;cam.updateProjectionMatrix();cut=true;q=0;qPrev=0;qHold=false;perfN=perfT=0;setQ(0)},
 before(){IDS.forEach(i=>{const o=OFF[i];if(o)o._p=o.pos.slice()});if(QBP)QBP._p=QBP.pos.slice();DEFS.forEach(d=>d._p=d.pos.slice());if(RUSH)RUSH._p=RUSH.pos.slice()},
 pickGround(nx,ny){ray.setFromCamera(new T3.Vector2(nx*H2/W2*2-1,1-ny*2),cam);const h=ray.ray.intersectPlane(plane,tv)||tv;return[h.z+12.5,h.x-G.los]}, // measured at waist height, because people tap bodies
 render(rdt,gdt,al){if(!ready)return;const ph=G.phase;
  if(ph==='dead'&&wasPh!=='dead'){deadAt=time;const p=pending;how=p?p.type:'';loose=null;pulled=null;if(flash>0){tdOn=true;flash=0;shake=5;if(!CARRIER)scorer=IDS.slice().sort((a,b)=>dist(OFF[a].pos,BALL.to)-dist(OFF[b].pos,BALL.to))[0];const c=OFF[carr()]?OFF[carr()].pos:QBP.pos;crumb(G.los+c[1],c[0]-12.5,2,0,60,6.5,1);star(G.los+c[1],2.4,c[0]-12.5,.95,LIME);ripple(G.los+c[1],c[0]-12.5,2.4)}
   if(wasPh==='air'||wasPh==='live'&&how==='inc'){landed();if(how==='inc'){drop();FX.length=0}}else grab=null;if(p&&/gain|sack|safety/.test(how)&&!(grab&&grab.dive))hitT=.07;if(window.LSND&&act.get(carr()||'Q'))LSND.breath(.5+act.get(carr()||'Q').b.gas,.7);if(p)try{if(IS_TOUCH&&navigator.vibrate)navigator.vibrate(p.type==='gain'?18:[25,40,25])}catch(e){}}
  if(ph==='run'&&wasPh==='air')landed();
  if(ph!=='dead'){if(ph!=='call')loose=null;tdOn=false;scorer=null;how=''}
  if(ph==='live'&&wasPh==='pre')snapAt=time;if(ph==='air'&&wasPh==='live'){thrT=0;thrTo=BALL.to} // a quick catch replaces BALL while he is still following through
  if(ph!==wasPh&&(ph==='title'||wasPh==='title')){cut=true;fresh();act.forEach(A=>{if(wasPh==='title'){A.x=-999;A.b.fresh=1}})}if(ph==='call'&&wasPh==='final')fresh();if(ph==='call'&&wasPh!=='call')stampWear();const lv=ph==='live'||ph==='air'||ph==='run'||ph==='dead';act.forEach(A=>{A.b.live=lv;A.b.focus=A.k===(carr()||'Q')});if((ph==='call'||ph==='pre')&&wasPh!==ph&&Math.abs(C.x-G.los-13)>(ph==='call'?22:12))cut=true;wasPh=ph;
  if(hitT>0)hitT-=rdt;const slow=ph==='dead'&&hitT>0?.3:1,dt=Math.min(.05,(['live','air','run','dead'].includes(ph)?gdt:rdt)*slow);time+=dt;thrT+=dt;
  if(P!==routeP)buildRoutes();const pre=ph==='pre';routeG.visible=pre||ph==='live'&&time-snapAt<.35;routeG.position.x=G.los;RT.forEach(m=>{m.material.uniforms.r.value=(time-routeAt)*34;m.material.uniforms.o.value=pre?.95:clamp(1-(time-snapAt)/.35,0,1)});
  const play=['pre','live','air','run','dead'].includes(ph);losM.visible=play;ltgM.visible=(play||ph==='call')&&G.line===35&&G.mode!=='pat'&&!G.practice;losM.position.x=G.los;ltgM.position.x=35;
  players(al,dt);ball(al,dt);aiming();particles(dt);moveCam(rdt);WORLD.update(rdt,time,{phase:ph,ballPos,td:tdOn,cam});POST.render(ren,scn,cam,rdt,time);overlay(rdt);perf(rdt)}};
SCENE.dbg={C,get grab(){return grab},get loose(){return loose},F,act,slot,get cam(){return cam},get ren(){return ren},ballPos,get time(){return time},cut(){cut=true}};
})();
