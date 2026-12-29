#!/usr/bin/env node
import {readFile} from 'node:fs/promises';
import {optimizeContext} from '../src/v2/engine.js';
import {countTokens} from '../src/services/tokenizer.js';
const [command,file]=process.argv.slice(2);
try{if(!['optimize','tokens'].includes(command)||!file){console.error('Usage: node bin/cli.js optimize input.json | tokens input.txt');process.exitCode=1;}else{const text=await readFile(file,'utf8');const result=command==='tokens'?countTokens(text):await optimizeContext({...JSON.parse(text),mode:'fast',evaluate:false});console.log(JSON.stringify(result,null,2));}}catch(e){console.error(e.message);process.exitCode=1;}
