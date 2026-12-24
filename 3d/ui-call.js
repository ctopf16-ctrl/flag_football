// The call sheet, the route chips before the snap, the route picker and the player letter swap.
// What a play does, and what a tweak changes, all comes from engine.js.
(function(){
const {icon,pl}=UI;
const TABS=[['PLAN','Game plan'],['SHORT','Short + run'],['ALL','All'],['PASS','Pass'],['PA','Play action'],['RUN','Run'],['MINE','My plays'],['IDEAS','New plays']];
const CAT={PASS:'Pass',PA:'Play action',RUN:'Run'};
const name=p=>FLIPON&&!p.mine?flipText(p.name):p.name;
const say=t=>relab(FLIPON?flipText(t):t);
let sel=null,shown='',order=[];
const on=(root,q,f)=>root.querySelectorAll(q).forEach(b=>b.onclick=e=>{e.stopPropagation();unlockAudio();f(b,e)});

// ---- which plays are on this tab: [heading, note, plays] ----
function sections(){
 const t=G.tab;
 if(t==='PLAN')return[['Game plan','Swap any route before the snap. Tweaks stay on the play until you change them back.',GP],['Part two: plays you drew','Saved into the game plan for good. The originals are still in My plays.',GP2]];
 if(t==='SHORT')return[['Short + run',`Quick throws and runs with ${DL('Z')} as your running back. With RB hook on, he turns back to you for a short throw.`,GP3.filter(p=>!p.grp)],
  ['Escort plays','Players with a white outline go forward beside the center. Defenders can’t touch them, so keep your runner behind them.',GP3.filter(p=>p.grp)]];
 if(t==='MINE')return[['My plays',MINE.length?'Plays you drew. Run one, or edit it in the play maker.':'No plays yet. Draw your first one in the play maker.',MINE,true]];
 if(t==='IDEAS'){const rank=p=>{const s=IDEA_ST[p.id];return(!s?0:s==='acc'?10:20)-(p.batch||1)},list=IDEAS.slice().sort((a,b)=>rank(a)-rank(b)),pend=pendN();
  return[[pend?pend+' new plays to try':'All new plays reviewed',pend?'Run one against the defense, then keep it for your playbook or toss it.':'The ones you kept are in your playbook.',list]]}
 return[['','',book().filter(p=>t==='ALL'||p.cat===t)]];
}
const pendN=()=>IDEAS.filter(p=>!IDEA_ST[p.id]).length;
function tag(p){const st=p.idea&&IDEA_ST[p.id];let x='';
 if(G.tab==='IDEAS')x=st?(st==='acc'?'Kept':'Tossed'):'';else if(G.tab!=='PLAN'&&G.tab!=='SHORT'&&G.tab!=='MINE')x=p.part===3?'Short':p.plan?'Plan':p.idea?'New':p.mine?'Mine':'';
 else if(p.plan&&tweaks(p).length)x='Tweaked';
 return `<small><span>${CAT[p.cat]}</span>${x?`<em>${x}</em>`:''}</small>`}
const tile=p=>`<button class="play${p.id===sel?' on':''}${G.tab==='IDEAS'&&IDEA_ST[p.id]==='rej'?' off':''}" data-p="${esc(p.id)}"><span class="pic">${UI.diag(withVars(p))}<span class="go">${icon('play')}</span></span><b>${esc(name(p))}</b>${tag(p)}</button>`;

function situation(){
 if(G.practice)return 'Practice rep';
 if(G.mode==='pat')return(G.ot?'Overtime, ':'')+(G.patPts===1?'1-point try':'2-point try');
 return ['1st','2nd','3rd','4th'][G.down-1]+' & '+(G.line===70?'goal':Math.ceil(35-G.los)+' to midfield')}
const spot=()=>spotText().replace('OWN','Own').replace('OPP','Opponent').replace('MIDFIELD','Midfield');

window.toCall=()=>{
 G.phase='call';$('#preBar').classList.remove('on');$('#maker').classList.remove('on');closePick();
 if(G.season&&!G.practice)seasonSnap('call');
 const el=$('#call');
 if(!el.firstChild){
  el.innerHTML=`<div class="csL"><div class="csTop"><button class="btn quiet" id="menuBtn"></button><div id="callSit"></div><div class="csUt">
   <button class="tool" id="lblBtn" aria-label="Swap player letters" title="Swap player letters">${icon('user')}</button><button class="tool" id="studyBtn" aria-label="Study" title="Study">${icon('book')}</button><button class="tool" id="mkBtn" aria-label="Play maker" title="Play maker">${icon('pen')}</button><button class="tool sndB" id="sndBtn"></button></div></div>
   <div id="tabs" class="scrollx"></div><div id="cards" class="scroll"></div></div><div class="csR" id="csR"></div>`;
  $('#menuBtn').onclick=()=>{unlockAudio();if(G.season){seasonSnap('call');openSeason()}else{el.classList.remove('on');UI.showTitle()}};
  $('#lblBtn').onclick=()=>{unlockAudio();pickL=null;openLbl()};
  $('#studyBtn').onclick=()=>{unlockAudio();openStudy('call')};
  $('#mkBtn').onclick=()=>openMaker();
  $('#tabs').addEventListener('wheel',e=>{if(e.deltaY&&!e.deltaX){$('#tabs').scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});
  sndLabels()}
 $('#menuBtn').innerHTML=icon('back')+`<span>${G.season?'Season':'Menu'}</span>`;$('#menuBtn').setAttribute('aria-label',G.season?'Season':'Menu');
 const last=left=>left?`<span class="belt">${[0,1,2,3].map(i=>`<i class="${i>=left?'gone':''}"></i>`).join('')}</span>`:'';
 $('#callSit').innerHTML=`${last(G.practice||G.mode==='pat'?0:5-G.down)}<div><b>${situation()}</b><span>${G.practice?'<i>Nothing counts</i>':[G.ot?'':'Q'+Math.min(4,G.q)+' '+fmt(G.clock),`<u>${esc(UI.titleCase(UNI.hn))} </u>${G.home}–${G.away}<u> ${esc(UI.titleCase(UNI.an))}</u>`,spot(),G.season?`<u>${UI.sentence(G.season.label)}</u>`:''].filter(Boolean).map(x=>`<i>${x}</i>`).join('')}</span></div>`;
 const n={MINE:MINE.length,IDEAS:pendN()};
 $('#tabs').innerHTML=TABS.map(([k,t])=>`<button class="pill${G.tab===k?' on':''}" data-t="${k}">${t}${n[k]?`<i>${n[k]}</i>`:''}</button>`).join('');
 on($('#tabs'),'[data-t]',b=>{G.tab=b.dataset.t;beep(560,.04);toCall()});
 const cards=$('#cards'),keep=shown===G.tab?cards.scrollTop:0,secs=sections();shown=G.tab;
 order=secs.flatMap(s=>s[2]).map(p=>p.id);if(!order.includes(sel))sel=order[0]||null;
 cards.innerHTML=secs.map(([h,note,list,add])=>`${h?`<div class="sec"><b>${h}</b><span>${note}</span></div>`:''}<div class="grid">${add?`<button class="play new" data-new="1"><span class="pic">${icon('plus')}</span><b>Draw a play</b><small><span>Play maker</span></small></button>`:''}${list.map(tile).join('')}</div>`).join('');
 on(cards,'[data-p]',b=>{if(b.dataset.p===sel)startPlay(sel);else{beep(520,.03);select(b.dataset.p)}});
 on(cards,'[data-new]',()=>{MK.hist=[];openMaker(true)});
 cards.scrollTop=keep;
 el.classList.add('on');detail();
 const tb=$('#tabs').querySelector('.on');if(tb){const a=$('#tabs');if(tb.offsetLeft<a.scrollLeft||tb.offsetLeft+tb.offsetWidth>a.scrollLeft+a.clientWidth)a.scrollLeft=tb.offsetLeft-a.clientWidth/3}
 if(!keep)show(true)};
function show(instant){const b=$('#cards').querySelector('.play.on');if(!b||(instant&&order[0]===sel))return;const c=$('#cards'),r=b.getBoundingClientRect(),q=c.getBoundingClientRect(),m=q.height*.06;
 if(r.top<q.top+m)c.scrollBy({top:r.top-q.top-m-(order[0]===sel?999:0),behavior:instant?'auto':'smooth'});else if(r.bottom>q.bottom-m)c.scrollBy({top:r.bottom-q.bottom+m,behavior:instant?'auto':'smooth'})}
function select(id){sel=id;$('#cards').querySelectorAll('.play').forEach(b=>b.classList.toggle('on',b.dataset.p===id));detail();show()}

// ---- the selected play ----
function detail(){
 const el=$('#csR'),p=sel&&allPlays().find(q=>q.id===sel);
 if(!p){el.innerHTML=`<div class="dNone"><b>No plays here yet</b><span>Draw one in the play maker and it shows up in this list.</span><button class="btn flag" data-a="new">${icon('pen')}Draw a play</button></div>`;on(el,'[data-a]',()=>{MK.hist=[];openMaker(true)});return}
 const q=withVars(p),tw=p.vars?tweaks(p):[],hk=p.part===3?hookIdx(p):0,hookOn=hk&&vIdx(p,'Z')===hk,st=p.idea&&IDEA_ST[p.id];
 const why=p.mine?(/^READS:/.test(p.key)?'':esc(UI.lowKey(p.key))):say(p.why||(p.run?p.run:p.notes?UI.lowKey(p.key)+'. '+p.notes.man:''));
 const kind=[CAT[p.cat],p.grp?'escort play':p.part===3?'short + run':p.part===2?'game plan, part two':p.plan?'game plan':p.mine?'drawn by you':p.idea?(st==='acc'?'new, kept':st?'tossed':'new play'):''].filter(Boolean).join(', ');
 let text=why;
 if(!p.mine&&!p.why)text=p.run?say(p.run):`Read ${say(UI.lowKey(p.key)).replace(/^./,c=>c.toLowerCase())}. ${say(p.notes.man)}`;
 const chips=p.vars?`<div class="chips">${VIDS.filter(i=>hasV(p,i)).map(i=>`<span class="${vIdx(p,i)?'tw':''}">${pl(i)}${esc(vName(p,i))}</span>`).join('')}</div>`:'';
 const reads=(q.prog||[]).length?`<div class="reads"><span>${p.cat==='RUN'?'If you keep it':'Read'}</span>${q.prog.map(i=>pl(i)).join('')}${(q.runners||[]).length?`<span>${p.cat==='PASS'?'Can hand off to':'Hand off to'}</span>${q.runners.map(i=>pl(i)).join('')}`:''}</div>`:'';
 const B=(a,ic,t,c)=>`<button class="btn ${c||'quiet'}" data-a="${a}"${a==='flip'||a==='hook'?` aria-pressed="${c==='on'}"`:''}>${icon(ic)}${t}</button>`;
 el.innerHTML=`<div class="dBody scroll"><div class="dHead"><div class="dPic">${UI.diag(q,null,matchMedia('(min-height:620px)').matches?{d0:-12,d1:28}:{})}</div><div class="dTxt"><h2 class="disp">${esc(name(p))}</h2><div class="dKind">${kind}</div>${reads}</div></div>${chips}${text?`<p>${text}</p>`:''}</div>
  <div class="dAct"><div class="dMore">${B('flip','flip','Flip',FLIPON?'on':'')}${hk?B('hook','undo','RB hook',hookOn?'on':''):''}${tw.length?B('reset','redo','Reset'):''}${p.mine?B('edit','pen','Edit'):''}${p.idea?(st?B('undo','undo',st==='acc'?'Un-keep':'Un-toss'):B('acc','check','Keep')+B('rej','x','Toss')):''}</div>
  <button class="btn flag big" data-a="run">${icon('play')}Run play</button></div>`;
 on(el,'[data-a]',b=>act(b.dataset.a,p,hk))}
function act(a,p,hk){const id=p.id;
 if(a==='run')return startPlay(id);
 if(a==='flip'){FLIPON=!FLIPON;beep(FLIPON?760:520,.06);return toCall()}
 if(a==='hook'){const s=VSEL[id]||{};if(vIdx(p,'Z')===hk)delete s.Z;else s.Z=hk;if(Object.keys(s).length)VSEL[id]=s;else delete VSEL[id];save('fb_vsel',VSEL);beep(760,.06);return toCall()}
 if(a==='reset'){delete VSEL[id];save('fb_vsel',VSEL);beep(500,.06);return toCall()}
 if(a==='edit'){const m=MINE.find(x=>x.id===id);if(m){DRAFT=toDraft(m,true);MK.hist=[];openMaker()}return}
 setIdea(id,a==='undo'?null:a);beep(a==='acc'?880:a==='rej'?220:500,.06);toCall()}

window.startPlay=id=>{const p=allPlays().find(q=>q.id===id);if(!p)return;sel=id;nextBullet=false;setupPlay(withVars(p));$('#call').classList.remove('on');G.phase='pre';$('#preBar').classList.add('on')};

// ---- keyboard: arrows move through the plays, Enter runs the selected one ----
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||G.phase!=='call'||!ovOn('#call')||e.ctrlKey||e.metaKey||e.altKey||isTyping(e)||document.querySelector('.ov.on:not(#call)'))return;
 const a=document.activeElement,focused=a&&a.matches&&a.matches('button:focus-visible')&&!a.classList.contains('play');
 if(e.key==='Enter'){if(focused)return;e.preventDefault();if(!e.repeat&&sel){unlockAudio();startPlay(sel)}return}
 const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!step)return;e.preventDefault();
 const L=[...$('#cards').querySelectorAll('[data-p]')],i=L.findIndex(b=>b.dataset.p===sel);if(i<0)return;let to=null;
 if(step[0])to=L[i+step[0]];
 else{const r=L[i].getBoundingClientRect(),cx=r.left+r.width/2;let best=1e9;L.forEach(b=>{const q=b.getBoundingClientRect(),dy=(q.top-r.top)*step[1];if(dy<r.height*.5)return;const s=dy*4+Math.abs(q.left+q.width/2-cx);if(s<best){best=s;to=b}})}
 if(to){if(a&&a.blur)a.blur();select(to.dataset.p)}});

// ---- before the snap: one chip per player ----
window.renderVBar=()=>{const el=$('#vBar');if(!P||!P.vars||G.practice){el.innerHTML='';return}const b=gpOf(P.id);if(!b){el.innerHTML='';return}
 el.innerHTML=VIDS.filter(i=>hasV(b,i)).map(i=>`<button class="vchip${vIdx(b,i)?' tw':''}" data-v="${i}" style="--c:${COLORS[i]}">${pl(i)}<span>${esc(vName(b,i))}</span></button>`).join('');
 on(el,'.vchip',c=>openPick(c.dataset.v))};
window.openPick=id=>{if(G.phase!=='pre'||!P||!P.vars)return;const b=gpOf(P.id);if(!b||!hasV(b,id))return;const cur=vIdx(b,id);
 const opts=[{n:b.base[id],t:id==='Q'?'The QB’s drop as drawn in the play.':'The route as drawn in the play.',i:0}].concat(b.vars[id].map((v,k)=>({n:v.n,t:v.t,i:k+1})));
 const el=$('#vPick');
 el.innerHTML=`<div class="card sheet"><div class="shTop"><b>${esc(name(b))}</b><div class="who">${VIDS.filter(k=>hasV(b,k)).map(k=>`<button class="${k===id?'on':''}" data-w="${k}" aria-label="${k==='Q'?'QB':DL(k)}">${pl(k)}</button>`).join('')}</div><span class="grow"></span><button class="btn quiet" data-x="1">${icon('x')}Close</button></div>
  <div class="opts" style="--n:${opts.length}">${opts.map(o=>`<button class="opt${o.i===cur?' on':''}" data-i="${o.i}"><span class="pic">${UI.diag(withVars(b,id,o.i),id,{d0:-9,d1:21})}</span><b>${o.i===cur?icon('check'):''}${esc(say(o.n))}</b><span class="t">${say(o.t)}</span></button>`).join('')}</div></div>`;
 el.classList.add('on');
 on(el,'.opt',c=>{setVar(id,+c.dataset.i);closePick()});on(el,'[data-w]',c=>{beep(520,.03);openPick(c.dataset.w)});on(el,'[data-x]',()=>closePick())};
window.closePick=()=>$('#vPick').classList.remove('on');
$('#vPick').addEventListener('click',e=>{if(e.target.id==='vPick')closePick()});

// ---- swap player letters and colors ----
let pickL=null;
window.openLbl=()=>{const ids=['X','Y','Z','C'],custom=ids.some(k=>DISP[k]!==k),el=$('#lblPick');
 el.innerHTML=`<div class="card lbl"><div class="lblD">${UI.diag(withVars(GP[0]))}</div><div class="lblT"><h2 class="disp">Swap letters</h2><p>${pickL?`Now tap the player who trades with ${pl(pickL)}`:'Tap two players to trade their letter and color. It applies to every play.'}</p>
  <div class="lblRow">${ids.map(k=>`<button class="${pickL===k?'on':''}" data-k="${k}">${pl(k)}<small>${DISP[k]!==k?'was '+k:'&nbsp;'}</small></button>`).join('')}</div><div class="lblA">${custom?`<button class="btn quiet" data-r="1">${icon('undo')}Reset</button>`:''}<button class="btn" data-x="1">Done</button></div></div></div>`;
 el.classList.add('on');
 const swap=()=>{applyDisp();save('fb_disp',DISP)};
 on(el,'[data-k]',c=>{const k=c.dataset.k;if(!pickL){pickL=k;beep(600,.05)}else if(pickL===k)pickL=null;else{const t=DISP[pickL];DISP[pickL]=DISP[k];DISP[k]=t;pickL=null;swap();beep(880,.06)}openLbl()});
 on(el,'[data-r]',()=>{DISP={X:'X',Y:'Y',Z:'Z',C:'C'};pickL=null;swap();beep(500,.06);openLbl()});
 on(el,'[data-x]',closeLbl)};
function closeLbl(){pickL=null;$('#lblPick').classList.remove('on');toCall()}
$('#lblPick').addEventListener('click',e=>{if(e.target.id==='lblPick')closeLbl()});
})();
