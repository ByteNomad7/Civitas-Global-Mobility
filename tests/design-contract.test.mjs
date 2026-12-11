import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const manifest=JSON.parse(readFileSync(new URL('../design/routes.json',import.meta.url),'utf8'));
test('route IDs and paths are unique',()=>{for(const key of ['id','path'])assert.equal(new Set(manifest.routes.map(r=>r[key])).size,manifest.routes.length)});
test('all private production routes and sign-in disabled',()=>{for(const r of manifest.routes.filter(r=>r.audience!=='public'||r.id==='signin'))assert.equal(r.enabled,false);assert.equal(manifest.commercialEnabled,false)});
test('existing preview targets exist',()=>{for(const r of manifest.routes.filter(r=>r.preview))assert.ok(existsSync(new URL('../'+r.preview,import.meta.url)))});
test('four initial countries and two languages',()=>{assert.equal(manifest.countries.length,4);assert.deepEqual(manifest.locales,['en','fr'])});
