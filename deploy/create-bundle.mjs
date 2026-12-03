import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
const files = { 'package.json': JSON.stringify({name:'folio-runtime',version:'1.0.0',private:true,type:'module',dependencies:{express:'5.3.0'}}) };
function collect(directory) {
  for (const entry of readdirSync(directory, {withFileTypes:true})) {
    const name=join(directory,entry.name);
    if(entry.isDirectory()) collect(name);
    else files[name.replaceAll('\\','/')]=readFileSync(name,'utf8');
  }
}
collect('dist'); collect('server');
const variables = {
  NODE_ENV:'production', PORT:'3000', DATABASE_PATH:'/data/notes.sqlite',
  FOLIO_BOOTSTRAP:readFileSync('deploy/bootstrap.cjs').toString('base64')
};
const bundle=gzipSync(JSON.stringify(files)).toString('base64');
const parts=bundle.match(/.{1,25000}/g);
variables.FOLIO_BUNDLE_PARTS=String(parts.length);
parts.forEach((part,i)=>variables[`FOLIO_BUNDLE_${i}`]=part);
writeFileSync(process.argv[2] || 'runtime-variables.json',JSON.stringify(variables));
console.log(`Prepared ${Object.keys(files).length} runtime files.`);
