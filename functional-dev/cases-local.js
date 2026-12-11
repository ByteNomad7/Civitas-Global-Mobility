'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const transitions={draft:['review'],review:['draft','planning'],planning:['review','closed'],closed:[]};
 const countries={BR:'Brazil',MX:'Mexico',UY:'Uruguay',CR:'Costa Rica'};
 let token='',connected=false,busy=false,workspace={clients:[],cases:[]};
 const selected=()=>workspace.cases.find(c=>c.id===el('case-select').value);
 const option=(value,label)=>{const o=document.createElement('option');o.value=value;o.textContent=label;return o};
 function fill(id,items,chosen){const node=el(id);node.replaceChildren(...items.map(([v,l])=>option(v,l)));if(items.some(([v])=>v===chosen))node.value=chosen}
 function controls(){const c=selected();el('case-connect').disabled=busy;el('case-new-client').disabled=busy||!connected;el('case-client-select').disabled=busy||!connected||!workspace.clients.length;el('case-create').disabled=busy||!connected||!el('case-client-select').value;el('case-select').disabled=busy||!connected||!workspace.cases.length;el('case-next-status').disabled=busy||!connected||!c||!transitions[c.status].length;el('case-transition').disabled=busy||!connected||!c||!transitions[c.status].includes(el('case-next-status').value)}
 function render(){const cid=el('case-client-select').value,caseId=el('case-select').value;fill('case-client-select',workspace.clients.map(c=>[c.id,'Demo '+c.id.slice(0,8)]),cid);fill('case-select',workspace.cases.map(c=>[c.id,c.id.slice(0,8)+' · '+countries[c.destination]+' · '+c.status]),caseId);const rows=el('local-case-rows');rows.replaceChildren();for(const c of workspace.cases){const row=document.createElement('tr');for(const v of [c.id.slice(0,8),c.clientId.slice(0,8),countries[c.destination],c.status,c.version]){const td=document.createElement('td');td.className='p-2';td.textContent=String(v);row.append(td)}rows.append(row)}syncStatus()}
 function syncStatus(){fill('case-next-status',(transitions[selected()?.status]??[]).map(s=>[s,s]),el('case-next-status').value);controls()}
 async function call(command,body={}){const res=await fetch('/command',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({command,body}),cache:'no-store',credentials:'omit'});const data=await res.json();if(!res.ok){if(res.status===401||res.status===403){connected=false;token='';workspace={clients:[],cases:[]};render()}throw new Error(data.error||'Unavailable')}return data}
 async function timeline(){const box=el('local-case-timeline');box.replaceChildren();const c=selected();if(!c)return;const data=await call('timeline.read',{caseId:c.id});for(const event of [...data.events].reverse()){const p=document.createElement('p');p.textContent=event.at+' · '+event.action;box.append(p)}}
 async function refresh(){workspace=await call('workspace.read');connected=true;render();await timeline()}
 function bind(id,fn,event='click'){el(id).addEventListener(event,async()=>{if(busy)return;busy=true;controls();try{await fn();el('case-operation-status').textContent='Completed — synthetic records only'}catch(e){el('case-operation-status').textContent=e.message;el('local-case-timeline').replaceChildren()}finally{busy=false;controls()}})}
 bind('case-connect',async()=>{const value=el('case-token').value;el('case-token').value='';if(value){token=value;connected=false;workspace={clients:[],cases:[]};render()}await refresh()});
 bind('case-new-client',async()=>{const c=(await call('client.create')).record;await refresh();el('case-client-select').value=c.id});
 bind('case-create',async()=>{const c=(await call('case.create',{clientId:el('case-client-select').value,destination:el('case-destination').value})).record;await refresh();el('case-select').value=c.id;syncStatus();await timeline()});
 bind('case-transition',async()=>{const c=selected();if(!c)return;await call('case.transition',{id:c.id,status:el('case-next-status').value,version:c.version});await refresh()});
 bind('case-select',async()=>{syncStatus();await timeline()},'change');
 el('case-next-status').addEventListener('change',controls);render();
})();
