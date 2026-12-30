import {describe,it,expect,vi,afterEach} from 'vitest';
import {optimizeContext} from '../v2/engine.js';
import {compactChunk,compressionHints} from '../v2/compression.js';
import {verifyContext} from '../v2/verification.js';
import {predictRoute,routingFeatures,trainRouter} from '../v2/router-model.js';
import {callLLM} from '../services/llmClient.js';
import {runPipeline} from '../services/pipeline.js';
const sources=[{id:'a',text:'API timeout is 30 seconds.'},{id:'b',text:'API timeout is 60 seconds.'},{id:'c',text:'Service uses PostgreSQL.'},{id:'d',text:'Service does not use PostgreSQL.'}];
const input={sources,query:'What API timeout does the service use?',budget:40,mode:'fast'};
afterEach(()=>vi.unstubAllGlobals());
describe('2.3 advanced engine and BYOK',()=>{
 it('verifies exact offsets and detects bounded numeric and polarity signals',async()=>{
  const r=await optimizeContext({...input,strategy:'learned'});
  expect(r.verification.provenanceValid).toBe(true);
  expect(r.verification.conflicts.map(c=>c.type)).toContain('different-numeric-value');
  expect(r.verification.conflicts.map(c=>c.type)).toContain('opposite-polarity');
  expect(r.retrievalDiagnostics.model).toBe('linear-router-v1');
  expect(verifyContext(sources,[{sourceId:'a',start:0,end:2,text:'WRONG'}],[]).provenanceValid).toBe(false);
 });
 it('uses exact clause offsets and disallows unrelated clause selections',()=>{
  const text='Aurora database PostgreSQL; other unrelated details.';
  const c={id:'x',sourceId:'x',start:12,end:12+text.length,text};
  const items=compactChunk(c,'Aurora database','gpt-4',8);
  expect(items.length).toBeGreaterThan(0);
  expect(text.slice(items[0].start-12,items[0].end-12)).toBe(items[0].text);
  expect(items.every(x=>!x.text.includes('unrelated'))).toBe(true);
 });
 it('uses injected compression guidance and honestly reports disabled and failed runtime',async()=>{
  const disabled=await compressionHints([{...sources[0],sourceId:'a'}],'llmlingua',undefined,{enabled:false});
  expect(disabled.diagnostics.applied).toBe('extractive');
  const r=await optimizeContext({...input,compression:'llmlingua'},{compressor:{enabled:true,compress:async texts=>texts.map(t=>t.slice(0,5))}});
  expect(r.compressionDiagnostics.model).toBe('llmlingua-2');
  expect(r.verification.provenanceValid).toBe(true);
  const bad=await optimizeContext({...input,compression:'llmlingua'},{compressor:{enabled:true,compress:async()=>[]}});
  expect(bad.compressionDiagnostics.fallback).toBeTruthy();
 });
 it('trains deterministically and routes without gold data',()=>{
  const features=routingFeatures(input);expect(features.length).toBe(8);expect(trainRouter([{features,target:1}])).toEqual(trainRouter([{features,target:1}]));
  expect(['graph','fusion']).toContain(predictRoute(input).route);
 });
 it('forwards a dummy key only to the selected provider and does not use a shared fallback',async()=>{
  const f=vi.fn().mockResolvedValueOnce({ok:true,json:async()=>({choices:[{message:{content:'test'}}]})}).mockResolvedValueOnce({ok:true,json:async()=>({candidates:[{content:{parts:[{text:'test'}]}}]})});
  vi.stubGlobal('fetch',f);
  await callLLM('test',{provider:'groq',apiKey:'dummy-groq'});
  await callLLM('test',{provider:'gemini',apiKey:'dummy-gemini'});
  expect(f.mock.calls[0][0]).toBe('https://api.groq.com/openai/v1/chat/completions');
  expect(f.mock.calls[0][1].headers.Authorization).toBe('Bearer dummy-groq');
  expect(f.mock.calls[1][1].headers['x-goog-api-key']).toBe('dummy-gemini');
  expect(f.mock.calls[0][1].redirect).toBe('error');
  f.mockResolvedValueOnce({ok:false,status:401});
  await expect(callLLM('test',{provider:'groq',apiKey:'dummy-groq'})).rejects.toThrow('Groq API error (401)');
  expect(f).toHaveBeenCalledTimes(3);
 });
 it('keeps pipeline keyless when the browser explicitly opts out',async()=>{
  const f=vi.fn();vi.stubGlobal('fetch',f);
  const r=await runPipeline({document:'A service uses PostgreSQL. It has a deadline.',query:'Database?',budget:20,useLLM:false});
  expect(r.llmAvailable).toBe(false);expect(r.stages.evaluate.skipped).toBe(true);expect(f).not.toHaveBeenCalled();
 });
});
