import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccessGuard} from '../server/access.mjs';
import {createDemoCaseService} from '../server/case-management.mjs';
import {requirements} from '../partner-model.mjs';
const actor=(userId='a',role='administrator')=>({userId,role,active:true,sessionValid:true,aal:'aal2'});
async function setup(){
 let now=new Date('2026-12-11T12:00:00Z');
 const run=createDemoCaseService({authorize:createAccessGuard({resolveVerifiedStaff:async x=>x}),clock:()=>new Date(now)});
 const a=actor(),client=(await run(a,'client.create',{})).record;
 const make=async()=>(await run(a,'case.create',{clientId:client.id,destination:'BR'})).record.id;
 return {run,a,caseId:await make(),closedId:await make(),setNow:value=>{now=new Date(value)}};
}
test('report totals, UTC deadlines, closed cases and deterministic notifications',async()=>{
 const {run,a,caseId,closedId}=await setup();
 const make=(cid,dueDate)=>run(a,'task.create',{caseId:cid,code:'planning_review',priority:'normal',dueDate,assignment:'case_owner'});
 for(const due of ['2026-12-10','2026-12-11','2026-12-18','2026-12-19',null])assert.equal((await make(caseId,due)).status,200);
 await make(closedId,'2026-12-10');
 await run(a,'checklist.initialize',{caseId});
 for(const [status,version] of [['review',1],['planning',2],['closed',3]])assert.equal((await run(a,'case.transition',{id:closedId,status,version})).status,200);
 const result=(await run(a,'report.read',{})).report;
 assert.equal(result.clients,1);
 assert.deepEqual(result.cases,{total:2,active:1,byStatus:{draft:1,review:0,planning:0,closed:1}});
 assert.deepEqual(result.tasks,{total:6,completed:0,activeOverdue:1});
 assert.deepEqual(result.checklists,{total:5,checked:0});
 assert.deepEqual(result.notifications.map(n=>n.type).sort(),['checklist_incomplete','task_due_soon','task_due_soon','task_overdue']);
 assert.ok(result.notifications.every(n=>n.caseId===caseId));
 assert.equal(result.caseProgress.find(c=>c.caseId===closedId).tasks.overdue,0);
 const inbox=await run(a,'notifications.read',{});
 assert.deepEqual(inbox.items,result.notifications);
 assert.equal(inbox.deliveryEnabled,false);
 inbox.items[0].type='changed';assert.deepEqual((await run(a,'notifications.read',{})).items,result.notifications);
 assert.equal(result.commercialOperationsEnabled,false);
});
test('partner reminders reflect state and synthetic 90 day freshness threshold',async()=>{
 const {run,a,setNow}=await setup();
 let p=(await run(a,'partner.create',{country:'BR',category:'translator'})).record;
 const inbox=async()=> (await run(a,'notifications.read',{})).items.filter(n=>n.entityId===p.id);
 assert.equal((await inbox())[0].type,'partner_review_pending');
 const move=async status=>(await run(a,'partner.transition',{id:p.id,status,version:p.version})).record;
 p=await move('demo_review');
 for(const requirement of requirements)p=(await run(a,'partner.review',{id:p.id,requirement,status:'demo_checked',version:p.version})).record;
 p=await move('demo_reviewed');
 assert.equal((await inbox()).length,0);
 setNow('2027-03-11T11:59:59Z');assert.equal((await inbox()).length,0);
 setNow('2027-03-11T12:00:00Z');assert.equal((await inbox())[0].type,'partner_demo_review_due');
 p=await move('suspended');assert.equal((await inbox())[0].type,'partner_suspended');
});
test('read-only, authorization and cross-owner isolation',async()=>{
 const disabled=createDemoCaseService();
 for(const cmd of ['report.read','notifications.read'])assert.equal((await disabled({},cmd,{})).status,503);
 const {run,a}=await setup();
 await run(a,'partner.create',{country:'BR',category:'translator'});
 for(const cmd of ['report.read','notifications.read']){
  for(const who of [null,actor('a','reviewer'),{...a,aal:'aal1'},{...a,active:false},{...a,sessionValid:false}])assert.equal((await run(who,cmd,{})).status,who===null?401:403);
  assert.equal((await run(a,cmd,{owner:'b'})).status,400);
 }
 const b=actor('b'),report=(await run(b,'report.read',{})).report;
 assert.equal(report.clients,0);assert.equal(report.cases.total,0);assert.equal(report.partners.total,0);assert.deepEqual(report.notifications,[]);
 const before=(await run(a,'workspace.read',{})).events;
 await run(a,'report.read',{});await run(a,'notifications.read',{});
 assert.deepEqual((await run(a,'workspace.read',{})).events,before);
 for(const cmd of ['notification.send','report.export','notification.subscribe'])assert.equal((await run(a,cmd,{})).status,400);
});
