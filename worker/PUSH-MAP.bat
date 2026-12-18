@echo off
cd /d "%~dp0"
call npx wrangler d1 execute victorian-adventure --remote --json --command "SELECT layout_json FROM world_layout WHERE id='player'" > old-world1-backup.json
node -e "const fs=require('fs'),obj=JSON.parse(fs.readFileSync('map-layout.json','utf8'));obj.updatedAt=Date.now();const m=JSON.stringify(obj).replace(/'/g,\"''\"),p=[];for(let i=0;i<m.length;i+=80000)p.push(m.slice(i,i+80000));fs.writeFileSync('push-map.sql',[`INSERT INTO world_layout(id,layout_json,updated_at,published_by)VALUES('player','${p[0]}',${Date.now()},'admin')ON CONFLICT(id)DO UPDATE SET layout_json=excluded.layout_json,updated_at=excluded.updated_at,published_by=excluded.published_by;`,...p.slice(1).map(c=>`UPDATE world_layout SET layout_json=layout_json||'${c}' WHERE id='player';`)].join(' '))"
call npx wrangler d1 execute victorian-adventure --remote --yes --file=push-map.sql
call npm run live-update
timeout /t 60 /nobreak
call npm run deploy:now
pause


