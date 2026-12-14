# Open-world scenery pass-over

Scope: hub ground / trees / rocks / grass / bushes. **Not** characters or mobs.

## Live update

```bash
npm run deploy:kick
```

Builds the client, deploys Cloudflare Worker + assets, then kicks players with a ~60s in-game refresh (`worker/scripts/live-update.mjs`).

Local preview: `npm run dev`

## Hotspots

| What | Problem | Edit |
|------|---------|------|
| Ground | Was flat solid color | `client/src/game/world3d.ts` + `client/public/textures/world/grass_repeat.png` |
| Trees | One variant + hard tint | `client/src/content/kaykit-assets.ts` (`TREE_MODEL_VARIANTS`, `WORLD_TREE_OVERRIDE`) |
| Rocks / bushes / grass | Underused KayKit pack | Drop GLBs in `client/public/models/world/` or improve `kaykit/forest/` |
| Paths | Same material as grass | Add `dirt_path.png` later |

## Blender

See [`client/public/models/world/README.md`](client/public/models/world/README.md).

GitHub: `https://github.com/bradshafi-tech/gaslamp-familiar`

## Stock references (on disk)

- `client/public/models/kaykit/forest/` — Tree_*, Grass_*, Bush_*, Rock_*
- `client/public/models/kenney/` — rocks.glb

## After each art push

1. `git push`
2. `npm run deploy:kick`
3. Hard-refresh gaslampandtheorbs.co.uk (or wait for the 60s banner)
