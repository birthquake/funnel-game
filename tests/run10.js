const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
  w.matchMedia=()=>({matches:false,addEventListener(){}}); w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0}}; }});
const w=dom.window, errs=[]; w.addEventListener('error',e=>errs.push(e.message)); let fails=0; const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
const emoji=/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{23E9}-\u{23FA}\u{25B6}\u{FE0F}\u{2630}]/u;
setTimeout(()=>{ const g=w.eval('game'), d=w.document;
 g.showTitle(); ok(/clear as many/.test(d.getElementById('rushStatus').textContent),'title shows Rush button text');
 g.gameRunning=false; g.startRush(); setTimeout(()=>{
  ok(g.gameMode==='rush'&&g.timeLimit===45&&g.timeLeft===30,'rush starts with 30s on the clock'); ok(g.gameRunning,'game started from title');
  ok(g.levelIntroWaiting&&!g.levelIntroQuick,'rush intro waits for a tap'); g.levelIntroActive=true; g.levelIntroProgress=.14; g.levelIntroHeld=60; try{ g.drawLevelIntro(g.ctx); ok(true,'rush intro draws'); }catch(e){ ok(false,e.message) }
  ok(g.tutorialActive===false,'no tutorial in rush'); ok(d.getElementById('livesLabel').textContent==='CLEARED','HUD shows CLEARED');
  g.levelIntroHeld=100; g.skipIntro(); for(let i=0;i<20;i++) g.update(); ok(!g.levelIntroActive,'play started after tap'); g.timeLeft=20;
  const cfgs=[1,5,10,20].map(n=>{g.level=n; return g.getRushConfig()}); ok(cfgs[0].obstacles<cfgs[3].obstacles&&cfgs[0].funnelSize>cfgs[3].funnelSize,'rush gets harder'); g.level=1; g.setupLevel();
  g.levelIntroActive=false; g.levelCompleting=false; g.scorePopups=[]; const best0=g.bestScore; g.levelComplete();
  ok(g.rushCleared===1&&g.level===2,'level cleared counts'); ok(g.timeLeft===22,'+2s for a clear ('+g.timeLeft+')'); ok(g.scorePopups.some(p=>p.text==='+2s'),'+2s popup'); ok(!g.scorePopups.some(p=>p.kind==='stars'),'no star popups in rush'); ok(g.bestScore===best0,'rush does not change the campaign best score'); ok(Object.keys(g.stars).length===0,'no stars recorded');
  g.timeLeft=44; g.levelCompleting=false; g.levelComplete(); ok(g.timeLeft===45,'clock capped at 45');
  setTimeout(()=>{
   ok(!g.levelIntroActive&&g.timerRunning,'next level starts at once with no intro (intro '+g.levelIntroActive+' timer '+g.timerRunning+' completing '+g.levelCompleting+' cleared '+g.rushCleared+')'); ok(g.timeLeft>=43&&g.timeLeft<=45,'clock carried over, not reset ('+g.timeLeft+')');
   g.timeLeft=20; g.ballX=10; g.loseLife('Hit a mine'); ok(g.timeLeft===17&&g.lives===3,'hazard costs 3s, not a life'); ok(g.ballX===165&&g.invuln===60,'respawn at centre with grace');
   g.timeLeft=2; g.loseLife('Hit a mine'); ok(g.gameOverActive,'run ends when the clock hits 0'); ok(d.getElementById('gameOverTitle').textContent==="TIME'S UP",'end screen title'); ok(d.getElementById('gameOverLevelLabel').textContent==='Levels cleared:'&&d.getElementById('gameOverLevel').textContent==='2','end screen shows levels cleared');
   ok(g.rushBest===2&&w.localStorage.getItem('tiltSphereRushBest')==='2','best saved'); ok(/personal best/i.test(d.getElementById('gameOverMsg').textContent),'new personal best message'); ok(d.getElementById('gameOverShare').style.display==='inline-flex','share offered');
   let shared=null; w.navigator.share=async o=>{shared=o}; g.shareResult(); setTimeout(()=>{ ok(shared&&/2 levels in a 30 second/.test(shared.text),'share text: '+(shared&&shared.text));
    g.restartGame(); setTimeout(()=>{ ok(g.gameMode==='rush'&&g.rushCleared===0&&g.timeLeft===30&&g.level===1,'play again resets the run'); ok(!g.gameOverActive,'game over closed');
     g.gameRunning=true; g.levelCompleting=false; g.levelIntroActive=false; g.timeLeft=1; g.timeUp(); ok(g.gameOverActive,'clock reaching 0 via timer ends the run'); ok(d.getElementById('gameOverMsg').textContent!=='','message set'); 
     g.gameOverActive=false; d.getElementById('gameOverModal').style.display='none'; g.gameMode='normal'; g.level=3; g.setupLevel(); g.updateUI(); ok(d.getElementById('livesLabel').textContent==='LIVES','HUD label returns to LIVES'); g.triggerGameOver('Hit a mine'); ok(d.getElementById('gameOverTitle').textContent==='GAME OVER'&&d.getElementById('gameOverLevelLabel').textContent==='Level reached:','normal game over unchanged');
     g.showTitle(); ok(/best 2 levels/.test(d.getElementById('rushStatus').textContent),'title shows rush best');
     ok(errs.length===0,'no errors '+errs.join(';')); console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(0);
    },900);
   },100);
  },1200);
 },300);
},700);