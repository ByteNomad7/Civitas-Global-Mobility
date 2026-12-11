import {createServer} from 'node:http';
import {createClientPreferencesStore} from './client-preferences.mjs';
import {createClientWorkspaceReader} from './client-workspace.mjs';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {createAccessGuard} from './access.mjs';
import {createFunctionalCommandHandler} from './functional-command.mjs';
import {Readable} from 'node:stream';
import {readFile,readdir} from 'node:fs/promises';
const same=(a,b)=>typeof a==='string'&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const security={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"};
const assets=new Map([['/',['../functional-dev/index.html','text/html; charset=utf-8']],['/app.js',['../functional-dev/app.js','text/javascript; charset=utf-8']],['/style.css',['../functional-dev/style.css','text/css; charset=utf-8']]]);
export async function startLocalFunctional({port=0,dashboardRoot=null}={}){
 const dashboardAssets=new Map();
 if(dashboardRoot){
  const root=new URL(dashboardRoot);
  for(const name of ['control.html','assets/style-5b11b19fb3afeb33.css','assets/tailwind.css','assets/control.js','assets/preview-controls.js','assets/dashboard-local.js','assets/cases-local.js','assets/partners-local.js','assets/local-responsive.css','client-local.html','assets/client-local.js','assets/client-i18n.js','client-stitch-local.html','assets/client-stitch-local.css','assets/client-shell-local.js',...(await readdir(new URL('assets/',root))).filter(n=>/^style-[a-f0-9]+\.css$/.test(n)).map(n=>'assets/'+n)]){
   const file=new URL(name,root);
   const type=name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8';
   dashboardAssets.set('/'+name,[file,type]);
  }
 }
 const credential=randomBytes(32).toString('hex');
 const authorize=createAccessGuard({resolveVerifiedStaff:async req=>same(req.headers.get('authorization'),'Bearer '+credential)?{userId:'local-synthetic-operator',role:'administrator',active:true,sessionValid:true,aal:'aal2'}:null});
 const handler=createFunctionalCommandHandler({enabled:true,authorize});
 // Local fixture sessions are issued only through the process controller, never HTTP.
 const clientSessions=new Map(),preferences=createClientPreferencesStore();
 async function internal(command,body={}){
  const res=await handler(new Request('http://127.0.0.1/command',{method:'POST',headers:{authorization:'Bearer '+credential,'content-type':'application/json'},body:JSON.stringify({command,body})}));
  const result=await res.json();return {status:res.status,...result};
 }
 async function issueClientSession(clientId){
  const w=await internal('workspace.read');
  if(!w.ok||!w.clients.some(c=>c.id===clientId))throw new Error('Unknown synthetic client');
  const key=randomBytes(32).toString('hex');clientSessions.set(key,clientId);return key;
 }
 const clientRead=createClientWorkspaceReader({
  resolveVerifiedClient:async req=>{
   const token=req.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
   const clientId=clientSessions.get(token);
   return clientId?{role:'client',active:true,sessionValid:true,aal:'aal2',kind:'synthetic',clientId}:null;
  },
  readOwnedWorkspace:async clientId=>{
   const w=await internal('workspace.read');
   if(!w.ok||!w.clients.some(c=>c.id===clientId))throw new Error('Unavailable');
   const cases=[];
   for(const c of w.cases.filter(c=>c.clientId===clientId)){
    const checklist=await internal('checklist.read',{caseId:c.id});
    if(!checklist.ok&&checklist.status!==404)throw new Error('Unavailable');
    const ap=await internal('appointment.read',{caseId:c.id});
    if(!ap.ok)throw new Error('Unavailable');
    const msg=await internal('message.read',{caseId:c.id});
    if(!msg.ok)throw new Error('Unavailable');
    const bp=await internal('budget.read',{caseId:c.id});
    if(!bp.ok)throw new Error('Unavailable');
    const doc=await internal('document.read',{caseId:c.id});
    if(!doc.ok)throw new Error('Unavailable');
    cases.push({...c,documents:doc.items,budget:bp.budget,messages:msg.items,appointments:ap.items,checklist:checklist.items??[],events:w.events.filter(e=>e.caseId===c.id)});
   }
   return {cases};
  }
 });
 let origin;
 const server=createServer(async(req,res)=>{
  const finish=(status,body,type='text/plain; charset=utf-8')=>{res.writeHead(status,{...security,'Content-Type':type});res.end(body)};
  try{
   if(req.socket.remoteAddress!=='127.0.0.1'||req.headers.host!==new URL(origin).host)return finish(403,'Local access only');
   if(req.headers.origin&&req.headers.origin!==origin)return finish(403,'Cross-origin access denied');
   if(req.url==='/client-preferences'){
    const type='application/json; charset=utf-8';
    const respond=(status,data)=>finish(status,JSON.stringify(data),type);
    const token=req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    const clientId=clientSessions.get(token);
    if(!clientId)return respond(401,{ok:false,error:'Client session required'});
    if(req.method!=='GET'&&req.method!=='POST')return respond(405,{ok:false});
    let body;
    if(req.method==='POST'){
     if(req.headers.origin!==origin)return respond(403,{ok:false});
     if(req.headers['content-type']?.split(';')[0]!=='application/json')return respond(415,{ok:false});
     const chunks=[];let total=0;
     for await(const chunk of req){total+=chunk.length;if(total>1024)return respond(413,{ok:false});chunks.push(chunk)}
     try{body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)))}catch{return respond(400,{ok:false})}
    }
    const result=preferences(clientId,req.method,body);
    return respond(result.status,result);
   }
   if(req.url==='/client-workspace'){
    if(req.method!=='GET')return finish(405,'Method not allowed');
    const result=await clientRead(new Request(origin+'/client-workspace',{headers:req.headers}));
    return finish(result.status,JSON.stringify(result.ok?result:{ok:false,error:'Client workspace unavailable'}),'application/json; charset=utf-8');
   }
   if(req.url==='/command'){
    if(req.method!=='POST'||req.headers.origin!==origin)return finish(403,'Same-origin POST required');
    if(Number(req.headers['content-length']??0)>4096)return finish(413,'Request too large');
    const request=new Request(origin+'/command',{method:'POST',headers:req.headers,body:Readable.toWeb(req),duplex:'half'});
    const response=await handler(request);
    return finish(response.status,await response.text(),'application/json; charset=utf-8');
   }
   if(req.method!=='GET'||(!assets.has(req.url)&&!dashboardAssets.has(req.url)))return finish(404,'Not found');
   const [file,type]=dashboardAssets.get(req.url)??assets.get(req.url);
   if(dashboardAssets.has(req.url)){
    res.writeHead(200,{...security,'Content-Security-Policy':security['Content-Security-Policy'].replace("style-src 'self'","style-src 'self' https://fonts.googleapis.com")+"; img-src 'self' data:; font-src https://fonts.gstatic.com",'Content-Type':type});
    return res.end(await readFile(file));
   }
   return finish(200,await readFile(new URL(file,import.meta.url)),type);
  }catch{if(!res.headersSent)finish(503,'Unavailable');else res.end()}
 });
 server.requestTimeout=10000;server.headersTimeout=5000;
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>{origin='http://127.0.0.1:'+server.address().port;resolve()})});
 return {origin,credential,issueClientSession,close:()=>new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()))};
}
