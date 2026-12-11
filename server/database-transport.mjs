// No driver or pool is provisioned. The injected pool must be dedicated and use verified TLS.
// Never accept a pool, SQL statement or verified claim object from an HTTP caller.
const operations=Object.freeze({
 createClient:['create_demo_client',['uuid']],
 createCase:['create_demo_case',['uuid','uuid','text']],
 transitionCase:['transition_demo_case',['uuid','uuid','text','integer']],
 initializeChecklist:['initialize_demo_checklist',['uuid','uuid']],
 transitionChecklist:['transition_demo_checklist',['uuid','uuid','text','text','integer']],
 createTask:['create_demo_task',['uuid','uuid','text','text','date','text']],
 updateTask:['update_demo_task',['uuid','uuid','uuid','text','text','date','text','integer']],
 createPartner:['create_demo_partner',['uuid','text','text']],
 reviewPartner:['review_demo_partner',['uuid','uuid','text','text','integer']],
 transitionPartner:['transition_demo_partner',['uuid','uuid','text','integer']],
 linkPartner:['link_demo_partner',['uuid','uuid','uuid']],
 unlinkPartner:['unlink_demo_partner',['uuid','uuid','uuid']],
 reconcileNotifications:['reconcile_demo_notifications',['uuid']],
 readReport:['read_demo_report',['uuid']]
});
export function createDatabaseTransport({pool,verifySession}={}){
 if(typeof pool?.connect!=='function'||typeof verifySession!=='function')throw new Error('Runtime unavailable');
 return async function execute(request,operation,args=[]){
  const claims=await verifySession(request);
  if(!claims)throw Object.assign(new Error('Authentication required'),{code:'42501'});
  if(!Object.hasOwn(operations,operation)||!Array.isArray(args))throw Object.assign(new Error('Invalid operation'),{code:'22023'});
  const [name,types]=operations[operation];
  if(args.length!==types.length-1||args.some(v=>v!==null&&!['string','number'].includes(typeof v)))throw Object.assign(new Error('Invalid arguments'),{code:'22023'});
  const conn=await pool.connect();let destroy=true;
  try{
   await conn.query('BEGIN');
   await conn.query('SET LOCAL ROLE civitas_demo_gateway');
   await conn.query("SELECT set_config('request.jwt.claims', $1, true)",[JSON.stringify(claims)]);
   await conn.query("SET LOCAL statement_timeout = '5000ms'");
   const placeholders=types.map((t,i)=>'$'+(i+1)+'::'+t).join(',');
   const result=await conn.query('SELECT civitas_private.'+name+'('+placeholders+') AS value',[claims.sub,...args]);
   if(result.rows?.length!==1||!Object.hasOwn(result.rows[0],'value'))throw new Error('Unexpected database result');
   await conn.query('COMMIT');destroy=false;
   return result.rows[0].value;
  }catch(e){try{await conn.query('ROLLBACK')}catch{};throw e}
  finally{conn.release(destroy)}
 };
}
