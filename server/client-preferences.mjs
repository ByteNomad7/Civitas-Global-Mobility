// Only synthetic display preferences. Never accepts account identity or security settings.
export function createClientPreferencesStore(){
 const records=new Map();
 return (clientId,method,body)=>{
  const invalid=()=>({ok:false,status:400});
  if(typeof clientId!=='string'||!clientId)return {ok:false,status:401};
  const current=records.get(clientId)??{language:'en',dateFormat:'iso',version:0};
  if(method==='GET')return {ok:true,status:200,preferences:{...current}};
  if(method!=='POST')return {ok:false,status:405};
  if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==3||!['language','dateFormat','version'].every(k=>Object.hasOwn(body,k))||!['en','fr'].includes(body.language)||!['iso','local'].includes(body.dateFormat)||!Number.isSafeInteger(body.version)||body.version<0)return invalid();
  if(body.version!==current.version)return {ok:false,status:409};
  const next={language:body.language,dateFormat:body.dateFormat,version:current.version+1};
  records.set(clientId,next);return {ok:true,status:200,preferences:{...next}};
 };
}
