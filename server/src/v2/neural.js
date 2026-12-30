import {Worker} from 'node:worker_threads';
let worker=null,busy=false;
export const localNeural={
 get enabled(){return process.env.ADVANCED_MODELS==='local';},
 async rank(query,documents,signal){
  if(!this.enabled||busy||signal?.aborted||!documents.length||documents.length>48)throw Error('Local inference unavailable');
  busy=true;
  try{
   if(!worker){const created=new Worker(new URL('./neural-worker.js',import.meta.url));worker=created;created.on('error',()=>{if(worker===created)worker=null;});created.on('exit',()=>{if(worker===created)worker=null;});}
   const current=worker;current.ref();
   const timeout=Math.max(5000,Math.min(45000,Number(process.env.ADVANCED_MODEL_TIMEOUT_MS)||20000));
   return await new Promise((resolve,reject)=>{
    const cleanup=()=>{clearTimeout(timer);current.off('message',message);current.off('error',failure);current.off('exit',exit);signal?.removeEventListener('abort',cancel);};
    const stop=()=>{if(worker===current)worker=null;current.terminate().catch(()=>{});};
    const finish=(err,value,terminate=false)=>{cleanup();if(terminate)stop();else current.unref();err?reject(err):resolve(value);};
    const message=value=>value?.error?finish(Error(value.error),null,true):finish(null,value);
    const failure=()=>finish(Error('Local inference failed'),null,true);
    const exit=()=>finish(Error('Local inference exited'),null,true);
    const cancel=()=>finish(new DOMException('Run cancelled','AbortError'),null,true);
    const timer=setTimeout(()=>finish(Error('Local inference timed out'),null,true),timeout);
    current.once('message',message);current.once('error',failure);current.once('exit',exit);signal?.addEventListener('abort',cancel,{once:true});
    if(signal?.aborted)cancel();else try{current.postMessage({query:query.slice(0,4000),documents});}catch{failure();}
   });
  }finally{busy=false;}
 }
};
