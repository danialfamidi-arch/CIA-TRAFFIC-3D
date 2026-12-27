# CIA TRAFFIC 3D — V1 Central Sidoarjo Map Plan

## V1 coverage decision

V1 covers **the whole Kecamatan Sidoarjo administrative district** as the practical, reproducible first map extent for the user's request "seluruh pusat kota Sidoarjo". It does **not** mean the entire Kabupaten Sidoarjo. The game area is defined by the current administrative boundary relation selected from OpenStreetMap (OSM), then checked against the latest official Sidoarjo Geoportal boundary layer before it is accepted as final.

The 2019 RDTR for BWP Sidoarjo is useful as historical planning context and for identifying former planning blocks/localities, but it must **not** be cited as the currently effective legal boundary: Perda Kabupaten Sidoarjo No. 4 Tahun 2024 expressly revoked Perda No. 1 Tahun 2019. Use the 2024–2044 RTRW and current official GIS data for current planning/legal checks.

## Boundary and validation rules

1. The extraction script searches OSM for one administrative relation named "Sidoarjo" or "Kecamatan Sidoarjo" with `admin_level=7`, the expected district level in the Indonesian administrative hierarchy.
2. The script fails closed if there is no unique relation. It must not silently choose the Kabupaten boundary, use a bounding box as a substitute, or invent coordinates.
3. The selected OSM relation is an **OSM working boundary**, not a certified government boundary. Compare it with the current Sidoarjo Geoportal layer before production release.
4. Obtain and archive the matching official administrative polygon when its service URL, data date, CRS and reuse terms can be verified. Store it under `data/source/` with metadata and checksum.
5. Reproject to WGS84 (EPSG:4326) for Overpass extraction. Keep the original source CRS metadata.
6. Clip or query all roads, buildings, rail, waterways, landuse, parks and POIs to the validated district polygon.
7. If OSM does not contain a unique district boundary relation, stop and supply a verified official GeoJSON boundary as the next input.

## Data layers

| Layer | Source / method | Required fields |
|---|---|---|
| Boundary | OSM admin relation as provisional; current Sidoarjo Geoportal for authoritative check | source, source_date, CRS, relation_id |
| Roads | OpenStreetMap | osm_id, highway, name, surface, lanes, width, oneway |
| Buildings | OpenStreetMap building footprints | osm_id, building, levels, height, name |
| Shops | OpenStreetMap shop tags; facade photos only with rights | osm_id, shop, name, image_rights |
| Rail | OpenStreetMap | osm_id, railway, name |
| Waterways | OpenStreetMap / verified government data | osm_id, waterway, name |
| Land use / parks | OpenStreetMap and compatible official data | osm_id, landuse/leisure, name |
| POIs / landmarks | OSM plus independently verified official sources | name, category, source, verification_status |
| Shop facades | Original photos with permission or assets with explicit reuse license | image, photographer, license, permission |

## Real-world fidelity rules

- Preserve real road alignments, intersections, block shapes and building footprints where source data supports them.
- Generate 3D massing from footprints; use measured height/levels when available. Never label estimated height as measured.
- Match named landmarks against official/authorized references and retain provenance on every asset.
- Use photo references only where the photographer/rightsholder grants permission or the license explicitly allows game use.
- Google Maps / Street View imagery must not be copied into game textures or used as a 3D reconstruction source unless a specific license or permission expressly permits that use.
- Mark each feature as `verified`, `estimated`, or `placeholder`; keep confidence and source provenance.

## Game streaming / performance

- Split the validated district into spatial tiles (initial target: 500 m grid; tune after profiling).
- Load nearby tiles and unload distant tiles.
- Use instancing for repeated street furniture and vegetation.
- Use LODs and collision meshes separate from render meshes.
- Keep road centerlines and building footprints as source data; generate optimized game meshes as derived build artifacts.

## Delivery phases

1. **V1-A Boundary:** fetch the current Kecamatan Sidoarjo OSM admin relation; compare it with the latest official Geoportal boundary layer and record the result.
2. **V1-B Base geography:** extract roads, buildings, shops, rail, waterways, parks and POIs; preserve OSM IDs and attribution.
3. **V1-C Verification:** inspect major roads, junctions and landmark locations against official sources and photo references that may legally be used.
4. **V1-D 3D city:** generate terrain, road surfaces, building massing, sidewalks, signs and street furniture.
5. **V1-E Landmark detail:** model Alun-Alun Sidoarjo, Monumen Jayandaru, Masjid Agung, the station and other verified central-city landmarks.
6. **V1-F Optimization:** tile streaming, LOD, occlusion, texture compression and Android profiling.
7. **V1-G Acceptance:** check road connectivity, landmark locations, building coverage, attribution and device performance.

## Current implementation status

- Repository includes this plan, a POI seed registry, source notes, and an Overpass query template.
- A reproducible Node.js OSM extraction script and manual GitHub Actions workflow are being added.
- No live city extract, official government boundary polygon, verified building-height dataset, or licensed shop-facade photo set has yet been accepted into the game.
- Therefore V1 is not yet a complete or 100%-verified 3D reconstruction. The next output from the workflow is a data artifact to inspect and validate before scene generation.
