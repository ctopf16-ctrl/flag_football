// League Night from the sideline: a worn city turf field under the lights, camera, ball, flags and who does what. It only reads the game state from the shared rules
// in ../3d/engine.js and never changes one. World units are yards: x = downfield, z = across, y = up.
(function(){
const T3=THREE,{Vector3:V3}=T3,PI=Math.PI,{SCALE}=FIGURE,PH=SCALE;
const lerp=(a,b,t)=>a+(b-a)*t,damp=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt)),wrap=a=>{a=(a+PI)%(2*PI);return a<0?a+PI:a-PI},ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
let ren,scn,cam,sun,fill,W2=1,H2=1,DPR=1,lay,lx,time=0,ready=false;
const HOME={jersey:'#e9e6dc',trim:'#1b2a4a',shorts:'#18233d',sock:'#e4e1d6',numc:'#1b2a4a',shoe:'#15181d'},AWAY={jersey:'#b32c21',trim:'#17171b',shorts:'#17171b',sock:'#17171b',numc:'#efeae0',shoe:'#d9d6cd'},REF={jersey:'#ebe8e0',trim:'#14151a',shorts:'#14151a',sock:'#14151a',numc:'#14151a',shoe:'#14151a',gear:'#14151a'};
const FLAG='#f5c518',INK='#15161b',BONE='#dedbd0';
// the same crew every week: [skin, hair colour, style, number, beard 0-1, extras]
const CAST={Q:['#d9a27a','#4a3020','band',0,.75,{sleeveR:INK}],X:['#7d4b2c','#120e0c','cap',1,.9,{glove:INK,tight:INK}],Y:['#55331f','#120c09','fade',2,.55,{glove:BONE,sleeveL:BONE}],Z:['#a86a40','#17110e','locs',3,.8,{glove:INK,tight:'#1b2a4a'}],C:['#e2b08c','#6e3c1c','beanie',4,1,{}],
 D0:['#5e3a22','#0e0b0a','buzz',8,.6,{glove:BONE,sleeveL:INK,sleeveR:INK}],D1:['#dba67f','#2f1e14','band',9,.85,{}],D2:['#bb8054','#1d1410','tail',10,0,{tight:INK}],D3:['#452a1a','#0b0908','bald',11,.95,{glove:INK}],D4:['#e4b894','#8a5a2c','bun',12,.9,{tight:INK,sleeveR:INK}],R:['#6d4427','#120e0c','crop',13,.7,{sleeveL:INK,sleeveR:INK,glove:INK}],
 ref:['#dfb08d','#6d6a66','cap',20,.4,{}],s0:['#c48a5e','#1d1410','crop',16,.7,{}],s1:['#5e3a22','#0e0b0a','bald',17,.9,{}],s2:['#e2b08c','#a8713a','cap',18,.5,{}],b0:['#8d5a34','#120e0c','beanie',14,.8,{}],b1:['#dba67f','#3a2516','crop',15,.3,{}]};

// ===== grass =====
const FX0=-13,FX1=83,FZ=15.5;let fieldTex,wearTex;
function cvs(w,h,f,rep){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());if(rep)t.wrapS=t.wrapT=T3.RepeatWrapping;return t}
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
function paintField(){const c=fieldTex.image,g=c.getContext('2d'),k=c.width/(FX1-FX0),X=x=>(x-FX0)*k,Z=z=>(z+FZ)*k;seed=7;
 const blob=(x,z,r,col,a,sq)=>{const q=g.createRadialGradient(0,0,0,0,0,r*k);q.addColorStop(0,col);q.addColorStop(1,col.slice(0,7)+'00');g.save();g.translate(X(x),Z(z));g.scale(1,sq||1);g.globalAlpha=a;g.fillStyle=q;g.fillRect(-r*k,-r*k,r*k*2,r*k*2);g.restore()};
 g.globalAlpha=1;g.fillStyle='#34533a';g.fillRect(0,0,c.width,c.height);
 for(let x=-10;x<80;x+=5){g.fillStyle=(x/5+20)%2?'#3a5f3a':'#426a41';g.fillRect(X(x),Z(-12.5),5*k+1,25*k)}
 // painted end zones: flat colour, scuffed thin where people plant
 const ez=(x,col,word,rot)=>{g.globalAlpha=.86;g.fillStyle=col;g.fillRect(X(x),Z(-12.5),10*k,25*k);g.save();g.translate(X(x+5),Z(0));g.rotate(rot);g.scale(1.05,1);g.globalAlpha=.62;g.fillStyle='#d9d6ca';g.textAlign='center';g.textBaseline='middle';g.font=`800 ${6.2*k}px "Barlow Condensed","Arial Narrow",sans-serif`;if('letterSpacing' in g)g.letterSpacing=.9*k+'px';g.fillText(word,.4*k,.5*k);g.restore()};
 ez(-10,'#1d3157','HOME',-PI/2);ez(70,'#7c231d','AWAY',PI/2);
 const line=(x,z,w,h,a,col)=>{g.globalAlpha=a;g.fillStyle=col||'#e6e6dd';g.fillRect(X(x),Z(z),w*k,h*k)};
 // the soccer league has Sundays
 g.strokeStyle='#d8c24a';g.lineWidth=.13*k;g.globalAlpha=.3;g.beginPath();g.moveTo(X(35),Z(-15.4));g.lineTo(X(35),Z(15.4));g.moveTo(X(35)+7*k,Z(0));g.arc(X(35),Z(0),7*k,0,7);g.moveTo(X(-10),Z(-9.5));g.lineTo(X(4),Z(-9.5));g.lineTo(X(4),Z(9.5));g.lineTo(X(-10),Z(9.5));g.moveTo(X(80),Z(-9.5));g.lineTo(X(66),Z(-9.5));g.lineTo(X(66),Z(9.5));g.lineTo(X(80),Z(9.5));g.stroke();
 line(-10.25,-12.8,90.5,.3,.9);line(-10.25,12.5,90.5,.3,.9);line(-10.25,-12.8,.25,25.6,.9);line(80,-12.8,.25,25.6,.9);
 for(let x=0;x<=70;x+=5){const gl=x===0||x===70;line(x-(gl?.15:.06),-12.5,gl?.3:.12,25,gl?.95:x%10?.5:.72)}
 for(let x=1;x<70;x++)if(x%5)for(const z of[-12.3,-4.5,3.9,11.7])line(x-.05,z,.1,.6,.62); // a tick for every yard, so speed is easy to see
 g.fillStyle='#e6e6dd';g.globalAlpha=.66;g.textAlign='center';g.textBaseline='middle';g.font=`600 ${2.7*k}px "Barlow Condensed","Arial Narrow",sans-serif`;
 for(let x=10;x<70;x+=10){const n=String(x<=35?x:70-x);for(const z of[-8.7,8.7]){g.fillText(n[0],X(x)-.95*k,Z(z)+.12*k);g.fillText(n[1],X(x)+.95*k,Z(z)+.12*k)}}
 // years of Tuesday nights: rubber showing through between the hashes, at the goal lines and along the benches
 for(let i=0;i<420;i++){const mid=rnd(),x=-9+rnd()*88,z=(rnd()+rnd()+rnd()-1.5)*(mid<.7?6:14);blob(x,z,.5+rnd()*2.6,rnd()<.72?'#1a2f22':'#6b6a45',.08+rnd()*.24,.45+rnd()*.6)}
 for(const x0 of[2,5,35,65,68])for(let i=0;i<26;i++)blob(x0+(rnd()-.5)*5,(rnd()+rnd()-1)*9,.4+rnd()*1.5,'#1a241b',.16+rnd()*.2,.6);
 for(let i=0;i<70;i++)blob(-8+rnd()*86,-13.9-rnd()*1.2,.5+rnd()*1.7,'#1b2620',.2,.5);
 g.lineCap='round';for(let i=0;i<900;i++){const x=-9+rnd()*88,z=(rnd()+rnd()-1)*12.4,a=(rnd()-.5)*1.5,l=.15+rnd()*.7;g.globalAlpha=.07+rnd()*.17;g.strokeStyle=rnd()<.75?'#13211a':'#8f9a72';g.lineWidth=(.03+rnd()*.07)*k;g.beginPath();g.moveTo(X(x),Z(z));g.lineTo(X(x+Math.cos(a)*l),Z(z+Math.sin(a)*l));g.stroke()}
 g.globalAlpha=1;fieldTex.needsUpdate=true}
function grass(){
 const det=cvs(256,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);let r=9;const rnd=()=>(r=r*16807%2147483647)/2147483647;for(let i=0;i<5200;i++){const v=rnd();g.strokeStyle=v<.5?`rgba(0,0,0,${.08+v*.2})`:`rgba(255,255,255,${(v-.4)*.26})`;g.lineWidth=1+rnd();const x=rnd()*w,y=rnd()*h;for(const[ox,oy]of[[0,0],[w,0],[-w,0],[0,h],[0,-h]]){g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(x+ox+(r%9-4)*.6,y+oy-3-(r%7));g.stroke()}}},1);det.colorSpace='';
 const mat=m=>{m.onBeforeCompile=s=>{s.uniforms.uDet={value:det};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vGr;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGr=(modelMatrix*vec4(position,1.)).xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vGr;uniform sampler2D uDet;').replace('#include <color_fragment>','#include <color_fragment>\nfloat gd=texture2D(uDet,vGr*.31).r*.6+texture2D(uDet,vGr.yx*.083).r*.4;diffuseColor.rgb*=.66+gd*.68;\nfloat pl=0.;for(int i=0;i<3;i++){vec2 q=vGr-vec2(5.+float(i)*30.,0.);pl+=exp(-dot(q*vec2(.045,.062),q*vec2(.045,.062)));}\npl+=.32*smoothstep(88.,130.,vGr.x)+.45*smoothstep(20.,55.,abs(vGr.y))+.62*exp(-pow((vGr.x-84.)*.04,2.)-pow(vGr.y*.05,2.));diffuseColor.rgb*=min(1.08,.2+.95*pl)*(1.-.42*smoothstep(16.5,40.,abs(vGr.y)));')};return m};
 const big=Math.min(4096,ren.capabilities.maxTextureSize),fw=FX1-FX0;fieldTex=cvs(big,Math.round(big*FZ*2/fw),()=>{});
 const f=new T3.Mesh(new T3.PlaneGeometry(fw,FZ*2),mat(new T3.MeshLambertMaterial({map:fieldTex})));f.rotation.x=-PI/2;f.position.set((FX0+FX1)/2,0,0);f.receiveShadow=true;scn.add(f);
 const dc=document.createElement('canvas');dc.width=2048;dc.height=Math.round(2048*FZ*2/fw);wearTex=new T3.CanvasTexture(dc);wearTex.colorSpace=T3.SRGBColorSpace;const w=new T3.Mesh(new T3.PlaneGeometry(fw,FZ*2),new T3.MeshLambertMaterial({map:wearTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));w.rotation.x=-PI/2;w.position.set((FX0+FX1)/2,.008,0);w.receiveShadow=true;scn.add(w);
 const o=new T3.Mesh(new T3.PlaneGeometry(320,240),mat(new T3.MeshLambertMaterial({color:'#2e4a35'})));o.rotation.x=-PI/2;o.position.set(35,-.05,0);o.receiveShadow=true;scn.add(o)}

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
 const mk=(pts,c,dash,stop)=>{if(pts.length<2||dist(pts[0],pts[1])<.05)return;const R=ribbon(pts.map(q=>[q[0]-12.5,q[1]]),.1),{pos,s,idx:ix,end:e,dir:d}=R,n=[d[1],-d[0]],b=pos.length/3,V=p=>{pos.push(p[1],0,p[0]);s.push(R.L)};
  if(stop){const a=add(e,mul(n,.55)),z=sub(e,mul(n,.55)),f=mul(d,.1);V(add(a,f));V(sub(a,f));V(add(z,f));V(sub(z,f));ix.push(b,b+1,b+2,b+1,b+3,b+2)}else{V(add(e,mul(d,.75)));V(add(e,mul(n,.42)));V(sub(e,mul(n,.42)));ix.push(b,b+1,b+2)}
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(pos,3));g.setAttribute('s',new T3.Float32BufferAttribute(s,1));g.setIndex(ix);const m=new T3.Mesh(g,rMat(c));m.material.uniforms.d.value=dash?1:0;m.frustumCulled=false;m.renderOrder=2;routeG.add(m);RT.push(m)};
 IDS.forEach(id=>mk(fullPath(P,id,3,99),COLORS[id],P.runners.includes(id)&&P.cat!=='PASS',P.paths[id].stop))}
const RIB=12;
function marks(){
 losM=flat('#e9eef5',.55,.14,25,.02);ltgM=flat(FLAG,.85,.18,25,.022);routeG=new T3.Group();routeG.position.y=.04;scn.add(routeG);
 const ring=(a,b,n)=>{const g=new T3.RingGeometry(a,b,n||44);g.rotateX(-PI/2);return g};
 ringM=new T3.InstancedMesh(ring(.88,1),basic('#fff',.85),16);ringM.frustumCulled=false;ringM.setColorAt(0,tc.set('#fff'));ringM.renderOrder=3;scn.add(ringM);
 dotM=new T3.InstancedMesh(new T3.SphereGeometry(.11,10,8),new T3.MeshBasicMaterial({color:'#fff',depthTest:false,transparent:true}),16);dotM.frustumCulled=false;dotM.renderOrder=8;scn.add(dotM);
 retM=new T3.Mesh(ring(.8,.95),basic('#fff',1,{depthTest:false}));retM.renderOrder=7;scn.add(retM);landM=new T3.Mesh(ring(.82,1),basic('#fff',.8));landM.renderOrder=2;scn.add(landM);
 // ball
 const pr=[];for(let i=0;i<=18;i++){const t=i/18*PI;pr.push(new T3.Vector2(Math.pow(Math.sin(t),.82)*.17,-Math.cos(t)*.31))}
 ballM=new T3.Mesh(new T3.LatheGeometry(pr,18),new T3.MeshLambertMaterial({map:cvs(128,64,(g,w,h)=>{g.fillStyle='#8a4320';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(0,9,w,5);g.fillRect(0,h-14,w,5);for(const x of[20,84]){g.fillRect(x,19,5,26);for(let i=0;i<5;i++)g.fillRect(x-7,20+i*5.4,19,3)}})}));ballM.castShadow=true;ballM.scale.setScalar(.92);scn.add(ballM);
 // ball trail and the players' flags are ribbons rebuilt every frame
 const rib=(n,k,mat)=>{const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(new Float32Array(n*k*6),3).setUsage(T3.DynamicDrawUsage));const nn=new Float32Array(n*k*6);for(let i=1;i<nn.length;i+=3)nn[i]=1;g.setAttribute('normal',new T3.BufferAttribute(nn,3));const a=new Float32Array(n*k*2),ix=[];for(let r=0;r<n;r++)for(let i=0;i<k;i++){const b=(r*k+i)*2;a[b]=a[b+1]=i/(k-1);if(i)ix.push(b-2,b-1,b,b-1,b+1,b)}g.setAttribute('a',new T3.BufferAttribute(a,1));g.setIndex(ix);const m=new T3.Mesh(g,mat);m.frustumCulled=false;scn.add(m);return m};
 ribM=rib(RIB,6,new T3.MeshLambertMaterial({color:FLAG,side:T3.DoubleSide,emissive:'#6a4e00'}));ribM.castShadow=true;
 trailM=rib(1,22,new T3.ShaderMaterial({transparent:true,depthWrite:false,side:T3.DoubleSide,uniforms:{o:{value:0}},vertexShader:'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float o;varying float v;void main(){gl_FragColor=vec4(1.,1.,1.,v*v*.6*o);}'}));trailM.renderOrder=4;
 fxM=new T3.InstancedMesh(new T3.BoxGeometry(1,1,.3),new T3.MeshLambertMaterial(),240);fxM.frustumCulled=false;fxM.setColorAt(0,tc.set('#fff'));scn.add(fxM)}
function strip(mesh,r,pts,w){const pa=mesh.geometry.attributes.position,k=pts.length;for(let i=0;i<k;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(k-1,i+1)],p=pts[i];tv.subVectors(b,a);tw.subVectors(cam.position,p).cross(tv);const l=tw.length();if(l>1e-5)tw.multiplyScalar(w/l);else tw.set(w,0,0);const j=(r*k+i)*2;pa.setXYZ(j,p.x+tw.x,p.y+tw.y,p.z+tw.z);pa.setXYZ(j+1,p.x-tw.x,p.y-tw.y,p.z-tw.z)}pa.needsUpdate=true}

// ===== what feet do to the turf: rubber crumb, scuffs that stay all game, breath in the cold =====
const PT=[],SC=[],BR=[];let wear=false;
const spawn=p=>{if(PT.length>=240)PT.shift();PT.push(Object.assign({y:.05,vx:0,vy:0,vz:0,g:15,s:.05,rx:Math.random()*6,ry:Math.random()*6,vr:(Math.random()-.5)*20,max:p.life},p))};
const crumb=(x,z,vx,vz,n,up)=>{for(let i=0;i<n;i++)spawn({x:x+(Math.random()-.5)*.25,z:z+(Math.random()-.5)*.25,vx:vx*(.3+Math.random()*.7)+(Math.random()-.5)*1.8,vz:vz*(.3+Math.random()*.7)+(Math.random()-.5)*1.8,vy:up*(.5+Math.random()*.9),life:.25+Math.random()*.35,s:.025+Math.random()*.035,c:Math.random()<.62?'#0c0f0d':Math.random()<.6?'#4b7a50':'#a79f7a'})};
const scuff=(x,z,a,l,w,o)=>{if(SC.length<400)SC.push([x,z,a,l,w,o])};
// the last shove of a cut throws a fan of it the other way
Body.onPush=(b,x,z,d)=>{if(b.live)crumb(x,z,b.vx*.25,-d*5.5,12,3.4)};
Body.onStep=(b,x,z,sp,acc)=>{if(!b.live||sp<2.6)return;const hard=clamp((acc-9)/16,0,1),l=Math.hypot(b.vx,b.vz)||1;
 crumb(x,z,-b.vx/l*(1.2+hard*3)-b.ax*.05*hard,-b.vz/l*(1.2+hard*3)-b.az*.05*hard,1+Math.round(hard*6)+(sp>4.6?1:0),1.5+hard*2.4);
 if(hard>.25||Math.random()<.16)scuff(x,z,Math.atan2(b.vz-b.az*.1*hard,b.vx-b.ax*.1*hard),.25+hard*.8,.07+hard*.09,.12+hard*.3);
 if(window.LSND)LSND.step(b.focus?1:.42,hard,sp)};
function stampWear(clear){const c=wearTex.image,g=c.getContext('2d'),k=c.width/(FX1-FX0);if(clear)g.clearRect(0,0,c.width,c.height);if(!SC.length&&!clear)return;
 g.lineCap='round';SC.forEach(([x,z,a,l,w,o])=>{g.save();g.translate((x-FX0)*k,(z+FZ)*k);g.rotate(a);g.globalAlpha=o;g.strokeStyle='#0f1712';g.lineWidth=w*k;g.beginPath();g.moveTo(-l*k/2,0);g.lineTo(l*k/2,0);g.stroke();g.globalAlpha=o*.5;g.strokeStyle='#8b8a68';g.lineWidth=w*k*.4;g.beginPath();g.moveTo(-l*k*.6,w*k*.7);g.lineTo(-l*k*.2,w*k*.7);g.stroke();g.restore()});SC.length=0;wearTex.needsUpdate=true}
function particles(dt){FX.forEach(f=>{if(f.flag||Math.random()<.3)return;crumb(G.los+f.d,f.a-12.5,f.vx*.12,0,1,2.6)});FX.length=0;POPS.length=0;
 const o=particles.o||(particles.o=new T3.Object3D());let n=0;for(let i=PT.length-1;i>=0;i--){const p=PT[i];p.life-=dt;if(p.life<=0){PT.splice(i,1);continue}p.vy-=p.g*dt;const d=Math.exp(-.8*dt);p.vx*=d;p.vz*=d;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.03){p.y=.03;p.vy=p.vx=p.vz=0;p.vr=0}
  p.rx+=p.vr*dt;p.ry+=p.vr*.7*dt;const k=Math.min(1,p.life/(p.max*.3));o.position.set(p.x,p.y,p.z);o.rotation.set(p.rx,p.ry,0);o.scale.setScalar(p.s*k);o.updateMatrix();fxM.setMatrixAt(n,o.matrix);fxM.setColorAt(n,tc.set(p.c));n++}
 fxM.count=n;fxM.instanceMatrix.needsUpdate=true;fxM.instanceColor.needsUpdate=true;
 // breath
 act.forEach(A=>{if(!A.on)return;const b=A.b;if(b.gas>.12&&A.sp<3&&b.prone<.4){A.br=(A.br||0)+dt*(.35+b.gas*.6);if(A.br>1){A.br=0;tv.set(0,.09,.13).applyQuaternion(b.f.q[3]).add(b.f.p[3]).multiplyScalar(PH);if(BR.length<40)BR.push({x:tv.x,y:tv.y,z:tv.z,vx:Math.sin(b.h)*.9,vz:Math.cos(b.h)*.9,t:0,k:.5+b.gas*.5})}}});
 n=0;for(let i=BR.length-1;i>=0;i--){const p=BR[i];p.t+=dt;if(p.t>1.1){BR.splice(i,1);continue}const d=Math.exp(-2.4*dt);p.vx*=d;p.vz*=d;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=.25*dt;o.position.set(p.x,p.y,p.z);o.quaternion.copy(cam.quaternion);o.scale.setScalar(.22+p.t*.65);o.updateMatrix();brM.setMatrixAt(n,o.matrix);const c=.13*p.k*ss(0,.12,p.t)*(1-p.t/1.1);brM.setColorAt(n,tc.setRGB(c,c*1.05,c*1.15));n++}
 brM.count=n;brM.instanceMatrix.needsUpdate=true;brM.instanceColor.needsUpdate=true}

// ===== the sideline and the lights =====
const TOWERS=[[4,-27],[66,-27],[4,27],[66,27]];let brM,shM;
function park(){const B=[],box=(x,y,z,w,h,d,c,ry)=>B.push([x,y,z,w,h,d,c,ry||0]);
 for(const x of[12,24,46,58]){box(x,.52,-15.6,4.4,.08,.42,'#9aa1a6');box(x-1.8,.25,-15.6,.09,.5,.4,'#5c6166');box(x+1.8,.25,-15.6,.09,.5,.4,'#5c6166')} // benches
 [[9.2,'#22262c'],[14.9,'#5a2320'],[21.3,'#1f3050'],[27,'#23272b'],[43.5,'#3b3f35'],[49.4,'#5a2320'],[55.6,'#22262c'],[60.8,'#1f3050']].forEach(([x,c],i)=>{box(x,.2,-15.2-(i%3)*.35,.95,.4,.45,c,(i*1.7)%1-.5)}); // bags
 box(18,.34,-15.4,1.05,.62,.62,'#b33327');box(18,.69,-15.4,1.1,.1,.66,'#d8d6cc');box(52,.34,-15.5,1.05,.62,.62,'#27508a');box(52,.69,-15.5,1.1,.1,.66,'#d8d6cc'); // coolers
 for(let i=0;i<9;i++){const x=11+i*6.1+(i%2)*.8;box(x,.13,-14.9-(i%3)*.2,.1,.26,.1,i%2?'#cfd6da':'#e08a2c')} // bottles
 for(let x=-14;x<=84;x+=3.5){box(x,1.25,-18.2,.09,2.5,.09,'#7d848a');box(x,1.25,18.2,.09,2.5,.09,'#7d848a')}
 for(const z of[-18.2,18.2]){box(35,2.5,z,98,.07,.07,'#7d848a');box(35,.08,z,98,.05,.05,'#7d848a')}
 TOWERS.forEach(([x,z])=>{box(x,6,z*.74,.38,12,.38,'#6b7278');box(x,.3,z*.74,.9,.6,.9,'#8b8f90')});
 const o=new T3.Object3D(),m=new T3.InstancedMesh(new T3.BoxGeometry(1,1,1),new T3.MeshLambertMaterial(),B.length);B.forEach((b,i)=>{o.position.set(b[0],b[1],b[2]);o.scale.set(b[3],b[4],b[5]);o.rotation.y=b[7];o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,tc.set(b[6]))});m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scn.add(m);
 // cones every ten yards, a pair at each goal line
 const cg=new T3.LatheGeometry([[.24,0],[.24,.04],[.16,.05],[.03,.5],[0,.5]].map(q=>new T3.Vector2(q[0],q[1])),10);const cs=[];for(let x=0;x<=70;x+=10)for(const z of[-13.3,13.3])cs.push([x,z]);[[-10,-12.9],[-10,12.9],[80,-12.9],[80,12.9]].forEach(c=>cs.push(c));const cm=new T3.InstancedMesh(cg,new T3.MeshLambertMaterial({color:'#e0601c'}),cs.length);cs.forEach((c,i)=>{m4.makeTranslation(c[0],0,c[1]);cm.setMatrixAt(i,m4)});cm.castShadow=true;cm.frustumCulled=false;scn.add(cm);
 // chain-link
 const link=cvs(64,64,(g,w)=>{g.clearRect(0,0,w,w);g.strokeStyle='#a9b0b5';g.lineWidth=4;g.beginPath();g.moveTo(0,0);g.lineTo(w,w);g.moveTo(w,0);g.lineTo(0,w);g.stroke()},1);
 for(const z of[-18.2,18.2]){const t=link.clone();t.repeat.set(98/.42,2.5/.42);t.needsUpdate=true;const f=new T3.Mesh(new T3.PlaneGeometry(98,2.5),new T3.MeshLambertMaterial({map:t,transparent:true,opacity:.5,side:T3.DoubleSide,depthWrite:false}));f.position.set(35,1.25,z);scn.add(f)}
 // breath sprites, and the faint extra shadows that several light towers throw
 const soft=cvs(64,64,(g,w)=>{const q=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,'#fff');q.addColorStop(.4,'#888');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,w,w)});
 brM=new T3.InstancedMesh(new T3.PlaneGeometry(1,1),new T3.MeshBasicMaterial({map:soft,blending:T3.AdditiveBlending,transparent:true,depthWrite:false}),40);brM.frustumCulled=false;brM.setColorAt(0,tc.set('#000'));brM.renderOrder=9;scn.add(brM);
 const sh=cvs(128,64,(g,w,h)=>{g.clearRect(0,0,w,h);const im=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/w,v=(y/h-.5)*2,wd=.42+.4*Math.sin(Math.min(1,u*1.15)*PI*.8),a=Math.max(0,1-Math.pow(Math.abs(v)/wd,2))*Math.min(1,u*9)*Math.pow(1-u,.9);im.data[(y*w+x)*4+3]=a*255}g.putImageData(im,0,0)});
 const sg=new T3.PlaneGeometry(1,1);sg.translate(.5,0,0);sg.rotateX(-PI/2);shM=new T3.InstancedMesh(sg,new T3.MeshBasicMaterial({map:sh,color:'#04100a',transparent:true,opacity:.3,depthWrite:false}),60);shM.frustumCulled=false;shM.renderOrder=1;scn.add(shM)}
let nsh=0;const sq=new T3.Quaternion(),sp0=new V3(),ss0=new V3();
function floodShadow(A){for(let i=0;i<4;i++){if(i===0||nsh>=60)continue;const dx=A.x-TOWERS[i][0],dz=A.z-TOWERS[i][1],d=Math.hypot(dx,dz);if(d>62)continue;const l=clamp(d*.085,1.3,3.4)*(1-.5*A.b.prone);sq.setFromAxisAngle(UP,Math.atan2(-dz,dx));m4.compose(sp0.set(A.x-dx/d*.15,.026,A.z-dz/d*.15),sq,ss0.set(l,1,.62));shM.setMatrixAt(nsh++,m4)}}

// ===== camera: tilted from the sideline, always holding everyone who matters =====
const CALM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,FOV=24,PIT=.88;
const C={x:10,z:0,h:26,p:PIT,w:0,vx:0,vz:0,vh:0,vp:0,vw:0,sh:0,gx:10,gz:0,gh:26};let cut=true,wasPh='';
// F is the framing the camera is heading for. It stays where it is until someone who matters would be crowded out, and then it
// moves only as far as it has to. So a snap, a handoff or a juke doesn't drag the whole field around.
const F={x:0,z:0,h:26,x0:0,z0:0,ball:null};let line={L:0,lo:-6,hi:6};
const hold=(a,lo,hi)=>lo>hi?(lo+hi)/2:clamp(a,lo,hi);
// What the tilted camera really sees of the ground: WK yards across for each yard of h (times the screen shape), NB yards of h below the middle, FT above it.
const HF=FOV*PI/360,WK=Math.sin(PIT),SD=Math.sin(PIT)**2/(2*Math.tan(HF)),SR=Math.sin(PIT)*Math.cos(PIT)/(2*Math.tan(HF)),NB=SR-SD/Math.tan(PIT+HF),FT=SD/Math.tan(PIT-HF)-SR;
const NEAR=13.6,WIDE=28,LOSAT=.35; // NEAR: the near sideline (12.5) and a strip past it stay in view. WIDE: the h that shows the field from sideline to sideline. LOSAT: how far across the screen the line of scrimmage sits
const nearZ=(z,h)=>Math.max(z,NEAR-NB*h);
// pull back for a deep ball and the camera backs off with you: it always shows the spot you're aiming at and some grass past it
const aimView=L=>{if(!aim||G.phase!=='live')return null;const y=aimTarget(aim)[1];return{hi:L+Math.min(66,y+4+Math.max(0,y)*.16),out:clamp((y-14)*.14,0,4.5)}};
const lineup=(asp,min)=>{const h=Math.max(min,WIDE,36/asp),w=h*asp*WK;return{x:line.L+w*(.5-LOSAT),h}}; // room behind the quarterback, open grass on the right
const RUNH=25.5,runZ=(z,at,h)=>Math.min(nearZ(z,h),Math.max(z,at-3.6+FT*h)); // near sideline in view, unless that would cut off whoever has the ball on the far side
function goal(){const ph=G.phase,asp=W2/H2,L=G.los,fit=(h,w)=>Math.max(h,w/asp); // h, w: yards that must be visible down and across the screen
 if(ph==='title'){const off=asp>1.4?1.5:0;return{x:TT.x-Math.cos(TT.w)*off,z:TT.z+Math.sin(TT.w)*off,h:asp>1.4?17:22,p:.3,w:TT.w,r:9}}
 if(ph==='call'||ph==='final'){line={L,lo:-6,hi:6};const l=lineup(asp,26);F.x=ph==='final'?clamp(L+6,2,68):l.x;F.z=nearZ(2,l.h);F.h=l.h;return{x:F.x,z:F.z,h:F.h,p:PIT,r:2.6}}
 if(ph==='pre'||cut&&QBP&&ph!=='dead'){const zs=IDS.map(i=>P.pos[i][0]-12.5);line={L,lo:Math.min(...zs,-6),hi:Math.max(...zs,6)};const l=lineup(asp,clamp(line.hi-line.lo+8.5,23.5,29));F.x=l.x;F.h=line.h=l.h;F.z=nearZ((line.lo+line.hi)/2*.9-.6,F.h);if(ph==='pre')return{x:F.x,z:F.z,h:F.h,p:PIT,r:2.6+clamp((Math.abs(C.x-F.x)-8)*.15,0,1.2)}}
 const c=CARRIER&&carrierObj().pos,front=h=>h*asp*WK*.15,back=h=>h*asp*WK*.5-7; // how far the camera may sit ahead of the runner
 if(ph==='dead'){const s=loose?loose.spot:ballPos,lay=grab&&grab.dive&&!tdOn;F.h=fit(tdOn?15.5:lay?22:24,24);F.x=hold(F.x,s.x-2,s.x+3);F.z=clamp(hold(F.z,s.z*.86-.8,s.z*.86+.8),-9.5,9.5);if(!tdOn)F.z=runZ(F.z,s.z,F.h);else F.z=clamp(s.z*.95-1.9,-13,8);return{x:F.x,z:F.z,h:F.h,p:tdOn?.7:PIT-.04,r:1.7}}
 if(c){const h=fit(RUNH,31),x=L+c[1],z=(c[0]-12.5)*.72;F.h=h;F.x=hold(F.x,x+front(h),x+back(h));F.z=runZ(clamp(hold(F.z,z-1.6,z+1.6),-6,6),c[0]-12.5,h);return{x:F.x,z:F.z,h,p:PIT,r:2.7,rz:2}}
 if(BALL.st==='air'){if(F.ball!==BALL){F.ball=BALL;F.x0=F.x;F.z0=F.z} // slide over to where a runner would be framed, so the catch itself changes nothing
  const f=ss(0,.85,clamp((T-BALL.t0)/BALL.T,0,1)),h=Math.max(F.h-(F.h-fit(RUNH,31))*f,0),x=L+BALL.to[1],z=(BALL.to[0]-12.5)*.72;F.x=lerp(F.x0,hold(F.x0,x+front(h),x+back(h)),f);F.z=lerp(F.z0,runZ(clamp(hold(F.z0,z-1.6,z+1.6),-6,6),BALL.to[0]-12.5,h),f);return{x:F.x,z:F.z,h,p:PIT,r:2.7}}
 let lo=L+QBP.pos[1]-4,hi=L+14,zl=-6,zh=6;IDS.forEach(i=>{const p=OFF[i].pos;hi=Math.max(hi,Math.min(L+32,L+p[1]+3.5));zl=Math.min(zl,p[0]-12.5);zh=Math.max(zh,p[0]-12.5)});
 const av=aimView(L),k=asp*WK*.95,far=Math.max(44,48/asp);F.h=clamp((hi-lo)/k,Math.max(WIDE,line.h||0),far);if(av){F.h=clamp(Math.max(F.h+av.out,(av.hi-lo)/k,(av.hi-L)/.72/k),F.h,52);hi=Math.max(hi,av.hi)}
 const h=F.h,w=h*k*.5;F.x=hold(F.x,hi-w,lo+w);F.z=nearZ(hold(F.z,zh+2.5-h*NB,zl-2.5+h*NB),h);return{x:F.x,z:F.z,h,p:PIT,r:av?2.8:2.3,rh:av?2.6:0}}
// The camera chases a softened copy of the goal, so it eases into a move as well as out of it
function sd(k,vk,to,r,dt){const w=r*2,x=C[k]-to,e=1/(1+w*dt+.48*w*w*dt*dt+.235*(w*dt)**3),t=(C[vk]+w*x)*dt;C[vk]=(C[vk]-w*t)*e;C[k]=to+(x+t)*e}
function moveCam(dt){const ph0=G.phase;fill.intensity=ph0==='title'?2.5:1.4;const g=DEF.frame(goal(),W2/H2,WK);g.w=g.w||0;if(cut){Object.assign(C,{x:g.x,z:g.z,h:g.h,p:g.p,w:g.w,gx:g.x,gz:g.z,gh:g.h,vx:0,vz:0,vh:0,vp:0,vw:0});cut=false}
 else if(dt>0){const rz=g.rz||g.r;C.gx=damp(C.gx,g.x,g.r*2.6,dt);C.gz=damp(C.gz,g.z,rz*2.6,dt);C.gh=damp(C.gh,g.h,g.rh?7:4,dt);sd('x','vx',C.gx,g.r,dt);sd('z','vz',C.gz,rz,dt);sd('h','vh',C.gh,g.rh||(G.phase==='dead'?1.9:1.5),dt);sd('p','vp',g.p,1.4,dt);sd('w','vw',g.w,2,dt)}
 if(shake>0){if(!CALM&&shake>3)C.sh=Math.max(C.sh,shake*.011);shake=0}C.sh*=Math.exp(-7*dt);const s=Math.sin(time*31)*C.sh,s2=Math.cos(time*27)*C.sh; // only a pulled flag, a sack or a score, and only a nudge
 const d=C.h*Math.sin(C.p)/(2*Math.tan(FOV*PI/360)),r=Math.cos(C.p)*d;cam.position.set(C.x+Math.sin(C.w)*r+s,Math.sin(C.p)*d,C.z+Math.cos(C.w)*r+s2);cam.lookAt(C.x+s,ph0==='title'?1.35:0,C.z+s2);cam.updateMatrixWorld();
 const e=clamp(C.h*W2/H2*.56,9,34),S=sun.shadow.camera;sun.target.position.set(C.x,0,C.z);sun.position.set(C.x+SUN.x*60,SUN.y*60,C.z+SUN.z*60);if(Math.abs(S.right-e)>e*.06){S.left=-e;S.right=e;S.top=e*.8;S.bottom=-e*.8;S.updateProjectionMatrix()}}
const SUN=new V3(-.52,1,-.62).normalize();

// ===== players =====
const act=new Map();let scorer=null;const carr=()=>CARRIER||scorer; // a catch in the end zone ends the play before the game names a ball carrier
let hitT=0,ballPos=new V3(5,.3,0),ballV=new V3(),prevB=new V3(),blendFrom=new V3(),blendT=9,holdKey='',loose=null,spin=0,deadAt=0,snapAt=-9,tdOn=false,how='',thrT=9,thrTo=[0,0],pulled=null,frame=0,used=0;
function slot(k){let A=act.get(k);if(!A){const X_=k==='ref'||k[0]==='s'||k[0]==='b',D=!X_&&(k[0]==='D'||k==='R')||k[0]==='b',c=CAST[k],b=new Body(),f=b.f;f.style=c[2];f.num=c[3];f.stubble=c[4];f.stripe=k==='ref';A={k,D,b,x:G.los+(D?8:-7),z:D?(+k[1]||0)*4-8:0,vx:0,vz:0,sp:0,h:D?-PI/2:PI/2,ox:0,oz:0,o:null,gx:0,gz:0,side:1};
  const K=k==='ref'?REF:D?AWAY:HOME;f.col=Object.assign({},K,{skin:c[0],hair:c[1],beard:c[1],gear:k==='ref'?INK:D?BONE:HOME.trim,grime:'#2a2f22'},c[5]);act.set(k,A)}
 if(!DEF.on&&COLORS[k]&&k!=='Q'&&A.g!==COLORS[k]){A.g=COLORS[k];A.b.f.col=Object.assign({},A.b.f.col,{gear:MUTE[COLORS[k]]||COLORS[k]})}return A} // cap, headband or wrist tape in his letter's colour
const MUTE={'#ff8c1a':'#d9731a','#c46bf2':'#9a5bc4','#22c3b0':'#1f9c8e','#c9d1d9':'#8d969e'};
const fresh=()=>{act.forEach(A=>{A.b.f.sweat=A.b.f.dirt=A.b.gas=0});stampWear(true)}; // clean shirts at kickoff
function relay(A,k){const B=k==='R'?act.get('D4'):k==='D4'?act.get('R'):null;if(B&&A.fr!==frame-1&&B.fr===frame-1){Object.assign(A,{x:B.x,z:B.z,h:B.h,vx:B.vx,vz:B.vz,o:null})}} // the fifth defender and the rusher are one spot on the roster
function vel(A,nx,nz,dt){if(dt>0){const k=1-Math.exp(-22*dt);A.vx+=(clamp((nx-A.x)/dt,-14,14)-A.vx)*k;A.vz+=(clamp((nz-A.z)/dt,-14,14)-A.vz)*k}A.x=nx;A.z=nz;A.sp=Math.hypot(A.vx,A.vz)}
function follow(A,o,al,dt){const p=o._p||o.pos;let gx=G.los+lerp(p[1],o.pos[1],al),gz=lerp(p[0],o.pos[0],al)-12.5; // exactly where the game has him, plus an offset that fades when the lineup changes
 if(A.o!==o){A.o=o;A.ox=A.x-gx;A.oz=A.z-gz}else{const jx=gx-A.gx,jz=gz-A.gz;if(A.jump){A.jump=0;A.ox-=jx-A.vx*dt;A.oz-=jz-A.vz*dt}else if(Math.hypot(jx,jz)>.7){A.ox-=jx;A.oz-=jz}}A.gx=gx;A.gz=gz;
 const od=Math.hypot(A.ox,A.oz);if(od>0){const s=Math.min(od,(G.phase==='pre'?Math.min(9.5,1+od*3.6):A.soft>0?Math.max(1.6,od*5):Math.max(9,od*9))*dt);if(A.soft>0)A.soft-=dt;A.ox-=A.ox/od*s;A.oz-=A.oz/od*s}vel(A,gx+A.ox,gz+A.oz,dt)}
function walk(A,x,z,dt,sp){const dx=x-A.x,dz=z-A.z,d=Math.hypot(dx,dz),v=Math.min(sp||6,d*3)*(1-A.b.prone);A.fx=damp(A.fx||0,d>.02?dx/d*v:0,7,dt);A.fz=damp(A.fz||0,d>.02?dz/d*v:0,7,dt);A.o=null;vel(A,A.x+A.fx*dt,A.z+A.fz*dt,dt)}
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
 grab.ex=grab.x-grab.ux*1.42-A.x;grab.ez=grab.z-grab.uz*1.42-A.z;const e=Math.hypot(grab.ex,grab.ez);if(e>1.5){grab.ex*=1.5/e;grab.ez*=1.5/e}grab.v=clamp(Math.hypot(A.vx,A.vz),3,8)*.6}
function layout(A,c,dt){ // laid out: in the air, hands first, then sliding, then onto his side with the ball held up off the grass
 const g=grab,w=g.t;let nx=A.x,nz=A.z;
 if(g.s<0){const go=Math.max(0,Math.min(3.5,Math.hypot(g.x-g.ox,g.z-g.oz)-1.42)),u=clamp(g.t/Math.max(.05,g.left),0,1);nx=g.ox+g.ux*go*u;nz=g.oz+g.uz*go*u}
 else if(dt>0){const k=1-Math.exp(-13*dt),e=g.v*Math.exp(-5.5*g.s)*dt;nx+=g.ex*k+g.ux*e;nz+=g.ez*k+g.uz*e;g.ex*=1-k;g.ez*=1-k}
 A.o=null;vel(A,nx,nz,dt);const s=Math.max(0,g.s),up=g.s>1.3;c.pose='stand';c.keep=0;c.turn=20;
 if(up){c.prone=0;c.hands=g.got?'carry':null;return Math.atan2(g.ux,g.uz)}
 c.prone=1;c.pr=ss(0,.3,w);c.air=.36*Math.sin(PI*clamp(w/.46,0,1));c.down=0;
 const tuck=ss(.1,.42,s),turn=g.got?ss(.34,.8,s):0;c.roll=g.got&&s>.34?A.b.side*1.75:0;
 if(g.got||s<.16){c.hands='hug';c.at=(g.at||(g.at=new V3())).set(0,lerp(lerp(.66,.36,tuck),.03,turn),lerp(lerp(.1,.17,tuck),.25,turn))}
 if(g.got)c.look=null;return Math.atan2(g.ux,g.uz)}
let jk0=0,st0=0;
function meet(A,c,h,dt){ // on his feet: chest to the ball if he can, over the shoulder if he's running away from it
 const g=grab,s=g.s,rel=wrap(Math.atan2(g.fx,g.fz)-h),far=g.gap?clamp((g.gap-.45)*.3,0,.14):0,deep=Math.abs(rel)>2,sd=rel>0?1:-1,a=deep?sd*.5:clamp(rel,-1.15,1.15);
 c.aim=h+a*(deep?.6:.75);
 if(s<0||s<.09){const p=A.b.f.p[2],ang=h+a,r=(deep?.46:.43)+far;c.hands='meet';c.pt=(g.pt||(g.pt=new V3())).set(p.x+A.vx*dt/PH+Math.sin(ang)*r,p.y+(g.ball&&g.ball.bullet?.08:.2),p.z+A.vz*dt/PH+Math.cos(ang)*r);g.deep=deep;FLIGHT.reach(c.pt,p,PH,s)}
 else if(g.got){c.hands='hug';c.at=(g.at||(g.at=new V3())).set(0,lerp(.1,-.04,ss(.09,.3,s)),lerp(.34,.23,ss(.09,.3,s)))}}
function coast(A,o,dt){if(!A.dead){A.dead=1;const s=Math.min(1,8/(len(o.vel)||1));A.fx=(o.vel[1]||0)*s;A.fz=(o.vel[0]||0)*s}const k=Math.exp(-2.3*dt);A.fx*=k;A.fz*=k;vel(A,A.x+A.fx*dt,A.z+A.fz*dt,dt)}
// the rules let bodies overlap a little. On screen, whoever doesn't have the ball gives way by up to half a yard
function put(A,h,c,dt,fixed){let px=0,pz=0;const over=G.phase==='dead',near=over?1.15:.95,cap=over?1.5:.42;if(!fixed&&!c.prone)act.forEach(B=>{if(B===A||B.fr<frame-1)return;const dx=A.x-B.x,dz=A.z-B.z,d=Math.hypot(dx,dz);const R0=B.b.prone>.5&&over?1.7:near;if(d<R0&&d>.01){const k=(R0-d)*(over?1:.55)/d;px+=dx*k;pz+=dz*k}});const m=Math.hypot(px,pz);if(m>cap){px*=cap/m;pz*=cap/m}A.px=damp(A.px||0,px,7,dt);A.pz=damp(A.pz||0,pz,7,dt);
 A.fr=frame;A.h=h;A.b.step(A.x+A.px,A.z+A.pz,h,c,dt);A.on=1;FIGURE.add(A.b.f);floodShadow(A);used++;const f=A.b.f;f.sweat=Math.min(1,f.sweat+dt*A.b.gas*.035);if(c.prone&&G.phase!=='title')f.dirt=Math.min(1,f.dirt+dt*.5)}
const M=(x,y,z,o)=>(o||new V3()).set(x/PH,y/PH,z/PH),body=k=>slot(k).b,look=new V3();
const TT={x:12,z:0,w:0,t:0};
function title(dt){ // one catch, four people chasing it, in slow motion
 dt*=.36;TT.t+=dt;const T0=7.2,u=TT.t%T0,x=8+u*7.4;if(u<TT.u){cut=true;act.forEach(A=>A.b.fresh=1)}TT.u=u;const wob=Math.sin(u*1.1)*1.1;
 const S=[['X',0,0,0],['D3',-1.5,-1.75,.3],['D0',-2.5,.35,.25],['Y',-6.2,-4,0],['R',-4.6,-1.4,.1]];TT.x=x-.7;TT.z=wob*.8;TT.w=.82+Math.sin(TT.t*.32)*.18;
 S.forEach(([k,dx,dz,gain],i)=>{const A=slot(k),nx=x+dx+gain*Math.sin(u*.9+i),nz=wob*(1-i*.08)+dz+Math.sin(u*1.7+i*2)*.12;if(Math.abs(nx-A.x)>4){A.x=nx;A.z=nz;A.vx=7.4;A.vz=0}A.o=null;A.dead=0;vel(A,nx,nz,dt);const c={hands:k==='X'?'carry':null};if(k==='X'){A.b.side=-1}else if(A.D&&i<3){const X=slot('X');c.reach=M(X.x-.1,1.3,X.z);c.reachSide=dz>0?1:-1;c.bend=.12;c.look=M(X.x,1.5,X.z)}put(A,Math.atan2(A.vx,A.vz),c,dt,1)})}
function sideline(dt){ // the ref follows the ball, everyone else waits for their turn
 const ph=G.phase,L=G.los,bx=['live','air','run','dead'].includes(ph)?ballPos.x:L+1.5,A=slot('ref');if(Math.abs(A.x-bx)>26){A.x=bx;A.z=-13.7}if(A.z<-15||A.z>-13)A.z=-13.7;walk(A,clamp(bx,-9,79),-13.7,dt,6.4);const st=A.sp>1.2;put(A,st?Math.atan2(A.vx,A.vz):Math.atan2(ballPos.x-A.x,ballPos.z-A.z),{pose:tdOn&&time-deadAt>.15?'td':ph==='pre'||ph==='live'?'ref':'stand',look:M(ballPos.x,1,ballPos.z,V)},dt,1);
 if(q>1||!QBV.on&&C.z-FT*C.h>-12.4)return;const c=L<35?18:52;[['s0',-3.4,-.35,'fold'],['s1',-1.7,.1,'stand'],['s2',1.2,-.2,'hips'],['b0',4.6,0,'hips'],['b1',6.1,.2,'fold']].forEach(([k,dx,dz,pose])=>{const S=slot(k);S.x=c+dx;S.z=-14.6+dz;S.vx=S.vz=S.sp=0;S.o=null;const up=ph==='dead'&&(k[0]==='s'?tdOn:/int|sack|safety/.test(how));put(S,Math.atan2(ballPos.x-S.x,ballPos.z-S.z),{pose:up?'party':pose,look:M(ballPos.x,1,ballPos.z,V)},dt,1)})}
const V=new V3();
function players(al,dt){
 const ph=G.phase,L=G.los,eng=P&&QBP&&['pre','live','air','run','dead'].includes(ph);used=0;nsh=0;frame++;FIGURE.begin();act.forEach(A=>A.on=0);let nr=0;
 const ring=(A,c,s,pulse)=>{if(nr>=16)return;const q=s*(pulse?1+Math.sin(time*10)*.09:1)*QBV.ring(A,cam);m4.makeScale(q,1,q);m4.setPosition(A.x,.035,A.z+(A.b.lagO||0)*PH);ringM.setMatrixAt(nr,m4);ringM.setColorAt(nr,tc.set(c));nr++};
 watchBall(dt);if(ph==='title')title(dt);
 else if(!eng){ // between plays: they jog back and catch their breath
  const hx=clamp(L-6,-7,66),w=G.home-G.away;['Q','X','Y','Z','C'].forEach((k,i)=>{const A=slot(k),a=i/5*2*PI+.5;A.dead=0;if(Math.hypot(A.x-hx,A.z)>22){A.x=hx-4;A.z=Math.sin(a)*3}walk(A,hx+Math.cos(a)*1.12,Math.sin(a)*1.12,dt,6.4);const inn=Math.atan2(hx-A.x,-A.z);put(A,A.sp>1?Math.atan2(A.vx,A.vz):inn,{pose:ph==='final'?w>0?'party':w<0?'sad':'hips':A.sp>.7?'stand':'huddle'},dt)});
  for(let i=0;i<5;i++){const k='D'+i,A=slot(k);relay(A,k);A.dead=0;const x=clamp(L+6,4,78)+Math.sin(i*2.1)*1.3,z=-8+i*4;if(Math.hypot(A.x-x,A.z-z)>22){A.x=x+4;A.z=z}walk(A,x,z,dt,6);put(A,A.sp>1?Math.atan2(A.vx,A.vz):-PI/2,{pose:ph==='final'&&w<0?'party':A.b.gas>.22&&i%2===0?'gassed':['hips','breathe','stand'][i%3]},dt)}}
 else{
  const dead=ph==='dead',t=time-deadAt,bad=dead&&/int|sack|safety/.test(how),qA=slot('Q'),cA=carr()?slot(carr()):null,bl=M(ballPos.x,ballPos.y,ballPos.z,look);
  const near=A=>{let b=null,m=1e9;act.forEach(B=>{if(!B.D||!B.on2)return;const d=Math.hypot(B.x-A.x,B.z-A.z);if(d<m){m=d;b=B}});return[b,m]};
  ['Q'].concat(IDS).forEach(id=>{const o=id==='Q'?QBP:OFF[id],A=slot(id),isC=carr()===id,mine=grab&&grab.k===id,lay=mine&&grab.dive&&(!dead||grab.s>=0)&&!(tdOn&&grab.s>1.3);let h=PI/2,c={look:bl};
   if(!lay&&tdOn&&!isC&&t>.25){const k=IDS.indexOf(id)+1,T0=cA||A;A.dead=0;if(T0!==A){walk(A,T0.x+Math.cos(k*1.3+2)*1.15,T0.z+Math.sin(k*1.3+2)*1.15,dt,7.5)}else coast(A,o,dt)}
   else if(lay)A.dead=0;else if(dead&&(A.o===o||A.dead))coast(A,o,dt);else{A.dead=0;follow(A,o,al,dt)}
   const dir=Math.atan2(A.vx,A.vz),down=o.state==='down'&&!lay;
   if(id==='Q'){c.pose='gun';
    if(ph==='pre'){c.look=null;h=A.sp>1?dir:PI/2}
    else if(BALL.st==='qb'&&ph==='live'){c.hands='chest';c.keep=1;c.look=null;h=PI/2;if(A.sp>3&&A.vx>-1.5)h=PI/2+wrap(dir-PI/2)*.6;if(time-snapAt<.22)c.hands=null;
     if(aim){const to=aimTarget(aim),a=Math.atan2(L+to[1]-A.x,to[0]-12.5-A.z);c.look=M(L+to[1],1,to[0]-12.5);if(to[1]<o.pos[1]-1)h=PI/2;else{h=a-.35;c.aim=a-1.3;c.hands='cock'}}
     else{const r=P.runners.find(i=>canHand(i)&&dist(OFF[i].pos,o.pos)<2.4);if(r){const R=slot(r);c.hands='give';c.gs=-1;c.ball=M(R.x,1.45,R.z);c.look=c.ball}else{const q=P.prog[Math.floor(T/1.1)%Math.max(1,P.prog.length)];if(q)c.look=M(slot(q).x,1.9,slot(q).z)}}}
    else if(!isC&&thrT<.5){const a=Math.atan2(L+thrTo[1]-A.x,thrTo[0]-12.5-A.z);h=a-.1;c.aim=a+.4;c.hands='throw';c.t=thrT}
    else if(isC)h=dir;else{c.pose='stand';h=A.sp>1.4?dir:Math.atan2(ballPos.x-A.x,ballPos.z-A.z)}}
   else{c.pose='ready';
    if(ph==='pre'){c.look=null;if(id==='C'){c.pose=A.sp<.8?'center':'ready';if(A.sp<.5){c.reach=M(A.x+BALLX,.35,A.z);c.reachSide=-1}}h=A.sp>1.2&&Math.hypot(A.ox,A.oz)>.4?dir:PI/2}
    else{if(id==='C'&&time-snapAt<.16){c.pose='center'}else c.pose='breathe';h=A.sp>.9?dir:BALL.st==='held'||dead?A.h:Math.atan2(qA.x-A.x,qA.z-A.z);if(!isC&&A.sp>3&&BALL.st==='qb'&&T<1.1)c.look=null;
     if(!isC&&BALL.st==='held'&&!dead&&A.sp<2){c.pose='dready'}
     if(ph==='live'&&BALL.st==='qb'&&canHand(id)&&dist(o.pos,QBP.pos)<3){c.hands='pocket';A.side=A.z<qA.z?-1:1;A.b.side=A.side}
}}
   if(mine&&!lay&&!grab.dive&&grab.s<.32){if(A.sp<2.2)h=Math.atan2(grab.fx,grab.fz);if(grab.s<0||!dead||grab.got||grab.s<.25)meet(A,c,h,dt)}
   if(isC&&(BALL.st==='held'||dead)&&!(tdOn&&t>.3)){if(!A.carrying){A.carrying=1;const[n]=near(A);if(!lay)A.b.side=n?((n.x-A.x)*Math.cos(dir)-(n.z-A.z)*Math.sin(dir)>0?-1:1):A.z>0?-1:1}if(!(mine&&grab.s>=0&&(lay||grab.s<.3))){c.hands='carry';c.look=null}if(ph==='run'){if(juke>jk0+.02)FEET.start(A,'jab',jukeDir);else if(stutter>st0+.02)FEET.start(A,'patter',A.b.side);FEET.tick(A,c,dt);c.burst=burst>0}jk0=juke;st0=stutter}else A.carrying=0;
   if(down){c.prone=1;c.down=t>.12?1:0;h=A.h;if(dead&&t>.75){c.prone=0}}
   if(dead&&!down){if(tdOn){if(isC){c.pose='party';if(A.sp<1.2)h=A.h}else{if(A.sp<1.3){c.pose='party';if(cA)h=Math.atan2(cA.x-A.x,cA.z-A.z)}}}else if(bad&&!isC)c.pose=A.sp<1?'sad':null;else if(A.sp<.8)c.pose=isC?A.b.gas>.2?'breathe':'stand':A.b.gas>.32&&IDS.indexOf(id)%2?'gassed':'hips'}
   if(lay)h=layout(A,c,dt);
   put(A,h,c,dt,isC||id==='Q');A.b.flags.forEach(F=>{if(!o.flagless)F.gone=0});
   if(!dead){if(ph==='run'){if(isC)ring(A,DEF.on?'#ff5a3c':'#ffffff',.78)}else if(DEF.on);else if(id!=='Q'){const hf=ph==='live'&&BALL.st==='qb'&&canHand(id);ring(A,hf?FLAG:o.esc?'#ffffff':COLORS[id],hf?.95:.76,hf)}else if(ph==='live'&&BALL.st==='qb'&&(aim?aim.bullet:nextBullet))ring(A,'#ff7a3d',.82)}});
  const D=DEFS.map((d,i)=>['D'+i,d]);if(RUSH.active)D.push(['R',RUSH]);act.forEach(A=>{if(A.D)A.on2=0});
  D.forEach(([k,o])=>{const A=slot(k);A.on2=1;relay(A,k);const lunging=o.state==='lunge';
   if(dead&&A.o===o&&!(lunging&&t<.12))coast(A,o,dt);else{A.dead=0;follow(A,o,al,dt)}
   const dir=Math.atan2(A.vx,A.vz),toQ=Math.atan2(qA.x-A.x,qA.z-A.z);let h=toQ;const c={pose:'dready',look:bl};
   if(ph==='pre'&&A.sp>1.2&&Math.hypot(A.ox,A.oz)>.4)h=dir;
   else if(CARRIER||BALL.st==='air'&&o.breakAt!=null&&T>=o.breakAt||k==='R'&&ph!=='pre'){if(A.sp>1.1)h=dir;else if(cA)h=Math.atan2(cA.x-A.x,cA.z-A.z)}
   else if(o.turned&&A.sp>1.8||A.sp>3&&A.vx<.5)h=dir;
   const tg=cA||(BALL.st==='qb'?qA:null);
   if(lunging||o.state==='down'){c.prone=1;h=lunging&&o.lv?Math.atan2(o.lv[1],o.lv[0]):A.h;if(lunging){c.air=.38*Math.sin(PI*clamp(1-o.t/.24,0,1));c.snappy=1}else c.down=1}
   else if(tg&&!dead){const dx=tg.x-A.x,dz=tg.z-A.z,d=Math.hypot(dx,dz);if(d<2&&d>.1){const side=dx*Math.cos(A.h)-dz*Math.sin(A.h)>0?1:-1;c.reach=M(tg.x,1.28,tg.z);c.reachSide=side;c.bend=.25}}
   if(BALL.st==='air'&&!dead&&dist(o.pos,BALL.to)<1.7&&BALL.t0+BALL.T-T<.3){c.hands='catch';c.ball=bl}
   if(grab&&grab.k===k&&grab.got&&grab.s<.4)meet(A,c,h,dt);
   if(dead){if(A.sp<.8)h=A.h;c.pose=A.sp<1?'hips':null;if(o.hasFlag){c.prone=lunging&&t<.4?1:0;c.down=c.prone;if(t>.35)c.pose='flagup'}else if(o.state==='down'||lunging)c.prone=t<.6?1:0;else if(o.hasBall){if(!(grab&&grab.k===k&&grab.s<.4))c.hands='carry';c.pose='stand'}else if(tdOn)c.pose=A.sp<1?'sad':null;else if(bad&&t>.3)c.pose=A.sp<1?'party':null}
   put(A,h,c,dt);if(DEF.on){if(o===DEF.me&&!dead)ring(A,'#f5c518',.92)}else if(k==='R'&&!dead&&(ph==='pre'||BALL.st==='qb'))ring(A,'#ff3b30',.84);
   if(o.hasFlag&&!pulled&&dead){const v=(cA||qA).b,F0=v.flags.slice().sort((a,b)=>a.p[0].distanceTo(A.b.f.p[0])-b.p[0].distanceTo(A.b.f.p[0]))[0];pulled={F:{s:1,init:1,p:F0.p.map(p=>p.clone()),o:F0.o.map(p=>p.clone())},A,t:0,from:F0.p[0].clone()};F0.gone=1}})}
 if(ph!=='dead'&&ph!=='call')pulled=null;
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
 const D=BALL.T,vx=(BALL.to[1]-BALL.from[1])/D,vz=(BALL.to[0]-BALL.from[0])/D,hit=grab&&(!grab.dive||grab.gap===undefined||grab.gap<2.2)||DEFS.some(d=>near2(d.pos,BALL.to)<1.1),r=()=>Math.random()-.5;
 loose=hit?new V3(vx*.24+r()*2,grab&&grab.dive?1.2:1.5,vz*.24+r()*2):new V3(vx*.92,(-.7-.75*BALL.apex)/D,vz*.92);loose.spot={x:G.los+BALL.to[1],z:BALL.to[0]-12.5};loose.w=new V3(r()*16,r()*4,r()*16);loose.w.addScaledVector(tk.set(vz,0,-vx).normalize(),hit?5:9);loose.n=0}
function tumble(dt){for(let n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;n>0;n--){loose.y-=12.5*h;ballPos.addScaledVector(loose,h);
  if(Math.abs(ballPos.z)>17.8&&ballPos.y<2.5){ballPos.z=17.8*Math.sign(ballPos.z);loose.z*=-.3;loose.x*=.6}
  tk.set(0,1,0).applyQuaternion(ballM.quaternion);const low=BR0+.11*Math.abs(tk.y); // it sits lower on its side than on its nose
  if(ballPos.y<low){const v=-loose.y;ballPos.y=low;
   if(v>1.1){const k=.4+Math.random()*.22,j=v*.28;loose.y=v*k;loose.x=loose.x*.62+(Math.random()-.5)*j;loose.z=loose.z*.62+(Math.random()-.5)*j;loose.w.set(loose.z*4+(Math.random()-.5)*v*2.4,(Math.random()-.5)*v*1.5,-loose.x*4+(Math.random()-.5)*v*2.4);crumb(ballPos.x,ballPos.z,loose.x*.4,loose.z*.4,Math.min(9,2+Math.round(v)),1+v*.16);if(!loose.n++&&window.LSND)LSND.hit(.3)}
   else{loose.y=0;const d=Math.exp(-3.2*h);loose.x*=d;loose.z*=d;tj.copy(tk).setY(0);if(tj.lengthSq()<1e-3)tj.set(1,0,0);tj.normalize();tq.setFromUnitVectors(tk,tj);sq.identity().slerp(tq,1-Math.exp(-9*h));ballM.quaternion.premultiply(sq);const sp=(loose.x*-tj.z+loose.z*tj.x)/BR0;loose.w.copy(tj).multiplyScalar(-sp*.6)}}
  const w=loose.w.length();if(w>.01)ballM.quaternion.premultiply(sq.setFromAxisAngle(tk.copy(loose.w).divideScalar(w),w*h)).normalize()}}
function ball(al,dt){const ph=G.phase,eng=P&&QBP&&['pre','live','air','run','dead'].includes(ph);prevB.copy(ballPos);landM.visible=false;let vis=true,ax=null,key='';
 const held=(A,mode)=>{const f=A.b.f;if(mode==='carry'&&grab&&grab.k===A.k&&grab.s>=0&&grab.s<(grab.dive?1.3:.3))mode='both';if(mode==='chest'||mode==='both'){f.palm(1,tv);f.palm(-1,tw);tv.add(tw).multiplyScalar(.5)}else if(mode==='carry'){const s=A.b.side,i=s>0?5:8;f.palm(s,tv);tw.set(s*.05,-.14,.085).applyQuaternion(f.q[i]).add(f.p[i]);tv.lerp(tw,.6);ax=tw.set(0,1,0).applyQuaternion(f.q[i]).clone()}else f.palm(-1,tv);tv.multiplyScalar(PH);key=A.k+(mode==='carry'?'c':mode==='both'?'b':'');if(!ax)ax=mode==='cock'?new V3(Math.sin(A.b.h),.25,Math.cos(A.b.h)).normalize():new V3(Math.cos(A.b.h),.5,-Math.sin(A.b.h)).normalize()};
 if(loose){tumble(dt);tv.copy(ballPos);key='l'}
 else if(!eng){if(ph==='title')held(slot('X'),'carry');else vis=false}
 else if(ph==='pre'){const A=slot('C');tv.set(A.x+BALLX,.15,A.z);ax=new V3(1,0,0);key='g'}
 else if(BALL.st==='air'&&!(ph==='dead'&&(scorer||how==='int'))){const now=Math.max(0,T-DT+al*DT),f=clamp((now-BALL.t0)/BALL.T,0,1);let hand=null;if(grab&&grab.ball===BALL&&ph==='air'){const b=slot(grab.k).b.f;b.palm(1,sp0);b.palm(-1,ss0);sp0.add(ss0).multiplyScalar(.5*PH);hand=sp0}tv.copy(FLIGHT.step(BALL,now,ballPos,1.85,hand));ax=FLIGHT.dir();key='a';landM.visible=ph==='air';landM.position.set(G.los+BALL.to[1],.045,BALL.to[0]-12.5);const q=.55+(1-f)*1.4;landM.scale.set(q,1,q);landM.material.opacity=.2+.6*f}
 else{const dB=ph==='dead'&&DEFS.findIndex(d=>d.hasBall),I=dB>=0&&dB!==false?slot('D'+dB):null;if(I)held(I,'carry');else if(BALL.st==='held'||scorer)held(slot(BALL.holder||scorer),'carry');else held(slot('Q'),aim?'cock':'chest')}
 if(!vis){ballM.visible=trailM.visible=false;holdKey='';return}
 if(key!==holdKey){if(holdKey&&key!=='a'&&key!=='l'&&key!=='g'){blendFrom.copy(ballPos);blendT=0}else blendT=9;holdKey=key}
 blendT+=dt;const bd=holdKey[0]==='Q'&&time-snapAt<.3?.24:.13;if(blendT<bd){const f=ss(0,1,blendT/bd);tv.lerpVectors(blendFrom,tv.clone(),f);if(bd>.2)tv.y+=Math.sin(f*PI)*.35}
 ballPos.copy(tv);ballM.visible=true;ballM.position.copy(ballPos);
 if(loose);else if(ax&&key==='a'){spin+=dt*24;ballM.quaternion.setFromUnitVectors(UP,ax).multiply(tq.setFromAxisAngle(UP,spin))}else if(ax){tq.setFromUnitVectors(UP,ax);ballM.quaternion.slerp(tq,1-Math.exp(-(key.slice(-1)==='b'?11:25)*dt))}else{ballV.subVectors(ballPos,prevB);if(ballV.lengthSq()>1e-6)ballM.quaternion.setFromUnitVectors(UP,ballV.normalize());spin+=dt*24;ballM.quaternion.multiply(tq.setFromAxisAngle(UP,spin))}
 const fly=key==='a'&&ph==='air',tr=FLIGHT.trail(fly,dt);trailM.visible=!!tr;if(tr){strip(trailM,0,tr,.085);trailM.material.uniforms.o.value=damp(trailM.material.uniforms.o.value,fly?1:0,10,dt)}else trailM.material.uniforms.o.value=0}
function aiming(){const on=!!(aim&&G.phase==='live'&&BALL.st==='qb');dotM.visible=retM.visible=on;if(!on)return;const to=aimTarget(aim),f0=QBP.pos,ar=ballArc(f0,to,aim.bullet),back=to[1]<f0[1]-1,c=back?(G.rushOn?'#ffffff':'#ff7a64'):aim.bullet?'#ff7a3d':'#ffffff';dotM.visible=!back;
 for(let i=0;i<16;i++){const f=(i+time*1.8%1)/16,s=.55+.6*f;m4.makeScale(s,s,s);m4.setPosition(G.los+lerp(f0[1],to[1],f),lerp(2.4,.8,f)+ar.apex/8*1.5*4*f*(1-f),lerp(f0[0],to[0],f)-12.5);dotM.setMatrixAt(i,m4)}dotM.instanceMatrix.needsUpdate=true;dotM.material.color.set(c);retM.material.color.set(c);retM.position.set(G.los+to[1],.06,to[0]-12.5);const q=1+Math.sin(time*9)*.05;retM.scale.set(q,1,q)}

// ===== the letters over the receivers =====
const proj=(x,y,z)=>{tv.set(x,y,z).project(cam);return[(tv.x+1)/2*W2,(1-tv.y)/2*H2]};let tagA=0;
function overlay(dt){lx.setTransform(DPR,0,0,DPR,0,0);lx.clearRect(0,0,W2,H2);if(DEF.on){tagA=0;return DEF.mark(lx,proj,W2,H2,time,'#f5c518')}const ph=G.phase,on=P&&QBP&&(ph==='pre'||ph==='live'&&BALL.st==='qb');tagA=damp(tagA,on?1:0,on?9:14,dt);if(!P||!QBP||tagA<.02||!['pre','live','air','run'].includes(ph))return;
 const r0=clamp(H2/40,9.5,16);IDS.forEach(id=>{const A=slot(id);let x,y,r=r0;if(QBV.on){const t=QBV.tag(proj,A,cam,W2,H2,r0);x=t[0];y=t[1];r=t[2]}else{const[x0,y0]=proj(A.x-.95,1,A.z);y=y0;x=x0-r*.75}lx.globalAlpha=tagA;lx.fillStyle='#0d1013';lx.fillRect(x-r*.82,y-r,r*1.64,r*2);lx.fillStyle=COLORS[id];lx.fillRect(x-r*.82,y+r*.78,r*1.64,r*.24);lx.font=`800 ${r*1.75}px "Barlow Condensed","Arial Narrow",sans-serif`;lx.textAlign='center';lx.textBaseline='middle';lx.fillText(DL(id),x,y-r*.02)});lx.globalAlpha=1}

// ===== frame =====
let perfN=0,perfT=0,q=0,qPrev=0,qHold=false;const QS=[1,.75,.58];
function sizeGL(){const lim=Math.sqrt(3.8e6/(W2*H2));ren.setPixelRatio(Math.min(DPR,2,Math.max(1,lim))*QS[q]);ren.setSize(W2,H2,false)}
function setQ(n){q=n;const m=q>1?1024:2048;if(sun.shadow.mapSize.x!==m){sun.shadow.mapSize.set(m,m);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}sizeGL()}
// slow frames: draw fewer pixels. If that doesn't help, the screen itself is capped, so go back to full sharpness
function perf(dt){if(qHold||document.hidden||dt>.09)return;perfN++;perfT+=dt;if(perfN<90)return;const a=perfT/perfN;perfN=perfT=0;if(qPrev&&a>qPrev*.93){qHold=true;setQ(q-1);return}if(a>.0235&&q<QS.length-1){qPrev=a;setQ(q+1)}else qPrev=0}
const ray=new T3.Raycaster(),plane=new T3.Plane(new V3(0,1,0),-.75);
window.SCENE={
 init(){ren=new T3.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});ren.shadowMap.enabled=true;ren.shadowMap.type=T3.PCFSoftShadowMap;lay=$('#lay');lx=lay.getContext('2d');scn=new T3.Scene();cam=new T3.PerspectiveCamera(FOV,1,2,260);
  sun=new T3.DirectionalLight('#eef4ff',3.1);sun.castShadow=true;fill=new T3.HemisphereLight('#b4c2da','#4a5142',1.4);sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{near:20,far:100});sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;sun.shadow.radius=2.5;scn.add(sun,sun.target,fill);
  scn.background=new T3.Color('#070b0c');grass();FIGURE.build(scn);marks();park();NIGHT.build(scn);ready=true;cv.addEventListener('webglcontextlost',e=>e.preventDefault())},
 fontsReady(){paintField();NIGHT.paint();FIGURE.numbers()},
 resize(){if(!ready)return;const s=$('#stage');W2=Math.max(1,s.clientWidth);H2=Math.max(1,s.clientHeight);DPR=Math.min(2.5,devicePixelRatio||1);lay.width=Math.round(W2*DPR);lay.height=Math.round(H2*DPR);cam.aspect=W2/H2;cam.updateProjectionMatrix();cut=true;q=0;qPrev=0;qHold=false;perfN=perfT=0;setQ(0)},
 before(){IDS.forEach(i=>{const o=OFF[i];if(o)o._p=o.pos.slice()});if(QBP)QBP._p=QBP.pos.slice();DEFS.forEach(d=>d._p=d.pos.slice());if(RUSH)RUSH._p=RUSH.pos.slice()},
 pickGround(nx,ny){ray.setFromCamera(new T3.Vector2(nx*H2/W2*2-1,1-ny*2),cam);const h=ray.ray.intersectPlane(plane,tv)||tv;return[h.z+12.5,h.x-G.los]}, // measured at waist height, because people tap bodies
 render(rdt,gdt,al){if(!ready)return;const ph=G.phase;
  if(ph==='dead'&&wasPh!=='dead'){deadAt=time;const p=pending;how=p?p.type:'';loose=null;pulled=null;if(flash>0){tdOn=true;flash=0;shake=5;if(!CARRIER)scorer=IDS.slice().sort((a,b)=>dist(OFF[a].pos,BALL.to)-dist(OFF[b].pos,BALL.to))[0];const c=OFF[carr()]?OFF[carr()].pos:QBP.pos;crumb(G.los+c[1],c[0]-12.5,5,0,22,4)}
   if(wasPh==='air'||wasPh==='live'&&how==='inc'){landed();if(how==='inc'){drop();FX.length=0}}else grab=null;if(p&&/gain|sack|safety/.test(how)&&!(grab&&grab.dive))hitT=.07;if(window.LSND&&act.get(carr()||'Q'))LSND.breath(.5+act.get(carr()||'Q').b.gas,.7);if(p)try{if(IS_TOUCH&&navigator.vibrate)navigator.vibrate(p.type==='gain'?18:[25,40,25])}catch(e){}}
  if(ph==='run'&&wasPh==='air')landed();
  if(ph!=='dead'){if(ph!=='call')loose=null;tdOn=false;scorer=null;how=''}
  if(ph==='live'&&wasPh==='pre')snapAt=time;if(ph==='air'&&wasPh==='live'){thrT=0;thrTo=BALL.to} // a quick catch replaces BALL while he is still following through
  if(ph!==wasPh&&(ph==='title'||wasPh==='title')){cut=true;fresh();act.forEach(A=>{if(wasPh==='title'){A.x=-999;A.b.fresh=1}})}if(ph==='call'&&wasPh==='final')fresh();if(ph==='call'&&wasPh!=='call')stampWear();const lv=ph==='live'||ph==='air'||ph==='run'||ph==='dead';act.forEach(A=>{A.b.live=lv;A.b.focus=A.k===(carr()||'Q')});if((ph==='call'||ph==='pre')&&wasPh!==ph&&Math.abs(C.x-G.los-8)>(ph==='call'?22:12))cut=true;wasPh=ph;
  if(hitT>0)hitT-=rdt;const slow=ph==='dead'&&hitT>0?.3:1,dt=Math.min(.05,(['live','air','run','dead'].includes(ph)?gdt:rdt)*slow);time+=dt;thrT+=dt;
  if(P!==routeP)buildRoutes();const pre=ph==='pre';routeG.visible=!DEF.on&&(pre||ph==='live'&&time-snapAt<.35);routeG.position.x=G.los;RT.forEach(m=>{m.material.uniforms.r.value=(time-routeAt)*34;m.material.uniforms.o.value=pre?.95:clamp(1-(time-snapAt)/.35,0,1)});
  const play=['pre','live','air','run','dead'].includes(ph);losM.visible=play;ltgM.visible=(play||ph==='call')&&G.line===35&&G.mode!=='pat'&&!G.practice;losM.position.x=G.los;ltgM.position.x=35;
  players(al,dt);ball(al,dt);aiming();particles(dt);const qcut=cut;moveCam(rdt);QBV.frame({cam,sun,SUN,dt:rdt,cut:qcut,W:W2,H:H2,fov:FOV,near:2,td:tdOn,carrier:carr(),ballPos,loose,slot,time});const lit=NIGHT.update(rdt,time,tdOn,cam);sun.intensity=3.1*lit;perf(rdt);ren.render(scn,cam);overlay(rdt)}};
SCENE.dbg={C,F,get grab(){return grab},get loose(){return loose},act,slot,get cam(){return cam},get ren(){return ren},ballPos,get time(){return time},cut(){cut=true}};
})();
