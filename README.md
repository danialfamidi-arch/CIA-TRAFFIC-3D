# CIA TRAFFIC 3D — Web-first city simulator

CIA TRAFFIC 3D is a landscape, third-person motorcycle traffic simulator set in central Sidoarjo. The project is now **web-first**: the browser build is the review target; Android APK builds are manual and paused until the web visuals are accepted.

## Current web visual pass

- Three.js browser game with touch controls and keyboard controls.
- OSM-based streamed roads, building footprints and named POIs.
- Added facade windows, frames, shop awnings, roof trims and sidewalks to replace the original plain block appearance.
- Added broad-canopy trees with layered foliage instead of cone-shaped placeholders.
- Reworked traffic cars and motorcycle NPCs with rounded bodywork, glazing, wheel details and visible motorcycle riders.
- Added custom 3D landmark structures for the Masjid Agung and Jayandaru / Alun-Alun area.
- Added real reference photographs of Alun-Alun Sidoarjo and Masjid Agung Sidoarjo to the menu/objective presentation. These are visual references in the web UI, not Google Maps textures.
- Existing modes: Career, Free Ride, Endless Traffic and Delivery Job.

The landmark geometry is a manually modelled visual approximation, not a surveyed photogrammetry mesh. Generic building façades use generated architectural details; actual shopfront façade photographs still need separately cleared local photos. Building heights without source tags remain estimates.

## Web preview build

The GitHub Actions workflow **Build and Deploy CIA TRAFFIC 3D Web** runs on relevant source changes and can also be started manually.

It builds a static web package and uploads an artifact named **CIA-TRAFFIC-3D-WEB-PREVIEW**. This artifact is the web version and can be opened from the workflow run's Artifacts section.

For a public GitHub Pages address, the repository owner must enable Pages once in **Settings → Pages → Build and deployment → Source: GitHub Actions**. The connected GitHub integration does not currently have permission to enable the Pages setting itself, so a public URL must not be assumed until a deployment run succeeds.

## Android

The APK workflow remains available through manual **workflow_dispatch** only. No APK rebuild is triggered for routine web visual changes. Re-enable frequent APK builds only after the browser version is reviewed and accepted.

## Geographic data and limitations

The initial map covers a provisional OpenStreetMap boundary for Kecamatan Sidoarjo, not the entire Kabupaten Sidoarjo. The boundary still needs comparison with the current Sidoarjo Geoportal before production acceptance.

The map contains OpenStreetMap roads, building footprints, POIs and selected green areas. OSM footprints do not guarantee complete building coverage or verified heights. Traffic behavior is a gameplay simulation, not a certified traffic model.

## Imagery and asset licensing

Google Maps / Google Earth photorealistic 3D tiles, satellite tiles and Street View imagery must not be scraped, bulk downloaded, extracted or copied into game textures. Google Maps Platform terms restrict storing or using extracted Google content outside the service.

Current photo references:
- **Alun-Alun Sidoarjo and Jayandaru Monument** — Government of Sidoarjo photo, published via Wikimedia Commons as public domain in Indonesia: https://commons.wikimedia.org/wiki/File:Alun-alun_Sidoarjo.jpg
- **Masjid Agung Sidoarjo** — photograph by Vebra, licensed CC BY 3.0: https://commons.wikimedia.org/wiki/File:Masjid_Agung_Sidoarjo_-_panoramio.jpg. Attribution: Vebra. License: https://creativecommons.org/licenses/by/3.0/

Photo use is limited to the web UI photo panels at present. Do not interpret these as permission to extract Google imagery or to redistribute any other unlicensed building photo. Keep an asset inventory with author, source URL, license and attribution when new assets are added.

## OSM and licensing

OpenStreetMap data is licensed under ODbL 1.0. Preserve attribution in-game and the applicable ODbL notices for OSM-derived databases.

- Map data © OpenStreetMap contributors — ODbL 1.0.
- Geographic source and provenance notes: `data/SOURCES.md`.
- Map-generation plan: `docs/MAP_DATA_PLAN.md`.


## GDevelop migration (new editable project)

**Native GDevelop 3D project:** `gdevelop/CIA-TRAFFIC-3D.json`. Project assets are in `gdevelop/assets/`. Open the existing project in https://editor.gdevelop.io/ after downloading the repository ZIP.

The GDevelop base includes a custom CIA motorcycle GLB, 3D driving physics setup, third-person camera, touchscreen steering/throttle/brake controls and keyboard controls. The Three.js source and Sidoarjo geographic dataset remain in this repository as migration reference/rollback. The streamed OSM Sidoarjo city, landmarks, Santa NPC, traffic AI, missions and game modes still need full porting; see `gdevelop/MIGRATION-STATUS.txt`.
