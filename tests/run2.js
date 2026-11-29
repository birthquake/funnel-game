const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',
 beforeParse(w){
  w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
  w.matchMedia=()=>({matches:false,addEventListener(){}});
  w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0}};
 }});
const w=dom.window; const errs=[]; w.addEventListener('error',e=>errs.push(e.message));
let fails=0; const ok=(c,m)=>{ if(!c)fails++; console.log((c?'PASS ':'FAIL ')+m); };
setTimeout(()=>{
 const g=w.eval('typeof game!=="undefined"?game:undefined'); if(!g){console.log('NO GAME',errs);process.exit(1)}
 const doc=w.document;
 g.startGame(); g.levelIntroActive=false; g.tutorialActive=false; g.gamePaused=false;
 ok(doc.querySelectorAll('#livesHearts .heart-on').length===3,'hearts show 3 lives');
 g.lives=2; g.renderHearts(); ok(doc.querySelectorAll('#livesHearts .heart-on').length===2&&doc.querySelectorAll('#livesHearts .heart-off').length===1,'hearts show lost life');
 g.lives=3;
 // powerups appear
 let withPU=0; g.gameMode='normal'; for(let i=0;i<60;i++){g.level=10;g.setupLevel(); if(g.powerups.length) withPU++;}
 ok(withPU>10&&withPU<60,'power-ups spawn on some levels ('+withPU+'/60)'); g.level=3; g.setupLevel(); ok(g.powerups.length===0,'no power-ups before level 5');
 // shield
 g.level=10; g.setupLevel(); g.levelIntroActive=false; g.obstacles=[{x:200,y:200,w:30,h:30,isMoving:false,dir:'x',type:'rect',speed:0,range:0,startX:200,startY:200,phase:0,spinAngle:0,spinSpeed:0,laserAngle:0,laserLength:0,laserSweepSpeed:0}];
 g.ballX=185;g.ballY=185;g.ballVelX=2;g.ballVelY=2; g.shieldActive=true; g.levelHitCount=0; g.update();
 ok(!g.shieldActive&&g.levelHitCount===0,'shield absorbs a hit without counting it');
 g.ballX=185;g.ballY=185;g.ballVelX=2;g.ballVelY=2; g.invuln=0; g.update(); ok(g.levelHitCount>=1,'without shield the hit counts');
 // freeze/slow
 g.level=10;g.setupLevel(); g.levelIntroActive=false; g.freezeTicks=100; g.update(); ok(g.mvScale===0,'freeze stops obstacles'); g.freezeTicks=0;g.slowTicks=100;g.update(); ok(Math.abs(g.mvScale-0.4)<1e-9,'slow-mo 40%');
 // timer freeze
 g.timerFreeze=0; g.collectPowerup({x:10,y:10,type:'freeze'}); ok(g.timerFreeze===300,'freeze pickup pauses timer 5s');
 // lethal laser
 g.level=70; g.setupLevel(); g.levelIntroActive=false; const l0=g.lives;
 g.obstacles=[{x:165,y:165,w:20,h:20,isMoving:false,dir:'x',type:'laser',speed:0,range:0,startX:165,startY:165,phase:0,spinAngle:0,spinSpeed:0,laserAngle:0,laserLength:80,laserSweepSpeed:0}];
 g.ballX=165;g.ballY=165;g.update(); ok(g.lives===l0-1,'laser costs a life at expert tier (lives '+l0+'->'+g.lives+')');
 g.level=45; g.lives=3; g.invuln=0; g.setupLevel(); g.levelIntroActive=false;
 g.obstacles=[{x:165,y:165,w:20,h:20,isMoving:false,dir:'x',type:'laser',speed:0,range:0,startX:165,startY:165,phase:0,spinAngle:0,spinSpeed:0,laserAngle:0,laserLength:80,laserSweepSpeed:0}];
 g.ballX=165;g.ballY=165;g.update(); ok(g.lives===2,'lasers cost a life at any tier (hard tier too)');
 // drift
 g.level=120; g.setupLevel(); g.levelIntroActive=false; const f0=g.funnelX; ok(!!g.funnelDrift,'funnel drifts at master tier'); let fmax=0; for(let i=0;i<120;i++){g.time=i*0.1;g.ballX=165;g.ballY=165;g.update(); fmax=Math.max(fmax,Math.abs(g.funnelX-f0));} ok(fmax>1,'funnel actually moved ('+f0.toFixed(1)+'->'+g.funnelX.toFixed(1)+')');
 g.level=10; g.setupLevel(); ok(!g.funnelDrift,'no drift on easy levels');
 // suction
 g.gameRunning=true; g.level=10; g.setupLevel(); g.levelIntroActive=false; g.obstacles=[]; g.powerups=[]; const cfg=g.getCurrentConfig(), fs=cfg.funnelSize;
 g.funnelX=100;g.funnelY=100; g.ballX=100+fs/2+fs*0.9-10; g.ballY=100+fs/2-10; g.ballVelX=0;g.ballVelY=0; g.friction=1; g.update(); g.friction=0.95;
 ok(g.ballVelX<0,'funnel pulls ball toward it (vx '+g.ballVelX.toFixed(3)+')');
 // stars
 w.localStorage.clear(); g.stars={}; g.level=4;g.setupLevel(); g.levelIntroActive=false; g.levelTicks=60; g.levelHitCount=0; g.levelCompleting=false; g.gameMode='normal'; g.levelComplete();
 ok(g.stars[4]===3,'flawless + fast = 3 stars'); 
 g.level=5;g.setupLevel(); g.levelCompleting=false; g.levelTicks=60*100; g.levelHitCount=3; g.levelComplete(); ok(g.stars[5]===1,'slow + hits = 1 star');
 ok(JSON.parse(w.localStorage.getItem('tiltSphereStars'))[4]===3,'stars persisted');
 g.recordStars(4,1); ok(g.stars[4]===3,'stars never decrease');
 ok(g.maxLevel>=6,'maxLevel advanced ('+g.maxLevel+')');
 // level select
 g.showLevelSelect(); const cells=doc.querySelectorAll('.wnode'); ok(cells.length===25,'map shows the 25 levels of the unlocked world'); ok(doc.querySelectorAll('.wnode.locked').length===25-g.maxLevel,'locked cells match progress');
 g.selectLevel(200); ok(g.level!==200,'locked level cannot be selected');
 g.maxLevel=30; g.gamePaused=false; g.selectLevel(12);
 setTimeout(()=>{
  ok(g.level===12,'selectLevel jumps to level 12 (after fade)');
  // menu
  g.gamePaused=false; g.openMenu(); ok(g.gamePaused&&doc.getElementById('menuSheet').style.display==='flex','menu opens and pauses'); g.closeMenu(); ok(!g.gamePaused,'menu closes and resumes');
  // assist
  g.settings.assist=true; g.failCounts={}; g.level=8; g.setupLevel(); const base=g.timeLimit; g.loseLife('t'); ok(g.assistScale()===1,'assist not yet after 1 fail'); g.loseLife('t'); ok(g.assistScale()===0.75,'assist after 2 fails'); g.startTimer(); ok(g.timeLimit===base+8,'assist adds 8s ('+base+'->'+g.timeLimit+')');
  g.settings.assist=false; ok(g.assistScale()===1,'assist can be turned off'); g.settings.assist=true; g.lives=3;
  // calibrate
  g._rawBeta=40; g._rawGamma=-5; g.calibrate(true); ok(g.tiltOffsetBeta===40&&g.tiltOffsetGamma===-5,'calibrate stores current angle');
  // render with all options
  g.settings.colourblind=true; g.level=100; g.setupLevel(); g.shieldActive=true; g.invuln=30; g.squashAmt=.3; g.freezeTicks=60; try{ for(let i=0;i<30;i++){g.update();g.draw();} ok(true,'draw/update with high-contrast, shield, squash runs'); }catch(e){ ok(false,'draw error '+e.message); }
  // all levels
  let bad=0; for(let L=1;L<=250;L++){ g.level=L; g.setupLevel(); for(let i=0;i<100;i++){g.update();} if(g.obstacles.some(o=>!isFinite(o.x))||!isFinite(g.funnelX))bad++; } ok(bad===0,'all 250 levels still run');
  // music
  g.settings.music=true; g.gameRunning=true; g.gamePaused=false; g._musicTick(); ok(g._musicStep>=1,'music ticks');
  g.saveSettings && (doc.getElementById('musicToggle').checked=false, doc.getElementById('colourblindToggle').checked=false, g.saveSettings(), ok(g.settings.music===false,'settings toggles save'));
  // restart with fade
  g.gameRunning=false; g.restartGame(); setTimeout(()=>{ ok(g.gameRunning&&g.level===1&&g.lives===3,'restart works through fade'); console.log('errors:',errs.length?errs:'none'); console.log(fails?('FAILED '+fails):'ALL PASS'); process.exit(fails?1:0); },400);
 },400);
},300);
