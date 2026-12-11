'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const states={research_pending:['demo_review'],demo_review:['research_pending','demo_reviewed','suspended'],demo_reviewed:['demo_review','suspended'],suspended:['demo_review']};
 const names={BR:'Brazil',MX:'Mexico',UY:'Uruguay',CR:'Costa Rica'};
 let token='',connected=false,busy=false,partners=[],cases=[],links=[];
 const selected=()=>partners.find(p=>p.id===el('partner-select').value);
 const selectedCase=()=>cases.find(c=>c.id===el('partner-case').value);
 const checked=p=>p?.checks.length===9&&p.checks.every(c=>c.status==='demo_checked');
 const choices=p=>(states[p?.status]??[]).filter(s=>s!=='demo_reviewed'||checked(p));
 function fill(id,items){const node=el(id),old=node.value;node.replaceChildren(...items.map(([v,l])=>{const o=document.createElement('option');o.value=v;o.textContent=l;return o}));if(items.some(([v])=>v===old))node.value=old}
 function controls(){
  const p=selected(),c=selectedCase(),ready=connected&&!busy,linked=links.some(l=>l.id===p?.id);
  el('partner-connect').disabled=busy;el('partner-create').disabled=!ready;el('partner-select').disabled=!ready||!partners.length;el('partner-case').disabled=!ready||!cases.length;el('partner-next').disabled=!ready||!choices(p).length;
  el('partner-transition').disabled=!ready||!choices(p).includes(el('partner-next').value);
  el('partner-link').disabled=!ready||!p||!c||c.status==='closed'||c.destination!==p.country||p.status!=='demo_reviewed'||!checked(p)||linked;
  el('partner-unlink').disabled=!ready||!p||!c||c.status==='closed'||!linked;
  for(const button of el('partner-checks').querySelectorAll('button'))button.disabled=!ready||p?.status!=='demo_review';
 }
 async function call(command,body={}){const res=await fetch('/command',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({command,body}),cache:'no-store',credentials:'omit'});const data=await res.json();if(!res.ok){if(res.status===401||res.status===403){connected=false;token='';partners=[];cases=[];links=[];render()}throw new Error(data.error||'Unavailable')}return data}
 function renderChecks(){const p=selected(),box=el('partner-checks');box.replaceChildren();fill('partner-next',choices(p).map(s=>[s,s]));for(const c of p?.checks??[]){const row=document.createElement('div');row.className='flex flex-wrap gap-2 items-center p-2';const label=document.createElement('span');label.textContent=c.requirement.replaceAll('_',' ')+' · '+c.status;row.append(label);for(const status of ['pending','demo_checked','needs_review'].filter(s=>s!==c.status)){const b=document.createElement('button');b.type='button';b.className='border rounded p-2';b.textContent=status.replaceAll('_',' ');b.addEventListener('click',()=>run(async()=>{await call('partner.review',{id:p.id,requirement:c.requirement,status,version:p.version});await refresh()}));row.append(b)}box.append(row)}controls()}
 function render(){fill('partner-select',partners.map(p=>[p.id,p.id.slice(0,8)+' · '+p.category+' · '+p.status]));fill('partner-case',cases.map(c=>[c.id,c.id.slice(0,8)+' · '+names[c.destination]+' · '+c.status]));const rows=el('partner-rows');rows.replaceChildren();for(const p of partners){const tr=document.createElement('tr');for(const v of [p.id.slice(0,8),names[p.country],p.category,p.status,p.checks.filter(c=>c.status==='demo_checked').length+'/9',p.version]){const td=document.createElement('td');td.className='p-2';td.textContent=String(v);tr.append(td)}rows.append(tr)}renderChecks();renderLinks()}
 function renderLinks(){const box=el('partner-links');box.replaceChildren();for(const p of links){const line=document.createElement('p');line.textContent=p.id.slice(0,8)+' · '+p.category+' · '+p.status;box.append(line)}if(!links.length)box.textContent='No loaded associations.';controls()}
 async function loadLinks(){links=[];renderLinks();const c=selectedCase();if(c&&connected)links=(await call('partner.case.read',{caseId:c.id})).items;renderLinks()}
 async function refresh(){const [directory,workspace]=await Promise.all([call('partner.read',{country:null,category:null}),call('workspace.read')]);partners=directory.items;cases=workspace.cases;links=[];connected=true;render();await loadLinks()}
 async function run(fn){if(busy)return;busy=true;controls();try{await fn();el('partner-status').textContent='Completed — synthetic records only'}catch(e){el('partner-status').textContent=e.message;links=[];renderLinks()}finally{busy=false;controls()}}
 const bind=(id,fn,event='click')=>el(id).addEventListener(event,()=>run(fn));
 bind('partner-connect',async()=>{const value=el('partner-token').value;el('partner-token').value='';if(value){token=value;connected=false;partners=[];cases=[];links=[];render()}await refresh()});
 bind('partner-create',async()=>{const p=(await call('partner.create',{country:el('partner-country').value,category:el('partner-category').value})).record;await refresh();el('partner-select').value=p.id;renderChecks()});
 bind('partner-transition',async()=>{const p=selected();if(p)await call('partner.transition',{id:p.id,status:el('partner-next').value,version:p.version});await refresh()});
 bind('partner-link',async()=>{const p=selected(),c=selectedCase();if(p&&c)await call('partner.link',{caseId:c.id,id:p.id});await refresh()});
 bind('partner-unlink',async()=>{const p=selected(),c=selectedCase();if(p&&c)await call('partner.unlink',{caseId:c.id,id:p.id});await refresh()});
 bind('partner-case',loadLinks,'change');el('partner-select').addEventListener('change',renderChecks);el('partner-next').addEventListener('change',controls);render();
})();
