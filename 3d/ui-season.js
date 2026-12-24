// Season screens: pick a player, the season hub, standings, schedule, teams and stats. Schedules, results and saves are in engine.js.
(function(){
const {icon}=UI;
const cap=s=>s?s.charAt(0)+s.slice(1).toLowerCase():'';
const nick=(id,p)=>id==='ME'?p.team:teamById(id).name;
const flag=(c,s)=>`<i class="tf" style="--a:${c};--b:${/^#fff/i.test(s)?'#dbe5dd':s}"></i>`;
const flagOf=(id,p)=>{const c=tCol(id,p);return flag(c.c,c.s)};
const nm=(id,p)=>`<span class="nmx">${flagOf(id,p)}${esc(nick(id,p))}</span>`;
const light=h=>{const[r,g,b]=hexRgb(h);return r*.3+g*.59+b*.11>150};
const rate=(lb,v,k)=>`<div class="rate"><span>${lb}</span><span class="pips ${k}">${[1,2,3,4,5].map(i=>`<i class="${i<=v?'on':''}"></i>`).join('')}</span><b>${cap(RATEW[v])}</b></div>`;
const fixCov=s=>s.toLowerCase().replace(/(^|· )([a-z])/g,(m,a,b)=>(a?'. ':'')+b.toUpperCase()).replace(/ \. /g,'. ').replace(/cover (\d)/g,'Cover $1');
const scouting=t=>fixCov(scout(t))+'.';
const on=(q,f)=>$('#season').querySelectorAll(q).forEach(b=>b.onclick=()=>f(b));

window.openSeason=()=>{hideBanner();endSeasonCtx();closePick();['#title','#call','#maker','#study','#lblPick'].forEach(s=>$(s).classList.remove('on'));$('#preBar').classList.remove('on');
 G.phase='season';SN.view=curPlayer()?'hub':'who';SN.del=null;$('#season').classList.add('on');renderSeason()};
window.renderSeason=()=>{const p=curPlayer();if(!p)SN.view='who';if(SN.view==='who')renderWho();else renderHub(p)};
function shell(p,body){const who=SN.view==='who';
 $('#season').innerHTML=`<div class="snTop"><button class="btn ghost" id="snBack">${icon('back')}${who&&p?'Cancel':'Menu'}</button><h2 class="disp">${who?'Season':'Season '+p.season.n}</h2><span class="grow"></span>${who?'':`<button class="btn ghost" id="snSwitch">${icon('user')}Coach ${esc(p.name)}</button>`}</div><div class="snBody ${SN.view}">${body}</div>`;
 $('#snBack').onclick=()=>{beep(440,.04);if(SN.view==='who'&&curPlayer()){SN.view='hub';SN.del=null;return renderSeason()}$('#season').classList.remove('on');UI.showTitle()};
 const s=$('#snSwitch');if(s)s.onclick=()=>{beep(560,.04);SN.view='who';SN.del=null;renderSeason()}}

// ---- who's playing ----
function where(p){const S=p.season,r=standings(S).find(x=>x.id==='ME');return `Season ${S.n}, ${S.phase==='reg'?'week '+(S.week+1):S.phase==='semi'?'semifinal':S.phase==='final'?'Flag Bowl':S.champ==='ME'?'champions':'season over'}, ${r.w}-${r.l}`}
function renderWho(){
 const old=$('#snName'),oT=$('#snTeam'),v1=old?old.value:'',v2=oT?oT.value:'';
 const list=Object.keys(SEAS.players).map(k=>[k,SEAS.players[k]]).sort((a,b)=>(b[1].updated||0)-(a[1].updated||0));
 shell(curPlayer(),(list.length?`<div class="snPane scroll"><h3>Who’s playing?</h3>${list.map(([k,p])=>{const c=MYCOL[p.col]||MYCOL[0];
  return `<div class="pRow"><button class="pPick" data-k="${esc(k)}">${flag(c.c,c.s)}<span><b>${esc(p.name)}</b><small>${esc(p.team)}</small><small>${where(p)}</small></span>${icon('next')}</button><button class="btn ${SN.del===k?'danger':'quiet'}" data-d="${esc(k)}" aria-label="Delete ${esc(p.name)}">${SN.del===k?'Delete?':icon('trash')}</button></div>`}).join('')}</div>`:
  `<div class="snPitch"><h3 class="disp">Seven weeks.<br>One Flag Bowl.</h3><p>Play a 7-week season against 7 teams. The top 4 make the playoffs, and the winner takes the Flag Bowl.</p><div class="pitchF">${TEAMS.map(t=>flag(t.c,t.s)).join('')}</div></div>`)+
  `<div class="snPane scroll"><h3>${list.length?'New player':'Start a season'}</h3><div class="two"><label>Your name<input id="snName" maxlength="14" placeholder="Type your name" autocomplete="off" spellcheck="false" value="${esc(v1)}"></label>
  <label>Team name<input id="snTeam" maxlength="12" placeholder="${UI.titleCase(SN.ph)}" autocomplete="off" spellcheck="false" value="${esc(v2)}"></label></div>
  <div class="lb">Team color</div><div class="cols">${MYCOL.map((c,i)=>`<button class="${i===SN.col?'on':''}" data-c="${i}" aria-label="${cap(c.n)}">${flag(c.c,c.s)}</button>`).join('')}</div>
  <button class="btn flag big" id="snGo">Start season</button><p class="note">Saved on this device. ${list.length?'Tap your name in the list, or type':'Next time, type'} the same name to pick up right where you left off.</p></div>`);
 const hello=k=>{SEAS.cur=k;SN.del=null;SEAS.players[k].updated=SEAS.players[k].updated||Date.now();saveSeas();SN.view='hub';renderSeason();mkToast('Welcome back, '+SEAS.players[k].name+'!')};
 on('[data-k]',b=>{beep(760,.06);hello(b.dataset.k)});
 on('[data-d]',b=>{const k=b.dataset.d;if(SN.del!==k){SN.del=k;beep(300,.05);return renderWho()}delete SEAS.players[k];if(SEAS.cur===k)SEAS.cur=null;SN.del=null;saveSeas();beep(220,.08);renderSeason()});
 on('[data-c]',b=>{SN.col=+b.dataset.c;$('#season').querySelectorAll('[data-c]').forEach(x=>x.classList.toggle('on',x===b));beep(600,.04)});
 const go=()=>{const a=document.activeElement;if(a&&a.blur)a.blur();
  const name=$('#snName').value.trim().replace(/\s+/g,' ');if(!name){mkToast('Type your name first');return}
  const k=pkey(name);if(SEAS.players[k]){SEAS.players[k].updated=Date.now();return hello(k)}
  const team=($('#snTeam').value.trim().replace(/\s+/g,' ')||UI.titleCase(SN.ph)).slice(0,12);
  SEAS.players[k]={name:name.slice(0,14),team,col:SN.col,diff:DIFFI,created:Date.now(),updated:Date.now(),history:[],season:newSeasonObj(1)};
  SEAS.cur=k;saveSeas();SN.view='hub';SN.tab='table';SN.ph=pick(TEAMIDEAS);beep(880,.08);renderSeason();mkToast('Season 1. Let’s go!')};
 $('#snGo').onclick=go;['#snName','#snTeam'].forEach(s=>$(s).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go()}}))}

// ---- hub ----
const LABEL={reg:'',semi:'Semifinal',final:'The Flag Bowl'};
const side=(cls,bg,city,name,rec)=>`<div class="side ${cls}" style="--tc:${bg};color:${light(bg)?'var(--ink)':'#fff'}"><small>${esc(city)}</small><b style="--n:${Math.max(6,...name.split(/\s+/).map(w=>w.length))}">${esc(name)}</b><span>${rec}</span></div>`;
function renderHub(p){
 const keep=[...$('#season').querySelectorAll('.scroll')].map(e=>e.scrollTop),S=p.season,info=nextGameInfo(S),st=standings(S),me=st.findIndex(r=>r.id==='ME'),rec=st[me],my=MYCOL[p.col]||MYCOL[0];
 const titles=p.history.filter(h=>h.champ==='ME').length;
 const place=`${ORDS[me].toLowerCase()} of 8`,cups=titles?`<span class="cups">${icon('cup')}${titles}</span>`:'';let L='';
 if(info){const t=teamById(info.opp),r=rateOf(S,info.opp),tr=st.find(x=>x.id===info.opp),sv=S.game&&S.game.opp===info.opp&&S.game.kind===info.kind?S.game:null;
  const oc=cdist(my.c,t.c)<140?'#f2f5f2':t.c,seed=id=>S.seeds?'#'+(S.seeds.indexOf(id)+1)+', ':'';
  const lab=info.kind==='reg'?`Week ${S.week+1} of 7`:LABEL[info.kind];
  L=`<div class="match ${info.kind}"><div class="mSides">${side('a',my.c,'Coach '+p.name,p.team,`${seed('ME')}${rec.w}-${rec.l}${S.phase==='reg'?', '+place:''}`)}${side('b',oc,t.city,t.name,`${seed(info.opp)}${tr.w}-${tr.l}`)}<div class="mLab">${lab}${cups}</div></div>
   <div class="mGo"><button class="btn flag big" id="snPlay">${icon('play')}${sv?'Resume game':info.kind==='reg'?'Play week '+(S.week+1):info.kind==='semi'?'Play the semifinal':'Play the Flag Bowl'}</button>${sv?`<div class="mSv"><b>${sv.G.home}–${sv.G.away}</b>${sv.G.ot?'Overtime':'Quarter '+Math.min(4,sv.G.q)}</div>`:''}</div></div>
   <div class="snCard"><h3>Scouting the ${t.name}</h3><div class="rates">${rate('Offense',r.off,'o')}${rate('Defense',r.def,'d')}</div><p>${t.about}</p><p class="sc">${icon('eye')}<span>${scouting(t)}</span></p></div>`}
 else{const ch=S.champ,ct=ch&&ch!=='ME'?teamById(ch):null,c=tCol(ch||'ME',p);
  L=`<div class="over" style="--tc:${c.c};color:${light(c.c)?'var(--ink)':'#fff'}"><div class="ocup">${icon('cup')}</div><h3 class="disp">${ch==='ME'?'Flag Bowl champions!':'Season '+S.n+' is over'}</h3><p>${ch==='ME'?`The ${esc(p.team)} won it all. Can you do it again?`:`${finishText(p.history[p.history.length-1])}${ct?` The ${ct.city} ${ct.name} won the Flag Bowl.`:''}`}</p>
   <button class="btn flag big" id="snNew">Start season ${S.n+1}</button></div>`}
 if(S.news&&S.news.length&&!S.games.length)L+=`<div class="snCard"><h3>Off-season news</h3><p>${S.news.join(' ')}</p></div>`;
 L+=`<div class="snCard row"><h3>Difficulty</h3><div class="seg">${['Rookie','Pro','All-Pro'].map((d,i)=>`<button class="${i===p.diff?'on':''}" data-df="${i}">${d}</button>`).join('')}</div></div>`;
 const tabs=[['table','Standings'],['sched','Schedule'],['teams','Teams'],['stats','Stats']];
 shell(p,`<div class="snL scroll">${L}</div><div class="snPane tabs"><div class="seg">${tabs.map(([v,n])=>`<button class="${SN.tab===v?'on':''}" data-tab="${v}">${n}</button>`).join('')}</div><div class="snIn scroll">${tab(p,st)}</div></div>`);
 if(keep.length===2)$('#season').querySelector('.snL').scrollTop=keep[0];
 const pb=$('#snPlay');if(pb)pb.onclick=()=>{beep(880,.06);playSeasonGame()};
 const nb=$('#snNew');if(nb)nb.onclick=()=>{p.season=newSeasonObj(S.n+1,S.rt);p.updated=Date.now();saveSeas();SN.tab='table';beep(880,.08);renderSeason();mkToast('Season '+p.season.n+'. Let’s go!')};
 on('[data-df]',b=>{p.diff=+b.dataset.df;saveSeas();beep(600,.05);renderHub(p)});
 on('[data-tab]',b=>{SN.tab=b.dataset.tab;beep(560,.04);renderHub(p)})}

function tab(p,st){
 const S=p.season,N=id=>nm(id,p);
 const res=g=>{const a=g.a==='ME',m=a?g.sa:g.sb,o=a?g.sb:g.sa;return `<b class="${m>o?'w':'l'}">${m>o?'Won':'Lost'} ${m}-${o}</b>`};
 const find=(k,a,b)=>S.games.find(g=>g.k===k&&((g.a===a&&g.b===b)||(g.a===b&&g.b===a)));
 const bracket=()=>{if(!S.semi)return '';
  const box=(t,a,b,k)=>{const g=a&&b?find(k,a,b):null,row=id=>{if(!id)return '<div class="tbd">To be decided</div>';const s=g?(g.a===id?g.sa:g.sb):'',o=g?(g.a===id?g.sb:g.sa):0;return `<div class="${id==='ME'?'me ':''}${g?(s>o?'win':'out'):''}"><em>${S.seeds.indexOf(id)+1}</em>${N(id)}<b>${s}</b></div>`};
   return `<div class="bx ${k}"><small>${t}</small>${row(a)}${row(b)}</div>`};
  return `<h3>Playoffs</h3><div class="brk"><div>${S.semi.map(x=>box('Semifinal',x[0],x[1],'semi')).join('')}</div>${box('The Flag Bowl',S.fin&&S.fin[0],S.fin&&S.fin[1],'final')}</div>${S.champ?`<p class="sc">${icon('cup')}<span>Champion: <b>${esc(nick(S.champ,p))}</b></span></p>`:''}`};
 if(SN.tab==='table'){const t=`<table><tr class="hd"><td></td><td>Team</td><td>W-L</td><td>For</td><td>Agst</td></tr>${st.map((r,i)=>`<tr class="${r.id==='ME'?'me':''}${i===3?' cut':''}"><td>${i+1}</td><td>${N(r.id)}</td><td>${r.w}-${r.l}</td><td>${r.pf}</td><td>${r.pa}</td></tr>`).join('')}</table>`;
  return S.semi?bracket()+'<h3>Regular season</h3>'+t:t+'<p class="note">The top 4 make the playoffs.</p>'}
 if(SN.tab==='sched'){const info=nextGameInfo(S);
  let h='<table class="sch">'+S.sched.map((wk,w)=>{const x=wk.find(q=>q.includes('ME')),o=x[0]==='ME'?x[1]:x[0],g=S.games.find(q=>q.k==='reg'&&q.w===w&&(q.a==='ME'||q.b==='ME')),now=S.phase==='reg'&&w===S.week;
   return `<tr class="${now?'me':''}"><td>Week ${w+1}</td><td>${N(o)}</td><td>${g?res(g):now?(S.game?'In progress':'Next'):''}</td></tr>`}).join('');
  ['semi','final'].forEach(k=>{const g=S.games.find(q=>q.k===k&&(q.a==='ME'||q.b==='ME')),t=k==='semi'?'Semifinal':'Flag Bowl';
   if(g)h+=`<tr><td>${t}</td><td>${N(g.a==='ME'?g.b:g.a)}</td><td>${res(g)}</td></tr>`;else if(info&&info.kind===k)h+=`<tr class="me"><td>${t}</td><td>${N(info.opp)}</td><td>${S.game?'In progress':'Next'}</td></tr>`});
  h+='</table>';const lw=Math.min(S.week,7)-1;
  if(lw>=0)h+=`<h3>Around the league, week ${lw+1}</h3><table class="lg">${S.games.filter(g=>g.k==='reg'&&g.w===lw&&g.a!=='ME'&&g.b!=='ME').map(g=>`<tr><td>${N(g.a)}</td><td>${g.sa}-${g.sb}</td><td>${N(g.b)}</td></tr>`).join('')}</table>`;
  return h}
 if(SN.tab==='teams')return TEAMS.map(t=>{const r=rateOf(S,t.id),x=st.find(q=>q.id===t.id);return `<div class="tm"><div class="tmH">${flag(t.c,t.s)}<b>${t.city} ${t.name}</b><span>${x.w}-${x.l}</span></div><div class="rates">${rate('Offense',r.off,'o')}${rate('Defense',r.def,'d')}</div><p>${t.about}</p><p class="sc">${icon('eye')}<span>${scouting(t)}</span></p></div>`}).join('');
 const s=S.stats;
 return `<div class="stG">${[['Record',s.w+'-'+s.l],['Comp/att',s.comp+'/'+s.att],['Pass yards',s.pyd],['Rush yards',s.ryd],['Touchdowns',s.td],['Interceptions',s.int],['Sacks',s.sack],['Games',s.gp]].map(([l,v])=>`<div><b>${v}</b>${l}</div>`).join('')}</div>
  <h3>Past seasons</h3>${p.history.length?`<table class="sch">${p.history.slice().reverse().map(h=>`<tr class="${h.champ==='ME'?'me':''}"><td>Season ${h.n}</td><td>${h.w}-${h.l}</td><td>${h.champ==='ME'?icon('cup')+' ':''}${cap(h.finish).replace('flag bowl','Flag Bowl')}</td></tr>`).join('')}</table>`:'<p class="note">None yet. This is your first season.</p>'}`}
})();
