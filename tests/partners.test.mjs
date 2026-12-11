import test from 'node:test';import assert from 'node:assert/strict';import {slots,filterSlots,referralDecision,requirements} from '../partner-model.mjs';
test('sixteen fictional research slots',()=>{assert.equal(slots.length,16);assert.ok(slots.every(s=>s.fictional&&s.status==='research_pending'))});
test('filters by country and category',()=>{assert.equal(filterSlots(slots,'Brazil','all').length,4);assert.equal(filterSlots(slots,'Mexico','Translator').length,1);assert.equal(filterSlots(slots,'unknown','all').length,0)});
test('referrals fail closed regardless of caller input',()=>{assert.equal(referralDecision({verified:true,approved:true}).allowed,false);assert.equal(requirements.length,9)});
