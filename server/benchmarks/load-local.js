// Bounded local-only concurrency check. No provider calls or production traffic.
import {createApp} from '../src/app.js';
import {countTokens} from '../src/services/tokenizer.js';
process.env.EMBEDDING_MODE='tfidf';
countTokens('warm');
const server=createApp().listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
const base='http://127.0.0.1:'+server.address().port;
const rows=[];
try{
 const input={sources:[{id:'a',text:'The database is PostgreSQL. '+ 'Irrelevant cafeteria notes. '.repeat(220)}],query:'Which database?',budget:64,mode:'fast',facts:['PostgreSQL']};
 for(let batch=0;batch<6;batch++)await Promise.all(Array.from({length:4},async()=>{const start=performance.now();const r=await fetch(base+'/api/v2/optimize',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)});const data=await r.json();rows.push({status:r.status,ms:Math.round(performance.now()-start),valid:r.ok?data.budgetCompliant&&data.factRetention===1:r.status===503});}));
 const good=rows.filter(r=>r.status===200).map(r=>r.ms).sort((a,b)=>a-b);
 const report={requests:rows.length,concurrency:4,accepted:good.length,busy:rows.filter(r=>r.status===503).length,unexpected:rows.filter(r=>!r.valid).length,p50Ms:good[Math.floor(good.length*.5)],p95Ms:good[Math.min(good.length-1,Math.ceil(good.length*.95)-1)],rssMB:Math.round(process.memoryUsage().rss/1024/1024)};
 console.log(JSON.stringify(report,null,2));if(report.unexpected||!report.accepted)process.exitCode=1;
}finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
