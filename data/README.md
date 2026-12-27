# Central Sidoarjo map data

## Scope

The V1 game-map scope is the whole Kecamatan Sidoarjo administrative district. It is not the whole Kabupaten Sidoarjo. The boundary chosen by the extraction script is a provisional OpenStreetMap administrative relation with `admin_level=7`; it must be compared to current official Geoportal data before production release.

## Fetch the base dataset

The GitHub Actions workflow `Fetch Central Sidoarjo Map Data` can be run manually:

1. Open the repository's **Actions** tab.
2. Select **Fetch Central Sidoarjo Map Data**.
3. Press **Run workflow**.
4. Keep "Commit generated data" disabled for the first run.
5. Inspect the log and download the artifact named `cia-traffic-3d-central-sidoarjo-map-data`.

The workflow creates:
- `central-sidoarjo.geojson` — extracted OSM features (roads, buildings, shops, rail, waterways, parks and POIs);
- `central-sidoarjo-boundary.geojson` — the selected district polygon;
- `manifest.json` — relation ID, retrieval timestamp, feature counts, CRS, attribution and validation warnings.

The first run is for inspection. Do not commit generated data until the boundary relation is verified and the feature counts/coverage have been reviewed. If the unique Kecamatan Sidoarjo relation cannot be resolved, the script stops rather than using a guessed bbox or the Kabupaten boundary.

## Scripts

- `scripts/fetch-central-sidoarjo.mjs` performs the Overpass extraction and OSM-to-GeoJSON conversion.
- `data/overpass-core-sidoarjo.ql` is the equivalent query template for manual inspection.

## Licensing

OSM-derived data is ODbL 1.0. Keep the attribution and license notices with every redistributed data package. This dataset does not include Google Maps or Street View images.
