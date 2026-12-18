UPDATE characters
SET save_json = json_set(
  save_json,
  '$.gold', MAX(0, COALESCE(json_extract(save_json, '$.gold'), 0) - 50),
  '$.silver', COALESCE(json_extract(save_json, '$.silver'), 0) + 50
),
updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE user_id = (SELECT id FROM users WHERE lower(username) = 'brad');
SELECT u.username,
  json_extract(c.save_json, '$.gold') AS gold,
  json_extract(c.save_json, '$.silver') AS silver
FROM users u JOIN characters c ON c.user_id = u.id
WHERE lower(u.username) = 'brad';
