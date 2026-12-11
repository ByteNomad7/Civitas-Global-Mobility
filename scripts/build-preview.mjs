import {mkdirSync,copyFileSync,rmSync,lstatSync,writeFileSync} from 'node:fs';
const assets=['index.html','style.css','app.js','intelligence.js','intelligence.json','control.html','control.css','control.js','partners.html','partner-model.mjs','partners.mjs','client.html','client-model.mjs','client.mjs','workspace.html','workspace.css','workspace-model.mjs','workspace.mjs'];
for(const name of assets)if(!lstatSync(name).isFile())throw Error('Missing regular asset: '+name);
rmSync('dist',{recursive:true,force:true});mkdirSync('dist');
for(const name of assets)copyFileSync(name,'dist/'+name);
writeFileSync('dist/robots.txt','User-agent: *\nDisallow: /\n');
console.log('Preview built: '+assets.length+' allowlisted assets');
