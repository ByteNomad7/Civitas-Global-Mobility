import {createPublicKey,verify} from 'node:crypto';
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
const decode=s=>JSON.parse(Buffer.from(s,'base64url').toString('utf8'));
// Explicitly configured asymmetric signing key only. No token-supplied key or URL.
export function createSessionVerifier({issuer,jwk,clock=()=>Date.now()}={}){
 if(typeof issuer!=='string'||!/^https:\/\/[^/]+\/auth\/v1$/.test(issuer)||jwk?.kty!=='EC'||jwk.crv!=='P-256'||typeof jwk.kid!=='string'||jwk.d||jwk.alg&&jwk.alg!=='ES256')throw new Error('Invalid verifier configuration');
 const key=createPublicKey({key:jwk,format:'jwk'}),kid=jwk.kid;
 return function verifiedSession(request){
  try{
   const value=request.headers.get('authorization');
   if(typeof value!=='string'||value.length>8192||!/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value))return null;
   const [h,p,s]=value.slice(7).split('.'),header=decode(h);
   if(header.alg!=='ES256'||header.kid!==kid||header.crit||header.jku||header.jwk||header.x5u)return null;
   const sig=Buffer.from(s,'base64url');
   if(sig.length!==64||!verify('sha256',Buffer.from(h+'.'+p),{key,dsaEncoding:'ieee-p1363'},sig))return null;
   const c=decode(p),now=Math.floor(clock()/1000);
   if(!Number.isFinite(now)||c.iss!==issuer||c.aud!=='authenticated'||c.role!=='authenticated'||c.is_anonymous===true||c.aal!=='aal2'||!uuid(c.sub)||!uuid(c.session_id)||!Number.isSafeInteger(c.exp)||!Number.isSafeInteger(c.iat)||c.exp<=now||c.iat>now||c.exp<=c.iat||c.exp-c.iat>3600||c.nbf!==undefined&&(!Number.isSafeInteger(c.nbf)||c.nbf>now))return null;
   return Object.freeze({sub:c.sub,session_id:c.session_id,aal:'aal2',role:'authenticated'});
  }catch{return null}
 };
}
