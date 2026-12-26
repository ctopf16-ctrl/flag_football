// The place: a grass field in a city park, late on a sunny afternoon. Grass, painted lines, trees, the path and the block behind it.
// field.js calls WORLD.init once, WORLD.paint when the fonts are in, and WORLD.update every frame. World units are yards:
// x = downfield, z = across, y = up. The near side (z > 0) stays open grass: the camera looks in over it.
(function(){
const T3=THREE,{Vector3:V3}=T3,PI=Math.PI;let ren,scn;const tc=new T3.Color(),m4=new T3.Matrix4();
const FX0=-13,FX1=83,FZ=15.5,ZF=-16.8,ZB=-36; // the painted area, the low fence and the front of the houses
const TOWERS=[[4,30],[10,-19],[38,-19],[66,-19]];
const FONT='"Barlow Condensed","Arial Narrow",Arial,sans-serif',LINE='#f6f5ec',NAVY='#2c5688',CORAL='#d9563c';
let fieldTex,wearTex,seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)];
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function cvs(w,h,f,rep){const c=mk(w,h);f(c.getContext('2d'),w,h);const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());if(rep)t.wrapS=t.wrapT=T3.RepeatWrapping;return t}
const wetAt=()=>false; // dry all day

// ===== paint on the grass: clear where there is none, so the shader can let blades poke through it =====
function paintField(){const c=fieldTex.image,g=c.getContext('2d'),k=c.width/(FX1-FX0),X=x=>(x-FX0)*k,Z=z=>(z+FZ)*k;seed=7;g.globalAlpha=1;g.clearRect(0,0,c.width,c.height);
 const line=(x,z,w,h,a)=>{g.globalAlpha=a;g.fillStyle=LINE;g.fillRect(X(x),Z(z),w*k,h*k)};
 // end zones: one coat of paint, a plain word
 const ez=(x,col,word,rot)=>{g.globalAlpha=.84;g.fillStyle=col;g.fillRect(X(x),Z(-12.5),10*k,25*k);g.save();g.translate(X(x+5),Z(0));g.rotate(rot);g.globalAlpha=.92;g.fillStyle=LINE;g.font=`800 ${6.2*k}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';const m=g.measureText(word).width,sx=Math.min(1.5,19*k/m);g.scale(sx,1);g.fillText(word,0,.35*k);g.restore()};
 ez(-10,CORAL,'HOME',-PI/2);ez(70,NAVY,'AWAY',PI/2);
 line(-10.25,-12.85,90.5,.35,.95);line(-10.25,12.5,90.5,.35,.95);line(-10.25,-12.85,.32,25.7,.95);line(80,-12.85,.32,25.7,.95);
 for(let x=0;x<=70;x+=5){const gl=x===0||x===70;line(x-(gl?.18:.075),-12.5,gl?.36:.15,25,gl?.98:x%10?.72:.9)}
 for(let x=1;x<70;x++)if(x%5)for(const z of[-12.3,-4.5,3.9,11.7])line(x-.055,z,.11,.6,.75);
 g.fillStyle=LINE;g.textAlign='center';g.textBaseline='middle';
 for(let x=10;x<70;x+=10){const n=String(x<=35?x:70-x);for(const z of[-8.6,8.6]){g.globalAlpha=.9;g.font=`800 ${3.3*k}px ${FONT}`;g.fillText(n[0],X(x-.98),Z(z+.18));g.fillText(n[1],X(x+.98),Z(z+.18));
  if(x!==30&&x!==40){const s=x<35?-1:1,ax=x+s*2.5;g.beginPath();g.moveTo(X(ax+s*.5),Z(z));g.lineTo(X(ax),Z(z-.36));g.lineTo(X(ax),Z(z+.36));g.fill()}}}
 // where feet and rain have thinned it out
 g.globalCompositeOperation='destination-out';for(let i=0;i<230;i++){const r=(.3+rnd()*1.3)*k,x=X(-10+rnd()*90),z=Z((rnd()-.5)*26),q=g.createRadialGradient(x,z,0,x,z,r);q.addColorStop(0,'#000');q.addColorStop(1,'#0000');g.globalAlpha=.1+rnd()*.28;g.fillStyle=q;g.fillRect(x-r,z-r,r*2,r*2)}
 g.globalCompositeOperation='source-over';g.globalAlpha=1;fieldTex.needsUpdate=true}
// how worn the grass is, 0-1: the middle of the field, the snap lanes, the goal mouths and the bench side
function paintWorn(g,w,h){const k=w/(FX1-FX0);seed=23;g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';
 const b=(x,z,r,a,sq)=>{g.save();g.translate((x-FX0)*k,(z+FZ)*k);g.scale(1,sq||1);const q=g.createRadialGradient(0,0,0,0,0,r*k);q.addColorStop(0,`rgba(255,255,255,${a})`);q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(-r*k,-r*k,2*r*k,2*r*k);g.restore()};
 for(let i=0;i<150;i++)b(2+rnd()*66,(rnd()+rnd()+rnd()-1.5)*7,.7+rnd()*2.4,.07+rnd()*.13,.5+rnd()*.5);
 for(const x of[5,20,35,50,65])for(let i=0;i<16;i++)b(x+(rnd()-.5)*4.5,(rnd()-.5)*4.5,.5+rnd()*1.5,.12+rnd()*.2,.7);
 for(let i=0;i<70;i++)b(-12+rnd()*94,-14.1-rnd()*1.4,.6+rnd()*1.6,.1+rnd()*.22,.5);g.globalCompositeOperation='source-over'}
function ground(){
 // tileable grass: thousands of short blades, light and dark. r: blades, g: big soft clumps
 const det=cvs(512,512,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);seed=9;g.lineCap='round';for(let i=0;i<17000;i++){const x=rnd()*w,y=rnd()*h,l=4+rnd()*10,a=-PI/2+(rnd()-.5)*1.7,v=rnd();g.strokeStyle=v<.5?`rgba(0,0,0,${.12+v*.5})`:`rgba(255,255,255,${(v-.42)*.6})`;g.lineWidth=.8+rnd()*1.3;for(const ox of[0,x<16?w:-w])for(const oy of[0,y<16?h:-h]){if(ox&&x>16&&x<w-16||oy&&y>16&&y<h-16)continue;g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l);g.stroke()}}},1);det.colorSpace='';
 const cl=cvs(256,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);seed=31;for(let i=0;i<420;i++){const x=rnd()*w,y=rnd()*h,r=6+rnd()*34,c=rnd()<.5?'0,0,0':'255,255,255',a=.05+rnd()*.12;for(const ox of[-w,0,w])for(const oy of[-h,0,h]){const q=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);q.addColorStop(0,`rgba(${c},${a})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(x+ox-r,y+oy-r,r*2,r*2)}}},1);cl.colorSpace='';
 const fw=FX1-FX0,big=Math.min(4096,ren.capabilities.maxTextureSize);fieldTex=cvs(big,Math.round(big*FZ*2/fw),()=>{});fieldTex.premultiplyAlpha=true;
 const worn=cvs(1024,Math.round(1024*FZ*2/fw),paintWorn);worn.colorSpace='';
 const m=new T3.MeshLambertMaterial();m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uDet:{value:det},uCl:{value:cl},uLine:{value:fieldTex},uWorn:{value:worn}});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGr;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGr=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGr;uniform sampler2D uDet,uCl,uLine,uWorn;').replace('#include <color_fragment>',`#include <color_fragment>
vec2 gp=vGr.xz;float bl=texture2D(uDet,gp*.31).r*.6+texture2D(uDet,gp.yx*.83+.37).r*.4,c1=texture2D(uCl,gp*.043).r,c2=texture2D(uCl,gp.yx*.115+.2).r;
vec2 fu=vec2((gp.x-(${FX0.toFixed(1)}))/${fw.toFixed(1)},.5-gp.y/${(FZ*2).toFixed(1)});float inF=step(abs(fu.x-.5),.5)*step(abs(fu.y-.5),.5);
float st=smoothstep(-.12,.12,sin((gp.x+(c1-.5)*.7)*${(PI/5).toFixed(5)}))*2.-1.;float mown=smoothstep(20.5,19.5,abs(gp.y))*smoothstep(${(ZF-.3).toFixed(1)},${(ZF+.3).toFixed(1)},gp.y);
vec3 gr=mix(vec3(.066,.150,.030),vec3(.215,.325,.085),clamp((bl-.5)*4.2+.5,0.,1.));
gr=mix(gr,gr*vec3(1.35,1.12,.8),smoothstep(.5,.68,c1));gr*=.82+c2*.4;gr*=1.+st*.17*mown;gr*=mix(.86,1.,mown);
float wo=(texture2D(uWorn,fu).r*inF+smoothstep(.55,.72,c2)*.1)*1.15+(bl-.5)*.75+(c2-.5)*.9;
gr=mix(gr,vec3(.270,.285,.105)*(.45+bl*1.1),smoothstep(.12,.42,wo)*.6);
gr=mix(gr,vec3(.300,.235,.125)*(.45+bl*1.1),smoothstep(.40,.72,wo)*.8);
vec4 pt=texture2D(uLine,fu)*inF;pt*=mix(.8,1.,smoothstep(.3,.5,bl));
diffuseColor.rgb=gr*(1.-pt.a)+pt.rgb*(.55+bl*.7);`)};
 const f=new T3.Mesh(new T3.PlaneGeometry(260,130),m);f.rotation.x=-PI/2;f.position.set(35,0,18);f.receiveShadow=true;scn.add(f);
 const dc=mk(2048,Math.round(2048*FZ*2/fw));wearTex=new T3.CanvasTexture(dc);wearTex.colorSpace=T3.SRGBColorSpace;const w=new T3.Mesh(new T3.PlaneGeometry(fw,FZ*2),new T3.MeshLambertMaterial({map:wearTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));w.rotation.x=-PI/2;w.position.set((FX0+FX1)/2,.008,0);w.receiveShadow=true;scn.add(w)}

// ===== everything solid is one mesh =====
const GP=[],GN=[],GC=[];const nm=new V3(),pv=new V3(),mx=new T3.Object3D();
function put(geo,col,x,y,z,sx,sy,sz,ry,rx,rz){const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position,n=g.attributes.normal;mx.position.set(x,y,z);mx.rotation.set(rx||0,ry||0,rz||0,'YXZ');mx.scale.set(sx,sy==null?sx:sy,sz==null?sx:sz);mx.updateMatrix();tc.set(col);const s=mx.scale;
 for(let i=0;i<p.count;i++){pv.fromBufferAttribute(p,i).applyMatrix4(mx.matrix);nm.fromBufferAttribute(n,i);nm.set(nm.x/s.x,nm.y/s.y,nm.z/s.z).applyQuaternion(mx.quaternion).normalize();GP.push(pv.x,pv.y,pv.z);GN.push(nm.x,nm.y,nm.z);GC.push(tc.r,tc.g,tc.b)}}
// a flat outline pushed out sideways: car bodies, roofs, ramps
function prism(pts,w,top){const P=[],t=top||1,q=(a,b,c)=>P.push(...a,...b,...c),n=pts.length,F=pts.map(([x,y,k])=>[x,y,w/2*(k||1)*t]),B=pts.map(([x,y,k])=>[x,y,-w/2*(k||1)*t]);for(let i=1;i<n-1;i++){q(F[0],F[i],F[i+1]);q(B[0],B[i+1],B[i])}for(let i=0;i<n;i++){const j=(i+1)%n;q(F[i],B[i],B[j]);q(F[i],B[j],F[j])}const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.computeVertexNormals();return g}
function solid(){const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(GP,3));g.setAttribute('normal',new T3.Float32BufferAttribute(GN,3));g.setAttribute('color',new T3.Float32BufferAttribute(GC,3));GP.length=GN.length=GC.length=0;const m=new T3.Mesh(g,new T3.MeshLambertMaterial({vertexColors:true}));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scn.add(m)}
function props(){seed=51;const BX=new T3.BoxGeometry(1,1,1),CY=new T3.CylinderGeometry(1,1,1,10),SPH=new T3.SphereGeometry(1,10,7);
 const box=(c,x,y,z,w,h,d,ry,rx,rz)=>put(BX,c,x,y,z,w,h,d,ry,rx,rz),cyl=(c,x,y,z,r,h,rx,rz,ry)=>put(CY,c,x,y,z,r,h,r,ry,rx,rz);
 // the path through the park, then a low stone wall, the sidewalk and the street
 box('#c9b795',35,.02,-19.6,190,.04,2.6);box('#a8a294',35,.05,-18.25,190,.1,.12);box('#a8a294',35,.05,-20.95,190,.1,.12);
 box('#9a9284',35,.42,-27.5,190,.84,.5);box('#b9b1a1',35,.88,-27.5,190,.12,.66);box('#b8b4aa',35,.04,-29.2,190,.08,2.8);box('#5b5d63',35,.03,-32.4,190,.06,3.8);box('#b8b4aa',35,.05,-35.2,190,.1,1.8);
 // low park fence
 const ir='#2f4238';for(let x=-46;x<=118;x+=3){cyl(ir,x,.55,ZF,.05,1.1)}for(const y of[1.05,.62,.2])cyl(ir,36,y,ZF,.035,166,0,PI/2);
 // benches along the path and the team bench by the field
 const bench=(x,z,l,c)=>{for(const o of[-.17,0,.17])box(c,x,.5,z+o,l,.06,.14);for(const o of[.72,.9])box(c,x,o,z-.3,l,.12,.05);for(const s of[-l*.42,l*.42]){box('#30343a',x+s,.25,z,.08,.5,.44);box('#30343a',x+s,.72,z-.27,.07,.5,.06)}};
 for(const x of[-22,-4,10,26,45,62,79,96])bench(x,-21.4,2.2,'#8a5f38');
 const slab=(x,z)=>{box('#c7ccd0',x,.48,z,4.4,.07,.5);for(const s of[-1.7,0,1.7])box('#8a9096',x+s,.23,z,.08,.46,.42)};slab(14.2,-15.5);slab(56,-15.5);
 // small bleacher
 for(let r=0;r<4;r++){box('#c3c9cd',35,.45+r*.42,-22.2-r*.75,11,.07,.42);box('#a5acb1',35,.2+r*.42,-21.85-r*.75,11,.05,.3);for(const s of[-5,-1.7,1.7,5])box('#7d858b',35+s,(.45+r*.42)/2,-22.2-r*.75,.07,.45+r*.42,.07)}
 // what people brought: duffels, backpacks, coolers, bottles, a ball bag, a jacket or two
 const duf=(x,z,c,r)=>{put(CY,c,x,.23,z,.23,.95,.23,r,0,PI/2);box('#22262c',x,.44,z,.42,.04,.08,r)},pack=(x,z,c,r)=>{box(c,x,.32,z,.42,.62,.3,r);box('#22262c',x,.24,z+.17,.32,.28,.08,r);put(SPH,c,x,.62,z,.21,.12,.15,r)};
 [[11.1,'#2d4f7c'],[17.6,'#3b3f46'],[24.6,'#b4552f'],[40.8,'#4b6a4f'],[52.2,'#2b2f36'],[60.2,'#7a4b63'],[69,'#2d4f7c'],[4,'#3b3f46']].forEach(([x,c],i)=>duf(x,-15.3-(i%2)*.3,c,(i*.7)%1-.4));
 [[12.3,'#c98a2c'],[16.6,'#3f6f8c'],[27,'#2b2f36'],[43,'#a43d3a'],[54.1,'#5c7d53'],[58.8,'#2f4a73'],[71,'#c98a2c']].forEach(([x,c],i)=>pack(x,-15.6,c,(i*1.7)%1-.5));
 for(const[x,c]of[[22.4,'#c4423a'],[47.3,'#2f6fa8'],[1,'#2f6fa8']]){box(c,x,.3,-15.5,1,.56,.6,.08);box('#f0eee6',x,.63,-15.5,1.06,.12,.66,.08);box('#d8d6ce',x,.72,-15.5,.6,.06,.08,.08)}
 cyl('#e8852c',34.8,.72,-15.6,.27,.62);cyl('#f3f1ea',34.8,1.07,-15.6,.29,.1);for(const s of[-.28,.28])box('#777d84',34.8+s,.2,-15.6,.06,.4,.4);box('#9aa0a6',34.8,.4,-15.6,.8,.04,.5);
 for(let i=0;i<12;i++)cyl(pick(['#6fb7d6','#e9ecec','#d9793a','#4d8f68']),9.6+i*4.9+rnd(),.15,-14.9-rnd()*.3,.055,.3);
 for(const[x,z,r]of[[30.2,-15.2,.3],[30.75,-15.45,1.5],[30.3,-15.75,2.4]])put(SPH,'#8a4a26',x,.14,z,.26,.14,.14,r);
 // lamp posts on the path, off until dark
 for(const x of[-14,18,52,86]){cyl('#26332c',x,1.9,-21.6,.07,3.8);cyl('#26332c',x,.2,-21.6,.16,.4);put(SPH,'#f7efd8',x,3.95,-21.6,.24,.3,.24);cyl('#26332c',x,4.26,-21.6,.2,.08)}
 // parked cars across the street
 [[-30,'#5e6a74'],[-16,'#e6e2d8'],[-3,'#96342e'],[9,'#2d3b4c'],[21,'#d8d5cc'],[33.6,'#46604c'],[46,'#22262b'],[58,'#a9b2b8'],[70,'#c39336'],[83,'#33507a'],[97,'#e6e2d8']].forEach(([x,c])=>{box(c,x,.62,-33.4,4.4,.62,1.8);box('#2a333b',x-.15,1.15,-33.4,2.5,.5,1.6);box(c,x-.15,1.43,-33.4,2.2,.08,1.55);for(const a of[-1.4,1.4])cyl('#16181b',x+a,.36,-32.55,.36,.2,PI/2)});
 // trees: trunk here, leaves below
 const TR=[];for(let x=-52,i=0;x<124;x+=8.5+rnd()*3.5,i++)TR.push([x,-24.6+rnd()*1.5,.9+rnd()*.35]);for(let x=-46;x<120;x+=13+rnd()*5)TR.push([x,-29.3,.7+rnd()*.15]);for(const z of[-14,-3,9])for(const x of[-32,102])TR.push([x+rnd()*6,z+rnd()*4,1+rnd()*.3]);
 const L=[];TR.forEach(([x,z,s])=>{cyl('#5b4632',x,1.7*s,z,.23*s,3.4*s);for(const a of[0,2.1,4.2])put(CY,'#5b4632',x+Math.cos(a)*.7*s,3.8*s,z+Math.sin(a)*.7*s,.1*s,2*s,.1*s,0,Math.sin(a)*.6,-Math.cos(a)*.6);const hue=pick(['#4f7a2c','#5c8432','#456f2b','#7f8a2e','#b58a2c']);
  for(let i=0;i<9;i++){const a=i*2.4,r=i?1.5*s*Math.sqrt(rnd())+.4:0,bx=x+Math.cos(a)*r,by=(4.7+rnd()*2.6)*s,bz=z+Math.sin(a)*r,br=(1.15+rnd()*.55)*s;put(SPH,'#'+tc.set(hue).multiplyScalar(.62).getHexString(),bx,by,bz,br*.86,br*.78,br*.86,a);for(let j=0;j<34;j++){const u=rnd()*2-.75,t=rnd()*6.283,q=Math.sqrt(Math.max(0,1-Math.min(1,u*u)));L.push([bx+Math.cos(t)*q*br,by+Math.min(1,u)*br*.9,bz+Math.sin(t)*q*br,(.5+rnd()*.5)*s,hue,.8+rnd()*.55,Math.cos(t)*q,Math.max(.15,u),Math.sin(t)*q])}}});
 // hedge behind the fence, in clumps
 for(let x=-44;x<116;x+=1.1+rnd()*.7)if(Math.sin(x*.4)>-.2)put(SPH,pick(['#476b2c','#527833','#3d6128']),x,.42,ZF-.75,.75+rnd()*.3,.55+rnd()*.25,.5,rnd()*3);
 solid();
 const leaf=cvs(64,64,(g,w)=>{g.clearRect(0,0,w,w);for(let i=0;i<20;i++){const v=170+Math.floor(rnd()*85);g.fillStyle=`rgb(${v},${v},${v})`;const a=rnd()*6.28,r=rnd()*22;g.beginPath();g.ellipse(32+Math.cos(a)*r,32+Math.sin(a)*r,7,3.8,rnd()*6,0,7);g.fill()}}),lm=new T3.InstancedMesh(new T3.PlaneGeometry(1,1),new T3.MeshLambertMaterial({map:leaf,alphaTest:.5,side:T3.DoubleSide}),L.length),o=new T3.Object3D();
 L.forEach((l,i)=>{o.position.set(l[0],l[1],l[2]);o.lookAt(l[0]+l[6]+rnd()-.5,l[1]+l[7]+rnd()*.6,l[2]+l[8]+rnd()-.5);o.rotateZ(rnd()*6);o.scale.setScalar(l[3]*1.5);o.updateMatrix();lm.setMatrixAt(i,o.matrix);lm.setColorAt(i,tc.set(l[4]).multiplyScalar(l[5]*1.25))});lm.frustumCulled=false;lm.receiveShadow=true;scn.add(lm);
 // a few fallen leaves on the grass, mostly off the field
 const N=420,fl=new T3.InstancedMesh(new T3.PlaneGeometry(.2,.13),new T3.MeshLambertMaterial({side:T3.DoubleSide}),N);for(let i=0;i<N;i++){const e=rnd();o.position.set(-24+rnd()*118,.025,e<.5?13.6+rnd()*13:e<.88?-13.4-rnd()*7:(rnd()-.5)*25);o.rotation.set(-PI/2+(rnd()-.5)*.6,0,rnd()*6);o.scale.setScalar(.7+rnd()*.7);o.updateMatrix();fl.setMatrixAt(i,o.matrix);fl.setColorAt(i,tc.set(pick(['#c98f2e','#b5652a','#d6ac45','#8f7a34'])))}fl.frustumCulled=false;fl.receiveShadow=true;scn.add(fl);
 // soft orange discs and corner pylons
 const cg=new T3.LatheGeometry([[.27,0],[.27,.05],[.17,.06],[.03,.55],[0,.55]].map(q=>new T3.Vector2(q[0],q[1])),10),cs=[];for(let x=0;x<=70;x+=10)for(const z of[-13.3,13.3])cs.push([x,z]);[[-10,-12.9],[-10,12.9],[80,-12.9],[80,12.9]].forEach(c=>cs.push(c));const cm=new T3.InstancedMesh(cg,new T3.MeshLambertMaterial(),cs.length);cs.forEach((c,i)=>{m4.makeTranslation(c[0],0,c[1]);cm.setMatrixAt(i,m4);cm.setColorAt(i,tc.set(c[0]%70?'#f07a2c':'#f4e04a'))});cm.castShadow=true;cm.frustumCulled=false;scn.add(cm)}

// ===== the block across the street and the skyline behind it, painted once =====
function city(){
 const row=cvs(4096,512,(g,w,h)=>{seed=5;const k=w/190,Y=y=>h-y*k;g.clearRect(0,0,w,h);for(let x=0;x<190;){const bw=6+Math.floor(rnd()*3),bh=7.5+rnd()*4.5,c=pick(['#9c5a44','#8a4a3a','#b07a5a','#7d5546','#a8694c','#c2a27c','#8f6a58']),n=Math.round(bw/2);g.fillStyle=c;g.fillRect(x*k,Y(bh),bw*k,bh*k);
  g.fillStyle='rgba(0,0,0,.05)';for(let y=0;y<bh;y+=.35)g.fillRect(x*k,Y(y),bw*k,1);g.fillStyle='rgba(60,30,20,.55)';g.fillRect(x*k,Y(bh),bw*k,.7*k);g.fillStyle='rgba(255,235,200,.35)';g.fillRect(x*k,Y(bh+.1),bw*k,.22*k);
  for(let f=0;f*3.1+3<bh-1.6;f++)for(let i=0;i<n;i++){const wx=x+bw*(i+.5)/n-.5,wy=1.5+f*3.1;if(!f&&i===0){g.fillStyle='#4a3226';g.fillRect((wx-.1)*k,Y(3.1),1.2*k,2.2*k);g.fillStyle='#b8a890';for(let t=0;t<4;t++)g.fillRect((wx-.4)*k,Y(1-t*.25),1.8*k,.25*k+1);continue}
   g.fillStyle='#e0d2b8';g.fillRect((wx-.14)*k,Y(wy+2),1.28*k,2.1*k);g.fillStyle=pick(['#33414c','#3d4f5c','#f2c987','#5f7684','#46535c']);g.fillRect(wx*k,Y(wy+1.85),1*k,1.85*k);g.fillStyle='#e0d2b8';g.fillRect(wx*k,Y(wy+.96),1*k,.08*k)}
  g.fillStyle='rgba(30,15,20,.25)';g.fillRect((x+bw)*k-3,Y(bh),3,bh*k);x+=bw}});
 const m=new T3.Mesh(new T3.PlaneGeometry(190,23.75),new T3.MeshBasicMaterial({map:row,transparent:true,alphaTest:.4}));m.position.set(35,11.87,ZB);scn.add(m);
 const sky=cvs(2048,512,(g,w,h)=>{seed=12;const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#7fb0d6');q.addColorStop(.55,'#c9d6d2');q.addColorStop(.82,'#f6d9a4');q.addColorStop(1,'#f3c98d');g.fillStyle=q;g.fillRect(0,0,w,h);
  for(let i=0;i<26;i++){const x=rnd()*w,y=h*(.1+rnd()*.45),r=30+rnd()*80;g.save();g.translate(x,y);g.scale(1,.16);const c=g.createRadialGradient(0,0,0,0,0,r);c.addColorStop(0,'rgba(255,246,230,.55)');c.addColorStop(1,'rgba(255,246,230,0)');g.fillStyle=c;g.fillRect(-r,-r,2*r,2*r);g.restore()}
  for(const[col,lo,hi]of[['#b9bcc0',.3,.62],['#9aa2ab',.22,.46]])for(let x=-20;x<w;){const bw=24+rnd()*44,bh=h*(lo+rnd()*(hi-lo));g.fillStyle=col;g.fillRect(x,h-bh,bw,bh);if(rnd()<.25)g.fillRect(x+bw*.45,h-bh-30,3,30);if(rnd()<.35)g.fillRect(x+bw*.2,h-bh-12,bw*.6,12);g.fillStyle='rgba(255,214,150,.3)';g.fillRect(x,h-bh,bw*.18,bh);g.fillStyle='rgba(60,75,95,.16)';for(let y=h-bh+8;y<h;y+=9)for(let a=5;a<bw-5;a+=7)g.fillRect(x+a,y,4,5);x+=bw+rnd()*14}});
 const s=new T3.Mesh(new T3.PlaneGeometry(420,105),new T3.MeshBasicMaterial({map:sky}));s.position.set(35,46,-95);scn.add(s)}

// ===== marks feet leave: bent grass and a little dirt, there all game =====
const SC=[],scuff=(x,z,a,l,w,o)=>{if(SC.length<400)SC.push([x,z,a,l,w,o])};
function stampWear(clear){const c=wearTex.image,g=c.getContext('2d'),k=c.width/(FX1-FX0);if(clear)g.clearRect(0,0,c.width,c.height);if(!SC.length&&!clear)return;
 g.lineCap='round';SC.forEach(([x,z,a,l,w,o],i)=>{g.save();g.translate((x-FX0)*k,(z+FZ)*k);g.rotate(a);g.strokeStyle=i%3?'#4a3a22':'#27401a';for(let j=-1;j<2;j++){g.globalAlpha=Math.min(.34,o*.6);g.lineWidth=w*k*.42;g.beginPath();g.moveTo(-l*k*(.5-Math.abs(j)*.12),j*w*k*.4);g.quadraticCurveTo(0,l*k*.1+j*w*k*.4,l*k*(.45-Math.abs(j)*.1),j*w*k*.4);g.stroke()}g.restore()});SC.length=0;wearTex.needsUpdate=true}

// ===== lights: a low warm sun over the near-left shoulder, so shadows run long but faces still read, and blue sky for fill =====
const SUN=new V3(-.8,1,.5).normalize();let sun,fill;
function lights(){sun=new T3.DirectionalLight('#ffdca6',4);sun.castShadow=true;fill=new T3.HemisphereLight('#cfe2f2','#8a8a55',1.7);sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{near:20,far:100});sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;sun.shadow.radius=2;scn.add(sun,sun.target,fill);scn.background=new T3.Color('#c9d6d2')}
window.WORLD={FX0,FX1,FZ,TOWERS,SUN,cvs,scuff,stampWear,wetAt,get sun(){return sun},get fill(){return fill},
 init(r,s){ren=r;scn=s;lights();ground();props();city()},
 paint(){paintField()},
 // i: {phase, ballPos, td (someone just scored), cam}
 update(dt,time,i){fill.intensity=i.phase==='title'?1.95:1.7}};
})();
