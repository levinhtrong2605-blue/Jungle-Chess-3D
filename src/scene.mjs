import {buildBeast} from './beasts.mjs';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {terrain,names} from './engine.mjs';
import {transition,motionPose,capturePose} from './motion.mjs';
import {boardHalfHeight,treeClearsBoard,maxTilt,maxYaw} from './board-camera.mjs';
export function createScene(host,pick,initialQuality="medium",events={}){
 const world=new T.Scene();world.background=new T.Color(0xb3c9a5);world.fog=new T.Fog(0xb3c9a5,19,38);
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.00;host.append(renderer.domElement);
 const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
 const control = new OrbitControls(camera, renderer.domElement);
 control.enablePan = false;
 control.minPolarAngle = 0;
 control.maxPolarAngle = maxTilt;
 control.minAzimuthAngle = -maxYaw;
 control.maxAzimuthAngle = maxYaw;
 control.minZoom = 0.82;
 control.maxZoom = 1.25;
 control.rotateSpeed = 0.65;
 control.zoomSpeed = 0.75;
 control.mouseButtons = {LEFT:T.MOUSE.ROTATE, MIDDLE:T.MOUSE.DOLLY, RIGHT:T.MOUSE.ROTATE};
 control.touches = {ONE:T.TOUCH.ROTATE, TWO:T.TOUCH.DOLLY_PAN};
 let aspect = 1;
 function frameBoard() {
  const half = boardHalfHeight(aspect, control.getAzimuthalAngle(), control.getPolarAngle());
  camera.left = -half * aspect;
  camera.right = half * aspect;
  camera.top = half;
  camera.bottom = -half;
  camera.updateProjectionMatrix();
 }
 function preset(yaw, tilt) {
  control.target.set(0, .08, 0);
  camera.position.set(Math.sin(yaw)*Math.sin(tilt)*16, .08+Math.cos(tilt)*16, Math.cos(yaw)*Math.sin(tilt)*16);
  camera.zoom = 1;
  control.update();
  frameBoard();
 }
 function resetCamera(){ preset(Math.PI/12, Math.PI/5); }
 function topView(){ preset(0, 0); }
 control.addEventListener('change', frameBoard);
 resetCamera();
 // Warm sun through a cool sky, with a slightly green ground bounce.
 world.add(new T.HemisphereLight(0xdcedfc,0x89916a,1.45));
 const sun=new T.DirectionalLight(0xffdfad,2.55);
 sun.position.set(-7,11,-5);
 Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,far:34});
 sun.shadow.normalBias=.023;
 world.add(sun);
 const clock={value:0},detail={value:1};
 const presets={
  low:{ratio:.8,shadow:0,detail:0},
  medium:{ratio:1,shadow:512,detail:1},
  high:{ratio:1.5,shadow:1024,detail:1}
 };
 function setQuality(name){
  const q=presets[name]||presets.medium;
  renderer.setPixelRatio(Math.min(devicePixelRatio,q.ratio));
  renderer.shadowMap.enabled=sun.castShadow=!!q.shadow;
  renderer.shadowMap.autoUpdate=false;
  if(q.shadow){
   sun.shadow.mapSize.set(q.shadow,q.shadow);
   sun.shadow.map?.dispose();sun.shadow.map=null;
  }
  renderer.shadowMap.needsUpdate=true;
  detail.value=q.detail;
 }
 setQuality(initialQuality);
 const surfaces=new Map([
  [0xa0a18b,'stone'],[0xb6b398,'stone'],[0x73796a,'stone'],
  [0x697d42,'moss'],[0x405e46,'soil'],[0x99734e,'wood'],[0x876442,'wood']
 ]);
 const materials=new Map();
 function mat(color){
  if(materials.has(color))return materials.get(color);
  const kind=surfaces.get(color);
  const material=new T.MeshStandardMaterial({color,roughness:color===0x197c7a?.28:kind==='wood'?.72:.92});
  if(kind){
   material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 surfacePos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nsurfacePos=position;');
    const grain=kind==='wood'?'sin(72.*surfacePos.z + 1.8*sin(surfacePos.x*7.))':
     kind==='soil'?'sin(surfacePos.x*67.)*cos(surfacePos.z*53.)':
     'sin(23.*surfacePos.x+6.*sin(9.*surfacePos.z))*cos(16.*surfacePos.z)';
    shader.fragmentShader='varying vec3 surfacePos;\n'+shader.fragmentShader.replace('#include <color_fragment>',
     '#include <color_fragment>\ndiffuseColor.rgb *= 0.96 + 0.075*('+grain+');');
   };
   material.customProgramCacheKey=()=>kind;
  }
  materials.set(color,material);return material;
 }
 const sphere=new T.SphereGeometry(1,12,8),box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,20),cone=new T.ConeGeometry(1,1,10),ring=new T.RingGeometry(.78,1,32);
 function mesh(parent,g,color,x,y,z,sx,sy,sz,shadow=true){const m=new T.Mesh(g,mat(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=shadow;m.receiveShadow=true;parent.add(m);return m;}
 const flat=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,side:T.DoubleSide,depthWrite:false});
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 const at=i=>[i%7-3,Math.floor(i/7)-4],height=i=>terrain(i)==='water'?.015:.08;
 function location(i){const [x,z]=at(i);return new T.Vector3(x,height(i),z);}
 // Decorative scenery is batched by shared geometry and material, independent of picking.
 let seed=419;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
 const batches=new Map();
 function decor(geo,color,x,y,z,sx,sy,sz,ry=0,rx=0){
  const key=geo.uuid+':'+color;if(!batches.has(key))batches.set(key,{geo,color,items:[]});
  const o=new T.Object3D();o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.order='YXZ';o.rotation.y=ry;o.rotation.x=rx;o.updateMatrix();batches.get(key).items.push(o.matrix.clone());
 }
 // Chamfered limestone pavers share one beveled extrusion.
 const outline=new T.Shape();
 const corners=[[-.41,-.47],[.40,-.47],[.47,-.39],[.47,.41],[.39,.47],[-.41,.47],[-.47,.39],[-.47,-.39]];
 corners.forEach(([x,y],i)=>i?outline.lineTo(x,y):outline.moveTo(x,y));outline.closePath();
 const slab=new T.ExtrudeGeometry(outline,{depth:.13,bevelEnabled:true,bevelSegments:1,bevelSize:.012,bevelThickness:.012});
 slab.rotateX(-Math.PI/2);slab.translate(0,-.062,0);
 // Tint shallow water along each pool's four banks; use world coordinates
 // so the color gradient continues across the six cells of each river.
 mat(0x197c7a).onBeforeCompile=shader=>{
  shader.uniforms.streamTime=clock;shader.uniforms.streamDetail=detail;
  shader.vertexShader='varying vec2 riverXZ;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
   '#include <worldpos_vertex>\nriverXZ=(modelMatrix*vec4(transformed,1.0)).xz;');
  shader.fragmentShader='uniform float streamTime,streamDetail; varying vec2 riverXZ;\n'+shader.fragmentShader.replace('#include <color_fragment>',
   '#include <color_fragment>\nfloat bank=min(1.0-abs(abs(riverXZ.x)-1.5),1.5-abs(riverXZ.y)); diffuseColor.rgb=mix(vec3(0.07,0.48,0.37),vec3(0.008,0.16,0.19),smoothstep(0.0,0.78,bank)); float wave=sin(riverXZ.y*18.-streamTime*1.6+2.*sin(riverXZ.x*6.+streamTime*.4)); diffuseColor.rgb+=vec3(.045,.105,.10)*smoothstep(.86,1.,wave)*(.4+.6*streamDetail)*(.5+.5*sin(riverXZ.x*11.+riverXZ.y*5.));');
 };
 const leaf=new T.SphereGeometry(1,6,4);
 const stone=0x73796a, moss=0x697d42, amber=0xba9756;
 // Split courses reveal masonry joints on all four faces.
 for(const side of [-1,1]){
  for(let j=-4;j<=4;j++){
   decor(box,stone,side*3.65,-.38,j,.34,.58,.96);
   if(j%3===0)for(let n=0;n<6;n++){
    decor(cyl,0x57643b,side*3.83,-.13-n*.069,j+Math.sin(n*.7)*.06,.018,.09,.018,0,Math.cos(n*.7)*.4);
    if(n%2===0)decor(leaf,moss,side*3.84,-.14-n*.069,j+.065,.026,.045,.078);
   }
   decor(sphere,moss,side*3.65,-.09,j+.21,.16,.07,.32);
  }
  for(let j=-3;j<=3;j++)decor(box,stone,j,-.38,side*4.65,.96,.58,.34);
  for(let k=0;k<4;k++)decor(box,stone,0,-.2-k*.15,side*(4.83+k*.24),2.3+k*.16,.24,.38);
 }
 mesh(world,box,0x434e49,0,-.44,0,7.65,.63,9.65);
 mesh(world,box,0x535d51,0,-.18,0,7.64,.17,9.64);
 mesh(world,box,0x405e46,0,-.86,0,45,.2,45,false);
 const tiles=[],marks=[],trails=[];
 const moveMat=flat(0xfce7a2,.95),captureMat=flat(0xd96d58,.95),selectedMat=flat(0xffcf65),trailMat=flat(0xf1df9a,.55);
 function marker(i,r,material,y){const [x,z]=at(i),m=new T.Mesh(ring,material);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.scale.setScalar(r);m.visible=false;world.add(m);return m;}
 for(let i=0;i<63;i++){
  const [x,z]=at(i),t=terrain(i),color=t==='water'?0x197c7a:t==='trap'?0xd3ad65:t==='den'?0x82704d:(i+Math.floor(i/7))%2?0xa0a18b:0xb6b398;
  const tile=mesh(world,t==='water'?box:slab,color,x,t==='water'?-.09:(x===0&&Math.abs(z)<=1?-.018:0),z,1,t==='water'?.16:1,1,false);tile.userData.cell=i;tiles.push(tile);
  if(t==='water'){
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    if(terrain(i+dx+7*dz)==='water')continue;
    for(const offset of [-.31,0,.31])decor(sphere,stone,x+dx*.48+dz*offset,-.035,z+dz*.48+dx*offset,dx?.08:.17,.08,dz?.08:.17);
   }
   decor(sphere,0x399c89,x+.21,-.012,z-.21,.15,.013,.08);
  }
  // The central north-south land causeway crosses only existing dry cells.
  if(x===0 && Math.abs(z)<=1 && t==='land'){
   for(let k=-2;k<=2;k++)decor(box,k%2?0x99734e:0x876442,x,.07,z+k*.18,.80,.012,.16);
   for(const dx of [-.32,.32])decor(box,amber,x+dx,.075,z,.035,.008,.88);
  }
  if(t==='den'){
   const owner=i<30?0x527eb2:0xb75944,back=z+(i<30?-.32:.32);
   mesh(world,box,0x4c503e,x,.105,z,.70,.05,.70,false);
   for(const dx of [-.30,.30])mesh(world,box,0xb8ab88,x+dx,.24,back,.15,.32,.18);
   mesh(world,box,0xa09370,x,.40,back,.75,.15,.22);
   for(const dx of [-.31,.31]){
    decor(box,stone,x+dx,.12,back,.24,.16,.29);
    decor(box,amber,x+dx,.34,back,.22,.07,.27);
   }
   const crest=mesh(world,i<30?cone:cyl,owner,x,.53,back,.115,.19,.115);
   crest.rotation.x=i<30?0:Math.PI/2;
   mesh(world,box,owner,x,.465,back,.48,.045,.23,false);
  }
  if(t==='trap'){
   const seal=mesh(world,ring,0x924627,x,.092,z,.34,.34,.34,false);
   seal.rotation.x=-Math.PI/2;
   for(const dx of [-.29,.29])for(const dz of [-.29,.29])mesh(world,cone,0x8b6840,x+dx,.13,z+dz,.065,.11,.065,false);
   for(const a of [-Math.PI/4,Math.PI/4])mesh(world,box,0x9b763e,x,.089,z,.43,.013,.07,false).rotation.y=a;
  }
  marks.push(marker(i,.29,moveMat,.135));trails.push(marker(i,.47,trailMat,.12));
 }
 for(let j=0;j<36;j++){
  const a=rand()*Math.PI*2,r=6.3+rand()*7,x=Math.cos(a)*r,z=Math.sin(a)*r;
  const h=1.5+rand()*1.5,b=-.75;
  if(!treeClearsBoard(x,z,h))continue;
  decor(cyl,0x92724d,x,b+h*.37,z,.14,h*.74,.14);
  // Two whorls of ribbed, drooping palm fronds.
  for(let k=0;k<8;k++){
   const angle=k*Math.PI/4+a,reach=k%2?.36:.44;
   decor(leaf,k%2?0x397653:0x59834a,x+Math.sin(angle)*reach,b+h*.80,z+Math.cos(angle)*reach,.16,.055,.53,angle,.28);
   decor(leaf,0x86a155,x+Math.sin(angle)*reach,b+h*.85,z+Math.cos(angle)*reach,.022,.024,.48,angle,.28);
  }
  for(let n=0;n<5;n++)decor(sphere,0x496842,x+.15*Math.cos(n),b+h*(.24+n*.10),z+.15*Math.sin(n),.06,.16,.06);

 }
 for(let j=0;j<52;j++){
  const a=rand()*Math.PI*2,r=5.3+rand()*5,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<4.4&&Math.abs(z)<5.3)continue;
  decor(sphere,j%3===0?0x969d82:0x688f54,x,-.67,z,.15+rand()*.34,.15+rand()*.25,.18+rand()*.3,rand()*6.28);
 }
 // Broken escarpments, scattered monoliths and grass beyond the slab.
 for(const side of [-1,1])for(let j=-4;j<5;j++){
  const x=side*(5.6+rand()),z=j*1.24;
  decor(slab,stone,x,-.76,z,1.25,2+rand()*3,1.4,rand());
  if(j%3===0)decor(slab,stone,x,-.53,z,.77,4,.9,rand());
  for(let k=0;k<4;k++)decor(cone,moss,x+rand()*.6,-.36,z+rand()*.5,.07,.45,.07);
 }
 // Subtle lateral sway is evaluated once per vertex on the GPU.
 for(const color of [0x397653,0x59834a,0x86a155,0x496842]){
  const foliage=mat(color);
  foliage.onBeforeCompile=shader=>{
   shader.uniforms.windTime=clock;shader.uniforms.windDetail=detail;
   shader.vertexShader='uniform float windTime,windDetail;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed.y+=.22*windDetail*sin(windTime*1.3+instanceMatrix[3].x*.5+instanceMatrix[3].z*.3)*position.z*position.z;\n#endif');
  };
 }
 for(const {geo,color,items} of batches.values()){
  const m=new T.InstancedMesh(geo,mat(color),items.length);items.forEach((matrix,i)=>m.setMatrixAt(i,matrix));m.instanceMatrix.needsUpdate=true;m.castShadow=true;m.receiveShadow=true;world.add(m);
 }
 const group=new T.Group();world.add(group);const pieces=new Map();
 const hitGeometry=new T.BoxGeometry(.80,1.0,.80),hitMaterial=new T.MeshBasicMaterial({visible:false});
 function animal(p){
  const rank=Math.abs(p),g=new T.Group(),{body:a,limbs,tail}=buildBeast(rank);
  mesh(g,cyl,0xaf9160,0,.022,0,.39,.044,.39,false);
  mesh(g,cyl,p>0?0xad3d34:0x3266a0,0,.069,0,.37,.075,.37);
  a.position.y=.107;a.rotation.y=p>0?0:Math.PI;g.add(a);
  // Raycast one simple volume per stationary piece, rather than all detail meshes.
  const hit=new T.Mesh(hitGeometry,hitMaterial);
  hit.position.y=.50;g.add(hit);g.userData.hit=hit;
  g.userData.tail=tail;g.userData.body=a;g.userData.limbs=limbs;group.add(g);return g;
 }
 let previous=null,lastMove=null;
 let disabled=false,locked=false,celebration=0,beat=0,burstAge=999;
 const quiet=()=>disabled||!!reduced?.matches;
 const sparks=Array.from({length:6},()=>mesh(world,sphere,0xd7b579,0,0,0,.02,.02,.02,false));
 const burstOrigin=new T.Vector3();
 function clearBurst(){burstAge=999;for(const spark of sparks)spark.visible=false;}
 clearBurst();
 function burst(point){burstOrigin.copy(point);burstAge=0;}
 function interrupt(){
  previous=null;locked=false;celebration=0;clearBurst();
  for(const g of pieces.values()){
   const u=g.userData;
   u.fade=null;u.motion=null;u.body.rotation.x=u.body.rotation.z=0;u.body.position.y=.107;
   for(const leg of u.limbs)leg.rotation.x=0;
  }
 }
 function setAnimation(value){disabled=value==='off';interrupt();}
 function skipPresentation(){
  if(!locked)return;
  interrupt();
  events.finished?.();
 }
 reduced?.addEventListener?.('change',()=>{if(quiet())skipPresentation();});
 document.addEventListener?.('visibilitychange',()=>{if(document.hidden)skipPresentation();});
 const destinations=new Set();
 const same=(a,b)=>a&&a.ply===b.ply&&a.board.every((p,i)=>p===b.board[i]);
 function sync(s,selected,targets){
  renderer.shadowMap.needsUpdate=true;
  destinations.clear();
  for(const move of targets)destinations.add(move.to);
  const unchanged=same(previous,s),m=transition(previous,s),snap=(!unchanged&&!m)||quiet()||host.hidden||document.hidden,active=new Set();
  if(m&&!snap)locked=true;
  if(previous && previous.winner==null && s.winner && !quiet() && !host.hidden && !document.hidden){celebration=440;locked=true;}
  if(snap&&!celebration){locked=false;clearBurst();}
  if(m)lastMove=m;else if(!unchanged)lastMove=null;
  for(let i=0;i<63;i++){
   const p=s.board[i];if(!p)continue;active.add(p);let g=pieces.get(p),fresh=!g;
   if(fresh){g=animal(p);pieces.set(p,g);}
   const wasHidden=!g.visible||!!g.userData.fade;g.visible=true;g.userData.fade=null;g.userData.cell=i;g.userData.selected=selected===i;
   if(fresh||snap||wasHidden){g.position.copy(location(i));g.userData.motion=null;g.userData.body.rotation.y=p>0?0:Math.PI;}
   else if(m?.piece===p){
    const from=g.position.clone(),to=location(i),dx=to.x-from.x,dz=to.z-from.z;
    const startYaw=g.userData.body.rotation.y,endYaw=Math.atan2(-dx,-dz);
    const delta=Math.atan2(Math.sin(endYaw-startYaw),Math.cos(endYaw-startYaw));
    const swim=Math.abs(p)===1 && [m.from,m.to].some(i=>terrain(i)==='water');
    g.userData.motion={...m,swim,startYaw,delta,origin:from,destination:to,elapsed:0};
   }
   g.scale.setScalar(selected===i?1.035:1);
  }
  for(const [p,g] of pieces)if(!active.has(p)){
   if(m?.captured===p&&!snap){g.userData.motion=null;g.userData.fade={elapsed:-((m.jump?490:350)*.77),base:g.position.y};g.userData.cell=-1;}
   else if(snap||!g.userData.fade){g.visible=false;g.userData.motion=null;g.userData.fade=null;g.userData.cell=-1;}
  }
  for(let i=0;i<63;i++){
   const target=targets.find(t=>t.to===i);marks[i].visible=i===selected||!!target;marks[i].material=i===selected?selectedMat:target?.captured?captureMat:moveMat;marks[i].scale.setScalar((i===selected||!!target?.captured)? .46:.29);
   trails[i].visible=!!lastMove&&(lastMove.from===i||lastMove.to===i);
  }
  previous=s;
 }
 function animatePieces(dt){
  beat+=dt*.006;
  let moving=false;
  for(const [p,g] of pieces){
   if(!g.visible)continue;
   const u=g.userData,body=u.body;
   u.tail.rotation.y=quiet()?0:Math.sin(beat+p*.83)*(u.selected?.31:.14);
   body.rotation.x=body.rotation.z=0;body.position.y=.107;
   if(u.fade){
    const f=u.fade;f.elapsed+=dt;
    if(f.elapsed>=0){
     const pose=capturePose(f.elapsed);u.phase=f.elapsed<85?'hit':'defeat';
     body.rotation.z=Math.sin(Math.min(1,f.elapsed/160)*Math.PI)*.45;
     g.scale.setScalar(pose.scale);g.position.y=f.base+pose.lift;
     if(pose.done){g.visible=false;u.fade=null;}
    }
    moving ||= !!u.fade;
   }else if(u.motion){
    const m=u.motion;m.elapsed+=dt;
    if(!m.voiced&&m.elapsed>=65){m.voiced=true;events.cue?.(m.jump?"jump":m.swim?"swim":"step");}const pose=motionPose(m,m.elapsed);u.phase=pose.phase;
    body.rotation.y=m.startYaw+m.delta*pose.turn;
    g.position.copy(m.origin).lerp(m.destination,pose.progress);g.position.y+=pose.lift;
    const stride=Math.sin(pose.progress*Math.PI*4);
    for(let i=0;i<u.limbs.length;i++)u.limbs[i].rotation.x=stride*(i%3?-.30:.30);
    if(m.swim){body.position.y-=.043*Math.sin(Math.PI*pose.progress);body.rotation.z=stride*.09;}
    if(m.jump)body.rotation.x=.20*Math.sin(2*Math.PI*pose.progress);
    if(m.captured)body.rotation.x+=.40*Math.sin(Math.PI*pose.impact);
    if(m.captured && pose.impact>0 && !m.struck){m.struck=true;burst(m.destination);events.impact?.();}
    if(pose.done){
     if(m.jump){events.cue?.("land");if(!m.captured)burst(m.destination);}
     g.position.copy(m.destination);u.motion=null;for(const leg of u.limbs)leg.rotation.x=0;
    }
    moving ||= !!u.motion;
   }else{
    const wave=Math.sin(beat+p*.83);
    u.phase=previous?.winner===Math.sign(p)?'victory':u.selected?'selected':'idle';
    if(!quiet()){
     body.position.y+=.008*wave+(u.selected?.025:0);
     body.rotation.x=u.selected?-.115:.022*wave;
     if(u.phase==='victory' && !moving && celebration>0){
      body.position.y+=.11*Math.sin(Math.PI*celebration/440);
      body.rotation.x-=.20*Math.sin(Math.PI*celebration/440);
     }
    }
   }
  }
  if(!moving)celebration=Math.max(0,celebration-dt);
  if(burstAge<220){
   burstAge+=dt;const t=Math.min(1,burstAge/220);
   sparks.forEach((s,i)=>{const a=i*Math.PI/3;s.visible=t<1;
    s.position.set(burstOrigin.x+Math.cos(a)*t*.36,burstOrigin.y+.1+Math.sin(Math.PI*t)*.19,burstOrigin.z+Math.sin(a)*t*.36);
    s.scale.setScalar(.025*(1-t));});
  }
  if(locked&&!moving&&!celebration){locked=false;events.finished?.();}

 }
 const ray=new T.Raycaster(),pointer=new T.Vector2(),fingers=new Set();let start=null;
 renderer.domElement.setAttribute('aria-label','Bàn cờ 3D. Có thể chuyển 2D để dùng bàn phím.');
 renderer.domElement.addEventListener('pointerdown',e=>{fingers.add(e.pointerId);if(fingers.size===1&&e.button===0)start={id:e.pointerId,x:e.clientX,y:e.clientY};else start=null;});
 function hitsAt(e){
  const r=renderer.domElement.getBoundingClientRect();if(!r.width||!r.height)return [];
  pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);
  // Ignore animated/captured pieces; their logical destination tile remains clickable.
  const stationary=Array.from(pieces.values()).filter(g=>g.visible&&!g.userData.motion&&!g.userData.fade);
  return ray.intersectObjects([...tiles,...stationary.map(g=>g.userData.hit)],false);
 }
 let lastHover=-Infinity;
 renderer.domElement.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'&&!e.buttons&&e.timeStamp-lastHover>90){
   lastHover=e.timeStamp;
   const hit=hitsAt(e)[0],cell=hit?.object.userData.cell??hit?.object.parent?.userData.cell;
   const piece=previous?.board[cell];
   renderer.domElement.title=piece?names[Math.abs(piece)]+' · Đội '+(piece>0?'Đỏ':'Xanh')+' · Sức mạnh '+Math.abs(piece):'';
  }
  if(start?.id===e.pointerId && Math.hypot(e.clientX-start.x,e.clientY-start.y)>7)start=null;
 });
 renderer.domElement.addEventListener('pointercancel',e=>{fingers.delete(e.pointerId);start=null;});
 renderer.domElement.addEventListener('lostpointercapture',e=>{fingers.delete(e.pointerId);if(start?.id===e.pointerId)start=null;});
 renderer.domElement.addEventListener('pointerup',e=>{
  fingers.delete(e.pointerId);
  if(!start||start.id!==e.pointerId||fingers.size||Math.hypot(e.clientX-start.x,e.clientY-start.y)>7){start=null;return;}
  start=null;const hits=hitsAt(e);
  // A raised hitbox can overlap a highlighted square behind it in an angled view.
  const frontCell=hits[0]?.object.parent?.userData.cell;
  if(destinations.has(frontCell)){pick(frontCell);return;}
  const destination=hits.find(hit=>destinations.has(hit.object.userData.cell));
  if(destination){pick(destination.object.userData.cell);return;}
  for(const hit of hits){const cell=hit.object.userData.cell??hit.object.parent?.userData.cell;if(Number.isInteger(cell)&&cell>=0&&cell<63){pick(cell);break;}}
 });
 function resize(){
  const w=host.clientWidth,h=host.clientHeight;
  if(!w||!h)return;
  renderer.setSize(w,h,false);
  aspect=w/h;
  frameBoard();
 }
 new ResizeObserver(resize).observe(host);resize();
 let lastTime=null,worldTime=0;
 renderer.setAnimationLoop(time=>{
  const dt=lastTime===null?0:Math.max(0,Math.min(50,time-lastTime));lastTime=time;
  if(host.hidden||document.hidden)return;
  control.update();
  for(const g of pieces.values())if(g.userData.motion||g.userData.fade){renderer.shadowMap.needsUpdate=true;break;}
  animatePieces(quiet()?1000:dt);
  if(!reduced?.matches)worldTime+=dt;
  clock.value=worldTime*.001;
  renderer.render(world,camera);
 });
 return {interrupt,setAnimation,isAnimating:()=>locked,sync,resetCamera,topView,resize,setQuality};
}
