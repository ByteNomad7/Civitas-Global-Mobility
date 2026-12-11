import {documentTypes,documentStatuses} from './documents.mjs';
import {categories} from './budget.mjs';
import {messageTemplates} from './messages.mjs';
// Explicitly separate customer read contract. No staff credential fallback or production route.
// The resolver must return a trusted, active, verified synthetic client session.
export function createClientWorkspaceReader({resolveVerifiedClient,readOwnedWorkspace}={}){
 return async function read(request){
  if(typeof resolveVerifiedClient!=='function'||typeof readOwnedWorkspace!=='function')return {ok:false,status:503};
  try{
   const identity=await resolveVerifiedClient(request);
   if(!identity)return {ok:false,status:401};
   if(identity.role!=='client'||identity.active!==true||identity.sessionValid!==true||identity.aal!=='aal2'||identity.kind!=='synthetic'||typeof identity.clientId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(identity.clientId))return {ok:false,status:403};
   const workspace=await readOwnedWorkspace(identity.clientId);
   if(!workspace||!Array.isArray(workspace.cases))return {ok:false,status:503};
   const cases=[];
   for(const c of workspace.cases){
    // Defense in depth: reject entire inconsistent adapter response, not just individual rows.
    if(c.clientId!==identity.clientId||c.kind!=='synthetic'||typeof c.id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(c.id)||!['BR','MX','UY','CR'].includes(c.destination)||!['draft','review','planning','closed'].includes(c.status))return {ok:false,status:503};
    const checklist=Array.isArray(c.checklist)?c.checklist:[];
    const allowed=['identity_requirements','entry_requirements','civil_record_requirements','professional_review','travel_preparation'];
    if(checklist.length>5||new Set(checklist.map(x=>x.code)).size!==checklist.length||checklist.some(x=>!allowed.includes(x.code)||!['pending','in_review','demo_checked'].includes(x.status)))return {ok:false,status:503};
    // Only public milestone types; never disclose raw staff audit records, actors or entity IDs.
    const labels={'case.create':'Case opened','case.transition':'Case stage updated','checklist.initialize':'Preparation checklist created','checklist.transition':'Preparation requirement updated'};
    const timeline=[];
    for(const event of c.events??[]){
     if(event.caseId!==c.id)return {ok:false,status:503};
     if(!Object.hasOwn(labels,event.action))continue;
     if(typeof event.at!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(event.at)||!Number.isFinite(Date.parse(event.at)))return {ok:false,status:503};
     timeline.push({label:labels[event.action],at:event.at});
    }
    timeline.sort((a,b)=>a.at.localeCompare(b.at));
    const appointments=[];
    for(const a of c.appointments??[]){
     if(a.caseId!==c.id||a.kind!=='synthetic'||!['planning_review','checklist_review','relocation_orientation'].includes(a.type)||!['requested','scheduled','completed','cancelled'].includes(a.status)||typeof a.startsAt!=='string'||!Number.isFinite(Date.parse(a.startsAt)))return {ok:false,status:503};
     appointments.push({type:a.type,startsAt:a.startsAt,status:a.status});
    }
    appointments.sort((a,b)=>a.startsAt.localeCompare(b.startsAt));
    const messages=[];
    for(const m of c.messages??[]){
     if(m.caseId!==c.id||m.kind!=='synthetic'||!['staff','client'].includes(m.sender)||!messageTemplates[m.sender].includes(m.template)||typeof m.at!=='string'||!Number.isFinite(Date.parse(m.at)))return {ok:false,status:503};
     messages.push({sender:m.sender,template:m.template,at:m.at});
    }
    const budget=c.budget??{caseId:c.id,kind:'synthetic',currency:'USD',items:[],totalCents:0};
    if(budget.caseId!==c.id||budget.kind!=='synthetic'||budget.currency!=='USD'||!Array.isArray(budget.items)||budget.items.length>categories.length||new Set(budget.items.map(i=>i.category)).size!==budget.items.length||budget.items.some(i=>!categories.includes(i.category)||!Number.isSafeInteger(i.estimateCents)||i.estimateCents<=0||i.estimateCents>100000000)||budget.totalCents!==budget.items.reduce((sum,i)=>sum+i.estimateCents,0))return {ok:false,status:503};
    const documents=[];
    for(const d of c.documents??[]){
     if(d.caseId!==c.id||d.kind!=='synthetic'||!documentTypes.includes(d.type)||!documentStatuses.includes(d.status)||typeof d.updatedAt!=='string'||!Number.isFinite(Date.parse(d.updatedAt)))return {ok:false,status:503};
     documents.push({type:d.type,status:d.status,updatedAt:d.updatedAt});
    }
    if(new Set(documents.map(d=>d.type)).size!==documents.length)return {ok:false,status:503};
    cases.push({documents,budget:{currency:'USD',items:budget.items.map(i=>({category:i.category,estimateCents:i.estimateCents})),totalCents:budget.totalCents},messages,appointments,timeline,id:c.id,destination:c.destination,status:c.status,checklist:checklist.map(x=>({code:x.code,status:x.status})),progress:{checked:checklist.filter(x=>x.status==='demo_checked').length,total:checklist.length}});
   }
   return {ok:true,status:200,mode:'synthetic-client-readonly',cases};
  }catch{return {ok:false,status:503}}
 }
}
