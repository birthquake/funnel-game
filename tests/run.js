const {JSDOM}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',
 beforeParse(w){
  w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
  w.matchMedia=()=>({matches:false,addEventListener(){}});
  w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0,state:'running',resume(){}}};
 }});
const w=dom.window; let errs=[]; w.addEventListener('error',e=>errs.push(e.message));
setTimeout(()=>{
 const g=w.eval('typeof game!=="undefined"?game:undefined'); if(!g){console.log('errors:',errs, w.document.body.textContent.slice(0,200));process.exit(1)} const ok=(c,m)=>console.log((c?'PASS':'FAIL')+' '+m);
 ok(!!g,'game constructed');
 // 1 listeners
 let n=0; const orig=w.addEventListener.bind(w);
 w.addEventListener=(t,...r)=>{ if(t==='deviceorientation')n++; return orig(t,...r)};
 g.startGame(); n=0; g.startGame(); g.startGame(); ok(n===0,'no extra deviceorientation listeners on restart (added '+n+' after first attach)');
 // 2 achievements
 g.gameRunning=true; g.gameMode='normal'; g.achievements=[]; g.level=1; g.score=0; g.levelHitCount=0;
 g.funnelX=g.ballX=100; g.levelComplete();
 ok(g.level===2 && g.achievements.includes('first_win'),'first_win after completing level 1; level='+g.level);
 // mode guard
 g.gameMode='endless'; g.achievements=[]; g.level=1; g.levelCompleting=false; g.checkAchievements(); g.level=2; g.checkAchievements();
 ok(!g.achievements.includes('first_win'),'no level achievements in endless');
 // save guard
 g.gameMode='normal'; w.localStorage.clear(); g.level=7; g.saveGame();
 g.gameMode='daily'; g.level=1; g.saveGame(); ok(JSON.parse(w.localStorage.getItem('tiltSphereSave')).level===7,'daily mode does not overwrite campaign save');
 // 3 fixed timestep
 g.gameMode='normal'; g.levelCompleting=false; g.levelIntroActive=false; g.gamePaused=false; g.gameRunning=true; g.tutorialActive=false;
 let calls=0; const ou=g.update.bind(g); g.update=()=>{calls++;ou()}; g._lastFrame=1000; g._accum=0;
 for(let t=1000+8.33,i=0;i<120;i++,t+=8.33) g.renderLoop(t);
 ok(Math.abs(calls-60)<=2,'120Hz for ~1s => ~60 updates (got '+calls+')');
 g.update=ou;
 // 4 mechanics
 const seen={};
 g.gameMode='normal';
 for(const L of [24,45,55,65,75,85,95,105,130,160,230]){ g.level=L; g.setupLevel(); const c=g.getCurrentConfig();
   seen[L]=c.specialMechanic+':'+g.obstacles.length+'/'+g.obstacles.filter(o=>o.dir==='orbit').length+'orb/'+g.obstacles.filter(o=>o.w>=80||o.h>=80).length+'wall/'+g._bounceMul; }
 console.log(JSON.stringify(seen));
 let bad=0; for(let L=1;L<=250;L++){ g.level=L; for(let k=0;k<3;k++){ g.setupLevel(); for(let i=0;i<300;i++) g.update(); if(g.obstacles.some(o=>!isFinite(o.x)||!isFinite(o.y))) bad++; } }
 ok(bad===0,'all 250 levels set up and run 300 frames without NaN');
 // daily determinism
 g.gameMode='daily'; g.dailySeed=12345; g.level=30;
 g._rng=g._seededRng(12345); g.setupLevel(); const A=JSON.stringify([g.funnelX,g.obstacles.map(o=>[o.x,o.y])]);
 g._rng=g._seededRng(12345); g.setupLevel(); const B=JSON.stringify([g.funnelX,g.obstacles.map(o=>[o.x,o.y])]);
 ok(A===B,'daily challenge layout identical for same seed');
 g.gameMode='normal';
 // 5 dialogs
 g.level=1; g.levelAttempts=10; g.gameRunning=true; g.gamePaused=false; g.skipLevel();
 const m=w.document.getElementById('askModal'); ok(m.style.display==='flex'&&g.gamePaused,'skip shows modal and pauses');
 w.document.getElementById('askYes').click(); ok(m.style.display==='none'&&!g.gamePaused&&g.level===2,'confirm skips level and unpauses');
 g.resetProgress(); w.document.getElementById('askNo').click(); ok(g.level===2,'cancel keeps progress');
 g.resetProgress(); w.document.getElementById('askYes').click(); ok(g.level===1,'reset works via modal');
 // 6 permission denied
 w.DeviceOrientationEvent={requestPermission:()=>Promise.resolve('denied')};
 g.gameRunning=false; g.requestPermission().then(()=>{ ok(g.gameRunning&&g.joystickActive,'denied permission still starts with joystick'); console.log('errors:',errs.length?errs:'none'); process.exit(0)});
},300);
