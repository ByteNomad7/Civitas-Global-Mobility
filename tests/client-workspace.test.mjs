import test from 'node:test';
import assert from 'node:assert/strict';
import {createClientWorkspaceReader} from '../server/client-workspace.mjs';
const a='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',b='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',id='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const who={role:'client',active:true,sessionValid:true,aal:'aal2',kind:'synthetic',clientId:a};
const row={id,clientId:a,kind:'synthetic',destination:'BR',status:'review',owner:'internal',notes:'internal',checklist:[{code:'identity_requirements',status:'demo_checked',internalEvidence:'private'}]};
const make=(identity=who,cases=[row])=>createClientWorkspaceReader({resolveVerifiedClient:async()=>identity,readOwnedWorkspace:async clientId=>{assert.equal(clientId,a);return {cases}}});
test('client workspace denies unconfigured adapters and staff or low assurance sessions',async()=>{
 assert.equal((await createClientWorkspaceReader()({})).status,503);
 assert.equal((await make(null)({})).status,401);
 for(const patch of [{role:'administrator'},{aal:'aal1'},{active:false},{sessionValid:false},{kind:'real'}])assert.equal((await make({...who,...patch})({})).status,403);
});
test('client workspace projects only safe owned synthetic fields',async()=>{
 const result=await make()({clientId:b,role:'administrator'});
 assert.equal(result.status,200);assert.deepEqual(result.cases,[{documents:[],budget:{currency:'USD',items:[],totalCents:0},messages:[],appointments:[],timeline:[],id,destination:'BR',status:'review',checklist:[{code:'identity_requirements',status:'demo_checked'}],progress:{checked:1,total:1}}]);
});
test('client workspace fails closed on mixed ownership and malformed data',async()=>{
 for(const cases of [[row,{...row,clientId:b}],[{...row,kind:'real'}],[{...row,checklist:[{code:'arbitrary',status:'pending'}]}],[{...row,id:'invalid'}]])assert.equal((await make(who,cases)({})).status,503);
});

test('customer timeline permits only owned public milestones, strips internal event fields',async()=>{
 const at='2026-01-01T10:00:00.000Z';
 const event={caseId:id,action:'case.create',at,owner:'staff',id:'internal'};
 const result=await make(who,[{...row,events:[event,{...event,action:'task.create'},{...event,action:'partner.link'}]}])({});
 assert.deepEqual(result.cases[0].timeline,[{label:'Case opened',at}]);
 assert.equal((await make(who,[{...row,events:[{...event,caseId:b}]}])({})).status,503);
 assert.equal((await make(who,[{...row,events:[{...event,at:'invalid'}]}])({})).status,503);
});
