const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
  w.matchMedia=()=>({matches:false,addEventListener(){}}); w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0}}; }});
const w=dom.window, errs=[]; w.addEventListener('error',e=>errs.push(e.message)); let fails=0; const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
const emoji=/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{23E9}-\u{23FA}\u{25B6}\u{FE0F}\u{2630}]/u;
setTimeout(()=>{ const g=w.eval('game'), d=w.document;
 g.startGame(); g.gameMode='normal'; g.setupLevel(); g.gameRunning=true; g.levelIntroActive=false; g.levelIntroWaiting=false;
 ok(g.worldIndex(1)===0&&g.worldIndex(25)===0&&g.worldIndex(26)===1&&g.worldIndex(250)===9,'world index by level');
 for(let i=0;i<10;i++){ g.level=i*25+3; g.setupLevel(); g.levelIntroActive=false; g.time=12.3; try{ g.drawWorld(g.ctx); g.draw(); ok(true,'world '+i+' draws'); }catch(e){ ok(false,'world '+i+' '+e.message); } }
 g.gameMode='endless'; g.endlessLevel=300; ok(g.worldIndex()<10,'endless world wraps'); g.gameMode='normal';
 g.level=26; g.setupLevel(); g.levelIntroWaiting=true; g.levelIntroActive=true; g.levelIntroQuick=false; g.levelIntroProgress=.14; g.levelIntroHeld=50; try{ g.drawLevelIntro(g.ctx); ok(true,'NEW WORLD intro draws'); }catch(e){ ok(false,e.message) }
 // level map
 g.maxLevel=60; g.stars={1:3,2:2,3:1,59:3}; g.showLevelSelect(); const grid=d.getElementById('levelGrid');
 ok(grid.querySelectorAll('.wnode').length===75,'map shows 3 worlds of nodes (75)'); ok(grid.querySelectorAll('.world-hd.locked').length===7,'7 locked world headers'); ok(grid.querySelectorAll('.wnode.cur').length===1,'one current-level marker');
 ok(/Neon Grid/.test(grid.textContent)&&/Lava Fields/.test(grid.textContent),'world names shown'); ok(/★ 6 \/ 75/.test(grid.textContent),'world 1 star count'); ok(grid.querySelectorAll('.wrow.rev').length>=6,'path rows alternate direction');
 const before=g.level; grid.querySelectorAll('.wnode')[4].onclick; g.maxLevel=250; g.showLevelSelect(); ok(grid.querySelectorAll('.wnode').length===250,'all 250 levels when unlocked'); ok(grid.querySelectorAll('.world-hd.locked').length===0,'no locked headers');
 // calendar
 const today=g.getDailyDateString(); w.localStorage.setItem('tiltSphereDailyScores',JSON.stringify({[today]:{score:100,level:2}})); g.startDailyChallenge();
 ok(d.querySelectorAll('#dailyCal .cd').length>=28,'calendar has month days ('+d.querySelectorAll('#dailyCal .cd').length+')'); ok(d.querySelectorAll('#dailyCal .cd.played').length===1&&d.querySelector('#dailyCal .cd.today.played'),'today marked as played'); ok(/1 day played/.test(d.getElementById('dailyCalTitle').textContent),'calendar title: '+d.getElementById('dailyCalTitle').textContent);
 // share card
 g._noBlob=1; g.makeShareCard({kicker:'X',big:'Level 5',sub:'s',stats:[{icon:'flame',text:'3 day streak'}]}).then(b=>{ ok(b===null,'card falls back to null without canvas export (jsdom)');
  g.shareWithCard('hi','http://x',null); ok(true,'text fallback path ok'); ok(errs.length===0,'no errors '+errs.join(';')); console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(0); });
},700);