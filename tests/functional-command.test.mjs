import test from 'node:test';
import assert from 'node:assert/strict';
import {createFunctionalCommandHandler} from '../server/functional-command.mjs';
import {createAccessGuard} from '../server/access.mjs';
const req=(command,body={},token='fixture-a')=>new Request('http://127.0.0.1/command',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({command,body})});
const setup=()=>createFunctionalCommandHandler({enabled:true,authorize:createAccessGuard({resolveVerifiedStaff:async request=>{const t=request.headers.get('authorization');return ['Bearer fixture-a','Bearer fixture-b','Bearer fixture-reviewer'].includes(t)?{userId:t,role:t.endsWith('reviewer')?'reviewer':'administrator',active:true,sessionValid:true,aal:'aal2'}:null}})});
test('functional commands disabled by default and without trusted authorization',async()=>{
 assert.equal((await createFunctionalCommandHandler()(req('workspace.read'))).status,503);
 assert.equal((await createFunctionalCommandHandler({enabled:true})(req('workspace.read'))).status,503);
});
test('functional command boundary rejects wrong methods, credentials, malformed data and oversized bodies',async()=>{
 const run=setup();
 assert.equal((await run(new Request('http://127.0.0.1/command'))).status,405);
 assert.equal((await run(new Request('http://127.0.0.1/command',{method:'POST',body:'abc'}))).status,415);
 assert.equal((await run(req('workspace.read',{},'unknown'))).status,401);
 assert.equal((await run(req('workspace.read',{},'fixture-reviewer'))).status,403);
 assert.equal((await run(req('payment.create'))).status,400);
 assert.equal((await run(req('client.create',{name:'personal data'}))).status,400);
 assert.equal((await run(req('client.create',{x:'a'.repeat(5000)}))).status,413);
});
test('HTTP synthetic workflow supports cases, checklists, tasks, reporting and owner isolation',async()=>{
 const run=setup();
 const call=async(c,b={},t='fixture-a')=>{const response=await run(req(c,b,t));return {status:response.status,data:await response.json(),headers:response.headers}};
 const client=(await call('client.create')).data.record;
 const c=(await call('case.create',{clientId:client.id,destination:'BR'})).data.record;
 assert.equal((await call('case.transition',{id:c.id,status:'review',version:1})).status,200);
 assert.equal((await call('checklist.initialize',{caseId:c.id})).data.items.length,5);
 assert.equal((await call('task.create',{caseId:c.id,code:'planning_review',priority:'high',dueDate:null,assignment:'case_owner'})).status,200);
 assert.equal((await call('partner.create',{country:'BR',category:'translator'})).status,200);
 const report=await call('report.read');
 assert.equal(report.data.report.cases.total,1);assert.equal(report.data.report.tasks.total,1);
 assert.equal(report.data.report.partners.total,1);assert.equal(report.data.report.deliveryEnabled,false);
 assert.equal(report.headers.get('cache-control'),'no-store');
 assert.equal((await call('workspace.read',{},'fixture-b')).data.cases.length,0);
 assert.equal((await call('checklist.read',{caseId:c.id},'fixture-b')).status,404);
 assert.equal((await call('case.transition',{id:c.id,status:'planning',version:1})).status,409);
});
