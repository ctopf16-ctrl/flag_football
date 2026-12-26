// Flag Bowl '94's sound chip: a slap-bass funk band, FM brass, a gated snare and crunchy samples. It plugs into the shared
// sound code in ../3d/engine.js and ../3d/audio.js, which still own the clock, the ducking and the mixing.
(function(){
const now=()=>AC&&AC.state==='running'?AC.currentTime:0;let lastStep=0;
const safe=f=>function(){try{return f.apply(this,arguments)}catch(e){}};

// ---- the chip
// everything through CR comes out in 28 steps, like an old 8-bit sample
let CRN=null,CRD=null;const crush=d=>{const w=AC.createWaveShaper(),n=2048,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.round(Math.tanh(x*1.5)*14)/14*.8}w.curve=c;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=6800;w.connect(lp);lp.connect(d);return w};
const CR=()=>CRN&&CRN.context===AC?CRN:(CRN=crush(SFXB)),CD=()=>CRD&&CRD.context===AC?CRD:(CRD=crush(DRUMS));
const E=(g,a,s,dc,r)=>({g,a,s,dc,r});
// the whole band sits a little under the effects
let BUSN=null;const BUS=()=>{if(BUSN&&BUSN.context===AC)return BUSN;BUSN=AC.createGain();BUSN.gain.value=.7;BUSN.connect(MUS);DRUMS.gain.value=.64;return BUSN};
// two-operator FM: one sine bends another. i0 is how bright it starts, i1 where it settles
function voice(dest,t,midi,dur,ratio,ev,x){const o=Object.assign({},ev,x),f=mtof(midi),c=AC.createOscillator(),m=AC.createOscillator(),mg=AC.createGain(),g=AC.createGain(),k=f*ratio;
 c.frequency.setValueAtTime(o.from?f*o.from:f,t);if(o.from)c.frequency.exponentialRampToValueAtTime(f,t+(o.slide||.05));if(o.to)c.frequency.exponentialRampToValueAtTime(f*o.to,t+dur);
 m.frequency.value=k;if(o.det)c.detune.value=o.det;mg.gain.setValueAtTime(k*o.i0,t);mg.gain.setTargetAtTime(k*(o.i1||0),t+(o.ia||0),o.id||.08);m.connect(mg);mg.connect(c.frequency);
 const e=t+dur+(o.r||.06)*2+.05;
 if(o.vib&&dur>.25){const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=5.6;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(o.vib,t+Math.min(dur,.32));l.connect(lg);lg.connect(c.detune);l.start(t);l.stop(e)}
 env(g,t,dur,o);c.connect(g);g.connect(dest);if(o.send){const s=AC.createGain();s.gain.value=o.send;g.connect(s);s.connect(ECHO)}
 c.start(t);m.start(t);c.stop(e);m.stop(e)}

// ---- the band
const slap=(t,m,d,v,pop)=>{voice(BUS(),t,m,d,pop?2:1,E(.23*v,.002,.5,.12,.04),{i0:pop?4.2:3,i1:.5,id:.045});noise(BUS(),t,.01,{f:pop?3400:2100,q:1.2,g:(pop?.075:.04)*v,a:.001,s:.3,dc:.006,r:.012})};
const stab=(dest,t,ms,d,g)=>ms.forEach((m,i)=>voice(dest,t,m,d,1,E(g,.012,.7,.16,.07),{i0:.6,i1:1.5,ia:.004,id:.05,det:i%2?6:-6,from:.97,slide:.04,vib:9}));
const keys=(t,ms,d,g)=>ms.forEach((m,i)=>voice(BUS(),t+i*.008,m,d,i===0?1:14,E(g,.003,.35,.28,.2),{i0:i===0?.9:.35,i1:.05,id:.09,send:.12}));
const lead=(t,m,d,g,w)=>{tone(BUS(),t,mtof(m),d,{wave:PW[w],g,a:.006,s:.72,dc:.12,r:.07,cut:4200,send:.22,vib:d>.22?6:0,vd:15,vdel:.14});voice(BUS(),t,m,d,2,E(g*.8,.004,.6,.12,.06),{i0:1.6,i1:.6,id:.07,det:7})};
const gate=(t,v)=>{noise(CD(),t,.13,{f:1500,q:.45,g:.42*v,a:.001,s:.8,dc:.05,r:.012});noise(CD(),t,.05,{ft:'highpass',f:4200,g:.13*v,a:.001,s:.4,dc:.02,r:.02});tone(DRUMS,t,235,.07,{type:'triangle',to:150,g:.24*v,s:.3,dc:.03,a:.001,r:.03})};
const boom=(t,v)=>{tone(DRUMS,t,175,.13,{type:'sine',to:46,toT:.08,g:.55*v,s:1,a:.002,r:.07});noise(DRUMS,t,.01,{f:2600,q:.8,g:.12*v,a:.001,s:.3,r:.01})};
const tom=(t,f,v)=>{tone(DRUMS,t,f,.15,{type:'sine',to:f*.55,g:.34*v,a:.002,s:.7,r:.06});noise(CD(),t,.03,{f:900,q:.8,g:.12*v,a:.001,s:.3,r:.02})};
const hits=(t,v)=>noise(DRUMS,t,.9,{ft:'highpass',f:4300,g:.09*v,a:.002,s:.45,dc:.3,r:.6});

// ---- the tunes. Notes are [step in the bar, semitones above the key, length in steps]; chords are [root, kind]
const Q={m:[0,3,7,10],M:[0,4,7,12],d:[0,4,7,10]};
const TUNES=[
 {bpm:112,sw:.1,w:.25,A:{ch:[[0,'m'],[10,'M'],[8,'M'],[10,'M']],mel:[
   [[0,12,2],[2,15,1],[3,12,1],[5,10,2],[8,7,3],[12,10,2],[14,12,2]],[[0,14,3],[4,10,2],[6,14,2],[8,17,4],[14,14,2]],[[0,15,2],[2,12,1],[3,15,1],[5,12,2],[8,8,3],[12,12,2],[14,15,2]],[[0,17,4],[6,14,2],[8,10,2],[10,14,2],[12,12,4]]]},
  B:{ch:[[5,'m'],[0,'m'],[8,'M'],[7,'d']],mel:[[[0,17,6],[6,15,2],[8,12,4],[12,8,4]],[[0,15,6],[6,12,2],[8,7,8]],[[0,20,4],[4,19,2],[6,15,2],[8,12,4],[12,15,4]],[[0,14,3],[3,17,3],[6,19,4],[12,23,4]]]}},
 {bpm:120,sw:.05,w:.5,A:{ch:[[0,'m'],[0,'m'],[5,'d'],[10,'M']],mel:[
   [[0,12,1],[2,12,1],[3,15,2],[6,17,2],[8,15,2],[11,12,1],[12,10,2],[14,12,2]],[[4,7,1],[5,10,1],[6,12,4],[12,15,1],[13,17,1],[14,19,2]],[[0,21,3],[3,17,3],[6,15,2],[8,17,4],[14,12,2]],[[0,14,2],[2,17,2],[4,14,2],[6,10,2],[8,12,6]]]},
  B:{ch:[[8,'M'],[10,'M'],[0,'m'],[0,'m']],mel:[[[0,20,3],[3,19,3],[6,15,2],[8,12,6]],[[0,22,3],[3,20,3],[6,17,2],[8,14,6]],[[0,24,4],[4,22,2],[6,19,2],[8,15,2],[10,17,2],[12,19,4]],[[0,15,1],[1,17,1],[2,19,1],[3,22,1],[4,24,8]]]}},
 {bpm:106,sw:.16,w:.125,A:{ch:[[0,'d'],[10,'M'],[5,'M'],[0,'d']],mel:[
   [[0,16,2],[3,12,1],[4,10,2],[6,12,2],[10,7,2],[12,10,2],[14,12,2]],[[0,17,3],[3,14,1],[4,10,4],[10,14,2],[12,17,4]],[[0,21,2],[2,19,1],[3,17,3],[8,12,2],[10,17,2],[12,21,2],[14,19,2]],[[0,16,2],[2,15,1],[3,12,3],[8,10,2],[10,7,2],[12,12,4]]]},
  B:{ch:[[8,'M'],[10,'M'],[0,'M'],[0,'M']],mel:[[[0,20,6],[6,24,2],[8,20,4],[12,15,4]],[[0,22,6],[6,26,2],[8,22,4],[12,17,4]],[[0,24,4],[4,19,2],[6,16,2],[8,19,4],[12,24,4]],[[0,28,2],[2,26,2],[4,24,2],[6,19,2],[8,24,6]]]}}];
// slap patterns: [step, note above the chord root, length, popped]
const BASS_=[[[0,0,2],[3,0,1],[4,12,1,1],[6,0,1],[7,10,1,1],[10,0,2],[12,12,1,1],[14,7,1],[15,10,1]],[[0,0,3],[4,12,1,1],[6,7,1],[8,0,1],[9,0,1],[11,12,1,1],[13,10,1],[14,12,1,1]],[[0,0,1],[2,0,1],[3,12,1,1],[5,0,1],[6,10,1],[8,0,2],[11,7,1],[12,12,1,1],[14,0,1],[15,-1,1]]];
const KICK=['x..x..x...x.....','x.....x.x..x..x.','x..x......xx..x.'],BRASS=[[[0,1],[3,1],[6,3]],[[4,1],[7,2]],[[0,2],[10,1],[12,3]],[]];
const rnd=n=>Math.floor(Math.random()*n),FORM=['A','A','B','brk','A','B','solo'];let lastTune=-1;
window.newSong=()=>{let i=rnd(3);if(i===lastTune)i=(i+1)%3;lastTune=i;const U=TUNES[i];
 return{key:55+[0,2,3,5][rnd(4)],bpm:U.bpm,swing:U.sw,tune:U,w:U.w,secs:FORM.map(k=>({k,b:rnd(3),d:rnd(3),h:rnd(4)}))}};
window.schedStep=safe((t,sd)=>{const S=MZ.song,sec=S.secs[MZ.sec],U=S.tune,st=MZ.step%16,bar=MZ.step>>4,T_=sec.k==='B'?U.B:U.A,[r,q]=T_.ch[bar%4];
 if(st%4===0){const m=moodNow();if(m!==MZ.int){if(m===2){hits(t,.8);stab(BUS(),t,[S.key+r,S.key+r+7,S.key+r+12],sd*2,.03)}MZ.int=m}}
 const I=MZ.int,go=I===2,brk=sec.k==='brk',root=S.key-24+(r>7?r-12:r),low=root<31?root+12:root,ch=Q[q].map(x=>{let m=S.key+r+x;while(m>S.key+16)m-=12;return m});
 // waiting for the snap: a pedal bass, a ticking hat and toms that get closer together
 if(I===1){if(st%2===0)slap(t,S.key-24<31?S.key-12:S.key-24,sd*1.1,.62,st%8===6);if(st%4===0)boom(t,.5);hat(t,st%4===2?.7:.35);if(bar%2===1&&st>=12)tom(t,[150,150,120,95][st-12],.5);
  if(st===0&&bar%2===0)keys(t,[S.key,S.key+7,S.key+10],sd*14,.03);return}
 const v=go?1:.62,fill=bar===7&&st>=10;
 // drums
 if(brk&&!go){if(st%8===0)boom(t,.5);if(st===12||st===4)rim(t,1)}
 else{if(KICK[(sec.d+(bar%2))%3][st]==='x')boom(t,v);if(!fill&&(st===4||st===12))gate(t,v*.95);else if(!fill&&st===9&&bar%2)gate(t,.22*v)}
 if(fill)st%2===0?tom(t,[210,165,125][(st-10)>>1],v):gate(t,.35*v);
 hat(t,(st%4===2?.85:st%2?.32:.6)*v,go&&st%4===2&&bar%4>1);if(st===0&&bar===0&&go)hits(t,.7);
 // slap bass
 BASS_[(sec.b+(bar%4===3?1:0))%3].forEach(([s,n,l,p])=>{if(s!==st||(!go&&brk&&s%8))return;slap(t,low+(q==='M'&&n===10?9:n),l*sd*.86,go?1:.85,p)});
 // electric piano between plays, brass when it counts
 if(!go){if(st===0||st===6&&bar%2)keys(t,ch,sd*(st?8:6),.034)}
 else BRASS[(sec.h+bar)%4].forEach(([s,l])=>{if(s===st)stab(BUS(),t,ch.slice(0,3),l*sd*.8,.026)});
 if(go&&st%2===0){const m=ch[(st>>1)%ch.length]+12;tone(ARPF,t,mtof(m),sd*.8,{wave:PW[.125],g:.02,a:.003,s:.3,dc:.04,r:.04,send:.12})}
 // melody
 if(brk&&!go||(!go&&bar<4&&sec.k!=='B'))return;
 if(sec.k==='solo'){ // a quick run over the chord, different every time
  if(st%2===0?Math.random()<.8:Math.random()<.35){const L=ch.concat(ch.map(x=>x+12)).sort((a,b)=>a-b),n=L[Math.floor((.5+.45*Math.sin(MZ.step*.41+S.key))*(L.length-1))];lead(t,n+12,sd*(st%4===0?1.7:.9),.03*v,S.w)}return}
 T_.mel[bar%4].forEach(([s,n,l])=>{if(s!==st)return;const m=S.key+n;lead(t,m,l*sd*.9,.043*(go?1:.66),S.w);if(go&&bar>3&&l>1&&(sec.k==='B'))tone(BUS(),t,mtof(m-12),l*sd*.85,{wave:PW[.5],g:.022,a:.006,s:.6,dc:.1,r:.06,cut:2600})})});

// ---- bodies and shoes
const LS=window.LSND={
 step:safe((vol,hard)=>{const t=now();if(!t||t-lastStep<.04)return;lastStep=t;const v=vol*(.5+hard*.9)*(.8+Math.random()*.4);tone(SFXB,t,120+Math.random()*30,.03,{type:'triangle',to:60,g:.1*v,a:.002,s:.4,r:.02});noise(CR(),t,.02+hard*.06,{f:1700+Math.random()*700,q:.9,g:(.028+hard*.06)*v,a:.001,s:.4,dc:.02,r:.02})}),
 breath:safe((v,w)=>{let t=now();if(!t)return;t+=w||0;noise(SFXB,t,.2,{pink:1,f:900,f2:1500,q:1.1,g:.035*v,a:.1,s:.7,r:.08});noise(SFXB,t+.42,.26,{pink:1,f:1300,f2:560,q:.9,g:.05*v,a:.04,s:.6,r:.12})}),
 grunt:safe(v=>{const t=now();if(!t)return;tone(CR(),t,150,.11,{type:'sawtooth',to:88,g:.2*v,a:.008,s:.7,cut:760,q:4,r:.03});tone(CR(),t,150,.11,{type:'sawtooth',to:88,g:.09*v,a:.008,s:.7,cut:1250,ft:'bandpass',q:6,r:.03})}),
 hit:safe(v=>{const t=now();if(!t)return;tone(SFXB,t,160,.1,{type:'sine',to:42,g:.36*v,a:.002,s:.6,r:.05});noise(CR(),t,.07,{ft:'lowpass',f:2300,f2:500,g:.34*v,a:.001,s:.6,r:.02})}),
 // the showy moves
 move:safe(n=>{const t=now();if(!t)return;const k=keyNow();
  if(n==='spin')[0,.1,.19].forEach((d,i)=>noise(SFXB,t+d,.11,{f:500+i*350,f2:2300+i*500,q:2.2,g:.1,a:.02,s:.7,r:.04}));
  else if(n==='hurdle'){tone(SFXB,t,190,.2,{wave:PW[.25],to:760,g:.06,a:.004,s:.8,r:.05,cut:3200});tone(SFXB,t+.24,150,.07,{type:'sine',to:55,g:.24,a:.002,s:.5,r:.05});noise(CR(),t+.24,.05,{f:1200,q:.7,g:.12,a:.001,s:.4,r:.02})}
  else if(n==='juke'){noise(CR(),t,.11,{f:2600,f2:1000,q:1.6,g:.14,a:.002,s:.6,r:.03});tone(SFXB,t+.02,1500,.06,{wave:PW[.25],to:2300,g:.02,a:.003,s:.7,r:.02})}
  else if(n==='highstep')[0,3,7,10,12].forEach((x,i)=>tone(SFXB,t+i*.09,mtof(k+12+x),.06,{wave:PW[.25],g:.045,a:.002,s:.5,r:.03,cut:3800}));
  else if(n==='spike'){LS.hit(1.1);[.2,.36,.47].forEach((d,i)=>{tone(SFXB,t+d,170,.05,{type:'sine',to:80,g:.2/(i+1),a:.002,s:.4,r:.03})});cheer(.6,1)}})};

// ---- tunes for the big moments
const seq=(t,b,ns,g)=>ns.forEach(([s,n,l])=>{const m=keyNow()+n;stab(SFXB,t+s*b,[m,m+12],l*b*.9,g)}),hitS=(t,v)=>{noise(CR(),t,.14,{f:1500,q:.5,g:.3*v,a:.001,s:.8,dc:.06,r:.012});kickS(t,v)};
window.stingTD=safe(()=>{const t0=now();if(!t0)return;duck(3.4,.1);const t=t0+.04,b=.105,k=keyNow();
 seq(t,b,[[0,7,1],[1,7,1],[2,7,1],[3,12,2],[5,10,1],[6,12,1],[7,15,2],[9,14,1],[10,15,1]],.042);
 const c=t+12*b;[0,4,7,12].forEach(x=>stab(SFXB,c,[k+x],1.25,.045));voice(SFXB,c,k-12,1.2,1,E(.24,.003,.6,.3,.25),{i0:3,i1:.6,id:.1});
 [0,3,7,9,12].forEach(s=>hitS(t+s*b,s===12?1:.6));for(let i=0;i<4;i++)hitS(c-.05*(4-i),.25+i*.1);crashS(c,1);
 [12,16,19,24,28,31,36].forEach((x,i)=>tone(SFXB,c+.12+i*.055,mtof(k+x),.05,{wave:PW[.25],g:.028,a:.002,s:.5,r:.05,cut:5000}))});
window.stingUp=safe(big=>{const t0=now();if(!t0)return;duck(1.2,.35);const t=t0+.03,k=keyNow()+12;(big?[0,4,7,12,16,19]:[7,12,16]).forEach((x,i,a)=>{const L=i===a.length-1?.32:.06;tone(SFXB,t+i*.065,mtof(k+x),L,{wave:PW[.25],g:.045,a:.002,s:.6,dc:.1,r:.08,cut:4500});voice(SFXB,t+i*.065,k+x-12,L,2,E(.045,.003,.5,.1,.08),{i0:2,i1:.4,id:.06})})});
window.stingSad=safe(short=>{const t0=now();if(!t0)return;duck(short?1.2:2.3,.2);const t=t0+.08,k=keyNow();if(!short)hitS(t,.8); // short: a sack. long: an interception
 (short?[6,5,0]:[12,11,10,9,3]).forEach((x,i,a)=>{const last=i===a.length-1,L=last?.6:.13;stab(SFXB,t+i*.15,[k+x-12,k+x-6],L,.055);if(last)voice(SFXB,t+i*.15,k-12,L,1,E(.2,.003,.6,.2,.15),{i0:4,i1:.8,id:.1,to:.75})})});
window.stingWin=safe(()=>{const t0=now();if(!t0)return;duck(5.2,.08);const t=t0+.05,b=.115,k=keyNow();
 seq(t,b,[[0,7,1],[1,9,1],[2,12,3],[6,7,1],[7,12,1],[8,16,3],[12,17,2],[14,16,1],[15,14,1]],.042);
 [[16,8,[8,12,15]],[20,10,[10,14,17]],[24,0,[12,16,19,24]]].forEach(([s,r,c])=>{const L=s===24?1.7:4*b;c.forEach(x=>stab(SFXB,t+s*b,[k+x],L*.92,.034));voice(SFXB,t+s*b,k+r-12-(r?12:0),L*.9,1,E(.22,.003,.6,.3,.2),{i0:3,i1:.6,id:.1})});
 for(let s=0;s<24;s+=4)hitS(t+s*b,s%8?.7:.5);for(let i=0;i<6;i++)hitS(t+(21+i*.5)*b,.2+i*.09);crashS(t+24*b,1)});
window.stingLose=safe(()=>{const t0=now();if(!t0)return;duck(4.2,.08);const t=t0+.05,k=keyNow();
 [[0,[0,3,7]],[.55,[-2,2,5]],[1.1,[-4,0,3]],[1.65,[-5,-1,2]]].forEach(([d,c],i)=>c.forEach(x=>voice(SFXB,t+d,k+x,i===3?1.5:.5,1,E(.05,.02,.7,.4,.35),{i0:.8,i1:.3,id:.2,vib:10,to:i===3?.94:0})));
 [12,10,8,7].forEach((x,i)=>tone(SFXB,t+i*.55+.14,mtof(k+x),i===3?1.1:.34,{wave:PW[.5],g:.036,a:.008,s:.7,dc:.2,r:.15,cut:2200,vib:5.5,vd:16}))});
window.chime=safe((iv,gap,g)=>{const t=now();if(!t)return;const k=keyNow()+12;iv.forEach((x,i)=>tone(SFXB,t+i*gap*.8,mtof(k+x),.09,{wave:PW[.25],g:g*.8,a:.002,s:.4,dc:.05,r:.06,cut:4200}))});

// ---- the crowd is one big sample that swells
const cheer0=window.cheer;window.cheer=safe((l,d)=>{const t=now();if(!t)return;d=d||1.6;cheer0(l*.72,d);noise(CR(),t,d*.8,{pink:1,f:760,f2:1250,fT:.5,q:.8,g:.24*l,a:.14,s:.7,dc:d*.4,r:d*.5});if(l>=.8)for(let i=0;i<6;i++)noise(SFXB,t+.35+i*.24,.05,{f:1500,q:.8,g:.055*l,a:.004,s:.5,r:.05})});
window.groan=safe(l=>{const t=now();if(!t)return;noise(CR(),t,.9,{pink:1,f:800,f2:300,q:1.7,g:.42*l,a:.1,s:.8,dc:.5,r:.4});tone(SFXB,t,205,.8,{type:'sawtooth',to:120,g:.022*l,a:.12,s:.8,cut:620,q:2,r:.25})});

// ---- effects
const S_=(k,f)=>SFX[k]=safe(x=>{const t=now();if(t)f(t,x)});
const hut=(t,f,v,d)=>{tone(CR(),t,f,d,{type:'sawtooth',to:f*.72,g:.3*v,a:.006,s:.8,cut:850,q:5,r:.02});tone(CR(),t,f,d,{type:'sawtooth',to:f*.72,g:.15*v,a:.006,s:.8,cut:1350,ft:'bandpass',q:6,r:.02});noise(CR(),t+d,.022,{ft:'highpass',f:3200,g:.12*v,a:.001,s:.4,r:.01})};
S_('hut',t=>{noise(CR(),t,.03,{f:1500,q:1,g:.12,a:.003,s:.6,r:.01});hut(t+.025,175,1,.1);kickS(t+.05,.5);noise(SFXB,t+.13,.06,{f:900,f2:2200,q:1,g:.09,a:.004,s:.5,r:.03})});
S_('thr',(t,b)=>{noise(CR(),t,b?.13:.2,{f:450,f2:b?4200:2300,q:1.6,g:.2,a:.012,s:.8,r:.05});tone(SFXB,t,b?420:300,b?.12:.2,{wave:PW[.25],to:b?1300:760,g:.026,a:.006,s:.7,r:.04,cut:3600});tone(SFXB,t,230,.05,{type:'sine',to:100,g:.17,a:.002,s:.4,r:.03})});
S_('catch',t=>{tone(SFXB,t,230,.08,{type:'sine',to:75,g:.36,a:.002,s:.5,r:.04});noise(CR(),t,.05,{ft:'lowpass',f:2600,f2:700,g:.32,a:.001,s:.6,r:.015});chime([0,7,12],.05,.05)});
S_('hand',t=>{noise(CR(),t,.035,{f:1500,q:1.2,g:.24,a:.001,s:.5,r:.015});tone(SFXB,t,220,.05,{type:'triangle',to:105,g:.2,a:.002,s:.4,r:.03})});
S_('flag',t=>{noise(CR(),t,.12,{f:4600,f2:1000,q:1.5,g:.36,a:.001,s:.75,r:.02});[0,.025,.05,.08].forEach((d,i)=>noise(SFXB,t+d,.012,{ft:'highpass',f:5200-i*700,g:.13,a:.001,s:.3,r:.008}));tone(SFXB,t+.09,900,.05,{wave:PW[.25],to:1500,g:.03,a:.002,s:.5,r:.03})});
S_('squeak',t=>LS.move('juke'));
S_('stutter',t=>[0,.075,.15].forEach(d=>noise(CR(),t+d,.035,{f:2300,f2:1100,q:1.2,g:.12,a:.002,s:.5,r:.015})));
S_('burst',t=>{noise(CR(),t,.28,{f:350,f2:3600,q:1.1,g:.2,a:.015,s:.85,r:.07});tone(SFXB,t,mtof(keyNow()),.24,{wave:PW[.25],to:mtof(keyNow()+24),g:.045,a:.004,s:.8,r:.05,cut:3600});LS.grunt(.6)});
S_('whoosh',t=>noise(CR(),t,.17,{f:2100,f2:450,q:1.4,g:.17,a:.012,s:.7,r:.05}));
S_('bump',t=>LS.hit(.5));
S_('thud',t=>[0,.16,.27,.35].forEach((d,i)=>{tone(SFXB,t+d,150,.06,{type:'sine',to:62,g:.3/(i+1),a:.002,s:.4,r:.03});noise(CR(),t+d,.03,{ft:'lowpass',f:900,g:.16/(i+1),a:.001,s:.4,r:.015})}));
S_('tackle',t=>{SFX.flag();LS.hit(.95);LS.grunt(.8);SFX.whistle(1)});
S_('sack',t=>{SFX.flag();LS.hit(1.15);LS.grunt(1);groan(.7);stingSad(true);SFX.whistle(1)});
})();
