// Shared UI: icons, play diagrams, scoreboard, results, title screen. Game state and rules live in engine.js.
(function(){
const root=document.documentElement;
// ---- icons ----
const IC={
 route:'<path d="M6 20V9h11M13 5l4 4-4 4"/><circle cx="6" cy="20" r="1.6"/>',
 back:'<path d="M15 5l-7 7 7 7"/>',next:'<path d="M9 5l7 7-7 7"/>',play:'<path class="f" d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
 flip:'<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>',swap:'<path d="M8 4v15M4 8l4-4 4 4M16 20V5M12 16l4 4 4-4"/>',
 on:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a9 9 0 010 12"/>',sfx:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 010 7"/>',off:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>',
 book:'<path d="M12 6c-2-1.6-5-2-8-1.6V18c3-.4 6 0 8 1.6 2-1.6 5-2 8-1.6V4.4C17 4 14 4.4 12 6zM12 6v13.4"/>',pen:'<path d="M4 20l1-5L16 4l4 4L9 19z"/>',
 cup:'<path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4c0 3 1 5 3.4 5M17 6h3c0 3-1 5-3.4 5M12 14v4M8 20h8"/>',ball:'<path d="M4 20C2 11 11 2 20 4c2 9-7 18-16 16zM9 15l6-6M10.5 11l2.5 2.5"/>',
 check:'<path d="M5 12.5l4.5 4.5L19 7"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',undo:'<path d="M9 5L4 10l5 5M4 10h10a5 5 0 010 10h-3"/>',plus:'<path d="M12 5v14M5 12h14"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',redo:'<path d="M20 11a8 8 0 10-2 6M20 5v6h-6"/>',open:'<path d="M3 7h7l2 2h9v10H3z"/>',hand:'<path d="M8 12V6a1.5 1.5 0 013 0v5V4.500a1.5 1.5 0 013 0V11V6a1.5 1.5 0 013 0v8c0 4-2 6-5 6-3 0-4.5-1.5-6-4l-2-3.500c.8-1 2-.8 3 .5z"/>',
 eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-1 .7-1.5 1.2-1.5 2.3M12 17v.1"/>',trash:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
 bolt:'<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',star:'<path d="M12 4l2.5 5.2 5.7.7-4.2 3.9 1.1 5.7-5.1-2.9-5.1 2.9 1.1-5.700L3.8 9.900l5.7-.700z"/>',target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20c1-4 4-5.5 7.5-5.500s6.5 1.5 7.5 5.5"/>',move:'<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>'};
const icon=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]||''}</svg>`;
// ---- play diagram: offense goes left to right, like on the field ----
let did=0;
function diag(p,hl,o){
 o=o||{};const k=10,d0=o.d0!=null?o.d0:-7.5,d1=o.d1||17.5,w=(d1-d0)*k,h=25*k,X=d=>+((d-d0)*k).toFixed(1),Y=a=>+(a*k).toFixed(1),id='c'+(++did);
 let s=`<svg class="dg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><clipPath id="${id}"><rect width="${w}" height="${h}"/></clipPath></defs><rect width="${w}" height="${h}" fill="#2c8a4b"/>`;
 for(let d=-10;d<d1;d+=10)s+=`<rect x="${X(d)}" width="${5*k}" height="${h}" fill="#319453"/>`;
 for(let d=5;d<d1;d+=5)s+=`<path d="M${X(d)} 0V${h}" stroke="#fff" stroke-opacity=".28" stroke-width="1.5"/>`;
 s+=`<path d="M${X(0)} 0V${h}" stroke="#fff" stroke-opacity=".85" stroke-width="3"/><g clip-path="url(#${id})" fill="none" stroke-linecap="round" stroke-linejoin="round">`;
 const route=(pts,c,dash,stop,key)=>{if(pts.length<2)return;const on=!hl||hl===key,sw=hl&&on?6.5:4.6,op=on?1:.32;const q=pts.map(z=>[X(z[1]),Y(z[0])]),a=q[q.length-2],b=q[q.length-1],an=Math.atan2(b[1]-a[1],b[0]-a[0]),r=(t,l)=>`${(b[0]+Math.cos(an+t)*l).toFixed(1)} ${(b[1]+Math.sin(an+t)*l).toFixed(1)}`;
  s+=`<g opacity="${op}" stroke="${c}" stroke-width="${sw}"><path d="M${q.map(z=>z.join(' ')).join('L')}"${dash?' stroke-dasharray="7 8"':''}/><path d="${stop?`M${r(Math.PI/2,8)}L${r(-Math.PI/2,8)}`:`M${r(2.5,11)}L${b[0]} ${b[1]}L${r(-2.5,11)}`}"/></g>`};
 if((p.qb||[]).length)route([p.pos.Q].concat(p.qb),COLORS.Q,1,0,'Q');
 IDS.forEach(i=>{const pa=p.paths[i];if(!pa||!pa.pts.length)return;let pts=[p.pos[i]].concat(pa.pts);if(!pa.stop)pts=extend(pts.map(z=>z.slice()),2.5,d1-1);route(pts,COLORS[i],p.runners.includes(i)&&p.cat!=='PASS',pa.stop,i)});
 s+='</g>';
 IDS.concat('Q').forEach(i=>{const q=p.pos[i],e=p.esc&&p.esc.includes(i);s+=`<circle cx="${X(q[1])}" cy="${Y(q[0])}" r="10" fill="${COLORS[i]}" stroke="${e?'#fff':'#12291f'}" stroke-width="${e?4:2}"/><text x="${X(q[1])}" y="${Y(q[0])+5}" text-anchor="middle" font-family="Sofia XC,Arial Narrow,sans-serif" font-weight="900" font-size="15" fill="#10201a">${i==='Q'?'Q':DL(i)}</text>`});
 return s+'</svg>'}
const pl=(id,extra)=>`<i class="pl" style="--c:${COLORS[id]}">${id==='Q'?'QB':DL(id)}${extra||''}</i>`;
window.UI={icon,diag,pl};window.diag=diag;

// ---- small shared functions the engine calls ----
window.showMsg=t=>{SCENE.callout(t)};
let toastT=0;window.mkToast=t=>{const e=$('#mkToast');e.textContent=t;e.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>e.style.display='none',1600)};
Object.defineProperty(window,'toastT',{get:()=>toastT});
window.ovOn=s=>$(s).classList.contains('on');
window.toggleFS=()=>{try{if(document.fullscreenElement)document.exitFullscreen();else if(root.requestFullscreen)root.requestFullscreen().catch(()=>{})}catch(e){}};
window.mobileFS=()=>{if(!IS_TOUCH)return;try{(root.requestFullscreen?root.requestFullscreen():Promise.reject()).then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})).catch(()=>{})}catch(e){}};
// index.html has two functions with this name and the maker's one wins, so the defenders' "old look" history is never
// filled in. The defense here has to play the same, so that stays true. It just doesn't clutter the play maker's undo list.
window.pushHist=o=>{if(o)return;MK.hist.push(JSON.stringify(DRAFT));if(MK.hist.length>60)MK.hist.shift()};
window.cycleSnd=()=>{unlockAudio();if(SND.m&&SND.s)setSnd(0,1);else if(SND.s)setSnd(0,0);else setSnd(1,1);if(SND.s)blip(700,.05)};
window.sndLabels=()=>{const n=SND.m&&SND.s?'on':SND.s?'sfx':'off',t={on:'Sound on',sfx:'Effects only',off:'Muted'}[n];document.querySelectorAll('.sndB').forEach(b=>{b.innerHTML=icon(n)+(b.dataset.long?`<span>${t}</span>`:'');b.setAttribute('aria-label',t)})};
const SPN=['1×','¾×','½×'];
window.setSpeed=i=>{SPI=i;save('fb_speed',SPI);$('#spd').textContent=SPN[SPI];document.querySelectorAll('#speeds button').forEach(x=>x.classList.toggle('on',+x.dataset.s===SPI))};
window.snap=()=>{if(G.phase!=='pre')return;closePick();$('#preBar').classList.remove('on');G.phase='live';T=0;SFX.hut();showMsg('HUT!')};
document.addEventListener('click',e=>{const b=e.target.closest('.sndB');if(b){e.stopPropagation();cycleSnd()}});
$('#spd').onclick=()=>{setSpeed((SPI+1)%3);beep(620,.04)};
$('#hike').onclick=()=>snap();
$('#rts').innerHTML=icon('route');$('#help').innerHTML=icon('help');$('#rts').onclick=()=>{G.showRoutes=G.showRoutes===false;beep(620,.04)};$('#help').onclick=()=>how();
$('#chg').onclick=()=>{if(G.practice){if(G.practice.study)backToStudy();else backToMaker()}else toCall()};

// ---- results. The engine writes the words; this decides how big a moment it is ----
let bAt=0;
window.banner=(t,s,btns,showIdea)=>{
 const B=$('#banner'),C=$('#bCard'),plain=t.replace(/[^\w !.…’'-]/g,'').trim(),big=/TOUCHDOWN|GOOD!|INTERCEPT|SAFETY/.test(t);
 const play=/FLAG PULLED|OUT OF BOUNDS|INCOMPLETE|SACKED|CLOCK!|INTERCEPT|SAFETY|DIVING|TOUCHDOWN|GOOD!/.test(t)&&G.phase!=='final';
 const good=/TOUCHDOWN|GOOD|DIVING|WIN|CHAMP|ON TO/.test(t)||(pending&&pending.type==='gain'&&pending.X>G.los+.5),bad=/SACK|INTERCEPT|SAFETY|LOSE|LOST|CLOCK|SO CLOSE|OVER$/.test(t);
 B.className='ov on'+(play?'':' mid')+(G.phase==='final'?' wide':'');C.className='card'+(good?' good':bad?' bad':'');void C.offsetWidth;
 $('#bTitle').textContent=/🏆/.test(t)?'Champions!':plain;
 // first line of a play result is the short fact, the rest is coaching
 let head='',body=s;if(play){const i=s.indexOf('<br>');head=i<0?s:s.slice(0,i);body=i<0?'':s.slice(i+4);if(head.length>46){body=s;head=''}}
 if(G.phase==='final'){const m=s.split('<table>')[0],x=m.match(/<\/div>([\s\S]*)$/),st=G.stats,extra=(x?x[1]:'').replace(/<[^>]+>/g,'').trim();
  body=`<div class="finS"><span>${esc(UNI.hn)}</span><b>${G.home}</b><i>–</i><b>${G.away}</b><span>${esc(UNI.an)}</span>${G.ot?'<span class="mut">OT</span>':''}</div>${extra?`<p style="margin:.6rem 0">${extra}</p>`:''}<div class="fin">${[['Comp/att',st.comp+'/'+st.att],['Pass yd',st.pyd],['Rush yd',st.ryd],['TD',st.td],['INT',st.int],['Sacks',st.sack]].map(([l,v])=>`<div><b>${v}</b>${l}</div>`).join('')}</div>`}
 $('#bMeta').innerHTML=head;$('#bSub').innerHTML=body;calm($('#bMeta'));calm($('#bSub'));$('#bSub').scrollTop=0;
 if(showIdea)ideaRow();else $('#bIdea').innerHTML='';
 const b=$('#bBtns');b.innerHTML='';bAt=performance.now();
 // same play again, right from the result: one tap instead of a trip through the playbook
 if(play&&!G.practice&&G.mode==='normal'&&pending&&/gain|sack|inc/.test(pending.type)&&P){const id=P.id,e=document.createElement('button');e.className='again';e.innerHTML=icon('redo')+'Same play';e.onclick=()=>{unlockAudio();nextPlay();if(G.phase==='call'&&!ovOn('#banner'))startPlay(id)};b.appendChild(e)}
 btns.forEach(([l,f],i)=>{const e=document.createElement('button');e.className='btn '+(i===btns.length-1||btns.length===2&&/PT/.test(l)?'flag':'quiet');e.textContent=sentence(l);e.onclick=ev=>{ev.stopPropagation();unlockAudio();f()};b.appendChild(e)});
 $('#preBar').classList.remove('on');SCENE.moment(t,big)};
window.hideBanner=()=>$('#banner').classList.remove('on');
// the shared engine writes some lines in arcade capitals: team names become names, the rest becomes a sentence
const KEEP=/^(QB|RB|RPO|TD|INT|PAT|OT|Q[1-4]|[XYZCHD]|YD)$/,NAMES=()=>[UNI.hn,UNI.an].concat(TEAMS.flatMap(t=>[t.name,t.city])).join(' ').toUpperCase().split(/\s+/);
function calm(el){const names=NAMES(),w=document.createTreeWalker(el,4);let n,open=true;while(n=w.nextNode()){n.data=n.data.replace(/[A-Z][A-Z’']*[A-Z]\b|\b[A-Z]\b|[a-z]+|[·:.!?]/g,(m,i,all)=>{
  if(/[·.!?]/.test(m)){open=true;return m}if(m===':')return m;if(/^[a-z]/.test(m)){open=false;return m}if(KEEP.test(m)&&!/^[A-Z]{3}/.test(m)||m.length<2){open=false;return m}
  if(!KEEP.test(m)&&/^[A-Z]/.test(m)){if(m.length>1&&m===m.toUpperCase()){const cap=open||names.includes(m)||/^COVER$/.test(m)&&0;open=false;return cap?m[0]+m.slice(1).toLowerCase():m.toLowerCase()}}open=false;return m});if(n.parentNode&&n.nextSibling===null&&n.parentNode.nextSibling&&n.parentNode.nextSibling.nodeName==='BR')open=true;if(n.nextSibling&&n.nextSibling.nodeName==='BR')open=true}}
const sentence=l=>{l=l.replace(/[▶◀↻✎]/g,'').trim();return /PT$/.test(l)?l.replace('PT','point'+(l[0]==='2'?'s':'')):l.charAt(0)+l.slice(1).toLowerCase()};
UI.sentence=sentence;
// tapping the field moves on too, when there's only one thing to do next
$('#banner').addEventListener('click',e=>{if(e.target.id!=='banner'||performance.now()-bAt<350||$('#banner').classList.contains('mid'))return;const l=$('#bBtns').querySelectorAll('.btn');if(l.length===1)l[0].click()});
function ideaRow(){const el=$('#bIdea');if(!P||!P.idea){el.innerHTML='';return}const st=IDEA_ST[P.id];
 el.innerHTML=st?`<span>${st==='acc'?'Kept. '+P.name+' is in your playbook.':'Tossed '+P.name+'.'}</span><button class="btn quiet" data-ia="undo">Undo</button>`:`<span>New play: keep ${P.name}?</span><button class="btn quiet" data-ia="rej">Toss it</button><button class="btn on" data-ia="acc">${icon('check')}Keep it</button>`;
 el.querySelectorAll('[data-ia]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();const a=b.dataset.ia;setIdea(P.id,a==='undo'?null:a);beep(a==='acc'?880:a==='rej'?220:500,.06);ideaRow()})}

// ---- scoreboard and live controls, refreshed from the main loop only when something changed ----
const LAST={};const put=(k,sel,html)=>{if(LAST[k]===html)return false;LAST[k]=html;$(sel).innerHTML=html;return true};
const title=s=>s.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase());
UI.name=()=>P&&P.name?`<span class="pn">${P.idea&&!IDEA_ST[P.id]&&!G.practice?'<b>New play</b>':''}${esc(UI.titleCase(P.name))}</span>`:'';
UI.hud=()=>{
 const ph=G.phase,on=['pre','live','air','run','dead'].includes(ph);$('#hud').classList.toggle('on',on);if(!on)return;
 const pat=G.mode==='pat',left=G.practice||pat?0:5-G.down;
 const sit=G.practice?'Practice':pat?(G.ot?'Overtime, ':'')+(G.patPts===1?'1-point try':'2-point try'):title(ord(G.down)).replace('St','st').replace('Nd','nd').replace('Rd','rd').replace('Th','th')+' & '+(G.line===70?'goal':Math.ceil(35-G.los)+' to midfield');
 const spot=title(spotText()).replace('Opp','Opponent').replace('Own','Own');
 const oh=LAST.h,oa=LAST.a;
 if(put('bug','#bug',`<div class="tm" style="--tc:${UNI.off.j}">${esc(title(UNI.hn))}<b id="bh">${G.home}</b></div><div class="tm" style="--tc:${UNI.def.j}">${esc(title(UNI.an))}<b id="ba">${G.away}</b></div><div class="ck">${G.ot?'OT':fmt(G.clock)}<small>${G.ot?'Overtime':'Quarter '+Math.min(4,G.q)}</small></div><div class="sit">${left?`<span class="belt">${[0,1,2,3].map(i=>`<i class="${i>=left?'gone':''}"></i>`).join('')}</span>`:''}<span>${sit}<small>${spot}</small></span></div>`)){
  if(oh!=null&&oh!==G.home)$('#bh').classList.add('bump');if(oa!=null&&oa!==G.away)$('#ba').classList.add('bump');LAST.h=G.home;LAST.a=G.away}
 // the key to read, before the snap
 let r='';if(ph==='pre'){const key=(P.mine?P.key:relab(P.key))||'';r=`${UI.name()}<span class="${G.rushOn?'rush':'norush'}">${G.rushOn?'Rusher coming. QB can run.':'No rush. QB must throw.'}</span>${key?`<span><small>${P.mine?'':'Key'}</small>${esc(UI.lowKey(key))}</span>`:''}`}
 else if(ph==='live')r=UI.name();
 put('read','#read',r);if(ph==='pre'){put('chg','#chg',G.practice?G.practice.study?'Study':'Play maker':'Plays');const n=G.showRoutes!==false?'on':'';if(LAST.rts!==n){LAST.rts=n;$('#rts').classList.toggle('dim',!n);$('#rts').setAttribute('aria-pressed',!!n)}}
 $('#rts').hidden=$('#help').hidden=ph!=='pre';
 // live controls
 const M=INPUT==='mouse',kb=(k,t)=>`<kbd>${k}</kbd> ${t}`;let l='';
 if(ph==='live'&&BALL.st==='qb'){const bul=aim?aim.bullet:nextBullet;const can=P.runners.length?handTarget():null;
  if(!M){l=`<button class="btn ghost${bul?' hot':''}" data-l="bul">${icon('bolt')}${bul?'Bullet on':'Bullet'}</button>`;if(P.runners.length)l+=`<button class="btn ${can?'flag':'ghost'}" data-l="hand">Hand off ${P.runners.map(DL).join('/')}</button>`;if(!aim)l+=`<div class="tip">Pull back to aim, let go to throw<br>${G.rushOn?'Push forward or tap the QB to run':'Second finger: bullet'}</div>`}
  else l=`<div class="tip">${[kb('Arrows','move'),(P.prog.length?kb('1–'+P.prog.length,'throw'):''),(P.runners.length?kb('H','hand off'):''),kb('B',bul?'regular pass':'bullet')].filter(Boolean).join(' &nbsp; ')} &nbsp; or drag back to aim</div>`}
 else if(ph==='run'){const ready=burstCD<=0;l=M?`<div class="tip">${kb('↑ ↓','steer')} &nbsp; ${kb('Space','juke')} &nbsp; ${kb('←','slow')} &nbsp; ${kb('→','burst')}</div>`:`<div class="tip">${ready?'Burst ready: flick forward':'Burst recharging'}</div>`}
 else if(ph==='pre'&&!M&&P&&!P.vars)l='';
 put('live','#live',l)};
$('#live').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-l]');if(!b)return;e.preventDefault();e.stopPropagation();unlockAudio();if(b.dataset.l==='bul')toggleBullet();else if(b.dataset.l==='hand'&&G.phase==='live'&&BALL.st==='qb')keyHandoff()});
const lowKey=k=>k.slice(1).toLowerCase().replace(/\b(qb|rpo)\b/g,m=>m.toUpperCase()).replace(/\b([xyzc])\b(?!’t)/g,m=>m.toUpperCase());
UI.lowKey=k=>k?k.charAt(0)+lowKey(k):'';UI.titleCase=title;

// ---- title screen ----
UI.title=()=>{const p=curPlayer();
 $('#title').innerHTML=`<div class="tL"><h1 class="logo">Flag<br><em>Bowl</em></h1>
  <button class="btn flag big" id="startSeason">${icon('cup')}Season<small>${p?esc(p.team)+', '+UI.sentence(seasonLine(p).split(' · ').slice(1,2).join('')):''}</small></button>
  <button class="btn big" id="start">${icon('ball')}Quick game</button>
  <div class="tRow"><button class="btn quiet" id="startMk">${icon('pen')}Play maker</button><button class="btn quiet" id="startStudy">${icon('book')}Study</button></div></div>
  <div class="tR"><div class="tSet"><span>Difficulty</span><div class="seg" id="diffs">${['Rookie','Pro','All-Pro'].map((n,i)=>`<button data-d="${i}" class="${i===DIFFI?'on':''}">${n}</button>`).join('')}</div>
  <span>Speed</span><div class="seg" id="speeds">${['Normal','Slow','Slower'].map((n,i)=>`<button data-s="${i}" class="${i===SPI?'on':''}">${n}</button>`).join('')}</div></div>
  <div class="tLinks"><button class="btn ghost" id="howBtn">${icon('help')}Controls</button><button class="btn ghost sndB" data-long="1"></button><a class="btn ghost" href="../#classic" style="text-decoration:none">Classic version</a></div></div>`;
 sndLabels();
 $('#startSeason').onclick=()=>{unlockAudio();mobileFS();openSeason()};
 $('#start').onclick=()=>{unlockAudio();mobileFS();$('#title').classList.remove('on');newGame()};
 $('#startMk').onclick=()=>{unlockAudio();$('#title').classList.remove('on');newGame();openMaker()};
 $('#startStudy').onclick=()=>{unlockAudio();mobileFS();openStudy('title')};
 $('#howBtn').onclick=how;
 document.querySelectorAll('#diffs button').forEach(b=>b.onclick=()=>{DIFFI=+b.dataset.d;save('fb_diff',DIFFI);if(!G.season)TUNE=DIFF[DIFFI];document.querySelectorAll('#diffs button').forEach(x=>x.classList.toggle('on',x===b));beep(600,.04)});
 document.querySelectorAll('#speeds button').forEach(b=>b.onclick=()=>{setSpeed(+b.dataset.s);beep(600,.04)})};
UI.showTitle=()=>{G.phase='title';UI.title();$('#title').classList.add('on')};
function how(){let e=$('#how');if(!e){e=document.createElement('div');e.id='how';e.className='ov';$('#stage').appendChild(e);e.onclick=ev=>{if(ev.target===e||ev.target.closest('.btn'))e.classList.remove('on')}}
 const rows=INPUT==='touch'?[['Snap','Tap the field or Hike'],['Throw','Pull back, aim, release'],['Bullet pass','Tap Bullet, or a second finger while aiming'],['Hand off','Tap the runner or Hand off'],['QB run','Push forward, aim backward or tap the QB'],['Steer','Hold and drag'],['Juke','Flick up or down'],['Burst / stutter','Flick forward / flick back']]
  :[['Snap','Space, or click the field'],['Move the QB','Arrow keys'],['Throw','1–4 or X Y Z C, or drag back and release'],['Bullet pass','B or right-click'],['Hand off','H, or click the runner'],['QB run','Run past the line, or aim backward'],['Steer','↑ ↓, or hold and drag'],['Juke','Space, or flick up or down'],['Burst / slow','→ / ←'],['Fullscreen','F']];
 e.innerHTML=`<div class="card scroll"><h2 class="disp" style="font-size:1.8rem">Controls</h2><div class="g">${rows.map(([a,b])=>`<div><b>${a}</b><span>${b}</span></div>`).join('')}</div><button class="btn">Got it</button></div>`;e.classList.add('on')}
// while the controls are open, keys close them instead of snapping the ball
window.addEventListener('keydown',e=>{const h=$('#how');if(h&&h.classList.contains('on')){e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)h.classList.remove('on')}},true);
})();
