# CIA TRAFFIC 3D — GDevelop edition

Editable native project: `CIA-TRAFFIC-3D.json`.

Open https://editor.gdevelop.io/ in Chrome, download this repository as a ZIP, then open/import `gdevelop/CIA-TRAFFIC-3D.json`. Keep the `assets` folder beside it and preview in landscape orientation.

First migration base: native GDevelop 3D project, original low-poly motorcycle GLB, 3D driving physics scaffold, third-person camera, mobile steering/throttle/brake, and keyboard mapper.

The former Three.js source and Sidoarjo GIS dataset are retained for rollback. The streamed OpenStreetMap city, Sidoarjo landmarks, Santa NPC, traffic AI, missions, and Career/Free Ride/Endless/Delivery modes are not fully ported yet; see `MIGRATION-STATUS.txt`.

Starter textures and traffic-cone model are based on the official GDevelop 3D Driving example:
https://github.com/GDevelopApp/GDevelop-examples/tree/main/examples/starting-3d-driving
