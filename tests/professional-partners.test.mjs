import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccessGuard} from '../server/access.mjs';
import {createDemoCaseService} from '../server/case-management.mjs';
import {requirements,referralDecision} from '../partner-model.mjs';
const actor=(userId='a',role='administrator')=>({userId,role,active:true,sessionValid:true,aal:'aal2'});
async function setup(){
 const run=createDemoCaseService({authorize:createAccessGuard({resolveVerifiedStaff:async x=>x}),clock:()=>new Date('2026-12-11T12:00:00Z')});
 const a=actor(),client=(await run(a,'client.create',{})).record;
 const make=async destination=>(await run(a,'case.create',{clientId:client.id,destination})).record.id;
 return {run,a,caseId:await make('BR'),otherId:await make('MX')};
}
test('synthetic review lifecycle, completeness gate and case association',async()=>{
 const {run,a,caseId,otherId}=await setup();
 let p=(await run(a,'partner.create',{country:'BR',category:'immigration_lawyer'})).record;
 const move=async status=>run(a,'partner.transition',{id:p.id,status,version:p.version});
 const link=cid=>run(a,'partner.link',{caseId:cid,id:p.id});
 assert.equal(p.status,'research_pending');assert.equal(p.checks.length,requirements.length);
 assert.equal((await link(caseId)).status,409);
 p=(await move('demo_review')).record;
 assert.equal((await move('demo_reviewed')).status,409);
 for(const requirement of requirements){
  const res=await run(a,'partner.review',{id:p.id,requirement,status:'demo_checked',version:p.version});
  assert.equal(res.status,200);p=res.record;
 }
 assert.equal((await run(a,'partner.transition',{id:p.id,status:'demo_reviewed',version:1})).status,409);
 p=(await move('demo_reviewed')).record;
 assert.equal(p.referralAllowed,false);
 assert.equal((await link(otherId)).status,409);
 assert.equal((await link(caseId)).status,200);
 assert.equal((await link(caseId)).status,409);
 assert.equal((await run(a,'partner.case.read',{caseId})).items.length,1);
 assert.equal((await run(a,'partner.case.read',{caseId:otherId})).items.length,0);
 assert.equal((await run(a,'timeline.read',{caseId})).events.at(-1).action,'partner.link');
 p=(await move('suspended')).record;
 assert.equal((await run(a,'partner.case.read',{caseId})).items[0].status,'suspended');
 assert.equal((await link(caseId)).status,409);
 assert.equal((await run(a,'partner.unlink',{caseId,id:p.id})).status,200);
 assert.equal((await run(a,'partner.case.read',{caseId})).items.length,0);
 p=(await move('demo_review')).record;
 assert.ok(p.checks.every(c=>c.status==='pending'));
 assert.equal((await move('demo_reviewed')).status,409);
 assert.equal(referralDecision().allowed,false);
});
test('directory filters, copy isolation and strict input',async()=>{
 const {run,a}=await setup();
 const p=(await run(a,'partner.create',{country:'BR',category:'translator'})).record;
 await run(a,'partner.create',{country:'MX',category:'healthcare_provider'});
 const list=(country=null,category=null)=>run(a,'partner.read',{country,category});
 assert.equal((await list()).items.length,2);
 assert.equal((await list('BR')).items.length,1);
 assert.equal((await list(null,'healthcare_provider')).items.length,1);
 assert.equal((await list('BR','healthcare_provider')).items.length,0);
 const result=await list('BR');result.items[0].checks[0].status='demo_checked';
 assert.equal((await list('BR')).items[0].checks[0].status,'pending');
 for(const patch of [{country:'XX'},{category:'unknown'},{name:'example'},{license:'example'},{email:'example'},{url:'example'}])assert.equal((await run(a,'partner.create',{country:'BR',category:'translator',...patch})).status,400);
 assert.equal((await run(a,'partner.review',{id:p.id,requirement:'identity',status:'verified',version:1})).status,400);
 assert.equal((await run(a,'referral.create',{id:p.id})).status,400);
});
test('default deny, role enforcement, cross-account isolation and closed-case protection',async()=>{
 const disabled=createDemoCaseService();
 for(const cmd of ['partner.create','partner.read','partner.review','partner.transition','partner.link','partner.unlink','partner.case.read'])assert.equal((await disabled({},cmd,{})).status,503);
 const {run,a,caseId}=await setup(),b=actor('b');
 const input={country:'BR',category:'translator'};
 for(const who of [null,actor('a','reviewer'),{...a,aal:'aal1'},{...a,sessionValid:false},{...a,active:false}])assert.equal((await run(who,'partner.create',input)).status,who===null?401:403);
 const p=(await run(a,'partner.create',input)).record;
 assert.equal((await run(b,'partner.read',{country:null,category:null})).items.length,0);
 assert.equal((await run(b,'partner.transition',{id:p.id,status:'demo_review',version:1})).status,404);
 assert.equal((await run(b,'partner.case.read',{caseId})).status,404);
 assert.equal((await run(b,'partner.link',{caseId,id:p.id})).status,404);
 for(const [status,version] of [['review',1],['planning',2],['closed',3]])assert.equal((await run(a,'case.transition',{id:caseId,status,version})).status,200);
 assert.equal((await run(a,'partner.link',{caseId,id:p.id})).status,409);
 assert.equal((await run(a,'partner.unlink',{caseId,id:p.id})).status,409);
 assert.equal((await run(a,'partner.case.read',{caseId})).status,200);
});
