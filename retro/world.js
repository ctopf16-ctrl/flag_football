// The place: a 16-bit stadium at night. Striped turf, block letters, ad boards, packed stands and the lights. field.js calls
// WORLD.init once, WORLD.paint when the fonts are in, and WORLD.update every frame. World units are yards: x = downfield, z = across, y = up.
(function(){
const T3=THREE,{Vector3:V3}=T3,PI=Math.PI;let ren,scn;const tc=new T3.Color(),o3=new T3.Object3D();
const FX0=-13,FX1=83,FZ=15.5,TOWERS=[[4,-27],[66,-27],[4,27],[66,27]],SUN=new V3(-.46,1,-.5).normalize();
const PAPER='#f4f6ff',NIGHT='#0b1030',GOLD='#ffc928',BLUE='#1f47d8',RED='#d9202c';
let fieldTex,wearTex,sun,fill,ads,crowdU,flashM,markM,markMat,glowM,beaconM;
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

// ===== turf =====
function paintField(){const c=fieldTex.image,g=c.getContext('2d'),k=c.width/(FX1-FX0),X=x=>(x-FX0)*k,Z=z=>(z+FZ)*k,A=1/8;seed=7; // A: one art pixel, in yards
 const R=(x,z,w,h,col)=>{g.fillStyle=col;g.fillRect(Math.round(X(x)),Math.round(Z(z)),Math.ceil(w*k),Math.ceil(h*k))};
 const G1='#2fa246',G2='#43bd50';R(FX0,-FZ,FX1-FX0,FZ*2,'#1f7a3c');
 for(let x=-10;x<80;x+=5)R(x,-13,5,26,(x/5+20)%2?G1:G2);
 // mowing stripes meet in a dithered seam, the way a tile artist would do it
 for(let x=-5;x<80;x+=5)for(let z=-13,i=0;z<13;z+=A*2,i++){const col=(x/5+20)%2?G2:G1,co2=(x/5+20)%2?G1:G2;R(x+(i%2)*A*2,z,A*2,A*2,col);R(x-A*2-(i%2)*A*2,z,A*2,A*2,co2)}
 for(let i=0;i<5200;i++){const x=Math.round((-10+rnd()*90)/A)*A,z=Math.round((rnd()*26-13)/A)*A,d=rnd()<.55;R(x,z,A*(1+(rnd()*2|0)),A,d?'rgba(14,92,44,.3)':'rgba(140,232,110,.24)');if(d&&rnd()<.4)R(x+A,z-A,A,A,'rgba(14,92,44,.3)')}
 // end zones: colour, diamond pattern, big letters
 const ez=(x,col,dark,word,rot)=>{R(x,-12.5,10,25,col);for(let i=0;i<20;i++)for(let j=0;j<50;j++)if((i+j)%2===0&&(i+3*j)%4<2)R(x+i*.5,-12.5+j*.5,.5,.5,dark);
  R(x,-12.5,10,.5,dark);R(x,12,10,.5,dark);g.save();g.translate(X(x+5),Z(0));g.rotate(rot);const p=.92*k;block(g,word,-textW(word,p)/2,-3.5*p,p,PAPER,dark,'#0a0f2e');g.restore()};
 ez(-10,BLUE,'#17339f','HOME',-PI/2);ez(70,RED,'#a01324','AWAY',PI/2);
 // midfield badge
 const oct=(r,col)=>{g.fillStyle=col;for(let z=-r;z<r;z+=.25){const w=Math.round(Math.sqrt(Math.max(0,r*r-(z+.125)**2))*4)/4;g.fillRect(X(35-w),Z(z),w*2*k,.25*k+1)}};
 oct(4.6,'#0f2a8c');oct(4.25,PAPER);oct(3.85,BLUE);for(let i=0;i<14;i++)for(let j=0;j<14;j++){const x=(i-7)*.5,z=(j-7)*.5;if((i+j)%2&&Math.hypot(x+.25,z+.25)<3.5)R(35+x,z,.5,.5,'#2a55ee')}
 {const p=.52*k;block(g,"94",X(35)-textW("94",p)/2,Z(0)-3.5*p,p,GOLD,'#0f1f6a','#0a1448')}
 // lines: bold, and never fainter than the turf
 const W=PAPER;R(-10.6,-13.1,91.2,.6,W);R(-10.6,12.5,91.2,.6,W);R(-10.6,-13.1,.6,26.2,W);R(80,-13.1,.6,26.2,W);
 for(let x=0;x<=70;x+=5){const gl=x===0||x===70,w=gl?.5:x%10?.18:.25;if(x===35){R(x-w/2,-12.5,w,7.9,W);R(x-w/2,4.6,w,7.9,W)}else R(x-w/2,-12.5,w,25,x%10||gl?W:W)}
 for(let x=1;x<70;x++)if(x%5)for(const z of[-12.4,-4.4,3.7,11.7])if(!(Math.abs(x-35)<4.5&&Math.abs(z)<5))R(x-.07,z,.14,.7,'rgba(244,246,255,.85)');
 const p=.44*k;for(let x=10;x<70;x+=10){const n=String(x<=35?x:70-x);for(const z of[-8.7,8.7])for(let i=0;i<2;i++){const px=X(x)+(i?.42*k:-.42*k-5*p);block(g,n[i],px,Z(z)-3.5*p,p,PAPER,null,'rgba(9,66,38,.75)')}
  // the little arrow that points at the nearer goal line
  if(x!==35)for(const z of[-8.7,8.7])for(let i=0;i<4;i++){const d=x<35?-1:1;R(x+d*(3+i*.22)-.11,z-.44+i*.11,.23,.88-i*.22,W)}}
 // bench box
 for(const x of[10,44])for(let i=0;i<32;i++)R(x+i*.5,-14.1,.25,.2,GOLD);
 fieldTex.needsUpdate=true}
function turf(){
 const big=Math.min(4096,ren.capabilities.maxTextureSize),fw=FX1-FX0;fieldTex=cvs(big,Math.round(big*FZ*2/fw),()=>{});
 const f=new T3.Mesh(new T3.PlaneGeometry(fw,FZ*2),new T3.MeshLambertMaterial({map:fieldTex}));f.rotation.x=-PI/2;f.position.set((FX0+FX1)/2,0,0);f.receiveShadow=true;scn.add(f);
 const dc=document.createElement('canvas');dc.width=1536;dc.height=Math.round(1536*FZ*2/fw);wearTex=new T3.CanvasTexture(dc);wearTex.colorSpace=T3.SRGBColorSpace;
 const w=new T3.Mesh(new T3.PlaneGeometry(fw,FZ*2),new T3.MeshLambertMaterial({map:wearTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));w.rotation.x=-PI/2;w.position.set((FX0+FX1)/2,.008,0);w.receiveShadow=true;scn.add(w);
 // the apron round the field: a blue track
 const tr=cvs(64,64,(g)=>{g.fillStyle='#26357c';g.fillRect(0,0,64,64);g.fillStyle='#2f4292';for(let y=0;y<64;y+=8)for(let x=0;x<64;x+=8)if((x+y)/8%2)g.fillRect(x,y,4,4)},1);tr.repeat.set(75,45);
 const a=new T3.Mesh(new T3.PlaneGeometry(150,90),new T3.MeshLambertMaterial({map:tr}));a.rotation.x=-PI/2;a.position.set(35,-.05,0);a.receiveShadow=true;scn.add(a)}

// ===== marks that feet leave; they stay all game =====
const SC=[],scuff=(x,z,a,l,w,o)=>{if(SC.length<400)SC.push([x,z,a,l,w,o])};
function stampWear(clear){const c=wearTex.image,g=c.getContext('2d'),k=c.width/(FX1-FX0),A=k/8;if(clear)g.clearRect(0,0,c.width,c.height);if(!SC.length&&!clear)return;
 SC.forEach(([x,z,a,l,w,o])=>{const n=Math.max(1,Math.round(l*8));for(let i=0;i<n;i++){const px=Math.round(((x-FX0)*k+Math.cos(a)*(i-n/2)*A)/A)*A,pz=Math.round(((z+FZ)*k+Math.sin(a)*(i-n/2)*A)/A)*A;g.globalAlpha=Math.min(.75,o*1.4);g.fillStyle=i%3?'#7a5a2c':'#4d3a22';g.fillRect(px,pz,A,A);if(w>.12&&i%2)g.fillRect(px,pz+A,A,A)}});g.globalAlpha=1;SC.length=0;wearTex.needsUpdate=true}

// ===== stands =====
const ROWS=9,RISE=1.02,DEEP=1.3,WALL=16.5,Y0=2.05,GAP=1.42;
// [x, z, how far along, facing] for the three sides the camera can see
const SIDES=[{len:108,at:(u,d)=>[35+u,-WALL-d],ry:0},{len:33,at:(u,d)=>[-15.5-d,u],ry:PI/2},{len:33,at:(u,d)=>[85.5+d,u],ry:-PI/2}];
const SHIRT=[['#2b5cff','#f4f6ff','#1a36b0','#7fa4ff'],['#ff2f3c','#1c1a2a','#ffd8d0','#b3121f']],MIX=['#ffc928','#3ad07a','#ff8a2a','#b05cf0','#3cc8e8','#e8e4f0'],SKIN=['#f6c79a','#d99866','#a8683c','#74452a','#ffd9b4'],HAIR=['#1c1424','#4a2a1c','#8a5424','#e0a83c','#c8c4d4','#c43a2a'];
// three little people, each sitting, clapping and with both arms up. R marks shirt, G marks skin, B marks hair or hat
function people(){const S=16,t=cvs(S*3,S*3,g=>{g.clearRect(0,0,S*3,S*3);const px=(c,r,x,y,w,h,k)=>{g.fillStyle=k==='s'?'#f00':k==='S'?'#800000':k==='k'?'#0f0':k==='K'?'#008000':k==='h'?'#00f':'#101018';g.fillRect(c*S+x,r*S+y,w,h)};
  for(let v=0;v<3;v++)for(let p=0;p<3;p++){px(v,p,4,8,8,8,'s');px(v,p,4,13,8,3,'S');px(v,p,10,8,2,8,'S');px(v,p,5,3,6,5,'k');px(v,p,7,8,2,1,'K');px(v,p,6,5,1,1,'e');px(v,p,9,5,1,1,'e');
   if(v===0)px(v,p,5,2,6,2,'h');if(v===1){px(v,p,4,1,8,3,'h');px(v,p,4,3,1,4,'h');px(v,p,11,3,1,4,'h')}if(v===2){px(v,p,5,1,6,2,'h');px(v,p,3,3,8,1,'h')}
   if(p===0){px(v,p,3,9,2,5,'s');px(v,p,11,9,2,5,'S');px(v,p,5,13,2,1,'k');px(v,p,9,13,2,1,'k')}
   if(p===1){px(v,p,2,9,3,2,'s');px(v,p,11,9,3,2,'S');px(v,p,6,9,4,2,'k')}
   if(p===2){px(v,p,2,4,2,6,'s');px(v,p,12,4,2,6,'S');px(v,p,2,1,2,3,'k');px(v,p,12,1,2,3,'k');px(v,p,7,6,2,1,'e')}}});t.colorSpace='';t.magFilter=t.minFilter=T3.NearestFilter;t.generateMipmaps=false;return t}
function crowd(list){const g=new T3.InstancedBufferGeometry(),q=new T3.PlaneGeometry(1,1);q.translate(0,.5,0);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);g.instanceCount=list.length;
 const n=list.length,P=new Float32Array(n*4),A=new Float32Array(n*3),B=new Float32Array(n*3),D=new Float32Array(n*3),E=new Float32Array(n*4),put=(a,i,c)=>{tc.set(c);a[i*3]=tc.r;a[i*3+1]=tc.g;a[i*3+2]=tc.b};
 list.forEach((f,i)=>{P.set([f.x,f.y,f.z,f.ry],i*4);put(A,i,f.shirt);put(B,i,f.skin);put(D,i,f.hair);E.set([f.v,f.r,f.s,f.lit],i*4)});
 [['iP',P,4],['iS',A,3],['iK',B,3],['iH',D,3],['iE',E,4]].forEach(([k,a,s])=>g.setAttribute(k,new T3.InstancedBufferAttribute(a,s)));
 crowdU={t:{value:0},ex:{value:.1},td:{value:0},m:{value:people()},hz:{value:tc.set('#241a5c').clone()}};
 const m=new T3.Mesh(g,new T3.ShaderMaterial({uniforms:crowdU,vertexShader:`attribute vec4 iP,iE;attribute vec3 iS,iK,iH;uniform float t,ex,td;varying vec2 vU;varying vec3 a,b,c;varying float l;
void main(){float r=iE.y,al=iP.x+iP.z*.8,w=mod(al*.075-t*1.5,9.);w=smoothstep(0.,.6,w)*smoothstep(2.2,.9,w);
 float j=abs(sin(t*(6.+r*2.)+r*20.)),go=max(td*step(.12,r),step(1.-ex*.75,r)),up=max(w*step(iE.w,2.),go*j);
 float pose=up>.42?2.:go>.5||fract(r*7.+floor(t*3.+r*9.)*.37)>.8?1.:0.;
 vU=vec2((iE.x+uv.x)/3.,1.-(pose+1.-uv.y)/3.);a=iS;b=iK;c=iH;l=min(iE.w,1.);
 vec3 p=position*vec3(iE.z,iE.z,1.);p.y+=up*.55*iE.z*.6+step(.5,fract(t*1.5+r*5.))*.05;float s=sin(iP.w),k=cos(iP.w);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(iP.xyz+vec3(p.x*k,p.y,-p.x*s),1.);}`,
  fragmentShader:`uniform sampler2D m;uniform vec3 hz;varying vec2 vU;varying vec3 a,b,c;varying float l;void main(){vec4 q=texture2D(m,vU);if(q.a<.5)discard;vec3 k=q.r>.1?a*(q.r>.8?1.:.5):q.g>.1?b*(q.g>.8?1.:.55):q.b>.8?c:vec3(.01,.01,.03);gl_FragColor=vec4(mix(hz*.5,k,l),1.);
#include <colorspace_fragment>
}`}));m.frustumCulled=false;scn.add(m)}
const BRANDS=[['ZAP COLA','#ffc928','#d9202c'],['MEGA TACO','#1a7a3a','#ffe56a'],['TURBO TIRE','#14162e','#ff8a2a'],["GUS'S GUM",'#ff6fb0','#4a1060'],['SOCK CITY','#f4f6ff','#1f47d8'],['PIXEL PIZZA','#e8451c','#fff3c0'],['MOON MOPS','#3a1a8a','#8af0ff'],['BIG AL VANS','#12a0c0','#ffffff'],['CRUNCH-OS','#ffe04a','#8a3a10'],['NITE LITE','#0c1240','#7dff9a']];
function boards(){const W=1024,H=32,row=(g,y,list,x0)=>{let x=x0;for(const[n,bg,fg]of list){const w=W/5;g.fillStyle=bg;g.fillRect(x,y,w,H);g.fillStyle='rgba(255,255,255,.22)';g.fillRect(x,y,w,3);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x,y+H-3,w,3);g.fillRect(x+w-3,y,3,H);const p=n.length>10?2.75:3;text(g,n,x+(w-textW(n,p))/2,y+6,p,fg);x+=w}};
 const mk=()=>{const t=hard(cvs(W,H*4,g=>{row(g,0,BRANDS.slice(0,5),0);row(g,H,BRANDS.slice(5),0);for(const[r,bg,fg]of[[2,'#ffc928','#d9202c'],[3,'#d9202c','#ffc928']]){g.fillStyle=bg;g.fillRect(0,r*H,W,H);for(let i=0;i<4;i++)text(g,'TOUCHDOWN!',i*W/4+(W/4-177)/2,r*H+6,3,fg)}},1));return t};
 ads=[];const tx=mk(),add=(w,x,z,ry,rows)=>{const n=rows,seg=w/n;for(let i=0;i<n;i++){const t=tx.clone();t.repeat.set(1,.25);t.needsUpdate=true;const m=new T3.Mesh(new T3.PlaneGeometry(seg,2),new T3.MeshBasicMaterial({map:t,color:'#dcdcec'}));const u=-w/2+seg*(i+.5);m.position.set(x+Math.cos(ry)*u,1.02,z-Math.sin(ry)*u);m.rotation.y=ry;scn.add(m);ads.push({t,r:i%2})}};
 add(108,35,-WALL+.02,0,3);add(33,-15.48,0,PI/2,1);add(33,85.48,0,-PI/2,1)}
function stands(){seed=31;const B=[],box=(x,y,z,w,h,d,c,ry,cast)=>B.push([x,y,z,w,h,d,c,ry||0,cast]),L=[];
 SIDES.forEach((S,si)=>{for(let r=0;r<ROWS;r++){const d=.5+r*DEEP,[cx,cz]=S.at(0,d+DEEP/2-.2),n=Math.floor(S.len/GAP);
   box(cx,Y0+r*RISE-.55,cz,S.len,1.1,DEEP,r%2?'#2b2f6e':'#23275f',S.ry);
   for(let i=0;i<n;i++){const u=-S.len/2+(i+.5)*GAP,ai=i%16===8;const[x,z]=S.at(u,d);if(ai){box(x,Y0+r*RISE-.52,z-(si?0:.02),si?DEEP:1.1,1.1,si?1.1:DEEP,r%2?'#fff0a0':'#d8c060',0);continue}if(rnd()<.05)continue;
    const home=si===1||si===0&&x<35;L.push({x:x+(rnd()-.5)*.2,y:Y0+r*RISE+(rnd()-.5)*.08,z:z+(rnd()-.5)*.1,ry:S.ry,shirt:rnd()<.68?pick(SHIRT[home?0:1]):pick(MIX),skin:pick(SKIN),hair:pick(HAIR),v:Math.floor(rnd()*3),r:rnd(),s:1.62+rnd()*.2,lit:.9-r*.075})}}
  const[tx,tz]=S.at(0,.5+ROWS*DEEP);box(tx,Y0+ROWS*RISE+.6,tz,S.len,3.2,.4,'#161a48',S.ry);box(tx,Y0+ROWS*RISE+2.3,tz,S.len,.3,.6,'#ffc928',S.ry)});
 // rail on top of the ad boards
 box(35,2.1,-WALL-.1,108,.14,.3,'#f4f6ff');box(-15.6,2.1,0,.3,.14,33,'#f4f6ff');box(85.6,2.1,0,.3,.14,33,'#f4f6ff');
 // bench players sit in the same sprite sheet, a size up. lit > 2 keeps them out of the wave
 [[18,0],[52,1]].forEach(([x,t])=>{box(x,.62,-15.7,9,.22,.8,t?RED:BLUE,0,1);box(x,1.35,-16.1,9,.5,.14,t?'#a01324':'#17339f',0,1);for(const d of[-4,0,4])box(x+d,.3,-15.7,.25,.6,.6,'#c8cce0',0,1);
  for(let i=0;i<4;i++){const px=x+[-3.7,-2.1,2.6,4][i];L.push({x:px,y:.35,z:-15.35,ry:0,shirt:t?'#ff2f3c':'#f4f6ff',skin:pick(SKIN),hair:pick(HAIR),v:i%3,r:.2+i*.15,s:2.2,lit:3})}
  // drinks table: orange tub, cups
  const q=x+7;box(q,1,-15.6,2.6,.16,1,'#f4f6ff',0,1);for(const d of[-1.1,1.1])box(q+d,.5,-15.6,.14,1,.8,'#c8cce0');box(q-.5,1.65,-15.6,.95,1.15,.85,'#ff7a1c',0,1);box(q-.5,2.27,-15.6,1.05,.16,.95,'#f4f6ff');for(let i=0;i<3;i++)box(q+.35+i*.3,1.2,-15.45,.18,.26,.18,'#7fe0ff');
  box(x-6.6,.45,-15.6,1.5,.9,1,t?'#1c1a2a':'#17339f',0,1);box(x-6.6,.95,-15.6,1.55,.18,1.05,'#f4f6ff')});
 // pylons and goal posts
 for(const x of[-10.3,-.0,70,80.3])for(const z of[-12.8,12.8]){box(x,.55,z,.34,1.1,.34,'#ff6a10',0,1);box(x,.8,z,.38,.2,.38,'#fff')}
 for(const[x,s]of[[-11.6,-1],[81.6,1]]){box(x+s*.8,2,0,.34,4,.34,GOLD,0,1);box(x+s*.4,4,0,1.1,.3,.3,GOLD,0,1);box(x,4,0,.3,.3,6.6,GOLD,0,1);for(const z of[-3.2,3.2])box(x,7.2,z,.26,6.4,.26,GOLD,0,1);box(x+s*.8,1.1,0,.7,2.2,.7,s<0?BLUE:RED,0,1);for(const z of[-3.2,3.2])box(x+.25,10.1,z,.5,.4,.05,'#ff5a1c')}
 // towers behind the stands
 const lamps=[];for(const x of[-6,20,50,76]){box(x,9,-31,.8,18,.8,'#59609c');box(x,18.4,-31,7.4,3.6,.5,'#2a2f66');for(let i=0;i<5;i++)for(let j=0;j<2;j++)lamps.push([x-2.8+i*1.4,17.6+j*1.6,-30.6])}
 const mk=(list,cast)=>{const m=new T3.InstancedMesh(new T3.BoxGeometry(1,1,1),new T3.MeshLambertMaterial({emissive:cast?'#0a0a18':'#1a1c48'}),list.length);list.forEach((b,i)=>{o3.position.set(b[0],b[1],b[2]);o3.scale.set(b[3],b[4],b[5]);o3.rotation.set(0,b[7],0);o3.updateMatrix();m.setMatrixAt(i,o3.matrix);m.setColorAt(i,tc.set(b[6]))});m.castShadow=!!cast;m.receiveShadow=!!cast;m.frustumCulled=false;scn.add(m)};
 mk(B.filter(b=>!b[8]));mk(B.filter(b=>b[8]),1);
 const lm=new T3.InstancedMesh(new T3.BoxGeometry(1.05,1.15,.3),new T3.MeshBasicMaterial({color:'#fffbe0'}),lamps.length);o3.rotation.set(0,0,0);o3.scale.set(1,1,1);lamps.forEach((l,i)=>{o3.position.set(...l);o3.updateMatrix();lm.setMatrixAt(i,o3.matrix)});lm.frustumCulled=false;scn.add(lm);
 const glow=cvs(64,64,(g,w)=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#c8d8ff');q.addColorStop(.3,'#5a70c0');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,64,64)});
 glowM=new T3.InstancedMesh(new T3.PlaneGeometry(17,13),new T3.MeshBasicMaterial({map:glow,blending:T3.AdditiveBlending,transparent:true,depthWrite:false,opacity:.8}),4);[-6,20,50,76].forEach((x,i)=>{o3.position.set(x,18.4,-30.2);o3.updateMatrix();glowM.setMatrixAt(i,o3.matrix)});glowM.frustumCulled=false;scn.add(glowM);
 crowd(L);
 // camera flashes: a few four-pointed stars
 const st=hard(cvs(16,16,g=>{g.clearRect(0,0,16,16);g.fillStyle='#fff';g.fillRect(7,1,2,14);g.fillRect(1,7,14,2);g.fillRect(5,5,6,6)}));
 flashM=new T3.InstancedMesh(new T3.PlaneGeometry(1,1),new T3.MeshBasicMaterial({map:st,transparent:true,depthWrite:false}),14);flashM.frustumCulled=false;flashM.count=0;flashM.renderOrder=5;scn.add(flashM);
 // the down marker walks the far sideline with the ball
 markM=new T3.Group();const pole=new T3.Mesh(new T3.BoxGeometry(.18,3.4,.18),new T3.MeshLambertMaterial({color:'#ffb01c'}));pole.position.y=1.7;const dt=hard(cvs(64,16,g=>{g.fillStyle='#14162e';g.fillRect(0,0,64,16);for(let i=0;i<4;i++){g.strokeStyle='#ffb01c';g.lineWidth=1;g.strokeRect(i*16+.5,.5,15,15);text(g,String(i+1),i*16+5.5,4.5,1,'#fff')}}));dt.repeat.set(.25,1);markMat=new T3.MeshBasicMaterial({map:dt});
 const face=new T3.Mesh(new T3.BoxGeometry(1.5,1.5,.3),markMat);face.position.y=3.9;face.castShadow=pole.castShadow=true;markM.add(pole,face);markM.position.set(5,0,-14.95);markM.visible=false;scn.add(markM)}
// the board above the middle of the stand
function scoreboard(){const c=hard(cvs(160,64,()=>{})),m=new T3.Mesh(new T3.PlaneGeometry(20,8),new T3.MeshBasicMaterial({map:c}));m.position.set(35,Y0+ROWS*RISE+6.2,-WALL-ROWS*DEEP-.2);scn.add(m);const bk=new T3.Mesh(new T3.BoxGeometry(21,9,.6),new T3.MeshLambertMaterial({color:'#2a2f66'}));bk.position.copy(m.position);bk.position.z-=.4;scn.add(bk);
 let was='';return(h,a,q,clk,td)=>{const k=[h,a,q,clk,td].join();if(k===was)return;was=k;const g=c.image.getContext('2d');g.fillStyle='#0a0e2a';g.fillRect(0,0,160,64);g.fillStyle='#1a2050';for(let x=0;x<160;x+=2)g.fillRect(x,0,1,64);
  if(td)text(g,td%2?'TOUCHDOWN!':'* '+' '.repeat(8),21,24,2,GOLD);else{text(g,'HOME',10,6,1.6,'#7fa4ff');text(g,'AWAY',112,6,1.6,'#ff7a80');text(g,String(h).padStart(2,' '),10,26,4,GOLD);text(g,String(a).padStart(2,' '),106,26,4,GOLD);text(g,q,69,8,2,PAPER);text(g,clk.replace(':','-'),68,32,1.2,'#7dff9a')}c.needsUpdate=true}}
let board=null;

function lights(){sun=new T3.DirectionalLight('#fff6e4',3.5);sun.castShadow=true;fill=new T3.HemisphereLight('#a9b8ff','#3c4a8c',1.25);sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{near:20,far:100});sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;sun.shadow.radius=1;scn.add(sun,sun.target,fill);
 const sky=hard(cvs(256,128,(g,w,h)=>{const st=['#070a26','#0b1036','#121848','#1c2060','#302a78','#4a3488'];st.forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,i*h/6,w,h/6+1);if(i)for(let x=0;x<w;x+=2)g.fillRect(x+(i%2),i*h/6-1,1,1)});g.fillStyle='#fff';for(let i=0;i<120;i++)g.fillRect(rnd()*w|0,rnd()*h*.7|0,1,1)}));sky.minFilter=T3.NearestFilter;scn.background=sky}

const FL=[];let ex=.1,tdA=0,ft=0;
window.WORLD={FX0,FX1,FZ,TOWERS,SUN,cvs,scuff,stampWear,get sun(){return sun},get fill(){return fill},
 init(r,s){ren=r;scn=s;lights();turf();boards();stands();board=scoreboard()},
 paint(){paintField()},
 // i: {phase, ballPos, td (someone just scored), cam}
 update(dt,time,i){const ph=i.phase;fill.intensity=ph==='title'?1.9:1.25;
  const want=i.td?1:ph==='air'?.6:ph==='run'?.45:ph==='title'?.5:ph==='final'?.8:ph==='live'?.25:.12;ex+=(want-ex)*(1-Math.exp(-(want>ex?6:1.4)*dt));tdA=i.td?1:Math.max(0,tdA-dt*.5);
  crowdU.t.value=Math.floor(time*15)/15;crowdU.ex.value=ex;crowdU.td.value=tdA>.02?1:0; // the crowd moves on the old frame rate; only the players are smooth
  const bl=Math.floor(time*5)%2;ads.forEach(a=>{a.t.offset.y=.75-.25*(i.td?2+(bl^a.r):a.r)});
  try{board(G.home,G.away,G.ot?'OT':'Q'+Math.min(4,G.q),fmt(G.clock),i.td?1+bl:0);const on=['pre','live','air','run','dead'].includes(ph)&&G.mode!=='pat';markM.visible=on;if(on){markM.position.x+=(G.los-markM.position.x)*(1-Math.exp(-5*dt));markMat.map.offset.x=(Math.max(1,Math.min(4,G.down))-1)*.25}}catch(e){}
  ft-=dt*(i.td?9:ph==='run'||ph==='air'?3:1);if(ft<0){ft=.18+Math.random()*.5;const s=Math.random()<.7?0:Math.random()<.5?1:2,S=SIDES[s],r=Math.random()*ROWS|0,u=(Math.random()-.5)*S.len,near=s||!i.ballPos?u:Math.max(-52,Math.min(52,i.ballPos.x-35+(Math.random()-.5)*46)),[x,z]=S.at(near,.3+r*DEEP);if(FL.length<14)FL.push({x,y:Y0+r*RISE+1.3,z:z+.3,t:0})}
  let n=0;for(let k=FL.length-1;k>=0;k--){const f=FL[k];f.t+=dt;if(f.t>.16){FL.splice(k,1);continue}o3.position.set(f.x,f.y,f.z);if(i.cam)o3.quaternion.copy(i.cam.quaternion);const s=f.t<.05?1.1:f.t<.1?2.3:.9;o3.scale.set(s,s,s);o3.updateMatrix();flashM.setMatrixAt(n++,o3.matrix)}flashM.count=n;flashM.instanceMatrix.needsUpdate=true}};
})();
