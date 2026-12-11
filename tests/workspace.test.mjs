import test from 'node:test';import assert from 'node:assert/strict';import {existsSync,readFileSync} from 'node:fs';import {modules,releaseState,gates} from '../workspace-model.mjs';
test('all module targets exist and remain noindex',()=>{for(const m of modules){const p=new URL('../'+m.path.split('#')[0],import.meta.url);assert.ok(existsSync(p));assert.match(readFileSync(p,'utf8'),/noindex,nofollow/)}});
test('all commercial features remain disabled',()=>{assert.equal(modules.length,5);assert.equal(gates.length,6);assert.ok(Object.values(releaseState()).every(v=>v===false))});
