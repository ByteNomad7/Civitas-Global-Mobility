import {createDemoCaseService} from './case-management.mjs';
import {json} from './http.mjs';
const commands=new Set(['client.create','case.create','case.transition','workspace.read','checklist.initialize','checklist.read','checklist.transition','task.create','task.read','task.update','timeline.read','partner.create','partner.read','partner.review','partner.transition','partner.link','partner.unlink','partner.case.read','report.read','notifications.read','appointment.read','appointment.create','appointment.transition','message.read','message.send','budget.read','budget.set','document.read','document.request','document.transition']);
// Internal development interface only. Never published by the Stitch preview build.
export function createFunctionalCommandHandler({authorize,enabled=false,clock}={}){
 const service=createDemoCaseService({authorize,clock});
 return async request=>{
  if(enabled!==true||typeof authorize!=='function')return json(503,{ok:false,error:'Functional runtime unavailable'});
  if(request.method!=='POST')return json(405,{ok:false,error:'Method not allowed'});
  if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return json(415,{ok:false,error:'JSON required'});
  // Require a bearer credential; never use caller-supplied identity or cookie-based fallback.
  if(!/^Bearer [A-Za-z0-9._~-]{1,8192}$/.test(request.headers.get('authorization')??''))return json(401,{ok:false,error:'Authentication required'});
  let payload;
  try{
   if(!request.body)return json(400,{ok:false,error:'Invalid request'});
   const reader=request.body.getReader(),chunks=[];let total=0;
   try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>4096){await reader.cancel();return json(413,{ok:false,error:'Request too large'})}chunks.push(value)}}finally{reader.releaseLock()}
   payload=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));
  }catch{return json(400,{ok:false,error:'Invalid request'})}
  if(!payload||typeof payload!=='object'||Array.isArray(payload)||Object.keys(payload).length!==2||!Object.hasOwn(payload,'command')||!Object.hasOwn(payload,'body')||!commands.has(payload.command)||!payload.body||typeof payload.body!=='object'||Array.isArray(payload.body))return json(400,{ok:false,error:'Invalid command'});
  try{
   const result=await service(request,payload.command,payload.body);
   if(result?.ok===true&&result.status===200)return json(200,{...result,mode:'synthetic-development'});
   const status=[400,401,403,404,409,503].includes(result?.status)?result.status:503;
   return json(status,{ok:false,error:({400:'Invalid input',401:'Authentication required',403:'Access denied',404:'Not found',409:'State conflict',503:'Unavailable'})[status]});
  }catch{return json(503,{ok:false,error:'Unavailable'})}
 };
}
