import {describe,it,expect} from 'vitest';
import {scoreAnswer,normalizeAnswer} from '../../benchmarks/qa-metrics.js';
import {selectCases} from '../../benchmarks/real-cases.js';
import {baselineChunks,bm25Baseline,prefixBaseline,goldSpanRecall} from '../../benchmarks/real-baselines.js';
import {countTokens} from '../services/tokenizer.js';
describe('real evaluation methodology',()=>{
 it('uses exact match and multiset token F1 across aliases',()=>{expect(scoreAnswer('The city, London',['London'])).toEqual({em:0,f1:2/3});expect(scoreAnswer('The London!',['London'])).toEqual({em:1,f1:1});expect(scoreAnswer('a a cat cat',['cat'])).toEqual({em:0,f1:2/3});expect(normalizeAnswer('An API.')).toBe('api');});
 it('recognizes only annotated source spans, not duplicate answer strings elsewhere',()=>{const c={answerable:true,goldId:'gold',spans:[{start:3,end:8}]};expect(goldSpanRecall(c,{provenance:[{sourceId:'distractor',start:0,end:100}]})).toBe(false);expect(goldSpanRecall(c,{provenance:[{sourceId:'gold',start:1,end:10}]})).toBe(true);});
 it('samples deterministically and includes non-answerable cases',()=>{const d={data:[{title:'x',paragraphs:[{context:'cat',qas:[{id:'yes',question:'animal?',answers:[{text:'cat',answer_start:0}],is_impossible:false},{id:'no',question:'dog?',answers:[],is_impossible:true}]},{context:'dog',qas:[]}]}]};const c=selectCases(d,1,1);expect(c).toEqual(selectCases(d,1,1));expect(c.map(x=>x.answerable)).toEqual([true,false]);expect(c[0].sources).toHaveLength(2);});
 it('enforces equal budgets in strong and weak baselines',()=>{const sources=[{id:'a',text:'Cats are animals. Dogs are animals.'},{id:'b',text:'The database is PostgreSQL.'}];for(const r of [prefixBaseline(sources,8),bm25Baseline(baselineChunks(sources,8),'database PostgreSQL',8)])expect(countTokens(r.context).count).toBeLessThanOrEqual(8);});
});
