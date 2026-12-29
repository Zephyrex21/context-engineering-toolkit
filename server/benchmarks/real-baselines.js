import {countTokens} from '../src/services/tokenizer.js';
import {segmentSource} from '../src/v2/engine.js';
const count=text=>countTokens(text,'gpt-4').count;
const words=t=>t.toLowerCase().match(/[\p{L}\p{N}]+/gu)??[];
export function baselineChunks(sources,budget){return sources.flatMap(s=>segmentSource(s,'gpt-4',Math.max(16,Math.min(120,budget))));}
export function packChunks(chunks,budget){
  let context=''; const kept=[];
  for(const c of chunks){const next=[context,c.text].filter(Boolean).join('\n\n');if(count(next)<=budget){context=next;kept.push(c);}}
  return {context,provenance:kept};
}
export function prefixBaseline(sources,budget){
  let context='';const provenance=[];
  for(const s of sources){const separator=context?'\n\n':'';const chars=Array.from(s.text);let lo=0,hi=chars.length;
    while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(count(context+separator+chars.slice(0,mid).join(''))<=budget)lo=mid;else hi=mid-1;}
    if(lo){const text=chars.slice(0,lo).join('');context+=separator+text;provenance.push({sourceId:s.id,start:0,end:text.length});}
    if(lo<chars.length)break;
  }return {context,provenance};
}
export function bm25Baseline(chunks,query,budget){
  const docs=chunks.map(c=>words(c.text)), terms=[...new Set(words(query))], average=docs.reduce((n,d)=>n+d.length,0)/Math.max(1,docs.length)||1;
  const df=new Map(terms.map(t=>[t,docs.filter(d=>d.includes(t)).length]));
  const scored=chunks.map((c,i)=>{const d=docs[i];let score=0;for(const t of terms){const tf=d.filter(x=>x===t).length;const n=df.get(t);const idf=Math.log(1+(docs.length-n+0.5)/(n+0.5));score+=idf*tf*2.2/(tf+1.2*(0.25+0.75*d.length/average));}return {c,i,score};});
  return packChunks(scored.sort((a,b)=>b.score-a.score||a.i-b.i).map(x=>x.c),budget);
}
export function goldSpanRecall(c,result){
  if(!c.answerable)return null;
  return c.spans.some(s=>result.provenance.some(p=>p.sourceId===c.goldId&&p.start<=s.start&&p.end>=s.end));
}
