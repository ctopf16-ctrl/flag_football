// How the finished 3D picture gets onto the screen: like a 16-bit console, but at full frame rate.
// 1. the scene is drawn on a small grid of LINES rows  2. dark outlines, dither and a fixed set of colours are added on that same
// grid  3. the grid is blown up to the real screen with hard pixel edges. If anything here fails, the scene is drawn the plain way.
(function(){
const T=THREE,inQB=()=>!!(window.QBV&&QBV.on)&&G.phase!=='title';let LINES=300,last=null; // the QB view looks further downfield, so it gets a finer grid
// the console's colours, dark to light, one hue per row
const RAMPS=[
 '#05060f #0d1022 #1a1f38 #333a58 #565f80 #8690ab #b9c2d4 #e2e8f0 #ffffff',        // night to white
 '#0a1240 #14247a #1c3cb4 #2a62e6 #4f94ff #8cc4ff #c8e8ff',                        // royal blue
 '#3a0610 #6e0c18 #a81420 #dc2a2a #ff5a44 #ff9478',                                // red
 '#04200f #0a3a1a #125526 #1d7434 #2d9440 #3ca846 #4cb84c #66ca56 #84dc62 #b2ecaa #c6f58c',                // turf
 '#1a1c3a #26284a #32355a #3f436c #4d527e #5c6292 #7076a6 #9298c4',                 // asphalt at night
 '#4a3a56 #6a5064 #8a6a70 #b08c7c',                                                // asphalt under a streetlamp
 '#4a3470 #663f86 #86509c',                                                        // under pink neon
 '#2e4e7c #3a6a94 #5490b0',                                                        // under blue neon
 '#24335a #2f4274 #3c528a',                               // home end zone paint, faded blue
 '#3e1c04 #7a4204 #b87808 #f0ae10 #ffd634 #fff08a',                                // gold
 '#1c0c08 #351a10 #56301c #7c4826 #a5673a #c98a56 #e8b080 #fbd3a8',                // skin and leather
 '#4a1a04 #8c3408 #d05a10 #ff8a24 #ffb45c',                                        // orange
 '#1e0c40 #42208a #7440d0 #b070f8 #dcb4ff',                                        // purple
 '#04282e #0a5a5e #12948c #2cd0b8 #90f8dc',                                        // teal
 '#5a0c44 #a81c78 #f048a8 #ff9cd0'];                                               // pink
const lin=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);
const lab=(r,g,b)=>{r=lin(r);g=lin(g);b=lin(b);const l=Math.cbrt(.4122*r+.5363*g+.0515*b),m=Math.cbrt(.2119*r+.6807*g+.1074*b),s=Math.cbrt(.0883*r+.2817*g+.63*b);return[.2105*l+.7936*m-.0041*s,1.978*l-2.4286*m+.4506*s,.0259*l+.7828*m-.8087*s]};
// every possible colour (32 steps a channel) looked up once at the start: nearest in the palette, hue counting more than brightness
function lut(){const pal=RAMPS.join(' ').split(' ').map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))),pl=pal.map(c=>lab(c[0]/255,c[1]/255,c[2]/255)),d=new Uint8Array(1024*32*4);
 for(let b=0;b<32;b++)for(let g=0;g<32;g++)for(let r=0;r<32;r++){const c=lab(r/31,g/31,b/31);let m=1e9,k=0;for(let i=0;i<pl.length;i++){const p=pl[i],L=c[0]-p[0],A=c[1]-p[1],B=c[2]-p[2],e=L*L+(A*A+B*B)*2.6;if(e<m){m=e;k=i}}
  const o=(g*1024+b*32+r)*4;d[o]=pal[k][0];d[o+1]=pal[k][1];d[o+2]=pal[k][2];d[o+3]=255}
 const t=new T.DataTexture(d,1024,32,T.RGBAFormat);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t}

const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const INK=`precision highp float;varying vec2 v;uniform sampler2D tC,tD,tL;uniform vec2 px;uniform vec2 nf;uniform vec2 org;uniform float far;
float dz(vec2 o){float z=texture2D(tD,v+o*px).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
float bay(vec2 p){p=mod(p,4.);vec2 a=mod(p,2.),b=floor(p*.5);return(mod(2.*a.x+3.*a.y,4.)*4.+mod(2.*b.x+3.*b.y,4.))/16.-.46875;}
vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));}
void main(){vec3 c=enc(clamp(texture2D(tC,v).rgb,0.,1.));
 float d=dz(vec2(0)),l=dz(vec2(-1,0)),r=dz(vec2(1,0)),u=dz(vec2(0,1)),b=dz(vec2(0,-1));
 // how much nearer a neighbour is than flat ground would make it: zero on turf at any tilt
 float jx=max((d-l)-max(r-d,0.),(d-r)-max(l-d,0.)),jy=max((d-u)-max(b-d,0.),(d-b)-max(u-d,0.)),j=max(jx,jy)/(1.+far*pow(d/38.,2.));
 float lum=dot(c,vec3(.3,.59,.11));
 c=mix(vec3(lum),c,1.16);c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),.38)*1.04; // a little punch before the palette
 c+=bay(gl_FragCoord.xy+org)*.046*smoothstep(.03,.14,lum);
 float hard=smoothstep(.42,.6,j),soft=smoothstep(.1,.2,j)*(1.-hard);
 c=mix(c,c*vec3(.42,.4,.55),soft);
 c=mix(c,vec3(.03,.035,.085),hard);
 vec3 q=floor(clamp(c,0.,1.)*31.+.5);
 gl_FragColor=vec4(texture2D(tL,vec2((q.b*32.+q.r+.5)/1024.,(q.g+.5)/32.)).rgb,1.);}`;
// hard pixels at any size: each one is flat, with only the seam between two of them softened over one real pixel
const BLOW=`precision highp float;varying vec2 v;uniform sampler2D tC;uniform vec2 sz,off,ts;uniform float k;
void main(){vec2 p=v*sz+off,f=fract(p)-.5;p=floor(p)+.5+clamp((abs(f)-.5)*k+.5,0.,1.)*sign(f)*1.;vec3 c=texture2D(tC,p/ts).rgb;
 float s=fract(v.y*sz.y+off.y);c*=1.-.07*smoothstep(.55,1.,1.-s)*step(2.,k);
 vec2 q=v-.5;c*=1.-dot(q,q)*.34;gl_FragColor=vec4(c,1.);}`;

let rt=null,rp=null,quad,qs,qc,mInk,mBlow,ok=false,cw=1,ch=1,busy=false,bad=0;const v3=T.Vector3&&new T.Vector3(),dir=T.Vector3&&new T.Vector3();
const target=(w,h,o)=>new T.WebGLRenderTarget(w,h,Object.assign({minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false},o));
function init(ren){try{
  if(!T.WebGLRenderTarget||!T.DepthTexture)return;
  rt=target(4,4,{depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType),colorSpace:T.SRGBColorSpace});rp=target(4,4,{depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  const m=(fs,un)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:un,depthTest:false,depthWrite:false,toneMapped:false});
  mInk=m(INK,{tC:{value:rt.texture},tD:{value:rt.depthTexture},tL:{value:lut()},px:{value:new T.Vector2()},nf:{value:new T.Vector2(2,260)},org:{value:new T.Vector2()},far:{value:0}});
  mBlow=m(BLOW,{tC:{value:rp.texture},sz:{value:new T.Vector2()},ts:{value:new T.Vector2()},off:{value:new T.Vector2()},k:{value:1}});
  qs=new T.Scene();qc=new T.PerspectiveCamera();quad=new T.Mesh(new T.PlaneGeometry(2,2),mInk);quad.frustumCulled=false;qs.add(quad);
  ren.debug.onShaderError=(gl,p,vs,fs)=>{console.error(gl.getProgramInfoLog(p),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs));if(quad&&(quad.material===mInk||quad.material===mBlow)&&busy)ok=false};
  ok=true}catch(e){console.warn('Pixel screen is off',e);ok=false}}
// the 3D cost no longer depends on the screen, so the canvas always gets the screen's real pixels
function resize(w,h,ratio){if(!ok||busy)return;last=[w,h,ratio];const ren=window.SCENE&&SCENE.dbg&&SCENE.dbg.ren;let r=ratio;if(ren){r=Math.min(window.devicePixelRatio||1,3,Math.max(1,Math.sqrt(4.2e6/(w*h))));if(Math.abs(ren.getPixelRatio()-r)>.01){busy=true;ren.setPixelRatio(r);ren.setSize(w,h,false);busy=false}}
 const H=h*r,n=Math.max(1,Math.round(H/LINES)),k=Math.abs(H/n/LINES-1)<.12?n:Math.max(1,H/LINES);
 ch=Math.max(120,Math.ceil(H/k));cw=Math.max(120,Math.ceil(w*r/k));if(rt.width!==cw||rt.height!==ch){rt.setSize(cw,ch);rp.setSize(cw,ch)}
 mInk.uniforms.px.value.set(1/cw,1/ch);mBlow.uniforms.sz.value.set(w*r/k,H/k);mBlow.uniforms.ts.value.set(cw,ch);mBlow.uniforms.k.value=k;mBlow.uniforms.tC.value=rp.texture}
function render(ren,scn,cam){
 if(!ok)return ren.render(scn,cam);
 const qb=inQB(),L=qb?400:300;if(L!==LINES&&last){LINES=L;resize(...last)}mInk.uniforms.far.value=qb?1:0;
 try{
  // keep the ground locked to the pixel grid while the camera moves, and slide the finished picture by what's left over
  const e=cam.projectionMatrix.elements,e8=e[8],e9=e[9];cam.getWorldDirection(dir);const t=dir.y<-.05?-cam.position.y/dir.y:20;
  v3.copy(cam.position).addScaledVector(dir,t);v3.set(Math.round(v3.x/5)*5,0,Math.round(v3.z/5)*5).project(cam);
  const X=qb?0:(v3.x+1)/2*cw,Y=qb?0:(v3.y+1)/2*ch,fx=Math.round(X)-X,fy=Math.round(Y)-Y;
  e[8]=e8-fx/cw*2;e[9]=e9-fy/ch*2;
  ren.setRenderTarget(rt);ren.render(scn,cam);e[8]=e8;e[9]=e9;
  mInk.uniforms.nf.value.set(cam.near,cam.far);mInk.uniforms.org.value.set(((-Math.round(X))%4+4)%4,((-Math.round(Y))%4+4)%4);mBlow.uniforms.off.value.set(fx,fy);
  busy=true;quad.material=mInk;ren.setRenderTarget(rp);ren.render(qs,qc);quad.material=mBlow;ren.setRenderTarget(null);ren.render(qs,qc);busy=false;
  if(!ok)ren.render(scn,cam);
 }catch(err){busy=false;ok=false;console.warn('Pixel screen is off',err);ren.setRenderTarget(null);ren.render(scn,cam)}}
window.POST={init,resize,render,get size(){return[cw,ch]},get on(){return ok},set on(v){ok=!!v&&!!rt}};
})();
