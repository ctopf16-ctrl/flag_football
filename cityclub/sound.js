// City Club's own sound: dusty boom-bap, shoes on grass and a few loud friends on the sideline. It plugs into the shared
// sound code in ../3d/engine.js and ../3d/audio.js. Everything checks that audio is running first, so nothing here can throw.
(function(){
const now=()=>AC&&AC.state==='running'?AC.currentTime:0,R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const filt=(type,f,q)=>{const b=AC.createBiquadFilter();b.type=type;b.frequency.value=f;if(q)b.Q.value=q;return b},vol=v=>{const g=AC.createGain();g.gain.value=v;return g};

// ---- voices and hands
const VOW={oh:[[480,5,1],[820,7,.55],[2500,9,.08]],ah:[[740,5,1],[1180,7,.6],[2600,9,.12]],ay:[[520,6,1],[1850,8,.45],[2550,9,.14]],ha:[[690,5,1],[1300,6,.5],[2500,8,.12]]};
function voice(t,f,dur,v,g,o){o=o||{};const s=AC.createOscillator(),e=AC.createGain();s.type='sawtooth';s.frequency.setValueAtTime(f,t);s.frequency.linearRampToValueAtTime(f*(o.up||1.2),t+dur*.35);s.frequency.linearRampToValueAtTime(f*(o.end||.78),t+dur+.1);
 env(e,t,dur,{g:g*2.2,a:o.a||.05,s:.8,dc:dur*.6,r:o.r||.18});VOW[v].forEach(([F,q,k])=>{const b=filt('bandpass',F*(o.sz||1),q),m=vol(k);s.connect(b);b.connect(m);m.connect(e)});e.connect(SFXB);s.start(t);s.stop(t+dur+.5)}
function crew(v,n,g,dur,o){let t=now();if(!t)return;t+=o&&o.wait||0;for(let i=0;i<n;i++)voice(t+R(0,.14),pick([118,132,150,176,205,238])*R(.93,1.07),dur*R(.8,1.2),v,g*R(.6,1),Object.assign({sz:R(.93,1.12)},o));noise(SFXB,t,dur,{pink:1,f:v==='oh'?620:1000,q:1.4,g:g*1.1,a:.08,s:.7,r:.25})}
function laugh(g,wait){const t=now();if(!t)return;const f=R(150,230),n=4+Math.floor(Math.random()*3);for(let i=0;i<n;i++)voice(t+(wait||0)+i*.135,f*(1.15-i*.04),.055,'ha',g*(1-i*.11),{a:.012,r:.05,up:1.08,end:.9})}
const clap=(t,g)=>noise(SFXB,t,.02,{f:R(1050,1900),q:1.6,g,a:.001,s:.4,dc:.012,r:.05});
function claps(dur,g,wait){const t=now();if(!t)return;for(let p=0;p<4;p++){const gap=R(.2,.27);for(let x=R(0,.2);x<dur;x+=gap*R(.94,1.06))clap(t+(wait||0)+x,g*R(.5,1)*(1-.6*x/dur))}}
let lastOh=0;const react=(p,v)=>{const t=now();if(!t||t-lastOh<1.4||Math.random()>p)return;lastOh=t;crew('oh',4,.05*v,.55,{wait:.1,up:1.28,end:.7});const r=Math.random();if(r<.35)laugh(.05*v,.75);else if(r<.65)claps(.9,.05*v,.5)};

// ---- shoes, ball and body
let lastStep=0,lastSq=0;
// a hard cut on grass: the blades tear, then the dirt gives
const rip=(v,wait)=>{let t=now();if(!t)return;t+=wait||0;const d=R(.06,.12);noise(SFXB,t,d,{pink:1,f:R(1300,1800),f2:R(500,700),q:.8,g:.2*v,a:.006,s:.7,r:.06});noise(SFXB,t+.01,.03,{ft:'lowpass',f:420,g:.13*v,a:.002,s:.4,r:.04})};
const slap=(v,wait)=>{let t=now();if(!t)return;t+=wait||0;noise(SFXB,t,.024,{pink:1,f:R(600,950),q:.7,g:.15*v,a:.003,s:.4,dc:.014,r:.04});tone(SFXB,t,R(85,110),.04,{type:'sine',to:48,g:.18*v,a:.002,s:.4,r:.035})};
const pat=(v,wait)=>{let t=now();if(!t)return;t+=wait||0;noise(SFXB,t,.018,{f:R(1300,1900),q:.8,g:.15*v,a:.001,s:.35,dc:.01,r:.03});tone(SFXB,t,R(105,135),.035,{type:'sine',to:58,g:.17*v,a:.001,s:.4,r:.03})}; // hands on the ball
const air=(v,f,f2,d,wait)=>{let t=now();if(!t)return;t+=wait||0;noise(SFXB,t,d,{pink:1,f,f2,q:1.2,g:.34*v,a:d*.45,s:.8,r:.08})};
const LS=window.LSND={
 step(v,hard,sp){const t=now();if(!t||t-lastStep<.035)return;lastStep=t;v*=R(.75,1.1);noise(SFXB,t,.022,{pink:1,f:R(650,1100),q:.7,g:(.045+hard*.08)*v,a:.003,s:.35,dc:.012,r:.035});tone(SFXB,t,R(85,110),.03,{type:'sine',to:48,g:(.065+hard*.06)*v,a:.001,s:.4,r:.025});
  if(hard>.45&&t-lastSq>.3&&Math.random()<.5){lastSq=t;rip(v*(.35+hard*.5),.01)}else if(sp>4)noise(SFXB,t+.02,.035,{f:3200,f2:1800,q:.7,g:.012*v,a:.004,s:.5,r:.02})},
 breath(v,wait){let t=now();if(!t)return;t+=wait||0;noise(SFXB,t,.24,{pink:1,f:900,f2:1500,q:1.1,g:.042*v,a:.11,s:.7,r:.1});noise(SFXB,t+.46,.32,{pink:1,f:1300,f2:520,q:.9,g:.062*v,a:.05,s:.6,r:.16})},
 grunt(v){const t=now();if(!t)return;voice(t,R(105,130),.09,'ah',.05*v,{a:.012,r:.06,up:1.05,end:.7})},
 hit(v){const t=now();if(!t)return;tone(SFXB,t,125,.09,{type:'sine',to:44,g:.32*v,a:.002,s:.5,r:.06});noise(SFXB,t,.04,{ft:'lowpass',f:1400,g:.16*v,a:.001,s:.4,r:.04})},
 // the showy stuff
 move(n){const t=now();if(!t)return;
  if(n==='juke'){if(t-lastSq>.2){lastSq=t;rip(1);slap(.8,.05)}react(.45,1)}
  else if(n==='spin'){air(1,420,1900,.24);air(.6,1500,500,.2,.18);rip(.8,.04);slap(.7,.3);react(.7,1.1)}
  else if(n==='hurdle'){slap(1);LS.grunt(.7);air(1,350,1400,.32,.03);slap(1.25,.4);LS.hit(.3);rip(.4,.42);react(.9,1.25)}
  else if(n==='highstep'){for(let i=0;i<4;i++)slap(.7,i*.13);laugh(.05,.2);crew('ay',3,.045,.35,{up:1.2,end:1})}
  else if(n==='spike'){LS.hit(1);noise(SFXB,t,.03,{f:1500,q:.8,g:.3,a:.001,s:.3,r:.04});[.34,.6,.78].forEach((d,i)=>{tone(SFXB,t+d,175-i*12,.05,{type:'sine',to:85,g:.18/(i+1),a:.001,s:.4,r:.04});noise(SFXB,t+d,.015,{f:1200,q:1,g:.08/(i+1),a:.001,s:.3,r:.02})});crew('oh',5,.06,.5,{wait:.05,up:1.3})}}};

window.ooh=l=>crew('oh',3,.055*l,.5,{up:1.25,end:.72});
window.groan=l=>crew('oh',4,.055*l,.85,{up:.95,end:.58});
window.cheer=(l,d)=>{if(!now())return;d=d||1.6;crew('ay',Math.round(2+l*3),.05*l,d*.35,{up:1.25,end:.95});if(l>.7)crew('ah',4,.045*l,d*.4,{wait:.45,up:1.15});claps(d*.9,.06*l,.25);noise(SFXB,now(),d,{pink:1,f:1100,q:.7,g:.13*l,a:.2,s:.8,dc:d*.5,r:d*.6})};
window.chime=()=>{};
const S_=(k,f)=>{const o=SFX[k];SFX[k]=function(...a){if(now())f.call(this,o,...a)}};
S_('hut',()=>{const t=now();voice(t+.01,165,.09,'ah',.09,{a:.008,r:.05,up:1.1,end:.7});pat(.8,.08)});
S_('thr',(o,b)=>{air(b?.75:.5,480,b?3000:2100,b?.15:.24);pat(.3)});
S_('catch',()=>{pat(1.5);noise(SFXB,now()+.012,.03,{ft:'lowpass',f:850,g:.22,a:.001,s:.4,r:.03});pat(.5,.07)});
S_('hand',()=>{pat(.9);pat(.45,.06)});
S_('flag',()=>{const t=now();for(let i=0;i<4;i++)noise(SFXB,t+i*.016,.014,{f:3400-i*350,q:1.6,g:.2-i*.025,a:.001,s:.5,r:.012});noise(SFXB,t+.06,.13,{f:2600,f2:900,q:1.4,g:.13,a:.01,s:.6,r:.06});tone(SFXB,t,900,.03,{type:'triangle',to:260,g:.09,a:.001,s:.4,r:.02})});
S_('squeak',()=>{const t=now();if(t-lastSq<.1)return;lastSq=t;rip(1.15);slap(.9,.05);rip(.6,.13)});
S_('stutter',()=>{lastSq=now();[0,.08,.16].forEach((d,i)=>{rip(.6-i*.12,d);slap(.55,d+.02)})});
S_('burst',()=>{rip(.6);air(.8,380,1700,.3);LS.grunt(.6);[0,.09,.18].forEach(d=>slap(.6,d))});
S_('whoosh',()=>air(.6,1500,420,.2));
S_('miss',()=>{air(.7,1500,420,.2);react(.8,1)});
S_('tackle',o=>{LS.hit(.55);rip(.5,.03);o.call(SFX)});
S_('sack',o=>{LS.hit(1);LS.grunt(1);o.call(SFX)});
S_('bump',()=>{LS.hit(.5);LS.grunt(.4)});

// ---- horns, keys, scratches
let HB=null;const horns=()=>{if(HB&&HB.context===AC)return HB;HB=filt('lowpass',1900,.7);HB.connect(SFXB);return HB};
const horn=(d,t,ms,l,g)=>ms.forEach((m,i)=>tone(d,t+i*.006,mtof(m),l,{type:'sawtooth',det:i%2?7:-7,g,a:.014,s:.7,dc:.22,r:.08,cut:700,cut2:2300,cutT:.06,q:1}));
const keys=(d,t,ms,l,g)=>ms.forEach((m,i)=>{const w=t+i*.007;tone(d,w,mtof(m),l,{type:'sine',g,a:.004,s:.5,dc:.5,r:.25});tone(d,w,mtof(m)*2.003,l*.6,{type:'sine',g:g*.28,a:.003,s:.25,dc:.18,r:.12})});
function scratch(d,t,sd,g,pat){(pat||[[0,1,1],[1,1,-1],[2,.5,1],[2.5,.5,-1],[3,1,1]]).forEach(([s,l,dir])=>{const w=t+s*sd,L=l*sd*.85,a=dir>0?420:1500,b=dir>0?1700:380;noise(d,w,L,{f:a*1.5,f2:b*1.5,q:2.6,g,a:.008,s:.8,r:.015});tone(d,w,a*.5,L,{type:'sawtooth',to:b*.5,g:g*.22,a:.008,s:.8,r:.015,cut:2400})})}
const kn=()=>{let k=keyNow();while(k>63)k-=12;return k};
window.stingTD=()=>{if(!now())return;const t=now()+.03,k=kn(),b=.155,H=horns();duck(3.2,.15);scratch(SFXB,t,.075,.12);const s=t+.34;[[0,[0,7,10]],[1.5,[0,7,10]],[3,[3,10,14]],[4,[5,12,15]]].forEach(([x,c],i)=>horn(H,s+x*b,c.map(n=>k+n),i<3?.13:1.1,.05));[0,3,4].forEach(x=>tone(SFXB,s+x*b,mtof(k-24+(x===4?5:0)),.3,{type:'triangle',g:.24,a:.004,s:.6,r:.1}));[0,1.5,4].forEach(x=>tone(SFXB,s+x*b,130,.12,{type:'sine',to:45,g:.32,a:.002,s:.8,r:.08}));[2,6].forEach(x=>clap(s+x*b,.22));laugh(.05,1.9)};
window.stingWin=()=>{if(!now())return;duck(5,.12);const t=now()+.05,k=kn(),H=horns(),b=.17;scratch(SFXB,t,.08,.1);[[2,[0,7,10,15]],[3.5,[0,7,10,15]],[5,[5,12,15,19]],[7,[3,10,14,17]],[8.5,[5,12,15,19]],[10,[7,14,17,22]],[12,[0,7,10,15]]].forEach(([x,c])=>horn(H,t+x*b,c.map(n=>k+n),x===12?1.7:.2,.042));[2,5,8.5,12].forEach(x=>tone(SFXB,t+x*b,mtof(k-24),.4,{type:'triangle',g:.24,a:.004,s:.6,r:.1}));for(let x=2;x<16;x+=2)clap(t+x*b,.17)};
window.stingUp=big=>{if(!now())return;duck(1.2,.4);const t=now()+.03,k=kn();horn(horns(),t,[0,7,10].map(n=>k+n),.12,.042);horn(horns(),t+.2,(big?[5,12,15]:[3,10,14]).map(n=>k+n),.4,.045)};
window.stingSad=short=>{if(!now())return;duck(short?1.3:2.4,.12);const t=now()+.08,k=kn(),H=horns(); // the needle drags, then a sagging horn
 scratch(SFXB,t-.05,.13,.14,[[0,1,-1]]);if(short){horn(H,t+.22,[k+3,k+9],.16,.045);horn(H,t+.44,[k+2,k+8],.5,.045)}else [[3,10],[2,9],[1,8],[0,6]].forEach((c,i)=>horn(H,t+.25+i*.24,c.map(n=>k+n),i===3?.9:.15,.045))};
window.stingLose=()=>{if(!now())return;duck(4,.1);const t=now()+.1,k=kn();[[0,3,10,14],[-2,3,8,12],[-4,3,7,11],[-5,2,5,11]].forEach((c,i)=>{keys(SFXB,t+i*.62,c.map(n=>k+n),i===3?2:.6,.06);tone(SFXB,t+i*.62,mtof(k-24+c[0]),i===3?1.6:.5,{type:'triangle',g:.18,a:.01,s:.6,r:.2})})};

// ---- the beat. Everything runs through one filter: muffled while you pick a play, wide open once the ball is snapped
let BUS=null,LP=null,DUST=null;
function rig(){if(BUS)return;BUS=vol(.88);LP=filt('lowpass',900,.8);BUS.connect(LP);LP.connect(MUS);
 // vinyl: hiss and pops, one loop
 const sr=AC.sampleRate,n=sr*5,b=AC.createBuffer(1,n,sr),d=b.getChannelData(0);let h=0;for(let i=0;i<n;i++){h+=((Math.random()*2-1)-h)*.35;d[i]=h*.012}
 for(let j=0;j<95;j++){const at=Math.floor(Math.random()*(n-400)),a=Math.pow(Math.random(),3)*.5+.04,L=8+Math.random()*40;for(let i=0;i<L*5;i++)d[at+i]+=(Math.random()*2-1)*a*Math.exp(-i/L)}
 const s=AC.createBufferSource();s.buffer=b;s.loop=true;const hp=filt('highpass',500),g=vol(.2);s.connect(hp);hp.connect(g);g.connect(MUS);s.start();
 DUST=AC.createWaveShaper();const c=new Float32Array(256);for(let i=0;i<256;i++){const x=i/127.5-1;c[i]=Math.tanh(x*2.4)*.75}DUST.curve=c;DUST.connect(BUS)}
const dKick=(t,v)=>{tone(DUST,t,118,.15,{type:'sine',to:46,toT:.09,g:.6*v,s:.9,a:.002,r:.09});noise(BUS,t,.012,{ft:'lowpass',f:1900,g:.24*v,a:.001,s:.3,r:.012})};
const dSnare=(t,v)=>{noise(DUST,t,.09,{f:1750,q:.55,g:.42*v,a:.001,s:.32,dc:.035,r:.1});tone(DUST,t,196,.07,{type:'triangle',to:148,g:.24*v,a:.001,s:.35,dc:.03,r:.05})};
const dHat=(t,v,o)=>noise(BUS,t,o?.15:.022,{f:6800,q:.8,g:.12*v,a:.001,s:o?.5:.3,dc:o?.07:.012,r:o?.09:.02});
const KD=['x..x......xx....','x......x..x.....','x..x...x..x....x','x.x.......x..x..'],SD='....X..o.o..X...'; // X backbeat, o ghost note
const PR=[[[0,'m9'],[5,'9'],[0,'m9'],[-2,'9']],[[0,'m9'],[-4,'M7'],[5,'m9'],[7,'7a']],[[5,'m9'],[-2,'9'],[3,'M7'],[7,'7a']],[[0,'m9'],[3,'M7'],[-2,'9'],[-4,'M7']],[[0,'m9'],[0,'m9'],[-4,'M7'],[7,'7a']]],
 VC={m9:[3,7,10,14],'9':[4,10,14,17],M7:[4,7,11,14],'7a':[4,10,13,15]};
const BL=[[[0,0,2.6],[3,0,1],[7,7,1.6],[10,10,1.5],[13,12,1],[14,7,1.5]],[[0,0,4],[6,0,1.4],[8,3,1.5],[10,0,3]],[[0,0,2],[2,12,1],[5,10,1.4],[8,7,2],[11,0,1],[14,-2,1.6]],[[0,0,5],[10,7,1.5],[12,10,1.5],[14,11,1.5]]];
const KP=[[[0,5,1],[10,2,.7]],[[3,2,.8],[6,5,.8]],[[0,2,1],[7,1.5,.7],[13,2,.7]]],HP=[[[14,.6],[15,.6]],[[4,2]],[[0,1],[3,.7],[6,2]]];
const LICK=[0,3,5,6,7,10,12,15];
const genLick=()=>{const L=[];let i=2+Math.floor(Math.random()*4);for(let s=pick([0,2,3]);s<26;s+=pick([1,2,2,3,3,5])){L.push([s,LICK[i],pick([1,1.6,2.4])]);i=Math.max(0,Math.min(7,i+pick([-2,-1,-1,1,1,2])))}return L};
window.newSong=prev=>{const A=pick(PR);let B=pick(PR);if(B===A)B=PR[(PR.indexOf(A)+1)%PR.length];const sec=(kind,pr)=>({kind,pr,k:[pick(KD),pick(KD)],b:[pick(BL),pick(BL)],kp:pick(KP),hp:pick(HP),lick:genLick()}),bk=sec('brk',A),main=sec('A',A);
 let key=57+Math.floor(Math.random()*7);if(prev&&key===prev.key)key=key>59?key-3:key+3;const am=R(.2,.26);
 return{key,bpm:Math.round(R(88,95)),get swing(){return MZ&&MZ.int>=2?am/.4:am},secs:[main,Object.assign(sec('horns',B),{k:main.k}),Object.assign(sec('A',A),{b:main.b,kp:main.kp}),bk]}};
const feel=()=>{const p=G.phase;return p==='live'||p==='air'||p==='run'?2:p==='pre'?1:p==='call'?0:3};let F_=-1;
window.schedStep=(t,sd)=>{rig();const S=MZ.song,c=S.secs[MZ.sec],st=MZ.step%16,bar=Math.floor(MZ.step/16);if(st%4===0)MZ.int=moodNow();const f=feel();
 if(f!==F_){LP.frequency.cancelScheduledValues(t);LP.frequency.setTargetAtTime([620,1500,9500,3600][f],t,f===2?.05:.22);if(f===2&&F_===1)scratch(MUS,t,sd,.13);F_=f}
 const go=f>=2,v=f===2?1:f===3?.8:.72,[root,q]=c.pr[bar%4],fill=bar===7,brk=c.kind==='brk'&&f!==2;
 // drums sit a hair behind the beat
 if(f===1){if(st===0||st===10)dKick(t,.6);if(st===12)dSnare(t+.01,.35)}
 else{if(c.k[bar%2][st]==='x'&&!(fill&&st>11))dKick(t,v);const s=SD[st];if(s==='X')dSnare(t+.009,v);else if(s==='o'&&(bar%2===1||fill))dSnare(t+.009,.17*v);if(fill&&go&&st>12)dSnare(t,.3+.15*(st-13))}
 if(st%2===0)dHat(t+(st%4?.006:0),(st%4?.95:.6)*(go?1:.6),go&&st===10&&bar%4===3);else if(go&&(st===7||st===15)&&bar%2)dHat(t,.4);
 // bass: round, a little pluck on top so phones can hear it
 const r=S.key-24+root;(f===1?[[0,0,5],[10,7,2]]:c.b[bar%2]).forEach(([s,n,l])=>{if(s!==st)return;let m=r+n;while(m<33)m+=12;while(m>52)m-=12;tone(BUS,t,mtof(m),l*sd*.95,{type:'triangle',g:.3*v,a:.007,s:.55,dc:.28,r:.06});tone(BUS,t,mtof(m)*2,l*sd*.5,{type:'sine',g:.07*v,a:.003,s:.25,dc:.08,r:.05})});
 // keys
 const ch=VC[q].map(n=>{let m=S.key+root+n;while(m>74)m-=12;return m});
 (f===1?[[0,10,.7]]:c.kp).forEach(([s,l,k])=>{if(s===st)keys(BUS,t,ch,l*sd,.05*k*(go?1:1.15))});
 // horn chops, then an answer from the lead
 if(go&&c.kind==='horns'&&bar%2===1)c.hp.forEach(([s,l])=>{if(s===st)horn(BUS,t,ch.slice(1).map(m=>m<62?m+12:m),l*sd,.028)});
 if((c.kind==='A'||brk)&&bar%4>1&&f!==1)c.lick.forEach(([s,n,l])=>{if(s===MZ.step%32)tone(BUS,t,mtof(S.key+12+n),l*sd*.9,{type:brk?'sine':'triangle',g:.055*v,a:.012,s:.6,dc:.2,r:.1,cut:2000,vib:5,vd:9,vdel:.2,send:.3})});
 if(go&&fill&&st===8&&MZ.sec%2)scratch(MUS,t,sd,.11,[[0,1,1],[1,.5,-1],[1.5,.5,1],[2,1,-1],[3.5,.5,1],[4,1,-1],[5,1,1]])};

// ---- the city, far off, between plays
let city=0;setInterval(()=>{const t=now();if(!t||document.hidden||!CROWD)return;if(!city)city=t+R(9,22);const p=G.phase;if(t<city||!['title','call','dead','pre'].includes(p))return;city=t+R(28,65);
 if(Math.random()<.6){const o=AC.createOscillator(),l=AC.createOscillator(),lg=vol(170),lp=filt('lowpass',1000),g=AC.createGain();o.type='triangle';o.frequency.value=720;l.frequency.value=.32;l.connect(lg);lg.connect(o.frequency);o.connect(lp);lp.connect(g);g.connect(SFXB);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.011,t+3);g.gain.linearRampToValueAtTime(.0001,t+8);o.start(t);l.start(t);o.stop(t+8.1);l.stop(t+8.1)}
 else{noise(SFXB,t,5,{pink:1,ft:'lowpass',f:190,g:.13,a:2,s:.9,dc:3,r:2});for(let i=0;i<9;i++)[0,.13].forEach(d=>noise(SFXB,t+1+i*.62+d,.03,{f:420,q:1.5,g:.016*Math.sin((i+1)/10*Math.PI),a:.004,s:.5,r:.05}))}},1500);
})();
