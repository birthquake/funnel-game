const {JSDOM}=require('jsdom'); const fs=require('fs');
let html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
html=html.replace(/const LB_URL = '[^']*';/,"const LB_URL = 'https://x.supabase.co';").replace(/const LB_KEY = '[^']*';/,"const LB_KEY = 'sb_pk';");
let calls=[];
function mk(dnt){ return new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
  if(dnt) Object.defineProperty(w.navigator,'doNotTrack',{value:'1'});
  w.fetch=async(u,o)=>{calls.push([String(u),o]); return {ok:true,json:async()=>[]}};
  w.matchMedia=()=>({matches:false,addEventListener(){}}); w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0}}; }});}
let fails=0; const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)}; const wait=ms=>new Promise(r=>setTimeout(r,ms));
const sent=()=>calls.filter(c=>c[0].includes('log_events')).flatMap(c=>JSON.parse(c[1].body).p_events);
setTimeout(async()=>{
 let dom=mk(), w=dom.window, d=w.document; await wait(300); let g=w.eval('game');
 g.flushStats(); await wait(30); let ev=sent(); ok(ev.length===1&&ev[0].n==='first_open','first launch sends first_open');
 const body=JSON.parse(calls.find(c=>c[0].includes('log_events'))[1].body); ok(body.p_aid&&body.p_aid!==w.localStorage.getItem('tiltSphereId')&&body.p_ver==='1','random id is separate from the leaderboard id');
 ok(calls[0][1].keepalive===true,'sent with keepalive so it survives closing the page');
 calls=[]; g.gameMode='normal'; g.level=7; g.gameRunning=true; g.beginPlay(); g.track('level_complete',7,'normal',12.4); g.track('game_over',7,'normal',5200); g.flushStats(); await wait(30); ev=sent();
 ok(ev.map(e=>e.n).join()==='level_start,level_complete,game_over','level events are recorded');
 ok(ev[1].l===7&&ev[1].m==='normal'&&ev[1].v===12,'level, mode and value are kept');
 ok(!/nick|Ace/i.test(JSON.stringify(calls.map(c=>c[1].body))),'nothing identifying in the payload');
 calls=[]; w.localStorage.setItem('tiltSphereNick','Ace'); g.track('level_start',3,'normal'); g.flushStats(); await wait(30); ok(!JSON.stringify(calls.map(c=>c[1].body)).includes('Ace'),'nickname is never sent');
 calls=[]; g.settings.stats=false; g.track('level_start',3,'normal'); g.flushStats(); await wait(30); ok(sent().length===0,'nothing sent when switched off in Settings'); g.settings.stats=true;
 calls=[]; for(let i=0;i<40;i++) g.track('level_start',1,'normal'); await wait(30); ok(calls.length>=2&&sent().length>=30,'batches go out automatically at 15 events');
 calls=[]; g.gameRunning=true; g.gameOverActive=false; d.dispatchEvent(new w.Event('visibilitychange')); Object.defineProperty(d,'hidden',{value:true,configurable:true}); d.dispatchEvent(new w.Event('visibilitychange')); await wait(30); ok(sent().some(e=>e.n==='background'),'leaving mid-game is recorded');
 ok(d.getElementById('statsToggle')!==null,'settings switch present');
 const dom2=mk(true); await wait(300); const g2=dom2.window.eval('game'); g2.track('level_start',1,'normal'); calls=[]; g2.flushStats(); await wait(30); ok(sent().length===0&&!g2.statsOn(),'Do Not Track turns it off');
 const dom3=mk(); await wait(300); dom3.window.localStorage.setItem('tiltSphereFirstOpen',String(Date.now()-3*864e5)); const w3=dom3.window; calls=[]; const g3=w3.eval('game'); g3._firstEver=false; g3.statsInit(); g3.flushStats(); await wait(30); const se=sent().find(e=>e.n==='session_start'); ok(se&&se.v===3,'returning player: session_start with days since first open');
 ok(fs.existsSync(require('path').join(__dirname,'..','supabase-migration-3.sql')),'migration file present');
 console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(0)},300);
