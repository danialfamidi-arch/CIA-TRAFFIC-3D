#!/usr/bin/env node
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const inputPath = "data/generated/central-sidoarjo.geojson";
const manifestPath = "data/generated/manifest.json";
const outputDir = "public/data/tiles";
const tileSize = 500;

const [raw, manifest] = await Promise.all([
  readFile(inputPath, "utf8"),
  readFile(manifestPath, "utf8").then(JSON.parse)
]);
const collection = JSON.parse(raw);
if (collection.type !== "FeatureCollection" || !Array.isArray(collection.features)) {
  throw new Error("Input is not a GeoJSON FeatureCollection");
}

function tagMap(feature) {
  const p = feature.properties ?? {};
  return p.tags && typeof p.tags === "object" ? p.tags : p;
}
function walkCoordinates(value, output = []) {
  if (!Array.isArray(value)) return output;
  if (value.length >= 2 && Number.isFinite(value[0]) && Number.isFinite(value[1])) {
    output.push([value[0], value[1]]);
    return output;
  }
  for (const child of value) walkCoordinates(child, output);
  return output;
}
function polygonParts(geometry) {
  if (!geometry) return [];
  if (geometry.type === "Polygon") return [geometry.coordinates];
  if (geometry.type === "MultiPolygon") return geometry.coordinates;
  return [];
}
function meanPoint(points) {
  if (!points.length) return null;
  let x=0, y=0;
  for (const p of points) { x += p[0]; y += p[1]; }
  return [x / points.length, y / points.length];
}
function parseHeight(tags) {
  const rawHeight = String(tags.height ?? "").match(/[0-9]+(?:\.[0-9]+)?/);
  if (rawHeight) return { height: Math.max(2.5, Math.min(80, Number(rawHeight[0]))), estimated: false };
  const levels = Number.parseFloat(tags["building:levels"] ?? tags.levels ?? "");
  if (Number.isFinite(levels) && levels > 0) {
    return { height: Math.max(2.5, Math.min(80, levels * 3.1)), estimated: true };
  }
  const building = String(tags.building ?? "").toLowerCase();
  const defaults = {
    house: 6.5, residential: 7, apartments: 12, commercial: 9,
    retail: 7, industrial: 8, warehouse: 7, school: 8,
    hospital: 12, church: 14, mosque: 13, yes: 6
  };
  return { height: defaults[building] ?? 6, estimated: true };
}

const boundaryFeature = collection.features.find(f =>
  f.id === `relation/${manifest.boundary.osm_relation_id}`
);
if (!boundaryFeature?.geometry) throw new Error("Boundary feature missing from GeoJSON");

const boundaryCoords = walkCoordinates(boundaryFeature.geometry.coordinates);
if (!boundaryCoords.length) throw new Error("Boundary geometry has no coordinates");
const minLon = Math.min(...boundaryCoords.map(p=>p[0]));
const maxLon = Math.max(...boundaryCoords.map(p=>p[0]));
const minLat = Math.min(...boundaryCoords.map(p=>p[1]));
const maxLat = Math.max(...boundaryCoords.map(p=>p[1]));
const originLon = (minLon + maxLon) / 2;
const originLat = (minLat + maxLat) / 2;
const cosLat = Math.cos(originLat * Math.PI / 180);
const metersLon = 111320 * cosLat;
const metersLat = 110540;

function toLocal(lonLat) {
  return [
    (lonLat[0] - originLon) * metersLon,
    (originLat - lonLat[1]) * metersLat
  ];
}
function tileXY(x,z) {
  return [Math.floor(x / tileSize), Math.floor(z / tileSize)];
}
function tileKey(tx,tz) { return `${tx}_${tz}`; }
const tiles = new Map();
function getTile(tx,tz) {
  const key=tileKey(tx,tz);
  if (!tiles.has(key)) {
    tiles.set(key, {
      id:key, tx, tz, tile_size:tileSize,
      roads:[], buildings:[], pois:[], green_areas:[]
    });
  }
  return tiles.get(key);
}
function toTilePoints(coords, tx,tz) {
  const ox=tx*tileSize, oz=tz*tileSize;
  return coords.map(p => {
    const [x,z]=toLocal(p);
    return [Number((x-ox).toFixed(2)), Number((z-oz).toFixed(2))];
  });
}
function cellRange(points) {
  const local=points.map(toLocal);
  const xs=local.map(p=>p[0]), zs=local.map(p=>p[1]);
  return {
    minX:Math.min(...xs), maxX:Math.max(...xs),
    minZ:Math.min(...zs), maxZ:Math.max(...zs)
  };
}
function addRoad(feature,tags,points) {
  const bounds=cellRange(points);
  let minTX=Math.floor(bounds.minX/tileSize), maxTX=Math.floor(bounds.maxX/tileSize);
  let minTZ=Math.floor(bounds.minZ/tileSize), maxTZ=Math.floor(bounds.maxZ/tileSize);
  const cells=(maxTX-minTX+1)*(maxTZ-minTZ+1);
  if (cells>16) {
    const center=meanPoint(points), [x,z]=toLocal(center), [tx,tz]=tileXY(x,z);
    getTile(tx,tz).roads.push({
      id:feature.id, kind:String(tags.highway), name:tags.name ?? "",
      lanes:tags.lanes ?? null, oneway:tags.oneway ?? "no", surface:tags.surface ?? "unknown",
      points:toTilePoints(points,tx,tz)
    });
    return;
  }
  for (let tx=minTX;tx<=maxTX;tx++) {
    for (let tz=minTZ;tz<=maxTZ;tz++) {
      getTile(tx,tz).roads.push({
        id:feature.id, kind:String(tags.highway), name:tags.name ?? "",
        lanes:tags.lanes ?? null, oneway:tags.oneway ?? "no", surface:tags.surface ?? "unknown",
        points:toTilePoints(points,tx,tz)
      });
    }
  }
}
let buildingCount=0, roadCount=0, poiCount=0, greenCount=0;
const landmarks=[];
const poiIds=new Set();
const poiName=/alun-alun sidoarjo/i;
let playerStart=null, playerStartSource=null;

for (const feature of collection.features) {
  const tags=tagMap(feature);
  if (feature.id === boundaryFeature.id) continue;
  const geometry=feature.geometry;
  if (!geometry) continue;

  const coords=walkCoordinates(geometry.coordinates);
  if (!coords.length) continue;
  const center=meanPoint(coords);
  if (!center) continue;
  const [cx,cz]=toLocal(center);
  const [tx,tz]=tileXY(cx,cz);
  const tile=getTile(tx,tz);

  if (tags.highway) {
    if (geometry.type==="LineString") addRoad(feature,tags,geometry.coordinates);
    else if (geometry.type==="MultiLineString") {
      for (const line of geometry.coordinates) if(line.length>1) addRoad(feature,tags,line);
    }
    roadCount++;
  }

  if (tags.building) {
    const height=parseHeight(tags);
    for (const polygon of polygonParts(geometry)) {
      if (!polygon?.[0] || polygon[0].length<4) continue;
      tile.buildings.push({
        id:feature.id,
        kind:String(tags.building),
        height:height.height,
        estimated_height:height.estimated,
        rings:polygon.map(ring=>toTilePoints(ring,tx,tz))
      });
      buildingCount++;
    }
  }

  if (tags.leisure==="park" || tags.leisure==="garden" ||
      tags.landuse==="grass" || tags.landuse==="recreation_ground") {
    for (const polygon of polygonParts(geometry)) {
      if (polygon?.[0]?.length>=4) {
        tile.green_areas.push({
          id:feature.id,
          kind:String(tags.leisure ?? tags.landuse),
          rings:polygon.map(ring=>toTilePoints(ring,tx,tz))
        });
        greenCount++;
      }
    }
  }

  const hasPoi=Boolean(tags.name) && (
    tags.amenity || tags.tourism || tags.historic || tags.shop ||
    tags.public_transport || tags.leisure || tags.building==="train_station"
  );
  if (hasPoi) {
    const poiRecord={
      id:feature.id,
      name:String(tags.name),
      category:String(tags.amenity ?? tags.tourism ?? tags.historic ?? tags.shop ?? tags.leisure ?? "place"),
      point:toTilePoints([center],tx,tz)[0]
    };
    tile.pois.push(poiRecord);
    if (!poiIds.has(feature.id)) {
      poiIds.add(feature.id);
      landmarks.push({
        id:feature.id,
        name:poiRecord.name,
        category:poiRecord.category,
        x:Number(cx.toFixed(2)),
        z:Number(cz.toFixed(2)),
        tile:tileKey(tx,tz)
      });
    }
    poiCount++;
  }

  if (!playerStart && poiName.test(String(tags.name ?? ""))) {
    playerStart={x:Number(cx.toFixed(2)),z:Number(cz.toFixed(2)),tile:tileKey(tx,tz)};
    playerStartSource={id:feature.id,name:tags.name};
  }
}

if (!tiles.size || buildingCount===0 || roadCount===0) {
  throw new Error(`Tile generation incomplete: tiles=${tiles.size}, buildings=${buildingCount}, roads=${roadCount}`);
}
if (!playerStart) {
  playerStart={x:0,z:0,tile:tileKey(0,0)};
  playerStartSource={id:null,name:"boundary center fallback"};
}

await rm(outputDir,{recursive:true,force:true});
await mkdir(outputDir,{recursive:true});
const tileIndex=[];
for (const [id,tile] of [...tiles.entries()].sort((a,b)=>a[0].localeCompare(b[0]))) {
  const file=`${id}.json`;
  await writeFile(path.join(outputDir,file),JSON.stringify(tile),"utf8");
  tileIndex.push({
    id,file,
    tx:tile.tx,tz:tile.tz,
    roads:tile.roads.length,
    buildings:tile.buildings.length,
    pois:tile.pois.length,
    green_areas:tile.green_areas.length
  });
}
const index={
  project:"CIA TRAFFIC 3D",
  dataset:"central-sidoarjo-game-tiles",
  version:1,
  built_at:new Date().toISOString(),
  boundary:{
    osm_relation_id:manifest.boundary.osm_relation_id,
    name:manifest.boundary.name,
    admin_level:manifest.boundary.admin_level,
    bbox:[minLon,minLat,maxLon,maxLat],
    origin:[originLon,originLat],
    coordinate_system:"local equirectangular meters from boundary center"
  },
  tile_size_m:tileSize,
  player_start:playerStart,
  player_start_source:playerStartSource,
  landmarks:landmarks.sort((a,b)=>a.name.localeCompare(b.name)),
  totals:{
    tiles:tileIndex.length,
    road_features:roadCount,
    building_polygons:buildingCount,
    named_pois:poiCount,
    green_areas:greenCount
  },
  source:{
    data:"OpenStreetMap",
    license:"ODbL 1.0",
    attribution:"© OpenStreetMap contributors",
    raw_manifest:"../../../data/generated/manifest.json"
  },
  tiles:tileIndex
};
await writeFile("public/data/city-index.json",JSON.stringify(index,null,2),"utf8");
console.log(JSON.stringify({totals:index.totals,start:index.player_start,files_written:tileIndex.length+1},null,2));
