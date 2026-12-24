// Play maker screen: the drawing canvas and the panel beside it. Editing rules, undo and saving live in engine.js.
(function(){
const {icon,pl}=UI,TAU=Math.PI*2;
const btn=(act,v,label,cls)=>`<button class="btn ${cls||'quiet'}" data-act="${act}"${v!=null?` data-v="${esc(v)}"`:''}>${label}</button>`;
const nice=n=>n.charAt(0)+n.slice(1).toLowerCase();
const who=k=>k==='Q'?'QB':DL(k);

const sync0=syncText;window.syncText=()=>sync0().replace(/^☁\s*/,'');
// ---- top bar ----
$('#mkBack').innerHTML=icon('back')+'Back';$('#mkUndo').innerHTML=icon('undo')+'<span>Undo</span>';$('#mkOpen').innerHTML=icon('open')+'<span>Open</span>';$('#mkSave').textContent='Save';
window.syncTop=()=>{if(!DRAFT)return;const n=$('#mkName');if(document.activeElement!==n)n.value=DRAFT.name;document.querySelectorAll('#mkCat button').forEach(b=>b.classList.toggle('on',b.dataset.c===DRAFT.cat));
 $('#mkUndo').disabled=!MK.hist.length;$('#mkOpen').classList.toggle('sel',MK.open)};
window.openMaker=fresh=>{
 G.phase='maker';['#call','#banner','#title'].forEach(s=>$(s).classList.remove('on'));$('#preBar').classList.remove('on');
 if(fresh)DRAFT=blankDraft();else if(!DRAFT){const d=load('fb_draft',null);DRAFT=d&&validShape(d)?d:blankDraft();IDS.forEach(k=>{DRAFT.paths[k].wait=DRAFT.paths[k].wait||0})}
 MK.sel=null;MK.reads=null;MK.swap=null;MK.open=false;MK.delArm=false;$('#maker').classList.add('on');syncTop();renderPanel();requestAnimationFrame(mkDraw);
 if(document.fonts&&document.fonts.load)document.fonts.load('900 20px "Sofia XC"').then(mkDraw,()=>{})};
window.closeMaker=()=>{const a=document.activeElement;if(a&&a.blur)a.blur();$('#maker').classList.remove('on');toCall()};
window.mkToYd=e=>{const c=$('#mk'),r=c.getBoundingClientRect();return[(e.clientY-r.top)/r.height*c.height/MK.ppy-0.3,(e.clientX-r.left)/r.width*c.width/MK.ppy+MKD0]};

// ---- the field ----
window.mkDraw=()=>{
 if(!DRAFT||!$('#maker').classList.contains('on'))return;
 const c=$('#mk'),r=c.getBoundingClientRect();if(!r.width||!r.height)return;const dpr=Math.min(3,window.devicePixelRatio||1);
 const cw=Math.round(r.width*dpr),ch=Math.round(r.height*dpr);if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}
 const u=MK.ppy=ch/MKAH,g=c.getContext('2d'),X=d=>(d-MKD0)*u,Y=a=>(a+0.3)*u,D=DRAFT,font=s=>`900 ${Math.round(s*u)}px "Sofia XC","Arial Narrow",sans-serif`;
 // turf
 g.fillStyle='#2c8a4b';g.fillRect(0,0,cw,ch);g.fillStyle='#319453';for(let d=-10;d<MKD1;d+=10)g.fillRect(X(d),0,5*u,ch);
 g.fillStyle='rgba(255,255,255,.28)';for(let d=-5;d<=20;d+=5)if(d)g.fillRect(X(d)-dpr*.75,0,dpr*1.5,ch);
 for(let d=-8;d<=20;d++){g.fillRect(X(d)-dpr/2,Y(9)-.25*u,dpr,.5*u);g.fillRect(X(d)-dpr/2,Y(16)-.25*u,dpr,.5*u)}
 g.textAlign='center';g.textBaseline='middle';g.font=font(1.25);g.fillStyle='rgba(255,255,255,.55)';for(let d=5;d<=20;d+=5){const x=Math.min(X(d),cw-.9*u);g.fillText(d,x,Y(1.1));g.fillText(d,x,Y(24))}
 g.fillStyle='rgba(255,255,255,.9)';g.fillRect(X(0)-1.5*dpr,0,3*dpr,ch);
 // routes
 const lw=Math.max(2.5*dpr,.4*u);g.lineJoin='round';g.lineCap='round';
 const trace=q=>{g.beginPath();g.moveTo(q[0][0],q[0][1]);for(let i=1;i<q.length-1;i++){const a=q[i-1],b=q[i],n=q[i+1],m=Math.min(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.hypot(n[0]-b[0],n[1]-b[1]))/2;g.arcTo(b[0],b[1],n[0],n[1],Math.min(.45*u,m))}g.lineTo(q[q.length-1][0],q[q.length-1][1])};
 const path=(pts,k,dash,stop,ext)=>{if(pts.length<2)return;const q=pts.map(z=>[X(z[1]),Y(z[0])]),a=q[q.length-2],b=q[q.length-1],an=Math.atan2(b[1]-a[1],b[0]-a[0]),al=MK.sel&&MK.sel!==k?.4:1,at=(t,l)=>[b[0]+Math.cos(an+t)*l,b[1]+Math.sin(an+t)*l];
  g.save();g.globalAlpha=al;g.strokeStyle=COLORS[k];g.lineWidth=MK.sel===k?lw*1.3:lw;
  if(!stop&&ext){const e=extend(pts.map(z=>z.slice()),5,26);if(e.length>pts.length){g.globalAlpha=al*.45;g.setLineDash([.05*u,.75*u]);g.beginPath();g.moveTo(b[0],b[1]);e.slice(pts.length).forEach(z=>g.lineTo(X(z[1]),Y(z[0])));g.stroke();g.globalAlpha=al}}
  g.setLineDash(dash?[.6*u,.75*u]:[]);trace(q);g.stroke();g.setLineDash([]);
  g.beginPath();if(stop){g.moveTo(...at(Math.PI/2,.75*u));g.lineTo(...at(-Math.PI/2,.75*u))}else{g.moveTo(...at(2.5,1*u));g.lineTo(b[0],b[1]);g.lineTo(...at(-2.5,1*u))}g.stroke();g.restore()};
 path([D.pos.Q].concat(D.qb),'Q',true,1);
 IDS.forEach(k=>{const pa=D.paths[k];path([D.pos[k]].concat(pa.pts),k,D.runners.includes(k),pa.stop,true)});
 // the line under your finger
 const dg=MK.drag;
 if(dg&&(dg.type==='draw'||dg.type==='extend')&&dg.moved){const cur=dg.type==='extend'?(dg.id==='Q'?D.qb:D.paths[dg.id].pts):[],from=cur.length?cur[cur.length-1]:D.pos[dg.id];
  g.save();g.strokeStyle='#fff';g.lineWidth=lw*1.2;g.beginPath();g.moveTo(X(from[1]),Y(from[0]));dg.pts.forEach(z=>g.lineTo(X(z[1]),Y(z[0])));g.stroke();g.restore()}
 // bend points of the selected route
 const sp=selPts(),hr=.62*u;if(sp&&!MK.reads&&!MK.swap)sp.forEach((z,i)=>{const act=dg&&dg.type==='handle'&&dg.idx===i;g.beginPath();g.arc(X(z[1]),Y(z[0]),act?hr*1.35:hr,0,TAU);g.fillStyle='#fff';g.fill();g.lineWidth=.22*u;g.strokeStyle=MK.sel==='Q'?COLORS.Q:'#12291f';g.stroke()});
 // players
 const R=1.02*u,order=MK.reads||draftToPlay(D).prog;
 ['Q'].concat(IDS).forEach(k=>{const p=D.pos[k],x=X(p[1]),y=Y(p[0]),pickMe=k!=='Q'&&(MK.swap?k!==MK.swap.from:MK.reads&&!MK.reads.includes(k));
  if(MK.sel===k){g.fillStyle='rgba(255,255,255,.38)';g.beginPath();g.arc(x,y,R*1.65,0,TAU);g.fill()}
  if(pickMe){g.strokeStyle='#ffd91a';g.lineWidth=.24*u;g.setLineDash([.5*u,.45*u]);g.beginPath();g.arc(x,y,R*1.45,0,TAU);g.stroke();g.setLineDash([])}
  if(k==='C'){g.save();g.translate(x+1.6*u,y);g.fillStyle='#8a4a22';g.strokeStyle='#fff';g.lineWidth=.1*u;g.beginPath();g.ellipse(0,0,.62*u,.38*u,0,0,TAU);g.fill();g.stroke();g.beginPath();g.moveTo(-.25*u,0);g.lineTo(.25*u,0);g.stroke();g.restore()}
  g.beginPath();g.arc(x,y,R,0,TAU);g.fillStyle=COLORS[k];g.fill();g.lineWidth=.2*u;g.strokeStyle='#12291f';g.stroke();
  g.fillStyle='#10201a';g.font=font(k==='Q'?1.15:1.5);g.fillText(who(k),x,y+.08*u);
  const n=order.indexOf(k);if(k!=='Q'&&n>=0&&(MK.reads||!D.runners.includes(k))){const bx=x-1.05*u,by=y-1.05*u;g.fillStyle='#fff';g.beginPath();g.arc(bx,by,.62*u,0,TAU);g.fill();g.fillStyle='#12291f';g.font=font(1.05);g.fillText(n+1,bx,by+.06*u)}
  if(D.runners.includes(k)){g.font=font(1);const w=g.measureText('Run').width+.6*u;g.fillStyle='#ffd91a';g.beginPath();g.roundRect?g.roundRect(x-w/2,y+1.15*u,w,1.15*u,.3*u):g.rect(x-w/2,y+1.15*u,w,1.15*u);g.fill();g.fillStyle='#12291f';g.fillText('Run',x,y+1.76*u)}});
};

// ---- the panel ----
window.hintText=()=>{
 if(MK.open)return 'Pick a play to start from.';
 if(MK.reads)return 'Tap receivers in the order you read them.';
 if(MK.swap)return 'Tap another player.';
 if(MK.mode==='move')return 'Drag a player to move him and his route. Drag a white dot to bend a route.';
 if(MK.sel)return `Drag from ${MK.sel==='Q'?'the QB':DL(MK.sel)} to draw a new path, or tap to add a point. Double-tap a white dot to delete it.`;
 return 'Tap a player, then drag from him to draw his route.'};
// little pictures of what each preset would do, made with the real presets on a throwaway copy of the play
function preview(fn){const d=DRAFT,h=MK.hist;let out;try{MK.hist=[];DRAFT=JSON.parse(JSON.stringify(d));out=fn(DRAFT)}finally{DRAFT=d;MK.hist=h}return out}
function glyph(pts,stop,c){const xs=pts.map(p=>p[1]),ys=pts.map(p=>p[0]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),k=Math.min(30/Math.max(x1-x0,5),18/Math.max(y1-y0,4)),q=pts.map(p=>[20+(p[1]-(x0+x1)/2)*k,14+(p[0]-(y0+y1)/2)*k]);
 const a=q[q.length-2]||q[0],b=q[q.length-1],an=Math.atan2(b[1]-a[1],b[0]-a[0]),at=(t,l)=>`${(b[0]+Math.cos(an+t)*l).toFixed(1)} ${(b[1]+Math.sin(an+t)*l).toFixed(1)}`;
 return `<svg class="gl" viewBox="0 0 40 28" aria-hidden="true"><g fill="none" stroke="${c||'currentColor'}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M${q.map(z=>z[0].toFixed(1)+' '+z[1].toFixed(1)).join('L')}"/>${q.length>1?`<path d="${stop?`M${at(Math.PI/2,3.5)}L${at(-Math.PI/2,3.5)}`:`M${at(2.5,5.5)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}L${at(-2.5,5.5)}`}"/>`:''}</g><circle cx="${q[0][0].toFixed(1)}" cy="${q[0][1].toFixed(1)}" r="3" fill="var(--ink)"/></svg>`}
const formGlyph=f=>`<svg class="gl" viewBox="0 0 40 28" aria-hidden="true"><path d="M28 1V27" stroke="var(--line)" stroke-width="1.5"/>${['Q'].concat(IDS).map(k=>`<circle cx="${28+f[k][1]*3.6}" cy="${1.5+f[k][0]}" r="2.9" fill="${COLORS[k]}" stroke="var(--ink)" stroke-width=".8"/>`).join('')}</svg>`;
const RUNR=/JET|SWEEP|DIVE/;
const choice=(act,label,opts,on)=>`<div class="mko"><span>${label}</span><div class="seg">${opts.map((o,i)=>`<button class="${i===on?'on':''}"${i===on?'':` data-act="${act}"`}>${o}</button>`).join('')}</div></div>`;
const tile=(act,n,g)=>`<button class="tile" data-act="${act}" data-v="${esc(n)}">${g}<span>${esc(nice(n))}</span></button>`;

window.renderPanel=()=>{
 const el=$('#mkPanel'),D=DRAFT,top=el.scrollTop;let h='';const mode=MK.open?'open':MK.reads?'reads':MK.swap?'swap':MK.sel||'play';
 $('#mkHint').textContent=hintText();$('#mkOpen').classList.toggle('sel',MK.open);$('#mkUndo').disabled=!MK.hist.length;
 if(MK.open){
  const grp=(t,list)=>list.length?`<h3>${t}</h3><div class="mkps">${list.map(p=>`<button class="mkp" data-act="load" data-v="${esc(p.id)}">${UI.diag(p)}<span>${esc(p.name)}</span></button>`).join('')}</div>`:'';
  h=`<div class="hd"><b>Open a play</b><span class="grow"></span>${btn('new',null,icon('plus')+'Blank play','')}${btn('closeOpen',null,'Cancel')}</div><p>Opening one of your saved plays edits it. Any other play opens as a copy you can change.</p>`
   +grp('My plays',MINE)+grp('Game plan',GP)+grp('Short + run',GP3)+grp('Your playbook',PLAYS)+grp('New play ideas',IDEAS)}
 else if(MK.reads){
  h=`<div class="hd"><b>Set your reads</b></div><p>Tap your receivers in the order you read them. ${MK.reads.length} of ${IDS.length} set.</p>
   <ol class="mkr">${IDS.map((_,i)=>`<li>${MK.reads[i]?pl(MK.reads[i]):'<i class="pl none"></i>'}</li>`).join('')}</ol><div class="row">${btn('readsDone',null,'Done','')}${btn('readsCancel',null,'Cancel')}</div>`}
 else if(MK.swap){
  h=`<div class="hd"><b>${MK.swap.kind==='spots'?'Switch spots':'Trade routes'}</b></div><p>Tap the player who should ${MK.swap.kind==='spots'?'switch spots':'trade routes'} with ${pl(MK.swap.from)}</p>
   <div class="mkw">${IDS.filter(k=>k!==MK.swap.from).map(k=>`<button data-swap="${k}" aria-label="${who(k)}">${pl(k)}</button>`).join('')}</div><div class="row">${btn('swapCancel',null,'Cancel')}</div>`}
 else{
  h=`<div class="hd"><div class="mkw">${['Q'].concat(IDS).map(k=>`<button data-sel="${k}" class="${MK.sel===k?'on':''}" aria-label="Select ${who(k)}">${pl(k)}</button>`).join('')}</div><span class="grow"></span><div class="seg">${[['draw','pen','Draw'],['move','move','Move']].map(([m,i,t])=>`<button data-act="mode" data-v="${m}" class="${MK.mode===m?'on':''}">${icon(i)} ${t}</button>`).join('')}</div></div>`;
  if(MK.sel==='Q'){
   h+=`<h3>Drop or rollout</h3><div class="tiles q">${['SHORT DROP','DEEP DROP','ROLL ↑','ROLL ↓','BOOT ↑','BOOT ↓'].map(n=>tile('qb',n,glyph(preview(d=>{qbPreset(n);return[d.pos.Q].concat(d.qb)}),1,COLORS.Q))).join('')}</div>
    <div class="opts">${choice('wait','He moves',['At the snap','After a fake'],D.qbDelay>0.5?1:0)}</div><div class="row">${btn('clear',null,'Clear')}${btn('done',null,icon('check')+'Done','')}</div>
    <p>“After a fake” holds him in place for a play fake before he moves.</p>`}
  else if(MK.sel){
   const k=MK.sel,pa=D.paths[k],isR=D.runners.includes(k),t=n=>{const z=preview(d=>{routePreset(n,k);return{pts:[d.pos[k]].concat(d.paths[k].pts),stop:d.paths[k].stop}});return tile('route',n,glyph(z.pts,z.stop,COLORS[k]))};
   h+=(isR&&!handoffOK(k)?`<p class="warn">${DL(k)}’s path never comes within 4 yards of the QB behind the line, so you can’t hand it to him. Run it closer to the QB.</p>`:'')
    +`<h3>Routes for ${DL(k)}</h3><div class="tiles">${ROUTES.filter(n=>!RUNR.test(n)).map(t).join('')}</div><h3>Handoff paths</h3><div class="tiles">${ROUTES.filter(n=>RUNR.test(n)).map(t).join('')}</div>
    <div class="opts">${choice('stop','At the end',['Keep running','Stop'],pa.stop?1:0)}${choice('runner','Can take a handoff',['No','Yes'],isR?1:0)}${choice('wait','He starts',['At the snap','Late'],pa.wait?1:0)}</div>
    <div class="row">${btn('flip',null,'Flip route')}${btn('swapS',null,'Switch spots')}${btn('swapR',null,'Trade routes')}${btn('clear',null,'Clear')}${btn('done',null,icon('check')+'Done','')}</div>`}
  else{
   h+=`<h3>Formation</h3><div class="tiles f">${Object.keys(FORMS).map(n=>tile('form',n,formGlyph(FORMS[n]))).join('')}</div>
    <h3>Whole play</h3><div class="row">${btn('reads',null,'Set reads')}${btn('mirror',null,'Mirror')}${btn('clearall',null,'Clear routes')}${btn('new',null,icon('plus')+'New')}${D.id&&MINE.find(m=>m.id===D.id)?btn('del',null,MK.delArm?'Tap again to delete':icon('trash')+'Delete',MK.delArm?'danger':'quiet'):''}</div>
    <h3><label for="mkKey">Key read (optional)</label></h3><input id="mkKey" maxlength="60" placeholder="The flat defender" value="${esc(D.key||'')}"><p class="sync">${syncText()}</p>`}
 }
 el.innerHTML=h;el.scrollTop=el.dataset.mode===mode?top:0;el.dataset.mode=mode;
 const ki=$('#mkKey');if(ki)ki.oninput=()=>{DRAFT.key=ki.value;save('fb_draft',DRAFT)};
};
$('#mkPanel').addEventListener('click',e=>{
 const s=e.target.closest('[data-sel]'),w=e.target.closest('[data-swap]');
 if(s){MK.sel=MK.sel===s.dataset.sel?null:s.dataset.sel;MK.delArm=false;renderPanel();mkDraw()}
 else if(w&&MK.swap){const k=w.dataset.swap,f=MK.swap.from,kind=MK.swap.kind;MK.swap=null;doSwap(f,k,kind);MK.sel=kind==='spots'?k:f;mkToast(DL(f)+' and '+DL(k)+(kind==='spots'?' switched spots':' traded routes'));mkChanged()}});
})();
