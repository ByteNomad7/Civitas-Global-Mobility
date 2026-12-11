// Pure synthetic internal reporting. No delivery, persistence, or external effects.
const DAY=86400000;
export function buildInternalReport({now,cases,clientCount,tasksFor,checklistFor,partners}){
 const today=now.toISOString().slice(0,10);
 const start=Date.parse(today+'T00:00:00Z');
 const horizon=new Date(start+7*DAY).toISOString().slice(0,10);
 const counts={draft:0,review:0,planning:0,closed:0};
 const notifications=[],caseProgress=[];
 let taskTotal=0,taskCompleted=0,taskOverdue=0,checkTotal=0,checkChecked=0;
 const notify=(type,entityId,caseId=null)=>notifications.push({id:[type,caseId??'directory',entityId].join(':'),type,entityId,caseId,kind:'synthetic'});
 for(const c of cases){
  counts[c.status]++;
  const tasks=tasksFor(c.id),checklist=checklistFor(c.id);
  const completed=tasks.filter(t=>t.status==='completed').length;
  const overdue=tasks.filter(t=>t.overdue).length;
  const progress=checklist.ok?checklist.progress:{checked:0,total:0};
  taskTotal+=tasks.length;taskCompleted+=completed;checkTotal+=progress.total;checkChecked+=progress.checked;
  const open=c.status!=='closed';
  if(open)taskOverdue+=overdue;
  caseProgress.push({caseId:c.id,destination:c.destination,status:c.status,tasks:{total:tasks.length,completed,overdue:open?overdue:0},checklist:{...progress,initialized:checklist.ok===true}});
  if(!open)continue;
  for(const t of tasks){
   if(!['pending','in_progress'].includes(t.status)||t.dueDate===null)continue;
   if(t.dueDate<today)notify('task_overdue',t.id,c.id);
   else if(t.dueDate<=horizon)notify('task_due_soon',t.id,c.id);
  }
  if(!checklist.ok)notify('checklist_not_initialized',c.id,c.id);
  else if(progress.checked<progress.total)notify('checklist_incomplete',c.id,c.id);
 }
 const partnerCounts={research_pending:0,demo_review:0,demo_reviewed:0,suspended:0};
 for(const p of partners){
  partnerCounts[p.status]++;
  if(p.status==='research_pending'||p.status==='demo_review')notify('partner_review_pending',p.id);
  if(p.status==='suspended')notify('partner_suspended',p.id);
  // Demo freshness reminder only; no actual credential expiry claim.
  if(p.status==='demo_reviewed'&&now.valueOf()-Date.parse(p.updatedAt)>=90*DAY)notify('partner_demo_review_due',p.id);
 }
 notifications.sort((a,b)=>a.id.localeCompare(b.id));
 return {kind:'synthetic',asOf:now.toISOString(),clients:clientCount,cases:{total:cases.length,active:cases.length-counts.closed,byStatus:counts},tasks:{total:taskTotal,completed:taskCompleted,activeOverdue:taskOverdue},checklists:{total:checkTotal,checked:checkChecked},partners:{total:partners.length,byStatus:partnerCounts},caseProgress,notifications,deliveryEnabled:false,commercialOperationsEnabled:false};
}
