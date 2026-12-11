export const destinations=Object.freeze(['Brazil','Mexico','Uruguay','Costa Rica']);
export const stages=Object.freeze(['Explore options','Independent legal assessment','Prepare travel and budget','Confirm professional services','Review application requirements']);
export const tasks=Object.freeze(['Read official destination information','Confirm visa and entry conditions with counsel','Obtain a list of required documents from counsel','Plan accommodation and transport','Confirm medical arrangements with licensed provider','Prepare emergency reserve']);
export const categories=Object.freeze(['Travel','Accommodation','Medical care','Legal and administrative','Emergency reserve']);
export function budget(values){if(!Array.isArray(values)||values.length!==categories.length)throw new TypeError('Invalid budget');return values.reduce((sum,v)=>{if(!Number.isSafeInteger(v)||v<0||v>10000000)throw new RangeError('Invalid cents');return sum+v},0)}
export function progress(ids){return new Set(ids.filter(i=>Number.isInteger(i)&&i>=0&&i<tasks.length)).size}
export function serviceAccess(){return Object.freeze({registration:false,uploads:false,payments:false,referrals:false,submission:false})}
