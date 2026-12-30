import {describe,it,expect} from 'vitest';
import {rankChunks,bm25Scores,nearDuplicate,queryCoverage} from '../v2/retrieval.js';
import {optimizeContext,validateInput} from '../v2/engine.js';
describe('retrieval v2.1',()=>{
 it('uses rare terms, deterministic fusion and query-local features',()=>{
  const chunks=[{text:'The cafeteria serves food.',sourceId:'a',start:0},{text:'PostgreSQL provides durable database storage.',sourceId:'b',start:0}];
  expect(bm25Scores(chunks.map(c=>c.text),'database PostgreSQL')[1]).toBeGreaterThan(0);
  expect(rankChunks(chunks,'database PostgreSQL')[0].sourceId).toBe('b');
  expect(rankChunks(chunks,'database PostgreSQL')).toEqual(rankChunks(chunks,'database PostgreSQL'));
 });
 it('supports explicit baselines and bounded auto strategy, with provenance and coverage',async()=>{
  const sources=[{id:'a',text:'Database: PostgreSQL. Cafe: tea.'},{id:'b',text:'The launch deadline is 30 May.'}];
  const r=await optimizeContext({sources,query:'database PostgreSQL',budget:15,mode:'auto',strategy:'fusion'});
  expect(r.effectiveMode).toBe('fast');expect(r.quality.queryTermCoverage).toBeGreaterThan(0);expect(r.budgetCompliant).toBe(true);
  for(const p of r.provenance)expect(sources.find(s=>s.id===p.sourceId).text.slice(p.start,p.end)).toBe(p.text);
  expect(()=>validateInput({sources,query:'x',strategy:'__proto__'})).toThrow();
 });
 it('does not deduplicate different numbers or negations and computes bounded coverage',()=>{
  const a='The deployment team must preserve all ten production database replicas for disaster recovery';
  expect(nearDuplicate(a,a)).toBe(true);expect(nearDuplicate(a+' 42',a+' 43')).toBe(false);expect(nearDuplicate(a,a+' not')).toBe(false);
  expect(queryCoverage('what database','database')).toBe(1);
 });
});
