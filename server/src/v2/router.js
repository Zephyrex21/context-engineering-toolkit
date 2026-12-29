import { Router } from 'express';
import { optimizeContext, validateInput } from './engine.js';
import { countTokens } from '../services/tokenizer.js';
import { llmLimiter, sharedLlmLimiter } from '../middleware/rateLimit.js';
import { randomUUID } from 'node:crypto';
export const v2Router = Router();
let active=0;
const limit=2;
function check(req,res,next){try {req.optimization=validateInput(req.body); if(req.optimization.evaluate&&!req.optimization.apiKey&&process.env.ENABLE_SHARED_LLM!=='true') return res.status(400).json({error:'Evaluation requires your own key or an explicitly enabled shared provider.'});if(active>=limit){res.set("Retry-After","2");return res.status(503).json({error:'Optimizer busy; retry shortly.'});}next();}catch(e){res.status(e.status||400).json({error:e.message});}}
function fail(res,e){res.status(e.status||500).json({error:e.status?e.message:'Optimization failed.'});}
v2Router.get('/status',(_req,res)=>res.json({version:'2.0',active,capacity:limit,sharedEvaluation:process.env.ENABLE_SHARED_LLM==='true'}));
v2Router.post('/tokens',(req,res)=>{try{const {text, model}=req.body??{};if(typeof text!=='string'||text.length>100000)throw new Error('Text must be a string up to 100,000 characters.');res.json(countTokens(text,model));}catch(e){res.status(400).json({error:e.message});}});
const evaluationLimit=(req,res,next)=>req.optimization.evaluate?llmLimiter(req,res,()=>sharedLlmLimiter(req,res,next)):next();
v2Router.post('/optimize',check,evaluationLimit,async(req,res)=>{if(active>=limit){res.set("Retry-After","2");return res.status(503).json({error:"Optimizer busy; retry shortly."});}active++;const controller=new AbortController();const deadline=setTimeout(()=>controller.abort(),60000);res.on('close',()=>{if(!res.writableEnded)controller.abort();});try{res.json(await optimizeContext(req.optimization,{signal:controller.signal}));}catch(e){if(!res.destroyed)fail(res,e);}finally{clearTimeout(deadline);active--;}});
v2Router.post('/stream',check,evaluationLimit,async(req,res)=>{if(active>=limit){res.set("Retry-After","2");return res.status(503).json({error:"Optimizer busy; retry shortly."});}active++;const controller=new AbortController();const deadline=setTimeout(()=>controller.abort(),60000);const runId=randomUUID();res.set({'Content-Type':'text/event-stream','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no'});res.flushHeaders();res.on('close',()=>{if(!res.writableEnded)controller.abort();});const send=(event,data)=>{if(!res.destroyed)res.write(`event: ${event}\ndata: ${JSON.stringify({runId,...data})}\n\n`);};const keep=setInterval(()=>{if(!res.destroyed)res.write(': heartbeat\n\n');},10000);try{const result=await optimizeContext(req.optimization,{signal:controller.signal,onEvent:e=>send('stage',e)});send('result',{result});}catch(e){send('error',{error:e.status?e.message:'Optimization failed or cancelled.'});}finally{clearTimeout(deadline);clearInterval(keep);active--;if(!res.destroyed)res.end();}});
