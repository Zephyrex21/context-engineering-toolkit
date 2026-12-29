import {writeFileSync} from 'node:fs';
import {buildCases} from './cases.js';
import {optimizeContext} from '../src/v2/engine.js';
import {countTokens} from '../src/services/tokenizer.js';
const rows=[];
for(const c of buildCases()){const result=await optimizeContext(c.input);const raw=c.input.sources.map(s=>s.text).join('\n\n');let prefix='';for(const word of raw.split(/\s+/)){const next=[prefix,word].filter(Boolean).join(' ');if(countTokens(next).count>c.input.budget)break;prefix=next;}
 rows.push({id:c.id,category:c.category,budget:c.input.budget,originalTokens:result.originalTokens,optimizedTokens:result.finalTokens,reduction:result.reductionPercent,retained:result.evidence[0].retained,prefixRetained:prefix.toLowerCase().includes(c.fact.toLowerCase()),budgetCompliant:result.budgetCompliant,latencyMs:result.latencyMs});}
const median=values=>{const v=[...values].sort((a,b)=>a-b);return (v[Math.floor((v.length-1)/2)]+v[Math.ceil((v.length-1)/2)])/2;};
const summary={cases:rows.length,method:'deterministic synthetic exact-substring evidence retention; fast lexical mode; no LLM answer accuracy measured',budgetCompliance:rows.filter(r=>r.budgetCompliant).length/rows.length,retention:rows.filter(r=>r.retained).length/rows.length,prefixRetention:rows.filter(r=>r.prefixRetained).length/rows.length,medianReductionPercent:median(rows.map(r=>r.reduction)),medianLatencyMs:median(rows.map(r=>r.latencyMs)),categories:Object.fromEntries([...new Set(rows.map(r=>r.category))].map(c=>{const v=rows.filter(r=>r.category===c);return [c,{cases:v.length,retention:v.filter(r=>r.retained).length/v.length}];}))};
console.log(JSON.stringify(summary,null,2));if(process.argv.includes('--write'))writeFileSync(new URL('./results.json',import.meta.url),JSON.stringify({summary,rows},null,2)+'\n');if(summary.budgetCompliance!==1)process.exitCode=1;
