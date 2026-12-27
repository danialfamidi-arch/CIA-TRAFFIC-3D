# CIA TRAFFIC 3D

A landscape, third-person motorcycle city simulator for Android, beginning with central Sidoarjo.

## V1 map scope

The first map is planned around the whole Kecamatan Sidoarjo administrative district, not the entire Kabupaten Sidoarjo. The map pipeline starts with a provisional OpenStreetMap boundary relation and must be cross-checked against the current Sidoarjo Geoportal before production use.

## Playable prototype features now in the source

- Third-person motorcycle with landscape touch controls.
- Streamed Sidoarjo road and building tiles.
- Simplified moving traffic NPCs on mapped local roads.
- Three landmark career objectives: Masjid Agung, Kantor Pos and Lippo Plaza, where OSM POIs are present.
- OSM attribution displayed in the HUD.

The traffic behavior is a gameplay simulation, not a certified traffic model. The first map extraction and its OSM boundary still require official Geoportal comparison.

## Current repository contents

- `docs/MAP_DATA_PLAN.md` — geographic layers, fidelity rules, validation and production phases.
- `data/poi-seed.json` — initial landmark register; coordinates remain blank until verified.
- `data/overpass-core-sidoarjo.ql` — Overpass query template.
- `scripts/fetch-central-sidoarjo.mjs` — fetch OSM features and convert them to GeoJSON.
- `.github/workflows/fetch-central-sidoarjo.yml` — manually triggered map-data workflow.
- `data/SOURCES.md` — source provenance and licensing rules.

## Fetch the first map-data extract

1. Open **Actions**.
2. Select **Fetch Central Sidoarjo Map Data**.
3. Select **Run workflow**.
4. Leave **Commit generated data** off for the first run.
5. Download the artifact and inspect `manifest.json`, boundary and feature counts.

The extraction intentionally stops if it cannot resolve exactly one Kecamatan Sidoarjo administrative relation. It will not silently substitute the Kabupaten boundary or a guessed bounding box.

## Accuracy and imagery

The extracted base map is not yet a complete 3D reconstruction. OSM building footprints do not guarantee complete building coverage or verified building heights. Detailed shop fronts require original photographs with permission or assets with compatible licenses. Google Maps and Street View imagery must not be copied into game textures or used to reconstruct buildings without express permission.

## Licensing

OSM-derived data is ODbL 1.0 and requires attribution. Third-party code and assets retain their own licenses. See `data/SOURCES.md`.

## Browser preview / installable web app

The repository includes a landscape PWA manifest, SVG icon and service worker for on-demand caching of the map tiles. A GitHub Pages deployment workflow is available as a manual workflow. Before using it, enable **Settings → Pages → Build and deployment → Source: GitHub Actions** in the repository settings. The connected GitHub integration cannot create the Pages site itself (GitHub returns a permission error), so the web preview is not published yet.

## Android APK build

The repository includes a GitHub Actions workflow named **Build CIA TRAFFIC 3D Android APK**. It bundles Three.js locally, prepares the Capacitor Android project, locks the app to landscape, and builds a **debug APK**. After a successful workflow, download the artifact named `CIA-TRAFFIC-3D-Android-APK` from that workflow run. A debug APK is for testing; it is not a signed production release for Google Play.
