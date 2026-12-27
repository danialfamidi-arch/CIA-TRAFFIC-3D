#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import osmtogeojson from "osmtogeojson";

const endpoints = [
  process.env.OVERPASS_URL,
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.nchc.org.tw/api/interpreter"
].filter(Boolean);

const outDir = "data/generated";
const userAgent = "CIA-TRAFFIC-3D/0.1 (+https://github.com/danialfamidi-arch/CIA-TRAFFIC-3D)";
const districtNamePattern = /^(Sidoarjo|Kecamatan Sidoarjo)$/i;

async function requestOverpass(query, label) {
  const errors = [];
  for (const endpoint of [...new Set(endpoints)]) {
    try {
      console.log(`[Overpass] ${label}: ${endpoint}`);
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded;charset=UTF-8",
          "user-agent": userAgent
        },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(240_000)
      });
      if (!response.ok) {
        const body = (await response.text()).slice(0, 500);
        throw new Error(`HTTP ${response.status}: ${body}`);
      }
      const json = await response.json();
      if (!Array.isArray(json.elements)) {
        throw new Error("Overpass response has no elements array");
      }
      return json;
    } catch (error) {
      errors.push(`${endpoint}: ${error.message}`);
    }
  }
  throw new Error(`All Overpass endpoints failed for ${label}:\n${errors.join("\n")}`);
}

// Indonesia OSM convention: admin_level=6 is Kecamatan; admin_level=7 is village.
const discoverQuery = `[out:json][timeout:90];
relation["boundary"="administrative"]
        ["admin_level"="6"]
        ["name"~"^(Sidoarjo|Kecamatan Sidoarjo)$",i];
out tags center;`;

const discover = await requestOverpass(discoverQuery, "resolve Kecamatan Sidoarjo boundary");
const candidates = discover.elements.filter((item) =>
  item.type === "relation" &&
  item.tags?.boundary === "administrative" &&
  item.tags?.admin_level === "6" &&
  districtNamePattern.test(item.tags?.name ?? "")
);

if (candidates.length !== 1) {
  const summary = discover.elements.map((item) => ({
    id: item.id,
    type: item.type,
    name: item.tags?.name,
    admin_level: item.tags?.admin_level,
    boundary: item.tags?.boundary,
    center: item.center
  }));
  throw new Error(
    "Could not resolve exactly one Kecamatan Sidoarjo boundary relation at admin_level=6. " +
    "No fallback to a village boundary, Kabupaten boundary, or guessed bounding box is allowed. " +
    JSON.stringify(summary)
  );
}

const district = candidates[0];
console.log(`[Boundary] Selected OSM relation ${district.id}: ${district.tags.name} (admin_level=6)`);

const dataQuery = `[out:json][timeout:240];
relation(${district.id})->.district;
.district map_to_area -> .district_area;
(
  .district;
  nwr["highway"](area.district_area);
  nwr["building"](area.district_area);
  nwr["shop"](area.district_area);
  nwr["railway"](area.district_area);
  nwr["waterway"](area.district_area);
  nwr["leisure"~"^(park|garden|playground|sports_centre)$"](area.district_area);
  nwr["landuse"~"^(residential|commercial|retail|industrial|grass|recreation_ground)$"](area.district_area);
  nwr["amenity"](area.district_area);
  nwr["tourism"](area.district_area);
  nwr["historic"](area.district_area);
  nwr["natural"](area.district_area);
  nwr["public_transport"](area.district_area);
);
out body geom;`;

const osm = await requestOverpass(dataQuery, "download roads, buildings, shops and POIs");
console.log(`[Overpass] Returned ${osm.elements.length} OSM elements`);

// flatProperties makes OSM tags directly available in feature.properties.
const geojson = osmtogeojson(osm, { flatProperties: true });
if (!geojson || geojson.type !== "FeatureCollection" || !Array.isArray(geojson.features)) {
  throw new Error("OSM-to-GeoJSON conversion did not produce a FeatureCollection");
}

const boundaryId = `relation/${district.id}`;
const boundaryFeature = geojson.features.find((feature) => feature.id === boundaryId);
if (!boundaryFeature || !boundaryFeature.geometry ||
    !["Polygon", "MultiPolygon"].includes(boundaryFeature.geometry.type)) {
  const relationInfo = osm.elements.find((item) => item.type === "relation" && item.id === district.id);
  throw new Error(
    `District relation ${boundaryId} was found, but its polygon geometry was not returned. ` +
    `Relation members: ${relationInfo?.members?.length ?? 0}. The script will not substitute a bounding box.`
  );
}

function tagsOf(feature) {
  const properties = feature.properties ?? {};
  if (properties.tags && typeof properties.tags === "object") return properties.tags;
  return properties;
}

const count = (predicate) => geojson.features.filter((feature) => predicate(tagsOf(feature))).length;
const counts = {
  total_features: geojson.features.length,
  roads: count((tags) => Boolean(tags.highway)),
  buildings: count((tags) => Boolean(tags.building)),
  shops: count((tags) => Boolean(tags.shop)),
  rail: count((tags) => Boolean(tags.railway)),
  waterways: count((tags) => Boolean(tags.waterway)),
  parks_and_leisure: count((tags) => Boolean(tags.leisure)),
  amenities: count((tags) => Boolean(tags.amenity)),
  tourism: count((tags) => Boolean(tags.tourism)),
  historic: count((tags) => Boolean(tags.historic))
};

if (counts.roads === 0 || counts.buildings === 0) {
  const diagnostic = geojson.features.slice(0, 5).map((feature) => ({
    id: feature.id,
    property_keys: Object.keys(feature.properties ?? {}),
    properties_sample: feature.properties
  }));
  throw new Error(
    "The extract returned no roads or no building footprints. " +
    "Counts: " + JSON.stringify(counts) +
    " Feature diagnostics: " + JSON.stringify(diagnostic)
  );
}

await mkdir(outDir, { recursive: true });
await writeFile(
  `${outDir}/central-sidoarjo.geojson`,
  JSON.stringify(geojson),
  "utf8"
);
await writeFile(
  `${outDir}/central-sidoarjo-boundary.geojson`,
  JSON.stringify({ type: "FeatureCollection", features: [boundaryFeature] }),
  "utf8"
);

const manifest = {
  project: "CIA TRAFFIC 3D",
  dataset: "central-sidoarjo-osm-base",
  version: 1,
  retrieved_at: new Date().toISOString(),
  coverage: "Kecamatan Sidoarjo administrative district; provisional OSM boundary",
  boundary: {
    source: "OpenStreetMap administrative relation",
    osm_relation_id: district.id,
    name: district.tags.name,
    admin_level: district.tags.admin_level,
    geometry_type: boundaryFeature.geometry.type,
    official_geoportal_crosscheck: "pending"
  },
  data_source: "OpenStreetMap via Overpass API",
  license: "Open Database License (ODbL) 1.0",
  attribution: "© OpenStreetMap contributors",
  output_crs: "EPSG:4326",
  counts,
  warnings: [
    "OSM boundary is provisional and must be compared with the current Sidoarjo Geoportal boundary before production acceptance.",
    "OSM building footprints do not guarantee complete coverage or correct building heights.",
    "No Google Maps or Street View imagery is copied into this dataset.",
    "Shop facade photographs and detailed landmark models require separately documented image/asset rights."
  ]
};

await writeFile(`${outDir}/manifest.json`, JSON.stringify(manifest, null, 2), "utf8");
console.log(JSON.stringify({ boundary: manifest.boundary, counts, output: outDir }, null, 2));
