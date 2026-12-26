// The Blacktop players' bodies: the mesh from players.js, a 16-bone skeleton and the comic shader (two tones, halftone,
// inked seams) that draws everyone in a few draw calls. motion.js decides the poses; this file only turns a pose into
// something on screen. The body is modelled in metres and drawn SCALE times bigger.
(function(){
const T=THREE,{Vector3:V3,Quaternion:Q4}=T,SCALE=1.88,MAX=40,BW=72;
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

// what each part is coloured with. Sleeves, tights and gloves fall back to bare skin
const PAL=['skin','jersey','trim','shorts','sock','shoe','numc','hair','gear','sleeveL','sleeveR','tight','glove','beard','grime','chain','kit','sole'],BARE={sleeveL:1,sleeveR:1,tight:1,glove:1};
// one player's skeleton: pos/rot of every bone, in metres
class Figure{
 constructor(){this.p=REST.map(v=>v.clone());this.q=REST.map(()=>new Q4());this.style='crop';this.col={};this.num=0;this.sweat=0;this.dirt=0;this.stubble=0;this.sq=1}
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
 write(row){let o=row*BW*4;const VY=this.sq||1,HX=1/Math.sqrt(VY),gx=this.p[0].x,gz=this.p[0].z;for(let i=0;i<NB;i++){tq.copy(this.q[i]).multiply(RQ[i]);tp.copy(REST[i]).applyQuaternion(tq);mm.makeRotationFromQuaternion(tq);const m=mm.elements,p=this.p[i],S=SCALE;
   const A=S*HX,B=S*VY; // sq squashes or stretches him about the ground under his hips
   data[o]=m[0]*A;data[o+1]=m[4]*A;data[o+2]=m[8]*A;data[o+3]=(gx+(p.x-tp.x-gx)*HX)*S;data[o+4]=m[1]*B;data[o+5]=m[5]*B;data[o+6]=m[9]*B;data[o+7]=(p.y-tp.y)*B;data[o+8]=m[2]*A;data[o+9]=m[6]*A;data[o+10]=m[10]*A;data[o+11]=(gz+(p.z-tp.z-gz)*HX)*S;o+=12}
  PAL.forEach((k,i)=>{const c=color(this.col[k]||(BARE[k]?this.col.skin:'#ffffff')),j=(row*BW+48+i)*4;data[j]=c.r;data[j+1]=c.g;data[j+2]=c.b;data[j+3]=k==='numc'?this.num:k==='jersey'?this.sweat:k==='grime'?this.dirt:k==='trim'?(this.stripe?1:0):k==='beard'?this.stubble:k==='kit'?(this.col.tank?1:this.col.hood?2:0):this.col[k]?1:0})}
}
Figure.n=new V3();Figure.t=new V3();Figure.x=new V3();Figure.y=new V3();Figure.z=new V3();
const F5=v=>v.toFixed(5);
const cc={},color=h=>cc[h]||(cc[h]=new T.Color(h));

// ---- shader
const HEADV=`uniform sampler2D uB;attribute float aId;attribute vec4 aSi;attribute vec4 aSw;attribute vec2 aAL;
mat4 bone(float b){int x=int(b+.5)*3,y=int(aId+.5);vec4 a=texelFetch(uB,ivec2(x,y),0),c=texelFetch(uB,ivec2(x+1,y),0),d=texelFetch(uB,ivec2(x+2,y),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
bool wears(){if(aAL.y<4.5||aAL.y>6.5)return true;vec4 k=texelFetch(uB,ivec2(aAL.y<5.5?63:64,int(aId+.5)),0);return aAL.y<5.5?k.a>.5:k.a>1.5;} // chain and hood are only on some
mat4 skinM(){if(!wears())return mat4(0.);vec4 w=aSw/dot(aSw,vec4(1.));return bone(aSi.x)*w.x+bone(aSi.y)*w.y+bone(aSi.z)*w.z+bone(aSi.w)*w.w;}`;
const uni={uB:{value:tex},uN:{value:null},uRim:{value:new T.Color('#ff9a3d')},uRimK:{value:1},uDot:{value:4},uKey:{value:new T.Color(1.12,1.06,.97)},uSh:{value:new T.Color(.5,.6,.78)}};
const HS=D.headS,HP=D.headP;
function bodyMat(){const m=new T.MeshLambertMaterial();m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEADV+'\nvarying vec3 vB;varying vec3 vBN;varying float vAo;flat varying float vL;flat varying int vId;')
  .replace('#include <beginnormal_vertex>','mat4 sk=skinM();vec3 objectNormal=mat3(sk)*normal;objectNormal/=max(1e-5,length(objectNormal));vB=position;vBN=normal;vAo=aAL.x;vL=aAL.y;vId=int(aId+.5);')
  .replace('#include <begin_vertex>','vec3 transformed=(sk*vec4(position,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D uB,uN;uniform vec3 uRim,uKey,uSh;uniform float uRimK,uDot;varying vec3 vB;varying vec3 vBN;varying float vAo;flat varying float vL;flat varying int vId;
const vec3 INK=vec3(.012,.012,.02);
vec4 pal(int i){return texelFetch(uB,ivec2(48+i,vId),0);}
float ln(float d){float w=fwidth(d)*.75+.0003;return smoothstep(w,-w,d);}
float oval(vec2 p,vec2 c,vec2 r){return (length((p-c)/r)-1.)*min(r.x,r.y);}
float seg(vec2 p,vec2 a,vec2 b,float r){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float skinK=0.,shine=0.;`)
 .replace('#include <color_fragment>',`vec3 col;float ax=abs(vB.x);vec4 kit=pal(16);float line=0.,s=(ax-SHX)*CA-(vB.y-SHY)*SA;vec3 tr=pal(2).rgb;
 if(vL<.5){if(abs(kit.a-1.)>.5&&vB.y<1.475&&vB.y>1.1&&s<.12&&vB.z<.03)discard;vec3 sk=pal(0).rgb;col=sk;skinK=1.;
  if(vB.y>1.5&&ax<.13){ // a comic face: heavy brows and lids, a wedge of a nose, a crooked mouth
   vec3 h=vec3(vB.x/HS,HP+(vB.y-HP)/HS,vB.z/HS);float f=step(.03,h.z);ax=abs(h.x);vec2 e=vec2(ax,h.y);vec4 bd=pal(13);
   float jaw=smoothstep(1.618,1.612,h.y-ax*.3+max(0.,.02-h.z)*.7)*step(-.012,h.z)*step(1.548-h.z*.12,h.y);
   jaw*=1.-ln(oval(vec2(h.x,h.y),vec2(0.,1.6065),vec2(.031,.0125)));float tash=ln(seg(e,vec2(0.,1.6215),vec2(.03,1.612),.0045))*f;
   col=mix(col,bd.rgb,max(step(.3,bd.a)*tash,jaw*(bd.a>.75?1.:bd.a>.3?.3:0.)));
   float gt=ln(oval(vec2(h.x,h.y),vec2(0.,1.578),vec2(.021,.019)))*f;col=mix(col,bd.rgb,gt*step(.3,bd.a));
   line=max(line,ln(seg(vec2(h.x,h.y),vec2(-.02,1.6075),vec2(.024,1.611),.0024))*f);
   line=max(line,ln(seg(e,vec2(.0165,1.637),vec2(.008,1.6315),.002))*f);
   col=mix(col,vec3(.95,.93,.88),ln(oval(e,vec2(.0355,1.671),vec2(.018,.0115)))*f);
   float eye=max(ln(oval(e,vec2(.034,1.671),vec2(.0068,.0095))),ln(seg(e,vec2(.0165,1.676),vec2(.0545,1.6835),.0036)))*f;line=max(line,eye);
   col=mix(col,pal(7).rgb*.6,ln(seg(e,vec2(.0165,1.692),vec2(.056,1.7035),.0062))*f);
   line=max(line,ln(seg(e,vec2(.05,1.628),vec2(.036,1.612),.0013))*f*.7);
  }else if(vB.y<.72){ // shin, sock with two bands, tights on some
   vec4 tg=pal(11);col=tg.rgb;skinK=1.-tg.a;float sy=.33;float so=ln(vB.y-sy);col=mix(col,pal(4).rgb,so);skinK*=1.-so;
   col=mix(col,tr,ln(abs(abs(vB.y-.297)-.012)-.0065));line=ln(abs(vB.y-sy)-.0022);
   line=max(line,ln(abs(abs(ax-.097)-.02+(vB.y-.49)*.4)-.0016)*step(abs(vB.y-.475),.016)*step(.02,vB.z)*skinK*.8);
  }else if(s>.09){vec4 sl=pal(vB.x>0.?9:10);float a1=ln(s-(U1+U2-.02)),a0=ln((kit.a>.5&&kit.a<1.5?.15:.02)-s),on=a1*a0;col=mix(col,sl.rgb,on*sl.a);skinK=1.-sl.a*on;
   vec4 gl=pal(12);float w=U1+U2,g=ln(w+.01-s);col=mix(col,gl.rgb,g*gl.a);skinK*=1.-gl.a*g;
   float wb=ln(abs(s-(w-.035))-.024);col=mix(col,pal(8).rgb,wb);skinK*=1.-wb;                // wristband in his letter's colour
   line=ln(abs(abs(s-(w-.035))-.025)-.002);line=max(line,ln(abs(s-.15)-.0022)*sl.a*step(.5,kit.a)*step(kit.a,1.5));
   float fa=vB.z+.008;line=max(line,step(w+.075,s)*ln(min(min(abs(fa+.02),abs(fa-.0015)),abs(fa-.0235))-.0014));       // between the fingers
  }
 }else if(vL<1.5){vec4 je=pal(1);col=je.rgb;bool tank=kit.a>.5&&kit.a<1.5,bk=vBN.z<0.;
  if(tank){float hole=ax-.146-.34*max(0.,1.37-vB.y);if(hole>0.&&vB.y>1.18)discard;if(vB.y>1.15)col=mix(col,tr,ln(-.017-hole));}
  else if(vB.y>1.17||ax>.24){col=mix(col,tr,ln(.105-s)*step(.1,ax));line=max(line,ln(abs(s-.105)-.0026)*step(.12,ax));line=max(line,ln(.2375-s)*step(.12,ax));
   col=mix(col,je.rgb,ln(abs(s-.2)-.012)*step(.12,ax));}
  col=mix(col,tr,ln(max(abs(vB.z+.004)-.034,vB.y-1.25))*step(.1,ax));line=max(line,ln(max(abs(abs(vB.z+.004)-.035)-.0018,vB.y-1.25))*step(.1,ax));  // side panel
  float cr=length(vec2(vB.x,(vB.z-.004)*1.05-max(0.,vB.z)*.12));if(vB.y>1.43){col=mix(col,tr,ln(cr-.094));line=max(line,ln(abs(cr-.095)-.0022));}
  line=max(line,ln(vB.y-.847+.02*sin(ax*18.)));col=mix(col,tr,ln(abs(vB.y-.885+.02*sin(ax*18.))-.012));
  // folds, inked where the cloth really dips
  float f1=sin(ax*34.+vB.z*30.+sin(vB.y*9.)*1.4),f2=sin((ax*.9-vB.y)*40.),m1=smoothstep(1.02,.9,vB.y),m2=smoothstep(.12,.17,ax)*step(s,.09)*smoothstep(1.43,1.36,vB.y);
  line=max(line,ln((f1+.975)*.03+(1.-m1)*.003)*step(.05,m1)*step(ax,.13)*.85);line=max(line,ln((f2+.97)*.025+(1.-m2)*.003)*step(.05,m2)*.85);
  vec2 n=vec2(bk?-vB.x:vB.x,vB.y);vec2 uv=(n-vec2(0.,bk?1.235:1.255))/(bk?vec2(.36,.34):vec2(.27,.25))+.5;
  if(abs(vBN.z)>.2&&all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){float id=pal(6).a;vec2 c=vec2(mod(id,8.),2.-floor(id/8.));vec4 nt=texture2D(uN,(c+uv)/vec2(8.,3.));float na=smoothstep(.4,.6,nt.a);col=mix(col,mix(INK,pal(6).rgb,smoothstep(.4,.6,nt.r)),na);line*=1.-na;}
  if(pal(2).a>.5)col=mix(col,vec3(.02),ln(.012-abs(mod(ax+.021,.042)-.021)-.0015)*step(s,.1));
 }else if(vL<2.5){vec4 sh=pal(3);col=sh.rgb;float sd=abs(vB.z-.004)-.022;col=mix(col,tr,ln(sd)*step(.13,ax));line=ln(abs(sd)-.002)*step(.13,ax);
  float hy=vB.y+vB.z*.1;col=mix(col,tr,ln(abs(hy-.468)-.011));line=max(line,ln(hy-.4415));
  float v=atan(vB.z-.01,ax-.112);line=max(line,ln((sin(v*5.+1.)+.975)*.03+max(0.,vB.y-.6)*.02)*step(vB.y,.68)*.9);}
 else if(vL<3.5){col=pal(5).rgb;vec4 so=pal(17);col=mix(col,tr,ln(max(.168-vB.y,-.03-vB.z)));col=mix(col,tr,ln(max(-.07-vB.z+.004,vB.z+.02-.0)-.0)*step(vB.y,.0));
  float sole=ln(vB.y-.041);col=mix(col,vec3(.93,.92,.88),sole);col=mix(col,vec3(.93,.92,.88),ln(max(.168-vB.z,vB.y-.075)));line=ln(abs(vB.y-.042)-.0024);
  line=max(line,ln(abs(vB.z-.168)-.0022)*step(.041,vB.y)*step(vB.y,.075));
  float lc=abs(mod(vB.z*.8-vB.y*.6,.026)-.013)-.0045;col=mix(col,vec3(.93,.92,.88),ln(max(lc,abs(ax-.103)-.021))*step(.02,vB.z)*step(vB.z,.13)*step(.075,vB.y));
  col=mix(col,so.a>.5?so.rgb:tr,ln(max(abs((vB.y-.075)-(vB.z-.03)*.38)-.011,abs(vB.z-.03)-.065))*step(.03,abs(ax-.102)));shine=.5;}
 else if(vL<4.5)col=pal(8).rgb;
 else if(vL<5.5){col=pal(15).rgb;shine=1.;line=ln((.75-sin((ax*1.4+vB.y)*170.))*.012)*step(1.29,vB.y)*.6;}
 else if(vL<6.5){col=kit.rgb;if(vB.z>.09&&ax<.08)col=vec3(.9,.88,.82);}
 else if(vL<8.5){col=pal(7).rgb;shine=.16;}
 else if(vL<9.5){col=pal(8).rgb;}
 else if(vL<10.5){col=vec3(.025,.026,.035);shine=1.;}
 else col=vec3(.93,.9,.82);
 col=mix(col,INK,clamp(line,0.,1.));diffuseColor.rgb=vec3(1.);`.replace(/SHX/g,F5(D.sh[0])).replace(/SHY/g,F5(D.sh[1])).replace(/\bCA\b/g,F5(Math.cos(D.armAngle))).replace(/\bSA\b/g,F5(Math.sin(D.armAngle))).replace(/\bU1\b/g,F5(UA)).replace(/\bU2\b/g,F5(FA)).replace(/\bHS\b/g,F5(HS)).replace(/\bHP\b/g,F5(HP)))
 .replace('#include <opaque_fragment>',`vec3 nn=normalize(vNormal),vv=normalize(vViewPosition);float ndv=clamp(dot(nn,vv),0.,1.);
 float ref=1.;vec3 ld=vec3(-.4,.7,.5);
 #if NUM_DIR_LIGHTS > 0
 ref=max(.001,dot(directionalLights[0].color,vec3(.3333))*RECIPROCAL_PI);ld=directionalLights[0].direction;
 #endif
 float lit=dot(reflectedLight.directDiffuse,vec3(.3333))/ref-(1.-vAo)*.45,w=fwidth(lit)*.6+.004;
 float key=smoothstep(.3-w,.3+w,lit);
 vec2 hg=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/uDot;float hr=.66*smoothstep(-.05,.3,lit),hd=length(fract(hg)-.5);key=max(key,smoothstep(hr+.12,hr-.12,hd)*step(.02,lit)*.8);
 vec3 sc=mix(uSh,uSh*vec3(1.25,.98,.84),skinK);
 outgoingLight=mix(col*sc,col*uKey,key);
 outgoingLight=mix(outgoingLight,INK,smoothstep(.36,.3,vAo)*.55);
 float sp=dot(nn,normalize(ld+vv));outgoingLight+=(skinK*.10*step(.93,sp)+shine*.35*step(.9,sp))*step(.1,lit);
 float rim=(1.-ndv)*(.45+.55*dot(nn,normalize(vec3(.8,.55,-.2))));outgoingLight=mix(outgoingLight,uRim*(.55+.6*col)+.08*uRim,smoothstep(.47,.52,rim)*.85*uRimK*(1.-line));
 float rim2=(1.-ndv)*(.45+.55*dot(nn,normalize(vec3(-.9,.1,-.2))));outgoingLight+=vec3(.02,.20,.22)*smoothstep(.46,.5,rim2)*uRimK*(.4+col);
 #include <opaque_fragment>`)};return m}
function depthMat(){const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});m.onBeforeCompile=s=>{s.uniforms.uB=uni.uB;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEADV).replace('#include <begin_vertex>','vec3 transformed=(skinM()*vec4(position,1.)).xyz;')};return m}
// afterimages: a flat silhouette printed in halftone, so it needs no blending
const ghostMat=()=>new T.ShaderMaterial({uniforms:uni,depthWrite:false,vertexShader:HEADV+`\nflat varying vec4 vC;varying float vY;void main(){vC=texelFetch(uB,ivec2(48,int(aId+.5)),0);vec4 p=skinM()*vec4(position,1.);vY=p.y;gl_Position=projectionMatrix*viewMatrix*vec4(p.xyz,1.);}`,
 fragmentShader:`uniform float uDot;flat varying vec4 vC;varying float vY;void main(){vec2 g=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/(uDot*1.15);if(length(fract(g)-.5)>vC.a*.72)discard;gl_FragColor=vec4(vC.rgb,1.);\n#include <colorspace_fragment>\n}`});

let meshes={},ghosts={},rows=[],gRows=[];
function build(scn){const mat=bodyMat(),dep=depthMat(),gm=ghostMat();
 const add=(o,head)=>{const g=new T.InstancedBufferGeometry(),n=o.pos.length?un(o.pos,Int16Array):0,N=n.length/3,p=new Float32Array(n.length);for(let i=0;i<n.length;i++)p[i]=n[i]/16000;
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(un(o.nor,Int8Array),3,true));const ao=un(o.ao,Uint8Array),ly=un(head?o.part:o.layer,Uint8Array),al=new Float32Array(N*2);for(let i=0;i<N;i++){al[i*2]=ao[i]/255;al[i*2+1]=ly[i]+(head?8:0)}g.setAttribute('aAL',new T.BufferAttribute(al,2));
  if(head){const a=new Uint8Array(N*4),w=new Uint8Array(N*4);for(let i=0;i<N;i++){a[i*4]=3;w[i*4]=255}g.setAttribute('aSi',new T.BufferAttribute(a,4));g.setAttribute('aSw',new T.BufferAttribute(w,4,true))}
  else{g.setAttribute('aSi',new T.BufferAttribute(un(o.si,Uint8Array),4));g.setAttribute('aSw',new T.BufferAttribute(un(o.sw,Uint8Array),4,true))}
  g.setIndex(new T.BufferAttribute(un(o.idx,Uint16Array),1));const id=new T.InstancedBufferAttribute(new Float32Array(MAX),1);id.setUsage(T.DynamicDrawUsage);g.setAttribute('aId',id);g.instanceCount=0;
  const m=new T.Mesh(g,mat);m.customDepthMaterial=dep;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scn.add(m);
  const g2=new T.InstancedBufferGeometry();for(const k in g.attributes)if(k!=='aId')g2.setAttribute(k,g.attributes[k]);g2.setIndex(g.index);const i2=new T.InstancedBufferAttribute(new Float32Array(MAX),1);i2.setUsage(T.DynamicDrawUsage);g2.setAttribute('aId',i2);g2.instanceCount=0;m.ghost=new T.Mesh(g2,gm);m.ghost.frustumCulled=false;m.ghost.visible=false;m.ghost.renderOrder=5;scn.add(m.ghost);return m};
 meshes.body=add(D.body);for(const k in D.heads)meshes[k]=add(D.heads[k],1);
 const c=document.createElement('canvas');c.width=1024;c.height=384;uni.uN.value=new T.CanvasTexture(c);uni.uN.value.anisotropy=8;numbers()}
const NUMS=['12','81','84','28','55','19','4','88','24','50','8','33','2','42','15','99','21','7','60','31','',''];
function numbers(){const t=uni.uN.value,g=t.image.getContext('2d');g.clearRect(0,0,1024,384);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';NUMS.forEach((n,i)=>{g.save();g.translate(64+i%8*128,64+(i>>3)*128+6);g.scale(n.length>1?1.06:1.3,1);g.font='800 112px "Barlow Condensed","Arial Narrow",Impact,sans-serif';g.strokeStyle='#000';g.lineWidth=15;g.strokeText(n,0,0);g.fillStyle='#fff';g.fillText(n,0,0);g.restore()});t.needsUpdate=true}
window.FIGURE={SCALE,MAX,Figure,build,numbers,O,LEN:{UA,FA,TH,SH},REST,uni,X,Y,Z,HEADS:Object.keys(D.heads),
 begin(){rows.length=gRows.length=0;const c=document.getElementById('cv');uni.uDot.value=Math.max(2.6,(c&&c.height||700)/200)},add(f){if(rows.length<MAX){f.write(rows.length);rows.push(f)}},
 // snap freezes a pose; addGhost prints it again as a flat halftone silhouette (alpha = how full the dots are)
 snap(f){f.write(MAX-1);return{style:f.style,d:data.slice((MAX-1)*BW*4,(MAX-1)*BW*4+192)}},
 addGhost(g,c,a){if(rows.length+gRows.length>=MAX-1)return;gRows.push([g,color(c),a])},
 end(){gRows.forEach((r,i)=>{const o=(rows.length+i)*BW*4;data.set(r[0].d,o);data[o+192]=r[1].r;data[o+193]=r[1].g;data[o+194]=r[1].b;data[o+195]=r[2];data[o+63*4+3]=data[o+64*4+3]=0});tex.needsUpdate=true;
  const put=(k0,list,off)=>{const n={};for(const k in meshes)n[k]=0;list.forEach((f,i)=>{for(const k of['body',f.style]){const m=meshes[k];if(m)(k0?m.ghost:m).geometry.attributes.aId.setX(n[k]++,i+off)}});for(const k in meshes){const m=k0?meshes[k].ghost:meshes[k],g=m.geometry;g.instanceCount=n[k];m.visible=n[k]>0;if(n[k])g.attributes.aId.needsUpdate=true}};
  put(0,rows,0);put(1,gRows.map(r=>r[0]),rows.length)}};
})();
