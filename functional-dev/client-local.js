'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const countries={BR:'Brazil',MX:'Mexico',UY:'Uruguay',CR:'Costa Rica'};
 let token='',cases=[],busy=false,preferences=null;
 function formatDate(s){return preferences?.dateFormat==='local'?new Intl.DateTimeFormat(preferences.language==='fr'?'fr-FR':'en-US',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'}).format(new Date(s))+' UTC':s.replace('T',' ').slice(0,16)+' UTC'}
 function preferenceControls(){for(const id of ['client-language','client-date-format','client-save-preferences'])el(id).disabled=busy||!preferences;if(preferences){el('client-language').value=preferences.language;el('client-date-format').value=preferences.dateFormat}else{el('client-language').value='en';el('client-date-format').value='iso'}}
 function clearPreferences(){preferences=null;preferenceControls();el('client-preference-status').textContent='Not connected'}
 async function loadPreferences(){const r=await fetch('/client-preferences',{headers:{authorization:'Bearer '+token},cache:'no-store',credentials:'omit'});if(!r.ok)throw new Error('Client preferences unavailable');preferences=(await r.json()).preferences;el('client-preference-status').textContent='Preferences loaded';preferenceControls()}
 function render(){const c=cases.find(x=>x.id===el('client-case').value);el('client-country').textContent=c?countries[c.destination]:'—';el('client-stage').textContent=c?.status??'—';el('client-progress').textContent=c?(c.progress.total?c.progress.checked+' / '+c.progress.total+' demo checked':'Not initialized'):'—';el('client-checks').replaceChildren();for(const item of c?.checklist??[]){const li=document.createElement('li');li.textContent=item.code.replaceAll('_',' ')+' · '+item.status.replaceAll('_',' ');el('client-checks').append(li)}const list=el('client-events');list.replaceChildren();for(const event of c?.timeline??[]){const li=document.createElement('li');li.textContent=formatDate(event.at)+' · '+event.label;list.append(li)}const ap=el('client-appointment-list');ap.replaceChildren();for(const a of c?.appointments??[]){const li=document.createElement('li');li.textContent=formatDate(a.startsAt)+' · '+a.type.replaceAll('_',' ')+' · '+a.status;ap.append(li)}const messages=el('client-message-list');messages.replaceChildren();for(const m of c?.messages??[]){const li=document.createElement('li');li.textContent=formatDate(m.at)+' · '+m.sender+' · '+m.template.replaceAll('_',' ');messages.append(li)}const budget=el('client-budget-items');budget.replaceChildren();const usd=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n/100);for(const item of c?.budget?.items??[]){const li=document.createElement('li');li.textContent=item.category.replaceAll('_',' ')+' · '+usd(item.estimateCents);budget.append(li)}el('client-budget-total').textContent=c?'Estimated total: '+usd(c.budget.totalCents):'—';const docs=el('client-document-list');docs.replaceChildren();for(const d of c?.documents??[]){const li=document.createElement('li');li.textContent=d.type.replaceAll('_',' ')+' · '+d.status.replaceAll('_',' ')+' · '+formatDate(d.updatedAt);docs.append(li)}}
 function setCases(next){cases=next;const old=el('client-case').value;el('client-case').replaceChildren(...cases.map(c=>{const o=document.createElement('option');o.value=c.id;o.textContent=c.id.slice(0,8)+' · '+countries[c.destination];return o}));if(cases.some(c=>c.id===old))el('client-case').value=old;el('client-case').disabled=!cases.length;render()}
 el('client-case').addEventListener('change',render);
 el('client-load').addEventListener('click',async()=>{if(busy)return;busy=true;el('client-load').disabled=true;el('client-disconnect').disabled=true;const input=el('client-token');if(input.value){token=input.value;input.value='';clearPreferences();setCases([])}try{const res=await fetch('/client-workspace',{headers:{authorization:'Bearer '+token},cache:'no-store',credentials:'omit'});const data=await res.json();if(!res.ok)throw new Error('Client workspace unavailable');await loadPreferences();setCases(data.cases);el('client-status').textContent='Connected — '+cases.length+' synthetic case(s)'}catch(e){token='';clearPreferences();setCases([]);el('client-status').textContent=e.message}finally{busy=false;preferenceControls();el('client-load').disabled=false;el('client-disconnect').disabled=false}});
 el('client-disconnect').addEventListener('click',()=>{if(busy)return;token='';el('client-token').value='';clearPreferences();setCases([]);el('client-status').textContent='Disconnected'});
 el('client-save-preferences').addEventListener('click',async()=>{
  if(busy||!preferences)return;
  const body={language:el('client-language').value,dateFormat:el('client-date-format').value,version:preferences.version};
  busy=true;preferenceControls();el('client-load').disabled=true;el('client-disconnect').disabled=true;
  try{
   const r=await fetch('/client-preferences',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(body),cache:'no-store',credentials:'omit'});
   if(r.status===409){await loadPreferences();el('client-preference-status').textContent='Preferences changed elsewhere; review and retry'}
   else if(!r.ok)throw new Error('Unable to save preferences');
   else{preferences=(await r.json()).preferences;el('client-preference-status').textContent='Preferences saved'}
   render();
  }catch(e){token='';clearPreferences();setCases([]);el('client-status').textContent=e.message}
  finally{busy=false;preferenceControls();el('client-load').disabled=false;el('client-disconnect').disabled=false}
 });
 preferenceControls();
})();
