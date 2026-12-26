// Start-up and the main loop. The rules tick 60 times a second of game time, and game time runs a little fast here (PACE); the frames in between are blended in field.js.
(function(){
const PACE=1.12;let last=0,acc=0;
function fit(){const s=$('#stage');W=clamp(Math.round(270*s.clientWidth/Math.max(1,s.clientHeight)),200,900);SCENE.resize()}
// the rules measure drags on a screen 270 tall, whatever its real size
window.cpos=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.height*H,(e.clientY-r.top)/r.height*H]};
window.toWorld=(x,y)=>SCENE.pickGround(x/H,y/H);
UI.step=dt=>{const go=UI.paused?0:dt,k=SPEEDS[SPI]*PACE;acc+=go*k;let n=0;while(acc>=DT&&n<6){SCENE.before();tick();acc-=DT;n++}if(n>=6)acc=0;UI.hud(go);SCENE.render(go,go*k,clamp(acc/DT,0,1))};
const frame=ts=>{const dt=last?Math.min(.1,(ts-last)/1000):0;last=ts;requestAnimationFrame(frame);UI.step(dt)};
window.addEventListener('resize',fit);UI.showTitle();G.los=5;
try{SCENE.init();fit();
 Promise.race([document.fonts?Promise.all([...['800 20px "Barlow Condensed"','600 20px "Barlow Condensed"','italic 800 20px "Barlow Condensed"','italic 600 20px "Barlow Condensed"','20px "Sedgwick Ave Display"'].map(f=>document.fonts.load(f)),document.fonts.ready]):0,new Promise(r=>setTimeout(r,2500))]).catch(()=>{}).then(()=>{SCENE.fontsReady();requestAnimationFrame(frame);requestAnimationFrame(()=>requestAnimationFrame(()=>$('#loader').classList.add('off')))})}
catch(err){console.error(err);$('#loader').innerHTML='This version needs 3D graphics (WebGL), which is turned off here.<a href="../">Play the classic version</a>'}
})();
