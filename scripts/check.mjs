import {readdirSync,readFileSync,existsSync} from 'node:fs';import {spawnSync} from 'node:child_process';
for(const f of readdirSync('.').filter(f=>/\.(m?js)$/.test(f))){const r=spawnSync(process.execPath,['--check',f],{stdio:'inherit'});if(r.status!==0)process.exit(1)}
for(const f of readdirSync('.').filter(f=>f.endsWith('.html'))){const html=readFileSync(f,'utf8');if(!html.includes('noindex,nofollow'))throw Error(f+' missing noindex');for(const m of html.matchAll(/(?:src|href)="([^"]+\.(?:css|m?js))"/g)){if(!existsSync(m[1]))throw Error(f+' missing '+m[1])}}
JSON.parse(readFileSync('intelligence.json','utf8'));console.log('Static checks passed');
