// Who plays: uniforms and the regulars. Colours and head styles only; players.js holds the shapes.
(function(){
const HOME={jersey:'#2358f0',trim:'#ffffff',shorts:'#f2f4ff',sock:'#f2f4ff',numc:'#ffffff',numo:'#0a1650',shoe:'#1c2f9c'},AWAY={jersey:'#ea1f2d',trim:'#15131f',shorts:'#1b1826',sock:'#ea1f2d',numc:'#ffffff',numo:'#15131f',shoe:'#f4f1ea'},REF={jersey:'#f6f6fa',trim:'#14131f',shorts:'#14131f',sock:'#14131f',numc:'#14131f',numo:'#f6f6fa',shoe:'#14131f',gear:'#14131f'};
const FLAG='#ffd21a',INK='#15131f',BONE='#f6f6fa';
// the same crew every week: [skin, hair colour, style, number, beard 0-1, extras]
const CAST={Q:['#f0b184','#f2c230','tails',0,0,{gear:'#ff3a2e'}],X:['#8a5230','#17100c','flattop',1,.9,{glove:BONE}],Y:['#643a20','#17100c','shades',2,0,{glove:BONE,sleeveL:BONE}],Z:['#b97543','#1d120c','locs',3,.8,{tight:'#12247c'}],C:['#f2bd97','#c4501c','band',4,1,{}],
 D0:['#6e4224','#17100c','coolbald',8,.6,{glove:INK,sleeveL:INK,sleeveR:INK}],D1:['#eeb48a','#ffe14a','mohawk',9,0,{}],D2:['#cd8d58','#3a1a10','tail',10,0,{tight:INK}],D3:['#54321c','#17100c','afro',11,.95,{glove:BONE}],D4:['#f2c3a0','#e0641c','spikes',12,0,{tight:INK,sleeveR:INK}],R:['#7d4e2c','#17100c','visor',13,.7,{sleeveL:INK,sleeveR:INK,glove:INK}],
 ref:['#eeba94','#8a8790','bill',20,0,{}],s0:['#d4965f','#2a1a10','spikes',16,.7,{}],s1:['#6e4224','#17100c','bald',17,.9,{}],s2:['#f2bd97','#d08a3a','cap',18,0,{}],b0:['#9a6238','#17100c','beanie',14,.8,{}],b1:['#eeb48a','#5a3418','crop',15,0,{}]};
const MUTE={'#ff8c1a':'#ff8c1a','#c46bf2':'#c46bf2','#22c3b0':'#1fd6c0','#c9d1d9':'#dfe6ee'};
window.CREW={HOME,AWAY,REF,FLAG,INK,BONE,CAST,MUTE};
})();
