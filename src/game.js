import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const $ = (id) => document.getElementById(id);
const state = {
  index:null, scene:null, camera:null, renderer:null, bike:null,
  worldTiles:new Map(), requested:new Set(), roadIds:new Set(),
  x:0,z:0,yaw:0,speed:0,distance:0,
  throttle:false,brake:false,left:false,right:false,paused:false,
  lastTime:0,loaded:0
};
const colors = {
  sky:0x9fc0ce,ground:0x777d75,road:0x30363a,
  building:0xb8b5aa,window:0x65828d,green:0x476d4d
};

function setLoading(percent,message){
  $("progress").style.width=`${Math.max(0,Math.min(100,percent))}%`;
  $("load-status").textContent=message;
}
function makeRenderer(){
  state.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
  state.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  state.renderer.setSize(innerWidth,innerHeight);
  state.renderer.shadowMap.enabled=true;
  state.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  state.renderer.outputColorSpace=THREE.SRGBColorSpace;
  state.renderer.toneMapping=THREE.ACESFilmicToneMapping;
  state.renderer.toneMappingExposure=1.1;
  $("viewport").appendChild(state.renderer.domElement);
  state.scene=new THREE.Scene();
  state.scene.background=new THREE.Color(colors.sky);
  state.scene.fog=new THREE.FogExp2(0x9fb9c2,0.00028);
  state.camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,2500);
  state.scene.add(new THREE.HemisphereLight(0xd9eaff,0x66705a,2.0));
  const sun=new THREE.DirectionalLight(0xfff1d6,2.3);
  sun.position.set(-180,300,160);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-160;sun.shadow.camera.right=160;sun.shadow.camera.top=160;sun.shadow.camera.bottom=-160;
  state.scene.add(sun);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(12000,12000),new THREE.MeshStandardMaterial({color:colors.ground,roughness:1}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.3;ground.receiveShadow=true;state.scene.add(ground);
}
function makeBike(){
  const root=new THREE.Group();
  const black=new THREE.MeshStandardMaterial({color:0x171c22,metalness:.55,roughness:.38});
  const body=new THREE.MeshStandardMaterial({color:0xd52e25,metalness:.42,roughness:.3});
  const rubber=new THREE.MeshStandardMaterial({color:0x101214,roughness:.94});
  const metal=new THREE.MeshStandardMaterial({color:0x9ba8ac,metalness:.8,roughness:.22});
  const glass=new THREE.MeshStandardMaterial({color:0x99bdc6,metalness:.35,roughness:.2});
  function box(w,h,d,mat,x,y,z,group=root){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;group.add(m);return m;}
  function cylinder(rt,rb,h,mat,x,y,z,rx=0,rz=0,group=root){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,16),mat);m.position.set(x,y,z);m.rotation.set(rx,0,rz);m.castShadow=true;group.add(m);return m;}
  // Wheels lie across the X axis. The bike's forward direction is local -Z.
  for(const z of [-1.08,1.12]){
    const wheel=new THREE.Mesh(new THREE.TorusGeometry(.39,.105,10,24),rubber);
    wheel.rotation.y=Math.PI/2;wheel.position.set(0,.42,z);wheel.castShadow=true;root.add(wheel);
    cylinder(.20,.20,.12,metal,0,.42,z,0,Math.PI/2);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;const spoke=box(.025,.025,.35,metal,0,.42+Math.sin(a)*.17,z+Math.cos(a)*.17);spoke.rotation.x=a;}
  }
  box(.34,.42,.85,black,0,.85,0);
  box(.46,.27,.62,body,0,1.05,-.12);
  box(.32,.23,.48,body,0,1.22,-.58);
  box(.38,.11,.42,black,0,1.12,.5);
  box(.3,.13,.3,black,0,1.3,.77);
  box(.46,.08,.5,black,0,1.35,.1);
  // Fork and handle bar.
  for(const x of [-.13,.13]){cylinder(.035,.045,.9,metal,x,.86,-.87,.12);cylinder(.03,.03,.38,metal,x,1.25,-.8,.18);}
  box(.78,.055,.07,metal,0,1.36,-.83);
  box(.14,.12,.08,glass,0,1.3,-.93);
  // Rider body and helmet.
  const rider=new THREE.Group();root.add(rider);
  cylinder(.18,.24,.68,black,0,1.66,.02,Math.PI/2);
  box(.36,.5,.3,black,0,1.72,-.02,rider);
  const helmet=new THREE.Mesh(new THREE.SphereGeometry(.22,16,12),new THREE.MeshStandardMaterial({color:0x242a31,metalness:.4,roughness:.25}));
  helmet.position.set(0,2.12,-.12);helmet.scale.set(1,.95,1.05);helmet.castShadow=true;rider.add(helmet);
  const visor=box(.24,.1,.07,glass,0,2.1,-.31,rider);
  // Rear red lamp.
  box(.13,.1,.045,new THREE.MeshStandardMaterial({color:0xff3030,emissive:0x7a0000}),0,1.05,.92);
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(.7,20),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.18}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=.02;root.add(shadow);
  root.position.set(0,0,0);
  state.scene.add(root);state.bike=root;
}
function addRoad(tile,road){
  if(state.roadIds.has(road.id))return;
  state.roadIds.add(road.id);
  const points=road.points;
  if(!Array.isArray(points)||points.length<2)return;
  let width=5.5;
  const k=road.kind;
  if(["motorway","trunk","primary"].includes(k))width=12;
  else if(["secondary","tertiary"].includes(k))width=8;
  else if(["residential","unclassified","living_street"].includes(k))width=5.5;
  else if(["service","track","footway","path","cycleway"].includes(k))width=2;
  const vertices=[],indices=[];
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    if(len<.05)continue;
    const px=-dz/len*width/2,pz=dx/len*width/2;
    const base=vertices.length/3;
    vertices.push(a[0]+px,.035,a[1]+pz,a[0]-px,.035,a[1]-pz,b[0]+px,.035,b[1]+pz,b[0]-px,.035,b[1]-pz);
    indices.push(base,base+2,base+1,base+1,base+2,base+3);
  }
  if(!indices.length)return;
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
  const mat=new THREE.MeshStandardMaterial({color:colors.road,roughness:.95,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(g,mat);mesh.position.set(tile.tx*state.index.tile_size_m,0,tile.tz*state.index.tile_size_m);mesh.receiveShadow=true;state.scene.add(mesh);tile.group.add(mesh);
}
function addBuilding(tile,b){
  const ring=b.rings?.[0];if(!ring||ring.length<4)return;
  const shape=new THREE.Shape();
  shape.moveTo(ring[0][0],-ring[0][1]);
  for(let i=1;i<ring.length;i++)shape.lineTo(ring[i][0],-ring[i][1]);
  shape.closePath();
  const height=Math.max(2.5,Math.min(80,Number(b.height)||6));
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,curveSegments:1});
  geometry.rotateX(-Math.PI/2);
  const buildingMat=new THREE.MeshStandardMaterial({color:buildingColor(b.kind),roughness:.86,metalness:.02});
  const mesh=new THREE.Mesh(geometry,buildingMat);
  mesh.position.set(tile.tx*state.index.tile_size_m,0,tile.tz*state.index.tile_size_m);
  mesh.castShadow=false;mesh.receiveShadow=true;tile.group.add(mesh);
  // Restrained window bands create depth while keeping the first build lightweight.
  if(height>8 && Math.random()<.16){
    const bounds=new THREE.Box3().setFromObject(mesh),size=new THREE.Vector3();bounds.getSize(size);
    if(size.x>4){
      const windowBand=new THREE.Mesh(new THREE.BoxGeometry(size.x*.72,.12,.07),new THREE.MeshStandardMaterial({color:0x607c86,roughness:.4,metalness:.15}));
      windowBand.position.set(mesh.position.x+mesh.position.x*0,Math.min(height-.7,3),mesh.position.z);
      tile.group.add(windowBand);
    }
  }
}
function buildingColor(kind){
  const s=String(kind||"").toLowerCase();
  if(["commercial","retail","industrial","warehouse"].includes(s))return 0xb5a99a;
  if(["apartments","residential","house","detached"].includes(s))return 0xc6c0b0;
  if(["school","hospital","public","civic"].includes(s))return 0xb9c2bd;
  if(["mosque","church","temple"].includes(s))return 0xd1c6ae;
  return 0xbab7ad;
}
function loadTile(meta){
  if(state.worldTiles.has(meta.id))return;
  state.worldTiles.set(meta.id,{loading:true});
  fetch(`./public/data/tiles/${meta.file}`)
    .then(r=>{if(!r.ok)throw new Error(`Tile ${meta.file}: HTTP ${r.status}`);return r.json();})
    .then(data=>{
      const group=new THREE.Group();
      const tile={id:data.id,tx:data.tx,tz:data.tz,group,loading:false};
      state.scene.add(group);
      for(const road of data.roads??[])addRoad(tile,road);
      for(const building of data.buildings??[])addBuilding(tile,building);
      for(const p of data.pois??[]){
        const marker=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,1.2,8),new THREE.MeshStandardMaterial({color:0xd8b35e,emissive:0x2a1800}));
        marker.position.set(p.point[0]+data.tx*state.index.tile_size_m,.6,p.point[1]+data.tz*state.index.tile_size_m);
        group.add(marker);
      }
      state.worldTiles.set(meta.id,tile);
      state.loaded++;
      setLoading(20+Math.min(70,Math.round(state.loaded/Math.max(1,state.index.tiles.length)*70)),`Membangun area kota… ${state.loaded} tile siap`);
    })
    .catch(err=>{console.warn(err);state.worldTiles.delete(meta.id);});
}
function updateStreaming(){
  const size=state.index.tile_size_m;
  const tx=Math.floor(state.x/size),tz=Math.floor(state.z/size);
  const radius=2;
  const needed=new Set();
  for(const meta of state.index.tiles){
    if(Math.abs(meta.tx-tx)<=radius && Math.abs(meta.tz-tz)<=radius){
      needed.add(meta.id);
      if(!state.worldTiles.has(meta.id))loadTile(meta);
    }
  }
  for(const [id,tile] of state.worldTiles){
    if(!needed.has(id)&&!tile.loading){
      state.scene.remove(tile.group);
      disposeGroup(tile.group);
      state.worldTiles.delete(id);
    }
  }
  // Rebuild dedup set after tile unload; roads belonging to loaded tiles remain.
  state.roadIds.clear();
  for(const tile of state.worldTiles.values())if(!tile.loading){
    // Road meshes were already created; IDs are only needed to prevent new duplicate creation.
  }
}
function disposeGroup(group){
  group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});
}
function updateBike(dt){
  const throttle=state.throttle?1:0,brake=state.brake?1:0;
  const accel=throttle?12:0;
  state.speed+=accel*dt;
  state.speed-= (brake?26:4.5)*dt;
  state.speed=THREE.MathUtils.clamp(state.speed,0,95);
  const steer=(state.left?1:0)-(state.right?1:0);
  const speedFactor=.25+state.speed/80;
  state.yaw+=steer*1.8*speedFactor*dt;
  const forward=state.speed/3.6;
  state.x+=Math.sin(state.yaw)*forward*dt;
  state.z-=Math.cos(state.yaw)*forward*dt;
  state.distance+=forward*dt;
  state.bike.position.set(state.x,0,state.z);
  state.bike.rotation.y=state.yaw;
  $("speed").textContent=Math.round(state.speed);
  $("distance").textContent=Math.round(state.distance);
}
function updateCamera(dt){
  const forward=new THREE.Vector3(Math.sin(state.yaw),0,-Math.cos(state.yaw));
  const desired=state.bike.position.clone().addScaledVector(forward,-8.5).add(new THREE.Vector3(0,4.8,0));
  state.camera.position.lerp(desired,1-Math.exp(-4*dt));
  const look=state.bike.position.clone().addScaledVector(forward,4).add(new THREE.Vector3(0,1.3,0));
  state.camera.lookAt(look);
}
function animate(time){
  requestAnimationFrame(animate);
  if(!state.lastTime)state.lastTime=time;
  const dt=Math.min(.04,(time-state.lastTime)/1000);state.lastTime=time;
  if(!state.paused && state.index){
    updateBike(dt);
    updateCamera(dt);
    updateStreaming();
  }
  state.renderer.render(state.scene,state.camera);
}
function bindHold(id,key){
  const el=$(id);
  const down=e=>{e.preventDefault();state[key]=true;el.classList.add("active");};
  const up=e=>{e.preventDefault();state[key]=false;el.classList.remove("active");};
  el.addEventListener("pointerdown",down);
  ["pointerup","pointercancel","pointerleave"].forEach(t=>el.addEventListener(t,up));
}
function pause(v){
  state.paused=v;
  $("pause-screen").classList.toggle("hidden",!v);
}
function bindControls(){
  bindHold("left","left");bindHold("right","right");bindHold("throttle","throttle");bindHold("brake","brake");
  $("pause").addEventListener("click",()=>pause(true));
  $("resume").addEventListener("click",()=>pause(false));
  $("restart").addEventListener("click",()=>{
    state.x=state.index.player_start.x;state.z=state.index.player_start.z;
    state.yaw=0;state.speed=0;state.distance=0;pause(false);
  });
  addEventListener("keydown",e=>{
    if(e.key==="ArrowLeft"||e.key==="a")state.left=true;
    if(e.key==="ArrowRight"||e.key==="d")state.right=true;
    if(e.key==="ArrowUp"||e.key==="w")state.throttle=true;
    if(e.key==="ArrowDown"||e.key==="s")state.brake=true;
    if(e.key==="Escape")pause(!state.paused);
  });
  addEventListener("keyup",e=>{
    if(e.key==="ArrowLeft"||e.key==="a")state.left=false;
    if(e.key==="ArrowRight"||e.key==="d")state.right=false;
    if(e.key==="ArrowUp"||e.key==="w")state.throttle=false;
    if(e.key==="ArrowDown"||e.key==="s")state.brake=false;
  });
}
async function boot(){
  try{
    setLoading(5,"Memuat indeks peta kota…");
    makeRenderer();
    const response=await fetch("./public/data/city-index.json");
    if(!response.ok)throw new Error("Indeks peta belum tersedia di public/data/city-index.json");
    state.index=await response.json();
    state.x=state.index.player_start.x;state.z=state.index.player_start.z;
    makeBike();bindControls();
    setLoading(18,"Membaca data jalan dan bangunan…");
    updateStreaming();
    await new Promise(resolve=>setTimeout(resolve,1400));
    if(state.worldTiles.size===0)throw new Error("Tile kota tidak dapat dimuat.");
    setLoading(100,"Kota Sidoarjo siap dijelajahi.");
    $("message").textContent="Kawasan Alun-Alun Sidoarjo";
    setTimeout(()=>$("loading").classList.add("hidden"),500);
    requestAnimationFrame(animate);
  }catch(error){
    console.error(error);
    $("load-status").textContent=`Gagal memuat peta: ${error.message}`;
    $("progress").style.width="100%";
  }
}
addEventListener("resize",()=>{
  if(!state.camera||!state.renderer)return;
  state.camera.aspect=innerWidth/innerHeight;state.camera.updateProjectionMatrix();
  state.renderer.setSize(innerWidth,innerHeight);
});
boot();
