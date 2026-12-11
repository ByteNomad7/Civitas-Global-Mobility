import {createDocumentStore} from './documents.mjs';
import {createBudgetStore} from './budget.mjs';
import {createMessageStore} from './messages.mjs';
import {createAppointmentStore} from './appointments.mjs';
import {randomUUID} from 'node:crypto';
import {createChecklistStore} from './checklists.mjs';
import {createTaskStore} from './tasks.mjs';
import {createPartnerStore} from './professional-partners.mjs';
import {buildInternalReport} from './reporting.mjs';
import {authorizeStaff} from './access.mjs';
const destinations=Object.freeze(['BR','MX','UY','CR']);
const transitions=Object.freeze({draft:['review'],review:['draft','planning'],planning:['review','closed'],closed:[]});
const invalid=()=>({ok:false,status:400});
const valid=(body,keys)=>body!==null&&typeof body==='object'&&!Array.isArray(body)&&Object.keys(body).length===keys.length&&keys.every(k=>Object.hasOwn(body,k));
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
// Ephemeral synthetic records only. No live route or persistence adapter.
export function createDemoCaseService({authorize=authorizeStaff,clock=()=>new Date()}={}){
 const clients=new Map(),cases=new Map(),events=[],checklists=createChecklistStore(),tasks=createTaskStore({clock}),partners=createPartnerStore({clock}),appointments=createAppointmentStore({clock}),messages=createMessageStore({clock}),budgets=createBudgetStore(),documents=createDocumentStore({clock});
 return async function execute(request,command,body){
  let access;
  try{access=await authorize(request,'case.demo.manage')}catch{return {ok:false,status:503}}
  if(!access?.ok)return {ok:false,status:[401,403,503].includes(access?.status)?access.status:503};
  if(access.role!=='administrator'||typeof access.userId!=='string'||!access.userId)return {ok:false,status:403};
  const owned=(map,id)=>map.get(id)?.owner===access.userId;
  const audit=(action,id,caseId=null)=>events.push({owner:access.userId,action,id,caseId,at:clock().toISOString()});
  const project=({owner,...record})=>({...record});
  const success=record=>({ok:true,status:200,record:project(record)});
  switch(command){
   case 'client.create':{
    if(!valid(body,[]))return invalid();
    const id=randomUUID(),record={id,owner:access.userId,kind:'synthetic'};
    clients.set(id,record);audit(command,id);return success(record);
   }
   case 'case.create':{
    if(!valid(body,['clientId','destination'])||!uuid(body.clientId)||!destinations.includes(body.destination))return invalid();
    if(!owned(clients,body.clientId))return {ok:false,status:404};
    const id=randomUUID(),record={id,owner:access.userId,clientId:body.clientId,destination:body.destination,status:'draft',version:1,kind:'synthetic'};
    cases.set(id,record);audit(command,id,id);return success(record);
   }
   case 'case.transition':{
    if(!valid(body,['id','status','version'])||!uuid(body.id)||typeof body.status!=='string'||!Number.isSafeInteger(body.version)||body.version<1)return invalid();
    if(!owned(cases,body.id))return {ok:false,status:404};
    const record=cases.get(body.id);
    if(record.version!==body.version||!transitions[record.status].includes(body.status))return {ok:false,status:409};
    const updated={...record,status:body.status,version:record.version+1};
    cases.set(body.id,updated);audit(command,body.id,body.id);return success(updated);
   }
   case 'checklist.initialize':
   case 'checklist.read':
   case 'checklist.transition':{
    const keys=command==='checklist.transition'?['caseId','code','status','version']:['caseId'];
    if(!valid(body,keys)||!uuid(body.caseId))return invalid();
    if(!owned(cases,body.caseId))return {ok:false,status:404};
    const current=cases.get(body.caseId);
    if(command!=='checklist.read'&&current.status==='closed')return {ok:false,status:409};
    const result=checklists.execute(command,body);
    if(result.ok&&command!=='checklist.read')audit(command,body.caseId,body.caseId);
    return result;
   }
   case 'task.create':
   case 'task.read':
   case 'task.update':
   case 'timeline.read':{
    const keys=command==='task.create'?['caseId','code','priority','dueDate','assignment']:command==='task.update'?['caseId','id','status','priority','dueDate','assignment','version']:['caseId'];
    if(!valid(body,keys)||!uuid(body.caseId))return invalid();
    if(!owned(cases,body.caseId))return {ok:false,status:404};
    if(command==='timeline.read')return {ok:true,status:200,events:events.filter(e=>e.owner===access.userId&&e.caseId===body.caseId).map(project)};
    if(command!=='task.read'&&cases.get(body.caseId).status==='closed')return {ok:false,status:409};
    const result=tasks.execute(command,body);
    if(result.ok&&command!=='task.read')audit(command,result.record.id,body.caseId);
    return result;
   }
   case 'document.read':
   case 'document.request':
   case 'document.transition':{
    if(!body||!uuid(body.caseId))return invalid();
    if(!owned(cases,body.caseId))return {ok:false,status:404};
    if(command!=='document.read'&&cases.get(body.caseId).status==='closed')return {ok:false,status:409};
    const result=documents(access.userId,command,body);
    if(result.ok&&command!=='document.read')audit(command,result.record.id,body.caseId);
    return result;
   }
   case 'budget.read':
   case 'budget.set':{
    if(!body||!uuid(body.caseId))return invalid();
    if(!owned(cases,body.caseId))return {ok:false,status:404};
    if(command==='budget.set'&&cases.get(body.caseId).status==='closed')return {ok:false,status:409};
    const result=budgets(access.userId,command,body);
    if(result.ok&&command==='budget.set')audit(command,result.record.id,body.caseId);
    return result;
   }
   case 'message.read':
   case 'message.send':{
    if(!body||!uuid(body.caseId))return invalid();
    if(!owned(cases,body.caseId))return {ok:false,status:404};
    const c=cases.get(body.caseId);
    const result=messages({caseId:c.id,owner:c.owner,clientId:c.clientId,role:'staff',closed:c.status==='closed'},command,body);
    if(result.ok&&command==='message.send')audit(command,result.record.id,c.id);
    return result;
   }
   case 'appointment.read':
   case 'appointment.create':
   case 'appointment.transition':{
    if(!body||!uuid(body.caseId))return invalid();
    if(!owned(cases,body.caseId))return {ok:false,status:404};
    if(command!=='appointment.read'&&cases.get(body.caseId).status==='closed')return {ok:false,status:409};
    const result=appointments(access.userId,command,body);
    if(result.ok&&command!=='appointment.read')audit(command,result.record.id,body.caseId);
    return result;
   }
   case 'partner.create':
   case 'partner.read':
   case 'partner.review':
   case 'partner.transition':
   case 'partner.link':
   case 'partner.unlink':
   case 'partner.case.read':{
    const fields={
     'partner.create':['country','category'],
     'partner.read':['country','category'],
     'partner.review':['id','requirement','status','version'],
     'partner.transition':['id','status','version'],
     'partner.link':['caseId','id'],
     'partner.unlink':['caseId','id'],
     'partner.case.read':['caseId']
    };
    if(!valid(body,fields[command]))return invalid();
    const scoped=Object.hasOwn(body,'caseId');
    if(scoped&&(!uuid(body.caseId)||!owned(cases,body.caseId)))return {ok:false,status:404};
    if(scoped&&command!=='partner.case.read'&&cases.get(body.caseId).status==='closed')return {ok:false,status:409};
    const result=partners.execute(access.userId,command,body,scoped?cases.get(body.caseId).destination:null);
    if(result.ok&&!['partner.read','partner.case.read'].includes(command))audit(command,result.record.id,scoped?body.caseId:null);
    return result;
   }
   case 'report.read':
   case 'notifications.read':{
    if(!valid(body,[]))return invalid();
    const scopedCases=[...cases.values()].filter(c=>c.owner===access.userId).map(project);
    const report=buildInternalReport({
     now:clock(),cases:scopedCases,
     clientCount:[...clients.values()].filter(c=>c.owner===access.userId).length,
     tasksFor:caseId=>tasks.execute('task.read',{caseId}).items,
     checklistFor:caseId=>checklists.execute('checklist.read',{caseId}),
     partners:partners.execute(access.userId,'partner.read',{country:null,category:null},null).items
    });
    return command==='report.read'?{ok:true,status:200,report}:{ok:true,status:200,items:report.notifications,deliveryEnabled:false};
   }
   case 'workspace.read':{
    if(!valid(body,[]))return invalid();
    return {ok:true,status:200,clients:[...clients.values()].filter(x=>x.owner===access.userId).map(project),cases:[...cases.values()].filter(x=>x.owner===access.userId).map(project),events:events.filter(x=>x.owner===access.userId).map(project)};
   }
   default:return invalid();
  }
 };
}
