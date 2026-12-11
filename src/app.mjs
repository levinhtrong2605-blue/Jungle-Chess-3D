import {initial,legalMoves,play,chooseMove,names,symbols,square,terrain,rankAt} from './engine.mjs';
import {SAVE_KEY,MAX_PLIES,freshClock,chargeClock,formatClock,serializeSession,restoreSession} from './session.mjs';
const $=id=>document.getElementById(id);
let states=[initial()],moves=[],selected=null,busy=false,epoch=0,scene=null,mode='ai',level=2,twoD=true,started=false,reviewed=false;
let seconds=0,clocks=[freshClock(0)],remaining=freshClock(0),outcome=null,anchor=null,aiWorker=null,aiWatch=null,audio=null,sound=false,surrenderPending=false;
const now=()=>performance.now();
const state=()=>outcome?{...states.at(-1),...outcome}:states.at(-1);
function paintClock(){for(const [i,id] of ['redClock','blueClock'].entries()){$(id).textContent=seconds?formatClock(remaining[i]):'—';$(id).className='clock'+(seconds&&remaining[i]<=30000?' low':'');}}
const animating=()=>!!scene?.isAnimating?.();
function running(){return !animating()&&started&&seconds>0&&!$('menu').open&&state().winner===null&&!surrenderPending;}
function beginClock(){anchor=running()?now():null;paintClock();}
function settleClock(){if(anchor===null)return false;const t=now();remaining=chargeClock(remaining,state().turn,Math.max(0,t-anchor));anchor=t;paintClock();if(remaining[state().turn===1?0:1]===0){outcome={winner:-state().turn,reason:'timeout'};anchor=null;selected=null;cancelAi();reviewed=false;render();if(!animating())tone('end');return true;}return false;}
function pauseClock(){settleClock();anchor=null;}
function message(s){$('sessionNote').textContent=s;$('menuNote').textContent=s;}
function tone(kind='step'){
 const winner=state().winner;
 const cue=kind==='end'?(winner===0?'draw':mode==='ai'&&winner===-1?'loss':'win'):kind;
 document.dispatchEvent?.(new CustomEvent('jungle-cue',{detail:cue}));
}
function moveRecord(s,m){const p=s.board[m.from],captured=s.board[m.to];return {from:m.from,to:m.to,text:team(p)+' · '+names[Math.abs(p)]+' '+square(m.from)+' → '+square(m.to)+(captured?' × '+names[Math.abs(captured)]:'')};}
function save(){if(!started)return;settleClock();try{if(moves.length>MAX_PLIES)throw Error('too long');localStorage.setItem(SAVE_KEY,serializeSession({mode,level,seconds,moves,clocks,remaining,outcome}));message('Đã lưu ván trên thiết bị này.');}catch{message('Không thể lưu: bộ nhớ bị chặn, đầy hoặc ván quá dài.');}}
function load(){try{const raw=localStorage.getItem(SAVE_KEY);if(!raw){message('Chưa có ván đã lưu.');return;}const d=restoreSession(raw);scene?.interrupt?.();cancelAi();anchor=null;({mode,level,seconds,states,clocks,remaining,outcome}=d);moves=d.moves.map((m,i)=>moveRecord(states[i],m));renderedHistory=null;selected=null;reviewed=false;started=true;surrenderPending=false;$('mode').value=mode;$('level').value=String(level);$('clockMode').value=String(seconds);if($('menu').open)$('menu').close();beginClock();render();ai();message('Đã tải ván đã lưu.');}catch{message('Không thể tải: bản lưu hỏng, không tương thích hoặc bộ nhớ bị chặn.');}}
function surrender(){if(animating()||!started||state().winner!==null||$('menu').open)return;pauseClock();if(state().winner!==null)return;cancelAi();surrenderPending=true;$('surrenderDialog').showModal();render();}
function closeSurrender(confirm){if(!surrenderPending)return;surrenderPending=false;if(confirm){outcome={winner:mode==='ai'?-1:-state().turn,reason:'surrender'};selected=null;reviewed=false;}$('surrenderDialog').close();beginClock();render();if(confirm&&!animating())tone('end');ai();}

const targets=()=>selected===null?[]:legalMoves(state(),selected);
const levels=['','Dễ','Vừa','Khó','Chuyên gia'];
const terrains={land:'đất',water:'sông',trap:'bẫy',den:'hang'};
const reasons={den:'Đã tiến vào hang đối phương.',capture:'Đã bắt hết quân đối phương.',blocked:'Đối phương không còn nước đi.',repetition:'Thế cờ lặp lại ba lần.',quiet:'200 nửa lượt không ăn quân.',timeout:'Đội thua đã hết giờ.',surrender:'Đội thua đã đầu hàng.'};
const team=p=>p>0?'Đỏ':'Xanh';
const buttons=[];
let renderedHistory=null,contextLost=false;
const HISTORY_VISIBLE=100;
for(let i=0;i<63;i++){
 const b=document.createElement('button'),coord=document.createElement('span'),piece=document.createElement('span');
 b.type='button';coord.className='coord';coord.textContent=square(i);coord.setAttribute('aria-hidden','true');piece.className='piece-icon';piece.setAttribute('aria-hidden','true');b.append(coord,piece);b.onclick=()=>pick(i);
 b.addEventListener('keydown',e=>{const r=Math.floor(i/7),c=i%7;const to={ArrowUp:r>0?i-7:i,ArrowDown:r<8?i+7:i,ArrowLeft:c>0?i-1:i,ArrowRight:c<6?i+1:i}[e.key];if(to!==undefined){e.preventDefault();buttons[to].b.focus();}});
 $('board2d').append(b);buttons.push({b,piece});
}
for(let i=8;i>=1;i--){const el=document.createElement('span');el.textContent=i+' '+symbols[i]+' '+names[i];$('ranks').append(el);}
function roster(s,side,prefix){
 const live=s.board.filter(x=>Math.sign(x)===side),count=live.length;
 $(prefix+'Count').textContent=count;$(prefix+'Meter').style.width=count/8*100+'%';
 $(prefix+'Hud').classList.toggle('active',s.winner===null&&s.turn===side);
 $(prefix+'Turn').textContent=s.winner!==null?(s.winner===0?'Hòa':s.winner===side?'Chiến thắng':'Thất bại'):s.turn===side?(busy&&side===-1?'Đang suy nghĩ…':'Đang đi'):'Đang chờ';
 $(prefix+'Roster').replaceChildren(...Array.from({length:8},(_,i)=>8-i).map(rank=>{const el=document.createElement('div'),icon=document.createElement('b'),label=document.createElement('span'),alive=live.includes(side*rank);el.className='token'+(alive?'':' lost');el.title=names[rank]+(alive?' · còn trên bàn':' · đã bị bắt');el.setAttribute('aria-label',el.title);icon.textContent=symbols[rank];label.textContent=names[rank];el.append(icon,label);return el;}));
 const captured=Array.from({length:8},(_,i)=>8-i).filter(rank=>!s.board.includes(-side*rank));
 $(prefix+'Captured').textContent=captured.map(rank=>symbols[rank]).join(' ')||'—';
}
function render(){
 const s=state(),ts=targets(),last=moves.at(-1);
 roster(s,1,'red');roster(s,-1,'blue');$('redName').textContent=mode==='ai'?'Bạn':'Người chơi 1';$('blueName').textContent=mode==='ai'?'Máy · '+levels[level]:'Người chơi 2';
 $('modeLabel').textContent=mode==='ai'?'Đấu với máy · '+levels[level]:'Hai người';$('plyLabel').textContent='Lượt '+String(Math.floor(s.ply/2)+1).padStart(2,'0');
 $('status').textContent=s.winner===0?'Hòa':s.winner!==null?'Đội '+team(s.winner)+' thắng!':busy?'Máy đang suy nghĩ…':'Lượt đội '+team(s.turn).toLowerCase();
 $('status').className='turn'+(s.winner!==null?' finished':s.turn===-1?' blue':'');
 $('selected').textContent=selected===null?'Chọn một quân':symbols[Math.abs(s.board[selected])]+' '+names[Math.abs(s.board[selected])]+' · '+square(selected);
 $('description').textContent=selected===null?'Chọn thú của đội đang đi.':ts.length+' nước đi hợp lệ · Sức mạnh '+rankAt(s.board[selected],selected);
 $('undo').disabled=states.length===1||!!outcome;$('save').disabled=!started;$('surrender').disabled=!started||s.winner!==null||surrenderPending;paintClock();$('historyCount').textContent=moves.length;$('emptyHistory').hidden=moves.length>0;
 const historyKey=moves.length+'|'+(last?.text??'')+'|'+(moves[0]?.text??'');
 if(renderedHistory!==historyKey){renderedHistory=historyKey;$('history').replaceChildren(...moves.slice(-HISTORY_VISIBLE).reverse().map(m=>{const li=document.createElement('li');li.textContent=m.text;return li;}));}
 for(let i=0;i<63;i++){const p=s.board[i],t=terrain(i),valid=ts.some(m=>m.to===i),{b,piece}=buttons[i];b.className=[t,p>0?'positive':p<0?'negative':'',selected===i?'chosen':'',valid?'target':'',last&&(last.from===i||last.to===i)?'last':''].join(' ');piece.textContent=p?symbols[Math.abs(p)]:t==='den'?'⌂':t==='trap'?'×':'';b.title=square(i)+' · '+terrains[t]+(p?' · '+team(p)+' '+names[Math.abs(p)]+', sức mạnh '+rankAt(p,i):'')+(valid?' · nước đi hợp lệ':'');b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(selected===i));}
 scene?.sync(s,selected,ts);
 $('result').hidden=s.winner===null||reviewed||animating();
 if(s.winner!==null){$('resultTitle').textContent=s.winner===0?'Hòa trận':mode==='ai'&&s.winner===-1?'Thất bại':'Đội '+team(s.winner)+' chiến thắng!';$('resultReason').textContent=(reasons[s.reason]||'Trận đấu đã kết thúc.')+' · '+s.ply+' nước đi';}
}
function commit(m){if(settleClock()||state().winner!==null)return;const s=state();states.push(play(s,m.from,m.to));moves.push(moveRecord(s,m));clocks.push(remaining.slice());selected=null;reviewed=false;anchor=null;render();beginClock();if(!animating())tone(state().winner!==null?'end':m.captured?'capture':m.jump?'jump':Math.abs(s.board[m.from])===1&&(terrain(m.from)==='water'||terrain(m.to)==='water')?'swim':'step');}
function cancelAi(){epoch++;busy=false;if(aiWorker){aiWorker.terminate();aiWorker=null;}if(aiWatch!==null){clearTimeout(aiWatch);aiWatch=null;}}
function ai(){if(animating()||!started||$('menu').open||surrenderPending||busy||mode!=='ai'||state().turn!==-1||state().winner!==null)return;busy=true;render();const token=++epoch;
 function finish(candidate){if(token!==epoch)return;cancelAi();if(settleClock())return;const ms=legalMoves(state()),m=ms.find(x=>x.from===candidate?.from&&x.to===candidate?.to)||ms[0];if(m)commit(m);else render();}
 function fallback(){if(token!==epoch)return;let m;try{m=chooseMove(state(),1);}catch{}finish(m);}
 setTimeout(()=>{if(token!==epoch)return;try{if(typeof Worker==='undefined')return fallback();const w=new Worker(new URL('./ai-worker.mjs',import.meta.url),{type:'module'});aiWorker=w;w.onmessage=({data})=>{if(data?.token!==token||data.error)return fallback();finish(data.move);};w.onerror=()=>fallback();aiWatch=setTimeout(fallback,8000);w.postMessage({token,state:state(),level});}catch{fallback();}},140);
}
function pick(i){const s=state();if(animating()||!started||$('menu').open||surrenderPending||busy||s.winner!==null||(mode==='ai'&&s.turn===-1))return;if(settleClock())return;if(Math.sign(s.board[i])===s.turn){selected=selected===i?null:i;if(selected!==null)tone('select');render();return;}const m=targets().find(m=>m.to===i);if(m){commit(m);ai();}else{selected=null;render();}}
function reset(){scene?.interrupt?.();cancelAi();anchor=null;outcome=null;states=[initial()];moves=[];renderedHistory=null;selected=null;reviewed=false;mode=$('mode').value;level=Number($('level').value);seconds=Number($('clockMode').value||0);remaining=freshClock(seconds);clocks=[remaining.slice()];started=true;if($('menu').open)$('menu').close();beginClock();render();message('Ván mới đã bắt đầu.');}
function undo(){if(!started||states.length===1||$('menu').open||surrenderPending||outcome)return;if(settleClock())return;scene?.interrupt?.();cancelAi();states.pop();moves.pop();clocks.pop();if(mode==='ai'&&state().turn===-1&&states.length>1){states.pop();moves.pop();clocks.pop();}remaining=clocks.at(-1).slice();selected=null;reviewed=false;beginClock();render();ai();}
function openMenu(){if($('menu').open||surrenderPending)return;pauseClock();scene?.interrupt?.();cancelAi();$('clockMode').value=String(seconds);$('mode').value=mode;$('level').value=String(level);$('level').disabled=mode!=='ai';$('resume').hidden=!started;render();$('menu').showModal();}
$('menuBtn').onclick=openMenu;$('new').onclick=reset;$('replay').onclick=reset;$('nextGame').onclick=openMenu;$('resume').onclick=()=> $('menu').close();$('menu').addEventListener('cancel',e=>{if(!started)e.preventDefault();});$('menu').addEventListener('close',()=>{beginClock();render();ai();});
$('save').onclick=save;$('load').onclick=load;$('surrender').onclick=surrender;$('confirmSurrender').onclick=()=>closeSurrender(true);$('cancelSurrender').onclick=()=>closeSurrender(false);$('surrenderDialog').addEventListener('cancel',e=>{e.preventDefault();closeSurrender(false);});$('sound').onclick=()=>{
 sound=!sound;
 $('sound').textContent=sound?'Âm thanh: bật':'Âm thanh: tắt';$('sound').setAttribute('aria-pressed',String(sound));
 $('menuSound').textContent=sound?'Tắt âm thanh':'Bật âm thanh';
 document.dispatchEvent?.(new CustomEvent('jungle-sound',{detail:sound}));
};
$('menuSound').onclick=()=>$('sound').click();
setInterval(()=>{if(running())settleClock();},150);
$('mode').onchange=()=>{$('level').disabled=$('mode').value!=='ai';};$('undo').onclick=undo;$('review').onclick=()=>{reviewed=true;render();};
$('camera').onclick=()=>scene?.resetCamera();$('topView').onclick=()=>scene?.topView();
function view(v){const interrupted=v&&animating();if(interrupted)scene.interrupt();twoD=v;$('board2d').hidden=!v;$('scene').hidden=v;$('camera').disabled=v||!scene;$('topView').disabled=v||!scene;$('view').textContent=scene?(v?'Chuyển 3D':'Chuyển 2D'):'Đang tải 3D…';$('viewNote').textContent=v?'2D · Dùng chuột, cảm ứng hoặc phím mũi tên':'3D · Kéo chuột phải để xoay · Cuộn để zoom';if(!v)scene?.resize();if(interrupted){render();beginClock();ai();}}
$('view').onclick=()=>{if(scene&&!contextLost)view(!twoD);};
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(e){$('viewNote').textContent='Trình duyệt không hỗ trợ toàn màn hình lúc này.';}}
$('fullscreen').onclick=fullscreen;$('fullscreen').disabled=!document.documentElement.requestFullscreen;document.addEventListener('fullscreenchange',()=>{$('fullscreen').setAttribute('aria-pressed',String(!!document.fullscreenElement));$('fullscreen').title=document.fullscreenElement?'Thoát toàn màn hình (F)':'Toàn màn hình (F)';$('fullscreen').querySelector('span').textContent=document.fullscreenElement?'Thoát toàn màn hình':'Toàn màn hình';$('fullscreen').setAttribute('aria-label',document.fullscreenElement?'Thoát toàn màn hình':'Toàn màn hình');scene?.resize();});
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||$('menu').open||surrenderPending||['INPUT','SELECT','TEXTAREA','BUTTON'].includes(e.target.tagName))return;switch(e.key.toLowerCase()){case 'u':undo();break;case 'c':if(!twoD)scene?.resetCamera();break;case 'v':if(!twoD)scene?.topView();break;case 'f':if(!$('fullscreen').disabled)fullscreen();break;case 'escape':openMenu();break;}});
render();view(true);openMenu();
const animation=$('animation');
try{if(localStorage.getItem('jungle.animation')==='off')animation.value='off';}catch{}
animation.onchange=()=>{
 scene?.setAnimation?.(animation.value);render();
 try{localStorage.setItem('jungle.animation',animation.value);}catch{}
};
const quality=$('quality');
try{
 const saved=localStorage.getItem('jungle.graphics');
 if(['low','medium','high'].includes(saved))quality.value=saved;
}catch{}
quality.onchange=()=>{
 scene?.setQuality(quality.value);
 try{localStorage.setItem('jungle.graphics',quality.value);}catch{}
};
(async()=>{try{const {createScene}=await import('./scene.mjs');scene=createScene($('scene'),pick,quality.value,{cue:tone,impact:()=>{tone('capture');if($('shake').checked&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)$('scene').animate?.([{transform:'translateX(-1px)'},{transform:'translateX(1px)'},{transform:'none'}],110);},finished:()=>{if(state().winner!==null)tone('end');beginClock();render();ai();}});scene.setAnimation?.(animation.value);const canvas=$('scene').querySelector('canvas');
 canvas?.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;view(true);$('view').disabled=true;$('view').textContent='3D tạm gián đoạn';$('viewNote').textContent='Mất kết nối WebGL · Tiếp tục chơi 2D.';});
 canvas?.addEventListener('webglcontextrestored',()=>{contextLost=false;$('view').disabled=false;view(true);render();$('viewNote').textContent='3D đã phục hồi · Có thể chuyển lại 3D.';});
 $('view').disabled=false;view(started?twoD:false);render();}catch(e){console.warn('3D unavailable',e);view(true);$('view').disabled=true;$('view').textContent='3D không khả dụng';$('viewNote').textContent='Đang chơi 2D · Kiểm tra mạng hoặc WebGL để dùng 3D.';}})();
