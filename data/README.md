# Central Sidoarjo map data

## Scope

V1 uses Kecamatan Sidoarjo as the practical administrative extent, not the whole Kabupaten Sidoarjo. For Indonesia in OpenStreetMap, admin_level=6 means Kecamatan and admin_level=7 means Desa/Kelurahan.

The extraction script requires exactly one boundary relation named "Sidoarjo" or "Kecamatan Sidoarjo", tagged boundary=administrative and admin_level=6. It refuses to substitute a village, regency boundary or guessed bounding box. OSM boundary must be cross-checked against current official Sidoarjo Geoportal data before production use.

## Run the extraction

The GitHub Actions workflow **Fetch Central Sidoarjo Map Data** is configured for both repository updates and manual runs. After a workflow run, open its summary and download the artifact:

- `central-sidoarjo.geojson` — roads, building footprints, shops, rail, waterways, parks and POIs;
- `central-sidoarjo-boundary.geojson` — selected district polygon;
- `manifest.json` — relation ID, retrieval time, feature counts, CRS, attribution and warnings.

The first dataset is provisional; inspect the boundary, feature counts, major roads and building coverage before scene production.

## Script

- `scripts/fetch-central-sidoarjo.mjs` fetches OSM via Overpass and converts it to GeoJSON.
- `data/overpass-core-sidoarjo.ql` is the equivalent query template.

## License

OSM-derived data is ODbL 1.0. Preserve attribution and the applicable license notices in every distributed data package. The dataset does not contain Google Maps or Street View imagery.