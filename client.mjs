import {destinations,stages,tasks,categories,budget,progress,serviceAccess} from './client-model.mjs';
const $=id=>document.getElementById(id);
const el=(tag,text='')=>{const e=document.createElement(tag);e.textContent=text;return e};
const selected=new Set();
$('destination').replaceChildren(...destinations.map(n=>{const o=el('option',n);o.value=n;return o}));
function destination(){ $('destination-note').textContent=$('destination').value+' — research only. Confirm all requirements with a qualified local professional.' }
$('destination').addEventListener('change',destination);destination();
$('timeline').replaceChildren(...stages.map((s,i)=>el('li',s+(i===0?' — planning stage':' — not started'))));
function showProgress(){ $('progress').textContent=progress([...selected])+' of '+tasks.length+' personal preparation tasks marked; no legal approval implied.' }
$('tasks').replaceChildren(...tasks.map((t,i)=>{const label=el('label',t);const input=el('input');input.type='checkbox';input.addEventListener('change',()=>{if(input.checked)selected.add(i);else selected.delete(i);showProgress()});label.prepend(input);return label}));
$('reset').addEventListener('click',()=>{selected.clear();$('tasks').querySelectorAll('input').forEach(i=>i.checked=false);showProgress()});showProgress();
function recalc(){try{const values=[...$('costs').querySelectorAll('input')].map(i=>{if(!i.validity.valid)throw Error('invalid');return Math.round(Number(i.value||0)*100)});$('total').textContent=new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR'}).format(budget(values)/100)}catch{$('total').textContent='Enter valid nonnegative estimates within the stated limit.'}}
$('costs').replaceChildren(...categories.map(c=>{const label=el('label',c);const input=el('input');input.type='number';input.min='0';input.max='100000';input.step='0.01';input.value='0';input.addEventListener('input',recalc);label.append(input);return label}));recalc();
if(Object.values(serviceAccess()).some(Boolean))throw Error('Unexpected enabled service');
