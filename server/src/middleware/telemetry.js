// Bounded process-local counters; no IPs, URLs, tokens, keys or request content.
import {randomUUID} from 'node:crypto';
export function createTelemetry(){
 const startedAt=Date.now(), totals={completed:0,aborted:0,success:0,clientErrors:0,serverErrors:0,latencyMsTotal:0};
 return {
  middleware(req,res,next){
   const start=performance.now();res.set('X-Request-ID',randomUUID());
   res.once('finish',()=>{totals.completed++;totals.latencyMsTotal+=performance.now()-start;if(res.statusCode>=500)totals.serverErrors++;else if(res.statusCode>=400)totals.clientErrors++;else totals.success++;});
   res.once('close',()=>{if(!res.writableFinished)totals.aborted++;});
   next();
  },
  snapshot(){const {latencyMsTotal,...counts}=totals;return {...counts,meanLatencyMs:totals.completed?Math.round(latencyMsTotal/totals.completed):0,uptimeSeconds:Math.floor((Date.now()-startedAt)/1000)};}
 };
}
