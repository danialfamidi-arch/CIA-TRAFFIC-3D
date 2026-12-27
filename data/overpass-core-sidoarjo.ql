/*
 CIA TRAFFIC 3D — central Sidoarjo OSM extraction template

 First resolve one administrative relation:
   boundary=administrative
   admin_level=7
   name=Sidoarjo OR name=Kecamatan Sidoarjo

 The relation is a provisional OSM boundary, not a certified government polygon.
 Compare it with the current official Sidoarjo Geoportal boundary before production.

 Replace RELATION_ID below with the unique relation ID returned by the resolver.
 Do not use a Kabupaten boundary or an invented bbox as a substitute.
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
