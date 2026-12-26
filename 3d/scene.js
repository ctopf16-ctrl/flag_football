// The 3D stadium, players, ball, camera and effects. It only reads the game state from engine.js and never changes a rule.
// World units are yards: x = yard line (own goal 0, midfield 35, their goal 70), z = across the field (-12.5 is the far sideline), y = up.
(function(){
const T3=THREE,{Vector3:V3,Object3D:O3}=T3,PI=Math.PI,PH=1.5,MAXP=30;
const lerp=(a,b,t)=>a+(b-a)*t,damp=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt)),wrap=a=>{while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a},easeOut=t=>1-Math.pow(1-t,3),back=t=>{const c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
let ren,scn,cam,sun,hemi,sky,W2=1,H2=1,DPR=1,lay,lx,time=0,ready=false,vdt=0;
const U={time:{value:0},hype:{value:0},sunCol:{value:new T3.Color('#fff')},rim:{value:new T3.Color('#ffd9a0')},detail:{value:null}};

// ===== time of day: a quick game is late afternoon, season games move through the day, the Flag Bowl is under the lights =====
const LOOK={
 day:{sun:'#fff3d8',si:3.0,dir:[-.45,1,.42],top:'#3f9fe0',hor:'#cfeefa',low:'#e9f6ea',hs:'#cfeaff',hg:'#5f8f58',hi:1.55,fog:'#cdeaf0',rim:'#ffffff',lamp:0,crowd:1},
 gold:{sun:'#ffd9a0',si:3.3,dir:[-.95,.78,.34],top:'#4a9ccc',hor:'#ffd9a3',low:'#ffe9c4',hs:'#cfe6f2',hg:'#6f8a4a',hi:1.35,fog:'#f3dcb6',rim:'#ffcf8a',lamp:0,crowd:1},
 dusk:{sun:'#ffb68a',si:3.1,dir:[-1.05,.6,.3],top:'#38507f',hor:'#ff9d74',low:'#ffc79a',hs:'#b9b6de',hg:'#54705a',hi:2.0,fog:'#d99a86',rim:'#ffb18a',lamp:.8,crowd:.85},
 night:{sun:'#eaf4ff',si:2.35,dir:[-.35,1,.5],top:'#06121f',hor:'#14384a',low:'#1d4a55',hs:'#86aede',hg:'#1f4a48',hi:.62,fog:'#0f2c38',rim:'#d9f1ff',lamp:1,crowd:.7}};
let lookNow='';
function setLook(n){if(n===lookNow)return;lookNow=n;const L=LOOK[n];sun.color.set(L.sun);sun.intensity=L.si;sunDir.set(...L.dir).normalize();hemi.color.set(L.hs);hemi.groundColor.set(L.hg);hemi.intensity=L.hi;
 sky.material.uniforms.top.value.set(L.top);sky.material.uniforms.hor.value.set(L.hor);sky.material.uniforms.low.value.set(L.low);sky.material.uniforms.sunC.value.set(L.sun);sky.material.uniforms.night.value=n==='night'?1:0;sky.material.uniforms.dir.value.copy(n==='night'?new V3(0,-1,0):sunDir);
 scn.fog.color.set(L.fog);U.rim.value.set(L.rim);lampMat.color.set(L.lamp?'#ffffff':'#c9d3cf');glows.forEach(g=>g.visible=L.lamp>0);glowMat.opacity=L.lamp*.55;$('#lay').dataset.look=n}
const sunDir=new V3(-1,.8,.3).normalize();let lampMat,glowMat;const glows=[];
function wantLook(){if(!G.season)return'gold';if(G.season.kind==='final')return'night';if(G.season.kind==='semi')return'dusk';const p=SEAS.players[G.season.pid],w=p?p.season.week:0;return['day','gold','day','dusk','gold','day','dusk'][Math.min(6,w)]}

// ===== geometry helpers =====
function merge(list){const ps=[],ns=[],us=[];list.forEach(g=>{g=g.index?g.toNonIndexed():g;ps.push(...g.attributes.position.array);ns.push(...g.attributes.normal.array);if(g.attributes.uv)us.push(...g.attributes.uv.array)});const o=new T3.BufferGeometry();o.setAttribute('position',new T3.Float32BufferAttribute(ps,3));o.setAttribute('normal',new T3.Float32BufferAttribute(ns,3));if(us.length===ps.length/3*2)o.setAttribute('uv',new T3.Float32BufferAttribute(us,2));return o}
const at=(g,x,y,z,sx,sy,sz)=>{if(sx!=null)g.scale(sx,sy==null?sx:sy,sz==null?sx:sz);g.translate(x||0,y||0,z||0);return g};
const box=(w,h,d,x,y,z)=>at(new T3.BoxGeometry(w,h,d),x,y,z);
function cvs(w,h,f,o){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());if(o&&o.rep){t.wrapS=t.wrapT=T3.RepeatWrapping}return t}
// soft light edge on characters so they stand out from the grass
function rimMat(m,k){m.onBeforeCompile=s=>{s.uniforms.uRim=U.rim;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uRim;').replace('#include <opaque_fragment>',`float rf=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),2.6);outgoingLight+=uRim*rf*${k.toFixed(2)};\n#include <opaque_fragment>`)};return m}

// ===== field =====
let fieldTex,fieldKey='',FX0=-13,FX1=83,FZ=15.5;
function paintField(){
 const key=[UNI.hn,UNI.an,UNI.hz,UNI.az,UNI.hc].join('|');if(key===fieldKey)return;fieldKey=key;
 const c=fieldTex.image,g=c.getContext('2d'),k=c.width/(FX1-FX0),X=x=>(x-FX0)*k,Z=z=>(z+FZ)*k,w=c.width,h=c.height;
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle='#58a94f';g.fillRect(0,0,w,h);
 for(let x=-15;x<85;x+=5){g.fillStyle=Math.floor(x/5)%2?'#55a64e':'#69b85a';g.fillRect(X(x),0,5*k+1,h)}
 const ez=(x,col,word,rot)=>{g.fillStyle=col;g.fillRect(X(x),Z(-12.5),10*k,25*k);g.save();g.beginPath();g.rect(X(x),Z(-12.5),10*k,25*k);g.clip();
  g.globalAlpha=.1;g.fillStyle='#fff';for(let i=-30;i<30;i+=3){g.beginPath();g.moveTo(X(x),Z(i));g.lineTo(X(x+10),Z(i+10));g.lineTo(X(x+10),Z(i+11.5));g.lineTo(X(x),Z(i+1.5));g.fill()}
  g.globalAlpha=.95;g.translate(X(x+5),Z(0));g.rotate(rot);let s=6.4*k;g.font=`${s}px "Bowlby One"`;const m=g.measureText(word).width;if(m>21.5*k)s*=21.5*k/m;g.font=`${s}px "Bowlby One"`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(word,0,s*.03);g.restore()};
 ez(-10,UNI.hz===UNI0.hz?'#2450b8':mixC(UNI.off.j,'#0b1a14',.18),UNI.hn,-PI/2);ez(GOAL,UNI.az===UNI0.az?'#c42f2f':mixC(UNI.def.j==='#eeeeee'?UNI.def.s:UNI.def.j,'#0b1a14',.18),UNI.an,PI/2);
 // chalk
 const chalk=(x,z,a,b,o)=>{g.globalAlpha=o||.92;g.fillStyle='#fbfff8';g.fillRect(X(x),Z(z),a*k,b*k)};
 chalk(-10.5,-13.1,91,.6,1);chalk(-10.5,12.5,91,.6,1);chalk(-10.5,-13.1,.5,26.2,1);chalk(80,-13.1,.5,26.2,1);
 for(let x=0;x<=70;x+=5){const gl=x===0||x===70;chalk(x-(gl?.16:.07),-12.5,gl?.32:.14,25,gl?1:.86)}
 for(let x=1;x<70;x++)if(x%5){[-12.3,-3.7,3.1,11.7].forEach(z=>chalk(x-.05,z,.1,.6,.75))}
 g.globalAlpha=.95;g.fillStyle='#fbfff8';g.textAlign='center';g.textBaseline='middle';g.font=`${2.5*k}px "Bowlby One"`;
 for(let x=10;x<70;x+=10){if(Math.abs(x-35)<3)continue;const n=String(x<=35?x:70-x);[-9.2,9.4].forEach(z=>{g.fillText(n[0],X(x-1.25),Z(z));g.fillText(n[1],X(x+1.25),Z(z));const d=x<35?-1:1;g.beginPath();g.moveTo(X(x+d*2.6),Z(z-.45));g.lineTo(X(x+d*3.4),Z(z));g.lineTo(X(x+d*2.6),Z(z+.45));g.fill()})}
 // midfield mark
 g.save();g.translate(X(35),Z(0));g.globalAlpha=.97;g.fillStyle='#10392d';g.beginPath();g.arc(0,0,4.1*k,0,7);g.fill();g.lineWidth=.3*k;g.strokeStyle='#fbfff8';g.stroke();
 g.fillStyle='#ffd91a';g.beginPath();[[-2.7,-1.75],[3.1,-1.75],[2.1,0],[3.1,1.75],[-2.7,1.75]].forEach((p,i)=>i?g.lineTo(p[0]*k,p[1]*k):g.moveTo(p[0]*k,p[1]*k));g.fill();
 g.fillStyle='#10392d';g.font=`${1.55*k}px "Bowlby One"`;g.fillText('FLAG',-.25*k,-.72*k);g.fillText('BOWL',-.25*k,.85*k);g.restore();
 // wear and mottling so it doesn't look like a flat plane
 g.globalAlpha=1;let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
 for(let i=0;i<2600;i++){g.fillStyle=rnd()<.5?'rgba(20,70,30,.05)':'rgba(230,255,170,.045)';const s=(.4+rnd()*2.2)*k;g.beginPath();g.ellipse(rnd()*w,rnd()*h,s,s*(.3+rnd()*.5),rnd()*3,0,7);g.fill()}
 fieldTex.needsUpdate=true}

function stadium(){
 // turf detail that tiles every few yards
 U.detail.value=cvs(256,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);for(let i=0;i<5200;i++){const v=Math.random();g.strokeStyle=v<.5?`rgba(0,0,0,${.1+v*.22})`:`rgba(255,255,255,${(v-.4)*.28})`;g.lineWidth=1+Math.random();const x=Math.random()*w,y=Math.random()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+(Math.random()-.5)*5,y-3-Math.random()*8);g.stroke()}},{rep:1});U.detail.value.colorSpace='';
 const grass=m=>{m.onBeforeCompile=s=>{s.uniforms.uDet=U.detail;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vGr;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGr=(modelMatrix*vec4(position,1.)).xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vGr;uniform sampler2D uDet;').replace('#include <color_fragment>','#include <color_fragment>\nfloat gd=texture2D(uDet,vGr*.42).r*.6+texture2D(uDet,vGr.yx*.13).r*.4;diffuseColor.rgb*=.74+gd*.6;')};return m};
 const big=Math.min(4096,ren.capabilities.maxTextureSize),fw=FX1-FX0;
 fieldTex=cvs(big,Math.round(big*FZ*2/fw),()=>{});const field=new T3.Mesh(new T3.PlaneGeometry(fw,FZ*2),grass(new T3.MeshLambertMaterial({map:fieldTex})));field.rotation.x=-PI/2;field.position.set((FX0+FX1)/2,0,0);field.receiveShadow=true;scn.add(field);
 const lawn=new T3.Mesh(new T3.PlaneGeometry(420,300),grass(new T3.MeshLambertMaterial({color:'#62ad55'})));lawn.rotation.x=-PI/2;lawn.position.set(35,-.06,0);lawn.receiveShadow=true;scn.add(lawn);
 // running track on both sides
 const trk=cvs(64,256,(g,w,h)=>{g.fillStyle='#c4583a';g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.85)';for(let i=0;i<=5;i++)g.fillRect(0,i*(h-3)/5,w,3)});
 [-20,20].forEach(z=>{const m=new T3.Mesh(new T3.PlaneGeometry(200,7),new T3.MeshLambertMaterial({map:trk}));m.rotation.x=-PI/2;m.position.set(35,-.03,z);m.receiveShadow=true;scn.add(m)});
 // bleachers on the far side
 const rows=8,len=78,st=[],sb=[];for(let r=0;r<rows;r++){st.push(box(len,.55+r*.62,1.15,35,(.55+r*.62)/2,-28.2-r*1.15));sb.push(box(len,.12,.55,35,.62+r*.62+.32,-28.35-r*1.15))}
 const steel=new T3.Mesh(merge(st),new T3.MeshLambertMaterial({color:'#8fa39b'})),seats=new T3.Mesh(merge(sb),new T3.MeshLambertMaterial({color:'#e8efe9'}));steel.receiveShadow=seats.receiveShadow=true;scn.add(steel,seats);
 const wall=new T3.Mesh(merge([box(len+3,1.9,.3,35,.95,-26.6)]),new T3.MeshLambertMaterial({color:'#185041'}));wall.receiveShadow=true;scn.add(wall);
 const ban=cvs(2048,64,(g,w,h)=>{g.fillStyle='#185041';g.fillRect(0,0,w,h);g.font='44px "Bowlby One"';g.textBaseline='middle';const t=['FLAG BOWL','PULL THE FLAG','SATURDAY LEAGUE','GO DEEP'];let x=20,i=0;while(x<w){const s=t[i++%4];g.fillStyle=i%2?'#ffd91a':'#ffffff';g.fillText(s,x,h/2+2);x+=g.measureText(s).width+70}});
 const bm=new T3.Mesh(new T3.PlaneGeometry(len+2,1.7),new T3.MeshLambertMaterial({map:ban}));bm.position.set(35,.98,-26.43);scn.add(bm);bannerTex=ban;
 crowd(rows,len);
 // behind each end zone: a padded wall, a warm-up strip and a standing crowd
 const ew=new T3.Mesh(merge([box(.35,1.3,44,-19.5,.65,-1),box(.35,1.3,44,89.5,.65,-1)]),new T3.MeshLambertMaterial({color:'#185041'}));ew.castShadow=ew.receiveShadow=true;scn.add(ew);
 [[-19.3,PI/2],[89.3,-PI/2]].forEach(([x,ry])=>{const m=new T3.Mesh(new T3.PlaneGeometry(43,1.15),new T3.MeshLambertMaterial({map:ban}));m.position.set(x,.68,-1);m.rotation.y=ry;scn.add(m)});
 [-22.5,92.5].forEach(x=>{const m=new T3.Mesh(new T3.PlaneGeometry(5.6,46),new T3.MeshLambertMaterial({color:'#c9b48a'}));m.rotation.x=-PI/2;m.position.set(x,-.02,-1);m.receiveShadow=true;scn.add(m)});
 const mats=[];[[84.8,-7],[84.8,1],[84.8,8],[-14.8,-6],[-14.8,3]].forEach(([x,z])=>{for(let i=0;i<4;i++)mats.push(at(new T3.ConeGeometry(.24,.62,12),x+(i%2)*.9,.31,z+i*.95))});const cone=new T3.Mesh(merge(mats),new T3.MeshLambertMaterial({color:'#ff6a2b'}));cone.castShadow=true;scn.add(cone);
 // trees and hills
 const tr=[],N=130;for(let i=0;i<N;i++){const s=i<72?0:i<100?1:2;let x,z;if(s===0){x=-55+i*2.6+Math.random()*2;z=-46-Math.random()*22}else if(s===1){x=-34-Math.random()*26;z=-40+Math.random()*62}else{x=106+Math.random()*26;z=-40+Math.random()*62}tr.push([x,z,2.6+Math.random()*2.6])}
 const leaf=new T3.InstancedMesh(new T3.IcosahedronGeometry(1,1),new T3.MeshLambertMaterial({flatShading:true}),N*3),bark=new T3.InstancedMesh(new T3.CylinderGeometry(.22,.34,1,6),new T3.MeshLambertMaterial({color:'#6b4b34'}),N),o=new O3(),cl=['#3f8f4a','#5aa04a','#7fae45','#d9a53a','#c9773a','#2f7f4f'].map(c=>new T3.Color(c));
 tr.forEach(([x,z,s],i)=>{o.rotation.set(0,Math.random()*6,0);o.position.set(x,s*.7,z);o.scale.set(s*.4,s*1.5,s*.4);o.updateMatrix();bark.setMatrixAt(i,o.matrix);const c=cl[Math.random()<.72?Math.floor(Math.random()*3):3+Math.floor(Math.random()*3)];
  [[0,1.9,0,1.15],[.65,1.35,.35,.8],[-.6,1.45,-.3,.85]].forEach((q,j)=>{o.position.set(x+q[0]*s,s*q[1],z+q[2]*s);o.scale.setScalar(s*q[3]);o.updateMatrix();leaf.setMatrixAt(i*3+j,o.matrix);leaf.setColorAt(i*3+j,c)})});scn.add(leaf,bark);
 [[-40,-130,60,16,'#6fa57f'],[40,-150,85,24,'#86b59a'],[130,-135,64,18,'#79ad8b'],[-90,-90,50,15,'#7fb08c'],[170,-80,55,17,'#8ab59b']].forEach(q=>{const m=new T3.Mesh(new T3.SphereGeometry(1,24,12,0,PI*2,0,PI/2),new T3.MeshLambertMaterial({color:q[4]}));m.position.set(q[0],-2,q[1]);m.scale.set(q[2],q[3],q[2]*.5);scn.add(m)});
 // light towers
 lampMat=new T3.MeshBasicMaterial({color:'#fff'});glowMat=new T3.MeshBasicMaterial({map:cvs(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(235,245,255,.5)');r.addColorStop(1,'rgba(235,245,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}),transparent:true,depthWrite:false,blending:T3.AdditiveBlending,fog:false});
 const poles=[],lamps=[];[[-6,-39],[22,-40],[48,-40],[76,-39],[-16,24.5],[86,24.5]].forEach(([x,z])=>{poles.push(at(new T3.CylinderGeometry(.16,.28,17,8),x,8.5,z),box(5,.18,.2,x,16.3,z),box(5,.18,.2,x,17.5,z));for(let i=0;i<4;i++)for(let j=0;j<2;j++)lamps.push(box(.85,.75,.25,x-1.8+i*1.2,16.35+j*1.2,z+(z<0?.25:-.25)));
  const g=new T3.Mesh(new T3.PlaneGeometry(15,11),glowMat);g.position.set(x,17,z+(z<0?.6:-.6));scn.add(g);glows.push(g)});
 const pm=new T3.Mesh(merge(poles),new T3.MeshLambertMaterial({color:'#dfe7e2'}));pm.castShadow=false;scn.add(pm,new T3.Mesh(merge(lamps),lampMat));
 // pennants between the far towers
 const pen=[],pc=['#ffd91a','#ff5638','#ffffff','#8fdcf5'],pi=new T3.InstancedMesh((()=>{const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute([-.42,0,0,.42,0,0,0,-1,0],3));g.setAttribute('normal',new T3.Float32BufferAttribute([0,0,1,0,0,1,0,0,1],3));return g})(),new T3.MeshLambertMaterial({side:T3.DoubleSide}),84);
 for(let i=0;i<84;i++){const x=-6+i*(82/84),f=((i*3/84)%1);o.position.set(x,10.4-Math.sin(f*PI)*2.4,-38.6);o.rotation.set(0,0,0);o.scale.setScalar(1);o.updateMatrix();pi.setMatrixAt(i,o.matrix);pi.setColorAt(i,new T3.Color(pc[i%4]))}scn.add(pi);
 // pylons, benches, coolers, spare balls
 const py=[];[0,70,-10,80].forEach(x=>[-12.7,12.7].forEach(z=>py.push(box(.3,.95,.3,x,.47,z))));const pyl=new T3.Mesh(merge(py),new T3.MeshLambertMaterial({color:'#ff6a2b'}));pyl.castShadow=true;scn.add(pyl);
 const bn=[],bl=[];[[22,-15.6],[29,-15.6],[42,-15.6],[49,-15.6]].forEach(([x,z])=>{bn.push(box(5,.12,.6,x,.62,z));bl.push(box(.14,.6,.5,x-2.1,.3,z),box(.14,.6,.5,x+2.1,.3,z))});const b1=new T3.Mesh(merge(bn),new T3.MeshLambertMaterial({color:'#f2f6f2'})),b2=new T3.Mesh(merge(bl),new T3.MeshLambertMaterial({color:'#5a6b64'}));b1.castShadow=true;scn.add(b1,b2);
 const cool=new T3.Mesh(merge([at(new T3.CylinderGeometry(.42,.38,.95,14),25.5,.47,-15.7),at(new T3.CylinderGeometry(.42,.38,.95,14),45.5,.47,-15.7)]),new T3.MeshLambertMaterial({color:'#ff6a2b'}));cool.castShadow=true;scn.add(cool);
 // scoreboard past the far end zone corner
 boardC=document.createElement('canvas');boardC.width=1024;boardC.height=448;boardT=new T3.CanvasTexture(boardC);boardT.colorSpace=T3.SRGBColorSpace;
 const bd=new T3.Group();bd.add(new T3.Mesh(merge([box(17,7.6,.6,0,9.4,0),box(.6,6,.5,-6,3,0),box(.6,6,.5,6,3,0)]),new T3.MeshLambertMaterial({color:'#10392d'})));const face=new T3.Mesh(new T3.PlaneGeometry(16.2,7.08),new T3.MeshBasicMaterial({map:boardT}));face.position.set(0,9.4,.32);bd.add(face);bd.position.set(99,0,-27);bd.rotation.y=-.6;scn.add(bd)}
let bannerTex,boardC,boardT,boardKey='';
function paintBoard(){const k=[UNI.hn,UNI.an,G.home,G.away,G.q,Math.ceil(G.clock),G.ot].join();if(k===boardKey)return;boardKey=k;const g=boardC.getContext('2d');g.fillStyle='#0a2a20';g.fillRect(0,0,1024,448);g.textAlign='center';g.textBaseline='middle';
 [[UNI.hn,G.home,UNI.off.j,250],[UNI.an,G.away,UNI.def.j,774]].forEach(([n,s,c,x])=>{g.fillStyle=c;g.fillRect(x-190,34,380,84);g.fillStyle=cdist(c,'#ffffff')<150?'#12291f':'#fff';g.font='54px "Bowlby One"';g.fillText(n,x,80,360);g.fillStyle='#ffd91a';g.font='190px "Bowlby One"';g.fillText(String(s),x,245)});
 g.fillStyle='#fff';g.font='56px "Bowlby One"';g.fillText(G.ot?'OVERTIME':`Q${Math.min(4,G.q)}  ${fmt(G.clock)}`,512,392);boardT.needsUpdate=true}

function crowd(rows,len){
 const N=700,o=new O3(),bg=merge([at(new T3.CapsuleGeometry(.26,.42,2,6),0,.5,0)]),hg=new T3.SphereGeometry(.2,7,5);hg.translate(0,1.12,0);
 const mk=()=>{const m=new T3.MeshLambertMaterial();m.onBeforeCompile=s=>{s.uniforms.uT=U.time;s.uniforms.uH=U.hype;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT,uH;').replace('#include <begin_vertex>','#include <begin_vertex>\nfloat cp=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9,78.2)))*43758.5)*6.283;transformed.y+=abs(sin(uT*(5.+sin(cp)*1.2)+cp))*(.05+uH*.62);transformed.x+=sin(uT*1.7+cp)*.05;')};return m};
 const b=new T3.InstancedMesh(bg,mk(),N),h=new T3.InstancedMesh(hg,mk(),N);crowdM=[b,h];const c=new T3.Color();
 for(let i=0;i<N;i++){const r=Math.floor(Math.random()*rows),e=i>=560;if(e){const R=i%2;o.position.set((R?91:-21)+(R?1:-1)*(i%4>1?1.2:0),.45,-20+Math.random()*36);o.rotation.y=(R?-1:1)*PI/2+(Math.random()-.5)*.6}else{o.position.set(-3+Math.random()*(len-2),.95+r*.62,-28.35-r*1.15);o.rotation.y=(Math.random()-.5)*.5}const s=(e?1.15:.92)+Math.random()*.3;o.scale.set(s,s,s);o.updateMatrix();b.setMatrixAt(i,o.matrix);h.setMatrixAt(i,o.matrix);h.setColorAt(i,c.set(SKINS[i%5]))}
 b.frustumCulled=h.frustumCulled=false;scn.add(b,h);paintCrowd()}
let crowdM,crowdKey='';function paintCrowd(){const k=UNI.off.j+UNI.def.j;if(k===crowdKey||!crowdM)return;crowdKey=k;const c=new T3.Color(),mix=[UNI.off.j,UNI.off.j,UNI.off.j,UNI.off.s,UNI.def.j,'#ffffff','#f2c14e','#4b6b8a','#e9e4d8','#38605a','#d9694a'];for(let i=0;i<700;i++)crowdM[0].setColorAt(i,c.set(mix[(i*7+(i>>3))%mix.length]));crowdM[0].instanceColor.needsUpdate=true}

// ===== players: one jointed rig each, drawn with a handful of instanced parts =====
const RIG=['root','body','torso','head','armL','foreL','armR','foreR','legL','shinL','footL','legR','shinR','footR','flagL','flagR'];
function rig(){const n={},N=(k,p,x,y,z)=>{const o=new O3();o.position.set(x,y,z);if(p)p.add(o);return n[k]=o};N('root',null,0,0,0);n.root.scale.setScalar(PH);N('body',n.root,0,.95,0);N('torso',n.body,0,.05,0);N('head',n.torso,0,.64,0);n.head.scale.setScalar(1.2);
 N('armL',n.torso,.29,.52,0);N('foreL',n.armL,0,-.29,0);N('armR',n.torso,-.29,.52,0);N('foreR',n.armR,0,-.29,0);N('legL',n.body,.125,-.05,0);N('shinL',n.legL,0,-.42,0);N('footL',n.shinL,0,-.4,0);N('legR',n.body,-.125,-.05,0);N('shinR',n.legR,0,-.42,0);N('footR',n.shinR,0,-.4,0);N('flagL',n.body,.235,.03,0);N('flagR',n.body,-.235,.03,0);return n}
let numA,numT;const NUMS=['7','11','84','3','22','19','5','88','24','50','8','31','2','42','15','9'];
function numSheet(g){g.clearRect(0,0,1024,256);g.fillStyle='#fff';g.font='92px "Bowlby One"';g.textAlign='center';g.textBaseline='middle';NUMS.forEach((n,i)=>g.fillText(n,64+i%8*128,(i<8?192:64)+6,112))}
const NI={Q:0,X:1,Y:2,Z:3,C:4,D0:8,D1:9,D2:10,D3:11,D4:12,R:13};
const PART={};let ringM,ballM,ballS;
function parts(){
 const cap=(r,l,y,sx,sy,sz)=>at(new T3.CapsuleGeometry(r,l,4,12),0,y,0,sx||1,sy||1,sz||1),mat=()=>rimMat(new T3.MeshLambertMaterial(),.34);
 const D={torso:[(()=>{const g=new T3.LatheGeometry([[0,-.02],[.2,-.02],[.205,.06],[.2,.16],[.215,.3],[.232,.42],[.215,.51],[.15,.575],[.085,.6],[0,.605]].map(q=>new T3.Vector2(q[0],q[1])),22);g.scale(1.22,1,.82);g.computeVertexNormals();return g})(),['torso']],
  yoke:[merge([at(new T3.TorusGeometry(.086,.02,6,16).rotateX(PI/2),0,.598,0,1.2,1,.95),at(new T3.CylinderGeometry(.211,.208,.04,22,1,true),0,.02,0,1.225,1,.83)]),['torso']],
  cuff:[at(new T3.CylinderGeometry(.092,.095,.035,14),0,-.235,0),['armL','armR']],sock:[at(new T3.CylinderGeometry(.082,.074,.17,12),0,-.31,0),['shinL','shinR']],
  hips:[cap(.2,.07,-.02,1.18,1,.86),['body']],belt:[at(new T3.CylinderGeometry(.205,.205,.055,18),0,.085,0,1.17,1,.93),['body']],
  thigh:[merge([at(new T3.CylinderGeometry(.118,.142,.36,14),0,-.17,.004),at(new T3.CylinderGeometry(.142,.1,.012,14),0,-.355,.004)]),['legL','legR']],shin:[merge([cap(.079,.27,-.19),at(new T3.SphereGeometry(.09,10,8),0,.02,0)]),['shinL','shinR']],shoe:[at(new T3.SphereGeometry(1,12,8),0,-.035,.055,.098,.082,.185),['footL','footR']],
  uarm:[merge([cap(.084,.14,-.11),at(new T3.SphereGeometry(.105,12,8),0,-.005,0)]),['armL','armR']],fore:[merge([cap(.062,.17,-.12),at(new T3.SphereGeometry(.078,10,8),0,-.27,0)]),['foreL','foreR']],
  head:[merge([at(new T3.SphereGeometry(.2,18,14),0,.17,0),at(new T3.SphereGeometry(.03,8,6),0,.135,.2),at(new T3.SphereGeometry(.045,8,6),.2,.155,0,.5,1,.8),at(new T3.SphereGeometry(.045,8,6),-.2,.155,0,.5,1,.8),at(new T3.CylinderGeometry(.08,.09,.14,10),0,-.01,0)]),['head']],
  hair:[(()=>{const g=new T3.SphereGeometry(.214,18,10,0,PI*2,0,1.62);g.rotateX(-.5);g.translate(0,.185,-.012);return g})(),['head']],
  band:[(()=>{const g=new T3.CylinderGeometry(.21,.213,.055,20,1,true);g.rotateX(-.1);g.translate(0,.225,0);return g})(),['head']],
  eyes:[merge([(()=>{const g=new T3.TorusGeometry(.05,.011,5,10,PI*.8);g.rotateZ(PI+PI*.1);g.rotateX(.12);g.translate(0,.118,.187);return g})(),box(.055,.014,.02,.072,.206,.187),box(.055,.014,.02,-.072,.206,.187),at(new T3.SphereGeometry(.027,8,6),.072,.155,.186,1,1.35,.6),at(new T3.SphereGeometry(.027,8,6),-.072,.155,.186,1,1.35,.6)]),['head']],
  flag:[(()=>{const g=new T3.BoxGeometry(.022,.52,.135,1,4,1);g.translate(0,-.25,0);return g})(),['flagL','flagR']]};
 // jersey numbers, front and back, picked per player from one sheet
 const nt=cvs(1024,256,g=>{numSheet(g)});numT=nt;D.num=[(()=>{const f=(z,ry)=>{const g=new T3.CylinderGeometry(.226,.212,.24,8,1,true,-.52,1.04);g.scale(1.225,1,.83*1.02);g.rotateY(ry);g.translate(0,.3,0);return g};return merge([f(1,0),f(-1,PI)])})(),['torso']];
 for(const k in D){const[g,nodes]=D[k],m=new T3.InstancedMesh(g,mat(),MAXP*nodes.length);if(k==='num'){numA=new T3.InstancedBufferAttribute(new Float32Array(MAXP),1);numA.setUsage(T3.DynamicDrawUsage);g.setAttribute('aN',numA);m.material=new T3.MeshLambertMaterial({map:nt,transparent:true,alphaTest:.35});m.material.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute float aN;').replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=vec2((uv.x+mod(aN,8.))/8.,(uv.y+floor(aN/8.))/2.);')}}if(k==='band')m.material.side=T3.DoubleSide;m.instanceMatrix.setUsage(T3.DynamicDrawUsage);m.castShadow=!['eyes','band','num','cuff','yoke','sock'].includes(k);m.frustumCulled=false;m.setColorAt(0,new T3.Color('#fff'));scn.add(m);PART[k]={m,nodes}}
 // ground rings
 ringM=new T3.InstancedMesh((()=>{const g=new T3.RingGeometry(.78,1,36);g.rotateX(-PI/2);return g})(),new T3.MeshBasicMaterial({transparent:true,opacity:.9,depthWrite:false}),MAXP);ringM.frustumCulled=false;ringM.setColorAt(0,new T3.Color('#fff'));ringM.renderOrder=3;scn.add(ringM);
 // ball
 const pr=[];for(let i=0;i<=16;i++){const t=i/16*PI;pr.push(new T3.Vector2(Math.pow(Math.sin(t),.8)*.155,-Math.cos(t)*.29))}
 const bt=cvs(128,64,(g,w,h)=>{g.fillStyle='#9a4a22';g.fillRect(0,0,w,h);g.fillStyle='#7c3817';for(let i=0;i<300;i++)g.fillRect(Math.random()*w,Math.random()*h,1,1);g.fillStyle='#fff';g.fillRect(0,9,w,4);g.fillRect(0,h-13,w,4);g.fillRect(20,20,4,24);for(let i=0;i<5;i++)g.fillRect(14,21+i*5,16,2.5)});
 ballM=new T3.Mesh(new T3.LatheGeometry(pr,16),rimMat(new T3.MeshLambertMaterial({map:bt}),.3));ballM.castShadow=true;ballM.scale.setScalar(1.25);scn.add(ballM)}
const ZERO=new T3.Matrix4().makeScale(0,0,0),tc=new T3.Color(),m4=new T3.Matrix4();

// what each player wears
function dress(A,o,off){A.col={torso:off?UNI.off.j:UNI.def.j,yoke:off?UNI.off.s:UNI.def.s,uarm:off?UNI.off.j:UNI.def.j,cuff:off?UNI.off.s:UNI.def.s,sock:off?'#ffffff':UNI.def.j,num:off?UNI.off.s:UNI.def.s,hips:off?'#f6f8f5':'#23302b',thigh:off?'#f6f8f5':'#23302b',belt:off?'#1d2b25':'#e9efe9',shin:o.skin,fore:o.skin,head:o.skin,hair:o.hair||'#2b1a0e',shoe:off?'#1c2622':'#ffffff',band:A.id&&COLORS[A.id]&&off?COLORS[A.id]:off?UNI.off.s:UNI.def.s,eyes:'#17211d',flag:'#ffd91a'}}
const act=new Map(); // slot -> visual state
function slot(k){let A=act.get(k);if(!A){A={k,id:k.length===1&&k!=='R'?k:null,n:rig(),x:G.los+(k[0]==='D'||k==='R'?8:-7),z:k[0]==='D'?k[1]*4-8:0,h:PI/2,ph:Math.random()*6,sp:0,vx:0,vz:0,ox:0,oz:0,o:null,J:{},seed:Math.random()*9,vis:true,show:1};act.set(k,A)}return A}
const JK=['pitch','roll','y','tx','ty','tz','hx','hy','aLx','aLz','fLx','fLz','aRx','aRz','fRx','fRz','lL','sL','lR','sR'];
function animate(A,c,dt){
 // c: {off, stance, pose, ball, dead, carrier}
 const n=A.n,J=A.J,sp=A.sp,run=clamp((sp-.25)/5.5,0,1),jog=clamp((sp-.25)/1.4,0,1),fwd=(A.vx*Math.sin(A.h)+A.vz*Math.cos(A.h))>=-.3?1:-1;
 A.ph+=fwd*Math.min(sp,9)*dt*(2*PI/(2.7+run*1.9));const s=Math.sin(A.ph),cs=Math.cos(A.ph),br=Math.sin(time*2.2+A.seed);
 const t={pitch:0,roll:0,y:0,tx:.05+br*.012,ty:0,tz:0,hx:0,hy:0,aLx:.06,aLz:.1,fLx:-.35,fLz:0,aRx:.06,aRz:-.1,fRx:-.35,fRz:0,lL:0,sL:.04,lR:0,sR:.04};let rate=14,cyc=jog;
 const st=c.pose||(jog<.35?c.stance:null);
 if(st==='ready')Object.assign(t,{y:-.1,tx:.42,hx:-.32,lL:-.62,sL:.95,lR:-.28,sR:.8,aLx:-.35,aRx:-.35,fLx:-.5,fRx:-.5});
 else if(st==='center')Object.assign(t,{y:-.2,tx:1.12,hx:-.75,lL:-.95,sL:1.35,lR:-.95,sR:1.35,aRx:-1.05,aRz:.12,fRx:-.05,aLx:-.6,fLx:-.9});
 else if(st==='dready')Object.assign(t,{y:-.1+Math.abs(Math.sin(time*3.4+A.seed))*.035,tx:.4,hx:-.3,lL:-.5,sL:.88,lR:-.5,sR:.88,aLx:-.55,aLz:.42,aRx:-.55,aRz:-.42,fLx:-.8,fRx:-.8});
 else if(st==='qb')Object.assign(t,{y:-.04,tx:.12,lL:-.25,sL:.42,lR:-.15,sR:.4,aLx:-.85,aLz:-.1,fLx:-.95,aRx:-.85,aRz:.1,fRx:-.95});
 else if(st==='wait')Object.assign(t,{y:-.05,tx:.15,lL:-.22,sL:.4,lR:-.15,sR:.4,aLx:-.9,fLx:-.9,aRx:-.9,fRx:-.9});
 else if(st==='huddle')Object.assign(t,{tx:.5,hx:.15,lL:-.3,sL:.35,lR:-.3,sR:.35,aLx:-.5,aLz:.75,fLx:-.4,aRx:-.5,aRz:-.75,fRx:-.4});
 else if(st==='hips')Object.assign(t,{aLx:.42,aLz:.5,fLx:-1.25,aRx:.42,aRz:-.5,fRx:-1.25,fLz:-.9,fRz:.9});
 else if(st==='hero')Object.assign(t,{tx:-.03,lL:-.16,lR:.06,sL:.1,aRx:-.5,aRz:-.32,fRx:-1.55,aLx:.25,aLz:.62,fLx:-1.35,hx:-.06});
 else if(st==='cross')Object.assign(t,{aLx:-.5,aLz:.1,fLx:-1.5,fLz:-1.15,aRx:-.62,aRz:-.1,fRx:-1.35,fRz:1.15,tx:-.04});
 if(sp>.6&&c.carry)Object.assign(t,{aRx:-.35,aRz:.06,fRx:-1.75});
 if(c.pose==='cock')Object.assign(t,{ty:-.75,tx:-.1,hy:.7,aRx:.35,aRz:-1.75,fRx:0,fRz:-1.45,aLx:-1.35,aLz:.1,fLx:-.35,lL:-.35,sL:.3,lR:.25,sR:.35}),rate=18;
 else if(c.pose==='throw')Object.assign(t,{ty:.65,tx:.38,aRx:-1.25,aRz:.35,fRx:-.1,aLx:.5,fLx:-1,lL:-.5,sL:.5,lR:.45,sR:.3}),rate=26;
 else if(c.pose==='catch')Object.assign(t,{tx:-.12,hx:-.45,aLx:-2.55,aLz:-.12,fLx:-.45,aRx:-2.55,aRz:.12,fRx:-.45}),rate=20;
 else if(c.pose==='lunge')Object.assign(t,{pitch:1.28,y:-.28,tx:.05,hx:-.75,aLx:-2.75,aRx:-2.75,aLz:.15,aRz:-.15,fLx:-.1,fRx:-.1,lL:.25,sL:.35,lR:-.1,sR:.6}),rate=24,cyc=0;
 else if(c.pose==='down')Object.assign(t,{pitch:1.5,y:-.72,tx:-.12,hx:-.55,aLx:-2.6,aRx:-2.5,aLz:.4,aRz:-.4,fLx:-.5,fRx:-.6,lL:.08,sL:.2,lR:-.05,sR:.5}),rate=20,cyc=0;
 else if(c.pose==='flagup')Object.assign(t,{aRx:-3.0,aRz:-.18,fRx:-.05,hx:-.22,tx:-.05,aLx:.2,aLz:.5,fLx:-1.2});
 else if(c.pose==='party'){const j=Math.abs(Math.sin(time*6+A.seed));Object.assign(t,{y:j*.42,aLx:-2.9,aLz:.35,aRx:-2.9,aRz:-.35,fLx:-.2-j*.4,fRx:-.2-j*.4,lL:-.3*j,sL:.7*j,lR:.1*j,sR:.5*j,hx:-.25,ty:Math.sin(time*3+A.seed)*.4});rate=22}
 else if(c.pose==='sad')Object.assign(t,{tx:.42,hx:.5,aLx:-.35,aRx:-.35,aLz:.1,aRz:-.1,fLx:-.2,fRx:-.2,lL:-.2,sL:.3,lR:-.2,sR:.3});
 if(c.juke){t.roll=-c.juke*.42;rate=26}
 // turning into a cut leans the body
 const lat=clamp(wrap(A.h-A.ph0||0)*0,-1,1);A.ph0=A.h;t.roll+=clamp(-(A.turn||0)*.055,-.32,.32)*run;
 t.tx+=run*.2*(fwd>0?1:-.55)*(cyc?1:0);
 const k=1-Math.exp(-rate*dt);for(const q of JK)J[q]=J[q]==null?t[q]:J[q]+(t[q]-J[q])*k;
 const am=cyc*(.42+run*.62),kn=cyc*(.4+run*1.15),arm=(c.pose&&c.pose!=='sad'?0:1)*cyc*(.35+run*.75),ca=c.carry?0:1;
 n.body.position.y=.95+J.y+Math.abs(cs)*.075*run-run*.05;n.body.rotation.set(J.pitch,0,J.roll);
 n.torso.rotation.set(J.tx,J.ty+s*.16*cyc,J.tz);n.head.rotation.set(J.hx-run*.12*(fwd>0?1:0),J.hy-s*.1*cyc,0);
 n.legL.rotation.x=J.lL-s*am-run*.1;n.shinL.rotation.x=J.sL+(.12+Math.max(0,cs))*kn;n.legR.rotation.x=J.lR+s*am-run*.1;n.shinR.rotation.x=J.sR+(.12+Math.max(0,-cs))*kn;n.footL.rotation.x=-(J.lL+J.sL)*.8*(1-cyc);n.footR.rotation.x=-(J.lR+J.sR)*.8*(1-cyc);
 n.armL.rotation.set(J.aLx+s*arm,0,J.aLz);n.foreL.rotation.set(J.fLx-arm*.95,0,J.fLz);n.armR.rotation.set(J.aRx-s*arm*ca,0,J.aRz);n.foreR.rotation.set(J.fRx-arm*.95*ca,0,J.fRz);
 // flags trail behind and flap
 const w=clamp(sp*.17,0,1.15),fl=Math.sin(time*17+A.seed*3)*.16*run+Math.sin(time*2.6+A.seed)*.05;n.flagL.rotation.set(w*(fwd>0?1:-.6)+fl-J.pitch*.6,0,.12+run*.12);n.flagR.rotation.set(w*(fwd>0?1:-.6)-fl-J.pitch*.6,0,-.12-run*.12);
 n.flagR.visible=!(A.o&&A.o.flagless);n.root.position.set(A.x,0,A.z);n.root.rotation.y=A.h;n.root.updateMatrixWorld(true)}
let used=0;
let frame=0;
// the fifth defender becomes the rusher and back again, so hand his spot over instead of running a new man in from nowhere
function relay(A,k){const B=k==='R'?act.get('D4'):k==='D4'?act.get('R'):null;if(B&&A.fr!==frame-1&&B.fr===frame-1){A.x=B.x;A.z=B.z;A.h=B.h;A.vx=A.vz=A.sp=0;A.o=null}}
function put(A){const i=used++;A.fr=frame;if(i>=MAXP)return;numA.setX(i,NI[A.k]||0);for(const k in PART){const p=PART[k],L=p.nodes.length;for(let j=0;j<L;j++){const nd=A.n[p.nodes[j]];p.m.setMatrixAt(i*L+j,nd.visible===false?ZERO:nd.matrixWorld);p.m.setColorAt(i*L+j,tc.set(A.col[k]))}}}

// ===== ground decals: line of scrimmage, line to gain, routes, aim =====
let losM,ltgM,routeG,arcM,retM,retIn,trailM,landM;const RT=[];
const flat=(c,o,w,h,y)=>{const m=new T3.Mesh(new T3.PlaneGeometry(w,h),new T3.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false}));m.rotation.x=-PI/2;m.position.y=y;m.renderOrder=1;scn.add(m);return m};
function ribbon(pts,w){ // flat strip along the points with round-ish joins, s = distance along it
 const P2=[];for(let i=0;i<pts.length;i++){const a=pts[i-1],b=pts[i],c=pts[i+1];if(a&&c){const l1=dist(a,b),l2=dist(b,c),r=Math.min(.7,l1/2,l2/2),u1=unit(sub(a,b)),u2=unit(sub(c,b)),p=add(b,mul(u1,r)),q=add(b,mul(u2,r));for(let j=0;j<=6;j++){const t=j/6,m=add(mul(p,(1-t)*(1-t)),add(mul(b,2*t*(1-t)),mul(q,t*t)));P2.push(m)}}else P2.push(b)}
 const pos=[],ss=[],idx=[];let L=0;P2.forEach((p,i)=>{const a=P2[Math.max(0,i-1)],c=P2[Math.min(P2.length-1,i+1)],d=unit(sub(c,a));if(i)L+=dist(P2[i-1],p);pos.push(p[1]+d[0]*w,0,p[0]-d[1]*w,p[1]-d[0]*w,0,p[0]+d[1]*w);ss.push(L,1,L,-1);if(i){const k=i*2;idx.push(k-2,k-1,k,k-1,k+1,k)}});
 return{pos,ss,idx,L,end:P2[P2.length-1],dir:P2.length>1?unit(sub(P2[P2.length-1],P2[P2.length-2])):[0,1]}}
const rMat=c=>new T3.ShaderMaterial({transparent:true,depthWrite:false,side:T3.DoubleSide,uniforms:{c:{value:new T3.Color(c)},r:{value:0},d:{value:0},t:U.time,o:{value:1}},
 vertexShader:'attribute vec2 s;varying vec2 v;void main(){v=s;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 c;uniform float r,d,t,o;varying vec2 v;void main(){if(v.x>r)discard;if(d>.5&&fract(v.x*.62)>.6)discard;float e=smoothstep(1.,.72,abs(v.y));float p=smoothstep(.0,.25,fract(v.x*.09-t*.55))*smoothstep(.6,.25,fract(v.x*.09-t*.55));gl_FragColor=vec4(mix(c,vec3(1.),p*.45),e*o*(.86+.14*p));\n#include <colorspace_fragment>\n}'});
let routeP=null,routeAt=0;
function buildRoutes(){RT.forEach(m=>{routeG.remove(m);m.geometry.dispose();m.material.dispose()});RT.length=0;routeP=P;routeAt=time;if(!P)return;
 const addR=(id,pts,dash,stop)=>{if(pts.length<2)return;const R=ribbon(pts.map(q=>[q[0]-12.5,q[1]]),.17),g=new T3.BufferGeometry(),pos=R.pos,ss=R.ss,ix=R.idx;const e=R.end,d=R.dir,n=[d[1],-d[0]],b=pos.length/3,V=(p,s)=>{pos.push(p[1],0,p[0]);ss.push(R.L,s||0)};
  if(stop){const a=add(e,mul(n,.85)),c=sub(e,mul(n,.85)),f=mul(d,.17);V(add(a,f));V(sub(a,f));V(add(c,f));V(sub(c,f));ix.push(b,b+1,b+2,b+1,b+3,b+2)}
  else{V(add(e,mul(d,1.15)));V(add(e,mul(n,.68)));V(sub(e,mul(n,.68)));ix.push(b,b+1,b+2)}
  g.setAttribute('position',new T3.Float32BufferAttribute(pos,3));g.setAttribute('s',new T3.Float32BufferAttribute(ss,2));g.setIndex(ix);const m=new T3.Mesh(g,rMat(COLORS[id]));m.material.uniforms.d.value=dash?1:0;m.userData.L=R.L;m.frustumCulled=false;m.renderOrder=2;routeG.add(m);RT.push(m)};
 addR('Q',[P.pos.Q].concat(P.qb||[]),1,0);IDS.forEach(id=>addR(id,fullPath(P,id,3,99),P.runners.includes(id)&&P.cat!=='PASS',P.paths[id].stop))}
function decals(){
 losM=flat('#46b8ff',.95,.24,25,.02);ltgM=flat('#ffd91a',.95,.28,25,.022);routeG=new T3.Group();routeG.position.y=.045;scn.add(routeG);
 arcM=new T3.InstancedMesh(new T3.SphereGeometry(.17,10,8),new T3.MeshBasicMaterial({color:'#fff',depthTest:false,transparent:true}),18);arcM.frustumCulled=false;arcM.setColorAt(0,new T3.Color('#fff'));arcM.renderOrder=8;scn.add(arcM);
 const rg=(a,b)=>{const g=new T3.RingGeometry(a,b,40);g.rotateX(-PI/2);return g},rm=()=>new T3.MeshBasicMaterial({transparent:true,depthTest:false,opacity:.95});retM=new T3.Mesh(rg(.95,1.2),rm());retIn=new T3.Mesh(rg(0,.28),rm());retM.renderOrder=retIn.renderOrder=7;scn.add(retM,retIn);
 landM=new T3.Mesh(rg(.8,1),new T3.MeshBasicMaterial({transparent:true,depthWrite:false,color:'#fff'}));landM.renderOrder=2;scn.add(landM);
 // ball trail
 const N=26,g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(new Float32Array(N*6),3).setUsage(T3.DynamicDrawUsage));const al=new Float32Array(N*2);for(let i=0;i<N;i++)al[i*2]=al[i*2+1]=i/(N-1);g.setAttribute('a',new T3.BufferAttribute(al,1));const ix=[];for(let i=1;i<N;i++){const k=i*2;ix.push(k-2,k-1,k,k-1,k+1,k)}g.setIndex(ix);
 trailM=new T3.Mesh(g,new T3.ShaderMaterial({transparent:true,depthWrite:false,side:T3.DoubleSide,uniforms:{c:{value:new T3.Color('#fff')},o:{value:0}},vertexShader:'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;uniform float o;varying float v;void main(){gl_FragColor=vec4(c,v*v*.75*o);\n#include <colorspace_fragment>\n}'}));trailM.frustumCulled=false;trailM.userData.p=[];trailM.renderOrder=4;scn.add(trailM)}

// ===== particles: turf, dust, confetti and the pulled flag =====
let fxM;const FXN=420,PT=[];
function spawn(p){if(PT.length>=FXN)PT.shift();PT.push(Object.assign({x:0,y:.1,z:0,vx:0,vy:0,vz:0,g:9,life:1,max:1,s:.1,sy:null,rx:Math.random()*6,ry:Math.random()*6,vr:(Math.random()-.5)*12,c:'#fff',drag:.6},p,{max:p.life||1}))}
function particles(dt){
 FX.forEach(f=>{const x=G.los+f.d,z=f.a-12.5;if(f.flag)spawn({x,z,y:1.4,vx:f.vx*.12,vz:(Math.random()-.5)*3,vy:6.5,g:9,life:1.6,s:.17,sy:.62,c:'#ffd91a',vr:9,flag:1});else spawn({x:x+(Math.random()-.5)*.5,z:z+(Math.random()-.5)*.5,vx:f.vx*.09,vz:(Math.random()-.5)*2.6,vy:1.3+Math.random()*2.2,life:.45+Math.random()*.35,s:.07+Math.random()*.08,c:Math.random()<.6?'#3f8a45':'#7a6a45'})});FX.length=0;
 POPS.forEach(p=>TXT.push({x:G.los+p.d,z:p.a-12.5,t:p.t,c:p.c,life:.95}));POPS.length=0;
 const o=particles.o||(particles.o=new O3());let n=0;
 for(let i=PT.length-1;i>=0;i--){const p=PT[i];p.life-=dt;if(p.life<=0){PT.splice(i,1);continue}p.vy-=p.g*dt;const d=Math.exp(-p.drag*dt);p.vx*=d;p.vz*=d;if(p.conf&&p.vy<-2.2)p.vy=-2.2;p.x+=p.vx*dt+(p.conf?Math.sin(time*4+p.rx)*dt*.8:0);p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.04){p.y=.04;p.vy=p.conf||p.flag?0:-p.vy*.25;p.vx*=.8;p.vz*=.8;p.vr*=.7}
  p.rx+=p.vr*dt;p.ry+=p.vr*.7*dt;o.position.set(p.x,p.y,p.z);o.rotation.set(p.rx,p.ry,0);const k=Math.min(1,p.life/(p.max*.35));o.scale.set(p.s*k,(p.sy||p.s)*k,p.s*k);o.updateMatrix();fxM.setMatrixAt(n,o.matrix);fxM.setColorAt(n,tc.set(p.c));n++}
 fxM.count=n;fxM.instanceMatrix.needsUpdate=true;if(fxM.instanceColor)fxM.instanceColor.needsUpdate=true}
function confetti(x,n){const c=[UNI.off.j,UNI.off.s,'#ffd91a','#ffffff','#ff5638','#8fdcf5'];for(let i=0;i<n;i++)spawn({x:x+(Math.random()-.5)*20,z:(Math.random()-.5)*24,y:7+Math.random()*8,vx:(Math.random()-.5)*4,vz:(Math.random()-.5)*4,vy:Math.random()*5,g:5,life:2.6+Math.random()*2.2,s:.2,sy:.3,c:c[i%6],conf:1,vr:(Math.random()-.5)*16})}
const TXT=[];

// ===== camera =====
const CALM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const C={x:8,z:0,y:1,d:46,p:.72,w:0,fov:30,sh:0};
function camGoal(){
 const ph=G.phase,asp=W2/H2,need=(w,extra)=>Math.max(39*(1+(extra||0)),w/(2*Math.tan(C.fov*PI/360)*asp)); // distance that shows w yards across and the whole width of the field
 if(ph==='title')return{x:34.6+Math.sin(time*.13)*.35,z:2.6,y:1.42,d:asp>1.5?8.6:asp<1?20:10,p:.03+Math.sin(time*.17)*.01,w:.3+Math.sin(time*.11)*.07,r:2.2};
 if(ph==='season'||ph==='maker')return{x:35+Math.sin(time*.06)*12,z:-6,y:2,d:44,p:.3,w:Math.sin(time*.05)*.35,r:1.4};
 if(ph==='call'||(ph==='final'))return{x:G.los+2,z:-1,y:1,d:42,p:.52,w:.14+Math.sin(time*.12)*.06,r:2.6};
 const L=G.los,edge=x=>clamp(x,-4,74);
 if(ph==='pre'){const zs=IDS.map(i=>OFF[i].pos[0]-12.5),lo=Math.min(-6,...zs),hi=Math.max(6,...zs),w=Math.max(40,15+Math.min(24,maxD()+6));return{x:edge(L+w/2-11),z:(lo+hi)/2+.2,y:0,d:Math.max(need(w,-.2),(hi-lo+4)*2.12),p:.76,w:0,r:4}}
 let bx=L+(QBP?QBP.pos[1]:0),bz=QBP?QBP.pos[0]-12.5:0;
 if(ph==='dead'){const B=ballPos;const hold=time-deadAt<.75;const up=hold?0:$('#banner').classList.contains('on')&&!$('#banner').classList.contains('mid')?(H2<520?6:3.5):0;return{x:edge(B.x+(CARRIER?1:0)),z:clamp(B.z*(up?.9:.62),-9,9)+up,y:.6,d:hold?29:33,p:.6,w:(tdT>0?Math.sin((time-deadAt)*.35)*.5:.1),r:3.4}}
 if(CARRIER){const c=carrierObj();return{x:edge(L+c.pos[1]+6.5),z:clamp((c.pos[0]-12.5)*.42,-4.5,4.5),y:.4,d:need(33,-.13),p:.68,w:0,r:4.2}}
 // passing: keep the QB, his receivers and wherever he is aiming in the picture
 let lo=bx-6,hi=L+16;IDS.forEach(i=>hi=Math.max(hi,Math.min(L+34,L+OFF[i].pos[1]+4+OFF[i].pos[0]*.16)));if(aim){const t=aimTarget(aim);hi=Math.max(hi,Math.min(L+44,L+t[1]+5));lo=Math.min(lo,L+t[1]-3)}
 if(BALL.st==='air'){hi=Math.max(L+BALL.to[1]+8,L+14);lo=lerp(lo,L+BALL.to[1]-22,clamp((T-BALL.t0)/BALL.T*1.3,0,1))}
 hi=Math.min(hi,83);const w=Math.max(36,hi-lo);return{x:edge((lo+hi)/2),z:-1.4,y:0,d:need(w,.05),p:.74,w:0,r:BALL.st==='air'?4.6:3.8}}
const maxD=()=>P?Math.max(...IDS.map(i=>Math.max(0,...P.paths[i].pts.map(q=>q[1])))):10;
let camCut=true,lastPh='';
function moveCam(dt){const g=camGoal(),k=camCut?1:1-Math.exp(-g.r*dt);camCut=false;for(const q of['x','z','y','d','p','w']){C[q]+=(g[q]-C[q])*k;if(!isFinite(C[q]))C[q]={x:20,d:46,p:.72}[q]||0}
 if(shake>0){if(!CALM)C.sh=Math.max(C.sh,shake*.045);shake=0}C.sh*=Math.exp(-7*dt);
 const cp=Math.cos(C.p)*C.d,sx=Math.sin(time*61)*C.sh,sy=Math.cos(time*53)*C.sh;cam.position.set(C.x+Math.sin(C.w)*cp+sx,C.y+Math.sin(C.p)*C.d+sy,C.z+Math.cos(C.w)*cp);cam.lookAt(C.x+sx*.6,C.y+sy*.6,C.z);
 if(G.phase==='title'){H2>W2?cam.setViewOffset(W2,H2,0,H2*.2,W2,H2):cam.setViewOffset(W2,H2,-W2*.2,0,W2,H2)}else if(cam.view&&cam.view.enabled)cam.clearViewOffset();
 const fx=C.x+(G.phase==='title'?-4:0);sun.target.position.set(fx,0,0);sun.position.set(fx+sunDir.x*60,sunDir.y*60,sunDir.z*60);const e=G.phase==='title'?14:clamp(C.d*.72,24,40);if(Math.abs(sun.shadow.camera.right-e)>3){const s=sun.shadow.camera;s.left=-e;s.right=e;s.top=e*.75;s.bottom=-e*.75;s.updateProjectionMatrix()}}

// ===== every frame: game state -> players =====
const ballPos=new V3(5,.5,0),ballPrev=new V3(),tv=new V3(),tq=new T3.Quaternion();let scored=false,deadAt=0,tdT=0,snapAt=-9,wasPhase='',heldA=null,looseV=null,spin=0,intended=null;
const HUD5=[['Q',0,0],['C',1.35,0],['X',.4,1.3],['Z',-1.1,.8],['Y',.35,-1.3]];
function free(A,x,z,h,dt,sp){ // walk to a spot (between plays)
 const dx=x-A.x,dz=z-A.z,d=Math.hypot(dx,dz),v=Math.min(sp||6.5,d*3.2);const nx=d>.02?dx/d*v:0,nz=d>.02?dz/d*v:0;A.vx=damp(A.vx,nx,8,dt);A.vz=damp(A.vz,nz,8,dt);A.x+=A.vx*dt;A.z+=A.vz*dt;A.ox=A.oz=0;A.sp=Math.hypot(A.vx,A.vz);turn(A,A.sp>.9?Math.atan2(A.vx,A.vz):h,8,dt)}
function turn(A,h,r,dt){const d=wrap(h-A.h),s=d*(1-Math.exp(-r*dt));A.h=wrap(A.h+s);A.turn=damp(A.turn||0,dt>0?s/dt:0,10,dt)}
function follow(A,o,al,dt){ // exactly where the game says he is, plus a fading offset when the lineup changes
 const pr=o._p||o.pos;let gx=G.los+lerp(pr[1],o.pos[1],al),gz=lerp(pr[0],o.pos[0],al)-12.5;
 if(A.o!==o){A.o=o;let dx=A.x-gx,dz=A.z-gz;const d=Math.hypot(dx,dz);if(d>11){dx*=11/d;dz*=11/d}A.ox=dx;A.oz=dz;A.vx=A.vz=0}
 const live=G.phase!=='pre',od=Math.hypot(A.ox,A.oz);if(od>.001){const st=Math.min(od,(live?Math.max(9,od*9):Math.max(1.2,Math.min(8,od*4)))*dt);A.ox-=A.ox/od*st;A.oz-=A.oz/od*st}
 const nx=gx+A.ox,nz=gz+A.oz;if(dt>0){const vx=(nx-A.x)/dt,vz=(nz-A.z)/dt,k=1-Math.exp(-22*dt);A.vx+=(vx-A.vx)*k;A.vz+=(vz-A.vz)*k}A.x=nx;A.z=nz;A.sp=Math.min(9.5,Math.hypot(A.vx,A.vz))}
function coast(A,o,dt){if(!A.dead){A.dead=1;A.dvx=o.vel[1]||0;A.dvz=o.vel[0]||0;const s=Math.hypot(A.dvx,A.dvz);if(s>8){A.dvx*=8/s;A.dvz*=8/s}}const k=Math.exp(-2.6*dt);A.dvx*=k;A.dvz*=k;A.x+=A.dvx*dt;A.z=A.z+A.dvz*dt;A.vx=A.dvx;A.vz=A.dvz;A.sp=Math.hypot(A.vx,A.vz)}
function hand(A,out,l){const n=l?A.n.foreL:A.n.foreR;out.set(0,-.3,.02).applyMatrix4(n.matrixWorld);return out}
function players(al,dt){
 const ph=G.phase,eng=P&&QBP&&['pre','live','air','run','dead'].includes(ph),L=G.los;used=0;frame++;let rings=0;heldA=null;
 const ring=(A,c,s,pulse)=>{if(rings>=MAXP)return;const q=s*(pulse?1+Math.sin(time*9)*.09:1);m4.makeScale(q,1,q);m4.setPosition(A.x,.035,A.z);ringM.setMatrixAt(rings,m4);ringM.setColorAt(rings,tc.set(c));rings++};
 if(ph==='title'){title(dt);}
 else if(!eng){ // huddle between plays
  const hx=clamp(L-7,-6,66),ks=[['Q',0],['X',1],['Y',2],['Z',3],['C',4]];ks.forEach(([k,i])=>{const A=slot(k),an=i/5*PI*2+.4;if(Math.abs(A.x-hx)>16){A.x=hx+Math.cos(an)*3;A.z=Math.sin(an)*3}A.o=null;A.dead=0;dress(A,A.last||{skin:SKINS[i],hair:HAIRS[i]},true);free(A,hx+Math.cos(an)*1.25,Math.sin(an)*1.25,Math.atan2(-Math.cos(an),-Math.sin(an)),dt,5.5);animate(A,{off:1,stance:'huddle',pose:ph==='final'&&A.sp<1?(G.home>G.away?'party':G.home<G.away?'sad':null):null},dt);put(A)});
  for(let i=0;i<5;i++){const A=slot('D'+i);relay(A,'D'+i);const x=clamp(L+6,4,78),z=-8+i*4;if(Math.abs(A.x-x)>16){A.x=x+3;A.z=z}A.o=null;A.dead=0;dress(A,A.last||{skin:SKINS[(i+2)%5],hair:HAIRS[i%5]},false);free(A,x+Math.sin(i*2.1)*1.2,z,-PI/2,dt,5);animate(A,{stance:i%2?'hips':null},dt);put(A)}}
 else{
  const dead=ph==='dead',live=ph==='live'||ph==='pre',kb=INPUT==='mouse'&&ph==='live'&&BALL.st==='qb',good=dead&&scored,bad=dead&&pending&&(pending.type==='int'||pending.type==='sack'||pending.type==='safety');
  const off=IDS.concat('Q');off.forEach(id=>{const o=id==='Q'?QBP:OFF[id],A=slot(id),isC=CARRIER===id;A.last=o;dress(A,o,true);
   if(dead&&A.o===o)coast(A,o,dt);else{A.dead=0;follow(A,o,al,dt)}
   let pose=null,stance='ready',h=PI/2;const dir=Math.atan2(A.vx,A.vz);
   if(id==='Q'){stance=ph==='pre'?'wait':'qb';if(BALL.st==='qb'&&ph==='live'){if(aim){const t=aimTarget(aim);h=t[1]<o.pos[1]-1?-PI/2:Math.atan2(L+t[1]-A.x,t[0]-12.5-A.z);pose='cock'}else if(A.sp>3.4&&A.vx>-1)h=PI/2+wrap(dir-PI/2)*.6}else if(isC)h=dir;if(o.poseT>0){pose='throw';h=Math.atan2(L+BALL.to[1]-A.x,BALL.to[0]-12.5-A.z)}}
   else{if(id==='C'&&ph==='pre')stance='center';else if(ph!=='pre')stance='wait';
    if(A.sp>.8)h=dir;else if(ph!=='pre'&&!dead&&BALL.st!=='held')h=Math.atan2(slot('Q').x-A.x,slot('Q').z-A.z);
    if(BALL.st==='air'&&BALL.intended===id){const left=BALL.t0+BALL.T-T;if(left<.42&&dist(o.pos,BALL.to)<2.6){pose='catch';if(A.sp<2.5)h=Math.atan2(ballPos.x-A.x,ballPos.z-A.z)}}}
   if(isC&&ph==='run'&&juke>0)A.jk=jukeDir;else A.jk=0;
   if(o.state==='down')pose='down';
   if(dead&&pose!=='down'){if(good)pose=isC||A.seed>3.5?'party':'flagup';else if(bad)pose='sad';else if(A.sp<.7)stance='hips';if(A.sp<.8)h=good?PI/2+Math.sin(time*2.5+A.seed)*1.2+(isC?time*3%6.28:0):A.h}
   turn(A,h,id==='Q'&&!isC?12:14,dt);const has=(BALL.st==='qb'&&id==='Q')||(BALL.st==='held'&&isC);
   animate(A,{off:1,stance,pose,carry:has&&isC,juke:A.jk?A.jk:0},dt);put(A);if(has)heldA=A;
   if(!dead){if(isC&&ph==='run')ring(A,'#ffd91a',1.15,1);else if(id==='Q'){if(live&&BALL.st==='qb')ring(A,nextBullet||(aim&&aim.bullet)?'#ff5638':'#ffd91a',1.05)}else if(ph==='live'&&BALL.st==='qb'&&canHand(id))ring(A,'#ffd91a',1.2,1);else ring(A,o.esc?'#ffffff':COLORS[id],o.esc?1.1:.92)}
   if(isC&&burst>0&&!dead&&Math.random()<dt*60)spawn({x:A.x-.6,z:A.z+(Math.random()-.5),y:.4+Math.random()*1.6,vx:-3,life:.3,s:.05,sy:.05,g:0,c:'#ffffff'})});
  const D=DEFS.map((d,i)=>['D'+i,d]);if(RUSH.active)D.push(['R',RUSH]);
  D.forEach(([k,o])=>{const A=slot(k);relay(A,k);A.last=o;dress(A,o,false);if(k==='R')A.col.band='#ff5638';if(dead&&A.o===o&&(o.state!=='lunge'||time-deadAt>.35)){coast(A,o,dt);off.forEach(id=>{const B=slot(id),dx=A.x-B.x,dz=A.z-B.z,d=Math.hypot(dx,dz);if(d<1.45){const q=Math.min(1.45-d,dt*2.6)/(d||1);A.x+=(d?dx:1)*q;A.z+=dz*q}})}else{A.dead=0;follow(A,o,al,dt)}
   const dir=Math.atan2(A.vx,A.vz),qx=slot('Q').x-A.x,qz=slot('Q').z-A.z;let h=Math.atan2(qx,qz),pose=null;
   if(CARRIER||BALL.st==='air'&&o.breakAt!=null&&T>=o.breakAt||k==='R'){if(A.sp>1.2)h=dir;else if(CARRIER)h=Math.atan2(L+carrierObj().pos[1]-A.x,carrierObj().pos[0]-12.5-A.z)}else if(o.turned&&A.sp>2)h=dir;else if(A.sp>2.5&&A.vx<.5)h=dir;
   if(o.state==='lunge')pose='lunge',h=Math.atan2(o.lv?o.lv[1]:1,o.lv?o.lv[0]:0);else if(o.state==='down')pose='down',h=A.h;
   if(dead){if(o.hasFlag||o.hasBall)pose='flagup';else if(good)pose=pose||'sad';else if(bad&&pose!=='down')pose='party';if(A.sp<.8)h=A.h;if(o.hasFlag&&time-deadAt<.18)pose='lunge'}
   turn(A,h,12,dt);animate(A,{stance:dead?'hips':'dready',pose},dt);put(A);if(o.hasBall)heldA=A;
   if(o.hasFlag&&time-deadAt>.12){hand(A,tv);PT.length;flagHand.visible=true;flagHand.position.copy(tv).y+=.25;flagHand.rotation.set(Math.sin(time*7)*.3,A.h,Math.sin(time*9)*.35)}})}
 ringM.count=rings;ringM.instanceMatrix.needsUpdate=true;if(ringM.instanceColor)ringM.instanceColor.needsUpdate=true;
 for(const k in PART){const p=PART[k];p.m.count=used*p.nodes.length;p.m.instanceMatrix.needsUpdate=true;p.m.instanceColor.needsUpdate=true}numA.needsUpdate=true}
let flagHand;
// title: your five up close on the 35, ready for the photo
function title(dt){const S=[['Q',34.55,3.3,.12,'hero'],['X',33.05,2.1,.3,'cross'],['Y',36.2,2.2,-.05,'hips'],['Z',31.7,.2,.4,'hips'],['C',37.9,.5,-.25,'cross']];
 S.forEach(([k,x,z,h,st],i)=>{const A=slot(k);A.o=null;A.dead=0;A.x=x;A.z=z;A.vx=A.vz=A.sp=0;A.h=h+.32+Math.sin(time*.5+i)*.05;A.turn=0;dress(A,{skin:SKINS[(i+3)%5],hair:HAIRS[i%5]},true);animate(A,{stance:st},dt);A.n.head.rotation.y+=Math.sin(time*.45+i*1.7)*.2;A.n.root.updateMatrixWorld(true);put(A)});heldA=slot('Q')}

function ball(al,dt){const ph=G.phase;ballPrev.copy(ballPos);let vis=true,tilt=null;landM.visible=false;
 const eng=P&&QBP&&['pre','live','air','run','dead'].includes(ph);
 if(!eng){if(heldA&&ph==='title'){hand(heldA,ballPos);tilt=[.5,heldA.h,1.1]}else vis=false}
 else if(ph==='pre'){const A=slot('C');ballPos.set(A.x+.62*PH,.2,A.z);tilt=[0,0,PI/2]}
 else if(BALL.st==='air'&&!looseV){const tt=Math.max(0,(T-DT+al*DT)-BALL.t0),f=clamp(tt/BALL.T,0,1),a=lerp(BALL.from[0],BALL.to[0],f),d=lerp(BALL.from[1],BALL.to[1],f),y=lerp(2.45,1.75,f)+BALL.apex/8*1.55*4*f*(1-f);ballPos.set(G.los+d,y,a-12.5);
  landM.visible=true;landM.position.set(G.los+BALL.to[1],.04,BALL.to[0]-12.5);const q=.75+(1-f)*1.7;landM.scale.set(q,1,q);landM.material.opacity=.25+.6*f;landM.material.color.set(BALL.bullet?'#ff5638':'#ffd91a')}
 else if(heldA){const A=heldA;hand(A,tv);if(BALL.st==='qb'&&time-snapAt<.24){const f=(time-snapAt)/.24,c=slot('C');tv.lerpVectors(new V3(c.x+.6,.3,c.z),tv,f);tv.y+=Math.sin(f*PI)*.5}ballPos.copy(tv);tilt=[1.2,A.h,0]}
 if(looseV){looseV.y-=16*dt;ballPos.addScaledVector(looseV,dt);if(ballPos.y<.2){ballPos.y=.2;looseV.y=Math.abs(looseV.y)*.5;looseV.x*=.68;looseV.z=looseV.z*.68+(Math.random()-.5)*1.2}vis=true;tilt=null}
 ballM.visible=vis;ballM.position.copy(ballPos);if(!vis){trailM.visible=false;return}
 if(tilt)ballM.rotation.set(...tilt);else{tv.subVectors(ballPos,ballPrev);if(tv.lengthSq()>1e-5){tv.normalize();ballM.quaternion.setFromUnitVectors(new V3(0,1,0),tv)}spin+=dt*26;ballM.quaternion.multiply(tq.setFromAxisAngle(new V3(0,1,0),spin))}
 // trail
 const tr=trailM.userData.p,fly=BALL&&BALL.st==='air'&&ph==='air';if(fly)tr.push(ballPos.clone());if((!fly||tr.length>26)&&tr.length)tr.shift();const pa=trailM.geometry.attributes.position;trailM.visible=tr.length>2;
 if(trailM.visible){const N=26;for(let i=0;i<N;i++){const j=Math.max(0,tr.length-N+i),p=tr[Math.min(j,tr.length-1)],w=.05+.17*i/N;pa.setXYZ(i*2,p.x,p.y+w,p.z);pa.setXYZ(i*2+1,p.x,p.y-w,p.z)}pa.needsUpdate=true;trailM.material.uniforms.o.value=damp(trailM.material.uniforms.o.value,fly?1:0,9,dt);trailM.material.uniforms.c.value.set(BALL.bullet?'#ff8a70':'#fff3b0')}}
function aiming(){const on=aim&&G.phase==='live';arcM.visible=retM.visible=retIn.visible=!!on;if(!on)return;const to=aimTarget(aim),f0=QBP.pos,ar=ballArc(f0,to,aim.bullet),L=G.los,back=to[1]<f0[1]-1,c=back?(G.rushOn?'#5dffa0':'#ff7a64'):aim.bullet?'#ff5638':'#ffd91a';
 arcM.visible=!back;let n=0;for(let i=1;i<=18;i++){let f=((i-1+(time*1.6%1))/18);const a=lerp(f0[0],to[0],f),d=lerp(f0[1],to[1],f),y=lerp(2.45,1.2,f)+ar.apex/8*1.55*4*f*(1-f),s=.75+.45*f;m4.makeScale(s,s,s);m4.setPosition(L+d,y,a-12.5);arcM.setMatrixAt(n,m4);arcM.setColorAt(n,tc.set(i%3?'#ffffff':c));n++}arcM.count=n;arcM.instanceMatrix.needsUpdate=true;if(arcM.instanceColor)arcM.instanceColor.needsUpdate=true;
 retM.position.set(L+to[1],.06,to[0]-12.5);retIn.position.copy(retM.position);const q=1+Math.sin(time*8)*.06;retM.scale.set(q,1,q);retM.material.color.set(c);retIn.material.color.set(c)}

// ===== text and badges on top =====
let calls=[];const px=()=>H2/390;
const proj=(x,y,z)=>{tv.set(x,y,z).project(cam);return[(tv.x+1)/2*W2,(1-tv.y)/2*H2]};
const FH='"Bowlby One","Arial Black",sans-serif',FL='"Sofia XC","Arial Narrow",sans-serif';
function chunky(t,x,y,s,c,al,rot){lx.save();lx.translate(x,y);if(rot)lx.rotate(rot);lx.font=`${s}px ${FH}`;lx.textAlign=al||'center';lx.textBaseline='middle';lx.lineJoin='round';lx.lineWidth=s*.24;lx.strokeStyle='#10392d';lx.strokeText(t,0,0);lx.fillStyle=c;lx.fillText(t,0,0);lx.restore()}
function overlay(dt){lx.setTransform(DPR,0,0,DPR,0,0);lx.clearRect(0,0,W2,H2);const ph=G.phase,k=clamp(px(),.82,1.7),eng=P&&QBP&&['pre','live','air','run'].includes(ph);
 if(eng){const kb=INPUT==='mouse'&&ph==='live'&&BALL.st==='qb',pre=ph==='pre';
  IDS.concat('Q').map(id=>slot(id)).sort((a,b)=>a.z-b.z).forEach(A=>{const id=A.id,isC=CARRIER===id;if(id==='Q'&&!pre&&!(isC||nextBullet))return;const o=id==='Q'?QBP:OFF[id];const low=o.state==='down';const[x,y0]=proj(A.x,low?1.5:3.34,A.z),r=10*k,y=y0-r*.4;if(x<-20||x>W2+20)return;
   lx.beginPath();lx.moveTo(x-4*k,y+r*.8);lx.lineTo(x+4*k,y+r*.8);lx.lineTo(x,y+r*1.45);lx.fillStyle='#10392d';lx.fill();lx.beginPath();lx.arc(x,y,r+1.6*k,0,7);lx.fill();lx.beginPath();lx.arc(x,y,r,0,7);lx.fillStyle=COLORS[id];lx.fill();lx.fillStyle='#10201a';lx.font=`900 ${id==='Q'?12*k:15*k}px ${FL}`;lx.textAlign='center';lx.textBaseline='middle';lx.fillText(id==='Q'?'QB':DL(id),x,y+.8*k);
   const num=(pre||kb)&&id!=='Q'?P.prog.indexOf(id)+1:0,hf=kb&&id!=='Q'&&canHand(id);
   if(hf||num){const nx=x+r*1.25,ny=y-r*.75,q=7*k;lx.beginPath();lx.arc(nx,ny,q+1.2*k,0,7);lx.fillStyle='#10392d';lx.fill();lx.beginPath();lx.arc(nx,ny,q,0,7);lx.fillStyle=hf?'#ffd91a':'#fff';lx.fill();lx.fillStyle='#10201a';lx.font=`900 ${11.5*k}px ${FL}`;lx.fillText(hf?'H':num,nx,ny+.6*k)}
   if(id==='Q'&&nextBullet&&!aim){lx.font=`900 ${11*k}px ${FL}`;lx.lineWidth=3*k;lx.strokeStyle='#10392d';lx.strokeText('BULLET',x,y-r*1.9);lx.fillStyle='#ff8a70';lx.fillText('BULLET',x,y-r*1.9)}});
  if(aim&&ph==='live'){const to=aimTarget(aim),b=to[1]<QBP.pos[1]-1,[x,y]=proj(G.los+to[1],0,to[0]-12.5);const t=b?(G.rushOn?'QB RUN':'NO RUSH'):aim.bullet?'BULLET':Math.max(0,Math.round(to[1]))+' yd';chunky(t,clamp(x,40,W2-40),Math.min(H2-14*k,y+24*k),13*k,b?(G.rushOn?'#5dffa0':'#ff8a70'):aim.bullet?'#ff8a70':'#ffffff')}}
 for(let i=TXT.length-1;i>=0;i--){const t=TXT[i];t.life-=dt;if(t.life<=0){TXT.splice(i,1);continue}const f=1-t.life/.95,[x,y]=proj(t.x,3.2+f*1.6,t.z);lx.globalAlpha=Math.min(1,t.life*4);chunky(t.t,x,y,15*k*(f<.15?back(f/.15):1),t.c);lx.globalAlpha=1}
 for(let i=calls.length-1;i>=0;i--){const c=calls[i];c.t+=dt;if(c.t>c.d){calls.splice(i,1);continue}const f=c.t/c.d,s=c.t<.22?back(c.t/.22):1;lx.globalAlpha=f>.8?(1-f)/.2:1;chunky(c.s,W2/2,H2*(eng&&ph!=='pre'?.24:.3),22*k*Math.max(.01,s),c.c||'#fff');lx.globalAlpha=1}
 // touchdown: the letters drop in one at a time
 if(tdT>0){tdT-=dt;const w='TOUCHDOWN!',W0=G.mode==='pat'||tdPat?'IT’S GOOD!':w,t=tdL-tdT,sz=Math.min(W2/8.6,H2*.24);lx.font=`${sz}px ${FH}`;let tot=0;const ws=[...W0].map(ch=>{const q=lx.measureText(ch).width*.98;tot+=q;return q});let x=W2/2-tot/2;[...W0].forEach((ch,i)=>{const q=clamp((t-i*.045)/.3,0,1);if(q>0){lx.globalAlpha=tdT<.35?tdT/.35:1;const e=back(q);chunky(ch,x+ws[i]/2,H2*.34+(1-e)*-H2*.3+Math.sin(time*7+i*.6)*sz*.035,sz,i%2?'#ffffff':'#ffd91a')}x+=ws[i]});lx.globalAlpha=1}}
let tdL=0,tdPat=false;

// ===== frame =====
let perfN=0,perfT=0,q=0;const QS=[1,.72,.55];
let qPrev=0,qHold=false;
function setQ(n){q=n;const m=q?1024:2048;if(sun.shadow.mapSize.x!==m){sun.shadow.mapSize.set(m,m);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}sizeGL()}
// slow frames: draw fewer pixels. If that doesn't help, the screen is capped (battery saver), so go back to full sharpness and leave it
function perf(dt){if(qHold||document.hidden||dt>.09)return;perfN++;perfT+=dt;if(perfN<90)return;const a=perfT/perfN;perfN=perfT=0;
 if(qPrev&&a>qPrev*.93){qHold=true;setQ(q-1);return}
 if(a>.0235&&q<QS.length-1){qPrev=a;setQ(q+1)}else qPrev=0}
function sizeGL(){const lim=Math.sqrt(3.6e6/(W2*H2));ren.setPixelRatio(Math.min(DPR,2,Math.max(1,lim))*QS[q]);ren.setSize(W2,H2,false)}
window.SCENE={
 init(){ren=new T3.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});ren.outputColorSpace=T3.SRGBColorSpace;ren.toneMapping=T3.NeutralToneMapping;ren.toneMappingExposure=1.16;ren.shadowMap.enabled=true;ren.shadowMap.type=T3.PCFSoftShadowMap;
  lay=$('#lay');lx=lay.getContext('2d');scn=new T3.Scene();scn.fog=new T3.Fog('#fff',75,230);cam=new T3.PerspectiveCamera(C.fov,1,.5,420);
  sun=new T3.DirectionalLight('#fff',3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{near:10,far:130,left:-30,right:30,top:22,bottom:-22});sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;sun.shadow.radius=3;hemi=new T3.HemisphereLight('#fff','#6a8',1.2);scn.add(sun,sun.target,hemi);
  sky=new T3.Mesh(new T3.SphereGeometry(320,32,20),new T3.ShaderMaterial({side:T3.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new T3.Color()},hor:{value:new T3.Color()},low:{value:new T3.Color()},sunC:{value:new T3.Color()},dir:{value:new V3()},t:U.time,night:{value:0}},
   vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform vec3 top,hor,low,sunC,dir;uniform float t,night;varying vec3 v;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.62,y),.72));c=mix(low,c,smoothstep(-.02,.1,d.y));float s=max(dot(d,dir),0.);c+=sunC*(pow(s,6.)*.18+pow(s,120.)*.7);
   vec2 p=d.xz/(d.y+.18)*1.7+vec2(t*.006,0.);float f=n(p)*.5+n(p*2.1)*.28+n(p*4.3)*.14+n(p*8.7)*.08;float cl=smoothstep(.5,.74,f)*smoothstep(.03,.2,d.y);c=mix(c,mix(vec3(1.),sunC,.35)*(1.-night*.8),cl*(.72-night*.55));
   if(night>.5){vec2 g=floor(d.xy*160.);c+=step(.9965,h(g))*.7*smoothstep(.05,.3,d.y);}gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`}));sky.position.x=35;scn.add(sky);
  stadium();parts();decals();fxM=new T3.InstancedMesh(new T3.BoxGeometry(1,1,.12),new T3.MeshLambertMaterial(),FXN);fxM.frustumCulled=false;fxM.setColorAt(0,new T3.Color('#fff'));scn.add(fxM);
  flagHand=new T3.Mesh(new T3.BoxGeometry(.03,.75,.2),new T3.MeshLambertMaterial({color:'#ffd91a'}));flagHand.castShadow=true;scn.add(flagHand);setLook('gold');ready=true;
  cv.addEventListener('webglcontextlost',e=>e.preventDefault())},
 fontsReady(){fieldKey=boardKey='';if(numT){numSheet(numT.image.getContext('2d'));numT.needsUpdate=true}if(bannerTex){const g=bannerTex.image.getContext('2d'),w=2048,h=64;g.fillStyle='#185041';g.fillRect(0,0,w,h);g.font='44px "Bowlby One"';g.textBaseline='middle';const t=['FLAG BOWL','PULL THE FLAG','SATURDAY LEAGUE','GO DEEP'];let x=20,i=0;while(x<w){const s=t[i++%4];g.fillStyle=i%2?'#ffd91a':'#ffffff';g.fillText(s,x,h/2+2);x+=g.measureText(s).width+70}bannerTex.needsUpdate=true}},
 resize(){if(!ready)return;const st=$('#stage');W2=Math.max(1,st.clientWidth);H2=Math.max(1,st.clientHeight);DPR=Math.min(2.5,window.devicePixelRatio||1);sizeGL();lay.width=Math.round(W2*DPR);lay.height=Math.round(H2*DPR);cam.aspect=W2/H2;cam.updateProjectionMatrix();camCut=true},
 before(){IDS.forEach(i=>{const o=OFF[i];if(o)o._p=[o.pos[0],o.pos[1]]});if(QBP)QBP._p=QBP.pos.slice();DEFS.forEach(d=>d._p=d.pos.slice());if(RUSH)RUSH._p=RUSH.pos.slice()},
 // where a tap lands: the ground under it, measured at waist height because people tap bodies, not feet
 pickGround(nx,ny){const r=pickGround.r||(pickGround.r=new T3.Raycaster()),pl=pickGround.p||(pickGround.p=new T3.Plane(new V3(0,1,0),-1.15));r.setFromCamera(new T3.Vector2(nx*H2/W2*2-1,1-ny*2),cam);const h=r.ray.intersectPlane(pl,tv)||tv;return[h.z+12.5,h.x-G.los]},
 callout(s){calls=calls.filter(c=>c.t<.05);calls.push({s,t:0,d:1.15,c:/HUT|FIRST|HANDOFF|CAUGHT|SCRAMBLE/.test(s)?'#ffd91a':'#ffffff'})},
 moment(){},
 render(rdt,gdt,al){if(!ready)return;const ph=G.phase;
  // a beat of slow motion when the flag comes off
  if(ph==='dead'&&wasPhase!=='dead'){deadAt=time;const p=pending;looseV=null;scored=flash>0;if(flash>0){tdPat=G.mode==='pat';tdL=tdT=tdPat?1.3:2.4;flash=0;U.hype.value=1;confetti(clamp(G.los+(CARRIER?carrierObj().pos[1]:G.goalD),50,76),tdPat?90:240)}
   else if(p){if(p.type==='inc'){const B=BALL;looseV=new V3(clamp((B.to[1]-B.from[1])*.22,-4,4),3.2,clamp((B.to[0]-B.from[0])*.2,-3,3))}else if(p.type==='int')calls.push({s:'INTERCEPTED',t:0,d:1.5,c:'#ff8a70'});else if(p.type==='sack')U.hype.value=.25;else if(p.type==='gain'){const g=Math.round(p.X-G.los);if(g>=1)TXT.push({x:p.X,z:ballPos.z,t:'+'+g,c:'#ffd91a',life:.95});U.hype.value=clamp(g/16,.1,.9)}try{if(IS_TOUCH&&navigator.vibrate)navigator.vibrate(p.type==='gain'?18:[25,40,25])}catch(e){}}}
  if(ph!=='dead'&&wasPhase==='dead'){looseV=null;tdT=0}
  if(ph==='final'&&wasPhase!=='final'&&G.home>G.away){U.hype.value=1.4;confetti(G.los+1,300)}
  if(ph==='live'&&wasPhase==='pre'){snapAt=time;}
  if(ph!==wasPhase&&(ph==='title'||wasPhase==='title'||(wasPhase==='season'&&ph==='call')))camCut=true;
  if(ph==='pre'&&wasPhase!=='pre'&&Math.abs(C.x-G.los)>30)camCut=true;wasPhase=ph;
  const slow=ph==='dead'&&time-deadAt<.16?.22:1,dt=(['live','air','run','dead'].includes(ph)?gdt||rdt:rdt)*slow;time+=dt;vdt=dt;U.time.value=time;U.hype.value=damp(U.hype.value,ph==='run'?.16:ph==='air'?.2:0,ph==='dead'?.35:1.2,dt);
  setLook(ph==='title'?'gold':wantLook());paintField();paintBoard();paintCrowd();
  if(ph==='maker'||$('#study').classList.contains('on'))return; // those screens cover the field completely
  if(P!==routeP)buildRoutes();const showR=ph==='pre'&&G.showRoutes!==false;routeG.visible=showR||(ph==='live'&&time-snapAt<.3);routeG.position.x=G.los;RT.forEach(m=>{m.material.uniforms.r.value=(time-routeAt)*26;m.material.uniforms.o.value=ph==='pre'?1:clamp(1-(time-snapAt)/.3,0,1)});
  const play=['pre','live','air','run','dead'].includes(ph);losM.visible=play;ltgM.visible=play&&G.line===35&&G.mode!=='pat'&&!G.practice;losM.position.x=G.los;ltgM.position.x=35;losM.position.z=ltgM.position.z=0;
  flagHand.visible=false;players(al,dt);ball(al,dt);aiming();particles(dt);moveCam(rdt);sky.position.copy(cam.position);ren.render(scn,cam);overlay(rdt);perf(rdt)}};
const pickGround={};
SCENE.dbg={C,act,setLook:n=>{setLook(n)},get cam(){return cam},get ren(){return ren},get ball(){return ballM},ballPos,slot,step(d){},PT};
})();
