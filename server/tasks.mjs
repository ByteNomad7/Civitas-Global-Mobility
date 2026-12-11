import {randomUUID} from 'node:crypto';
const codes=['requirements_review','planning_review','checklist_review','professional_consultation','case_milestone'];
const priorities=['low','normal','high'];
const assignments=['unassigned','case_owner','demo_reviewer'];
const transitions={pending:['pending','in_progress','cancelled'],in_progress:['in_progress','pending','completed','cancelled'],completed:[],cancelled:[]};
const fail=status=>({ok:false,status});
function validDate(value){
 if(value===null)return true;
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'2000-01-01'||value>'2099-12-31')return false;
 const date=new Date(value+'T00:00:00Z');
 return Number.isFinite(date.valueOf())&&date.toISOString().slice(0,10)===value;
}
// Internal synthetic store. Caller must authorize and scope to the case first.
export function createTaskStore({clock=()=>new Date()}={}){
 const byCase=new Map();
 return {execute(command,body){
  const {caseId,code,priority,dueDate,assignment,id,status,version}=body;
  const items=byCase.get(caseId)??new Map();
  if(command==='task.read'){
   const today=clock().toISOString().slice(0,10);
   const tasks=[...items.values()].map(item=>({...item,overdue:item.dueDate!==null&&item.dueDate<today&&['pending','in_progress'].includes(item.status)}));
   return {ok:true,status:200,items:tasks,summary:{total:tasks.length,completed:tasks.filter(t=>t.status==='completed').length,overdue:tasks.filter(t=>t.overdue).length}};
  }
  if(!priorities.includes(priority)||!assignments.includes(assignment)||!validDate(dueDate))return fail(400);
  if(command==='task.create'){
   if(!codes.includes(code))return fail(400);
   const record={id:randomUUID(),caseId,code,priority,dueDate,assignment,status:'pending',version:1,kind:'synthetic'};
   items.set(record.id,record);byCase.set(caseId,items);
   return {ok:true,status:200,record:{...record}};
  }
  if(command!=='task.update'||typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)||typeof status!=='string'||!Number.isSafeInteger(version)||version<1)return fail(400);
  const old=items.get(id);
  if(!old)return fail(404);
  if(old.version!==version||!transitions[old.status].includes(status))return fail(409);
  const record={...old,status,priority,dueDate,assignment,version:old.version+1};
  items.set(id,record);return {ok:true,status:200,record:{...record}};
 }};
}
