// Everything past the sidelines on a cold Tuesday night: city glow, trees, the bleachers, parked cars, a scoreboard that keeps score, mist in the floodlights.
// All of it is a handful of draw calls and one small shader, so phones hardly notice it. It only looks at the game, never changes it.
window.NIGHT=(function(){
const T3=THREE,{Vector3:V3}=T3,PI=Math.PI;let r=11;const rnd=()=>(r=r*16807%2147483647)/2147483647;
const CALM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const LAMPS=[[4,-20,12],[66,-20,12],[4,20,12],[66,20,12],[94,-17,15],[94,17,15]]; // x, z, height
let crowd,crowdO=[],heads,mothO=[],glow,shafts,mist,near,G_=[],board,boardS='',hop=0,flick=0,was=false,o=new T3.Object3D(),c=new T3.Color();
const tex=(w,h,f)=>{const k=document.createElement('canvas');k.width=w;k.height=h;f(k.getContext('2d'),w,h);const t=new T3.CanvasTexture(k);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=4;return t};
const add=(m,x,y,z)=>{m.position.set(x||0,y||0,z||0);return m};
function build(scn){
 // ---- the skyline, all the way round: stars, an orange glow low down, apartment blocks with a few windows lit, then trees
 const W=4096,H=512,sky=tex(W,H,g=>{
  const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'#070d1c');q.addColorStop(.45,'#101d36');q.addColorStop(.74,'#263350');q.addColorStop(.9,'#5b4a52');q.addColorStop(1,'#7d5a48');g.fillStyle=q;g.fillRect(0,0,W,H);
  for(let i=0;i<420;i++){const y=Math.pow(rnd(),1.5)*H*.6;g.fillStyle=`rgba(225,235,255,${.15+rnd()*.6*(1-y/H)})`;const s=rnd()<.1?2.6:1.5;g.fillRect(rnd()*W,y,s,s)}
  for(let layer=0;layer<2;layer++)for(let x=-20;x<W;){const w=46+rnd()*110,h=(layer?50:84)+rnd()*rnd()*(layer?90:150);if(rnd()<.8){g.fillStyle=layer?'#0f1626':'#1c2841';g.fillRect(x,H-h,w,h);if(rnd()<.3)g.fillRect(x+w*.3,H-h-9,w*.2,10);
   for(let a=x+7;a<x+w-9;a+=12)for(let b=H-h+9;b<H-34;b+=14)if(rnd()<(layer?.2:.13)){g.fillStyle=rnd()<.75?`rgba(255,205,130,${.3+rnd()*.55})`:`rgba(170,205,255,${.25+rnd()*.4})`;g.fillRect(a,b,5,7)}}x+=w+(layer?rnd()*50:4)}
  g.fillStyle='#ff4a3a';for(let i=0;i<7;i++)g.fillRect(rnd()*W,H-170-rnd()*30,3,3);
  for(let x=0;x<W;x+=9){const h=26+Math.sin(x*.011)*9+rnd()*17+(Math.sin(x*.0061+2)>.35?16:0);g.fillStyle=rnd()<.5?'#0b1614':'#0e1c18';g.beginPath();g.ellipse(x,H-h*.5,12+rnd()*9,h*.62,0,0,7);g.fill()}
  g.fillStyle='#0c1815';g.fillRect(0,H-14,W,14)});
 const cyl=new T3.Mesh(new T3.CylinderGeometry(135,135,52,40,1,true),new T3.MeshBasicMaterial({map:sky,side:T3.BackSide,depthWrite:false,fog:false}));cyl.renderOrder=-10;cyl.frustumCulled=false;scn.add(add(cyl,35,25,0));scn.background=new T3.Color('#070d1c');

 // ---- solid things: one instanced box mesh
 const B=[],N=[];let to=B;const box=(x,y,z,w,h,d,col,ry)=>to.push([x,y,z,w,h,d,col,ry||0]);
 for(const x0 of[14,35,56]){for(let i=0;i<3;i++){box(x0,.42+i*.5,-20.4-i*.95,15,.09,.55,'#a4acb2');box(x0,.2+i*.5,-20.85-i*.95,15,.05,.5,'#666e74');}for(const e of[-7,-2.4,2.4,7])box(x0+e,.6,-21.6,.09,1.2,2.6,'#4c5359');box(x0,2.35,-22.95,15,.07,.07,'#8b949a')} // bleachers
 const CARS=[[2,'#4a1f1c',0],[8.2,'#8d949c',1],[27,'#20334f',1],[32.6,'#cfd2d0',0],[47.5,'#22262b',1],[70,'#5b2a20',0],[76,'#38484a',1],[-6,'#8d949c',0]];
 CARS.forEach(([x,col])=>{const z=-28.4;box(x,.72,z,1.95,.72,4.6,col);box(x,1.3,z-.35,1.7,.6,2.4,'#2a3743');box(x,1.63,z-.35,1.62,.09,2.1,col);for(const a of[-.88,.88])for(const b of[-1.45,1.45])box(x+a,.36,z+b,.3,.7,.7,'#0b0d0f')});
 box(54.5,1.55,-28.6,2.5,2.6,5.6,'#2f6b68');box(54.5,2,-25.75,1.9,.9,.12,'#ffd98a');box(54.5,3.05,-25.3,2.7,.1,1.2,'#b5342a'); // the taco truck
 for(let z=-18.2;z<=18.3;z+=3.64)for(const x of[88,-18])box(x,1.25,z,.09,2.5,.09,'#7d848a');for(const x of[88,-18])box(x,2.5,0,.07,.07,36.4,'#7d848a');
 box(96,4,-4.6,.4,8,.4,'#4c545b');box(96,4,4.6,.4,8,.4,'#4c545b'); // scoreboard legs
 box(96.4,8.2,0,.5,6.2,14.6,'#141a1f');
 for(const[x,z,h]of LAMPS){to=z>0&&h===12?N:B;if(h>12){box(x,h/2,z,.38,h,.38,'#6b7278')}const zz=z,s=z>0?-1:1;box(x,h+.1,zz,h>12?.25:3.4,1.15,h>12?3.4:.25,'#565e65');for(let i=0;i<8;i++){const u=(i%4-1.5)*.8,v=i<4?.3:-.25;h>12?box(x-.16,h+.1+v,zz+u,.08,.42,.62,'#ffffff'):box(x+u,h+.1+v,zz+s*.16,.62,.42,.08,'#ffffff')}}
 const boxes=B=>{const m=new T3.InstancedMesh(new T3.BoxGeometry(1,1,1),new T3.MeshLambertMaterial({emissive:'#0b1016'}),B.length);B.forEach((b,i)=>{o.position.set(b[0],b[1],b[2]);o.scale.set(b[3],b[4],b[5]);o.rotation.set(0,b[7],0);o.updateMatrix();m.setMatrixAt(i,o.matrix);c.set(b[6]);if(b[6]==='#ffffff')c.setRGB(3,3,2.8);else if(b[6]==='#ffd98a')c.setRGB(2.4,1.7,.8);m.setColorAt(i,c)});m.frustumCulled=false;scn.add(m);return m};boxes(B);near=[boxes(N)];

 // ---- friends and family in the bleachers, in coats
 const COAT=['#7a3b2e','#2f4668','#5d6a4a','#8a8577','#39343f','#a8752f','#46606a','#b7b0a0'],SKIN=['#d9a27a','#7d4b2c','#55331f','#a86a40','#e2b08c'];
 for(const x0 of[14,35,56])for(let i=0;i<3;i++)for(let k=0;k<9;k++)if(rnd()<.42)crowdO.push([x0-6.6+k*1.65+(rnd()-.5)*.5,.47+i*.5,-20.4-i*.95,rnd()*6.28,COAT[rnd()*8|0],SKIN[rnd()*5|0]]);
 const cap=new T3.LatheGeometry([[0,0],[.22,.04],[.27,.3],[.25,.62],[.17,.84],[0,.92]].map(q=>new T3.Vector2(q[0],q[1])),8);crowd=new T3.InstancedMesh(cap,new T3.MeshLambertMaterial(),crowdO.length);heads=new T3.InstancedMesh(new T3.SphereGeometry(.145,8,6),new T3.MeshLambertMaterial(),crowdO.length);
 crowdO.forEach((p,i)=>{crowd.setColorAt(i,c.set(p[4]));heads.setColorAt(i,c.set(p[5]))});crowd.frustumCulled=heads.frustumCulled=false;scn.add(crowd,heads);seat(0);

 // ---- light you can see: lamp glare, headlights, shafts with mist moving through them
 const soft=tex(64,64,(g,w)=>{const q=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.12,'rgba(255,255,255,.55)');q.addColorStop(.4,'rgba(255,255,255,.13)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,w,w)});
 const spr=(x,y,z,s,col,a)=>{G_.push([x,y,z,s,new T3.Color(col),a])};
 LAMPS.forEach(([x,z,h])=>spr(x,h+.1,z,h>12?15:13,'#d5e4ff',.8));
 CARS.forEach(([x,,on])=>{if(on)for(const a of[-.65,.65])spr(x+a,.75,-25.9,2.6,'#ffe9bd',.7)});spr(54.5,2,-25.2,6,'#ffb65a',.4);
 shafts=new T3.ShaderMaterial({transparent:true,depthWrite:false,side:T3.DoubleSide,blending:T3.AdditiveBlending,uniforms:{t:{value:0},k:{value:1}},
  vertexShader:'varying vec2 u;varying vec3 w,n;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:'uniform float t,k;varying vec2 u;varying vec3 w,n;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float s(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}\nvoid main(){float e=abs(dot(normalize(cameraPosition-w),normalize(n)));float m=s(w.xy*vec2(.22,.4)+vec2(t*.22,-t*.05))*.6+s(w.zy*vec2(.55,.8)+vec2(-t*.3,t*.07))*.4;gl_FragColor=vec4(.72,.83,1.,k*.15*pow(e,2.2)*pow(u.y,1.9)*(.35+m));}'});
 const cone=new T3.CylinderGeometry(0,1,1,24,1,true);cone.translate(0,-.5,0);
 LAMPS.forEach(([x,z,h])=>{const M=new T3.Mesh(cone,shafts),to=new V3(h>12?72:x+(x<35?9:-9),0,z*.12),d=to.sub(new V3(x,h,z)),l=d.length();M.scale.set(l*.34,l,l*.34);M.quaternion.setFromUnitVectors(new V3(0,-1,0),d.normalize());M.position.set(x,h,z);M.renderOrder=7;M.frustumCulled=false;if(z>0&&h===12)near.push(M);scn.add(M)});
 // a low bank of mist past the far end zone and behind the fence
 const mt=tex(512,128,(g,w,h)=>{for(let i=0;i<46;i++){const x=rnd()*w,y=h*.62+rnd()*h*.24,R=24+rnd()*36;for(const a of[-w,0,w]){const q=g.createRadialGradient(x+a,y,0,x+a,y,R);q.addColorStop(0,'rgba(190,210,235,.16)');q.addColorStop(1,'rgba(190,210,235,0)');g.fillStyle=q;g.fillRect(0,0,w,h)}}g.globalCompositeOperation='destination-in';const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(.6,'#000');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,w,h)});mt.wrapS=T3.RepeatWrapping;
 const mm=new T3.MeshBasicMaterial({map:mt,transparent:true,depthWrite:false,opacity:.6,side:T3.DoubleSide});mist=mt;const a=new T3.Mesh(new T3.PlaneGeometry(300,9),mm);a.rotation.y=-PI/2;a.renderOrder=5;scn.add(add(a,104,3,0));const b=new T3.Mesh(new T3.PlaneGeometry(300,7),mm);b.renderOrder=5;scn.add(add(b,35,2.2,-33));
 // moths round the lamps
 for(let i=0;i<48;i++)mothO.push([i%6,rnd()*6.3,1+rnd()*2.2,.6+rnd()*1.6,rnd()*6.3]);
 glow=new T3.InstancedMesh(new T3.PlaneGeometry(1,1),new T3.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false,blending:T3.AdditiveBlending}),G_.length+mothO.length);glow.setColorAt(0,c);glow.frustumCulled=false;glow.renderOrder=8;scn.add(glow);
 // ---- scoreboard
 const st=tex(512,224,()=>{});board=st;const S=new T3.Mesh(new T3.PlaneGeometry(14,5.8),new T3.MeshBasicMaterial({map:st}));S.rotation.y=-PI/2;scn.add(add(S,96.1,8.2,0));paint()}
function paint(){const s=[G.home,G.away,G.ot?'OT':'Q'+Math.min(4,G.q||1),fmt(G.clock||0)].join('|');if(s===boardS)return;boardS=s;const[a,b,q,t]=s.split('|'),k=board.image,g=k.getContext('2d'),F=(w,p)=>`${w} ${p}px "Barlow Condensed","Arial Narrow",sans-serif`;
 g.fillStyle='#0b1014';g.fillRect(0,0,512,224);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#25427c';g.fillRect(12,52,132,160);g.fillStyle='#a5281f';g.fillRect(368,52,132,160);
 g.fillStyle='#d8d6cc';g.font=F(600,34);g.fillText('HOME',78,29);g.fillText('AWAY',434,29);g.fillStyle='#f5c518';g.font=F(800,40);g.fillText(q,256,56);g.fillStyle='#fff';g.font=F(800,132);g.fillText(a||0,78,138);g.fillText(b||0,434,138);g.fillStyle='#ffb52e';g.font=F(800,92);g.fillText(t,256,142);board.needsUpdate=true}
function seat(t){crowdO.forEach((p,i)=>{const j=hop*Math.abs(Math.sin(t*7+p[3]))*.42,up=hop*.28,l=Math.sin(t*.7+p[3])*.05;o.position.set(p[0]+l,p[1]+j+up,p[2]);o.scale.set(1,1,1);o.rotation.set(0,0,l);o.updateMatrix();crowd.setMatrixAt(i,o.matrix);o.position.y+=1.05;o.updateMatrix();heads.setMatrixAt(i,o.matrix)});crowd.instanceMatrix.needsUpdate=heads.instanceMatrix.needsUpdate=true}
let n=0;const isNear=L=>L[1]>0&&L[2]===12;
// returns how bright the floodlights are: they stutter for half a second on a touchdown, then settle
function update(dt,t,td,cam){if(!board)return 1;if(td&&!was)flick=CALM?0:.75;was=td;flick=Math.max(0,flick-dt);hop+=((td?1:0)-hop)*(1-Math.exp(-(td?5:1.6)*dt));
 const f=flick>0?(Math.sin(flick*41)>.1?1.12:.72):1;shafts.uniforms.t.value=t;shafts.uniforms.k.value=f*(td?1.35:1);mist.offset.x=t*.006;
 n++;if(hop>.01||n%4===0)seat(t);if(n%8===0)paint();
 const low=cam.position.y<14;near.forEach(m=>m.visible=low);o.quaternion.copy(cam.quaternion);const put=(i,x,y,z,s)=>{o.position.set(x,y,z);o.scale.setScalar(s);o.updateMatrix();glow.setMatrixAt(i,o.matrix)};
 G_.forEach((g,i)=>{put(i,g[0],g[1],g[2],g[3]);glow.setColorAt(i,c.copy(g[4]).multiplyScalar(g[5]*(i<LAMPS.length?f*(1+.04*Math.sin(t*2.1+i*2))*(low||!isNear(LAMPS[i])?1:0):1)))});
 mothO.forEach((m,i)=>{const L=LAMPS[m[0]],a=t*m[3]+m[1],k=G_.length+i;put(k,L[0]+Math.cos(a)*m[2]+Math.sin(t*5+m[4])*.2,L[2]+Math.sin(a*1.7+m[4])*1.3+Math.sin(t*7+m[1])*.15,L[1]*.97+Math.sin(a)*m[2]*.8,.34);glow.setColorAt(k,low||!isNear(L)?c.setRGB(.9,.85,.7):c.setRGB(0,0,0))});
 glow.instanceMatrix.needsUpdate=true;glow.instanceColor.needsUpdate=true;return f}
return{build,update,paint:()=>{boardS='';if(board)paint()}}})();
