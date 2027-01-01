// The League Night players' bodies: the mesh from players.js, a 16-bone skeleton and the shader that draws everyone in a
// few draw calls. motion.js decides the poses; this file only turns a pose into something on screen.
// The body is modelled in metres and drawn SCALE times bigger. True to life would be 1.09 yards per metre, so these are close
// to real size: that's what makes 7 yards a second look like a sprint.
(function(){
const T=THREE,{Vector3:V3,Quaternion:Q4}=T,SCALE=1.36,MAX=20,BW=72;
const D=window.PLAYERS,J=D.joints,NB=D.bones.length+2,PC=NB*3;
const un=(s,C)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new C(u.buffer)};
const X=new V3(1,0,0),Y=new V3(0,1,0),Z=new V3(0,0,1);
const v3=a=>new V3(a[0],a[1],a[2]),flip=a=>new V3(-a[0],a[1],a[2]);

// ---- skeleton at rest
const REST=[v3(J.hips),v3(J.spine),v3(J.chest),v3(J.head),v3(J.uarm),v3(J.fore),v3(J.hand),flip(J.uarm),flip(J.fore),flip(J.hand),v3(J.thigh),v3(J.shin),v3(J.foot),flip(J.thigh),flip(J.shin),flip(J.foot)],TOE=[.104,.018,.118];REST.push(v3(TOE),flip(TOE)); // the last two aren't in the mesh file: build() gives the front of each foot its own joint
const aq=s=>new Q4().setFromAxisAngle(Z,s*(Math.PI/2-D.armAngle)).invert(),RQ=REST.map((_,i)=>i>=4&&i<=6?aq(1):i>=7&&i<=9?aq(-1):new Q4());
const rel=(a,b)=>REST[a].clone().sub(REST[b]),O={spine:rel(1,0),chest:rel(2,1),head:rel(3,2),shL:rel(4,2),shR:rel(7,2),hipL:rel(10,0),hipR:rel(13,0),toe:REST[16].clone().sub(REST[12])};
// legs are drawn LEG times as long as the mesh has them: each thigh and shin is stretched along its own length
const LEG=1.1,long=i=>i===10||i===11||i===13||i===14?LEG:1;
const UA=REST[4].distanceTo(REST[5]),FA=REST[5].distanceTo(REST[6]),TH=REST[10].distanceTo(REST[11])*LEG,SH=REST[11].distanceTo(REST[12])*LEG,HAND=.07;

const data=new Float32Array(BW*MAX*4),tex=new T.DataTexture(data,BW,MAX,T.RGBAFormat,T.FloatType);tex.needsUpdate=true;
const tq=new Q4(),tp=new V3(),e1=new V3(),e2=new V3(),e3=new V3(),mm=new T.Matrix4();

// what each part is coloured with. Sleeves, tights and gloves fall back to bare skin
const PAL=['skin','jersey','trim','shorts','sock','shoe','numc','hair','gear','sleeveL','sleeveR','tight','glove','beard','grime'],BARE={sleeveL:1,sleeveR:1,tight:1,glove:1};
// one player's skeleton: pos/rot of every bone, in metres
class Figure{
 constructor(){this.p=REST.map(v=>v.clone());this.q=REST.map(()=>new Q4());this.style='crop';this.col={};this.num=0;this.sweat=0;this.dirt=0;this.stubble=0}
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
 write(row){let o=row*BW*4;for(let i=0;i<NB;i++){tq.copy(this.q[i]).multiply(RQ[i]);const lg=long(i);tp.copy(REST[i]);tp.y*=lg;tp.applyQuaternion(tq);mm.makeRotationFromQuaternion(tq);const m=mm.elements,p=this.p[i],S=SCALE;
   m[4]*=lg;m[5]*=lg;m[6]*=lg;data[o]=m[0]*S;data[o+1]=m[4]*S;data[o+2]=m[8]*S;data[o+3]=(p.x-tp.x)*S;data[o+4]=m[1]*S;data[o+5]=m[5]*S;data[o+6]=m[9]*S;data[o+7]=(p.y-tp.y)*S;data[o+8]=m[2]*S;data[o+9]=m[6]*S;data[o+10]=m[10]*S;data[o+11]=(p.z-tp.z)*S;o+=12}
  PAL.forEach((k,i)=>{const c=color(this.col[k]||(BARE[k]?this.col.skin:'#ffffff')),j=(row*BW+PC+i)*4;data[j]=c.r;data[j+1]=c.g;data[j+2]=c.b;data[j+3]=k==='numc'?this.num:k==='jersey'?this.sweat:k==='grime'?this.dirt:k==='trim'?(this.stripe?1:0):k==='beard'?this.stubble:this.col[k]?1:0})}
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
vec4 pal(int i){return texelFetch(uB,ivec2(${PC}+i,vId),0);}
float ln(float d){float w=fwidth(d)*.75+.0004;return smoothstep(w,-w,d);}
float oval(vec2 p,vec2 c,vec2 r){return (length((p-c)/r)-1.)*min(r.x,r.y);}
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noi(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float skinK=0.;`)
 .replace('#include <color_fragment>',`vec3 col;float ax=abs(vB.x);vec4 gr=pal(14);float gb=0.,s=(ax-SHX)*CA-(vB.y-SHY)*SA;
 if(vL<.5){vec3 sk=pal(0).rgb;col=sk;skinK=1.;
  if(vB.y>1.5&&ax<.13){ // face: just eyes, brows, a mouth and whatever he hasn't shaved
   float f=step(.045,vB.z);vec4 bd=pal(13);
   col=mix(col,sk*vec3(.86,.7,.66),(1.-smoothstep(.0,.05,length(vec2(ax-.034,vB.y-1.677))))*.5*f);
   float jaw=smoothstep(1.625,1.6,vB.y+ax*-.35+max(0.,.03-vB.z)*.5)*smoothstep(-.03,.01,vB.z)*smoothstep(1.53,1.55,vB.y);
   float lip=1.-smoothstep(.0,.006,max(abs(vB.y-1.6215)-.006,ax-.03));jaw=max(jaw,lip*f);
   float mo=ln(max(abs(vB.y-1.609+ax*.08)-.0028,ax-.021))*f;
   col=mix(col,bd.rgb,jaw*bd.a);col=mix(col,sk*vec3(.5,.3,.28),mo);
   col=mix(col,vec3(.86),ln(oval(vec2(ax,vB.y),vec2(.034,1.676),vec2(.0125,.0062)))*f);
   col=mix(col,vec3(.05,.035,.03),ln(oval(vec2(ax,vB.y),vec2(.034,1.6765),vec2(.0062,.0068)))*f);
   col=mix(col,pal(7).rgb*.7,ln(max(abs(vB.y-1.6965+ax*.06)-.0042,abs(ax-.036)-.019))*f*.9);
  }else if(vB.y<.72){ // legs: tights if he wears them, a tall sock, turf burn on the knees
   vec4 tg=pal(11);col=tg.rgb;skinK=1.-tg.a;float sy=mix(.3,.2,tg.a);col=mix(col,pal(4).rgb,ln(vB.y-sy));if(vB.y<sy)skinK=0.;
   gb=.34*(1.-smoothstep(.02,.13,abs(vB.y-.49)))*step(0.,vB.z)+.16*(1.-smoothstep(.1,.34,vB.y));
  }else if(s>.1){vec4 sl=pal(vB.x>0.?9:10);float on=ln(s-(U1+U2-.02));col=mix(col,sl.rgb,on);skinK=1.-sl.a*on;
   vec4 gl=pal(12);float g=ln(U1+U2-.012-s);col=mix(col,gl.rgb,g);skinK*=1.-gl.a*g;
   col=mix(col,pal(8).rgb,ln(max(U1+U2-.035-s,s-(U1+U2-.008)))*(1.-gl.a));gb=.3*(1.-smoothstep(.03,.1,abs(s-U1)));}
 }else if(vL<1.5){vec4 je=pal(1);col=je.rgb;vec3 tr=pal(2).rgb;vec2 aq=vec2(ax-SHX,vB.y-SHY);float off=length(vec3(aq-vec2(CA,-SA)*s,vB.z+.008));
  bool bk=vBN.z<0.;
  if(ax>.1)col=mix(col,tr,ln(max(.142-s,off-.125))*step(0.,s));                       // sleeve hem
  col=mix(col,tr,ln(max(abs(vB.z+.004)-.034,vB.y-1.29))*step(.11,ax)*step(s,.08));       // side panel
  col=mix(col,tr,ln(length(vec2(vB.x,(vB.z-.004)*1.05-max(0.,vB.z)*.12))-.088)*step(1.44,vB.y)); // collar
  vec2 n=vec2(bk?-vB.x:vB.x,vB.y);vec2 uv=(n-vec2(0.,bk?1.27:1.285))/(bk?vec2(.27,.25):vec2(.2,.17))+.5;
  if(abs(vBN.z)>.25&&all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){float id=pal(6).a;vec2 c=vec2(mod(id,8.),2.-floor(id/8.));col=mix(col,pal(6).rgb,texture2D(uN,(c+uv)/vec2(8.,3.)).a);}
  if(pal(2).a>.5)col=mix(col,vec3(.02),ln(.012-abs(mod(ax+.021,.042)-.021)-.0015)*step(s,.1));
  // sweat comes through between the shoulders, down the chest and under the arms
  float sw=max(1.-smoothstep(.0,.13,length(vec2(vB.x*1.25,(vB.y-1.3)*.62))),1.-smoothstep(.02,.1,length(vec2(ax-.18,vB.y-1.33))));
  col*=1.-.36*smoothstep(.35,.75,sw*.8+noi(vB*26.)*.45)*je.a;
  gb=.1+.18*(1.-smoothstep(.96,1.15,vB.y));
 }else if(vL<2.5){col=pal(3).rgb;col=mix(col,pal(2).rgb,ln(max(abs(vB.z-.002)-.012,.0)-.004)*step(.12,ax));gb=.3*(1.-smoothstep(.02,.14,abs(vB.z+.09)))+.12;}
 else if(vL<3.5){col=pal(5).rgb;col=mix(col,vec3(.8),ln(vB.y-.02));gb=.25;}
 else if(vL<4.5){col=ax>.172?vec3(.8):vec3(.05,.052,.06);}
 else if(vL<8.5){col=pal(7).rgb;}
 else{col=pal(8).rgb;}
 float d1=noi(vB*17.+float(vId)*3.1)*.6+noi(vB*47.)*.4;col=mix(col,gr.rgb*(.65+.6*d1),smoothstep(1.02-gr.a*.55-gb*gr.a*1.3,1.16-gr.a*.4-gb*gr.a*1.3,d1+.18)*.78*step(.001,gr.a));
 diffuseColor.rgb=col;`.replace(/SHX/g,F5(D.sh[0])).replace(/SHY/g,F5(D.sh[1])).replace(/CA/g,F5(Math.cos(D.armAngle))).replace(/SA/g,F5(Math.sin(D.armAngle))).replace(/U1/g,F5(UA)).replace(/U2/g,F5(FA)))
 .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vAo;reflectedLight.directDiffuse*=mix(1.,vAo,.55);')
 .replace('#include <opaque_fragment>',`vec3 nn=normalize(vNormal);float rf=pow(1.-clamp(dot(nn,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=uRim*rf*uRimK*vAo*(.35+.65*diffuseColor.rgb);
 outgoingLight+=diffuseColor.rgb*vAo*.05;outgoingLight+=skinK*diffuseColor.rgb*vec3(.07,.02,.01)*(1.-rf);outgoingLight+=skinK*uRim*pow(clamp(dot(nn,normalize(vec3(-.25,.75,.5))),0.,1.),22.)*.16;
 #include <opaque_fragment>`)};return m}
function depthMat(){const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});m.onBeforeCompile=s=>{s.uniforms.uB=uni.uB;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEADV).replace('#include <begin_vertex>','vec3 transformed=(skinM()*vec4(position,1.)).xyz;')};return m}

let meshes={},rows=[];
function build(scn){const mat=bodyMat(),dep=depthMat();
 const add=(o,head)=>{const g=new T.InstancedBufferGeometry(),n=o.pos.length?un(o.pos,Int16Array):0,N=n.length/3,p=new Float32Array(n.length);for(let i=0;i<n.length;i++)p[i]=n[i]/16000;
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(un(o.nor,Int8Array),3,true));const ao=un(o.ao,Uint8Array),ly=un(head?o.part:o.layer,Uint8Array),al=new Float32Array(N*2);for(let i=0;i<N;i++){al[i*2]=ao[i]/255;al[i*2+1]=ly[i]+(head?8:0)}g.setAttribute('aAL',new T.BufferAttribute(al,2));
  if(head){const a=new Uint8Array(N*4),w=new Uint8Array(N*4);for(let i=0;i<N;i++){a[i*4]=3;w[i*4]=255}g.setAttribute('aSi',new T.BufferAttribute(a,4));g.setAttribute('aSw',new T.BufferAttribute(w,4,true))}
  else{const si=un(o.si,Uint8Array),sw=un(o.sw,Uint8Array);
   for(let i=0;i<N;i++){const x=p[i*3],y=p[i*3+1],z=p[i*3+2],l=ly[i];
    if((l===0||l===3)&&y<.14&&z>.09){const t=Math.min(1,Math.max(0,(z-.1)/.04)),F=x>=0?12:15;let a=-1,b=-1;for(let k=0;k<4;k++)if(si[i*4+k]===F&&sw[i*4+k])a=i*4+k;else if(!sw[i*4+k])b=i*4+k;if(a>=0&&b>=0){const w=Math.round(sw[a]*t);sw[a]-=w;sw[b]=w;si[b]=x>=0?16:17}} // toes
    if(l===0&&y>.56&&y<.84&&Math.abs(x)<.22){const k=1-.24*Math.min(1,(y-.56)/.05),c=x>=0?.096:-.096;p[i*3]=c+(x-c)*k;p[i*3+2]=.004+(z-.004)*k}} // thighs under the shorts are a little slimmer, so they never come through the cloth
   g.setAttribute('aSi',new T.BufferAttribute(si,4));g.setAttribute('aSw',new T.BufferAttribute(sw,4,true))}
  g.setIndex(new T.BufferAttribute(un(o.idx,Uint16Array),1));const id=new T.InstancedBufferAttribute(new Float32Array(MAX),1);id.setUsage(T.DynamicDrawUsage);g.setAttribute('aId',id);g.instanceCount=0;
  const m=new T.Mesh(g,mat);m.customDepthMaterial=dep;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scn.add(m);return m};
 meshes.body=add(D.body);for(const k in D.heads)meshes[k]=add(D.heads[k],1);
 const c=document.createElement('canvas');c.width=1024;c.height=384;uni.uN.value=new T.CanvasTexture(c);uni.uN.value.anisotropy=8;numbers()}
const NUMS=['12','81','84','28','55','19','4','88','24','50','8','33','2','42','15','99','21','7','60','31','',''];
function numbers(){const t=uni.uN.value,g=t.image.getContext('2d');g.clearRect(0,0,1024,384);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';NUMS.forEach((n,i)=>{g.save();g.translate(64+i%8*128,64+(i>>3)*128+6);g.scale(n.length>1?1.02:1.15,1);g.font='800 122px "Barlow Condensed","Arial Narrow",sans-serif';g.fillText(n,0,0);g.restore()});t.needsUpdate=true}
window.FIGURE={SCALE,MAX,Figure,build,numbers,O,LEN:{UA,FA,TH,SH},LEG,REST,uni,X,Y,Z,HEADS:Object.keys(D.heads),
 begin(){rows.length=0},add(f){if(rows.length<MAX){f.write(rows.length);rows.push(f)}},
 end(){tex.needsUpdate=true;const n={};for(const k in meshes)n[k]=0;rows.forEach((f,i)=>{for(const k of['body',f.style]){const m=meshes[k];if(m)m.geometry.attributes.aId.setX(n[k]++,i)}});for(const k in meshes){const g=meshes[k].geometry;g.instanceCount=n[k];meshes[k].visible=n[k]>0;g.attributes.aId.needsUpdate=true}}};
})();
