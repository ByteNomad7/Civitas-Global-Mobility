import {randomUUID} from 'node:crypto';
// Synthetic scheduling only. No external calendar, invitations or professional booking.
const types=['planning_review','checklist_review','relocation_orientation'];
const transitions={requested:['scheduled','cancelled'],scheduled:['completed','cancelled'],completed:[],cancelled:[]};
export function createAppointmentStore({clock=()=>new Date()}={}){
 const records=new Map();
 return function execute(owner,command,body){
  const valid=keys=>body&&typeof body==='object'&&!Array.isArray(body)&&Object.keys(body).length===keys.length&&keys.every(k=>Object.hasOwn(body,k));
  const fail=status=>({ok:false,status});
  const project=({owner,...r})=>({...r});
  if(command==='appointment.read'){
   if(!valid(['caseId']))return fail(400);
   return {ok:true,status:200,items:[...records.values()].filter(r=>r.owner===owner&&r.caseId===body.caseId).map(project)};
  }
  if(command==='appointment.create'){
   if(!valid(['caseId','type','startsAt'])||!types.includes(body.type)||typeof body.startsAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(body.startsAt))return fail(400);
   const time=Date.parse(body.startsAt),now=clock().getTime();
   if(!Number.isFinite(time)||new Date(time).toISOString()!==body.startsAt||time<=now||time>now+365*86400000)return fail(400);
   const record={owner,id:randomUUID(),caseId:body.caseId,type:body.type,startsAt:body.startsAt,status:'requested',version:1,kind:'synthetic'};
   if([...records.values()].some(r=>r.owner===owner&&r.caseId===body.caseId&&r.startsAt===body.startsAt&&['requested','scheduled'].includes(r.status)))return fail(409);
   records.set(record.id,record);return {ok:true,status:200,record:project(record)};
  }
  if(command==='appointment.transition'){
   if(!valid(['caseId','id','status','version'])||!Number.isSafeInteger(body.version)||body.version<1)return fail(400);
   const r=records.get(body.id);
   if(!r||r.owner!==owner||r.caseId!==body.caseId)return fail(404);
   if(r.version!==body.version||!transitions[r.status].includes(body.status))return fail(409);
   if(body.status==='scheduled'&&Date.parse(r.startsAt)<=clock().getTime())return fail(409);
   if(body.status==='completed'&&Date.parse(r.startsAt)>clock().getTime())return fail(409);
   const next={...r,status:body.status,version:r.version+1};records.set(r.id,next);return {ok:true,status:200,record:project(next)};
  }
  return fail(400);
 }
}
