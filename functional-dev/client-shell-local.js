'use strict';
(()=>{
 const status=document.getElementById('client-status');
 const toggle=document.getElementById('client-menu-toggle'),menu=document.getElementById('client-mobile-navigation'),close=document.getElementById('client-menu-close');
 function setOpen(open,restore=false){
  menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',window.civitasClientLanguage.translate(open?'Close navigation':'Open navigation'));
  if(open)close.focus();else if(restore&&toggle.getClientRects().length)toggle.focus();
 }
 toggle.addEventListener('click',()=>setOpen(menu.hidden,true));
 close.addEventListener('click',()=>setOpen(false,true));
 menu.addEventListener('click',e=>{const link=e.target.closest('a');if(!link)return;setOpen(false);const target=document.getElementById(link.hash.slice(1));if(target){target.setAttribute('tabindex','-1');target.focus({preventScroll:true});}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){e.preventDefault();setOpen(false,true)}});
 const wide=matchMedia('(min-width:1024px)');wide.addEventListener('change',e=>{if(e.matches)setOpen(false)});
 setOpen(false);
 document.querySelectorAll('[data-client-unavailable]').forEach(a=>a.addEventListener('click',()=>{status.textContent=window.civitasClientLanguage.translate('This module is unavailable in the synthetic workspace.')}));
 // Original shell controls are design-only unless explicitly bound. Never pretend that
 // notifications, language switching or account settings are operational.
 for(const b of document.querySelectorAll('button')){
  if(b.id.startsWith('client-')||['lang-en','lang-fr'].includes(b.id))continue;
  b.disabled=true;b.setAttribute('aria-disabled','true');b.title='Unavailable in local synthetic review';
 }
})();
