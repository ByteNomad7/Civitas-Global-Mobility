import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccessGuard} from '../server/access.mjs';
import {createDemoCaseService} from '../server/case-management.mjs';
const actor=(userId='a',role='administrator')=>({userId,role,active:true,sessionValid:true,aal:'aal2'});
async function setup(){
 const run=createDemoCaseService({authorize:createAccessGuard({resolveVerifiedStaff:async x=>x}),clock:()=>new Date('2026-12-11T12:00:00Z')});
 const a=actor(),client=(await run(a,'client.create',{})).record;
 const make=async()=>(await run(a,'case.create',{clientId:client.id,destination:'BR'})).record.id;
 return {run,a,caseId:await make(),otherId:await make()};
}
const fields={priority:'high',dueDate:'2026-12-10',assignment:'case_owner'};
test('task lifecycle, deadline calculation, versioning and timeline isolation',async()=>{
 const {run,a,caseId,otherId}=await setup();
 const created=(await run(a,'task.create',{caseId,code:'case_milestone',...fields})).record;
 const change=(who,status,version,cid=caseId)=>run(who,'task.update',{caseId:cid,id:created.id,status,version,...fields});
 assert.equal((await run(a,'task.read',{caseId})).summary.overdue,1);
 assert.equal((await change(actor('b'),'in_progress',1)).status,404);
 assert.equal((await change(a,'in_progress',1,otherId)).status,404);
 assert.equal((await change(a,'completed',1)).status,409);
 assert.equal((await change(a,'in_progress',1)).status,200);
 assert.equal((await change(a,'completed',1)).status,409);
 assert.equal((await change(a,'completed',2)).status,200);
 assert.equal((await change(a,'pending',3)).status,409);
 assert.deepEqual((await run(a,'task.read',{caseId})).summary,{total:1,completed:1,overdue:0});
 assert.deepEqual((await run(a,'timeline.read',{caseId})).events.map(e=>e.action),['case.create','task.create','task.update','task.update']);
 assert.equal((await run(a,'timeline.read',{caseId:otherId})).events.length,1);
 assert.equal((await run(actor('b'),'timeline.read',{caseId})).status,404);
 const view=await run(a,'task.read',{caseId});view.items[0].status='pending';
 assert.equal((await run(a,'task.read',{caseId})).items[0].status,'completed');
});
test('default deny, strict input, UTC boundaries and closed-case protection',async()=>{
 const disabled=createDemoCaseService();
 for(const cmd of ['task.create','task.update','task.read','timeline.read'])assert.equal((await disabled({},cmd,{})).status,503);
 const {run,a,caseId}=await setup();
 const body={caseId,code:'planning_review',...fields};
 for(const who of [null,actor('a','reviewer'),{...a,aal:'aal1'},{...a,sessionValid:false}])assert.equal((await run(who,'task.create',body)).status,who===null?401:403);
 for(const patch of [{dueDate:'2026-02-30'},{assignment:'someone@example.invalid'},{priority:'urgent'},{notes:'text'},{code:'unknown'}])assert.equal((await run(a,'task.create',{...body,...patch})).status,400);
 for(const dueDate of ['2026-12-11',null,'2026-12-12'])assert.equal((await run(a,'task.create',{...body,dueDate})).status,200);
 assert.equal((await run(a,'task.read',{caseId})).summary.overdue,0);
 const id=(await run(a,'task.read',{caseId})).items[0].id;
 for(const [status,version] of [['review',1],['planning',2],['closed',3]])assert.equal((await run(a,'case.transition',{id:caseId,status,version})).status,200);
 assert.equal((await run(a,'task.create',body)).status,409);
 assert.equal((await run(a,'task.update',{caseId,id,status:'in_progress',version:1,...fields})).status,409);
 assert.equal((await run(a,'task.read',{caseId})).status,200);
 assert.equal((await run(a,'timeline.read',{caseId})).status,200);
});
