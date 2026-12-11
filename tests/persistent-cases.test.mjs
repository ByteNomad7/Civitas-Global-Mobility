import test from 'node:test';
import assert from 'node:assert/strict';
import {createPersistentCaseService} from '../server/persistent-cases.mjs';
const owner='00000000-0000-4000-8000-000000000001',id='00000000-0000-4000-8000-000000000002';
const authorize=async()=>({ok:true,role:'administrator',userId:owner});
test('persistent boundary refuses unconfigured runtime and forged fields',async()=>{
 assert.equal((await createPersistentCaseService()({},'client.create',{})).status,503);
 const run=createPersistentCaseService({authorize});
 assert.equal((await run({},'client.create',{})).status,503);
 assert.equal((await run({},'client.create',{ownerId:id})).status,400);
 assert.equal((await run({},'case.create',{clientId:id,destination:'XX'})).status,400);
});
test('persistent service passes verified owner and validates adapter responses',async()=>{
 const calls=[];const run=createPersistentCaseService({authorize,repository:{createClient:async(...a)=>{calls.push(a);return id},createCase:async(...a)=>{calls.push(a);return id},transitionCase:async(...a)=>{calls.push(a);return 2}}});
 assert.equal((await run({},'client.create',{})).record.id,id);
 assert.equal((await run({},'case.create',{clientId:id,destination:'BR'})).status,200);
 assert.equal((await run({},'case.transition',{id,status:'review',version:1})).record.version,2);
 assert.deepEqual(calls,[[owner],[owner,id,'BR'],[owner,id,'review',1]]);
 assert.equal((await run({},'case.transition',{id,status:'review',version:2})).status,503);
});
test('persistent service maps safe errors without exposing database internals',async()=>{
 for(const [code,status] of [['42501',403],['P0002',404],['22023',400],['40001',409],['unknown',503]]){
 const run=createPersistentCaseService({authorize,repository:{createClient:async()=>{throw Object.assign(new Error('private database detail'),{code})}}});
 assert.deepEqual(await run({},'client.create',{}),{ok:false,status});
 }
});
