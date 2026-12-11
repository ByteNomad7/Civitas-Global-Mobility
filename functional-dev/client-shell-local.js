'use strict';
(()=>{
 const status=document.getElementById('client-status');
 document.querySelectorAll('[data-client-unavailable]').forEach(a=>a.addEventListener('click',()=>{status.textContent='This module is unavailable in the synthetic workspace.'}));
 // Original shell controls are design-only unless explicitly bound. Never pretend that
 // notifications, language switching or account settings are operational.
 for(const b of document.querySelectorAll('button')){
  if(b.id.startsWith('client-'))continue;
  b.disabled=true;b.setAttribute('aria-disabled','true');b.title='Unavailable in local synthetic review';
 }
})();
