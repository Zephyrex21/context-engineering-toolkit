import { countTokens, SUPPORTED_MODELS } from '../services/tokenizer.js';
import { buildTfidfVectors } from '../services/tfidf.js';
import { cosineSimilarity } from '../services/similarity.js';
import { embedTexts } from '../services/embeddings.js';
import { rankChunks, nearDuplicate, queryCoverage } from './retrieval.js';
import {advancedStrategies,planRetrieval,rankAdvanced} from './adaptive.js';
import {localNeural} from './neural.js';
import {compressionModes,compactChunk,compressionHints} from './compression.js';
import {verifyContext} from './verification.js';
import { compareContexts } from '../services/evaluator.js';

export class InputError extends Error { constructor(message, status = 400) { super(message); this.status = status; } }
const modes = ['fast', 'balanced', 'fidelity', 'auto'];
const strategies = ['fusion','bm25','classic',...advancedStrategies];
const wordSet = text => new Set(text.toLowerCase().match(/[\p{L}\p{N}_]+/gu) || []);
const normalized = text => text.toLowerCase().replace(/\s+/g, ' ').trim();
const overlap = (a, b) => [...a].filter(w => b.has(w)).length / Math.max(1, a.size);
const count = (text, model) => countTokens(text, model).count;
const abort = signal => { if (signal?.aborted) throw new DOMException('Run cancelled', 'AbortError'); };

export function validateInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new InputError('Expected a JSON object.');
  const { sources, query, budget = 512, mode = 'balanced', strategy = 'fusion', compression = 'none', model = 'gpt-4', facts = [], evaluate = false, provider, apiKey } = input;
  if (!Array.isArray(sources) || sources.length < 1 || sources.length > 12) throw new InputError('Provide 1–12 sources.');
  const ids = new Set(); let size = 0;
  const clean = sources.map((s, i) => {
    if (!s || typeof s.text !== 'string' || !s.text.trim() || s.text.length > 100000) throw new InputError(`Source ${i+1} must contain 1–100,000 characters.`);
    if (s.pinned !== undefined && typeof s.pinned !== "boolean") throw new InputError("Pinned must be a boolean.");
    const id = s.id ?? `source-${i+1}`;
    if (typeof id !== 'string' || !/^[\w.-]{1,64}$/.test(id) || ids.has(id)) throw new InputError('Source IDs must be unique, 1–64 safe characters.');
    ids.add(id); size += s.text.length;
    return { id, text: s.text, name: typeof s.name === 'string' ? s.name.slice(0, 100) : id, pinned: s.pinned === true };
  });
  if (size > 100000) throw new InputError('Combined source limit is 100,000 characters.', 413);
  if (typeof query !== 'string' || !query.trim() || query.length > 4000) throw new InputError('Query must contain 1–4,000 characters.');
  if (!Number.isSafeInteger(budget) || budget < 1 || budget > 16000) throw new InputError('Budget must be an integer from 1 to 16,000.');
  if (!modes.includes(mode) || !strategies.includes(strategy) || !compressionModes.includes(compression) || !SUPPORTED_MODELS.includes(model)) throw new InputError('Unsupported mode or tokenizer.');
  if (!Array.isArray(facts) || facts.length > 50 || facts.some(f => typeof f !== 'string' || !f.trim() || f.length > 300)) throw new InputError('Facts must be up to 50 nonempty strings (300 characters each).');
  if (typeof evaluate !== 'boolean' || (provider !== undefined && !['gemini','groq'].includes(provider)) || (apiKey !== undefined && (typeof apiKey !== 'string' || apiKey.length > 512))) throw new InputError('Invalid evaluation options.');
  return {sources: clean, query, budget, mode, strategy, compression, model, facts, evaluate, provider, apiKey};
}

// Preserve source offsets and structure; oversize units are divided into bounded pieces.
export function segmentSource(source, model, maxTokens = 120, maxSegments = 1000) {
  const chunks = [];
  const parts = source.text.matchAll(/[^\n]+(?:\n|$)/g);
  for (const part of parts) {
    const line = part[0].trim(); if (!line) continue;
    const base = part.index + part[0].indexOf(line);
    const units = /^\s*(?:[#*\-]|```|\{|\}|\[|\]|\w+\s*[:=])/.test(line) ? [{0:line,index:0}] : [...line.matchAll(/[^.!?]+[.!?]*(?:\s+|$)|\S+/g)];
    for (const u of units) {
      const value = u[0].trim(); if (!value) continue;
      let cursor = 0;
      while (cursor < value.length) {
        // Grow a small candidate window rather than retokenizing the entire
        // remainder for every segment (quadratic on long unbroken text).
        let width = Math.max(8, maxTokens * 4);
        let end = Math.min(value.length, cursor + width);
        const fits = at => count(value.slice(cursor, at), model) <= maxTokens;
        while (end < value.length && fits(end)) {
          width *= 2;
          end = Math.min(value.length, cursor + width);
        }
        if (!fits(end)) {
          let lo = cursor + 1, hi = end;
          while (lo < hi) {
            const mid = Math.ceil((lo + hi) / 2);
            if (fits(mid)) lo = mid; else hi = mid - 1;
          }
          end = lo;
        }
        if (end < value.length && /[\uD800-\uDBFF]/.test(value[end-1])) end = end - 1;
        // A single Unicode code point can exceed a tiny requested chunk size.
        if (end <= cursor) end = cursor + (value.codePointAt(cursor) > 0xffff ? 2 : 1);
        if (chunks.length >= maxSegments) throw new InputError('Too many segments; reduce the input size.',413);
        const text = value.slice(cursor,end);
        chunks.push({id:`${source.id}:${chunks.length}`, sourceId:source.id, start:base+u.index+u[0].indexOf(value)+cursor, end:base+u.index+u[0].indexOf(value)+end, text, pinned:source.pinned, tokens:count(text,model)});
        cursor=end;
      }
    }
  }
  return chunks;
}

export async function optimizeContext(input, { onEvent = () => {}, signal, compressor } = {}) {
  const { sources, query, budget, mode, strategy, compression, model, facts, evaluate, provider, apiKey } = validateInput(input);
  const effectiveMode=mode==='auto'?(budget>=256&&query.split(/\s+/).length>=8?'balanced':'fast'):mode;
  const started = performance.now(); const timeline = [];
  async function stage(name, fn) { abort(signal); onEvent({stage:name,state:'running'}); const t=performance.now(); await new Promise(resolve=>setImmediate(resolve)); abort(signal); const value=await fn(); abort(signal); const event={stage:name,state:'done',durationMs:Math.round(performance.now()-t)}; timeline.push(event); onEvent(event); return value; }
  const raw = sources.map(s=>s.text).join('\n\n');
  const all = await stage('ingest', async()=>{const chunks=[];for(const source of sources){abort(signal);chunks.push(...segmentSource(source,model,Math.max(16,Math.min(effectiveMode==='fidelity'?180:120,budget)),1000-chunks.length));}return chunks;});
  if(all.length>1000) throw new InputError('Too many segments; reduce the input size.',413);
  const ranked = await stage('rank', async()=>{
    if(advancedStrategies.includes(strategy)){const plan=planRetrieval({query,sources,budget,mode:effectiveMode,strategy,neuralEnabled:localNeural.enabled});return rankAdvanced(all,query,plan,{mode:effectiveMode,signal,neural:localNeural});}
    const corpus = [...all.map(c=>c.text),query]; let semantic = null;
    if(effectiveMode!=='fast' && strategy!=='bm25' && all.length<=300) { try { const r=await embedTexts(corpus); if(r.mode==='transformer') semantic=r.vectors; } catch { /* bounded lexical fallback */ } }
    if(strategy!=='classic')return {embeddingMode:semantic?'hybrid-transformer':strategy==='bm25'?'lexical-bm25':'lexical-fusion',items:rankChunks(all,query,{semantic,strategy})};
    const lexical=buildTfidfVectors(corpus),q=lexical.at(-1);
    const qw=wordSet(query);
    return {embeddingMode:semantic?'hybrid-transformer':'lexical-tfidf', items:all.map((c,i)=>({...c,score:0.65*cosineSimilarity(lexical[i],q)+0.35*overlap(qw,wordSet(c.text))+(semantic?0.45*cosineSimilarity(semantic[i],semantic.at(-1)):0)+(mode==='fidelity'&&/\d/.test(c.text)?0.015:0)})).sort((a,b)=>b.score-a.score||a.start-b.start)};
  });
  const packed = await stage('pack', async()=>{
    const kept = [], seen = new Set(), rejected=[]; let preview='';
    const {hints,diagnostics}=await compressionHints(ranked.items,compression,signal,compressor);
    // Preserve pinned sources byte-for-byte, in original order, or fail visibly.
    for(const source of sources.filter(s=>s.pinned)) { const next=[preview,source.text].filter(Boolean).join('\n\n'); if(count(next,model)>budget) throw new InputError(`Pinned source ${source.id} cannot fit the token budget.`,422); preview=next; seen.add(normalized(source.text)); kept.push({id:source.id+':pinned',sourceId:source.id,start:0,end:source.text.length,text:source.text,pinned:true,score:1,tokens:count(source.text,model)}); }
    let usedTokens=count(preview,model);
    for(const original of ranked.items) {
      abort(signal); if(original.pinned)continue;
      if(usedTokens===budget&&compression!=='none'){rejected.push({id:original.id,reason:'budget'});continue;}
      let c=original;let key=normalized(c.text);
      if(seen.has(key)||(effectiveMode==='fidelity'&&kept.some(k=>!k.pinned&&nearDuplicate(k.text,c.text)))){rejected.push({id:c.id,reason:'duplicate'});continue;}
      let next=[preview,c.text].filter(Boolean).join('\n\n'), nextCount=count(next,model);
      if(nextCount>budget&&compression!=='none'){
        for(const candidate of compactChunk(c,query,model,budget-usedTokens,hints.get(c.id))){
          const candidateKey=normalized(candidate.text);if(seen.has(candidateKey))continue;
          const value=[preview,candidate.text].filter(Boolean).join('\n\n');const n=count(value,model);
          if(n<=budget){c=candidate;key=candidateKey;next=value;nextCount=n;diagnostics.compactedSegments++;break;}
        }
      }
      if(nextCount>budget){rejected.push({id:original.id,reason:'budget'});continue;}
      preview=next;usedTokens=nextCount;seen.add(key);kept.push(c);
    }
    return {context:preview,kept,rejected,compressionDiagnostics:diagnostics};
  });
  const verification = await stage('verify', async()=>{
    const finalTokens=count(packed.context,model); if(finalTokens>budget) throw new Error('Budget invariant failed.');
    const evidence=facts.map(f=>({fact:f,sourceContains:normalized(raw).includes(normalized(f)),retained:normalized(packed.context).includes(normalized(f))}));
    const sourceFacts=evidence.filter(e=>e.sourceContains);
    const integrity=verifyContext(sources,packed.kept,all);if(!integrity.provenanceValid||!integrity.pinnedPreserved)throw Error('Provenance invariant failed.');
    return {integrity,finalTokens,budgetCompliant:true,tokenizerExact:countTokens('',model).exact, evidence, factRetention:sourceFacts.length?sourceFacts.filter(e=>e.retained).length/sourceFacts.length:null};
  });
  let evaluation={status:'not_requested'};
  if(evaluate){evaluation=await stage('evaluate',async()=>{try {if(!packed.context.trim()) return {status:'skipped',reason:'Empty optimized context'};const result=await compareContexts({rawContext:raw,engineeredContext:packed.context,query,model,provider,apiKey,signal});return {status:'completed',...result};}catch(e){abort(signal);return {status:'unavailable',reason:'Provider evaluation failed; extractive result remains available.'};}});}
  const originalTokens=count(raw,model);
  return {version:'2.3',mode,effectiveMode,strategy,compression,compressionDiagnostics:packed.compressionDiagnostics,verification:verification.integrity,...(ranked.diagnostics?{retrievalDiagnostics:ranked.diagnostics}:{}),quality:{queryTermCoverage:queryCoverage(query,packed.context),budgetUtilization:verification.finalTokens/budget,sourceCoverage:new Set(packed.kept.map(p=>p.sourceId)).size/sources.length,duplicateSegmentsRemoved:packed.rejected.filter(r=>r.reason==='duplicate').length},model,budget,originalTokens,finalTokens:verification.finalTokens,reductionPercent:originalTokens?Math.round(1000*(1-verification.finalTokens/originalTokens))/10:0,context:packed.context,embeddingMode:ranked.embeddingMode,evidence:verification.evidence,factRetention:verification.factRetention,budgetCompliant:true,tokenizerExact:verification.tokenizerExact,provenance:packed.kept,rejected:packed.rejected,segments:all.length,timeline,latencyMs:Math.round(performance.now()-started),evaluation};
}
