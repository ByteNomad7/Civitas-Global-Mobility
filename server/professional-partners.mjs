import {randomUUID} from 'node:crypto';
import {requirements} from '../partner-model.mjs';
const countries=['BR','MX','UY','CR'];
const categories=['immigration_lawyer','healthcare_provider','translator','relocation_specialist'];
const reviewStates=['pending','demo_checked','needs_review'];
const transitions={research_pending:['demo_review'],demo_review:['research_pending','demo_reviewed','suspended'],demo_reviewed:['demo_review','suspended'],suspended:['demo_review']};
const fail=status=>({ok:false,status});
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
const view=({owner,...p})=>({...p,checks:p.checks.map(c=>({...c})),referralAllowed:false});
const success=p=>({ok:true,status:200,record:view(p)});
// Synthetic internal records only. No real professional identity, credential, or referral.
export function createPartnerStore({clock=()=>new Date()}={}){
 const partners=new Map(),links=new Map();
 return {execute(owner,command,body,destination){
  if(command==='partner.create'){
   if(!countries.includes(body.country)||!categories.includes(body.category))return fail(400);
   const p={id:randomUUID(),owner,country:body.country,category:body.category,kind:'synthetic',status:'research_pending',version:1,checks:requirements.map(requirement=>({requirement,status:'pending'})),updatedAt:clock().toISOString()};
   partners.set(p.id,p);return success(p);
  }
  if(command==='partner.read'){
   if(body.country!==null&&!countries.includes(body.country)||body.category!==null&&!categories.includes(body.category))return fail(400);
   return {ok:true,status:200,items:[...partners.values()].filter(p=>p.owner===owner&&(body.country===null||p.country===body.country)&&(body.category===null||p.category===body.category)).map(view),referralAllowed:false};
  }
  const caseLinks=links.get(body.caseId)??new Set();
  if(command==='partner.case.read'){
   return {ok:true,status:200,items:[...caseLinks].map(id=>partners.get(id)).filter(p=>p?.owner===owner&&p.country===destination).map(view),referralAllowed:false};
  }
  if(!uuid(body.id))return fail(400);
  const old=partners.get(body.id);
  if(!old||old.owner!==owner)return fail(404);
  if(command==='partner.link'||command==='partner.unlink'){
   if(old.country!==destination)return fail(409);
   if(command==='partner.link'){
    if(old.status!=='demo_reviewed'||!old.checks.every(c=>c.status==='demo_checked')||caseLinks.has(old.id))return fail(409);
    caseLinks.add(old.id);links.set(body.caseId,caseLinks);
   }else{
    if(!caseLinks.has(old.id))return fail(404);
    caseLinks.delete(old.id);
   }
   return success(old);
  }
  if(!Number.isSafeInteger(body.version)||body.version<1)return fail(400);
  if(old.version!==body.version)return fail(409);
  const next={...old,version:old.version+1,updatedAt:clock().toISOString(),checks:old.checks.map(c=>({...c}))};
  if(command==='partner.review'){
   if(!requirements.includes(body.requirement)||!reviewStates.includes(body.status))return fail(400);
   if(old.status!=='demo_review')return fail(409);
   const check=next.checks.find(c=>c.requirement===body.requirement);
   if(check.status===body.status)return fail(409);
   check.status=body.status;
  }else if(command==='partner.transition'){
   if(!transitions[old.status].includes(body.status))return fail(409);
   if(body.status==='demo_reviewed'&&!old.checks.every(c=>c.status==='demo_checked'))return fail(409);
   next.status=body.status;
   if(body.status==='demo_review')next.checks=next.checks.map(c=>({...c,status:'pending'}));
  }else return fail(400);
  partners.set(next.id,next);return success(next);
 }};
}
