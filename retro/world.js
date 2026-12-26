// The place: a 16-bit city lot downtown at night. Painted asphalt, a chain-link fence, brick blocks, neon and streetlamps. field.js calls
// WORLD.init once, WORLD.paint when the fonts are in, and WORLD.update every frame. World units are yards: x = downfield, z = across, y = up.
(function(){
const T3=THREE,{Vector3:V3}=T3,PI=Math.PI;let ren,scn;const tc=new T3.Color(),o3=new T3.Object3D();
const FX0=-13,FX1=83,FZ=15.5,TOWERS=[[4,-19],[66,-19],[4,27],[66,27]],SUN=new V3(-.46,1,-.5).normalize();
const PAPER='#f4f6ff',NIGHT='#0b1030',GOLD='#ffc928',BLUE='#1f47d8',RED='#d9202c';
let fieldTex,wearTex,sun,fill,ads,crowdU,flashM,markM,markMat,fans=[],backG,qbG=null,skyM=null,boardTex,kit={};
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)];
function cvs(w,h,f,rep){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());if(rep)t.wrapS=t.wrapT=T3.RepeatWrapping;return t}
const hard=t=>{t.magFilter=T3.NearestFilter;return t};

// ===== a 5 by 7 letter set, so every sign in the place is made of real blocks =====
const F={A:'01110100011000111111100011000110001',B:'11110100011000111110100011000111110',C:'01111100001000010000100001000001111',D:'11110100011000110001100011000111110',E:'11111100001000011110100001000011111',F:'11111100001000011110100001000010000',G:'01111100001000010011100011000101111',H:'10001100011000111111100011000110001',I:'11111001000010000100001000010011111',J:'00111000010000100001000011000101110',K:'10001100101010011000101001001010001',L:'10000100001000010000100001000011111',M:'10001110111010110101100011000110001',N:'10001110011010110011100011000110001',O:'01110100011000110001100011000101110',P:'11110100011000111110100001000010000',Q:'01110100011000110001101011001001101',R:'11110100011000111110101001001010001',S:'01111100001000001110000010000111110',T:'11111001000010000100001000010000100',U:'10001100011000110001100011000101110',V:'10001100011000110001100010101000100',W:'10001100011000110101101011101110001',X:'10001100010101000100010101000110001',Y:'10001100010101000100001000010000100',Z:'11111000010001000100010001000011111',
 0:'01110100011000110001100011000101110',1:'00100011000010000100001000010001110',2:'01110100010000100110010001000011111',3:'11110000010000101110000010000111110',4:'10010100101001011111000100001000010',5:'11111100001111000001000011000101110',6:'01110100001000011110100011000101110',7:'11111000010001000100010000100001000',8:'01110100011000101110100011000101110',9:'01110100011000101111000010000101110','!':'00100001000010000100001000000000100',"'":'00100001000000000000000000000000000','-':'00000000000000011111000000000000000',' ':''};
const textW=(s,p)=>(s.length*6-1)*p;
// p = size of one block. Drawn from its top left corner
function text(g,s,x,y,p,col){g.fillStyle=col;[...s].forEach((c,i)=>{const b=F[c]||'';for(let k=0;k<b.length;k++)if(b[k]==='1')g.fillRect(x+(i*6+k%5)*p,y+(k/5|0)*p,p*1.02,p*1.02)})}
function block(g,s,x,y,p,col,edge,drop){if(drop)for(const a of[.35,.7])text(g,s,x+p*a,y+p*a,p,drop);if(edge)for(const[a,b]of[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[-1,1],[1,-1]])text(g,s,x+a*p*.34,y+b*p*.34,p,edge);text(g,s,x,y,p,col)}

// ===== the lot =====
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
// light that falls on the ground: [x, z, half width, half depth, colour, strength]. Streetlamps are amber, the rest comes off the signs
const POOLS=[[5,-13,11,7,'255,140,30',1],[27,-13,11,7,'255,140,30',1],[49,-13,11,7,'255,140,30',1],[71,-13,11,7,'255,140,30',1],[16,-14,8,6,'255,60,190',.95],[38,-14,8,6,'40,220,255',.95],[60,-14,8,6,'255,60,190',.95],
 [18,9,13,7,'255,150,50',.7],[35,2,12,8,'120,120,255',.5],[54,9,13,7,'255,150,50',.7]];
function paintField(){const c=fieldTex.image,g=c.getContext('2d'),k=c.width/(FX1-FX0),X=x=>(x-FX0)*k,Z=z=>(z+FZ)*k,A=1/8;seed=7; // A: one art pixel, in yards
 const R=(x,z,w,h,col)=>{g.fillStyle=col;g.fillRect(Math.round(X(x)),Math.round(Z(z)),Math.ceil(w*k),Math.ceil(h*k))},sn=v=>Math.round(v/A)*A;
 const G1='#454965',G2='#494d6a';R(FX0,-FZ,FX1-FX0,FZ*2,'#3c4059');
 for(let x=-10;x<80;x+=5)R(x,-13,5,26,(x/5+20)%2?G1:G2);
 // a light, even grain
 for(let i=0;i<2600;i++){const x=sn(-13+rnd()*96),z=sn(rnd()*31-15.5),d=rnd()<.55;R(x,z,A*(1+(rnd()*2|0)),A,d?'rgba(24,26,48,.2)':'rgba(170,176,210,.09)')}
 // end zones: one flat colour, a darker edge, big letters
 const ez=(x,col,dark,word,rot)=>{R(x,-12.5,10,25,col);
  R(x,-12.5,10,.5,dark);R(x,12,10,.5,dark);g.save();g.translate(X(x+5),Z(0));g.rotate(rot);const p=.92*k;block(g,word,-textW(word,p)/2,-3.5*p,p,'#d5d8e6',null,dark);g.restore();};
 ez(-10,'#2f3c6c','#263056','HOME',-PI/2);ez(70,'#74505f','#5c4054','AWAY',PI/2);
 // midfield badge: a plain disc and the year
 const oct=(r,col)=>{g.fillStyle=col;for(let z=-r;z<r;z+=.25){const w=Math.round(Math.sqrt(Math.max(0,r*r-(z+.125)**2))*4)/4;g.fillRect(X(35-w),Z(z),w*2*k,.25*k+1)}};
 oct(4.25,'#8d92b4');oct(3.95,'#383c5c');
 {const p=.52*k;block(g,"94",X(35)-textW("94",p)/2,Z(0)-3.5*p,p,'#d9b95a',null,'#262a46')}
 // lines: bold, and never fainter than the asphalt
 const W='#dcdfec';R(-10.6,-13.1,91.2,.6,W);R(-10.6,12.5,91.2,.6,W);R(-10.6,-13.1,.6,26.2,W);R(80,-13.1,.6,26.2,W);
 for(let x=0;x<=70;x+=5){const gl=x===0||x===70,w=gl?.5:x%10?.18:.25;if(x===35){R(x-w/2,-12.5,w,8.25,W);R(x-w/2,4.25,w,8.25,W)}else R(x-w/2,-12.5,w,25,W)}
 for(let x=1;x<70;x++)if(x%5)for(const z of[-12.4,-4.4,3.7,11.7])if(!(Math.abs(x-35)<4.5&&Math.abs(z)<5))R(x-.07,z,.14,.7,'rgba(220,223,236,.6)');
 const p=.44*k;for(let x=10;x<70;x+=10){const n=String(x<=35?x:70-x);for(const z of[-8.7,8.7])for(let i=0;i<2;i++){const px=X(x)+(i?.42*k:-.42*k-5*p);block(g,n[i],px,Z(z)-3.5*p,p,W,null,'rgba(26,28,50,.55)')}
  // the little arrow that points at the nearer goal line
  if(x!==35)for(const z of[-8.7,8.7])for(let i=0;i<4;i++){const d=x<35?-1:1;R(x+d*(3+i*.22)-.11,z-.44+i*.11,.23,.88-i*.22,W)}}
 // bench box
 for(const x of[10,44])for(let i=0;i<32;i++)R(x+i*.5,-14.1,.25,.2,GOLD);
 // the light on top, faint, in four dithered steps
 g.globalCompositeOperation='lighter';const S=.25;POOLS.forEach(([px,pz,rx,rz,col,a])=>{for(let i=Math.floor(-rx/S);i<rx/S;i++)for(let j=Math.floor(-rz/S);j<rz/S;j++){const x=Math.round(px/S)*S+i*S,z=Math.round(pz/S)*S+j*S;if(x<FX0||x>=FX1||z<-FZ||z>=FZ)continue;
  const d=Math.hypot(i*S/rx,j*S/rz);if(d>=1)continue;const b=(BAY[(Math.round(x/S)&3)+(Math.round(z/S)&3)*4]+.5)/16,l=Math.floor((1-d)*3.4+b);if(l>0)R(x,z,S,S,`rgba(${col},${(l*.045*a).toFixed(3)})`)}});
 g.globalCompositeOperation='source-over';fieldTex.needsUpdate=true}
function lot(){
 const big=Math.min(4096,ren.capabilities.maxTextureSize),fw=FX1-FX0;fieldTex=cvs(big,Math.round(big*FZ*2/fw),()=>{});
 const f=new T3.Mesh(new T3.PlaneGeometry(fw,FZ*2),new T3.MeshLambertMaterial({map:fieldTex}));f.rotation.x=-PI/2;f.position.set((FX0+FX1)/2,0,0);f.receiveShadow=true;scn.add(f);
 const dc=document.createElement('canvas');dc.width=1536;dc.height=Math.round(1536*FZ*2/fw);wearTex=new T3.CanvasTexture(dc);wearTex.colorSpace=T3.SRGBColorSpace;
 const w=new T3.Mesh(new T3.PlaneGeometry(fw,FZ*2),new T3.MeshLambertMaterial({map:wearTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));w.rotation.x=-PI/2;w.position.set((FX0+FX1)/2,.008,0);w.receiveShadow=true;scn.add(w);
 // the sidewalk round the lot: big slabs with a lit edge
 const sw=cvs(64,64,g=>{for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=(x+y)%2?'#4a4c76':'#525582';g.fillRect(x*16,y*16,16,16);g.fillStyle='#2c2e54';g.fillRect(x*16,y*16+15,16,1);g.fillRect(x*16+15,y*16,1,16);g.fillStyle='#646896';g.fillRect(x*16,y*16,15,1)}for(let i=0;i<60;i++){g.fillStyle=i%2?'#3c3e66':'#6a6e9c';g.fillRect(rnd()*64|0,rnd()*64|0,1,1)}},1);sw.repeat.set(75/4,45/4);
 const a=new T3.Mesh(new T3.PlaneGeometry(150,90),new T3.MeshLambertMaterial({map:sw}));a.rotation.x=-PI/2;a.position.set(35,-.05,0);a.receiveShadow=true;scn.add(a)}

// ===== marks that feet leave; they stay all game =====
const SC=[],scuff=(x,z,a,l,w,o)=>{if(SC.length<400)SC.push([x,z,a,l,w,o])};
function stampWear(clear){const c=wearTex.image,g=c.getContext('2d'),k=c.width/(FX1-FX0),A=k/8;if(clear)g.clearRect(0,0,c.width,c.height);if(!SC.length&&!clear)return;
 SC.forEach(([x,z,a,l,w,o])=>{const n=Math.max(1,Math.round(l*8));for(let i=0;i<n;i++){const px=Math.round(((x-FX0)*k+Math.cos(a)*(i-n/2)*A)/A)*A,pz=Math.round(((z+FZ)*k+Math.sin(a)*(i-n/2)*A)/A)*A;g.globalAlpha=Math.min(.75,o*1.4);g.fillStyle=i%3?'#1e2042':'#2c2e56';g.fillRect(px,pz,A,A);if(w>.12&&i%2)g.fillRect(px,pz+A,A,A)}});g.globalAlpha=1;SC.length=0;wearTex.needsUpdate=true}

// ===== the block =====
const ZF=-16.5,XA=-15.8,XB=85.8,ZW=-22,XWA=-19.5,XWB=89.5; // the fence, then the front of the buildings
const SHIRT=[['#2b5cff','#f4f6ff','#1a36b0','#7fa4ff'],['#ff2f3c','#1c1a2a','#ffd8d0','#b3121f']],MIX=['#ffc928','#3ad07a','#ff8a2a','#b05cf0','#3cc8e8','#e8e4f0'],SKIN=['#f6c79a','#d99866','#a8683c','#74452a','#ffd9b4'],HAIR=['#1c1424','#4a2a1c','#8a5424','#e0a83c','#c8c4d4','#c43a2a'];
// three little people, each standing, clapping and with both arms up. R marks shirt, G marks skin, B marks hair or hat
function people(){const S=16,t=cvs(S*3,S*4.5,g=>{g.clearRect(0,0,S*3,S*4.5);const px=(c,r,x,y,w,h,k)=>{g.fillStyle=k==='s'?'#f00':k==='S'?'#800000':k==='k'?'#0f0':k==='K'?'#008000':k==='h'?'#00f':k==='p'?'#000080':'#101018';g.fillRect(c*S+x,r*S*1.5+y,w,h)};
  for(let v=0;v<3;v++)for(let p=0;p<3;p++){px(v,p,4,15,3,8,'p');px(v,p,9,15,3,8,'p');px(v,p,4,15,8,3,'p');px(v,p,3,22,4,2,'e');px(v,p,9,22,4,2,'e');px(v,p,4,8,8,8,'s');px(v,p,4,13,8,3,'S');px(v,p,10,8,2,8,'S');px(v,p,5,3,6,5,'k');px(v,p,7,8,2,1,'K');px(v,p,6,5,1,1,'e');px(v,p,9,5,1,1,'e');
   if(v===0)px(v,p,5,2,6,2,'h');if(v===1){px(v,p,4,1,8,3,'h');px(v,p,4,3,1,4,'h');px(v,p,11,3,1,4,'h')}if(v===2){px(v,p,5,1,6,2,'h');px(v,p,3,3,8,1,'h')}
   if(p===0){px(v,p,3,9,2,5,'s');px(v,p,11,9,2,5,'S');px(v,p,5,13,2,1,'k');px(v,p,9,13,2,1,'k')}
   if(p===1){px(v,p,2,9,3,2,'s');px(v,p,11,9,3,2,'S');px(v,p,6,9,4,2,'k')}
   if(p===2){px(v,p,2,4,2,6,'s');px(v,p,12,4,2,6,'S');px(v,p,2,1,2,3,'k');px(v,p,12,1,2,3,'k');px(v,p,7,6,2,1,'e')}}});t.colorSpace='';t.magFilter=t.minFilter=T3.NearestFilter;t.generateMipmaps=false;return t}
function crowd(list){const g=new T3.InstancedBufferGeometry(),q=new T3.PlaneGeometry(1,1);q.translate(0,.5,0);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);g.instanceCount=list.length;
 const n=list.length,P=new Float32Array(n*4),A=new Float32Array(n*3),B=new Float32Array(n*3),D=new Float32Array(n*3),E=new Float32Array(n*4),put=(a,i,c)=>{tc.set(c);a[i*3]=tc.r;a[i*3+1]=tc.g;a[i*3+2]=tc.b};
 list.forEach((f,i)=>{P.set([f.x,f.y,f.z,f.ry],i*4);put(A,i,f.shirt);put(B,i,f.skin);put(D,i,f.hair);E.set([f.v,f.r,f.s,f.lit],i*4)});
 [['iP',P,4],['iS',A,3],['iK',B,3],['iH',D,3],['iE',E,4]].forEach(([k,a,s])=>g.setAttribute(k,new T3.InstancedBufferAttribute(a,s)));
 if(!crowdU)crowdU={qb:{value:0},t:{value:0},ex:{value:.1},td:{value:0},m:{value:people()},hz:{value:tc.set('#2a1a5c').clone()}};
 const m=new T3.Mesh(g,new T3.ShaderMaterial({uniforms:crowdU,vertexShader:`attribute vec4 iP,iE;attribute vec3 iS,iK,iH;uniform float t,ex,td,qb;varying vec2 vU;varying vec3 a,b,c;varying float l;
void main(){float r=iE.y,al=iP.x+iP.z*.8,w=mod(al*.075-t*1.5,9.);w=smoothstep(0.,.6,w)*smoothstep(2.2,.9,w);
 float j=abs(sin(t*(6.+r*2.)+r*20.)),go=max(td*step(.12,r),step(1.-ex*.75,r)),up=max(w*step(iE.w,2.),go*j);
 float pose=up>.42?2.:go>.5||fract(r*7.+floor(t*3.+r*9.)*.37)>.8?1.:0.;
 vU=vec2((iE.x+uv.x)/3.,1.-(pose+1.-uv.y)/3.);a=iS;b=iK;c=iH;l=min(iE.w,1.);
 vec3 p=position*vec3(iE.z,iE.z*1.5,1.);p.y+=up*.55*iE.z*.6+step(.5,fract(t*1.5+r*5.))*.05;float an=iP.w-qb*.95*cos(iP.w),s=sin(an),k=cos(an);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(iP.xyz+vec3(p.x*k,p.y,-p.x*s),1.);}`,
  fragmentShader:`uniform sampler2D m;uniform vec3 hz;varying vec2 vU;varying vec3 a,b,c;varying float l;void main(){vec4 q=texture2D(m,vU);if(q.a<.5)discard;vec3 k=q.r>.1?a*(q.r>.8?1.:.5):q.g>.1?b*(q.g>.8?1.:.55):q.b>.8?c:q.b>.3?vec3(.05,.07,.2):vec3(.01,.01,.03);gl_FragColor=vec4(mix(hz*.5,k,l),1.);
#include <colorspace_fragment>
}`}));m.frustumCulled=false;scn.add(m)}
const SHOPS=[['ZAP COLA','#ff5a44'],['MEGA TACO','#7dff9a'],["GUS'S GUM",'#ff6fd0'],['ARCADE','#3ae8ff'],['PIXEL PIZZA','#ffb45c'],['NITE LITE','#c08aff'],['24-7 DELI','#ffd634'],['SOCK CITY','#3ae8ff'],['MOON MOPS','#ff6fd0'],['BIG AL VANS','#7dff9a'],['VIDEO','#ff5a44'],['TURBO TIRE','#ffb45c']];
// one row of buildings, 8 art pixels to the yard. h is measured up from the pavement
const BRICK=[['#6e2c3c','#54203a','#8c3c44'],['#3a3478','#2a2660','#4e4896'],['#5a2a68','#43204f','#74388a'],['#7a4030','#5c2e30','#985440'],['#2c4a78','#203660','#3c6094']];
function block2(len,sd,shops,signAt,low){const P=8,W=len*P,H=26*P;return hard(cvs(W,H,g=>{seed=sd;g.clearRect(0,0,W,H);const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),H-Math.round(y)-Math.round(h),Math.round(w),Math.round(h))};let x=0,n=0;
 while(x<W){let bw=(11+(rnd()*4|0))*P;if(W-x-bw<8*P)bw=W-x;const bh=(low?7+(rnd()*3|0):12+(rnd()*7|0))*P,[a,d,l]=BRICK[(n+sd)%BRICK.length];
  // water tower or a vent up on the roof
  if(n%2===0){const tx=x+bw*.3,r=26;R(tx+3,bh,2,16,'#1a1838');R(tx+r-5,bh,2,16,'#1a1838');R(tx,bh+16,r,22,'#7a4826');for(let i=0;i<r;i+=5)R(tx+i,bh+16,1,22,'#56301c');R(tx,bh+22,r,1,'#1a1838');R(tx,bh+32,r,1,'#1a1838');for(let i=0;i<5;i++)R(tx+i*2.6,bh+38+i*2,r-i*5.2,2,'#a5673a')}else{R(x+bw*.6,bh,14,10,'#3a3a6a');R(x+bw*.25,bh,2,26,'#565f80');R(x+bw*.25-1,bh+26,4,2,'#ff5a44')}
  R(x,0,bw,bh,a);for(let y=0,r=0;y<bh;y+=4,r++){R(x,y,bw,1,d);for(let i=(r%2)*4;i<bw;i+=8){R(x+i,y,1,4,d);if(rnd()<.12)R(x+i+1,y+1,7,3,l)}}
  R(x+bw-3,0,3,bh,d);R(x,0,2,bh,l);R(x,bh-7,bw,7,d);R(x,bh-2,bw,3,l);for(let i=2;i<bw;i+=6)R(x+i,bh-7,3,3,l);
  // windows: some lit, some with a lamp or someone in them
  const m=Math.floor(bw/20),o=(bw-m*20)/2+4;for(let y=44;y<bh-24;y+=26)for(let i=0;i<m;i++){const wx=x+o+i*20,t=rnd(),c=t<.42?'#ffd070':t<.56?'#ff9a4c':t<.66?'#7fe0ff':t<.72?'#ff8ad0':'#161a40';R(wx-1,y-1,14,19,'#1a1838');R(wx,y,12,17,c);if(t<.72){R(wx,y,12,5,'#fff0b0');if(rnd()<.3){R(wx+4,y,5,7,'#2a1a3c');R(wx+5,y+7,3,3,'#2a1a3c')}}else R(wx+2,y+9,3,5,'#2c3470');R(wx,y+8,12,1,'#1a1838');R(wx+5,y,1,17,'#1a1838');R(wx-2,y-3,16,2,l)}
  // fire escape
  if(n%2){const fx=x+o+18,fw=36;for(let y=42;y<bh-24;y+=26){R(fx,y-1,fw,2,'#0e0f28');R(fx,y+9,fw,1,'#0e0f28');for(let i=0;i<=fw;i+=4)R(fx+i,y,1,9,'#0e0f28');if(y+26<bh-24)for(let i=0;i<24;i++)R(fx+6+i,y+i+1,3,1,'#0e0f28')}}
  // shop front, lit from inside
  const[,sc]=shops[n%shops.length],sw=bw-12;R(x,0,bw,38,'#1a1838');R(x+6,4,sw-18,21,'#ffc860');R(x+6,18,sw-18,7,'#fff0b0');for(let i=0;i<sw-20;i+=9){R(x+8+i,4,6,4+rnd()*8,pick(['#a81c78','#1c3cb4','#a81420','#12948c','#7a4204']))}for(let i=x+6+22;i<x+sw-14;i+=22)R(i,4,2,21,'#1a1838');
  R(x+sw-8,1,12,24,'#ffb45c');R(x+sw-7,2,10,20,'#7a2c20');R(x+sw-5,11,6,9,'#ffe08a');R(x,0,bw,3,'#2c2e54');
  for(let i=0;i<bw-6;i+=6){const c=(i/6)%2?'#e8e4f8':sc;R(x+3+i,24,6,4,c);R(x+3+i,22,3,2,c)}
  signAt(x+bw/2,n);x+=bw;n++}}))}
// signs: lit, half dead, and two for a touchdown
function neon(name,col){return hard(cvs(76,60,g=>{const row=(r,s,c,bg,rim)=>{g.fillStyle='#0a0a1e';g.fillRect(0,r*15,76,15);g.fillStyle=bg;g.fillRect(1,r*15+1,74,13);g.fillStyle=rim;g.fillRect(2,r*15+2,72,1);g.fillRect(2,r*15+12,72,1);g.fillRect(2,r*15+2,1,11);g.fillRect(73,r*15+2,1,11);text(g,s,Math.round((76-textW(s,1))/2),r*15+4,1,c)};row(0,name,'#ffffff','#1c1440',col);text(g,name,Math.round((76-textW(name,1))/2),4,1,col);row(1,name,'#4a4070','#120e2c','#3a3060');row(2,'TOUCHDOWN!','#d9202c','#ffd634','#ffffff');row(3,'TOUCHDOWN!','#ffd634','#d9202c','#ffffff')}))}
function city(){ads=[];const GL=[],sign=(x,y,z,ry,i,sh)=>{const[n,c]=sh[i%sh.length],t=neon(n,c);t.repeat.set(1,.25);const m=new T3.Mesh(new T3.PlaneGeometry(9.5,1.875),new T3.MeshBasicMaterial({map:t}));m.position.set(x,y,z);m.rotation.y=ry;scn.add(m);ads.push({t,r:i%2,f:i%5===3});GL.push([x+Math.sin(ry)*.15,y,z+Math.cos(ry)*.15,ry,14,6,c,.5])};
 const row=(len,sd,sh,cx,cz,ry,low)=>{const at=[],t=block2(len,sd,sh,(px,i)=>at.push([px/8-len/2,i]),low),m=new T3.Mesh(new T3.PlaneGeometry(len,26),new T3.MeshBasicMaterial({map:t,alphaTest:.5,color:'#e4dcf4'}));m.position.set(cx,13,cz);m.rotation.y=ry;scn.add(m);at.forEach(([u,i])=>sign(cx+Math.cos(ry)*u+Math.sin(ry)*.12,4.55,cz-Math.sin(ry)*u+Math.cos(ry)*.12,ry,i,sh))};
 row(120,31,SHOPS,35,ZW,0);row(38,12,SHOPS.slice(5),XWA,-3,PI/2);const n0=scn.children.length;row(38,18,SHOPS.slice(8),XWB,-3,-PI/2);kit.end=scn.children.slice(n0);
 // more neon wired to the fence, low enough for every camera
 [-9,8.5,29,41.5,63,77].forEach((x,i)=>sign(x,1.5,ZF+.12,0,i*5+1,SHOPS));
 // towers downtown and the moon
 const sk=hard(cvs(512,160,(g,w,h)=>{seed=77;g.clearRect(0,0,w,h);const disc=(r,c,dx)=>{g.fillStyle=c;for(let y=-r;y<r;y++){const q=Math.round(Math.sqrt(r*r-(y+.5)**2));g.fillRect(150+dx-q,34+y,q*2,1)}};disc(15,'#fff0c0',0);g.fillStyle='#e0c890';g.fillRect(143,28,5,4);g.fillRect(153,36,6,5);g.fillRect(148,42,3,3);
  for(const[c,lo,hi,e,dens]of[['#2a2468',.4,.86,'#5a4aa0',.25],['#17163e',.24,.62,'#3a3478',.42]])for(let x=-6;x<w;){const bw=16+(rnd()*22|0),bh=h*(lo+rnd()*(hi-lo))|0;g.fillStyle=c;g.fillRect(x,h-bh,bw,bh);if(rnd()<.4)g.fillRect(x+4,h-bh-6,bw-8,6);if(rnd()<.3){g.fillRect(x+(bw>>1),h-bh-18,1,18);g.fillStyle='#ff5a44';g.fillRect(x+(bw>>1),h-bh-19,1,2)}g.fillStyle=e;g.fillRect(x,h-bh,1,bh);for(let y=h-bh+4;y<h;y+=5)for(let i=3;i<bw-3;i+=4)if(rnd()<dens){g.fillStyle=pick(['#ffd070','#ffd070','#ff9a4c','#7fe0ff','#ff8ad0']);g.fillRect(x+i,y,2,2)}x+=bw+(rnd()*4|0)}}));
 const sm=new T3.Mesh(new T3.PlaneGeometry(256,80),new T3.MeshBasicMaterial({map:sk,alphaTest:.5}));sm.position.set(35,32,-70);scn.add(sm);
 kit.sign=sign;kit.row=row;kit.GL=GL;return GL}
function street(GL){seed=31;const B=[],box=(x,y,z,w,h,d,c,ry,cast)=>B.push([x,y,z,w,h,d,c,ry||0,cast]),L=[],HOT=[],hot=(x,y,z,w,h,d,c)=>HOT.push([x,y,z,w,h,d,c]);
 // people up against the fence, in bunches
 const fan=(x,z,ry,home,lit)=>L.push({x,y:0,z,ry,shirt:rnd()<.62?pick(SHIRT[home?0:1]):pick(MIX),skin:pick(SKIN),hair:pick(HAIR),v:Math.floor(rnd()*3),r:rnd(),s:1.75+rnd()*.25,lit});
 for(const[dz,lit]of[[-1.9,.72],[-.75,.95]])for(let u=-17;u<88;u+=1.55)if(Math.sin(u*.42+(dz<-1?.6:0)+1.2)>-.1&&rnd()<.86)fan(u+rnd()*.4,ZF+dz-rnd()*.25,0,u<35,lit);
 for(let u=-15;u<13;u+=1.6)if(rnd()<.62){fan(XA-.8-rnd()*.3,u,PI/2,1,.9);if(rnd()<.8)fan(XB+.8+rnd()*.3,u+.4,-PI/2,0,.9)}
 // chain-link: posts, rails and a see-through mesh
 const net=cvs(32,32,g=>{g.clearRect(0,0,32,32);g.strokeStyle='#c4c9ee';g.lineWidth=3;g.beginPath();for(const o of[-16,0,16,32]){g.moveTo(o,0);g.lineTo(o+32,32);g.moveTo(o+32,0);g.lineTo(o,32)}g.stroke()},1);
 const fence=(len,x,z,ry)=>{const t=net.clone();t.repeat.set(len*1.1,2.7);t.needsUpdate=true;const m=new T3.Mesh(new T3.PlaneGeometry(len,2.4),new T3.MeshBasicMaterial({map:t,transparent:true,opacity:.5,depthWrite:false}));m.position.set(x,1.25,z);m.rotation.y=ry;m.renderOrder=3;scn.add(m);const s=Math.abs(Math.sin(ry))>.5;for(const y of[2.5,.1])box(x,y,z,s?.14:len,.14,s?len:.14,'#a4aad4');for(let u=-len/2;u<=len/2+.1;u+=len/Math.round(len/6))box(x+(s?0:u),1.3,z+(s?u:0),.2,2.6,.2,'#8c92c0')};
 fence(XB-XA,35,ZF,0);fence(30,XA,-1.5,PI/2);fence(30,XB,-1.5,PI/2);
 // the side street: dark lane, yellow kerb, cars and cabs
 box(35,.02,-20.4,120,.1,2.6,'#2a2c50');box(35,.08,-19,120,.18,.3,'#f0ae10');
 [[-9,0],[-1,1],[9.5,2],[19,3],[29,1],[40,4],[50,0],[59.5,1],[69,5],[79,3]].forEach(([x,q])=>{const c=['#dc2a2a','#ffc928','#2a62e6','#e2e8f0','#12948c','#b070f8'][q],z=-20.4;box(x,.85,z,4.8,.8,2,c);box(x-.2,1.55,z,2.7,.75,1.8,'#1c2450');box(x-.2,1.98,z,2.5,.16,1.8,c);for(const a of[-1.5,1.5])box(x+a,.42,z+.75,.85,.8,.6,'#101024');
  hot(x+2.42,.95,z+.65,.1,.3,.4,'#fff0b0');hot(x-2.42,.95,z+.65,.1,.3,.4,'#ff4a3a');hot(x+2.2,.95,z+1.01,.4,.28,.05,'#fff0b0');hot(x-2.2,.95,z+1.01,.4,.28,.05,'#ff4a3a');if(q===1){hot(x-.2,2.25,z,1.1,.35,.5,'#fff08a');for(let i=0;i<9;i+=2)box(x-2+i*.5,.95,z+1.01,.5,.22,.04,'#1c1a2a')}});
 // bench players come from the same sprite sheet, a size up. lit > 2 keeps them out of the wave
 [[18,0],[52,1]].forEach(([x,t])=>{box(x,.62,-15.7,9,.22,.8,'#a5673a',0,1);box(x,1.35,-16.1,9,.5,.14,'#7c4826',0,1);for(const d of[-4,0,4])box(x+d,.3,-15.7,.25,.6,.6,'#565f80',0,1);
  for(let i=0;i<4;i++){const px=x+[-3.7,-2.1,2.6,4][i];L.push({x:px,y:.02,z:-15.2,ry:0,shirt:t?'#ff2f3c':'#f4f6ff',skin:pick(SKIN),hair:pick(HAIR),v:i%3,r:.2+i*.15,s:1.95,lit:3})}
  // a crate, a cooler and a boombox
  box(x+6.6,.5,-15.6,1.3,1,1.1,'#d05a10',0,1);box(x+6.6,.5,-15.02,.9,.2,.05,'#4a1a04');box(x+6.6,1.4,-15.6,1.7,.8,.5,'#333a58',0,1);for(const d of[-.5,.5])box(x+6.6+d,1.4,-15.33,.5,.5,.06,'#b9c2d4');hot(x+6.6,1.55,-15.32,.35,.16,.06,'#2cd0b8');box(x+6.6,1.95,-15.6,1.2,.1,.1,'#b9c2d4');
  box(x-6.6,.45,-15.6,1.5,.9,1,t?'#a81420':'#1c3cb4',0,1);box(x-6.6,.95,-15.6,1.55,.18,1.05,'#f4f6ff')});
 // oil drums, a hydrant, tyres
 for(const[x,c]of[[2,'#12948c'],[34.5,'#a81c78'],[36,'#d05a10'],[66,'#12948c'],[76,'#a81c78']]){box(x,.65,-15.7,.95,1.3,.95,c,0,1);box(x,.75,-15.7,1,.12,1,'#1c1a2a')}for(const x of[8,40,70])for(let i=0;i<3;i++)box(x+(i%2)*.08,.2+i*.36,-15.7,1.1,.3,1.1,i%2?'#1a1f38':'#262c4a',0,1);box(29.5,.5,-15.6,.42,1,.42,'#dc2a2a',0,1);box(29.5,.62,-15.6,.8,.2,.26,'#ff5a44');box(29.5,1.05,-15.6,.5,.16,.5,'#ff5a44');
 // traffic cones on the corners, and a hoop at each end
 for(const x of[-10.3,0,70,80.3])for(const z of[-12.8,12.8]){box(x,.06,z,.6,.12,.6,'#d05a10',0,1);box(x,.4,z,.36,.6,.36,'#ff8a24',0,1);box(x,.55,z,.38,.18,.38,'#fff');box(x,.85,z,.2,.3,.2,'#ff8a24',0,1)}
 for(const[x,s]of[[-13.6,1],[83.6,-1]]){box(x,2.8,0,.32,5.6,.32,'#565f80',0,1);box(x+s*.6,5.2,0,1.3,.24,.24,'#565f80',0,1);box(x+s*1.25,5.7,0,.16,2.4,3.6,'#e2e8f0',0,1);box(x+s*1.35,5.4,0,.06,1,1.4,'#dc2a2a');box(x+s*1.37,5.4,0,.06,.7,1.1,'#e2e8f0');for(const z of[-.45,.45])box(x+s*1.9,4.8,z,1,.1,.1,'#ff8a24');box(x+s*2.4,4.8,0,.1,.1,1,'#ff8a24');for(const z of[-.4,0,.4])box(x+s*2.3,4.4,z,.07,.7,.07,'#fff')}
 // streetlamps lean over the fence
 for(const x of[5,27,49,71]){box(x,3.6,-17.6,.26,7.2,.26,'#333a58');box(x,.3,-17.6,.6,.6,.6,'#333a58');box(x,7.2,-16.8,.22,.22,1.9,'#333a58');box(x,7.2,-15.9,.9,.3,1.2,'#565f80');hot(x,7,-15.9,.7,.14,1,'#fff0b0');GL.push([x,7,-15.6,0,7,6,'#ff9a3c',.8])}
 const inst=(list,mat,cast)=>{const m=new T3.InstancedMesh(new T3.BoxGeometry(1,1,1),mat,list.length);list.forEach((b,i)=>{o3.position.set(b[0],b[1],b[2]);o3.scale.set(b[3],b[4],b[5]);o3.rotation.set(0,b[7]||0,0);o3.updateMatrix();m.setMatrixAt(i,o3.matrix);m.setColorAt(i,tc.set(b[6]))});m.castShadow=!!cast;m.receiveShadow=!!cast;m.frustumCulled=false;scn.add(m)};
 const mk=(list,cast)=>inst(list,new T3.MeshLambertMaterial({emissive:cast?'#0a0a18':'#12122c'}),cast);
 const back=b=>(b[0]<-13||b[0]<-11&&Math.abs(b[2])<3)&&b[2]>-17,s0=scn;backG=new T3.Group();s0.add(backG);mk(B.filter(b=>!b[8]&&!back(b)));mk(B.filter(b=>b[8]&&!back(b)),1);scn=backG;mk(B.filter(back),1);scn=s0; // backG: the hoop and fence posts at the home end, which the QB view would look through
 inst(HOT,new T3.MeshBasicMaterial());
 const glow=cvs(64,64,g=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.3,'#777');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,64,64)});
 const shine=GL=>{const gm=new T3.InstancedMesh(new T3.PlaneGeometry(1,1),new T3.MeshBasicMaterial({map:glow,blending:T3.AdditiveBlending,transparent:true,depthWrite:false,opacity:.55}),GL.length);GL.forEach((l,i)=>{o3.position.set(l[0],l[1],l[2]);o3.rotation.set(0,l[3],0);o3.scale.set(l[4],l[5],1);o3.updateMatrix();gm.setMatrixAt(i,o3.matrix);gm.setColorAt(i,tc.set(l[6]).multiplyScalar(l[7]))});gm.frustumCulled=false;scn.add(gm)};shine(GL);Object.assign(kit,{fence,box,hot,mk,inst,shine,B,HOT,fan,L});
 crowd(L);fans=L.filter(f=>f.lit<2);
 // camera flashes: a few four-pointed stars
 const st=hard(cvs(16,16,g=>{g.clearRect(0,0,16,16);g.fillStyle='#fff';g.fillRect(7,1,2,14);g.fillRect(1,7,14,2);g.fillRect(5,5,6,6)}));
 flashM=new T3.InstancedMesh(new T3.PlaneGeometry(1,1),new T3.MeshBasicMaterial({map:st,transparent:true,depthWrite:false}),14);flashM.frustumCulled=false;flashM.count=0;flashM.renderOrder=5;scn.add(flashM);
 // the down marker walks the far sideline with the ball
 markM=new T3.Group();const pole=new T3.Mesh(new T3.BoxGeometry(.18,3.4,.18),new T3.MeshLambertMaterial({color:'#ffb01c'}));pole.position.y=1.7;const dt=hard(cvs(64,16,g=>{g.fillStyle='#14162e';g.fillRect(0,0,64,16);for(let i=0;i<4;i++){g.strokeStyle='#ffb01c';g.lineWidth=1;g.strokeRect(i*16+.5,.5,15,15);text(g,String(i+1),i*16+5.5,4.5,1,'#fff')}}));dt.repeat.set(.25,1);markMat=new T3.MeshBasicMaterial({map:dt});
 const face=new T3.Mesh(new T3.BoxGeometry(1.5,1.5,.3),markMat);face.position.y=3.9;face.castShadow=pole.castShadow=true;markM.add(pole,face);markM.position.set(5,0,-14.95);markM.visible=false;scn.add(markM)}
// the score, up on a billboard bolted to the bricks
function scoreboard(){const c=boardTex=hard(cvs(160,64,()=>{})),m=new T3.Mesh(new T3.PlaneGeometry(15,6),new T3.MeshBasicMaterial({map:c}));m.position.set(35,9.2,ZW+.7);scn.add(m);const bk=new T3.Mesh(new T3.BoxGeometry(15.8,6.8,.5),new T3.MeshLambertMaterial({color:'#565f80'}));bk.position.copy(m.position);bk.position.z-=.3;scn.add(bk);
 let was='';return(h,a,q,clk,td)=>{const k=[h,a,q,clk,td].join();if(k===was)return;was=k;const g=c.image.getContext('2d');g.fillStyle='#0a0e2a';g.fillRect(0,0,160,64);g.fillStyle='#1a2050';for(let x=0;x<160;x+=2)g.fillRect(x,0,1,64);
  if(td)text(g,td%2?'TOUCHDOWN!':'* '+' '.repeat(8),21,24,2,GOLD);else{text(g,'HOME',10,6,1.6,'#7fa4ff');text(g,'AWAY',112,6,1.6,'#ff7a80');text(g,String(h).padStart(2,' '),10,26,4,GOLD);text(g,String(a).padStart(2,' '),106,26,4,GOLD);text(g,q,69,8,2,PAPER);text(g,clk.replace(':','-'),68,32,1.2,'#7dff9a')}c.needsUpdate=true}}
let board=null;

function lights(){sun=new T3.DirectionalLight('#fff0dc',3.4);sun.castShadow=true;fill=new T3.HemisphereLight('#a8acff','#6a3c8c',1.35);sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{near:20,far:100});sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;sun.shadow.radius=1;scn.add(sun,sun.target,fill);
 const sky=hard(cvs(256,128,(g,w,h)=>{const st=['#05060f','#0a0c2a','#14123e','#221850','#3a1e66','#5a2a78'];st.forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,i*h/6,w,h/6+1);if(i)for(let x=0;x<w;x+=2)g.fillRect(x+(i%2),i*h/6-1,1,1)});g.fillStyle='#fff';for(let i=0;i<120;i++)g.fillRect(rnd()*w|0,rnd()*h*.7|0,1,1)}));sky.minFilter=T3.NearestFilter;scn.background=sky}

// ===== what only the QB view sees: the far end of the street, the near side of the lot and the sky =====
const inQB=ph=>!!(window.QBV&&QBV.on)&&ph!=='title';
// a tall sign that sticks out over the pavement, one letter under the other
function blade(word,col){const H=word.length*9+7;return hard(cvs(15,H,g=>{g.fillStyle='#0a0a1e';g.fillRect(0,0,15,H);g.fillStyle='#1c1440';g.fillRect(1,1,13,H-2);g.strokeStyle=col;g.lineWidth=1;g.strokeRect(1.5,1.5,12,H-3);[...word].forEach((c,i)=>{text(g,c,5,5+i*9,1.18,col);text(g,c,5,5+i*9,1,'#ffffff')})}))}
function skyline(){return hard(cvs(1024,232,(g,w,h)=>{seed=1994;const st=['#05060f','#0a0c2a','#0d1034','#14123e','#1c1648','#221850','#301c5c','#3a1e66','#4a2470','#5a2a78'],b=h/st.length;
  st.forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,Math.floor(i*b),w,b+1);if(i)for(let r=0;r<3;r++)for(let x=(r&1)*(r+1);x<w;x+=2+r*2)g.fillRect(x,Math.floor(i*b)-1-r*2,1,1)});
  for(let i=0;i<340;i++){const y=rnd()*h*.72|0;g.fillStyle=rnd()<.7?'#ffffff':'#8cc4ff';g.fillRect(rnd()*w|0,y,1,1)}for(let i=0;i<14;i++){const x=rnd()*w|0,y=rnd()*h*.6|0;g.fillStyle='#ffffff';g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3)}
  // a big moon, left of the middle, with a thin cloud across it
  const mx=512+34,my=177;for(const[r,c]of[[15,'#6a3a86'],[12,'#fff0c0']]){g.fillStyle=c;for(let y=-r;y<r;y++){const q=Math.round(Math.sqrt(r*r-(y+.5)**2));g.fillRect(mx-q,my+y,q*2,1)}}g.fillStyle='#e0c890';for(const[x,y,a,c]of[[-6,-6,5,3],[2,1,5,4],[-4,5,3,2],[4,-7,3,2]])g.fillRect(mx+x,my+y,a,c);
  g.fillStyle='#3a1e66';for(const[x,y,l]of[[-22,3,30],[-16,5,38]])g.fillRect(mx+x,my+y,l,2);
  // three rows of towers, near ones darker, lit windows all the way down
  for(const[c,lo,hi,e,dens]of[['#33276f',.2,.5,'#5a4aa0',.22],['#241f5a',.17,.36,'#4a3e92',.36],['#14133a',.13,.21,'#3a3478',.42]])for(let x=-6;x<w;){const bw=13+(rnd()*20|0),bh=h*(lo+rnd()*rnd()*(hi-lo))|0;g.fillStyle=c;g.fillRect(x,h-bh,bw,bh);const top=rnd();if(top<.4)g.fillRect(x+3,h-bh-6,bw-6,6);if(top<.18)g.fillRect(x+6,h-bh-12,bw-12,6);if(top>.68){g.fillRect(x+(bw>>1),h-bh-16,1,16);g.fillStyle='#ff5a44';g.fillRect(x+(bw>>1)-1,h-bh-17,2,2)}
   g.fillStyle=e;g.fillRect(x,h-bh,1,bh);g.fillRect(x,h-bh,bw,1);for(let y=h-bh+4;y<h;y+=5)for(let i=3;i<bw-3;i+=4)if(rnd()<dens){g.fillStyle=pick(['#ffd070','#ffd070','#ff9a4c','#7fe0ff','#ff8ad0']);g.fillRect(x+i,y,2,2)}x+=bw+(rnd()*3|0)}}))}
function buildQB(){const s0=scn,K=kit;seed=94;qbG=new T3.Group();s0.add(qbG);scn=qbG;[K.B,K.HOT,K.L,K.GL].forEach(a=>a.length=0);const{box,hot,GL}=K;
 // sky and skyline on a big curved screen that travels with the camera
 const R=215,hh=R*Math.tan(.66)+22,arc=3.6;skyM=new T3.Mesh(new T3.CylinderGeometry(R,R,hh,40,1,true,PI/2-arc/2,arc),new T3.MeshBasicMaterial({map:skyline(),side:T3.BackSide,depthWrite:false,fog:false}));skyM.material.map.repeat.x=1;skyM.position.y=hh/2-22;skyM.renderOrder=-5;skyM.frustumCulled=false;qbG.add(skyM);
 // the block across the street on the near side, and the corner that closes the far end
 K.row(120,57,SHOPS.slice(3).concat(SHOPS.slice(0,3)),35,22,PI);K.row(50,18,SHOPS.slice(8),XWB,3,-PI/2,1); // low roofs at the far end, so the skyline shows over them
 K.fence(XB-XA,35,16.5,PI);[-2,14,30,46,62,78].forEach((x,i)=>K.sign(x,1.5,16.38,PI,i*3+2,SHOPS));
 box(35,.02,20.4,120,.1,2.6,'#2a2c50');box(35,.08,19,120,.18,.3,'#f0ae10');
 [[2,1],[13,5],[25,2],[36,0],[47,1],[58,4],[70,3]].forEach(([x,q])=>{const c=['#dc2a2a','#ffc928','#2a62e6','#e2e8f0','#12948c','#b070f8'][q],z=20.4;box(x,.85,z,4.8,.8,2,c);box(x-.2,1.55,z,2.7,.75,1.8,'#1c2450');box(x-.2,1.98,z,2.5,.16,1.8,c);for(const s of[-.65,.65])hot(x-2.42,.95,z+s,.1,.3,.4,'#ff4a3a')});
 for(let u=-10;u<84;u+=1.7)if(Math.sin(u*.37+2)>-.35&&rnd()<.85)K.fan(u+rnd()*.4,17.3+rnd()*.3,PI,u<35,.95);
 // stands behind the end zone: three steps, packed
 for(let r=0;r<3;r++){const x=86.6+r*.95,y=r*.95;box(x,y/2,-1,.95,y+.1,31,r%2?'#333a58':'#262c4a');box(x-.45,y+.02,-1,.08,.16,31,'#f0ae10');
  for(let u=-15.8;u<14;u+=1.42)if(rnd()<.93)K.L.push({x,y:y+.05,z:u+rnd()*.35+(r%2)*.6,ry:-PI/2,shirt:rnd()<.7?pick(SHIRT[u<-1?0:1]):pick(MIX),skin:pick(SKIN),hair:pick(HAIR),v:Math.floor(rnd()*3),r:rnd(),s:1.7+rnd()*.2,lit:[.95,.85,.72][r]})}
 // floodlights at the far corners and halfway up each side
 for(const[x,z]of[[88.3,-17.4],[88.3,16.6],[42,-18.3],[42,18.3]]){const s=x>80?1:.8,h=17*s;box(x,h/2,z,.42,h,.42,'#333a58');box(x-.2,h,z,.3,3.2*s,6.2*s,'#262c4a');for(let i=0;i<4;i++)for(let j=0;j<2;j++)hot(x-.4,h+(j-.5)*1.5*s,z+(i-1.5)*1.45*s,.12,1.05*s,1.05*s,'#fffbe0');GL.push([x-.7,h,z,-PI/2,17*s,12*s,'#c8dcff',.95])}
 // streetlamps on the near side, like the ones across the lot
 for(const x of[5,27,49,71]){box(x,3.6,17.6,.26,7.2,.26,'#333a58');box(x,7.2,16.8,.22,.22,1.9,'#333a58');box(x,7.2,15.9,.9,.3,1.2,'#565f80');hot(x,7,15.9,.7,.14,1,'#fff0b0');GL.push([x-.1,7,15.6,-PI/2,7,6,'#ff9a3c',.7])}
 // signs that face the quarterback, down both sides of the street
 const mesh=(t,w,h,x,y,z,ry)=>{const m=new T3.Mesh(new T3.PlaneGeometry(w,h),new T3.MeshBasicMaterial({map:t}));m.position.set(x,y,z);m.rotation.y=ry;scn.add(m);return m};
 [['HOTEL','#ff5a44',12,-1],['ARCADE','#3ae8ff',24,1],['TACOS','#7dff9a',33,-1],['BOWL','#ffd634',45,1],['DINER','#ff6fd0',56,-1],['VIDEO','#ff5a44',66,1],['RADIO','#3ae8ff',77,-1]].forEach(([n,c,x,s])=>{const t=blade(n,c),h=(n.length*9+7)*.15;mesh(t,2.25,h,x,7+h/2,s*20.3,-PI/2);box(x+.1,7+h*.8,s*21.3,.12,.14,1.6,'#565f80');GL.push([x-.2,7+h/2,s*20.3,-PI/2,8,h*1.7,c,.42])});
 // the live score on the wall behind the end zone, and the game's own name on the roof
 mesh(boardTex,14,5.6,XWB-.35,11.5,2,-PI/2);box(XWB-.05,11.5,2,.4,6.4,14.9,'#565f80');for(const z of[-3,7])box(XWB+.4,8,z,.4,3,.4,'#262c4a');
 {const t=hard(cvs(120,20,g=>{g.fillStyle='#0a0a1e';g.fillRect(0,0,120,20);g.fillStyle='#14247a';g.fillRect(1,1,118,18);for(let i=0;i<120;i+=4){g.fillStyle=(i/4)%2?'#ffd634':'#ff8a24';g.fillRect(i,0,2,2);g.fillRect(i,18,2,2)}text(g,"FLAG BOWL",7,4,1.6,'#ffffff');text(g,"'94",96,4,1.6,'#ffd634')}));mesh(t,14.9,2.5,XWB-.35,7,2,-PI/2);GL.push([XWB-.6,8.5,2,-PI/2,30,15,'#5a7cff',.4])}
 K.mk(K.B);K.inst(K.HOT,new T3.MeshBasicMaterial());K.shine(GL);crowd(K.L);scn=s0}
function qbView(ph,cam){const on=inQB(ph);if(on&&!qbG)try{buildQB()}catch(e){console.error(e)}if(qbG)qbG.visible=on;backG.visible=!on;kit.end.forEach(m=>m.visible=!on);crowdU.qb.value=on?1:0;markM.rotation.y=on?-PI/2:0;if(on&&skyM&&cam){skyM.position.x=cam.position.x;skyM.position.z=cam.position.z}}

const FL=[];let ex=.1,tdA=0,ft=0;
window.WORLD={FX0,FX1,FZ,TOWERS,SUN,cvs,scuff,stampWear,get sun(){return sun},get fill(){return fill},
 init(r,s){ren=r;scn=s;lights();lot();street(city());board=scoreboard()},
 paint(){paintField()},
 // i: {phase, ballPos, td (someone just scored), cam}
 update(dt,time,i){const ph=i.phase;qbView(ph,i.cam);fill.intensity=ph==='title'?1.8:1.35;
  const want=i.td?1:ph==='air'?.6:ph==='run'?.45:ph==='title'?.5:ph==='final'?.8:ph==='live'?.25:.12;ex+=(want-ex)*(1-Math.exp(-(want>ex?6:1.4)*dt));tdA=i.td?1:Math.max(0,tdA-dt*.5);
  crowdU.t.value=Math.floor(time*15)/15;crowdU.ex.value=ex;crowdU.td.value=tdA>.02?1:0; // the crowd moves on the old frame rate; only the players are smooth
  const bl=Math.floor(time*5)%2;ads.forEach(a=>{a.t.offset.y=.75-.25*(i.td?2+(bl^a.r):a.f&&Math.sin(time*7)+Math.sin(time*19)>1.45?1:0)});
  try{board(G.home,G.away,G.ot?'OT':'Q'+Math.min(4,G.q),fmt(G.clock),i.td?1+bl:0);const on=['pre','live','air','run','dead'].includes(ph)&&G.mode!=='pat';markM.visible=on;if(on){markM.position.x+=(G.los-markM.position.x)*(1-Math.exp(-5*dt));markMat.map.offset.x=(Math.max(1,Math.min(4,G.down))-1)*.25}}catch(e){}
  ft-=dt*(i.td?9:ph==='run'||ph==='air'?3:1);if(ft<0){ft=.18+Math.random()*.5;const near=i.ballPos?fans.filter(f=>Math.abs(f.x-i.ballPos.x)<26):fans,f=(near.length?near:fans)[Math.random()*(near.length||fans.length)|0];if(f&&FL.length<14)FL.push({x:f.x,y:2.3,z:f.z+.3,t:0})}
  let n=0;for(let k=FL.length-1;k>=0;k--){const f=FL[k];f.t+=dt;if(f.t>.16){FL.splice(k,1);continue}o3.position.set(f.x,f.y,f.z);if(i.cam)o3.quaternion.copy(i.cam.quaternion);const s=f.t<.05?1.1:f.t<.1?2.3:.9;o3.scale.set(s,s,s);o3.updateMatrix();flashM.setMatrixAt(n++,o3.matrix)}flashM.count=n;flashM.instanceMatrix.needsUpdate=true}};
})();
