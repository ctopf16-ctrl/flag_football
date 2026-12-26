// How the finished 3D picture gets onto the screen: the scene goes into a texture first, then one pass inks it like a comic
// (outlines from the depth picture, dots in the shadows, orange light over teal dark). Two tiny passes in between make the
// lamps glow. If anything here can't run, POST just draws the plain scene.
(function(){
// three.js here is a trimmed build: the render target class comes from the sun's shadow map, once there is one
const T=THREE;let RT=null,ok=false,rt=null,b1=null,b2=null,quad,qs,qc,mInk,mBright,mBlur,W=1,H=1,R=1,checked=false,sz=new T.Vector2(),anchor=new T.Vector3(),pv=new T.Vector3(),dir=new T.Vector3(),off=new T.Vector2(),haveA=false;
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const INK=`precision highp float;varying vec2 v;uniform sampler2D tC,tD,tG;uniform vec2 px,off;uniform vec2 nf;uniform float css,wide,mid,res;
float dz(float d){return texture2D(tD,d<0.?v:v).r;}
float D(vec2 o){return texture2D(tD,v+o*px).r;}
float hash(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*91.7);}
void main(){
 vec3 lin=texture2D(tC,v).rgb,gl=texture2D(tG,v).rgb;
 float d=D(vec2(0.)),z=nf.x*nf.y/(nf.y-d*(nf.y-nf.x)),k=z*z*(nf.y-nf.x)/(nf.x*nf.y);
 // raw depth is a straight ramp across any flat surface, so whatever is left after taking the ramp out is a real edge.
 // up and left reach further than down and right: lines get heavier underneath, the way a brush would lay them
 float r=wide*clamp(mid/z,.7,1.35),a=r*1.45,b=r*.8;float q=b/a,n=0.,big=0.;vec4 e;
 e.x=-((D(vec2(0.,a))-d)*q+(D(vec2(0.,-b))-d));
 e.y=-((D(vec2(-a,0.))-d)*q+(D(vec2(b,0.))-d));
 e.z=-((D(vec2(-a,a)*.72)-d)*q+(D(vec2(b,-b)*.72)-d));
 e.w=-((D(vec2(a,a)*.66)-d)+(D(vec2(-a,-a)*.66)-d))*.6;
 e*=k;
 vec4 s=smoothstep(vec4(.13),vec4(.4),e);n=s.x+s.y+s.z+s.w;
 float far=1.-smoothstep(mid*1.35,mid*2.3,z);
 float ink=smoothstep(.05,1.7,n)*mix(.3,1.,far);
 vec3 c=lin+gl*.42;
 c=mix(12.92*c,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(vec3(.0031308),c));
 float l=dot(c,vec3(.3,.59,.11));
 // colour: teal in the dark, sodium orange up top, a firm curve in between
 c=mix(vec3(l),c,1.2);
 c+=vec3(-.028,.006,.022)*(1.-smoothstep(.0,.42,l));
 c*=mix(vec3(1.),vec3(1.06,1.005,.92),smoothstep(.38,.95,l));
 c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),.38);
 // dots where it gets dark
 vec2 p=(gl_FragCoord.xy-off)/(css*4.4);p=mat2(.7071,-.7071,.7071,.7071)*p;vec2 g=fract(p)-.5;
 float sh=1.-smoothstep(.07,.3,l),dot_=smoothstep(.13,-.13,length(g)-(.12+.3*sh));
 c*=1.-.26*dot_*sh*(1.-smoothstep(mid*1.3,mid*1.9,z));
 c=mix(c,c*.07+vec3(.012,.012,.02),ink);
 vec2 u=(v-.5)*vec2(1.,.86);c*=1.-smoothstep(.12,.62,dot(u,u)*1.25)*.36;
 c+=(hash(floor(gl_FragCoord.xy/max(1.,css*.75)))-.5)*.028;
 gl_FragColor=vec4(c,1.);
}`.replace(/^float dz.*\n/m,'');
// only what is really bright, and warm or coloured light sooner than white shirts
const BR='precision highp float;varying vec2 v;uniform sampler2D tC;uniform vec2 px;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);vec3 c=texture2D(tC,v+o*px).rgb;float m=max(c.r,max(c.g,c.b)),n=min(c.r,min(c.g,c.b));s+=c*smoothstep(.62,1.,m*(.8+.22*(m-n)));}gl_FragColor=vec4(s*.25,1.);}';
const BL='precision highp float;varying vec2 v;uniform sampler2D tC;uniform vec2 px;void main(){vec3 s=texture2D(tC,v).rgb*.16;for(int i=0;i<6;i++){float a=float(i)*1.0472;vec2 o=vec2(cos(a),sin(a));s+=texture2D(tC,v+o*px*1.6).rgb*.08+texture2D(tC,v+o.yx*px*3.6).rgb*.06;}gl_FragColor=vec4(s,1.);}';
const mat=(f,u)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false});
const drop=()=>{[rt,b1,b2].forEach(t=>{if(t){if(t.depthTexture)t.depthTexture.dispose();t.dispose()}});rt=b1=b2=null};
function targets(w,h){drop();
 rt=new RT(w,h,{samples:R>=1.75?2:4,type:1009,colorSpace:T.SRGBColorSpace,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});
 const d=new T.DataTexture(null,w,h,1026,1014);d.isDepthTexture=true;d.isDataTexture=false;d.image={width:w,height:h};d.flipY=d.generateMipmaps=false;d.compareFunction=null;d.minFilter=d.magFilter=T.NearestFilter;d.needsUpdate=true;rt.depthTexture=d; // a depth texture by hand
 const sm=k=>new RT(Math.max(2,Math.round(w/k)),Math.max(2,Math.round(h/k)),{depthBuffer:false,type:1009,colorSpace:T.SRGBColorSpace,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});
 const k=Math.max(4,h/110);b1=sm(k);b2=sm(k);checked=false}
function draw(ren,m,to){quad.material=m;ren.setRenderTarget(to);ren.render(qs,qc)}
const plain=(ren,scn,cam)=>{ren.setRenderTarget(null);ren.render(scn,cam)};
window.POST={
 init(ren){try{if(!ren.capabilities.isWebGL2)return;qs=new T.Scene();qc=new T.PerspectiveCamera();quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;qs.add(quad);
   const u=o=>{const r={};for(const k in o)r[k]={value:o[k]};return r};
   mInk=mat(INK,u({tC:null,tD:null,tG:null,px:new T.Vector2(),off,nf:new T.Vector2(2,260),css:1,wide:1.5,mid:60,res:1}));mBright=mat(BR,u({tC:null,px:new T.Vector2()}));mBlur=mat(BL,u({tC:null,px:new T.Vector2()}));
   ren.domElement.addEventListener('webglcontextrestored',()=>{checked=false;if(ok)targets(rt.width,rt.height)});ok=true}
  catch(e){console.warn('Drawing without ink.',e);ok=false}},
 resize(w,h,ratio){W=w;H=h;R=ratio;if(ok&&rt)drop()}, // w, h: CSS pixels
 render(ren,scn,cam,dt,time){if(!ok)return plain(ren,scn,cam);
  if(!RT){plain(ren,scn,cam);scn.traverse(o=>{if(!RT&&o.shadow&&o.shadow.map)RT=o.shadow.map.constructor});return}
  const errs=ren.debug.onShaderError;let bad=false;
  try{ren.getDrawingBufferSize(sz);const w=Math.max(2,sz.x),h=Math.max(2,sz.y);if(!rt||rt.width!==w||rt.height!==h)targets(w,h);
   ren.setRenderTarget(rt);
   if(!checked){const gl=ren.getContext();if(!gl.isContextLost()&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('framebuffer');checked=true}
   ren.render(scn,cam);
   ren.debug.onShaderError=(gl,p,vs,fs)=>{bad=true;console.warn('Drawing without ink.',gl.getShaderInfoLog(fs))};
   // how big a yard is on screen where the camera is looking decides how heavy the pen is
   cam.getWorldDirection(dir);// behind the quarterback the camera looks along the field, so the pen is sized for the receivers and not for the grass at his feet
   const mid=window.QBV&&QBV.on&&G.phase!=='title'?30:dir.y<-.05?(cam.position.y-1)/-dir.y:40,yard=H/(2*Math.tan(cam.fov*Math.PI/360)*mid),css=h/Math.max(1,H),U=mInk.uniforms;
   // the dots slide along with the ground as the camera pans
   if(haveA){pv.copy(anchor).project(cam);const ox=pv.x*.5*w,oy=pv.y*.5*h;if(Math.abs(ox)<w*.2&&Math.abs(oy)<h*.2)off.set((off.x+ox)%(css*4.4*1.41421356*64),(off.y+oy)%(css*4.4*1.41421356*64))}anchor.copy(cam.position).addScaledVector(dir,mid);haveA=true;
   mBright.uniforms.tC.value=rt.texture;mBright.uniforms.px.value.set(.25/b1.width,.25/b1.height);draw(ren,mBright,b1);
   mBlur.uniforms.tC.value=b1.texture;mBlur.uniforms.px.value.set(1/b1.width,1/b1.height);draw(ren,mBlur,b2);
   U.tC.value=rt.texture;U.tD.value=rt.depthTexture;U.tG.value=b2.texture;U.px.value.set(1/w,1/h);U.nf.value.set(cam.near,cam.far);U.css.value=css;U.mid.value=mid;U.wide.value=css*Math.min(3.6,Math.max(1,.65+yard*.036));
   draw(ren,mInk,null)}
  catch(e){bad=true;console.warn('Drawing without ink.',e)}
  ren.debug.onShaderError=errs;if(bad){ok=false;drop();plain(ren,scn,cam)}},
 get on(){return ok}};
})();
