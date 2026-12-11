// Server-only synthetic checklist state. No file or personal-data fields.
const codes=Object.freeze(['identity_requirements','entry_requirements','civil_record_requirements','professional_review','travel_preparation']);
const transitions=Object.freeze({pending:['in_review'],in_review:['pending','demo_checked'],demo_checked:['in_review']});
const fail=status=>({ok:false,status});
const copy=items=>items.map(item=>({...item}));
export function createChecklistStore(){
 const lists=new Map();
 // Only call from the authorized case service after verifying case ownership.
 return {execute(command,{caseId,code,status,version}){
  if(command==='checklist.initialize'){
   if(lists.has(caseId))return fail(409);
   const items=codes.map(code=>({code,status:'pending',version:1}));
   lists.set(caseId,items);
   return {ok:true,status:200,items:copy(items),template:'generic-demo-v1'};
  }
  const items=lists.get(caseId);
  if(!items)return fail(404);
  if(command==='checklist.read')return {ok:true,status:200,items:copy(items),template:'generic-demo-v1',progress:{checked:items.filter(i=>i.status==='demo_checked').length,total:items.length}};
  if(command!=='checklist.transition'||!codes.includes(code)||typeof status!=='string'||!Number.isSafeInteger(version)||version<1)return fail(400);
  const item=items.find(i=>i.code===code);
  if(item.version!==version||!transitions[item.status].includes(status))return fail(409);
  item.status=status;item.version++;
  return {ok:true,status:200,record:{...item}};
 }};
}
