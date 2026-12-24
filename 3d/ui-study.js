// Study: how to read a defense, every game plan play against every coverage, and the read drill.
// The words, reads and scoring data come from engine.js.
(function(){
const {icon,pl}=UI,box=$('#study');
const nice=t=>{t=String(t);return t.charAt(0)+t.slice(1).toLowerCase()};
const covN=(c,rush)=>c==='man'?(rush===false?'man (Cover 1)':'man'):nice(COV[c].n);
box.innerHTML=`<div id="stTop"><button class="btn quiet" id="stBack">${icon('back')}Back</button><div id="stTabs" class="scrollx"></div></div><div id="stBody"><div id="stDia"></div><div id="stSide"><div id="stChips"></div><div id="stRight" class="scroll"></div></div></div>`;
$('#stBack').onclick=()=>{beep(440,.04);closeStudy()};

// ---- whiteboard diagram: the play, the defense, where it goes at the snap, your key and your reads ----
window.stDiag=(p,o)=>{
 const k=10,d0=-7,d1=17.5,n=v=>+v.toFixed(1),X=d=>n((d-d0)*k),Y=a=>n(a*k),w=(d1-d0)*k,h=25*k,pt=q=>X(q[1])+' '+Y(q[0]);
 let s=`<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Play diagram" font-family="Sofia XC,Arial Narrow,sans-serif" font-weight="900" text-anchor="middle"><rect width="${w}" height="${h}" fill="#2c8a4b"/>`;
 for(let d=-10;d<d1;d+=10)s+=`<rect x="${X(d)}" width="${5*k}" height="${h}" fill="#319453"/>`;
 [5,10,15].forEach(d=>s+=`<path d="M${X(d)} 0V${h}" stroke="#fff" stroke-opacity=".28" stroke-width="1.2"/><text x="${X(d)}" y="11" font-size="11" fill="#fff" fill-opacity=".6">${d}</text>`);
 s+=`<path d="M${X(0)} 0V${h}" stroke="#fff" stroke-opacity=".9" stroke-width="2.6"/>`;
 const defs=o.cov?stDefs(p.pos,o.cov,o.rush):[],keys=new Set(o.keys||[]),dim=new Set(o.dim||[]);
 if(o.snap)defs.filter(d=>d.type==='zone').forEach(d=>{const [x0,x1]=d.box,c=d.deep?'#9fe4ff':'#ffd91a';s+=`<ellipse cx="${X(d.lm[1])}" cy="${d.deep?Y((x0+x1)/2):Y(d.lm[0])}" rx="${(d.deep?3:2.6)*k}" ry="${n(d.deep?Math.min(9,(x1-x0)/2*.95)*k:Math.min(5.5,(x1-x0)/2)*k)}" fill="${c}" fill-opacity=".2" stroke="${c}" stroke-opacity=".6" stroke-width="1.2" stroke-dasharray="1 4" stroke-linecap="round"/>`});
 const end=(a,b,stop,l)=>{const ax=X(a[1]),ay=Y(a[0]),bx=X(b[1]),by=Y(b[0]),an=Math.atan2(by-ay,bx-ax),r=(t,m)=>n(bx+Math.cos(an+t)*m)+' '+n(by+Math.sin(an+t)*m);return stop?`M${r(Math.PI/2,l*.8)}L${r(-Math.PI/2,l*.8)}`:`M${r(2.5,l)}L${bx} ${by}L${r(-2.5,l)}`};
 const line=(pts,c,sw,dash,stop,op)=>{const a=pts[pts.length-2],b=pts[pts.length-1];s+=`<g fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" opacity="${op||1}"><path d="M${pts.map(pt).join('L')}"${dash?` stroke-dasharray="${dash}"`:''}/><path d="${end(a,b,stop,sw>2.5?7:5)}"/></g>`};
 const qp=[p.pos.Q].concat(p.qb||[]);if(qp.length>1)line(qp,COLORS.Q,2.6,'5 5');
 const ends={};
 IDS.forEach(id=>{const pa=p.paths[id];if(!pa||!pa.pts.length){ends[id]=p.pos[id];return}let pts=[p.pos[id]].concat(pa.pts);ends[id]=pts[pts.length-1];if(!pa.stop)pts=extend(pts.map(q=>q.slice()),3,d1-.8);line(pts,COLORS[id],dim.has(id)?2.8:3.8,p.runners.includes(id)&&p.cat!=='PASS'?'5 6':'',pa.stop,dim.has(id)?.42:1)});
 const rushPos=[14.5,7.5],go=(a,b,c)=>{if(dist(a,b)<1.6)return;line([add(a,mul(unit(sub(b,a)),.8)),b],c,1.8,'.1 4')};
 if(o.snap){defs.forEach(d=>{if(d.type==='zone')go(d.pre,d.lm,d.deep?'#c9f0ff':'#ffeb8a');else{const pa=p.paths[d.man],tg=pa&&pa.pts.length?pa.pts[0]:p.pos[d.man];go(d.pre,[tg[0],Math.max(tg[1]+1.2,.5)],'#ffc0b2')}});if(o.rush)go(rushPos,add(p.pos.Q,[0,1.2]),'#ff8c73')}
 const dot=(q,c,l)=>`<circle cx="${X(q[1])}" cy="${Y(q[0])}" r="7.2" fill="#0d2b22" stroke="${c}" stroke-width="2.4"/>`+(l?`<text x="${X(q[1])}" y="${n(Y(q[0])+3.6)}" font-size="10" fill="#fff">${l}</text>`:'');
 if(o.rush)s+=dot(rushPos,'#ff5638','R');
 defs.forEach(d=>{const x=X(d.pre[1]),y=Y(d.pre[0]);s+=dot(d.pre,d.type==='man'?'#ff9c86':d.deep?'#9fe4ff':'#ffd91a');
  if(keys.has(d.r)){const ty=y<24?y+16:y-24;s+=`<circle cx="${x}" cy="${y}" r="12" fill="none" stroke="#ffd91a" stroke-width="2.8"/><rect x="${x-11}" y="${ty-3}" width="22" height="12" rx="3" fill="#ffd91a"/><text x="${x}" y="${ty+6.8}" font-size="10.5" fill="#12291f">Key</text>`}});
 IDS.concat('Q').forEach(id=>{const q=p.pos[id];s+=`<circle cx="${X(q[1])}" cy="${Y(q[0])}" r="9" fill="${COLORS[id]}" stroke="#12291f" stroke-width="1.6"/><text x="${X(q[1])}" y="${n(Y(q[0])+4.6)}" font-size="13" fill="#10201a">${id==='Q'?'Q':DL(id)}</text>`});
 (o.steps||[]).forEach((st,i)=>{const e=ends[st[0]];if(e)s+=`<rect x="${X(e[1])-7.5}" y="${Y(e[0])-7.5}" width="15" height="15" rx="4" fill="${i?'#fff':'#ffd91a'}" stroke="#12291f" stroke-width="1.6"/><text x="${X(e[1])}" y="${n(Y(e[0])+4.4)}" font-size="12.5" fill="#12291f">${i+1}</text>`});
 (o.x||[]).forEach(st=>{const e=ends[st[0]];if(e){const x=X(e[1]),y=Y(e[0]);s+=`<rect x="${x-6.5}" y="${y-6.5}" width="13" height="13" rx="4" fill="#ff5638" stroke="#12291f" stroke-width="1.4"/><path d="M${x-2.8} ${y-2.8}l5.6 5.6m0-5.6l-5.6 5.6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`}});
 return s+'</svg>'};
const DUMMY={pos:SPREAD_POS,paths:{X:{pts:[]},Y:{pts:[]},Z:{pts:[]},C:{pts:[]}},runners:[],qb:[],cat:'PASS'};

// ---- pieces ----
const step=(num,cls,body)=>`<li><i class="n ${cls}">${num}</i><div>${body}</div></li>`;
const rec=(st)=>`<span class="rt">${pl(st[0])}${esc(nice(st[1]))}</span>`;
window.stStepsHtml=L=>`<ol class="steps">${L.steps.map((st,i)=>step(i+1,i?'':'one',rec(st)+`<p>${relab(st[2])}</p>`)).join('')}${L.x.map(st=>step(icon('x'),'no',rec(st)+`<p>${relab(st[2])}</p>`)).join('')}</ol>`;
window.drillLbl=(pid,id)=>{const S=STUDY[pid];return S.lbl?S.lbl[id]:gpOf(pid).base[id]};
const sec=(t,b)=>`<h3>${t}</h3>${b}`;
window.openStudy=from=>{if(from)ST.from=from;if(ST.view==='drill'&&!DQ)newDrill();$('#title').classList.remove('on');$('#call').classList.remove('on');box.classList.add('on');renderStudy()};
window.closeStudy=()=>{box.classList.remove('on');if(ST.from==='call')toCall();else UI.showTitle()};
function show(dia,chips,right,key){$('#stDia').innerHTML=dia;$('#stChips').innerHTML=chips;const r=$('#stRight');r.innerHTML=right;r.scrollTop=0}

window.renderStudy=()=>{
 const tabs=[['primer','How to read']].concat(GP.map(p=>[p.id,p.name])).concat([['drill','Read drill']]),tb=$('#stTabs');
 tb.innerHTML=tabs.map(([v,n])=>`<button class="${ST.view===v?'on ':''}${v==='drill'?'dr':''}" data-v="${v}">${v==='drill'?icon('target'):''}${esc(n)}</button>`).join('');
 tb.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{ST.view=b.dataset.v;stSave();if(ST.view==='drill'&&!DQ)newDrill();beep(560,.04);renderStudy()});
 const on=tb.querySelector('.on');if(on)tb.scrollLeft=on.offsetLeft-tb.offsetLeft-(tb.clientWidth-on.offsetWidth)/2;
 if(ST.view==='drill')return renderDrill();
 const chips=`<div class="seg">${COVIDS.map(c=>`<button class="${ST.cov===c?'on':''}" data-c="${c}">${nice(COV[c].n)}</button>`).join('')}</div><div class="seg" data-r="1">${['Rush','No rush'].map((t,i)=>`<button class="${(i===0)===!!ST.rush?'on':''}">${t}</button>`).join('')}</div><div class="seg" data-s="1">${['Before snap','After'].map((t,i)=>`<button class="${(i===1)===!!ST.snap?'on':''}">${t}</button>`).join('')}</div>`;
 const T=COVTELL[ST.cov];let dia,right;
 if(ST.view==='primer'){
  dia=stDiag(DUMMY,{cov:ST.cov,rush:ST.rush,snap:ST.snap});
  right=`<h2>${ST.cov==='man'?(ST.rush?'Man':'Man (Cover 1)'):nice(COV[ST.cov].n)}</h2>${ST.rush?'':`<p class="note">${T.nr}</p>`}
  ${sec('Before the snap',`<p>${T.look}</p>`)}${sec('At the snap',`<p>${T.snap}</p>`)}${sec('Where it’s soft',`<p>${T.beat}</p>`)}
  <p class="leg"><span><i style="background:#ffd91a"></i>Short zones</span><span><i style="background:#9fe4ff"></i>Deep zones</span><span><i style="background:#ff9c86"></i>Man defenders</span></p>
  ${sec('Your read routine',`<ol class="steps">${[
   ['Count the deep defenders.','None deep = man. One in the middle = Cover 3 (or Cover 1 if everyone else is across from a receiver). Two = Cover 2. Four across = Cover 4.'],
   ['Find the rusher.','Someone 7 yards off the ball in the middle means 4 in coverage, so get it out by the count of 3. No rusher means 5 in coverage: more time, less space, and in the game you can’t run.'],
   ['Know your key.','Every play has one defender whose choice tells you where to throw. Watch him, not your receivers.'],
   ['Confirm at the snap.','Defenders turning and running with receivers = man. Dropping to spots and facing you = zone.'],
   ['1, 2, 3, throw.','Go through the progression in order, in rhythm with your drop. Don’t hold it waiting for the shot.']].map(([a,b],i)=>step(i+1,i?'':'one',`<b>${a}</b><p>${b}</p>`)).join('')}</ol>`)}
  <p>Tap a coverage to see it, then pick a play up top.</p>`}
 else{
  const p=gpOf(ST.view),S=STUDY[ST.view],L=stLook(ST.view,ST.cov,ST.rush);
  dia=stDiag(p,{cov:ST.cov,rush:ST.rush,snap:ST.snap,steps:L.steps,x:L.x,keys:ST.snap?L.keys:[],dim:L.x.map(s=>s[0])});
  right=`<div class="top"><h2>${esc(p.name)} <span>vs ${covN(ST.cov,ST.rush)}</span></h2><button class="btn flag" id="stRun">Run this look</button></div>
  <p class="key">${icon('eye')}<span><b>${L.keys.length?'Key defender':'What you’ll see'}</b> ${relab(L.key)}</span></p>
  ${sec(S.run?'Give or keep':'Progression',stStepsHtml(L))}
  <p class="hot">${icon(ST.rush?'bolt':'check')}<span><b>${ST.rush?'Hot read':'No rusher'}</b> ${ST.rush?relab(S.hot):'Nobody is coming, so let the routes finish. In the game you can’t run this down.'}</span></p>
  ${sec('The look',`<p>${T.look}${ST.rush?'':' '+relab(L.nr)}</p>`)}${sec('The idea',`<p>${relab(S.sum)}</p>`)}`}
 show(dia,chips,right);
 $('#stChips').querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{ST.cov=b.dataset.c;stSave();beep(620,.04);renderStudy()});
 $('#stChips').querySelector('[data-r]').onclick=()=>{ST.rush=!ST.rush;stSave();beep(520,.04);renderStudy()};
 $('#stChips').querySelector('[data-s]').onclick=()=>{ST.snap=!ST.snap;stSave();beep(700,.04);renderStudy()};
 const rb=$('#stRun');if(rb)rb.onclick=()=>{unlockAudio();studyPractice(ST.view,ST.cov,ST.rush)};
};

// ---- read drill: name the coverage, then the first read ----
window.renderDrill=()=>{
 const q=DQ,p=gpOf(q.pid),S=STUDY[q.pid],L=stLook(q.pid,q.cov,q.rush),T=COVTELL[q.cov],done=q.stage==='done',first=L.steps[0][0];
 const dia=stDiag(p,{cov:q.cov,rush:q.rush,snap:q.stage!=='cov',steps:done?L.steps:null,x:done?L.x:null,keys:done?L.keys:[]});
 const score=`<div class="score"><span><b>${DR.streak}</b>streak</span><span><b>${DR.best}</b>best</span><span><b>${DR.right}/${DR.total}</b>first reads right</span></div>`;
 const fb=(ok,t)=>`<div class="fb ${ok?'ok':'bad'}">${icon(ok?'check':'x')}<span>${t}</span></div>`;
 let r=`<h2>${esc(p.name)}</h2>`;
 if(q.stage==='cov')r+=`<p>Here’s the defense before the snap${q.rush?', with a rusher':', with no rusher'}.</p><p class="ask">What coverage is it?</p><div class="ans">${COVIDS.map(c=>`<button class="btn quiet" data-a="${c}">${nice(COV[c].n)}</button>`).join('')}</div>`;
 else{
  const ok1=q.a1===q.cov,cn=covN(q.cov,q.rush);r+=fb(ok1,`${ok1?'Right, it’s':'It’s'} ${cn}`);
  if(q.stage==='read'){const ids=S.run?['Z','X','C','Y']:['X','Y','Z','C'];
   r+=`<p>${T.look}${q.rush?'':' '+relab(L.nr)}</p><p>Now the snap. The arrows show where the defense goes.</p><p class="ask">${S.run?'Give it, or keep it and throw to who?':'Where do you go first?'}</p><div class="ans">${ids.map(id=>`<button class="btn quiet" data-a="${id}">${pl(id)}${esc(nice(drillLbl(q.pid,id)))}</button>`).join('')}</div>`}
  else{const ok2=q.a2===first;
   r+=fb(ok2,`${ok2?'Right,':'First read is'}&nbsp; ${pl(first)}&nbsp; ${esc(nice(drillLbl(q.pid,first)))}`)+`<div class="act"><button class="btn flag" data-n="1">Next look</button><button class="btn quiet" data-p="1">Run this look</button></div>
   <p class="key">${icon('eye')}<span><b>${L.keys.length?'Key defender':'What you’ll see'}</b> ${relab(L.key)}</span></p>${sec(S.run?'Give or keep':'Progression',stStepsHtml(L))}${sec('The look',`<p>${T.look}${q.rush?'':' '+relab(L.nr)}</p>`)}`}}
 show(dia,score,r);
 const R=$('#stRight');
 R.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=b.dataset.a;
  if(q.stage==='cov'){q.a1=a;q.stage='read';beep(a===q.cov?880:220,.07)}
  else{q.a2=a;q.stage='done';const ok=a===first;DR.total++;if(ok)DR.right++;DR.streak=ok&&q.a1===q.cov?DR.streak+1:0;DR.best=Math.max(DR.best,DR.streak);save('fb_drill',{best:DR.best,right:DR.right,total:DR.total});beep(ok?880:220,.07)}
  renderDrill()});
 const n=R.querySelector('[data-n]');if(n)n.onclick=()=>{newDrill();beep(560,.04);renderDrill()};
 const pr=R.querySelector('[data-p]');if(pr)pr.onclick=()=>{unlockAudio();studyPractice(q.pid,q.cov,q.rush)};
};
})();
