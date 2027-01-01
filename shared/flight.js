// How a pass flies on screen, for League Night, Flag Bowl '94, City Club and Beach Bowl. The rules only know the spot on the ground the
// ball comes down on. The receiver may have to stretch for it, so its last few yards used to bend over to his hands, and the trail bent
// with it. Here the ball is thrown to where his hands are going to be: one straight line from the passer's hand to the catch, seen from
// above, with the trail drawn along that same line. World units are yards: x = downfield, z = across, y = up.
(function(){
const V3=THREE.Vector3,WIN=.36,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const L={ball:null,S:new V3(),E:new V3(),E0:new V3(),f:0,tail:0,T:1,arc:0,g0:-1,gap:0},pos=new V3(),pos2=new V3(),dir=new V3(),pts=Array.from({length:22},()=>new V3());
// where he'll be when it lands and which way he'll be going: his route until he spots the ball, then straight for it, with the rules' own steps
function meetAt(B){const r=OFF[B.intended];if(!r||r.state==='down')return null;const t=Math.max(0,B.rxAt-T),a=routeAhead(r,t),b=routeAhead(r,Math.max(0,t-.05)),g={pos:a.slice(),vel:t>0?[(a[0]-b[0])/.05,(a[1]-b[1])/.05]:r.vel.slice()};
 for(let n=Math.round((B.t0+B.T-T-t)/DT);n>0;n--)seek(g,B.to,Math.min(7.4,r.speed*1.05),15,.45);return g}
const wrap=a=>{a=(a+Math.PI)%(2*Math.PI);return a<0?a+Math.PI:a-Math.PI};
function aimAt(B,y1,o){const g=meetAt(B),d=g?dist(g.pos,B.to):9;o.set(G.los+B.to[1],y1,B.to[0]-12.5);
 if(d<1.05){ // on his feet: his hands are out in front of him, turned to the ball as far as he can turn
  const bx=L.S.x-o.x,bz=L.S.z-o.z,h=len(g.vel)>1.6?Math.atan2(g.vel[1],g.vel[0]):Math.atan2(bx,bz),rel=wrap(Math.atan2(bx,bz)-h),a=h+(Math.abs(rel)>2?(rel>0?.5:-.5):clamp(rel,-1.15,1.15)),q=FLIGHT.arm+clamp((d-.45)*.3,0,.14);
  o.x=G.los+g.pos[1]+Math.sin(a)*q;o.z=g.pos[0]-12.5+Math.cos(a)*q}
 else if(d<2.6)o.y=FLIGHT.low;return o} // laid out for it
function begin(B,from,y1){Object.assign(L,{ball:B,T:B.T,arc:B.apex/8*6,f:0,tail:0,g0:-1,t:now0});L.S.copy(from);aimAt(B,y1,L.E)}
const N=new V3();let now0=0;
const at=(f,o)=>{o.lerpVectors(L.S,L.E,f);o.y+=L.arc*f*(1-f);return o};
window.FLIGHT={arm:.6,low:.75,L,
 // B: the ball in the air, now: the time on screen, from: where it is as it leaves his hand, y1: how high it comes in, hand: the hands reaching for it, once there are any
 step(B,now,from,y1,hand){now0=now;if(L.ball!==B)begin(B,from,y1);const f=L.f=clamp((now-B.t0)/B.T,0,1);
  if(hand){if(L.g0<0){L.g0=Math.min(f,.94);L.E0.copy(L.E)}const w=ss(L.g0,1,f)*ss(4.5,2.5,L.E0.distanceTo(hand));L.E.lerpVectors(L.E0,hand,w)}
  else if(f<1){L.E.lerp(aimAt(B,y1,N),1-Math.exp(-5*Math.max(0,now-L.t)));L.t=now} // somebody bumped him on the way: a hair at a time, long before it lands
  L.tail=Math.max(0,f-WIN/B.T);return at(f,pos)},
 at:(back,o)=>at(Math.max(0,L.f-back/L.T),o), // where it was this many seconds ago
 // the hands go to the ball, not the ball to the hands. pt: where he'd catch it by habit, c: his chest, both in body metres, s: seconds since it got there
 reach(pt,c,m,s){if(!L.ball)return;const g=L.g0<0?L.E:L.E0;pos2.copy(g).divideScalar(m).sub(c);const d=pos2.length();if(d>1.5)return;if(d>.66)pos2.multiplyScalar(.66/d);pt.lerp(pos2.add(c),ss(-.3,-.06,s))},
 dir:()=>{dir.subVectors(L.E,L.S);dir.y+=L.arc*(1-2*L.f);return dir.normalize()},
 // the trail, 22 points from its tail to the ball. Once the ball is down the tail runs on into the same spot
 trail(fly,dt){if(!L.ball)return null;if(!fly){L.tail=Math.min(1,L.tail+dt*2.2/L.T);L.f=1;if(L.tail>=1){L.ball=null;return null}}if(L.f-L.tail<.01)return null;pts.forEach((p,i)=>at(L.tail+(L.f-L.tail)*i/21,p));return pts}};
})();
