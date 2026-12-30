import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { countTokens } from '../services/tokenizer.js';
import { contentTerms } from './retrieval.js';

export const compressionModes = ['none','extractive','llmlingua'];
const count=(s,m)=>countTokens(s,m).count;
let busy=false;
export const localCompressor={
 get enabled(){return process.env.ENABLE_LLMLINGUA==='true' && Boolean(process.env.LLMLINGUA_MODEL_DIR);},
 async compress(texts,signal){
  if(!this.enabled||busy||signal?.aborted||!texts.length||texts.length>16)throw Error('Compression unavailable');
  busy=true;
  try{return await new Promise((resolve,reject)=>{
   const child=spawn(process.env.LLMLINGUA_PYTHON||'python3',[fileURLToPath(new URL('../../optional/llmlingua_adapter.py',import.meta.url))],{stdio:['pipe','pipe','ignore'],env:{PATH:process.env.PATH||"",HOME:process.env.HOME||"",LLMLINGUA_MODEL_DIR:process.env.LLMLINGUA_MODEL_DIR,HF_HUB_OFFLINE:'1',TRANSFORMERS_OFFLINE:'1',HF_HUB_DISABLE_TELEMETRY:'1'}});
   let output='',done=false;
   const finish=(err,value)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',cancel);if(err){child.kill();reject(err);}else resolve(value);};
   const cancel=()=>finish(new DOMException('Run cancelled','AbortError'));
   const timer=setTimeout(()=>finish(Error('Compression timed out')),45000);
   child.on('error',()=>finish(Error('Compression process unavailable')));
   child.stdout.on('data',b=>{output+=b.toString();if(output.length>100000)finish(Error('Compression output too large'));});
   child.on('close',code=>{if(done)return;try{if(code!==0)throw Error();const value=JSON.parse(output);if(!Array.isArray(value)||value.length!==texts.length||value.some(x=>typeof x!=='string'))throw Error();finish(null,value);}catch{finish(Error('Invalid compression output'));}});
   child.stdin.on('error',()=>finish(Error('Compression input failed')));
   signal?.addEventListener('abort',cancel,{once:true});if(signal?.aborted){cancel();return;}child.stdin.end(JSON.stringify({texts}));
  });}finally{busy=false;}
 }
};

// Only exact contiguous original spans survive. No paraphrase or missing offsets.
export function compactChunk(chunk,query,model,remaining,hint=''){
 const q=new Set(contentTerms(query));
 const h=new Set(contentTerms(hint));
 const candidates=[];
 // Preserve complete clauses at punctuation boundaries; do not slice arbitrary words.
 for(const m of chunk.text.matchAll(/[^;.!?\n]+[;.!?]?/g)){
  const text=m[0].trim();if(!text||text===chunk.text)continue;
  const tokens=count(text,model);if(tokens>remaining||tokens===0)continue;
  const words=new Set(contentTerms(text));const relevance=[...q].filter(w=>words.has(w)).length;
  if(!relevance)continue;
  const guided=[...h].filter(w=>words.has(w)).length/Math.max(1,h.size);
  const start=chunk.start+m.index+m[0].indexOf(text);
  candidates.push({...chunk,id:chunk.id+':'+start,start,end:start+text.length,text,tokens,compact:true,score:relevance+guided*.4});
 }
 return candidates.sort((a,b)=>b.score-a.score||b.tokens-a.tokens||a.start-b.start);
}

export async function compressionHints(items,mode,signal,adapter=localCompressor){
 const diagnostics={requested:mode,applied:mode==='none'?'none':'extractive',model:'not_requested',fallback:null,compactedSegments:0};
 const hints=new Map();
 if(mode!=='llmlingua')return {hints,diagnostics};
 if(!adapter.enabled){diagnostics.fallback='local LLMLingua-2 runtime disabled';return {hints,diagnostics};}
 const batch=items.filter(c=>!c.pinned).slice(0,16);
 if(!batch.length)return {hints,diagnostics};
 try{
  const result=await adapter.compress(batch.map(c=>c.text),signal);
  if(!Array.isArray(result)||result.length!==batch.length||result.some((s,i)=>typeof s!=='string'||s.length>batch[i].text.length))throw Error('Invalid guidance');
  batch.forEach((c,i)=>hints.set(c.id,result[i]));diagnostics.applied='llmlingua-guided-extractive';diagnostics.model='llmlingua-2';
 }catch(error){if(signal?.aborted)throw error;diagnostics.fallback='local LLMLingua-2 unavailable; extractive fallback';}
 return {hints,diagnostics};
}
