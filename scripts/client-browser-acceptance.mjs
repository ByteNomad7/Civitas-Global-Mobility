import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {startLocalFunctional} from '../server/local-functional.mjs';
const local=await startLocalFunctional({dashboardRoot:new URL('../.functional-dashboard/',import.meta.url).href});
let browser;
try{
 async function call(command,body={},token=local.credential){const res=await fetch(local.origin+'/command',{method:'POST',headers:{origin:local.origin,authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({command,body})});return {status:res.status,data:await res.json()}}
 const a=(await call('client.create')).data.record,b=(await call('client.create')).data.record;
 const ca=(await call('case.create',{clientId:a.id,destination:'BR'})).data.record;
 await call('case.create',{clientId:b.id,destination:'MX'});await call('checklist.initialize',{caseId:ca.id});
 const start=new Date(Date.now()+86400000).toISOString();
 assert.equal((await call('appointment.create',{caseId:ca.id,type:'planning_review',startsAt:start})).status,200);
 assert.equal((await call('message.send',{caseId:ca.id,template:'workspace_ready'})).status,200);
 assert.equal((await call('budget.set',{caseId:ca.id,category:'travel',estimateCents:150050,version:0})).status,200);
 assert.equal((await call('document.request',{caseId:ca.id,type:'identity_document'})).status,200);
 const token=await local.issueClientSession(a.id);
 assert.equal((await call('workspace.read',{},token)).status,401);
 browser=await chromium.launch();
 for(const view of ['client-local.html','client-stitch-local.html'])for(const [width,height] of [[1440,900],[768,1024],[390,844]]){
 const existing=await (await fetch(local.origin+'/client-preferences',{headers:{authorization:'Bearer '+token}})).json();
 await fetch(local.origin+'/client-preferences',{method:'POST',headers:{origin:local.origin,authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({language:'en',dateFormat:'iso',version:existing.preferences.version})});
 const page=await browser.newPage({viewport:{width,height}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith(local.origin+'/')?r.continue():r.abort());
 await page.goto(local.origin+'/'+view);await page.locator('#client-token').fill(local.credential);await page.locator('#client-load').click();await page.waitForFunction(()=>document.querySelector('#client-status').textContent.includes('unavailable'));
 await page.locator('#client-token').fill(token);await page.locator('#client-load').click();await page.waitForFunction(()=>document.querySelector('#client-status').textContent.includes('Connected'));
 assert.equal(await page.locator('#client-case option').count(),1);assert.equal(await page.locator('#client-country').textContent(),'Brazil');assert.equal(await page.locator('#client-checks li').count(),5);assert.equal(await page.locator('#client-events li').count(),2);assert.equal(await page.locator('#client-appointment-list li').count(),1);assert.equal(await page.locator('#client-message-list li').count(),1);assert.equal(await page.locator('#client-budget-items li').count(),1);assert.equal(await page.locator('#client-document-list li').count(),1);assert.ok((await page.locator('#client-document-list').textContent()).includes('identity document'));assert.ok((await page.locator('#client-budget-total').textContent()).includes('$1,500.50'));assert.ok((await page.locator('#client-message-list').textContent()).includes('workspace ready'));assert.ok((await page.locator('#client-events').textContent()).includes('Case opened'));
 assert.equal(await page.locator('#client-case').inputValue(),ca.id);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);
 await page.locator('#client-switch-fr').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'fr');assert.equal(await page.locator('#client-country').textContent(),'Brésil');
 await page.locator('#client-language').selectOption('fr');
 await page.locator('#client-date-format').selectOption('local');
 await page.locator('#client-save-preferences').click();
 await page.waitForFunction(()=>document.querySelector('#client-preference-status').textContent==='Préférences enregistrées');
 await page.locator('#client-load').click();
 await page.waitForFunction(()=>document.querySelector('#client-preference-status').textContent==='Préférences chargées');
 assert.equal(await page.locator('#client-language').inputValue(),'fr');
 assert.equal(await page.locator('#client-date-format').inputValue(),'local');
 assert.equal(await page.locator('html').getAttribute('lang'),'fr');
 assert.ok((await page.locator('#client-events').textContent()).includes('Dossier ouvert'));
 assert.ok((await page.locator('#client-budget-total').textContent()).includes('Total estimé'));
 await page.locator('#client-switch-en').click();assert.equal(await page.locator('html').getAttribute('lang'),'en');
 if(view==='client-stitch-local.html'&&width===390){
  const menu=page.locator('#client-mobile-navigation'),toggle=page.locator('#client-menu-toggle');
  assert.equal(await menu.isVisible(),false);assert.equal(await toggle.getAttribute('aria-expanded'),'false');
  await toggle.click();assert.equal(await menu.isVisible(),true);assert.equal(await toggle.getAttribute('aria-expanded'),'true');
  await page.keyboard.press('Escape');assert.equal(await menu.isVisible(),false);assert.equal(await toggle.evaluate(e=>document.activeElement===e),true);
  await toggle.click();const links=menu.locator('a');assert.equal(await links.count(),10);
  for(const link of await links.all()){const href=await link.getAttribute('href');assert.equal(await page.locator(href).count(),1)}
  await menu.getByRole('link',{name:'Document requirements',exact:true}).click();
  assert.equal(await menu.isVisible(),false);assert.equal(new URL(page.url()).hash,'#client-documents');
  assert.equal(await page.locator('#client-documents').evaluate(e=>document.activeElement===e),true);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await toggle.click();await page.locator('#client-menu-close').click();assert.equal(await menu.isVisible(),false);
  await toggle.click();await page.setViewportSize({width:1440,height:900});await page.waitForFunction(()=>document.getElementById('client-menu-toggle').getAttribute('aria-expanded')==='false');
  assert.equal(await menu.isVisible(),false);await page.setViewportSize({width,height});
 }
 await page.locator('#client-disconnect').click();assert.equal(await page.locator('#client-case option').count(),0);assert.equal(await page.locator('#client-events li').count(),0);
 assert.deepEqual(errors,[]);
 await page.close();console.log('Client browser acceptance passed: '+view+' '+width+'x'+height);
 }
}finally{await browser?.close();await local.close()}
