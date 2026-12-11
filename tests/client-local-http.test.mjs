import test from 'node:test';
import assert from 'node:assert/strict';
import {startLocalFunctional} from '../server/local-functional.mjs';
test('local client sessions are read only, scoped, and distinct from staff credentials',async()=>{
 const local=await startLocalFunctional();
 try{
 const call=async(command,body={},token=local.credential)=>fetch(local.origin+'/command',{method:'POST',headers:{origin:local.origin,authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({command,body})});
 const get=token=>fetch(local.origin+'/client-workspace',{headers:{authorization:'Bearer '+token}});
 const a=(await (await call('client.create')).json()).record,b=(await (await call('client.create')).json()).record;
 const ca=(await (await call('case.create',{clientId:a.id,destination:'BR'})).json()).record;
 await call('case.create',{clientId:b.id,destination:'MX'});
 await call('checklist.initialize',{caseId:ca.id});
 const token=await local.issueClientSession(a.id);
 assert.equal((await get(local.credential)).status,401);
 assert.equal((await call('workspace.read',{},token)).status,401);
 const response=await get(token);assert.equal(response.status,200);
 const data=await response.json();assert.equal(data.cases.length,1);assert.equal(data.cases[0].id,ca.id);assert.equal(data.cases[0].checklist.length,5);assert.deepEqual(data.cases[0].timeline.map(e=>e.label).sort(),['Case opened','Preparation checklist created'].sort());assert.equal(Object.hasOwn(data.cases[0],'clientId'),false);
 assert.equal((await fetch(local.origin+'/client-workspace',{method:'POST',headers:{authorization:'Bearer '+token}})).status,405);
 const prefs=(token,method='GET',body)=>fetch(local.origin+'/client-preferences',{method,headers:{origin:local.origin,authorization:'Bearer '+token,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 assert.equal((await prefs(local.credential)).status,401);
 assert.equal((await prefs(token,'POST',{language:'fr',dateFormat:'local',version:0})).status,200);
 assert.equal((await (await prefs(token)).json()).preferences.language,'fr');
 assert.equal((await (await prefs(await local.issueClientSession(b.id))).json()).preferences.language,'en');
 await assert.rejects(local.issueClientSession('unknown'));
 }finally{await local.close()}
});
