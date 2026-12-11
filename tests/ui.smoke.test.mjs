// Headless controller and camera-math smoke test, not a real browser/WebGL test.
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
async function smoke(html,app,engineSource,sceneSource,sessionSource){
 let checks=0;
 const check=(v,label)=>{if(!v)throw Error(label);checks++;};
 const engine=new Function(engineSource.replace(/export\s*\{([^}]+)\};/,"return {$1};"))();
 const session=new Function('initial','play',sessionSource.replace(/^import .*;$/m,'').replace(/export\s*\{([^}]+)\};/,'return {$1};'))(engine.initial,engine.play);
 class Element{
  constructor(tag='DIV'){this.tagName=tag.toUpperCase();this.children=[];this.attrs={};this.style={};this.listeners={};this.className='';this.hidden=false;this.disabled=false;this.open=false;this.value='';this.textContent='';this.classList={toggle:(s,flag)=>{const n=new Set(this.className.split(/\s+/).filter(Boolean));if(flag)n.add(s);else n.delete(s);this.className=[...n].join(' ');}};}
  append(...x){this.children.push(...x);}
  replaceChildren(...x){this.children=x;}
  setAttribute(k,v){this.attrs[k]=String(v);}
  addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);}
  emit(k,data={}){let prevented=false;const e={target:this,preventDefault(){prevented=true;},...data};for(const fn of this.listeners[k]||[])fn(e);return prevented;}
  click(){if(!this.disabled)this.onclick?.();}
  showModal(){if(this.open)throw Error('already open');this.open=true;}
  close(){this.open=false;this.emit('close');}
  focus(){this.focused=true;}
  querySelector(){return this.children[0]??(this.children[0]=new Element('span'));}
 }
 async function harness(fail=false,late=false,useWorker=false){
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);const elements=Object.fromEntries(ids.map(id=>[id,new Element()]));
  elements.mode.value='ai';elements.level.value='2';elements.view.disabled=true;
  const doc=new Element('document');doc.getElementById=id=>{if(!elements[id])throw Error('unknown ID '+id);return elements[id];};doc.createElement=tag=>new Element(tag);doc.documentElement=new Element('html');doc.documentElement.requestFullscreen=async()=>{doc.fullscreenElement=doc.documentElement;doc.emit('fullscreenchange');};doc.exitFullscreen=async()=>{doc.fullscreenElement=null;doc.emit('fullscreenchange');};
  const timers=[],calls={sync:0,top:0,reset:0,resize:0},dummy={sync(){calls.sync++;},topView(){calls.top++;},resetCamera(){calls.reset++;},resize(){calls.resize++;}};
  let finish;const loader=()=>late?new Promise(resolve=>finish=resolve):fail?Promise.reject(Error('simulated offline')):Promise.resolve({createScene:()=>dummy});
  const body=app.replace(/^import .*;\s*$/gm,"").replace('import.meta.url','"https://example.test/src/app.mjs"').replace("import('./scene.mjs')","loadScene()")+"\nreturn {state,pick,buttons,fixture(s){states=[s];moves=[];selected=null;reviewed=false;render();}};";
  const deps={...engine,...session},args=Object.keys(deps),storage=new Map();let time=0;const intervals=[],workers=[];class FakeWorker{constructor(){workers.push(this);}postMessage(data){this.data=data;}terminate(){this.terminated=true;}reply(move,token=this.data.token){this.onmessage({data:{token,move}});}}const h=new Function(...args,'document','getComputedStyle','setTimeout','loadScene','console','setInterval','clearTimeout','performance','localStorage','Worker','URL',body)(...args.map(k=>deps[k]),doc,()=>({fontFamily:"sans-serif"}),fn=>timers.push(fn),loader,{warn(){},error(){}},fn=>intervals.push(fn),()=>{}, {now:()=>time},{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)??null},useWorker?FakeWorker:undefined,class URL{});
  const flush=async()=>{for(let i=0;i<5;i++)await Promise.resolve();};await flush();
  const e=elements, b=i=>h.buttons[i].b, start=(mode='local',level='2')=>{e.mode.value=mode;e.mode.onchange();e.level.value=level;e.new.click();},move=(f,t)=>{b(f).click();b(t).click();},drain=()=>{while(timers.length)timers.shift()();};
  return {e,b,h,start,move,drain,doc,calls,storage,workers,one:()=>timers.shift()?.(),tick(ms){time+=ms;intervals.forEach(fn=>fn());},finish:async()=>{finish({createScene:()=>dummy});await flush();}};
 }
 let x=await harness(true),{e,b,h,start,move,drain}=x;
 check(e.menu.open,'initial menu');check(e.resume.hidden,'no initial resume');check(e.menu.emit('cancel'),'initial menu cannot dismiss');check(!e.board2d.hidden&&e.scene.hidden&&e.view.disabled,'offline 2D fallback');check(h.buttons.length===63,'63 buttons');check(e.redRoster.children.length===8&&e.blueRoster.children.length===8,'both rosters');
 start();check(!e.menu.open&&e.level.disabled,'local start');check(e.redName.textContent==='Người chơi 1','local identity');
 b(42).click();check(b(35).className.includes('target'),'valid square highlight');check(b(42).attrs['aria-pressed']==='true','selection aria');b(50).click();check(h.state().ply===0,'selecting another own piece does not move');b(42).click();b(41).click();check(h.state().ply===0,'illegal destination does not move');
 move(42,35);check(h.state().ply===1&&h.state().turn===-1,'local legal move');check(e.historyCount.textContent===1,'history');check(b(35).className.includes('last'),'last move marker');check(e.blueHud.className.includes('active'),'active blue HUD');
 const before=h.state();e.menuBtn.click();check(e.menu.open&&!e.resume.hidden,'reopen menu');e.mode.value='ai';e.resume.click();check(h.state()===before&&e.modeLabel.textContent==='Hai người','resume preserves session/mode');e.undo.click();check(h.state().ply===0&&e.historyCount.textContent===0,'local undo');
 b(0).emit('keydown',{key:'ArrowRight'});check(b(1).focused,'keyboard navigation');b(7).emit('keydown',{key:'ArrowLeft'});check(b(7).focused,'keyboard row boundary');
 e.menuBtn.click();start('ai','3');check(e.blueName.textContent==='Máy · Khó','AI level');move(42,35);check(h.state().turn===-1,'AI pending');e.menuBtn.click();drain();check(h.state().ply===1,'menu cancels pending AI');e.resume.click();drain();check(h.state().ply===2&&h.state().turn===1,'resume schedules AI');e.undo.click();check(h.state().ply===0,'AI paired undo');
 move(42,35);e.undo.click();drain();check(h.state().ply===0,'undo cancels stale AI timer');move(42,35);e.menuBtn.click();start('local');drain();check(h.state().ply===0,'new game cancels stale timer');
 const fixture=Array(63).fill(0);fixture[10]=2;fixture[0]=-3;h.fixture(engine.position(fixture));move(10,3);check(h.state().winner===1&&!e.result.hidden,'victory shown');check(e.resultTitle.textContent.includes('Đỏ'),'winner title');e.review.click();check(e.result.hidden,'review hides overlay');e.undo.click();check(h.state().winner===null&&e.result.hidden,'undo terminal');
 const capture=Array(63).fill(0);capture[42]=3;capture[43]=-2;h.fixture(engine.position(capture));move(42,43);check(e.blueCount.textContent===0&&e.redCaptured.textContent.includes(engine.symbols[2]),'capture HUD');
 x=await harness();check(!x.e.scene.hidden&&x.e.board2d.hidden&&!x.e.view.disabled,'3D load default');x.e.scene.querySelector('canvas').emit('webglcontextlost');check(x.e.scene.hidden&&!x.e.board2d.hidden&&x.e.view.disabled,'context loss switches to 2D');x.e.scene.querySelector('canvas').emit('webglcontextrestored');check(!x.e.view.disabled&&!x.e.board2d.hidden,'context restored stays 2D');x.e.view.click();x.e.topView.click();x.e.camera.click();check(x.calls.top===1&&x.calls.reset===1,'camera controls');x.e.view.click();check(!x.e.board2d.hidden&&x.e.scene.hidden&&x.e.camera.disabled,'2D switch');x.e.view.click();check(!x.e.scene.hidden&&!x.e.camera.disabled,'3D switch');await x.e.fullscreen.onclick();check(x.e.fullscreen.attrs['aria-pressed']==='true','fullscreen status');await x.e.fullscreen.onclick();check(x.e.fullscreen.attrs['aria-pressed']==='false','fullscreen exit');
 x=await harness(false,true);x.start();await x.finish();check(!x.e.board2d.hidden&&!x.e.view.disabled,'late 3D load preserves ongoing 2D match');
 x=await harness(true);x.e.clockMode.value='180';x.start();x.tick(1000);check(x.e.redClock.textContent==='02:59','clock charges red');x.move(42,35);x.tick(2000);check(x.e.blueClock.textContent==='02:58','clock charges blue');x.e.menuBtn.click();x.tick(5000);check(x.e.blueClock.textContent==='02:58','menu pauses clock');x.e.resume.click();x.e.save.click();x.move(20,27);check(x.h.state().ply===2,'second local move');x.e.menuBtn.click();x.e.load.click();check(x.h.state().ply===1&&x.e.blueClock.textContent==='02:58','load restores move and clock');x.e.undo.click();check(x.h.state().ply===0&&x.e.redClock.textContent==='03:00','undo restores clock snapshot');x.e.surrender.click();check(x.e.surrenderDialog.open,'surrender confirmation');x.tick(20000);x.e.cancelSurrender.click();check(x.h.state().winner===null&&x.e.redClock.textContent==='03:00','cancel surrender pauses clock');x.e.surrender.click();x.e.confirmSurrender.click();check(x.h.state().winner===-1&&x.h.state().reason==='surrender','confirmed surrender');x.e.menuBtn.click();x.e.clockMode.value='180';x.start();x.tick(180000);check(x.h.state().reason==='timeout'&&x.h.state().winner===-1,'timeout wins');x.e.save.click();x.e.menuBtn.click();x.e.load.click();check(x.h.state().reason==='timeout','terminal save restores');x.e.menuBtn.click();x.storage.set(session.SAVE_KEY,'bad');x.e.load.click();check(x.e.menu.open&&x.h.state().reason==='timeout','invalid save does not replace game');
 x=await harness(true,false,true);x.start('ai','3');x.move(42,35);x.one();let w=x.workers.at(-1);check(w?.data?.level===3&&w.data.state.ply===1,'worker receives snapshot and level');x.e.menuBtn.click();check(w.terminated,'menu terminates worker');w.reply({from:20,to:27});check(x.h.state().ply===1,'stale worker reply ignored');x.e.resume.click();x.drain();
 check(x.h.state().ply===2&&x.h.state().turn===1,'watchdog fallback legal move');
 x.e.menuBtn.click();x.start('ai','3');x.move(42,35);x.one();w=x.workers.at(-1);w.reply({from:20,to:27});check(x.h.state().ply===2&&w.terminated,'worker result committed and terminated');x.drain();check(x.h.state().ply===2,'old watchdog ignored');
 x.e.menuBtn.click();x.start('ai');x.move(42,35);x.one();w=x.workers.at(-1);w.reply({from:99,to:100});check(x.h.state().ply===2,'illegal worker result replaced by legal fallback');x.drain();
 x.e.menuBtn.click();x.start('ai');x.move(42,35);x.one();w=x.workers.at(-1);w.onerror();check(x.h.state().ply===2,'worker error fallback');x.drain();
 // Check exact camera-fit function against board bounds in several orientations/aspects.
 class Vec{constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z});}dot(v){return this.x*v.x+this.y*v.y+this.z*v.z;}normalize(){const d=Math.hypot(this.x,this.y,this.z);this.x/=d;this.y/=d;this.z/=d;return this;}crossVectors(a,b){this.x=a.y*b.z-a.z*b.y;this.y=a.z*b.x-a.x*b.z;this.z=a.x*b.y-a.y*b.x;return this;}}
 const fitSrc=sceneSource.match(/function fitDistance\(dir,aspect=camera\.aspect\)\{[^\n]+/)[0];
 const upAxis=new Vec(0,1,0),camera={fov:43,aspect:1},fit=new Function('T','camera','upAxis',fitSrc+'\nreturn fitDistance;')({Vector3:Vec},camera,upAxis);
 for(const aspect of [.5,.75,1,1.6,2.4])for(const dir of [new Vec(3.5,12,11).normalize(),new Vec(0,1,.035).normalize(),new Vec(11,8,4).normalize()]){
  const d=fit(dir,aspect),right=new Vec().crossVectors(upAxis,dir).normalize(),up=new Vec().crossVectors(dir,right).normalize(),tan=Math.tan(43*Math.PI/360);
  for(const x of [-3.85,3.85])for(const y of [-.45,1.2])for(const z of [-4.85,4.85]){const p=new Vec(x,y,z),depth=d-p.dot(dir);check(depth>0&&Math.abs(p.dot(right))/(depth*tan*aspect)<=1&&Math.abs(p.dot(up))/(depth*tan)<=1,'camera fit '+aspect);}
 }
 return checks;
}
console.log(await smoke(read('index.html'),read('src/app.mjs'),read('src/engine.mjs'),read('src/scene.mjs'),read('src/session.mjs'))+' UI/controller and camera assertions passed');
