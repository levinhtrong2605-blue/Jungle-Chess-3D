// Original synthesized score and effects. All nodes belong to one lazy AudioContext.
const byId=id=>document.getElementById(id);
const voices=new Map(),buses={};
let suspendTimer,context,enabled=false,interval,beat=0,noise,lastCue='',lastTime=-1;
function saved(id,fallback){
 try{return localStorage.getItem('jungle.audio.'+id)??fallback;}catch{return fallback;}
}
function save(id,value){try{localStorage.setItem('jungle.audio.'+id,value);}catch{}}
function levels(){
 if(!context)return;
 for(const id of ['master','music','effects'])buses[id].gain.setTargetAtTime((Number(byId(id).value)/100)**2,context.currentTime,.03);
}
for(const id of ['master','music','effects']){
 const input=byId(id);input.value=saved(id,input.value);
 input.oninput=()=>{save(id,input.value);levels();};
}
byId('shake').checked=saved('shake','false')==='true';
byId('shake').onchange=()=>save('shake',byId('shake').checked);
function init(){
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio)return;
 context=new Audio();
 for(const id of ['master','music','effects'])buses[id]=context.createGain();
 buses.master.connect(context.destination);buses.music.connect(buses.master);buses.effects.connect(buses.master);
 noise=context.createBuffer(1,context.sampleRate*2,context.sampleRate);
 const samples=noise.getChannelData(0);let prev=0;
 for(let i=0;i<samples.length;i++){prev=(prev+.13*(Math.random()*2-1))/1.09;samples[i]=prev;}
 levels();
}
function route(source,nodes){
 let out=source;for(const node of nodes){out.connect(node);out=node;}
 const release=()=>{source.disconnect();for(const n of nodes.slice(0,-1))n.disconnect();voices.delete(source);};
 voices.set(source,release);source.onended=release;
}
function note(hz,end,length,delay=0,type='sine',bus='effects',amp=.23){
 if(!context||voices.size>=12)return;
 const at=context.currentTime+delay,o=context.createOscillator(),g=context.createGain();
 o.type=type;o.frequency.setValueAtTime(hz,at);o.frequency.exponentialRampToValueAtTime(end,at+length);
 g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(amp,at+.014);g.gain.exponentialRampToValueAtTime(.0001,at+length);
 route(o,[g,buses[bus]]);o.start(at);o.stop(at+length+.02);
}
function ambience(freq,gain){
 const source=context.createBufferSource(),filter=context.createBiquadFilter(),volume=context.createGain();
 source.buffer=noise;source.loop=true;filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=.65;volume.gain.value=gain;
 route(source,[filter,volume,buses.effects]);source.start();
}
function pulse(){
 if(!enabled||document.hidden||context?.state!=='running')return;
 if(byId('menu').open){const hz=[196,246.94,293.66,220,196,329.63,293.66,246.94][beat%8];note(hz,hz,1.0,0,'sine','music',.16);}
 else if(beat%5===0){note(1550,2120,.12,0,'sine','effects',.045);note(1780,1500,.13,.17,'sine','effects',.035);}
 beat++;
}
function stop(){
 clearInterval(interval);interval=null;
 for(const source of voices.keys()){try{source.stop();}catch{}}
}
async function refresh(){
 clearTimeout(suspendTimer);
 if(!enabled||document.hidden){
  stop();
  // Let scheduled stop events finish the render quantum and disconnect each voice.
  suspendTimer=setTimeout(()=>{if((!enabled||document.hidden)&&context?.state==='running')context.suspend().catch(()=>{});},120);
  return;
 }
 try{
  if(!context)init();if(!context)return;
  await context.resume();if(!enabled||document.hidden||interval)return;
  ambience(380,.18);ambience(1950,.12);pulse();interval=setInterval(pulse,1150);
 }catch{}
}
document.addEventListener('jungle-sound',e=>{enabled=e.detail;refresh();});
document.addEventListener('visibilitychange',refresh);
window.addEventListener('pagehide',()=>{stop();for(const dispose of voices.values())dispose();for(const bus of Object.values(buses))bus.disconnect();context?.close().catch(()=>{});context=null;noise=null;});
window.addEventListener('pageshow',()=>{if(enabled)refresh();});
const effects={
 select:[580,760,.09],step:[120,63,.095],swim:[340,630,.18],jump:[210,620,.23],land:[135,49,.16],
 capture:[260,55,.20],menu:[480,590,.06]
};
document.addEventListener('jungle-cue',e=>{
 if(!enabled||document.hidden||context?.state!=='running')return;
 const cue=e.detail,now=context.currentTime;if(cue===lastCue&&now-lastTime<.075)return;
 lastCue=cue;lastTime=now;
 if(effects[cue])note(...effects[cue]);
 else{
  const melody={win:[330,415,494,660],loss:[330,294,247],draw:[330,392,330]}[cue];
  melody?.forEach((hz,i)=>note(hz,hz,.33,i*.15,'triangle'));
 }
});
document.addEventListener('click',e=>{if(enabled&&e.target.closest('#menu button,#menu summary,#menuBtn'))document.dispatchEvent(new CustomEvent('jungle-cue',{detail:'menu'}));});
