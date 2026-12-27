import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const $ = (id) => document.getElementById(id);
const state = {
  index:null, scene:null, camera:null, renderer:null, bike:null,
  worldTiles:new Map(), requested:new Set(), roadIds:new Set(), roadRoot:null,
  trafficRoot:null,trafficPaths:[],trafficPathIds:new Set(),trafficSpawned:new Set(),trafficVehicles:[],trafficSpawnTimer:0,
  landmarks:[],missions:[],missionIndex:0,missionTarget:null,missionMarker:null,missionUiTimer:0,
  mode:"career",
  x:0,z:0,yaw:0,speed:0,distance:0,
  throttle:false,brake:false,left:false,right:false,paused:false,
  lastTime:0,loaded:0,coins:0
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
  state.roadRoot=new THREE.Group();
  state.scene.add(state.roadRoot);
  state.trafficRoot=new THREE.Group();
  state.scene.add(state.trafficRoot);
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
  const kind=String(road.kind??"");
  const laneCount=Number.parseInt(road.lanes,10);
  let width=5.5;
  if(Number.isFinite(laneCount)&&laneCount>0)width=THREE.MathUtils.clamp(laneCount*3.15+1,3.5,16);
  else if(["motorway","trunk","primary"].includes(kind))width=11;
  else if(["secondary","tertiary"].includes(kind))width=8;
  else if(["residential","unclassified","living_street"].includes(kind))width=5.5;
  else if(["service","track","footway","path","cycleway"].includes(kind))width=2.2;

  const vertices=[],indices=[],markVertices=[],markIndices=[];
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    if(len<.05)continue;
    const px=-dz/len*width/2,pz=dx/len*width/2;
    const base=vertices.length/3;
    vertices.push(a[0]+px,.035,a[1]+pz,a[0]-px,.035,a[1]-pz,b[0]+px,.035,b[1]+pz,b[0]-px,.035,b[1]-pz);
    indices.push(base,base+2,base+1,base+1,base+2,base+3);

    if(width>=4.5 && !["footway","path","cycleway","track","service"].includes(kind)){
      const dashStep=road.oneway==="yes"?16:15;
      const dashLength=road.oneway==="yes"?5:4.5;
      const perpX=-dz/len*.065,perpZ=dx/len*.065;
      for(let along=2;along<len-1;along+=dashStep){
        const t0=along/len,t1=Math.min(1,(along+dashLength)/len);
        const sx=THREE.MathUtils.lerp(a[0],b[0],t0),sz=THREE.MathUtils.lerp(a[1],b[1],t0);
        const ex=THREE.MathUtils.lerp(a[0],b[0],t1),ez=THREE.MathUtils.lerp(a[1],b[1],t1);
        const m=markVertices.length/3;
        markVertices.push(sx+perpX,.058,sz+perpZ,sx-perpX,.058,sz-perpZ,ex+perpX,.058,ez+perpZ,ex-perpX,.058,ez-perpZ);
        markIndices.push(m,m+2,m+1,m+1,m+2,m+3);
      }
    }
  }
  if(!indices.length)return;
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();
  const roadColor=road.surface==="paved"||road.surface==="asphalt"?0x353a3e:0x474b49;
  const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:roadColor,roughness:.96,side:THREE.DoubleSide}));
  mesh.position.set(tile.tx*state.index.tile_size_m,0,tile.tz*state.index.tile_size_m);
  mesh.receiveShadow=true;state.roadRoot.add(mesh);

  if(markIndices.length){
    const mg=new THREE.BufferGeometry();
    mg.setAttribute("position",new THREE.Float32BufferAttribute(markVertices,3));
    mg.setIndex(markIndices);mg.computeVertexNormals();
    const markColor=road.oneway==="yes"?0xe8e8d8:0xe6c85d;
    const marking=new THREE.Mesh(mg,new THREE.MeshBasicMaterial({color:markColor,side:THREE.DoubleSide}));
    marking.position.set(tile.tx*state.index.tile_size_m,0,tile.tz*state.index.tile_size_m);
    state.roadRoot.add(marking);
  }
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
  const color=buildingColor(b.kind);
  if(!tile.buildingBatches.has(color))tile.buildingBatches.set(color,[]);
  tile.buildingBatches.get(color).push(geometry);
}
function mergeTileBuildingBatches(tile){
  for(const [color,geometries] of tile.buildingBatches){
    if(!geometries.length)continue;
    const merged=mergeGeometryList(geometries);
    for(const geometry of geometries)geometry.dispose();
    const mesh=new THREE.Mesh(merged,new THREE.MeshStandardMaterial({color,roughness:.88,metalness:.02}));
    mesh.position.set(tile.tx*state.index.tile_size_m,0,tile.tz*state.index.tile_size_m);
    mesh.castShadow=false;mesh.receiveShadow=true;tile.group.add(mesh);
  }
  tile.buildingBatches.clear();
}
function mergeGeometryList(geometries){
  const first=geometries[0];
  const positionSize=geometries.reduce((sum,g)=>sum+g.getAttribute("position").array.length,0);
  const normalSize=geometries.reduce((sum,g)=>sum+(g.getAttribute("normal")?.array.length??0),0);
  const uvSize=geometries.reduce((sum,g)=>sum+(g.getAttribute("uv")?.array.length??0),0);
  const indexSize=geometries.reduce((sum,g)=>sum+(g.index?.array.length??g.getAttribute("position").count),0);
  const positions=new Float32Array(positionSize);
  const normals=normalSize?new Float32Array(normalSize):null;
  const uvs=uvSize?new Float32Array(uvSize):null;
  const IndexArray=positionSize/3>65535?Uint32Array:Uint16Array;
  const indices=new IndexArray(indexSize);
  let po=0,no=0,uo=0,io=0,vo=0;
  for(const geometry of geometries){
    const p=geometry.getAttribute("position");
    positions.set(p.array,po);po+=p.array.length;
    const n=geometry.getAttribute("normal");
    if(normals&&n){normals.set(n.array,no);no+=n.array.length;}
    const uv=geometry.getAttribute("uv");
    if(uvs&&uv){uvs.set(uv.array,uo);uo+=uv.array.length;}
    if(geometry.index){
      const source=geometry.index.array;
      for(let i=0;i<source.length;i++)indices[io++]=source[i]+vo;
    }else{
      for(let i=0;i<p.count;i++)indices[io++]=vo+i;
    }
    vo+=p.count;
  }
  const merged=new THREE.BufferGeometry();
  merged.setAttribute("position",new THREE.BufferAttribute(positions,3));
  if(normals)merged.setAttribute("normal",new THREE.BufferAttribute(normals,3));
  if(uvs)merged.setAttribute("uv",new THREE.BufferAttribute(uvs,2));
  merged.setIndex(new THREE.BufferAttribute(indices,1));
  merged.computeBoundingSphere();
  return merged;
}
function addGreenArea(tile,area){
  const ring=area.rings?.[0];
  if(!ring||ring.length<4)return;
  const shape=new THREE.Shape();
  shape.moveTo(ring[0][0],-ring[0][1]);
  for(let i=1;i<ring.length;i++)shape.lineTo(ring[i][0],-ring[i][1]);
  shape.closePath();
  const geometry=new THREE.ShapeGeometry(shape);
  geometry.rotateX(-Math.PI/2);
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0x567d50,roughness:1,side:THREE.DoubleSide}));
  mesh.position.set(tile.tx*state.index.tile_size_m,.015,tile.tz*state.index.tile_size_m);
  tile.group.add(mesh);
  const samples=[.18,.42,.68,.86];
  for(const t of samples){
    const point=ring[Math.min(ring.length-2,Math.floor(t*(ring.length-1)))];
    addTree(tile,point[0],point[1],.75+((Math.floor(t*100)%3)*.12));
  }
}
function addTree(tile,x,z,scale=1){
  const tree=new THREE.Group();
  const trunk=new THREE.Mesh(
    new THREE.CylinderGeometry(.13*scale,.2*scale,2.2*scale,6),
    new THREE.MeshStandardMaterial({color:0x6b4a32,roughness:1})
  );
  trunk.position.y=1.1*scale;tree.add(trunk);
  const crown=new THREE.Mesh(
    new THREE.ConeGeometry(1.05*scale,2.8*scale,7),
    new THREE.MeshStandardMaterial({color:0x376b43,roughness:1})
  );
  crown.position.y=3.05*scale;crown.castShadow=true;tree.add(crown);
  tree.position.set(tile.tx*state.index.tile_size_m+x,0,tile.tz*state.index.tile_size_m+z);
  tile.group.add(tree);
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
      const tile={id:data.id,tx:data.tx,tz:data.tz,group,loading:false,buildingBatches:new Map()};
      state.scene.add(group);
      for(const road of data.roads??[]){
        addRoad(tile,road);
        registerTrafficPath(tile,road);
      }
      for(const building of data.buildings??[])addBuilding(tile,building);
      mergeTileBuildingBatches(tile);
      for(const green of data.green_areas??[])addGreenArea(tile,green);
      for(const p of data.pois??[]){
        const marker=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.7,8),new THREE.MeshStandardMaterial({color:0xd8b35e,emissive:0x2a1800}));
        marker.position.set(p.point[0]+data.tx*state.index.tile_size_m,.35,p.point[1]+data.tz*state.index.tile_size_m);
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
  // Road meshes are kept in a persistent road layer after their first nearby tile loads.
  // This prevents a long road from disappearing when its original tile is unloaded.

}
function disposeGroup(group){
  group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});
}

function registerTrafficPath(tile,road){
  if(state.trafficPathIds.has(road.id))return;
  const allowed=["primary","secondary","tertiary","residential","unclassified","living_street"];
  if(!allowed.includes(road.kind)||!Array.isArray(road.points)||road.points.length<2)return;
  const offsetX=tile.tx*state.index.tile_size_m;
  const offsetZ=tile.tz*state.index.tile_size_m;
  const points=road.points.map(p=>[p[0]+offsetX,p[1]+offsetZ]);
  const cumulative=[0];
  let total=0;
  for(let i=1;i<points.length;i++){
    total+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
    cumulative.push(total);
  }
  if(total<75)return;
  state.trafficPathIds.add(road.id);
  state.trafficPaths.push({id:road.id,kind:road.kind,points,cumulative,total});
}
function createTrafficVehicle(type,color){
  const group=new THREE.Group();
  const bodyMat=new THREE.MeshStandardMaterial({color,metalness:.32,roughness:.42});
  const darkMat=new THREE.MeshStandardMaterial({color:0x171b20,roughness:.82});
  const glassMat=new THREE.MeshStandardMaterial({color:0x66838d,metalness:.25,roughness:.25});
  const lampMat=new THREE.MeshStandardMaterial({color:0xffd98a,emissive:0x6b4512});
  const tailMat=new THREE.MeshStandardMaterial({color:0xff3030,emissive:0x7a0000});
  const box=(w,h,d,mat,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;group.add(m);return m;};
  const wheel=(x,z,r)=>{
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.13,10),darkMat);
    m.rotation.z=Math.PI/2;m.position.set(x,r,z);group.add(m);
  };
  if(type==="motor"){
    const tire=new THREE.Mesh(new THREE.TorusGeometry(.28,.08,8,16),darkMat);
    tire.rotation.y=Math.PI/2;tire.position.set(0,.3,-.78);group.add(tire);
    const rear=tire.clone();rear.position.z=.78;group.add(rear);
    box(.28,.3,.75,bodyMat,0,.72,0);
    box(.24,.36,.3,darkMat,0,.96,-.18);
    box(.48,.045,.06,darkMat,0,1.08,-.25);
    box(.13,.08,.06,lampMat,0,.88,-.42);
  }else{
    box(1.72,.52,3.45,bodyMat,0,.62,0);
    box(1.48,.68,1.65,glassMat,0,1.18,-.15);
    box(1.45,.12,.6,bodyMat,0,1.52,-.18);
    for(const x of [-.78,.78])for(const z of [-1.08,1.08])wheel(x,z,.34);
    box(.24,.14,.05,lampMat,-.55,.78,-1.74);
    box(.24,.14,.05,lampMat,.55,.78,-1.74);
    box(.24,.12,.05,tailMat,-.55,.77,1.74);
    box(.24,.12,.05,tailMat,.55,.77,1.74);
  }
  return group;
}
function nearestPathPosition(path){
  let best={distance:Infinity,progress:0,index:0};
  for(let i=0;i<path.points.length-1;i++){
    const a=path.points[i],b=path.points[i+1];
    const dx=b[0]-a[0],dz=b[1]-a[1],len2=dx*dx+dz*dz;
    if(len2<.001)continue;
    const t=THREE.MathUtils.clamp(((state.x-a[0])*dx+(state.z-a[1])*dz)/len2,0,1);
    const x=a[0]+dx*t,z=a[1]+dz*t;
    const distance=Math.hypot(state.x-x,state.z-z);
    if(distance<best.distance){
      const segmentLength=Math.sqrt(len2);
      best={distance,progress:path.cumulative[i]+segmentLength*t,index:i};
    }
  }
  return best;
}
function spawnTrafficNearby(){
  if(state.trafficVehicles.length>=14)return;
  for(const path of state.trafficPaths){
    if(state.trafficVehicles.length>=14)break;
    if(state.trafficSpawned.has(path.id))continue;
    const near=nearestPathPosition(path);
    if(near.distance>210)continue;
    const dir=Math.random()<.5?1:-1;
    const type=Math.random()<.24?"motor":"car";
    const colors=[0xe5e5df,0x315c79,0x9a3e34,0x343a42,0xc2a45f,0x42634d];
    const group=createTrafficVehicle(type,colors[Math.floor(Math.random()*colors.length)]);
    state.trafficRoot.add(group);
    state.trafficVehicles.push({
      group,path,progress:near.progress,dir,
      speed:type==="motor"?18+Math.random()*12:16+Math.random()*18,
      laneOffset:1.2+Math.random()*.45,type
    });
    state.trafficSpawned.add(path.id);
  }
}
function sampleTrafficPath(path,progress,dir,laneOffset){
  let s=progress;
  while(s<0)s+=path.total;
  while(s>path.total)s-=path.total;
  let i=0;
  while(i<path.cumulative.length-2&&path.cumulative[i+1]<s)i++;
  const a=path.points[i],b=path.points[i+1];
  let dx=b[0]-a[0],dz=b[1]-a[1];
  const length=Math.hypot(dx,dz)||1;
  const local=THREE.MathUtils.clamp((s-path.cumulative[i])/length,0,1);
  dx=dx/length*dir;dz=dz/length*dir;
  const centerX=THREE.MathUtils.lerp(a[0],b[0],local);
  const centerZ=THREE.MathUtils.lerp(a[1],b[1],local);
  const sideX=dz,sideZ=-dx;
  return {
    x:centerX+sideX*laneOffset,
    z:centerZ+sideZ*laneOffset,
    yaw:Math.atan2(dx,-dz)
  };
}
function updateTraffic(dt){
  state.trafficSpawnTimer-=dt;
  if(state.trafficSpawnTimer<=0){
    spawnTrafficNearby();
    state.trafficSpawnTimer=1.2;
  }
  for(let i=state.trafficVehicles.length-1;i>=0;i--){
    const vehicle=state.trafficVehicles[i];
    vehicle.progress+=vehicle.dir*(vehicle.speed/3.6)*dt;
    if(vehicle.progress>vehicle.path.total){
      vehicle.progress=Math.max(0,vehicle.path.total-(vehicle.progress-vehicle.path.total));
      vehicle.dir=-1;
    }else if(vehicle.progress<0){
      vehicle.progress=-vehicle.progress;
      vehicle.dir=1;
    }
    const point=sampleTrafficPath(vehicle.path,vehicle.progress,vehicle.dir,vehicle.laneOffset);
    vehicle.group.position.set(point.x,.04,point.z);
    vehicle.group.rotation.y=-point.yaw;
    const d=Math.hypot(vehicle.group.position.x-state.x,vehicle.group.position.z-state.z);
    if(d>650){
      state.trafficRoot.remove(vehicle.group);
      disposeGroup(vehicle.group);
      state.trafficSpawned.delete(vehicle.path.id);
      state.trafficVehicles.splice(i,1);
    }
  }
}
function prepareMissions(){
  const find=(pattern)=>state.landmarks.find(p=>pattern.test(p.name));
  const specs=[
    {title:"Kunjungi Masjid Agung",description:"Datangi Masjid Agung Sidoarjo dengan berkendara tertib.",pattern:/^Masjid Agung Sidoarjo$/i,reward:100},
    {title:"Tujuan berikutnya: Kantor Pos",description:"Lanjutkan perjalanan menuju Kantor Pos Sidoarjo.",pattern:/^Kantor Pos Sidoarjo$/i,reward:150},
    {title:"Eksplorasi Lippo Plaza",description:"Selesaikan perjalanan ke Lippo Plaza Sidoarjo.",pattern:/^Lippo Plaza Sidoarjo$/i,reward:200}
  ];
  state.missions=specs.map(s=>({...s,target:find(s.pattern)})).filter(m=>m.target);
  state.missionIndex=0;
  setMissionTarget();
}
function setMissionTarget(){
  if(state.missionMarker){
    state.scene.remove(state.missionMarker);
    disposeGroup(state.missionMarker);
    state.missionMarker=null;
  }
  state.missionTarget=state.missions[state.missionIndex]?.target??null;
  if(state.missionTarget){
    const marker=new THREE.Group();
    const ring=new THREE.Mesh(new THREE.TorusGeometry(5,.35,8,28),new THREE.MeshStandardMaterial({color:0xffd36c,emissive:0x6e4210,metalness:.3,roughness:.35}));
    ring.rotation.x=Math.PI/2;ring.position.y=.25;marker.add(ring);
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(.18,.55,8,10,1,true),new THREE.MeshBasicMaterial({color:0xffd36c,transparent:true,opacity:.2,side:THREE.DoubleSide}));
    beam.position.y=4.5;marker.add(beam);
    const cap=new THREE.Mesh(new THREE.SphereGeometry(.65,10,8),new THREE.MeshBasicMaterial({color:0xffe7a2}));
    cap.position.y=8.7;marker.add(cap);
    marker.position.set(state.missionTarget.x,0,state.missionTarget.z);
    state.scene.add(marker);state.missionMarker=marker;
  }
  updateMissionPanel(true);
}
function updateMissionPanel(force=false){
  if(state.mode==="free"){
    $("mission-title").textContent="FREE RIDE";
    $("mission-objective").textContent="Jelajahi jalan dan landmark pusat kota Sidoarjo.";
    $("mission-progress").style.width="0%";
    return;
  }
  if(state.mode==="endless"){
    $("mission-title").textContent="ENDLESS TRAFFIC";
    $("mission-objective").textContent=`Jarak perjalanan ${Math.round(state.distance)} m · berkendara tertib dan hindari kendaraan.`;
    $("mission-progress").style.width=`${Math.min(100,state.distance/2500*100)}%`;
    return;
  }
  if(!state.missions.length){
    $("mission-title").textContent="Eksplorasi kota";
    $("mission-objective").textContent="Data POI misi belum tersedia.";
    $("mission-progress").style.width="0%";
    return;
  }
  if(state.missionIndex>=state.missions.length){
    $("mission-title").textContent="Semua misi selesai";
    $("mission-objective").textContent="Kamu telah mengunjungi semua tujuan awal.";
    $("mission-progress").style.width="100%";
    return;
  }
  const mission=state.missions[state.missionIndex];
  const distance=state.missionTarget?Math.round(Math.hypot(state.missionTarget.x-state.x,state.missionTarget.z-state.z)):0;
  $("mission-title").textContent=`MISI ${state.missionIndex+1}/${state.missions.length} · ${mission.title}`;
  $("mission-objective").textContent=`${mission.description} Jarak ${distance} m`;
  $("mission-progress").style.width=`${Math.max(4,100*state.missionIndex/state.missions.length)}%`;
}
function updateMissions(dt){
  if(state.mode==="endless"){
    state.missionUiTimer-=dt;
    if(state.missionUiTimer<=0){updateMissionPanel();state.missionUiTimer=.6;}
  }
  if(state.missionMarker){
    state.missionMarker.rotation.y+=dt*.8;
    const distance=Math.hypot(state.missionTarget.x-state.x,state.missionTarget.z-state.z);
    state.missionUiTimer-=dt;
    if(state.missionUiTimer<=0){
      updateMissionPanel();
      state.missionUiTimer=.35;
    }
    if(distance<24){
      const finished=state.missions[state.missionIndex];
      state.coins+=finished.reward;
      state.missionIndex++;
      $("message").textContent=`Misi selesai +${finished.reward} koin`;
      setMissionTarget();
    }
  }else{
    state.missionUiTimer-=dt;
    if(state.missionUiTimer<=0){updateMissionPanel();state.missionUiTimer=1;}
  }
}

function applySafeFollowing(dt){
  const fx=Math.sin(state.yaw),fz=-Math.cos(state.yaw);
  let nearest=Infinity;
  for(const vehicle of state.trafficVehicles){
    const dx=vehicle.group.position.x-state.x,dz=vehicle.group.position.z-state.z;
    const forward=dx*fx+dz*fz;
    if(forward<=0||forward>13)continue;
    const side=Math.abs(dx*fz-dz*fx);
    if(side>2.6)continue;
    nearest=Math.min(nearest,forward);
  }
  if(nearest<8){
    state.speed=Math.max(0,state.speed-(8-nearest)*3.2*dt);
    $("message").textContent="Jaga jarak aman";
  }
}
function updateBike(dt){
  const throttle=state.throttle?1:0,brake=state.brake?1:0;
  const accel=throttle?12:0;
  state.speed+=accel*dt;
  state.speed-= (brake?26:4.5)*dt;
  state.speed=THREE.MathUtils.clamp(state.speed,0,60);
  applySafeFollowing(dt);
  const steer=(state.left?1:0)-(state.right?1:0);
  const speedFactor=.25+state.speed/80;
  state.yaw+=steer*1.8*speedFactor*dt;
  const forward=state.speed/3.6;
  state.x+=Math.sin(state.yaw)*forward*dt;
  state.z-=Math.cos(state.yaw)*forward*dt;
  state.distance+=forward*dt;
  state.bike.position.set(state.x,0,state.z);
  state.bike.rotation.y=-state.yaw;
  $("speed").textContent=Math.round(state.speed);
  $("distance").textContent=Math.round(state.distance);
  $("coins").textContent=state.coins;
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
    updateTraffic(dt);
    updateMissions(dt);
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
function startMode(mode){
  state.mode=mode;
  state.x=state.index.player_start.x;state.z=state.index.player_start.z;
  state.yaw=0;state.speed=0;state.distance=0;
  state.paused=false;
  $("main-menu").classList.add("hidden");
  $("pause-screen").classList.add("hidden");
  if(mode==="career"){
    prepareMissions();
  }else if(mode==="delivery"){
    const destination=state.landmarks.find(p=>/^Lippo Plaza Sidoarjo$/i.test(p.name));
    state.missions=destination?[{
      title:"Antar paket ke Lippo Plaza",
      description:"Antarkan paket ke Lippo Plaza Sidoarjo dengan mengikuti aturan jalan.",
      target:destination,reward:200
    }]:[];
    state.missionIndex=0;setMissionTarget();
  }else{
    state.missions=[];state.missionIndex=0;setMissionTarget();
  }
  $("coins").textContent=state.coins;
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
    state.coins=0;
    $("coins").textContent="0";
    startMode(state.mode);
  });
  $("back-menu").addEventListener("click",()=>{
    pause(false);state.paused=true;
    $("main-menu").classList.remove("hidden");
  });
  $("mode-career").addEventListener("click",()=>startMode("career"));
  $("mode-free").addEventListener("click",()=>startMode("free"));
  $("mode-endless").addEventListener("click",()=>startMode("endless"));
  $("mode-delivery").addEventListener("click",()=>startMode("delivery"));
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
    state.landmarks=state.index.landmarks??[];
    makeBike();bindControls();
    prepareMissions();
    setLoading(18,"Membaca data jalan dan bangunan…");
    updateStreaming();
    await new Promise(resolve=>setTimeout(resolve,1400));
    if(state.worldTiles.size===0)throw new Error("Tile kota tidak dapat dimuat.");
    setLoading(100,"Kota Sidoarjo siap dijelajahi.");
    $("message").textContent="Kawasan Alun-Alun Sidoarjo";
    setTimeout(()=>{
      $("loading").classList.add("hidden");
      state.paused=true;
      $("main-menu").classList.remove("hidden");
    },500);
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
if("serviceWorker" in navigator && location.protocol !== "file:"){
  navigator.serviceWorker.register("./sw.js",{scope:"./"})
    .then(()=>console.info("[CIA TRAFFIC 3D] Offline cache enabled"))
    .catch(error=>console.warn("[CIA TRAFFIC 3D] Service worker unavailable:",error));
}
boot();
