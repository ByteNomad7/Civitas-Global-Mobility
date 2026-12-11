import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccessGuard} from '../server/access.mjs';
import {createDemoCaseService} from '../server/case-management.mjs';
const identity=(userId='a',role='administrator')=>({userId,role,active:true,sessionValid:true,aal:'aal2'});
const setup=()=>createDemoCaseService({authorize:createAccessGuard({resolveVerifiedStaff:async request=>request})});
test('default denies every operation without an adapter',async()=>{
 const run=createDemoCaseService();
 for(const cmd of ['client.create','case.create','case.transition','workspace.read'])assert.equal((await run({},cmd,{})).status,503);
});
test('unauthenticated, inactive, low assurance and other roles denied',async()=>{
 const run=setup();
 for(const who of [null,identity('a','reviewer'),{...identity(),active:false},{...identity(),aal:'aal1'},{...identity(),sessionValid:false}])assert.equal((await run(who,'client.create',{})).status,who===null?401:403);
});
test('synthetic lifecycle, stale versions, closed terminal, ownership and audit',async()=>{
 const run=setup(),a=identity(),b=identity('b');
 const client=(await run(a,'client.create',{})).record;
 assert.equal((await run(b,'case.create',{clientId:client.id,destination:'BR'})).status,404);
 const c=(await run(a,'case.create',{clientId:client.id,destination:'BR'})).record;
 assert.equal(c.status,'draft');
 assert.equal((await run(b,'case.transition',{id:c.id,status:'review',version:1})).status,404);
 assert.equal((await run(a,'case.transition',{id:c.id,status:'closed',version:1})).status,409);
 for(const [status,version] of [['review',1],['planning',2],['closed',3]])assert.equal((await run(a,'case.transition',{id:c.id,status,version})).record.status,status);
 assert.equal((await run(a,'case.transition',{id:c.id,status:'review',version:1})).status,409);
 assert.equal((await run(a,'case.transition',{id:c.id,status:'review',version:4})).status,409);
 const view=await run(a,'workspace.read',{});
 assert.equal(view.events.length,5);assert.equal(view.cases[0].version,4);assert.equal(Object.hasOwn(view.cases[0],'owner'),false);
 const other=await run(b,'workspace.read',{});assert.deepEqual(other.cases,[]);assert.deepEqual(other.clients,[]);assert.deepEqual(other.events,[]);
 view.cases[0].status='draft';assert.equal((await run(a,'workspace.read',{})).cases[0].status,'closed');
});
test('rejects personal data, unknown keys, invalid destination and commands',async()=>{
 const run=setup(),a=identity();
 for(const body of [null,[],{name:'example'},{email:'example.invalid'},{owner:'b'}])assert.equal((await run(a,'client.create',body)).status,400);
 const client=(await run(a,'client.create',{})).record;
 for(const body of [{clientId:client.id,destination:'XX'},{clientId:client.id,destination:'BR',notes:'text'}])assert.equal((await run(a,'case.create',body)).status,400);
 assert.equal((await run(a,'payment.create',{})).status,400);
});
