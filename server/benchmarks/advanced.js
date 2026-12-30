import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {selectCases,DATASET_SHA,DATASET_URL} from './real-cases.js';
import {baselineChunks,prefixBaseline,bm25Baseline,goldSpanRecall,packChunks} from './real-baselines.js';
import {buildTfidfVectors} from '../src/services/tfidf.js';
import {cosineSimilarity} from '../src/services/similarity.js';
import {optimizeContext} from '../src/v2/engine.js';
import {countTokens} from '../src/services/tokenizer.js';
const args=process.argv.slice(2), get=(name,fallback)=>args.includes(name)?args[args.indexOf(name)+1]:fallback;
const n=Number(get('--questions',200));if(!Number.isSafeInteger(n)||n<10||n>1000)throw Error('questions: 10–1000');
const dataset=get('--dataset',null), bytes=dataset?await readFile(dataset):Buffer.from(await(await fetch(DATASET_URL,{signal:AbortSignal.timeout(60000)})).arrayBuffer());
if(createHash('sha256').update(bytes).digest('hex')!==DATASET_SHA)throw Error('Dataset checksum mismatch');
const parsed=JSON.parse(bytes), historical=new Set(selectCases(parsed).map(x=>x.id));
const cases=selectCases(parsed,80+Math.round(n*.8),20+n-Math.round(n*.8)).filter(x=>!historical.has(x.id));
const count=x=>countTokens(x,'gpt-4').count, rows=[], budgets=[96,192];
const median=a=>{const v=[...a].sort((x,y)=>x-y);return (v[Math.floor((v.length-1)/2)]+v[Math.ceil((v.length-1)/2)])/2;};
function rr(c,r){if(!c.answerable)return null;const at=r.provenance.findIndex(p=>p.sourceId===c.goldId&&c.spans.some(s=>p.start<=s.start&&p.end>=s.end));return at<0?0:1/(at+1);}
function score(c,budget,method,result,ms,raw){const tokens=count(result.context);return {id:c.id,answerable:c.answerable,budget,method,retained:goldSpanRecall(c,result),rr:rr(c,result),tokens,rawTokens:raw,compliant:tokens<=budget,latencyMs:Math.round(ms)};}
const methods=['prefix','bm25','tfidf','classic','fusion'];count('warm');
for(const [i,c] of cases.entries()){
 const raw=count(c.sources.map(s=>s.text).join('\n\n'));
 for(const budget of budgets){
   const chunks=baselineChunks(c.sources,budget);
   for(const method of methods){const start=performance.now();let result;
    if(method==='prefix')result=prefixBaseline(c.sources,budget);
    else if(method==='bm25')result=bm25Baseline(chunks,c.query,budget);
    else if(method==='tfidf'){const vectors=buildTfidfVectors([...chunks.map(x=>x.text),c.query]);result=packChunks(chunks.map((x,i)=>({x,score:cosineSimilarity(vectors[i],vectors.at(-1))})).sort((a,b)=>b.score-a.score).map(x=>x.x),budget);}
    else result=await optimizeContext({sources:c.sources,query:c.query,budget,mode:'fast',strategy:method});
    rows.push(score(c,budget,method,result,performance.now()-start,raw));
   }
 }
 if((i+1)%20===0)console.error('questions',i+1,'/',cases.length);
}
const mean=a=>a.reduce((n,x)=>n+x,0)/a.length;
function ci(a){let seed=1089;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);const values=Array.from({length:1000},()=>mean(a.map(()=>a[Math.floor(rand()*a.length)]))).sort((x,y)=>x-y);return [values[25],values[974]];}
const metrics={};for(const budget of budgets){metrics[budget]={};const bm=new Map(rows.filter(r=>r.budget===budget&&r.method==='bm25'&&r.answerable).map(r=>[r.id,Number(r.retained)]));for(const method of methods){const r=rows.filter(x=>x.budget===budget&&x.method===method),a=r.filter(x=>x.answerable),delta=a.map(x=>Number(x.retained)-bm.get(x.id));metrics[budget][method]={goldSpanRecall:mean(a.map(x=>Number(x.retained))),mrr:mean(a.map(x=>x.rr)),budgetCompliance:mean(r.map(x=>Number(x.compliant))),medianReduction:median(r.map(x=>1-x.tokens/x.rawTokens)),medianLatencyMs:median(r.map(x=>x.latencyMs)),pairedRecallDelta:mean(delta),paired95CI:ci(delta)};}}
const report={summary:{dataset:'SQuAD 2.0 dev, disjoint question IDs from Phase 8; article overlap possible',datasetSHA256:DATASET_SHA,questions:cases.length,answerable:cases.filter(c=>c.answerable).length,methods,budgets,runs:rows.length,metrics,limitations:'Retrieval gold-span recall and MRR, not answer correctness; baseline latency excludes shared segmentation, engine latency includes it.'},rows};
console.log(JSON.stringify(report.summary,null,2));
if(args.includes('--write')){await writeFile(new URL('./advanced-results.json',import.meta.url),JSON.stringify({summary:report.summary},null,2)+'\n');await writeFile(new URL('./advanced-rows.json.gz',import.meta.url),gzipSync(JSON.stringify(report.rows)));}
if(rows.some(r=>!r.compliant))process.exitCode=1;
