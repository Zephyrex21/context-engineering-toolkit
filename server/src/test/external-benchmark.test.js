import {describe,it,expect} from 'vitest';
import {hotpotCase,spanRetained,scoreEvidence,buildCandidateIndex} from '../../benchmarks/external-cases.js';
describe('external evidence evaluation',()=>{
 it('uses labeled source offsets and allows split but not missing evidence',()=>{const c=hotpotCase({id:'1',question:'q',context:{title:['A','B'],sentences:[['One two.'],['One two.']]},supporting_facts:{title:['A'],sent_id:[0]}});const t=c.targets[0];expect(spanRetained(t,c.sources,[{sourceId:'p1',start:t.start,end:t.end}])).toBe(false);expect(spanRetained(t,c.sources,[{sourceId:'p0',start:t.start,end:t.start+3},{sourceId:'p0',start:t.start+4,end:t.end}])).toBe(true);expect(scoreEvidence(c,{provenance:[{sourceId:'p0',start:t.start,end:t.start+3}]}).complete).toBe(false);});
 it('counts missing candidate documents and does not mistake partial document evidence for full recall',()=>{const c={relevant:['a','b'],sources:[{id:'a',text:'source'}]};expect(scoreEvidence(c,{provenance:[{sourceId:'a'}]})).toEqual({recall:.5,complete:false,hit:true});});
 it('retrieves candidates solely from text, with deterministic ranking',()=>{const docs=[{id:'a',text:'unrelated notes'},{id:'b',text:'database migration PostgreSQL'}];const lookup=buildCandidateIndex(docs);expect(lookup('database migration')[0].id).toBe('b');expect(lookup('database migration')).toEqual(lookup('database migration'));});
});
