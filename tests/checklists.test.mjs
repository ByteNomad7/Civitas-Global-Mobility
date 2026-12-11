import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccessGuard} from '../server/access.mjs';
import {createDemoCaseService} from '../server/case-management.mjs';
const actor=(userId='a',role='administrator')=>({userId,role,active:true,sessionValid:true,aal:'aal2'});
async function setup(){
 const run=createDemoCaseService({authorize:createAccessGuard({resolveVerifiedStaff:async x=>x})}),a=actor();
 const client=(await run(a,'client.create',{})).record;
 const c=(await run(a,'case.create',{clientId:client.id,destination:'BR'})).record;
 return {run,a,caseId:c.id};
}
test('default deny and role/session enforcement',async()=>{
 const disabled=createDemoCaseService();
 for(const cmd of ['checklist.initialize','checklist.read','checklist.transition'])assert.equal((await disabled({},cmd,{})).status,503);
 const {run,caseId}=await setup();
 for(const who of [null,actor('a','reviewer'),{...actor(),aal:'aal1'},{...actor(),sessionValid:false}])assert.equal((await run(who,'checklist.initialize',{caseId})).status,who===null?401:403);
});
test('case-scoped template, duplicate prevention, progress, optimistic concurrency and audit',async()=>{
 const {run,a,caseId}=await setup(),b=actor('b');
 assert.equal((await run(a,'checklist.read',{caseId})).status,404);
 assert.equal((await run(b,'checklist.initialize',{caseId})).status,404);
 const init=await run(a,'checklist.initialize',{caseId});
 assert.equal(init.items.length,5);
 assert.equal((await run(a,'checklist.initialize',{caseId})).status,409);
 const code=init.items[0].code;
 const move=(who,status,version)=>run(who,'checklist.transition',{caseId,code,status,version});
 assert.equal((await move(b,'in_review',1)).status,404);
 assert.equal((await run(b,'checklist.read',{caseId})).status,404);
 assert.equal((await move(a,'demo_checked',1)).status,409);
 assert.equal((await move(a,'in_review',1)).status,200);
 assert.equal((await move(a,'demo_checked',1)).status,409);
 assert.equal((await move(a,'demo_checked',2)).status,200);
 const read=await run(a,'checklist.read',{caseId});
 assert.deepEqual(read.progress,{checked:1,total:5});
 read.items[0].status='pending';
 assert.equal((await run(a,'checklist.read',{caseId})).items[0].status,'demo_checked');
 assert.equal((await move(a,'in_review',3)).status,200);
 assert.equal((await run(a,'checklist.read',{caseId})).progress.checked,0);
 assert.equal((await run(a,'workspace.read',{})).events.filter(e=>e.action.startsWith('checklist.')).length,4);
 for(const [status,version] of [['review',1],['planning',2],['closed',3]])assert.equal((await run(a,'case.transition',{id:caseId,status,version})).status,200);
 assert.equal((await move(a,'pending',4)).status,409);
 assert.equal((await run(a,'checklist.read',{caseId})).status,200);
});
test('rejects document contents, URLs, identifiers and unsupported statuses',async()=>{
 const {run,a,caseId}=await setup();
 for(const field of ['file','passportNumber','url','notes','owner'])assert.equal((await run(a,'checklist.initialize',{caseId,[field]:'synthetic'})).status,400);
 await run(a,'checklist.initialize',{caseId});
 for(const body of [{caseId,code:'unknown',status:'in_review',version:1},{caseId,code:'identity_requirements',status:'verified',version:1},{caseId,code:'identity_requirements',status:'in_review',version:0}])assert.ok([400,409].includes((await run(a,'checklist.transition',body)).status));
 assert.equal((await run(a,'document.upload',{caseId})).status,400);
});
