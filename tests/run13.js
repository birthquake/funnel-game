const {JSDOM}=require('jsdom'); const fs=require('fs');
let html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const off=html.replace(/const LB_URL = '[^']*';/,"const LB_URL = '';").replace(/const LB_KEY = '[^']*';/,"const LB_KEY = '';"); html=html.replace(/const LB_URL = '[^']*';/,"const LB_URL = 'https://x.supabase.co';").replace(/const LB_KEY = '[^']*';/,"const LB_KEY = 'pk';");
let calls=[];
function mk(h,en){ return new JSDOM(h,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
  w.fetch=async(u,o)=>{calls.push([u,o]); if(String(u).includes('daily_scores')) return {ok:true,json:async()=>[{player_id:'a',nickname:'<b>Zed</b>',score:900,level:5},{player_id:w.localStorage.getItem('tiltSphereId'),nickname:'Me',score:500,level:3}]}; return {ok:true,json:async()=>({})}};
  w.matchMedia=()=>({matches:false,addEventListener(){}}); w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0}}; }});}
let fails=0; const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)}; const wait=ms=>new Promise(r=>setTimeout(r,ms));
setTimeout(async()=>{
 // disabled build
 const d0=mk(off); await wait(400); const g0=d0.window.eval('game'); ok(!g0.lbEnabled(),'hidden when not configured'); g0.gameMode='daily'; g0.triggerGameOver('x'); ok(d0.window.document.getElementById('gameOverBoard').style.display==='none','no button when not configured'); 
 const dom=mk(html); await wait(400); const w=dom.window,d=w.document,g=w.eval('game');
 ok(g.lbEnabled(),'enabled when configured');
 g.gameMode='daily'; g.dailyDate=g.getDailyDateString(); g.score=700; g.level=4; g.saveDailyScore(); await wait(50);
 ok(calls.length===0,'no submit before a nickname exists');
 g.showBoard(); await wait(50); ok(d.getElementById('boardNick').style.display==='block','asks for a nickname first');
 d.getElementById('nickInput').value='Ace<>'; g.saveNick(); await wait(100);
 ok(w.localStorage.getItem('tiltSphereNick')==='Ace','nickname cleaned and saved');
 const sub=calls.find(c=>String(c[0]).includes('submit_daily')); ok(!!sub,'score submitted after joining'); const body=JSON.parse(sub[1].body); ok(body.p_score===700&&body.p_nick==='Ace'&&body.p_level===4&&body.p_day===g.getDailyDateString(),'submit payload right');
 await wait(100); const html2=d.getElementById('boardList').innerHTML; ok(!html2.includes('<b>Zed')&&html2.includes('&lt;b&gt;Zed'),'nicknames escaped'); ok(html2.includes('900')&&html2.includes('rgba(99,179,237,.18)'),'rows shown and own row highlighted');
 g.triggerGameOver('x'); ok(d.getElementById('gameOverBoard').style.display==='inline-flex','Leaderboard button on daily game over');
 g.gameMode='normal'; g.triggerGameOver('x'); ok(d.getElementById('gameOverBoard').style.display==='none','not on other modes');
 w.fetch=async()=>{throw new Error('offline')}; g.showBoard(); await wait(80); ok(/Could not load/.test(d.getElementById('boardList').textContent),'friendly message when offline');
 console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(0)},300);
