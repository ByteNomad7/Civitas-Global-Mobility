import test from 'node:test';
import assert from 'node:assert/strict';
import {createClientPreferencesStore} from '../server/client-preferences.mjs';
test('preferences are scoped, versioned and allowlisted',()=>{
 const run=createClientPreferencesStore();
 assert.equal(run(null,'GET').status,401);
 assert.deepEqual(run('a','GET').preferences,{language:'en',dateFormat:'iso',version:0});
 assert.equal(run('a','POST',{language:'fr',dateFormat:'local',version:0}).status,200);
 assert.equal(run('a','POST',{language:'en',dateFormat:'iso',version:0}).status,409);
 assert.equal(run('a','POST',{language:'en',dateFormat:'iso',version:1,clientId:'b'}).status,400);
 assert.equal(run('a','POST',{language:'xx',dateFormat:'iso',version:1}).status,400);
 assert.equal(run('b','GET').preferences.language,'en');
});
