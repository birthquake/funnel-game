const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
  w.matchMedia=()=>({matches:false,addEventListener(){}}); w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0}}; }});
const w=dom.window, errs=[]; w.addEventListener('error',e=>errs.push(e.message)); let fails=0; const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
const emoji=/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{23E9}-\u{23FA}\u{25B6}\u{FE0F}\u{2630}]/u;
setTimeout(()=>{ const g=w.eval('game'), d=w.document;
 ok(d.querySelectorAll('svg symbol').length>=25,'icon sprite loaded ('+d.querySelectorAll('svg symbol').length+' icons)');
 const txt=d.body.textContent.replace(/★/g,''); ok(!emoji.test(txt),'no emoji in page text'+(emoji.test(txt)?': '+txt.match(emoji):''));
 ok(d.getElementById('livesHearts').innerHTML.includes('<use'),'hearts are drawn icons');
 // mines
 g.gameMode='normal'; const cnt=L=>{g.level=L;g.setupLevel();return g.obstacles.filter(o=>o.type==='mine').length};
 ok(cnt(3)===0&&cnt(5)===0,'no mines before level 6'); ok(cnt(6)===1,'1 mine at level 6'); ok(cnt(31)===3,'3 mines at level 31 ('+cnt(31)+')'); ok(cnt(121)===6,'mines cap at 6'); ok(cnt(30)===2,'a breather level has half the mines');
 g.startGame(); g.levelIntroActive=false; g.tutorialActive=false; g.gamePaused=false;
 g.level=8; g.setupLevel(); g.levelIntroActive=false; g.lives=3; g.invuln=0; g.obstacles=[{x:165,y:165,w:24,h:24,isMoving:false,dir:'x',type:'mine',speed:0,range:0,startX:165,startY:165,phase:0,spinAngle:0,spinSpeed:0,laserAngle:0,laserLength:0,laserSweepSpeed:0}];
 g.ballX=170;g.ballY=170; g.update(); ok(g.lives===2,'touching a mine costs a life'); ok(g.levelHitCount>=1,'mine hit breaks the no-hit star');
 g.invuln=0; g.shieldActive=true; g.lives=3; g.ballX=170;g.ballY=170; g.update(); ok(g.lives===3&&!g.shieldActive,'shield blocks a mine');
 // timeUp
 g.lives=3; g.failCounts={}; g.level=8; g.setupLevel(); g.levelIntroActive=false; g.levelHitCount=2; g.timeLeft=1; g.timerRunning=true; g.timeUp();
 ok(g.lives===3,'time up does not cost a life'); ok(g.levelHitCount===0&&g.ballX===165,'time up restarts the attempt'); ok(g.timeLeft===g.timeLimit,'timer restarted');
 g.timeUp(); ok(g.assistScale()===0.75,'two time-ups switch assist on');
 // goals / best time
 w.localStorage.clear(); g.bestTimes={}; g.stars={}; g.level=4; g.setupLevel(); g.levelIntroActive=false; g.gameMode='normal'; g.levelCompleting=false; g.levelTicks=60*10; g.levelHitCount=0; g.levelComplete();
 ok(g.bestTimes[4]===10,'best time saved (10.0s)'); ok(g.stars[4]===3,'under par + no hits = 3 stars (par '+Math.floor(g.baseTimeLimit()*.5)+'s)');
 ok(g.scorePopups.some(p=>/10\.0s/.test(p.text||'')&&!/NEW BEST/.test(p.text)),'first clear shows plain time');
 g.level=4; g.setupLevel(); g.levelCompleting=false; g.levelTicks=60*8; g.levelHitCount=0; g.scorePopups=[]; g.levelComplete();
 ok(g.bestTimes[4]===8&&g.scorePopups.some(p=>/NEW BEST 8\.0s/.test(p.text||'')),'faster clear shows NEW BEST');
 g.level=4; g.setupLevel(); g.levelCompleting=false; g.levelTicks=60*9; g.scorePopups=[]; g.levelComplete(); ok(g.bestTimes[4]===8,'slower clear keeps the best');
 g.level=4; g.setupLevel(); g.levelCompleting=false; g.levelTicks=60*100; g.levelHitCount=2; g.levelComplete(); ok(g.stars[4]===3,'stars never drop');
 // NEW intros
 g.seen={}; g.level=6; g.setupLevel(); const first=g.levelNewFeatures.slice(); ok(first.length>0&&first.length<=2,'NEW shown for unseen features: '+first);
 g.beginIntro(); ok(g.levelNewFeatures.length===0||!first.some(f=>g.levelNewFeatures.includes(f)),'same feature not announced twice');
 ok(JSON.parse(w.localStorage.getItem('tiltSphereSeen'))[first[0]]===true,'seen features saved');
 g.level=6; g.setupLevel(); g.seen={}; g.gameRunning=true; g.levelIntroActive=false; g.beginIntro(); g.levelIntroProgress=.5; for(const t of [0.1,0.5,0.9]){g.levelIntroProgress=t; try{g.drawLevelIntro(g.ctx)}catch(e){ok(false,'intro draw '+e.message)}} ok(true,'intro with goal + NEW banner draws');
 let seenAll=new Set(); g.seen={}; for(let L=1;L<=250;L+=1){ g.level=L; g.setupLevel(); g.getLevelFeatures().forEach(f=>seenAll.add(f)); } ok(seenAll.size>=11,'features appear across the campaign ('+[...seenAll].join(',')+')');
 // streak
 w.localStorage.clear(); ok(g.getStreak()===0,'streak starts at 0'); g.bumpStreak(); ok(g.getStreak()===1,'first daily gives streak 1'); g.bumpStreak(); ok(g.getStreak()===1,'same day does not double count');
 const y=g.dateStr(new Date(Date.now()-864e5)); w.localStorage.setItem('tiltSphereStreak',JSON.stringify({last:y,count:4})); ok(g.getStreak()===4,'streak survives until end of today'); g.bumpStreak(); ok(g.getStreak()===5,'played after yesterday = streak 5');
 const y2=g.dateStr(new Date(Date.now()-3*864e5)); w.localStorage.setItem('tiltSphereStreak',JSON.stringify({last:y2,count:9})); ok(g.getStreak()===0,'missed days reset the streak'); g.bumpStreak(); ok(g.getStreak()===1,'restarts at 1');
 g.gameRunning=false; g.showTitle(); ok(/day streak/.test(d.getElementById('dailyStatus').textContent),'title shows streak: '+d.getElementById('dailyStatus').textContent);
 // daily from title
 g.startDailyChallenge(); ok(d.getElementById('dailyModal').style.display==='flex'&&/streak/.test(d.getElementById('dailyStreak').textContent),'daily modal opens from title with streak');
 g.gameRunning=false; g.confirmDailyChallenge(); setTimeout(()=>{ ok(g.gameRunning&&g.gameMode==='daily'&&d.getElementById('titleScreen').style.display==='none','daily starts straight from the title');
  // skins
  g.maxLevel=12; g.achievements=[]; g.showSkinPicker(); const sk=d.getElementById('skinGrid').textContent; ok(/Beat level 20/.test(sk)&&/11 \/ 20/.test(sk),'skin screen shows progress (11 / 20)');
  ok(!emoji.test(d.getElementById('skinGrid').textContent),'skin tiles have no emoji');
  g.gameMode='normal'; g.level=20; g.achievements=[]; g.checkAchievements(); g.level=21; g.checkAchievements(); ok(g.achievements.includes('tier_easy'),'tier achievement unlocks Ocean skin');
  g.showLeaderboard(); ok(!emoji.test(d.getElementById('leaderboardList').textContent),'scores list has no emoji');
  g.showAchievementNotification('tier_easy'); ok(d.getElementById('achievementTitle').innerHTML.includes('<use'),'achievement toast uses an icon');
  // draw everything with Path2D missing and present
  try{ g.gameRunning=true; g.level=70; g.setupLevel(); g.powerups=[{x:100,y:100,type:'freeze',phase:0},{x:200,y:100,type:'shield',phase:0},{x:150,y:200,type:'slow',phase:0}]; g.shieldActive=true; g.slowTicks=100; g.timerFreeze=100; for(let i=0;i<40;i++){g.update();g.draw();} ok(true,'draw with icons runs'); }catch(e){ ok(false,'draw error '+e.message); }
  console.log('errors:',errs.length?errs:'none'); console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(fails?1:0); },300);
},300);
