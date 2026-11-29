const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
  w.matchMedia=()=>({matches:false,addEventListener(){}}); w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0}}; }});
const w=dom.window, errs=[]; w.addEventListener('error',e=>errs.push(e.message)); let fails=0; const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
const emoji=/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{23E9}-\u{23FA}\u{25B6}\u{FE0F}\u{2630}]/u;
setTimeout(()=>{ const g=w.eval('game'); const all={mine:1,pu_freeze:1,pu_shield:1,pu_slow:1,moving:1,bumper:1,spinner:1,laser:1,maze:1,bouncy:1,orbit:1,drift:1,chaos:1};
 g.startGame(); g.gameMode='normal'; g.seen={}; g._lastIntroKey=null; g.level=6; g.setupLevel(); g.gameRunning=true;
 ok(g.levelIntroWaiting&&g.levelIntroMinHold===70,'NEW level waits for tap (min hold '+g.levelIntroMinHold+')');
 for(let i=0;i<2000;i++) g.update(); ok(g.levelIntroActive&&g.levelIntroWaiting,'still waiting after 33s of nothing'); ok(g.time===0||g.levelTicks===0,'game has not advanced'); 
 g.levelIntroHeld=0; g.skipIntro(); ok(g.levelIntroWaiting,'tap at once ignored (held '+g.levelIntroHeld+')');
 g.levelIntroHeld=70; g.skipIntro(); ok(!g.levelIntroWaiting,'tap after the hold starts the level'); for(let i=0;i<20;i++) g.update(); ok(!g.levelIntroActive,'intro fades out then ends');
 g.seen=all; g._lastIntroKey=null; g.level=7; g.setupLevel(); ok(g.levelIntroWaiting&&g.levelIntroMinHold===40,'plain first visit also waits');
 g.setupLevel(); ok(g.levelIntroQuick&&!g.levelIntroWaiting,'retry is quick and automatic'); for(let i=0;i<60;i++) g.update(); ok(!g.levelIntroActive,'retry intro ends by itself');
 g.level=8; g.setupLevel(); ok(g.levelIntroWaiting,'next level waits again'); g.levelIntroHeld=50; for(const x of [.1,.14,.14]){ g.levelIntroProgress=x; try{g.drawLevelIntro(g.ctx)}catch(e){ok(false,'draw '+e.message)} } ok(true,'draws with hint');
 ok(errs.length===0,'no errors '+errs.join(';')); console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(0)},700);