// Who plays: uniforms and the regulars. Colours and head styles only; players.js holds the shapes.
(function(){
const HOME={jersey:'#f4e6c8',trim:'#f0641e',shorts:'#5b5562',sock:'#f7efdc',numc:'#f0641e',shoe:'#f0641e',sole:'#2b2a33',kit:'#f0641e'},AWAY={jersey:'#12a39a',trim:'#15171f',shorts:'#1c2530',sock:'#e6ece6',numc:'#eef7ee',shoe:'#e9efe9',sole:'#12a39a',kit:'#15171f'},REF={jersey:'#efece2',trim:'#15161c',shorts:'#2a2b33',sock:'#15161c',numc:'#15161c',shoe:'#24252c',gear:'#15161c'};
const FLAG='#c8f02a',INK='#17181f',BONE='#ece6d6',GOLD='#f2b92e',ORG='#f0641e',TEAL='#12a39a';
// the same crew every night: [skin, hair colour, style, number, beard 0-1, extras]. tank: no sleeves. hood: a hoodie under the shirt
const CAST={Q:['#c98a5c','#1c1310','durag',0,.4,{sleeveR:INK,gear:ORG}],X:['#8a5230','#17100e','cap',1,.6,{tank:1,chain:GOLD,sleeveL:INK}],Y:['#5c3621','#120c0a','fade',2,.35,{hood:1,sleeveL:ORG,sleeveR:ORG}],Z:['#a9683d','#1d120d','locs',3,.4,{tank:1,glove:INK}],C:['#e6b18a','#7a3d1a','beanie',4,1,{tight:INK,chain:GOLD}],
 D0:['#6b3f25','#120d0b','braids',8,.4,{tank:1,sleeveL:BONE}],D1:['#dfa87c','#4a2a17','band',9,.6,{}],D2:['#bf8152','#20120d','puffs',10,0,{tight:INK,sleeveL:INK,sleeveR:INK}],D3:['#4d2e1c','#0f0b0a','bald',11,.9,{tank:1,chain:GOLD,glove:BONE}],D4:['#e8bb95','#a8632c','bun',12,.7,{hood:1,sleeveL:INK,sleeveR:INK}],R:['#75492b','#140f0d','afro',13,.35,{tank:1,sleeveR:BONE}],
 ref:['#dfb08d','#6d6a66','cap',20,.4,{}],s0:['#c48a5e','#1d1410','phones',16,.6,{hood:1,sleeveL:ORG,sleeveR:ORG}],s1:['#5e3a22','#0e0b0a','bandana',17,.9,{tank:1}],s2:['#e2b08c','#a8713a','fitted',18,.4,{}],b0:['#8d5a34','#120e0c','tail',14,0,{hood:1,sleeveL:INK,sleeveR:INK}],b1:['#dba67f','#3a2516','crop',15,.3,{tank:1}]};
const MUTE={'#ff8c1a':'#ff8c1a','#c46bf2':'#b456ee','#22c3b0':'#25cdbb','#c9d1d9':'#dfe6ec'};
window.CREW={HOME,AWAY,REF,FLAG,INK,BONE,CAST,MUTE};
})();
