// Isolated optional local inference. No query content is sent to a hosted API.
import {parentPort} from 'node:worker_threads';
import {pipeline,AutoTokenizer,AutoModelForSequenceClassification,env} from '@huggingface/transformers';
const opts={dtype:'q8',device:'cpu'};
// Require pre-provisioned weights unless the operator explicitly allows downloads.
env.allowRemoteModels=process.env.ADVANCED_MODELS_DOWNLOAD==='true';
let encoder,tokenizer,reranker;
const cosine=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
parentPort.on('message',async({query,documents})=>{
 try{
  encoder??=await pipeline('feature-extraction','Xenova/bge-small-en-v1.5',opts);
  const q=(await encoder('Represent this sentence for searching relevant passages: '+query,{pooling:'cls',normalize:true})).tolist()[0];
  const vectors=[];
  for(let i=0;i<documents.length;i+=8)vectors.push(...(await encoder(documents.slice(i,i+8),{pooling:'cls',normalize:true})).tolist());
  if(vectors.length!==documents.length||!q?.length||vectors.some(v=>v.length!==q.length))throw Error('Unexpected embedding output');
  const dense=vectors.map((v,i)=>({i,score:cosine(v,q)})).sort((a,b)=>b.score-a.score||a.i-b.i);
  const denseRank=new Map(dense.map((v,i)=>[v.i,i]));
  // Reciprocal rank fusion of original lexical order and dense similarity.
  const order=documents.map((_,i)=>i).sort((a,b)=>(1/(10+b)+1/(10+denseRank.get(b)))-(1/(10+a)+1/(10+denseRank.get(a)))||a-b);
  let rerankerMode='not_requested',fallback=null;
  if(process.env.ADVANCED_RERANKER==='true'){
   try{
    tokenizer??=await AutoTokenizer.from_pretrained('Xenova/bge-reranker-base');
    reranker??=await AutoModelForSequenceClassification.from_pretrained('Xenova/bge-reranker-base',opts);
    const top=order.slice(0,16),scores=[];
    for(let i=0;i<top.length;i+=4){
     const batch=top.slice(i,i+4);
     const inputs=tokenizer(batch.map(()=>query),{text_pair:batch.map(j=>documents[j]),padding:true,truncation:true,max_length:384});
     const {logits}=await reranker(inputs);const values=Array.from(logits.data,Number);
     if(values.length!==batch.length||values.some(v=>!Number.isFinite(v)))throw Error('Unexpected reranker output');
     scores.push(...values);
    }
    const sorted=top.map((idx,i)=>({idx,score:scores[i]})).sort((a,b)=>b.score-a.score).map(v=>v.idx);
    order.splice(0,top.length,...sorted);rerankerMode='bge-reranker-base';
   }catch{rerankerMode='unavailable';fallback='cross-encoder unavailable; dense fusion retained';}
  }
  parentPort.postMessage({order,embedding:'bge-small-en-v1.5',reranker:rerankerMode,fallback});
 }catch{parentPort.postMessage({error:'Local embedding unavailable'});}
});
