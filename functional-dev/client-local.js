'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const countries={BR:'Brazil',MX:'Mexico',UY:'Uruguay',CR:'Costa Rica'};
 let token='',cases=[],busy=false;
 function render(){const c=cases.find(x=>x.id===el('client-case').value);el('client-country').textContent=c?countries[c.destination]:'—';el('client-stage').textContent=c?.status??'—';el('client-progress').textContent=c?(c.progress.total?c.progress.checked+' / '+c.progress.total+' demo checked':'Not initialized'):'—';el('client-checks').replaceChildren();for(const item of c?.checklist??[]){const li=document.createElement('li');li.textContent=item.code.replaceAll('_',' ')+' · '+item.status.replaceAll('_',' ');el('client-checks').append(li)}}
 function setCases(next){cases=next;const old=el('client-case').value;el('client-case').replaceChildren(...cases.map(c=>{const o=document.createElement('option');o.value=c.id;o.textContent=c.id.slice(0,8)+' · '+countries[c.destination];return o}));if(cases.some(c=>c.id===old))el('client-case').value=old;el('client-case').disabled=!cases.length;render()}
 el('client-case').addEventListener('change',render);
 el('client-load').addEventListener('click',async()=>{if(busy)return;busy=true;el('client-load').disabled=true;el('client-disconnect').disabled=true;const input=el('client-token');if(input.value){token=input.value;input.value='';setCases([])}try{const res=await fetch('/client-workspace',{headers:{authorization:'Bearer '+token},cache:'no-store',credentials:'omit'});const data=await res.json();if(!res.ok)throw new Error('Client workspace unavailable');setCases(data.cases);el('client-status').textContent='Connected — '+cases.length+' synthetic case(s)'}catch(e){token='';setCases([]);el('client-status').textContent=e.message}finally{busy=false;el('client-load').disabled=false;el('client-disconnect').disabled=false}});
 el('client-disconnect').addEventListener('click',()=>{if(busy)return;token='';el('client-token').value='';setCases([]);el('client-status').textContent='Disconnected'});
})();
