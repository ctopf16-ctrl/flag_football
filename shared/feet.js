// How people run and cut, for League Night, Flag Bowl '94, City Club and Beach Bowl. Each version's motion.js owns the body; this
// file owns the legs, and the timing of everything that has to agree with them.
//
// Running: a foot lands, stays on that spot while the hips pass over it, rolls up onto its toes and leaves. In the air it follows the
// angles in RUN below. The path starts where the foot really was and ends where it really has to land.
//
// Juking: the rules only slide the runner sideways. Here he sits down and shows the defender the wrong shoulder while the outside foot
// stabs the ground wide, drives off it until that leg is long, flies across, and catches himself on the inside foot, leaning back
// against his own speed. From there it's simply the next stride. Each version cuts its own way, and the next cut can start before one ends.
// Seconds, radians and the body's own metres.
(function(){
const PI=Math.PI,cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)},lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>{a=(a+PI)%(2*PI);return a<0?a+PI:a-PI};
// a smooth curve through [when, value] points, flat before the first and after the last
const curve=(...p)=>{const n=p.length,m=p.map((q,i)=>{if(!i||i===n-1)return 0;const a=p[i-1],b=p[i+1],l=(q[1]-a[1])/(q[0]-a[0]),r=(b[1]-q[1])/(b[0]-q[0]);return l*r<=0?0:2*l*r/(l+r)});
 return x=>{if(x<=p[0][0])return p[0][1];if(x>=p[n-1][0])return p[n-1][1];let i=1;while(x>p[i][0])i++;const a=p[i-1],b=p[i],h=b[0]-a[0],t=(x-a[0])/h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a[1]+(t3-2*t2+t)*h*m[i-1]+(3*t2-2*t3)*b[1]+(t3-t2)*h*m[i]}};
const D=PI/180,deg=(...p)=>curve(...p.map(q=>[q[0],q[1]*D]));
// one leg in the air, from toe-off (0) to landing (1). thigh: ahead of straight down. knee: how far it's bent. foot: toes down is +
// Flat out, the leg that pushed is kicked out long and high behind him, folds up as it comes through, and the knee is punched up to his waist
const RUN={thigh:deg([0,-42],[.14,-68],[.28,-60],[.45,2],[.61,60],[.76,90],[.87,74],[.95,46],[1,31]),knee:deg([0,16],[.14,36],[.28,82],[.44,118],[.6,110],[.76,84],[.88,50],[.96,28],[1,22]),foot:deg([0,58],[.14,84],[.32,76],[.5,46],[.7,12],[.86,-12],[.95,-9],[1,0])},
 JOG={thigh:deg([0,-18],[.12,-13],[.35,10],[.6,27],[.78,28],[1,19]),knee:deg([0,30],[.16,52],[.36,66],[.6,46],[.8,20],[1,12]),foot:deg([0,40],[.2,48],[.45,22],[.7,-6],[.9,-12],[1,0])};
// how each version runs. freq: steps a second with each leg, from a walk to flat out (at the speed given third).
// reach: how much ground passes under a foot while it's down, the same way
const G={run:{freq:[1.1,2.4,6.2],reach:[.34,.9,5]}, // Beach Bowl and League Night
 glide:{freq:[.95,2.05,5.6],reach:[.36,.93,4.6]}, // City Club: slower and longer
 scamper:{freq:[1.2,2.5,6.2],reach:[.3,.66,5]}}; // Flag Bowl '94: quick feet, a lot of air
// ---- the cuts. steps: [which foot, leaves the ground at, lands at, how far to the side he's going, how far ahead, how high].
// 'o' is the outside foot, the one he pushes off with, 'i' the inside one. After the last step lands he's running again.
// The rest is the body, all of it towards the side he's going: lean (whole body), tilt (ribs over hips), hip and tw (which way hips and
// chest turn), head (where he looks), low (how far he sits), air (how high he flies), bend (chest forward), arm (0 to 1: arms thrown out to
// balance, then across), lag (how long his weight takes to follow his feet)
const S={
 // Beach Bowl: both feet hop down wide in the sand, a deep sit, then a long shove and a flight across
 hop:{dur:.56,lag:.07,steps:[['o',0,.06,-.5,.16,.12],['i',.07,.3,.52,.2,.2]],
  low:curve([0,0],[.08,.25],[.125,.23],[.19,.05],[.23,.05],[.34,.22],[.46,.09],[.56,0]),air:curve([.14,0],[.205,.1],[.27,0]),lean:curve([0,0],[.06,-.16],[.1,.02],[.18,.56],[.25,.44],[.345,-.26],[.43,-.22],[.56,0]),
  tilt:curve([0,0],[.075,-.55],[.12,-.42],[.2,.2],[.28,.3],[.37,-.12],[.56,0]),hip:curve([0,0],[.07,-.2],[.18,.45],[.3,.32],[.5,0]),tw:curve([0,0],[.08,-.62],[.13,-.42],[.22,.42],[.34,.12],[.5,0]),head:curve([0,0],[.07,-.55],[.12,-.2],[.19,.6],[.32,.2],[.5,0]),
  bend:curve([0,0],[.08,.34],[.2,.1],[.35,.3],[.56,0]),arm:curve([0,0],[.08,1],[.13,.8],[.2,-1],[.28,-.9],[.36,.55],[.5,0])},
 // League Night: one hard stab of the cleats, shoulders thrown at the defender, then hips open up and he sprints out of it
 jab:{dur:.52,lag:.06,steps:[['o',0,.055,-.48,.2,.07],['i',.065,.275,.5,.28,.2]],
  low:curve([0,0],[.07,.21],[.11,.2],[.18,.05],[.22,.05],[.31,.18],[.42,.07],[.52,0]),air:curve([.13,0],[.19,.07],[.25,0]),lean:curve([0,0],[.055,-.18],[.095,.03],[.17,.58],[.23,.46],[.32,-.24],[.4,-.16],[.52,0]),
  tilt:curve([0,0],[.07,-.6],[.11,-.42],[.19,.22],[.26,.26],[.34,-.1],[.5,0]),hip:curve([0,0],[.065,-.22],[.17,.6],[.28,.45],[.48,0]),tw:curve([0,0],[.07,-.72],[.12,-.45],[.2,.56],[.32,.2],[.48,0]),head:curve([0,0],[.06,-.6],[.11,-.2],[.17,.6],[.3,.2],[.46,0]),
  bend:curve([0,0],[.07,.34],[.18,.16],[.32,.3],[.52,0]),arm:curve([0,0],[.07,1],[.12,.7],[.18,-1],[.26,-.8],[.34,.4],[.46,0])},
 // Flag Bowl '94: two tiny steps to set his feet, then he springs off the outside one
 chop:{dur:.52,lag:.07,steps:[['i',0,.04,.2,.1,.08],['o',.02,.075,-.46,.14,.1],['i',.1,.3,.5,.22,.24]],
  low:curve([0,0],[.085,.24],[.13,.22],[.2,.03],[.24,.03],[.345,.22],[.44,.07],[.52,0]),air:curve([.15,0],[.22,.16],[.29,0]),lean:curve([0,0],[.07,-.16],[.11,.02],[.19,.56],[.26,.44],[.35,-.26],[.42,-.18],[.52,0]),
  tilt:curve([0,0],[.08,-.5],[.13,-.4],[.21,.2],[.29,.28],[.37,-.12],[.52,0]),hip:curve([0,0],[.08,-.2],[.19,.4],[.3,.3],[.5,0]),tw:curve([0,0],[.085,-.55],[.14,-.4],[.23,.4],[.35,.1],[.5,0]),head:curve([0,0],[.08,-.5],[.13,-.2],[.2,.6],[.32,.2],[.5,0]),
  bend:curve([0,0],[.085,.34],[.21,.06],[.35,.3],[.52,0]),arm:curve([0,0],[.085,1],[.135,.9],[.21,-1],[.29,-.9],[.36,.6],[.5,0])},
 // City Club: a loose crossover. He rocks onto the outside foot, glides off it, and it swings across in front of the other one
 cross:{dur:.64,lag:.075,steps:[['o',0,.065,-.48,.14,.09],['i',.08,.27,.4,.14,.16],['o',.215,.42,.3,.42,.2]],
  low:curve([0,0],[.085,.24],[.14,.22],[.21,.08],[.25,.08],[.35,.2],[.46,.12],[.64,0]),air:curve([.155,0],[.21,.07],[.265,0]),lean:curve([0,0],[.07,-.2],[.12,.02],[.2,.54],[.27,.42],[.36,-.1],[.46,-.24],[.64,0]),
  tilt:curve([0,0],[.08,-.62],[.14,-.5],[.22,.18],[.31,.32],[.42,-.06],[.64,0]),hip:curve([0,0],[.08,-.26],[.2,.5],[.34,.7],[.46,.3],[.62,0]),tw:curve([0,0],[.085,-.75],[.15,-.5],[.25,.35],[.36,-.05],[.5,.15],[.62,0]),head:curve([0,0],[.08,-.5],[.14,-.2],[.21,.5],[.36,.25],[.58,0]),
  bend:curve([0,0],[.085,.32],[.22,.12],[.38,.26],[.64,0]),arm:curve([0,0],[.085,1],[.15,.8],[.23,-1],[.33,-.8],[.43,.5],[.6,0])},
 // stutter steps: he drops his weight, feet going as fast as they can, shoulders shaking left and right
 patter:{dur:.33,lag:0,steps:[['o',0,.05,-.33,.14,.13],['i',.045,.1,.33,.14,.17],['o',.095,.15,-.33,.12,.17],['i',.145,.2,.33,.12,.17],['o',.195,.25,-.28,.16,.17],['i',.245,.31,.16,.34,.18]],
  low:curve([0,0],[.07,.2],[.2,.19],[.3,.06]),tilt:curve([0,0],[.06,-.36],[.14,.4],[.23,-.34],[.33,0]),hip:curve([0,0],[.07,.2],[.15,-.2],[.24,.18],[.33,0]),tw:curve([0,0],[.07,-.55],[.15,.6],[.24,-.5],[.33,0]),head:curve([0,0],[.1,-.3],[.2,.3],[.3,0]),bend:curve([0,0],[.08,.34],[.2,.3],[.3,.05]),arm:curve([0,0],[.06,.8],[.22,.8],[.3,0])}};
const FOOT={ball:.122,up:.082}; // from his ankle to the ball of his foot: ahead, and down
const F=window.FEET={S,G,curve,ss,
 start(A,n,d){A.ft={n,t:0,d:d<0?-1:1,id:FEET.id=(FEET.id||0)+1}},
 // hands the cut he is in to his body, and counts it down
 tick(A,c,dt){const m=A.ft;if(!m)return;m.t+=dt;if(m.t>=S[m.n].dur){A.ft=null;return}c.ft=m},
 // he keeps his hips downfield through a cut, instead of turning side on
 face:(h,c)=>{if(!c.ft)return h;const r=wrap(h-PI/2);return Math.abs(r)<1.5?PI/2+r*.3:h},
 // what his body does at this moment of a cut. Everything that has a side comes signed: + is towards +z
 body(m){const s=S[m.n],u=m.t,d=m.d,o={};for(const k of['lean','tilt','hip','tw','head','arm'])o[k]=s[k]?d*s[k](u):0;for(const k of['low','air','bend'])o[k]=s[k]?s[k](u):0;o.d=d;return o},
 // his weight follows his feet: for a moment the body hangs back while the plant is already where he's going from. Returns how far
 lag(b,z,c,dt){const on=c.ft?S[c.ft.n].lag||0:0;if(b.lagZ==null||Math.abs(z-b.lagZ)>1.2||!on&&!(b.lagT>.002)){b.lagZ=z;b.lagT=on;return b.lagO=0}
  const end=c.ft?ss(S[c.ft.n].dur,S[c.ft.n].dur*.55,c.ft.t):0;b.lagT+=(on*end-b.lagT)*(1-Math.exp(-(on?60:14)*dt));b.lagZ+=(z-b.lagZ)*(1-Math.exp(-dt/Math.max(.001,b.lagT)));return b.lagO=b.lagZ-z},
 // steps per second and how long a foot stays down. A full sprint leaves the ground between steps,
 // and coming out of a cut (ck) the feet are quicker and lower.
 // side: how much of it isn't forwards. Backing up and shuffling take short quick steps
 pace(g,sp,k,ck,side){const q=side||0,f=lerp(g.freq[0],g.freq[1],ss(.4,g.freq[2],sp))*(k||1)*(1+.3*(ck||0))*(1+.45*q),reach=lerp(g.reach[0],g.reach[1],ss(.3,g.reach[2],sp))*(1-.42*q);return{freq:f,duty:cl(reach*f/Math.max(sp,.3),.24,.66)}},
 // moves both feet of body b while he's running or cutting. h: his heading, H: the middle of his hips (a point), run: 0 jogging to 1 flat out, g: one of the runs in G, knee: extra knee drive
 move(b,m,o){const{H,h,K,ank,freq,duty,run,sp,dt}=o,cut=m&&S[m.n],sh=Math.sin(h),ch=Math.cos(h),LT=FIGURE.LEN.TH,LS=FIGURE.LEN.SH,LG=(LT+LS)*.985,fwd=(b.vx*sh+b.vz*ch)/(sp||1),mv=sp||1,ux=b.vx/mv,uz=b.vz/mv,BF=FOOT.ball*K,BH=FOOT.up*K,Tst=duty/freq,Tsw=(1-duty)/freq;
  // the foot pivots on its ball: where the ankle goes when the heel comes up
  const roll=(f,p)=>{const q=Math.max(0,p),a=BF*(1-Math.cos(q))+BH*Math.sin(q),y=f.yaw;f.p.set(f.gx+Math.sin(y)*a,ank+BF*Math.sin(q)-BH*(1-Math.cos(q)),f.gz+Math.cos(y)*a)};
  const land=(f,hard)=>{f.plant=1;f.air=0;f.gx=f.p.x;f.gz=f.p.z;f.pitch=Math.min(0,f.pitch);f.p.y=ank;f.lift=0;if(o.step)o.step(f,hard)},off=f=>{f.plant=0;f.air=1;f.from.copy(f.p);f.fp=f.pitch;f.u0=-1};
  for(const f of b.feet)if(f.gx===undefined||f.plant&&Math.hypot(f.gx-f.p.x,f.gz-f.p.z)>.2*K){f.gx=f.p.x;f.gz=f.p.z}
  // a planted leg can only get so long. Then the foot has to come along (and in a cut, the push is over)
  const reachable=f=>{const s=f.s,hx=H.x+ch*s*.09*K,hz=H.z-sh*s*.09*K,dx=hx-f.p.x,dz=hz-f.p.z,d=Math.hypot(dx,dz),dy=H.y-f.p.y,lim=Math.sqrt(Math.max(.03,LG*LG-dy*dy));return[d-lim,dx/(d||1),dz/(d||1)]};
  const wasCut=b.cutId;
  if(cut&&b.cutId!==m.id){b.cutId=m.id;b.cutOn=1;const out=sh*m.d>=0?0:1,l=cut.steps[cut.steps.length-1]; // feet[0] is his left
   b.cutPh=b.ph;b.cutGo=(((l[0]==='o'?out:1-out)?.5:0)-b.ph+2)%1;if(b.cutGo<.25)b.cutGo+=1; // the stride goes on underneath, and is just beginning again when he catches himself
   b.cutOut=out;b.feet.forEach((f,i)=>{f.k=-1;f.skip=-1;const side=(f.p.z-H.z)*m.d;if(i===out&&f.plant&&side<-.16*K)f.skip=0;if(!f.plant&&f.air!==2){f.from.copy(f.p);f.fp=f.pitch}})}
  if(!cut)b.cutOn=0;
  if(cut&&b.cutOn){const u=m.t,last=cut.steps[cut.steps.length-1];
   b.feet.forEach((f,i)=>{const r=i===b.cutOut?'o':'i';let k=-1,next=9;cut.steps.forEach((q,j)=>{if(q[0]!==r)return;if(u>=q[1]||k<0&&!f.plant)k=j; // already in the air? then he goes straight to it
     else if(next===9)next=q[1]});const q=cut.steps[k];f.edge=0;f.yaw=h;
    if(q&&f.skip!==k&&f.k<=k&&u<q[2]){ // on its way to the next spot
     if(f.k!==k||f.plant||f.air!==2){f.k=k;f.plant=0;f.air=2;f.from.set(f.p.x-H.x,f.p.y,f.p.z-H.z);f.fp=f.pitch;f.t0=u}
     const w=cl((u-f.t0)/(q[2]-f.t0),0,1),e=ss(0,1,w),hz=-sh*f.s*.09*K,rz=m.d*q[3]*K-hz,rx=q[4]*K,far=Math.min(1,Math.sqrt(Math.max(.05,LG*LG-(H.y-ank)*(H.y-ank)))*.97/Math.hypot(rz,rx)),tx=sh*rx*far,tz=ch*rx*far+hz+rz*far; // measured from his hips, so it travels with him, and never further than the leg is long. A heel that was kicked up high comes down first: his hips are about to drop
     f.p.set(H.x+lerp(f.from.x,tx,e),ank+Math.min(f.from.y-ank,.2*K)*(1-ss(.25,1,w))+Math.max(0,f.from.y-ank-.2*K)*(1-ss(0,.4,w))+Math.sin(PI*Math.pow(w,.8))*q[5]*K,H.z+lerp(f.from.z,tz,e));
     f.pitch=lerp(f.fp,0,ss(0,.8,w))+.5*Math.sin(PI*w)*(q[5]>.12?1:.3);f.yaw=h-m.d*sh*-.18*e*(q[3]>0?1:-1);return}
    if(q&&f.air===2){f.p.y=ank;f.pitch=0;f.yaw=h;land(f,Math.abs(q[3])>.3?26:12)}
    if(f.plant){ // pushing: up onto the inside edge of the ball of the foot, until the leg is straight and the push is over
     const sd=cl(-(f.p.z-H.z)*m.d/(.62*K),0,1.2),lift=r==='o'?ss(.45,1,sd):0;f.pitch=lift*.6;roll(f,f.pitch);f.edge=lift*.45*m.d*sh;const[over,dx,dz]=reachable(f);
     if(over>0){f.pitch=Math.min(1.1,f.pitch+over*4);f.gx+=dx*over;f.gz+=dz*over;roll(f,f.pitch);if(q!==last&&(r==='o'||over>.05*K)){if(r==='o'&&o.push&&cut.lag)o.push(f,m.d);off(f);f.air=3;f.ta=u;f.from.set(f.p.x-H.x,f.p.y,f.p.z-H.z)}}}
    else if(f.air===3){ // the leg that pushed trails out long behind him, then starts to come through
     const t=u-f.ta,e=ss(.05,.24,t),hang=ss(0,.1,t);f.pitch=lerp(f.fp,1.1,hang);f.p.set(H.x+lerp(f.from.x-.05*K*sh,-.2*K*sh,e),f.from.y+(.1*hang+.16*e)*K,H.z+lerp(f.from.z,-m.d*.22*K,e))}
    else if(f.air!==2){const w=ss(0,.05,u);f.p.x=f.from.x+b.vx*.05*w;f.p.z=f.from.z+b.vz*.05*w;f.p.y=lerp(f.from.y,ank,w);f.pitch=f.fp*(1-w);if(w>=1)land(f,10)}}); // caught in mid stride: put it down first
   const li=last[0]==='o'?b.cutOut:1-b.cutOut;
   if(u>=last[2]&&b.feet[li].plant){b.cutOn=0;b.ph=li?.5:0;b.feet.forEach(f=>{f.u0=-1;if(!f.plant)f.air=1})} // caught himself: that was the first step of the next stride
   else{b.ph=(b.cutPh+b.cutGo*Math.min(1,u/last[2]))%1;return true}}
  // ---- running
  b.ph=(b.ph+freq*dt)%1;const wf=ss(.25,.8,fwd),out=lerp(.055*(1+(1-run)*.5),.1+.13*Math.abs(b.vx*ch-b.vz*sh)/mv,1-wf)*K,brake=cl(-(b.ax*ux+b.az*uz)*.011,-.05,.36)*K;
  b.feet.forEach((f,i)=>{const s=f.s,p=(b.ph+(i?.5:0))%1,cx=H.x+ch*s*out,cz=H.z-sh*s*out;f.edge=(f.edge||0)*Math.exp(-18*dt);
   if(p>=duty||p<.3*duty)f.early=0;if(p<duty&&!f.early){if(!f.plant){land(f,Math.hypot(b.ax,b.az));f.yaw=h}
    const k=p/duty,up=ss(.42,1,k);f.pitch+=(up*(.4+.62*run)*Math.max(.3,fwd)-f.pitch)*(1-Math.exp(-45*dt));roll(f,f.pitch);
    const[over,dx,dz]=reachable(f);if(over>0){const more=Math.min(over*5,.5);f.pitch=Math.min(1.25,f.pitch+more);roll(f,f.pitch);const[o2,x2,z2]=reachable(f);if(o2>0){f.gx+=x2*o2;f.gz+=z2*o2;roll(f,f.pitch);if(k>.5&&o2>.02*K){off(f);f.early=1}}}}
   else{const u=Math.max(0,(p-duty)/(1-duty)),left=(1-u)*Tsw;if(f.plant)off(f);
    // where the leg would be by the book, in the plane he's moving in
    const th=Math.min(1.95,lerp(JOG.thigh(u),RUN.thigh(u),run)*(o.knee?1+o.knee*ss(.3,.7,u)*ss(1,.86,u):1)),kn=lerp(JOG.knee(u),RUN.knee(u),run),a=LT*Math.sin(th)+LS*Math.sin(th-kn),y=-LT*Math.cos(th)-LS*Math.cos(th-kn),lead=.34*Tst*sp+brake;
    const T=lerp(JOG.thigh(1),RUN.thigh(1),run),N=lerp(JOG.knee(1),RUN.knee(1),run),a1=LT*Math.sin(T)+LS*Math.sin(T-N),y1=-LT*Math.cos(T)-LS*Math.cos(T-N),e1=ss(.55,1,u),pitch=lerp(JOG.foot(u),RUN.foot(u),run);
    const A=a+(lead-a1)*e1,Yb=H.y+y+(ank-H.y-y1)*e1; // ends exactly on the ground, exactly one stride ahead
    // running backwards or sideways there's no knee drive, just a low quick step
    const g=ss(0,1,u)*.6+u*.4,A2=lerp(-.55*Tst*sp,.5*Tst*sp,g),Y2=ank+(.07+.1*run)*Math.sin(PI*u)*K;
    const fx=cx+ux*lerp(A2,A,wf),fz=cz+uz*lerp(A2,A,wf),fy=Math.max(lerp(Y2,Yb,wf),ank*.9);
    if(f.u0<0||f.u0===undefined){f.u0=u;f.from.set(f.p.x-fx,f.p.y-fy,f.p.z-fz);f.fp=f.pitch-pitch*wf}
    const w=1-ss(f.u0,f.u0+Math.min(.5,Math.max(.1,1-f.u0)),u);f.p.set(fx+f.from.x*w,Math.max(ank*.9,fy+f.from.y*w),fz+f.from.z*w);f.pitch=pitch*wf+f.fp*w;f.yaw=h}});
  return false},
 // which way the knee points for a leg that goes from a to p: always forwards of the line between them, whatever the leg is doing
 pole(a,p,h,s,out){const x=p.x-a.x,y=p.y-a.y,z=p.z-a.z,l=Math.hypot(x,y,z)||1,cx=Math.cos(h),cz=-Math.sin(h);return out.set(y*cz/l+cx*s*.1,(z*cx-x*cz)/l,-y*cx/l+cz*s*.1)}};
})();
