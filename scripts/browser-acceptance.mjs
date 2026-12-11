import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {startLocalFunctional} from '../server/local-functional.mjs';
import {mkdir} from 'node:fs/promises';
const local=await startLocalFunctional({dashboardRoot:new URL('../.functional-dashboard/',import.meta.url).href});
let browser;
const sizes=[{name:'desktop',width:1440,height:900},{name:'tablet',width:768,height:1024},{name:'mobile',width:390,height:844}];
const results=[];
try{
 browser=await chromium.launch({headless:true});
 await mkdir('browser-evidence',{recursive:true});
 for(const size of sizes){
  const context=await browser.newContext({viewport:{width:size.width,height:size.height}});
  const page=await context.newPage();const errors=[],failed=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.url().startsWith(local.origin)&&r.status()>=500)failed.push(r.status()+' '+new URL(r.url()).pathname)});
  // Deterministic isolated run: no third-party fonts/images or requests.
  await page.route('**/*',route=>route.request().url().startsWith(local.origin+'/')?route.continue():route.abort());
  const loc=id=>page.locator('#'+id);
  async function waitText(id,text){await page.waitForFunction(({id,text})=>document.getElementById(id)?.textContent.includes(text),{id,text},{timeout:10000})}
  async function click(id){await loc(id).click({timeout:10000})}
  async function choose(id,value){await loc(id).selectOption(value)}
  async function connect(field,button,status,expected){await loc(field).fill(local.credential);await click(button);await waitText(status,expected)}
  async function countRows(id,n){await page.waitForFunction(({id,n})=>document.querySelectorAll('#'+id+' tr').length===n,{id,n},{timeout:10000})}
  try{
   await page.goto(local.origin+'/control.html',{waitUntil:'domcontentloaded'});
   const shortcutLinks=await page.locator('#local-workflow-navigation a').all();
   assert.equal(shortcutLinks.length,9);
   for(const link of shortcutLinks){
    const href=await link.getAttribute('href');
    assert.equal(await page.locator(href).count(),1);
    await link.click();
    assert.equal(new URL(page.url()).hash,href);
   }
   await loc('local-token').fill('invalid');await click('dashboard-load');await waitText('dashboard-status','Unable to load');
   await connect('local-token','dashboard-load','dashboard-status','Synthetic workspace loaded');
   await connect('case-token','case-connect','case-operation-status','Completed');
   const baseline=await loc('local-case-rows').locator('tr').count();
   await click('case-new-client');
   await page.waitForFunction(()=>!document.getElementById('case-create').disabled);
   await choose('case-destination','BR');await click('case-create');await countRows('local-case-rows',baseline+1);
   await page.waitForFunction(()=>!document.getElementById('case-transition').disabled);
   const cid=await loc('case-select').inputValue();
   await choose('case-next-status','review');await click('case-transition');
   await page.waitForFunction(()=>Array.from(document.querySelectorAll('#case-select option')).some(o=>o.selected&&o.textContent.endsWith('review')));
   await click('check-init');await waitText('check-progress','0 / 5');
   const first=loc('check-rows').locator('div').first();
   await first.getByRole('button',{name:'in review',exact:true}).click();
   await first.getByRole('button',{name:'demo checked',exact:true}).click();
   await waitText('check-progress','1 / 5');
   await loc('task-due').fill('2000-01-01');await choose('task-priority','high');await click('task-new');
   await countRows('task-rows',1);await waitText('task-rows','Overdue');
   await choose('task-status','in_progress');await click('task-save');await waitText('task-rows','in_progress');
   await choose('task-status','completed');await click('task-save');await waitText('task-rows','completed');
   // Exercise actual staff controls for all newly integrated modules.
   await loc('appointment-date').fill(new Date(Date.now()+86400000).toISOString().slice(0,16));
   await click('appointment-create');await waitText('appointment-list','requested');
   await choose('appointment-next','scheduled');await click('appointment-update');await waitText('appointment-list','scheduled');
   await choose('message-template','workspace_ready');await click('message-send');await waitText('message-list','workspace ready');
   await choose('budget-category','travel');await loc('budget-amount').fill('1500.50');await click('budget-save');await waitText('budget-total','$1,500.50');
   await choose('budget-category','housing');await loc('budget-amount').fill('2000');await click('budget-save');await waitText('budget-total','$3,500.50');
   await choose('document-type','identity_document');await click('document-request');await waitText('document-list','requested');
   for(const next of ['sample_received','in_review','demo_checked']){
    await choose('document-next',next);await click('document-update');await waitText('document-list',next);
   }
   await connect('partner-token','partner-connect','partner-status','Completed');
   await choose('partner-country','BR');await choose('partner-category','translator');await click('partner-create');
   await page.waitForFunction(()=>!document.getElementById('partner-transition').disabled);
   await choose('partner-next','demo_review');await click('partner-transition');
   await page.waitForFunction(()=>Array.from(document.querySelectorAll('#partner-checks button')).some(b=>!b.disabled&&b.textContent==='demo checked'));
   for(let i=0;i<9;i++){
    const row=loc('partner-checks').locator('div').nth(i);
    await row.getByRole('button',{name:'demo checked',exact:true}).click();
    await page.waitForFunction(i=>document.querySelectorAll('#partner-checks > div')[i]?.querySelector('span')?.textContent.endsWith('demo_checked'),i);
   }
   await choose('partner-next','demo_reviewed');await click('partner-transition');
   await page.waitForFunction(()=>!document.getElementById('partner-link').disabled||Array.from(document.querySelectorAll('#partner-select option')).some(o=>o.selected&&o.textContent.endsWith('demo_reviewed')));
   await choose('partner-case',cid);
   await click('partner-link');await waitText('partner-links','demo_reviewed');
   await choose('partner-next','suspended');await click('partner-transition');await waitText('partner-links','suspended');
   assert.equal(await loc('partner-link').isDisabled(),true);
   await click('partner-unlink');await waitText('partner-links','No loaded associations');
   await click('dashboard-load');await waitText('dashboard-status','Synthetic workspace loaded');
   await page.waitForFunction(()=>Number(document.getElementById('metric-cases').textContent)>0);
   await choose('case-next-status','planning');await click('case-transition');
   await page.waitForFunction(()=>Array.from(document.querySelectorAll('#case-select option')).some(o=>o.selected&&o.textContent.endsWith('planning')));
   await choose('case-next-status','closed');await click('case-transition');
   await page.waitForFunction(()=>Array.from(document.querySelectorAll('#case-select option')).some(o=>o.selected&&o.textContent.endsWith('closed')));
   assert.equal(await loc('task-new').isDisabled(),true);
   assert.equal(await loc('check-init').isDisabled(),true);
   for(const id of ['appointment-create','appointment-update','message-send','budget-save','document-request','document-update'])assert.equal(await loc(id).isDisabled(),true,id+' closed-case protection');
   const dimensions=await page.evaluate(()=>{
    const viewport=innerWidth,documentWidth=document.documentElement.scrollWidth;
    const offenders=[...document.querySelectorAll('body *')].filter(e=>{
     if(e.closest('.overflow-x-auto'))return false;
     const r=e.getBoundingClientRect();return r.width>0&&r.right>viewport+2;
    }).slice(0,20).map(e=>({tag:e.tagName,id:e.id,classes:typeof e.className==='string'?e.className.slice(0,180):'',right:Math.round(e.getBoundingClientRect().right)}));
    return {viewport,document:documentWidth,offenders};
   });
   await page.screenshot({path:'browser-evidence/'+size.name+'.png',fullPage:true});
   assert.deepEqual(errors,[],'Unhandled JavaScript errors');
   assert.deepEqual(failed,[],'Local server errors');
   assert.ok(dimensions.document<=dimensions.viewport+2,'Horizontal page overflow: '+JSON.stringify(dimensions));
   results.push({viewport:size.name,status:'passed',dimensions});
  }catch(e){results.push({viewport:size.name,status:'failed',error:e.message,errors,failed});await page.screenshot({path:'browser-evidence/'+size.name+'-failure.png',fullPage:true}).catch(()=>{})}
  finally{await context.close()}
 }
 console.log('Browser acceptance:',JSON.stringify(results));
 assert.ok(results.every(r=>r.status==='passed'),'Browser acceptance failed');
}finally{await browser?.close();await local.close()}
