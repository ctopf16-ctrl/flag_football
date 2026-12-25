// The players' bodies: the mesh from players.js, a 16-bone skeleton and the shader that draws the whole field of players
// in a few draw calls. motion.js decides the poses; this file only turns a pose into something on screen.
// The body is modelled in metres and drawn SCALE times bigger, because the field is measured in yards and seen from high up.
(function(){
const T=THREE,{Vector3:V3,Quaternion:Q4}=T,SCALE=1.95,MAX=16,BW=64;
const D=window.PLAYERS,J=D.joints,NB=D.bones.length;
const un=(s,C)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new C(u.buffer)};
const X=new V3(1,0,0),Y=new V3(0,1,0),Z=new V3(0,0,1);
const v3=a=>new V3(a[0],a[1],a[2]),flip=a=>new V3(-a[0],a[1],a[2]);

// ---- skeleton at rest
const REST=[v3(J.hips),v3(J.spine),v3(J.chest),v3(J.head),v3(J.uarm),v3(J.fore),v3(J.hand),flip(J.uarm),flip(J.fore),flip(J.hand),v3(J.thigh),v3(J.shin),v3(J.foot),flip(J.thigh),flip(J.shin),flip(J.foot)];
const aq=s=>new Q4().setFromAxisAngle(Z,s*(Math.PI/2-D.armAngle)).invert(),RQ=REST.map((_,i)=>i>=4&&i<=6?aq(1):i>=7&&i<=9?aq(-1):new Q4());
const rel=(a,b)=>REST[a].clone().sub(REST[b]),O={spine:rel(1,0),chest:rel(2,1),head:rel(3,2),shL:rel(4,2),shR:rel(7,2),hipL:rel(10,0),hipR:rel(13,0)};
const UA=REST[4].distanceTo(REST[5]),FA=REST[5].distanceTo(REST[6]),TH=REST[10].distanceTo(REST[11]),SH=REST[11].distanceTo(REST[12]),HAND=.07;

const data=new Float32Array(BW*MAX*4),tex=new T.DataTexture(data,BW,MAX,T.RGBAFormat,T.FloatType);tex.needsUpdate=true;
const tq=new Q4(),tp=new V3(),e1=new V3(),e2=new V3(),e3=new V3(),mm=new T.Matrix4();

// one player's skeleton: pos/rot of every bone, in metres
class Figure{
 constructor(){this.p=REST.map(v=>v.clone());this.q=REST.map(()=>new Q4());this.style='crop';this.col={};this.num=0}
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
 write(row){let o=row*BW*4;for(let i=0;i<NB;i++){tq.copy(this.q[i]).multiply(RQ[i]);tp.copy(REST[i]).applyQuaternion(tq);mm.makeRotationFromQuaternion(tq);const m=mm.elements,p=this.p[i],S=SCALE;
   data[o]=m[0]*S;data[o+1]=m[4]*S;data[o+2]=m[8]*S;data[o+3]=(p.x-tp.x)*S;data[o+4]=m[1]*S;data[o+5]=m[5]*S;data[o+6]=m[9]*S;data[o+7]=(p.y-tp.y)*S;data[o+8]=m[2]*S;data[o+9]=m[6]*S;data[o+10]=m[10]*S;data[o+11]=(p.z-tp.z)*S;o+=12}
  ['skin','jersey','trim','shorts','sock','shoe','numc','hair','gear'].forEach((k,i)=>{const c=color(this.col[k]||'#ffffff'),j=(row*BW+48+i)*4;data[j]=c.r;data[j+1]=c.g;data[j+2]=c.b;data[j+3]=k==='numc'?this.num:0})}
}
Figure.n=new V3();Figure.t=new V3();Figure.x=new V3();Figure.y=new V3();Figure.z=new V3();
const cc={},color=h=>cc[h]||(cc[h]=new T.Color(h));

// ---- shader
const HEADV=`uniform sampler2D uB;attribute float aId;attribute vec4 aSi;attribute vec4 aSw;attribute vec2 aAL;
mat4 bone(float b){int x=int(b+.5)*3,y=int(aId+.5);vec4 a=texelFetch(uB,ivec2(x,y),0),c=texelFetch(uB,ivec2(x+1,y),0),d=texelFetch(uB,ivec2(x+2,y),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
mat4 skinM(){vec4 w=aSw/dot(aSw,vec4(1.));return bone(aSi.x)*w.x+bone(aSi.y)*w.y+bone(aSi.z)*w.z+bone(aSi.w)*w.w;}`;
const uni={uB:{value:tex},uN:{value:null},uRim:{value:new T.Color('#dff3ff')},uRimK:{value:.3}};
function bodyMat(){const m=new T.MeshLambertMaterial();m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEADV+'\nvarying vec3 vB;varying vec3 vBN;varying float vAo;flat varying float vL;flat varying int vId;')
  .replace('#include <beginnormal_vertex>','mat4 sk=skinM();vec3 objectNormal=normalize(mat3(sk)*normal);vB=position;vBN=normal;vAo=aAL.x;vL=aAL.y;vId=int(aId+.5);')
  .replace('#include <begin_vertex>','vec3 transformed=(sk*vec4(position,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D uB,uN;uniform vec3 uRim;uniform float uRimK;varying vec3 vB;varying vec3 vBN;varying float vAo;flat varying float vL;flat varying int vId;
vec4 pal(int i){return texelFetch(uB,ivec2(48+i,vId),0);}
float ln(float d){float w=fwidth(d)*.75+.0004;return smoothstep(w,-w,d);}
float oval(vec2 p,vec2 c,vec2 r){return (length((p-c)/r)-1.)*min(r.x,r.y);}
float skinK=0.;`)
 .replace('#include <color_fragment>',`vec3 col;float ax=abs(vB.x);
 if(vL<.5){vec3 sk=pal(0).rgb;col=sk;skinK=1.;
  if(vB.y>1.45){ // face
   float f=step(.04,vB.z);vec2 p=vec2(ax,vB.y);
   col=mix(col,sk*vec3(1.05,.72,.66),(1.-smoothstep(.3,1.,length((p-vec2(.1,1.605))/vec2(.055,.04))))*.45*f);
   col=mix(col,vec3(1.),ln(oval(p,vec2(.062,1.668),vec2(.031,.034)))*f);
   col=mix(col,vec3(.055,.04,.045),ln(oval(p,vec2(.06,1.666),vec2(.021,.027)))*f);
   col=mix(col,vec3(1.),ln(oval(vB.xy,vec2(.052*sign(vB.x)+.012,1.677),vec2(.007,.008)))*f);
   float br=max(abs(vB.y-(1.725-.9*(ax-.062)*(ax-.062)*6.))-.009,abs(ax-.064)-.036);col=mix(col,pal(7).rgb*.8,ln(br)*f);
   float my=1.565+vB.x*vB.x*4.5;float mo=max(max(my-.0-vB.y,vB.y-(1.583+vB.x*vB.x*.8)),ax-.048);col=mix(col,vec3(.95),ln(mo)*f);
  }else if(vB.y<.62){float sy=.3;col=mix(col,pal(4).rgb,ln(vB.y-sy));col=mix(col,pal(2).rgb,ln(max(vB.y-.285,.255-vB.y)));if(vB.y<sy)skinK=0.;}
  else{float s=(ax-.2)*${Math.cos(D.armAngle).toFixed(5)}-(vB.y-1.405)*${Math.sin(D.armAngle).toFixed(5)};float w=max(.455-s,s-.495);if(ax>.2){col=mix(col,pal(8).rgb,ln(w));}}
 }else if(vL<1.5){col=pal(1).rgb;vec3 tr=pal(2).rgb;float s=(ax-.2)*${Math.cos(D.armAngle).toFixed(5)}-(vB.y-1.405)*${Math.sin(D.armAngle).toFixed(5)};
  vec2 aq=vec2(ax-.2,vB.y-1.405);float off=length(vec3(aq-vec2(${Math.cos(D.armAngle).toFixed(5)},-${Math.sin(D.armAngle).toFixed(5)})*s,vB.z));if(ax>.1){col=mix(col,tr,ln(max(.165-s,off-.125))*step(.0,s));col=mix(col,tr,ln(abs(s+.012)-.013)*step(1.3,vB.y));col=mix(col,tr,ln(abs(s-.034)-.013)*step(1.3,vB.y));}
  float ck=length(vec2(vB.x,(vB.z-.004)*1.05+max(0.,vB.z)*-.12));col=mix(col,tr,ln(ck-.092)*step(1.42,vB.y));
  bool bk=vBN.z<0.;vec2 n=vec2(bk?-vB.x:vB.x,vB.y);vec2 uv=(n-vec2(0.,bk?1.285:1.265))/(bk?vec2(.25,.21):vec2(.2,.165))+.5;
  if(abs(vBN.z)>.25&&all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){float id=pal(6).a;vec2 c=vec2(mod(id,8.),1.-floor(id/8.));col=mix(col,pal(6).rgb,texture2D(uN,(c+uv)/vec2(8.,2.)).a);}
 }else if(vL<2.5){col=pal(3).rgb;col=mix(col,pal(2).rgb,ln(abs(vB.z-.005)-.022)*step(.1,ax)*step(.0,ax-.08));}
 else if(vL<3.5){col=pal(5).rgb;col=mix(col,vec3(.96),ln(vB.y-.026));col=mix(col,vec3(1.),ln(max(abs(vB.z-.045)-.012,.035-vB.y)));}
 else if(vL<4.5){col=ax>.176?vec3(.93):vec3(.06,.065,.08);}
 else if(vL<8.5){col=pal(7).rgb;}
 else{col=pal(8).rgb;}
 diffuseColor.rgb=col;`)
 .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vAo;reflectedLight.directDiffuse*=mix(1.,vAo,.55);')
 .replace('#include <opaque_fragment>',`vec3 nn=normalize(vNormal);float rf=pow(1.-clamp(dot(nn,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=uRim*rf*uRimK*vAo*(.35+.65*diffuseColor.rgb);
 outgoingLight+=diffuseColor.rgb*vAo*.09;outgoingLight+=skinK*diffuseColor.rgb*vec3(.16,.045,.02)*(1.-rf);
 #include <opaque_fragment>`)};return m}
function depthMat(){const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});m.onBeforeCompile=s=>{s.uniforms.uB=uni.uB;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEADV).replace('#include <begin_vertex>','vec3 transformed=(skinM()*vec4(position,1.)).xyz;')};return m}

let meshes={},rows=[];
function build(scn){const mat=bodyMat(),dep=depthMat();
 const add=(o,head)=>{const g=new T.InstancedBufferGeometry(),n=o.pos.length?un(o.pos,Int16Array):0,N=n.length/3,p=new Float32Array(n.length);for(let i=0;i<n.length;i++)p[i]=n[i]/16000;
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(un(o.nor,Int8Array),3,true));const ao=un(o.ao,Uint8Array),ly=un(head?o.part:o.layer,Uint8Array),al=new Float32Array(N*2);for(let i=0;i<N;i++){al[i*2]=ao[i]/255;al[i*2+1]=ly[i]+(head?8:0)}g.setAttribute('aAL',new T.BufferAttribute(al,2));
  if(head){const a=new Uint8Array(N*4),w=new Uint8Array(N*4);for(let i=0;i<N;i++){a[i*4]=3;w[i*4]=255}g.setAttribute('aSi',new T.BufferAttribute(a,4));g.setAttribute('aSw',new T.BufferAttribute(w,4,true))}
  else{g.setAttribute('aSi',new T.BufferAttribute(un(o.si,Uint8Array),4));g.setAttribute('aSw',new T.BufferAttribute(un(o.sw,Uint8Array),4,true))}
  g.setIndex(new T.BufferAttribute(un(o.idx,Uint16Array),1));const id=new T.InstancedBufferAttribute(new Float32Array(MAX),1);id.setUsage(T.DynamicDrawUsage);g.setAttribute('aId',id);g.instanceCount=0;
  const m=new T.Mesh(g,mat);m.customDepthMaterial=dep;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scn.add(m);return m};
 meshes.body=add(D.body);for(const k in D.heads)meshes[k]=add(D.heads[k],1);
 const c=document.createElement('canvas');c.width=1024;c.height=256;uni.uN.value=new T.CanvasTexture(c);uni.uN.value.anisotropy=8;numbers()}
const NUMS=['7','11','84','3','22','19','5','88','24','50','8','31','2','42','15','9'];
function numbers(){const t=uni.uN.value,g=t.image.getContext('2d');g.clearRect(0,0,1024,256);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';NUMS.forEach((n,i)=>{g.save();g.translate(64+i%8*128,(i<8?64:192)+4);g.scale(n.length>1?.74:1,1.12);g.font='900 92px Unbounded,"Arial Black",sans-serif';g.fillText(n,0,0);g.restore()});t.needsUpdate=true}
window.FIGURE={SCALE,MAX,Figure,build,numbers,O,LEN:{UA,FA,TH,SH},REST,uni,X,Y,Z,HEADS:Object.keys(D.heads),
 begin(){rows.length=0},add(f){if(rows.length<MAX){f.write(rows.length);rows.push(f)}},
 end(){tex.needsUpdate=true;const n={};for(const k in meshes)n[k]=0;rows.forEach((f,i)=>{for(const k of['body',f.style]){const m=meshes[k];if(m)m.geometry.attributes.aId.setX(n[k]++,i)}});for(const k in meshes){const g=meshes[k].geometry;g.instanceCount=n[k];meshes[k].visible=n[k]>0;g.attributes.aId.needsUpdate=true}}};
})();
