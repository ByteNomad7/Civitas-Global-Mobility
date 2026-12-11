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
    cases.push({id:c.id,destination:c.destination,status:c.status,checklist:checklist.map(x=>({code:x.code,status:x.status})),progress:{checked:checklist.filter(x=>x.status==='demo_checked').length,total:checklist.length}});
   }
   return {ok:true,status:200,mode:'synthetic-client-readonly',cases};
  }catch{return {ok:false,status:503}}
 }
}
