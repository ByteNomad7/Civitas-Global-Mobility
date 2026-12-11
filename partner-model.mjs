export const requirements=Object.freeze(['identity','professional_authority','scope_and_jurisdiction','credential_validity','insurance_or_documented_exception','disciplinary_check','agreement','privacy_and_referral_review','independent_compliance_review']);
export const countries=['Brazil','Mexico','Uruguay','Costa Rica'];
export const categories=['Immigration lawyer','Healthcare provider','Translator','Relocation specialist'];
export const slots=countries.flatMap(country=>categories.map(category=>({country,category,fictional:true,status:'research_pending'})));
export function filterSlots(rows,country,category){return rows.filter(r=>(country==='all'||r.country===country)&&(category==='all'||r.category===category))}
export function referralDecision(){return {allowed:false,reason:'Referrals disabled in prototype; verified live authorization required.'}}
