// How the players move. Every step is really taken: a foot lands, stays on that spot of grass while the body passes over
// it, then swings to where the next step has to land. Leaning, arm swing, reaching for the ball and diving are layered on top.
// Everything here is in the body's own metres (field yards / FIGURE.SCALE). City Club players move like water: a long rolling
// stride, hips that sway, shoulders and arms that arrive a beat late, deep leans, floating hurdles and spins that never stop dead.
(function(){
const {Vector3:V3,Quaternion:Q4}=THREE,{Figure,SCALE,O,LEN,X,Y,Z}=FIGURE,PI=Math.PI;
const lerp=(a,b,t)=>a+(b-a)*t,cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)},wrap=a=>{a=(a+PI)%(2*PI);return a<0?a+PI:a-PI};
const ease=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt));
// a damped spring: quick, with a touch of follow-through
const spr=(o,k,to,w,z,dt)=>{const n=Math.max(1,Math.ceil(dt*w/.5)),h=dt/n;let x=o[k],v=o['_'+k]||0;for(let i=0;i<n;i++){v+=(w*w*(to-x)-2*z*w*v)*h;x+=v*h}o[k]=x;o['_'+k]=v;return x};
const q=()=>new Q4(),v=(x,y,z)=>new V3(x,y,z);
const t1=v(),t2=v(),t3=v(),t4=v(),qa=q(),qb=q(),qc=q(),qd=q(),qy=(a,o)=>o.setFromAxisAngle(Y,a);
const HIP=FIGURE.REST[0].y,ANK=FIGURE.REST[12].y;

// ---- poses: py lowers the hips, tx leans the chest, hx tips the head. Arms are [forward, out, twist in, elbow]
const P={
 stand:{py:.02,tx:.06,hx:.04,w:.13,st:.04,L:[.06,.15,.25,.28],R:[.06,.15,.25,.28]},
 ready:{py:.17,tx:.7,hx:-.5,w:.1,st:.3,L:[.55,.12,.3,.5],R:[-.35,.18,.3,.95]},
 center:{py:.32,tx:1.1,hx:-.8,w:.22,st:.0,L:[.7,.3,.5,.75],R:[1.12,.02,.0,.16]},
 dready:{py:.22,tx:.52,hx:-.4,w:.22,st:.07,L:[.42,.34,.5,1.15],R:[.42,.34,.5,1.15]},
 gun:{py:.09,tx:.22,hx:-.12,w:.17,st:.07,L:[.8,.16,.45,.85],R:[.8,.16,.45,.85]},
 hips:{grip:'hip',py:.02,tx:.14,hx:.06,w:.14,st:.05,L:[-.35,.62,-.5,1.75],R:[-.35,.62,-.5,1.75]},
 breathe:{py:.1,tx:.55,hx:-.15,w:.18,st:.06,L:[.55,.25,.2,.45],R:[.55,.25,.2,.45]},
 gassed:{grip:'knee',py:.17,tx:1.02,hx:-.25,w:.2,st:.05,L:[.98,.14,.15,.22],R:[.98,.14,.15,.22]},   // hands on knees
 huddle:{grip:'knee',py:.16,tx:.86,hx:-.3,w:.2,st:.06,L:[.84,.18,.15,.32],R:[.84,.18,.15,.32]},
 sad:{grip:'hip',py:.03,tx:.1,hx:.42,w:.13,st:.04,L:[-.35,.62,-.5,1.75],R:[-.35,.62,-.5,1.75]},      // hands on hips, looking at the turf
 party:{py:.08,tx:.06,hx:-.18,w:.17,st:.1,L:[.35,.3,.3,1.5],R:[2.0,.25,.1,1.5]},          // a fist pump, not a dance
 ref:{grip:'knee',py:.1,tx:.6,hx:-.45,w:.18,st:.05,L:[.72,.2,.2,.35],R:[.72,.2,.2,.35]},
 fold:{grip:'fold',py:.02,tx:.04,hx:.04,w:.14,st:.04,L:[.55,.12,1.05,1.75],R:[.45,.12,1.05,1.75]},
 td:{py:.01,tx:-.04,hx:-.12,w:.14,st:.02,L:[2.95,.12,0,.05],R:[2.95,.12,0,.05]},
 strut:{py:.03,tx:-.05,hx:-.06,w:.15,st:.1,L:[.1,.24,.1,.3],R:[.1,.24,.1,.3]},
 flagup:{py:.03,tx:-.02,hx:-.12,w:.16,st:.08,L:[.1,.3,.3,.7],R:[2.75,.2,0,.2]}};

// ---- loops that play while he stands: celebrations, waiting around, sulking. t: seconds in. s: his own offset, so no two match.
// y lowers the hips, hop lifts him, yaw/sx/roll move the hips, ty/tz twist and tip the chest, L/R arms, fL/fR feet [out, up, forward, toe-down]
const S=Math.sin,Co=Math.cos,bell=u=>u<=0||u>=1?0:S(PI*u),mixA=(a,b,k)=>a.map((n,i)=>n+(b[i]-n)*k),SPREAD=[.35,.75,-.5,.35];
const ACT={
 // spike: wind up on the toes, slam it, then stare it down with his arms out
 cele0(t){const L0=[.2,.5,.1,.5];if(t<1.15){const up=ss(0,.36,t),dn=ss(.36,.5,t),o=ss(.72,1.1,t);return{y:.05+.1*bell(t/.3)+.3*dn*(1-o),hop:.3*bell((t-.12)/.4),tx:-.3*up*(1-dn)+.75*dn*(1-o)-.08*o,ty:-.5*up*(1-dn)+.55*dn*(1-o),hx:-.1*up+.35*dn,R:mixA(mixA([2.75,.35,.1,.9*up+.2],[.45,.1,.2,.1],dn),SPREAD,o),L:mixA(mixA(L0,[1.2,.5,.2,.4],up*(1-dn)),SPREAD,o)}}
  const b=S(t*5.2);return{y:.05+.025*S(t*10.4),tx:-.1,tz:.07*b,ty:.14*b,sx:.045*b,hx:.12+.1*S(t*10.4),L:[.35+.12*b,.8,-.5,.35],R:[.35-.12*b,.8,-.5,.35]}},
 // shoulders: a slow rock with a double-time shimmy on top
 cele1(t){const a=t*4.7,r=S(a),k=S(a*4)*ss(.1,.9,S(a*.5));return{y:.13+.05*Math.abs(S(a)),sx:.1*r,roll:.08*r,yaw:.22*S(a*.5),tz:-.17*r+.05*k,ty:.2*k+.1*r,tx:.1,hx:-.06+.08*S(a*2),L:[.75+.35*Math.max(0,r),.42+.18*r,.35,1.55],R:[.75+.35*Math.max(0,-r),.42-.18*r,.35,1.55]}},
 // footwork: glides on the spot, one heel up, the other foot sliding flat behind him, then a toe tap each side
 cele2(t){const u=t%4.4,a=t*6.2;if(u<2.7){const p=(t*1.25)%2,q=p<1?p:p-1,g=lerp(.2,-.24,ss(0,1,q)),b=lerp(-.24,.2,ss(0,1,q)),A=[.02,0,g,0],B=[.02,.07*(1-ss(.75,1,q)),b,.75*(1-ss(.7,1,q))],f=p<1;return{y:.09,tx:.2+.05*S(a),tz:.05*S(a/2),sx:.02*S(a/2),hx:.15,fL:f?A:B,fR:f?B:A,L:[(f?.5:-.3)*Co(q*PI)*-1+.1,.2,.2,.75],R:[(f?-.3:.5)*Co(q*PI)*-1+.1,.2,.2,.75]}}
  const v=(u-2.7)/.425,i=Math.floor(v)%2,q=v%1,k=bell(q),o=[.24*k,.03+.07*Math.abs(S(q*PI*2)),.22*k,.45*k];return{y:.07+.04*k,yaw:(i?-1:1)*.3*k,sx:(i?.05:-.05)*k,tz:(i?-.1:.1)*k,tx:.05,hx:.2,fL:i?[0,0,0,0]:o,fR:i?o:[0,0,0,0],L:[.4,.5+.5*k,-.3,.9],R:[.4,.5+.5*k,-.3,.9]}},
 // flex: both arms up, a lean each way, then everything in front
 cele3(t){const u=t%3.6,k=ss(0,.45,u),m=ss(2.1,2.5,u)*(1-ss(3.3,3.6,u)),b=S(u*3),sq=.04*S(u*15)*ss(.45,.6,u);return{y:.04+.12*m,tx:-.12*(1-m)+.5*m,tz:.16*b*(1-m),ty:.28*b*(1-m),sx:-.05*b,hx:.05+.15*m,L:mixA(mixA([.2,.3,.1,.5],[.12,1.5,-1.5,2.05+sq],k),[.75,.6,1.1,1.25+sq],m),R:mixA(mixA([.2,.3,.1,.5],[.12,1.5,-1.5,2.05+sq],k),[.75,.6,1.1,1.25+sq],m)}},
 // jumps chest first with his arms thrown back, lands soft, pumps a fist
 cele4(t){const u=t%1.7,j=(u-.22)/.62,h=bell(j),cr=bell(u/.3)+bell((u-.8)/.35),p=ss(1,1.12,u)*(1-ss(1.5,1.7,u)),b=S(t*22)*p;return{y:.05+.24*cr,hop:.52*h,tx:.35*cr-.42*h,hx:-.2*h,ty:.25*p,yaw:.25*h,L:mixA([-.5*cr-.1,.35,.1,.5],[-.95,.7,-.2,.35],h),R:mixA(mixA([-.5*cr-.1,.35,.1,.5],[-.95,.7,-.2,.35],h),[1.35+.25*b,.2,.1,1.75],p),fL:h>0?[.03,0,-.32*h,.8*h]:null,fR:h>0?[.03,0,-.2*h,.7*h]:null}},
 idle0(t,s){const a=t*2.7+s,b=S(a),k=S(t*9+s)*ss(.5,.9,S(t*.8+s));const h=Math.max(0,S(a*2))*.05;return{y:.09-h,sx:.09*b,roll:.08*b,tz:-.1*b,ty:.16*b,yaw:.1*b,tx:.07,hx:.02,fL:b>.55?[0,.05*(b-.55),0,.5*(b-.55)]:null,fR:b<-.55?[0,-.05*(b+.55),0,-.5*(b+.55)]:null,L:[.1+.22*b+.12*k,.24+.05*k,.1,.45+.2*k],R:[.1-.22*b-.12*k,.24-.05*k,.1,.45-.2*k]}}, // rocks side to side, shakes his hands loose
 idle1(t,s){const b=S(t*.9+s);return{y:.03,sx:.075*b,roll:.09*b,tz:-.08*b,tx:-.04,hx:-.05,ty:.1*S(t*.5+s),grip:'hip',L:P.hips.L,R:P.hips.R}},                       // hands on hips, weight drifting from leg to leg
 idle2(t,s){const u=(t+s)%4,k=ss(0,.5,u)*(1-ss(2.2,2.7,u)),b=S(t*1.7+s);return{y:.05+.03*b,sx:.09*b,roll:.09*b,tx:.05-.1*k,tz:-.09*b,hx:-.1*k,ty:.3*k*S(u*2.4),L:mixA([.1,.2,.1,.35],[.9,1.05,.9,1.3],k),R:mixA([.1,.2,.1,.35],[.9,1.05,.9,1.3],k)}}, // loosens his back
 mad(t,s){const u=(t+s*.3)%3.4,st=bell((u-1.9)/.45),k=ss(0,.4,u)*(1-ss(1.6,1.9,u)),n=S(t*6);return{y:.05+.08*bell((u-2.25)/.3),tx:.16+.18*k,hx:.3,ty:.1*n*(1-k),tz:.05*S(t*1.4),grip:k>.5?'head':null,L:mixA([.1,.3,.1,.5],[2.2,.7,.5,2.1],k),R:mixA(mixA([.1,.3,.1,.5],[2.2,.7,.5,2.1],k),[-.3,.35,0,1.1],st),fR:st>0?[.02,.3*st,.12*st,-.2*st]:null}}};
const MOVES=['spin','hurdle','juke','stutter','burst','guard','leap','highstep'];

class Body{
 constructor(){this.f=new Figure();this.reset(0,0,0)}
 reset(x,z,h){Object.assign(this,{x,z,h,vx:0,vz:0,ax:0,az:0,ph:Math.random(),py:.02,tx:0,ty:0,tz:0,hx:0,hy:0,lx:0,lz:0,hw:0,prone:0,w:.12,st:.03,tuck:0,seed:Math.random()*9,time:Math.random()*9,run:0,roll:0,air:0,side:1,thr:9,cw:0,sp:0,gas:0,hop:0,sq:1,sa:0,sgo:0,yl:0,tr:0,sway:0,cd:1,px_:0,turnA:0,lay:0});this.m={};this.mt={};MOVES.forEach(k=>this.m[k]=this.mt[k]=0);
  this.J={L:[0,.15,.2,.3],R:[0,.15,.2,.3]};this.ik={L:0,R:0,l:v(),r:v()};this.feet=[1,-1].map(s=>({s,p:v(x+Math.cos(h)*s*.12,ANK,z-Math.sin(h)*s*.12),from:v(),u:1,dur:.2,pitch:0,yaw:h,plant:1}));this.hq=q();this.fresh=1;
  this.flags=[1,-1].map(s=>({s,p:Array.from({length:6},()=>v()),o:Array.from({length:6},()=>v()),init:0}))}
 // where he is this frame (yards), which way he faces, and what he's doing
 // c: {pose, look:V3|null (metres), aim: chest direction|null, hands:'chest'|'cock'|'throw'|'catch'|'carry'|'give'|null, ball:V3, prone:0..1, reach:V3, dt}
 step(px,pz,face,c,dt){face=FEET.face(face,c);const cut=c.ft?FEET.body(c.ft):null;this.ck=ease(this.ck||0,cut?1:0,cut?40:7,dt); // cut: he's in the middle of a juke
  const f=this.f,x=px/SCALE,z=pz/SCALE;this.time+=dt;
  if(this.fresh||Math.hypot(x-this.x,z-this.z)>2.2){const s=this.seed;if(!this.fresh||1){this.reset(x,z,face);this.seed=s}this.fresh=0}
  if(dt>1e-5){const vx=(x-this.x)/dt,vz=(z-this.z)/dt,ovx=this.vx,ovz=this.vz;this.vx=ease(ovx,cl(vx,-12,12),24,dt);this.vz=ease(ovz,cl(vz,-12,12),24,dt);this.ax=ease(this.ax,(this.vx-ovx)/dt,14,dt);this.az=ease(this.az,(this.vz-ovz)/dt,14,dt)}
  this.x=x;this.z=z;const sp=this.sp=Math.hypot(this.vx,this.vz),run=this.run=ss(1.1,4.6,sp),mv=ss(.25,1,sp);
  const po=P[c.pose]||P.stand,pr=this.prone=c.pr!=null?c.pr:ease(this.prone,c.prone||0,c.prone?17:this.lay?5.5:9,dt),up=1-pr;
  if(c.pr!=null)this.lay=1;else if(pr<.04)this.lay=0;const rl=this.turnA=ease(this.turnA,(c.roll||0)*(c.prone?1:0),c.roll?7:5,dt),rk=Math.min(1,Math.abs(rl)/1.6)*pr;
  this.gas=cl(this.gas+(sp>3?.13*(sp/6):-.055)*dt,0,1);
  // moves: each one fades in fast and drains out slowly, so nothing starts or stops dead
  const W=this.m,U=this.mt,mvN=pr>.35?null:c.move;for(const k of MOVES){if(mvN===k){U[k]=cl(c.mt==null?.5:c.mt,0,1);if(this.mv0!==k&&k==='spin'){this.sgo=1;this.sd=c.md||1}}W[k]=ease(W[k],mvN===k?1:0,mvN===k?26:k==='juke'?7:9,dt);if(W[k]<.002)W[k]=0}this.mv0=mvN;if(mvN&&c.md)this.cd=c.md;const md=this.cd;
  if(this.sgo){const to=mvN==='spin'?ss(-.05,1,U.spin)*.94:1;this.sa=Math.min(1,mvN==='spin'?Math.max(this.sa,to):this.sa+3.2*dt);if(this.sa>=1){this.sa=0;this.sgo=0}}
  const spun=this.sgo?bell(this.sa):0;
  const ac=ACT[c.pose]&&up>.6?ACT[c.pose](c.ct!=null&&c.pose!=='mad'?c.ct:this.time,this.seed):null;
  let air=0,hopT=ac&&ac.hop||0;if(W.hurdle){const u=ss(.02,.98,U.hurdle),b=mvN==='hurdle'?bell(u):0;air=Math.max(air,ss(0,.35,b)*W.hurdle);hopT=Math.max(hopT,.62*Math.pow(b,.8)*W.hurdle)}
  if(W.leap){const b=mvN==='leap'?bell(U.leap):0;air=Math.max(air,ss(0,.4,b)*W.leap);hopT=Math.max(hopT,.58*Math.pow(b,.75)*W.leap)}
  const hop0=this.hop;this.hop=ease(hop0,hopT*up,hopT>hop0?30:18,dt);if(this.hop<.003)this.hop=0;const hopV=dt>1e-5?(this.hop-hop0)/dt:0;if(hop0>.02&&this.hop<=.02)this._sq=(this._sq||0)-1.5;
  spr(this,'sq',1+cl(hopV*.028,-.05,.075)-W.juke*bell(U.juke)*.045+W.burst*bell(U.burst)*.035,17,.42,dt);f.sq=cl(this.sq,.86,1.12);
  // turn: quick on his feet, slower when planted
  const dh=wrap(face-this.h),oh=this.h;this.h=wrap(this.h+dh*(1-Math.exp(-(c.turn||11)*dt)));this.hw=ease(this.hw,dt>0?wrap(this.h-oh)/dt:0,12,dt);
  const h0=this.h,fwd=(this.vx*Math.sin(h0)+this.vz*Math.cos(h0))/(sp||1),lat=(this.vx*Math.cos(h0)-this.vz*Math.sin(h0))/(sp||1),h=h0-(this.sd||1)*2*PI*this.sa*(this.sgo?1:0),sh=Math.sin(h),ch=Math.cos(h);
  // lean into speed and cuts
  let LX=this.ax*.046+this.vx*(.042+W.burst*.05),LZ=this.az*.046+this.vz*.042;
  // a cut: shoulders sell it one way, then the whole body pours the other way
  LZ=LZ*(1-.75*this.ck)+(cut?cut.lean:0);if(W.spin)LZ+=md*.3*W.spin;if(W.stutter){LX*=1-.8*W.stutter}if(W.highstep){LX-=.12*W.highstep}
  const lm=Math.hypot(LX,LZ),mx=.6-W.juke*.06;if(lm>mx){LX*=mx/lm;LZ*=mx/lm}LX*=up;LZ*=up;const lw=12+W.juke*11;spr(this,'lx',LX,lw,.68,dt);spr(this,'lz',LZ,lw,.68,dt);

  // ---- feet
  const freq=lerp(.95,2.05,ss(.4,5.6,sp))*(1+W.stutter*1.1+W.juke*.25+W.burst*.22+W.highstep*.12),reach=lerp(.36,1.08,ss(.3,4.6,sp))*(1-W.stutter*.45),duty=cl(reach*freq/Math.max(sp,.3),.25,.66),Tst=duty/freq,Tsw=(1-duty)/freq,go=sp>.42&&up>.5;
  const wid=lerp(po.w,.07,run)*(1+Math.abs(lat)*.35*mv)+W.juke*bell(U.juke)*.13+W.stutter*.09;
  if(go){if(!this.going){this.going=1;const b=this.feet.map(o=>(o.p.x-x)*this.vx+(o.p.z-z)*this.vz);this.ph=b[0]<b[1]?duty*.92:(.5+duty*.92)%1}this.ph=(this.ph+freq*dt)%1}else this.going=0;
  if(go&&cut&&!this.wasCut)for(const o of this.feet)if(o.ez)o.p.add(o.ez);const cutting=!!(go&&cut)&&FEET.run(this,c.ft,x,z,h,ANK,1);if(!cutting)this.feet.forEach((o,i)=>{const s=o.s,p=(this.ph+(i?.5:0))%1,hx=x-this.lx*.2+ch*s*wid,hz=z-this.lz*.2-sh*s*wid;
   if(go){
    if(p<duty){if(!o.plant){o.plant=1;if(Body.onStep&&up>.6&&this.hop<.05)Body.onStep(this,o.p.x*SCALE,o.p.z*SCALE,sp,Math.hypot(this.ax,this.az));o.p.y=ANK;o.yaw=h}const k=p/duty;const off=ss(.5,1,k);o.pitch=ease(o.pitch,off*(.35+.65*run)*Math.max(.35,fwd),30,dt);o.p.y=ANK+Math.sin(Math.max(0,o.pitch))*.115;
     const dx=x-o.p.x,dz=z-o.p.z,d=Math.hypot(dx,dz);if(d>.9){o.p.x+=dx/d*(d-.9);o.p.z+=dz/d*(d-.9)}}
    else{if(o.plant){o.plant=0;o.from.copy(o.p);o.fp=o.pitch}const u=(p-duty)/(1-duty),left=(1-u)*Tsw,lead=Math.min(Tst*.5,.5/Math.max(sp,.3)),tx=hx+this.vx*(left+lead),tz=hz+this.vz*(left+lead),e=ss(0,1,u)*.55+u*.45;
     o.p.x=lerp(o.from.x,tx,e);o.p.z=lerp(o.from.z,tz,e);const back=Math.sin(PI*Math.pow(u,.72)),knee=Math.sin(PI*Math.pow(u,1.5));
     o.p.y=lerp(o.from.y,ANK,ss(.2,1,u))+(.045+run*(.46*Math.max(0,fwd)+.05)*(1-W.stutter*.7))*back+run*.2*knee+W.highstep*.5*knee;if(W.highstep){const q=.2*W.highstep*knee;o.p.x+=sh*q*Math.min(1,dt*20);o.p.z+=ch*q*Math.min(1,dt*20)}
     o.pitch=lerp((o.fp||0)+run*.75*Math.sin(PI*Math.min(1,u*1.5))*Math.max(0,fwd),-.22*mv*Math.max(0,fwd),ss(.35,1,u));o.yaw=h}}
   else{ // standing: take a small step whenever the feet end up in the wrong place
    const st=po.st*(s>0?1:-1),gx=hx+sh*st,gz=hz+ch*st,other=this.feet[1-i];
    if(o.plant||o.u===undefined){const d=Math.hypot(o.p.x-gx,o.p.z-gz);if((d>.11||Math.abs(wrap(h-o.yaw))>.5)&&(other.plant||other.u>.6)){o.plant=0;o.u=0;o.dur=d>.4?.16:.2;o.from.copy(o.p);o.fp=o.pitch}else{o.p.y=ease(o.p.y,ANK,20,dt);o.pitch=ease(o.pitch,0,16,dt)}}
    else{if(!(o.u<1))o.u=0;if(o.u===0&&o.from.distanceTo(o.p)>.3){o.from.copy(o.p);o.fp=o.pitch}o.u=Math.min(1,o.u+dt/(o.dur||.2));const e=ss(0,1,o.u);o.p.x=lerp(o.from.x,gx,e);o.p.z=lerp(o.from.z,gz,e);o.p.y=lerp(o.from.y,ANK,e)+Math.sin(PI*o.u)*.07;o.pitch=lerp(o.fp||0,0,e);o.yaw=h;if(o.u>=1){o.plant=1;o.p.y=ANK}}}});
  if(go)this.feet.forEach(o=>o.u=0);FEET.out(this,cutting,dt);

  // ---- body
  const a=2*PI*this.ph,mid=a-PI*duty,br=Math.sin((this.bt=(this.bt||0)+dt*(2+this.gas*5.2))+this.seed)*(1+this.gas*3.4),bn=c.pose==='dready'&&!go?Math.sin(this.time*8+this.seed)*.012:0;
  const hop=c.pose==='party'&&up>.6?Math.max(0,Math.sin(this.time*8.5+this.seed)):0,still=1-mv,ak=ac?still:0;
  const swag=mv*(1-run)*(this.live?.25:1);
  spr(this,'py',lerp(ac?ac.y||0:po.py,.045+run*.055,mv)+(c.low||0)*(W.juke||W.stutter?.3:1)+Math.min(.16,Math.hypot(this.ax,this.az)*.008)*(1-W.juke*.6)+(cut?cut.low:0)+W.spin*.1+W.stutter*.2+W.burst*.05*(1-U.burst)+W.guard*.04-W.highstep*.03,ac?24:15,.66,dt);
  const bob=-Math.cos(2*mid)*lerp(.02,.056,run)*mv*(go?1-air:0),y0=HIP-this.py+bob+bn;
  spr(this,'tx',lerp(ac?ac.tx||0:po.tx,-.03*swag+.04+run*.17*Math.max(0,fwd),mv*(c.keep?.25:1))+(c.bend||0)+W.juke*.12*bell(U.juke)+W.burst*.28*(1-U.burst*.6)+W.hurdle*(.32*bell(U.hurdle*1.05))-W.leap*.22*bell(U.leap)-W.highstep*.2+W.stutter*.14,ac?20:12,.55,dt);
  let ay=c.aim!=null?cl(wrap(c.aim-h),-1.75,1.5):0;const shim=W.stutter*S(this.time*26)*.3+0-(cut?cut.tw*c.ft.d*sh:0);
  spr(this,'ty',ay+(W.juke?0:c.twist||0)+shim+(ac?(ac.ty||0)*ak:0)-cl(this.hw*.05,-.45,.45)*mv,c.hands==='throw'?32:ac||W.stutter?24:13,.52,dt);
  spr(this,'tr',(ac?(ac.tz||0)*ak:0)+W.juke*(md*sh)*.06*bell(U.juke/.5)+W.guard*.05,ac?22:14,.55,dt);spr(this,'sway',ac?(ac.sx||0)*ak:0,18,.7,dt);
  const leanA=Math.hypot(this.lx,this.lz);t1.set(this.lz,0,-this.lx);qa.identity();if(leanA>1e-4)qa.setFromAxisAngle(t1.divideScalar(leanA),leanA*.78);
  // pelvis: heading, lean, a little hip turn and drop with every step. Diving tips him forward until he's flat
  const cyc=mv*(go?1:0),hipT=Math.cos(mid)*(.13+run*.2+W.highstep*.1)*cyc;
  qy(h+(ay?cl(this.ty,-1,1)*.45:0)*(1-run*.5)+(ac?(ac.yaw||0)*ak:0),qb);qc.setFromAxisAngle(X,pr*1.42);
  const pel=f.p[0],pq=f.q[0];pq.copy(qa).multiply(qb).multiply(qc);qy(hipT+rl*pr,qd);pq.multiply(qd);qd.setFromAxisAngle(Z,Math.cos(mid)*(.1+.05*swag)*cyc+(ac?(ac.roll||0)*ak:0));pq.multiply(qd);
  const arc=c.air||0,sway=(Math.cos(mid-.25)*(.028+.035*swag+.012*run)*cyc+this.sway)*up;pel.set(x+this.lx*.42*up+ch*sway,lerp(y0+this.hop,.17+arc+rk*.035,pr),z+this.lz*.42*up-sh*sway);
  // spine and chest counter-rotate against the hips
  this.yl=ease(this.yl,hipT,15,dt); // the shoulders answer the hips a beat late
  const yR=(ay?this.ty*.62:this.ty)-hipT-this.yl*1.35;qc.setFromAxisAngle(X,this.tx*.45*up-pr*.12+rk*.3);qy(yR*.45,qb);qc.premultiply(qb);f.child(1,0,O.spine,qd.copy(pq).multiply(qc));
  qc.setFromAxisAngle(X,this.tx*.55*up-pr*.18+rk*.36+br*.014);qy(yR*.55,qb);qc.premultiply(qb);qd.copy(f.q[1]).multiply(qc);qc.setFromAxisAngle(Z,-Math.cos(mid-.45)*(.085+.07*swag)*cyc+this.tr);qd.multiply(qc);f.child(2,1,O.chest,qd);
  // head: looks where the play is, as far as a neck turns
  const cq=f.q[2];t1.copy(O.head).applyQuaternion(cq).add(f.p[2]);let hy=0,hx=lerp(ac?ac.hx||0:po.hx,-.08-run*.13,mv)-pr*.75+rk*.9-W.burst*.12-W.juke*.2*bell(U.juke);
  if(c.look&&spun<.3&&!(ac&&ak>.6&&c.pose[0]==='c')){t2.copy(c.look).sub(t1);qa.copy(cq).invert();t2.applyQuaternion(qa);if(t2.lengthSq()>.04){hy=cl(Math.atan2(t2.x,t2.z),-1.25,1.25);hx=lerp(hx,cl(-Math.atan2(t2.y,Math.hypot(t2.x,t2.z)),-.8,.7),.6)}}
  spr(this,'hy',spun?md*.5*spun:hy,spun?20:11,.75,dt);spr(this,'hx',hx,13,.8,dt);qa.setFromAxisAngle(X,this.hx);qy(this.hy,qb);qb.multiply(qa);f.child(3,2,O.head,qd.copy(cq).multiply(qb));

  // ---- arms
  const amp=cyc*(.36+run*.86)*(1+W.burst*.3-W.stutter*.45+W.highstep*.2),sw=Math.cos(a-PI*duty*.6+.35);this.thr+=dt;const carry=c.hands==='carry';
  for(const side of[1,-1]){const k=side>0?'L':'R',i=side>0?4:7,J=this.J[k],b=ac?ac[k]:po[k],m=cyc*(c.keep?.3:1),swing=-side*sw*amp,hold=carry&&side===this.side;
   let g=[lerp(b[0],.12+run*.05,m)+swing,lerp(b[1],.17+run*.05+swag*.06,m),lerp(b[2],.34+Math.max(0,swing)*.35,m),lerp(b[3],.42+run*1.08+swing*.42,m)];
   const free=!hold&&(!carry||side!==this.side);
   if(free&&up>.6){const to=(d,w)=>{if(w>.01)g=g.map((n,j)=>lerp(n,d[j],Math.min(1,w)))};
    if(spun)to([.25-spun*.3,.35+.95*spun,.1,.55],spun*1.2); // flung out by the turn
    if(W.hurdle)to(side<0?[1.5,.55,.2,.35]:[.5,1.15,-.2,.45],W.hurdle*bell(U.hurdle)*1.4);
    if(W.leap)to([2.75,.28,0,.12],W.leap*bell(U.leap)*1.6);
    if(W.stutter)to([.55+S(this.time*26)*side*.35,.42,.3,1.35],W.stutter*.8);
    if(W.highstep){const w=S(this.time*7);to(side<0?[2.35,.45,.1,.75+.3*w]:[.35,1.05+.15*w,-.4,.35],W.highstep)}}
   if(c.pose==='party'&&side<0)g=[2.05-hop*.5,.24,.1,1.75-hop*.35];
   if(pr>.01){const d=c.down?[2.35+side*.25,.55,0,.5]:[2.85,.16,0,.12];g=g.map((n,j)=>lerp(n,d[j],pr));g[1]+=1.1*bell(pr);g[3]+=.8*bell(pr)}
   const r=c.snappy?28:ac?20:lerp(12,21,m)+W.hurdle*6;for(let j=0;j<4;j++)spr(J,j,g[j],r,j===3?.5:.6,dt);
   qa.setFromAxisAngle(X,-J[0]);qb.setFromAxisAngle(Z,side*J[1]);qa.multiply(qb);qy(-side*J[2],qb);qa.multiply(qb);
   const O2=side>0?O.shL:O.shR;f.p[i].copy(O2).applyQuaternion(cq).add(f.p[2]);f.q[i].copy(cq).multiply(qa);qb.setFromAxisAngle(X,-J[3]);f.q[i+1].copy(f.q[i]).multiply(qb);f.chain(i,LEN.UA,LEN.FA);
   // reaching for something: solve the arm backward from the hand
   let want=0;const tg=t3;const loc=(X_,Y_,Z_)=>{tg.set(X_,Y_,Z_).applyQuaternion(cq).add(f.p[2]);want=1};
   const H=c.hands;
   if(H==='chest')loc(side*.075,.02+br*.004,.27);
   else if(H==='cock'){if(side<0)loc(-.33,.34,-.1);else loc(.12,.2,.4)}
   else if(H==='throw'){const u=cl(c.t/.34,0,1);if(side<0){const w=u<.35?u/.35:1,e=u<.35?0:(u-.35)/.65;loc(lerp(lerp(-.33,-.12,w),.16,e),lerp(lerp(.34,.44,Math.sin(w*PI/2)),-.18,e),lerp(lerp(-.1,.46,w),.3,e))}else loc(lerp(.12,.24,u),lerp(.2,-.1,u),lerp(.4,.05,u))}
   else if((H==='catch'||H==='give')&&c.ball&&(H==='catch'||side===(c.gs||-1))){t4.copy(f.p[i]);tg.copy(c.ball);tg.x+=ch*side*.05;tg.z-=sh*side*.05;want=1;const d=tg.distanceTo(t4);if(d>.52){tg.sub(t4).multiplyScalar(.52/d).add(t4)}}
   else if(H==='meet'&&c.pt){t4.copy(f.p[i]);tg.set(side*.085,0,0).applyQuaternion(cq).add(c.pt);want=1;const d=tg.distanceTo(t4);if(d>.55)tg.sub(t4).multiplyScalar(.55/d).add(t4)}
   else if(H==='hug'){loc(side*.085,c.at.y,c.at.z);if(tg.y<.09)tg.y=.09;t4.copy(f.p[i]);const d=tg.distanceTo(t4);if(d>.55)tg.sub(t4).multiplyScalar(.55/d).add(t4)}
   else if(H==='pocket')loc(side*.05,side===this.side?-.1:.1,.2);
   else if(hold)loc(side*.27,-.1,.2);
   else if(W.guard>.2&&free&&up>.8){const u=S(this.time*13);tg.set(side*(.24+.05*u),-.02+.1*u,.16+.17*S(this.time*13+1)).applyQuaternion(pq).add(pel);want=1} // sweeps the hand past his flag
   else if(c.reach&&(c.reachSide||-1)===side){tg.copy(c.reach);want=1}
   else if((ac?ac.grip:po.grip)&&!go&&up>.8){const G=ac?ac.grip:po.grip; // hands that rest on something real: hips, knees, or tucked under the other arm
    if(G==='head')loc(side*.1,.42,.0);else if(G==='fold')loc(-side*.1,side>0?-.03:.02,side>0?.2:.235);
    else{want=1;if(G==='hip')tg.set(side*.185,.075,.045).applyQuaternion(pq).add(pel);else{const kn=f.p[side>0?11:14];tg.set(ch*side*.02+sh*.075,.09,-sh*side*.02+ch*.075).add(kn)}}}
   const I=this.ik,cur=I[side>0?'l':'r'],o=I[k];
   if(want){qa.copy(cq).invert();t4.copy(tg).sub(f.p[2]).applyQuaternion(qa);if(o<.02)cur.copy(f.p[i+2]).sub(f.p[2]).applyQuaternion(qa);cur.lerp(t4,1-Math.exp(-(H==='throw'?60:H==='catch'?26:H==='meet'?15:20)*dt))}
   I[k]=ease(o,want,want?(H==='throw'?50:18):11,dt);
   if(I[k]>.01){tg.copy(cur).applyQuaternion(cq).add(f.p[2]);if(H==='meet')t4.set(side*.45,-.9,-.2).applyQuaternion(cq);else t4.set(side*(H==='cock'||H==='throw'?.9:.75),H==='cock'&&side<0?-.1:-.55,-.45).applyQuaternion(cq);f.reach(i,tg,t4,LEN.UA,LEN.FA,-1,I[k])}
   f.q[i+2].copy(f.q[i+1])}

  // ---- legs
  for(const o of this.feet){const s=o.s,i=s>0?10:13;f.p[i].copy(s>0?O.hipL:O.hipR).applyQuaternion(pq).add(pel);
   t1.copy(o.p).add(o.ez);let pit=o.pitch;const put=(k,out,y,fw,pt)=>{t2.set(s*out,y,fw).applyQuaternion(qa.setFromAxisAngle(Y,h)).add(pel);t2.y=y+pel.y;t1.lerp(t2,k);pit=lerp(pit,pt,k)};
   const F=ac&&ak>.5&&!go?ac[s>0?'fL':'fR']:null;if(F){const w=ss(.5,.95,ak);t2.set(x+ch*(s*(po.w+F[0]))+sh*F[2],ANK+F[1]+Math.sin(Math.max(0,F[3]))*.07,z-sh*(s*(po.w+F[0]))+ch*F[2]);t1.lerp(t2,w);pit=lerp(pit,F[3],w)}
   if(ac&&this.hop>0&&up>.5)t1.y+=this.hop;
   if(air>.01){const lead=s===(this.lead||1)?1:0;if(W.hurdle>W.leap)lead?put(air,.09,-.24,.62,-.3):put(air,.24,-.4,-.2,.75);else lead?put(air,.1,-.5,.16,.55):put(air,.11,-.78,-.3,.9)}
   else if(o.plant&&go)this.lead=-s;
   if(pr>.01){t2.set(s*.13,-.74-(s>0?.05:-.02)+rk*(s>0?.2:.34),-.03-(c.down?(s>0?.0:.16):.05)*(1-rk)+rk*(s>0?.2:.34)).applyQuaternion(pq).add(pel);t2.y=Math.max(.08,t2.y);t1.lerp(t2,ss(0,1,pr))}
   t3.set(sh+ch*s*.16,.12,ch-sh*s*.16);
   // the heel comes up behind him but never over his hip, and the knee stays under a leg that's trailing
   if(go&&pr<=.01&&air<=.01){const hp=f.p[i];t1.y=Math.min(t1.y,hp.y-.14);const dy=hp.y-t1.y,fx=(t1.x-hp.x)*sh+(t1.z-hp.z)*ch,l=Math.hypot(dy,fx)*.16*s;t3.set(sh*dy+ch*l,fx,ch*dy-sh*l)}
   if(pr>.01){t4.set(s*.3,0,1).applyQuaternion(pq);t3.lerp(t4,pr)}f.reach(i,t1,t3,LEN.TH,LEN.SH,1,1);
   qy(o.yaw+s*.12,qa);qb.setFromAxisAngle(X,pit);qa.multiply(qb);if(cutting&&o.edge){qb.setFromAxisAngle(Z,o.edge);qa.multiply(qb)}if(pr>.01){qb.copy(f.q[i+1]);qc.setFromAxisAngle(X,.9);qb.multiply(qc);qa.slerp(qb,pr)}f.q[i+2].copy(qa)}
  this.cloth(dt)}
 // the two flags: little chains that hang from the belt and stream behind him
 cloth(dt){for(const F of this.flags){if(F.gone)continue;t1.set(F.s*.17,.03,-.015).applyQuaternion(this.f.q[0]).add(this.f.p[0]);chain(F,t1,this.vx,this.vz,this.f.p[0],this.time,dt)}}
}
const L=.1,ca=v(),cb=v();
function chain(F,top,vx,vz,hip,time,dt){const n=Math.max(1,Math.min(4,Math.round(dt/.009))),h=dt/n,sp=Math.hypot(vx,vz);
 if(!F.init||F.p[0].distanceTo(top)>.8){F.init=1;F.p.forEach((p,i)=>{p.copy(top);p.y-=i*L;F.o[i].copy(p)});return}
 ca.copy(F.p[0]);for(let s=1;s<=n;s++){cb.lerpVectors(ca,top,s/n);F.p[0].copy(cb);
  for(let i=1;i<6;i++){const p=F.p[i],o=F.o[i],w=Math.sin(time*21+i*1.3+F.s)*sp*.55;t3.subVectors(p,o).multiplyScalar(Math.exp(-3.4*h));o.copy(p);p.add(t3);p.y-=7.5*h*h;p.x+=(vz*w-vx*1.6)*h*h;p.z-=(vx*w+vz*1.6)*h*h}
  for(let r=0;r<3;r++)for(let i=1;i<6;i++){const p=F.p[i],b=F.p[i-1];t3.subVectors(p,b);const d=t3.length()||1e-4;t3.multiplyScalar((d-L)/d);if(i===1)p.sub(t3);else{t3.multiplyScalar(.5);p.sub(t3);b.add(t3)}if(p.y<.02)p.y=.02;
   if(hip){const rx=p.x-hip.x,rz=p.z-hip.z,rr=Math.hypot(rx,rz);if(rr<.19&&p.y>.5&&p.y<1.05){p.x+=rx/(rr||1)*(.19-rr);p.z+=rz/(rr||1)*(.19-rr)}}}
  F.p[0].copy(cb)}}
Body.chain=chain;
window.Body=Body;
})();
