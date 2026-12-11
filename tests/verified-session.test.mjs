import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {createSessionVerifier} from '../server/verified-session.mjs';
const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
const jwk={...publicKey.export({format:'jwk'}),kid:'test-key',alg:'ES256'};
const issuer='https://example.invalid/auth/v1',now=1800000000;
const claims={iss:issuer,aud:'authenticated',role:'authenticated',aal:'aal2',sub:'00000000-0000-4000-8000-000000000001',session_id:'00000000-0000-4000-8000-000000000002',iat:now-10,exp:now+60};
const enc=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
function token(c=claims,h={alg:'ES256',kid:jwk.kid}){const data=enc(h)+'.'+enc(c);return data+'.'+sign('sha256',Buffer.from(data),{key:privateKey,dsaEncoding:'ieee-p1363'}).toString('base64url')}
const req=t=>new Request('https://example.invalid',{headers:{authorization:'Bearer '+t}});
const verify=createSessionVerifier({issuer,jwk,clock:()=>now*1000});
test('signed session accepts only minimal verified claims',()=>{assert.deepEqual(verify(req(token({...claims,user_metadata:{role:'administrator'}}))),{sub:claims.sub,session_id:claims.session_id,aal:'aal2',role:'authenticated'})});
test('rejects expired, wrong issuer, audience, role, MFA, session and future tokens',()=>{
 for(const delta of [{exp:now},{iss:'https://other.invalid/auth/v1'},{aud:'other'},{role:'service_role'},{aal:'aal1'},{session_id:null},{iat:now+1},{is_anonymous:true},{nbf:now+1},{exp:now+4000}])assert.equal(verify(req(token({...claims,...delta}))),null);
});
test('rejects tampering and unsupported headers',()=>{
 const t=token(),parts=t.split('.');parts[1]=enc({...claims,sub:claims.session_id});
 assert.equal(verify(req(parts.join('.'))),null);
 for(const h of [{alg:'none',kid:jwk.kid},{alg:'ES256',kid:'unknown'},{alg:'ES256',kid:jwk.kid,jku:'https://other.invalid'}])assert.equal(verify(req(token(claims,h))),null);
 assert.equal(verify(new Request('https://example.invalid')),null);
});
