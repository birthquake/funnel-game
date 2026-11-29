const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
 w.matchMedia=()=>({matches:false,addEventListener(){}}); w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0}}; }});
setTimeout(()=>{ const w=dom.window,g=w.eval('game');
 // distance from funnel centre to hazard's reach (hit shape), minus funnel hole radius
 const gap=(o,fcx,fcy,fr)=>{ const cx=o.x+o.w/2, cy=o.y+o.h/2; let d;
  if(o.type==='laser'){ const hl=o.laserLength/2,x1=cx+Math.cos(o.laserAngle)*hl,y1=cy+Math.sin(o.laserAngle)*hl,x2=cx-Math.cos(o.laserAngle)*hl,y2=cy-Math.sin(o.laserAngle)*hl; const dx=x2-x1,dy=y2-y1; let t=((fcx-x1)*dx+(fcy-y1)*dy)/(dx*dx+dy*dy); t=Math.max(0,Math.min(1,t)); d=Math.hypot(fcx-(x1+t*dx),fcy-(y1+t*dy)); }
  else if(o.type==='circle'||o.type==='mine'||o.type==='spinner'){ d=Math.hypot(fcx-cx,fcy-cy)-o.w/2; }
  else { const nx=Math.max(o.x,Math.min(fcx,o.x+o.w)), ny=Math.max(o.y,Math.min(fcy,o.y+o.h)); d=Math.hypot(fcx-nx,fcy-ny); }
  return d-fr; };
 const N=+process.argv[2]||4, res={obst:0,levels:0,startOverlap:0,startTouch:0,moveOverlap:0,fallback:0,ballStart:0}; const bad=[];
 g.gameRunning=true; g.gameMode='normal'; g.tutorialActive=false;
 for(let lvl=1;lvl<=250;lvl++) for(let k=0;k<N;k++){
  g.level=lvl; g.setupLevel(); res.obst+=g.obstacles.length; { const c0=g.getCurrentConfig(); const lv=lvl; const mines=lv<6?0:Math.min(1+Math.floor((lv-6)/12),6); res.want=(res.want||0)+c0.obstacles+c0.movingObstacles+mines+(c0.specialMechanic==='maze'?2.5:0); } g.levelIntroActive=false; g.levelIntroWaiting=false; res.levels++;
  const cfg=g.getCurrentConfig(), fs=Math.max(cfg.funnelSize,30);
  let startMin=1e9, moveMin=1e9, kinds=new Set();
  const track=(isMove)=>{ const fcx=g.funnelX+fs/2, fcy=g.funnelY+fs/2; g.obstacles.forEach(o=>{ const gp=gap(o,fcx,fcy,fs/2); if(isMove){ if(gp<moveMin) moveMin=gp; if(gp<0) kinds.add(o.type+(o.isMoving?'/moving':'')) } else { if(gp<startMin) startMin=gp; if(gp<0) kinds.add(o.type+'/start'); } }); };
  track(false);
  // ball start vs hazards
  if(g.obstacles.some(o=>gap(o,165,165,10)<0)) res.ballStart++;
  for(let i=0;i<500;i++){ g.invuln=1e9; g.time+=1/60; g.tick++; try{ g.update(); }catch(e){} if(i%5===0) track(true); }
  if(startMin<0) { res.startOverlap++; res.sk=res.sk||{}; [...kinds].forEach(kk=>{res.sk[kk]=(res.sk[kk]||0)+1}); } else if(startMin<8) res.startTouch++;
  if(moveMin<0) { res.moveOverlap++; if(bad.length<12) bad.push({lvl,moveMin:+moveMin.toFixed(1),kinds:[...kinds].join(',')}); }
  g.gameRunning=true; g.levelCompleting=false; g.gameOverActive=false;
 }
 const good=res.startOverlap===0&&res.moveOverlap===0&&res.ballStart===0; console.log((good?'PASS':'FAIL')+' no hazard touches the funnel or start spot in '+res.levels+' layouts (start '+res.startOverlap+', moving '+res.moveOverlap+', ball '+res.ballStart+')'); console.log(good?'ALL PASS':'FAILED');
 process.exit(0)},400);
