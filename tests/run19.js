// Cloud save: backup, restore, and wrong-code handling.
const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
 w.matchMedia=()=>({matches:false,addEventListener(){}}); w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0}}; }});
let fails=0; const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
setTimeout(async()=>{ const w=dom.window,g=w.eval('game'); const store={}; let reloaded=false;
 w.fetch=async(u,o)=>{ const b=JSON.parse(o.body); if(u.endsWith('save_progress')){ store[b.p_code]=b.p_data; return {json:async()=>({ok:true})}; } const d=store[b.p_code]; return {json:async()=>d?{ok:true,data:d,updated_at:new Date().toISOString()}:{ok:false,error:'not_found'}}; };
 w.confirm=()=>true; g.openCloud(); 
 w.localStorage.setItem('tiltSphereStars','{"1":3}'); w.localStorage.setItem('tiltSphereAid','keepme');
 const done=await g.cloudBackup(true); const code=g.cloudCode();
 ok(done&&/^[A-Z2-9]{10}$/.test(code),'backup creates a 10-letter code ('+code+')');
 ok(store[code]&&store[code].tiltSphereStars==='{"1":3}'&&!('tiltSphereAid' in store[code])&&!('tiltSphereCloud' in store[code]),'backup holds progress but not private extras');
 w.localStorage.setItem('tiltSphereStars','{}'); w.document.getElementById('cloudInput').value=g.cloudFmt(code).toLowerCase();
 w.setTimeout=(f)=>{reloaded=true}; await g.cloudRestore();
 ok(w.localStorage.getItem('tiltSphereStars')==='{"1":3}','restore brings progress back (accepts lowercase and the dash)');
 w.document.getElementById('cloudInput').value='ABCDE-FGHJK'; await g.cloudRestore();
 ok(w.document.getElementById('cloudMsg').textContent.includes('No backup'),'a wrong code says so and changes nothing');
 w.document.getElementById('cloudInput').value='abc'; await g.cloudRestore();
 ok(w.document.getElementById('cloudMsg').textContent.includes('10'),'a too-short code is rejected');
 console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(fails?1:0); },400);
