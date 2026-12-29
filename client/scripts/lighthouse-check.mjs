import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
const directory=process.argv[2]||'audit-results';
const floors={accessibility:.95,'best-practices':.90,seo:.95};
let failed=false;
for(const route of ['home','studio','benchmarks']){
  const result=JSON.parse(await readFile(join(directory,route+'.json'),'utf8'));
  if(result.runtimeError){console.error(route,result.runtimeError);failed=true;continue;}
  const scores=Object.fromEntries(Object.entries(result.categories).map(([key,value])=>[key,Math.round(value.score*100)]));
  console.log(route,scores);
  for(const [key,min] of Object.entries({...floors,...(route==='home'?{performance:.80}:{})})){
    if(!(result.categories[key]?.score>=min)){console.error(route,key,'below',min);failed=true;}
  }
}
if(failed)process.exitCode=1;
