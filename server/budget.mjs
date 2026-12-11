// Synthetic estimates only, denominated in USD cents; no payments or market estimates.
export const categories=Object.freeze(['travel','housing','documentation','professional_services','healthcare','contingency']);
export function createBudgetStore(){
 const budgets=new Map();
 return function execute(owner,command,body){
  const valid=keys=>body&&typeof body==='object'&&!Array.isArray(body)&&Object.keys(body).length===keys.length&&keys.every(k=>Object.hasOwn(body,k));
  const fail=status=>({ok:false,status});
  const key=owner+':'+body.caseId;
  const budget=budgets.get(key)??{version:0,items:[]};
  const read=()=>({ok:true,status:200,budget:{caseId:body.caseId,kind:'synthetic',currency:'USD',version:budget.version,items:budget.items.map(i=>({...i})),totalCents:budget.items.reduce((s,i)=>s+i.estimateCents,0)}});
  if(command==='budget.read')return valid(['caseId'])?read():fail(400);
  if(command!=='budget.set'||!valid(['caseId','category','estimateCents','version'])||!categories.includes(body.category)||!Number.isSafeInteger(body.estimateCents)||body.estimateCents<0||body.estimateCents>100000000||!Number.isSafeInteger(body.version)||body.version<0)return fail(400);
  if(body.version!==budget.version)return fail(409);
  const items=budget.items.filter(i=>i.category!==body.category);
  if(body.estimateCents>0)items.push({category:body.category,estimateCents:body.estimateCents});
  items.sort((a,b)=>categories.indexOf(a.category)-categories.indexOf(b.category));
  budgets.set(key,{version:budget.version+1,items});return {ok:true,status:200,record:{id:body.caseId,version:budget.version+1}};
 }
}
