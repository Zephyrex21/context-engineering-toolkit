import {describe,it,expect} from 'vitest';
import {optimizeContext,validateInput,segmentSource} from '../v2/engine.js';
import {countTokens} from '../services/tokenizer.js';
const make=(overrides={})=>({sources:[{id:'doc',text:'The Aurora database is PostgreSQL. The cafeteria has sandwiches. The server limit is 1200 tokens.'}],query:'Aurora database',budget:12,mode:'fast',facts:['PostgreSQL'],...overrides});
describe('Studio v2 engine',()=>{
 it('enforces exact budget and retains relevant evidence',async()=>{const r=await optimizeContext(make());expect(r.finalTokens).toBeLessThanOrEqual(12);expect(r.context).toContain('PostgreSQL');expect(r.factRetention).toBe(1);});
 it('checks Unicode source offsets',()=>{const source={id:'a',text:'Some text.\n日本語の事実です。\nMore text here.'};for(const c of segmentSource(source,'gpt-4',4)){expect(source.text.slice(c.start,c.end)).toBe(c.text);expect(countTokens(c.text).count).toBeLessThanOrEqual(4);}});
 it('does not silently truncate pinned sources',async()=>{await expect(optimizeContext(make({sources:[{id:'a',text:'This is a long critical instruction.',pinned:true}],budget:1}))).rejects.toMatchObject({status:422});});
 it('preserves pinned source exactly',async()=>{const text='  SYSTEM: must preserve\n  spacing. ';const r=await optimizeContext(make({sources:[{id:'a',text,pinned:true}],budget:50}));expect(r.context).toBe(text);});
 it('reports not-in-source separately',async()=>{const r=await optimizeContext(make({facts:['unknown']}));expect(r.factRetention).toBeNull();expect(r.evidence[0].sourceContains).toBe(false);});
 it('prevents bad budgets, duplicate source IDs and unknown modes',()=>{for(const input of [make({budget:1.2}),make({budget:16001}),make({mode:'invalid'}),make({sources:[{id:'x',text:'1'},{id:'x',text:'2'}]})])expect(()=>validateInput(input)).toThrow();});
 it('emits real stage events, no LLM unless requested',async()=>{const e=[];const r=await optimizeContext(make(),{onEvent:x=>e.push(x)});expect(e.map(x=>x.state)).toEqual(['running','done','running','done','running','done','running','done']);expect(r.evaluation.status).toBe('not_requested');});
 it('honors cancellation',async()=>{const c=new AbortController();c.abort();await expect(optimizeContext(make(),{signal:c.signal})).rejects.toMatchObject({name:'AbortError'});});
 it('preserves provenance across multiple sources',async()=>{const r=await optimizeContext(make({sources:[{id:'a',text:'Unrelated text.'},{id:'b',text:'Aurora database is PostgreSQL.'}]}));expect(r.provenance.some(p=>p.sourceId==='b')).toBe(true);});
 it('deduplicates exact repeated text',async()=>{const r=await optimizeContext(make({sources:[{id:'a',text:'Aurora database is PostgreSQL.\nAurora database is PostgreSQL.'}],budget:100}));expect(r.rejected.some(p=>p.reason==='duplicate')).toBe(true);});
});
