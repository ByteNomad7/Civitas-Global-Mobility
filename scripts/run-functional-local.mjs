import {startLocalFunctional} from '../server/local-functional.mjs';
if(!process.argv.includes('--synthetic-only'))throw new Error('Explicit --synthetic-only required');
const local=await startLocalFunctional({port:4178});
console.log('Local synthetic functional harness: '+local.origin);
console.log('One-time process access token (do not share): '+local.credential);
console.log('No real identity or data; state is lost when stopped.');
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await local.close();process.exit(0)});
