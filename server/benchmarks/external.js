// Independent public dataset evaluation; no LLM calls or external-user claims.
import {writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {loadHotpot,loadSciFact,scoreEvidence,hashes} from './external-cases.js';
import {prefixBaseline,bm25Baseline,baselineChunks} from './real-baselines.js';
import {optimizeContext} from '../src/v2/engine.js';
import {countTokens} from '../src/services/tokenizer.js';
const args=process.argv.slice(2),dir=args[args.indexOf('--dataset-dir')+1];
if(!args.includes('--dataset-dir')||!dir)throw Error('Provide --dataset-dir');
const hotpot=await loadHotpot(dir),scifact=await loadSciFact(dir);
const methods=['prefix','bm25','fusion'],budgets=[192,384],rows=[];
const count=t=>countTokens(t,'gpt-4').count,mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
const median=x=>{const y=[...x].sort((a,b)=>a-b);return (y[Math.floor((y.length-1)/2)]+y[Math.ceil((y.length-1)/2)])/2;};
function ci(a){let seed=221;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);const v=Array.from({length:1000},()=>mean(a.map(()=>a[Math.floor(rand()*a.length)]))).sort((a,b)=>a-b);return [v[25],v[974]];}
count('warm');
for(const [dataset,cases] of [['hotpotqa',hotpot],['scifact',scifact.cases]])for(const [i,c] of cases.entries()){
 const raw=count(c.sources.map(s=>s.text).join('\n\n'));
 for(const budget of budgets){
  for(const method of methods){
   const start=performance.now();
   const result=method==='prefix'?prefixBaseline(c.sources,budget):method==='bm25'?bm25Baseline(baselineChunks(c.sources,budget),c.query,budget):await optimizeContext({sources:c.sources,query:c.query,budget,mode:'fast',strategy:'fusion'});
   const tokens=count(result.context);const evidence=scoreEvidence(c,result);
   const provenanceValid=result.provenance.every(p=>{const source=c.sources.find(s=>s.id===p.sourceId);return source&&p.start>=0&&p.end<=source.text.length&&p.end>p.start&&(p.text===undefined||source.text.slice(p.start,p.end)===p.text);});
   rows.push({dataset,id:c.id,type:c.type,budget,method,...evidence,tokens,rawTokens:raw,compliant:tokens<=budget,provenanceValid,latencyMs:Math.round(performance.now()-start)});
  }
 }
 if((i+1)%25===0)console.error(dataset,i+1,'/',cases.length);
}
const datasets={};
for(const [dataset,cases] of [['hotpotqa',hotpot],['scifact',scifact.cases]]){
 const metrics={};for(const budget of budgets){metrics[budget]={};const base=new Map(rows.filter(r=>r.dataset===dataset&&r.budget===budget&&r.method==='bm25').map(r=>[r.id,r.recall]));for(const method of methods){const selected=rows.filter(r=>r.dataset===dataset&&r.budget===budget&&r.method===method),diff=selected.map(r=>r.recall-base.get(r.id));metrics[budget][method]={recall:mean(selected.map(r=>r.recall)),completeEvidence:mean(selected.map(r=>Number(r.complete))),hitRate:mean(selected.map(r=>Number(r.hit))),budgetCompliance:mean(selected.map(r=>Number(r.compliant))),provenanceValidity:mean(selected.map(r=>Number(r.provenanceValid))),medianReduction:median(selected.map(r=>1-r.tokens/r.rawTokens)),medianLatencyMs:median(selected.map(r=>r.latencyMs)),deltaVsBM25:mean(diff),paired95CI:ci(diff)};}}
 datasets[dataset]={cases:cases.length,metric:dataset==='hotpotqa'?'Supporting sentence macro-recall (all non-whitespace characters covered by provenance)':'Relevant document macro-recall (at least one retained segment from labeled document; not sentence-level verification)',metrics};
}
const coverage=scifact.cases.map(c=>c.relevant.filter(id=>c.sources.some(s=>s.id===id)).length/c.relevant.length);
datasets.scifact.corpusSize=scifact.corpusSize;datasets.scifact.candidateRecallAt10=mean(coverage);datasets.scifact.candidateHitRate=mean(coverage.map(x=>Number(x>0)));
const summary={methods,budgets,datasets,runs:rows.length,hashes,limitations:'HotpotQA first 200 validation rows, distractor setting with gold passages supplied; SciFact all labeled test claims, BM25 top-10 corpus candidates without gold injection. Retrieval only, not answer accuracy or independent developer adoption.'};
console.log(JSON.stringify(summary,null,2));
if(args.includes('--write')){await writeFile(new URL('./external-results.json',import.meta.url),JSON.stringify(summary,null,2)+'\n');await writeFile(new URL('./external-rows.json.gz',import.meta.url),gzipSync(JSON.stringify(rows)));}
if(rows.some(r=>!r.compliant||!r.provenanceValid))process.exitCode=1;
