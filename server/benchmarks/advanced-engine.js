// Bounded paired regression on a fixed subset of the previously published datasets.
// Not a fresh holdout, no provider calls and no neural downloads.
import {readFile,writeFile} from 'node:fs/promises';
import {gunzipSync,gzipSync} from 'node:zlib';
import {loadHotpot,loadSciFact,scoreEvidence} from './external-cases.js';
import {optimizeContext} from '../src/v2/engine.js';
const args=process.argv.slice(2),dir=args[args.indexOf('--dataset-dir')+1];
if(!args.includes('--dataset-dir')||!dir)throw Error('Provide --dataset-dir');
const n=40,budgets=[192,384],methods=['fusion','adaptive','graph'];
const datasets={hotpotqa:(await loadHotpot(dir)).slice(0,n),scifact:(await loadSciFact(dir)).cases.slice(0,n)};
const archive=JSON.parse(gunzipSync(await readFile(new URL('./external-rows.json.gz',import.meta.url))));
const index=new Map(archive.filter(r=>r.method==='fusion').map(r=>[r.dataset+':'+r.id+':'+r.budget,r]));
const rows=[],mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
for(const [dataset,cases] of Object.entries(datasets))for(const [i,c] of cases.entries()){
 for(const budget of budgets){
  const previous=index.get(dataset+':'+c.id+':'+budget);if(!previous)throw Error('Missing archived baseline');
  rows.push({...previous,route:'fusion'});
  for(const strategy of ['adaptive','graph']){
   const result=await optimizeContext({sources:c.sources,query:c.query,budget,mode:'fast',strategy});
   const provenanceValid=result.provenance.every(p=>c.sources.find(s=>s.id===p.sourceId)?.text.slice(p.start,p.end)===p.text);
   rows.push({dataset,id:c.id,budget,method:strategy,route:result.retrievalDiagnostics.route,...scoreEvidence(c,result),compliant:result.budgetCompliant,provenanceValid,tokens:result.finalTokens,rawTokens:result.originalTokens,latencyMs:result.latencyMs});
  }
 }
 if((i+1)%10===0)console.error(dataset,i+1,'/',cases.length);
}
const summary={cases:2*n,runs:rows.length,newRuns:rows.filter(r=>r.method!=='fusion').length,budgets,methods,limitations:'Previously evaluated first 40 cases per dataset; archived fusion results used for exact paired recall, not latency comparisons. Fast lexical strategies only; no new neural benchmark or generalization claim.',datasets:{}};
for(const [dataset,cases] of Object.entries(datasets)){
 const metrics={};for(const budget of budgets){
  metrics[budget]={};const base=new Map(rows.filter(r=>r.dataset===dataset&&r.budget===budget&&r.method==='fusion').map(r=>[r.id,r.recall]));
  for(const method of methods){const batch=rows.filter(r=>r.dataset===dataset&&r.budget===budget&&r.method===method);metrics[budget][method]={recall:mean(batch.map(r=>r.recall)),completeEvidence:mean(batch.map(r=>Number(r.complete))),budgetCompliance:mean(batch.map(r=>Number(r.compliant))),provenanceValidity:mean(batch.map(r=>Number(r.provenanceValid))),deltaVsFusion:mean(batch.map(r=>r.recall-base.get(r.id))),graphRoutes:batch.filter(r=>r.route==='graph').length};}
 }
 summary.datasets[dataset]={cases:cases.length,metrics};
}
console.log(JSON.stringify(summary,null,2));
if(args.includes('--write')){await writeFile(new URL('./advanced-engine-results.json',import.meta.url),JSON.stringify(summary,null,2)+'\n');await writeFile(new URL('./advanced-engine-rows.json.gz',import.meta.url),gzipSync(JSON.stringify(rows)));}
if(rows.some(r=>!r.compliant||!r.provenanceValid))process.exitCode=1;
