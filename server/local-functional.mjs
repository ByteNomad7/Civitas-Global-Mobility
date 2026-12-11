import {createServer} from 'node:http';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {createAccessGuard} from './access.mjs';
import {createFunctionalCommandHandler} from './functional-command.mjs';
import {Readable} from 'node:stream';
import {readFile} from 'node:fs/promises';
const same=(a,b)=>typeof a==='string'&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const security={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"};
const assets=new Map([['/',['../functional-dev/index.html','text/html; charset=utf-8']],['/app.js',['../functional-dev/app.js','text/javascript; charset=utf-8']],['/style.css',['../functional-dev/style.css','text/css; charset=utf-8']]]);
export async function startLocalFunctional({port=0,dashboardRoot=null}={}){
 const dashboardAssets=new Map();
 if(dashboardRoot){
  const root=new URL(dashboardRoot);
  for(const name of ['control.html','assets/style-5b11b19fb3afeb33.css','assets/tailwind.css','assets/control.js','assets/preview-controls.js','assets/dashboard-local.js','assets/cases-local.js','assets/partners-local.js','assets/local-responsive.css']){
   const file=new URL(name,root);
   const type=name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8';
   dashboardAssets.set('/'+name,[file,type]);
  }
 }
 const credential=randomBytes(32).toString('hex');
 const authorize=createAccessGuard({resolveVerifiedStaff:async req=>same(req.headers.get('authorization'),'Bearer '+credential)?{userId:'local-synthetic-operator',role:'administrator',active:true,sessionValid:true,aal:'aal2'}:null});
 const handler=createFunctionalCommandHandler({enabled:true,authorize});
 let origin;
 const server=createServer(async(req,res)=>{
  const finish=(status,body,type='text/plain; charset=utf-8')=>{res.writeHead(status,{...security,'Content-Type':type});res.end(body)};
  try{
   if(req.socket.remoteAddress!=='127.0.0.1'||req.headers.host!==new URL(origin).host)return finish(403,'Local access only');
   if(req.headers.origin&&req.headers.origin!==origin)return finish(403,'Cross-origin access denied');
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
 return {origin,credential,close:()=>new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()))};
}
