import test from 'node:test';
import assert from 'node:assert/strict';
import {createMessageStore} from '../server/messages.mjs';
test('synthetic messages enforce scope, role templates, closed cases and no free text',()=>{
 const run=createMessageStore({clock:()=>new Date('2026-01-01T00:00:00Z')});
 const scope={caseId:'case-a',owner:'staff-a',clientId:'client-a',role:'staff',closed:false};
 const body={caseId:'case-a',template:'workspace_ready'};
 assert.equal(run(scope,'message.send',body).status,200);
 assert.equal(run({...scope,clientId:'client-b'},'message.read',{caseId:'case-a'}).items.length,0);
 assert.equal(run({...scope,owner:'staff-b'},'message.read',{caseId:'case-a'}).items.length,0);
 assert.equal(run({...scope,role:'client'},'message.send',body).status,400);
 assert.equal(run(scope,'message.send',{...body,text:'forbidden'}).status,400);
 assert.equal(run({...scope,closed:true},'message.send',body).status,409);
 assert.equal(run(scope,'message.read',{caseId:'case-b'}).status,400);
 assert.equal(run(scope,'message.read',{caseId:'case-a'}).items.length,1);
});
