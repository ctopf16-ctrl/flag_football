// Who plays: shirts and the regulars. Colours and head styles only; players.js holds the shapes.
(function(){
const HOME={jersey:'#f4e6c8',trim:'#ff6a1e',shorts:'#5b5562',sock:'#f7efdc',numc:'#ff6a1e',shoe:'#ff6a1e',sole:'#f4e6c8',kit:'#f4e6c8'},AWAY={jersey:'#12b0a5',trim:'#eef7ee',shorts:'#46505e',sock:'#e6ece6',numc:'#eef7ee',shoe:'#e9efe9',sole:'#12b0a5',kit:'#12b0a5'},REF={jersey:'#efece2',trim:'#15161c',shorts:'#2a2b33',sock:'#15161c',numc:'#15161c',shoe:'#24252c',gear:'#15161c'};
const FLAG='#c8ff2e',INK='#17181f',BONE='#ece6d6';
const HEATHER='#a5a9b0',CHAR='#5b5a68',BLACK='#4b4754',NAVY='#4a4f78',SAND='#b9a88c',GREY='#7d828b',CREAM='#f1d9a6',ROYAL='#12b0a5',DEEP='#0e8f8a',SKY='#3fd0c0';
const both=c=>({sleeveL:c,sleeveR:c}); // long sleeves
// the same crew every week: [skin, hair colour, style, number, beard 0-1, clothes]. pants: joggers instead of shorts. tight: leggings
// under the shorts. tank: no sleeves. hood: a hoodie (with sleeves to match)
const CAST={Q:['#c98a5c','#1c1310','fade',0,.4,{pants:HEATHER,shoe:'#ff6a1e',sole:'#f4f2ec'}],X:['#8a5230','#17100e','cap',1,.6,{shorts:BLACK,tight:'#33303b'}],Y:['#5c3621','#120c0a','puffs',2,0,{jersey:CREAM,kit:CREAM,hood:1,...both(CREAM),pants:BLACK}],Z:['#a9683d','#1d120d','locs',3,.4,{tank:1,shorts:'#e85a1c',trim:'#f6f3ea'}],C:['#e6b18a','#7a3d1a','beanie',4,1,{...both('#e6e2d8'),pants:NAVY,shoe:GREY}],
 D0:['#6b3f25','#120d0b','braids',8,0,{tank:1,shorts:BLACK,tight:'#2b303a'}],D1:['#dfa87c','#4a2a17','band',9,.6,{pants:GREY,shoe:'#f1f1ee',sole:ROYAL}],D2:['#bf8152','#20120d','tail',10,0,{...both(DEEP),shorts:HEATHER,tight:BLACK}],D3:['#4d2e1c','#0f0b0a','bald',11,.9,{jersey:SKY,kit:SKY,shorts:NAVY}],D4:['#e8bb95','#a8632c','bun',12,0,{jersey:DEEP,kit:DEEP,hood:1,...both(DEEP),pants:HEATHER,shoe:'#f1f1ee',sole:ROYAL}],R:['#75492b','#140f0d','afro',13,.35,{shorts:GREY}],
 ref:['#dfb08d','#6d6a66','cap',20,.4,{}],s0:['#c48a5e','#1d1410','phones',16,.6,{jersey:CREAM,kit:CREAM,hood:1,...both(CREAM),pants:CHAR}],s1:['#5e3a22','#0e0b0a','buzz',17,.9,{shorts:HEATHER}],s2:['#e2b08c','#a8713a','long',18,0,{pants:SAND}],b0:['#8d5a34','#120e0c','tail',14,0,{jersey:DEEP,kit:DEEP,hood:1,...both(DEEP),shorts:BLACK,tight:BLACK}],b1:['#dba67f','#3a2516','crop',15,.3,{pants:CHAR}]};
const MUTE={'#ff8c1a':'#ff8c1a','#c46bf2':'#b456ee','#22c3b0':'#25cdbb','#c9d1d9':'#dfe6ec'};
window.CREW={HOME,AWAY,REF,FLAG,INK,BONE,CAST,MUTE};
})();
