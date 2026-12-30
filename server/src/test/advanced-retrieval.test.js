import {describe,it,expect} from 'vitest';
import {planRetrieval,graphRank,rankAdvanced} from '../v2/adaptive.js';
import {rankChunks} from '../v2/retrieval.js';
import {optimizeContext} from '../v2/engine.js';
const sources=[{id:'a',text:'The Atlas project was founded by Mira Chen.'},{id:'b',text:'Mira Chen was born in Lisbon.'},{id:'c',text:'The cafeteria is closed.'}];
describe('phases 18–20 retrieval',()=>{
 it('routes relational cross-source questions without using gold labels, and respects tight budgets',()=>{
  const input={query:'What is the birthplace of the founder of Atlas?',sources,budget:200,mode:'fast',strategy:'adaptive'};
  expect(planRetrieval(input).route).toBe('graph');expect(planRetrieval({...input,budget:32}).route).toBe('fusion');
  expect(planRetrieval({...input,query:'Find service database migration configuration',mode:'balanced',neuralEnabled:true}).route).toBe('semantic');
  expect(planRetrieval({...input,strategy:'bm25'}).route).toBe('bm25');
 });
 it('builds cross-source edges and promotes linked evidence with provenance',async()=>{
  const chunks=sources.map(s=>({...s,sourceId:s.id,start:0,end:s.text.length}));
  const base=rankChunks(chunks,'Who founded Atlas?');const graph=graphRank(base,'Who founded Atlas?');
  expect(graph.graph.edges).toBeGreaterThan(0);expect(graph.graph.hops).toBeGreaterThan(0);expect(graph.items.find(c=>c.id==='b').graphPath).toBeDefined();
  const r=await optimizeContext({sources,query:'What is the birthplace of the founder of Atlas?',budget:32,mode:'fast',strategy:'graph',facts:['Mira Chen','Lisbon']});
  expect(r.budgetCompliant).toBe(true);expect(r.factRetention).toBe(1);expect(r.retrievalDiagnostics.graph.edges).toBeGreaterThan(0);
  expect(r.provenance.every(p=>sources.find(s=>s.id===p.sourceId).text.slice(p.start,p.end)===p.text)).toBe(true);
 });
 it('reports neural success or fallback only when appropriate',async()=>{
  const chunks=sources.map(s=>({...s,sourceId:s.id,start:0}));
  const plan={route:'semantic'};
  const r=await rankAdvanced(chunks,'Atlas',plan,{mode:'balanced',neural:{enabled:true,rank:async()=>({order:[2,1,0],embedding:'bge-small-en-v1.5',reranker:'bge-reranker-base'})}});
  expect(r.items[0].id).toBe('c');expect(r.diagnostics.reranker).toBe('bge-reranker-base');
  const f=await rankAdvanced(chunks,'Atlas',plan,{mode:'balanced',neural:{enabled:true,rank:async()=>{throw Error('offline');}}});expect(f.diagnostics.fallback).toBeTruthy();expect(f.embeddingMode).toBe('lexical-fusion');
  const invalid=await rankAdvanced(chunks,'Atlas',plan,{mode:'balanced',neural:{enabled:true,rank:async()=>({order:[0,0,0]})}});expect(invalid.diagnostics.fallback).toBeTruthy();
 });
 it('does not change explicit historical fusion, honors pinning and rejects invalid strategy',async()=>{
  const r=await optimizeContext({sources:[{id:'a',text:'Keep this exactly. ',pinned:true},...sources.slice(1)],query:'Lisbon',budget:30,mode:'fast',strategy:'adaptive'});
  expect(r.context.startsWith('Keep this exactly. ')).toBe(true);expect(r.budgetCompliant).toBe(true);
  const old=await optimizeContext({sources,query:'Atlas',budget:20,mode:'fast',strategy:'fusion'});expect(old.retrievalDiagnostics).toBeUndefined();
  await expect(optimizeContext({sources,query:'Atlas',strategy:'bogus'})).rejects.toThrow();
 });
});
