'use strict';
const byId=id=>document.getElementById(id);
let token='',client=null,caseRecord=null,busy=false;
const actions=['connect','client','case','review','checklist','task','report'];
function render(){for(const id of actions)byId(id).disabled=busy||({connect:false,client:!token,case:!client,review:caseRecord?.status!=='draft',checklist:!caseRecord,task:!caseRecord,report:!token})[id]}
async function call(command,body={}){
 const res=await fetch('/command',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({command,body}),cache:'no-store',credentials:'omit'});
 const data=await res.json();
 if(!res.ok)throw new Error(data.error||'Operation failed');
 byId('output').textContent=JSON.stringify(data,null,2);return data;
}
function bind(id,fn){byId(id).addEventListener('click',async()=>{if(busy)return;busy=true;render();byId('status').textContent='Working';try{await fn();byId('status').textContent='Completed'}catch(e){byId('status').textContent=e.message;byId('output').textContent=''}finally{busy=false;render()}})}
bind('connect',async()=>{token=byId('token').value;byId('token').value='';client=null;caseRecord=null;try{await call('workspace.read')}catch(e){token='';throw e}});
bind('client',async()=>{client=(await call('client.create')).record;caseRecord=null});
bind('case',async()=>{caseRecord=(await call('case.create',{clientId:client.id,destination:byId('destination').value})).record});
bind('review',async()=>{caseRecord=(await call('case.transition',{id:caseRecord.id,status:'review',version:caseRecord.version})).record});
bind('checklist',()=>call('checklist.initialize',{caseId:caseRecord.id}));
bind('task',()=>call('task.create',{caseId:caseRecord.id,code:'planning_review',priority:'normal',dueDate:null,assignment:'case_owner'}));
bind('report',()=>call('report.read'));render();
