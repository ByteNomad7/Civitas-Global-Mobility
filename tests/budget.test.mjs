import test from 'node:test';
import assert from 'node:assert/strict';
import {createBudgetStore} from '../server/budget.mjs';
test('budget estimates are integer cents, versioned and owner scoped',()=>{
 const run=createBudgetStore(),caseId='case-a',body={caseId,category:'travel',estimateCents:150050,version:0};
 assert.equal(run('a','budget.set',body).status,200);
 assert.equal(run('a','budget.set',body).status,409);
 assert.equal(run('b','budget.read',{caseId}).budget.totalCents,0);
 assert.equal(run('a','budget.set',{...body,estimateCents:1.5,version:1}).status,400);
 assert.equal(run('a','budget.set',{...body,estimateCents:-1,version:1}).status,400);
 assert.equal(run('a','budget.set',{...body,category:'housing',estimateCents:200000,version:1}).status,200);
 assert.equal(run('a','budget.read',{caseId}).budget.totalCents,350050);
 assert.equal(run('a','budget.set',{...body,estimateCents:0,version:2}).status,200);
 assert.equal(run('a','budget.read',{caseId}).budget.totalCents,200000);
});
