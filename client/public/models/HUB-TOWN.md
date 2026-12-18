# Hub town map

The start area is a **hub**. Interactables (shop, bank, forge, craft, cave mouth) sit on plazas; caves / future dungeons are entered via zone portals.

## Current fallback

Plaza prop buildings (`POLY_BUILDINGS` + Kenney). Quaternius **Castle** (`starter-town.glb`) is **not** loaded at spawn — the ruined castle yard is a separate area via the Castle Mist portal.

## Sketchfab town you asked for

[Medieval fantasy town by Katydid](https://sketchfab.com/3d-models/medieval-fantasy-town-7fdfcfb0a211468ca470640be56f2d27)

### How to install (Brad)

1. Open the Sketchfab link (free download — sign in if prompted).
2. Download → choose **glTF** / **GLB** if offered.
3. If you get a `.zip`, unzip and find the `.glb` (or `.gltf` + textures).
4. Rename the main file to **`medieval-fantasy-town.glb`**.
5. Put it here:
   `client/public/models/medieval-fantasy-town.glb`
6. If the download is glTF with a textures folder, keep that folder next to the `.gltf` and we can point the loader at it — GLB (single file) is easiest.
7. Hard-refresh / redeploy. The hub loader prefers this file over `starter-town.glb`.

Workshop (furnace / craft / cook) stays on the **west open plaza** so no building mesh sits on top of those stations.
