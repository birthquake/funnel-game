const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
  w.matchMedia=()=>({matches:false,addEventListener(){}}); w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0}}; }});
const w=dom.window, errs=[]; w.addEventListener('error',e=>errs.push(e.message)); let fails=0; const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
setTimeout(()=>{ const g=w.eval('game'), d=w.document;
 ok(d.getElementById('titleScreen').style.display==='flex','title screen shows on load');
 ok(d.getElementById('playButton').textContent==='PLAY','fresh player sees PLAY');
 for(const t of [0,0.5,1,2,2.9,3.2,3.5,3.9,4.1]) g.drawTitleScene(t); ok(true,'title animation draws at every phase');
 g.showTitle(); g._titleOn=false;
 g.level=7; g.maxLevel=12; g.showTitle(); ok(d.getElementById('playButton').textContent==='CONTINUE · LEVEL 7','returning player sees CONTINUE · LEVEL 7'); ok(/Level 12 reached/.test(d.getElementById('titleStats').textContent),'title stats show progress');
 g.onPlay(); setTimeout(()=>{ ok(d.getElementById('titleScreen').style.display==='none'&&g.gameRunning,'PLAY hides title and starts game');
  g.levelIntroActive=false; g.gameMode='normal'; g.levelHitCount=0; g.timeLeft=g.timeLimit; g.levelCompleting=false; g.levelComplete();
  ok(g.scorePopups.some(p=>p.kind==='stars'&&p.count===3),'3-star popup created');
  try{ for(let i=0;i<80;i++){g.update();g.draw();} ok(true,'star popup animates and draws'); }catch(e){ok(false,e.message)}
  g.resetProgress(); d.getElementById('askYes').click(); ok(d.getElementById('titleScreen').style.display==='flex'&&!g.gameRunning,'reset returns to title');
  console.log('errors:',errs.length?errs:'none'); console.log(fails?'FAILED':'ALL PASS'); process.exit(fails?1:0); },200);
},300);
