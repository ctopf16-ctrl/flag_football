// The footwork of a juke, for League Night, Flag Bowl '94, City Club and Beach Bowl. The rules only slide the runner sideways. Here every
// step of the cut is really taken: a foot swings to its spot and sticks. The outside one lands wide and shoves: that leg straightens
// out sideways while hips and shoulders lean away from it. Each version cuts its own way, and the next cut can start before one ends.
// A step: [which foot, leaves the ground at, lands at, how far to the side he's going, how far ahead, how high]. 'o' is the outside
// foot, the one he pushes off with, 'i' the inside one. Seconds and the body's own metres.
(function(){
const cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)},wrap=a=>{a=(a+Math.PI)%(2*Math.PI);return a<0?a+Math.PI:a-Math.PI},bump=(a,m,b,x)=>ss(a,m,x)*(1-ss(m,b,x));
const S={
 // League Night: stab the outside foot in the ground, drive off it, then two hard steps the other way
 jab:{dur:.4,low:.19,lean:.5,at:.12,tw:.34,steps:[['o',0,.06,-.42,.14,.05],['i',.075,.185,.4,.2,.12],['o',.195,.3,.1,.5,.17],['i',.285,.4,.12,.55,.2]]},
 // Flag Bowl '94: two tiny steps to set his feet, then he fires off the outside one
 chop:{dur:.38,low:.15,lean:.46,at:.13,tw:.28,steps:[['i',0,.04,.14,.05,.08],['o',.02,.07,-.4,.12,.08],['i',.095,.18,.4,.18,.15],['o',.19,.27,.06,.36,.17],['i',.255,.33,.2,.4,.17],['o',.32,.38,-.02,.4,.15]]},
 // City Club: a crossover. He drives off the outside foot, then it swings across in front of the other one, which unwinds behind it
 cross:{dur:.42,low:.23,lean:.52,at:.11,tw:.36,steps:[['o',0,.06,-.36,.12,.05],['i',.07,.16,.3,.1,.1],['o',.165,.285,.36,.42,.14],['i',.29,.42,.14,.55,.18]]},
 // Beach Bowl: a little hop to land on both feet at once, wide in the sand, then a long shove off the outside one
 hop:{dur:.42,low:.2,lean:.48,at:.15,tw:.22,air:.07,steps:[['o',0,.085,-.42,.12,.13],['i',.012,.085,.26,.12,.13],['i',.115,.215,.44,.22,.13],['o',.225,.325,.08,.48,.18],['i',.31,.42,.12,.55,.2]]},
 // stutter steps, for the two that have none of their own
 patter:{dur:.27,low:.1,at:.13,tw:0,steps:[['o',0,.045,-.2,.16,.09],['i',.045,.09,.2,.16,.09],['o',.09,.135,-.2,.16,.09],['i',.135,.18,.2,.16,.09],['o',.18,.225,-.2,.2,.1],['i',.215,.27,.12,.36,.12]]}};
window.FEET={S,
 start(A,n,d){A.ft={n,t:0,d:d<0?-1:1,id:FEET.id=(FEET.id||0)+1}},
 // hands the cut he is in to his body, and counts it down
 tick(A,c,dt){const m=A.ft;if(!m)return;m.t+=dt;if(m.t>=S[m.n].dur){A.ft=null;return}c.ft=m},
 // he keeps his hips downfield through a cut, instead of turning side on
 face:(h,c)=>{if(!c.ft)return h;const r=wrap(h-Math.PI/2);return Math.abs(r)<1.5?Math.PI/2+r*.35:h},
 // how low he sits, how far his shoulders turn (+ is the way he's going), how far he leans that way and how high both feet are off the ground
 body(m){const s=S[m.n],u=m.t;return{low:s.low*bump(-.03,s.at,s.dur+.04,u),lean:m.d*(s.lean||0)*bump(.02,s.at+.03,s.dur,u),tw:s.tw*(.75*ss(s.at*.9,s.at*1.8,u)*(1-ss(s.dur*.8,s.dur,u))-bump(-.03,s.at*.55,s.at*1.5,u)),air:(s.air||0)*bump(0,.05,.1,u)}},
 // places both feet of body b. True while it does
 // the steps are over in the middle of a stride, and the run wants its swinging foot somewhere else. It glides there from where the cut left it
 out(b,cutting,dt){for(const o of b.feet){const e=o.ez||(o.ez=o.p.clone().set(0,0,0)),l=o.lp||(o.lp=o.p.clone());
   if(cutting||o.plant)e.set(0,0,0);else if(b.wasCut)e.set(l.x+b.vx*dt-o.p.x,l.y-o.p.y,l.z+b.vz*dt-o.p.z);else e.multiplyScalar(Math.exp(-14*dt));l.copy(o.p)}b.wasCut=cutting},
 run(b,m,x,z,h,ank,K){const s=S[m.n],u=m.t,sh=Math.sin(h),ch=Math.cos(h),out=sh*m.d>=0?0:1; // feet[0] is his left
  if(b.ftId!==m.id){b.ftId=m.id;b.ftN=0;b.ftPh=b.ph;b.ftGo=((s.steps[s.steps.length-1][0]==='o'?out:1-out)*.5-b.ph+2)%1;if(b.ftGo<.3)b.ftGo+=1;b.feet.forEach(o=>{o.ftK=-1;o.ftA=0;o.ftUp=o.plant?0:1;o.from.copy(o.p);o.fp=o.pitch})}
  b.ph=(b.ftPh+b.ftGo*u/s.dur)%1;const go=b.ftId2===m.id,mx=go?x-b.ftX:0,mz=go?z-b.ftZ:0;b.ftId2=m.id;b.ftX=x;b.ftZ=z; // his hips are still where the last frame left them
  const LG=(FIGURE.LEN.TH+FIGURE.LEN.SH)*.985;
  b.feet.forEach((o,i)=>{const r=i===out?'o':'i',hip=b.f.p[i?13:10];o.edge=0;let k=-1,next=9;s.steps.forEach((q,j)=>{if(q[0]!==r)return;if(u>=q[1])k=j;else if(next===9)next=q[1]});const q=s.steps[k];
   if(q&&u<q[2]){if(o.ftK!==k){o.ftK=k;o.ftA=0;o.plant=0;o.ftUp=0;o.from.copy(o.p);o.fp=o.pitch}
    const e=ss(q[1],q[2],u),left=q[2]-u,tx=x+b.vx*left+q[4]*K,tz=z+b.vz*left+m.d*q[3]*K;
    o.p.set(o.from.x+(tx-o.from.x)*e,o.from.y+(ank-o.from.y)*e+Math.sin(Math.PI*cl((u-q[1])/(q[2]-q[1]),0,1))*q[5]*K,o.from.z+(tz-o.from.z)*e);
    o.pitch=o.fp*(1-e)+.25*Math.sin(Math.PI*e);o.yaw=h-m.d*sh*(q[3]*q[2]>0?.35:.15)*e;return}
   if(o.ftUp&&!q){const e=ss(0,.05,u);o.p.y=o.from.y+(ank-o.from.y)*e;o.p.x=o.from.x+b.vx*.05*e;o.p.z=o.from.z+b.vz*.05*e;o.pitch=o.fp*(1-e);if(e>=1){o.ftUp=0;o.plant=1}return} // caught in mid stride: put it down first
   if(!o.plant&&!o.ftA){o.plant=1;o.p.y=ank;if(window.Body&&Body.onStep)Body.onStep(b,o.p.x*FIGURE.SCALE,o.p.z*FIGURE.SCALE,Math.max(b.sp||0,3),q&&Math.abs(q[3])>.3?24:12)}
   // on the ground: he rolls up on the ball of the foot as it leaves, and a foot that's pushing sideways goes up on its inside edge.
   // When the leg is as long as it gets, the push is over and the foot comes off the grass (ftA)
   const off=ss(next-.09,next,u),side=cl(-(o.p.z-hip.z)*m.d/(.5*K),0,1);o.pitch=off*.5*(1-.6*side);o.edge=off*.5*side*m.d*sh;o.p.y=ank+Math.sin(o.pitch)*.115*K+Math.abs(Math.sin(o.edge))*.05*K+(o.ftA?.2*ss(0,.1,u-o.ftA)*K:0);
   const dx=hip.x+mx-o.p.x,dz=hip.z+mz-o.p.z,d=Math.hypot(dx,dz),dy=hip.y-o.p.y,lim=Math.sqrt(Math.max(.04,LG*LG-dy*dy));if(d>lim){if(next<9&&!o.ftA){o.ftA=u;o.plant=0}o.p.x+=dx/d*(d-lim);o.p.z+=dz/d*(d-lim)}});
  return true}};
})();
