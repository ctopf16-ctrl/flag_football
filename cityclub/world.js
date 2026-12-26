// The place: a field of black grass on a fenced city block, at night. Grass, chalk lines, brick walls with painted signs and lit windows, parked cars,
// neon, string lights, floodlights and the skyline. field.js calls WORLD.init once, WORLD.paint when the fonts are in, and WORLD.update
// every frame. World units are yards: x = downfield, z = across, y = up. The near side (z > 0) stays open grass: the camera looks in over it.
(function(){
const T3=THREE,{Vector3:V3}=T3,PI=Math.PI;let ren,scn;const tc=new T3.Color(),m4=new T3.Matrix4();
const FX0=-13,FX1=83,FZ=15.5,ZW=-21.5,XL=-17.5,XR=87.5,ZF=-16.6; // the painted area, the walls and the fence
const LAMPS=[10,38,66],FLOODS=[-4,24,52,78],TOWERS=[[4,30],[10,-19],[38,-19],[66,-19]];
const FONT='"Big Shoulders Display","Barlow Condensed","Arial Narrow",sans-serif',LINE='#ece7da',SOD='#ffa347',TEAL='#2fe0cf';
let fieldTex,wearTex,seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)];
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function cvs(w,h,f,rep){const c=mk(w,h);f(c.getContext('2d'),w,h);const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());if(rep)t.wrapS=t.wrapT=T3.RepeatWrapping;return t}
const wetAt=()=>false; // dry all day

// ===== lettering =====
// a word in plain block letters, spaced a little, centred on cx, cy
function sign(g,word,cx,cy,h,col,gap){const s=h*(gap==null?.06:gap),L=[...word];g.font=`900 ${h}px ${FONT}`;g.textAlign='left';g.textBaseline='middle';g.fillStyle=col;const w=L.map(c=>g.measureText(c).width+s);let x=cx-(w.reduce((a,b)=>a+b,0)-s)/2;L.forEach((c,i)=>{g.fillText(c,x,cy+h*.04);x+=w[i]})}

// ===== paint on the grass: clear where there is none, so the shader can let blades poke through it =====
function paintField(){const c=fieldTex.image,g=c.getContext('2d'),k=c.width/(FX1-FX0),X=x=>(x-FX0)*k,Z=z=>(z+FZ)*k;g.globalAlpha=1;g.clearRect(0,0,c.width,c.height);
 const line=(x,z,w,h,a)=>{g.globalAlpha=a;g.fillStyle=LINE;g.fillRect(X(x),Z(z),w*k,h*k)};
 // end zones: one quiet colour each and the word in chalk
 const ez=(x,col,word,rot)=>{g.globalAlpha=.9;g.fillStyle=col;g.fillRect(X(x),Z(-12.6),10*k,25.2*k);g.save();g.translate(X(x+5),Z(0));g.rotate(rot);g.globalAlpha=.62;sign(g,word,0,0,6*k,LINE,.16);g.restore()};
 ez(-10,'#4a2f25','HOME',-PI/2);ez(70,'#23403f','AWAY',PI/2);
 line(-10.25,-12.8,90.5,.3,.85);line(-10.25,12.5,90.5,.3,.85);line(-10.25,-12.5,.3,25,.85);line(79.95,-12.5,.3,25,.85);
 for(let x=0;x<=70;x+=5){const w=x===0||x===70?.36:.14;line(x-w/2,-12.5,w,25,x%70?x%10?.42:.6:.95)}
 for(let x=1;x<70;x++)if(x%5)for(const z of[-12.3,-4.4,3.9,11.8])line(x-.05,z,.1,.5,.45);
 g.globalAlpha=.7;for(let x=10;x<70;x+=10){const n=String(x<=35?x:70-x);for(const z of[-8.6,8.6]){sign(g,n[0],X(x-.8),Z(z),2.7*k,LINE);sign(g,n[1],X(x+.8),Z(z),2.7*k,LINE);
  if(x!==30&&x!==40){const s=x<35?-1:1,ax=x+s*2.1;g.beginPath();g.moveTo(X(ax+s*.5),Z(z));g.lineTo(X(ax),Z(z-.26));g.lineTo(X(ax),Z(z+.26));g.fill()}}}
 g.globalAlpha=1;fieldTex.needsUpdate=true}
// how worn the grass is, 0-1: the middle of the field, the snap lanes, the goal mouths and the bench side
function paintWorn(g,w,h){const k=w/(FX1-FX0);seed=23;g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';
 const b=(x,z,r,a,sq)=>{g.save();g.translate((x-FX0)*k,(z+FZ)*k);g.scale(1,sq||1);const q=g.createRadialGradient(0,0,0,0,0,r*k);q.addColorStop(0,`rgba(255,255,255,${a})`);q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(-r*k,-r*k,2*r*k,2*r*k);g.restore()};
 for(let i=0;i<150;i++)b(2+rnd()*66,(rnd()+rnd()+rnd()-1.5)*7,.7+rnd()*2.4,.07+rnd()*.13,.5+rnd()*.5);
 for(const x of[5,20,35,50,65])for(let i=0;i<16;i++)b(x+(rnd()-.5)*4.5,(rnd()-.5)*4.5,.5+rnd()*1.5,.12+rnd()*.2,.7);
 for(let i=0;i<70;i++)b(-12+rnd()*94,-14.1-rnd()*1.4,.6+rnd()*1.6,.1+rnd()*.22,.5);g.globalCompositeOperation='source-over'}
const GU={uNeon:{value:1},uTime:{value:0}};
function ground(){
 // tileable grass: thousands of short blades, light and dark. r: blades, g: big soft clumps
 const det=cvs(512,512,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);seed=9;g.lineCap='round';for(let i=0;i<17000;i++){const x=rnd()*w,y=rnd()*h,l=4+rnd()*10,a=-PI/2+(rnd()-.5)*1.7,v=rnd();g.strokeStyle=v<.5?`rgba(0,0,0,${.12+v*.5})`:`rgba(255,255,255,${(v-.42)*.6})`;g.lineWidth=.8+rnd()*1.3;for(const ox of[0,x<16?w:-w])for(const oy of[0,y<16?h:-h]){if(ox&&x>16&&x<w-16||oy&&y>16&&y<h-16)continue;g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l);g.stroke()}}},1);det.colorSpace='';
 const cl=cvs(256,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);seed=31;for(let i=0;i<420;i++){const x=rnd()*w,y=rnd()*h,r=6+rnd()*34,c=rnd()<.5?'0,0,0':'255,255,255',a=.05+rnd()*.12;for(const ox of[-w,0,w])for(const oy of[-h,0,h]){const q=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);q.addColorStop(0,`rgba(${c},${a})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(x+ox-r,y+oy-r,r*2,r*2)}}},1);cl.colorSpace='';
 const fw=FX1-FX0,big=Math.min(4096,ren.capabilities.maxTextureSize);fieldTex=cvs(big,Math.round(big*FZ*2/fw),()=>{});fieldTex.premultiplyAlpha=true;
 const worn=cvs(1024,Math.round(1024*FZ*2/fw),paintWorn);worn.colorSpace='';
 const m=new T3.MeshLambertMaterial();m.onBeforeCompile=s=>{Object.assign(s.uniforms,GU,{uDet:{value:det},uCl:{value:cl},uLine:{value:fieldTex},uWorn:{value:worn}});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGr;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGr=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGr;uniform sampler2D uDet,uCl,uLine,uWorn;uniform float uNeon,uTime;\nfloat pool(vec2 c,vec2 r){vec2 q=(vGr.xz-c)*r;return exp(-dot(q,q));}').replace('#include <color_fragment>',`#include <color_fragment>
vec2 gp=vGr.xz;float bl=texture2D(uDet,gp*.31).r*.6+texture2D(uDet,gp.yx*.83+.37).r*.4,c1=texture2D(uCl,gp*.043).r,c2=texture2D(uCl,gp.yx*.115+.2).r;
vec2 fu=vec2((gp.x-(${FX0.toFixed(1)}))/${fw.toFixed(1)},.5-gp.y/${(FZ*2).toFixed(1)});float inF=step(abs(fu.x-.5),.5)*step(abs(fu.y-.5),.5);
float st=smoothstep(-.12,.12,sin((gp.x+(c1-.5)*.7)*${(PI/5).toFixed(5)}))*2.-1.;float mown=smoothstep(20.5,19.5,abs(gp.y))*step(${ZF.toFixed(1)},gp.y);
float b2=texture2D(uDet,gp*.17+.11).r,b3=texture2D(uDet,gp*.095+.53).r;
vec3 gr=mix(vec3(.004,.005,.008),vec3(.084,.092,.084),pow(clamp((bl*.3+b2*.35+b3*.35-.5)*6.+.42,0.,1.),1.9)); // black blades, with a cold sheen where the light catches one
gr*=.91+c2*.18;gr*=1.+st*.2*mown;gr*=mix(.86,1.,mown);
float wo=(texture2D(uWorn,fu).r*inF+smoothstep(.55,.72,c2)*.1)*1.15+(bl-.5)*.75+(c2-.5)*.9;
gr=mix(gr,vec3(.052,.052,.055)*(.3+bl*1.3),smoothstep(.12,.42,wo)*.3);
gr=mix(gr,vec3(.056,.052,.048)*(.3+bl*1.3),smoothstep(.40,.72,wo)*.35);
vec4 pt=texture2D(uLine,fu)*inF;pt*=mix(.8,1.,smoothstep(.34,.52,bl));
diffuseColor.rgb=gr*(1.-pt.a)+pt.rgb*(.7+bl*.4);
// night: white floodlight in four overlapping pools, amber and neon along the fence, dark past the lines
float key=0.,sod=0.;for(int i=0;i<4;i++)key+=pool(vec2(-4.+float(i)*27.5,0.),vec2(.075,.078));for(int i=0;i<3;i++)sod+=pool(vec2(10.+float(i)*28.,-16.5),vec2(.1,.12));
float teal=pool(vec2(51.,-17.),vec2(.085,.09))*uNeon+.7*pool(vec2(-4.,-17.),vec2(.1,.1)),rose=pool(vec2(24.,-17.),vec2(.1,.1))*uNeon;
// party lights: five soft washes over the field, each drifting slowly between amber, teal and pink, never two neighbours alike
vec3 wash=vec3(0.);for(int i=0;i<5;i++){float n=float(i),a=uTime*.35+n*2.6;vec3 w=max(vec3(0.),vec3(cos(a),cos(a-2.0944),cos(a+2.0944))+.35);w/=w.x+w.y+w.z;
wash+=(vec3(1.,.50,.12)*w.x+vec3(.05,.80,.78)*w.y+vec3(.95,.14,.52)*w.z)*pool(vec2(-5.+n*20.+3.*sin(uTime*.17+n*1.7),(mod(n,2.)<.5?-6.:5.)+2.*cos(uTime*.13+n)),vec2(.085,.11));}
diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,1.1);
diffuseColor.rgb*=(vec3(.22,.24,.28)+vec3(.62,.60,.54)*min(1.1,key)+vec3(.80,.42,.13)*sod+vec3(.04,.60,.60)*teal+vec3(.50,.07,.26)*rose+wash*.85)*(1.-.6*smoothstep(14.5,27.,abs(vGr.z)));
diffuseColor.rgb+=wash*.02*(.5+bl);`)};
 const f=new T3.Mesh(new T3.PlaneGeometry(260,130),m);f.rotation.x=-PI/2;f.position.set(35,0,18);f.receiveShadow=true;f.renderOrder=-2;scn.add(f);
 const dc=mk(2048,Math.round(2048*FZ*2/fw));wearTex=new T3.CanvasTexture(dc);wearTex.colorSpace=T3.SRGBColorSpace;const w=new T3.Mesh(new T3.PlaneGeometry(fw,FZ*2),new T3.MeshLambertMaterial({map:wearTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));w.rotation.x=-PI/2;w.position.set((FX0+FX1)/2,.008,0);w.receiveShadow=true;scn.add(w)}

// blades standing up out of the turf: they lean every way and catch a little light at the tip
function blades(){const P=[],C=[],lean=[[-.05,.02,-.1,.05],[.03,-.03,.02,-.09],[.05,.03,.12,.03],[0,0,-.02,.1]];lean.forEach(([x,z,a,b],i)=>{const h=.14+i*.03;P.push(x-.018,0,z, x+.018,0,z, x+a,h,z+b);C.push(.002,.003,.004,.002,.003,.004,.11,.125,.112)});
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.setAttribute('color',new T3.Float32BufferAttribute(C,3));const N=11000,m=new T3.InstancedMesh(g,new T3.MeshBasicMaterial({vertexColors:true,side:T3.DoubleSide,depthWrite:false}),N),o=new T3.Object3D();seed=77;
 for(let i=0;i<N;i++){const x=FX0-3+rnd()*(FX1-FX0+6),z=ZF+.3+rnd()*37,on=Math.abs(z)<12.8;if(on&&(x<0&&x>-10.3||x>70&&x<80.3||rnd()<.5)){m.setMatrixAt(i,m4.makeScale(0,0,0));continue}o.position.set(x,0,z);o.rotation.y=rnd()*6.3;o.scale.set(.8+rnd()*.9,.6+rnd()*.9,.8+rnd()*.9);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,tc.setScalar(.5+rnd()*1.3))}m.frustumCulled=false;m.renderOrder=-1;scn.add(m)} // after the ground, before anyone standing on it

// ===== walls: brick, murals, windows, with the light already painted in =====
const WH=9;
function wall(len,art,lit){return cvs(Math.min(4096,Math.round(len*38)),Math.round(WH*38*Math.min(4096,Math.round(len*38))/(len*38)),(g,w,h)=>{const k=w/len,Y=y=>h-y*k;g.fillStyle='#6d3a30';g.fillRect(0,0,w,h);
 const bw=.62*k,bh=.24*k;for(let y=0,r=0;y<h;y+=bh,r++)for(let x=-(r%2)*bw/2;x<w;x+=bw){g.fillStyle=pick(['#7a4234','#6a372d','#83493a','#5d3029','#744036']);g.fillRect(x+1,y+1,bw-2,bh-2)}
 art(g,k,Y);
 // brick shows through the paint
 g.globalAlpha=.16;g.fillStyle='#000';for(let y=0;y<h;y+=bh)g.fillRect(0,y,w,1.5);g.globalAlpha=.1;for(let y=0,r=0;y<h;y+=bh,r++)for(let x=-(r%2)*bw/2;x<w;x+=bw)g.fillRect(x,y,1.5,bh);
 for(let i=0;i<len*.9;i++){const x=rnd()*w,l=(1+rnd()*4)*k,q=g.createLinearGradient(0,0,0,l);q.addColorStop(0,'#000');q.addColorStop(1,'#0000');g.globalAlpha=.1+rnd()*.18;g.fillStyle=q;g.fillRect(x,0,(.1+rnd()*.5)*k,l)}g.globalAlpha=1;
 const lm=mk(w>>2,h>>2),l=lm.getContext('2d');l.scale(.25,.25);l.fillStyle='#4b5a76';l.fillRect(0,0,w,h);l.globalCompositeOperation='lighter';lit.forEach(([x,y,r,c,a])=>{const q=l.createRadialGradient(x*k,Y(y),0,x*k,Y(y),r*k);q.addColorStop(0,c);q.addColorStop(.35,c+'a0');q.addColorStop(1,c+'00');l.globalAlpha=a;l.fillStyle=q;l.fillRect(0,0,w,h)});
 g.globalCompositeOperation='multiply';g.drawImage(lm,0,0,w,h);g.globalCompositeOperation='source-over';if(art.glow)art.glow(g,k,Y)})}
const CHALK='#cfc6b2',CLAY='#50362c',SLATE='#2b3f42',A={
 panel(g,k,Y,x,w,c){g.fillStyle=c;g.fillRect(x*k,Y(4.9),w*k,4.9*k);g.fillStyle=CHALK;g.globalAlpha=.55;g.fillRect(x*k,Y(4.9),w*k,.12*k);g.globalAlpha=1},
 door(g,k,Y,x,w,h,c){g.fillStyle=c;g.fillRect(x*k,Y(h),w*k,h*k);g.fillStyle='rgba(0,0,0,.35)';for(let y=0;y<h;y+=.3)g.fillRect(x*k,Y(y+.06),w*k,.06*k);g.strokeStyle='#17181d';g.lineWidth=.16*k;g.strokeRect(x*k,Y(h),w*k,h*k)},
 win(g,k,Y,x,y,lit){g.fillStyle='#1b1a1f';g.fillRect((x-.12)*k,Y(y+1.92),1.64*k,2.04*k);g.fillStyle=lit||'#151c2a';g.fillRect(x*k,Y(y+1.8),1.4*k,1.8*k);g.fillStyle='#1b1a1f';g.fillRect(x*k,Y(y+.94),1.4*k,.08*k);g.fillRect((x+.66)*k,Y(y+1.8),.08*k,1.8*k)}};
const BX0=XL,BL=XR-XL; // the back wall runs the whole block
const back=(g,k,Y)=>{const u=x=>x-BX0;
 A.panel(g,k,Y,0,21,SLATE);sign(g,'FLAG BOWL',u(12)*k,Y(2.6),2.6*k,CHALK);A.door(g,k,Y,u(22),5,3.8,'#4b525e');
 A.panel(g,k,Y,u(31),13.5,CLAY);sign(g,'CITY CLUB',u(37.75)*k,Y(2.4),2.4*k,CHALK);
 g.fillStyle='#1a2c33';g.fillRect(u(46)*k,Y(4.3),9*k,4.3*k); // the corner store
 sign(g,'OPEN ALL NIGHT',u(66)*k,Y(2.6),2.4*k,CHALK);A.door(g,k,Y,u(80),5,3.8,'#4f3329')};
back.glow=(g,k,Y)=>{const u=x=>x-BX0;for(let x=-16;x<86;x+=4.1){const s=Math.abs(Math.sin(x*7.3));A.win(g,k,Y,u(x),6.1,s>.62?pick(['#ffbe6e','#ffd79a','#ff9d47']):s>.5?'#5fc6c9':0)}
 const q=g.createLinearGradient(0,Y(2.9),0,Y(.7));q.addColorStop(0,'#ffe3ae');q.addColorStop(1,'#e8924a');g.fillStyle=q;g.fillRect(u(46.6)*k,Y(2.8),4.2*k,2*k);g.fillRect(u(51.4)*k,Y(2.8),1*k,2*k);g.fillStyle='#0f1518';g.fillRect(u(52.8)*k,Y(2.9),1.7*k,2.9*k);g.fillStyle='#ffcf8a';g.fillRect(u(53)*k,Y(2.7),1.3*k,1.9*k);
 g.fillStyle='rgba(40,20,10,.75)';for(let i=0;i<9;i++)g.fillRect(u(46.8+i*.45)*k,Y(1.1+Math.abs(Math.sin(i*4))*.5),.28*k,.9*k);
 for(let i=0;i<9;i++){g.fillStyle=i%2?'#f1e8d2':'#17776f';g.fillRect(u(46+i)*k,Y(3.45),1*k,.55*k)}};
const endL=(g,k,Y)=>{A.panel(g,k,Y,6,18,CLAY);sign(g,'HOME',15*k,Y(2.4),2.8*k,CHALK);A.door(g,k,Y,27,5,3.9,'#4b525e')};
endL.glow=(g,k,Y)=>{for(let x=2;x<46;x+=4.1)A.win(g,k,Y,x,6.1,Math.sin(x*9)>.2?'#ffbe6e':0)};
const endR=(g,k,Y)=>{A.panel(g,k,Y,20,24,SLATE);sign(g,'AWAY',32*k,Y(2.4),2.8*k,CHALK)};
endR.glow=(g,k,Y)=>{for(let x=2;x<46;x+=4.1)A.win(g,k,Y,x,6.1,Math.sin(x*5)>.1?'#ffd79a':0)};

// ===== everything solid is one mesh =====
const GP=[],GN=[],GC=[];const nm=new V3(),pv=new V3(),mx=new T3.Object3D();
function put(geo,col,x,y,z,sx,sy,sz,ry,rx,rz){const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position,n=g.attributes.normal;mx.position.set(x,y,z);mx.rotation.set(rx||0,ry||0,rz||0,'YXZ');mx.scale.set(sx,sy==null?sx:sy,sz==null?sx:sz);mx.updateMatrix();tc.set(col);const s=mx.scale;
 for(let i=0;i<p.count;i++){pv.fromBufferAttribute(p,i).applyMatrix4(mx.matrix);nm.fromBufferAttribute(n,i);nm.set(nm.x/s.x,nm.y/s.y,nm.z/s.z).applyQuaternion(mx.quaternion).normalize();GP.push(pv.x,pv.y,pv.z);GN.push(nm.x,nm.y,nm.z);GC.push(tc.r,tc.g,tc.b)}}
// a flat outline pushed out sideways: car bodies, roofs, ramps
function prism(pts,w,top){const P=[],t=top||1,q=(a,b,c)=>P.push(...a,...b,...c),n=pts.length,F=pts.map(([x,y,k])=>[x,y,w/2*(k||1)*t]),B=pts.map(([x,y,k])=>[x,y,-w/2*(k||1)*t]);for(let i=1;i<n-1;i++){q(F[0],F[i],F[i+1]);q(B[0],B[i+1],B[i])}for(let i=0;i<n;i++){const j=(i+1)%n;q(F[i],B[i],B[j]);q(F[i],B[j],F[j])}const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.computeVertexNormals();return g}
function props(){const BX=new T3.BoxGeometry(1,1,1),CY=new T3.CylinderGeometry(1,1,1,12),TY=new T3.LatheGeometry([[.22,-.11],[.38,-.13],[.44,-.06],[.44,.06],[.38,.13],[.22,.11],[.22,-.11]].map(p=>new T3.Vector2(p[0],p[1])),14),SPH=new T3.SphereGeometry(1,10,7);
 const box=(c,x,y,z,w,h,d,ry,rx,rz)=>put(BX,c,x,y,z,w,h,d,ry,rx,rz),cyl=(c,x,y,z,r,h,rx,rz,ry)=>put(CY,c,x,y,z,r,h,r,ry,rx,rz);
 // sidewalk and kerb across the back
 box('#24272f',35,.02,-19.2,106,.06,4.9);box('#8b8f98',35,.08,-16.85,106,.16,.16);box('#6b6f78',35,.06,-20.6,106,.18,1.9);box('#9aa0a8',35,.07,-19.62,106,.2,.16);
 // cars: hood, cabin, glass, wheels, lights
 const low=prism([[-2.3,.28],[2.3,.28],[2.36,.62],[2.2,.86],[.95,1],[-1.5,1.02],[-2.28,.94],[-2.36,.6]],1.86),cab=prism([[-1.55,1],[1.02,.98],[.42,1.5,.86],[-1.02,1.53,.86]],1.7),van=prism([[-2.4,.3],[2.4,.3],[2.45,.9],[1.85,1.2],[1.35,2.05,.93],[-2.35,2.1,.93]],1.95);
 const car=(x,z,c,d,v)=>{const s=d||1,ry=s<0?PI:0;if(v){put(van,c,x,0,z,1,1,1,ry);box('#16202a',x+s*1.62,1.62,z,.5,.6,1.72,0,0,s*.52);for(const w of[-1,1])box('#16202a',x+s*.75,1.58,z+w*.93,.95,.5,.06)}
  else{put(low,c,x,0,z,1,1,1,ry);put(cab,'#121a22',x,0,z,1,1,1,ry);box(c,x-s*.3,1.53,z,1.45,.07,1.42);for(const w of[-1,1])box(c,x-s*.25,1.24,z+w*.8,.09,.52,.06)}
  for(const a of[-1.42,1.45])for(const w of[-1,1]){cyl('#0c0d10',x+s*a,.36,z+w*.86,.36,.24,PI/2);cyl('#b9bec6',x+s*a,.36,z+w*.99,.19,.03,PI/2)}
  for(const w of[-.6,.6]){box('#ffe7b8',x+s*(v?2.45:2.34),.68,z+w,.07,.16,.34);box('#ff3b30',x-s*(v?2.4:2.34),.72,z+w,.07,.16,.34)}box('#c8ccd2',x+s*2.36,.42,z,.1,.12,1.8);box('#c8ccd2',x-s*2.36,.42,z,.1,.12,1.8)};
 car(-6,-18.55,'#c9431f',1);car(3.2,-18.5,'#ddd6c4',-1,1);car(20.4,-18.55,'#1f8f8c',1);car(31,-18.5,'#e2a21c',-1);car(57,-18.55,'#8e2433',1);car(72,-18.5,'#31507e',-1,1);car(81,-18.55,'#c9431f',-1);
 // sideline: crates, tyres, coolers, a bench, bags, the boombox
 const crate=(x,z,c,ry,y)=>{y=y||0;box(c,x,y+.3,z,.86,.12,.86,ry);for(const[h]of[[.06],[.54]])box(c,x,y+h,z,.94,.12,.94,ry);for(const a of[0,1,2,3]){const t=(ry||0)+a*PI/2+PI/4;box(c,x+Math.cos(t)*.6,y+.3,z-Math.sin(t)*.6,.12,.56,.12,ry)}box('#14161b',x,y+.3,z,.8,.42,.8,ry)};
 crate(29,-15.6,'#2b6fb0',.3);crate(63.4,-15.6,'#1f8f8c',.4);
 const boom=(x,y,z,ry)=>{const c=Math.cos(ry),s=Math.sin(ry),at=(a,b,d)=>[x+a*c+d*s,y+b,z-a*s+d*c];box('#2a2e37',...at(0,.36,0),1.55,.7,.42,ry);box('#d8cfba',...at(0,.8,0),1.1,.08,.1,ry);for(const a of[-.5,.5]){box('#d8cfba',...at(a,.74,0),.08,.16,.1,ry);const p=at(a,.33,.2);put(CY,'#c8ccd2',...p,.27,.08,.27,ry,PI/2);const q=at(a,.33,.235);put(CY,'#111318',...q,.2,.06,.2,ry,PI/2)}box('#ff8a3c',...at(0,.52,.21),.4,.18,.04,ry);box('#111318',...at(0,.24,.21),.4,.22,.04,ry)};
 boom(29,.62,-15.55,.15);boom(63.4,.62,-15.55,-.2);
 const slab=(x,z)=>{box('#c7ccd0',x,.48,z,4.4,.07,.5);for(const s of[-1.7,0,1.7])box('#8a9096',x+s,.23,z,.08,.46,.42)};slab(14.2,-15.5);slab(56,-15.5);
 // what people brought: duffels, backpacks, coolers, bottles, a ball bag, a jacket or two
 const duf=(x,z,c,r)=>{put(CY,c,x,.23,z,.23,.95,.23,r,0,PI/2);box('#22262c',x,.44,z,.42,.04,.08,r)},pack=(x,z,c,r)=>{box(c,x,.32,z,.42,.62,.3,r);box('#22262c',x,.24,z+.17,.32,.28,.08,r);put(SPH,c,x,.62,z,.21,.12,.15,r)};
 [[11.1,'#2d4f7c'],[17.6,'#3b3f46'],[24.6,'#b4552f'],[40.8,'#4b6a4f'],[52.2,'#2b2f36'],[60.2,'#7a4b63'],[69,'#2d4f7c'],[4,'#3b3f46']].forEach(([x,c],i)=>duf(x,-15.3-(i%2)*.3,c,(i*.7)%1-.4));
 [[12.3,'#c98a2c'],[16.6,'#3f6f8c'],[27,'#2b2f36'],[43,'#a43d3a'],[54.1,'#5c7d53'],[58.8,'#2f4a73'],[71,'#c98a2c']].forEach(([x,c],i)=>pack(x,-15.6,c,(i*1.7)%1-.5));
 for(const[x,c]of[[22.4,'#c4423a'],[47.3,'#2f6fa8'],[1,'#2f6fa8']]){box(c,x,.3,-15.5,1,.56,.6,.08);box('#f0eee6',x,.63,-15.5,1.06,.12,.66,.08);box('#d8d6ce',x,.72,-15.5,.6,.06,.08,.08)}
 cyl('#e8852c',34.8,.72,-15.6,.27,.62);cyl('#f3f1ea',34.8,1.07,-15.6,.29,.1);for(const s of[-.28,.28])box('#777d84',34.8+s,.2,-15.6,.06,.4,.4);box('#9aa0a6',34.8,.4,-15.6,.8,.04,.5);
 for(let i=0;i<12;i++)cyl(pick(['#6fb7d6','#e9ecec','#d9793a','#4d8f68']),9.6+i*4.9+rnd(),.15,-14.9-rnd()*.3,.055,.3);
 for(const[x,z,r]of[[30.2,-15.2,.3],[30.75,-15.45,1.5],[30.3,-15.75,2.4]])put(SPH,'#8a4a26',x,.14,z,.26,.14,.14,r);
 // bins, a hydrant, a leaning bike rack of pallets
 for(const x of[-12,28.4,45,61]){cyl('#4d5563',x,.55,-20.6,.42,1.05);cyl('#7a8291',x,1.1,-20.6,.46,.1)}cyl('#d6382a',37.4,.42,-20.1,.19,.72);put(SPH,'#d6382a',37.4,.8,-20.1,.22,.18,.22);box('#d6382a',37.4,.52,-20.1,.62,.16,.16);
 for(let j=0;j<2;j++)for(let i=0;i<5;i++)box('#a77442',59+j*1.7,.2+i*.36,-21.15+j*.05+ -i*.02,1.5,.2,.09,0,-.08);
 // fence: posts and rails, lower at the near side so it never gets between you and the play
 for(let x=-16.5;x<=87;x+=4.6)cyl('#8d96a3',x,1.6,ZF,.06,3.2);for(const y of[3.18,1.6,.1])cyl('#8d96a3',35,y,ZF,.045,104,0,PI/2);
 // lamp posts lean out over the lot
 LAMPS.forEach(x=>{cyl('#3c434f',x,3.6,-17.05,.13,7.2);box('#3c434f',x,.3,-17.05,.5,.6,.5);box('#3c434f',x,7.15,-16.3,.13,.13,1.7);box('#2a2f38',x,7.05,-15.45,.5,.18,.95)});
 // floodlight poles behind the wall, each with a bank of four heads tipped at the field
 FLOODS.forEach(x=>{cyl('#2b303a',x,7,-22.3,.2,14);box('#2b303a',x,13.6,-22.1,4.6,.2,.2);for(let i=0;i<4;i++)box('#3c434f',x-1.8+i*1.2,14.1,-22,1.05,.95,.4,0,.35)});
 // fire escape
 const ir='#2b303a';for(const[y,s]of[[3.9,1],[6.9,-1]]){box(ir,28.2,y,-20.95,5,.1,1.1);for(const h of[.45,.95])box(ir,28.2,y+h,-20.42,5,.05,.05);for(let i=0;i<=10;i++)box(ir,25.7+i*.5,y+.5,-20.42,.05,1,.05);for(let i=0;i<9;i++)box(ir,28.2+s*(-1.6+i*.4),y-2.8+i*.32,-20.8,.42,.05,.55)}for(let i=0;i<9;i++)box(ir,30.2,1.3+i*.3,-20.45,.55,.05,.05);
 box('#3c434f',35,WH+.1,ZW,106,.35,.6);
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(GP,3));g.setAttribute('normal',new T3.Float32BufferAttribute(GN,3));g.setAttribute('color',new T3.Float32BufferAttribute(GC,3));GP.length=GN.length=GC.length=0;
 const m=new T3.Mesh(g,new T3.MeshLambertMaterial({vertexColors:true}));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scn.add(m);solidM=m;
 // cones: yellow, so the goal lines read from anywhere
 const cg=new T3.LatheGeometry([[.27,0],[.27,.05],[.17,.06],[.03,.55],[0,.55]].map(q=>new T3.Vector2(q[0],q[1])),10),cs=[];for(let x=0;x<=70;x+=10)for(const z of[-13.3,13.3])cs.push([x,z]);[[-10,-12.9],[-10,12.9],[80,-12.9],[80,12.9]].forEach(c=>cs.push(c));const cm=new T3.InstancedMesh(cg,new T3.MeshLambertMaterial(),cs.length);cs.forEach((c,i)=>{m4.makeTranslation(c[0],0,c[1]);cm.setMatrixAt(i,m4);cm.setColorAt(i,tc.set(c[0]%70?'#ff7a2c':'#f4e04a'))});cm.castShadow=true;cm.frustumCulled=false;scn.add(cm)}

let solidM,bulbM,glowM,BULBS,softT,skyM,linkM;
// ===== glow: bulbs, lamp heads, neon, steam =====
let neonM,stM;const ST=[];
function glows(){const soft=cvs(64,64,(g,w)=>{const q=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,'#fff');q.addColorStop(.18,'#aaa');q.addColorStop(.5,'#333');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,w,w)});
 const add=o=>new T3.MeshBasicMaterial(Object.assign({blending:T3.AdditiveBlending,transparent:true,depthWrite:false},o)),B=[],o=new T3.Object3D();
 for(let x=-16.5,s=0;x<84;x+=9.2,s++)for(let i=0;i<8;i++){const t=i/8;B.push([x+t*9.2,4-Math.sin(t*PI)*.75,ZF,.09,['#ffd58a','#ffd58a','#ffc27a','#ffd58a'][(i+s)%4],1])}
 LAMPS.forEach(x=>B.push([x,6.9,-15.4,.32,'#fff0d0',5.5]));
 FLOODS.forEach(x=>{for(let i=0;i<4;i++)B.push([x-1.8+i*1.2,14.05,-21.7,.42,'#f2f7ff',i%3?3:9])});
 const bm=new T3.InstancedMesh(new T3.SphereGeometry(1,8,6),new T3.MeshBasicMaterial(),B.length),gm=new T3.InstancedMesh(new T3.PlaneGeometry(1,1),add({map:soft,opacity:.55}),B.length);
 B.forEach((b,i)=>{o.position.set(b[0],b[1],b[2]);o.rotation.set(0,0,0);o.scale.setScalar(b[3]);o.updateMatrix();bm.setMatrixAt(i,o.matrix);bm.setColorAt(i,tc.set(b[4]));o.rotation.set(-.55,0,0);o.scale.setScalar(b[5]*1.05);o.updateMatrix();gm.setMatrixAt(i,o.matrix);gm.setColorAt(i,tc.set(b[5]===5.5?SOD:b[5]>2?'#9db9e8':b[4]))});for(const m of[bm,gm]){m.frustumCulled=false;scn.add(m)}gm.renderOrder=6;bulbM=bm;glowM=gm;BULBS=B;softT=soft;
 // neon over the corner store and an arrow pointing at the lot
 const nt=cvs(512,192,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';const st=(c,f)=>{for(const[lw,a]of[[26,.12],[15,.25],[7,.9]]){g.lineWidth=lw;g.globalAlpha=a;g.strokeStyle=c;f()}g.lineWidth=2.5;g.globalAlpha=1;g.strokeStyle='#fff';f()};g.font='800 104px '+FONT;st(TEAL,()=>g.strokeText('OPEN LATE',w/2,h*.42));st('#ff5a3c',()=>{g.beginPath();g.moveTo(90,h*.84);g.lineTo(410,h*.84);g.moveTo(380,h*.76);g.lineTo(412,h*.84);g.lineTo(380,h*.92);g.stroke()})});
 neonM=new T3.Mesh(new T3.PlaneGeometry(8.4,3.15),add({map:nt}));neonM.position.set(50.4,4.85,ZW+.25);neonM.renderOrder=5;scn.add(neonM);const bd=new T3.Mesh(new T3.PlaneGeometry(8.6,2.6),new T3.MeshBasicMaterial({color:'#0b1216'}));bd.position.set(50.4,4.85,ZW+.12);scn.add(bd);
 stM=new T3.InstancedMesh(new T3.PlaneGeometry(1,1),add({map:cvs(64,64,(g,w)=>{const q=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,'#777');q.addColorStop(.6,'#2a2a2a');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,w,w)})}),18);stM.frustumCulled=false;stM.renderOrder=6;stM.setColorAt(0,tc.set('#000'));for(let i=0;i<18;i++)ST.push({x:i<11?41:-1,z:i<11?-18.6:-20.2,t:(i%11)/11+i*.013,s:i*2.4});scn.add(stM)}
function steam(dt,cam){const q=cam.quaternion;ST.forEach((p,i)=>{p.t+=dt*.3;if(p.t>1)p.t-=1;const t=p.t,s=.7+t*2.6;m4.compose(pv.set(p.x+Math.sin(p.s+t*4)*.25+t*t*1.5,.15+t*3.2,p.z-t*.5),q,nm.set(s,s,s));stM.setMatrixAt(i,m4);const a=Math.sin(PI*Math.pow(t,.6))*.3;stM.setColorAt(i,tc.setRGB(a,a*.86,a*.72))});stM.instanceMatrix.needsUpdate=true;stM.instanceColor.needsUpdate=true}

// the rest of the city: towers full of lit windows behind the block, under a hazy night sky
function skyline(){const t=cvs(2048,640,(g,w,h)=>{seed=12;const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#050914');q.addColorStop(.5,'#0d1730');q.addColorStop(.85,'#2a2748');q.addColorStop(1,'#4a3148');g.fillStyle=q;g.fillRect(0,0,w,h);
  g.fillStyle='#cfdcff';for(let i=0;i<150;i++){g.globalAlpha=.25+rnd()*.6;g.fillRect(rnd()*w,rnd()*h*.45,1.6,1.6)}g.globalAlpha=1;
  const m=g.createRadialGradient(700,110,20,700,110,120);m.addColorStop(0,'rgba(220,230,255,.35)');m.addColorStop(1,'rgba(220,230,255,0)');g.fillStyle=m;g.fillRect(560,0,280,240);g.fillStyle='#e9eefc';g.beginPath();g.arc(700,110,22,0,7);g.fill();
  for(const[col,lo,hi,lit]of[['#1b2442',.5,.86,.3],['#111830',.36,.7,.42],['#0a0f20',.26,.5,.5]])for(let x=-20;x<w;){const bw=34+rnd()*60,bh=h*(lo+rnd()*(hi-lo)),y0=h-bh;g.fillStyle=col;g.fillRect(x,y0,bw,bh);if(rnd()<.35)g.fillRect(x+bw*.2,y0-16,bw*.6,16);if(rnd()<.3){g.fillRect(x+bw*.47,y0-46,3,46);g.fillStyle='#ff5a4a';g.fillRect(x+bw*.47-1,y0-49,5,5)}
   const c=pick(['#ffcf87','#ffe3b0','#ffb35c','#a9d8ff']);for(let y=y0+10;y<h;y+=11)for(let a=6;a<bw-7;a+=9)if(rnd()<lit){g.fillStyle=rnd()<.8?c:'#8fe6e0';g.globalAlpha=.35+rnd()*.6;g.fillRect(x+a,y,5,6)}g.globalAlpha=1;x+=bw+rnd()*8}});
 const s=new T3.Mesh(new T3.PlaneGeometry(420,131),new T3.MeshBasicMaterial({map:t}));s.position.set(35,46,-95);scn.add(s);skyM=s}
let walls=[];
function street(){seed=5;
 const f=(tex,len,x,z,ry)=>{const m=new T3.Mesh(new T3.PlaneGeometry(len,WH),new T3.MeshBasicMaterial({map:tex}));m.position.set(x,WH/2,z);m.rotation.y=ry;scn.add(m);return m};
 const one=new T3.CanvasTexture(mk(4,4));walls=[f(one,BL,35,ZW,0),f(one,46,XL,1.5,PI/2),f(one,46,XR,1.5,-PI/2)];
 const link=cvs(64,64,(g,w)=>{g.clearRect(0,0,w,w);g.strokeStyle='#aab6c4';g.lineWidth=4;g.beginPath();g.moveTo(0,0);g.lineTo(w,w);g.moveTo(w,0);g.lineTo(0,w);g.stroke()},1);link.repeat.set(104/.5,3.2/.5);const l=new T3.Mesh(new T3.PlaneGeometry(104,3.2),new T3.MeshBasicMaterial({map:link,transparent:true,opacity:.34,side:T3.DoubleSide,depthWrite:false}));l.position.set(35,1.6,ZF);l.renderOrder=3;scn.add(l);linkM=l}
function paintWalls(){seed=5;const L=LAMPS.map(x=>[x-BX0,5.5,12,'#ffb869',1.0]);L.push([50-BX0,4,8,TEAL,.8],[-9-BX0,4.5,12,'#e8b070',.9],[-3-BX0,3,8,'#6fdcd0',.5],[24-BX0,4,8,'#e8b070',.5],[82-BX0,4,10,'#e8b070',.7]);
 [[BL,back,L],[46,endL,[[10,4,13,'#ffb869',1],[30,5,12,'#ffb869',.8],[42,4,9,TEAL,.5]]],[46,endR,[[12,5,13,'#ffb869',.9],[36,4,12,'#7fe6da',.8]]]].forEach(([n,a,l],i)=>{walls[i].material.map=wall(n,a,l);walls[i].material.needsUpdate=true})}

// ===== the view from behind the quarterback =====
// Seen from down there you look along the block instead of in over it, so the near side gets a street of its own, the far end gets
// a crowd at the fence, light towers and buildings, and the sky goes all the way round. Built the first time it's needed and hidden otherwise.
let qbG=null,qbGlow,qbNeon,QL=[];
const qbArt=(g,k,Y)=>{A.panel(g,k,Y,6,18,CLAY);sign(g,'DOWNTOWN',15*k,Y(2.5),2.5*k,CHALK);A.door(g,k,Y,27,5,3.8,'#4b525e');A.panel(g,k,Y,36,20,SLATE);sign(g,'5 ON 5',46*k,Y(2.5),2.8*k,CHALK);A.door(g,k,Y,60,5,3.8,'#4f3329');A.panel(g,k,Y,69,22,CLAY);sign(g,'NIGHT LEAGUE',80*k,Y(2.5),2.4*k,CHALK);A.door(g,k,Y,95,5,3.8,'#4b525e')};
qbArt.glow=(g,k,Y)=>{for(let x=1.5;x<103;x+=4.1){const s=Math.abs(Math.sin(x*5.1));A.win(g,k,Y,x,6.1,s>.55?pick(['#ffbe6e','#ffd79a','#ff9d47']):s>.45?'#5fc6c9':0)}};
function qbBuild(){seed=41;qbG=new T3.Group();scn.add(qbG);const add=o=>new T3.MeshBasicMaterial(Object.assign({blending:T3.AdditiveBlending,transparent:true,depthWrite:false},o)),G_=m=>{m.frustumCulled=false;qbG.add(m);return m};
 // the far side's cars, benches, fence and floodlights again, turned round to face the other way
 const turn=m=>{m.rotation.y=PI;m.position.x=70;return G_(m)};const s2=turn(new T3.Mesh(solidM.geometry,solidM.material));s2.receiveShadow=true;const l2=turn(new T3.Mesh(linkM.geometry,linkM.material));l2.position.set(35,1.6,-ZF);l2.renderOrder=3;
 const b2=new T3.InstancedMesh(bulbM.geometry,bulbM.material,BULBS.length);b2.instanceMatrix=bulbM.instanceMatrix;b2.instanceColor=bulbM.instanceColor;turn(b2);
 const plane=(w,h,x,y,z,ry,mat)=>{const m=G_(new T3.Mesh(new T3.PlaneGeometry(w,h),mat));m.position.set(x,y,z);m.rotation.y=ry;return m};
 plane(BL,WH,35,WH/2,-ZW,PI,new T3.MeshBasicMaterial({map:wall(BL,qbArt,LAMPS.map(x=>[BL-(70-x-XL),5.5,12,'#ffb869',1]).concat([[29,4,9,'#e8b070',.8],[46,4,9,TEAL,.6],[97,4,10,'#e8b070',.8]]))}));
 // sky: haze low down, stars, a moon, and the skyline in three layers all the way round
 const sky=cvs(4096,768,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#04070f');q.addColorStop(.45,'#0b1530');q.addColorStop(.78,'#2a2850');q.addColorStop(.93,'#5a3654');q.addColorStop(1,'#744250');g.fillStyle=q;g.fillRect(0,0,w,h);
  g.fillStyle='#cfdcff';for(let i=0;i<420;i++){g.globalAlpha=.2+rnd()*.7;const r=1.2+rnd()*1.6;g.fillRect(rnd()*w,rnd()*h*.62,r,r)}g.globalAlpha=1;
  const mx=w*.294,my=h*.68,m=g.createRadialGradient(mx,my,16,mx,my,150);m.addColorStop(0,'rgba(220,230,255,.4)');m.addColorStop(1,'rgba(220,230,255,0)');g.fillStyle=m;g.fillRect(mx-160,my-160,320,320);g.fillStyle='#e9eefc';g.beginPath();g.arc(mx,my,20,0,7);g.fill();
  for(const[col,lo,hi,lit]of[['#2b2c56',.16,.31,.2],['#1a2042',.13,.25,.32],['#0c1124',.09,.18,.42]])for(let x=-20;x<w;){const bw=34+rnd()*64,bh=h*(lo+rnd()*(hi-lo)),y0=h-bh;g.fillStyle=col;g.fillRect(x,y0,bw,bh);if(rnd()<.35)g.fillRect(x+bw*.2,y0-14,bw*.6,14);if(rnd()<.25){g.fillRect(x+bw*.47,y0-42,3,42);g.fillStyle='#ff5a4a';g.fillRect(x+bw*.47-1,y0-45,5,5)}
   const c=pick(['#ffcf87','#ffe3b0','#ffb35c','#a9d8ff']);for(let y=y0+9;y<h;y+=10)for(let a=6;a<bw-7;a+=9)if(rnd()<lit){g.fillStyle=rnd()<.8?c:'#8fe6e0';g.globalAlpha=.3+rnd()*.55;g.fillRect(x+a,y,4.5,5)}g.globalAlpha=1;x+=bw+rnd()*6}});
 const dome=G_(new T3.Mesh(new T3.CylinderGeometry(150,150,104,40,1,true),new T3.MeshBasicMaterial({map:sky,side:T3.BackSide,depthWrite:false})));dome.position.set(35,46,0);dome.renderOrder=-5;
 // brick buildings standing over the block. One picture of a wall, 28 yards square, laid over all of them
 const face=cvs(1024,1024,(g,w)=>{const k=w/28;g.fillStyle='#5a3029';g.fillRect(0,0,w,w);for(let y=0,r=0;y<w;y+=8,r++)for(let x=-(r%2)*10;x<w;x+=20){g.fillStyle=pick(['#64362c','#582d26','#6d3d31','#4e2822']);g.fillRect(x+1,y+1,18,6)}
  for(let j=0;j<8;j++){const y=j*3.5*k;g.fillStyle='#3a211e';g.fillRect(0,y+3.3*k,w,.16*k);for(let i=0;i<9;i++){const x=(i*3.11+.75)*k,on=rnd();g.fillStyle='#17151b';g.fillRect(x-.12*k,y+.7*k,1.84*k,2.24*k);g.fillStyle=on<.42?pick(['#ffbe6e','#ffd79a','#ff9d47','#ffc98a']):on<.5?'#5fc6c9':on<.53?'#e0689a':'#141b2a';g.fillRect(x,y+.82*k,1.6*k,2*k);
   if(on<.53&&rnd()<.5){g.fillStyle='rgba(60,25,15,.45)';g.fillRect(x,y+.82*k,1.6*k,(.4+rnd()*1.1)*k)}g.fillStyle='#17151b';g.fillRect(x,y+1.78*k,1.6*k,.09*k);g.fillRect(x+.76*k,y+.82*k,.08*k,2*k);g.fillStyle='#8a6a5a';g.fillRect(x-.2*k,y+2.94*k,2*k,.14*k)}}},1);
 const P=[],U=[],C=[],q=(a,b,y1,t)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),u0=Math.floor(rnd()*9)/9,v=[[a,0],[b,0],[b,y1],[a,0],[b,y1],[a,y1]];tc.set(t);v.forEach(([c,y])=>{const f=y?.62:1.05;P.push(c[0],y,c[1]);U.push(u0+(c===b?Math.round(L/3.11)/9:0),Math.round(y/3.5)/8);C.push(tc.r*f,tc.g*f,tc.b*f)})};
 const TN=['#ffffff','#c9c4d8','#ffdcc0','#a9b4cc','#e8cfc4'],DARK=[];
 const block=(x0,x1,z0,z1,h,t)=>{if(x0>88)q([x0,z0],[x0,z1],h,t);else if(z0>0)q([x0,z0],[x1,z0],h,t);else q([x1,z1],[x0,z1],h,t);
  if(x0<88)q(z0>0?[x0,z1]:[x0,z0],z0>0?[x0,z0]:[x0,z1],h,t);DARK.push([x0,x1,z0,z1,h])};
 [[-46,-33,24],[-33,-23,18],[-23,-14,12.5],[-14,15,9.5],[15,24,13.5],[24,35,20],[35,48,25]].forEach(([a,b,h],i)=>block(94+(i%3)*2.5,114,a+.2,b-.2,h,TN[i%5]));
 for(const s of[-1,1])for(let x=-14,i=s+1;x<84;i++){const w=[13,17,11,15][i%4],h=[13,17,11.5,20,14.5][i%5];block(x,Math.min(x+w,90),s<0?-40:25,s<0?-25:40,h,TN[(i+2)%5]);x+=w}
 [[-46,-30,20],[-30,-19,13],[-19,-6,17],[-6,9,11.5],[9,20,15],[20,32,12.5],[32,48,21]].forEach(([a,b,h],i)=>{q([-31,b],[-31,a],h,TN[(i+1)%5]);DARK.push([-45,-31,a+.2,b-.2,h])}); // and behind you, for when the camera swings round on a touchdown
 const fg=new T3.BufferGeometry();fg.setAttribute('position',new T3.Float32BufferAttribute(P,3));fg.setAttribute('uv',new T3.Float32BufferAttribute(U,2));fg.setAttribute('color',new T3.Float32BufferAttribute(C,3));G_(new T3.Mesh(fg,new T3.MeshBasicMaterial({map:face,vertexColors:true,side:T3.DoubleSide})));
 // roofs, water tanks, light towers, the end fence and a scaffold for the sign
 const BX=new T3.BoxGeometry(1,1,1),CY=new T3.CylinderGeometry(1,1,1,12),CO=new T3.CylinderGeometry(.02,1,1,12),box=(c,x,y,z,w,h,d)=>put(BX,c,x,y,z,w,h,d),cyl=(c,x,y,z,r,h)=>put(CY,c,x,y,z,r,h,r);
 DARK.forEach(([x0,x1,z0,z1,h],i)=>{box('#39404e',(x0+x1)/2,h+.3,(z0+z1)/2,x1-x0+.5,.7,z1-z0+.5);if(i%3===1){const x=x0>88?x0+4:(x0+x1)/2,z=x0>88?(z0+z1)/2:z0>0?z0+4:z1-4;for(const a of[-1,1])for(const b of[-1,1])box('#2b303a',x+a,h+1.7,z+b,.18,2.6,.18);cyl('#7a5238',x,h+4.4,z,1.7,3);put(CO,'#4c3a30',x,h+6.5,z,1.9,1.3,1.9)}});
 const HEAD=[];for(const z of[-15.2,15.2]){cyl('#2b303a',85.6,9,z,.24,18);box('#2b303a',85.5,17.4,z,.3,.25,5.6);box('#2b303a',85.5,15.9,z,.3,.25,5.6);for(let r=0;r<2;r++)for(let i=0;i<4;i++){box('#3c434f',85.3,16.2+r*1.5,z-2.1+i*1.4,.5,1.1,1.2);HEAD.push([84.95,16.2+r*1.5,z-2.1+i*1.4,.44,'#f2f7ff',i===1||i===2?5.5:3.2])}}
 for(let z=-16.6;z<=16.7;z+=4.15)cyl('#8d96a3',84.2,1.6,z,.06,3.2);for(const y of[3.18,1.6,.1])put(CY,'#8d96a3',84.2,y,0,.045,33.2,.045,0,PI/2);
 for(let i=0;i<6;i++)box('#2b303a',88.9,11.6,-10.5+i*4.2,.2,5.4,.2);
 // a fire escape down the end wall
 for(const[y,s]of[[4,1],[7,-1]]){box('#2b303a',86.9,y,-12,1.1,.1,5);for(const h of[.45,.95])box('#2b303a',86.4,y+h,-12,.05,.05,5);for(let i=0;i<=10;i++)box('#2b303a',86.4,y+.5,-14.5+i*.5,.05,1,.05)}
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(GP,3));g.setAttribute('normal',new T3.Float32BufferAttribute(GN,3));g.setAttribute('color',new T3.Float32BufferAttribute(GC,3));GP.length=GN.length=GC.length=0;G_(new T3.Mesh(g,new T3.MeshLambertMaterial({vertexColors:true})));
 // the people at the end fence: ink shapes with the floodlight on their shoulders
 const crowd=cvs(2048,192,(g,w,h)=>{const k=w/33;seed=63;for(let row=0;row<2;row++)for(let x=.4+row*.3;x<32.6;x+=.66+rnd()*.7){const H_=(1.55+rnd()*.35)*k,c=row?pick(['#c9c0ac','#d9793a','#1f8f8c','#7d3a45','#8e94a3','#3f5a80','#c49a3a']):'#1a1d28',X=x*k,y=h-H_-(row?0:.16*k),r=.17*k;g.fillStyle=c;g.beginPath();g.roundRect(X-.27*k,y+r*2.15,.54*k,.66*k,[.17*k,.17*k,.05*k,.05*k]);g.fill();g.fillStyle=row?pick(['#20242e','#2f3a52','#4a4038']):'#12141c';g.fillRect(X-.21*k,y+r*2.15+.6*k,.18*k,h);g.fillRect(X+.03*k,y+r*2.15+.6*k,.18*k,h);
   if(rnd()<.3){g.lineWidth=.12*k;g.strokeStyle=c;g.lineCap='round';g.beginPath();g.moveTo(X-.2*k,y+r*3);g.lineTo(X-.36*k,y-.25*k);g.moveTo(X+.2*k,y+r*3);g.lineTo(X+.36*k,y-.25*k);g.stroke()}
   g.fillStyle=row?pick(['#9a6240','#d29a6c','#6e4429','#e6b48c']):'#12141c';g.beginPath();g.arc(X,y+r,r,0,7);g.fill();g.fillStyle=pick(['#16120f','#2b1d14','#c9431f','#2fe0cf']);g.beginPath();g.arc(X,y+r*.8,r*1.06,PI,0);g.fill()}});
 plane(33,3.1,85.2,1.55,0,-PI/2,new T3.MeshBasicMaterial({map:crowd,transparent:true,alphaTest:.4,color:'#c8cdd8'})); 
 const l3=plane(33.2,3.2,84.2,1.6,0,-PI/2,linkM.material);l3.renderOrder=3;
 // the big sign on the roof
 const nt=cvs(1024,256,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';const st=(c,f)=>{for(const[lw,a]of[[40,.1],[22,.24],[11,.95]]){g.lineWidth=lw;g.globalAlpha=a;g.strokeStyle=c;f()}g.lineWidth=4;g.globalAlpha=1;g.strokeStyle='#fff';f()};g.font='900 190px '+FONT;if('letterSpacing' in g)g.letterSpacing='10px';st('#ff7a35',()=>g.strokeText('CITY CLUB',w/2,h*.47));st(TEAL,()=>{g.beginPath();g.moveTo(130,h*.92);g.lineTo(894,h*.92);g.stroke()})});
 qbNeon=plane(26,6.5,88.6,11.9,0,-PI/2,add({map:nt}));qbNeon.renderOrder=5;
 // every lamp glows towards you, wherever you are
 QL=BULBS.map(b=>[b[0],b[1],b[2],b[3],b[4],b[5]]).concat(BULBS.map(b=>[70-b[0],b[1],-b[2],b[3],b[4],b[5]]));for(let z=-16.6,j=0;z<16;z+=5.54,j++)for(let i=0;i<8;i++)QL.push([84.1,4.1-Math.sin(i/8*PI)*.7,z+i/8*5.54,.1,'#ffd58a',1.1]);QL=QL.concat(HEAD);
 const n0=BULBS.length*2,bm=new T3.InstancedMesh(new T3.SphereGeometry(1,8,6),new T3.MeshBasicMaterial(),QL.length-n0);for(let i=n0;i<QL.length;i++){const b=QL[i];bm.setMatrixAt(i-n0,m4.makeScale(b[3],b[3],b[3]).setPosition(b[0],b[1],b[2]));bm.setColorAt(i-n0,tc.set(b[4]))}G_(bm);
 qbGlow=G_(new T3.InstancedMesh(new T3.PlaneGeometry(1,1),add({map:softT,opacity:.5}),QL.length));qbGlow.renderOrder=6;QL.forEach((b,i)=>qbGlow.setColorAt(i,tc.set(b[5]===5.5&&b[1]<8?SOD:b[5]>2?'#9db9e8':b[4])))}
function qbSide(dt,time,i,n){const on=!!(window.QBV&&QBV.on&&i.phase!=='title');if(on&&!qbG)qbBuild();if(!qbG)return;
 qbG.visible=on;skyM.visible=glowM.visible=!on;if(!on)return;fill.intensity=2;qbNeon.material.opacity=Math.min(1,n);
 QL.forEach((b,j)=>{const s=b[5];m4.compose(pv.set(b[0],b[1],b[2]),i.cam.quaternion,nm.set(s,s,s));qbGlow.setMatrixAt(j,m4)});qbGlow.instanceMatrix.needsUpdate=true}

// ===== marks feet leave: bent grass and a little dirt, there all game =====
const SC=[],scuff=(x,z,a,l,w,o)=>{if(SC.length<400)SC.push([x,z,a,l,w,o])};
function stampWear(clear){const c=wearTex.image,g=c.getContext('2d'),k=c.width/(FX1-FX0);if(clear)g.clearRect(0,0,c.width,c.height);if(!SC.length&&!clear)return;
 g.lineCap='round';SC.forEach(([x,z,a,l,w,o],i)=>{g.save();g.translate((x-FX0)*k,(z+FZ)*k);g.rotate(a);g.strokeStyle=i%3?'#7d6c55':'#000';for(let j=-1;j<2;j++){g.globalAlpha=Math.min(.34,o*.6);g.lineWidth=w*k*.42;g.beginPath();g.moveTo(-l*k*(.5-Math.abs(j)*.12),j*w*k*.4);g.quadraticCurveTo(0,l*k*.1+j*w*k*.4,l*k*(.45-Math.abs(j)*.1),j*w*k*.4);g.stroke()}g.restore()});SC.length=0;wearTex.needsUpdate=true}

// ===== lights: a white key from the near side so faces read under the floodlights, a cool fill from the sky =====
const SUN=new V3(-.58,1,.42).normalize();let sun,fill;
function lights(){sun=new T3.DirectionalLight('#fff0d8',3.4);sun.castShadow=true;fill=new T3.HemisphereLight('#93b4e6','#2f3d3c',1.5);sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{near:20,far:100});sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;sun.shadow.radius=1.6;scn.add(sun,sun.target,fill);scn.background=new T3.Color('#070a12')}
let buzz=0;
window.WORLD={FX0,FX1,FZ,TOWERS,SUN,cvs,scuff,stampWear,wetAt,get sun(){return sun},get fill(){return fill},
 init(r,s){ren=r;scn=s;lights();ground();blades();street();skyline();props();glows()},
 paint(){paintField();paintWalls()},
 // i: {phase, ballPos, td (someone just scored), cam}
 update(dt,time,i){fill.intensity=i.phase==='title'?2:1.5;buzz-=dt;if(buzz<-3-Math.random()*5)buzz=.22;const n=buzz>0?(Math.sin(buzz*110)>0?.35:1):i.td?.75+.35*Math.sin(time*16):1;GU.uNeon.value=1-(1-n)*.33;GU.uTime.value=time;neonM.material.opacity=Math.min(1,n);steam(dt,i.cam);qbSide(dt,time,i,n)}};
})();
