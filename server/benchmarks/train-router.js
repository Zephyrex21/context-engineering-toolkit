import {readFile,writeFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {loadHotpot,loadSciFact} from './external-cases.js';
import {routingFeatures,trainRouter} from '../src/v2/router-model.js';
const dir=process.argv[2];if(!dir)throw Error('Provide dataset directory');
const datasets={hotpotqa:await loadHotpot(dir),scifact:(await loadSciFact(dir)).cases};
const archive=JSON.parse(gunzipSync(await readFile(new URL('./advanced-engine-rows.json.gz',import.meta.url))));
const lookup=new Map(archive.map(r=>[r.dataset+':'+r.id+':'+r.budget+':'+r.method,r.recall]));
const rows=[];
for(const [dataset,cases] of Object.entries(datasets))for(const c of cases.slice(0,40))for(const budget of [192,384]){
 const base=lookup.get(dataset+':'+c.id+':'+budget+':fusion'),graph=lookup.get(dataset+':'+c.id+':'+budget+':graph');
 if(!Number.isFinite(base)||!Number.isFinite(graph))throw Error('Missing training labels');
 rows.push({features:routingFeatures({...c,budget}),target:graph-base});
}
const fitted=trainRouter(rows);await writeFile(new URL('../src/v2/router-weights.json',import.meta.url),JSON.stringify(fitted,null,2)+'\n');console.log(fitted);
