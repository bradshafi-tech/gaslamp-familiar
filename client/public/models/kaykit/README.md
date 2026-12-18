# KayKit assets (building + housing)

Gaslamp ships Adventurers character kits under `characters/kaykit/`.
Player **housing** + the map editor use packs under this folder.

## Installed packs (CC0 free tiers)

| Pack | Path | Notes |
|------|------|-------|
| City Builder Bits | `city-builder/Assets/gltf/` | Houses / roads |
| Furniture Bits | `furniture/addons/.../Assets/gltf/` | Interiors |
| Halloween Bits | `halloween-bits/addons/.../Assets/gltf/` | Seasonal |
| Restaurant Bits | `restaurant/addons/.../Assets/gltf/` | Kitchen / food |
| Space Base Bits | `space-base/addons/.../Assets/gltf/` | Sci-fi modules |
| Prototype / Block Bits | `block-bits/addons/.../Assets/gltf/` | Prototype blocks |
| Dungeon Pack (classic) | `dungeon/` | Walls / props |
| Dungeon Remastered | `dungeon-remastered/` | Remaster meshes |
| Forest Nature | `forest/` | Trees / rocks |
| Holiday Bits | `holiday/` | Xmas props |

**~1047** furniture catalogue entries are generated into
`client/src/content/furniture-catalog.generated.ts`.

## Missing / paid drop-ins

If you buy SOURCE/EXTRA from [Kay Lousberg](https://kaylousberg.com/game-assets):

- Resource Bits → `resource-bits/`
- Any EXTRA texture variants → keep next to the free glTFs

Then re-run the catalogue generator (node one-liner in agent history / `housing.ts` comment).

## License

Free packs are **CC0** (Kay Lousberg). Paid SOURCE packs follow the license bundled with your purchase.
Credit appreciated but not required for CC0.
