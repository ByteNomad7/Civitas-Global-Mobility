'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const countries={BR:'Brazil',MX:'Mexico',UY:'Uruguay',CR:'Costa Rica'};
 let token='',busy=false;
 async function call(command){
  const response=await fetch('/command',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({command,body:{}}),cache:'no-store',credentials:'omit'});
  const data=await response.json();if(!response.ok)throw new Error(data.error||'Unavailable');return data;
 }
 function textRow(parent,values){const row=document.createElement('tr');for(const [i,value] of values.entries()){const cell=document.createElement('td');cell.className=i===0?'py-3.5 px-gutter-lg font-mono text-mono-sm text-light-primary tabular-nums':'py-3.5 px-gutter-md text-light-on-surface-variant';cell.textContent=value;row.append(cell)}parent.append(row)}
 function empty(message){el('metric-cases').textContent='—';el('metric-partners').textContent='—';el('report-asof').textContent='Not connected';el('dashboard-cases').replaceChildren();textRow(el('dashboard-cases'),[message,'','','','']);el('dashboard-activity').textContent=message}
 function render(report,workspace){
  el('metric-cases').textContent=String(report.cases.active);
  el('metric-partners').textContent=String(report.partners.byStatus.research_pending+report.partners.byStatus.demo_review);
  el('report-asof').textContent=new Date(report.asOf).toLocaleString();
  const cases=el('dashboard-cases');cases.replaceChildren();
  const byId=new Map(workspace.cases.map(c=>[c.id,c]));
  for(const c of report.caseProgress.filter(c=>c.status!=='closed')){
   const record=byId.get(c.caseId);textRow(cases,[c.caseId.slice(0,8),'Demo '+(record?.clientId??'').slice(0,8),countries[c.destination]??c.destination,c.status,c.checklist.initialized?c.checklist.checked+' / '+c.checklist.total:'Not initialized']);
  }
  if(!cases.children.length)textRow(cases,['No active synthetic cases','','','','']);
  const activity=el('dashboard-activity');activity.replaceChildren();
  for(const event of [...workspace.events].reverse().slice(0,8)){
   const box=document.createElement('div');box.className='p-gutter-sm rounded bg-light-surface border border-light-outline-variant';
   const date=document.createElement('span');date.className='font-mono text-mono-sm text-light-primary block';date.textContent=event.at;
   const description=document.createElement('span');description.textContent=event.action+' · '+event.id.slice(0,8);box.append(date,description);activity.append(box);
  }
  const alert=document.createElement('p');alert.textContent=report.notifications.length+' active internal alerts';activity.append(alert);
 }
 el('dashboard-load').addEventListener('click',async()=>{
  if(busy)return;busy=true;el('dashboard-load').disabled=true;
  const input=el('local-token');if(input.value){token=input.value;input.value='';}
  el('dashboard-status').textContent='Loading';
  try{const [r,w]=await Promise.all([call('report.read'),call('workspace.read')]);render(r.report,w);el('dashboard-status').textContent='Synthetic workspace loaded'}catch(e){token='';empty('Not connected');el('dashboard-status').textContent='Unable to load: '+e.message}finally{busy=false;el('dashboard-load').disabled=false}
 });
 document.querySelectorAll('[data-local-unavailable]').forEach(a=>a.addEventListener('click',()=>{el('dashboard-status').textContent='This module is not connected in the local dashboard.'}));
})();
