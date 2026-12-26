// Everything on top of the field: the score, picking a play, results and the menu. Few words, said plainly.
(function(){
const root=document.documentElement,IC={
 menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',back:'<path d="M15 5l-7 7 7 7"/>',flip:'<path d="M8 4v15M4 8l4-4 4 4M16 20V5M12 16l4 4 4-4"/>',bolt:'<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>'};
const icon=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`,on=(e,v)=>$(e).classList.toggle('on',!!v);
const nice=s=>s.toLowerCase().replace(/(^|[\s(/-])([a-z])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\b(Rb|Qb|Rpo|Te)\b/g,m=>m.toUpperCase());
$('#gear').innerHTML=icon('menu');$('#chg').innerHTML=icon('back');$('#flip').innerHTML=icon('flip');$('#bul').innerHTML=icon('bolt');

// ---- what the shared rules call
window.ovOn=s=>{const e=$(s);return !!e&&e.classList.contains('on')};
window.toggleFS=()=>{try{if(document.fullscreenElement)document.exitFullscreen();else if(root.requestFullscreen)root.requestFullscreen().catch(()=>{})}catch(e){}};
const mobileFS=()=>{if(IS_TOUCH)try{(root.requestFullscreen?root.requestFullscreen():Promise.reject()).then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})).catch(()=>{})}catch(e){}};
window.pushHist=o=>{if(!o)MK.hist.push(JSON.stringify(DRAFT))}; // the other versions leave the defenders' history empty too, and the defense has to play the same here
window.mkToast=window.renderVBar=window.closePick=window.sndLabels=window.syncTop=window.renderPanel=window.mkDraw=window.openSeason=window.openStudy=window.openMaker=window.closeMaker=()=>{};
window.setSpeed=i=>{SPI=i;save('fb_speed',SPI)};
// only the messages that explain why something didn't happen are worth reading
window.showMsg=t=>{const m=/NO RUSH/.test(t)?'No rusher, so the QB can’t run':/^TOO FAR/.test(t)?'Too far to hand off':/^PAST/.test(t)?'Too late to hand off':/^NO HANDOFF/.test(t)?'No runner on this play':'';if(m)say(m,1.6)};
let sayT=0,sayS='';const say=(s,t)=>{sayS=s;sayT=t};

// ---- score, down, first-time tips
const LAST={};const put=(q,h)=>{if(LAST[q]===h)return;LAST[q]=h;$(q).innerHTML=h};
const KNOW=load('fb_cityclub_tips',load('fb_blacktop_tips',{})),learn=k=>{if((KNOW[k]||0)<2){KNOW[k]=(KNOW[k]||0)+1;save('fb_cityclub_tips',KNOW)}},need=k=>(KNOW[k]||0)<2;
function tip(){const ph=G.phase,M=INPUT==='mouse';if(ph==='pre'&&need('hike'))return M?'Space to hike':'Tap to hike';
 if(ph==='live'&&BALL.st==='qb'&&!aim){if(P.runners.length&&P.cat==='RUN')return need('hand')?M?'H to hand off':'Tap the runner to hand off':'';return need('throw')?M?'Press X, Y, Z or C to throw':'Pull back, let go to throw':''}
 if(ph==='run'&&need('run'))return M?'↑ ↓ to steer, Space to juke':'Drag to steer, flick to juke';return''}
let was='',sh=0,sa=0,autoT=0,bigT=0;
window.UI={hud(dt){const ph=G.phase,play=['pre','live','air','run','dead'].includes(ph);on('#hud',play||ph==='call'||ph==='final');
  if(ph!==was){if(ph==='live')learn('hike');if(was==='live'&&ph==='air')learn('throw');if(was==='live'&&ph==='run'&&BALL.catchD===undefined&&CARRIER!=='Q')learn('hand');if(was==='run')learn('run');if(ph==='dead')result();if(ph==='pre'||ph==='title')hush();was=ph}
  if(play||ph==='call'||ph==='final'){put('#score',ph==='final'?'':`<b id="sH"><i>${G.home}</i></b><b id="sA"><i>${G.away}</i></b><span><i>${G.ot?'OT':'Q'+Math.min(4,G.q)+'&ensp;'+fmt(G.clock)}</i></span>`);if(G.home>sh&&$('#sH'))$('#sH').classList.add('up');if(G.away>sa&&$('#sA'))$('#sA').classList.add('up');sh=G.home;sa=G.away;
   const dn=ph==='final'||ph==='dead'?'':G.mode==='pat'?'For '+G.patPts:['1st','2nd','3rd','4th'][G.down-1]+' & '+(G.line===70?'Goal':Math.max(1,Math.ceil(35-G.los)));put('#down',dn&&`<i>${dn}</i>`)}
  sayT-=dt;const t=sayT>0?sayS:tip();if(t)put('#tip',t);on('#tip',t);
  $('#bul').hidden=!(ph==='live'&&BALL.st==='qb'&&INPUT==='touch'&&P.prog.length);on('#bul',aim?aim.bullet:nextBullet);
  if(bigT>0&&(bigT-=dt)<=0)hush();if(autoT>0&&(autoT-=dt)<=0)next()},paused:false};
$('#bul').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();unlockAudio();toggleBullet()});

// ---- results: a word or a number, then straight on to the next play
const big=(h,c,t)=>{const e=$('#big');e.className='on '+(/\d/.test(h.replace(/<small>.*?<\/small>/,''))?'num ':'')+(c||'');e.innerHTML=`<div>${h}</div>`;bigT=t||0},hush=()=>{on('#big',0);bigT=0};
function result(){const p=pending,pat=G.mode==='pat';if(flash>0)return big(pat?'Good':'Touchdown','w flag');if(!p)return;if(pat)return big('No good','w');
 if(p.type==='gain'){const g=Math.round(p.X-G.los),fd=G.line===35&&p.X>=35;return big((fd?'<small>1st down</small>':'')+(g>0?'+'+g:g<0?'−'+-g:'No gain'),fd?'flag':g===0?'w':g<0?'bad':'')}
 big({inc:'Incomplete',int:'Intercepted',safety:'Safety'}[p.type]||'Sacked','w bad')}
let last=null;const next=()=>{autoT=0;const b=$('#bBtns').lastElementChild;if(b)b.click()};
window.hideBanner=()=>{on('#banner',0);autoT=0};
window.banner=(t,s,btns)=>{if(G.phase!=='dead'&&G.phase!=='final')return;
 const B=$('#banner'),box=$('#bBtns');box.innerHTML='';let wait=0,labels=btns.map(b=>b[0]);
 if(G.phase==='final'){const w=G.home>G.away;big(`<small>${w?'You win':G.home<G.away?'You lose':'Tie game'}</small>${G.home}–${G.away}`,w?'flag':'');labels=['Play again']}
 else if(/^TOUCHDOWN/.test(t)&&btns.length===2)labels=['+1','+2'];
 else if(/ BALL$/.test(t)){const m=s.match(/\+(\d)/);big(`<small>Away ball</small>${m?'+'+m[1]:/INTERCEPTED/.test(s)?'Picked off':'Stopped'}`,m?'':'w');wait=1.15}
 else if(/^HALF/.test(t)){big('Halftime','w');wait=1}
 else wait=/^DIVING/.test(t)?1:/^INCOMPLETE/.test(t)?.6:.35; // long enough to see him come up with it, or see the ball hit the ground
 btns.forEach(([l,f],i)=>{const b=document.createElement('button');b.className='go btn';b.innerHTML=`<span>${labels[i]}</span>`;b.onclick=e=>{e.stopPropagation();unlockAudio();autoT=0;hush();f()};box.appendChild(b)});
 B.className='on'+(wait?' quiet':'');autoT=wait};
$('#banner').addEventListener('click',()=>{if(autoT>0){unlockAudio();next()}}); // a tap skips ahead
// a press only counts on the panel it started on, not on one that opened under the finger. Clicks from the keyboard have detail 0
const panel=e=>e.target.closest&&e.target.closest('#call,#banner');let pressed=null;
document.addEventListener('pointerdown',e=>pressed=panel(e),true);
document.addEventListener('click',e=>{if(!e.detail)return;const p=panel(e),a=document.activeElement;if(p&&p!==pressed){e.stopPropagation();e.preventDefault()}if(a&&a.matches('button'))a.blur()},true); // so Space goes back to the game after a mouse click

// ---- picking a play
const TABS=[['PLAN','Plan'],['SHORT','Short'],['PASS','Pass'],['RUN','Run'],['MINE','Mine']];let tab='PLAN',sel=null,shown='',spot={};
const list=()=>tab==='PLAN'?GP.concat(GP2):tab==='SHORT'?GP3:tab==='MINE'?MINE:book().filter(p=>(p.cat==='RUN')===(tab==='RUN'));
const name=p=>nice(FLIPON&&!p.mine?flipText(p.name):p.name);
const MARK={X:'#ff8c1a',Y:'#c46bf2',Z:'#25cdbb',C:'#f3ead6'}; // his letter's colour, as it goes down on black
// the cards are cut from the same black grass as the field
(()=>{const c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d');let r=5;const rn=()=>(r=r*16807%2147483647)/2147483647;g.fillStyle='#15171b';g.fillRect(0,0,160,160);g.lineCap='round';
 for(let i=0;i<1500;i++){const x=rn()*160,y=rn()*160,l=4+rn()*8,a=-1.57+(rn()-.5)*1.5,v=rn();g.strokeStyle=v<.62?`rgba(3,4,6,${.4+rn()*.5})`:`rgba(150,172,160,${.05+rn()*.17})`;g.lineWidth=.8+rn()*.8;for(const ox of[0,x<12?160:-160])for(const oy of[0,y<12?160:-160]){if(ox&&x>12&&x<148||oy&&y>12&&y<148)continue;g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l);g.stroke()}}
 root.style.setProperty('--grass',`url(${c.toDataURL()})`)})();
// a play the way you'd spray it on the field: a soft halo, a loaded brush stroke that wobbles, a dry streak on top and a few spots of paint
function diag(p){const k=10,x0=-6,w=(22-x0)*k,X=d=>(d-x0)*k,Y=a=>a*k*.76,h=25*k*.76;let r=7;for(const c of String(p.id))r=(r*31+c.charCodeAt(0))%2147483647;const rn=()=>(r=(r*16807)%2147483647)/2147483647-.5,n1=v=>v.toFixed(1);
 const hand=(q,j)=>{let s='M'+n1(q[0][0])+' '+n1(q[0][1]);for(let i=1;i<q.length;i++){const[a,b]=[q[i-1],q[i]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/34));for(let m=1;m<=n;m++){const t=m/n,e=m===n?j*.5:j;s+=`Q${n1(a[0]+(b[0]-a[0])*(t-.5/n)+rn()*j)} ${n1(a[1]+(b[1]-a[1])*(t-.5/n)+rn()*j)} ${n1(a[0]+(b[0]-a[0])*t+rn()*e)} ${n1(a[1]+(b[1]-a[1])*t+rn()*e)}`}}return s};
 let s=`<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><g fill="none" stroke="#f3ead6"><path d="${hand([[X(0),-4],[X(0),h+4]],4)}" stroke-opacity=".6" stroke-width="4"/>`;
 for(const d of[5,10,15,20])s+=`<path d="${hand([[X(d),-4],[X(d),h+4]],3)}" stroke-opacity=".13" stroke-width="2.5"/>`;s+='</g><g fill="none" stroke-linecap="round" stroke-linejoin="round">';
 IDS.forEach(i=>{const a=p.paths[i];if(!a||!a.pts.length)return;let q=[p.pos[i]].concat(a.pts);if(!a.stop)q=extend(q.map(z=>z.slice()),2.5,20.5);q=q.map(z=>[X(Math.min(20.2,z[1])),Y(z[0])]);const b=q[q.length-1],c=q[q.length-2],an=Math.atan2(b[1]-c[1],b[0]-c[0]),e=(t,l)=>[b[0]+Math.cos(an+t)*l,b[1]+Math.sin(an+t)*l],col=MARK[i]||'#f3ead6';
  const d=hand(q,4.5),tip=a.stop?hand([e(1.6,13),e(-1.5,13)],2.5):hand([e(2.5,20),b,e(-2.45,19)],2.5);
  s+=`<g stroke="${col}"><path d="${d}" stroke-width="19" stroke-opacity=".16"/><path d="${d}${tip}" stroke-width="9"/></g><path d="${d}" stroke="#fff" stroke-opacity=".4" stroke-width="1.6" stroke-dasharray="26 7 11 5" transform="translate(-1.4 -2)"/>`;
  const m=q[Math.floor(q.length/2)];for(let n=0;n<5;n++)s+=`<circle cx="${n1(m[0]+rn()*34)}" cy="${n1(m[1]+rn()*30)}" r="${n1(1.6+rn()*1.6)}" fill="${col}" stroke="none"/>`});
 s+='</g><g fill="none" stroke-width="6" stroke-linecap="round">';IDS.concat('Q').forEach(i=>{const q=p.pos[i],x=X(q[1]),y=Y(q[0]);if(i==='Q')s+=`<path stroke="#c8ff2e" d="${hand([[x-9,y-9],[x+9,y+9]],3)}${hand([[x+9,y-9],[x-9,y+9]],3)}"/>`;else s+=`<circle cx="${n1(x)}" cy="${n1(y)}" r="10" fill="#111318" stroke="${MARK[i]}"/>`});return s+'</g></svg>'}
window.toCall=()=>{G.phase='call';hideBanner();on('#preBar',0);if(tab==='MINE'&&!MINE.length)tab='PLAN';const L=list();if(!L.some(p=>p.id===sel))sel=(L.find(p=>p.id===last)||L[0]||{}).id;
 const key=[tab,FLIPON,L.map(p=>p.id).join(),JSON.stringify(VSEL)].join('|'),C=$('#cards');
 $('#tabs').innerHTML='<div>'+TABS.filter(t=>t[0]!=='MINE'||MINE.length).map(([k,t])=>`<button data-t="${k}" class="${k===tab?'on':''}"><span>${t}</span></button>`).join('')+`</div><button class="ib${FLIPON?' on':''}" data-f="1" aria-label="Flip plays">${icon('flip')}</button>`;
 if(key!==shown){shown=key;C.innerHTML=L.map((p,i)=>`<button class="play" data-p="${esc(p.id)}" style="--k:${[-1.1,.7,-.4,1.2,-.8,.5][i%6]}deg">${diag(withVars(p))}<b>${esc(name(p))}</b></button>`).join('')}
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
 if(G.phase==='title'&&go&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();return $('#start').click()}
 if(G.phase!=='call'||ovOn('#banner'))return;const L=list(),i=L.findIndex(p=>p.id===sel),d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
 if(go){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat&&sel){unlockAudio();startPlay(sel)}}
 else if(d&&L[i+d]){e.preventDefault();INPUT='mouse';sel=L[i+d].id;mark()}
 else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();const T_=TABS.filter(t=>t[0]!=='MINE'||MINE.length).map(t=>t[0]);tab=T_[(T_.indexOf(tab)+(e.key==='ArrowUp'?T_.length-1:1))%T_.length];sel=null;toCall()}},true);

// ---- title and menu
UI.showTitle=()=>{hideBanner();hush();on('#call',0);on('#preBar',0);G.phase='title';on('#title',1);lvl()};
const LV=['Rookie','Pro','All-Pro'],lvl=()=>$('#lvl').innerHTML=LV.map((t,i)=>`<button data-i="${i}" class="${i===DIFFI?'on':''}" aria-pressed="${i===DIFFI}"><span>${t}</span></button>`).join(''),setLv=i=>{DIFFI=i;save('fb_diff',i);TUNE=DIFF[i];lvl()};
$('#lvl').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;unlockAudio();setLv(+b.dataset.i);beep(600,.04)});
$('#start').onclick=()=>{unlockAudio();mobileFS();on('#title',0);sh=sa=0;newGame()};
const seg=(k,opts,cur)=>`<div class="seg">${opts.map((o,i)=>`<button data-k="${k}" data-i="${i}" class="${i===cur?'on':''}"><span>${o}</span></button>`).join('')}</div>`;
function sheet(open){UI.paused=open;on('#sheet',open);if(!open)return;PTRS.clear();aim=null;aimHold=0;steer=0; // letting go behind the menu must not throw
 const M=INPUT==='mouse',game=G.phase!=='title';
 const keys=M?[['Hike','Space'],['Throw','X Y Z C, or drag'],['Bullet','B'],['Hand off','H'],['Move, steer','Arrows'],['Juke','Space'],['Burst','→'],['Fullscreen','F']]:[['Hike','Tap'],['Throw','Pull back, let go'],['Bullet','Bolt button'],['Hand off','Tap the runner'],['QB run','Push forward'],['Steer','Drag'],['Juke','Flick up or down'],['Burst','Flick forward']];
 $('#sheet').innerHTML=`<div class="sh"><h2>${game?'Time out':'Settings'}</h2><div class="row">Level${seg('d',LV,DIFFI)}</div><div class="row">Speed${seg('s',['Full','¾','½'],SPI)}</div><div class="row">Sound${seg('n',['All','Effects','Off'],SND.m&&SND.s?0:SND.s?1:2)}</div><div class="keys">${keys.map(([a,b])=>`<div>${a}<span>${b}</span></div>`).join('')}</div><div class="act">${game?'<button class="go alt" data-k="q"><span>Quit</span></button>':''}<button class="go" data-k="x"><span>${game?'Resume':'Done'}</span></button></div></div>`}
$('#gear').onclick=()=>{unlockAudio();sheet(true)};
$('#sheet').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(e.target.id==='sheet')return sheet(false);if(!b)return;const k=b.dataset.k,i=+b.dataset.i;
 if(k==='x')return sheet(false);if(k==='q'){sheet(false);return UI.showTitle()}
 if(k==='d')setLv(i);else if(k==='s')setSpeed(i);else setSnd(i===0?1:0,i<2?1:0);beep(600,.04);sheet(true)});
})();
