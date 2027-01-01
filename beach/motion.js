// How the players move. Every step is really taken: a foot lands, stays on that spot of grass while the body passes over
// it, then swings to where the next step has to land. Leaning, arm swing, reaching for the ball and diving are layered on top.
// Everything here is in the body's own metres (field yards / FIGURE.SCALE). These are grown men and women going hard: a long
// stride, a low plant on every cut, pumping arms, and lungs that need a minute afterwards.
(function(){
const {Vector3:V3,Quaternion:Q4}=THREE,{Figure,SCALE,O,LEN,X,Y,Z}=FIGURE,PI=Math.PI;
const lerp=(a,b,t)=>a+(b-a)*t,cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)},wrap=a=>{a=(a+PI)%(2*PI);return a<0?a+PI:a-PI};
const ease=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt));
// a damped spring: quick, with a touch of follow-through
const spr=(o,k,to,w,z,dt)=>{const n=Math.max(1,Math.ceil(dt*w/.5)),h=dt/n;let x=o[k],v=o['_'+k]||0;for(let i=0;i<n;i++){v+=(w*w*(to-x)-2*z*w*v)*h;x+=v*h}o[k]=x;o['_'+k]=v;return x};
const q=()=>new Q4(),v=(x,y,z)=>new V3(x,y,z);
const t1=v(),t2=v(),t3=v(),t4=v(),qa=q(),qb=q(),qc=q(),qd=q(),qy=(a,o)=>o.setFromAxisAngle(Y,a);
const HIP=.95,ANK=.1,LONG=(LEN.TH+LEN.SH)*(1-1/FIGURE.LEG),mix4=(a,b,w)=>a.map((n,i)=>n+(b[i]-n)*w);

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
 up:{py:.02,tx:-.03,hx:-.2,w:.17,st:.06,L:[.05,.2,.2,.3],R:[2.9,.1,0,.1]},               // one arm straight up (the left one with c.mir)
 arms:{py:.02,tx:-.05,hx:-.22,w:.17,st:.06,L:[2.7,.38,0,.16],R:[2.7,.38,0,.16]},        // both arms up in a V
 wide:{py:.03,tx:-.1,hx:-.3,w:.2,st:.05,L:[.25,1.42,0,.12],R:[.25,1.42,0,.12]},           // arms out, chin up
 toes:{py:.1,tx:1.5,hx:.1,w:.15,st:.02,L:[1.5,.06,0,.06],R:[1.5,.06,0,.06]},             // down to the toes
 lunge:{grip:'hip',py:.27,tx:.05,hx:0,w:.1,st:.4,L:[-.35,.62,-.5,1.75],R:[-.35,.62,-.5,1.75]}, // one long step (the other leg in front with c.mir)
 ref:{grip:'knee',py:.1,tx:.6,hx:-.45,w:.18,st:.05,L:[.72,.2,.2,.35],R:[.72,.2,.2,.35]},
 fold:{grip:'fold',py:.02,tx:.04,hx:.04,w:.14,st:.04,L:[.55,.12,1.05,1.75],R:[.45,.12,1.05,1.75]},
 td:{py:.01,tx:-.04,hx:-.12,w:.14,st:.02,L:[2.95,.12,0,.05],R:[2.95,.12,0,.05]},
 flagup:{py:.03,tx:-.02,hx:-.12,w:.16,st:.08,L:[.1,.3,.3,.7],R:[2.75,.2,0,.2]}};

class Body{
 constructor(){this.f=new Figure();this.reset(0,0,0)}
 reset(x,z,h){Object.assign(this,{x,z,h,vx:0,vz:0,ax:0,az:0,ph:Math.random(),py:.02,tx:0,ty:0,tz:0,hx:0,hy:0,lx:0,lz:0,hw:0,prone:0,w:.12,st:.03,tuck:0,seed:Math.random()*9,time:Math.random()*9,run:0,roll:0,air:0,side:1,thr:9,cw:0,sp:0,gas:0,turnA:0,lay:0,bu:0,ck:0,ctilt:0,chip:0,ctw:0,chead:0,carm:0,cb:0,cd:1,cutOn:0,cutId:0,lagZ:null,lagT:0});
  this.J={L:[0,.15,.2,.3],R:[0,.15,.2,.3]};this.ik={L:0,R:0,l:v(),r:v()};this.feet=[1,-1].map(s=>({s,p:v(x+Math.cos(h)*s*.12,ANK,z-Math.sin(h)*s*.12),from:v(),u:1,dur:.2,pitch:0,yaw:h,plant:1}));this.hq=q();this.fresh=1;
  this.flags=[1,-1].map(s=>({s,p:Array.from({length:6},()=>v()),o:Array.from({length:6},()=>v()),init:0}))}
 // where he is this frame (yards), which way he faces, and what he's doing
 // c: {pose, look:V3|null (metres), aim: chest direction|null, hands:'chest'|'cock'|'throw'|'catch'|'meet'|'hug'|'carry'|'give'|null, ball:V3, prone:0..1, reach:V3, dt}
 // c.jump lifts him off the ground, c.mir swaps the pose's arms. 'clap' is just that.
 // 'meet' puts both hands around c.pt, a point in the world. 'hug' puts them around c.at, a point measured from the chest.
 // A dive sets how far he has tipped over itself (c.pr) and can roll him off his stomach (c.roll).
 step(px,pz,face,c,dt){face=FEET.face(face,c);const cut=c.ft?FEET.body(c.ft):null;this.ck=ease(this.ck||0,cut?1:0,cut?26:9,dt); // cut: he's in the middle of a juke
  const f=this.f,x=px/SCALE,z=pz/SCALE+FEET.lag(this,pz/SCALE,c,dt);this.time+=dt;
  if(this.fresh||Math.hypot(x-this.x,z-this.z)>2.2){const s=this.seed;if(!this.fresh||1){this.reset(x,z,face);this.seed=s}this.fresh=0}
  if(dt>1e-5){const vx=(x-this.x)/dt,vz=(z-this.z)/dt,ovx=this.vx,ovz=this.vz;this.vx=ease(ovx,cl(vx,-12,12),24,dt);this.vz=ease(ovz,cl(vz,-12,12),24,dt);this.ax=ease(this.ax,(this.vx-ovx)/dt,14,dt);this.az=ease(this.az,(this.vz-ovz)/dt,14,dt)}
  this.x=x;this.z=z;const sp=this.sp=Math.hypot(this.vx,this.vz),run=this.run=ss(1.1,4.6,sp),mv=ss(.25,1,sp);
  const po=P[c.pose]||P.stand,pr=this.prone=c.pr!=null?c.pr:ease(this.prone,c.prone||0,c.prone?17:this.lay?5.5:9,dt),up=1-pr;
  if(c.pr!=null)this.lay=1;else if(pr<.04)this.lay=0;const rl=this.turnA=ease(this.turnA,(c.roll||0)*(c.prone?1:0),c.roll?7:5,dt),rk=Math.min(1,Math.abs(rl)/1.6)*pr;
  this.gas=cl(this.gas+(sp>3?.13*(sp/6):-.055)*dt,0,1);
  // turn: quick on his feet, slower when planted
  const dh=wrap(face-this.h),oh=this.h;this.h=wrap(this.h+dh*(1-Math.exp(-(c.turn||13)*dt)));this.hw=ease(this.hw,dt>0?wrap(this.h-oh)/dt:0,12,dt);
  const h=this.h,sh=Math.sin(h),ch=Math.cos(h),fwd=(this.vx*sh+this.vz*ch)/(sp||1),lat=(this.vx*ch-this.vz*sh)/(sp||1);
  // lean into speed and into every change of it. In a cut the steps decide
  const off=this.off=ease(this.off||0,ss(.75,.2,fwd)*(1-this.ck)*mv,10,dt),bu=this.bu=ease(this.bu||0,c.burst?1:0,c.burst?16:5,dt);
  let LX=this.ax*.034+this.vx*.055*(1-.75*off),LZ=this.az*.034+this.vz*.055*(1-.75*off);LX+=sh*bu*.1;LZ+=ch*bu*.1;LZ=LZ*(1-.9*this.ck)+(cut?cut.lean:0);LX*=1-.35*this.ck;const back=LX*sh+LZ*ch;if(back<-.26&&!cut){const k=(back+.26)*.72;LX-=sh*k;LZ-=ch*k} // braking, the legs go out in front; the back stays fairly straight
  const lm=Math.hypot(LX,LZ),mx=.72;if(lm>mx){LX*=mx/lm;LZ*=mx/lm}LX*=up;LZ*=up;spr(this,'lx',LX,15,.8,dt);spr(this,'lz',LZ,cut?34:15,.85,dt);

  // ---- feet
  const{freq,duty}=FEET.pace(sp,1+bu*.1,this.ck,off*run),Tst=duty/freq,go=sp>.42&&up>.5,wid=po.w*(1+Math.abs(lat)*.35*mv);
  if(go){if(!this.going){this.going=1;const b=this.feet.map(o=>(o.p.x-x)*this.vx+(o.p.z-z)*this.vz);this.ph=b[0]<b[1]?duty*.92:(.5+duty*.92)%1}}else this.going=0;
  // ---- hips: how high, and how they turn and tip with the stride. The legs hang from here
  const ph=(this.ph+(go?freq*dt:0))%1,a=2*PI*ph,mid=a-PI*duty,cyc=mv*(go?1:0),ck=this.ck,hipT=-Math.cos(a+.5)*(.08+run*.17)*cyc*(1-.8*ck),bn=c.pose==='dready'&&!go?Math.sin(this.time*8+this.seed)*.012:0;
  spr(this,'py',lerp(po.py,.045+run*.022+bu*.035+off*.07,mv)+(c.low||0)+(cut?cut.low:0)+Math.min(.15,Math.hypot(this.ax,this.az)*.007)*(1-.9*ck),cut?34:17,.85,dt);
  const bob=-Math.cos(2*mid)*lerp(.012,.034,run)*cyc*(1-ck),y0=HIP+LONG*(1-ss(.1,.34,this.py))-this.py+bob+bn+(cut?cut.air:0)+(c.jump||0);
  for(const k of['tilt','hip','tw','head','arm'])spr(this,'c'+k,cut?cut[k]:0,cut?38:16,.8,dt);spr(this,'cb',cut?cut.bend:0,cut?30:16,.8,dt);
  const leanA=Math.hypot(this.lx,this.lz);t1.set(this.lz,0,-this.lx);qa.identity();if(leanA>1e-4)qa.setFromAxisAngle(t1.divideScalar(leanA),leanA*.8);
  let ay=c.aim!=null?cl(wrap(c.aim-h),-1.75,1.5):0;spr(this,'ty',ay+(c.twist||0),c.hands==='throw'?34:17,.62,dt);
  const pel=f.p[0],pq=f.q[0],arc=c.air||0;qy(h+(ay?cl(this.ty,-1,1)*.45:0)*(1-run*.5)-this.chip*sh,qb);qc.setFromAxisAngle(X,pr*1.42);pq.copy(qa).multiply(qb).multiply(qc);qy(hipT+rl*pr,qd);pq.multiply(qd);qd.setFromAxisAngle(Z,Math.cos(mid)*.085*cyc*(1-ck));pq.multiply(qd);
  pel.set(x+this.lx*.42*up,lerp(y0,.17+arc+rk*.035,pr),z+this.lz*.42*up);
  // ---- feet
  if(cut)this.cd=c.ft.d;const cutting=go&&FEET.move(this,c.ft,{H:t4.set(0,O.hipL.y,0).applyQuaternion(pq).add(pel),h,K:1,ank:ANK,freq,duty,run,sp,dt,knee:bu*.12,step:(o,hard)=>{if(Body.onStep&&up>.6)Body.onStep(this,o.p.x*SCALE,o.p.z*SCALE,c.ft?Math.max(sp,3):sp,hard)},push:(o,d)=>{if(Body.onPush)Body.onPush(this,o.p.x*SCALE,o.p.z*SCALE,d)}});
  if(!go)this.feet.forEach((o,i)=>{const s=o.s,hx=x-this.lx*.2+ch*s*wid,hz=z-this.lz*.2-sh*s*wid;
   { // standing: take a small step whenever the feet end up in the wrong place
    const st=po.st*((s>0)===!c.mir?1:-1),gx=hx+sh*st,gz=hz+ch*st,other=this.feet[1-i];
    if(o.plant||o.u===undefined){const d=Math.hypot(o.p.x-gx,o.p.z-gz);if((d>.11||Math.abs(wrap(h-o.yaw))>.5)&&(other.plant||other.u>.6)){o.plant=0;o.u=0;o.dur=d>.4?.16:.2;o.from.copy(o.p);o.fp=o.pitch}else{o.p.y=ease(o.p.y,ANK,20,dt);o.pitch=ease(o.pitch,0,16,dt)}}
    else{if(!(o.u<1))o.u=0;if(o.u===0&&o.from.distanceTo(o.p)>.3){o.from.copy(o.p);o.fp=o.pitch}o.u=Math.min(1,o.u+dt/(o.dur||.2));const e=ss(0,1,o.u);o.p.x=lerp(o.from.x,gx,e);o.p.z=lerp(o.from.z,gz,e);o.p.y=lerp(o.from.y,ANK,e)+Math.sin(PI*o.u)*.07;o.pitch=lerp(o.fp||0,0,e);o.yaw=h;if(o.u>=1){o.plant=1;o.p.y=ANK}}}});
  if(go)this.feet.forEach(o=>o.u=0);else this.feet.forEach(o=>{o.gx=undefined;o.edge=0;o.air=o.plant?0:1;o.u0=-1});

  // ---- body
  const br=Math.sin((this.bt=(this.bt||0)+dt*(2+this.gas*5.2))+this.seed)*(1+this.gas*3.4);
  spr(this,'tx',lerp(po.tx,lerp(.06+run*.2*Math.max(0,fwd)+bu*.16,Math.max(.34,po.tx*.9),off),mv*(c.keep?.25:1))+(c.bend||0)+this.cb,16,.62,dt);
  // spine and chest counter-rotate against the hips
  const yR=(ay?this.ty*.62:this.ty)-hipT*2.2-(this.ctw-this.chip)*sh,ti=this.ctilt*sh;qc.setFromAxisAngle(X,this.tx*.45*up-pr*.12+rk*.3);qy(yR*.45,qb);qc.premultiply(qb);qb.setFromAxisAngle(Z,ti*.5);qc.premultiply(qb);f.child(1,0,O.spine,qd.copy(pq).multiply(qc));
  qc.setFromAxisAngle(X,this.tx*.55*up-pr*.18+rk*.36+br*.014);qy(yR*.55,qb);qc.premultiply(qb);qd.copy(f.q[1]).multiply(qc);qc.setFromAxisAngle(Z,-Math.cos(mid)*.07*cyc*(1-ck)+ti*.5);qd.multiply(qc);f.child(2,1,O.chest,qd);
  // head: looks where the play is, as far as a neck turns
  const cq=f.q[2];t1.copy(O.head).applyQuaternion(cq).add(f.p[2]);let hy=0,hx=lerp(po.hx,-.1-run*.12,mv)-pr*.75+rk*.9;
  if(c.look){t2.copy(c.look).sub(t1);qa.copy(cq).invert();t2.applyQuaternion(qa);if(t2.lengthSq()>.04){hy=cl(Math.atan2(t2.x,t2.z),-1.25,1.25);hx=lerp(hx,cl(-Math.atan2(t2.y,Math.hypot(t2.x,t2.z)),-.8,.7),.6)}}
  hy-=this.chead*sh*.8+(ay?0:-yR*.5*cyc);spr(this,'hy',hy,cut?26:13,.8,dt);spr(this,'hx',hx,13,.8,dt);qa.setFromAxisAngle(X,this.hx);qy(this.hy,qb);qb.multiply(qa);f.child(3,2,O.head,qd.copy(cq).multiply(qb));

  // ---- arms
  const amp=cyc*(.34+run*.66+bu*.15),sw=Math.cos(a+.38*PI+.25);this.thr+=dt;const carry=c.hands==='carry';
  for(const side of[1,-1]){const k=side>0?'L':'R',i=side>0?4:7,J=this.J[k],b=po[c.mir?side>0?'R':'L':k],m=cyc*(c.keep?.3:1)*(1-.55*off),swing=-side*sw*amp*(1-.5*off),hold=carry&&side===this.side;
   // elbows at a right angle: the hand comes up to the chin in front and goes back past the hip
   let g=[lerp(b[0],.1-run*.1,m)+swing,lerp(b[1],.16+run*.05,m),lerp(b[2],.4+Math.max(0,swing)*.3,m),lerp(b[3],.55+run*.95+swing*.42,m)];
   const ka=Math.min(1,Math.abs(this.carm));if(ka>.01){const load=this.carm*this.cd>0,lead=side*sh*this.cd<0;g=mix4(g,load?[-.25,lead?.75:1.0,.1,.95]:lead?[.7,1.15,.1,.7]:[-.6,1.25,.1,.6],ka)} // thrown out for balance as he sits, then across with the push
   if(pr>.01){const d=c.down?[2.35+side*.25,.55,0,.5]:[2.85,.16,0,.12];g=g.map((n,j)=>lerp(n,d[j],pr))}
   const r=c.snappy?26:lerp(15,34,m);for(let j=0;j<4;j++)J[j]=ease(J[j],g[j],r,dt);
   qa.setFromAxisAngle(X,-J[0]);qb.setFromAxisAngle(Z,side*J[1]);qa.multiply(qb);qy(-side*J[2],qb);qa.multiply(qb);
   const O2=side>0?O.shL:O.shR;f.p[i].copy(O2).applyQuaternion(cq).add(f.p[2]);f.q[i].copy(cq).multiply(qa);qb.setFromAxisAngle(X,-J[3]);f.q[i+1].copy(f.q[i]).multiply(qb);f.chain(i,LEN.UA,LEN.FA);
   // reaching for something: solve the arm backward from the hand
   let want=0;const tg=t3;const loc=(X_,Y_,Z_)=>{tg.set(X_,Y_,Z_).applyQuaternion(cq).add(f.p[2]);want=1};
   const H=c.hands;
   if(H==='chest')loc(side*.075,.02+br*.004,.27);
   else if(H==='cock'){if(side<0)loc(-.33,.34,-.1);else loc(.12,.2,.4)}
   else if(H==='throw'){const u=cl(c.t/.34,0,1);if(side<0){const w=u<.35?u/.35:1,e=u<.35?0:(u-.35)/.65;loc(lerp(lerp(-.33,-.12,w),.16,e),lerp(lerp(.34,.44,Math.sin(w*PI/2)),-.18,e),lerp(lerp(-.1,.46,w),.3,e))}else loc(lerp(.12,.24,u),lerp(.2,-.1,u),lerp(.4,.05,u))}
   else if((H==='catch'||H==='give')&&c.ball&&(H==='catch'||side===(c.gs||-1))){t4.copy(f.p[i]);tg.copy(c.ball);tg.x+=ch*side*.05;tg.z-=sh*side*.05;want=1;const d=tg.distanceTo(t4);if(d>.52){tg.sub(t4).multiplyScalar(.52/d).add(t4)}}
   else if(H==='meet'&&c.pt){t4.copy(f.p[i]);tg.set(side*.085,0,0).applyQuaternion(cq).add(c.pt);want=1;const d=tg.distanceTo(t4);if(d>.53)tg.sub(t4).multiplyScalar(.53/d).add(t4)}
   else if(H==='hug'){loc(side*.085,c.at.y,c.at.z);if(tg.y<.09)tg.y=.09;t4.copy(f.p[i]);const d=tg.distanceTo(t4);if(d>.53)tg.sub(t4).multiplyScalar(.53/d).add(t4)}
   else if(H==='clap')loc(side*(.03+.12*Math.abs(Math.sin(this.time*6.5+this.seed))),.06,.34);
   else if(H==='pocket')loc(side*.05,side===this.side?-.1:.1,.2);
   else if(hold)loc(side*(.2-.03*ck),-.05-.015*Math.sin(2*a)*cyc,.235+swing*.1);
   else if(c.reach&&(c.reachSide||-1)===side){tg.copy(c.reach);want=1}
   else if(po.grip&&!go&&up>.8){ // hands that rest on something real: hips, knees, or tucked under the other arm
    if(po.grip==='fold')loc(-side*.1,side>0?-.03:.02,side>0?.2:.235);
    else{want=1;if(po.grip==='hip')tg.set(side*.185,.075,.045).applyQuaternion(pq).add(pel);else{const kn=f.p[side>0?11:14];tg.set(ch*side*.02+sh*.075,.09,-sh*side*.02+ch*.075).add(kn)}}}
   const I=this.ik,cur=I[side>0?'l':'r'],o=I[k];
   if(want){qa.copy(cq).invert();t4.copy(tg).sub(f.p[2]).applyQuaternion(qa);if(o<.02)cur.copy(f.p[i+2]).sub(f.p[2]).applyQuaternion(qa);cur.lerp(t4,1-Math.exp(-(H==='throw'?60:H==='catch'?26:H==='meet'?15:20)*dt))}
   I[k]=ease(o,want,want?(H==='throw'?50:18):11,dt);
   if(I[k]>.01){tg.copy(cur).applyQuaternion(cq).add(f.p[2]);if(H==='meet')t4.set(side*.45,-.9,-.2).applyQuaternion(cq);else t4.set(side*(H==='cock'||H==='throw'?.9:.75),H==='cock'&&side<0?-.1:-.55,-.45).applyQuaternion(cq);f.reach(i,tg,t4,LEN.UA,LEN.FA,-1,I[k])}
   f.q[i+2].copy(f.q[i+1])}

  // ---- legs
  for(const o of this.feet){const s=o.s,i=s>0?10:13;f.p[i].copy(s>0?O.hipL:O.hipR).applyQuaternion(pq).add(pel);
   t1.copy(o.p);if(c.jump)t1.y+=c.jump*.86;if(pr>.01){t2.set(s*.13,-.74*FIGURE.LEG-(s>0?.05:-.02)+rk*(s>0?.2:.34),-.03-(c.down?(s>0?.0:.16):.05)*(1-rk)+rk*(s>0?.2:.34)).applyQuaternion(pq).add(pel);t2.y=Math.max(.08,t2.y);t1.lerp(t2,ss(0,1,pr))}
   FEET.pole(f.p[i],t1,h,s,t3);if(pr>.01){t4.set(s*.3,0,1).applyQuaternion(pq);t3.lerp(t4,pr)}f.reach(i,t1,t3,LEN.TH,LEN.SH,1,1);
   qy(o.yaw+s*.12,qa);qb.setFromAxisAngle(X,o.pitch+Math.min(.7,(c.jump||0)*3));qa.multiply(qb);if(go&&o.edge){qb.setFromAxisAngle(Z,o.edge);qa.multiply(qb)}if(pr>.01){qb.copy(f.q[i+1]);qc.setFromAxisAngle(X,.9);qb.multiply(qc);qa.slerp(qb,pr)}f.q[i+2].copy(qa);
   // toes stay flat on the ground while the heel comes up
   const ti=s>0?16:17;o.toe=ease(o.toe||0,o.plant&&pr<.3?cl(o.pitch,0,1):o.pitch>.3?.22:-.1,o.plant?60:16,dt);qb.setFromAxisAngle(X,-o.toe);f.child(ti,i+2,O.toe,qa.multiply(qb))}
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
