const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
let made=[],stopped=0,shared=null;
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):(typeof k==='string'?()=>{}:undefined),set:()=>true});
  w.HTMLCanvasElement.prototype.captureStream=()=>({getTracks:()=>[{stop(){}}]});
  w.MediaRecorder=class{constructor(s,o){this.state='inactive';this.mimeType='video/mp4';made.push(this)} static isTypeSupported(t){return t==='video/mp4'} start(){this.state='recording';setTimeout(()=>this.ondataavailable&&this.ondataavailable({data:new w.Blob([new Uint8Array(5000)])}),5)} stop(){this.state='inactive';stopped++;setTimeout(()=>this.onstop&&this.onstop(),5)}};
  w.matchMedia=()=>({matches:false,addEventListener(){}}); w.AudioContext=function(){return {createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},destination:{},currentTime:0}}; }});
const w=dom.window,d=w.document; let fails=0; const ok=(c,m)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m)};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
setTimeout(async()=>{ const g=w.eval('game');
 ok(g.clipSupported(),'clips supported with fake recorder'); ok(g.clipMime()==='video/mp4','picks mp4 first when available');
 g.startGame(); g.gameMode='normal'; g.level=3; g.setupLevel(); g.gameRunning=true; g.levelIntroActive=false; g.gamePaused=false;
 g.clipTick(); ok(g._recs.length===1,'recorder starts when live');
 g._recs[0].t-=9000; g.clipTick(); ok(g._recs.length===2,'second recorder staggered after 8s');
 g._recs[0].t-=8000; g.clipTick(); ok(g._recs.length===1 && stopped>=1,'recorder older than 16s is dropped');
 g.levelIntroActive=true; g.clipTick(); ok(g._recs.length===0,'recordings discarded during the intro');
 g.levelIntroActive=false; g.settings.clips=false; g.clipTick(); ok(g._recs.length===0,'nothing recorded when setting is off');
 g.settings.clips=true; g.clipTick(); g._recs[0].t-=6000; g.clipTick(); g._recs[g._recs.length-1].t-=0;
 g.triggerGameOver('x'); ok(d.getElementById('gameOverClip').style.display==='none','clip button hidden until the file is ready');
 await wait(900); ok(!!g._clip && g._clip.blob.size>=2000,'clip made after game over ('+(g._clip&&g._clip.blob.size)+' bytes)');
 ok(d.getElementById('gameOverClip').style.display==='inline-flex','Share clip button appears');
 w.navigator.canShare=()=>true; w.navigator.share=async o=>{shared=o}; await g.shareClip();
 ok(shared&&shared.files[0].name==='tiltsphere-clip.mp4'&&shared.url,'shares an mp4 file with the link');
 g.restartGame(); ok(g._clip===null,'clip cleared on restart');
 // too short -> no clip
 g.gameRunning=true; g.gameOverActive=false; g._clip=null; g.clipTick(); g.clipFinish(); await wait(900); ok(g._clip===null,'clip under 2.5s is not offered');
 // fallback download
 g._clip={blob:new w.Blob([new Uint8Array(3000)],{type:'video/webm'}),secs:5}; w.navigator.canShare=undefined; let dl=null; w.URL.createObjectURL=()=>'blob:x'; w.URL.revokeObjectURL=()=>{}; const oc=w.HTMLAnchorElement.prototype.click; w.HTMLAnchorElement.prototype.click=function(){dl=this.download}; await g.shareClip(); ok(dl==='tiltsphere-clip.webm','falls back to saving the file');
 ok(/Record highlight clips/.test(html),'settings switch present');
 console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(0)},500);
