SELECT
  instr(layout_json, '"roam":true') as first_roam,
  instr(layout_json, '"kind":"npc"') as first_npc
FROM world_layout WHERE id='player';
