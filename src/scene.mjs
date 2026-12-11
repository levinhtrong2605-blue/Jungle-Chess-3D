import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {terrain,names} from './engine.mjs';
import {transition,motionPose,capturePose} from './motion.mjs';
import {boardHalfHeight,treeClearsBoard,maxTilt,maxYaw} from './board-camera.mjs';
export function createScene(host,pick,labelFont = '700 33px sans-serif'){
 const world=new T.Scene();world.background=new T.Color(0xb3c9a5);world.fog=new T.Fog(0xb3c9a5,19,38);
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;host.append(renderer.domElement);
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
 world.add(new T.HemisphereLight(0xf5fae7,0x657651,1.65));const sun=new T.DirectionalLight(0xffe8c2,2.2);sun.position.set(-6,12,8);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9});world.add(sun);
 const materials=new Map();function mat(color){if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.79}));return materials.get(color);}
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
  shader.vertexShader='varying vec2 riverXZ;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
   '#include <worldpos_vertex>\nriverXZ=(modelMatrix*vec4(transformed,1.0)).xz;');
  shader.fragmentShader='varying vec2 riverXZ;\n'+shader.fragmentShader.replace('#include <color_fragment>',
   '#include <color_fragment>\nfloat bank=min(1.0-abs(abs(riverXZ.x)-1.5),1.5-abs(riverXZ.y)); diffuseColor.rgb=mix(vec3(0.07,0.48,0.37),vec3(0.008,0.16,0.19),smoothstep(0.0,0.78,bank));');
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
 const tiles=[],marks=[],trails=[],ripples=[];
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
  if(t==='water')for(let j=0;j<2;j++){
   const w=mesh(world,box,0x84bcc3,x-.18+j*.35,.002,z+(j?-.22:.19),.23,.009,.028,false);
   ripples.push({mesh:w,x:w.position.x,phase:i*.41+j*2});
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
 for(const {geo,color,items} of batches.values()){
  const m=new T.InstancedMesh(geo,mat(color),items.length);items.forEach((matrix,i)=>m.setMatrixAt(i,matrix));m.instanceMatrix.needsUpdate=true;m.castShadow=true;m.receiveShadow=true;world.add(m);
 }
 const group=new T.Group();world.add(group);const pieces=new Map(),labelTextures=new Map();
 const hitGeometry=new T.BoxGeometry(.80,1.0,.80),hitMaterial=new T.MeshBasicMaterial({visible:false});
 // Original procedural silhouettes. The front of each model is local -Z.
 // Profiles: body width/height/length, head size, palette, leg height.
 const profiles=[null,
  [.18,.15,.23,.15,0x9a8f83,.09], // rat
  [.20,.19,.28,.19,0xd8ad78,.13], // cat
  [.22,.20,.29,.19,0xbb8958,.14], // dog
  [.22,.20,.33,.18,0x7d8790,.17], // wolf
  [.23,.21,.33,.18,0xd6a041,.15], // leopard
  [.25,.23,.34,.21,0xd98c37,.14], // tiger
  [.24,.23,.31,.22,0xcda15f,.15], // lion
  [.29,.25,.32,.24,0x98a4ac,.14]  // elephant
 ];
 function label(rank){
  if(!labelTextures.has(rank)){
   const canvas=document.createElement('canvas');canvas.width=256;canvas.height=76;const ctx=canvas.getContext('2d');
   if(!ctx)return null;
   ctx.fillStyle='#f8f4df';ctx.fillRect(9,7,238,62);ctx.strokeStyle='#435746';ctx.lineWidth=4;ctx.strokeRect(9,7,238,62);
   ctx.fillStyle='#29392f';ctx.font=labelFont;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(rank+' '+names[rank],128,38);
   const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;labelTextures.set(rank,tex);
  }
  const sprite=new T.Sprite(new T.SpriteMaterial({map:labelTextures.get(rank),depthTest:true,depthWrite:false}));sprite.position.set(0,1.02,0);sprite.scale.set(.83,.245,1);return sprite;
 }
 function animal(p){
  const rank=Math.abs(p),[w,h,l,head,color,leg]=profiles[rank],g=new T.Group(),a=new T.Group(),limbs=[],team=p>0?0xba5144:0x427cb6;
  mesh(g,cyl,0xe7d7ad,0,.026,0,.415,.052,.415,false);
  mesh(g,cyl,team,0,.095,0,.385,.125,.385);
  a.position.y=.15;g.add(a);
  const bodyY=leg+h*.77,headY=bodyY+h*.56,headZ=-l*.78;
  mesh(a,sphere,color,0,bodyY,.045,w,h,l);
  for(const x of [-w*.65,w*.65])for(const z of [-l*.59,l*.63]){
   const joint=new T.Group();joint.position.set(x,leg+.055,z);a.add(joint);limbs.push(joint);
   mesh(joint,sphere,color,0,-leg*.5,0,.065+rank*.002,leg*.72,.075);
   mesh(joint,sphere,rank===8?0x78858b:color,0,-leg*.89,-.026,.08,.046,.092,false);
  }
  if(rank===7){
   mesh(a,sphere,0x956032,0,headY,headZ,head*1.38,head*1.27,head*.80);
   for(let i=0;i<7;i++){const t=i*Math.PI*2/7;mesh(a,sphere,0xa36d37,Math.cos(t)*head*.89,headY+Math.sin(t)*head*.93,headZ+.025,.095,.10,.115,false);}
  }
  mesh(a,sphere,color,0,headY,headZ,head,head*.91,head*.96);
  for(const side of [-1,1]){
   const x=side*head*.76;
   if(rank===8){mesh(a,sphere,color,side*.235,headY+.015,headZ+.025,.13,.225,.085);mesh(a,sphere,0xbac0bd,side*.275,headY+.015,headZ-.025,.075,.15,.035,false);}
   else if(rank===1){mesh(a,sphere,0xb4a59d,x,headY+head*.72,headZ,.09,.104,.044);mesh(a,sphere,0xd5aaa1,x,headY+head*.72,headZ-.032,.057,.065,.018,false);}
   else if(rank===2||rank===4){mesh(a,cone,color,x,headY+head*.98,headZ,.077,.18,.067).rotation.z=-side*.12;}
   else if(rank===3){mesh(a,sphere,0x9b653e,x,headY-.025,headZ,.070,.18,.065).rotation.z=-side*.23;}
   else mesh(a,sphere,rank===6?0x754b33:color,x,headY+head*.75,headZ,.065,.071,.06);
   mesh(a,sphere,0x272b28,side*head*.54,headY+.028,headZ-head*.79,.024,.028,.018,false);
   mesh(a,sphere,0xfff7db,side*head*.54+.006,headY+.036,headZ-head*.85,.008,.009,.006,false);
  }
  if(rank===8){
   const trunk=new T.Group();trunk.position.set(0,headY-.11,headZ-.19);a.add(trunk);
   mesh(trunk,sphere,color,0,-.105,-.025,.065,.18,.073).rotation.x=.18;
   mesh(trunk,sphere,color,0,-.22,-.088,.062,.063,.095);
   for(const x of [-.12,.12])mesh(a,cone,0xffedcb,x,headY-.125,headZ-.24,.035,.18,.035).rotation.x=-1.25;
  }else{
   const snout=rank===1||rank===4?.135:rank===3?.12:.085;
   mesh(a,sphere,rank===4?0xb8bfc0:0xf0d0a3,0,headY-.075,headZ-head*.77,.12,.09,snout);
   mesh(a,sphere,0x3c322b,0,headY-.045,headZ-head*.77-snout*.85,.043,.028,.031,false);
  }
  const tail=new T.Group();tail.position.set(0,bodyY-.03,l*.87);a.add(tail);
  if(rank===1){mesh(tail,sphere,0xc6a199,0,-.04,.16,.035,.036,.22).rotation.y=.28;}
  else if(rank===8){mesh(tail,sphere,0x78858b,0,-.08,.05,.026,.12,.035).rotation.x=-.28;}
  else{
   const length=rank===4?.18:rank===2?.17:.13;
   mesh(tail,sphere,color,0,.045,length,.05,rank===4?.095:.06,length).rotation.x=-.52;
   if(rank===7)mesh(tail,sphere,0x80502b,0,.095,length*1.76,.06,.07,.067);
  }
  if(rank===5||rank===6){
   for(const side of [-1,1])for(let j=0;j<4;j++){
    const z=-l*.63+j*l*.47,y=bodyY+h*.15+(j%2)*h*.18;
    const stripe=mesh(a,sphere,rank===6?0x61402d:0x805630,side*w*.93,y,z,.017,rank===6?.09:.035,rank===6?.032:.045,false);stripe.rotation.x=side*.25;
   }
   if(rank===6)for(let j=0;j<3;j++)mesh(a,sphere,0x61402d,0,bodyY+h*.985,-l*.56+j*l*.5,w*.55,.013,.025,false);
  }
  a.rotation.y=p>0?0:Math.PI;
  const tag=label(rank);if(tag)g.add(tag);
  // Raycast one simple volume per stationary piece, rather than all detail meshes.
  const hit=new T.Mesh(hitGeometry,hitMaterial);
  hit.position.y=.50;g.add(hit);g.userData.hit=hit;
  g.userData.body=a;g.userData.limbs=limbs;g.userData.tail=tail;group.add(g);return g;
 }
 let previous=null,lastMove=null;
 const destinations=new Set();
 const same=(a,b)=>a&&a.ply===b.ply&&a.board.every((p,i)=>p===b.board[i]);
 function sync(s,selected,targets){
  destinations.clear();
  for(const move of targets)destinations.add(move.to);
  const unchanged=same(previous,s),m=transition(previous,s),snap=(!unchanged&&!m)||!!reduced?.matches||host.hidden,active=new Set();
  if(m)lastMove=m;else if(!unchanged)lastMove=null;
  for(let i=0;i<63;i++){
   const p=s.board[i];if(!p)continue;active.add(p);let g=pieces.get(p),fresh=!g;
   if(fresh){g=animal(p);pieces.set(p,g);}
   const wasHidden=!g.visible||!!g.userData.fade;g.visible=true;g.userData.fade=null;g.userData.cell=i;g.userData.selected=selected===i;
   if(fresh||snap||wasHidden){g.position.copy(location(i));g.userData.motion=null;g.userData.body.rotation.y=p>0?0:Math.PI;}
   else if(m?.piece===p){
    const from=g.position.clone(),to=location(i),dx=to.x-from.x,dz=to.z-from.z;
    g.userData.body.rotation.y=Math.atan2(-dx,-dz);g.userData.motion={...m,origin:from,destination:to,elapsed:0};
   }
   g.scale.setScalar(selected===i?1.035:1);
  }
  for(const [p,g] of pieces)if(!active.has(p)){
   if(m?.captured===p&&!snap){g.userData.motion=null;g.userData.fade={elapsed:-(m.jump?350:230),base:g.position.y};g.userData.cell=-1;}
   else if(snap||!g.userData.fade){g.visible=false;g.userData.motion=null;g.userData.fade=null;g.userData.cell=-1;}
  }
  for(let i=0;i<63;i++){
   const target=targets.find(t=>t.to===i);marks[i].visible=i===selected||!!target;marks[i].material=i===selected?selectedMat:target?.captured?captureMat:moveMat;marks[i].scale.setScalar((i===selected||!!target?.captured)? .46:.29);
   trails[i].visible=!!lastMove&&(lastMove.from===i||lastMove.to===i);
  }
  previous=s;
 }
 function animatePieces(dt){
  for(const g of pieces.values()){
   if(!g.visible)continue;const u=g.userData;
   if(u.fade){u.fade.elapsed+=dt;if(u.fade.elapsed>=0){const pose=capturePose(u.fade.elapsed);g.scale.setScalar(pose.scale);g.position.y=u.fade.base+pose.lift;if(pose.done){g.visible=false;u.fade=null;}}continue;}
   if(u.motion){
    const m=u.motion;m.elapsed+=dt;const pose=motionPose(m,m.elapsed);
    g.position.copy(m.origin).lerp(m.destination,pose.progress);g.position.y+=pose.lift;
    for(let i=0;i<u.limbs.length;i++)u.limbs[i].rotation.x=Math.sin(pose.progress*Math.PI*4)*(i%2?-.25:.25);
    if(pose.done){g.position.copy(m.destination);u.motion=null;for(const leg of u.limbs)leg.rotation.x=0;}
   }else for(const leg of u.limbs)leg.rotation.x=0;
  }
 }
 const ray=new T.Raycaster(),pointer=new T.Vector2(),fingers=new Set();let start=null;
 renderer.domElement.setAttribute('aria-label','Bàn cờ 3D. Có thể chuyển 2D để dùng bàn phím.');
 renderer.domElement.addEventListener('pointerdown',e=>{fingers.add(e.pointerId);if(fingers.size===1&&e.button===0)start={id:e.pointerId,x:e.clientX,y:e.clientY};else start=null;});
 renderer.domElement.addEventListener('pointermove',e=>{
  if(start?.id===e.pointerId && Math.hypot(e.clientX-start.x,e.clientY-start.y)>7)start=null;
 });
 renderer.domElement.addEventListener('pointercancel',e=>{fingers.delete(e.pointerId);start=null;});
 renderer.domElement.addEventListener('lostpointercapture',e=>{fingers.delete(e.pointerId);if(start?.id===e.pointerId)start=null;});
 renderer.domElement.addEventListener('pointerup',e=>{
  fingers.delete(e.pointerId);
  if(!start||start.id!==e.pointerId||fingers.size||Math.hypot(e.clientX-start.x,e.clientY-start.y)>7){start=null;return;}
  start=null;const r=renderer.domElement.getBoundingClientRect();if(!r.width||!r.height)return;
  pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);
  // Ignore animated/captured pieces; their logical destination tile remains clickable.
  const stationary=Array.from(pieces.values()).filter(g=>g.visible&&!g.userData.motion&&!g.userData.fade);
  const hits=ray.intersectObjects([...tiles,...stationary.map(g=>g.userData.hit)],false);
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
  control.update();animatePieces(reduced?.matches?1000:dt);worldTime+=dt;
  if(!reduced?.matches)for(const w of ripples){w.mesh.position.x=w.x+Math.sin(worldTime*.0017+w.phase)*.07;w.mesh.scale.x=.23+Math.sin(worldTime*.002+w.phase)*.045;}
  renderer.render(world,camera);
 });
 return {sync,resetCamera,topView,resize};
}
