# World ground textures

Drop tileable PNGs here. The hub ground looks for:

| File | Purpose |
|------|---------|
| `grass_repeat.png` | Main open-world ground albedo (repeating) |
| `dirt_path.png` | Optional path/plaza dirt (future) |

**Size:** 1024×1024 or 2048×2048, seamless tile.

Until `grass_repeat.png` exists, the client uses a procedural grass canvas texture so Low/High both have a mapped ground (not a flat grey plane).

After adding files:

```text
git add client/public/textures/world/
git commit -m "art: world ground textures"
git push
npm run deploy:kick
```
