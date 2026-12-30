import {writeFile} from 'node:fs/promises';
import {loadHotpot,loadSciFact,scoreEvidence} from './external-cases.js';
import {optimizeContext} from '../src/v2/engine.js';
const dir=process.argv[2];if(!dir)throw Error('Provide dataset directory');
const datasets={hotpotqa:(await loadHotpot(dir)).slice(40,60),scifact:(await loadSciFact(dir)).cases.slice(40,60)};
const methods=[['bm25','bm25','none'],['fusion','fusion','none'],['adaptive','adaptive','none'],['learned','learned','none'],['learned-compact','learned','extractive']];
const budgets=[192,384],rows=[];
const mean=a=>a.reduce((sum,x)=>sum+x,0)/a.length;
const percentile=(a,p)=>[...a].sort((x,y)=>x-y)[Math.max(0,Math.ceil(a.length*p)-1)];
for(const [dataset,cases] of Object.entries(datasets)){
 for(const [i,c] of cases.entries()){
  for(const budget of budgets)for(const [method,strategy,compression] of methods){
   const r=await optimizeContext({sources:c.sources,query:c.query,budget,mode:'fast',strategy,compression});
   rows.push({dataset,id:c.id,budget,method,route:r.retrievalDiagnostics?.route||strategy,...scoreEvidence(c,r),budgetCompliant:r.budgetCompliant,provenanceValid:r.verification.provenanceValid,latencyMs:r.latencyMs,compactedSegments:r.compressionDiagnostics.compactedSegments});
  }
  if((i+1)%5===0)console.error(dataset,i+1,'/',cases.length);
 }
}
const result={trainingCases:80,holdoutCases:40,trainingRows:160,runs:rows.length,budgets,methods:methods.map(x=>x[0]),limitations:'Disjoint IDs from router training; these public cases were previously included in external lexical validation, not a new independent dataset. Local single-process latency, no neural inference or answer-quality measurement.',datasets:{}};
for(const [name,cases] of Object.entries(datasets)){
 const metrics={};
 for(const budget of budgets){metrics[budget]={};for(const [method] of methods){const batch=rows.filter(r=>r.dataset===name&&r.budget===budget&&r.method===method);metrics[budget][method]={recall:mean(batch.map(r=>r.recall)),complete:mean(batch.map(r=>Number(r.complete))),budgetCompliance:mean(batch.map(r=>Number(r.budgetCompliant))),provenanceValidity:mean(batch.map(r=>Number(r.provenanceValid))),medianMs:percentile(batch.map(r=>r.latencyMs),.5),p95Ms:percentile(batch.map(r=>r.latencyMs),.95),graphRoutes:batch.filter(r=>r.route==='graph').length,compactedSegments:batch.reduce((n,r)=>n+r.compactedSegments,0)};}}
 result.datasets[name]={cases:cases.length,metrics};
}
console.log(JSON.stringify(result,null,2));
if(process.argv.includes('--write')){await writeFile(new URL('./learned-router-results.json',import.meta.url),JSON.stringify(result,null,2)+'\n');await writeFile(new URL('./learned-router-rows.json',import.meta.url),JSON.stringify(rows)+'\n');}
if(rows.some(r=>!r.budgetCompliant||!r.provenanceValid))process.exitCode=1;
