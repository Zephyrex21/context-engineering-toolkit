// Authored scenario fixtures, not independent user studies.
import {optimizeContext} from '../src/v2/engine.js';
import {writeFile} from 'node:fs/promises';
const scenarios=[
 {name:'Code migration',query:'Which migration command and database version are required?',facts:['npm run migrate','PostgreSQL 16'],gold:'Database migration requires PostgreSQL 16. Run npm run migrate before startup.'},
 {name:'RAG support',query:'What is the refund deadline and refund channel?',facts:['30 days','original payment method'],gold:'Refund requests must arrive within 30 days. Refunds use the original payment method.'},
 {name:'Research notes',query:'What was the trial sample size and study duration?',facts:['240 participants','12 weeks'],gold:'The hypothetical trial enrolled 240 participants and ran for 12 weeks.'},
 {name:'Conversation memory',query:'What language and timezone did the user choose?',facts:['Python','Asia/Kolkata'],gold:'The user chose Python and the Asia/Kolkata timezone.'},
 {name:'Agent tool memory',query:'Which tool and field are required to retrieve issue status?',facts:['get_issue','issue_id'],gold:'Call get_issue with the issue_id field to retrieve issue status.'}
];
const results=[];
for(const c of scenarios){const sources=[{id:'noise-a',text:'Cafeteria hours and team celebrations. '.repeat(105)},{id:'evidence',text:c.gold},{id:'noise-b',text:'General layout instructions and parking information. '.repeat(100)}];const r=await optimizeContext({sources,query:c.query,budget:96,mode:'fast',strategy:'fusion',facts:c.facts});results.push({scenario:c.name,originalTokens:r.originalTokens,finalTokens:r.finalTokens,reductionPercent:r.reductionPercent,budgetCompliant:r.budgetCompliant,factRetention:r.factRetention,provenanceValid:r.provenance.every(p=>sources.find(s=>s.id===p.sourceId)?.text.slice(p.start,p.end)===p.text)});}
const report={type:'Self-authored workflow fixtures; not independent usage or real-answer evaluation',results};
console.log(JSON.stringify(report,null,2));
if(process.argv.includes('--write'))await writeFile(new URL('./case-study-results.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
if(results.some(r=>!r.budgetCompliant||r.factRetention!==1||!r.provenanceValid))process.exitCode=1;
