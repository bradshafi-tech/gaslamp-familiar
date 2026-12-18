# World ground textures

Tileable PNGs for open-world ground.

| File | Purpose |
|------|---------|
| `grass_repeat.png` | Main hub meadow albedo (512, multi-octave greens + dirt flecks) |
| `grass_normal.png` | Matching normal map for ground relief lighting |
| `dirt_path.png` | Optional path/plaza dirt (future) |

**Style:** Soft OSRS/meadow — mottled greens, dirt wear, tiny flecks. Client uses linear mipmaps + anisotropy (not nearest Minecraft pixels).

Regenerate:

```text
node scripts/make-grass-ground.mjs
```

After adding files:

```text
git add client/public/textures/world/
npm run deploy:kick
```
