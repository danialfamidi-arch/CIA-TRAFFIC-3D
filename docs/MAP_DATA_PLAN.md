# CIA TRAFFIC 3D — V1 Central Sidoarjo Map Plan

## V1 coverage decision

V1 covers **Kecamatan Sidoarjo** as the practical administrative extent for the user's requested central Sidoarjo map. It is not the whole Kabupaten Sidoarjo. The boundary is provisionally selected from OpenStreetMap (OSM) and must be cross-checked against the current Sidoarjo Geoportal before production acceptance.

The 2019 RDTR BWP Sidoarjo is historical planning context only: Perda Kabupaten Sidoarjo No. 4 Tahun 2024 revoked Perda No. 1 Tahun 2019. Use the 2024–2044 RTRW and current government GIS data for present-day legal planning checks.

## Critical administrative-level convention

For Indonesia in OSM, **admin_level=6 is Kecamatan** and **admin_level=7 is Desa/Kelurahan**. The resolver and query must use admin_level=6 for Kecamatan Sidoarjo. A level-7 relation must never be treated as the district boundary.

## Boundary and validation rules

1. Search for exactly one OSM administrative relation named "Sidoarjo" or "Kecamatan Sidoarjo", tagged boundary=administrative and admin_level=6.
2. Fail closed if no unique relation is returned. Never silently select a village, the Kabupaten boundary, or an invented bounding box.
3. The OSM relation is a provisional working boundary, not a certified government boundary. Compare it with the latest official Sidoarjo Geoportal layer before production.
4. Store any accepted official polygon under `data/source/` with source URL, retrieval date, publisher, license, CRS and checksum.
5. Convert a copy to WGS84 (EPSG:4326) for OSM extraction while retaining original CRS metadata.
6. Query/clip road, building, shop, rail, waterway, land-use, park and POI layers to the selected district polygon.

## Geographic layers

| Layer | Source | Required information |
|---|---|---|
| Boundary | OSM level-6 relation, checked against official Geoportal | relation/layer ID, source date, CRS |
| Roads | OpenStreetMap | OSM ID, highway, name, lanes, surface, width, oneway |
| Buildings | OpenStreetMap footprints | OSM ID, building type, levels, height, name |
| Shops | OSM shop tags and separately licensed imagery | OSM ID, shop type, name, facade-image rights |
| Rail | OpenStreetMap | OSM ID, railway type, name |
| Waterways | OSM / compatible official GIS | OSM ID, waterway type, name |
| Parks and land use | OSM / compatible official GIS | OSM ID, landuse/leisure, name |
| POIs | OSM and independently verified sources | name, category, coordinates, verification status |

## City fidelity rules

- Preserve real road centerlines, intersections, blocks and building footprints when supported by source data.
- Use recorded building levels/heights where available. Estimated heights must be labelled as estimated.
- Verify landmark placement against official/authorized references.
- Use shop-front photography only where the photographer/rightsholder grants permission or the license explicitly permits game reuse.
- Do not copy Google Maps or Street View imagery into textures or use it to reconstruct buildings unless a specific license/permission expressly allows this.
- Every feature must carry provenance and a status: `verified`, `estimated`, or `placeholder`.

## Android world streaming

- Begin with a 500 m spatial grid, then tune tile size after profiling.
- Load nearby tiles and release distant ones.
- Instance repeated street furniture, trees and lamps.
- Use LODs, occlusion and separate simplified collision meshes.
- Keep source GIS files separate from optimized game meshes.

## Delivery phases

1. **V1-A Boundary:** resolve the level-6 district relation; compare with the current official Geoportal boundary.
2. **V1-B Base geography:** extract roads, buildings, shops, rail, waterways, parks and POIs.
3. **V1-C Verification:** review road connectivity, major intersections and landmark locations.
4. **V1-D 3D city:** generate terrain, road surfaces, sidewalks, buildings, signs and street furniture.
5. **V1-E Landmark detail:** model Alun-Alun Sidoarjo, Monumen Jayandaru, Masjid Agung, Stasiun Sidoarjo and other verified landmarks.
6. **V1-F Optimization:** tile streaming, LOD, occlusion, texture compression and Android profiling.
7. **V1-G Acceptance:** check geometry coverage, source licensing, visual fidelity and performance.

## Current status

The repository contains the extraction script, source/POI documentation and a manual GitHub Actions workflow. The map has not yet been extracted or validated. OSM footprints do not guarantee complete buildings or measured heights, and a complete photorealistic reconstruction is not yet available.
