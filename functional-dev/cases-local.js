'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const transitions={draft:['review'],review:['draft','planning'],planning:['review','closed'],closed:[]};
 const countries={BR:'Brazil',MX:'Mexico',UY:'Uruguay',CR:'Costa Rica'};
 let token='',connected=false,busy=false,workspace={clients:[],cases:[]};
 let checklist=null,tasks=[],appointments=[],messages=[],budget=null,documents=[];
 const checkTransitions={pending:['in_review'],in_review:['pending','demo_checked'],demo_checked:['in_review']};
 const taskTransitions={pending:['pending','in_progress','cancelled'],in_progress:['in_progress','pending','completed','cancelled'],completed:[],cancelled:[]};
 const selected=()=>workspace.cases.find(c=>c.id===el('case-select').value);
 const option=(value,label)=>{const o=document.createElement('option');o.value=value;o.textContent=label;return o};
 function fill(id,items,chosen){const node=el(id);node.replaceChildren(...items.map(([v,l])=>option(v,l)));if(items.some(([v])=>v===chosen))node.value=chosen}
 function controls(){const c=selected();workControls();appointmentControls();documentControls();el('budget-save').disabled=busy||!connected||!c||c.status==='closed'||!budget;el('message-send').disabled=busy||!connected||!c||c.status==='closed';el('case-connect').disabled=busy;el('case-new-client').disabled=busy||!connected;el('case-client-select').disabled=busy||!connected||!workspace.clients.length;el('case-create').disabled=busy||!connected||!el('case-client-select').value;el('case-select').disabled=busy||!connected||!workspace.cases.length;el('case-next-status').disabled=busy||!connected||!c||!transitions[c.status].length;el('case-transition').disabled=busy||!connected||!c||!transitions[c.status].includes(el('case-next-status').value)}
 function render(){const cid=el('case-client-select').value,caseId=el('case-select').value;fill('case-client-select',workspace.clients.map(c=>[c.id,'Demo '+c.id.slice(0,8)]),cid);fill('case-select',workspace.cases.map(c=>[c.id,c.id.slice(0,8)+' · '+countries[c.destination]+' · '+c.status]),caseId);const rows=el('local-case-rows');rows.replaceChildren();for(const c of workspace.cases){const row=document.createElement('tr');for(const v of [c.id.slice(0,8),c.clientId.slice(0,8),countries[c.destination],c.status,c.version]){const td=document.createElement('td');td.className='p-2';td.textContent=String(v);row.append(td)}rows.append(row)}syncStatus()}
 function syncStatus(){fill('case-next-status',(transitions[selected()?.status]??[]).map(s=>[s,s]),el('case-next-status').value);controls()}
 async function call(command,body={}){const res=await fetch('/command',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({command,body}),cache:'no-store',credentials:'omit'});const data=await res.json();if(!res.ok){if(res.status===401||res.status===403){connected=false;token='';workspace={clients:[],cases:[]};render()}throw new Error(data.error||'Unavailable')}return data}
 async function timeline(){const box=el('local-case-timeline');box.replaceChildren();const c=selected();if(!c){checklist=null;tasks=[];appointments=[];messages=[];budget=null;documents=[];renderDocuments();renderBudget();renderMessages();renderWork();renderAppointments();return;}const data=await call('timeline.read',{caseId:c.id});for(const event of [...data.events].reverse()){const p=document.createElement('p');p.textContent=event.at+' · '+event.action;box.append(p)}await loadWork()}
 async function refresh(){workspace=await call('workspace.read');connected=true;render();await timeline()}
 function bind(id,fn,event='click'){el(id).addEventListener(event,async()=>{if(busy)return;busy=true;controls();try{await fn();el('case-operation-status').textContent='Completed — synthetic records only'}catch(e){el('case-operation-status').textContent=e.message;el('local-case-timeline').replaceChildren();checklist=null;tasks=[];appointments=[];messages=[];budget=null;documents=[];renderDocuments();renderBudget();renderMessages();renderWork();renderAppointments()}finally{busy=false;controls()}})}
 bind('case-connect',async()=>{const value=el('case-token').value;el('case-token').value='';if(value){token=value;connected=false;workspace={clients:[],cases:[]};checklist=null;tasks=[];appointments=[];messages=[];budget=null;documents=[];renderDocuments();renderBudget();renderMessages();renderAppointments();renderWork();render()}await refresh()});
 bind('case-new-client',async()=>{const c=(await call('client.create')).record;await refresh();el('case-client-select').value=c.id});
 bind('case-create',async()=>{const c=(await call('case.create',{clientId:el('case-client-select').value,destination:el('case-destination').value})).record;await refresh();el('case-select').value=c.id;syncStatus();await timeline()});
 bind('case-transition',async()=>{const c=selected();if(!c)return;await call('case.transition',{id:c.id,status:el('case-next-status').value,version:c.version});await refresh()});
 bind('case-select',async()=>{syncStatus();await timeline()},'change');

 function workControls(){
  const c=selected(),open=connected&&!busy&&c&&c.status!=='closed';
  el('check-init').disabled=!open||checklist!==null;
  el('task-new').disabled=!open;
  const task=tasks.find(t=>t.id===el('task-select').value);
  el('task-select').disabled=busy||!connected||!tasks.length;
  el('task-save').disabled=!open||!task||!taskTransitions[task.status].includes(el('task-status').value);
  for(const id of ['task-code','task-priority','task-due','task-assignment','task-status','task-edit-priority','task-edit-due','task-edit-assignment'])el(id).disabled=!open;
  for(const b of el('check-rows').querySelectorAll('button'))b.disabled=!open;
 }
 async function loadWork(){
  const c=selected();checklist=null;tasks=[];appointments=[];messages=[];budget=null;documents=[];renderDocuments();renderBudget();renderMessages();renderWork();renderAppointments();if(!c||!connected)return;
  // A missing checklist is a legitimate uninitialized state, not an authorization failure.
  try{checklist=await call('checklist.read',{caseId:c.id})}catch(e){if(e.message!=='Not found')throw e}
  tasks=(await call('task.read',{caseId:c.id})).items;
  appointments=(await call('appointment.read',{caseId:c.id})).items;
  messages=(await call('message.read',{caseId:c.id})).items;
  budget=(await call('budget.read',{caseId:c.id})).budget;
  documents=(await call('document.read',{caseId:c.id})).items;
  renderDocuments();renderBudget();renderMessages();renderAppointments();renderWork();
 }
 function renderWork(){
  const rows=el('check-rows');rows.replaceChildren();
  el('check-progress').textContent=checklist?checklist.progress.checked+' / '+checklist.progress.total+' demo checked':'Not initialized';
  for(const item of checklist?.items??[]){
   const row=document.createElement('div');row.className='flex flex-wrap gap-2 items-center p-2';
   const label=document.createElement('span');label.textContent=item.code.replaceAll('_',' ')+' · '+item.status+' · v'+item.version;row.append(label);
   for(const next of checkTransitions[item.status]){
    const b=document.createElement('button');b.type='button';b.className='border rounded p-2';b.textContent=next.replaceAll('_',' ');
    b.addEventListener('click',()=>mutateWork('checklist.transition',{caseId:selected().id,code:item.code,status:next,version:item.version}));row.append(b);
   }rows.append(row);
  }
  const old=el('task-select').value;
  fill('task-select',tasks.map(t=>[t.id,t.code.replaceAll('_',' ')+' · '+t.status+' · '+t.id.slice(0,8)]),old);
  const table=el('task-rows');table.replaceChildren();
  for(const t of tasks){const row=document.createElement('tr');for(const v of [t.code,t.status,t.priority,t.dueDate??'No deadline',t.assignment,t.overdue?'Overdue':'—',t.version]){const cell=document.createElement('td');cell.className='p-2';cell.textContent=String(v);row.append(cell)}table.append(row)}
  editTask();workControls();
 }
 function editTask(){
  const t=tasks.find(t=>t.id===el('task-select').value);
  fill('task-status',(taskTransitions[t?.status]??[]).map(s=>[s,s]),t?.status);
  el('task-edit-priority').value=t?.priority??'normal';
  el('task-edit-due').value=t?.dueDate??'';
  el('task-edit-assignment').value=t?.assignment??'unassigned';
  workControls();
 }
 async function mutateWork(command,body){
  if(busy||!connected||!selected()||selected().status==='closed')return;
  busy=true;controls();
  try{await call(command,body);await refresh();el('case-operation-status').textContent='Completed — synthetic records only'}
  catch(e){el('case-operation-status').textContent=e.message;try{await loadWork()}catch{checklist=null;tasks=[];appointments=[];messages=[];budget=null;documents=[];renderDocuments();renderBudget();renderMessages();renderAppointments();renderWork()}}
  finally{busy=false;controls()}
 }
 el('check-init').addEventListener('click',()=>{if(selected())mutateWork('checklist.initialize',{caseId:selected().id})});
 el('task-new').addEventListener('click',()=>{if(selected())mutateWork('task.create',{caseId:selected().id,code:el('task-code').value,priority:el('task-priority').value,dueDate:el('task-due').value||null,assignment:el('task-assignment').value})});
 el('task-select').addEventListener('change',editTask);
 el('task-status').addEventListener('change',workControls);
 el('task-save').addEventListener('click',()=>{const t=tasks.find(t=>t.id===el('task-select').value);if(t&&selected())mutateWork('task.update',{caseId:selected().id,id:t.id,status:el('task-status').value,priority:el('task-edit-priority').value,dueDate:el('task-edit-due').value||null,assignment:el('task-edit-assignment').value,version:t.version})});

 const appointmentStates={requested:['scheduled','cancelled'],scheduled:['completed','cancelled'],completed:[],cancelled:[]};
 function chosenAppointment(){return appointments.find(a=>a.id===el('appointment-select').value)}
 function appointmentControls(){
  const open=connected&&!busy&&selected()&&selected().status!=='closed',a=chosenAppointment();
  el('appointment-create').disabled=!open;
  el('appointment-select').disabled=!open||!appointments.length;
  el('appointment-next').disabled=!open||!appointmentStates[a?.status]?.length;
  el('appointment-update').disabled=!open||!appointmentStates[a?.status]?.includes(el('appointment-next').value);
 }
 function appointmentOptions(){fill('appointment-next',(appointmentStates[chosenAppointment()?.status]??[]).map(s=>[s,s]),el('appointment-next').value);appointmentControls()}
 function renderAppointments(){fill('appointment-select',appointments.map(a=>[a.id,a.type+' · '+a.status]),el('appointment-select').value);const box=el('appointment-list');box.replaceChildren();for(const a of appointments){const li=document.createElement('li');li.textContent=a.startsAt+' · '+a.type+' · '+a.status;box.append(li)}appointmentOptions()}
 bind('appointment-create',async()=>{const c=selected(),date=el('appointment-date').value;if(!c||!date)throw new Error('Select UTC appointment time');await call('appointment.create',{caseId:c.id,type:el('appointment-type').value,startsAt:new Date(date+'Z').toISOString()});await refresh()});
 bind('appointment-update',async()=>{const c=selected(),a=chosenAppointment();if(c&&a){await call('appointment.transition',{caseId:c.id,id:a.id,status:el('appointment-next').value,version:a.version});await refresh()}});
 el('appointment-select').addEventListener('change',appointmentOptions);el('appointment-next').addEventListener('change',appointmentControls);
 function renderMessages(){const list=el('message-list');list.replaceChildren();for(const m of messages){const li=document.createElement('li');li.textContent=m.at+' · '+m.sender+' · '+m.template.replaceAll('_',' ');list.append(li)}}
 bind('message-send',async()=>{const c=selected();if(c){await call('message.send',{caseId:c.id,template:el('message-template').value});await refresh()}});
 function renderBudget(){const box=el('budget-items');box.replaceChildren();const usd=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n/100);for(const i of budget?.items??[]){const li=document.createElement('li');li.textContent=i.category.replaceAll('_',' ')+' · '+usd(i.estimateCents);box.append(li)}el('budget-total').textContent=budget?'Estimated total: '+usd(budget.totalCents):'—'}
 bind('budget-save',async()=>{const c=selected(),value=el('budget-amount').value;if(!c||!budget||!/^\d+(?:\.\d{1,2})?$/.test(value))throw new Error('Enter a nonnegative estimate with up to two decimals');const [whole,fraction='']=value.split('.');const cents=Number(whole)*100+Number(fraction.padEnd(2,'0'));await call('budget.set',{caseId:c.id,category:el('budget-category').value,estimateCents:cents,version:budget.version});await refresh()});
 const documentStates={requested:['sample_received'],sample_received:['in_review'],in_review:['demo_checked','revision_required'],demo_checked:['in_review'],revision_required:['sample_received']};
 function selectedDocument(){return documents.find(d=>d.id===el('document-select').value)}
 function documentControls(){
  const open=connected&&!busy&&selected()&&selected().status!=='closed',d=selectedDocument();
  el('document-request').disabled=!open;el('document-select').disabled=!open||!documents.length;
  el('document-next').disabled=!open||!documentStates[d?.status]?.length;el('document-update').disabled=!open||!documentStates[d?.status]?.includes(el('document-next').value);
 }
 function documentOptions(){fill('document-next',(documentStates[selectedDocument()?.status]??[]).map(s=>[s,s]),el('document-next').value);documentControls()}
 function renderDocuments(){fill('document-select',documents.map(d=>[d.id,d.type+' · '+d.status]),el('document-select').value);const box=el('document-list');box.replaceChildren();for(const d of documents){const li=document.createElement('li');li.textContent=d.type+' · '+d.status;box.append(li)}documentOptions()}
 bind('document-request',async()=>{const c=selected();if(c){await call('document.request',{caseId:c.id,type:el('document-type').value});await refresh()}});
 bind('document-update',async()=>{const c=selected(),d=selectedDocument();if(c&&d){await call('document.transition',{caseId:c.id,id:d.id,status:el('document-next').value,version:d.version});await refresh()}});
 el('document-select').addEventListener('change',documentOptions);el('document-next').addEventListener('change',documentControls);
 el('case-next-status').addEventListener('change',controls);renderWork();renderAppointments();renderMessages();renderBudget();renderDocuments();render();
})();
