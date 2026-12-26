// How the players move. Every step is really taken: a foot lands, stays on that spot of grass while the body passes over
// it, then swings to where the next step has to land. Leaning, arm swing, reaching for the ball and diving are layered on top.
// Everything here is in the body's own metres (field yards / FIGURE.SCALE). The style is big 16-bit key poses with springs between
// them: high knees, huge arm pumps, squash when weight lands and stretch when it leaves. EXTRA holds celebrations and idles.
(function(){
const {Vector3:V3,Quaternion:Q4}=THREE,{Figure,SCALE,O,LEN,X,Y,Z}=FIGURE,PI=Math.PI;
const lerp=(a,b,t)=>a+(b-a)*t,cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)},wrap=a=>{a=(a+PI)%(2*PI);return a<0?a+PI:a-PI};
const ease=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt));
// a damped spring: quick, with a touch of follow-through
const spr=(o,k,to,w,z,dt)=>{const n=Math.max(1,Math.ceil(dt*w/.5)),h=dt/n;let x=o[k],v=o['_'+k]||0;for(let i=0;i<n;i++){v+=(w*w*(to-x)-2*z*w*v)*h;x+=v*h}o[k]=x;o['_'+k]=v;return x};
const q=()=>new Q4(),v=(x,y,z)=>new V3(x,y,z);
const t1=v(),t2=v(),t3=v(),t4=v(),qa=q(),qb=q(),qc=q(),qd=q(),qy=(a,o)=>o.setFromAxisAngle(Y,a);
const RE=FIGURE.REST,HIP=RE[0].y,ANK=RE[12].y,K=HIP/.95,AK=(LEN.UA+LEN.FA)/.557,VK=SCALE/1.36; // body sizes against the first model, so poses fit whatever build-retro-players.mjs makes
const wave=(t,f,p)=>Math.sin(t*f*2*PI+(p||0)),up1=x=>Math.max(0,x),arc=u=>u<=0||u>=1?0:4*u*(1-u),mixA=(a,b,t)=>a.map((n,i)=>lerp(n,b[i],t));
const FLEX=e=>[.25,1.35,-1.45,2+e];

// ---- celebrations and idles, worked out from the time t. hop: metres up, yaw: extra turn, lift: how high each foot is picked up [left, right],
// roll: sideways lean, tw: shoulders turning, sq: stretch
const EXTRA={
 cele0(t,o){ // jump, spike it, then flex and roar
  if(t<.34){const u=t/.34;o.hop=.3*arc(u*.9);o.tx=-.3*u;o.sq=1+.13*u;o.R=[lerp(.8,3.05,ss(0,.7,u)),.28,0,.8];o.L=[lerp(.4,1.7,u),.5,.2,.5];o.lift=[.1*u,.24*u]}
  else if(t<.72){const u=(t-.34)/.38;o.tx=.85*(1-ss(.6,1,u));o.py=.24;o.sq=lerp(.82,1,ss(.2,1,u));o.R=[lerp(.35,-.35,u),.14,.2,.08];o.L=[-.75,.5,0,.5];o.hx=-.3}
  else{const b=wave(t,1.6);o.py=.15+.045*b;o.tx=-.1;o.hx=-.32;o.tw=.24*wave(t,.8);o.w=.24;o.sq=1-.03*b;o.L=FLEX(.35*b);o.R=FLEX(.35*b)}},
 cele1(t,o){ // the shuffle: heels up behind, both arms swinging across
  const f=1.75,s=wave(t,f),b=Math.abs(s);o.hop=.07*b;o.py=.12;o.w=.15;o.tx=.14;o.roll=.2*s;o.tw=.42*s;o.lift=[.34*up1(s),.34*up1(-s)];o.sq=1-.05*Math.cos(t*f*4*PI);o.L=[.75+.75*s,.32,.6,1.05];o.R=[.75-.75*s,.32,.6,1.05];o.hx=-.1+.1*b},
 cele2(t,o){ // a jumping full turn, landed with a finger at the sky
  const u=t%1.9;if(u<.18){o.py=.3*ss(0,.12,u);o.tx=.35;o.sq=.88;o.L=o.R=[-.8,.35,0,.6]}
  else if(u<.72){const k=(u-.18)/.54;o.hop=.5*arc(k);o.yaw=2*PI*ss(0,1,k);o.sq=1+.1*arc(k);o.L=o.R=[1.2,.14,.9,1.9];o.lift=[.1,.26]}
  else{const k=ss(.72,.92,u);o.py=.07;o.tx=-.16*k;o.hx=-.34*k;o.w=.2;o.tw=-.18;o.R=[3,.1,0,.04];o.L=[-.35,.62,-.5,1.75];o.roll=.06*wave(t,1.5)}},
 cele3(t,o){ // the rooster: elbows flapping, knees up, head pecking
  const f=1.9,s=wave(t,f),q2=wave(t,f*2);o.hop=.1*Math.abs(s);o.py=.13;o.tx=.38;o.hx=-.42+.26*q2;o.w=.15;o.lift=[.42*up1(s),.42*up1(-s)];o.roll=.1*s;o.sq=1+.05*q2;o.L=[-.15,.75+.5*q2,-.3,2.15];o.R=[-.15,.75+.5*q2,-.3,2.15]},
 cele4(t,o){ // raise the roof, deep on the beat
  const f=1.55,b=.5+.5*wave(t,f),e=ss(.15,.85,b),d=wave(t,f/2);o.hop=.1*ss(.7,1,b);o.py=.27*(1-e);o.tx=.1;o.hx=-.3;o.w=.21;o.sq=.93+.13*e;o.roll=.12*d;o.L=[2.55,.45,-.2,lerp(1.75,.12,e)];o.R=[2.55,.45,-.2,lerp(1.75,.12,e)]},
 mad(t,o){ // hands on the head, then a stomp
  const u=t%2.6;if(u<1.35){const e=ss(0,.2,u);o.tx=-.04;o.hx=.3+.12*wave(t,.7);o.L=o.R=[2.35*e,.72,.75,2.35];o.py=.05;o.tw=.18*wave(t,.8)}
  else{const k=(u-1.35)/1.25,st=arc(k*2.4);o.tx=.42-.3*st;o.py=.14;o.w=.2;o.hx=-.1;o.lift=[0,.42*st];o.sq=k>.41&&k<.55?.87:1;o.L=[-.25+.6*st,.4,.2,.95];o.R=[-.25+1.1*st,.4,.2,.95]}},
 idle0(t,o){ // up on the toes, shaking out the hands
  const s=Math.abs(wave(t,1.15));o.hop=.045*s;o.py=.07;o.w=.13;o.tx=.1;o.sq=1-.03+.06*s;o.roll=.05*wave(t,1.15);o.L=[.22+.12*wave(t,4.6),.3,.2,.5+.3*wave(t,4.6)];o.R=[.22-.12*wave(t,4.6),.3,.2,.5-.3*wave(t,4.6)]},
 idle1(t,o){ // rock side to side, a clap on every beat
  const b=Math.pow(Math.abs(wave(t,.8)),2.2);o.roll=.11*wave(t,.8);o.py=.1+.04*b;o.w=.19;o.tx=.2;o.hx=-.1;const a=[1.05,lerp(.02,.42,b),.62,1.05];o.L=a;o.R=a.slice()},
 idle2(t,o){ // roll the neck, then pull a knee up
  const u=t%3.4;o.w=.13;if(u<1.6){o.hx=.2*wave(u,.62);o.hy=.55*wave(u,.62,1.4);o.L=o.R=[-.35,.62,-.5,1.75];o.tw=.1*wave(t,.6)}
  else{const k=(u-1.6)/1.8,l=ss(0,.18,k)-ss(.82,1,k),R=(t/3.4|0)%2;o.lift=R?[0,.5*l]:[.5*l,0];o.roll=(R?.1:-.1)*l;o.py=-.01;o.L=o.R=mixA([.1,.2,.2,.5],[.95,.12,.4,.75],l)}}};

// ---- poses: py lowers the hips, tx leans the chest, hx tips the head. Arms are [forward, out, twist in, elbow]
const P={
 stand:{py:.02,tx:.06,hx:.04,w:.13,st:.04,L:[.06,.15,.25,.28],R:[.06,.15,.25,.28]},
 ready:{py:.22,tx:.8,hx:-.6,w:.11,st:.3,L:[.55,.12,.3,.5],R:[-.35,.18,.3,.95]},
 center:{py:.32,tx:1.1,hx:-.8,w:.22,st:.0,L:[.7,.3,.5,.75],R:[1.12,.02,.0,.16]},
 dready:{py:.27,tx:.56,hx:-.46,w:.25,st:.07,L:[.5,.62,.3,1.2],R:[.5,.62,.3,1.2]},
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
 cele0:{py:.1,tx:0,hx:-.1,w:.17,st:.05,L:[.2,.3,.3,.7],R:[.2,.3,.3,.7]},
 flagup:{py:.03,tx:-.02,hx:-.12,w:.16,st:.08,L:[.1,.3,.3,.7],R:[2.75,.2,0,.2]}};

['cele1','cele2','cele3','cele4','mad','idle0','idle1','idle2'].forEach(k=>P[k]=P.cele0);

class Body{
 constructor(){this.f=new Figure();this.reset(0,0,0)}
 reset(x,z,h){Object.assign(this,{x,z,h,vx:0,vz:0,ax:0,az:0,ph:Math.random(),py:.02,tx:0,ty:0,tz:0,hx:0,hy:0,lx:0,lz:0,hw:0,prone:0,w:.12,st:.03,tuck:0,seed:Math.random()*9,time:Math.random()*9,run:0,roll:0,air:0,side:1,thr:9,cw:0,sp:0,gas:0,hop:0,sq:1,roll:0,mw:0,mv:'',mt:1,md:1,xw:0,xt:0,xk:'',X:{},kick:0,turnA:0,lay:0});
  this.J={L:[0,.15,.2,.3],R:[0,.15,.2,.3]};this.ik={L:0,R:0,l:v(),r:v()};this.feet=[1,-1].map(s=>({s,p:v(x+Math.cos(h)*s*.12,ANK,z-Math.sin(h)*s*.12),from:v(),u:1,dur:.2,pitch:0,yaw:h,plant:1}));this.hq=q();this.fresh=1;
  this.flags=[1,-1].map(s=>({s,p:Array.from({length:6},()=>v()),o:Array.from({length:6},()=>v()),init:0}))}
 // where he is this frame (yards), which way he faces, and what he's doing
 // c: {pose, look:V3|null (metres), aim: chest direction|null, hands:'chest'|'cock'|'throw'|'catch'|'carry'|'give'|null, ball:V3, prone:0..1, reach:V3, dt}
 // 'meet' puts both hands around c.pt, a point in the world. 'hug' puts them around c.at, a point measured from the chest.
 // A dive sets how far he has tipped over itself (c.pr) and can roll him off his stomach (c.roll).
 step(px,pz,face,c,dt){face=FEET.face(face,c);const cut=c.ft?FEET.body(c.ft):null;this.ck=ease(this.ck||0,cut?1:0,cut?40:7,dt); // cut: he's in the middle of a juke
  const f=this.f,x=px/SCALE,z=pz/SCALE;this.time+=dt;
  if(this.fresh||Math.hypot(x-this.x,z-this.z)>1.7){const s=this.seed;if(!this.fresh||1){this.reset(x,z,face);this.seed=s}this.fresh=0}
  if(dt>1e-5){const vx=(x-this.x)/dt,vz=(z-this.z)/dt,ovx=this.vx,ovz=this.vz;this.vx=ease(ovx,cl(vx,-12,12),24,dt);this.vz=ease(ovz,cl(vz,-12,12),24,dt);this.ax=ease(this.ax,(this.vx-ovx)/dt,14,dt);this.az=ease(this.az,(this.vz-ovz)/dt,14,dt)}
  this.x=x;this.z=z;const sp=Math.hypot(this.vx,this.vz),yv=this.sp=sp*VK,run=this.run=ss(1.1,4.6,yv),mv=ss(.25,1,yv);
  const po=P[c.pose]||P.stand,pr=this.prone=c.pr!=null?c.pr:ease(this.prone,c.prone||0,c.prone?17:this.lay?5.5:9,dt),up=1-pr;
  if(c.pr!=null)this.lay=1;else if(pr<.04)this.lay=0;const rl_=this.turnA=ease(this.turnA,(c.roll||0)*(c.prone?1:0),c.roll?7:5,dt),rk=Math.min(1,Math.abs(rl_)/1.6)*pr;
  this.gas=cl(this.gas+(yv>3?.13*(yv/6):-.055)*dt,0,1);
  // turn: quick on his feet, slower when planted
  const dh=wrap(face-this.h),oh=this.h;this.h=wrap(this.h+dh*(1-Math.exp(-(c.turn||13)*dt)));this.hw=ease(this.hw,dt>0?wrap(this.h-oh)/dt:0,12,dt);
  let h=this.h,sh=Math.sin(h),ch=Math.cos(h);const fwd=(this.vx*sh+this.vz*ch)/(sp||1),lat=(this.vx*ch-this.vz*sh)/(sp||1);
  // ---- moves: w fades one in and out, u runs 0 to 1. One that's cut short still finishes its turn
  const N=c.move||'';if(N){if(N!==this.mv||(c.mt||0)<this.mt-.3){this.mv=N;this.mt=0;this.mw=0;if(N==='spin'||N==='juke'||N==='hurdle')this._sq=(this._sq||0)-2.4}const was=this.mt;this.md=c.md||this.md;this.mt=c.mt!=null?cl(c.mt,0,1):(this.mt+dt*3)%1;if(dt>1e-5)this.mr=ease(this.mr||3,cl((this.mt-was)/dt,1.5,6),9,dt)}
  else if(this.mt<1)this.mt=Math.min(1,this.mt+dt*(this.mr||3));
  const loopy=this.mv==='guard'||this.mv==='highstep',live=N||(!loopy&&this.mt<1);this.mw=ease(this.mw,live?1:0,live?26:9,dt);if(!live&&this.mw<.01)this.mv='';
  const mu=this.mt,md=this.md,is=k=>this.mv===k?this.mw:0,wSp=is('spin'),wHu=is('hurdle'),wJu=is('juke'),wSt=is('stutter'),wBu=is('burst'),wGu=is('guard'),wLe=is('leap'),wHi=is('highstep'),mdS=md*(Math.sin(this.h)>=0?-1:1); // mdS: the same direction as his own left (+) or right (-)
  // ---- celebrations and idles
  const ek=EXTRA[c.pose]?c.pose:'';if(ek!==this.xk){this.xk=ek;this.xt=0;this.xw=ek?Math.min(this.xw,.25):this.xw}this.xt+=dt;const E=this.X;if(ek){for(const k in E)delete E[k];EXTRA[ek](ek[0]==='i'?this.time+this.seed:c.ct!=null?c.ct:this.xt,E)}
  const xw=this.xw=ease(this.xw,ek?1:0,ek?16:12,dt),ex=xw*(1-mv)*up,ev=(k,d)=>E[k]!=null?E[k]*ex:(d||0);
  // off the ground
  const hop0=this.hop;this.hop=(ev('hop')+(this.mv==='hurdle'?.46*arc(mu):0)+(this.mv==='leap'?.52*Math.sin(PI*Math.min(1,.18+mu*.82))*this.mw:0))*K*up;const hop=this.hop;if(hop0>.03&&hop<=.03)this._sq=(this._sq||0)-3.2;
  const yaw=(this.mv==='spin'?mdS*2*PI*ss(0,1,mu*.96+.04):0)+(E.yaw!=null&&ek?E.yaw:0),hb=h;
  // lean into speed and cuts, and swing past upright when he stops
  const fake=wJu*(mu<.32?-ss(0,.2,mu)*.9:lerp(-.9,1.15,ss(.32,.6,mu))*(1-.5*ss(.8,1,mu)));
  let LX=(this.ax*.024+this.vx*.05)*VK,LZ=(this.az*.03+this.vz*.05)*VK;const lm=Math.hypot(LX,LZ),mx=.5;if(lm>mx){LX*=mx/lm;LZ*=mx/lm}
  LX+=sh*(wBu*.22-wHi*.42-wSt*.3-wHu*.2);LZ+=ch*(wBu*.22-wHi*.42-wSt*.3-wHu*.2);LZ=LZ*(1-.65*this.ck)+(cut?cut.lean:0)+md*wSp*.24;
  const rl=ev('roll');LX+=ch*rl;LZ-=sh*rl;LX*=up;LZ*=up;spr(this,'lx',LX,15,.6,dt);spr(this,'lz',LZ,cut?21:15,.6,dt);

  if(yaw){h+=yaw;sh=Math.sin(h);ch=Math.cos(h)}

  // ---- feet
  const freq=lerp(lerp(1.25,2.5,ss(.4,6.2,yv)),4.6,wSt)*(1+wBu*.14+wSp*.2),reach=lerp(lerp(.3,.62,ss(.3,5,yv))*K,.16*K,wSt),duty=cl(reach*freq/Math.max(sp,.25),.27,.64),Tst=duty/freq,Tsw=(1-duty)/freq,go=yv>.55&&up>.5;
  const wid=(lerp((E.w!=null&&ex>.3?E.w:po.w),.085,run)+wJu*.17+wSt*.1)*(1+Math.abs(lat)*.35*mv),knee_=run*(.27+wHi*.24+wBu*.07)+wSt*.12;
  if(go){if(!this.going){this.going=1;const b=this.feet.map(o=>(o.p.x-x)*this.vx+(o.p.z-z)*this.vz);this.ph=b[0]<b[1]?duty*.92:(.5+duty*.92)%1}this.ph=(this.ph+freq*dt)%1}else this.going=0;
  if(go&&cut&&!this.wasCut)for(const o of this.feet)if(o.ez)o.p.add(o.ez);const cutting=!!(go&&cut)&&FEET.run(this,c.ft,x,z,h,ANK,K);if(!cutting)this.feet.forEach((o,i)=>{const s=o.s,p=(this.ph+(i?.5:0))%1,hx=x-this.lx*.2+ch*s*wid,hz=z-this.lz*.2-sh*s*wid;
   if(go){
    if(p<duty){if(!o.plant){o.plant=1;if(Body.onStep&&up>.6)Body.onStep(this,o.p.x*SCALE,o.p.z*SCALE,yv,Math.hypot(this.ax,this.az)*VK);o.p.y=ANK;o.yaw=h}const k=p/duty;const off=ss(.5,1,k);o.pitch=ease(o.pitch,off*(.4+.8*run)*Math.max(.35,fwd),34,dt);o.p.y=ANK+Math.sin(Math.max(0,o.pitch))*.115;
     const dx=x-o.p.x,dz=z-o.p.z,d=Math.hypot(dx,dz),lim=.86*K;if(d>lim){o.p.x+=dx/d*(d-lim);o.p.z+=dz/d*(d-lim)}}
    else{if(o.plant){o.plant=0;o.from.copy(o.p);o.fp=o.pitch}const u=(p-duty)/(1-duty),left=(1-u)*Tsw,lead=Math.min(Tst*.5,.5/Math.max(sp,.3)),tx=hx+this.vx*(left+lead),tz=hz+this.vz*(left+lead),e=ss(0,1,u)*.55+u*.45;
     o.p.x=lerp(o.from.x,tx,e);o.p.z=lerp(o.from.z,tz,e);const back=Math.sin(PI*Math.pow(u,.72)),knee=Math.sin(PI*Math.pow(u,1.5));
     o.p.y=lerp(o.from.y,ANK,ss(.2,1,u))+((.05+run*(.36*Math.max(0,fwd)+.05)*(1-wHi*.6))*back+knee_*1.15*knee)*K;
     o.pitch=lerp((o.fp||0)+run*.75*Math.sin(PI*Math.min(1,u*1.5))*Math.max(0,fwd),-.22*mv*Math.max(0,fwd),ss(.35,1,u));o.yaw=h}}
   else{ // standing: take a small step whenever the feet end up in the wrong place
    const st=po.st*(s>0?1:-1),gx=hx+sh*st,gz=hz+ch*st,other=this.feet[1-i];
    if(hop>.04){o.p.set(gx,ANK,gz);o.yaw=h;o.plant=1;o.u=1;o.pitch=ease(o.pitch,.55,16,dt)}
    else if(o.plant||o.u===undefined){const d=Math.hypot(o.p.x-gx,o.p.z-gz);if((d>.11||Math.abs(wrap(h-o.yaw))>.5)&&(other.plant||other.u>.6)){o.plant=0;o.u=0;o.dur=d>.4?.16:.2;o.from.copy(o.p);o.fp=o.pitch}else{o.p.y=ease(o.p.y,ANK,20,dt);o.pitch=ease(o.pitch,0,16,dt)}}
    else{if(!(o.u<1))o.u=0;if(o.u===0&&o.from.distanceTo(o.p)>.3){o.from.copy(o.p);o.fp=o.pitch}o.u=Math.min(1,o.u+dt/(o.dur||.2));const e=ss(0,1,o.u);o.p.x=lerp(o.from.x,gx,e);o.p.z=lerp(o.from.z,gz,e);o.p.y=lerp(o.from.y,ANK,e)+Math.sin(PI*o.u)*.11;o.pitch=lerp(o.fp||0,0,e);o.yaw=h;if(o.u>=1){o.plant=1;o.p.y=ANK}}}});
  if(go)this.feet.forEach(o=>o.u=0);FEET.out(this,cutting,dt);

  // ---- body
  const a=2*PI*this.ph,mid=a-PI*duty,br=Math.sin((this.bt=(this.bt||0)+dt*(2+this.gas*5.2))+this.seed)*(1+this.gas*3.4),chop=(c.pose==='dready'||c.pose==='gun')&&!go?1:0,cw=Math.sin(this.time*(c.pose==='gun'?6.5:11)+this.seed),bn=chop*Math.abs(cw)*(c.pose==='gun'?.012:.03);
  const phop=c.pose==='party'&&up>.6?Math.max(0,Math.sin(this.time*8.5+this.seed)):0;
  spr(this,'py',(lerp(po.py,.06+run*.03,mv)+ev('py')-ex*po.py*(E.py!=null?1:0)+(c.low||0)+Math.min(.11,Math.hypot(this.ax,this.az)*VK*.005)+(cut?cut.low:0)+wSp*.1+wSt*.13+wBu*.06-wHi*.05+wHu*.2*(1-ss(0,.2,mu)))*K,18,.55,dt);
  const air_=-Math.cos(2*mid),bob=air_*lerp(.014,.062,run)*(1+wHi*.6)*K*mv*(go?1:0),y0=HIP-this.py+bob+bn+hop+phop*.1;
  // the throw: chest whips over the front leg, the back foot comes off the ground and swings through
  const thU=c.hands==='throw'?cl(c.t/.5,0,1):1,thB=c.hands==='throw'?.62*Math.sin(PI*Math.pow(thU,.6)):c.hands==='cock'?-.16:0;this.kick=ease(this.kick,c.hands==='throw'&&thU>.1&&thU<.9&&!go?1:0,16,dt);
  // squash and stretch: every stride, every landing, every hard stop
  spr(this,'sq',up>.6?1+air_*.05*run*mv*(go?1:0)*(1+wHi*.6)+(E.sq!=null?(E.sq-1)*ex:0)+phop*.06+wBu*lerp(-.1,.1,ss(.05,.35,mu))+wHu*(.12*arc(mu))+wLe*.13+wJu*lerp(-.07,.05,ss(.3,.65,mu))+wSp*.04-wSt*.06-Math.min(.09,Math.max(0,-(this.ax*this.vx+this.az*this.vz)/(sp+.4))*VK*.006)+(c.hands==='throw'?.07*Math.cos(thU*PI):c.hands==='cock'?.025:0):1,30,.5,dt);f.sq=this.sq=cl(this.sq,.78,1.2);
  spr(this,'tx',lerp(po.tx,.06+run*.16*Math.max(0,fwd),mv*(c.keep?.25:1))+(c.bend||0)*1.2+ev('tx')-(E.tx!=null?ex*po.tx:0)+wBu*.2+wSp*.2+wJu*.16-wHi*.3+wHu*.3*arc(mu)-wLe*.22+wSt*.1+thB,17,.5,dt);
  let ay=c.aim!=null?cl(wrap(c.aim-h),-1.75,1.5):0;spr(this,'ty',ay*(c.hands==='cock'?1.18:1)+(c.twist||0)+ev('tw')-(cut?cut.tw*c.ft.d*sh:0),c.hands==='throw'?36:17,.5,dt);
  const leanA=Math.hypot(this.lx,this.lz);t1.set(this.lz,0,-this.lx);qa.identity();if(leanA>1e-4)qa.setFromAxisAngle(t1.divideScalar(leanA),leanA*.8);
  // pelvis: heading, lean, a little hip turn and drop with every step. Diving tips him forward until he's flat
  const cyc=mv*(go?1:0),hipT=Math.cos(mid)*(.1+run*.16)*cyc;
  qy(h+(ay?cl(this.ty,-1,1)*.45:0)*(1-run*.5)-hipT*.0,qb);qc.setFromAxisAngle(X,pr*1.42);
  const pel=f.p[0],pq=f.q[0];pq.copy(qa).multiply(qb).multiply(qc);qy(hipT+rl_*pr,qd);pq.multiply(qd);qd.setFromAxisAngle(Z,Math.cos(mid)*.07*cyc);pq.multiply(qd);
  const airc=c.air||0;pel.set(x+this.lx*.42*up,lerp(y0,.17*K+airc+rk*.05,pr),z+this.lz*.42*up);
  // spine and chest counter-rotate against the hips
  const yR=(ay?this.ty*.62:this.ty)-hipT*2.1;qc.setFromAxisAngle(X,this.tx*.45*up-pr*.12+rk*.3);qy(yR*.45,qb);qc.premultiply(qb);f.child(1,0,O.spine,qd.copy(pq).multiply(qc));
  qc.setFromAxisAngle(X,this.tx*.55*up-pr*.18+rk*.36+br*.014);qy(yR*.55,qb);qc.premultiply(qb);qd.copy(f.q[1]).multiply(qc);qc.setFromAxisAngle(Z,-Math.cos(mid)*.05*cyc);qd.multiply(qc);f.child(2,1,O.chest,qd);
  // head: looks where the play is, as far as a neck turns
  const cq=f.q[2];t1.copy(O.head).applyQuaternion(cq).add(f.p[2]);let hy=0,hx=lerp(po.hx,-.14-run*.3,mv)-pr*.75+rk*.9;
  if(c.look){t2.copy(c.look).sub(t1);qa.copy(cq).invert();t2.applyQuaternion(qa);if(t2.lengthSq()>.04){hy=cl(Math.atan2(t2.x,t2.z),-1.25,1.25);if(ek)hy*=1-ex;hx=lerp(hx,cl(-Math.atan2(t2.y,Math.hypot(t2.x,t2.z)),-.8,.7),.6)}}
  hy+=ev('hy');if(E.hx!=null)hx=lerp(hx,E.hx,ex);hx-=wHi*.1+wSp*.1;if(this.mv==='spin')hy=lerp(hy,-mdS*1.1*Math.sin(2*PI*mu),wSp); // eyes stay on the field as he turns
  spr(this,'hy',hy,14,.62,dt);spr(this,'hx',hx,14,.62,dt);qa.setFromAxisAngle(X,this.hx);qy(this.hy,qb);qb.multiply(qa);f.child(3,2,O.head,qd.copy(cq).multiply(qb));

  // ---- arms
  const amp=cyc*(.4+run*1.12)*(1+wBu*.2+wHi*.1-wSt*.6),sw=Math.cos(a-PI*duty*.6);this.thr+=dt;const carry=c.hands==='carry';
  for(const side of[1,-1]){const k=side>0?'L':'R',i=side>0?4:7,J=this.J[k],b=po[k],m=cyc*(c.keep?.3:1),swing=-side*sw*amp,hold=carry&&side===this.side;
   let g=[lerp(b[0],.12+run*.05,m)+swing,lerp(b[1],.16+run*.06,m),lerp(b[2],.42+Math.max(0,swing)*.35,m),lerp(b[3],.55+run*1.2+swing*.34,m)];
   if(c.pose==='party'&&side<0)g=[2.05-phop*.5,.24,.1,1.75-phop*.35];
   if(ek&&E[k])g=mixA(g,E[k],1-m*.8);
   if(this.mv==='spin')g=mixA(g,[.85,.1,.95,2],wSp);else if(this.mv==='hurdle')g=mixA(g,hold?g:[1.5,.75,0,.35],wHu);else if(this.mv==='juke')g=mixA(g,[side===-mdS?.9:-.35,side===-mdS?.95:.5,.1,.75],wJu*(1-.6*ss(.6,1,mu)));
   else if(this.mv==='stutter')g=mixA(g,[.45,.7,.2,1.1],wSt);else if(this.mv==='leap')g=mixA(g,[2.8,.18,0,.1],wLe);else if(this.mv==='highstep'&&!carry)g=mixA(g,[g[0]*1.1,.2,.2,1.75],wHi);
   if(pr>.01){const d=c.down?[2.35+side*.25,.55,0,.5]:[2.85,.16,0,.12];g=g.map((n,j)=>lerp(n,d[j],pr))}
   const r=c.snappy||this.mw>.5?30:ek?22:lerp(16,34,m);for(let j=0;j<4;j++)J[j]=ease(J[j],g[j],r,dt);
   qa.setFromAxisAngle(X,-J[0]);qb.setFromAxisAngle(Z,side*J[1]);qa.multiply(qb);qy(-side*J[2],qb);qa.multiply(qb);
   const O2=side>0?O.shL:O.shR;f.p[i].copy(O2).applyQuaternion(cq).add(f.p[2]);f.q[i].copy(cq).multiply(qa);qb.setFromAxisAngle(X,-J[3]);f.q[i+1].copy(f.q[i]).multiply(qb);f.chain(i,LEN.UA,LEN.FA);
   // reaching for something: solve the arm backward from the hand
   let want=0;const tg=t3;const loc=(X_,Y_,Z_)=>{tg.set(X_*AK,Y_*AK,Z_*AK).applyQuaternion(cq).add(f.p[2]);want=1};
   const H=c.hands;
   if(H==='chest')loc(side*.075,.02+br*.004,.27);
   else if(H==='cock'){if(side<0)loc(-.36,.36+.012*wave(this.time,1.6),-.2);else loc(.16,.26,.42)}
   else if(H==='throw'){const u=cl(c.t/.34,0,1);if(side<0){const w=u<.35?u/.35:1,e=u<.35?0:(u-.35)/.65;loc(lerp(lerp(-.36,-.12,w),.24,e),lerp(lerp(.36,.52,Math.sin(w*PI/2)),-.34,e),lerp(lerp(-.2,.52,w),.26,e))}else loc(lerp(.16,.34,u),lerp(.26,-.08,u),lerp(.42,-.12,u))}
   else if((H==='catch'||H==='give')&&c.ball&&(H==='catch'||side===(c.gs||-1))){t4.copy(f.p[i]);tg.copy(c.ball);tg.x+=ch*side*.05;tg.z-=sh*side*.05;want=1;const d=tg.distanceTo(t4);if(d>.52){tg.sub(t4).multiplyScalar(.52/d).add(t4)}}
   else if(H==='meet'&&c.pt){const mr=(LEN.UA+LEN.FA)*.96;t4.copy(f.p[i]);tg.set(side*.1,0,0).applyQuaternion(cq).add(c.pt);want=1;const d=tg.distanceTo(t4);if(d>mr)tg.sub(t4).multiplyScalar(mr/d).add(t4)}
   else if(H==='hug'){const mr=(LEN.UA+LEN.FA)*.96;loc(side*.1,c.at.y,c.at.z);if(tg.y<.12)tg.y=.12;t4.copy(f.p[i]);const d=tg.distanceTo(t4);if(d>mr)tg.sub(t4).multiplyScalar(mr/d).add(t4)}
   else if(H==='pocket')loc(side*.05,side===this.side?-.1:.1,.2);
   else if(hold){if(this.mv==='highstep'&&wHi>.4)loc(side*.3,.42+.04*air_,.22);else if(this.mv==='spin')loc(side*.1,-.02,.21);else loc(side*.25,-.07+air_*.012*run,.2)}
   else if(this.mv==='spin'&&carry)loc(this.side*.02,.03,.27); // both arms wrap the ball
   else if(this.mv==='guard'&&carry&&wGu>.3){const a_=this.time*15;loc(side*(.3+.1*Math.cos(a_)),-.36+.05*Math.sin(a_),.12+.2*Math.sin(a_))}
   else if(c.reach&&(c.reachSide||-1)===side){tg.copy(c.reach);want=1}
   else if(po.grip&&!go&&up>.8){ // hands that rest on something real: hips, knees, or tucked under the other arm
    if(po.grip==='fold')loc(-side*.1,side>0?-.03:.02,side>0?.2:.235);
    else{want=1;if(po.grip==='hip')tg.set(side*.185,.075,.045).applyQuaternion(pq).add(pel);else{const kn=f.p[side>0?11:14];tg.set(ch*side*.02+sh*.075,.09,-sh*side*.02+ch*.075).add(kn)}}}
   const I=this.ik,cur=I[side>0?'l':'r'],o=I[k];
   if(want){qa.copy(cq).invert();t4.copy(tg).sub(f.p[2]).applyQuaternion(qa);if(o<.02)cur.copy(f.p[i+2]).sub(f.p[2]).applyQuaternion(qa);cur.lerp(t4,1-Math.exp(-(H==='throw'?60:H==='catch'?28:H==='meet'?17:24)*dt))}
   I[k]=ease(o,want,want?(H==='throw'?50:18):11,dt);
   if(I[k]>.01){tg.copy(cur).applyQuaternion(cq).add(f.p[2]);if(H==='meet')t4.set(side*.45,-.9,-.2).applyQuaternion(cq);else t4.set(side*(H==='cock'||H==='throw'?.9:.75),H==='cock'&&side<0?-.1:-.55,-.45).applyQuaternion(cq);f.reach(i,tg,t4,LEN.UA,LEN.FA,-1,I[k])}
   f.q[i+2].copy(f.q[i+1])}

  // ---- legs
  const lz_=(o,s,a,b,d,w)=>{t4.set(x+this.lx*.3+ch*s*a*K+sh*d*K,(b*K)+hop,z+this.lz*.3-sh*s*a*K+ch*d*K);o.lerp(t4,w)};
  for(const o of this.feet){const s=o.s,i=s>0?10:13;f.p[i].copy(s>0?O.hipL:O.hipR).applyQuaternion(pq).add(pel);
   t1.copy(o.p).add(o.ez);t1.y+=hop;let pt=o.pitch;const lead=s===-this.side;
   if(wHu>.01){const w=wHu*ss(0,.22,mu)*(1-ss(.78,1,mu));if(lead)lz_(t1,s,.07,.42,.42,w);else lz_(t1,s,.24,.4,-.26,w);pt=lerp(pt,lead?-.35:1.2,w)}
   if(wLe>.01){lz_(t1,s,.1,lead?.42:.2,lead?.02:-.34,wLe*.9);pt=lerp(pt,1,wLe)}
   if(!cutting&&wJu>.01&&s===-mdS){const w=wJu*arc(cl(mu*1.25,0,1));t1.x+=ch*s*.13*w*K;t1.z-=sh*s*.13*w*K}
   if(this.kick>.01&&s<0&&!go){const k=this.kick;t1.y+=.34*K*k;t1.x-=sh*.3*K*k;t1.z-=ch*.3*K*k;pt+=1.1*k}
   if(E.lift&&ex>.01){const l=E.lift[s>0?0:1]*ex;t1.y+=l*K;if(ek==='cele1'){t1.x-=sh*l*.7*K;t1.z-=ch*l*.7*K;pt+=l*3}else{t1.x+=sh*l*.35*K;t1.z+=ch*l*.35*K;pt+=l*.9}}
   if(chop&&up>.6){const l=.055*up1(cw*s)*(c.pose==='gun'?.35:1);t1.y+=l;pt+=l*4}
   if(pr>.01){t2.set(s*.13,(-.74-(s>0?.05:-.02)+rk*(s>0?.2:.34))*K,-.03-(c.down?(s>0?.0:.16):.05)*(1-rk)+rk*(s>0?.2:.34)*K).applyQuaternion(pq).add(pel);t2.y=Math.max(.08*K,t2.y);t1.lerp(t2,ss(0,1,pr))}
   t3.set(sh+ch*s*.16,.12,ch-sh*s*.16);if(pr>.01){t4.set(s*.3,0,1).applyQuaternion(pq);t3.lerp(t4,pr)}f.reach(i,t1,t3,LEN.TH,LEN.SH,1,1);
   qy(o.yaw+s*.14,qa);qb.setFromAxisAngle(X,pt);qa.multiply(qb);if(cutting&&o.edge){qb.setFromAxisAngle(Z,o.edge);qa.multiply(qb)}if(pr>.01){qb.copy(f.q[i+1]);qc.setFromAxisAngle(X,.9);qb.multiply(qc);qa.slerp(qb,pr)}f.q[i+2].copy(qa)}
  this.cloth(dt)}
 // the two flags: little chains that hang from the belt and stream behind him
 cloth(dt){for(const F of this.flags){if(F.gone)continue;t1.set(F.s*.17,.03,-.015).applyQuaternion(this.f.q[0]).add(this.f.p[0]);chain(F,t1,this.vx,this.vz,this.f.p[0],this.time,dt)}}
}
const L=.1,HR=.19,ca=v(),cb=v();
function chain(F,top,vx,vz,hip,time,dt){const n=Math.max(1,Math.min(4,Math.round(dt/.009))),h=dt/n,sp=Math.hypot(vx,vz);
 if(!F.init||F.p[0].distanceTo(top)>.8){F.init=1;F.p.forEach((p,i)=>{p.copy(top);p.y-=i*L;F.o[i].copy(p)});return}
 ca.copy(F.p[0]);for(let s=1;s<=n;s++){cb.lerpVectors(ca,top,s/n);F.p[0].copy(cb);
  for(let i=1;i<6;i++){const p=F.p[i],o=F.o[i],w=Math.sin(time*21+i*1.3+F.s)*sp*.55;t3.subVectors(p,o).multiplyScalar(Math.exp(-3.4*h));o.copy(p);p.add(t3);p.y-=7.5*h*h;p.x+=(vz*w-vx*1.6)*h*h;p.z-=(vx*w+vz*1.6)*h*h}
  for(let r=0;r<3;r++)for(let i=1;i<6;i++){const p=F.p[i],b=F.p[i-1];t3.subVectors(p,b);const d=t3.length()||1e-4;t3.multiplyScalar((d-L)/d);if(i===1)p.sub(t3);else{t3.multiplyScalar(.5);p.sub(t3);b.add(t3)}if(p.y<.02)p.y=.02;
   if(hip){const rx=p.x-hip.x,rz=p.z-hip.z,rr=Math.hypot(rx,rz);if(rr<HR&&p.y>hip.y-.42*K&&p.y<hip.y+.1){p.x+=rx/(rr||1)*(HR-rr);p.z+=rz/(rr||1)*(HR-rr)}}}
  F.p[0].copy(cb)}}
Body.chain=chain;
window.Body=Body;
})();
