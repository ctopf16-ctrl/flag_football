// Sets up the sound for the 3D version. The songs and effects are the classic ones from engine.js; this only changes
// what they play through: rounder synth waves, a little stadium reverb and slightly softer highs.
window.audioInit=function(){
 const gain=v=>{const g=AC.createGain();g.gain.value=v;return g},filter=(t,f,db)=>{const b=AC.createBiquadFilter();b.type=t;b.frequency.value=f;if(db!=null)b.gain.value=db;return b};
 const comp=AC.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=14;comp.ratio.value=4;comp.attack.value=.004;comp.release.value=.25;
 const shelf=filter('highshelf',5200,-2.5),low=filter('lowshelf',160,1);
 MASTER=gain(.9);MASTER.connect(shelf);shelf.connect(low);low.connect(comp);comp.connect(AC.destination);
 MUS=gain(SND.m?MUSV:0);MUS.connect(MASTER);
 DRUMS=gain(.86);DRUMS.connect(MUS);
 SFXB=gain(SND.s?1:0);SFXB.connect(MASTER);
 // echo and arpeggio filter, as in the classic
 ECHO=AC.createDelay(1.5);const fb=gain(.33),ef=filter('lowpass',2200),ew=gain(.5);
 ECHO.connect(ef);ef.connect(fb);fb.connect(ECHO);ef.connect(ew);ew.connect(MUS);
 ARPF=filter('lowpass',1200);ARPF.Q.value=1.4;ARPF.connect(MUS);
 // reverb: a short noise tail that gets darker as it fades
 const sr=AC.sampleRate,len=Math.floor(sr*1.3),ir=AC.createBuffer(2,len,sr);
 for(let c=0;c<2;c++){const d=ir.getChannelData(c),pre=Math.floor(sr*.018);let lp=0;for(let i=pre;i<len;i++){const t=(i-pre)/(len-pre),k=.55-.47*t;lp+=((Math.random()*2-1)-lp)*k;d[i]=lp*Math.pow(1-t,3.2)}}
 const rev=AC.createConvolver();rev.buffer=ir;const hp=filter('highpass',260),wet=gain(.5),sm=gain(.2),ss=gain(.16);
 MUS.connect(sm);SFXB.connect(ss);sm.connect(hp);ss.connect(hp);hp.connect(rev);rev.connect(wet);wet.connect(MASTER);
 const n=sr*2;NOISE=AC.createBuffer(1,n,sr);PINK=AC.createBuffer(1,n,sr);
 const w=NOISE.getChannelData(0),p=PINK.getChannelData(0);let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
 for(let i=0;i<n;i++){const x=Math.random()*2-1;w[i]=x;b0=.99886*b0+x*.0555179;b1=.99332*b1+x*.0750759;b2=.969*b2+x*.153852;b3=.8665*b3+x*.3104856;b4=.55*b4+x*.5329522;b5=-.7616*b5-x*.016898;p[i]=(b0+b1+b2+b3+b4+b5+b6+x*.5362)*.11;b6=x*.115926}
 // pulse waves with the top harmonics rolled off
 [.125,.25,.5].forEach(du=>{const N=32,re=new Float32Array(N),im=new Float32Array(N);for(let k=1;k<N;k++)re[k]=2/(k*Math.PI)*Math.sin(k*Math.PI*du)/(1+Math.pow(k/9,2));PW[du]=AC.createPeriodicWave(re,im)});
 crowdInit();MZ=newMusic();setInterval(musTick,25);
};
