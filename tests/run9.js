const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
  w.matchMedia=()=>({matches:false,addEventListener(){}}); w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0}}; }});
const w=dom.window, errs=[]; w.addEventListener('error',e=>errs.push(e.message)); let fails=0; const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
const emoji=/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{23E9}-\u{23FA}\u{25B6}\u{FE0F}\u{2630}]/u;
setTimeout(()=>{ const g=w.eval('game');
 g.startGame(); g.gameMode='normal'; g._lastIntroKey=null; g.level=9; g.setupLevel(); g.gameRunning=true; g.gamePaused=false;
 g.handleOrientation({beta:5,gamma:3}); g.calibrate(true);
 ok(g.levelIntroActive&&g.levelIntroWaiting,'intro waiting');
 for(let i=0;i<50;i++){ g.handleOrientation({beta:40,gamma:-35}); g.update(); }
 ok(g.ballVelX===0&&g.ballVelY===0,'tilting during the intro adds no speed');
 g.levelIntroHeld=100; g.skipIntro(); for(let i=0;i<20;i++) g.update();
 ok(!g.levelIntroActive,'play started'); ok(g.tiltOffsetBeta===40&&g.tiltOffsetGamma===-35,'angle at start became flat ('+g.tiltOffsetBeta+','+g.tiltOffsetGamma+')');
 ok(g.ballVelX===0&&g.ballVelY===0,'ball starts at rest'); ok(g.invuln>0&&g.invuln<=60,'grace period active ('+g.invuln+')'); ok(g.scorePopups.some(p=>p.text==='GO'),'GO shown');
 g.handleOrientation({beta:40,gamma:-35}); ok(g.ballVelX===0,'holding the same angle does nothing'); g.handleOrientation({beta:50,gamma:-35}); ok(g.ballVelY>0,'tilting after start moves the ball');
 g.lives=3; g.obstacles=[{x:g.ballX-2,y:g.ballY-2,w:24,h:24,isMoving:false,type:'mine',phase:0}]; g.update(); ok(g.lives===3,'touching a mine during grace costs nothing');
 for(let i=0;i<70;i++) g.update(); ok(g.invuln===0,'grace ends after about a second');
 g.seen=Object.fromEntries(['moving','mine','bumper','pu_shield','pu_freeze','pu_slow','spinner','laser','maze','bouncy','orbit','drift','chaos'].map(k=>[k,true])); g.setupLevel(); g.setupLevel(); const q=g.levelIntroQuick,tt=g.levelIntroTotal; for(let i=0;i<80;i++) g.update(); ok(!g.levelIntroActive&&g.invuln>0,'quick retry also starts with grace (quick '+q+' total '+tt+' active '+g.levelIntroActive+' invuln '+g.invuln+')');
 ok(errs.length===0,'no errors '+errs.join(';')); console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(0)},700);