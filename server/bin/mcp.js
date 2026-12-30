#!/usr/bin/env node
import {Server} from '@modelcontextprotocol/sdk/server/index.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {ListToolsRequestSchema,CallToolRequestSchema} from '@modelcontextprotocol/sdk/types.js';
import {optimizeContext} from '../src/v2/engine.js';
import {countTokens} from '../src/services/tokenizer.js';
const server=new Server({name:'context-intelligence-studio',version:'2.2.0'},{capabilities:{tools:{}}});
const sourceSchema={type:'object',properties:{id:{type:'string'},name:{type:'string'},text:{type:'string'},pinned:{type:'boolean'}},required:['text']};
const optimizeSchema={type:'object',properties:{sources:{type:'array',items:sourceSchema,minItems:1,maxItems:12},query:{type:'string'},budget:{type:'integer',minimum:1,maximum:16000},strategy:{type:'string',enum:['fusion','bm25','classic','adaptive','semantic','graph']},mode:{type:'string',enum:['auto','fast','balanced','fidelity']},facts:{type:'array',items:{type:'string'}}},required:['sources','query']};
const tools=[{name:'count_tokens',description:'Count text tokens with a supported tokenizer.',inputSchema:{type:'object',properties:{text:{type:'string'},model:{type:'string'}},required:['text']}},...['optimize_context','select_context','compress_context','evaluate_context'].map(name=>({name,description:name==='evaluate_context'?'Check exact source evidence retained in an optimized result; no LLM call.':'Optimize source context with a strict token budget and provenance; no LLM call.',inputSchema:optimizeSchema}))];
server.setRequestHandler(ListToolsRequestSchema,async()=>({tools}));
server.setRequestHandler(CallToolRequestSchema,async req=>{try{const {name,arguments:a={}}=req.params;if(!tools.some(t=>t.name===name))throw new Error('Unknown tool');let data;if(name==='count_tokens'){if(typeof a.text!=='string'||a.text.length>100000)throw new Error('Text limit: 100,000 characters');data=countTokens(a.text,a.model);}else{const result=await optimizeContext({...a,mode:a.mode||'fast',evaluate:false});data=name==='evaluate_context'?{evidence:result.evidence,factRetention:result.factRetention,budgetCompliant:result.budgetCompliant}:name==='select_context'?{provenance:result.provenance,finalTokens:result.finalTokens}:name==='compress_context'?{context:result.context,originalTokens:result.originalTokens,finalTokens:result.finalTokens}:result;}return {content:[{type:'text',text:JSON.stringify(data)}]};}catch(e){return {isError:true,content:[{type:'text',text:e.message}]};}});
await server.connect(new StdioServerTransport());
