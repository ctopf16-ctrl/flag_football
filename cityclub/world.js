// The place: a field of black grass on a fenced city block, at night. Grass, spray-painted lines, brick walls with murals and lit windows, parked cars,
// neon, string lights, floodlights and the skyline. field.js calls WORLD.init once, WORLD.paint when the fonts are in, and WORLD.update
// every frame. World units are yards: x = downfield, z = across, y = up. The near side (z > 0) stays open grass: the camera looks in over it.
(function(){
const T3=THREE,{Vector3:V3}=T3,PI=Math.PI;let ren,scn;const tc=new T3.Color(),m4=new T3.Matrix4();
const FX0=-13,FX1=83,FZ=15.5,ZW=-21.5,XL=-17.5,XR=87.5,ZF=-16.6; // the painted area, the walls and the fence
const LAMPS=[10,38,66],FLOODS=[-4,24,52,78],TOWERS=[[4,30],[10,-19],[38,-19],[66,-19]];
const FONT='Knewave,"Barlow Condensed","Arial Narrow",sans-serif',LINE='#f3ead6',SOD='#ffa347',TEAL='#2fe0cf',LIME='#c8ff2e';
let fieldTex,wearTex,seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)];
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function cvs(w,h,f,rep){const c=mk(w,h);f(c.getContext('2d'),w,h);const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());if(rep)t.wrapS=t.wrapT=T3.RepeatWrapping;return t}
const wetAt=()=>false; // dry all day

// ===== spray paint =====
// a word the way it goes up on a wall: fat letters that lean on each other, two outlines, a fade, a shine and a few drips
function graf(g,word,cx,cy,h,o){g.save();g.translate(cx,cy);g.rotate(o.tilt||0);g.font=`400 ${h}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
 const sx=o.sx||1,W=[...word].map(c=>g.measureText(c).width*sx*.97),tot=W.reduce((a,b)=>a+b,0);let x=-tot/2;const L=[...word].map((c,i)=>{const l={c,x:x+W[i]/2,y:(i%2?-.035:.035)*h,r:(rnd()-.5)*.17,s:.95+rnd()*.14};x+=W[i];return l});
 const each=f=>L.forEach(l=>{g.save();g.translate(l.x,l.y);g.rotate(l.r);g.scale(sx*l.s,l.s);f(l);g.restore()});
 g.lineWidth=h*.3;g.strokeStyle=o.out2;each(l=>g.strokeText(l.c,h*.035,h*.05));g.lineWidth=h*.15;g.strokeStyle=o.out;each(l=>{g.strokeText(l.c,h*.02,h*.03);g.strokeText(l.c,0,0)});
 const q=g.createLinearGradient(0,-h*.42,0,h*.4);o.fill.forEach((c,i)=>q.addColorStop(i/(o.fill.length-1),c));g.fillStyle=q;each(l=>g.fillText(l.c,0,0));
 g.globalAlpha*=.8;g.fillStyle='#fff';L.forEach(l=>{g.beginPath();g.ellipse(l.x-h*.09,l.y-h*.24,h*.045,h*.022,-.6,0,7);g.fill()});
 g.globalAlpha=1;g.strokeStyle=o.out;g.lineCap='round';for(let i=0;i<word.length*(o.drip==null?1.6:o.drip);i++){const dx=(rnd()-.5)*tot*.94,l=h*(.08+rnd()*.24);g.lineWidth=h*(.012+rnd()*.016);g.beginPath();g.moveTo(dx,h*.38);g.lineTo(dx,h*.38+l);g.stroke()}g.restore()}

// ===== paint on the grass: clear where there is none, so the shader can let blades poke through it =====
function paintField(){const c=fieldTex.image,g=c.getContext('2d'),k=c.width/(FX1-FX0),X=x=>(x-FX0)*k,Z=z=>(z+FZ)*k;seed=7;g.globalAlpha=1;g.clearRect(0,0,c.width,c.height);
 // a sprayed line: solid in the middle, uneven at the edges, with a dusting of overspray either side
 const line=(x,z,w,h,a,col)=>{const c0=col||LINE,v=h>w,L=(v?h:w)*k,B=(v?w:h)*k,x0=X(x),z0=Z(z),R=(l,b,ll,bb)=>v?g.fillRect(x0+b,z0+l,bb,ll):g.fillRect(x0+l,z0+b,ll,bb);g.fillStyle=c0;
  let e=0,f=0;for(let i=0;i<L;i+=5){e+=(rnd()-.5)*B*.12;f+=(rnd()-.5)*B*.12;e*=.9;f*=.9;g.globalAlpha=a*(.86+rnd()*.14);R(i,e,5.4,B+f-e)}
  g.globalAlpha=a*.4;for(let i=0;i<L*.16;i++){const s=.8+rnd()*1.9;R(rnd()*L,B/2+(rnd()+rnd()-1)*B*1.7,s,s)}};
 const splat=(x,z,r,c,a)=>{g.fillStyle=c;for(let i=0;i<26;i++){const q=Math.pow(rnd(),.6)*r*k,t=rnd()*7;g.globalAlpha=a*(.4+rnd()*.6);g.beginPath();g.arc(X(x)+Math.cos(t)*q,Z(z)+Math.sin(t)*q,(1-q/(r*k)*.8)*r*k*.16*rnd()+1,0,7);g.fill()}};
 // end zones: rolled on in passes that leave black grass showing, then the word on top
 const ez=(x,c1,c2,word,rot,o)=>{g.globalAlpha=.8;g.fillStyle=c1;g.fillRect(X(x),Z(-12.6),10*k,25.2*k);for(let i=0;i<420;i++){const a=x+rnd()*10,z=(rnd()-.5)*25.2,s=(.5+rnd()*1.5)*k,q=g.createRadialGradient(X(a),Z(z),0,X(a),Z(z),s);q.addColorStop(0,rnd()<.6?c2:c1);q.addColorStop(1,(c2)+'00');g.globalAlpha=.3;g.fillStyle=q;g.save();g.beginPath();g.rect(X(x),Z(-12.6),10*k,25.2*k);g.clip();g.fillRect(X(a)-s,Z(z)-s,s*2,s*2);g.restore()}
  for(let i=0;i<14;i++)splat(x+rnd()*10,(rnd()-.5)*24,.5+rnd()*1.1,i%2?o.out2:'#0c0d11',.55);
  g.save();g.translate(X(x+4.9),Z(0));g.rotate(rot);g.globalAlpha=1;graf(g,word,0,0,6.6*k,o);g.restore();g.globalAlpha=1};
 ez(-10,'#b8480f','#d2600f','HOME',-PI/2,{fill:['#fff6da','#ffd27a','#ff9b3a'],out:'#0d0c10',out2:LIME,sx:1.22,drip:0});ez(70,'#0b5f63','#0c7a78','AWAY',PI/2,{fill:['#eafff4','#7fe6d3','#1fa89d'],out:'#0a0d11',out2:'#ff7a1f',sx:1.3,drip:0});
 line(-10.25,-12.85,90.5,.35,.95);line(-10.25,12.5,90.5,.35,.95);line(-10.25,-12.85,.32,25.7,.95);line(80,-12.85,.32,25.7,.95);
 for(let x=0;x<=70;x+=5){const gl=x===0||x===70;line(x-(gl?.22:.08),-12.5,gl?.44:.16,25,gl?1:x%10?.7:.92,gl?LIME:0)}
 for(let x=1;x<70;x++)if(x%5)for(const z of[-12.3,-4.5,3.9,11.7])line(x-.06,z,.12,.6,.75);
 // midfield: the club's own tag
 for(let i=0;i<9;i++)splat(29.5+rnd()*11,(rnd()-.5)*4,.6+rnd()*.9,pick([LIME,'#ff7a1f',TEAL]),.4);
 g.globalAlpha=1;graf(g,'CITY',X(34.2),Z(-1.35),3*k,{fill:['#f4ead2','#efc98a'],out:'#0c0d11',out2:'#ff6a1e',drip:0,tilt:-.07});graf(g,'CLUB',X(36),Z(1.6),3*k,{fill:['#e9ffd0',LIME],out:'#0c0d11',out2:'#0f8f8a',drip:0,tilt:-.07});
 // numbers in two pulls of a wide brush
 g.textAlign='center';g.textBaseline='middle';
 for(let x=10;x<70;x+=10){const n=String(x<=35?x:70-x);for(const z of[-8.6,8.6]){g.font=`400 ${3.1*k}px ${FONT}`;const w=g.measureText(n[0]).width,w2=g.measureText(n[1]).width;
  for(const[c,o,a]of[['#ff7a1f',.13,.85],[LINE,0,.95]]){g.fillStyle=c;g.globalAlpha=a;g.fillText(n[0],X(x-.2)-w/2+o*k,Z(z+.1+o));g.fillText(n[1],X(x+.2)+w2/2+o*k,Z(z+.1+o))}
  if(x!==30&&x!==40){const s=x<35?-1:1,ax=x+s*2.9;g.fillStyle=LINE;g.beginPath();g.moveTo(X(ax+s*.55),Z(z));g.lineTo(X(ax),Z(z-.4));g.lineTo(X(ax+s*.12),Z(z));g.lineTo(X(ax),Z(z+.4));g.fill()}}}
 // small tags people left
 [['no refs',24.6,11.3,LIME,-.08],['5v5',45,-11.3,TEAL,.1],['stay low',55.4,11.2,'#ff8a3c',.05],['run it back',15,-11.4,'#ff8a3c',.04]].forEach(([s,x,z,c,q])=>{g.save();g.translate(X(x),Z(z));g.rotate(q);g.globalAlpha=.75;g.fillStyle=c;g.font=`400 ${1.35*k}px "Sedgwick Ave Display",${FONT}`;g.fillText(s,0,0);g.restore()});
 // where feet and rain have thinned it out
 g.globalCompositeOperation='destination-out';for(let i=0;i<230;i++){const r=(.3+rnd()*1.3)*k,x=X(-10+rnd()*90),z=Z((rnd()-.5)*26),q=g.createRadialGradient(x,z,0,x,z,r);q.addColorStop(0,'#000');q.addColorStop(1,'#0000');g.globalAlpha=.08+rnd()*.24;g.fillStyle=q;g.fillRect(x-r,z-r,r*2,r*2)}
 g.globalCompositeOperation='source-over';g.globalAlpha=1;fieldTex.needsUpdate=true}
// how worn the grass is, 0-1: the middle of the field, the snap lanes, the goal mouths and the bench side
function paintWorn(g,w,h){const k=w/(FX1-FX0);seed=23;g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';
 const b=(x,z,r,a,sq)=>{g.save();g.translate((x-FX0)*k,(z+FZ)*k);g.scale(1,sq||1);const q=g.createRadialGradient(0,0,0,0,0,r*k);q.addColorStop(0,`rgba(255,255,255,${a})`);q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(-r*k,-r*k,2*r*k,2*r*k);g.restore()};
 for(let i=0;i<150;i++)b(2+rnd()*66,(rnd()+rnd()+rnd()-1.5)*7,.7+rnd()*2.4,.07+rnd()*.13,.5+rnd()*.5);
 for(const x of[5,20,35,50,65])for(let i=0;i<16;i++)b(x+(rnd()-.5)*4.5,(rnd()-.5)*4.5,.5+rnd()*1.5,.12+rnd()*.2,.7);
 for(let i=0;i<70;i++)b(-12+rnd()*94,-14.1-rnd()*1.4,.6+rnd()*1.6,.1+rnd()*.22,.5);g.globalCompositeOperation='source-over'}
const GU={uNeon:{value:1}};
function ground(){
 // tileable grass: thousands of short blades, light and dark. r: blades, g: big soft clumps
 const det=cvs(512,512,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);seed=9;g.lineCap='round';for(let i=0;i<17000;i++){const x=rnd()*w,y=rnd()*h,l=4+rnd()*10,a=-PI/2+(rnd()-.5)*1.7,v=rnd();g.strokeStyle=v<.5?`rgba(0,0,0,${.12+v*.5})`:`rgba(255,255,255,${(v-.42)*.6})`;g.lineWidth=.8+rnd()*1.3;for(const ox of[0,x<16?w:-w])for(const oy of[0,y<16?h:-h]){if(ox&&x>16&&x<w-16||oy&&y>16&&y<h-16)continue;g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l);g.stroke()}}},1);det.colorSpace='';
 const cl=cvs(256,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);seed=31;for(let i=0;i<420;i++){const x=rnd()*w,y=rnd()*h,r=6+rnd()*34,c=rnd()<.5?'0,0,0':'255,255,255',a=.05+rnd()*.12;for(const ox of[-w,0,w])for(const oy of[-h,0,h]){const q=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);q.addColorStop(0,`rgba(${c},${a})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(x+ox-r,y+oy-r,r*2,r*2)}}},1);cl.colorSpace='';
 const fw=FX1-FX0,big=Math.min(4096,ren.capabilities.maxTextureSize);fieldTex=cvs(big,Math.round(big*FZ*2/fw),()=>{});fieldTex.premultiplyAlpha=true;
 const worn=cvs(1024,Math.round(1024*FZ*2/fw),paintWorn);worn.colorSpace='';
 const m=new T3.MeshLambertMaterial();m.onBeforeCompile=s=>{Object.assign(s.uniforms,GU,{uDet:{value:det},uCl:{value:cl},uLine:{value:fieldTex},uWorn:{value:worn}});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGr;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGr=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGr;uniform sampler2D uDet,uCl,uLine,uWorn;uniform float uNeon;\nfloat pool(vec2 c,vec2 r){vec2 q=(vGr.xz-c)*r;return exp(-dot(q,q));}').replace('#include <color_fragment>',`#include <color_fragment>
vec2 gp=vGr.xz;float bl=texture2D(uDet,gp*.31).r*.6+texture2D(uDet,gp.yx*.83+.37).r*.4,c1=texture2D(uCl,gp*.043).r,c2=texture2D(uCl,gp.yx*.115+.2).r;
vec2 fu=vec2((gp.x-(${FX0.toFixed(1)}))/${fw.toFixed(1)},.5-gp.y/${(FZ*2).toFixed(1)});float inF=step(abs(fu.x-.5),.5)*step(abs(fu.y-.5),.5);
float st=smoothstep(-.12,.12,sin((gp.x+(c1-.5)*.7)*${(PI/5).toFixed(5)}))*2.-1.;float mown=smoothstep(20.5,19.5,abs(gp.y))*step(${ZF.toFixed(1)},gp.y);
float b2=texture2D(uDet,gp*.17+.11).r,b3=texture2D(uDet,gp*.095+.53).r;
vec3 gr=mix(vec3(.004,.005,.008),vec3(.084,.092,.084),pow(clamp((bl*.3+b2*.35+b3*.35-.5)*6.+.42,0.,1.),1.9)); // black blades, with a cold sheen where the light catches one
gr=mix(gr,gr*vec3(1.2,1.06,.92),smoothstep(.5,.68,c1));gr*=.82+c2*.4;gr*=1.+st*.3*mown;gr*=mix(.86,1.,mown);
float wo=(texture2D(uWorn,fu).r*inF+smoothstep(.55,.72,c2)*.1)*1.15+(bl-.5)*.75+(c2-.5)*.9;
gr=mix(gr,vec3(.052,.052,.055)*(.3+bl*1.3),smoothstep(.12,.42,wo)*.5);
gr=mix(gr,vec3(.062,.050,.040)*(.3+bl*1.3),smoothstep(.40,.72,wo)*.7);
vec4 pt=texture2D(uLine,fu)*inF;pt*=mix(.62,1.,smoothstep(.34,.52,bl));
diffuseColor.rgb=gr*(1.-pt.a)+pt.rgb*(.55+bl*.7);
// night: white floodlight in four overlapping pools, amber under the street lamps, a spill of neon, dark past the lines
float key=0.,sod=0.;for(int i=0;i<4;i++)key+=pool(vec2(-4.+float(i)*27.5,0.),vec2(.075,.078));for(int i=0;i<3;i++)sod+=pool(vec2(10.+float(i)*28.,-16.5),vec2(.1,.12));
float teal=pool(vec2(51.,-17.),vec2(.085,.09))*uNeon+.7*pool(vec2(-4.,-17.),vec2(.1,.1)),rose=pool(vec2(24.,-17.),vec2(.1,.1))*uNeon;
diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,1.1);
diffuseColor.rgb*=(vec3(.22,.24,.28)+vec3(.62,.60,.54)*min(1.1,key)+vec3(1.15,.55,.12)*sod+vec3(.04,.85,.85)*teal+vec3(.62,.07,.30)*rose)*(1.-.6*smoothstep(14.5,27.,abs(vGr.z)));`)};
 const f=new T3.Mesh(new T3.PlaneGeometry(260,130),m);f.rotation.x=-PI/2;f.position.set(35,0,18);f.receiveShadow=true;f.renderOrder=-2;scn.add(f);
 const dc=mk(2048,Math.round(2048*FZ*2/fw));wearTex=new T3.CanvasTexture(dc);wearTex.colorSpace=T3.SRGBColorSpace;const w=new T3.Mesh(new T3.PlaneGeometry(fw,FZ*2),new T3.MeshLambertMaterial({map:wearTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));w.rotation.x=-PI/2;w.position.set((FX0+FX1)/2,.008,0);w.receiveShadow=true;scn.add(w)}

// blades standing up out of the turf: they lean every way and catch a little light at the tip
function blades(){const P=[],C=[],lean=[[-.05,.02,-.1,.05],[.03,-.03,.02,-.09],[.05,.03,.12,.03],[0,0,-.02,.1]];lean.forEach(([x,z,a,b],i)=>{const h=.14+i*.03;P.push(x-.018,0,z, x+.018,0,z, x+a,h,z+b);C.push(.002,.003,.004,.002,.003,.004,.11,.125,.112)});
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.setAttribute('color',new T3.Float32BufferAttribute(C,3));const N=11000,m=new T3.InstancedMesh(g,new T3.MeshBasicMaterial({vertexColors:true,side:T3.DoubleSide,depthWrite:false}),N),o=new T3.Object3D();seed=77;
 for(let i=0;i<N;i++){o.position.set(FX0-3+rnd()*(FX1-FX0+6),0,ZF+.3+rnd()*37);o.rotation.y=rnd()*6.3;o.scale.set(.8+rnd()*.9,.6+rnd()*.9,.8+rnd()*.9);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,tc.setScalar(.5+rnd()*1.3))}m.frustumCulled=false;m.renderOrder=-1;scn.add(m)} // after the ground, before anyone standing on it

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
const A={
 rays(g,k,Y,x,w,c1,c2,cy){g.save();g.beginPath();g.rect(x*k,0,w*k,Y(0));g.clip();g.fillStyle=c1;g.fillRect(x*k,0,w*k,Y(0));g.translate((x+w/2)*k,Y(cy==null?2.5:cy));g.fillStyle=c2;for(let i=0;i<18;i++){const a=i/18*2*PI;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*w*k,Math.sin(a)*w*k);g.lineTo(Math.cos(a+.175)*w*k,Math.sin(a+.175)*w*k);g.fill()}g.restore()},
 ball(g,k,Y,x,y,r,rot){g.save();g.translate(x*k,Y(y));g.rotate(rot);g.lineWidth=.14*k;g.strokeStyle='#17120f';g.lineJoin='round';
  ['#c6f135','#2fe0cf','#ff8a3c'].forEach((c,i)=>{g.fillStyle=c;for(const s of[-1,1]){g.beginPath();g.moveTo(-r*.3*k,s*r*(.1+i*.1)*k);g.quadraticCurveTo(-r*1.7*k,s*r*(.9-i*.2)*k,-r*(2.7-i*.4)*k,s*r*(.95-i*.36)*k);g.quadraticCurveTo(-r*1.6*k,s*r*(.35-i*.1)*k,-r*.5*k,0);g.fill();g.stroke()}});
  g.fillStyle='#a34a1e';g.beginPath();g.moveTo(-r*k,0);g.quadraticCurveTo(0,-r*1.15*k,r*k,0);g.quadraticCurveTo(0,r*1.15*k,-r*k,0);g.fill();g.stroke();g.strokeStyle='#f4ead2';g.lineWidth=.1*k;g.beginPath();g.moveTo(-r*.36*k,-r*.12*k);g.lineTo(r*.36*k,-r*.12*k);for(let i=-3;i<4;i++){g.moveTo(i*r*.1*k,-r*.24*k);g.lineTo(i*r*.1*k,0)}g.stroke();g.restore()},
 box(g,k,Y,x,y,w,h){const R=(a,b,c,d,f)=>{g.fillStyle=f;g.fillRect((x+a)*k,Y(y+b+d),c*k,d*k);g.strokeRect((x+a)*k,Y(y+b+d),c*k,d*k)};g.strokeStyle='#14110f';g.lineWidth=.12*k;R(w*.12,h,w*.76,h*.16,'#d8cfba');R(0,0,w,h,'#ff8a3c');R(w*.36,h*.1,w*.28,h*.38,'#1d2027');R(w*.36,h*.58,w*.28,h*.26,'#2fe0cf');
  for(const s of[.19,.81]){for(const[r,f]of[[.36,'#14110f'],[.29,'#e9e0cb'],[.2,'#1d2027'],[.08,'#c6f135']]){g.fillStyle=f;g.beginPath();g.arc((x+w*s)*k,Y(y+h*.48),h*r*k,0,7);g.fill()}}},
 crown(g,k,Y,x,y,w,c){g.fillStyle=c;g.strokeStyle='#14110f';g.lineWidth=.14*k;g.lineJoin='round';g.beginPath();[[0,0],[-.12,.75],[.25,.4],[.5,.95],[.75,.4],[1.12,.75],[1,0]].forEach(([a,b],i)=>g[i?'lineTo':'moveTo']((x+a*w)*k,Y(y+b*w*.7)));g.closePath();g.fill();g.stroke()},
 door(g,k,Y,x,w,h,c){g.fillStyle=c;g.fillRect(x*k,Y(h),w*k,h*k);g.fillStyle='rgba(0,0,0,.35)';for(let y=0;y<h;y+=.3)g.fillRect(x*k,Y(y+.06),w*k,.06*k);g.strokeStyle='#17181d';g.lineWidth=.16*k;g.strokeRect(x*k,Y(h),w*k,h*k)},
 win(g,k,Y,x,y,lit){g.fillStyle='#1b1a1f';g.fillRect((x-.12)*k,Y(y+1.92),1.64*k,2.04*k);g.fillStyle=lit||'#151c2a';g.fillRect(x*k,Y(y+1.8),1.4*k,1.8*k);g.fillStyle='#1b1a1f';g.fillRect(x*k,Y(y+.94),1.4*k,.08*k);g.fillRect((x+.66)*k,Y(y+1.8),.08*k,1.8*k)}};
const BX0=XL,BL=XR-XL; // the back wall runs the whole block
const back=(g,k,Y)=>{const u=x=>x-BX0;
 A.rays(g,k,Y,u(-17.5),21,'#0f5f66','#17868a',2);A.ball(g,k,Y,u(-5),2.9,2.7,-.22); // the first thing the title screen sees
 graf(g,'FLAG BOWL',(u(12))*k,Y(2.5),3.6*k,{fill:['#fff3cf','#ffb648','#ff6a2b'],out:'#17120f',out2:LIME,tilt:-.03});
 A.door(g,k,Y,u(22),5,3.8,'#596273');graf(g,'KEYS',u(24.5)*k,Y(1.7),1.5*k,{fill:['#ff8fa3','#ff4f6e'],out:'#17120f',out2:'#f4ead2'});
 A.rays(g,k,Y,u(31),13.5,'#c35a1f','#e88434',2.2);A.box(g,k,Y,u(34),.7,7.6,3.3);
 g.fillStyle='#1a2c33';g.fillRect(u(46)*k,Y(4.3),9*k,4.3*k); // the corner store
 graf(g,'ALL NIGHT',u(65)*k,Y(2.6),3.7*k,{fill:['#e9fff2','#5ce6d4','#1a8f97'],out:'#0e1417',out2:'#ff8a3c',tilt:.02});A.crown(g,k,Y,u(74.5),2,3.4,'#ffc93c');A.door(g,k,Y,u(80),5,3.8,'#7a3d2b')};
back.glow=(g,k,Y)=>{const u=x=>x-BX0;for(let x=-16;x<86;x+=4.1){const s=Math.abs(Math.sin(x*7.3));A.win(g,k,Y,u(x),6.1,s>.62?pick(['#ffbe6e','#ffd79a','#ff9d47']):s>.5?'#5fc6c9':0)}
 const q=g.createLinearGradient(0,Y(2.9),0,Y(.7));q.addColorStop(0,'#ffe3ae');q.addColorStop(1,'#e8924a');g.fillStyle=q;g.fillRect(u(46.6)*k,Y(2.8),4.2*k,2*k);g.fillRect(u(51.4)*k,Y(2.8),1*k,2*k);g.fillStyle='#0f1518';g.fillRect(u(52.8)*k,Y(2.9),1.7*k,2.9*k);g.fillStyle='#ffcf8a';g.fillRect(u(53)*k,Y(2.7),1.3*k,1.9*k);
 g.fillStyle='rgba(40,20,10,.75)';for(let i=0;i<9;i++)g.fillRect(u(46.8+i*.45)*k,Y(1.1+Math.abs(Math.sin(i*4))*.5),.28*k,.9*k);
 for(let i=0;i<9;i++){g.fillStyle=i%2?'#f1e8d2':'#17776f';g.fillRect(u(46+i)*k,Y(3.45),1*k,.55*k)}};
const endL=(g,k,Y)=>{A.rays(g,k,Y,6,18,'#17181f','#262834',2.4);graf(g,'HOME TEAM',14.6*k,Y(2.5),3.3*k,{fill:['#fff3cf','#ffb648','#ff6a2b'],out:'#17120f',out2:'#2fe0cf',tilt:-.02});A.door(g,k,Y,27,5,3.9,'#596273');A.crown(g,k,Y,35,1.6,4,'#ffc93c')};
endL.glow=(g,k,Y)=>{for(let x=2;x<46;x+=4.1)A.win(g,k,Y,x,6.1,Math.sin(x*9)>.2?'#ffbe6e':0)};
const endR=(g,k,Y)=>{A.rays(g,k,Y,20,24,'#0f5f66','#17868a',2);A.ball(g,k,Y,35,3,2.6,PI+.2);graf(g,'NO MERCY',10*k,Y(2.6),3.3*k,{fill:['#e9fff2','#5ce6d4','#1a8f97'],out:'#0e1417',out2:'#ff4f6e',tilt:.02})};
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
 const m=new T3.Mesh(g,new T3.MeshLambertMaterial({vertexColors:true}));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scn.add(m);
 // cones: yellow, so the goal lines read from anywhere
 const cg=new T3.LatheGeometry([[.27,0],[.27,.05],[.17,.06],[.03,.55],[0,.55]].map(q=>new T3.Vector2(q[0],q[1])),10),cs=[];for(let x=0;x<=70;x+=10)for(const z of[-13.3,13.3])cs.push([x,z]);[[-10,-12.9],[-10,12.9],[80,-12.9],[80,12.9]].forEach(c=>cs.push(c));const cm=new T3.InstancedMesh(cg,new T3.MeshLambertMaterial(),cs.length);cs.forEach((c,i)=>{m4.makeTranslation(c[0],0,c[1]);cm.setMatrixAt(i,m4);cm.setColorAt(i,tc.set(c[0]%70?'#ff7a2c':'#f4e04a'))});cm.castShadow=true;cm.frustumCulled=false;scn.add(cm)}

// ===== glow: bulbs, lamp heads, neon, steam =====
let neonM,stM;const ST=[];
function glows(){const soft=cvs(64,64,(g,w)=>{const q=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,'#fff');q.addColorStop(.18,'#aaa');q.addColorStop(.5,'#333');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,w,w)});
 const add=o=>new T3.MeshBasicMaterial(Object.assign({blending:T3.AdditiveBlending,transparent:true,depthWrite:false},o)),B=[],o=new T3.Object3D();
 for(let x=-16.5,s=0;x<84;x+=9.2,s++)for(let i=0;i<8;i++){const t=i/8;B.push([x+t*9.2,4-Math.sin(t*PI)*.75,ZF,.09,['#ffd58a','#ffd58a','#ff9d47','#7ff0dd'][(i+s)%4],1])}
 LAMPS.forEach(x=>B.push([x,6.9,-15.4,.32,'#fff0d0',5.5]));
 FLOODS.forEach(x=>{for(let i=0;i<4;i++)B.push([x-1.8+i*1.2,14.05,-21.7,.42,'#f2f7ff',i%3?3:9])});
 const bm=new T3.InstancedMesh(new T3.SphereGeometry(1,8,6),new T3.MeshBasicMaterial(),B.length),gm=new T3.InstancedMesh(new T3.PlaneGeometry(1,1),add({map:soft,opacity:.55}),B.length);
 B.forEach((b,i)=>{o.position.set(b[0],b[1],b[2]);o.rotation.set(0,0,0);o.scale.setScalar(b[3]);o.updateMatrix();bm.setMatrixAt(i,o.matrix);bm.setColorAt(i,tc.set(b[4]));o.rotation.set(-.55,0,0);o.scale.setScalar(b[5]*1.05);o.updateMatrix();gm.setMatrixAt(i,o.matrix);gm.setColorAt(i,tc.set(b[5]===5.5?SOD:b[5]>2?'#9db9e8':b[4]))});for(const m of[bm,gm]){m.frustumCulled=false;scn.add(m)}gm.renderOrder=6;
 // neon over the corner store and an arrow pointing at the lot
 const nt=cvs(512,192,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';const st=(c,f)=>{for(const[lw,a]of[[26,.12],[15,.25],[7,.9]]){g.lineWidth=lw;g.globalAlpha=a;g.strokeStyle=c;f()}g.lineWidth=2.5;g.globalAlpha=1;g.strokeStyle='#fff';f()};g.font='400 96px '+FONT;st(TEAL,()=>g.strokeText('OPEN LATE',w/2,h*.42));st('#ff5a3c',()=>{g.beginPath();g.moveTo(90,h*.84);g.lineTo(410,h*.84);g.moveTo(380,h*.76);g.lineTo(412,h*.84);g.lineTo(380,h*.92);g.stroke()})});
 neonM=new T3.Mesh(new T3.PlaneGeometry(8.4,3.15),add({map:nt}));neonM.position.set(50.4,4.85,ZW+.25);neonM.renderOrder=5;scn.add(neonM);const bd=new T3.Mesh(new T3.PlaneGeometry(8.6,2.6),new T3.MeshBasicMaterial({color:'#0b1216'}));bd.position.set(50.4,4.85,ZW+.12);scn.add(bd);
 stM=new T3.InstancedMesh(new T3.PlaneGeometry(1,1),add({map:cvs(64,64,(g,w)=>{const q=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,'#777');q.addColorStop(.6,'#2a2a2a');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,w,w)})}),18);stM.frustumCulled=false;stM.renderOrder=6;stM.setColorAt(0,tc.set('#000'));for(let i=0;i<18;i++)ST.push({x:i<11?41:-1,z:i<11?-18.6:-20.2,t:(i%11)/11+i*.013,s:i*2.4});scn.add(stM)}
function steam(dt,cam){const q=cam.quaternion;ST.forEach((p,i)=>{p.t+=dt*.3;if(p.t>1)p.t-=1;const t=p.t,s=.7+t*2.6;m4.compose(pv.set(p.x+Math.sin(p.s+t*4)*.25+t*t*1.5,.15+t*3.2,p.z-t*.5),q,nm.set(s,s,s));stM.setMatrixAt(i,m4);const a=Math.sin(PI*Math.pow(t,.6))*.3;stM.setColorAt(i,tc.setRGB(a,a*.86,a*.72))});stM.instanceMatrix.needsUpdate=true;stM.instanceColor.needsUpdate=true}

// the rest of the city: towers full of lit windows behind the block, under a hazy night sky
function skyline(){const t=cvs(2048,640,(g,w,h)=>{seed=12;const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#050914');q.addColorStop(.5,'#0d1730');q.addColorStop(.85,'#2a2748');q.addColorStop(1,'#4a3148');g.fillStyle=q;g.fillRect(0,0,w,h);
  g.fillStyle='#cfdcff';for(let i=0;i<150;i++){g.globalAlpha=.25+rnd()*.6;g.fillRect(rnd()*w,rnd()*h*.45,1.6,1.6)}g.globalAlpha=1;
  const m=g.createRadialGradient(700,110,20,700,110,120);m.addColorStop(0,'rgba(220,230,255,.35)');m.addColorStop(1,'rgba(220,230,255,0)');g.fillStyle=m;g.fillRect(560,0,280,240);g.fillStyle='#e9eefc';g.beginPath();g.arc(700,110,22,0,7);g.fill();
  for(const[col,lo,hi,lit]of[['#1b2442',.5,.86,.3],['#111830',.36,.7,.42],['#0a0f20',.26,.5,.5]])for(let x=-20;x<w;){const bw=34+rnd()*60,bh=h*(lo+rnd()*(hi-lo)),y0=h-bh;g.fillStyle=col;g.fillRect(x,y0,bw,bh);if(rnd()<.35)g.fillRect(x+bw*.2,y0-16,bw*.6,16);if(rnd()<.3){g.fillRect(x+bw*.47,y0-46,3,46);g.fillStyle='#ff5a4a';g.fillRect(x+bw*.47-1,y0-49,5,5)}
   const c=pick(['#ffcf87','#ffe3b0','#ffb35c','#a9d8ff']);for(let y=y0+10;y<h;y+=11)for(let a=6;a<bw-7;a+=9)if(rnd()<lit){g.fillStyle=rnd()<.8?c:'#8fe6e0';g.globalAlpha=.35+rnd()*.6;g.fillRect(x+a,y,5,6)}g.globalAlpha=1;x+=bw+rnd()*8}});
 const s=new T3.Mesh(new T3.PlaneGeometry(420,131),new T3.MeshBasicMaterial({map:t}));s.position.set(35,46,-95);scn.add(s)}
let walls=[];
function street(){seed=5;
 const f=(tex,len,x,z,ry)=>{const m=new T3.Mesh(new T3.PlaneGeometry(len,WH),new T3.MeshBasicMaterial({map:tex}));m.position.set(x,WH/2,z);m.rotation.y=ry;scn.add(m);return m};
 const one=new T3.CanvasTexture(mk(4,4));walls=[f(one,BL,35,ZW,0),f(one,46,XL,1.5,PI/2),f(one,46,XR,1.5,-PI/2)];
 const link=cvs(64,64,(g,w)=>{g.clearRect(0,0,w,w);g.strokeStyle='#aab6c4';g.lineWidth=4;g.beginPath();g.moveTo(0,0);g.lineTo(w,w);g.moveTo(w,0);g.lineTo(0,w);g.stroke()},1);link.repeat.set(104/.5,3.2/.5);const l=new T3.Mesh(new T3.PlaneGeometry(104,3.2),new T3.MeshBasicMaterial({map:link,transparent:true,opacity:.34,side:T3.DoubleSide,depthWrite:false}));l.position.set(35,1.6,ZF);l.renderOrder=3;scn.add(l)}
function paintWalls(){seed=5;const L=LAMPS.map(x=>[x-BX0,5.5,12,'#ffb869',1.0]);L.push([50-BX0,4,8,TEAL,.8],[-9-BX0,4.5,12,'#e8b070',.9],[-3-BX0,3,8,'#6fdcd0',.5],[24-BX0,4,8,'#e8b070',.5],[82-BX0,4,10,'#e8b070',.7]);
 [[BL,back,L],[46,endL,[[10,4,13,'#ffb869',1],[30,5,12,'#ffb869',.8],[42,4,9,TEAL,.5]]],[46,endR,[[12,5,13,'#ffb869',.9],[36,4,12,'#7fe6da',.8]]]].forEach(([n,a,l],i)=>{walls[i].material.map=wall(n,a,l);walls[i].material.needsUpdate=true})}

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
 update(dt,time,i){fill.intensity=i.phase==='title'?2:1.5;buzz-=dt;if(buzz<-3-Math.random()*5)buzz=.22;const n=buzz>0?(Math.sin(buzz*110)>0?.35:1):i.td?.75+.35*Math.sin(time*16):1;GU.uNeon.value=n;neonM.material.opacity=Math.min(1,n);steam(dt,i.cam)}};
})();
