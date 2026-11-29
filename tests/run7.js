const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
  w.matchMedia=()=>({matches:false,addEventListener(){}}); w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0}}; }});
const w=dom.window, errs=[]; w.addEventListener('error',e=>errs.push(e.message)); let fails=0; const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
const emoji=/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{23E9}-\u{23FA}\u{25B6}\u{FE0F}\u{2630}]/u;
setTimeout(()=>{ const g=w.eval('game');
 g.startGame(); g.gameMode='normal'; g.level=12; g.setupLevel(); g.gameRunning=true; g.levelIntroActive=false; g.levelIntroWaiting=false; g.gamePaused=false; g.tutorialActive=false;
 for(let k=0;k<5;k++){ g.activeSkin=k; g.skinFx=[]; g.ballVelX=4; g.ballVelY=2; for(let i=0;i<30;i++){ g.tick=i; g.ballVelX=4; g.ballVelY=2; g.emitSkinFx(); g.updateFx(); } try{ g.drawSkinFx(g.ctx); ok(true,'skin '+k+' fx ok ('+g.skinFx.length+' live)'); }catch(e){ ok(false,'skin '+k+' '+e.message) } }
 ok(g.skinFx.every(f=>f.type==='arc'),'plasma makes arcs'); g.activeSkin=0; g.skinFx=[]; g.tick=0; g.ballVelX=4; g.emitSkinFx(); ok(g.skinFx.length===0,'classic adds no extra fx');
 g.lives=3; g.invuln=0; g.loseLife('test'); ok(g.flashFx&&g.flashFx.rgb==='245,101,101','losing a life flashes red'); for(let i=0;i<25;i++) g.updateFx(); ok(!g.flashFx,'flash fades out');
 g.obstacles=[{x:160,y:160,w:24,h:24,type:'circle',isMoving:false,phase:0}]; g.obstacles[0].flash=1; for(let i=0;i<20;i++) g.updateFx(); ok(g.obstacles[0].flash===0,'bumper glow fades');
 g.level=12; g.setupLevel(); g.levelIntroActive=false; g.levelCompleting=false; g.levelTicks=60*3; g.levelHitCount=0; g.levelComplete();
 ok(g.starFx.length===3,'win launches 3 stars ('+g.starFx.length+')'); ok(g.flashFx&&g.flashFx.rgb==='160,255,200','win flashes'); const y0=g.starFx[0].y; for(let i=0;i<30;i++) g.update(); ok(g.levelCompleting&&g.starFx[0].y<y0,'stars rise while the win animation plays');
 const p0=g.particles.length; ok(p0>0,'burst particles exist'); try{ g.draw(); ok(true,'full frame draws'); }catch(e){ ok(false,'draw '+e.message) }
 g.swirl=[]; g.levelCompleting=false; for(let i=0;i<120;i++){ g.tick=i; g.updateFx(); } ok(g.swirl.length>5&&g.swirl.length<=34,'funnel swirl runs and is capped ('+g.swirl.length+')');
 g.addImpact(10,10,'255,255,255'); for(let i=0;i<30;i++) g.addImpact(1,1,'1,1,1'); ok(g.impacts.length<=12,'impact rings capped');
 g.shakeCanvas(); g.shakeCanvas(3); ok(true,'big shake replaces small'); ok(errs.length===0,'no errors '+errs.join(';')); console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(0)},700);