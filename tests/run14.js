const {JSDOM}=require('jsdom'); const fs=require('fs');
let html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
html=html.replace(/const LB_URL = '[^']*';/,"const LB_URL = 'https://x.supabase.co';").replace(/const LB_KEY = '[^']*';/,"const LB_KEY = 'sb_pk';");
let urls=[]; let boardRows=[];
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function mk(search){ return new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/'+(search||''),
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
  w.fetch=async(u,o)=>{urls.push(String(u)); if(String(u).includes('daily_scores')) return {ok:true,json:async()=>boardRows}; return {ok:true,json:async()=>({})}};
  w.matchMedia=()=>({matches:false,addEventListener(){}}); w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0}}; }});}
let fails=0; const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)}; const wait=ms=>new Promise(r=>setTimeout(r,ms));
setTimeout(async()=>{
 let dom=mk(), w=dom.window, d=w.document; await wait(300); let g=w.eval('game');
 // ---- skins
 const defs=g.getSkinDefs(); ok(defs.length===8,'8 skins'); 
 ok(!g.skinUnlocked(defs[5]),'Ember locked at start');
 w.localStorage.setItem('tiltSphereStreak',JSON.stringify({count:3,best:3,last:g.getDailyDateString()})); ok(g.skinUnlocked(defs[5])&&!g.skinUnlocked(defs[6]),'3 day streak unlocks Ember only');
 w.localStorage.setItem('tiltSphereStreak',JSON.stringify({count:1,best:14,last:'2000-01-01'})); ok(g.skinUnlocked(defs[7]),'best streak keeps skins unlocked after a break');
 g.selectSkin(7); ok(g.activeSkin===7,'can equip Cosmic'); g.showSkinPicker(); ok(d.getElementById('skinGrid').children.length===8,'picker shows 8');
 g.selectSkin(6); g.settings.trail=true; g.ballVelX=3; g.tick=3; g.skinFx=[]; g.emitSkinFx(); g.activeSkin=5; g.tick=3; g.emitSkinFx(); g.activeSkin=7; g.tick=3; g.emitSkinFx(); ok(g.skinFx.length>=2,'new skins emit effects'); g.drawSkinFx(g.ctx||d.getElementById('gameCanvas').getContext('2d')); g.updateFx&&0;
 w.localStorage.setItem('tiltSphereStreak',JSON.stringify({count:2,best:2,last:g.dateStr(new Date(Date.now()-864e5))})); let notes=[]; g.showNotification=(a,b)=>notes.push(a+b); g.bumpStreak(); await wait(1100); ok(JSON.parse(w.localStorage.getItem('tiltSphereStreak')).count===3&&notes.some(n=>/Ember/.test(n)),'day 3 shows unlock message');
 // ---- named challenge
 w.localStorage.setItem('tiltSphereNick','Ace'); g.bestTimes={4:12.3}; g.lastClearedLevel=4; let shared=null; g.shareWithCard=(t,u)=>{shared=u}; g.shareChallenge(); ok(/n=Ace/.test(shared)&&/lvl=4/.test(shared),'challenge link carries nickname');
 const d2=mk('?lvl=4&t=12.3&n=Ace%3Cb%3E'); await wait(300); const g2=d2.window.eval('game'); const txt=d2.window.document.getElementById('askModal').innerText||d2.window.document.getElementById('askModal').textContent; ok(/Aceb cleared level 4/.test(txt),'incoming challenge names the sender (cleaned)');
 g2.startFriendChallenge(4,12.3,'Aceb'); ok(g2.challenge&&g2.challenge.name==='Aceb','challenge remembers the name');
 const d3=mk('?lvl=4&t=12.3'); await wait(300); ok(/A friend cleared/.test(d3.window.document.getElementById('askModal').textContent),'no name still works');
 // ---- weekly board
 const ws=g.weekStart(); ok(/^\d{4}-\d\d-\d\d$/.test(ws)&&new Date(ws+'T12:00:00').getDay()===1,'week starts on a Monday ('+ws+')');
 boardRows=[{player_id:'a',nickname:'Zed',score:300,day:ws},{player_id:'a',nickname:'Zed',score:200,day:today()},{player_id:'b',nickname:'Bo',score:400,day:today()}];
 const wk=await g.lbFetchWeek(); ok(wk[0].nickname==='Zed'&&wk[0].score===500&&wk[0].tag==='2 days'&&wk[1].score===400,'weekly board adds each player\'s daily scores');
 urls=[]; g.showBoard(); await wait(100); g.setBoardTab('week'); await wait(100); ok(urls.some(u=>u.includes('day=gte.'+ws)),'week tab asks for the week'); ok(/2 days/.test(d.getElementById('boardList').textContent),'week rows show days played');
 // ---- rank message
 w.localStorage.setItem('tiltSphereDailyScores',JSON.stringify({[g.getDailyDateString()]:{score:250,level:3}})); const me=g.lbId();
 boardRows=[{player_id:'a',score:400},{player_id:'b',score:300},{player_id:me,score:250}]; g.gameOverActive=true; await g.lbNudge();
 const rk=d.getElementById('gameOverRank'); ok(rk.style.display==='block'&&/3rd today\. 51 points to 2nd/.test(rk.textContent),'rank message: "'+rk.textContent+'"');
 boardRows=[{player_id:me,score:250}]; await g.lbNudge(); ok(/#1/.test(rk.textContent),'first place message');
 // ---- practice
 g.gameMode='normal'; g.level=6; g.maxLevel=9; g.lives=2; g.score=500; g.gameRunning=true; g.gameOverActive=false; g.stars={}; g.bestTimes={};
 g.practiceOn=true; g.pickLevel(4); await wait(900);
 ok(g.gameMode==='practice'&&g.level===4,'practice starts on the chosen level'); g.levelIntroActive=false; g.levelIntroWaiting=false;
 g.loseLife('x'); g.loseLife('x'); g.loseLife('x'); ok(g.lives===3&&g.gameMode==='practice','hits never cost lives in practice');
 g.timeUp(); ok(g.gameMode==='practice','time up just resets in practice');
 let saved=false; const sg=g.saveGame; g.saveGame=function(){saved=true; return sg.apply(this,arguments)}; const before=JSON.stringify([g.score,g.bestScore,g.stars,g.bestTimes,g.maxLevel]);
 g.levelComplete(); await wait(2200);
 ok(g.gameMode==='normal'&&g.level===6&&g.lives===2&&g.score===500,'practice restores level, lives and score'); ok(JSON.stringify([g.score,g.bestScore,g.stars,g.bestTimes,g.maxLevel])===before,'no stars, times or score recorded'); ok(d.getElementById('levelModal').style.display==='flex','returns to the level map');
 g.practiceOn=false; g.pickLevel(3); await wait(900); ok(g.gameMode==='normal'&&g.level===3,'normal pick still works');
 g.practiceOn=true; ok(/Practice mode/.test(g.practiceToggleHtml()),'practice switch markup');
 // ---- tips
 g.gameMode='normal'; g.level=21; g.setupLevel(); g.levelIntroActive=false; g.gameRunning=true; g.failCounts={}; notes=[]; const feats=g.getLevelFeatures(); 
 g.lives=3; g.loseLife('x'); g.loseLife('x'); await wait(2100); ok(notes.some(n=>/Tip/.test(n))||!feats.some(f=>['laser','spinner','mine','orbit','moving','drift','maze','bumper','bouncy','chaos'].includes(f)),'tip shown on 2nd fail ('+feats.join(',')+')');
 // ---- music tempo
 g.audioCtx={}; g.gameMode='rush'; g._musicTimer=setInterval(()=>{},99999); g.settings.sound=false; g._musicTick(); ok(g._musicFast===true,'rush speeds up the music');
 console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(0)},300);
