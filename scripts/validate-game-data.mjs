import { readFile } from "node:fs/promises";

const fail = (message) => {
  console.error(`[MAP VALIDATION FAILED] ${message}`);
  process.exit(1);
};
const [indexText, manifestText, tileText] = await Promise.all([
  readFile("public/data/city-index.json", "utf8"),
  readFile("data/generated/manifest.json", "utf8"),
  readFile("public/data/tiles/-6_-7.json", "utf8")
]);
const index = JSON.parse(indexText);
const manifest = JSON.parse(manifestText);
const tile = JSON.parse(tileText);

if (!Array.isArray(index.tiles) || index.tiles.length < 100) fail("city index has too few map tiles");
if (!Array.isArray(index.landmarks) || index.landmarks.length < 3) fail("landmark registry is missing");
if (!index.player_start || !Number.isFinite(index.player_start.x) || !Number.isFinite(index.player_start.z)) {
  fail("player start coordinates are invalid");
}
for (const name of ["Masjid Agung Sidoarjo", "Kantor Pos Sidoarjo", "Lippo Plaza Sidoarjo"]) {
  if (!index.landmarks.some((item) => item.name === name)) fail(`mission destination missing: ${name}`);
}
if ((index.totals?.road_features ?? 0) <= 0) fail("road total is zero");
if ((index.totals?.building_polygons ?? 0) <= 0) fail("building total is zero");
if ((manifest.boundary?.admin_level ?? "") !== "6") fail("boundary is not marked as Kecamatan level 6");
if (!manifest.attribution?.includes("OpenStreetMap")) fail("OSM attribution missing");
if (!Array.isArray(tile.roads) || tile.roads.length === 0) fail("central tile has no roads");
if (!Array.isArray(tile.buildings) || tile.buildings.length === 0) fail("central tile has no buildings");
if (!tile.roads.some((road) => "lanes" in road && "oneway" in road && "surface" in road)) {
  fail("road lane/surface metadata missing");
}
if (!tile.pois.some((poi) => poi.name === "Alun-Alun Sidoarjo")) fail("Alun-Alun Sidoarjo POI missing from central tile");

console.log(JSON.stringify({
  status: "PASS",
  tiles: index.totals.tiles,
  roads: index.totals.road_features,
  buildings: index.totals.building_polygons,
  landmarks: index.landmarks.length,
  mission_destinations: ["Masjid Agung Sidoarjo", "Kantor Pos Sidoarjo", "Lippo Plaza Sidoarjo"],
  central_tile: { roads: tile.roads.length, buildings: tile.buildings.length, pois: tile.pois.length }
}, null, 2));
