import {SUPPORTED_MODELS} from '../services/tokenizer.js';

export function validateRequest(req,res,next){
  if(req.method!=='POST')return next();
  if(!req.is('application/json'))return res.status(415).json({error:'Expected application/json.'});
  const body=req.body;
  if(!body||typeof body!=='object'||Array.isArray(body))return res.status(400).json({error:'Expected JSON object.'});
  const fail=message=>res.status(400).json({error:message});
  if(body.apiKey!==undefined){
    if(typeof body.apiKey!=='string'||body.apiKey.length>512||/[\r\n]/.test(body.apiKey))return fail('Invalid API key format.');
    body.apiKey=body.apiKey.trim()||undefined;
  }
  if(body.provider!==undefined&&!['groq','gemini'].includes(body.provider))return fail('Unsupported provider.');
  if(body.model!==undefined&&!SUPPORTED_MODELS.includes(body.model))return fail('Unsupported tokenizer.');
  for(const field of ['query','referenceAnswer'])if(body[field]!==undefined&&(typeof body[field]!=='string'||body[field].length>4000))return fail(field+' must be text up to 4000 characters.');
  for(const field of ['mmrLambda','dedupeThreshold','meaningThreshold'])if(body[field]!==undefined&&(typeof body[field]!=='number'||!Number.isFinite(body[field])||body[field]<0||body[field]>1))return fail(field+' must be between 0 and 1.');
  if(body.chunkTokens!==undefined&&(!Number.isSafeInteger(body.chunkTokens)||body.chunkTokens<10||body.chunkTokens>4000))return fail('Invalid chunk token limit.');
  if(body.overlapSentences!==undefined&&(!Number.isSafeInteger(body.overlapSentences)||body.overlapSentences<0||body.overlapSentences>10))return fail('Invalid sentence overlap.');
  if(body.overrides!==undefined&&(!Array.isArray(body.overrides)||body.overrides.length>1000||body.overrides.some(o=>!o||!Number.isSafeInteger(o.index)||o.index<0||!['always','never'].includes(o.tier))))return fail('Invalid chunk overrides.');
  if(body.budget!==undefined&&body.budget!==null&&(!Number.isSafeInteger(body.budget)||body.budget<1||body.budget>1000000))return fail('Invalid token budget.');
  return next();
}

let legacyActive=0;
export function boundedLegacy(handler){
  return async(req,res,next)=>{
    if(legacyActive>=3){res.set('Retry-After','2');return res.status(503).json({error:'Server busy; retry shortly.'});}
    legacyActive++;
    try{return await handler(req,res,next);}catch(error){return next(error);}finally{legacyActive--;}
  };
}
