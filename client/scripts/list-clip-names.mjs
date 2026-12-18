import fs from "fs";

const files = [
  "public/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_MovementBasic.glb",
  "public/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_General.glb",
  "public/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_CombatMelee.glb",
  "public/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_CombatRanged.glb",
];

for (const path of files) {
  const buf = fs.readFileSync(path);
  const text = buf.toString("latin1");
  const names = [...text.matchAll(/"([A-Za-z0-9_]{3,60})"/g)]
    .map((m) => m[1])
    .filter((n) =>
      /Idle|Walk|Run|Attack|Spell|Melee|Ranged|Bow|Chop|Mine|Hit|Death|Jump|Interact/i.test(n)
    );
  console.log("\n==", path.split("/").pop(), "==");
  console.log([...new Set(names)].join("\n"));
}
