// The place: a public beach on a warm night. Moon and stars, a glowing tide, bonfires, string lights, a pier and a ferris wheel.
// field.js calls WORLD.build once and WORLD.update every frame. World units are yards: x = downfield, z = across, y = up.
// The near side (z > 14) stays low and open: the side camera looks in over it. Everything here is scenery and never touches the rules.
(function(){
const T3=THREE,{Vector3:V3,Color}=T3,PI=Math.PI,CALM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const SHORE=-20.4,SEAX=140,MOON=new V3(1,.155,-.37).normalize(),SAND='#8d8a86',HAZE=new Color('#1f4a5c'),INDIGO=new Color('#070a20'),MID=new Color('#101c42');
const WHEEL={x:124,y:15.5,z:19,r:13},FIRES=[[13,-17],[57,-17]],TORCH=[[-11.2,-14.2],[81.2,-14.2],[81.2,14.2],[-11.2,14.2]];
let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)];
const U={t:{value:0},px:{value:400},vp:{value:new T3.Vector2(800,400)},fire:{value:1},fw:{value:-1},cam:{value:new V3()},moon:{value:MOON},haze:{value:HAZE},flash:{value:new V3()}};
let scn,ren,wheel,cabs,clock=0,wasTd=false,tdT=99,flare=0;
const m4=new T3.Matrix4(),q4=new T3.Quaternion(),e4=new T3.Euler(),v1=new V3(),v2=new V3(),v3=new V3(),tc=new Color();
const NOISE='float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\n';

// ===== many small solids, one mesh =====
function bag(){const pos=[],nor=[],col=[],idx=[];return{
 add(g,m,c){const p=g.attributes.position,n=g.attributes.normal,b=pos.length/3;tc.set(c);const nm=m.clone().invert().transpose();
  for(let i=0;i<p.count;i++){v1.fromBufferAttribute(p,i).applyMatrix4(m);pos.push(v1.x,v1.y,v1.z);v1.fromBufferAttribute(n,i).transformDirection(nm);nor.push(v1.x,v1.y,v1.z);col.push(tc.r,tc.g,tc.b)}
  if(g.index)for(let i=0;i<g.index.count;i++)idx.push(b+g.index.getX(i));else for(let i=0;i<p.count;i++)idx.push(b+i)},
 box(x,y,z,w,h,d,c,ry,rx,rz){m4.compose(v2.set(x,y,z),q4.setFromEuler(e4.set(rx||0,ry||0,rz||0,'YXZ')),v3.set(w,h,d));this.add(BOX,m4,c)},
 rod(a,b,r,c,r2){v2.fromArray(b).sub(v3.fromArray(a));const l=v2.length();q4.setFromUnitVectors(v1.set(0,1,0),v2.divideScalar(l));m4.compose(v3.addScaledVector(v2,l/2),q4,v2.set(1,l,1));this.add(new T3.CylinderGeometry(r2==null?r:r2,r,1,6,1),m4,c)},
 ball(x,y,z,r,c,sy){m4.compose(v2.set(x,y,z),q4.identity(),v3.set(r,r*(sy||1),r));this.add(ORB,m4,c)},
 mesh(mat){const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T3.Float32BufferAttribute(nor,3));g.setAttribute('color',new T3.Float32BufferAttribute(col,3));g.setIndex(idx);const m=new T3.Mesh(g,mat);m.frustumCulled=false;return m}}}
const BOX=new T3.BoxGeometry(1,1,1),ORB=new T3.SphereGeometry(1,8,6);
// every bulb in the place is one cloud of points: a hot core and a soft halo
const bulbs=[];const bulb=(x,y,z,s,c,ph)=>bulbs.push([x,y,z,s,c,ph||0]);
// (drawn as small quads that face the screen, sized in pixels)
const CO=[-1,-1,1,-1,1,1,-1,1];
function points(list,vert,frag,kin){const n=list.length,p=new Float32Array(n*12),c=new Float32Array(n*12),d=new Float32Array(n*8),o=new Float32Array(n*8),k=kin&&new Float32Array(n*16),ix=new Uint32Array(n*6);
 list.forEach((b,i)=>{tc.set(b[4]);for(let j=0;j<4;j++){const v=i*4+j;p.set([b[0],b[1],b[2]],v*3);c.set([tc.r,tc.g,tc.b],v*3);d.set([b[3],b[5]],v*2);o.set([CO[j*2],CO[j*2+1]],v*2);if(k)for(let q=0;q<4;q++)k[v*4+q]=kin[i*4+q]}const v=i*4;ix.set([v,v+1,v+2,v,v+2,v+3],i*6)});
 const g=new T3.BufferGeometry(),A=(n,a,z)=>g.setAttribute(n,new T3.BufferAttribute(a,z));A('position',p,3);A('col',c,3);A('d',d,2);A('co',o,2);if(k)A('k',k,4);g.setIndex(new T3.BufferAttribute(ix,1));
 vert='attribute vec2 co;uniform vec2 vp;varying vec2 pc;'+vert.replace(/gl_PointSize=([^;]+);/,'float ps_=$1;pc=co*.5+.5;gl_Position.xy+=co*ps_/vp*gl_Position.w;');frag='varying vec2 pc;'+frag.replace(/gl_PointCoord/g,'pc');
 const m=new T3.Mesh(g,new T3.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T3.DoubleSide,blending:T3.AdditiveBlending,vertexShader:vert,fragmentShader:frag}));m.frustumCulled=false;m.renderOrder=5;return m}
const BULBF='varying vec3 vc;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float k=pow(1.-r,2.6)*.62+smoothstep(.34,.16,r);gl_FragColor=vec4(vc*k+vec3(.8)*smoothstep(.2,.04,r)*vc,1.);\n#include <colorspace_fragment>\n}';
const BULBV='attribute vec3 col;attribute vec2 d;uniform float t,px;varying vec3 vc;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float s=d.x*px/-p.z;gl_PointSize=clamp(s,2.6,90.);vc=col*min(1.,s/2.6+.25)*(.9+.1*sin(t*2.1+d.y*7.));}';

// ===== sky =====
function sky(){
 const s=new T3.Mesh(new T3.SphereGeometry(150,32,20),new T3.ShaderMaterial({uniforms:Object.assign({ind:{value:INDIGO},mid:{value:MID}},U),side:T3.BackSide,depthWrite:false,depthTest:false,
  vertexShader:'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:'uniform vec3 ind,mid,haze,moon,flash;uniform float t;varying vec3 v;'+NOISE+`void main(){vec3 d=normalize(v);float e=max(0.,d.y);
   vec3 c=mix(haze,mid,smoothstep(0.,.17,e));c=mix(c,ind,smoothstep(.12,.55,e));
   float a=acos(clamp(dot(d,moon),-1.,1.));float near=exp(-a*5.);c+=vec3(.16,.27,.36)*near*.85+vec3(.5,.62,.7)*exp(-a*26.)*.5;
   c+=vec3(.30,.13,.06)*exp(-e*16.)*smoothstep(.55,1.,d.x)*smoothstep(-.25,.2,d.z)*.8; // the town's glow behind the wheel
   vec2 q=vec2(atan(d.z,d.x)*5.,e*34.);float cl=vn(q+vec2(t*.012,0.))*.6+vn(q*2.7+vec2(t*.02,3.))*.3+vn(q*6.)*.12;cl=smoothstep(.5,.86,cl)*smoothstep(.015,.06,e)*smoothstep(.42,.16,e);
   c=mix(c,mix(vec3(.030,.052,.10),vec3(.34,.44,.52),near*1.15),cl*.62);
   float R=.047;if(a<R*1.1){vec3 r=normalize(cross(moon,vec3(0,1,0))),u=cross(r,moon);vec2 m=vec2(dot(d,r),dot(d,u))/R;float l=length(m);float cr=smoothstep(.42,.72,vn(m*2.1+4.))*.34+vn(m*6.)*.13;
    vec3 mc=vec3(1.,.95,.83)*(1.02-cr)*(1.-.16*l*l);c=mix(c,mc,smoothstep(1.03,.96,l)*(1.-cl*.28));}
   c+=flash*(.05+.22*exp(-e*5.));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`}));s.frustumCulled=false;s.renderOrder=-20;scn.add(s);
 const L=[];for(let i=0;i<620;i++){const a=rnd()*2*PI,y=.05+rnd()*.95*rnd()+.02,r=Math.sqrt(Math.max(0,1-y*y));v1.set(Math.cos(a)*r,y,Math.sin(a)*r);if(v1.dot(MOON)>.985)continue;const b=Math.pow(rnd(),5);L.push([v1.x*150,y*150,v1.z*150,1.1+b*2.3,pick(['#cfe0ff','#fff3dc','#ffffff','#bcd4ff']),rnd()*9])}
 const st=points(L,'attribute vec3 col;attribute vec2 d;uniform float t,px;varying vec3 vc;void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;gl_PointSize=d.x*max(1.,px/420.)*1.25;vc=col*(.34+.22*d.x)*(.8+.2*sin(t*(1.+d.y*.2)+d.y*9.))*smoothstep(4.,34.,position.y);}','varying vec3 vc;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vc*smoothstep(1.,.2,r),1.);\n#include <colorspace_fragment>\n}');st.material.depthTest=false;st.renderOrder=-19;scn.add(st);
 return[s,st]}
let dome;

// ===== sand, wet sand and the sea: one sheet. s is how far out to sea a spot is =====
function shore(){
 const mat=new T3.MeshLambertMaterial({color:SAND});mat.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:U.t,uMoon:U.moon,uHaze:U.haze,uFlash:U.flash});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform float uT;uniform vec3 uMoon,uHaze,uFlash;\n'+NOISE).replace('#include <color_fragment>',`#include <color_fragment>
   vec2 g=vW.xz;float far_=length(vW-cameraPosition),lod=1./(1.+far_*far_*.0004);
   float bay=vn(g*vec2(.045,.03))*2.6-1.3;float a1=${(SHORE).toFixed(1)}-g.y+bay-1.6*exp(-pow((g.x-13.)/8.,2.))-1.6*exp(-pow((g.x-57.)/8.,2.))-1.2*exp(-pow((g.x-35.)/6.,2.)),b1=g.x-${SEAX.toFixed(1)}+bay*2.;float sd=max(a1,b1)+max(0.,6.-abs(a1-b1))*max(0.,6.-abs(a1-b1))/24.;
   float al=vn(g*vec2(.11,.09));float edge=-1.6+1.5*sin(uT*.42+al*5.)+al*1.2;float o=sd-edge; // o>0: under water right now
   float wet=smoothstep(-5.5,-1.2,o)*(1.-step(0.,o));
   float rp=vn(g*vec2(.9,2.3)+vn(g*.7)*2.),gr=vn(g*9.),bl=vn(g*.16);
   float tex=.74+.2*bl+.2*(rp-.5)*lod+.22*(gr-.5)*lod+.12;
   // the trampled, raked sand of the field carries on past the lines and thins out into the beach
   vec2 co=max(abs(g-vec2(35.,0.))-vec2(44.,13.),0.);float ct=smoothstep(21.,1.,length(co)+(vn(g*.33)-.5)*9.);ct*=ct*(3.-2.*ct);
   float rk=vn(vec2(g.x*2.6+g.y*.9+vn(g*.5)*2.,g.y*.8-g.x*.3)),ft=smoothstep(.8,.92,vn(g*2.1+7.))*.22;
   diffuseColor.rgb=mix(diffuseColor.rgb*tex,vec3(.55,.425,.255)*(.8+.16*bl+(.3*(rk-.5)+.2*(gr-.5)-ft)*lod+.12),ct)*(1.-.62*wet);
  `).replace('#include <opaque_fragment>',`
   vec3 vd=normalize(vW-cameraPosition);float dk=smoothstep(60.,215.,far_);
   float fq=1./(1.+far_*.018);vec2 w=vec2(0.);
   w+=vec2(.55,.8)*cos(dot(g,vec2(.55,.8))*.9+uT*1.3)*.10;w+=vec2(-.35,.94)*cos(dot(g,vec2(-.35,.94))*1.7+uT*1.7+al*3.)*.10;w+=(vec2(vn(g*1.9+uT*.45),vn(g*1.9-uT*.4+7.))-.5)*.62*mix(.55,1.,fq);
   vec3 n=normalize(vec3(-w.x,1.35,-w.y));vec3 rf=reflect(vd,n);rf.y=abs(rf.y);
   float fr=.05+.95*pow(1.-max(0.,dot(-vd,n)),4.);
   vec3 skyc=mix(uHaze,vec3(.012,.024,.07),smoothstep(0.,.45,rf.y));
   float md=max(0.,dot(rf,uMoon));float glit=pow(md,140.)*.8+pow(md,900.)*5.;float az=dot(normalize(vd.xz),normalize(uMoon.xz));float path=smoothstep(.988,.9998,az);
   glit+=path*smoothstep(.56,.8,vn(g*vec2(.5,1.3)+vec2(uT*.7,uT*.3)))*(.75+dk);
   vec3 deep=mix(vec3(.010,.105,.125),vec3(.004,.022,.055),smoothstep(0.,26.,o));
   vec3 sea=deep+skyc*fr*.7+vec3(.80,.90,.86)*glit*.8;
   // sets rolling in: each one glows along its front and leaves lace behind it
   float wob=vn(g*vec2(.07,.05)+3.)*2.6+vn(g*vec2(.3,.22))*.7;float ph=(o+uT*1.15)/6.4+wob*.32;float f=fract(ph),id=floor(ph);
   float amp=smoothstep(34.,3.,o)*smoothstep(-.2,2.4,o)*(.35+.65*smoothstep(.34,.62,vn(vec2(g.x*.045+id*7.3,g.y*.03+id*3.1))));
   float lace=smoothstep(.42,.75,vn(g*2.1+vec2(0.,uT*.3))*.62+vn(g*5.3)*.4);
   float front=smoothstep(0.,.05,f)*smoothstep(.17,.05,f),tail=smoothstep(.03,.12,f)*smoothstep(.75,.12,f)*lace;
   vec3 bio=vec3(.03,.86,.88);sea+=bio*amp*(front*(.55+.8*vn(g*3.+uT))+tail*.42)+vec3(.55,.72,.74)*amp*front*lace*.65;sea-=vec3(.004,.02,.03)*amp*smoothstep(1.,.86,f);
   float lip=smoothstep(.75,.0,abs(o-.28));sea+=(vec3(.42,.62,.64)*lace+bio*.55)*lip;
   float spk=step(.985,h21(floor(g*5.)))*smoothstep(.4,1.,sin(uT*2.+h21(floor(g*5.)+3.)*40.));sea+=bio*spk*lod*smoothstep(16.,0.,o)*.8;
   sea+=uFlash*(.05+fr*.3);sea=mix(sea,uHaze*(1.+path*1.3),dk*.86);
   vec3 rfw=reflect(vd,vec3(0.,1.,0.));float fw=.08+.7*pow(1.-max(0.,-vd.y),3.);vec3 wetc=mix(uHaze*1.15,vec3(.03,.05,.12),smoothstep(0.,.6,rfw.y))+vec3(.75,.82,.76)*pow(max(0.,dot(rfw,uMoon)),50.)*1.2+uFlash*.3;
   outgoingLight+=wetc*wet*fw+bio*wet*smoothstep(-1.5,0.,o)*.10*lace;
   float spk2=step(.9965,h21(floor(g*7.)+9.));outgoingLight+=bio*spk2*wet*(.5+.5*sin(uT*1.6+h21(floor(g*7.))*30.))*.9*lod;
   outgoingLight=mix(outgoingLight,uHaze*.75,smoothstep(110.,240.,far_)*.8);outgoingLight+=uFlash*.05;
   outgoingLight=mix(outgoingLight,sea,smoothstep(-.12,.12,o));
   #include <opaque_fragment>`)};
 const m=new T3.Mesh(new T3.PlaneGeometry(760,620),mat);m.rotation.x=-PI/2;m.position.set(120,-.05,-40);m.receiveShadow=true;m.renderOrder=-5;scn.add(m)}
// dunes along the near side, too far back and too low to get in the side camera's way
const dune=(x,z)=>{const u=clamp01((z-26)/16),r=Math.sin(x*.11)*.5+Math.sin(x*.043+z*.09)*.8+Math.sin(z*.21+x*.05)*.5;return u*u*(3-2*u)*(2.6+r)-.12},clamp01=x=>Math.max(0,Math.min(1,x));
function dunes(){const g=new T3.PlaneGeometry(250,56,84,18);g.rotateX(-PI/2);g.translate(30,0,52);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setY(i,dune(x,p.getZ(i))*clamp01((150-x)/30))}g.computeVertexNormals();const m=new T3.Mesh(g,new T3.MeshLambertMaterial({color:'#7d7a78'}));scn.add(m);
 // grass on them, in tufts
 const b=[],ix=[];for(let k=0;k<7;k++){const a=k*.9,l=.7+k%3*.25,x=Math.cos(a),z=Math.sin(a),n=b.length/3;b.push(-z*.045,0,x*.045,z*.045,0,-x*.045,x*l*.55,l,z*l*.55);ix.push(n,n+1,n+2)}
 const tg=new T3.BufferGeometry();tg.setAttribute('position',new T3.Float32BufferAttribute(b,3));tg.setIndex(ix);tg.computeVertexNormals();const N=360,I=new T3.InstancedMesh(tg,new T3.MeshLambertMaterial({color:'#5f7358',side:T3.DoubleSide}),N);for(let i=0;i<N;i++){const x=rr(-40,132),z=30+rnd()*rnd()*40,s=rr(.8,1.7);m4.compose(v1.set(x,dune(x,z)-.05,z),q4.setFromEuler(e4.set(0,rnd()*7,0)),v2.set(s,s*rr(.7,1.1),s));I.setMatrixAt(i,m4)}I.frustumCulled=false;scn.add(I)}

// ===== the people and things on the beach =====
const SKIN=['#7d4b2c','#d9a27a','#a86a40','#55331f','#e2b08c'],SHIRT=['#e0573f','#2f8f9a','#e9c25a','#efe8da','#6a55a8','#3a5f9c','#d97fa0'],HAIR=['#120e0c','#4a3020','#17110e','#a8713a'];
function person(B,x,z,h,o){o=o||{};const s=Math.sin(h),c=Math.cos(h),P=(l,y,f)=>[x+c*l+s*f,y+(o.y||0),z-s*l+c*f],sk=pick(SKIN),sh=pick(SHIRT),pt=pick(['#23304a','#3b3a40','#c9b48c','#7a3f36']);
 const k=o.stand?0:1,hip=k?.42:.98; // sitting on a log, or up on their feet
 B.rod(P(0,hip-.06,0),P(0,hip+.62,k?.1:0),.2,sh,.25);B.rod(P(0,hip+.6,.08),P(0,hip+.78,.1),.08,sk);const H=P(0,hip+.93,.12);B.ball(H[0],H[1],H[2],.155,sk,1.2);const R=P(0,hip+1.0,.07);B.ball(R[0],R[1],R[2],.165,pick(HAIR),1);
 for(const d of[-1,1]){if(k){B.rod(P(d*.12,hip,.05),P(d*.17,hip+.1,.52),.1,pt,.085);B.rod(P(d*.17,hip+.1,.52),P(d*.16,.05,.6),.07,sk,.05)}else{B.rod(P(d*.11,hip,0),P(d*.13,.5,.03),.1,pt,.08);B.rod(P(d*.13,.5,.03),P(d*.13,.02,0),.07,sk,.05)}
  const up=o.up&&d>0;B.rod(P(d*.27,hip+.52,.08),P(d*.34,hip+(up?.8:.26),.2),.06,sh,.05);B.rod(P(d*.34,hip+(up?.8:.26),.2),P(d*(up?.3:.18),hip+(up?1.15:.3),.45),.05,sk,.04);if(up){const C=P(.3,hip+1.2,.47);B.box(C[0],C[1],C[2],.1,.17,.1,'#d8452f')}}}
function board(B,x,z,h,c1,c2,lean){const n=9;for(let i=0;i<n;i++){const u=i/(n-1),w=.62*Math.pow(Math.sin(PI*(.06+u*.9)),.55),y=.05+u*2.3;B.box(x+Math.sin(h)*lean*u,y,z+Math.cos(h)*lean*u,w,2.3/n+.03,.07,i===4||i===5?c2:c1,h)}}
function palm(B,x,z,H,lean,dir){let p=[x,-.1,z],r=.27;const n=6,dx=Math.cos(dir),dz=Math.sin(dir);for(let i=0;i<n;i++){const u=(i+1)/n,q=[x+dx*lean*Math.pow(u,1.7),H*u,z+dz*lean*Math.pow(u,1.7)];B.rod(p,q,r,i%2?'#3a332f':'#443b34',r-.022);p=q;r-=.022}
 const F=11;for(let k=0;k<F;k++){const a=k/F*2*PI+rnd()*.4,L=rr(3.1,4.1),up=rr(.15,.75),S=7,ca=Math.cos(a),sa=Math.sin(a),pos=[],ix=[];
  for(let i=0;i<=S;i++){const u=i/S,o=L*u*(1-.14*u),y=up*2.1*u-3.1*u*u,w=(.1+1.02*Math.sin(PI*Math.min(1,.12+u*.88)))*.58*(i%2?1:.66);for(const s of[-1,0,1])pos.push(p[0]+ca*o-sa*w*s,p[1]+y-(s?w*.55:0),p[2]+sa*o+ca*w*s);if(i){const b=i*3;for(const j of[0,1])ix.push(b-3+j,b-2+j,b+j,b-2+j,b+1+j,b+j)}}
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();B.add(g,m4.identity(),k%3?'#1f3a30':'#2b5140')}}
const glows=[]; // pools of light on the sand: x, z, radius, colour, strength, flicker
function camp(B,[x,z],i){for(let k=0;k<6;k++){const a=k/6*2*PI;B.rod([x+Math.cos(a)*.75,.06,z+Math.sin(a)*.75],[x+Math.cos(a)*.08,.75,z+Math.sin(a)*.08],.1,'#3a241a',.07)}for(let k=0;k<12;k++){const a=k/12*2*PI;B.ball(x+Math.cos(a)*1.05,.06,z+Math.sin(a)*1.05,rr(.15,.22),pick(['#6a6664','#7d7773','#57524f']),.75)}
 const seats=i?[[2.5,.12],[2.5,3.05],[2.3,-1.3]]:[[2.5,.02],[2.5,3.2],[2.3,-1.9]];
 seats.forEach(([r,a],j)=>{const cx=x+Math.cos(a)*r,cz=z+Math.sin(a)*r,tx=-Math.sin(a),tz=Math.cos(a);B.rod([cx-tx*1.1,.22,cz-tz*1.1],[cx+tx*1.1,.22,cz+tz*1.1],.23,'#5b4534',.21);for(const d of j===2?[0]:[-.5,.5]){const px=cx+tx*d,pz=cz+tz*d;person(B,px,pz,Math.atan2(x-px,z-pz),{up:j===0&&d>0})}});
 person(B,x+(i?-4.3:4.4),z+.7,Math.atan2(i?.6:-.6,1),{stand:1,up:1});
 B.box(x+(i?4.2:-4.1),.28,z+1.2,.95,.5,.6,i?'#2f7fb0':'#c8442f',.3);B.box(x+(i?4.2:-4.1),.57,z+1.2,.99,.1,.64,'#e9e4d8',.3);
 const s=i?-1:1;board(B,x+s*5,z-.6,.3*s,'#e8dcc0','#e0573f',.25);board(B,x+s*5.9,z-.9,-.1,'#2f9c98','#efe8da',.3);board(B,x+s*6.7,z-.5,.2,'#e9b13f','#3a4f8c',.25);
 glows.push([x,z,8.5,'#ff8a34',.46,1],[x,z,3.4,'#ffc070',.55,1])}
function guard(B,x,z){const W='#dfe0da',R='#c23a2c';for(const a of[-1,1])for(const b of[-1,1])B.rod([x+a*1.5,0,z+b*1.3],[x+a*1.15,2.1,z+b*1.05],.1,W);B.rod([x-1.4,.5,z+1.3],[x+1.2,1.9,z+1.1],.05,W);B.rod([x+1.4,.5,z+1.3],[x-1.2,1.9,z+1.1],.05,W);
 B.box(x,2.15,z+.2,3.4,.14,3.2,W);B.box(x,3.1,z-.35,2.5,1.8,1.9,R);B.box(x,3.05,z+.62,2.52,.5,.06,W);B.box(x,4.15,z,3.3,.16,3.1,W,0,.1);B.box(x,2.75,z+1.75,3.4,.09,.07,W);for(const a of[-1.65,0,1.65])B.box(x+a,2.5,z+1.75,.07,.6,.07,W);
 for(let i=0;i<9;i++)B.box(x-2.1-i*.36,2.05-i*.235,z+.7,.4,.08,1.1,'#b9b4a8',0,0,.58);B.rod([x+1.4,4.2,z-1.2],[x+1.4,6.3,z-1.2],.05,W);B.box(x+1.95,5.95,z-1.2,1.05,.6,.03,'#f0b429');bulb(x,3.9,z+1.35,1.15,'#ffd9a0');glows.push([x,z+3,5,'#ffcf8a',.16,0])}
function strings(B){const N=12,x0=-12,dx=96/N;for(let i=0;i<=N;i++){const x=x0+i*dx;B.rod([x,-.1,-15.9],[x,4.6,-15.9],.075,'#4d4038',.055);B.ball(x,4.65,-15.9,.1,'#6a5a4c');glows.push([x+dx/2,-15.6,7,'#ffbf6e',.11,0]);if(i===N)break;let p=[x,4.55,-15.9];const S=9;for(let k=1;k<=S;k++){const u=k/S,q=[x+dx*u,4.55-1.15*4*u*(1-u),-15.9];B.rod(p,q,.018,'#2a2422');if(k<S)bulb(q[0],q[1]-.1,q[2],.78,k%3===1?'#ffb45c':k%3?'#ffd08a':'#ff9b52',i+k);p=q}}}
function pier(B,E){const x=112,W=6,z0=-6,z1=-104;for(let z=z0;z>z1;z-=2.4)B.box(x,2.05,z-1.2,W,.2,2.3,(Math.round(z/2.4)%2)?'#5d5047':'#52463f');for(const s of[-1,1]){B.box(x+s*W/2,1.8,(z0+z1)/2,.25,.4,z0-z1,'#3a322e');B.box(x+s*W/2,3.05,(z0+z1)/2,.1,.1,z0-z1,'#6a5c50')}
 for(let z=z0-3;z>z1;z-=7){for(const s of[-1,1]){B.rod([x+s*2.7,-1.5,z],[x+s*2.6,2,z],.24,'#2d2724');B.rod([x+s*3,2,z],[x+s*3,5.2,z],.06,'#4a3f38')}B.rod([x-2.7,.2,z],[x+2.7,1.7,z],.09,'#2d2724');
  for(const s of[-1,1])for(let k=0;k<7;k++){const u=k/7;bulb(x+s*3,5.1-.95*4*u*(1-u),z-7*u,1.02,k?'#ffc46e':'#fff0cc',k+z)}
  if(z<SHORE)glows.push([x-5,z-3,5.2,'#e59a4c',.2,2])}
 // the pavilion at the end
 B.box(x,4.1,z1-4,9.5,4,9,'#3f3a44');E.box(x-4.8,4,z1-4,.08,2.1,7.4,'#ffbe6a');E.box(x,4,z1+.55,7.4,2.1,.08,'#ffbe6a');for(let k=-3;k<=3;k++)B.box(x-4.86,4,z1-4+k*1.2,.08,2.2,.14,'#2c2830');m4.compose(v1.set(x,7.6,z1-4),q4.setFromEuler(e4.set(0,PI/4,0)),v2.set(1,1,1));B.add(new T3.CylinderGeometry(.6,7.6,3.2,4,1),m4,'#7c3a34');B.rod([x,9,z1-4],[x,12,z1-4],.09,'#d8d0c0');bulb(x,12.2,z1-4,2.6,'#ff5a48');for(let k=0;k<9;k++)bulb(x-4.9,6.2,z1-8.2+k*1.05,.9,'#ffd694',k)}
function boardwalk(B,E){B.box(103,.12,14,12,.34,64,'#6b5a4c');for(let z=-17;z<46;z+=2)B.box(97.1,.32,z,.3,.06,1.8,'#8a7462');
 const C=[['#d8452f','#f2e9d8'],['#22908f','#f2e9d8'],['#e7a62f','#6b2f4a'],['#5a4a9c','#f2d9b0'],['#c7436f','#f2e9d8'],['#2f6fa8','#f7e6b8'],['#d8652f','#f2e9d8']];
 for(let i=0;i<7;i++){const z=-13+i*7.6+(i>3?1:0),x=101,[a,b]=C[i],w=5.2;B.box(x+1.6,1.95,z,3,3.3,w,'#3b3440');E.box(x+.06,2.25,z,.08,1.5,w-.7,i%2?'#ffcf86':'#ffb860');B.box(x,.95,z,.5,1.15,w,a);B.box(x-.1,1.58,z,.7,.1,w+.2,b);
  for(let k=0;k<8;k++)B.box(x-.75,3.42,z-w/2+(k+.5)*w/8,1.9,.09,w/8,k%2?a:b,0,0,.36);E.box(x-.1,4.35,z,.16,.85,w*.72,['#ff6a55','#46e6d6','#ffcf5a','#b79bff','#ff7aa8','#6cc6ff','#ff9a4a'][i]);B.box(x+.05,4.35,z,.16,1.05,w*.8,'#241f2a');
  for(let k=0;k<7;k++)bulb(x-1.72,3.0,z-w/2+k*w/6,.95,'#ffd694',k+i);for(let k=0;k<3;k++)E.box(x-.02,2.2+(k%2)*.4,z-1.5+k*1.4,.06,.5,.5,['#ff7a55','#7ff0d8','#fff0c0'][(k+i)%3]);glows.push([x-4,z,7,'#ffae58',.36,0]);
  if(i%2===0||i===3)person(B,x-2+rnd(),z+rr(-1.6,1.6),rr(.9,2.2),{stand:1,y:.28,up:rnd()<.4})}
 [[95.2,-9],[95.5,-7.9],[96,3.4],[94.6,9.5],[95.1,10.4],[95.8,17],[94.4,25]].forEach(([x,z])=>person(B,x,z,-PI/2+rr(-.5,.5),{stand:1,up:rnd()<.5}));
 // lights strung high over the walk
 for(let z=-16;z<44;z+=10){B.rod([97,.2,z],[97,6.4,z],.08,'#3a322e');let p=[97,6.3,z];if(z<34)for(let k=1;k<=10;k++){const u=k/10,q=[97,6.3-1.3*4*u*(1-u),z+10*u];B.rod(p,q,.02,'#2a2422');if(k<10)bulb(q[0],q[1]-.1,q[2],1.05,pick(['#ffb45c','#ffd08a','#ff7f6a','#7fe8da','#ffe9b0']),k+z);p=q}}}
function houses(B,E){[[36,50,.2],[62,54,-.1],[88,49,.15],[112,56,0],[12,55,-.15]].forEach(([x,z,r],i)=>{const y=2.6,c=['#3d4858','#4a4150','#35505a','#514740','#44495e'][i];for(const a of[-3,3])for(const b of[-2.6,2.6])B.rod([x+a,0,z+b],[x+a,y+1.6,z+b],.2,'#2f2a2c');B.box(x,y+3.2,z,9,3.4,7,c,r);B.box(x,y+5.3,z-1.8,10,.2,4.6,'#252833',r,-.42);B.box(x,y+5.3,z+1.8,10,.2,4.6,'#252833',r,.42);B.box(x,y+1.5,z-4.6,9.6,.18,2.6,'#5a5048',r);
  for(const k of[-2.6,0,2.6]){E.box(x-4.56,y+3.3,z+k*.7,.06,1.2,1.1,k||i%2?'#ffc678':'#6a5636',r);E.box(x+k,y+3.3,z-3.56,1.5,1.4,.08,(k+i)%2?'#ffb964':'#ffd896',r)}for(let k=0;k<9;k++)bulb(x-4.6+k*1.15,y+2.8+Math.sin(k*1.4)*.12,z-5.8,.9,'#ffc776',k)})}
function bits(B){ // very low things on the near side
 [[6,17.5,'#e0573f'],[24,19,'#2f9c98'],[47,18,'#e9b13f'],[66,20,'#6a55a8'],[78,17.6,'#efe8da']].forEach(([x,z,c],i)=>{for(let k=0;k<5;k++)B.box(x+(k-2)*.38,.0,z,.38,.05,1.9,k%2?c:'#e9e2d2',i*.0);B.ball(x+1.6,.2,z+.4,.2,i%2?'#f0ead8':'#d8452f')});B.box(34,.2,18.5,.9,.45,.6,'#2f7fb0',.4);B.ball(56,.12,17.5,.5,'#7a7672',.6);B.ball(15,.1,18.6,.4,'#6f6b68',.6)}

// ===== the wheel =====
const WC=['#ff5a5f','#ffb02e','#ffe066','#4de0a8','#38c6f4','#9b7bff','#ff6fb5','#ffffff'];
function ferris(B){const{x,y,z,r}=WHEEL;for(const s of[-1,1]){for(const d of[-1,1])B.rod([x+s*2.6,0,z+d*7],[x+s*1.5,y,z],.34,'#cfd3dc',.24);B.rod([x+s*2.2,5,z-4.8],[x+s*2.2,5,z+4.8],.14,'#aab0bd')}B.rod([x-2,y,z],[x+2,y,z],.6,'#cfd3dc');B.box(x-1,.7,z,7,1.4,13,'#4a3d58');
 wheel=new T3.Group();wheel.position.set(x,y,z);const W=bag(),N=12,L=[];for(const s of[-1,1])for(const R of[r,r*.72])for(let k=0;k<36;k++){const a=k/36*2*PI,b=(k+1)/36*2*PI;W.rod([s*1.15,Math.cos(a)*R,Math.sin(a)*R],[s*1.15,Math.cos(b)*R,Math.sin(b)*R],R===r?.13:.08,'#e6e9f0')}
 for(let k=0;k<N;k++){const a=k/N*2*PI,c=Math.cos(a),s=Math.sin(a);for(const d of[-1,1])W.rod([d*.9,0,0],[d*1.15,c*r,s*r],.09,'#c5cad6');W.rod([-1.15,c*r,s*r],[1.15,c*r,s*r],.1,'#e6e9f0');for(let j=1;j<11;j++)L.push([-1.35,c*r*j/11,s*r*j/11,1.25,WC[k%7],j*.12+(k%2)*.5])}
 for(let k=0;k<72;k++){const a=k/72*2*PI;L.push([-1.4,Math.cos(a)*r,Math.sin(a)*r,1.65,WC[(k/6|0)%7],k/36])}for(let k=0;k<30;k++){const a=k/30*2*PI;L.push([-1.4,Math.cos(a)*r*.72,Math.sin(a)*r*.72,1.05,'#fff0c8',k/15])}L.push([-2.2,0,0,7,'#ffd37a',0]);
 wheel.add(W.mesh(new T3.MeshLambertMaterial({vertexColors:true,emissive:'#20283a'})),points(L,'attribute vec3 col;attribute vec2 d;uniform float t,px;varying vec3 vc;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(d.x*px/-p.z,2.4,64.);float w=.5+.5*sin((d.y-t*.35)*6.2832);vc=col*(.5+.75*w*w);}',BULBF));scn.add(wheel);
 const cb=bag();cb.box(0,-1.25,0,1.7,1.1,1.6,'#ffffff');cb.box(0,-.2,0,1.9,.14,1.8,'#ffffff');for(const s of[-.7,.7])cb.box(s,-.5,0,.08,.7,.08,'#cccccc');const cm=cb.mesh(new T3.MeshLambertMaterial({vertexColors:true,emissive:'#33262e'}));cabs=new T3.InstancedMesh(cm.geometry,cm.material,N);for(let k=0;k<N;k++)cabs.setColorAt(k,tc.set(WC[k%7]));cabs.frustumCulled=false;scn.add(cabs)}
function spin(a){const{x,y,z,r}=WHEEL;wheel.rotation.x=a;for(let k=0;k<12;k++){const b=k/12*2*PI+a;m4.makeRotationX(CALM?0:Math.sin(clock*.9+k)*.05);m4.setPosition(x,y+Math.cos(b)*r,z+Math.sin(b)*r);cabs.setMatrixAt(k,m4)}cabs.instanceMatrix.needsUpdate=true}

// ===== fire, embers, pools of light, fireworks =====
function flames(){const L=[];FIRES.forEach(([x,z])=>L.push([x,.15,z,2.9,3.7,1],[x-.35,.1,z+.25,1.6,2.1,4],[x+.4,.1,z+.2,1.4,1.8,7]));TORCH.forEach(([x,z],i)=>L.push([x,2.25,z,.75,1.35,i+11]));
 const p=[],o=[],s=[],ix=[];L.forEach((f,i)=>{for(const[a,b]of[[-1,0],[1,0],[1,1],[-1,1]]){p.push(f[0],f[1],f[2]);o.push(a,b);s.push(f[3],f[4],f[5])}const b=i*4;ix.push(b,b+1,b+2,b,b+2,b+3)});const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(p,3));g.setAttribute('o',new T3.Float32BufferAttribute(o,2));g.setAttribute('s',new T3.Float32BufferAttribute(s,3));g.setIndex(ix);
 const m=new T3.Mesh(g,new T3.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T3.DoubleSide,blending:T3.AdditiveBlending,vertexShader:'attribute vec2 o;attribute vec3 s;uniform float fire;varying vec2 v;varying float k;void main(){v=o;k=s.z;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);u=normalize(mix(vec3(0,1,0),u,.55));gl_Position=projectionMatrix*viewMatrix*vec4(position+r*o.x*s.x*.5+u*o.y*s.y*fire,1.);}',
  fragmentShader:'varying vec2 v;varying float k;uniform float t;'+NOISE+`void main(){vec2 p=v;float y=p.y;p.x+=(vn(vec2(p.x*1.5+k,y*2.2-t*2.4+k*5.))-.5)*1.15*y;float w=.72*sqrt(clamp(1.-y,0.,1.))*smoothstep(-.12,.2,y);float n=vn(vec2(p.x*3.+k*3.,y*3.4-t*3.4))*.62+vn(vec2(p.x*7.,y*7.-t*5.2+k))*.38;
   float d=1.-abs(p.x)/max(w,.01);float f=smoothstep(0.,.55,d-y*.55+(n-.5)*1.25);vec3 c=mix(vec3(.95,.12,.01),vec3(1.,.48,.07),smoothstep(.15,.6,f));c=mix(c,vec3(1.,.9,.5),smoothstep(.62,1.,f)*(1.-y*.8));gl_FragColor=vec4(c*f*smoothstep(1.,.72,y)*.8,1.);\n#include <colorspace_fragment>\n}`}));m.frustumCulled=false;m.renderOrder=6;scn.add(m);
 const E=[];FIRES.forEach(([x,z])=>{for(let i=0;i<46;i++)E.push([x+rr(-.5,.5),.7,z+rr(-.5,.5),rr(.12,.24),pick(['#ff9a3c','#ffc25a','#ff6a2a']),rnd()*50])});TORCH.forEach(([x,z])=>{for(let i=0;i<7;i++)E.push([x,2.6,z,.1,'#ffa040',rnd()*50])});
 scn.add(points(E,'attribute vec3 col;attribute vec2 d;uniform float t,px,fire;varying vec3 vc;void main(){float u=fract(t*(.16+fract(d.y*1.7)*.16)+d.y),a=d.y*6.;vec3 q=position+vec3(sin(a+u*5.)*(.25+u*1.7)+u*u*1.6,u*(4.+fract(d.y*3.1)*4.5)*fire,cos(a*1.3+u*4.)*(.2+u*1.2));vec4 p=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(d.x*px/-p.z,1.6,16.);vc=col*(1.-u)*(1.-u)*1.5*(.7+.3*sin(t*17.+a));}',BULBF));
 for(const[x,z]of TORCH)glows.push([x,z,4.2,'#ff9440',.42,1])}
function pools(){const N=glows.length,g=new T3.PlaneGeometry(2,2);g.rotateX(-PI/2);const f=new Float32Array(N*2);glows.forEach((a,i)=>f.set([a[4],a[5]],i*2));g.setAttribute('f',new T3.InstancedBufferAttribute(f,2));
 const m=new T3.InstancedMesh(g,new T3.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T3.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,vertexShader:'attribute vec2 f;uniform float t,fire;varying vec2 v;varying vec3 c;void main(){v=position.xz;float k=f.x;if(f.y>.5&&f.y<1.5)k*=fire*(.86+.09*sin(t*9.+instanceMatrix[3][0])+.07*sin(t*14.7+instanceMatrix[3][2]));c=instanceColor*k;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;varying vec3 c;void main(){float r=length(v);if(r>1.)discard;float k=1.-r;gl_FragColor=vec4(c*k*k*.55,1.);\n#include <colorspace_fragment>\n}'}),N);
 glows.forEach((a,i)=>{m4.makeScale(a[2],1,a[2]*(a[5]===2?1.2:1));m4.setPosition(a[0],.012+i*.0006,a[1]);m.setMatrixAt(i,m4);m.setColorAt(i,tc.set(a[3]))});m.frustumCulled=false;m.renderOrder=0;scn.add(m)}
const SHOTS=[[0,150,30,-46,15,'#ffd36a'],[.35,140,24,8,12,'#ff6a8a'],[.7,165,36,-20,17,'#6ff0e0'],[1.05,135,20,-60,12,'#ff9a4a'],[1.35,155,32,28,15,'#b79bff'],[1.65,145,27,-34,15,'#fff0c0'],[1.95,150,35,0,18,'#ff5a5f'],[2.2,140,26,-52,14,'#7fd0ff'],[2.35,160,33,-14,19,'#ffd36a']];let fwM;
const JETS=[[66,-16.4],[72,-16.4],[78,-16.4],[82,-9],[82,9]];
function fireworks(){const L=[],K=[];SHOTS.forEach(([t0,x,y,z,r,c],i)=>{for(let k=0;k<120;k++){const u=2*rnd()-1,a=rnd()*2*PI,q=Math.sqrt(1-u*u),R=r*(k%5?rr(.86,1.05):rr(.3,.6));for(let j=0;j<4;j++){L.push([x,y,z,1.25-j*.2,k%5?c:'#ffffff',t0]);K.push(q*Math.cos(a)*R,u*R,q*Math.sin(a)*R,-j)}}});
 JETS.forEach(([x,z],i)=>{for(let k=0;k<70;k++){L.push([x,.2,z,rr(.22,.4),pick(['#ffe6a0','#ffc050','#fff6d8',i%2?'#5cf0e0':'#ff7a6a']),rnd()*2.6+i*.08]);const a=rnd()*2*PI,w=rr(.1,1.5);K.push(Math.cos(a)*w,rr(6,8.8),Math.sin(a)*w,1)}});
 fwM=points(L,'attribute vec3 col;attribute vec2 d;attribute vec4 k;uniform float fw,px;varying vec3 vc;void main(){float a=fw-d.y+min(0.,k.w)*.055;vec3 q=position;float b=0.,s=1.;if(k.w<.5){float u=a/1.5;if(u>0.&&u<1.){float e=1.-pow(1.-u,3.);q+=k.xyz*e;q.y-=u*u*5.;b=pow(1.-u,1.2)*1.5*(1.+k.w*.22)*smoothstep(0.,.12,u)*(.75+.25*sin(a*40.+k.x*9.));s=1.;}}else{float u=a/1.15;if(u>0.&&u<1.){q+=k.xyz*a;q.y-=5.6*a*a;b=(1.-u)*1.5;}}vec4 p=modelViewMatrix*vec4(q,1.);gl_Position=b>0.?projectionMatrix*p:vec4(2.,2.,2.,1.);gl_PointSize=clamp(d.x*s*px/-p.z,1.8,40.);vc=col*b;}',BULBF,K);fwM.visible=false;fwM.renderOrder=7;scn.add(fwM)}

window.WORLD={
 build(s,r){scn=s;ren=r;dome=sky();shore();dunes();const B=bag(),E=bag();FIRES.forEach((f,i)=>camp(B,f,i));guard(B,35,-18.6);strings(B);pier(B,E);boardwalk(B,E);houses(B,E);bits(B);ferris(B);
  TORCH.forEach(([x,z])=>{B.rod([x,-.1,z],[x,2,z],.06,'#6a4e34');B.rod([x,1.95,z],[x,2.4,z],.09,'#8a6a44',.17)});
  [[-9,-18.2,7.6,1.8,-1.2],[-3.5,-18.9,8.8,1.6,-2],[25.5,-18.4,8.2,2,-1.9],[44.5,-18.8,9,2.2,-1.2],[47,-17.9,7,1.4,-.4],[71,-18.3,8.6,2,-1.7],[86,-18.5,8.4,1.8,-.7],[93,-17.5,9.6,2.2,-1.5],[94,30,9.4,2.2,1.6],[92,34,8,1.6,.6],[118,-3,9.8,2.2,-.9],[116,36,10,2,.5],[-20,-18,8.5,2,-2.4]].forEach(a=>palm(B,...a));
  // the bundled 3D library has no point lights, so the fires and the stalls light whoever is near them right here
  const LS=[...FIRES.map(([x,z])=>[x,1.2,z,1]),[96.5,3,2,.55],[96.5,3,17,.55]].map(a=>`vec4(${a.map(n=>n.toFixed(2)).join()})`),warm=m=>{m.onBeforeCompile=s=>{s.uniforms.uT=U.t;s.uniforms.uF=U.fire;s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nuniform float uT,uF;varying float vWarm;void warm(vec4 l,vec3 p,vec3 n){vec3 d=l.xyz-p;float q=dot(d,d);vWarm+=l.w*(.35+.65*max(0.,dot(n,d/sqrt(q+.01))))/(1.+q*.16)*smoothstep(260.,60.,q);}`).replace('#include <begin_vertex>','#include <begin_vertex>\nvWarm=0.;'+LS.map(l=>`warm(${l},position,normal);`).join('')+'vWarm*=uF*(.9+.07*sin(uT*9.)+.05*sin(uT*14.7+1.));');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vWarm;').replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*vec3(1.9,.82,.27)*vWarm;\n#include <opaque_fragment>')};return m};
  const solid=B.mesh(warm(new T3.MeshLambertMaterial({vertexColors:true,side:T3.DoubleSide,emissive:'#0a1420'})));solid.receiveShadow=true;scn.add(solid);scn.add(E.mesh(new T3.MeshBasicMaterial({vertexColors:true})));
  flames();pools();scn.add(points(bulbs,BULBV,BULBF));fireworks();
  spin(0)},
 update(dt,time,o){if(!wheel)return;o=o||{};dt=Math.min(.1,dt||0);clock+=dt*(CALM?.25:1);U.t.value=clock%3600;const td=!!o.td;if(td&&!wasTd)tdT=0;wasTd=td;tdT+=dt;
  if(o.cam){const h=ren.domElement.height||800;U.vp.value.set(ren.domElement.width||1600,h);U.px.value=h/2*o.cam.projectionMatrix.elements[5];dome.forEach(d=>d.position.copy(o.cam.position))}
  flare+=((tdT<3?1:0)-flare)*(1-Math.exp(-5*dt));U.fire.value=1+flare*.45;const on=tdT<4.2&&!CALM;fwM.visible=on;U.fw.value=tdT;
  const F=U.flash.value.set(0,0,0);if(on)SHOTS.forEach(([t0,,,,,c])=>{const a=tdT-t0;if(a>0&&a<.9){tc.set(c);const k=(1-a/.9)**2*.34;F.x+=tc.r*k;F.y+=tc.g*k;F.z+=tc.b*k}});
  spin(clock*.075)}};
WORLD.init=WORLD.build;
})();
