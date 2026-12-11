import test from 'node:test';
import assert from 'node:assert/strict';
import {createDocumentStore} from '../server/documents.mjs';
test('document requirements allow only synthetic metadata, isolated and versioned',()=>{
 const run=createDocumentStore(),body={caseId:'case-a',type:'identity_document'};
 const result=run('a','document.request',body);assert.equal(result.status,200);
 const id=result.record.id;
 assert.equal(run('a','document.request',body).status,409);
 assert.equal(run('a','document.request',{...body,file:'actual-file'}).status,400);
 assert.equal(run('b','document.read',{caseId:'case-a'}).items.length,0);
 assert.equal(run('b','document.transition',{caseId:'case-a',id,status:'sample_received',version:1}).status,404);
 assert.equal(run('a','document.transition',{caseId:'case-a',id,status:'demo_checked',version:1}).status,409);
 assert.equal(run('a','document.transition',{caseId:'case-a',id,status:'sample_received',version:1}).status,200);
 assert.equal(run('a','document.transition',{caseId:'case-a',id,status:'in_review',version:1}).status,409);
 assert.equal(run('a','document.transition',{caseId:'case-a',id,status:'in_review',version:2}).status,200);
 assert.equal(run('a','document.transition',{caseId:'case-a',id,status:'demo_checked',version:3}).status,200);
});
