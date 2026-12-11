import test from 'node:test';
import assert from 'node:assert/strict';
import {startLocalFunctional} from '../server/local-functional.mjs';
test('real loopback HTTP harness serves only explicit assets and protects synthetic operations',async()=>{
 const local=await startLocalFunctional();
 try{
 const {origin,credential}=local;
 const home=await fetch(origin);assert.equal(home.status,200);assert.match(await home.text(),/local synthetic testing/);assert.match(home.headers.get('content-security-policy'),/connect-src 'self'/);
 assert.equal((await fetch(origin+'/server/access.mjs')).status,404);
 assert.equal((await fetch(origin+'/database/bootstrap.sql')).status,404);
 const call=(command,body={},token=credential,site=origin)=>fetch(origin+'/command',{method:'POST',headers:{origin:site,authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({command,body})});
 assert.equal((await call('client.create',{},'wrong')).status,401);
 assert.equal((await call('client.create',{},credential,'https://example.invalid')).status,403);
 assert.equal((await call('client.create',{name:'real data'})).status,400);
 const client=(await (await call('client.create')).json()).record;
 const c=(await (await call('case.create',{clientId:client.id,destination:'BR'})).json()).record;
 assert.equal((await call('checklist.initialize',{caseId:c.id})).status,200);
 assert.equal((await call('task.create',{caseId:c.id,code:'planning_review',priority:'normal',dueDate:null,assignment:'case_owner'})).status,200);
 const report=(await (await call('report.read')).json()).report;
 assert.equal(report.cases.total,1);assert.equal(report.tasks.total,1);assert.equal(report.checklists.total,5);
 }finally{await local.close()}
});
