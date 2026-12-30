// End-to-end client journeys against a real local HTTP server and MCP subprocess.
// Public repository content only; no provider calls or user tracking.
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {createApp} from '../src/app.js';
import {ContextStudioClient} from '../sdk/index.js';
const exec=promisify(execFile),serverDir=dirname(dirname(fileURLToPath(import.meta.url))),root=dirname(serverDir);
const source=await readFile(join(root,'docs/openapi.yaml'),'utf8');
const question='What is the maximum combined source text character limit?';
const fact='100000 characters';
const input={sources:[{id:'api-spec',text:source}],query:question,budget:256,mode:'fast',strategy:'fusion',facts:[fact]};
const server=createApp().listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
const base='http://127.0.0.1:'+server.address().port,dir=await mkdtemp(join(tmpdir(),'studio-journey-'));
const rows=[];
async function verify(name,fn){const start=performance.now();try{const r=await fn();const valid=r.budgetCompliant&&r.finalTokens<=256&&r.context.includes(fact)&&r.provenance.every(p=>source.slice(p.start,p.end)===p.text);rows.push({name,passed:valid,originalTokens:r.originalTokens,finalTokens:r.finalTokens,reductionPercent:r.reductionPercent,latencyMs:Math.round(performance.now()-start)});}catch(e){rows.push({name,passed:false,error:e.message});}}
try{
 await verify('JavaScript SDK / HTTP',()=>new ContextStudioClient({baseUrl:base}).optimize(input));
 await verify('Python SDK / HTTP',async()=>{const {stdout}=await exec(process.env.PYTHON||'python3',['-c','import sys,json; from context_studio import ContextStudioClient; print(json.dumps(ContextStudioClient(sys.argv[1]).optimize(**json.loads(sys.argv[2]))))',base,JSON.stringify(input)],{env:{...process.env,PYTHONPATH:join(root,'packages/python/src')},timeout:30000});return JSON.parse(stdout);});
 await verify('Installable remote CLI / HTTP',async()=>{const file=join(dir,'api.yaml');await writeFile(file,source);const {stdout}=await exec(process.execPath,[join(serverDir,'sdk/bin/context-studio.js'),'optimize',file,'--query',question,'--budget','256','--mode','fast','--strategy','fusion','--base-url',base],{timeout:30000});return JSON.parse(stdout);});
 await verify('Local CLI / subprocess',async()=>{const file=join(dir,'input.json');await writeFile(file,JSON.stringify(input));const {stdout}=await exec(process.execPath,[join(serverDir,'bin/cli.js'),'optimize',file],{timeout:30000});return JSON.parse(stdout);});
 await verify('MCP SDK / stdio',async()=>{const client=new Client({name:'studio-integration-check',version:'1.0.0'});try{await client.connect(new StdioClientTransport({command:process.execPath,args:[join(serverDir,'bin/mcp.js')]}));const listing=await client.listTools();if(!listing.tools.some(t=>t.name==='optimize_context'))throw Error('Missing MCP tool');const result=await client.callTool({name:'optimize_context',arguments:input});if(result.isError)throw Error('MCP tool error');return JSON.parse(result.content[0].text);}finally{await client.close();}});
 await verify('SSE streaming / HTTP',async()=>{const r=await fetch(base+'/api/v2/stream',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});const body=await r.text();if(!r.ok||!body.includes('event: stage'))throw Error('No real stage events');const match=body.match(/event: result\ndata: (.+)/);if(!match)throw Error('No result event');return JSON.parse(match[1]).result;});
}finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await rm(dir,{recursive:true,force:true});}
const report={type:'Automated end-to-end journeys using public repository API documentation; not independent human usage',results:rows};console.log(JSON.stringify(report,null,2));
if(process.argv.includes('--write'))await writeFile(new URL('./workflow-integration-results.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
if(rows.some(r=>!r.passed))process.exitCode=1;
