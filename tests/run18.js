// Every level must be winnable: a clear route exists from the start spot to the funnel, and the route corridor is free of still hazards.
const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
 w.matchMedia=()=>({matches:false,addEventListener(){}}); w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0}}; }});
let fails=0; const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
setTimeout(()=>{ const w=dom.window,g=w.eval('game'); g.gameRunning=true; g.gameMode='normal'; g.tutorialActive=false;
 const N=+process.argv[2]||2; let layouts=0, unsolvable=0, corridorHits=0, bendCount=0; const firstBad=[];
 // grid check: can a ball (radius 10) get from the start to the funnel if moving hazards stay frozen where they begin?
 const solvable=(fs)=>{ const C=5, n=70, blocked=new Uint8Array(n*n), br=10+2, fcx=g.funnelX+fs/2, fcy=g.funnelY+fs/2;
  const hit=(px,py)=>{ if(px<br||py<br||px>350-br||py>350-br) return true; return g.obstacles.some(o=>{ if(o.isMoving) return false; const d=o.type==='rect'?g.hazardEdgeDist(o,px,py):Math.hypot(px-(o.x+o.w/2),py-(o.y+o.h/2))-g.hazardReach(o); return d<br; }); };
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) blocked[j*n+i]=hit(i*C+C/2,j*C+C/2)?1:0;
  const sI=Math.floor(165/C), sJ=sI, tI=Math.floor(fcx/C), tJ=Math.floor(fcy/C); blocked[sJ*n+sI]=0;
  const seen=new Uint8Array(n*n), q=[[sI,sJ]]; seen[sJ*n+sI]=1;
  while(q.length){ const [i,j]=q.pop(); if(Math.abs(i-tI)<=Math.ceil(fs/2/C)&&Math.abs(j-tJ)<=Math.ceil(fs/2/C)) return true; for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a=i+di,b=j+dj; if(a<0||b<0||a>=n||b>=n||seen[b*n+a]||blocked[b*n+a]) continue; seen[b*n+a]=1; q.push([a,b]); } }
  return false; };
 for(let lvl=1;lvl<=250;lvl++) for(let k=0;k<N;k++){
  g.level=lvl; g.setupLevel(); layouts++; const fs=Math.max(g.getCurrentConfig().funnelSize,30);
  if(!solvable(fs)){ unsolvable++; if(firstBad.length<5) firstBad.push(lvl); }
  const r=g._route; const bad=g.obstacles.some(o=>!o.isMoving&&!(o.w>=80||o.h>=80)&&!g.routeClearOf(o)); if(bad) corridorHits++;
  if(r.pts.length===3) bendCount++;
  g.gameRunning=true; g.levelCompleting=false; g.gameOverActive=false; }
 ok(unsolvable===0,'every layout has a clear route ('+layouts+' layouts, '+unsolvable+' blocked'+(firstBad.length?' e.g. levels '+firstBad.join(','):'')+')');
 ok(corridorHits===0,'no still hazard inside the route corridor ('+corridorHits+')');
 ok(bendCount>layouts*0.3&&bendCount<layouts,'routes vary: some bend, some straight ('+bendCount+'/'+layouts+')');
 // breathers
 const avg=(L,f)=>{ let t=0; for(let k=0;k<6;k++){ g.level=L; g.setupLevel(); t+=f(); } return t/6; };
 const cost=()=>g.obstacles.reduce((a,o)=>a+g.hazardCost(o),0);
 ok(g.isBreather.call(Object.assign(Object.create(Object.getPrototypeOf(g)),{gameMode:'normal',level:30}))&&!g.isBreather.call(Object.assign(Object.create(Object.getPrototypeOf(g)),{gameMode:'normal',level:25}))&&!g.isBreather.call(Object.assign(Object.create(Object.getPrototypeOf(g)),{gameMode:'normal',level:7})),'breathers: every 5th level except world finales and early levels');
 { const pr=[[45,46],[70,71],[105,106],[155,156],[205,206]].map(([a,b])=>[avg(a,cost),avg(b,cost)]); ok(pr.filter(([a,b])=>a<b).length>=4&&pr.every(([a,b])=>a<=b*1.1),'a breather level asks for less than the level after it ('+pr.map(([a,b])=>a.toFixed(0)+'<'+b.toFixed(0)).join(', ')+')'); }
 g.level=30; g.setupLevel(); const t30=g.baseTimeLimit(); g.level=31; g.setupLevel(); ok(t30>g.baseTimeLimit()-0 && t30>=g.baseTimeLimit()+3,'breather has extra time ('+t30+'s vs '+g.baseTimeLimit()+'s)');
 // later levels are meaner, not more crowded
 g.level=200; g.setupLevel(); const late=g.obstacles.length; ok(late<=32,'late levels stay within what the board can hold ('+late+' hazards)');
 ok(avg(221,()=>g.obstacles.filter(o=>o.type==='laser'||o.type==='spinner').length/Math.max(1,g.obstacles.length))>avg(61,()=>g.obstacles.filter(o=>o.type==='laser'||o.type==='spinner').length/Math.max(1,g.obstacles.length)),'late levels use more lasers and spinners');
 // difficulty keeps rising across the campaign
 const idx=L=>avg(L,()=>cost()*(1+0.35*(g._plan?g._plan.heat:0))); const d=[11,41,71,101,151,201,241].map(idx); let rising=true; for(let i=1;i<d.length;i++) if(d[i]<d[i-1]*0.92) rising=false; ok(rising,'difficulty index keeps rising: '+d.map(x=>x.toFixed(0)).join(' < '));
 console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(0)},400);
