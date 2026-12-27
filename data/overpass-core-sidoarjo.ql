/*
 CIA TRAFFIC 3D — Kecamatan Sidoarjo OSM extraction template

 Indonesia OSM convention:
   admin_level=6 -> Kecamatan
   admin_level=7 -> Desa/Kelurahan

 Resolve the district relation first. Its OSM polygon is provisional and must be
 compared with the current Sidoarjo Geoportal boundary before production.
 Replace RELATION_ID only with a verified Kecamatan Sidoarjo relation ID.
*/

[out:json][timeout:180];

relation(RELATION_ID)->.district;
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
out body geom;
