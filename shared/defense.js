// Playing defense, for League Night, Flag Bowl '94, City Club and Beach Bowl. When the other team gets the ball they really play their
// drive: their quarterback reads the field, throws, hands off and scrambles, and you run one of the five defenders. Drag to move him,
// let go and he stands still. Everybody else is played by the shared rules in ../3d/engine.js; this file only steps in while DEF.on is
// true. Positions are the rules' own: [across the field, downfield from the line of scrimmage].
(function(){
// your teammates and their quarterback at each level. It gets harder the other way round from offense: slower friends, a sharper passer
const TEAM=[{dsp:[6.8,7.3],rush:2.7,acc:22,lungeR:1.9,downT:.65,lag:.85,smart:true,eyes:false,bite:.8,pr:.22,rushP:.7,intM:1.5},
 {dsp:[6.6,7.1],rush:2.9,acc:20,lungeR:1.8,downT:.75,lag:1,smart:true,eyes:false,bite:1,pr:.26,rushP:.68,intM:1.1},
 {dsp:[6.4,6.9],rush:3.2,acc:19,lungeR:1.7,downT:.8,lag:1.15,smart:true,eyes:false,bite:1.15,pr:.3,rushP:.65,intM:.9}].map((t,i)=>Object.assign({},DIFF[i],t,{cov:null}));
const FOE=[{first:1.35,read:.6,err:2.3,open:2.7,juke:.08,legs:-.32},{first:1.1,read:.48,err:1.7,open:2.3,juke:.14,legs:-.18},{first:.9,read:.38,err:1.15,open:2,juke:.22,legs:-.05}];
const MINE=[{top:7.7,rush:7.4},{top:7.5,rush:7.1},{top:7.3,rush:6.9}]; // how fast you are, and how fast when you rush the passer
const PLAYING=['pre','live','air','run'],D=window.DEF={on:false,hold:.45,skip:()=>!(D.on&&pending),me:null,stick:[0,0],get play(){return load('fb_playd',1)!==0},set play(v){save('fb_playd',v?1:0)}};
let ptr=null,wait=0,boost=0,boostCD=0,qb=null,run=null,why='',swat=false,stats0=null,keptR=false,kbOn=false,swapped=false,sfx0=null;
const isR=()=>D.me===RUSH,behind=()=>BALL.st==='qb'&&!CARRIER,mates=()=>DEFS.concat(RUSH&&RUSH.active?[RUSH]:[]);
D.key=o=>{o=o||D.me;return o===RUSH?'R':'D'+DEFS.indexOf(o)};

// ---- who is on the field. The same ten people play both ways, so each one trades places with someone on the other side and takes his
// shirt, his face and whatever sweat he has worked up with him. Nobody changes on screen; they only get a new job
const PAIRS=[['X','D0'],['Y','D1'],['Z','D2'],['C','D3'],['Q','D4']],BODYKEYS=['b','x','z','vx','vz','sp','h','px','pz'];let rush0=null;
function swap(v){if(swapped===v||!window.SCENE||!SCENE.dbg)return;swapped=v;const S=SCENE.dbg.slot;
 PAIRS.forEach(([a,d])=>{const A=S(a),B=S(d);BODYKEYS.forEach(k=>{const t=A[k];A[k]=B[k];B[k]=t});[A,B].forEach(o=>{o.g=null;o.o=null;o.mv=null;o.carrying=0;o.dead=0;o.jump=0;o.soft=0})});
 const R=S('R'),f=R.b.f;R.g=null;R.o=null;R.mv=null;if(v){const q=S('D4').b.f;rush0={style:f.style,num:f.num,stubble:f.stubble,col:f.col};f.style=q.style;f.num=q.num;f.stubble=q.stubble;f.col=q.col}else if(rush0){Object.assign(f,rush0);rush0=null}
 SCENE.dbg.act.forEach(A=>{if(/^([QXYZC]|R|D\d)$/.test(A.k)&&Math.abs(A.x-G.los)>24){A.x=G.los+(A.D?9:-7);A.z=(Math.random()-.5)*12;A.vx=A.vz=0;A.b.fresh=1}})}

// ---- sounds: a sack or a pick is good news now, a touchdown isn't
function tune(v){if(v&&!sfx0){sfx0={int:SFX.int,td:SFX.td,pat:SFX.pat,sack:SFX.sack};const s=sfx0,yes=()=>{SFX.first();cheer(.9,1.8)};SFX.int=()=>{SFX.catch();yes()};SFX.sack=()=>{s.sack.call(SFX);cheer(.9,1.8)};SFX.td=SFX.pat=()=>SFX.away(7)}
 else if(!v&&sfx0){Object.assign(SFX,sfx0);sfx0=null}}

// ---- the drive
const cpu0=window.cpuDrive;window.cpuDrive=pre=>{if(!D.play||G.practice||G.season)return cpu0(pre);D.on=true;stats0=G.stats;G.stats=Object.assign({},G.stats);D.me=null;
 G.mode='normal';G.los=5;G.down=1;G.line=35;SFX.whistle(1);banner('DEFENSE',pre||'',[['DEFENSE ▶',()=>{tune(true);line(true)}]])};
function leave(){if(!D.on)return;D.on=false;D.me=null;drop();tune(false);if(stats0)G.stats=stats0;stats0=null;TUNE=DIFF[DIFFI];steer=0;runPush=0;D.stick=[0,0]}
const drop=()=>{ptr=null;D.stick=[0,0];kbOn=false};
// Defense was switched off in the menu while they had the ball: the rest of the drive is played out for you
function sim(){if(G.mode==='pat'){if(Math.random()<.6)G.away+=G.patPts;G.mode='normal';return over('',useClock(8))}
 leave();swap(false);pending=null;G.phase='dead';cpu0()}
function line(first){ // they pick a play and line up. They go when they're set, or as soon as you tap Space
 if(!D.play)return sim();
 hideBanner();swap(true);TUNE=TEAM[DIFFI];swat=false;D.pick=false;boost=boostCD=0;const wantRun=Math.random()<(G.mode==='pat'?.2:G.down===4?.12:.3);
 const L=ALLGP.concat(PLAYS).filter(p=>(p.cat==='RUN')===wantRun&&(wantRun?p.runners.length:p.prog.length)),p=pick(L),a=VSEL,b=FLIPON;VSEL={};FLIPON=Math.random()<.5;const q=withVars(p);VSEL=a;FLIPON=b;setupPlay(q);
 const f=FOE[DIFFI];qb={next:f.first*rand(.85,1.25),i:0,cool:rand(0,.5)};run={t:0,to:0,cd:.5};
 let best=null,bd=1e9;DEFS.forEach(d=>{const s=Math.abs(d.pos[0]-12.5)*.6+Math.abs(d.pos[1]-6);if(s<bd){bd=s;best=d}});D.me=keptR&&RUSH.active?RUSH:best;
 wait=first?3.4:2.85;$('#call').classList.remove('on');$('#preBar').classList.remove('on');G.phase='pre'}
const next0=window.nextPlay;window.nextPlay=()=>{if(!D.on)return next0();hideBanner();const p=pending;pending=null;if(!p)return line();const live=Math.round(T);let c;
 if(p.type==='td'){G.mode='pat';G.patPts=Math.random()<.7?1:2;G.los=G.patPts===1?65:58;G.down=1;G.line=70;return line()}
 if(G.mode==='pat'){if(p.type==='patgood')G.away+=G.patPts;G.mode='normal';return over(p.type==='patgood'?'':'No good',useClock(8))}
 if(p.type==='int')return over('Picked off',useClock(10+live));
 if(p.type==='safety'){G.home+=2;return over('Safety',useClock(20+live))}
 if(p.type==='inc')c=useClock(6+live);else{c=useClock(20+live);G.los=clamp(p.X,.5,69.5)}
 if(G.line===35&&G.los>=35){G.down=1;G.line=70}else if(++G.down>4)return over('Stopped',c);
 if(c.over||c.half)return over('',c);line()};
function over(w,c){ // your ball, halftime or the end of the game
 G.los=5;G.down=1;G.line=35;const mine=()=>{hideBanner();leave();swap(false);toCall()};
 if(c.over){leave();swap(false);return final()}
 if(c.half){SFX.whistle(2);return banner('HALFTIME',scoreLine(),[['YOUR BALL ▶',mine]])}
 banner('YOUR BALL',w,[['YOUR BALL ▶',mine]])}
const td0=window.touchdown;window.touchdown=()=>{if(!D.on)return td0();if(G.phase==='dead')return;G.phase='dead';flash=1.2;SFX.td();
 if(G.mode==='pat')pending={type:'patgood'};else{pending={type:'td'};G.away+=6}setTimeout(()=>{if(D.on)banner(G.mode==='pat'?'GOOD!':'TOUCHDOWN!',scoreLine(),[['NEXT ▶',nextPlay]],true)},900)};
const new0=window.newGame;window.newGame=()=>{leave();swap(false);new0()};

// ---- their quarterback
function lookAt(id){const r=OFF[id];if(!r||r.state==='down'||T<r.delay+.2)return null;const b=dist(QBP.pos,r.pos)>8&&Math.random()<.35,to=leadSpot(r,b);if(to[0]<.4||to[0]>FW-.4||to[1]>G.goalD+9)return null;
 const t=ballArc(QBP.pos,to,b).T;let open=9;DEFS.forEach(d=>{if(d.state==='down')return;const k=Math.min(t,.4),q=[d.pos[0]+d.vel[0]*k,d.pos[1]+d.vel[1]*k];open=Math.min(open,dist(q,to)-Math.max(0,t-.5)*4.5+(d.turned&&d.vel[1]>2?.4:0))});
 return{id,b,to,open,val:open+Math.min(14,to[1])*.05}}
function throwIt(o){const e=FOE[DIFFI].err,hot=RUSH.active&&dist(RUSH.pos,QBP.pos)<2.6||isR()&&dist(D.me.pos,QBP.pos)<3.2?1.6:1,m=(.15+.03*dist(QBP.pos,o.to))*e*hot*Math.sqrt(Math.random())*1.5,a=Math.random()*6.283;
 throwBall([clamp(o.to[0]+Math.cos(a)*m,.1,FW-.1),Math.min(G.goalD+9.5,o.to[1]+Math.sin(a)*m)],o.b,o.id)}
function passer(){if(G.phase!=='live'||BALL.st!=='qb')return;const f=FOE[DIFFI],rsh=RUSH.active&&RUSH.state!=='down'?dist(RUSH.pos,QBP.pos):99,heat=rsh<2.9;
 if(P.cat==='RUN'&&P.runners.length&&T<2.4){const id=P.runners.filter(canHand).sort((a,b)=>dist(OFF[a].pos,QBP.pos)-dist(OFF[b].pos,QBP.pos))[0];if(id&&T>.25&&(dist(OFF[id].pos,QBP.pos)<1.7||T>1))giveTo(id);if(id||T<1)return}
 if(T<qb.next&&!heat)return;
 const all=IDS.map(lookAt).filter(Boolean),best=all.sort((a,b)=>b.val-a.val)[0];
 if(heat||T>3.9+qb.cool){ // out of time: the best he has, his legs, or out of bounds
  if(qb.hot==null)qb.hot=T+rand(.05,.3);if(T<qb.hot)return;
  if(best&&best.open>.7)return throwIt(best);if(G.rushOn&&heat&&Math.random()<.45)return tryScramble(null);
  if(T>qb.hot+.35)return Math.random()<.6?throwBall([Math.random()<.5?-2.5:FW+2.5,8],false):best?throwIt(best):tryScramble(null);return}
 const id=P.prog.length?P.prog[qb.i++%P.prog.length]:null,o=all.find(q=>q.id===id);qb.next=T+f.read*rand(.8,1.2);
 if(o&&o.open>f.open-Math.max(0,T-1.6)*.55)throwIt(o)}
// ---- whoever has the ball: he runs to daylight, steps around the first man there and turns it on in the open
function runner(c){run.t-=DT;run.cd-=DT;const foes=mates().filter(d=>d.state!=='down'&&d.state!=='up');runPush=FOE[DIFFI].legs;
 if(run.t<=0){run.t=.09;let bs=-1e9;[-1,-.65,-.3,0,.3,.65,1].forEach(l=>{const vx=l*6.2,vy=Math.sqrt(56-vx*vx);let s=vy*.42-Math.abs(l-steer)*.25;
   for(const t of[.3,.6,.95]){const x=c.pos[0]+vx*t,y=c.pos[1]+vy*t;if(x<1)s-=(1-x)*2.2;if(x>FW-1)s-=(x-FW+1)*2.2;foes.forEach(d=>{const q=Math.hypot(d.pos[0]+d.vel[0]*t*.55-x,d.pos[1]+d.vel[1]*t*.55-y);if(q<2.6)s-=(2.6-q)*(t<.5?1.7:1.1)})}
   s+=rand(-.25,.25);if(s>bs){bs=s;run.to=l}});
  const near=foes.filter(d=>d.pos[1]>c.pos[1]-.6).map(d=>[dist(d.pos,c.pos),d]).sort((a,b)=>a[0]-b[0])[0];
  if(near&&near[0]<2.3&&run.cd<=0&&jukeCD<=0&&Math.random()<FOE[DIFFI].juke*2){run.cd=rand(.7,1.5);const s=c.pos[0]-near[1].pos[0];let d=Math.abs(s)>.2?Math.sign(s):run.to<0?-1:1;if(c.pos[0]<1.8)d=1;if(c.pos[0]>FW-1.8)d=-1;doJuke(d)}
  else if((!near||near[0]>4.5)&&burstCD<=0&&T>CARRY_T+.5&&Math.random()<.05)doBurst()}
 steer+=(run.to-steer)*.16}
const car0=window.stepCarrier;window.stepCarrier=c=>{if(D.on)runner(c);car0(c)};

// ---- your defender
function move(d){const s=D.stick,m=Math.min(1,len(s)),L=MINE[DIFFI];let top=L.top;if(isR()&&behind())top=Math.min(L.rush,3.4+T*2.1);if(boost>0)top*=1.2;
 drive(d,m>.05?mul(s,top):[0,0],m>.05?boost>0?46:36:32);d.turned=m>.05;d.face=d.vel[1]>.5?1:-1;hold(d)}
function hold(d){const x=d.pos[0],y=d.pos[1];d.pos[0]=clamp(x,.35,FW-.35);d.pos[1]=Math.min(y,G.goalD+9.5);if(d.pos[0]!==x)d.vel[0]=0;
 const lo=G.phase==='pre'?isR()?Math.min(7,G.goalD+5):1:!isR()&&behind()?.4:-30;if(d.pos[1]<lo){d.pos[1]=lo;if(d.vel[1]<0)d.vel[1]=0}} // only the rusher may cross the line before the ball is gone
function meStep(d){if(d.lungeCD>0)d.lungeCD-=DT;if(d.touchCD>0)d.touchCD-=DT;
 if(d.state==='down'){d.t-=DT;d.vel=[0,0];d.moving=false;if(d.t<=0){d.state='up';d.t=.14}return}
 if(d.state==='up'){d.t-=DT;drive(d,[0,0],30);if(d.t<=0){d.state='go';d.lungeCD=.2}return}
 if(d.state==='lunge'){lungeStep(d);if(d.state==='down')d.t=Math.min(d.t,.5);hold(d);return}
 move(d);if(BALL.st==='air'){if(d.arr==null&&dist(d.pos,BALL.to)<.95)d.arr=T;return}
 const g=CARRIER?carrierObj():behind()&&isR()?QBP:null;if(g&&d.touchCD<=0&&dist(d.pos,g.pos)<1&&!escBlocks(d,g.pos)){d.touchCD=.2;if(Math.random()<(juke>0&&CARRIER?.25:.8))pullFlag(d,g)}}
const step0=window.stepDef;window.stepDef=(d,r)=>D.on&&d===D.me?meStep(d):step0(d,r);
function dive(){const d=D.me;if(!d||G.phase==='pre'||d.state!=='go'||d.lungeCD>0)return;const s=D.stick;
 const g=CARRIER?carrierObj():BALL.st==='air'?{pos:BALL.to,vel:[0,0]}:isR()?QBP:null;if(g&&dist(g.pos,d.pos)<3.4)return startLunge(d,g);
 const u=len(s)>.2?unit(s):len(d.vel)>1?unit(d.vel):g?unit(sub(g.pos,d.pos)):null;if(u)startLunge(d,{pos:add(d.pos,mul(u,2.5)),vel:[0,0]})}
function dash(){if(!D.me||boostCD>0||G.phase==='pre')return;boost=.42;boostCD=1.15;SFX.burst();dust(D.me.pos,3)}
function change(o){const L=mates().filter(d=>d!==D.me&&d.state!=='down');if(!o){if(!L.length)return;
  if(G.phase==='pre'||behind()){const all=mates();o=all[(all.indexOf(D.me)+1)%all.length]}else{const to=CARRIER?carrierObj().pos:BALL.to;o=L.sort((a,b)=>dist(a.pos,to)-dist(b.pos,to))[0]}}
 if(!o||o===D.me)return;D.me=o;keptR=o===RUSH;boost=0;beep(700,.04)}
D.change=change;
// your man on the ball when it comes down: a pick if he was there first, otherwise a hand in the way
const catch0=window.resolveCatch;window.resolveCatch=()=>{const d=D.on&&D.me;if(d&&d.state!=='down'&&BALL.to[0]>=-.3&&BALL.to[0]<=FW+.3){const q=dist(d.pos,BALL.to),lay=d.state==='lunge';
  if(q<(lay?1.5:1.1)){const r=OFF[BALL.intended],first=d.arr!=null&&(r.arr==null||d.arr<=r.arr+.05),x=Math.random(),p=lay?.16:first?.38:.22;
   if(x<p){d.hasBall=true;d.pos=BALL.to.slice();SFX.int();shake=6;return endPlay('int',0,'INTERCEPTED!','')}
   if(x<p+(lay?.55:.36)){swat=true;return incomplete('')}}}
 catch0()};

// ---- every tick
const tick0=window.tick;window.tick=()=>{if(D.on){TUNE=TEAM[DIFFI];if(boost>0)boost-=DT;if(boostCD>0)boostCD-=DT;
  if(G.phase==='pre'){stickKeys();if(D.me)move(D.me);wait-=DT;if(wait<=0)snap()}else passer()}
 tick0()};
const kb0=window.kbTick;window.kbTick=()=>{if(D.on)stickKeys();else kb0()};
function stickKeys(){if(ptr)return;const x=keyDir(),y=(kRight()?1:0)-(kLeft()?1:0);if(x||y){const u=unit([x,y]);D.stick=[D.stick[0]+(u[0]-D.stick[0])*.35,D.stick[1]+(u[1]-D.stick[1])*.35];kbOn=true}else if(kbOn){D.stick=[0,0];kbOn=false}}

// ---- controls. Drag anywhere: the spot you drag from follows your finger, so a change of direction takes effect at once
const REACH=20,live=()=>D.on&&PLAYING.includes(G.phase)&&!(window.UI&&UI.paused);
document.addEventListener('pointerdown',e=>{if(!live()||e.target!==cv)return;e.preventDefault();e.stopPropagation();unlockAudio();if(e.pointerType==='mouse'&&e.button)return e.button===2?change():0;
 const[x,y]=cpos(e),t=performance.now();if(ptr){dive();return}ptr={id:e.pointerId,ax:x,ay:y,sx:x,sy:y,t,moved:false,trail:[[x,y,t]],flick:null};try{cv.setPointerCapture(e.pointerId)}catch(_){}},true);
document.addEventListener('pointermove',e=>{if(!ptr||ptr.id!==e.pointerId){if(live()&&e.target===cv)e.stopPropagation();return}e.stopPropagation();const p=ptr,[x,y]=cpos(e),t=performance.now();
 if(Math.hypot(x-p.sx,y-p.sy)>5)p.moved=true;let dx=x-p.ax,dy=y-p.ay;const l=Math.hypot(dx,dy);if(l>REACH*1.25){const k=1-REACH*1.25/l;p.ax+=dx*k;p.ay+=dy*k;dx=x-p.ax;dy=y-p.ay}
 const m=Math.hypot(dx,dy),k=m<4?0:clamp((m-2)/(REACH-6),0,1)/m;D.stick=[dy*k,dx*k];
 p.trail.push([x,y,t]);while(p.trail.length>2&&t-p.trail[0][2]>130)p.trail.shift();const o=p.trail[0],dt=(t-o[2])/1000;if(dt>.03){const vx=(x-o[0])/dt,vy=(y-o[1])/dt,v=Math.hypot(vx,vy);
  if(p.flick&&(v<200||vx*p.flick[0]+vy*p.flick[1]<0))p.flick=null;if(!p.flick&&v>520&&Math.hypot(x-o[0],y-o[1])>15){p.flick=[vx,vy];dash()}}},true);
function lift(e){if(!ptr||ptr.id!==e.pointerId)return;e.stopPropagation();const p=ptr;drop();if(e.type!=='pointerup'||p.moved||performance.now()-p.t>300||!live())return;
 if(G.phase==='pre'){const w=toWorld(p.sx,p.sy);let b=null,bd=3.4;mates().forEach(d=>{const q=dist(d.pos,w);if(q<bd){bd=q;b=d}});if(b)change(b)}else dive()}
document.addEventListener('pointerup',lift,true);document.addEventListener('pointercancel',lift,true);
window.addEventListener('blur',drop);
window.addEventListener('keydown',e=>{if(!live()||e.ctrlKey||e.metaKey||e.altKey||isTyping(e))return;const c=e.code,a=document.activeElement;if(/^(Escape|KeyF|KeyV)$/.test(c))return;
 if((c==='Space'||c==='Enter')&&a&&a.matches&&a.matches('button:focus-visible'))return;
 if(MOVE_KEYS.includes(c))KEYS[c]=true;else if(!e.repeat){unlockAudio();if(c==='Space'||c==='Enter'||c==='KeyJ')G.phase==='pre'?snap():dive();else if(c==='Tab'||c==='KeyE')change();else if(c==='KeyB'||/^Shift/.test(c))dash()}
 e.preventDefault();e.stopImmediatePropagation();setInput('mouse')},true);
let sw=null;window.addEventListener('DOMContentLoaded',()=>{const t0=UI.showTitle;UI.showTitle=()=>{leave();swap(false);t0()};
 const seg=document.createElement('div'),show=()=>seg.querySelectorAll('button').forEach(b=>{const s=(b.dataset.v==='1')===D.play;b.classList.toggle('on',s);b.setAttribute('aria-pressed',s)}),t1=UI.showTitle;
 seg.id='defSeg';seg.setAttribute('role','group');seg.setAttribute('aria-label','Defense');seg.innerHTML='<button data-v="1">Play defense</button><button data-v="0">Offense only</button>';($('#qbSeg')||$('#start')).after(seg);show();
 seg.addEventListener('click',e=>{const b=e.target.closest('button');if(b){unlockAudio();D.play=b.dataset.v==='1';beep(600,.04);show()}});UI.showTitle=()=>{t1();show()};$('#sheet').addEventListener('click',show); // the menu has the same switch
 // after the whistle the results panel lies over the field, so a finger that comes down again lands there. No magnifying glass there either
 const bn=$('#banner');let bt=null;bn.addEventListener('touchstart',e=>{if(e.target!==bn)return;if(e.cancelable)e.preventDefault();const t=e.changedTouches[0];bt=[t.clientX,t.clientY,performance.now()]},{passive:false});
 bn.addEventListener('touchend',e=>{const p=bt,t=e.changedTouches[0];bt=null;if(p&&e.target===bn&&performance.now()-p[2]<400&&Math.hypot(t.clientX-p[0],t.clientY-p[1])<14)bn.click()});
 const st=document.createElement('style');st.textContent='#dsw{position:absolute;left:var(--l);bottom:var(--b);width:auto;height:3.7rem;padding:0 1.1rem;pointer-events:auto}';document.head.appendChild(st);
 sw=document.createElement('button');sw.id='dsw';sw.className='ib';sw.hidden=true;sw.innerHTML='<span>Switch</span>';sw.setAttribute('aria-label','Switch defender');$('#hud').appendChild(sw);
 sw.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();unlockAudio();if(live())change()})});

// ---- what the menus and the field ask for
D.hud=()=>{if(D.on&&!D.play&&G.phase==='pre'&&!UI.paused){G.phase='dead';sim()}if(sw)sw.hidden=!(live()&&INPUT==='touch')};
D.tip=(M,first)=>{const ph=G.phase;if(!first)return'';if(ph==='pre')return M?'You have the marked defender. E to switch':'You have the marked defender. Tap another to switch';
 return ph==='live'||ph==='air'||ph==='run'?M?'Arrows to move, Space to dive':'Drag to move, tap to dive':''};
D.keys=M=>M?[['Move','Arrows, or drag'],['Dive','Space, or click'],['Burst','Shift'],['Switch','E'],['Fullscreen','F'],['Camera','V']]:[['Move','Drag'],['Stop','Let go'],['Dive for the flag','Tap'],['Burst','Quick flick'],['Switch','Switch button'],['Pick a defender','Tap one before the snap']];
D.result=big=>{const p=pending,pat=G.mode==='pat',mine=D.me&&(D.me.hasFlag||D.me.hasBall)?'<small>You got him</small>':'';if(flash>0)return big(pat?'Good':'Touchdown','w bad');if(!p)return;if(pat)return big('No good','w flag');
 if(p.type==='gain'){const g=Math.round(p.X-G.los),fd=G.line===35&&p.X>=35;return big((fd?'<small>1st down</small>':mine)+(g>0?'+'+g:g<0?'−'+-g:'No gain'),fd?'bad':g<=0?'w flag':'')}
 if(p.type==='inc')return big(swat?'Broken up':'Incomplete',swat?'w flag':'w');
 big({int:'Intercepted',safety:'Safety'}[p.type]||'Sacked','w flag')};
D.banner=(t,s)=>t==='DEFENSE'?['<small>Away ball</small>Defense','w',1.2]:t==='YOUR BALL'?[`<small>${s?'Your ball':'&nbsp;'}</small>${s||'Your ball'}`,'w',1.15]:null;
// keep your man in the picture. asp: shape of the screen, wk: yards across for each yard of h, A: him
D.frame=(g,asp,wk)=>{if(!D.on||!D.me||!PLAYING.includes(G.phase))return g;const A=SCENE.dbg.slot(D.key()),w=g.h*asp*wk*.5-3.2,dx=A.x-g.x,n=Math.min(16,Math.abs(dx)-w);return n>0?Object.assign({},g,{x:g.x+Math.sign(dx)*n*.55,h:Math.min(48,g.h+n*.9/(asp*wk))}):g};
// the arrow over his head
D.mark=(g,proj,W,H,time,col)=>{if(!D.on||!D.me||!PLAYING.includes(G.phase))return;const A=SCENE.dbg.slot(D.key()),r=clamp(H/34,10,18);let[x,y]=proj(A.x,2.35,A.z);y-=r*(1.2+.18*Math.sin(time*5));x=clamp(x,r*1.6,W-r*1.6);y=clamp(y,r*4.5,H-r*1.5);
 g.globalAlpha=1;g.beginPath();g.moveTo(x-r*.85,y-r*.7);g.lineTo(x+r*.85,y-r*.7);g.lineTo(x,y+r*.55);g.closePath();g.lineJoin='round';g.lineWidth=r*.42;g.strokeStyle='#0b0f14';g.stroke();g.fillStyle=col||'#ffd23f';g.fill()}
})();
