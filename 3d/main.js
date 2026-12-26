// Start-up and the main loop. The game itself ticks 60 times a second in engine.js; frames in between are blended in scene.js.
(function(){
let last=0,acc=0;
function fit(){const st=$('#stage');W=clamp(Math.round(270*st.clientWidth/Math.max(1,st.clientHeight)),200,900);SCENE.resize()}
// the engine measures drags in "classic" units: 270 tall, whatever the screen size
window.cpos=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.height*H,(e.clientY-r.top)/r.height*H]};
window.toWorld=(sx,sy)=>SCENE.pickGround(sx/H,sy/H);
function frame(ts){
 const dt=last?Math.min(0.1,(ts-last)/1000):0;last=ts;
 acc+=dt*SPEEDS[SPI];let n=0;while(acc>=DT&&n<6){SCENE.before();tick();acc-=DT;n++}if(n>=6)acc=0;
 UI.hud();SCENE.render(dt,dt*SPEEDS[SPI],clamp(acc/DT,0,1));requestAnimationFrame(frame)}
window.addEventListener('resize',()=>{fit();if(G.phase==='maker')requestAnimationFrame(mkDraw)});
UI.showTitle();setSpeed(SPI);G.los=5;
try{SCENE.init();fit();requestAnimationFrame(frame);
 const ready=()=>$('#loader').classList.add('off');Promise.race([document.fonts?document.fonts.ready:0,new Promise(r=>setTimeout(r,2500))]).then(()=>{SCENE.fontsReady();requestAnimationFrame(()=>requestAnimationFrame(ready))})}
catch(err){console.error(err);$('#loader').innerHTML='<b>Flag Bowl</b><p>This version needs 3D graphics (WebGL), and this browser has it turned off or doesn’t support it.</p><a href="../#classic">Play the classic version</a>'}
})();
