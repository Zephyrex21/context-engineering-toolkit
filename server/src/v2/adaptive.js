import {contentTerms,rankChunks,terms} from './retrieval.js';
import {predictRoute} from './router-model.js';
// Explicit, deterministic router. Never uses evaluation facts or gold answers.
export const advancedStrategies=['adaptive','semantic','graph','learned'];
export function planRetrieval({query,sources,budget,mode,strategy,neuralEnabled=false}){
 const count=new Set(contentTerms(query)).size;
 const multiHop=sources.length>1&&/\b(?:both|same|different|compare|comparison|relationship|related|connection|connect|between|whose|which of|who (?:was|is) the|and (?:who|what|where|when|which|how)|(?:director|author|founder|spouse|parent|capital|birthplace) of)\b/i.test(query);
 const constrained=budget<96;
 if(strategy==='learned')return {...predictRoute({query,sources,budget}),reason:'experimental learned graph-versus-fusion router',multiHop,constrained,queryTerms:count};
 if(strategy!=='adaptive')return {route:strategy,reason:'explicit-selection',multiHop,constrained,queryTerms:count};
 if(multiHop&&!constrained)return {route:'graph',reason:'multi-source relational query',multiHop,constrained,queryTerms:count};
 if(mode!=='fast'&&neuralEnabled&&!constrained&&count>=4)return {route:'semantic',reason:'semantic candidate scoring enabled',multiHop,constrained,queryTerms:count};
 return {route:'fusion',reason:constrained?'tight token budget':mode==='fast'?'fast lexical request':neuralEnabled?'short query':'local neural models disabled',multiHop,constrained,queryTerms:count};
}
const entityTokens=text=>{
 const tokens=terms(text), entities=new Set();
 // Capitalized spans and adjacent lexical phrases; graph edges are evidence
 // associations, not verified semantic relationships.
 for(const m of text.matchAll(/\b[A-Z][\p{L}\p{N}_-]+(?:\s+[A-Z][\p{L}\p{N}_-]+){0,3}\b/gu)){
  const words=contentTerms(m[0]);if(words.length>1)entities.add(words.join(' '));
  for(const word of words)if(word.length>=4)entities.add(word);
 }
 for(let i=0;i<tokens.length-1;i++){const a=tokens[i],b=tokens[i+1];if(a.length>=4&&b.length>=4)entities.add(a+' '+b);}
 return entities;
};
export function graphRank(ranked,query){
 const n=ranked.length;
 if(!n)return {items:[],graph:{nodes:0,edges:0,expanded:0,hops:0}};
 const nodes=ranked.map((c,i)=>({c,i,keys:entityTokens(c.text)}));
 const postings=new Map();
 for(const {i,keys} of nodes)for(const key of keys){if(!postings.has(key))postings.set(key,[]);const p=postings.get(key);if(p.length<=12)p.push(i);}
 const links=nodes.map(()=>new Map());
 // Ignore frequent hubs. Cap postings and each node's useful outgoing edges.
 for(const [key,p] of postings){if(p.length<2||p.length>Math.min(12,Math.max(3,Math.ceil(n*.18))))continue;const weight=(key.includes(' ')?2:1)*Math.log(1+n/p.length);for(const a of p)for(const b of p)if(a!==b&&nodes[a].c.sourceId!==nodes[b].c.sourceId)links[a].set(b,(links[a].get(b)||0)+weight);}
 const adjacency=links.map(l=>[...l].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,8));
 const seeds=nodes.filter(({c})=>c.score>0&&c.retrieval.coverage>0).slice(0,5);
 const propagated=new Float64Array(n), paths=new Map(), strongest=ranked[0].score||1;
 for(const {i} of seeds){
  const first=adjacency[i],max=first[0]?.[1]||1;
  for(const [j,w] of first){
   const s=(ranked[i].score/strongest)*(w/max)*.55;
   if(s>propagated[j]){propagated[j]=s;paths.set(j,{via:ranked[i].id,hops:1});}
   const second=adjacency[j],max2=second[0]?.[1]||1;
   for(const [k,w2] of second){if(k===i||k===j)continue;const v=s*(w2/max2)*.45;if(v>propagated[k]){propagated[k]=v;paths.set(k,{via:ranked[j].id,hops:2});}}
  }
 }
 // Only promote connected evidence; direct query relevance remains primary.
 // The returned IDs/offsets always refer to original chunks.
 const items=nodes.map(({c,i})=>({...c,score:c.score/strongest+.52*propagated[i],...(paths.has(i)?{graphPath:paths.get(i)}:{})})).sort((a,b)=>b.score-a.score||a.sourceId.localeCompare(b.sourceId)||a.start-b.start);
 return {items,graph:{nodes:n,edges:adjacency.reduce((s,a)=>s+a.length,0),expanded:paths.size,hops:Math.max(0,...[...paths.values()].map(x=>x.hops))}};
}
export async function rankAdvanced(chunks,query,plan,{mode='fast',signal,neural}={}){
 const lexical=rankChunks(chunks,query);
 const info={...plan,embedding:'not_requested',reranker:'not_requested',fallback:null,graph:null};
 let items=lexical;
 if(plan.route==='semantic'){
  if(mode==='fast')info.fallback='fast mode disables neural inference';
  else if(!neural?.enabled)info.fallback='local neural models disabled';
  else{
   const candidate=lexical.slice(0,48);
   try{
    const output=await neural.rank(query,candidate.map(c=>c.text),signal);
    if(!output||!Array.isArray(output.order)||output.order.length!==candidate.length||new Set(output.order).size!==candidate.length||output.order.some(i=>!Number.isInteger(i)||i<0||i>=candidate.length))throw Error('Invalid neural ranking');
    items=[...output.order.map((i,j)=>({...candidate[i],score:1/(1+j)})),...lexical.slice(candidate.length).map(c=>({...c,score:0}))];
    info.embedding=output.embedding;info.reranker=output.reranker;info.fallback=output.fallback||null;
   }catch(e){if(signal?.aborted)throw e;info.fallback='local neural inference unavailable or busy';}
  }
 }
 if(plan.route==='graph'){const graph=graphRank(lexical,query);items=graph.items;info.graph=graph.graph;if(!graph.graph.expanded)info.fallback='no bounded cross-source links found';}
 return {items,embeddingMode:info.embedding==='bge-small-en-v1.5'?'hybrid-bge':plan.route==='graph'?'lexical-graph':'lexical-fusion',diagnostics:info};
}
