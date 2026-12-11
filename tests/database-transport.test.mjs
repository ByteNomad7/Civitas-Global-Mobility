import test from 'node:test';
import assert from 'node:assert/strict';
import {createDatabaseTransport} from '../server/database-transport.mjs';
const claims={sub:'00000000-0000-4000-8000-000000000001',session_id:'00000000-0000-4000-8000-000000000002',aal:'aal2',role:'authenticated'};
function fixture(fail=false){const calls=[];const conn={async query(sql,params){calls.push([sql,params]);if(sql.startsWith('SELECT civitas_private.')){if(fail)throw new Error('database failure');return {rows:[{value:42}]}}return {rows:[]}},release(destroy){calls.push(['release',destroy])}};return {calls,pool:{async connect(){return conn}}}}
test('transport binds verified owner and parameters, commits and releases connection',async()=>{
 const {calls,pool}=fixture();const run=createDatabaseTransport({pool,verifySession:()=>claims});
 const hostile="BR'); DROP TABLE demo_cases; --";
 assert.equal(await run({},'createCase',[claims.session_id,hostile]),42);
 assert.deepEqual(calls.find(([s])=>s.startsWith('SELECT civitas_private.')),['SELECT civitas_private.create_demo_case($1::uuid,$2::uuid,$3::text) AS value',[claims.sub,claims.session_id,hostile]]);
 assert.deepEqual(calls.at(-2),['COMMIT',undefined]);assert.deepEqual(calls.at(-1),['release',false]);
 assert.ok(calls.some(([s,p])=>s.includes('set_config')&&JSON.parse(p[0]).sub===claims.sub));
});
test('rejects unknown operations and unauthenticated requests before connection',async()=>{
 const {calls,pool}=fixture();const run=createDatabaseTransport({pool,verifySession:()=>claims});
 await assert.rejects(run({},'constructor',[]));await assert.rejects(run({},'createClient',[claims.session_id]));
 await assert.rejects(createDatabaseTransport({pool,verifySession:()=>null})({},'createClient',[]));
 assert.equal(calls.length,0);
});
test('failed operation rolls back and discards connection',async()=>{
 const {calls,pool}=fixture(true);const run=createDatabaseTransport({pool,verifySession:()=>claims});
 await assert.rejects(run({},'createClient',[]));assert.deepEqual(calls.at(-2),['ROLLBACK',undefined]);assert.deepEqual(calls.at(-1),['release',true]);
});
