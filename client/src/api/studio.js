import { API_URL } from './errorMessages.js';
export async function streamOptimization(input, {signal,onStage=()=>{}}={}) {
  const res=await fetch(`${API_URL}/api/v2/stream`,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal});
  if(!res.ok)throw new Error((await res.json().catch(()=>({}))).error||`Request failed (${res.status})`);
  if(!res.body)throw new Error('Streaming is unavailable.');
  const reader=res.body.getReader();const decoder=new TextDecoder();let buffer='',result;
  function handle(frame){const line=frame.split('\n').find(x=>x.startsWith('data: '));if(!line)return;const data=JSON.parse(line.slice(6));const event=frame.split('\n').find(x=>x.startsWith('event: '))?.slice(7);if(event==='stage')onStage(data);if(event==='result')result=data.result;if(event==='error')throw new Error(data.error);}
  try{while(true){const {value,done}=await reader.read();buffer+=decoder.decode(value,{stream:!done});let i;while((i=buffer.indexOf('\n\n'))>=0){handle(buffer.slice(0,i));buffer=buffer.slice(i+2);}if(done)break;}if(buffer.trim())handle(buffer);if(!result)throw new Error('Stream ended before a result was received.');return result;}finally{await reader.cancel().catch(()=>{});}
}
