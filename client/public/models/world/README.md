# World scenery (Blender drop folder)

Put **enhanced** open-world meshes here. Characters / mobs stay elsewhere.

## Suggested names

| File | Used for |
|------|----------|
| `tree.glb` | VGE estate oak — all tiers (tree/oak/willow/maple via tint) |
| `tree_basic.glb` | (optional) Normal choppable override |
| `tree_oak.glb` | (optional) Oak override |
| `tree_willow.glb` | (optional) Willow override |
| `tree_maple.glb` | (optional) Maple override |
| `rock_a.glb` / `rock_b.glb` | Scatter + catalog |
| `bush_a.glb` | Scatter bushes |
| `grass_clump.glb` | Ground tufts |

Wire paths in `client/src/content/kaykit-assets.ts` → `WORLD_TREE_OVERRIDE` / scatter lists.

## Blender export

1. File → Export → **glTF 2.0** → **glTF Binary (.glb)**
2. Y-up (default glTF), Apply Modifiers on
3. Apply scale in Blender before export
4. Keep size close to KayKit trees (~1–2 m trunk before game scale)
5. Materials named `Leaf` / `Trunk` / `Rock` if you want optional tint later
6. Albedo 1024–2048 max (mobile)

## Loop

```text
git pull
# Blender → export into this folder
git add client/public/models/world/
git commit -m "art: enhance world trees/rocks"
git push
# On deploy machine:
npm run deploy:kick
```

Reference KayKit sources: `../kaykit/forest/`
