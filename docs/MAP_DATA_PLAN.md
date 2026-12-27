# CIA TRAFFIC 3D — V1 Central Sidoarjo Map Plan

## V1 coverage decision

V1 is **the whole central urban area of Sidoarjo**, not the entire Kabupaten Sidoarjo. The authoritative planning reference is the RDTR for Bagian Wilayah Perkotaan (BWP) Sidoarjo 2019–2039, especially its area-scope map and road-network plan (Perda Kabupaten Sidoarjo No. 1 Tahun 2019).

The RDTR map names central urban localities including Magersari, Sidokumpul, Lemahputro, Pekauman, Sidokare, Sidodadi, Bulusidokare, Pucang, Gebang, Bluru Kidul, Sekardangan, Rangkahkidul, Puncanganom, Jati, Suko, Lebo, Banjarbendo, Cemengkalang and nearby areas. This is a **planning locality checklist**, not a claim that every listed locality is wholly inside the final game boundary.

## Geographic boundary rule

1. Obtain the official BWP Sidoarjo boundary polygon from the Sidoarjo Geoportal or digitize it from an authoritative government GIS layer.
2. Verify its coordinate reference system and convert working geometry to WGS84 (EPSG:4326) for OSM extraction.
3. Keep the original authoritative boundary file and its metadata in `data/source/`; record download date, publisher, license and checksum.
4. Clip roads, buildings, waterways, railways, landuse and POIs to the verified BWP polygon.
5. Do not substitute a Kabupaten-wide boundary or an invented bounding box for the BWP boundary.
6. If the official boundary service cannot be downloaded, mark coverage as provisional and do not describe the map as complete.

## Data layers

| Layer | Source / method | Required fields |
|---|---|---|
| Boundary | Official Sidoarjo Geoportal / RDTR BWP Sidoarjo | source, source_date, CRS |
| Roads | OpenStreetMap | osm_id, highway, name, surface, lanes, width, oneway |
| Buildings | OpenStreetMap building footprints | osm_id, building, levels, height, name |
| Rail | OpenStreetMap | osm_id, railway, name |
| Waterways | OpenStreetMap / verified government data | osm_id, waterway, name |
| Land use / parks | OpenStreetMap and compatible official data | osm_id, landuse/leisure, name |
| POIs / landmarks | OSM plus independently verified official sources | name, category, source, verification_status |
| Shop facades | Original photos with permission, or assets with explicit reuse license | image, photographer, license, permission |

## Real-world fidelity rules

- Preserve real road alignments, intersections, block shapes and building footprints where source data supports them.
- Generate 3D massing from footprints; use measured height/levels when available. Never invent exact heights and label them as measured.
- Use photo references only where the photographer/rightsholder grants permission or the license explicitly allows game use.
- Google Maps / Street View imagery is not an asset source for copying textures or reconstructing buildings unless a specific license/permission expressly permits that use.
- Mark each feature as `verified`, `estimated`, or `placeholder`; keep confidence and source provenance.

## Game streaming / performance

- Split the BWP into spatial tiles (initial target: 500 m grid; tune after profiling).
- Load nearby tiles and unload distant tiles.
- Use instancing for repeated street furniture and vegetation.
- Use LODs and collision meshes separate from render meshes.
- Keep road centerlines and building footprints as source data; generate optimized game meshes as derived build artifacts.

## Delivery phases

1. **V1-A Boundary:** acquire and validate the official BWP polygon.
2. **V1-B Base geography:** import OSM roads, buildings, rail, waterways, parks and POIs; preserve OSM IDs and attribution.
3. **V1-C Verification:** compare major roads and landmark placement against official sources and field/photo references that may legally be used.
4. **V1-D 3D city:** generate terrain, road surfaces, building massing, sidewalks, signs and street furniture.
5. **V1-E Landmark detail:** model Alun-Alun Sidoarjo, Monumen Jayandaru, Masjid Agung and verified central-city landmarks.
6. **V1-F Optimization:** tile streaming, LOD, occlusion, texture compression and Android profiling.
7. **V1-G Acceptance:** check road connectivity, landmark locations, missing building coverage, attribution and device performance.

## Known limitations at repository initialization

No authoritative BWP polygon, OSM extract, building-footprint dataset or licensed facade-photo collection has yet been committed. The files in this initial setup define the data model and extraction plan; they are not a completed 100%-accurate city dataset.
