// Server-only policy. No caller-supplied identity or role is trusted.
const permissions=Object.freeze({researcher:Object.freeze(['research.read']),reviewer:Object.freeze(['research.read','review.read']),administrator:Object.freeze(['research.read','review.read','staff.read','case.demo.manage'])});
export function createAccessGuard({resolveVerifiedStaff}={}) {
 return async function authorize(request,permission) {
  if(typeof resolveVerifiedStaff!=='function')return {ok:false,status:503};
  if(typeof permission!=='string')return {ok:false,status:403};
  try {
   const identity=await resolveVerifiedStaff(request);
   if(!identity)return {ok:false,status:401};
   if(identity.active!==true||identity.aal!=='aal2'||identity.sessionValid!==true||typeof identity.userId!=='string'||!identity.userId)return {ok:false,status:403};
   if(!Object.hasOwn(permissions,identity.role)||!permissions[identity.role].includes(permission))return {ok:false,status:403};
   return {ok:true,userId:identity.userId,role:identity.role};
  }catch{return {ok:false,status:503}}
 }
}
// Default runtime remains unavailable until a trusted database-backed adapter is installed.
export const authorizeStaff=createAccessGuard();
