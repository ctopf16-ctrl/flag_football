// The footwork of a juke, for League Night, Flag Bowl '94, City Club and Low Tide. The rules only slide the runner sideways. Here every
// step of the cut is really taken: a foot swings to its spot, sticks, and the body passes over it, while hips and shoulders stay
// upright over the feet. Each version cuts its own way, and each cut is over in a third of a second, so the next can follow at once.
// A step: [which foot, leaves the ground at, lands at, how far to the side he's going, how far ahead, how high]. 'o' is the outside
// foot, the one he pushes off with, 'i' the inside one. Seconds and the body's own metres.
(function(){
const cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)},wrap=a=>{a=(a+Math.PI)%(2*Math.PI);return a<0?a+Math.PI:a-Math.PI},bump=(a,m,b,x)=>ss(a,m,x)*(1-ss(m,b,x));
const S={
 // League Night: stab the outside foot in the ground, stand still over it for a blink, then two hard steps the other way
 jab:{dur:.32,low:.17,at:.1,tw:.42,steps:[['o',0,.06,-.46,.18,.05],['i',.065,.145,.34,.24,.13],['o',.135,.235,.02,.5,.16],['i',.22,.32,.12,.55,.2]]},
 // Flag Bowl '94: a blur of six tiny steps
 chop:{dur:.33,low:.12,at:.13,tw:.3,steps:[['i',0,.045,.12,.05,.1],['o',.04,.09,-.36,.1,.1],['i',.095,.145,.1,.16,.13],['o',.15,.195,-.16,.14,.13],['i',.2,.255,.36,.24,.15],['o',.26,.33,.08,.46,.2]]},
 // City Club: a crossover. The outside foot jabs, then swings across in front of the other one, which unwinds behind it
 cross:{dur:.34,low:.13,at:.15,tw:.6,steps:[['o',0,.07,-.42,.14,.05],['o',.09,.185,.4,.4,.13],['i',.16,.27,.26,.5,.16],['o',.25,.34,-.02,.5,.18]]},
 // Low Tide: a little hop to land on both feet at once, wide in the sand, then out of it with a long step
 hop:{dur:.36,low:.18,at:.14,tw:.25,air:.07,steps:[['o',0,.1,-.38,.14,.13],['i',.012,.1,.34,.14,.13],['o',.135,.235,.04,.36,.14],['i',.215,.29,.34,.42,.14],['o',.275,.36,.02,.55,.2]]},
 // stutter steps, for the two that have none of their own
 patter:{dur:.27,low:.1,at:.13,tw:0,steps:[['o',0,.045,-.2,.16,.09],['i',.045,.09,.2,.16,.09],['o',.09,.135,-.2,.16,.09],['i',.135,.18,.2,.16,.09],['o',.18,.225,-.2,.2,.1],['i',.215,.27,.12,.36,.12]]}};
window.FEET={S,
 start(A,n,d){A.ft={n,t:0,d:d<0?-1:1,id:FEET.id=(FEET.id||0)+1}},
 // hands the cut he is in to his body, and counts it down
 tick(A,c,dt){const m=A.ft;if(!m)return;m.t+=dt;if(m.t>=S[m.n].dur){A.ft=null;return}c.ft=m},
 // he keeps his hips downfield through a cut, instead of turning side on
 face:(h,c)=>{if(!c.ft)return h;const r=wrap(h-Math.PI/2);return Math.abs(r)<1.5?Math.PI/2+r*.35:h},
 // how low he sits, how far his shoulders turn (+ is the way he's going) and how high both feet are off the ground
 body(m){const s=S[m.n],u=m.t;return{low:s.low*bump(-.03,s.at,s.dur+.06,u),tw:s.tw*(.75*ss(s.at*.9,s.at*1.8,u)*(1-ss(s.dur*.8,s.dur,u))-bump(-.03,s.at*.55,s.at*1.5,u)),air:(s.air||0)*bump(0,.05,.1,u)}},
 // places both feet of body b. True while it does
 run(b,m,x,z,h,ank,K){const s=S[m.n],u=m.t,sh=Math.sin(h),ch=Math.cos(h),out=sh*m.d>=0?0:1; // feet[0] is his left
  if(b.ftId!==m.id){b.ftId=m.id;b.ftN=0;b.ftPh=b.ph;b.ftGo=((s.steps[s.steps.length-1][0]==='o'?out:1-out)*.5-b.ph+2)%1;if(b.ftGo<.3)b.ftGo+=1;b.feet.forEach(o=>{o.ftK=-1;o.ftUp=o.plant?0:1;o.from.copy(o.p);o.fp=o.pitch})}
  b.ph=(b.ftPh+b.ftGo*u/s.dur)%1;
  b.feet.forEach((o,i)=>{const r=i===out?'o':'i';let k=-1,next=9;s.steps.forEach((q,j)=>{if(q[0]!==r)return;if(u>=q[1])k=j;else if(next===9)next=q[1]});const q=s.steps[k];
   if(q&&u<q[2]){if(o.ftK!==k){o.ftK=k;o.plant=0;o.ftUp=0;o.from.copy(o.p);o.fp=o.pitch}
    const e=ss(q[1],q[2],u),left=q[2]-u,tx=x+b.vx*left+q[4]*K,tz=z+b.vz*left+m.d*q[3]*K;
    o.p.set(o.from.x+(tx-o.from.x)*e,o.from.y+(ank-o.from.y)*e+Math.sin(Math.PI*cl((u-q[1])/(q[2]-q[1]),0,1))*q[5]*K,o.from.z+(tz-o.from.z)*e);
    o.pitch=o.fp*(1-e)+.25*Math.sin(Math.PI*e);o.yaw=h-m.d*sh*(q[3]*q[2]>0?.35:.15)*e;return}
   if(o.ftUp&&!q){const e=ss(0,.05,u);o.p.y=o.from.y+(ank-o.from.y)*e;o.p.x=o.from.x+b.vx*.05*e;o.p.z=o.from.z+b.vz*.05*e;o.pitch=o.fp*(1-e);if(e>=1){o.ftUp=0;o.plant=1}return} // caught in mid stride: put it down first
   if(!o.plant){o.plant=1;o.p.y=ank;if(window.Body&&Body.onStep)Body.onStep(b,o.p.x*FIGURE.SCALE,o.p.z*FIGURE.SCALE,Math.max(b.sp||0,3),q&&Math.abs(q[3])>.3?24:12)}
   const off=ss(next-.09,next,u);o.pitch=off*.5;o.p.y=ank+Math.sin(o.pitch)*.115*K;const dx=x-o.p.x,dz=z-o.p.z,d=Math.hypot(dx,dz),lim=.92*K;if(d>lim){o.p.x+=dx/d*(d-lim);o.p.z+=dz/d*(d-lim)}});
  return true}};
})();
