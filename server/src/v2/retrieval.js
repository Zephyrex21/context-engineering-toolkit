// Query-local, deterministic rank fusion. No document or credential cache.
import {buildTfidfVectors} from '../services/tfidf.js';
import {cosineSimilarity} from '../services/similarity.js';
const stop=new Set('a an the in on of to for and or is are was were be been being with by from as at it its this that these those what which who whom where when why how do does did have has had can could would should'.split(' '));
export function terms(text){return (text.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}_]+/gu)||[]);}
const stem=t=>t.length>5&&t.endsWith('ies')?t.slice(0,-3)+'y':t.length>5&&t.endsWith('ing')?t.slice(0,-3):t.length>4&&t.endsWith('ed')?t.slice(0,-2):t.length>3&&t.endsWith('s')&&!t.endsWith('ss')?t.slice(0,-1):t;
export const contentTerms=t=>terms(t).filter(w=>!stop.has(w)).map(stem);
const frequencies=ws=>{const map=new Map();for(const w of ws)map.set(w,(map.get(w)||0)+1);return map;};
export function bm25Scores(texts,query,{stemmed=false}={}){
 const tokenize=stemmed?contentTerms:terms, docs=texts.map(tokenize), qs=[...new Set(tokenize(query))];
 const counts=docs.map(frequencies), avg=docs.reduce((n,d)=>n+d.length,0)/Math.max(1,docs.length)||1;
 const df=new Map(qs.map(t=>[t,counts.reduce((n,c)=>n+Number(c.has(t)),0)]));
 return docs.map((d,i)=>qs.reduce((n,t)=>{const tf=counts[i].get(t)||0;return n+Math.log(1+(docs.length-df.get(t)+.5)/(df.get(t)+.5))*tf*2.2/(tf+1.2*(.25+.75*d.length/avg));},0));
}
function ranks(scores){const sorted=scores.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v||a.i-b.i);const out=[];let rank=0,last;sorted.forEach(({v,i},j)=>{if(v!==last){rank=j+1;last=v;}out[i]=v>0?rank:Infinity;});return out;}
export function rankChunks(chunks,query,{semantic=null, strategy='fusion'}={}){
 const corpus=chunks.map(c=>c.text), vectors=buildTfidfVectors([...corpus,query]);
 const tfidf=chunks.map((_,i)=>cosineSimilarity(vectors[i],vectors.at(-1)));
 const bm=bm25Scores(corpus,query), stemmed=bm25Scores(corpus,query,{stemmed:true});
 const qterms=new Set(contentTerms(query)), qWords=terms(query).filter(w=>!stop.has(w));
 const coverage=corpus.map(text=>{const d=new Set(contentTerms(text));return [...qterms].filter(t=>d.has(t)).length/Math.max(1,qterms.size);});
 const sem=semantic?chunks.map((_,i)=>Math.max(0,cosineSimilarity(semantic[i],semantic.at(-1)))):null;
 const components=[{scores:bm,weight:1.5},{scores:stemmed,weight:1.2},{scores:tfidf,weight:.8},{scores:coverage,weight:.6},...(sem?[{scores:sem,weight:1.3}]:[])].map(c=>({...c,ranks:ranks(c.scores)}));
 return chunks.map((c,i)=>{
   const rrf=components.reduce((n,x)=>n+x.weight/(10+x.ranks[i]),0);
   const lower=c.text.toLowerCase(), adjacent=qWords.slice(0,-1).filter((w,j)=>lower.includes(w+' '+qWords[j+1])).length;
   const score=strategy==='bm25'?bm[i]:rrf+Math.min(.025,adjacent*.005);
   return {...c,score,retrieval:{bm25:bm[i],tfidf:tfidf[i],coverage:coverage[i],semantic:sem?.[i]??null}};
 }).sort((a,b)=>b.score-a.score||a.sourceId.localeCompare(b.sourceId)||a.start-b.start);
}
export function nearDuplicate(a,b){const risk=t=>terms(t).filter(w=>/\d/.test(w)||['not','no','never','without','except','unless'].includes(w)).sort().join('|');if(risk(a)!==risk(b))return false;const x=new Set(terms(a)),y=new Set(terms(b));if(x.size<8||y.size<8)return false;let common=0;for(const t of x)if(y.has(t))common++;return common/(x.size+y.size-common)>=.94;}
export function queryCoverage(query,context){const q=new Set(contentTerms(query)),d=new Set(contentTerms(context));return q.size?[...q].filter(x=>d.has(x)).length/q.size:null;}
