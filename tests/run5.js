const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
  w.matchMedia=()=>({matches:false,addEventListener(){}}); w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0}}; }});
const w=dom.window, errs=[]; w.addEventListener('error',e=>errs.push(e.message)); let fails=0; const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
const emoji=/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{23E9}-\u{23FA}\u{25B6}\u{FE0F}\u{2630}]/u;
setTimeout(()=>{ const g=w.eval('game'), d=w.document;
 ok(/og:image/.test(html)&&/twitter:card/.test(html),'preview meta tags present');
 ok(d.querySelectorAll('svg symbol#i-share').length===1,'share icon present'); ok(!emoji.test(d.body.textContent.replace(/★/g,'')),'no emoji');
 // challenge before any clear
 let shared=null; w.navigator.share=async(o)=>{shared=o}; w.localStorage.clear(); g.bestTimes={}; g.lastClearedLevel=0;
 g.shareChallenge(); ok(shared===null,'no challenge link before a clear');
 g.bestTimes={4:8.4,9:12.3}; g.lastClearedLevel=4; g.shareChallenge();
 setTimeout(()=>{ ok(shared&&/level 4 in 8\.4s/.test(shared.text)&&shared.url==='https://funnel-game.vercel.app/?lvl=4&t=8.4','challenge text+link: '+(shared&&shared.url));
  g.lastClearedLevel=0; shared=null; g.shareChallenge(); setTimeout(()=>{ ok(shared&&/lvl=9&t=12.3/.test(shared.url),'falls back to highest cleared level');
   // daily share
   shared=null; g.shareDaily(); ok(shared===null,'no daily share before playing');
   const today=g.getDailyDateString(); w.localStorage.setItem('tiltSphereDailyScores',JSON.stringify({[today]:{score:4200,level:7}})); g.bumpStreak(); g.bumpStreak();
   w.localStorage.setItem('tiltSphereStreak',JSON.stringify({last:today,count:12}));
   g.startDailyChallenge(); ok(d.getElementById('dailyShareBtn').style.display!=='none','share button visible after playing');
   g.shareDaily(); setTimeout(()=>{ ok(shared&&/Daily/.test(shared.text)&&/Cleared 7 levels, 4200 points/.test(shared.text)&&/12 day streak/.test(shared.text),'daily share text: '+(shared&&shared.text.replace(/\n/g,' | ')));
    // clipboard fallback
    delete w.navigator.share; let clip=null; Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async t=>{clip=t}},configurable:true});
    g.shareChallenge(); setTimeout(()=>{ ok(clip&&/lvl=4|lvl=9/.test(clip),'falls back to clipboard');
     // incoming challenge
     w.history.pushState(null,'','/?lvl=12&t=9.5'); g.checkIncomingChallenge();
     ok(d.getElementById('askModal').style.display==='flex'&&/level 12 in 9\.5s/.test(d.getElementById('askMsg').textContent),'incoming link asks to play'); ok(w.location.search==='','link params cleaned from URL');
     w.history.pushState(null,'','/?lvl=9999&t=abc'); d.getElementById('askModal').style.display='none'; g.checkIncomingChallenge(); ok(d.getElementById('askModal').style.display!=='flex','bad link ignored');
     // play challenge
     g.gameMode='normal'; g.level=3; g.maxLevel=3; g.gameRunning=false; g.startFriendChallenge(12,9.5);
     ok(g.gameMode==='friend'&&g.level===12&&g.challenge.prevLevel===3,'challenge starts level 12, remembers level 3');
     g.gameRunning=true; g.levelIntroActive=false; g.levelCompleting=false; g.levelTicks=60*7; g.levelHitCount=0; g.scorePopups=[]; g.levelComplete();
     ok(g.scorePopups.some(p=>/beat your friend/i.test(p.text||'')),'win message shown'); ok(g.gameMode==='normal'&&g.level===3&&g.maxLevel===3&&!g.challenge,'progress restored, no level skipping');
     g.startFriendChallenge(12,9.5); setTimeout(()=>{ g.gameRunning=true; g.levelCompleting=false; g.levelTicks=60*20; g.scorePopups=[]; g.levelComplete(); ok(g.scorePopups.some(p=>/So close/.test(p.text||'')),'loss message shown');
      g.startFriendChallenge(12,9.5); setTimeout(()=>{ ok(g.gameMode==='friend','back in challenge'); g.restartGame(); ok(g.gameMode==='normal'&&!g.challenge,'game over leaves friend mode'); setTimeout(()=>{ ok(errs.length===0,'no errors '+errs.join(';')); console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(0)},600); },600);
     },600);
    },50);
   },50);
  },50);
 },50);
},700);