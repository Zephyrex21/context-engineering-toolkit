#!/usr/bin/env node
import {readFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {ContextStudioClient} from '../index.js';
try{
 const {values,positionals}=parseArgs({allowPositionals:true,options:{'base-url':{type:'string'},query:{type:'string'},budget:{type:'string'},mode:{type:'string'},strategy:{type:'string'},compression:{type:'string'},help:{type:'boolean'}}});
 const [command,file]=positionals;
 if(values.help||!command){console.log('context-studio status | tokens FILE | optimize FILE --query TEXT [--budget 512] [--mode auto] [--strategy fusion] [--compression none] [--base-url URL]');}
 else{
 const api=new ContextStudioClient({baseUrl:values['base-url']||process.env.CONTEXT_STUDIO_URL||'http://localhost:3001'});
 const options={signal:AbortSignal.timeout(65000)};
 let result;
 if(command==='status')result=await api.status(options);
 else if(command==='tokens'&&file)result=await api.countTokens(await readFile(file,'utf8'),'gpt-4',options);
 else if(command==='optimize'&&file&&values.query)result=await api.optimize({sources:[{id:'file',text:await readFile(file,'utf8')}],query:values.query,budget:Number(values.budget??512),mode:values.mode||'auto',strategy:values.strategy||'fusion',compression:values.compression||'none',evaluate:false},options);
 else throw Error('Invalid command; use --help.');
 console.log(JSON.stringify(result,null,2));
 }
}catch(e){console.error(e.message);process.exitCode=1;}
