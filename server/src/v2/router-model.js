import { contentTerms } from './retrieval.js';
import { readFileSync } from 'node:fs';
const model=JSON.parse(readFileSync(new URL('./router-weights.json',import.meta.url),'utf8'));
export function routingFeatures({query,sources,budget}){
 const q=[...new Set(contentTerms(query))];
 const sourceSets=sources.map(s=>new Set(contentTerms(s.text)));
 const hits=q.map(w=>sourceSets.filter(s=>s.has(w)).length);
 return [1,Math.min(q.length,20)/20,sources.length/12,Math.min(budget,512)/512,
  Number(/\b(?:both|same|different|compare|between|and|whose|of the|related)\b/i.test(query)),
  hits.filter(n=>n>0).length/Math.max(1,q.length),hits.filter(n=>n>1).length/Math.max(1,q.length),
  Math.min(1,sources.reduce((n,s)=>n+s.text.length,0)/30000)];
}
export function predictRoute(input){
 const features=routingFeatures(input);const advantage=model.weights.reduce((sum,w,i)=>sum+w*features[i],0);
 return {route:input.budget>=96&&input.sources.length>1&&advantage>model.threshold?'graph':'fusion',predictedGraphAdvantage:Math.round(advantage*10000)/10000,model:'linear-router-v1'};
}
export function trainRouter(rows){
 const weights=Array(8).fill(0);
 for(let epoch=0;epoch<600;epoch++){
  const grad=Array(8).fill(0);
  for(const {features,target} of rows){const residual=weights.reduce((s,w,i)=>s+w*features[i],0)-target;features.forEach((x,i)=>grad[i]+=residual*x);}
  weights.forEach((w,i)=>weights[i]-=.13*(grad[i]/rows.length+(i===0?0:.035*w)));
 }
 return {version:1,threshold:.01,weights:weights.map(w=>Number(w.toFixed(8))),trainingRows:rows.length};
}
