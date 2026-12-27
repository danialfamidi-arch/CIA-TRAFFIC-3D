/*
 CIA TRAFFIC 3D — central Sidoarjo OSM extraction template
 IMPORTANT:
 - Run only after confirming the central BWP/locality boundaries.
 - The locality-name list is a discovery aid based on the RDTR map, not a substitute
   for the official BWP polygon.
 - Review returned boundary relations and manually clip to the official BWP boundary.
 - OSM data is ODbL; preserve OSM IDs and attribution.
*/

[out:json][timeout:180];

(
  area["boundary"="administrative"]
      ["name"~"^(Magersari|Sidokumpul|Lemahputro|Pekauman|Sidokare|Sidodadi|Bulusidokare|Pucang|Gebang|Bluru Kidul|Sekardangan|Rangkahkidul|Puncanganom|Jati|Suko|Lebo|Banjarbendo|Cemengkalang)$"]
      ->.central_localities;
);

(
  way["highway"](area.central_localities);
  way["building"](area.central_localities);
  relation["building"](area.central_localities);
  way["railway"](area.central_localities);
  way["waterway"](area.central_localities);
  way["leisure"~"^(park|garden|playground)$"](area.central_localities);
  way["landuse"~"^(residential|commercial|retail|industrial|grass|recreation_ground)$"](area.central_localities);
  node["amenity"](area.central_localities);
  node["tourism"](area.central_localities);
  node["historic"](area.central_localities);
);

out body geom;
