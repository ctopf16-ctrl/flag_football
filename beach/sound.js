// Beach Bowl's own sound: surf, soft steps in the sand and a slow, warm beat in place of the arcade tunes. It plugs into the
// shared sound code in ../3d/engine.js and ../3d/audio.js, and the rest of the effects (whistle, throw, catch, flag) are theirs.
(function(){
const now=()=>AC&&AC.state==='running'?AC.currentTime:0;let lastStep=0;
window.LSND={
 // a bare foot in sand: a dull thump and a short scrape, harder on a cut
 step(vol,hard,sp){const t=now();if(!t||t-lastStep<.035)return;lastStep=t;const v=vol*(.5+hard*.9)*(.8+Math.random()*.4);tone(SFXB,t,95+Math.random()*25,.035,{type:'sine',to:48,g:.11*v,a:.002,s:.4,r:.03});noise(SFXB,t,.03+hard*.07,{f:1500+Math.random()*900,f2:700,q:.9,g:(.028+hard*.05)*v,a:.002,s:.4,dc:.02,r:.03})},
 breath(v,wait){let t=now();if(!t)return;t+=wait||0;noise(SFXB,t,.26,{pink:1,f:900,f2:1500,q:1.1,g:.05*v,a:.12,s:.7,r:.1});noise(SFXB,t+.5,.34,{pink:1,f:1300,f2:520,q:.9,g:.075*v,a:.05,s:.6,r:.16})},
 grunt(v){const t=now();if(!t)return;tone(SFXB,t,125,.12,{type:'sawtooth',to:82,g:.12*v,a:.012,s:.7,cut:620,q:3,r:.05});noise(SFXB,t,.1,{pink:1,f:800,q:1.2,g:.08*v,a:.008,s:.5,r:.05})},
 hit(v){const t=now();if(!t)return;tone(SFXB,t,120,.09,{type:'sine',to:42,g:.34*v,a:.002,s:.5,r:.06});noise(SFXB,t,.05,{ft:'lowpass',f:1100,g:.16*v,a:.001,s:.4,r:.04})}};

// a rec league has a dozen people on the fence, not a stadium
const cheer0=window.cheer;window.cheer=(l,d)=>cheer0(l*.5,d&&d*.75);
const quiet=()=>{};window.stingSad=quiet;window.stingLose=quiet;window.stingUp=quiet;
const horn=(n,g)=>{const t=now();if(!t)return;for(let i=0;i<n;i++)[196,247,294].forEach(f=>tone(SFXB,t+i*.42,f,i===n-1?.8:.26,{type:'sawtooth',g,a:.015,s:.85,cut:1500,r:.1}))}; // the scoreboard horn
window.stingTD=()=>{duck(2.2,.25);horn(1,.035)};window.stingWin=()=>{duck(3,.2);horn(2,.04)};
window.chime=quiet;
SFX.burst=function(){const t=now();if(!t)return;noise(SFXB,t,.18,{f:700,f2:1800,q:1,g:.09,a:.02,s:.7,r:.08});LSND.grunt(.7)};
SFX.squeak=function(){const t=now();if(!t)return;noise(SFXB,t,.12,{f:1900,f2:800,q:.9,g:.14,a:.003,s:.6,r:.05});LSND.hit(.35)}; // a juke tears at the turf
SFX.stutter=function(){const t=now();if(!t)return;[0,.09].forEach(d=>noise(SFXB,t+d,.045,{f:1700,f2:900,q:1,g:.09,a:.002,s:.5,r:.02}))};
const tackle0=SFX.tackle;SFX.tackle=function(){LSND.hit(.8);LSND.grunt(.8);tackle0.call(this)};
const sack0=SFX.sack;SFX.sack=function(){LSND.hit(1);LSND.grunt(1);sack0.call(this)};
const bump0=SFX.bump;SFX.bump=function(){LSND.hit(.5);bump0.call(this)};

// ---- the beat: E minor, 84 to 92 bpm, drums up front and a growling bass. Between plays it drops to a pulse
let DIRT=null;const dirt=()=>{if(DIRT)return DIRT;const w=AC.createWaveShaper(),n=512,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/n*2-1;c[i]=Math.tanh(x*5)*.8}w.curve=c;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=620;const g=AC.createGain();g.gain.value=.3;w.connect(lp);lp.connect(g);g.connect(MUS);return DIRT=w};
const K=['x.....x...x.....','x..x......x..x..','x.....x.x.x.....','x.....x...x...x.'],B=[ // [step, note above E1, length]
 [[0,0,3],[6,0,2],[10,3,2],[12,5,3]],[[0,0,5],[8,0,1.5],[10,-2,2],[13,0,2]],[[0,0,2],[3,0,2],[6,3,3],[10,0,2],[14,-2,2]],[[0,7,3],[4,5,3],[8,3,3],[12,-2,3]]],
 STAB=[[[0,0]],[[6,0]],[[0,3]],[[8,-2]]];
window.newSong=prev=>{const p=()=>Math.floor(Math.random()*4);return{key:52,bpm:Math.round(90+Math.random()*8),swing:.2,secs:[0,1,2,3].map(()=>({k:[p(),p()],b:[p(),p(),p(),3],stab:Math.random()<.6}))}};
window.schedStep=(t,sd)=>{const S=MZ.song,sec=S.secs[MZ.sec],st=MZ.step%16,bar=Math.floor(MZ.step/16);if(st%8===0)MZ.int=moodNow();const I=MZ.int,go=I===2,D=dirt();
 const k=K[sec.k[bar%2]];if(go||I===0?k[st]==='x':st===0||st===8)kick(t,go?1:.42);
 if(go||I===0){if(st===4||st===12){snare(t,go?1:.45);if(go)noise(DRUMS,t+.012,.09,{f:1500,q:.8,g:.12,a:.001,s:.3,dc:.04,r:.09})}if(st===15&&bar%4===3)snare(t,.35)}
 if(st%2===0)hat(t,go?(st%4===0?.8:.5):.3,go&&st===10&&bar%2===1);
 const b=I===1?(st===0?[[0,0,12]]:[]):B[sec.b[bar%4]].filter(n=>n[0]===st&&(go||n[0]%8===0));
 b.forEach(([,n,l])=>{const m=28+n;tone(MUS,t,mtof(m),l*sd*.92,{type:'triangle',g:go?.24:.17,a:.004,s:.75,dc:.2,r:.05});if(go)tone(D,t,mtof(m+12),l*sd*.85,{type:'sawtooth',g:.09,a:.004,s:.6,dc:.18,r:.05,cut:700})});
 if(go&&sec.stab)STAB[bar%4].forEach(([s,n])=>{if(s===st)[52,59,62,66].forEach((m,i)=>tone(D,t,mtof(m+n),sd*7,{type:'sawtooth',det:i*5-5,g:.05,a:.004,s:.6,dc:.4,r:.2}))})};
// ---- the sea: one wave after another, whenever sound is on
let wave=0;setInterval(()=>{const t=now();if(!t||t<wave||document.hidden)return;wave=t+4.6+Math.random()*2.4;noise(SFXB,t,3.4,{pink:1,f:380,f2:1150,q:.45,g:.045+Math.random()*.02,a:1.7,s:.75,r:2.2})},500);
})();
