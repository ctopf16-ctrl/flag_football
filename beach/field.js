// Beach Bowl: a sand field on the beach under a full moon, camera, ball, flags and who does what. It only reads the game state from the shared rules
// in ../3d/engine.js and never changes one. World units are yards: x = downfield, z = across, y = up.
(function(){
const T3=THREE,{Vector3:V3}=T3,PI=Math.PI,{SCALE}=FIGURE,PH=SCALE;
const lerp=(a,b,t)=>a+(b-a)*t,damp=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt)),wrap=a=>{a=(a+PI)%(2*PI);return a<0?a+PI:a-PI},ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
let ren,scn,cam,sun,fill,warm,W2=1,H2=1,DPR=1,lay,lx,time=0,ready=false;
const HOME={jersey:'#f0644c',trim:'#ffe9c9',shorts:'#f2dfbd',numc:'#ffeed6'},AWAY={jersey:'#0e7f88',trim:'#9fe8dc',shorts:'#12304a',numc:'#d9fff5'},REF={jersey:'#ebe8e0',trim:'#14151a',shorts:'#1b1c24',numc:'#14151a',gear:'#14151a'};
const FLAG='#ffb02e',INK='#15202c',BONE='#e9dcc4',GLOW='#6ff5d8';
// the same crew every week: [skin, hair colour, style, number, beard 0-1, extras]
const CAST={Q:['#d9a27a','#6b4526','band',0,.75,{}],X:['#7d4b2c','#120e0c','cap',1,.9,{}],Y:['#55331f','#120c09','fade',2,.55,{sleeveL:BONE}],Z:['#a86a40','#17110e','locs',3,.8,{}],C:['#e2b08c','#8a4a22','bun',4,1,{}],
 D0:['#5e3a22','#0e0b0a','buzz',8,.6,{}],D1:['#dba67f','#c99a55','band',9,.5,{}],D2:['#bb8054','#1d1410','tail',10,0,{}],D3:['#452a1a','#0b0908','bald',11,.95,{}],D4:['#e4b894','#a8713a','bun',12,.9,{}],R:['#6d4427','#120e0c','crop',13,.7,{}],
 ref:['#dfb08d','#6d6a66','cap',20,.4,{}],s0:['#c48a5e','#1d1410','crop',16,.7,{}],s1:['#5e3a22','#0e0b0a','bald',17,.9,{}],s2:['#e2b08c','#a8713a','cap',18,.5,{}],b0:['#8d5a34','#120e0c','locs',14,.8,{}],b1:['#dba67f','#3a2516','crop',15,.3,{}]};

// ===== sand =====
const FX0=-13,FX1=83,FZ=15.5;let fieldTex,wearTex;
function cvs(w,h,f,rep){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());if(rep)t.wrapS=t.wrapT=T3.RepeatWrapping;return t}
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
// one bare footprint: a dark hollow, a bright lip
function foot(g,x,y,a,k,o){g.save();g.translate(x,y);g.rotate(a);g.globalAlpha=o*.3;g.fillStyle='#fff0d0';g.beginPath();g.ellipse(.03*k,.045*k,.27*k,.14*k,0,0,7);g.fill();g.globalAlpha=o;g.fillStyle='#3b312c';g.beginPath();g.ellipse(-.12*k,0,.12*k,.085*k,0,0,7);g.ellipse(.08*k,0,.16*k,.105*k,0,0,7);g.fill();g.restore()}
function paintField(){const c=fieldTex.image,g=c.getContext('2d'),k=c.width/(FX1-FX0),X=x=>(x-FX0)*k,Z=z=>(z+FZ)*k;seed=7;
 const blob=(x,z,r,col,a,sq)=>{const q=g.createRadialGradient(0,0,0,0,0,r*k);q.addColorStop(0,col);q.addColorStop(1,col.slice(0,7)+'00');g.save();g.translate(X(x),Z(z));g.scale(1,sq||1);g.globalAlpha=a;g.fillStyle=q;g.fillRect(-r*k,-r*k,r*k*2,r*k*2);g.restore()};
 g.globalAlpha=1;g.fillStyle='#c2ae8a';g.fillRect(0,0,c.width,c.height);
 // ten-yard bands a shade apart so distance is easy to read, then what wind and feet do to it: short broken ripples, dimples, grain
 for(let x=-10;x<80;x+=10){g.globalAlpha=.5;g.fillStyle=((x/10)%2+2)%2?'#b39e79':'#cebb97';g.fillRect(X(x),Z(-12.5),10*k+1,25*k)}
 for(let i=0;i<500;i++)blob(FX0+rnd()*96,(rnd()-.5)*31,.6+rnd()*2.4,rnd()<.5?'#8d8579':'#dfd6c4',.1+rnd()*.14,.5+rnd()*.5);
 g.lineCap='round';for(let i=0;i<5200;i++){const x=FX0+rnd()*96,z=(rnd()-.5)*31,l=.25+rnd()*.75,b=(rnd()-.5)*.35,a=1.15+Math.sin(x*.21)*.35+Math.sin(z*.4+x*.1)*.35+(rnd()-.5)*.3,al=.09+rnd()*.13;g.save();g.translate(X(x),Z(z));g.rotate(a);for(const[o,c]of[[0,'#6f675d'],[.09,'#f0e8d6']]){g.globalAlpha=al;g.strokeStyle=c;g.lineWidth=(.06+l*.05)*k;g.beginPath();g.moveTo(-l*k,o*k);g.quadraticCurveTo(0,(o+b)*k,l*k,o*k);g.stroke()}g.restore()}
 for(let i=0;i<26000;i++){g.globalAlpha=.1+rnd()*.2;g.fillStyle=rnd()<.5?'#645d54':'#f7f0e0';const s=(.025+rnd()*.05)*k;g.fillRect(X(FX0+rnd()*96),Z((rnd()-.5)*31),s,s)}
 // end zones: dyed sand, one the colour of the lagoon, one the colour of coral
 const ez=(x,col,word,rot)=>{g.globalAlpha=.8;g.fillStyle=col;g.fillRect(X(x),Z(-12.5),10*k,25*k);g.globalAlpha=.16;g.strokeStyle='#fff';g.lineWidth=.12*k;for(let i=0;i<9;i++){g.beginPath();for(let s=0;s<=50;s++)g.lineTo(X(x+.7+i*1.08+Math.sin(s*.55+i*.5)*.22),Z(-12.5+s*.5));g.stroke()}
  g.save();g.translate(X(x+5),Z(0));g.rotate(rot);g.globalAlpha=.9;g.fillStyle='#fff0d8';g.textAlign='center';g.textBaseline='middle';g.font=`900 ${4.9*k}px Unbounded,"Arial Black",sans-serif`;g.fillText(word,0,.3*k);g.restore()};
 ez(-10,'#c2543f','BOWL',-PI/2);ez(70,'#17717c','BEACH',PI/2);
 const line=(x,z,w,h,a,col)=>{g.globalAlpha=a;g.fillStyle=col||'#fff3dc';g.fillRect(X(x),Z(z),w*k,h*k)};
 // yard lines are dug with a heel: dark in the trench, bright on the lip where the moon catches it
 for(let x=0;x<=70;x+=5){const gl=x===0||x===70,w=gl?.4:x%10?.13:.2;line(x-w/2-.09,-12.5,w*.75+.09,25,.6,'#4b4038');line(x-w/2+.06,-12.5,w,25,gl?1:x%10?.8:.96)}
 for(let x=1;x<70;x++)if(x%5)for(const z of[-12.2,-4.5,3.9,11.6]){line(x-.12,z,.1,.6,.4,'#4b4038');line(x-.03,z,.1,.6,.7)}
 // boundary ribbon, staked into the sand
 for(const[x,z,w,h]of[[-10.3,-12.85,90.6,.34],[-10.3,12.5,90.6,.34],[-10.3,-12.85,.34,25.7],[79.96,-12.85,.34,25.7]]){line(x+.08,z+.12,w,h,.5,'#3c332f');line(x,z,w,h,1,'#ffe7c2')}
 g.font=`900 ${2*k}px Unbounded,"Arial Black",sans-serif`;g.textAlign='center';g.textBaseline='middle';
 for(let x=10;x<70;x+=10){const n=String(x<=35?x:70-x);for(const z of[-8.7,8.7])for(const[a,c,o]of[[.55,'#4b4038',-.1],[.88,'#fff3dc',.02]]){g.globalAlpha=a;g.fillStyle=c;g.fillText(n[0],X(x+o)-1.12*k,Z(z+o)+.1*k);g.fillText(n[1],X(x+o)+1.12*k,Z(z+o)+.1*k)}}
 // an afternoon of other people's games: soft hollows and old footprints
 for(let i=0;i<260;i++)blob(-12+rnd()*94,(rnd()-.5)*30,.4+rnd()*1.9,rnd()<.6?'#5a4c40':'#e2d0ae',.06+rnd()*.13,.5+rnd()*.5);
 for(let i=0;i<900;i++){const x=-12+rnd()*94,z=(rnd()-.5)*30.4,a=rnd()*6.3;foot(g,X(x),Z(z),a,k*(.8+rnd()*.3),.1+rnd()*.16)}
 g.globalAlpha=1;fieldTex.needsUpdate=true}
function grass(){
 const det=cvs(256,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);let r=9;const rnd=()=>(r=r*16807%2147483647)/2147483647;for(let i=0;i<9000;i++){const v=rnd(),x=rnd()*w,y=rnd()*h,s=.8+rnd()*1.8;g.fillStyle=v<.5?`rgba(0,0,0,${.06+v*.22})`:`rgba(255,255,255,${(v-.4)*.3})`;for(const[ox,oy]of[[0,0],[w,0],[-w,0],[0,h],[0,-h]]){g.beginPath();g.arc(x+ox,y+oy,s,0,7);g.fill()}}},1);det.colorSpace='';
 const mat=m=>{m.onBeforeCompile=s=>{s.uniforms.uDet={value:det};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vGr;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGr=(modelMatrix*vec4(position,1.)).xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vGr;uniform sampler2D uDet;').replace('#include <color_fragment>','#include <color_fragment>\nfloat gd=texture2D(uDet,vGr*.31).r*.6+texture2D(uDet,vGr.yx*.083).r*.4;diffuseColor.rgb*=.72+gd*.56;\nfloat sp=texture2D(uDet,vGr*2.7).r;diffuseColor.rgb+=smoothstep(.86,.98,sp)*vec3(.10,.13,.17);\nfloat pl=0.;for(int i=0;i<3;i++){vec2 q=vGr-vec2(5.+float(i)*30.,17.);pl+=exp(-dot(q,q)*.009);}diffuseColor.rgb*=mix(vec3(.97,.98,1.02),vec3(1.42,1.02,.66),min(1.,pl*.8))*(1.-.35*smoothstep(20.,50.,abs(vGr.y)));\ndiffuseColor.a=smoothstep(15.5,13.6,abs(vGr.y))*smoothstep(48.,45.8,abs(vGr.x-35.));')};return m};
 const big=Math.min(4096,ren.capabilities.maxTextureSize),fw=FX1-FX0;fieldTex=cvs(big,Math.round(big*FZ*2/fw),()=>{});
 const f=new T3.Mesh(new T3.PlaneGeometry(fw,FZ*2),mat(new T3.MeshLambertMaterial({map:fieldTex,transparent:true})));f.renderOrder=-1;f.rotation.x=-PI/2;f.position.set((FX0+FX1)/2,0,0);f.receiveShadow=true;scn.add(f);
 const dc=document.createElement('canvas');dc.width=2048;dc.height=Math.round(2048*FZ*2/fw);wearTex=new T3.CanvasTexture(dc);wearTex.colorSpace=T3.SRGBColorSpace;const w=new T3.Mesh(new T3.PlaneGeometry(fw,FZ*2),new T3.MeshLambertMaterial({map:wearTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));w.rotation.x=-PI/2;w.position.set((FX0+FX1)/2,.008,0);w.receiveShadow=true;scn.add(w);
 if(!window.WORLD){const o=new T3.Mesh(new T3.PlaneGeometry(320,240),mat(new T3.MeshLambertMaterial({color:'#c2ae8a'})));o.rotation.x=-PI/2;o.position.set(35,-.05,0);o.receiveShadow=true;scn.add(o)}}

// ===== marks on the ground: line of scrimmage, line to gain, routes, rings, aim =====
let ballL,ballH,glowK=1,losM,ltgM,routeG,ringM,dotM,retM,landM,trailM,ribM,ballM,fxM;const RT=[],m4=new T3.Matrix4(),tc=new T3.Color(),tv=new V3(),tw=new V3(),tq=new T3.Quaternion(),UP=new V3(0,1,0);
const basic=(c,o,x)=>new T3.MeshBasicMaterial(Object.assign({color:c,transparent:true,opacity:o,depthWrite:false},x));
const flat=(c,o,w,h,y)=>{const m=new T3.Mesh(new T3.PlaneGeometry(w,h),basic(c,o));m.rotation.x=-PI/2;m.position.y=y;m.renderOrder=1;scn.add(m);return m};
function ribbon(pts,w){const P2=[];for(let i=0;i<pts.length;i++){const a=pts[i-1],b=pts[i],c=pts[i+1];if(a&&c){const r=Math.min(1,dist(a,b)/2,dist(b,c)/2),p=add(b,mul(unit(sub(a,b)),r)),q=add(b,mul(unit(sub(c,b)),r));for(let j=0;j<=8;j++){const t=j/8;P2.push(add(mul(p,(1-t)*(1-t)),add(mul(b,2*t*(1-t)),mul(q,t*t))))}}else P2.push(b)}
 const pos=[],s=[],idx=[],u=[];let L=0;P2.forEach((p,i)=>{const d=unit(sub(P2[Math.min(P2.length-1,i+1)],P2[Math.max(0,i-1)]));if(i)L+=dist(P2[i-1],p);pos.push(p[1]+d[0]*w,0,p[0]-d[1]*w,p[1]-d[0]*w,0,p[0]+d[1]*w);s.push(L,L);u.push(-1,1);if(i){const k=i*2;idx.push(k-2,k-1,k,k-1,k+1,k)}});
 return{pos,s,u,idx,L,end:P2[P2.length-1],dir:unit(sub(P2[P2.length-1],P2[P2.length-2]))}}
const rMat=c=>new T3.ShaderMaterial({transparent:true,depthWrite:false,side:T3.DoubleSide,uniforms:{c:{value:new T3.Color(c)},r:{value:0},d:{value:0},o:{value:1},t:{value:0}},vertexShader:'attribute float s,u;varying vec2 v;void main(){v=vec2(s,u);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 // lit like plankton: a bright thread, a soft halo and slow sparks travelling along it
 fragmentShader:'uniform vec3 c;uniform float r,d,o,t;varying vec2 v;void main(){if(v.x>r)discard;float a=abs(v.y),core=smoothstep(.36,.22,a),halo=pow(1.-a,2.)*.5,w=.5+.5*sin(v.x*2.4-t*5.);if(d>.5)core*=step(fract(v.x*.8),.55);gl_FragColor=vec4(mix(c*1.05,vec3(1.),core*(.18+.3*w*w*w)),o*smoothstep(.3,1.3,v.x)*max(core,halo*(.7+.4*w)));\n#include <colorspace_fragment>\n}'});
let routeP=null,routeAt=0;
function buildRoutes(){routeP=P;routeAt=time;RT.forEach(m=>{routeG.remove(m);m.geometry.dispose();m.material.dispose()});RT.length=0;if(!P)return;
 const mk=(pts,c,dash,stop)=>{if(pts.length<2||dist(pts[0],pts[1])<.05)return;const R=ribbon(pts.map(q=>[q[0]-12.5,q[1]]),.36),{pos,s,u,idx:ix,end:e,dir:d}=R,n=[d[1],-d[0]],b=pos.length/3,V=p=>{pos.push(p[1],0,p[0]);s.push(R.L);u.push(0)};
  if(stop){const a=add(e,mul(n,.55)),z=sub(e,mul(n,.55)),f=mul(d,.1);V(add(a,f));V(sub(a,f));V(add(z,f));V(sub(z,f));ix.push(b,b+1,b+2,b+1,b+3,b+2)}else{V(add(e,mul(d,.75)));V(add(e,mul(n,.42)));V(sub(e,mul(n,.42)));ix.push(b,b+1,b+2)}
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(pos,3));g.setAttribute('s',new T3.Float32BufferAttribute(s,1));g.setAttribute('u',new T3.Float32BufferAttribute(u,1));g.setIndex(ix);const m=new T3.Mesh(g,rMat(c));m.material.uniforms.d.value=dash?1:0;m.frustumCulled=false;m.renderOrder=2;routeG.add(m);RT.push(m)};
 IDS.forEach(id=>mk(fullPath(P,id,3,99),COLORS[id],P.runners.includes(id)&&P.cat!=='PASS',P.paths[id].stop))}
const RIB=12;
function marks(){
 losM=flat('#8fdcff',.8,.18,25,.02);ltgM=flat(FLAG,.85,.18,25,.022);routeG=new T3.Group();routeG.position.y=.04;scn.add(routeG);
 const ring=(a,b,n)=>{const g=new T3.RingGeometry(a,b,n||44);g.rotateX(-PI/2);return g};
 ringM=new T3.InstancedMesh(ring(.88,1),basic('#fff',.85),16);ringM.frustumCulled=false;ringM.setColorAt(0,tc.set('#fff'));ringM.renderOrder=3;scn.add(ringM);
 dotM=new T3.InstancedMesh(new T3.SphereGeometry(.11,10,8),new T3.MeshBasicMaterial({color:'#fff',depthTest:false,transparent:true}),16);dotM.frustumCulled=false;dotM.renderOrder=8;scn.add(dotM);
 retM=new T3.Mesh(ring(.8,.95),basic('#fff',1,{depthTest:false}));retM.renderOrder=7;scn.add(retM);landM=new T3.Mesh(ring(.82,1),basic('#fff',.8));landM.renderOrder=2;scn.add(landM);
 // ball
 const pr=[];for(let i=0;i<=18;i++){const t=i/18*PI;pr.push(new T3.Vector2(Math.pow(Math.sin(t),.82)*.17,-Math.cos(t)*.31))}
 ballM=new T3.Mesh(new T3.LatheGeometry(pr,18),new T3.MeshLambertMaterial({emissive:'#5fe8cc',emissiveIntensity:.62,map:cvs(128,64,(g,w,h)=>{g.fillStyle='#c8f7e6';g.fillRect(0,0,w,h);g.fillStyle='#1f8f8c';g.fillRect(0,9,w,5);g.fillRect(0,h-14,w,5);for(const x of[20,84]){g.fillRect(x,19,5,26);for(let i=0;i<5;i++)g.fillRect(x-7,20+i*5.4,19,3)}})}));ballM.castShadow=true;ballM.scale.setScalar(.95);scn.add(ballM);
 // what the ball lights up: a pool on the sand under it and a halo around it
 const gm=(a,b)=>new T3.MeshBasicMaterial({map:cvs(128,128,(g,w)=>{const q=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,a);q.addColorStop(.35,b);q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,w,w)}),blending:T3.AdditiveBlending,transparent:true,depthWrite:false});
 ballL=new T3.Mesh(new T3.PlaneGeometry(1,1).rotateX(-PI/2),gm('#3fa892','#123c38'));ballL.renderOrder=1;ballH=new T3.Mesh(new T3.PlaneGeometry(1,1),gm('#4fc9ae','#0f3a36'));ballH.renderOrder=5;scn.add(ballL,ballH);
 // ball trail and the players' flags are ribbons rebuilt every frame
 const rib=(n,k,mat)=>{const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(new Float32Array(n*k*6),3).setUsage(T3.DynamicDrawUsage));const nn=new Float32Array(n*k*6);for(let i=1;i<nn.length;i+=3)nn[i]=1;g.setAttribute('normal',new T3.BufferAttribute(nn,3));const a=new Float32Array(n*k*2),ix=[];for(let r=0;r<n;r++)for(let i=0;i<k;i++){const b=(r*k+i)*2;a[b]=a[b+1]=i/(k-1);if(i)ix.push(b-2,b-1,b,b-1,b+1,b)}g.setAttribute('a',new T3.BufferAttribute(a,1));g.setIndex(ix);const m=new T3.Mesh(g,mat);m.frustumCulled=false;scn.add(m);return m};
 ribM=rib(RIB,6,new T3.MeshLambertMaterial({color:FLAG,side:T3.DoubleSide,emissive:'#a04a00'}));ribM.castShadow=true;
 trailM=rib(1,22,new T3.ShaderMaterial({transparent:true,depthWrite:false,side:T3.DoubleSide,uniforms:{o:{value:0}},vertexShader:'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float o;varying float v;void main(){gl_FragColor=vec4(mix(vec3(.1,.75,.85),vec3(.75,1.,.92),v),v*v*.85*o);}'}));trailM.renderOrder=4;
 fxM=new T3.InstancedMesh(new T3.BoxGeometry(1,1,.3),new T3.MeshLambertMaterial(),240);fxM.frustumCulled=false;fxM.setColorAt(0,tc.set('#fff'));scn.add(fxM)}
function strip(mesh,r,pts,w){const pa=mesh.geometry.attributes.position,k=pts.length;for(let i=0;i<k;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(k-1,i+1)],p=pts[i];tv.subVectors(b,a);tw.subVectors(cam.position,p).cross(tv);const l=tw.length();if(l>1e-5)tw.multiplyScalar(w/l);else tw.set(w,0,0);const j=(r*k+i)*2;pa.setXYZ(j,p.x+tw.x,p.y+tw.y,p.z+tw.z);pa.setXYZ(j+1,p.x-tw.x,p.y-tw.y,p.z-tw.z)}pa.needsUpdate=true}

// ===== what feet do to the sand: spray, footprints that stay all game, and a little plankton light =====
const PT=[],SC=[],BR=[],FPM=420;let fpM=null,FPN=0;
// n soft lights thrown out from a spot: v how fast, d how long, s how big
function glow(x,y,z,n,v,d,s,c){for(let i=0;i<n;i++){if(BR.length>=140)BR.shift();const a=Math.random()*6.3,q=v*(.35+Math.random()*.65);BR.push({x,y,z,vx:Math.cos(a)*q,vz:Math.sin(a)*q,vy:n>1?v*(.25+Math.random()*.6):.1,t:0,d:d*(.6+Math.random()*.6),s:s*(.6+Math.random()*.7),c:c||GLOW})}}
let wear=false;
const spawn=p=>{if(PT.length>=240)PT.shift();PT.push(Object.assign({y:.05,vx:0,vy:0,vz:0,g:15,s:.05,rx:Math.random()*6,ry:Math.random()*6,vr:(Math.random()-.5)*20,max:p.life},p))};
const crumb=(x,z,vx,vz,n,up)=>{for(let i=0;i<n;i++)spawn({x:x+(Math.random()-.5)*.25,z:z+(Math.random()-.5)*.25,vx:vx*(.3+Math.random()*.7)+(Math.random()-.5)*1.8,vz:vz*(.3+Math.random()*.7)+(Math.random()-.5)*1.8,vy:up*(.5+Math.random()*.9),life:.25+Math.random()*.35,s:.03+Math.random()*.045,c:Math.random()<.5?'#c9b48f':Math.random()<.5?'#e8d7b2':'#7d6c58'})};
const scuff=(x,z,a,l,w,o)=>{if(SC.length<400)SC.push([x,z,a,l,w,o])};
// the last shove of a cut throws a fan of it the other way
Body.onPush=(b,x,z,d)=>{if(b.live)crumb(x,z,b.vx*.25,-d*5.5,12,3.4)};
Body.onStep=(b,x,z,sp,acc)=>{if(!b.live||sp<2.6)return;const hard=clamp((acc-9)/16,0,1),l=Math.hypot(b.vx,b.vz)||1;
 crumb(x,z,-b.vx/l*(1.2+hard*3)-b.ax*.05*hard,-b.vz/l*(1.2+hard*3)-b.az*.05*hard,2+Math.round(hard*9)+(sp>4.6?2:0),1.7+hard*2.6);
 const a=Math.atan2(b.vz,b.vx);scuff(x,z,a,1+hard*.9,0,.6+hard*.25);if(FPN<FPM){sq.setFromAxisAngle(UP,-a);m4.compose(sp0.set(x,.03,z),sq,ss0.set((1+hard*.9)*.5,1,.27));fpM.setMatrixAt(FPN++,m4);fpM.count=FPN;fpM.instanceMatrix.needsUpdate=true}
 if(b.focus)glow(x,.12,z,1,.25,.5,.42);
 if(window.LSND)LSND.step(b.focus?1:.42,hard,sp)};
function stampWear(clear){const c=wearTex.image,g=c.getContext('2d'),k=c.width/(FX1-FX0);if(clear)g.clearRect(0,0,c.width,c.height);if(!SC.length&&!clear)return;
 SC.forEach(([x,z,a,l,w,o])=>foot(g,(x-FX0)*k,(z+FZ)*k,a,k*l*.85,o));if(fpM){FPN=0;fpM.count=0}SC.length=0;wearTex.needsUpdate=true}
function particles(dt){FX.forEach(f=>{if(f.flag||Math.random()<.3)return;crumb(G.los+f.d,f.a-12.5,f.vx*.12,0,1,2.6)});FX.length=0;POPS.length=0;
 const o=particles.o||(particles.o=new T3.Object3D());let n=0;for(let i=PT.length-1;i>=0;i--){const p=PT[i];p.life-=dt;if(p.life<=0){PT.splice(i,1);continue}p.vy-=p.g*dt;const d=Math.exp(-.8*dt);p.vx*=d;p.vz*=d;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.03){p.y=.03;p.vy=p.vx=p.vz=0;p.vr=0}
  p.rx+=p.vr*dt;p.ry+=p.vr*.7*dt;const k=Math.min(1,p.life/(p.max*.3));o.position.set(p.x,p.y,p.z);o.rotation.set(p.rx,p.ry,0);o.scale.setScalar(p.s*k);o.updateMatrix();fxM.setMatrixAt(n,o.matrix);fxM.setColorAt(n,tc.set(p.c));n++}
 fxM.count=n;fxM.instanceMatrix.needsUpdate=true;fxM.instanceColor.needsUpdate=true;
 n=0;for(let i=BR.length-1;i>=0;i--){const p=BR[i];p.t+=dt;if(p.t>p.d){BR.splice(i,1);continue}const d=Math.exp(-2.2*dt),u=p.t/p.d;p.vx*=d;p.vz*=d;p.vy=p.vy*d-1.2*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y=Math.max(.08,p.y+p.vy*dt);o.position.set(p.x,p.y,p.z);o.quaternion.copy(cam.quaternion);o.scale.setScalar(p.s*(1.2-u*.6));o.updateMatrix();brM.setMatrixAt(n,o.matrix);brM.setColorAt(n,tc.set(p.c).multiplyScalar((1-u)*(1-u)*.5));n++}
 brM.count=n;brM.instanceMatrix.needsUpdate=true;brM.instanceColor.needsUpdate=true}

// ===== the sideline and the lights =====
const TOWERS=[[5,17],[5,18],[35,18],[65,18]];let brM,shM; // the fires along the near side, which throw a second, softer shadow
function park(){
 // paper lanterns every ten yards along both ribbons, brighter at the goal lines
 const cs=[];for(let x=-10;x<=80;x+=10)for(const z of[-13.4,13.4])cs.push([x,z,x===0||x===70||x===-10||x===80]);
 const lm=new T3.InstancedMesh(new T3.CylinderGeometry(.17,.14,.46,10),new T3.MeshBasicMaterial(),cs.length),halo=new T3.InstancedMesh(new T3.PlaneGeometry(1,1).rotateX(-PI/2),new T3.MeshBasicMaterial({map:cvs(64,64,(g,w)=>{const q=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,'#c06a24');q.addColorStop(.35,'#4a2408');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,w,w)}),blending:T3.AdditiveBlending,transparent:true,depthWrite:false}),cs.length);
 cs.forEach(([x,z,b],i)=>{m4.makeTranslation(x,.23,z);lm.setMatrixAt(i,m4);lm.setColorAt(i,tc.set(b?'#ffd9a0':'#ffb765'));const s=b?4.4:3.2;m4.makeScale(s,1,s);m4.setPosition(x,.05,z);halo.setMatrixAt(i,m4)});[lm,halo].forEach(m=>{m.frustumCulled=false;scn.add(m)});halo.renderOrder=1;
 fpM=new T3.InstancedMesh(new T3.PlaneGeometry(1,1).rotateX(-PI/2),new T3.MeshBasicMaterial({map:cvs(96,64,(g,w,h)=>{g.clearRect(0,0,w,h);foot(g,w/2,h/2,0,170,.9)}),transparent:true,depthWrite:false}),FPM);fpM.count=0;fpM.frustumCulled=false;fpM.renderOrder=1;scn.add(fpM);
 // breath sprites, and the faint extra shadows that several light towers throw
 const soft=cvs(64,64,(g,w)=>{const q=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,'#fff');q.addColorStop(.4,'#888');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,w,w)});
 brM=new T3.InstancedMesh(new T3.PlaneGeometry(1,1),new T3.MeshBasicMaterial({map:soft,blending:T3.AdditiveBlending,transparent:true,depthWrite:false}),140);brM.frustumCulled=false;brM.setColorAt(0,tc.set('#000'));brM.renderOrder=9;scn.add(brM);
 const sh=cvs(128,64,(g,w,h)=>{g.clearRect(0,0,w,h);const im=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/w,v=(y/h-.5)*2,wd=.42+.4*Math.sin(Math.min(1,u*1.15)*PI*.8),a=Math.max(0,1-Math.pow(Math.abs(v)/wd,2))*Math.min(1,u*9)*Math.pow(1-u,.9);im.data[(y*w+x)*4+3]=a*255}g.putImageData(im,0,0)});
 const sg=new T3.PlaneGeometry(1,1);sg.translate(.5,0,0);sg.rotateX(-PI/2);shM=new T3.InstancedMesh(sg,new T3.MeshBasicMaterial({map:sh,color:'#120b10',transparent:true,opacity:.3,depthWrite:false}),60);shM.frustumCulled=false;shM.renderOrder=1;scn.add(shM)}
let nsh=0;const sq=new T3.Quaternion(),sp0=new V3(),ss0=new V3();
function floodShadow(A){for(let i=0;i<4;i++){if(i===0||nsh>=60)continue;const dx=A.x-TOWERS[i][0],dz=A.z-TOWERS[i][1],d=Math.hypot(dx,dz);if(d>62)continue;const l=clamp(d*.085,1.3,3.4)*(1-.5*A.b.prone);sq.setFromAxisAngle(UP,Math.atan2(-dz,dx));m4.compose(sp0.set(A.x-dx/d*.15,.026,A.z-dz/d*.15),sq,ss0.set(l,1,.62));shM.setMatrixAt(nsh++,m4)}}

// ===== camera: up high like City Club's, always holding everyone who matters =====
const CALM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,FOV=27,PIT=.9,TFOV=24; // the same lens and tilt as City Club. The title shot has a longer lens (TFOV)
const C={x:10,z:0,h:28,p:PIT,w:0,y:0,vx:0,vz:0,vh:0,vp:0,vw:0,vy:0,sh:0,gx:10,gz:0,gh:26};let cut=true,wasPh='';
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
const lineup=(asp,min)=>{const h=Math.max(min,WIDE,34/asp),w=h*asp*WK;return{x:line.L+w*(.5-LOSAT),h}}; // room behind the quarterback, open ground on the right
const RUNH=25.5,RUNW=26,runZ=(z,at,h)=>Math.min(nearZ(z,h),Math.max(z,at-4+FT*h)); // near sideline in view, unless that would cut off whoever has the ball on the far side
function goal(){const ph=G.phase,asp=W2/H2,L=G.los,fit=(h,w)=>Math.max(h,w/asp); // h, w: yards that must be visible down and across the screen
 if(ph==='title'){const wide=asp>1.1,w=-.42+(CALM?0:Math.sin(TT.t*.11)*.06);return wide?{x:TX-4.2,z:1,h:36*clamp(2.15/asp,1,1.35),p:.27,w,y:1.4,r:9}:{x:TX-.1,z:9,h:54,p:.4,w:w*.6,y:0,r:9}} // everyone clear of the words: they sit on the left, or below on an upright phone
 if(ph==='call'||ph==='final'){line={L,lo:-6,hi:6};const l=lineup(asp,22),fin=ph==='final';F.x=fin?clamp(L-1,2,68):l.x;F.z=fin?-1.3:nearZ(2,l.h);F.h=fin?fit(19,30):l.h;return{x:F.x,z:F.z,h:F.h,p:PIT,r:2.8}}
 if(ph==='pre'||cut&&P&&QBP&&ph!=='dead'){const zs=IDS.map(i=>P.pos[i][0]-12.5);line={L,lo:Math.min(...zs,-6),hi:Math.max(...zs,6)};const l=lineup(asp,clamp(line.hi-line.lo+6.5,19.5,27));F.x=l.x;F.h=line.h=l.h;F.z=nearZ(Math.max((line.lo+line.hi)/2*.9-1.3,line.hi+2-F.h*NB),F.h);if(ph==='pre')return{x:F.x,z:F.z,h:F.h,p:PIT,r:2.8+clamp((Math.abs(C.x-F.x)-8)*.15,0,1.2)}}
 if(ph==='dead'){const t=time-deadAt;if(tdOn){const A=slot(carr()||'Q'),u=ss(.1,.6,t);F.x=A.x;F.z=clamp(A.z,-10.5,10.5)+.3;F.h=fit(18,17); // the scorer stands between the big word and the buttons
   return{x:F.x,z:F.z,h:F.h,p:lerp(PIT,.52,u),w:.34*u*(A.z>0?-1:1)+Math.sin(t*.4)*.07*u,y:2.9*u,r:3}}
  const s=loose&&loose.spot||ballPos;F.h=fit(23.5,23);F.x=keepIn(F.x,s.x-2,s.x+3);F.z=runZ(clamp(keepIn(F.z,s.z*.88-.8,s.z*.88+.8),-10,10),s.z,F.h);return{x:F.x,z:F.z,h:F.h,p:PIT-.05,y:.5,r:1.9}}
 const front=h=>h*asp*WK*.15,back=h=>h*asp*WK*.5-7; // how far the camera may sit ahead of the runner
 if(CARRIER){const c=carrierObj().pos,h=fit(RUNH,RUNW),x=L+c[1],z=(c[0]-12.5)*.74;F.h=h;F.x=keepIn(F.x,x+front(h),x+back(h));F.z=runZ(clamp(keepIn(F.z,z-1.6,z+1.6),-7,7),c[0]-12.5,h);return{x:F.x,z:F.z,h,p:PIT,r:2.9,rz:2.2}}
 if(BALL.st==='air'){if(F.ball!==BALL){F.ball=BALL;F.x0=F.x;F.z0=F.z;F.h0=F.h} // slide over to where a runner would be framed, so the catch itself changes nothing
  const f=ss(0,.85,clamp((T-BALL.t0)/BALL.T,0,1)),h=lerp(F.h0,Math.min(F.h0,fit(RUNH,RUNW)),f),x=L+BALL.to[1],z=(BALL.to[0]-12.5)*.74;F.x=lerp(F.x0,keepIn(F.x0,x+front(h),x+back(h)),f);F.z=lerp(F.z0,runZ(clamp(keepIn(F.z0,z-1.6,z+1.6),-7,7),BALL.to[0]-12.5,h),f);return{x:F.x,z:F.z,h,p:PIT,r:2.9}}
 let lo=L+QBP.pos[1]-4,hi=L+13,zl=-6,zh=6;IDS.forEach(i=>{const p=OFF[i].pos;hi=Math.max(hi,Math.min(L+32,L+p[1]+3.5));zl=Math.min(zl,p[0]-12.5);zh=Math.max(zh,p[0]-12.5)});
 const av=aimView(L),k=asp*WK*.95,far=Math.max(44,48/asp);F.h=clamp((hi-lo)/k,Math.max(WIDE,line.h||0),far);if(av){F.h=clamp(Math.max(F.h+av.out,(av.hi-lo)/k,(av.hi-L)/.72/k),F.h,52);hi=Math.max(hi,av.hi)}
 const h=F.h,w=h*k*.5;F.x=keepIn(F.x,hi-w,lo+w);F.z=nearZ(keepIn(F.z,zh+2-h*NB,zl-2+h*NB),h);return{x:F.x,z:F.z,h,p:PIT,r:av?2.9:2.4,rh:av?2.7:0}}
// The camera chases a softened copy of the goal, so it eases into a move as well as out of it
function sd(k,vk,to,r,dt){const w=r*2,x=C[k]-to,e=1/(1+w*dt+.48*w*w*dt*dt+.235*(w*dt)**3),t=(C[vk]+w*x)*dt;C[vk]=(C[vk]-w*t)*e;C[k]=to+(x+t)*e}
function moveCam(dt){const ph0=G.phase;fill.intensity=ph0==='title'?1.6:1.25;const g=SCENE.dbg.spy?SCENE.dbg.spy(time):DEF.frame(goal(),W2/H2,WK);g.w=g.w||0;g.y=g.y||0;if(cut){Object.assign(C,{x:g.x,z:g.z,h:g.h,p:g.p,w:g.w,y:g.y,gx:g.x,gz:g.z,gh:g.h,vx:0,vz:0,vh:0,vp:0,vw:0,vy:0});cut=false}
 else if(dt>0){const rz=g.rz||g.r;C.gx=damp(C.gx,g.x,g.r*2.6,dt);C.gz=damp(C.gz,g.z,rz*2.6,dt);C.gh=damp(C.gh,g.h,g.rh?7:4,dt);sd('x','vx',C.gx,g.r,dt);sd('z','vz',C.gz,rz,dt);sd('h','vh',C.gh,g.rh||(ph0==='dead'?2:1.6),dt);sd('p','vp',g.p,1.9,dt);sd('w','vw',g.w,1.9,dt);sd('y','vy',g.y,2,dt)}
 if(shake>0){if(!CALM&&shake>3)C.sh=Math.max(C.sh,shake*.018);shake=0}C.sh*=Math.exp(-7*dt);const s=Math.sin(time*34)*C.sh,s2=Math.cos(time*29)*C.sh; // only a pulled flag, a sack or a score
 const fv=ph0==='title'?TFOV:FOV;if(cam.fov!==fv){cam.fov=fv;cam.updateProjectionMatrix()}
 const d=C.h*Math.sin(C.p)/(2*Math.tan(fv*PI/360)),r=Math.cos(C.p)*d;cam.position.set(C.x+Math.sin(C.w)*r+s,Math.sin(C.p)*d+C.y,C.z+Math.cos(C.w)*r+s2);cam.lookAt(C.x+s,C.y,C.z+s2);cam.updateMatrixWorld();
 const e=clamp(C.h*W2/H2*.56,9,34),S=sun.shadow.camera;sun.target.position.set(C.x,0,C.z);sun.position.set(C.x+SUN.x*60,SUN.y*60,C.z+SUN.z*60);if(Math.abs(S.right-e)>e*.06){S.left=-e;S.right=e;S.top=e*.8;S.bottom=-e*.8;S.updateProjectionMatrix()}}

const SUN=new V3(.34,.8,-.72).normalize(); // the moon hangs over the water, on the far side

// ===== players =====
const act=new Map();let scorer=null;const carr=()=>CARRIER||scorer; // a catch in the end zone ends the play before the game names a ball carrier
let hitT=0,ballPos=new V3(5,.3,0),ballV=new V3(),prevB=new V3(),blendFrom=new V3(),blendT=9,holdKey='',loose=null,spin=0,deadAt=0,snapAt=-9,tdOn=false,how='',thrT=9,thrTo=[0,0],pulled=null,frame=0,used=0;
function slot(k){let A=act.get(k);if(!A){const X_=k==='ref'||k[0]==='s'||k[0]==='b',D=!X_&&(k[0]==='D'||k==='R')||k[0]==='b',c=CAST[k],b=new Body(),f=b.f;f.style=c[2];f.num=c[3];f.stubble=c[4];f.stripe=k==='ref';A={k,D,b,x:G.los+(D?8:-7),z:D?(+k[1]||0)*4-8:0,vx:0,vz:0,sp:0,h:D?-PI/2:PI/2,ox:0,oz:0,o:null,gx:0,gz:0,side:1};
  const K=k==='ref'?REF:D?AWAY:HOME;f.col=Object.assign({},K,{skin:c[0],sock:c[0],shoe:c[0],hair:c[1],beard:c[1],gear:k==='ref'?INK:D?BONE:HOME.trim,grime:'#2a2f22'},c[5]);act.set(k,A)}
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
 if(!grab)return;const A=slot(grab.k);grab.s=0;grab.got=!!who;if(who)glow(ballPos.x,ballPos.y,ballPos.z,how==='int'?10:26,4.5,.75,.5,how==='int'?'#ff7a5c':GLOW);if(down===grab.k&&!grab.dive){grab.dive=true;grab.t=0}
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
// ----- touchdowns. The scorer does one simple thing, a different one each time, then just stands there catching his breath.
// The two nearest come over to him. Everyone else cheers from where they are, each in their own way.
let CE=null,bag=[],lastMove='',phAt=0;const MOVES=['spike','raise','wide','five','jump','point'];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function celebrate(){const k=carr()||'Q',S=slot(k),mates=['Q'].concat(IDS).filter(i=>i!==k).map(i=>({k:i,d:Math.hypot(slot(i).x-S.x,slot(i).z-S.z)})).sort((a,b)=>a.d-b.d);
 const can=m=>m!==lastMove&&(m==='five'?mates[0].d<11:m==='point'?k!=='Q'&&(!!scorer||BALL.catchD!==undefined):true); // he only points at the quarterback if the quarterback threw it
 if(G.mode==='pat')lastMove=lastMove==='raise'?'jump':'raise';else{if(!bag.some(can))bag=shuffle(MOVES.slice());lastMove=bag.splice(bag.findIndex(can),1)[0]} // an extra point is over quickly, so it gets a quick one
 CE={k,move:lastMove,on:false,t:0,hit:-1,palm:false,m:{}};const how=shuffle(['arms','clap','up','clap']);let a0=null;
 mates.forEach((m,i)=>{const A=slot(m.k);let a=Math.atan2(A.x-S.x,A.z-S.z),sd=a<0?-1:1;a=sd*clamp(Math.abs(a),.95,2.15); // beside him: not between him and the camera, not hidden behind him
  if(!i)a0=a;else if(i===1&&a*a0>0){const back=Math.abs(a0)>1.55;CE.m[mates[0].k].a=sd*(back?2.15:.95);a=sd*(back?.95:2.15)}
  CE.m[m.k]={a,come:i<2&&m.d<18,r:!i&&CE.move==='five'?1.12:1.75+i*.25,how:how[i],wait:.2+i*.16+Math.random()*.15,t:0}})}
const cheering=(c,how,t,len)=>{if(t<0||t>len)return false;if(how==='clap'){c.pose='stand';c.hands='clap'}else c.pose=how;return true};
const letGo=(A,vx,vy,vz)=>{const h=A.b.h,s=Math.sin(h),o=Math.cos(h);loose=new V3(A.vx*.4+s*vx+o*vz,vy,A.vz*.4+o*vx-s*vz);loose.spot={x:A.x,z:A.z};loose.w=new V3((Math.random()-.5)*12,2,(Math.random()-.5)*12);loose.n=0;CE.palm=false};
const five=(A,B)=>M((A.x+B.x)/2,1.74*PH,(A.z+B.z)/2); // where the two hands meet
function scored(A,c,dt){ // the one who scored
 CE.t+=dt;const u=CE.t,sd=A.b.side,hold=()=>{if(!loose)c.hands='carry'},B=CE.move==='five'?slot(Object.keys(CE.m)[0]):null;let h=-.95;c.look=null;c.turn=8;c.pose='stand';
 const calm=()=>{hold();c.pose=loose?'hips':A.b.gas>.3?'breathe':'stand'},high=mir=>{c.pose='up';c.mir=mir};
 if(CE.move==='spike'){if(u<.5){high(sd>0);CE.palm=u>.12}else if(u<.72){c.bend=.5;c.low=.1;c.snappy=1;if(!loose&&u>.56){letGo(A,2.2,-9,.4);crumb(A.x+Math.sin(A.h)*.5,A.z+Math.cos(A.h)*.5,0,0,8,2)}}else if(u<2.5)c.pose='arms';else calm()}
 else if(CE.move==='raise'){CE.palm=u<2.4&&u>.1;if(u<2.4)high(sd>0);else calm()}
 else if(CE.move==='wide'){if(u<.2)hold();else{if(!loose)letGo(A,.5,.2,(sd>0?1:-1)*.5);if(u<2.3)c.pose='wide';else calm()}}
 else if(CE.move==='jump'){const q=(u-.26)/.5;if(u<.26){hold();c.low=.24;c.bend=.25}else if(u<2.1){hold();high(sd<0);if(q<1)c.jump=.44*4*q*(1-q);else if(q<1.35)c.low=.12}else calm()}
 else if(CE.move==='point'){const Q=slot('Q');h=Math.atan2(Q.x-A.x,Q.z-A.z);hold();c.look=M(Q.x,2.1,Q.z);if(u>.15&&u<2){c.reach=M(A.x+Math.sin(h)*3,2.5,A.z+Math.cos(h)*3);c.reachSide=-sd}else calm()}
 else{h=Math.atan2(B.x-A.x,B.z-A.z);hold();c.look=M(B.x,2.2,B.z);const e=CE.hit;if(e<0){if(Math.hypot(B.x-A.x,B.z-A.z)<1.5&&B.sp<1.2)CE.hit=0;else if(u>2.6)CE.move='raise',CE.t=0}
  else{CE.hit+=dt;if(e<.2)high(sd<0);else if(e<.5){c.reach=five(A,B);c.reachSide=-sd;c.snappy=1}else if(e<1.9)high(sd<0);else calm()}}
 return A.sp>1.6?Math.atan2(A.vx,A.vz):h}
function mate(A,id,c,S,dt){ // and everyone else
 const m=CE.m[id],t=time-deadAt-m.wait,h=Math.atan2(S.x-A.x,S.z-A.z);if(A.sp<1.3&&(!m.come||m.go&&Math.hypot(S.x-A.x,S.z-A.z)<m.r+1))m.t+=dt;c.look=M(S.x,1.9,S.z);c.pose='stand';
 if(CE.move==='five'&&m.r<1.2){const e=CE.hit;if(e>=0&&e<.2)c.pose='up';else if(e>=.2&&e<.5){c.reach=five(A,S);c.reachSide=-1;c.snappy=1}else if(e>=.5)cheering(c,'clap',e-.6,1.6)}
 else if(CE.move==='point'&&id==='Q'){if(CE.on&&CE.t>.45&&CE.t<2.1){c.reach=M(A.x+Math.sin(h)*3,2.5,A.z+Math.cos(h)*3);c.reachSide=-1}}
 else if(!cheering(c,m.how,m.come?A.sp>1.6?-1:m.t-.05:t,1.7+m.wait*1.6)&&m.t>2)c.pose=m.how==='up'?'hips':'stand';
 return A.sp>1.3?Math.atan2(A.vx,A.vz):h}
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
// Before the game, nobody in a hurry: two of them throw a ball back and forth, a few stand around talking, the others wander on,
// stretch, and wander off again. Each has a round of stops: [x, z, what he does there, for how many seconds], in yards from TX.
const TX=20,CATCH=[['Q',-1.6,-4.6],['Y',4.6,2.9]],CREW={
 D0:[[3.5,-7.6,'talk',1e9]],D1:[[5.4,-7.7,'talk',1e9]],D2:[[1.5,-13.2,'stand',1],[4.4,-5.9,'talk',21],[-1,-10,'warm',11]],
 X:[[9,-10.5,'stand',0],[8.2,-3.6,'talk',9],[7.4,3.4,'warm',17],[9.4,-1,'stand',2]],Z:[[10.3,-10.3,'stand',0],[9.5,-3.3,'talk',9],[9.4,3,'warm',17],[10.8,-.8,'stand',2]],
 C:[[-4.2,-4,'stand',0],[-3.6,1.5,'stand',0],[1.6,6.4,'warm',22],[-3.8,1.2,'stand',0],[-4.5,-12.5,'stand',4]],
 D3:[[5.2,7.6,'warm',16],[8.2,7.2,'stand',3]],D4:[[.4,2.4,'warm',19],[-2.8,-1,'stand',0],[-2.9,-10.4,'stand',4],[-2.8,-1,'stand',0]],
 ref:[[1.6,-13.7,'talk',1e9]],s1:[[.1,-14.2,'talk',16],[-5,-14.3,'stand',5]],s0:[[-5.9,-14.9,'fold',1e9]],b0:[[6.4,-14.6,'talk',1e9]],b1:[[7.9,-14.2,'talk',1e9]]};
const CHAT=[['D0','D1','D2'],['X','Z'],['ref','s1'],['b0','b1']],WARM=['toes','td','twist','lunge','hop'];
const TT={on:0,t:0,who:0,hold:0,len:1.4,air:null,p:new V3(),d:new V3()};
function warmup(c,t,n){const L=5.4,u=t%L,w=WARM[(Math.floor(t/L)+n)%WARM.length];if(u<.5||u>L-.6)return; // a breath between two stretches
 if(w==='hop')c.jump=.1*Math.max(0,Math.sin(u*8.5));else if(w==='twist'){c.pose='hips';c.twist=.8*Math.sin((u-.5)*2.5)}else{c.pose=w;c.mir=w==='lunge'&&u>L/2}}
function catchers(dt){ // one throws, the other one catches it and takes their time
 TT.hold+=dt;const ps=CATCH.map(([k])=>slot(k)),f=TT.air?TT.hold/TT.air.T:0;
 if(!TT.air&&TT.hold>TT.len){const A=ps[TT.who],B=ps[1-TT.who],a=Math.atan2(A.x-B.x,A.z-B.z);A.b.f.palm(-1,tv);TT.air={T:.92,a:tv.clone().multiplyScalar(PH),b:new V3(B.x+Math.sin(a)*.6,1.95,B.z+Math.cos(a)*.6)};TT.p.copy(TT.air.a);TT.who=1-TT.who;TT.hold=0}
 else if(f>=1){TT.air=null;TT.hold=0;TT.len=1.5+Math.random()*1.9}
 ps.forEach((A,i)=>{const B=ps[1-i],a=Math.atan2(B.x-A.x,B.z-A.z),c={pose:'stand',look:M(B.x,1.9,B.z)},mine=TT.who===i,t=TT.hold;let h=a;
  if(TT.air){c.look=M(TT.p.x,TT.p.y,TT.p.z);if(!mine){if(t<.5){h=a-.1;c.aim=a+.4;c.hands='throw';c.t=t}}else if(TT.air.T-t<.5){c.hands='meet';c.pt=M(TT.air.b.x,TT.air.b.y,TT.air.b.z)}else c.pose='dready'}
  else if(mine){if(TT.len-t<.5){h=a-.35;c.aim=a-1.3;c.hands='cock'}else c.hands='chest'}
  walk(A,TX+CATCH[i][1],CATCH[i][2],dt,1.5);put(A,h,c,dt,1)});
 if(TT.air){const q=clamp(TT.hold/TT.air.T,0,1),o=TT.air;tw.copy(o.b);if(q>.55){const b=ps[TT.who].b.f;b.palm(1,sp0);b.palm(-1,ss0);tw.lerp(sp0.add(ss0).multiplyScalar(.5*PH),ss(.55,1,q))} // the last bit of the way it goes where the hands are
  tv.lerpVectors(o.a,tw,q);tv.y+=4.4*q*(1-q);TT.p.copy(tv);TT.d.subVectors(tw,o.a);TT.d.y+=4.4*(1-2*q);TT.d.normalize()}}
function title(dt){TT.t+=dt;const all=Object.keys(CREW);
 if(!TT.on){Object.assign(TT,{on:1,who:0,hold:0,air:null});all.forEach(k=>{const A=slot(k),s=CREW[k][0];A.at=0;A.stay=0;A.x=TX+s[0];A.z=s[1]});CATCH.forEach(([k,x,z])=>{const A=slot(k);A.x=TX+x;A.z=z});act.forEach(A=>{A.b.fresh=1;A.b.gas=0;A.vx=A.vz=A.fx=A.fz=A.sp=A.px=A.pz=A.dead=0;A.o=null})}
 catchers(dt);
 const there=k=>{const A=slot(k);return A.stay>0?CREW[k][A.at][2]:''};
 all.forEach((k,n)=>{const A=slot(k),R=CREW[k],S=R[A.at],x=TX+S[0],z=S[1],d=Math.hypot(x-A.x,z-A.z);
  if(A.stay>0||d<(S[3]?.25:1.2)){A.stay+=dt;if(A.stay>S[3]){A.at=(A.at+1)%R.length;A.stay=0}}
  walk(A,x,z,dt,1.75+n%3*.12);
  const c={pose:'stand'},t=A.stay;let h=A.turn==null?0:A.turn;
  if(A.sp>.5)h=Math.atan2(A.vx,A.vz);
  else if(t>0&&S[2]==='talk'){const G_=CHAT.find(g=>g.includes(k)),on=G_.filter(i=>there(i)==='talk'),who=on[Math.floor(TT.t/3.3)%on.length],o=on.filter(i=>i!==k).map(slot);
   if(o.length){h=Math.atan2(o.reduce((s,B)=>s+B.x,0)/o.length-A.x,o.reduce((s,B)=>s+B.z,0)/o.length-A.z);const W=who===k?o[Math.floor(TT.t/1.7)%o.length]:slot(who);c.look=M(W.x,2.1+.06*Math.sin(TT.t*3+n),W.z);
    if(who===k){const g=.5+.5*Math.sin(TT.t*3.1+n);c.reach=M(A.x+Math.sin(h)*.5+Math.cos(h)*-.28,1.5+g*.22,A.z+Math.cos(h)*.5+Math.sin(h)*.28);c.reachSide=-1}else c.pose=['hips','fold','stand'][n%3]}else c.pose='hips'}
  else if(S[2]==='warm'){if(t>.3){h=-.25+(n%4-1.5)*.5;warmup(c,t,n)}}
  else if(S[2]==='fold'){c.pose='fold';h=.5;c.look=M(TT.p.x,1.8,TT.p.z)}
  else if(t>0)c.pose='hips';
  A.turn=h;c.turn=6;put(A,h,c,dt)})}
const KINDS=['arms','clap','up'];
function sideline(dt){ // the ref follows the ball, everyone else waits for their turn
 const ph=G.phase,L=G.los,bx=['live','air','run','dead'].includes(ph)?ballPos.x:L+1.5,A=slot('ref');if(Math.abs(A.x-bx)>26){A.x=bx;A.z=-13.7}if(A.z<-15||A.z>-13)A.z=-13.7;walk(A,clamp(bx,-9,79),-13.7,dt,6.4);const st=A.sp>1.2;put(A,st?Math.atan2(A.vx,A.vz):Math.atan2(ballPos.x-A.x,ballPos.z-A.z),{pose:tdOn&&time-deadAt>.15?'td':ph==='pre'||ph==='live'?'ref':'stand',look:M(ballPos.x,1,ballPos.z,V)},dt,1);
 if(q>1||!QON()&&C.z-C.h*.6>-12.4)return;const c=L<35?18:52;[['s0',-3.4,-.35,'fold'],['s1',-1.7,.1,'stand'],['s2',1.2,-.2,'hips'],['b0',4.6,0,'hips'],['b1',6.1,.2,'fold']].forEach(([k,dx,dz,pose])=>{const S=slot(k);S.x=c+dx;S.z=-14.6+dz;S.vx=S.vz=S.sp=0;S.o=null;const up=ph==='dead'&&(k[0]==='s'?tdOn:/int|sack|safety/.test(how));const o={pose,look:M(ballPos.x,1,ballPos.z,V)},i=+k[1];if(up)cheering(o,KINDS[i],time-deadAt-.2-i*.17,2.6+i*.3);put(S,Math.atan2(ballPos.x-S.x,ballPos.z-S.z),o,dt,1)})}
const V=new V3(),QON=()=>!!(window.QBV&&QBV.on);
function players(al,dt){
 const ph=G.phase,L=G.los,eng=P&&QBP&&['pre','live','air','run','dead'].includes(ph);used=0;nsh=0;frame++;FIGURE.begin();act.forEach(A=>A.on=0);let nr=0;
 const ring=(A,c,s,pulse)=>{if(nr>=16)return;const q=s*(QON()?QBV.ring(A,cam):1)*(pulse?1+Math.sin(time*10)*.09:1);m4.makeScale(q,1,q);m4.setPosition(A.x,.035,A.z+(A.b.lagO||0)*PH);ringM.setMatrixAt(nr,m4);ringM.setColorAt(nr,tc.set(c));nr++};
 watchBall(dt);if(ph!=='title')TT.on=0;if(ph==='title')title(dt);
 else if(!eng){ // between plays: they jog back and catch their breath
  const hx=clamp(L-6,-7,66),w=G.home-G.away;['Q','X','Y','Z','C'].forEach((k,i)=>{const A=slot(k),a=i/5*2*PI+.5;A.dead=0;if(Math.hypot(A.x-hx,A.z)>22){A.x=hx-4;A.z=Math.sin(a)*3}walk(A,hx+Math.cos(a)*1.12,Math.sin(a)*1.12,dt,6.4);const inn=Math.atan2(hx-A.x,-A.z);const c={pose:ph==='final'?w<0?'sad':'hips':A.sp>.7?'stand':'huddle'};if(ph==='final'&&w>0)cheering(c,KINDS[i%3],time-phAt-i*.15,3.4+i*.35);put(A,A.sp>1?Math.atan2(A.vx,A.vz):inn,c,dt)});
  for(let i=0;i<5;i++){const k='D'+i,A=slot(k);relay(A,k);A.dead=0;const x=clamp(L+6,4,78)+Math.sin(i*2.1)*1.3,z=-8+i*4;if(Math.hypot(A.x-x,A.z-z)>22){A.x=x+4;A.z=z}walk(A,x,z,dt,6);const c={pose:A.b.gas>.22&&i%2===0?'gassed':['hips','breathe','stand'][i%3]};if(ph==='final'&&w<0)cheering(c,KINDS[i%3],time-phAt-i*.15,3.4+i*.35);put(A,A.sp>1?Math.atan2(A.vx,A.vz):-PI/2,c,dt)}}
 else{
  const dead=ph==='dead',t=time-deadAt,bad=dead&&/int|sack|safety/.test(how),qA=slot('Q'),cA=carr()?slot(carr()):null;if(!tdOn)CE=null;else if(!CE)celebrate();const bl=M(ballPos.x,ballPos.y,ballPos.z,look);
  const near=A=>{let b=null,m=1e9;act.forEach(B=>{if(!B.D||!B.on2)return;const d=Math.hypot(B.x-A.x,B.z-A.z);if(d<m){m=d;b=B}});return[b,m]};
  ['Q'].concat(IDS).forEach(id=>{const o=id==='Q'?QBP:OFF[id],A=slot(id),isC=carr()===id,mine=grab&&grab.k===id,lay=mine&&grab.dive&&(!dead||grab.s>=0)&&!(tdOn&&grab.s>1.3);let h=PI/2,c={look:bl};
   if(!lay&&CE&&!isC&&CE.m[id].come&&t>CE.m[id].wait){const m=CE.m[id];if(!m.go){m.go=1;A.fx=A.vx;A.fz=A.vz}A.dead=0;walk(A,cA.x+Math.sin(m.a)*m.r,cA.z+Math.cos(m.a)*m.r,dt,6)}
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
   if(isC&&(BALL.st==='held'||dead)&&!(CE&&CE.on)){if(!A.carrying){A.carrying=1;const[n]=near(A);if(!lay)A.b.side=n?((n.x-A.x)*Math.cos(dir)-(n.z-A.z)*Math.sin(dir)>0?-1:1):A.z>0?-1:1}if(!(mine&&grab.s>=0&&(lay||grab.s<.3))){c.hands='carry';c.look=null}if(ph==='run'){if(juke>jk0+.02)FEET.start(A,'hop',jukeDir);else if(stutter>st0+.02)FEET.start(A,'patter',A.b.side);FEET.tick(A,c,dt);c.burst=burst>0}jk0=juke;st0=stutter}else A.carrying=0;
   if(down){c.prone=1;c.down=t>.12?1:0;h=A.h;if(dead&&t>.75){c.prone=0}}
   if(dead&&!down){if(CE){if(!isC)h=mate(A,id,c,cA,dt);else if(CE.on||!lay&&(A.sp<2.4||t>1)&&!(mine&&grab.s<.35)){CE.on=true;h=scored(A,c,dt)}}else if(bad&&!isC)c.pose=A.sp<1?'sad':null;else if(A.sp<.8)c.pose=isC?A.b.gas>.2?'breathe':'stand':A.b.gas>.32&&IDS.indexOf(id)%2?'gassed':'hips'}
   if(lay)h=layout(A,c,dt);
   put(A,h,c,dt,isC||id==='Q');A.b.flags.forEach(F=>{if(!o.flagless)F.gone=0});
   if(!dead){if(ph==='run'){if(isC)ring(A,DEF.on?'#ff7a5c':'#ffffff',.78)}else if(DEF.on);else if(id!=='Q'){const hf=ph==='live'&&BALL.st==='qb'&&canHand(id);ring(A,hf?FLAG:o.esc?'#ffffff':COLORS[id],hf?.95:.76,hf)}else if(ph==='live'&&BALL.st==='qb'&&(aim?aim.bullet:nextBullet))ring(A,'#ff7a3d',.82)}});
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
   if(dead){if(A.sp<.8)h=A.h;c.pose=A.sp<1?'hips':null;if(o.hasFlag){c.prone=lunging&&t<.4?1:0;c.down=c.prone;if(t>.35)c.pose='flagup'}else if(o.state==='down'||lunging)c.prone=t<.6?1:0;else if(o.hasBall){if(!(grab&&grab.k===k&&grab.s<.4))c.hands='carry';c.pose='stand'}else if(tdOn)c.pose=A.sp<1?'sad':null;else if(bad&&t>.3&&A.sp<1&&!cheering(c,KINDS[+k[1]%3||0],t-.3-(+k[1]||0)*.12,1.7))c.pose='hips'}
   put(A,h,c,dt);if(DEF.on){if(o===DEF.me&&!dead)ring(A,'#9ff5e6',.92)}else if(k==='R'&&!dead&&(ph==='pre'||BALL.st==='qb'))ring(A,'#ff3b30',.84);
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
 const held=(A,mode)=>{const f=A.b.f;if(mode==='carry'&&grab&&grab.k===A.k&&grab.s>=0&&grab.s<(grab.dive?1.3:.3))mode='both';if(mode==='chest'||mode==='both'){f.palm(1,tv);f.palm(-1,tw);tv.add(tw).multiplyScalar(.5)}else if(mode==='carry'){const s=A.b.side,i=s>0?5:8;f.palm(s,tv);tw.set(s*.05,-.14,.085).applyQuaternion(f.q[i]).add(f.p[i]);tv.lerp(tw,.6);ax=tw.set(0,1,0).applyQuaternion(f.q[i]).clone()}else{f.palm(mode==='palm'?A.b.side:-1,tv);if(mode==='palm')ax=tw.set(0,1,0).clone()}tv.multiplyScalar(PH);key=A.k+(mode==='carry'?'c':mode==='palm'?'p':mode==='both'?'b':'');if(!ax)ax=mode==='cock'?new V3(Math.sin(A.b.h),.25,Math.cos(A.b.h)).normalize():new V3(Math.cos(A.b.h),.5,-Math.sin(A.b.h)).normalize()};
 if(loose){tumble(dt);tv.copy(ballPos);key='l'}
 else if(!eng&&ph!=='title')vis=false;
 else if(ph==='title'){if(TT.air){tv.copy(TT.p);ax=TT.d;key='a'}else held(slot(CATCH[TT.who][0]),TT.len-TT.hold<.5?'cock':'chest')}
 else if(ph==='pre'){const A=slot('C');tv.set(A.x+BALLX,.15,A.z);ax=new V3(1,0,0);key='g'}
 else if(BALL.st==='air'&&!(ph==='dead'&&(scorer||how==='int'))){const now=Math.max(0,T-DT+al*DT),f=clamp((now-BALL.t0)/BALL.T,0,1);let hand=null;if(grab&&grab.ball===BALL&&ph==='air'){const b=slot(grab.k).b.f;b.palm(1,sp0);b.palm(-1,ss0);sp0.add(ss0).multiplyScalar(.5*PH);hand=sp0}tv.copy(FLIGHT.step(BALL,now,ballPos,1.85,hand));ax=FLIGHT.dir();key='a';landM.visible=ph==='air';landM.position.set(G.los+BALL.to[1],.045,BALL.to[0]-12.5);const q=.55+(1-f)*1.4;landM.scale.set(q,1,q);landM.material.opacity=.2+.6*f}
 else{const dB=ph==='dead'&&DEFS.findIndex(d=>d.hasBall),I=dB>=0&&dB!==false?slot('D'+dB):null;if(I)held(I,'carry');else if(BALL.st==='held'||scorer)held(slot(BALL.holder||scorer),CE&&CE.palm?'palm':'carry');else held(slot('Q'),aim?'cock':'chest')}
 ballL.visible=ballH.visible=vis;if(!vis){ballM.visible=trailM.visible=false;holdKey='';return}
 if(key!==holdKey){if(holdKey&&key!=='a'&&key!=='l'&&key!=='g'){blendFrom.copy(ballPos);blendT=0}else blendT=9;holdKey=key}
 blendT+=dt;const bd=holdKey[0]==='Q'&&time-snapAt<.3?.24:.13;if(blendT<bd){const f=ss(0,1,blendT/bd);tv.lerpVectors(blendFrom,tv.clone(),f);if(bd>.2)tv.y+=Math.sin(f*PI)*.35}
 ballPos.copy(tv);ballM.visible=true;ballM.position.copy(ballPos);glowK=damp(glowK,G.phase==='air'?1.5:1,6,dt);ballL.position.set(ballPos.x,.05,ballPos.z);ballL.scale.set((3+ballPos.y*.8)*glowK,1,(3+ballPos.y*.8)*glowK);ballL.material.opacity=glowK*.62/(1+ballPos.y*.18);ballH.position.copy(ballPos);ballH.quaternion.copy(cam.quaternion);ballH.scale.setScalar(1.35*glowK);
 if(loose);else if(ax&&key==='a'){spin+=dt*24;ballM.quaternion.setFromUnitVectors(UP,ax).multiply(tq.setFromAxisAngle(UP,spin))}else if(ax){tq.setFromUnitVectors(UP,ax);ballM.quaternion.slerp(tq,1-Math.exp(-(key.slice(-1)==='b'?11:25)*dt))}else{ballV.subVectors(ballPos,prevB);if(ballV.lengthSq()>1e-6)ballM.quaternion.setFromUnitVectors(UP,ballV.normalize());spin+=dt*24;ballM.quaternion.multiply(tq.setFromAxisAngle(UP,spin))}
 const fly=key==='a'&&ph==='air',tr=FLIGHT.trail(fly,dt);trailM.visible=!!tr;if(tr){strip(trailM,0,tr,.17);trailM.material.uniforms.o.value=damp(trailM.material.uniforms.o.value,fly?1:0,10,dt)}else trailM.material.uniforms.o.value=0}
function aiming(){const on=!!(aim&&G.phase==='live'&&BALL.st==='qb');dotM.visible=retM.visible=on;if(!on)return;const to=aimTarget(aim),f0=QBP.pos,ar=ballArc(f0,to,aim.bullet),back=to[1]<f0[1]-1,c=back?(G.rushOn?'#ffffff':'#ff7a64'):aim.bullet?'#ff7a3d':'#ffffff';dotM.visible=!back;
 for(let i=0;i<16;i++){const f=(i+time*1.8%1)/16,s=.55+.6*f;m4.makeScale(s,s,s);m4.setPosition(G.los+lerp(f0[1],to[1],f),lerp(2.4,.8,f)+ar.apex/8*1.5*4*f*(1-f),lerp(f0[0],to[0],f)-12.5);dotM.setMatrixAt(i,m4)}dotM.instanceMatrix.needsUpdate=true;dotM.material.color.set(c);retM.material.color.set(c);retM.position.set(G.los+to[1],.06,to[0]-12.5);const q=1+Math.sin(time*9)*.05;retM.scale.set(q,1,q)}

// ===== the letters over the receivers =====
const proj=(x,y,z)=>{tv.set(x,y,z).project(cam);return[(tv.x+1)/2*W2,(1-tv.y)/2*H2]};let tagA=0;
function overlay(dt){lx.setTransform(DPR,0,0,DPR,0,0);lx.clearRect(0,0,W2,H2);if(DEF.on){tagA=0;return DEF.mark(lx,proj,W2,H2,time,'#9ff5e6')}const ph=G.phase,on=P&&QBP&&(ph==='pre'||ph==='live'&&BALL.st==='qb');tagA=damp(tagA,on?1:0,on?9:14,dt);if(!P||!QBP||tagA<.02||!['pre','live','air','run'].includes(ph))return;
 const r=clamp(H2/40,9.5,16),qb=QON();IDS.forEach(id=>{const A=slot(id);let x,y,s=r;if(qb)[x,y,s]=QBV.tag(proj,A,cam,W2,H2,r);else{const p=proj(A.x-.95,1,A.z);x=p[0]-r*.75;y=p[1]}
  lx.globalAlpha=tagA;lx.fillStyle='#0a1a2c';lx.beginPath();lx.arc(x,y,s*1.12,0,7);lx.fill();lx.lineWidth=s*.17;lx.strokeStyle=COLORS[id];lx.stroke();lx.fillStyle=COLORS[id];lx.font=`800 ${s*1.6}px "Barlow Condensed","Arial Narrow",sans-serif`;lx.textAlign='center';lx.textBaseline='middle';lx.fillText(DL(id),x,y+s*.05)});lx.globalAlpha=1}

// ===== frame =====
let perfN=0,perfT=0,q=0,qPrev=0,qHold=false;const QS=[1,.75,.58];
function sizeGL(){const lim=Math.sqrt(3.8e6/(W2*H2));ren.setPixelRatio(Math.min(DPR,2,Math.max(1,lim))*QS[q]);ren.setSize(W2,H2,false)}
function setQ(n){q=n;const m=q>1?1024:2048;if(sun.shadow.mapSize.x!==m){sun.shadow.mapSize.set(m,m);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}sizeGL()}
// slow frames: draw fewer pixels. If that doesn't help, the screen itself is capped, so go back to full sharpness
function perf(dt){if(qHold||document.hidden||dt>.09)return;perfN++;perfT+=dt;if(perfN<90)return;const a=perfT/perfN;perfN=perfT=0;if(qPrev&&a>qPrev*.93){qHold=true;setQ(q-1);return}if(a>.0235&&q<QS.length-1){qPrev=a;setQ(q+1)}else qPrev=0}
const ray=new T3.Raycaster(),plane=new T3.Plane(new V3(0,1,0),-.75);
window.SCENE={
 init(){ren=new T3.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});ren.shadowMap.enabled=true;ren.shadowMap.type=T3.PCFSoftShadowMap;lay=$('#lay');lx=lay.getContext('2d');scn=new T3.Scene();cam=new T3.PerspectiveCamera(FOV,1,2,900);
  sun=new T3.DirectionalLight('#a9c4ff',2.75);sun.castShadow=true;fill=new T3.HemisphereLight('#7f9fe6','#7a5238',1.4);warm=new T3.DirectionalLight('#ff9d52',1.15);warm.position.set(-.3,.55,1);scn.add(warm);FIGURE.uni.uRim.value.set('#a9d8ff');FIGURE.uni.uRimK.value=.9;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{near:20,far:100});sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;sun.shadow.radius=2.5;scn.add(sun,sun.target,fill);
  scn.background=new T3.Color('#0b1630');grass();FIGURE.build(scn);marks();park();if(window.WORLD)WORLD.build(scn,ren,T3);ready=true;cv.addEventListener('webglcontextlost',e=>e.preventDefault())},
 fontsReady(){paintField();FIGURE.numbers()},
 resize(){if(!ready)return;const s=$('#stage');W2=Math.max(1,s.clientWidth);H2=Math.max(1,s.clientHeight);DPR=Math.min(2.5,devicePixelRatio||1);lay.width=Math.round(W2*DPR);lay.height=Math.round(H2*DPR);cam.aspect=W2/H2;cam.updateProjectionMatrix();cut=true;q=0;qPrev=0;qHold=false;perfN=perfT=0;setQ(0)},
 before(){IDS.forEach(i=>{const o=OFF[i];if(o)o._p=o.pos.slice()});if(QBP)QBP._p=QBP.pos.slice();DEFS.forEach(d=>d._p=d.pos.slice());if(RUSH)RUSH._p=RUSH.pos.slice()},
 pickGround(nx,ny){ray.setFromCamera(new T3.Vector2(nx*H2/W2*2-1,1-ny*2),cam);const h=ray.ray.intersectPlane(plane,tv)||tv;return[h.z+12.5,h.x-G.los]}, // measured at waist height, because people tap bodies
 render(rdt,gdt,al){if(!ready)return;const ph=G.phase;
  if(ph==='dead'&&wasPh!=='dead'){deadAt=time;const p=pending;how=p?p.type:'';loose=null;pulled=null;if(flash>0){tdOn=true;flash=0;shake=5;if(!CARRIER)scorer=IDS.slice().sort((a,b)=>dist(OFF[a].pos,BALL.to)-dist(OFF[b].pos,BALL.to))[0];const c=OFF[carr()]?OFF[carr()].pos:QBP.pos;crumb(G.los+c[1],c[0]-12.5,5,0,26,4);glow(G.los+c[1],1.2,c[0]-12.5,46,8,1.5,.85);glow(G.los+c[1],1,c[0]-12.5,26,6,1.3,.7,'#ffb765')}
   if(wasPh==='air'||wasPh==='live'&&how==='inc'){landed();if(how==='inc'){drop();FX.length=0}}else grab=null;if(p&&/gain|sack|safety/.test(how)&&!(grab&&grab.dive))hitT=.07;if(window.LSND&&act.get(carr()||'Q'))LSND.breath(.5+act.get(carr()||'Q').b.gas,.7);if(p)try{if(IS_TOUCH&&navigator.vibrate)navigator.vibrate(p.type==='gain'?18:[25,40,25])}catch(e){}}
  if(ph==='run'&&wasPh==='air')landed();
  if(ph!=='dead'){if(ph!=='call')loose=null;tdOn=false;scorer=null;how=''}
  if(ph==='live'&&wasPh==='pre')snapAt=time;if(ph==='air'&&wasPh==='live'){thrT=0;thrTo=BALL.to} // a quick catch replaces BALL while he is still following through
  if(ph!==wasPh&&(ph==='title'||wasPh==='title')){cut=true;fresh();act.forEach(A=>{if(wasPh==='title'){A.x=-999;A.b.fresh=1}})}if(ph==='call'&&wasPh==='final')fresh();if(ph==='call'&&wasPh!=='call')stampWear();const lv=ph==='live'||ph==='air'||ph==='run'||ph==='dead';act.forEach(A=>{A.b.live=lv;A.b.focus=A.k===(carr()||'Q')});if((ph==='call'||ph==='pre')&&wasPh!==ph&&Math.abs(C.x-G.los-8)>(ph==='call'?22:12))cut=true;if(ph!==wasPh)phAt=time;wasPh=ph;
  if(hitT>0)hitT-=rdt;const slow=ph==='dead'&&hitT>0?.3:1,dt=Math.min(.05,(['live','air','run','dead'].includes(ph)?gdt:rdt)*slow);time+=dt;thrT+=dt;
  if(P!==routeP)buildRoutes();const pre=ph==='pre';routeG.visible=!DEF.on&&(pre||ph==='live'&&time-snapAt<.35);routeG.position.x=G.los;RT.forEach(m=>{m.material.uniforms.r.value=(time-routeAt)*34;m.material.uniforms.t.value=time;m.material.uniforms.o.value=pre?.95:clamp(1-(time-snapAt)/.35,0,1)});
  const play=['pre','live','air','run','dead'].includes(ph);losM.visible=play;ltgM.visible=(play||ph==='call')&&G.line===35&&G.mode!=='pat'&&!G.practice;losM.position.x=G.los;ltgM.position.x=35;
  players(al,dt);ball(al,dt);aiming();particles(dt);const qcut=cut;moveCam(rdt);if(window.QBV)QBV.frame({cam,sun,SUN,dt:rdt,cut:qcut,W:W2,H:H2,fov:FOV,near:2,td:tdOn,carrier:carr(),ballPos,loose,slot,time});if(window.WORLD)WORLD.update(rdt,time,{phase:ph,ballPos,td:tdOn,cam,qb:QON()});perf(rdt);ren.render(scn,cam);overlay(rdt)}};
SCENE.dbg={C,F,get cele(){return CE},set move(m){bag=[m];lastMove=''},get grab(){return grab},get loose(){return loose},act,slot,get cam(){return cam},get ren(){return ren},ballPos,get time(){return time},cut(){cut=true}};
})();
