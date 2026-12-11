'use strict';
(()=>{const el=id=>document.getElementById(id);
 // Hosted visual samples only. No fetch, persistence, tokens or real identities.
 function table(id,rows){const body=el(id);if(!body)return;body.replaceChildren();for(const values of rows){const tr=document.createElement('tr');for(const v of values){const td=document.createElement('td');td.className='p-2';td.textContent=v;tr.append(td)}body.append(tr)}}
 function text(id,value){if(el(id))el(id).textContent=value}
 text('dashboard-status','Synthetic visual sample — no connection');text('metric-cases','1');text('metric-partners','1');text('report-asof','Illustrative sample');
 table('dashboard-cases',[['DEMO-001','Sample client','Brazil','Review','2 / 5']]);table('local-case-rows',[['DEMO-001','Sample client','Brazil','Review','2']]);
 table('task-rows',[['Checklist review','Pending','High','Not set','Demo reviewer','—','1']]);table('partner-rows',[['DEMO-P01','Brazil','Translator','Demo review','2/9','1']]);
 text('case-operation-status','Visual sample only');text('partner-status','Visual sample only');text('check-progress','2 / 5 illustrative checks');text('client-status','Illustrative read-only sample');text('client-country','Brazil');text('client-stage','Review');text('client-progress','2 / 5 illustrative checks');
 const labels=['Identity requirements','Entry requirements','Civil record requirements','Professional review','Travel preparation'];
 for(const id of ['check-rows','client-checks']){const box=el(id);if(!box)continue;for(const [i,label] of labels.entries()){const item=document.createElement(id==='client-checks'?'li':'p');item.textContent=label+' — '+(i<2?'Demo checked':'Pending');box.append(item)}}
 const timeline=el('client-events');if(timeline)for(const label of ['Case opened','Case stage updated','Preparation checklist created']){const li=document.createElement('li');li.textContent='Illustrative milestone · '+label;timeline.append(li)}
 const checks=el('partner-checks');if(checks)for(const label of ['Identity','Professional authority','Scope and jurisdiction','Credential validity','Insurance','Disciplinary check','Agreement','Privacy and referral review','Independent compliance review']){const p=document.createElement('p');p.textContent=label+' — Synthetic review';checks.append(p)}
})();