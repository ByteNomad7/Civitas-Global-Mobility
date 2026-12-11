import {randomUUID} from 'node:crypto';
// Deliberately limited synthetic template messages: no free text or personal data.
export const messageTemplates=Object.freeze({
 staff:Object.freeze(['workspace_ready','review_underway','checklist_updated','appointment_updated']),
 client:Object.freeze(['acknowledged','request_review','request_appointment'])
});
export function createMessageStore({clock=()=>new Date()}={}){
 const threads=new Map();
 return function execute({caseId,owner,clientId,role,closed},command,body){
  const valid=keys=>body&&typeof body==='object'&&!Array.isArray(body)&&Object.keys(body).length===keys.length&&keys.every(k=>Object.hasOwn(body,k));
  const fail=status=>({ok:false,status});
  if(!['staff','client'].includes(role)||!owner||!clientId||!caseId)return fail(403);
  const scope=owner+':'+clientId+':'+caseId,items=threads.get(scope)??[];
  if(command==='message.read')return valid(['caseId'])&&body.caseId===caseId?{ok:true,status:200,items:items.map(x=>({...x}))}:fail(400);
  if(command!=='message.send'||!valid(['caseId','template'])||body.caseId!==caseId||!messageTemplates[role].includes(body.template))return fail(400);
  if(closed||items.length>=100)return fail(409);
  const record={id:randomUUID(),caseId,kind:'synthetic',sender:role,template:body.template,at:clock().toISOString()};
  threads.set(scope,[...items,record]);return {ok:true,status:200,record:{...record}};
 }
}
