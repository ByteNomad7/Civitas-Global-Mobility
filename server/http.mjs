import {authorizeStaff} from './access.mjs';
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'};
export function json(status,body){return new Response(JSON.stringify(body),{status,headers})}
export function createStaffHandler({authorize=authorizeStaff,readResearch}={}){
 return async function handler(request){
  if(request.method!=='GET')return json(405,{error:'Method not allowed'});
  const access=await authorize(request,'research.read');
  if(!access.ok)return json(access.status,{error:'Access unavailable'});
  if(typeof readResearch!=='function')return json(503,{error:'Data unavailable'});
  try{return json(200,{items:await readResearch(access.userId)})}catch{return json(503,{error:'Data unavailable'})}
 }
}
export const staffResearch=createStaffHandler();
