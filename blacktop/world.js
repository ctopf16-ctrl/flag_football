// The place: a fenced city lot after rain. Ground, painted lines, puddles, wall, street props and lights. field.js calls WORLD.init once,
// WORLD.paint when the fonts are in, and WORLD.update every frame. World units are yards: x = downfield, z = across, y = up.
(function(){
const T3=THREE,{Vector3:V3}=T3,PI=Math.PI;let ren,scn;const tc=new T3.Color(),m4=new T3.Matrix4();
const FX0=-13,FX1=83,FZ=15.5,ZW=-21.5,XL=-17.5,XR=87.5,ZF=-16.6; // walls and the fence
const LAMPS=[10,38,66],TOWERS=[[4,30],[10,-19],[38,-19],[66,-19]];
const FONT='"Barlow Condensed","Arial Narrow",Impact,sans-serif',SOD='#ffa347',TEAL='#2fe0cf',LIME='#c6f135';
let fieldTex,wearTex,wetTex,seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)];
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function cvs(w,h,f,rep){const c=mk(w,h);f(c.getContext('2d'),w,h);const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());if(rep)t.wrapS=t.wrapT=T3.RepeatWrapping;return t}

// ===== spray paint =====
// a word the way it goes up on a wall: fat letters that lean on each other, two outlines, a fade, a shine and a few drips
function graf(g,word,cx,cy,h,o){g.save();g.translate(cx,cy);g.rotate(o.tilt||0);g.font=`800 ${h}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
 const sx=o.sx||1.12,W=[...word].map(c=>g.measureText(c).width*sx*.93),tot=W.reduce((a,b)=>a+b,0);let x=-tot/2;const L=[...word].map((c,i)=>{const l={c,x:x+W[i]/2,y:(i%2?-.035:.035)*h,r:(rnd()-.5)*.17,s:.95+rnd()*.14};x+=W[i];return l});
 const each=f=>L.forEach(l=>{g.save();g.translate(l.x,l.y);g.rotate(l.r);g.scale(sx*l.s,l.s);f(l);g.restore()});
 g.lineWidth=h*.3;g.strokeStyle=o.out2;each(l=>g.strokeText(l.c,h*.035,h*.05));g.lineWidth=h*.15;g.strokeStyle=o.out;each(l=>{g.strokeText(l.c,h*.02,h*.03);g.strokeText(l.c,0,0)});
 const q=g.createLinearGradient(0,-h*.42,0,h*.4);o.fill.forEach((c,i)=>q.addColorStop(i/(o.fill.length-1),c));g.fillStyle=q;each(l=>g.fillText(l.c,0,0));
 g.globalAlpha*=.8;g.fillStyle='#fff';L.forEach(l=>{g.beginPath();g.ellipse(l.x-h*.09,l.y-h*.24,h*.045,h*.022,-.6,0,7);g.fill()});
 g.globalAlpha=1;g.strokeStyle=o.out;g.lineCap='round';for(let i=0;i<word.length*(o.drip==null?1.6:o.drip);i++){const dx=(rnd()-.5)*tot*.94,l=h*(.08+rnd()*.24);g.lineWidth=h*(.012+rnd()*.016);g.beginPath();g.moveTo(dx,h*.38);g.lineTo(dx,h*.38+l);g.stroke()}g.restore()}

// ===== ground =====
const PUD=[];{seed=41;const p=(x,z,a,b,r)=>PUD.push([x,z,a,b,r]);
 [[-3,-10,3.4,1.5,.2],[13,-9.6,3.6,1.3,-.15],[17.5,7.2,2.7,1.2,.3],[27,-3.2,1.9,.9,.1],[33,10,4,1.5,-.1],[43,-9.4,3.6,1.6,.15],[50,4.6,2.1,1,-.3],[57,-6.6,2.4,1.1,.25],[63,9.8,3.4,1.4,.1],[74,-7,3.2,1.6,-.2],[3.5,10.6,2.8,1.1,-.1],
  [5,-14.4,3.6,1,.03],[29,-14.2,5,1.1,-.03],[44,-14.6,4,.9,.04],[61,-14.3,4.6,1.1,-.04],[78,-14,3,1.1,.05],[12,14.4,4.4,1,.02],[40,14.6,6,1,-.02],[68,14.5,4.5,1,.03]].forEach(a=>p(...a))}
const wetAt=(x,z)=>PUD.some(([px,pz,a,b,r])=>{const c=Math.cos(r),s=Math.sin(r),dx=x-px,dz=z-pz;return((dx*c+dz*s)/a)**2+((dz*c-dx*s)/b)**2<.8});
function paintField(){const c=fieldTex.image,g=c.getContext('2d'),k=c.width/(FX1-FX0),X=x=>(x-FX0)*k,Z=z=>(z+FZ)*k;seed=7;
 const blob=(g,x,z,r,col,a,sq)=>{const q=g.createRadialGradient(0,0,0,0,0,r*k);q.addColorStop(0,col);q.addColorStop(1,col.slice(0,7)+'00');g.save();g.translate(X(x),Z(z));g.scale(1,sq||1);g.globalAlpha=a;g.fillStyle=q;g.fillRect(-r*k,-r*k,r*k*2,r*k*2);g.restore()};
 g.globalAlpha=1;g.fillStyle='#353a44';g.fillRect(0,0,c.width,c.height);
 for(let i=0;i<260;i++)blob(g,-12+rnd()*94,(rnd()-.5)*30,1+rnd()*4,rnd()<.55?'#20242c':'#4b515c',.12+rnd()*.2,.4+rnd()*.6);
 // patches from every time the city dug it up
 [[-2,-6,5,3],[8.6,2,3.4,5.5],[21,-9.5,7,2.6],[24,5,3,3],[36.5,-4,4.5,2.6],[47,7.4,6.6,3],[53,-11,3,3.6],[60.4,0,2.8,6],[69,5,5,2.8]].forEach(([x,z,w,h],i)=>{g.globalAlpha=.75;g.fillStyle=i%3?'#272b34':'#424751';g.fillRect(X(x),Z(z),w*k,h*k);g.globalAlpha=.5;g.strokeStyle='#14171d';g.lineWidth=.1*k;g.strokeRect(X(x),Z(z),w*k,h*k)});
 // everything that's painted goes on its own sheet first, so wear eats the paint and not the ground
 const pc=mk(c.width,c.height),p=pc.getContext('2d');p.lineJoin='round';
 // the old basketball court underneath
 p.globalAlpha=.3;p.fillStyle='#8f4a3a';p.fillRect(X(6),Z(-8.5),56*k,17*k);p.fillStyle='#1f6f70';p.fillRect(X(6),Z(-2.8),7.5*k,5.6*k);p.fillRect(X(54.5),Z(-2.8),7.5*k,5.6*k);p.beginPath();p.arc(X(34),Z(0),4*k,0,7);p.fill();
 p.globalAlpha=.26;p.strokeStyle='#d9d2bd';p.lineWidth=.14*k;p.strokeRect(X(6),Z(-8.5),56*k,17*k);p.strokeRect(X(6),Z(-2.8),7.5*k,5.6*k);p.strokeRect(X(54.5),Z(-2.8),7.5*k,5.6*k);p.beginPath();p.moveTo(X(34),Z(-8.5));p.lineTo(X(34),Z(8.5));p.moveTo(X(38),Z(0));p.arc(X(34),Z(0),4*k,0,7);p.moveTo(X(13.5),Z(-2.8));p.arc(X(13.5),Z(0),2.8*k,-PI/2,PI/2);p.moveTo(X(54.5),Z(2.8));p.arc(X(54.5),Z(0),2.8*k,PI/2,PI*1.5);p.moveTo(X(6),Z(-7.4));p.lineTo(X(8.5),Z(-7.4));p.arc(X(8.5),Z(0),7.4*k,-PI/2,PI/2);p.lineTo(X(6),Z(7.4));p.moveTo(X(62),Z(-7.4));p.lineTo(X(59.5),Z(-7.4));p.arc(X(59.5),Z(0),7.4*k,-PI/2,PI/2,true);p.lineTo(X(62),Z(7.4));p.stroke();
 p.globalCompositeOperation='destination-out';for(let i=0;i<520;i++)blob(p,5+rnd()*58,(rnd()-.5)*18,.4+rnd()*1.6,'#000000',.2+rnd()*.5,.4+rnd()*.6);p.globalCompositeOperation='source-over';
 // end zones: rolled on, then tagged
 const ez=(x,c1,c2,word,rot,o)=>{p.globalAlpha=.8;for(let i=0;i<34;i++){p.fillStyle=i%3?c1:c2;const w=.62+rnd()*.3;p.fillRect(X(x+i*.295),Z(-12.4+rnd()*.22),w*k*(x+i*.295+w>x+10?.5:1),(24.5+rnd()*.35)*k)}
  p.globalAlpha=1;p.save();p.translate(X(x+4.8),Z(0));p.rotate(rot);for(let i=0;i<24;i++){p.globalAlpha=.28;p.fillStyle=i%2?o.out2:o.fill[0];p.beginPath();p.arc((rnd()-.5)*22*k,(rnd()-.5)*8.5*k,(.1+rnd()*.5)*k,0,7);p.fill()}p.globalAlpha=.94;graf(p,word,0,-.1*k,6.1*k,o);p.restore()};
 ez(-10,'#a94718','#c35a1f','OURS',-PI/2,{fill:['#fff3cf','#ffd27a','#ff9b3a'],out:'#1a1013',out2:'#d8ccb0',sx:1.7});ez(70,'#0d5a5e','#0f6d6e','YOURS',PI/2,{fill:['#d3efe2','#62cfc0','#1a938c'],out:'#0b1418',out2:'#b9d6cf',sx:1.44});
 // tonight's lines, by roller and stencil
 const line=(x,z,w,h,a,col)=>{p.globalAlpha=a;p.fillStyle=col||'#eeeade';const v=h>w,n=Math.max(1,Math.round((v?h:w)/.6)),s=(v?h:w)/n;for(let i=0;i<n;i++){const j=(rnd()-.5)*.028,t=rnd()*.03;v?p.fillRect(X(x+j),Z(z+i*s),(w+t)*k,s*k+1):p.fillRect(X(x+i*s),Z(z+j),s*k+1,(h+t)*k)}};
 line(-10.25,-12.85,90.5,.35,1);line(-10.25,12.5,90.5,.35,1);line(-10.25,-12.85,.32,25.7,1);line(80,-12.85,.32,25.7,1);
 for(let x=0;x<=70;x+=5){const gl=x===0||x===70;line(x-(gl?.19:.075),-12.5,gl?.38:.15,25,gl?1:x%10?.62:.9,gl?LIME:0)}
 for(let x=1;x<70;x++)if(x%5)for(const z of[-12.3,-4.5,3.9,11.7])line(x-.055,z,.11,.6,.7);
 const st=mk(Math.round(2.4*k),Math.round(3.6*k)),sg=st.getContext('2d'),dig=(d,x,z)=>{sg.globalCompositeOperation='source-over';sg.clearRect(0,0,st.width,st.height);sg.fillStyle='#eeeade';sg.font=`800 ${3.7*k}px ${FONT}`;sg.textAlign='center';sg.textBaseline='middle';sg.fillText(d,st.width/2,st.height*.54);sg.globalCompositeOperation='destination-out';sg.fillRect(st.width/2-.07*k,0,.14*k,st.height);p.globalAlpha=.9;p.drawImage(st,X(x)-st.width/2,Z(z)-st.height/2)};
 for(let x=10;x<70;x+=10){const n=String(x<=35?x:70-x);for(const z of[-8.6,8.6]){dig(n[0],x-1.02,z);dig(n[1],x+1.02,z);
  if(x!==30&&x!==40){p.globalAlpha=.85;p.fillStyle='#eeeade';const s=x<35?-1:1,ax=x+s*2.75;p.beginPath();p.moveTo(X(ax+s*.55),Z(z));p.lineTo(X(ax),Z(z-.42));p.lineTo(X(ax),Z(z+.42));p.fill()}}}
 graf(p,'BLACKTOP',X(35),Z(0),2.5*k,{fill:['#f4ead2','#e8c79a'],out:'#15181f',out2:'#c35a1f',drip:.5,tilt:-.04});
 // small tags people left
 [['NO REFS',23.5,11,'#c6f135',-.1],['5v5',46,-11.4,'#2fe0cf',.12],['stay low',57.5,11.2,'#ff8a3c',.06],['RUN IT BACK',12.6,-11.3,'#ff8a3c',.05]].forEach(([t,x,z,cc,r])=>{p.save();p.translate(X(x),Z(z));p.rotate(r);p.globalAlpha=.6;p.fillStyle=cc;p.font=`800 ${1.15*k}px ${FONT}`;p.textAlign='center';p.textBaseline='middle';p.fillText(t,0,0);p.restore()});
 // wear
 p.globalCompositeOperation='destination-out';for(let i=0;i<4200;i++){p.globalAlpha=.35+rnd()*.6;const s=(.02+rnd()*.07)*k;p.fillRect(X(-10.5+rnd()*91),Z(-13+rnd()*26),s*(1+rnd()*2),s)}for(let i=0;i<170;i++)blob(p,-10+rnd()*90,(rnd()-.5)*25,.4+rnd()*1.5,'#000000',.12+rnd()*.3,.5);p.globalCompositeOperation='source-over';
 g.globalAlpha=.94;g.drawImage(pc,0,0);pc.width=pc.height=1;
 // cracks and tar
 const crack=(x,z,a,n,w,col,al)=>{g.globalAlpha=al;g.strokeStyle=col;g.lineWidth=w*k;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(X(x),Z(z));for(let i=0;i<n;i++){a+=(rnd()-.5)*.9;x+=Math.cos(a)*.7;z+=Math.sin(a)*.7;g.lineTo(X(x),Z(z));if(rnd()<.12&&n>5&&w<.1){g.stroke();crack(x,z,a+(rnd()<.5?1:-1),4,w*.7,col,al);g.lineWidth=w*k;g.beginPath();g.moveTo(X(x),Z(z))}}g.stroke()};
 for(let i=0;i<9;i++)crack(-8+i*10+rnd()*5,-15+rnd()*6,.9+rnd()*1.2,18+rnd()*18,.17,'#14171c',.75);
 for(let i=0;i<46;i++)crack(-12+rnd()*94,(rnd()-.5)*30,rnd()*6,4+rnd()*12,.035,'#0c0e12',.8);
 g.globalAlpha=1;for(let i=0;i<900;i++){g.fillStyle=pick(['#0d1015','#12151b','#7c8390','#59606c']);g.globalAlpha=.3+rnd()*.4;const s=(.02+rnd()*.05)*k;g.fillRect(X(-13+rnd()*96),Z(-15.5+rnd()*31),s,s)}
 // drain covers
 for(const[x,z]of[[35,-14.9],[2,13.9]]){g.globalAlpha=1;g.fillStyle='#0c0e12';g.beginPath();g.arc(X(x),Z(z),.78*k,0,7);g.fill();g.fillStyle='#4a505b';g.beginPath();g.arc(X(x),Z(z),.68*k,0,7);g.fill();g.fillStyle='#15181e';for(let i=-3;i<4;i++)g.fillRect(X(x-.45),Z(z+i*.17-.04),.9*k,.08*k)}
 g.globalAlpha=1;fieldTex.needsUpdate=true}
function paintWet(g,w,h){const k=w/(FX1-FX0);seed=19;g.fillStyle='#000';g.fillRect(0,0,w,h);g.filter='none';
 PUD.forEach(([x,z,a,b,r])=>{g.save();g.translate((x-FX0)*k,(z+FZ)*k);g.rotate(r);for(const[al,gr]of[[.3,1.16],[.5,1.08],[1,1]]){const s=seed;g.fillStyle=`rgba(255,255,255,${al})`;for(let i=0;i<7;i++){const t=i/7*6.28,q=.38+rnd()*.3;g.beginPath();g.ellipse(Math.cos(t)*a*.5*k,Math.sin(t)*b*.5*k,a*q*gr*k,b*q*1.15*gr*k,0,0,7);g.fill()}if(gr!==1)seed=s}g.restore()})}
// what the wet ground sees: the block across the street, stretched tall like lights are on a wet road
const EH=44,EX0=-40,EX1=110;
function paintEnv(g,w,h){seed=77;const kx=w/(EX1-EX0),ky=h/EH,X=x=>(x-EX0)*kx,Y=y=>h-y*ky;const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#0e1626');q.addColorStop(.6,'#152033');q.addColorStop(1,'#1c1d28');g.fillStyle=q;g.fillRect(0,0,w,h);
 for(let x=-40;x<110;x+=9+rnd()*7){const bw=7+rnd()*6,bh=24+rnd()*20;g.fillStyle=pick(['#0a0e18','#0d1220','#100f18']);g.fillRect(X(x),Y(bh),bw*kx,bh*ky);for(let y=9;y<bh-2;y+=3)for(let u=1;u<bw-1;u+=1.8)if(rnd()<.42){g.fillStyle=pick(['#ffb761','#ffd9a0','#ff9a3d','#7fd8dc','#5a6b86']);g.globalAlpha=.4+rnd()*.6;g.fillRect(X(x+u),Y(y+1.7),1*kx,1.7*ky)}g.globalAlpha=1}
 const glow=(x,y,rx,ry,c,a)=>{g.save();g.translate(X(x),Y(y));g.scale(rx*kx,ry*ky);const r=g.createRadialGradient(0,0,0,0,0,1);r.addColorStop(0,c);r.addColorStop(.25,c+'b0');r.addColorStop(1,c+'00');g.globalAlpha=a;g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore()};
 g.globalCompositeOperation='lighter';LAMPS.concat([-14,90]).forEach(x=>{glow(x,9,5,30,SOD,.85);glow(x,9,1.4,34,'#ffd9a0',.9)});for(let x=-32;x<108;x+=9)glow(x+rnd()*4,30+rnd()*6,3+rnd()*3,16,pick([SOD,'#ff8a3c',TEAL,'#ffd9a0']),.42);glow(50,8,6,26,TEAL,.95);glow(50,8,1.8,30,'#b8fff6',.6);glow(24,14,3,18,'#ff4f6e',.6);glow(-3,12,3.4,24,TEAL,.6);glow(76,15,3,20,'#ff4f6e',.5);g.globalCompositeOperation='source-over';g.globalAlpha=1}
const GU={uTime:{value:0},uNeon:{value:1}};
function ground(){
 const det=cvs(256,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);let r=9;const rn=()=>(r=r*16807%2147483647)/2147483647;for(let i=0;i<7000;i++){const v=rn(),x=rn()*w,y=rn()*h,s=.8+rn()*2.2;g.fillStyle=v<.5?`rgba(0,0,0,${.1+v*.4})`:`rgba(255,255,255,${(v-.4)*.5})`;for(const[ox,oy]of[[0,0],[-w,0],[0,-h]])g.fillRect(x+ox,y+oy,s,s)}},1);det.colorSpace='';
 const fw=FX1-FX0;wetTex=cvs(1024,Math.round(1024*FZ*2/fw),paintWet);wetTex.colorSpace='';const env=cvs(1024,512,paintEnv);env.anisotropy=1;
 const mat=(m,out)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,GU,{uDet:{value:det},uWet:{value:wetTex},uEnv:{value:env}});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGr;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGr=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vGr;uniform sampler2D uDet,uWet,uEnv;uniform float uTime,uNeon;float wet;
float pool(vec2 c,vec2 r){vec2 q=(vGr.xz-c)*r;return exp(-dot(q,q));}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
float gd=texture2D(uDet,vGr.xz*.23).r*.62+texture2D(uDet,vGr.zx*.061).r*.38;
${out?'wet=smoothstep(.505,.53,texture2D(uDet,vGr.xz*.009).r*.6+texture2D(uDet,vGr.zx*.021+.3).r*.4);':`wet=texture2D(uWet,vec2((vGr.x-(${FX0.toFixed(1)}))/${fw.toFixed(1)},.5-vGr.z/${(FZ*2).toFixed(1)})).r;wet=smoothstep(.2,.55,wet+(gd-.5)*.25);`}
diffuseColor.rgb*=.5+gd;
float key=0.;for(int i=0;i<3;i++)key+=pool(vec2(7.+float(i)*28.,-1.),vec2(.043,.058));
float sod=0.;for(int i=0;i<3;i++)sod+=pool(vec2(10.+float(i)*28.,-16.5),vec2(.1,.13));
float teal=pool(vec2(50.,-17.),vec2(.11,.13))*uNeon+.6*pool(vec2(-7.,-17.),vec2(.12,.15));
vec3 li=vec3(.44,.53,.66)+vec3(.72,.62,.5)*min(1.1,key)+vec3(1.25,.62,.2)*sod+vec3(.1,1.,.95)*teal;
diffuseColor.rgb*=li*(1.-.55*smoothstep(16.,30.,abs(vGr.z)))*mix(1.,.42,wet);`)
  .replace('#include <opaque_fragment>',`vec3 vv=normalize(vGr-cameraPosition);vec2 rp=vec2(sin(vGr.x*5.+uTime*1.3+vGr.z*3.),cos(vGr.z*6.-uTime*1.1))*.006*wet+(vec2(texture2D(uDet,vGr.xz*.37).r,texture2D(uDet,vGr.zx*.41).r)-.5)*mix(.5,.02,wet);
vec3 rr=reflect(vv,normalize(vec3(rp.x,1.,rp.y)));float fz=smoothstep(-.02,-.2,rr.z),tt=(vGr.z+21.5)/max(-rr.z,.05);
vec2 eu=vec2((vGr.x+rr.x*tt-(${EX0.toFixed(1)}))/${(EX1-EX0).toFixed(1)},min(.98,rr.y*tt/${EH.toFixed(1)}));vec3 en=texture2D(uEnv,eu,mix(2.2,.3,wet)).rgb;
float fr=.25+.75*pow(1.-clamp(-vv.y,0.,1.),2.);outgoingLight+=en*fz*(wet*(.4+.6*fr)+(1.-wet)*.3*fr*(.35+gd*1.1));
#include <opaque_fragment>`)};return m};
 const big=Math.min(4096,ren.capabilities.maxTextureSize);fieldTex=cvs(big,Math.round(big*FZ*2/fw),()=>{});
 const f=new T3.Mesh(new T3.PlaneGeometry(fw,FZ*2),mat(new T3.MeshLambertMaterial({map:fieldTex})));f.rotation.x=-PI/2;f.position.set((FX0+FX1)/2,0,0);f.receiveShadow=true;scn.add(f);
 const dc=mk(2048,Math.round(2048*FZ*2/fw));wearTex=new T3.CanvasTexture(dc);wearTex.colorSpace=T3.SRGBColorSpace;const w=new T3.Mesh(new T3.PlaneGeometry(fw,FZ*2),new T3.MeshLambertMaterial({map:wearTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));w.rotation.x=-PI/2;w.position.set((FX0+FX1)/2,.008,0);w.receiveShadow=true;scn.add(w);
 const o=new T3.Mesh(new T3.PlaneGeometry(200,90),mat(new T3.MeshLambertMaterial({color:'#2c313b'}),1));o.rotation.x=-PI/2;o.position.set(35,-.05,0);o.receiveShadow=true;scn.add(o)}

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
 box('#6b6f78',35,.06,-20.6,106,.18,1.9);box('#9aa0a8',35,.07,-19.62,106,.2,.16);
 // cars: hood, cabin, glass, wheels, lights
 const low=prism([[-2.3,.28],[2.3,.28],[2.36,.62],[2.2,.86],[.95,1],[-1.5,1.02],[-2.28,.94],[-2.36,.6]],1.86),cab=prism([[-1.55,1],[1.02,.98],[.42,1.5,.86],[-1.02,1.53,.86]],1.7),van=prism([[-2.4,.3],[2.4,.3],[2.45,.9],[1.85,1.2],[1.35,2.05,.93],[-2.35,2.1,.93]],1.95);
 const car=(x,z,c,d,v)=>{const s=d||1,ry=s<0?PI:0;if(v){put(van,c,x,0,z,1,1,1,ry);box('#16202a',x+s*1.62,1.62,z,.5,.6,1.72,0,0,s*.52);for(const w of[-1,1])box('#16202a',x+s*.75,1.58,z+w*.93,.95,.5,.06)}
  else{put(low,c,x,0,z,1,1,1,ry);put(cab,'#121a22',x,0,z,1,1,1,ry);box(c,x-s*.3,1.53,z,1.45,.07,1.42);for(const w of[-1,1])box(c,x-s*.25,1.24,z+w*.8,.09,.52,.06)}
  for(const a of[-1.42,1.45])for(const w of[-1,1]){cyl('#0c0d10',x+s*a,.36,z+w*.86,.36,.24,PI/2);cyl('#b9bec6',x+s*a,.36,z+w*.99,.19,.03,PI/2)}
  for(const w of[-.6,.6]){box('#ffe7b8',x+s*(v?2.45:2.34),.68,z+w,.07,.16,.34);box('#ff3b30',x-s*(v?2.4:2.34),.72,z+w,.07,.16,.34)}box('#c8ccd2',x+s*2.36,.42,z,.1,.12,1.8);box('#c8ccd2',x-s*2.36,.42,z,.1,.12,1.8)};
 car(-6,-18.55,'#c9431f',1);car(3.2,-18.5,'#ddd6c4',-1,1);car(20.4,-18.55,'#1f8f8c',1);car(31,-18.5,'#e2a21c',-1);car(57,-18.55,'#8e2433',1);car(72,-18.5,'#31507e',-1,1);car(81,-18.55,'#c9431f',-1);
 // sideline: crates, tyres, coolers, a bench, bags, the boombox
 const crate=(x,z,c,ry,y)=>{y=y||0;box(c,x,y+.3,z,.86,.12,.86,ry);for(const[h]of[[.06],[.54]])box(c,x,y+h,z,.94,.12,.94,ry);for(const a of[0,1,2,3]){const t=(ry||0)+a*PI/2+PI/4;box(c,x+Math.cos(t)*.6,y+.3,z-Math.sin(t)*.6,.12,.56,.12,ry)}box('#14161b',x,y+.3,z,.8,.42,.8,ry)};
 crate(8,-15.5,'#c9431f',.2);crate(8.95,-15.7,'#2b6fb0',-.1);crate(8.45,-15.6,'#e2a21c',.5,.6);crate(29,-15.6,'#2b6fb0',.3);crate(44.2,-15.6,'#c9431f',.1);crate(45.2,-15.5,'#c9431f',-.2);crate(63.4,-15.6,'#1f8f8c',.4);crate(76,-15.4,'#e2a21c',.2);
 const boom=(x,y,z,ry)=>{const c=Math.cos(ry),s=Math.sin(ry),at=(a,b,d)=>[x+a*c+d*s,y+b,z-a*s+d*c];box('#2a2e37',...at(0,.36,0),1.55,.7,.42,ry);box('#d8cfba',...at(0,.8,0),1.1,.08,.1,ry);for(const a of[-.5,.5]){box('#d8cfba',...at(a,.74,0),.08,.16,.1,ry);const p=at(a,.33,.2);put(CY,'#c8ccd2',...p,.27,.08,.27,ry,PI/2);const q=at(a,.33,.235);put(CY,'#111318',...q,.2,.06,.2,ry,PI/2)}box('#ff8a3c',...at(0,.52,.21),.4,.18,.04,ry);box('#111318',...at(0,.24,.21),.4,.22,.04,ry)};
 boom(29,.62,-15.55,.15);boom(63.4,.62,-15.55,-.2);
 const tyre=(x,y,z,ry,rx)=>put(TY,'#1c1f26',x,y,z,1,1,1,ry,rx);for(const[x,z,n]of[[1.5,-15.6,3],[33.2,-15.7,2],[48.2,-15.7,4],[70,-15.6,3],[-9,-15.4,2],[84.5,-10,3],[-14.8,9,4],[-14.6,-8,2]])for(let i=0;i<n;i++)tyre(x+Math.sin(i*4)*.06,.14+i*.27,z,i);tyre(2.6,.42,-15.9,.4,1.35);
 for(const x of[14.2,56]){box('#a77442',x,.5,-15.6,4.2,.1,.5);for(const s of[-1.7,1.7])box('#6f7682',x+s,.24,-15.6,.14,.48,.42)}
 [[11.2,'#c9431f'],[21.8,'#1f8f8c'],[41,'#31507e'],[59.5,'#5b2a63'],[66,'#2a2e37']].forEach(([x,c],i)=>{put(SPH,c,x,.24,-15.3,.55,.26,.28,(i*1.3)%1)});
 box('#c9431f',24.4,.32,-15.4,1.05,.6,.62,.1);box('#ece5d3',24.4,.67,-15.4,1.12,.12,.68,.1);
 for(let i=0;i<9;i++)cyl(i%2?'#5cc3d9':'#ff8a3c',10.6+i*6.3,.14,-14.95-(i%3)*.2,.06,.28);
 // bins, a hydrant, a leaning bike rack of pallets
 for(const x of[-12,28.4,45,61]){cyl('#4d5563',x,.55,-20.6,.42,1.05);cyl('#7a8291',x,1.1,-20.6,.46,.1)}cyl('#d6382a',37.4,.42,-20.1,.19,.72);put(SPH,'#d6382a',37.4,.8,-20.1,.22,.18,.22);box('#d6382a',37.4,.52,-20.1,.62,.16,.16);
 for(let j=0;j<2;j++)for(let i=0;i<5;i++)box('#a77442',59+j*1.7,.2+i*.36,-21.15+j*.05+ -i*.02,1.5,.2,.09,0,-.08);
 // fence: posts and rails, lower at the near side so it never gets between you and the play
 for(let x=-16.5;x<=87;x+=4.6)cyl('#8d96a3',x,1.6,ZF,.06,3.2);for(const y of[3.18,1.6,.1])cyl('#8d96a3',35,y,ZF,.045,104,0,PI/2);
 // painted road barriers on the near side, low
 for(let i=0;i<13;i++){const x=-12+i*8;box('#8f949c',x,.12,17.2,4.4,.26,.7);box('#b9bdc4',x,.46,17.2,4.2,.5,.3);for(let s=0;s<4;s++)box(s%2?'#c9431f':'#ece5d3',x-1.5+s,.5,17.03,.9,.22,.02)}
 // lamp posts lean out over the lot
 LAMPS.forEach(x=>{cyl('#3c434f',x,3.6,-17.05,.13,7.2);box('#3c434f',x,.3,-17.05,.5,.6,.5);box('#3c434f',x,7.15,-16.3,.13,.13,1.7);box('#2a2f38',x,7.05,-15.45,.5,.18,.95)});
 // fire escape
 const ir='#2b303a';for(const[y,s]of[[3.9,1],[6.9,-1]]){box(ir,28.2,y,-20.95,5,.1,1.1);for(const h of[.45,.95])box(ir,28.2,y+h,-20.42,5,.05,.05);for(let i=0;i<=10;i++)box(ir,25.7+i*.5,y+.5,-20.42,.05,1,.05);for(let i=0;i<9;i++)box(ir,28.2+s*(-1.6+i*.4),y-2.8+i*.32,-20.8,.42,.05,.55)}for(let i=0;i<9;i++)box(ir,30.2,1.3+i*.3,-20.45,.55,.05,.05);
 box('#3c434f',35,WH+.1,ZW,106,.35,.6);
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(GP,3));g.setAttribute('normal',new T3.Float32BufferAttribute(GN,3));g.setAttribute('color',new T3.Float32BufferAttribute(GC,3));GP.length=GN.length=GC.length=0;
 const m=new T3.Mesh(g,new T3.MeshLambertMaterial({vertexColors:true}));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scn.add(m);
 // cones: lime, so the goal lines read from anywhere
 const cg=new T3.LatheGeometry([[.27,0],[.27,.05],[.17,.06],[.03,.55],[0,.55]].map(q=>new T3.Vector2(q[0],q[1])),10),cs=[];for(let x=0;x<=70;x+=10)for(const z of[-13.3,13.3])cs.push([x,z]);[[-10,-12.9],[-10,12.9],[80,-12.9],[80,12.9]].forEach(c=>cs.push(c));const cm=new T3.InstancedMesh(cg,new T3.MeshLambertMaterial(),cs.length);cs.forEach((c,i)=>{m4.makeTranslation(c[0],0,c[1]);cm.setMatrixAt(i,m4);cm.setColorAt(i,tc.set(c[0]%70?'#ff6a1f':LIME))});cm.castShadow=true;cm.frustumCulled=false;scn.add(cm)}

// ===== glow: bulbs, lamp heads, neon, steam =====
let neonM,stM;const ST=[];
function glows(){const soft=cvs(64,64,(g,w)=>{const q=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,'#fff');q.addColorStop(.18,'#aaa');q.addColorStop(.5,'#333');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,w,w)});
 const add=o=>new T3.MeshBasicMaterial(Object.assign({blending:T3.AdditiveBlending,transparent:true,depthWrite:false},o)),B=[],o=new T3.Object3D();
 for(let x=-16.5,s=0;x<84;x+=9.2,s++)for(let i=0;i<8;i++){const t=i/8;B.push([x+t*9.2,4-Math.sin(t*PI)*.75,ZF,.09,['#ffd58a','#ffd58a','#ff9d47','#7ff0dd'][(i+s)%4],1])}
 LAMPS.forEach(x=>B.push([x,6.9,-15.4,.32,'#fff0d0',5.5]));
 const bm=new T3.InstancedMesh(new T3.SphereGeometry(1,8,6),new T3.MeshBasicMaterial(),B.length),gm=new T3.InstancedMesh(new T3.PlaneGeometry(1,1),add({map:soft,opacity:.55}),B.length);
 B.forEach((b,i)=>{o.position.set(b[0],b[1],b[2]);o.rotation.set(0,0,0);o.scale.setScalar(b[3]);o.updateMatrix();bm.setMatrixAt(i,o.matrix);bm.setColorAt(i,tc.set(b[4]));o.rotation.set(-.55,0,0);o.scale.setScalar(b[5]*1.05);o.updateMatrix();gm.setMatrixAt(i,o.matrix);gm.setColorAt(i,tc.set(b[5]>2?SOD:b[4]))});for(const m of[bm,gm]){m.frustumCulled=false;scn.add(m)}gm.renderOrder=6;
 // neon over the corner store and an arrow pointing at the lot
 const nt=cvs(512,192,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';const st=(c,f)=>{for(const[lw,a]of[[26,.12],[15,.25],[7,.9]]){g.lineWidth=lw;g.globalAlpha=a;g.strokeStyle=c;f()}g.lineWidth=2.5;g.globalAlpha=1;g.strokeStyle='#fff';f()};g.font='italic 800 108px '+FONT;st(TEAL,()=>g.strokeText('OPEN LATE',w/2,h*.42));st('#ff5a3c',()=>{g.beginPath();g.moveTo(90,h*.84);g.lineTo(410,h*.84);g.moveTo(380,h*.76);g.lineTo(412,h*.84);g.lineTo(380,h*.92);g.stroke()})});
 neonM=new T3.Mesh(new T3.PlaneGeometry(8.4,3.15),add({map:nt}));neonM.position.set(50.4,4.85,ZW+.25);neonM.renderOrder=5;scn.add(neonM);const bd=new T3.Mesh(new T3.PlaneGeometry(8.6,2.6),new T3.MeshBasicMaterial({color:'#0b1216'}));bd.position.set(50.4,4.85,ZW+.12);scn.add(bd);
 stM=new T3.InstancedMesh(new T3.PlaneGeometry(1,1),add({map:cvs(64,64,(g,w)=>{const q=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,'#777');q.addColorStop(.6,'#2a2a2a');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,w,w)})}),18);stM.frustumCulled=false;stM.renderOrder=6;stM.setColorAt(0,tc.set('#000'));for(let i=0;i<18;i++)ST.push({x:i<11?35:-1,z:i<11?-14.9:-20.2,t:(i%11)/11+i*.013,s:i*2.4});scn.add(stM)}
function steam(dt,cam){const q=cam.quaternion;ST.forEach((p,i)=>{p.t+=dt*.3;if(p.t>1)p.t-=1;const t=p.t,s=.7+t*2.6;m4.compose(pv.set(p.x+Math.sin(p.s+t*4)*.25+t*t*1.5,.15+t*3.2,p.z-t*.5),q,nm.set(s,s,s));stM.setMatrixAt(i,m4);const a=Math.sin(PI*Math.pow(t,.6))*.3;stM.setColorAt(i,tc.setRGB(a,a*.86,a*.72))});stM.instanceMatrix.needsUpdate=true;stM.instanceColor.needsUpdate=true}

let walls=[];
function street(){seed=5;
 const f=(tex,len,x,z,ry)=>{const m=new T3.Mesh(new T3.PlaneGeometry(len,WH),new T3.MeshBasicMaterial({map:tex}));m.position.set(x,WH/2,z);m.rotation.y=ry;scn.add(m);return m};
 const one=new T3.CanvasTexture(mk(4,4));walls=[f(one,BL,35,ZW,0),f(one,46,XL,1.5,PI/2),f(one,46,XR,1.5,-PI/2)];
 const link=cvs(64,64,(g,w)=>{g.clearRect(0,0,w,w);g.strokeStyle='#aab6c4';g.lineWidth=4;g.beginPath();g.moveTo(0,0);g.lineTo(w,w);g.moveTo(w,0);g.lineTo(0,w);g.stroke()},1);link.repeat.set(104/.5,3.2/.5);const l=new T3.Mesh(new T3.PlaneGeometry(104,3.2),new T3.MeshBasicMaterial({map:link,transparent:true,opacity:.34,side:T3.DoubleSide,depthWrite:false}));l.position.set(35,1.6,ZF);l.renderOrder=3;scn.add(l)}
function paintWalls(){seed=5;const L=LAMPS.map(x=>[x-BX0,5.5,12,'#ffb869',1.0]);L.push([50-BX0,4,8,TEAL,.8],[-9-BX0,4.5,12,'#e8b070',.9],[-3-BX0,3,8,'#6fdcd0',.5],[24-BX0,4,8,'#e8b070',.5],[82-BX0,4,10,'#e8b070',.7]);
 [[BL,back,L],[46,endL,[[10,4,13,'#ffb869',1],[30,5,12,'#ffb869',.8],[42,4,9,TEAL,.5]]],[46,endR,[[12,5,13,'#ffb869',.9],[36,4,12,'#7fe6da',.8]]]].forEach(([n,a,l],i)=>{walls[i].material.map=wall(n,a,l);walls[i].material.needsUpdate=true})}

// ===== marks feet leave: wet prints and rubber, there all game =====
const SC=[],scuff=(x,z,a,l,w,o)=>{if(SC.length<400)SC.push([x,z,a,l,w,o])};
function stampWear(clear){const c=wearTex.image,g=c.getContext('2d'),k=c.width/(FX1-FX0);if(clear)g.clearRect(0,0,c.width,c.height);if(!SC.length&&!clear)return;
 g.lineCap='round';SC.forEach(([x,z,a,l,w,o])=>{g.save();g.translate((x-FX0)*k,(z+FZ)*k);g.rotate(a);g.globalAlpha=Math.min(.8,o*1.3);g.strokeStyle='#0b0d11';g.lineWidth=w*k;g.beginPath();g.moveTo(-l*k/2,0);g.quadraticCurveTo(0,l*k*.12,l*k/2,0);g.stroke();g.restore()});SC.length=0;wearTex.needsUpdate=true}

// ===== lights: a warm key from the near side so faces read, a cool fill from the street =====
const SUN=new V3(-.58,1,.42).normalize();let sun,fill;
function lights(){sun=new T3.DirectionalLight('#ffe2b8',3.3);sun.castShadow=true;fill=new T3.HemisphereLight('#8fb9d6','#3a3540',1.5);sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{near:20,far:100});sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;sun.shadow.radius=1.6;scn.add(sun,sun.target,fill);scn.background=new T3.Color('#070a12')}
let buzz=0;
window.WORLD={FX0,FX1,FZ,TOWERS,SUN,cvs,scuff,stampWear,wetAt,get sun(){return sun},get fill(){return fill}, // wetAt(x,z): is there a puddle here
 init(r,s){ren=r;scn=s;lights();ground();street();props();glows()},
 paint(){paintField();paintWalls()},
 // i: {phase, ballPos, td (someone just scored), cam}
 update(dt,time,i){fill.intensity=i.phase==='title'?2:1.5;GU.uTime.value=time;buzz-=dt;if(buzz<-3-Math.random()*5)buzz=.22;const n=buzz>0?(Math.sin(buzz*110)>0?.35:1):i.td?.75+.35*Math.sin(time*16):1;GU.uNeon.value=n;neonM.material.opacity=Math.min(1,n);steam(dt,i.cam)}};
})();
