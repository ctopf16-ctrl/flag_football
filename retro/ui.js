// Everything on top of the field: the score, picking a play, results and the menu. Few words, said plainly.
(function(){
const root=document.documentElement,IC={ // 11 x 11 bitmaps
 menu:['...........','..xxxxxxx..','..xxxxxxx..','...........','..xxxxxxx..','..xxxxxxx..','...........','..xxxxxxx..','..xxxxxxx..','...........','...........'],
 back:['......xx...','.....xxx...','....xxx....','...xxx.....','..xxx......','..xx.......','..xxx......','...xxx.....','....xxx....','.....xxx...','......xx...'],
 flip:['...x.......','..xxx......','.xxxxx.....','...x...x...','...x...x...','...x...x...','...x...x...','...x...x...','.....xxxxx.','......xxx..','.......x...'],
 bolt:['......xxx..','.....xxx...','....xxx....','...xxx.....','..xxxxxxx..','..xxxxxx...','.....xxx...','....xxx....','...xxx.....','...xx......','...x.......']};
const icon=n=>`<svg class="ic" viewBox="0 0 11 11" aria-hidden="true"><path d="${IC[n].map((l,y)=>[...l].map((c,x)=>c==='x'?`M${x} ${y}h1v1h-1z`:'').join('')).join('')}"/></svg>`,on=(e,v)=>$(e).classList.toggle('on',!!v);
const nice=s=>s.toLowerCase().replace(/(^|[\s(/-])([a-z])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\b(Rb|Qb|Rpo|Te)\b/g,m=>m.toUpperCase());
$('#gear').innerHTML=icon('menu');$('#chg').innerHTML=icon('back');$('#flip').innerHTML=icon('flip');$('#bul').innerHTML=icon('bolt');

// ---- what the shared rules call
window.ovOn=s=>{const e=$(s);return !!e&&e.classList.contains('on')};
window.toggleFS=()=>{try{if(document.fullscreenElement)document.exitFullscreen();else if(root.requestFullscreen)root.requestFullscreen().catch(()=>{})}catch(e){}};
const mobileFS=()=>{if(IS_TOUCH)try{(root.requestFullscreen?root.requestFullscreen():Promise.reject()).then(()=>screen.orientation&&screen.orientation.lock&&!QBV.on&&screen.orientation.lock('landscape').catch(()=>{})).catch(()=>{})}catch(e){}};
window.pushHist=o=>{if(!o)MK.hist.push(JSON.stringify(DRAFT))}; // the other versions leave the defenders' history empty too, and the defense has to play the same here
window.mkToast=window.renderVBar=window.closePick=window.sndLabels=window.syncTop=window.renderPanel=window.mkDraw=window.openSeason=window.openStudy=window.openMaker=window.closeMaker=()=>{};
window.setSpeed=i=>{SPI=i;save('fb_speed',SPI)};
// only the messages that explain why something didn't happen are worth reading
window.showMsg=t=>{const m=/NO RUSH/.test(t)?'No rusher, so the QB can’t run':/^TOO FAR/.test(t)?'Too far to hand off':/^PAST/.test(t)?'Too late to hand off':/^NO HANDOFF/.test(t)?'No runner on this play':'';if(m)say(m,1.6)};
let sayT=0,sayS='';const say=(s,t)=>{sayS=s;sayT=t};

// ---- score, down, first-time tips
const LAST={};const put=(q,h)=>{if(LAST[q]===h)return;LAST[q]=h;$(q).innerHTML=h};
const KNOW=load('fb_retro_tips',{}),learn=k=>{if((KNOW[k]||0)<2){KNOW[k]=(KNOW[k]||0)+1;save('fb_retro_tips',KNOW)}},need=k=>(KNOW[k]||0)<2;
const tx=s=>window.QBV&&QBV.on?QBV.tx(s).replace('Up and down to steer','Left and right to steer').replace('Right arrow','Up arrow'):s; // the controls turn with the camera
function tip(){const ph=G.phase,M=INPUT==='mouse';if(DEF.on)return DEF.tip(M,need('def'));if(ph==='pre'&&need('hike'))return M?'Space to hike':'Tap to hike';
 if(ph==='live'&&BALL.st==='qb'&&!aim){if(P.runners.length&&P.cat==='RUN')return need('hand')?M?'H to hand off':'Tap the runner to hand off':'';return need('throw')?M?'Press X, Y, Z or C to throw':'Pull back, let go to throw':''}
 if(ph==='run'&&need('run'))return M?'Up and down to steer, Space to juke':'Drag to steer or speed up, flick to juke';return''}
let was='',sh=0,sa=0,autoT=0,bigT=0;
window.UI={hud(dt){const ph=G.phase,play=['pre','live','air','run','dead'].includes(ph);on('#hud',play||ph==='call'||ph==='final');
  if(ph!==was){if(DEF.on){if(ph==='dead'){learn('def');result()}else if(ph==='pre')hush();was=ph}else{if(ph==='live')learn('hike');if(was==='live'&&ph==='air')learn('throw');if(was==='live'&&ph==='run'&&BALL.catchD===undefined&&CARRIER!=='Q')learn('hand');if(was==='run')learn('run');if(ph==='dead')result();if(ph==='pre'||ph==='title')hush();was=ph}}
  if(play||ph==='call'||ph==='final'){put('#score',ph==='final'?'':`<b id="sH"><i>YOU</i>${G.home}</b><b id="sA"><i>CPU</i>${G.away}</b><span>${G.ot?'OT':'<u>Q'+Math.min(4,G.q)+'</u>'+fmt(G.clock)}</span>`);if(G.home>sh&&$('#sH'))$('#sH').classList.add('up');if(G.away>sa&&$('#sA'))$('#sA').classList.add('up');sh=G.home;sa=G.away;
   put('#down',ph==='final'||ph==='dead'?'':G.mode==='pat'?'FOR '+G.patPts:['1ST','2ND','3RD','4TH'][G.down-1]+' & '+(G.line===70?'GOAL':Math.max(1,Math.ceil(35-G.los))))}
  $('#down').classList.toggle('last',G.mode!=='pat'&&G.down===4);
  sayT-=dt;const t=sayT>0?sayS:tx(tip());if(t)put('#tip',t);on('#tip',t);
  DEF.hud();$('#bul').hidden=!(!DEF.on&&ph==='live'&&BALL.st==='qb'&&INPUT==='touch'&&P.prog.length);on('#bul',aim?aim.bullet:nextBullet);
  if(bigT>0&&(bigT-=dt)<=0)hush();if(autoT>0&&(autoT-=dt)<=0)next()},paused:false};
$('#bul').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();unlockAudio();toggleBullet()});

// ---- results: a word or a number, then straight on to the next play
const big=(h,c,t)=>{const e=$('#big'),m=/^(<small>.*<\/small>)?(.*)$/.exec(h);e.className='on '+(c||'');e.innerHTML=`<div role="img" aria-label="${m[2]}">${m[1]||''}${[...m[2].toUpperCase()].map((l,i)=>l===' '?' ':`<span style="--i:${i}">${l}</span>`).join('')}</div>`;bigT=t||0},hush=()=>{on('#big',0);bigT=0};
function result(){if(DEF.on)return DEF.result(big);const p=pending,pat=G.mode==='pat';if(flash>0)return big(pat?'Good':'Touchdown',pat?'w flag':'td');if(!p)return;if(pat)return big('No good','w');
 if(p.type==='gain'){const g=Math.round(p.X-G.los),fd=G.line===35&&p.X>=35;return big((fd?'<small>1st down</small>':'')+(g>0?'+'+g:g<0?'−'+-g:'No gain'),fd?'flag':g===0?'w':g<0?'bad':'')}
 big({inc:'Incomplete',int:'Intercepted',safety:'Safety'}[p.type]||'Sacked','w bad')}
let last=null;const next=()=>{autoT=0;const b=$('#bBtns').lastElementChild;if(b)b.click()};
window.hideBanner=()=>{on('#banner',0);autoT=0};
window.banner=(t,s,btns)=>{if(G.phase!=='dead'&&G.phase!=='final')return;
 const B=$('#banner'),box=$('#bBtns');box.innerHTML='';let wait=0,labels=btns.map(b=>b[0]);
 if(G.phase==='final'){const w=G.home>G.away;big(`<small>${w?'You win':G.home<G.away?'You lose':'Tie game'}</small>${G.home}-${G.away}`,w?'flag':'');labels=['PLAY AGAIN']}
 else if(/^TOUCHDOWN/.test(t)&&btns.length===2)labels=['1 PT','2 PT'];
 else if(DEF.banner(t,s)){const d=DEF.banner(t,s);big(d[0],d[1]);wait=d[2]}
 else if(/ BALL$/.test(t)){const m=s.match(/\+(\d)/);big(`<small>Away ball</small>${m?'+'+m[1]:/INTERCEPTED/.test(s)?'Picked off':'Stopped'}`,m?'':'w');wait=1.15}
 else if(/^HALF/.test(t)){big('Halftime','w');wait=1}
 else wait=(/^DIVING/.test(t)?1:/^INCOMPLETE/.test(t)?.6:.35)+(DEF.on?DEF.hold:0); // long enough to see him come up with it, or see the ball hit the turf
 btns.forEach(([l,f],i)=>{const b=document.createElement('button');b.className='go btn';b.textContent=labels[i];b.onclick=e=>{e.stopPropagation();unlockAudio();autoT=0;hush();f()};box.appendChild(b)});
 B.className='on'+(wait?' quiet':'');autoT=wait};
$('#banner').addEventListener('click',()=>{if(autoT>0&&DEF.skip()){unlockAudio();next()}}); // a tap skips ahead
// a press only counts on the panel it started on, not on one that opened under the finger. Clicks from the keyboard have detail 0
const panel=e=>e.target.closest&&e.target.closest('#call,#banner');let pressed=null;
document.addEventListener('pointerdown',e=>pressed=panel(e),true);
document.addEventListener('click',e=>{if(!e.detail)return;const p=panel(e),a=document.activeElement;if(p&&p!==pressed){e.stopPropagation();e.preventDefault()}if(a&&a.matches('button'))a.blur()},true); // so Space goes back to the game after a mouse click

// ---- picking a play
const TABS=[['PLAN','Plan'],['SHORT','Short'],['PASS','Pass'],['RUN','Run'],['MINE','Mine']];let tab='PLAN',sel=null,shown='',spot={};
const list=()=>tab==='PLAN'?GP.concat(GP2):tab==='SHORT'?GP3:tab==='MINE'?MINE:book().filter(p=>(p.cat==='RUN')===(tab==='RUN'));
const name=p=>nice(FLIPON&&!p.mine?flipText(p.name):p.name);
// each diagram is a 70 x 46 pixel picture, plotted dot by dot. In the QB view it's 70 x 58 and points up the screen, like the field
const DC=document.createElement('canvas');DC.width=70;DC.height=46;const DG=DC.getContext('2d');
function diag(p){const up=QBV.on,W_=70,H_=up?58:46,X=d=>Math.round((d+5.5)*2.5),V=d=>H_-1-Math.round((d+7)*2),at=(d,a)=>up?[clamp(Math.round(a*2.8),2,66),V(d)]:[X(d),clamp(Math.round(a*1.84),2,43)],g=DG,dot=(x,y,c,s)=>{g.fillStyle=c;g.fillRect(x,y,s||1,s||1)};
 const seg_=(a,b,f)=>{let[x,y]=a;const[x1,y1]=b,dx=Math.abs(x1-x),dy=-Math.abs(y1-y),sx=x<x1?1:-1,sy=y<y1?1:-1;let e=dx+dy;for(let n=0;n<200;n++){f(x,y);if(x===x1&&y===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x+=sx}if(e2<=dx){e+=dx;y+=sy}}};
 DC.width=W_;DC.height=H_;for(let i=0;i<6;i++){g.fillStyle=i%2?'#3f436c':'#34385e';if(up)g.fillRect(0,V(i*5-5),W_,10);else g.fillRect(i*13,0,13,H_)}
 g.fillStyle='#7076a6';for(const d of[5,10,15,20])for(let n=1;n<(up?W_:H_);n+=4)up?g.fillRect(n,V(d),2,1):g.fillRect(X(d),n,1,2);g.fillStyle='#e8f0ff';up?g.fillRect(0,V(0),W_,1):g.fillRect(X(0),0,1,H_);
 for(const shade of[1,0])IDS.forEach(i=>{const a=p.paths[i];if(!a||!a.pts.length)return;let q=[p.pos[i]].concat(a.pts);if(!a.stop)q=extend(q.map(z=>z.slice()),2.5,20.5);q=q.map(z=>at(Math.min(20.5,z[1]),z[0]));const c=shade?'#12142e':COLORS[i],f=(x,y)=>dot(x+shade,y+shade,c,2);
  for(let k=1;k<q.length;k++)seg_(q[k-1],q[k],f);
  const b=q[q.length-1],z=q[q.length-2],an=Math.atan2(b[1]-z[1],b[0]-z[0]),r=(t,l)=>[Math.round(b[0]+Math.cos(an+t)*l),Math.round(b[1]+Math.sin(an+t)*l)];
  if(a.stop)seg_(r(1.57,3),r(-1.57,3),f);else{seg_(r(2.4,5),b,f);seg_(r(-2.4,5),b,f)}});
 IDS.concat('Q').forEach(i=>{const q=at(p.pos[i][1],p.pos[i][0]),x=q[0]-2,y=q[1]-2,c=i==='Q'?'#fff':COLORS[i];g.fillStyle='#05071c';g.fillRect(x-1,y,7,5);g.fillRect(x,y-1,5,7);g.fillStyle=c;g.fillRect(x,y,5,5);dot(x+1,y+1,'#ffffff',1)});
 return`<img src="${DC.toDataURL()}" alt="" draggable="false">`}
window.toCall=()=>{G.phase='call';hideBanner();on('#preBar',0);if(tab==='MINE'&&!MINE.length)tab='PLAN';const L=list();if(!L.some(p=>p.id===sel))sel=(L.find(p=>p.id===last)||L[0]||{}).id;
 const key=[tab,QBV.on,FLIPON,L.map(p=>p.id).join(),JSON.stringify(VSEL)].join('|'),C=$('#cards');
 $('#tabs').innerHTML='<div>'+TABS.filter(t=>t[0]!=='MINE'||MINE.length).map(([k,t])=>`<button data-t="${k}" class="${k===tab?'on':''}">${t}</button>`).join('')+`</div><button class="ib${FLIPON?' on':''}" data-f="1" aria-label="Flip plays">${icon('flip')}</button>`;
 if(key!==shown){shown=key;C.innerHTML=L.map(p=>`<button class="play" data-p="${esc(p.id)}">${diag(withVars(p))}<b${name(p).length>16?' class="long"':''}>${esc(name(p))}</b></button>`).join('')}
 on('#call',1);C.scrollLeft=spot[tab]||0;mark(true)};
function mark(){const C=$('#cards');C.querySelectorAll('.play').forEach(b=>{const m=b.dataset.p===sel&&(INPUT==='mouse'||sel===last);b.classList.toggle('sel',m);if(b.dataset.p===sel){const l=b.offsetLeft-C.offsetLeft;if(l<C.scrollLeft+8)C.scrollLeft=l-16;else if(l+b.offsetWidth>C.scrollLeft+C.clientWidth-8)C.scrollLeft=l+b.offsetWidth-C.clientWidth+16}})}
$('#cards').addEventListener('scroll',()=>spot[tab]=$('#cards').scrollLeft);
$('#cards').addEventListener('wheel',e=>{if(!e.deltaX){$('#cards').scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});
$('#cards').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b){unlockAudio();beep(620,.04);startPlay(b.dataset.p)}});
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;unlockAudio();beep(520,.03);if(b.dataset.f)FLIPON=!FLIPON;else tab=b.dataset.t;toCall()});
window.startPlay=id=>{const p=allPlays().find(q=>q.id===id);if(!p)return;sel=last=id;nextBullet=false;setupPlay(withVars(p));on('#call',0);hush();G.phase='pre';on('#preBar',1)};
window.snap=()=>{if(G.phase!=='pre'||UI.paused)return;on('#preBar',0);G.phase='live';T=0;SFX.hut()};
$('#chg').onclick=()=>toCall();$('#flip').onclick=()=>{const p=allPlays().find(q=>q.id===last);if(!p)return;FLIPON=!FLIPON;beep(520,.03);setupPlay(withVars(p),true)}; // same coverage and rush, only the play turns around
const onBtn=e=>(e.key==='Enter'||e.key===' ')&&document.activeElement&&document.activeElement.matches('button:focus-visible,a:focus-visible');
window.addEventListener('keyup',e=>{if(e.key===' '&&(UI.paused||onBtn(e)))e.stopImmediatePropagation()},true); // the rules cancel Space on release, which would cancel the button too
window.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const go=e.key==='Enter'||e.key===' ';
 if(UI.paused){e.stopImmediatePropagation();if(e.key==='Escape')sheet(false);return}
 if(e.key==='Escape'&&G.phase!=='pre'&&!e.repeat){e.stopImmediatePropagation();return sheet(true)}
 if(onBtn(e))return e.stopImmediatePropagation();
 if(G.phase==='title'&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();e.stopImmediatePropagation();unlockAudio();setLvl(DIFFI+(e.key==='ArrowRight'?1:-1));return beep(600,.04)}
 if(G.phase==='title'&&go&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();return $('#start').click()}
 if(G.phase!=='call'||ovOn('#banner'))return;const L=list(),i=L.findIndex(p=>p.id===sel),d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
 if(go){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat&&sel){unlockAudio();startPlay(sel)}}
 else if(d&&L[i+d]){e.preventDefault();INPUT='mouse';sel=L[i+d].id;mark()}
 else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();const T_=TABS.filter(t=>t[0]!=='MINE'||MINE.length).map(t=>t[0]);tab=T_[(T_.indexOf(tab)+(e.key==='ArrowUp'?T_.length-1:1))%T_.length];sel=null;toCall()}},true);

// ---- title and menu
const lvl=()=>$('#lvl').innerHTML=seg('d',['Rookie','Pro','All-Pro'],DIFFI),setLvl=i=>{DIFFI=clamp(i,0,2);save('fb_diff',DIFFI);TUNE=DIFF[DIFFI];lvl()};
$('#lvl').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b){unlockAudio();setLvl(+b.dataset.i);beep(600,.04)}});
UI.showTitle=()=>{lvl();hideBanner();hush();on('#call',0);on('#preBar',0);G.phase='title';on('#title',1)};
$('#start').onclick=()=>{unlockAudio();mobileFS();on('#title',0);sh=sa=0;newGame()};
const seg=(k,opts,cur)=>`<div class="seg">${opts.map((o,i)=>`<button data-k="${k}" data-i="${i}" class="${i===cur?'on':''}">${o}</button>`).join('')}</div>`;
function sheet(open){UI.paused=open;on('#sheet',open);if(!open)return;PTRS.clear();aim=null;aimHold=0;steer=0; // letting go behind the menu must not throw
 const M=INPUT==='mouse',game=G.phase!=='title';
 const keys=DEF.on?DEF.keys(M):M?[['Hike','Space'],['Throw','X Y Z C, or drag'],['Bullet','B'],['Hand off','H'],['Move, steer','Arrows'],['Juke','Space'],['Burst','Right arrow'],['Fullscreen','F']]:[['Hike','Tap'],['Throw','Pull back, let go'],['Bullet','Bolt button'],['Hand off','Tap the runner'],['QB run','Push forward'],['Steer','Drag'],['Juke','Flick up or down'],['Burst','Flick forward']];
 $('#sheet').innerHTML=`<div class="sh"><div class="row">Level${seg('d',['Rookie','Pro','All-Pro'],DIFFI)}</div><div class="row">Speed${seg('s',['Full','3/4','1/2'],SPI)}</div><div class="row">Defense${seg('p',['Play it','Skip it'],DEF.play?0:1)}</div><div class="row">Sound${seg('n',['All','Effects','Off'],SND.m&&SND.s?0:SND.s?1:2)}</div><div class="keys">${keys.map(([a,b])=>`<div>${a}<span>${tx(b)}</span></div>`).join('')}</div><div class="act">${game?'<button class="go alt" data-k="q">QUIT</button>':''}<button class="go" data-k="x">${game?'RESUME':'DONE'}</button></div></div>`}
$('#gear').onclick=()=>{unlockAudio();sheet(true)};
$('#sheet').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(e.target.id==='sheet')return sheet(false);if(!b)return;const k=b.dataset.k,i=+b.dataset.i;
 if(k==='x')return sheet(false);if(k==='q'){sheet(false);return UI.showTitle()}
 if(k==='d')setLvl(i);else if(k==='s')setSpeed(i);else if(k==='p')DEF.play=!i;else setSnd(i===0?1:0,i<2?1:0);beep(600,.04);sheet(true)});
})();
