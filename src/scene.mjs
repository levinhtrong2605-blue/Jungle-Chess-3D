import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {terrain,symbols} from './engine.mjs';
export function createScene(host,pick){
 const world=new T.Scene();world.background=new T.Color(0x18392d);world.fog=new T.Fog(0x18392d,18,42);
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;host.append(renderer.domElement);
 const camera=new T.PerspectiveCamera(43,1,.1,80);const control=new OrbitControls(camera,renderer.domElement);control.enableDamping=true;control.enablePan=false;control.minDistance=5;control.maxDistance=45;control.maxPolarAngle=Math.PI*.46;control.minPolarAngle=.025;control.mouseButtons={LEFT:null,MIDDLE:T.MOUSE.DOLLY,RIGHT:T.MOUSE.ROTATE};control.touches={ONE:T.TOUCH.ROTATE,TWO:T.TOUCH.DOLLY_PAN};
 const home=new T.Vector3(3.5,12,11).normalize(),upAxis=new T.Vector3(0,1,0);let lastFit=0;
 function fitDistance(dir,aspect=camera.aspect){const right=new T.Vector3().crossVectors(upAxis,dir).normalize(),up=new T.Vector3().crossVectors(dir,right).normalize(),tan=Math.tan(camera.fov*Math.PI/360);let d=0;for(const x of [-3.85,3.85])for(const y of [-.45,1.2])for(const z of [-4.85,4.85]){const p=new T.Vector3(x,y,z);d=Math.max(d,p.dot(dir)+Math.abs(p.dot(up))*1.10/tan,p.dot(dir)+Math.abs(p.dot(right))*1.10/(tan*Math.max(.15,aspect)));}return Math.max(7,d);}
 function preset(dir){control.target.set(0,.12,0);lastFit=fitDistance(dir);control.maxDistance=Math.max(45,lastFit*1.8);camera.position.copy(control.target).addScaledVector(dir,lastFit);control.update();}
 function resetCamera(){preset(home);}
 function topView(){preset(new T.Vector3(0,1,.035).normalize());}resetCamera();
 world.add(new T.HemisphereLight(0xe9f6db,0x273e31,2.4));const sun=new T.DirectionalLight(0xffe4b6,3);sun.position.set(-6,12,8);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9});world.add(sun);
 const materials=new Map();function mat(color){if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.78}));return materials.get(color);}
 const sphere=new T.SphereGeometry(1,12,8),box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,16),cone=new T.ConeGeometry(1,1,10);
 function mesh(parent,g,color,x,y,z,sx,sy,sz){const m=new T.Mesh(g,mat(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 mesh(world,box,0x233e2b,0,-.42,0,7.65,.65,9.65);mesh(world,box,0x132c22,0,-.84,0,45,.2,45);
 const at=i=>[i%7-3,Math.floor(i/7)-4];const tiles=[],marks=[];
 for(let i=0;i<63;i++){const [x,z]=at(i),t=terrain(i),color=t==='water'?0x397f97:t==='trap'?0xb48b4e:t==='den'?0x59432d:(i+Math.floor(i/7))%2?0x789764:0x99b47c;
 const tile=mesh(world,box,color,x,t==='water'?-.09:0,z,.96,.16,.96);tile.userData.cell=i;tiles.push(tile);
 if(t==='den'){mesh(world,box,0x332c22,x,.12,z,.67,.14,.67);mesh(world,box,0xd6af70,x,.18,z-.29,.76,.3,.12);}
 if(t==='trap')for(let j=0;j<4;j++){const a=j*Math.PI/2;mesh(world,cone,0x745236,x+Math.cos(a)*.32,.16,z+Math.sin(a)*.32,.1,.25,.1);}
 if(t==='water')for(let j=0;j<3;j++)mesh(world,box,0x66aeb7,x-.26+j*.25,.005,z+(j%2?-.2:.2),.16,.008,.035);
 const marker=new T.Mesh(new T.RingGeometry(.15,.24,32),new T.MeshBasicMaterial({color:0xffda72,side:T.DoubleSide,depthWrite:false}));marker.rotation.x=-Math.PI/2;marker.position.set(x,.105,z);marker.visible=false;world.add(marker);marks.push(marker);}
 let seed=419;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
 for(let j=0;j<42;j++){const a=rand()*Math.PI*2,r=6.1+rand()*7,x=Math.cos(a)*r,z=Math.sin(a)*r; if(Math.abs(x)<4.5&&Math.abs(z)<5.5)continue;const h=.8+rand()*1.6;mesh(world,cyl,0x795b40,x,h*.3-.4,z,.15,h*.65,.15);for(let k=0;k<3;k++)mesh(world,cone,[0x285e3d,0x38774a,0x4b8b51][k],x,h*.65+k*.29-.25,z,.65-k*.13,1.0,.65-k*.13);}
 const group=new T.Group();world.add(group);const pieces=new Map();const palette=[0,0x9b9a98,0xc5a378,0xb08b5d,0x879099,0xdba749,0xd88b35,0xc89b53,0x929da4];
 function animal(p){const rank=Math.abs(p),g=new T.Group(),color=palette[rank],team=p>0?0xc64e43:0x397dc7;
 mesh(g,cyl,team,0,.11,0,.39,.20,.39);mesh(g,cyl,0xf0d8a2,0,.025,0,.42,.05,.42);
 const size=rank===1?.68:rank===8?1.12:1;const a=new T.Group();a.scale.setScalar(size);a.position.y=.17;g.add(a);
 mesh(a,sphere,color,0,.28,.02,.24,.22,.34);
 for(const x of [-.15,.15])for(const z of [-.19,.19])mesh(a,sphere,color,x,.13,z,.085,.17,.09);
 if(rank===7)mesh(a,sphere,0x98602f,0,.43,-.25,.29,.29,.23);
 mesh(a,sphere,color,0,.43,-.28,.22,.22,.23);
 for(const x of [-.15,.15]){mesh(a,sphere,color,x,.60,-.25,rank===8?.16:.085,rank===8?.19:.09,.065);mesh(a,sphere,0x211f1a,x*.65,.47,-.468,.025,.026,.02);}
 if(rank===8){mesh(a,sphere,color,0,.25,-.48,.075,.24,.09);for(const x of [-.12,.12])mesh(a,cone,0xffefc8,x,.25,-.48,.033,.14,.033).rotation.x=-.7;}
 else {mesh(a,sphere,rank===1?0xe4b6a1:0xe6c6a0,0,.35,-.45,.12,.09,.09);mesh(a,sphere,0x28221f,0,.39,-.52,.04,.035,.025);}
 const tail=mesh(a,sphere,color,0,.30,.39,.055,.055,.20);tail.rotation.x=-.5;
 if(rank===6||rank===5){for(let k=0;k<3;k++)mesh(a,sphere,0x62422b,0,.47,-.09+k*.15,rank===6?.17:.045,.018,.037);}
 if(rank===2||rank===4){for(const x of [-.15,.15])mesh(a,cone,color,x,.65,-.26,.085,.18,.085);}
 a.rotation.y=p>0?0:Math.PI;
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const ctx=canvas.getContext('2d');ctx.font='76px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(symbols[rank],64,63);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;const label=new T.Sprite(new T.SpriteMaterial({map:texture,depthTest:false}));label.position.set(0,.95,0);label.scale.set(.41,.41,.41);g.add(label);group.add(g);return g;}
 function sync(s,selected,targets){const active=new Set();for(let i=0;i<63;i++){const p=s.board[i];if(!p)continue;active.add(p);let g=pieces.get(p);const [x,z]=at(i);if(!g){g=animal(p);g.position.set(x,.08,z);pieces.set(p,g);}g.visible=true;g.userData.target=new T.Vector3(x,.08,z);g.userData.cell=i;g.scale.setScalar(selected===i?1.09:1);}
 for(const [p,g] of pieces)if(!active.has(p))g.visible=false;for(let i=0;i<63;i++)marks[i].visible=i===selected||targets.some(m=>m.to===i);}
 const ray=new T.Raycaster(),pointer=new T.Vector2();let start=null;
 renderer.domElement.addEventListener('pointerdown',e=>{if(e.button===0)start=[e.clientX,e.clientY];});
 renderer.domElement.addEventListener('pointercancel',()=>{start=null;});
 renderer.domElement.addEventListener('pointerup',e=>{if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>7){start=null;return;}start=null;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects([...tiles,...Array.from(pieces.values()).filter(g=>g.visible)],true);for(const hit of hits){let o=hit.object;while(o&&o.userData.cell===undefined)o=o.parent;if(o){pick(o.userData.cell);break;}}});
 function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;const aspect=w/h,oldAspect=camera.aspect,dir=camera.position.clone().sub(control.target).normalize(),distance=camera.position.distanceTo(control.target);renderer.setSize(w,h,false);camera.aspect=aspect;camera.updateProjectionMatrix();if(Math.abs(aspect-oldAspect)>.001){const previous=fitDistance(dir,oldAspect),next=fitDistance(dir,aspect);control.maxDistance=Math.max(45,next*1.8);camera.position.copy(control.target).addScaledVector(dir,Math.max(control.minDistance,Math.min(control.maxDistance,distance/previous*next)));lastFit=next;control.update();}}
 new ResizeObserver(resize).observe(host);resize();
 renderer.setAnimationLoop(()=>{if(host.hidden||document.hidden)return;control.update();for(const g of pieces.values())if(g.userData.target)g.position.lerp(g.userData.target,.18);renderer.render(world,camera);});
 return {sync,resetCamera,topView,resize};
}
