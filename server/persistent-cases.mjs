import {authorizeStaff} from './access.mjs';
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
const keys=(b,k)=>b!==null&&typeof b==='object'&&!Array.isArray(b)&&Object.keys(b).length===k.length&&k.every(x=>Object.hasOwn(b,x));
const fail=status=>({ok:false,status});
// Inject a trusted parameterized database adapter only after dedicated environment acceptance.
// Owner comes from authorization, never from request payload. No runtime adapter installed.
export function createPersistentCaseService({authorize=authorizeStaff,repository}={}){
 return async function execute(request,command,body){
  let a;try{a=await authorize(request,'case.demo.manage')}catch{return fail(503)}
  if(!a?.ok)return fail([401,403,503].includes(a?.status)?a.status:503);
  if(a.role!=='administrator'||!uuid(a.userId))return fail(403);
  let method,args;
  if(command==='client.create'&&keys(body,[])){method='createClient';args=[a.userId]}
  else if(command==='case.create'&&keys(body,['clientId','destination'])&&uuid(body.clientId)&&['BR','MX','UY','CR'].includes(body.destination)){method='createCase';args=[a.userId,body.clientId,body.destination]}
  else if(command==='case.transition'&&keys(body,['id','status','version'])&&uuid(body.id)&&['draft','review','planning','closed'].includes(body.status)&&Number.isSafeInteger(body.version)&&body.version>0&&body.version<2147483647){method='transitionCase';args=[a.userId,body.id,body.status,body.version]}
  else return fail(400);
  if(typeof repository?.[method]!=='function')return fail(503);
  try{
   const value=await repository[method](...args);
   if(method==='transitionCase'){if(value!==body.version+1)return fail(503);return {ok:true,status:200,record:{id:body.id,status:body.status,version:value,kind:'synthetic'}}}
   if(!uuid(value))return fail(503);
   return {ok:true,status:200,record:{id:value,kind:'synthetic'}};
  }catch(e){return fail(({42501:403,P0002:404,22023:400,40001:409})[e?.code]??503)}
 };
}
