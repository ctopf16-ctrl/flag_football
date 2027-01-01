// The QB view: the camera stands behind the quarterback, over his shoulder, and everything turns with it. Shared by League Night,
// Flag Bowl '94, City Club and Beach Bowl. The rules in ../3d/engine.js are never touched: they still think the field runs left to right,
// so drags and arrow keys are turned a quarter before they get there. World units are yards: x = downfield, z = across (+ is right), y = up.
(function(){
const root=document.documentElement,CALM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const want=/[?&]view=(qb|field)/.exec(location.search);let on=want?want[1]==='qb':!!load('fb_view',0);
// a phone on its side is short, so pulling down counts for more than pulling sideways. Upright there is room to pull, and drags are
// measured against the width, so your thumb moves about as far as it does with the phone on its side
const upr=()=>{const s=document.querySelector('#stage');return s?Math.max(1,s.clientHeight/Math.max(1,s.clientWidth)):1},pull=()=>upr()>1.15?1.5:1.55;

// ---- controls: turned a quarter, so "up the screen" is downfield
window.addEventListener('DOMContentLoaded',()=>{const cp=window.cpos,tw=window.toWorld;
 window.cpos=e=>{const p=cp(e);if(!on)return p;const k=upr();return[-p[1]*pull()*k,p[0]*k]};
 window.toWorld=(x,y)=>{if(!on)return tw(x,y);const k=upr();return tw(y/k,-x/pull()/k)};ui()});
const TURN={ArrowUp:'ArrowRight',ArrowRight:'ArrowDown',ArrowDown:'ArrowLeft',ArrowLeft:'ArrowUp',KeyW:'KeyD',KeyD:'KeyS',KeyS:'KeyA',KeyA:'KeyW'},sent=new WeakSet(),held={};
const typing=e=>{const t=e.target;return t&&/^(INPUT|TEXTAREA)$/.test(t.tagName||'')};
function pass(type,e,code){const k=new KeyboardEvent(type,{code,key:/^Key/.test(code)?code[3].toLowerCase():code,repeat:e.repeat,bubbles:true,cancelable:true});sent.add(k);e.stopImmediatePropagation();e.preventDefault();window.dispatchEvent(k)}
window.addEventListener('keydown',e=>{if(sent.has(e)||typing(e)||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='KeyV'&&!e.repeat&&G.phase!=='title'){set(!on);e.preventDefault();return}
 if(on&&TURN[e.code]&&['pre','live','air','run'].includes(G.phase)&&!(window.UI&&UI.paused)){held[e.code]=TURN[e.code];pass('keydown',e,TURN[e.code])}},true);
window.addEventListener('keyup',e=>{if(sent.has(e)||!held[e.code])return;const c=held[e.code];delete held[e.code];pass('keyup',e,c)},true);

// ---- the switch: on the title screen, on the field and the V key
let seg,btn,mark;
function ui(){const g=document.querySelector('#start');seg=document.createElement('div');seg.id='qbSeg';seg.setAttribute('role','group');seg.setAttribute('aria-label','Camera');seg.innerHTML='<button data-v="0">Field view</button><button data-v="1">QB view</button>';if(g)g.after(seg);
 seg.addEventListener('click',e=>{const b=e.target.closest('button');if(b){unlockAudio();set(b.dataset.v==='1')}});
 btn=document.createElement('button');btn.id='view';btn.className='ib';btn.textContent='QB';btn.setAttribute('aria-label','QB view');btn.style.pointerEvents='auto';document.querySelector('#hud').appendChild(btn);
 btn.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation()});btn.addEventListener('click',e=>{e.stopPropagation();unlockAudio();beep(620,.04);set(!on);btn.blur()});
 mark=document.createElement('div');mark.id='qbAim';mark.innerHTML='<b></b>';mark.style.cssText='position:absolute;left:0;top:0;width:3px;margin-left:-1.5px;pointer-events:none;display:none;background:linear-gradient(transparent,rgba(255,255,255,.95));border-radius:2px';mark.firstChild.style.cssText='position:absolute;left:50%;top:0;transform:translate(-50%,-100%);white-space:nowrap;font-size:1.05em;line-height:1;padding:.28em .5em;border-radius:.25em;background:rgba(8,11,16,.8);color:#fff';
 document.querySelector('#lay').after(mark);const uq=document.querySelector('#upQB');if(uq)uq.addEventListener('click',()=>{unlockAudio();set(true)});
 const st=document.createElement('style');st.textContent='html.qbview #tip{top:calc(var(--t) + 3.6rem);bottom:auto}html.qbview #flip svg,html.qbview [data-f] svg{transform:rotate(90deg)}';document.head.appendChild(st);show()}
function show(){root.classList.toggle('qbview',on);if(!seg)return;seg.querySelectorAll('button').forEach(b=>{const s=(b.dataset.v==='1')===on;b.classList.toggle('on',s);b.setAttribute('aria-pressed',s)});btn.classList.toggle('on',on);btn.setAttribute('aria-pressed',on)}
let snapTo=true,was=null;
function set(v){v=!!v;if(v===on)return;on=v;save('fb_view',on?1:0);PTRS.clear();aim=null;aimHold=0;steer=0;snapTo=true;for(const k in held){KEYS[held[k]]=false;delete held[k]}MOVE_KEYS.forEach(k=>KEYS[k]=false);show();if(G.phase==='call')toCall();if(window.SCENE&&SCENE.dbg&&SCENE.dbg.cut)SCENE.dbg.cut();
 try{const so=screen.orientation;if(document.fullscreenElement&&root.classList.contains('touch')&&so){if(on||G.phase==='title')so.unlock();else if(so.lock)so.lock('landscape').catch(()=>{})}}catch(e){}} // only playing in the field view needs the phone on its side

// ---- the camera
// on defense: whoever you're playing as
const mine=o=>window.DEF&&DEF.on&&DEF.me?o.slot(DEF.key()):null;
const S={x:0,y:5,z:0,p:.18,w:0,f:.4},Vl={x:0,y:0,z:0,p:0,w:0,f:0};let ph0='',t0=0,clock=0,bump=0,kick=0,airB=null,A0={},lean=0,hop=0;
function spring(k,to,r,dt){const w=r*2,x=S[k]-to,e=1/(1+w*dt+.48*w*w*dt*dt+.235*(w*dt)**3),t=(Vl[k]+w*x)*dt;Vl[k]=(Vl[k]-w*t)*e;S[k]=to+(x+t)*e}
// where to stand, how high (y), how far to look down (p) and to the side (w)
let tall=0; // 0 on a wide screen, 1 on a phone held upright: farther back and higher up, because the picture is narrow and there's height to fill
function goal(o,wide){const k=tall,g=goal1(o,wide,k);if(k)g.x=Math.max(g.x,G.phase==='call'?-14:-17);return g} // never back through the fence behind the end zone
function goal1(o,wide,k){const g=goal0(o,wide);if(!k)return g;const ph=G.phase,dead=ph==='dead'&&o.td;
 if(ph==='pre'||ph==='live')return g; // already moved back, below
 if(dead){g.y+=k*.8;return g}
 if(ph==='air'&&BALL.st==='air'){const q=k*ss(.08,1,clamp((T-BALL.t0)/BALL.T,0,1));g.x-=q*TB;g.y+=q*TY;g.p+=q*TP;return g}
 g.x-=k*TB;g.y+=k*TY;g.p+=k*TP;return g}
const TB=3.4,TY=2.8,TP=.13;
function goal0(o,wide){const ph=G.phase,L=G.los,t=clock-t0;
 if(ph==='call'||ph==='final')return{x:L-6-13,y:4.6,z:.6,p:ph==='call'?.31:.22,w:0,r:2.4};
 const Q=o.slot('Q');
 if(ph==='dead'){
  if(o.td){const A=o.slot(o.carrier||'Q'),s=A.z>0?-1:1,a=s*(CALM?.5:Math.min(2.5,.35+t*.75)),R=10;return{x:A.x-Math.cos(a)*R,y:2.7+.5*Math.sin(t*.6),z:A.z+Math.sin(a)*R,p:0,w:-a,r:2.2}}
  const b=o.loose&&o.loose.spot||o.ballPos;return{x:Math.max(b.x-8.8,S.x-3),y:5.5,z:b.z*.88+.4,p:.34,w:0,r:2}}
 if(ph==='run'&&o.carrier){const A=o.slot(o.carrier),sp=clamp(A.vx/8,-.4,1);const M=mine(o),dz=M?clamp((M.z-A.z)*.35,-4,4):0,z=A.z*.93+.35+dz,bk=M?clamp(A.x-8.8+sp*.5-(M.x-Math.max(5.5,(Math.abs(M.z-z)+1.1)/wide)),0,7.5):0;return{x:A.x-8.8+sp*.5-bk,y:5.6+bk*.24,z,p:.29,w:clamp(A.vz*.022,-.13,.13),r:3.4}}
 if(ph==='air'&&BALL.st==='air'){if(airB!==BALL){airB=BALL;A0={x:S.x,y:S.y,z:S.z,p:S.p,w:S.w}} // stay with the quarterback long enough to see it leave his hand, then fly downfield under the ball
  const M=mine(o),f=clamp((T-BALL.t0)/BALL.T,0,1),k=ss(.08,1,f),X=L+BALL.to[1],Z=BALL.to[0]-12.5,far=Math.max(A0.x,X-9.2-(M?clamp(X-9.2-(M.x-5.5),0,7.5):0)),arc=Math.sin(f*Math.PI)*Math.min(1.8,BALL.T*.7),z=lerp(A0.z,Z*.9+.35,k);
  return{x:lerp(A0.x,far,k),y:lerp(A0.y,5.6,k)+arc,z,p:lerp(A0.p,.29,k)+arc*.02,w:lerp(A0.w,Math.atan2((Z-z)*.5,Math.max(8,X-lerp(A0.x,far,k))),ss(0,.5,f)),r:4.2}}
 // before the throw: behind him, and as far back as it takes to keep every receiver on the screen
 let x=Q.x-7.3;const z=Q.z*.9+.55,pre=ph==='pre';IDS.forEach(i=>{const A=o.slot(i);if(OFF[i]&&A)x=Math.min(x,A.x-(Math.abs(A.z-z)+1.1)/wide)});const M=mine(o);if(M)x=Math.min(x,M.x-(Math.abs(M.z-z)+1.1)/wide,M.x-5);x=Math.max(x,Q.x-(pre||M?11:9.6)-tall*(pre?5.5:4.4));
 const back=Q.x-x;let y=3.7+back*.31+tall*1.2,p=.25+tall*.13,w=0;
 if(aim&&ph==='live'){const a=aimTarget(aim),d=Math.max(0,a[1]);const up=clamp((d-9)*.06,0,1.7);y+=up;x-=up*1.5;p+=up*.03;w=clamp(Math.atan2(a[0]-12.5-z,Math.max(6,L+a[1]-x))*.42,-.3,.3)} // pull back for a deep ball and he stands taller, so the spot is easy to judge
 return{x,y,z,p,w,r:pre?2.5:2.9}}
const QBV=window.QBV={get on(){return on},set,
 frame(o){const c=o.cam,ph=G.phase,go=on&&ph!=='title';
  if(!go){if(was){was=null;c.fov=o.fov;c.near=o.near;c.far=was0;c.updateProjectionMatrix();mark.style.display='none'}snapTo=true;return false}
  if(!was){was=true;was0=c.far;snapTo=true}
  const dt=Math.min(.05,o.dt),asp=o.W/o.H,ht=clamp(.875/asp,.375,lerp(.64,.92,tall=ss(1,.6,asp))),wide=ht*asp*.9;clock+=dt; // ht: half the height of the picture, so the width of the field fits whatever the shape of the screen
  if(ph!==ph0){if(ph==='dead'&&o.carrier&&!CALM)bump=o.td?.2:.13;ph0=ph;t0=clock}
  const g=goal(o,wide);if(ph==='run'&&burst>0)kick+=(1-kick)*Math.min(1,dt*7);else kick*=Math.exp(-2.5*dt);const f=ht*(1+(CALM?0:kick*.07));
  if(snapTo||o.cut||Math.abs(S.x-g.x)>34){Object.assign(S,{x:g.x,y:g.y,z:g.z,p:g.p,w:g.w,f});for(const k in Vl)Vl[k]=0;snapTo=false}
  else if(dt>0){for(const k of['x','y','z','p','w'])spring(k,g[k],k==='z'?g.r*.9:k==='w'?2.6:k==='p'?2.4:g.r,dt);spring('f',f,4,dt)}
  // a person is holding it: a slow sway, a small bounce with the runner's steps, a lean into the cut
  const A=ph==='run'&&o.carrier?o.slot(o.carrier):null,sp=A?Math.hypot(A.vx,A.vz):0;bump*=Math.exp(-6*dt);hop+=dt*sp*1.35;lean+=((A?clamp(-A.vz*.006,-.035,.035):0)-lean)*Math.min(1,dt*4);
  const k=CALM?0:1,sy=k*(Math.sin(clock*.9)*.03+(A?Math.abs(Math.sin(hop))*.05*Math.min(1,sp/6):0)+Math.sin(clock*41)*bump),sz=k*(Math.sin(clock*.61)*.05+Math.sin(clock*36)*bump);
  c.position.set(S.x,S.y+sy,S.z+sz);c.lookAt(S.x+Math.cos(S.w)*20,S.y+sy-Math.tan(S.p)*20,S.z+sz+Math.sin(S.w)*20);if(k)c.rotateZ(lean);
  c.near=.6;c.far=460;c.fov=Math.atan(S.f)*360/Math.PI;c.updateProjectionMatrix();c.updateMatrixWorld();
  const e=o.H/o.W<.8||tall?23:20,q=o.sun.shadow.camera,D=o.SUN;o.sun.target.position.set(S.x+7+e*.62,0,clamp(S.z*.4,-4,4));o.sun.position.copy(o.sun.target.position);o.sun.position.x+=D.x*60;o.sun.position.y+=D.y*60;o.sun.position.z+=D.z*60;o.sun.target.updateMatrixWorld();
  if(q.right!==e){q.left=-e;q.right=e;q.top=e*.9;q.bottom=-e*.9;q.updateProjectionMatrix()}
  spot(o,c);return true},
 // the letter goes over his head and never leaves the screen
 tag(proj,A,c,W,H,r){const dx=A.x-c.position.x,dz=A.z-c.position.z,ahead=dx*Math.cos(S.w)+dz*Math.sin(S.w),d=Math.max(1,Math.hypot(dx,dz)),r2=clamp(r*Math.pow(15/d,.45),r*.72,r*1.08);let[x,y]=proj(A.x,2.45,A.z);y-=r2*1.5;
  if(ahead<1){x=dz*Math.cos(S.w)-dx*Math.sin(S.w)>0?W:0;y=H*.6}return[clamp(x,r2+8,W-r2-8),clamp(y,r2+8,H-r2-8),r2]},
 ring(A,c){return on&&G.phase!=='title'?clamp(Math.hypot(A.x-c.position.x,A.z-c.position.z)/14,1,1.6):1},
 // the words for the controls, turned the same way as the controls
 tx(s){return on?String(s).replace('↑ ↓ to steer','← → to steer').replace('Pull back, let go','Pull down, let go').replace('Push forward','Push up').replace('Flick up or down','Flick left or right').replace('Flick forward','Flick up').replace(/^→$/,'↑'):s}};
let was0=260,V=null;
function spot(o,c){const live=aim&&G.phase==='live'&&BALL.st==='qb',a=live&&aimTarget(aim);if(!live||a[1]<QBP.pos[1]-1){mark.style.display='none';return}
 V=V||c.position.clone();const at=(y)=>{V.set(G.los+a[1],y,a[0]-12.5).project(c);return[(V.x+1)/2*o.W,(1-V.y)/2*o.H]},[x,y]=at(0),h=Math.max(26,y-at(3.4)[1]);
 mark.style.display='block';mark.style.transform=`translate(${x.toFixed(1)}px,${(y-h).toFixed(1)}px)`;mark.style.height=h.toFixed(1)+'px';const n=Math.round(a[1]),t=n>0?n+' yd':'';if(mark.firstChild.textContent!==t)mark.firstChild.textContent=t;mark.firstChild.style.display=t?'':'none'}
})();
