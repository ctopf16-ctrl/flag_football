// The League Night players' bodies: the mesh from players.js, a 16-bone skeleton and the shader that draws everyone in a
// few draw calls. motion.js decides the poses; this file only turns a pose into something on screen.
// The body is modelled in metres and drawn SCALE times bigger. True to life would be 1.09 yards per metre, so these are close
// to real size: that's what makes 7 yards a second look like a sprint.
(function(){
const T=THREE,{Vector3:V3,Quaternion:Q4}=T,SCALE=1.32,MAX=40,BW=64;
const D=window.PLAYERS,J=D.joints,NB=D.bones.length;
const un=(s,C)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new C(u.buffer)};
const X=new V3(1,0,0),Y=new V3(0,1,0),Z=new V3(0,0,1);
const v3=a=>new V3(a[0],a[1],a[2]),flip=a=>new V3(-a[0],a[1],a[2]);

// ---- skeleton at rest
const REST=[v3(J.hips),v3(J.spine),v3(J.chest),v3(J.head),v3(J.uarm),v3(J.fore),v3(J.hand),flip(J.uarm),flip(J.fore),flip(J.hand),v3(J.thigh),v3(J.shin),v3(J.foot),flip(J.thigh),flip(J.shin),flip(J.foot)];
const aq=s=>new Q4().setFromAxisAngle(Z,s*(Math.PI/2-D.armAngle)).invert(),RQ=REST.map((_,i)=>i>=4&&i<=6?aq(1):i>=7&&i<=9?aq(-1):new Q4());
const rel=(a,b)=>REST[a].clone().sub(REST[b]),O={spine:rel(1,0),chest:rel(2,1),head:rel(3,2),shL:rel(4,2),shR:rel(7,2),hipL:rel(10,0),hipR:rel(13,0)};
// legs are drawn LEG times as long as the mesh has them: each thigh and shin is stretched along its own length
const LEG=1.12,long=i=>i===10||i===11||i===13||i===14?LEG:1;
const UA=REST[4].distanceTo(REST[5]),FA=REST[5].distanceTo(REST[6]),TH=REST[10].distanceTo(REST[11])*LEG,SH=REST[11].distanceTo(REST[12])*LEG,HAND=.1,HK=D.headK||1,HP=D.headP||[0,0,0];

const data=new Float32Array(BW*MAX*4),tex=new T.DataTexture(data,BW,MAX,T.RGBAFormat,T.FloatType);tex.needsUpdate=true;
const tq=new Q4(),tp=new V3(),e1=new V3(),e2=new V3(),e3=new V3(),mm=new T.Matrix4();

// what each part is coloured with. Sleeves, tights and gloves fall back to bare skin
const PAL=['skin','jersey','trim','shorts','sock','shoe','numc','hair','gear','sleeveL','sleeveR','tight','glove','beard','grime','numo'],BARE={sleeveL:1,sleeveR:1,tight:1,glove:1};
// one player's skeleton: pos/rot of every bone, in metres
class Figure{
 constructor(){this.p=REST.map(v=>v.clone());this.q=REST.map(()=>new Q4());this.style='crop';this.col={};this.num=0;this.sq=1;this.sweat=0;this.dirt=0;this.stubble=0}
 child(i,parent,off,q){this.p[i].copy(off).applyQuaternion(this.q[parent]).add(this.p[parent]);this.q[i].copy(q)}
 // bend a two-part limb so it reaches target; the joint in the middle points toward pole
 reach(i,target,pole,l1,l2,sign,k){const a=this.p[i],q1=this.q[i],q2=this.q[i+1];e1.subVectors(target,a);let d=e1.length();if(d<1e-4){e1.set(0,-1,0);d=1e-4}e1.divideScalar(d);d=Math.min(Math.max(d,Math.abs(l1-l2)+.02),(l1+l2)*.998);
  const c=(l1*l1+d*d-l2*l2)/(2*l1*d),s=Math.sqrt(Math.max(0,1-c*c));e2.copy(pole).addScaledVector(e1,-pole.dot(e1));if(e2.lengthSq()<1e-6)e2.set(0,0,1).addScaledVector(e1,-e1.z);e2.normalize();
  const knee=e3.copy(a).addScaledVector(e1,c*l1).addScaledVector(e2,s*l1),n=Figure.n.crossVectors(e2,e1).multiplyScalar(sign);
  const end=Figure.t.copy(a).addScaledVector(e1,d);
  const set=(q,from,to)=>{const y=Figure.y.subVectors(from,to).normalize(),x=n,z=Figure.z.crossVectors(x,y).normalize();mm.makeBasis(Figure.x.crossVectors(y,z),y,z);tq.setFromRotationMatrix(mm);if(k>=1)q.copy(tq);else q.slerp(tq,k)};
  set(q1,a,knee);set(q2,knee,end);this.chain(i,l1,l2)}
 chain(i,l1,l2){this.p[i+1].set(0,-l1,0).applyQuaternion(this.q[i]).add(this.p[i]);this.p[i+2].set(0,-l2,0).applyQuaternion(this.q[i+1]).add(this.p[i+1])}
 palm(side,out){const i=side>0?6:9;return out.set(0,-HAND,.03).applyQuaternion(this.q[i]).add(this.p[i])}
 write(row){let o=row*BW*4;for(let i=0;i<NB;i++){tq.copy(this.q[i]).multiply(RQ[i]);const lg=long(i);tp.copy(REST[i]);tp.y*=lg;tp.applyQuaternion(tq);mm.makeRotationFromQuaternion(tq);const m=mm.elements,p=this.p[i],SY=SCALE*(this.sq||1),S=SCALE/Math.sqrt(this.sq||1),px=this.p[0].x*SCALE*(1-S/SCALE),pz=this.p[0].z*SCALE*(1-S/SCALE);
   m[4]*=lg;m[5]*=lg;m[6]*=lg;data[o]=m[0]*S;data[o+1]=m[4]*S;data[o+2]=m[8]*S;data[o+3]=(p.x-tp.x)*S+px;data[o+4]=m[1]*SY;data[o+5]=m[5]*SY;data[o+6]=m[9]*SY;data[o+7]=(p.y-tp.y)*SY;data[o+8]=m[2]*S;data[o+9]=m[6]*S;data[o+10]=m[10]*S;data[o+11]=(p.z-tp.z)*S+pz;o+=12}
  PAL.forEach((k,i)=>{const c=color(this.col[k]||(BARE[k]?this.col.skin:'#ffffff')),j=(row*BW+48+i)*4;data[j]=c.r;data[j+1]=c.g;data[j+2]=c.b;data[j+3]=k==='numc'?this.num:k==='jersey'?this.sweat:k==='grime'?this.dirt:k==='trim'?(this.stripe?1:0):k==='beard'?this.stubble:this.col[k]?1:0})}
}
Figure.n=new V3();Figure.t=new V3();Figure.x=new V3();Figure.y=new V3();Figure.z=new V3();
const F5=v=>v.toFixed(5);
const cc={},color=h=>cc[h]||(cc[h]=new T.Color(h));

// ---- shader
const HEADV=`uniform sampler2D uB;attribute float aId;attribute vec4 aSi;attribute vec4 aSw;attribute vec2 aAL;
mat4 bone(float b){int x=int(b+.5)*3,y=int(aId+.5);vec4 a=texelFetch(uB,ivec2(x,y),0),c=texelFetch(uB,ivec2(x+1,y),0),d=texelFetch(uB,ivec2(x+2,y),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
mat4 skinM(){vec4 w=aSw/dot(aSw,vec4(1.));return bone(aSi.x)*w.x+bone(aSi.y)*w.y+bone(aSi.z)*w.z+bone(aSi.w)*w.w;}`;
const uni={uB:{value:tex},uN:{value:null},uRim:{value:new T.Color('#cfe2ff')},uRimK:{value:.55}};
function bodyMat(){const m=new T.MeshLambertMaterial();m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEADV+'\nvarying vec3 vB;varying vec3 vBN;varying float vAo;flat varying float vL;flat varying int vId;')
  .replace('#include <beginnormal_vertex>','mat4 sk=skinM();vec3 objectNormal=normalize(mat3(sk)*normal);vB=position;vBN=normal;vAo=aAL.x;vL=aAL.y;vId=int(aId+.5);')
  .replace('#include <begin_vertex>','vec3 transformed=(sk*vec4(position,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D uB,uN;uniform vec3 uRim;uniform float uRimK;varying vec3 vB;varying vec3 vBN;varying float vAo;flat varying float vL;flat varying int vId;
vec4 pal(int i){return texelFetch(uB,ivec2(48+i,vId),0);}
float ln(float d){float w=fwidth(d)*.75+.0004;return smoothstep(w,-w,d);}
float oval(vec2 p,vec2 c,vec2 r){return (length((p-c)/r)-1.)*min(r.x,r.y);}
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noi(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float glint=0.;`)
 .replace('#include <color_fragment>',`vec3 col;float ax=abs(vB.x);vec4 gr=pal(14);float s=(ax-SHX)*CA-(vB.y-SHY)*SA;glint=0.;
 if(vL<.5){vec3 sk=pal(0).rgb;col=sk;
  if(vB.y>1.475){vec3 f=(vB-vec3(0.,HPY,HPZ))/HK+vec3(0.,HPY,HPZ);float fx=abs(f.x),fr=step(.035,f.z);vec4 bd=pal(13); // the face, drawn like a sprite: big eyes, thick brows, one hard mouth
   float jaw=step(f.y+fx*-.3+max(0.,.03-f.z)*.6,1.612)*step(-.02,f.z)*step(1.542,f.y);
   float lip=1.-step(.011,max(abs(f.y-1.612)-.002,fx-.032));
   col=mix(col,mix(sk,bd.rgb,.85),max(jaw,lip*fr)*step(.5,bd.a));
   col=mix(col,sk*.45,ln(max(abs(f.y-1.603+fx*.1)-.0045,fx-.027))*fr);
   col=mix(col,vec3(.98),ln(oval(vec2(fx,f.y),vec2(.037,1.671),vec2(.0225,.0165)))*fr);
   col=mix(col,vec3(.05,.04,.08),ln(oval(vec2(fx,f.y),vec2(.034,1.670),vec2(.0125,.0165)))*fr);
   col=mix(col,pal(7).rgb*.6,ln(max(abs(f.y-1.6955+(.05-fx)*.22)-.0068,abs(fx-.037)-.026))*fr);
  }else if(vB.y<.8){ // legs: tights if he wears them, then a tall sock with two stripes
   vec4 tg=pal(11);col=tg.rgb;float sy=mix(.36,.24,tg.a);col=mix(col,pal(4).rgb,ln(vB.y-sy));
   col=mix(col,pal(2).rgb,max(ln(abs(vB.y-sy+.035)-.013),ln(abs(vB.y-sy+.085)-.013)));
  }else if(s>.08){vec4 sl=pal(vB.x>0.?9:10);col=mix(col,sl.rgb,ln(s-(U1+U2-.02)));
   vec4 gl=pal(12);float g=ln(U1+U2+.005-s);col=mix(col,gl.rgb,g);
   col=mix(col,pal(8).rgb,ln(max(U1+U2-.075-s,s-(U1+U2+.012))));}
 }else if(vL<1.5){vec4 je=pal(1);col=je.rgb;vec3 tr=pal(2).rgb;vec2 aq=vec2(ax-SHX,vB.y-SHY);float off=length(vec3(aq-vec2(CA,-SA)*s,vB.z+.008));
  bool bk=vBN.z<0.;
  if(pal(2).a>.5)col=mix(col,vec3(.04,.04,.09),ln(.022-abs(mod(ax+.04,.088)-.044)));
  if(ax>.12)col=mix(col,tr,max(ln(.128-s),ln(abs(s-.088)-.01))*step(0.,s));                // sleeve: hem and a stripe
  col=mix(col,tr,ln(max(abs(vB.z+.004)-.042,vB.y-1.27))*step(.1,ax)*step(s,.05));          // side panel
  col=mix(col,tr,ln(length(vec2(vB.x,(vB.z-.004)*1.05-max(0.,vB.z)*.16))-.118)*step(1.44,vB.y)); // collar
  vec2 n=vec2(bk?-vB.x:vB.x,vB.y);vec2 uv=(n-vec2(0.,bk?1.25:1.262))/(bk?vec2(.4,.36):vec2(.34,.3))+.5;
  if(abs(vBN.z)>.2&&all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){float id=pal(6).a;vec2 c=vec2(mod(id,8.),2.-floor(id/8.));vec4 nt=texture2D(uN,(c+uv)/vec2(8.,3.));col=mix(col,mix(pal(15).rgb,pal(6).rgb,smoothstep(.35,.65,nt.g/max(nt.a,.01))),smoothstep(.35,.65,nt.a));}
 }else if(vL<2.5){col=pal(3).rgb;col=mix(col,pal(2).rgb,ln(abs(vB.z-.002)-.03)*step(.11,ax));col=mix(col,pal(2).rgb,ln(vB.y-.605+vB.z*.06));}
 else if(vL<3.5){col=pal(5).rgb;col=mix(col,pal(2).rgb,ln(abs(vB.y-.075-vB.z*.12)-.016)*step(vB.z,.12));col=mix(col,vec3(.96),ln(vB.y-.032));}
 else if(vL<4.5){col=ax>.165&&abs(vB.z)<.05?vec3(1.,.8,.1):vec3(.07,.07,.13);}
 else if(vL<8.5){col=pal(7).rgb;}
 else if(vL<9.5){col=pal(8).rgb;}
 else{col=vec3(.03,.03,.07);col=mix(col,vec3(.55,.8,1.),ln(abs(vB.x*.5+vB.y-1.755)-.012)*step(0.,vB.x));}
 if(gr.a>.05){vec3 gq=floor(vB*22.);col=mix(col,gr.rgb,step(1.-gr.a*.3,h3(gq+float(vId)*3.1))*step(.02,abs(vBN.z)+.02)*.85*step(vL,2.5)*(1.-step(1.475,vB.y)));}
 diffuseColor.rgb=col;`.replace(/HPY/g,F5(HP[1])).replace(/HPZ/g,F5(HP[2])).replace(/HK/g,F5(HK)).replace(/SHX/g,F5(D.sh[0])).replace(/SHY/g,F5(D.sh[1])).replace(/CA/g,F5(Math.cos(D.armAngle))).replace(/SA/g,F5(Math.sin(D.armAngle))).replace(/U1/g,F5(UA)).replace(/U2/g,F5(FA)))
 // three flat tones, like a sprite sheet: cool shadow, true colour, warm highlight
 .replace('#include <aomap_fragment>','')
 .replace('#include <opaque_fragment>',`vec3 nn=normalize(vNormal);float base=max(max(diffuseColor.r,diffuseColor.g),max(diffuseColor.b,.004));vec3 dl=reflectedLight.directDiffuse;float lit=max(dl.r,max(dl.g,dl.b))/base*mix(.55,1.,vAo);
 float up=dot(nn,normalize(vec3(-.35,.75,.55)));lit=lit*.6+max(0.,up)*.62*mix(.8,1.,vAo);
 float w1=fwidth(lit)*.6+.004,t1=smoothstep(.3-w1,.3+w1,lit),t2=smoothstep(.82-w1,.82+w1,lit);
 vec3 dc=diffuseColor.rgb;outgoingLight=mix(dc*vec3(.48,.45,.64)+vec3(.0,.002,.02),mix(dc*.86,dc*1.18+vec3(.045,.04,.025),t2),t1);
 outgoingLight*=mix(vec3(.62,.62,.72),vec3(1.),smoothstep(.36,.46,vAo));
 float rf=1.-clamp(dot(nn,normalize(vViewPosition)),0.,1.);outgoingLight+=uRim*uRimK*.45*smoothstep(.72,.78,rf)*step(0.,nn.x*.4+nn.y)*(.3+.7*dc);
 #include <opaque_fragment>`)};return m}
// afterimages: the same shapes in one flat colour, see-through the 16-bit way, by leaving out pixels. They're pushed away from
// the camera, as far as the ground allows, so they never cover a real player
function ghostMat(){const m=new T.MeshBasicMaterial({depthWrite:false});m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEADV+'\nflat varying int vId;').replace('#include <begin_vertex>','vId=int(aId+.5);vec3 transformed=(skinM()*vec4(position,1.)).xyz;vec3 rd=normalize(transformed-cameraPosition);transformed+=rd*min(1.6,.9*max(0.,transformed.y)/max(.05,-rd.y));');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uB;flat varying int vId;').replace('#include <color_fragment>',`vec4 gc=texelFetch(uB,ivec2(48,vId),0);ivec2 px=ivec2(gl_FragCoord.xy)&3;int b=((px.x^px.y)&1)*8+(px.y&1)*4+(((px.x^px.y)>>1)&1)*2+((px.y>>1)&1);if((float(b)+.5)/16.>gc.a)discard;diffuseColor=vec4(gc.rgb,1.);`)};return m}
function depthMat(){const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});m.onBeforeCompile=s=>{s.uniforms.uB=uni.uB;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEADV).replace('#include <begin_vertex>','vec3 transformed=(skinM()*vec4(position,1.)).xyz;')};return m}

let meshes={},ghosts={},rows=[],trail=[];
function build(scn){const mat=bodyMat(),dep=depthMat(),gm=ghostMat();
 const add=(o,head)=>{const g=new T.InstancedBufferGeometry(),n=o.pos.length?un(o.pos,Int16Array):0,N=n.length/3,p=new Float32Array(n.length);for(let i=0;i<n.length;i++)p[i]=n[i]/13500;
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(un(o.nor,Int8Array),3,true));const ao=un(o.ao,Uint8Array),ly=un(head?o.part:o.layer,Uint8Array),al=new Float32Array(N*2);for(let i=0;i<N;i++){al[i*2]=ao[i]/255;al[i*2+1]=ly[i]+(head?8:0)}g.setAttribute('aAL',new T.BufferAttribute(al,2));
  if(head){const a=new Uint8Array(N*4),w=new Uint8Array(N*4);for(let i=0;i<N;i++){a[i*4]=3;w[i*4]=255}g.setAttribute('aSi',new T.BufferAttribute(a,4));g.setAttribute('aSw',new T.BufferAttribute(w,4,true))}
  else{g.setAttribute('aSi',new T.BufferAttribute(un(o.si,Uint8Array),4));g.setAttribute('aSw',new T.BufferAttribute(un(o.sw,Uint8Array),4,true))}
  g.setIndex(new T.BufferAttribute(un(o.idx,Uint16Array),1));const id=new T.InstancedBufferAttribute(new Float32Array(MAX),1);id.setUsage(T.DynamicDrawUsage);g.setAttribute('aId',id);g.instanceCount=0;
  const m=new T.Mesh(g,mat);m.customDepthMaterial=dep;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scn.add(m);
  const g2=new T.InstancedBufferGeometry();for(const k in g.attributes)if(k!=='aId')g2.setAttribute(k,g.attributes[k]);g2.setIndex(g.index);const i2=new T.InstancedBufferAttribute(new Float32Array(MAX),1);i2.setUsage(T.DynamicDrawUsage);g2.setAttribute('aId',i2);g2.instanceCount=0;m.userData.ghost=new T.Mesh(g2,gm);m.userData.ghost.frustumCulled=false;m.userData.ghost.renderOrder=1;m.userData.ghost.visible=false;scn.add(m.userData.ghost);return m};
 meshes.body=add(D.body);for(const k in D.heads)meshes[k]=add(D.heads[k],1);for(const k in meshes)ghosts[k]=meshes[k].userData.ghost;
 const c=document.createElement('canvas');c.width=1024;c.height=384;uni.uN.value=new T.CanvasTexture(c);uni.uN.value.anisotropy=8;numbers()}
const NUMS=['12','81','84','28','55','19','4','88','24','50','8','33','2','42','15','99','21','7','60','31','',''];
function numbers(){const t=uni.uN.value,g=t.image.getContext('2d');g.clearRect(0,0,1024,384);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';NUMS.forEach((n,i)=>{g.save();g.translate(64+i%8*128,64+(i>>3)*128+6);g.scale(n.length>1?1.02:1.15,1);g.font='900 104px "Arial Black","Barlow Condensed","Arial Narrow",sans-serif';const w=g.measureText(n).width;g.scale(Math.min(1,96/w),1.08);g.lineJoin='miter';g.miterLimit=3;g.strokeStyle='#f00';g.lineWidth=20;g.strokeText(n,0,0);g.fillText(n,0,0);g.restore()});t.needsUpdate=true}
window.FIGURE={SCALE,MAX,Figure,build,numbers,O,LEN:{UA,FA,TH,SH},LEG,REST,uni,X,Y,Z,HEADS:Object.keys(D.heads),
 begin(){rows.length=trail.length=0},add(f){if(rows.length+trail.length<MAX){f.write(rows.length);rows.push(f)}},
 // a frozen copy of a pose, and drawing it as a flat see-through afterimage
 snap(f){const o=Object.create(Figure.prototype);o.p=f.p.map(v=>v.clone());o.q=f.q.map(v=>v.clone());o.sq=f.sq;o.style=f.style;o.col={};o.num=0;o.sweat=o.dirt=o.stubble=0;return o},
 addGhost(o,c,a){if(rows.length+trail.length<MAX&&a>.03)trail.push([o,c,a])},
 end(){const n={},put=(M,f,i)=>{for(const k of['body',f.style]){const m=M[k];if(m){m.geometry.attributes.aId.setX(n[k]=(n[k]||0),i);n[k]++}}},done=M=>{for(const k in M){const g=M[k].geometry;g.instanceCount=n[k]||0;M[k].visible=!!n[k];g.attributes.aId.needsUpdate=true;n[k]=0}};
  while(rows.length+trail.length>MAX)trail.shift();rows.forEach((f,i)=>put(meshes,f,i));done(meshes);
  trail.forEach(([o,c,a],j)=>{const i=rows.length+j,q=(i*BW+48)*4,k=color(c);o.write(i);data[q]=k.r;data[q+1]=k.g;data[q+2]=k.b;data[q+3]=a;put(ghosts,o,i)});done(ghosts);tex.needsUpdate=true}};
})();
