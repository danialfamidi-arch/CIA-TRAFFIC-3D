# Geographic sources and licensing

## Current planning-law reference

1. **Perda Kabupaten Sidoarjo No. 4 Tahun 2024**, Rencana Tata Ruang Wilayah Kabupaten Sidoarjo Tahun 2024–2044. It is listed as in force and expressly revokes Perda No. 1 Tahun 2019 (the former RDTR BWP Sidoarjo 2019–2039).
   - BPK regulation record: https://peraturan.bpk.go.id/Details/296201/perda-kab-sidoarjo-no-4-tahun-2024
   - Official Sidoarjo JDIH record: https://jdih.sidoarjokab.go.id/dokumen/1855-1855-perda-004-2024
   - Official JDIH PDF: https://jdih.sidoarjokab.go.id/filePeraturan/PERDA/2024/PERDA_DP2CKTR_004_2024.pdf
2. **Perda Kabupaten Sidoarjo No. 1 Tahun 2019**, former RDTR BWP Sidoarjo 2019–2039. Historical context only; it was revoked by Perda No. 4 Tahun 2024 and must not be treated as the currently effective RDTR boundary.
   - BPK record: https://peraturan.bpk.go.id/Details/121645/perda-kab-sidoarjo-no-1-tahun-2019
   - Historical JDIH PDF: https://jdih.sidoarjokab.go.id/filePeraturan/PERDA/2019/PERDA_HUKUM_001_2019.pdf

## Official geospatial references

- **Geoportal Sidoarjo** — official geospatial portal describing its GIS web services and shareable geospatial information: https://www.geoportal.sidoarjokab.go.id/
- Geoportal catalogue: https://www.geoportal.sidoarjokab.go.id/catalogue/
- Geoportal developer information: https://www.geoportal.sidoarjokab.go.id/developer/
- Open Data Sidoarjo "Peta desa" dataset: https://opendata.sidoarjokab.go.id/id/dataset/peta-desa
- Open Data Sidoarjo "Data SHP Peta Dasar": https://opendata.sidoarjokab.go.id/id/dataset/data-shp-peta-dasar

Important: the cited Open Data Sidoarjo XLS resources show "No License Provided". Do not redistribute or merge them into the game until reuse permission or a compatible license is documented. The Geoportal documents GIS services (WMS/WFS/WCS/CSW), but a specific layer/service URL and its reuse terms still must be validated before treating it as the accepted source polygon.

## OpenStreetMap

- Main map: https://www.openstreetmap.org/
- Copyright and license: https://www.openstreetmap.org/copyright
- OSM Foundation attribution guidance: https://osmfoundation.org/wiki/Licence/Attribution_Guidelines
- Overpass API language guide: https://wiki.openstreetmap.org/wiki/Overpass_API/Language_Guide

OpenStreetMap data is licensed under the Open Database License (ODbL). Preserve OSM IDs and source metadata, show visible attribution in-game, and provide the applicable ODbL notice for OSM-derived databases.

Suggested in-game attribution:
"Map data © OpenStreetMap contributors — ODbL"

## Imagery and 3D asset rights

Do not extract Google Maps or Street View imagery for building textures or 3D reconstruction without express permission/license. Prefer original photos with documented permission, public-domain/compatible licensed imagery, or original procedural materials. Keep a per-asset record of author, source URL, license, and permission.

## Provenance for every generated dataset

Each generated package must include:
- retrieval timestamp (UTC);
- source service and query;
- selected boundary relation/layer ID;
- source CRS and output CRS;
- license and attribution;
- feature counts by layer;
- validation warnings and any known omissions.
