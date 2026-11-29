const {JSDOM}=require('jsdom'); const fs=require('fs');
let html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
html=html.replace(/const LB_URL = '[^']*';/,"const LB_URL = 'https://x.supabase.co';").replace(/const LB_KEY = '[^']*';/,"const LB_KEY = 'sb_pk';");
let calls=[]; let rows=[];
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
  w.fetch=async(u,o)=>{calls.push([String(u),o]); return String(u).includes('daily_scores')?{ok:true,json:async()=>rows}:{ok:true,json:async()=>({})}};
  w.matchMedia=()=>({matches:false,addEventListener(){}}); w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0}}; }});
let fails=0; const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)}; const wait=ms=>new Promise(r=>setTimeout(r,ms));
setTimeout(async()=>{ const w=dom.window,d=w.document,g=w.eval('game');
 ['f.u.c.k','Sh1t','b!tch','N1gg4','xXpornXx','h1tl3r'].forEach(n=>ok(g.lbBad(n),'blocks "'+n+'"'));
 ['Ace','Sam_99','Peacock','Scunthorpe','Dickens','Hancock','Analyst','Mia'].forEach(n=>ok(!g.lbBad(n),'allows "'+n+'"'));
 g.showBoard(); await wait(50); d.getElementById('nickInput').value='sh1t'; g.saveNick(); ok(!w.localStorage.getItem('tiltSphereNick'),'a blocked nickname is not saved');
 d.getElementById('nickInput').value='Ace'; g.saveNick(); ok(w.localStorage.getItem('tiltSphereNick')==='Ace','a fine nickname is saved');
 rows=[{player_id:'other1',nickname:'Zed',score:900,level:5},{player_id:g.lbId(),nickname:'Ace',score:500,level:3}]; g.setBoardTab('day'); await wait(80);
 const btns=d.querySelectorAll('#boardList button'); ok(btns.length===1,'report flag only on other players ('+btns.length+')');
 g.reportPlayer('other1'); await wait(30); const yes=d.querySelector('#askModal button'); ok(/Report nickname/.test(d.getElementById('askModal').textContent),'asks before reporting');
 // press the confirm button
 const all=[...d.querySelectorAll('#askModal button')]; const conf=all.find(b=>/Report/.test(b.textContent)); conf.click(); await wait(120);
 ok(calls.some(c=>c[0].includes('report_player')&&JSON.parse(c[1].body).p_target==='other1'),'report is sent');
 ok(g.lbReported().includes('other1'),'reported player is remembered'); await wait(80); ok(!/Zed/.test(d.getElementById('boardList').textContent),'reported nickname is hidden at once');
 ok(/Privacy and data/.test(html)&&fs.existsSync(require('path').join(__dirname,'..','privacy.html')),'privacy page linked and present');
 console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(0)},300);
