import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {selectCases,DATASET_URL,DATASET_SHA,SEED} from './real-cases.js';
import {baselineChunks,prefixBaseline,bm25Baseline,goldSpanRecall} from './real-baselines.js';
import {scoreAnswer} from './qa-metrics.js';
import {optimizeContext} from '../src/v2/engine.js';
import {countTokens} from '../src/services/tokenizer.js';
const options=process.argv.slice(2), value=k=>options[options.indexOf(k)+1];
const path=options.includes('--dataset')?value('--dataset'):null;
const bytes=path?await readFile(path):Buffer.from(await (await fetch(DATASET_URL,{signal:AbortSignal.timeout(60000)})).arrayBuffer());
const sha=createHash('sha256').update(bytes).digest('hex');if(sha!==DATASET_SHA)throw new Error('Dataset checksum mismatch');
const cases=selectCases(JSON.parse(bytes)), budgets=[96,192], rows=[];
const liveOnly=options.includes("--live-only");
const count=t=>countTokens(t,'gpt-4').count;
const median=xs=>{const a=[...xs].sort((a,b)=>a-b);return (a[Math.floor((a.length-1)/2)]+a[Math.ceil((a.length-1)/2)])/2;};
count('warm up tokenizer');
if(!liveOnly)for(const c of cases){const raw=c.sources.map(s=>s.text).join('\n\n');for(const budget of budgets){
  const chunks=baselineChunks(c.sources,budget);
  const methods={prefix:prefixBaseline(c.sources,budget),bm25:bm25Baseline(chunks,c.query,budget)};
  methods.studio=await optimizeContext({sources:c.sources,query:c.query,budget,mode:'fast',strategy:'classic'});
  for(const [method,r] of Object.entries(methods)){const tokens=count(r.context);rows.push({id:c.id,article:c.article,answerable:c.answerable,budget,method,tokens,rawTokens:count(raw),goldSpanRetained:goldSpanRecall(c,r),budgetCompliant:tokens<=budget,latencyMs:r.latencyMs??null});}
}}
const summary={dataset:'SQuAD 2.0 development set',datasetSHA256:sha,seed:SEED,cases:cases.length,answerable:cases.filter(c=>c.answerable).length,unanswerable:cases.filter(c=>!c.answerable).length,budgets,methods:{}};
if(!liveOnly)for(const method of ['prefix','bm25','studio']){summary.methods[method]={};for(const budget of budgets){const r=rows.filter(x=>x.method===method&&x.budget===budget),a=r.filter(x=>x.answerable);summary.methods[method][budget]={goldSpanRecall:a.filter(x=>x.goldSpanRetained).length/a.length,budgetCompliance:r.filter(x=>x.budgetCompliant).length/r.length,medianTokenReduction:median(r.map(x=>1-x.tokens/x.rawTokens)),medianLatencyMs:method==='studio'?median(r.map(x=>x.latencyMs)):null};}}
const report=liveOnly?JSON.parse(await readFile(new URL("./real-results.json",import.meta.url),"utf8")):{summary,rows};
if(options.includes('--live-url')){
 const base=new URL(value('--live-url'));if(base.protocol!=='https:'&&base.hostname!=='localhost'&&base.hostname!=='127.0.0.1')throw new Error('Use HTTPS or localhost');
 const limit=options.includes('--limit')?Number(value('--limit')):4;if(!Number.isInteger(limit)||limit<1||limit>20)throw new Error('Limit must be 1–20');
 const live=[];for(const c of cases.filter(c=>c.answerable).slice(0,limit)){
  const r=await optimizeContext({sources:c.sources,query:c.query,budget:96,mode:'fast'});
  const raw=c.sources.map(s=>s.text).join('\n\n');
  try{const response=await fetch(new URL('/api/evaluate/compare',base),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:c.query,rawContext:raw,engineeredContext:r.context,referenceAnswer:c.answers[0],provider:'groq'}),signal:AbortSignal.timeout(90000)});const out=await response.json();if(!response.ok)throw Error('HTTP '+response.status);
    live.push({id:c.id,model:out.raw.model,raw:scoreAnswer(out.raw.answer,c.answers),studio:scoreAnswer(out.engineered.answer,c.answers),tokensSavedPercent:out.tokensSavedPercent,rawLatencyMs:out.raw.latencyMs,studioLatencyMs:out.engineered.latencyMs});
  }catch(e){live.push({id:c.id,error:e.message});}
 }
 const ok=live.filter(r=>!r.error);report.live={attempted:live.length,completed:ok.length,rawEM:ok.length?ok.reduce((n,r)=>n+r.raw.em,0)/ok.length:null,studioEM:ok.length?ok.reduce((n,r)=>n+r.studio.em,0)/ok.length:null,rawF1:ok.length?ok.reduce((n,r)=>n+r.raw.f1,0)/ok.length:null,studioF1:ok.length?ok.reduce((n,r)=>n+r.studio.f1,0)/ok.length:null,rows:live};
}
console.log(JSON.stringify({summary:report.summary,live:report.live},null,2));
if(options.includes('--write'))await writeFile(new URL('./real-results.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
if(rows.some(r=>!r.budgetCompliant))process.exitCode=1;
if(options.includes("--check") && (summary.methods.studio[96].goldSpanRecall<0.825 || summary.methods.studio[192].goldSpanRecall<0.9))process.exitCode=1;
