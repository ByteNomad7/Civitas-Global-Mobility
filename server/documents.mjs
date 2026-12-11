import {randomUUID} from 'node:crypto';
// Synthetic document requirements, not file storage or credential verification.
export const documentTypes=Object.freeze(['identity_document','civil_record','residence_evidence','travel_document','supporting_record']);
export const documentStatuses=Object.freeze(['requested','sample_received','in_review','demo_checked','revision_required']);
const transitions={requested:['sample_received'],sample_received:['in_review'],in_review:['demo_checked','revision_required'],demo_checked:['in_review'],revision_required:['sample_received']};
export function createDocumentStore({clock=()=>new Date()}={}){
 const records=new Map();
 return (owner,command,body)=>{
  const fail=status=>({ok:false,status});
  const valid=keys=>body&&typeof body==='object'&&!Array.isArray(body)&&Object.keys(body).length===keys.length&&keys.every(k=>Object.hasOwn(body,k));
  const project=({owner,...r})=>({...r});
  if(!owner||!body||typeof body.caseId!=='string')return fail(400);
  if(command==='document.read'){
   if(!valid(['caseId']))return fail(400);
   return {ok:true,status:200,items:[...records.values()].filter(r=>r.owner===owner&&r.caseId===body.caseId).map(project)};
  }
  if(command==='document.request'){
   if(!valid(['caseId','type'])||!documentTypes.includes(body.type))return fail(400);
   if([...records.values()].some(r=>r.owner===owner&&r.caseId===body.caseId&&r.type===body.type))return fail(409);
   const record={owner,id:randomUUID(),caseId:body.caseId,type:body.type,status:'requested',version:1,kind:'synthetic',updatedAt:clock().toISOString()};
   records.set(record.id,record);return {ok:true,status:200,record:project(record)};
  }
  if(command==='document.transition'){
   if(!valid(['caseId','id','status','version'])||!Number.isSafeInteger(body.version)||body.version<1)return fail(400);
   const r=records.get(body.id);
   if(!r||r.owner!==owner||r.caseId!==body.caseId)return fail(404);
   if(r.version!==body.version||!transitions[r.status].includes(body.status))return fail(409);
   const next={...r,status:body.status,version:r.version+1,updatedAt:clock().toISOString()};
   records.set(r.id,next);return {ok:true,status:200,record:project(next)};
  }
  return fail(400);
 }
}
