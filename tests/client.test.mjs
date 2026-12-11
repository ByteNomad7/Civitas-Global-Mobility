import test from 'node:test';import assert from 'node:assert/strict';import {budget,progress,tasks,destinations,serviceAccess} from '../client-model.mjs';
test('exact integer cents sum',()=>assert.equal(budget([100,200,300,400,501]),1501));
test('invalid budgets rejected',()=>{for(const v of [[-1,0,0,0,0],[NaN,0,0,0,0],[0.5,0,0,0,0],[10000001,0,0,0,0],[1]])assert.throws(()=>budget(v))});
test('progress counts unique valid tasks',()=>{assert.equal(progress([0,0,1,-1,999]),2);assert.equal(progress(tasks.map((_,i)=>i)),tasks.length)});
test('all commercial and personal-data features disabled',()=>{assert.equal(destinations.length,4);assert.ok(Object.values(serviceAccess()).every(v=>v===false))});
