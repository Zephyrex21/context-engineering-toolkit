// Opt-in local model smoke; no provider API. Failure is explicit.
import {optimizeContext} from '../src/v2/engine.js';
if(process.env.ADVANCED_MODELS!=='local')throw Error('Set ADVANCED_MODELS=local before running model smoke');
const r=await optimizeContext({sources:[{id:'a',text:'Mars is called the Red Planet.'},{id:'b',text:'Venus is the second planet.'}],query:'Which planet is called the Red Planet?',budget:64,mode:'balanced',strategy:'semantic'});
console.log(JSON.stringify({diagnostics:r.retrievalDiagnostics,budgetCompliant:r.budgetCompliant,context:r.context},null,2));
if(r.retrievalDiagnostics.embedding!=='bge-small-en-v1.5'||(process.env.ADVANCED_RERANKER==='true'&&r.retrievalDiagnostics.reranker!=='bge-reranker-base'))process.exitCode=1;
