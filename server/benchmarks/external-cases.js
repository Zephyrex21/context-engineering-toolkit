// Dataset adapters. Gold labels are used only in scoring, not candidate ranking.
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
export const hashes={
 'hotpot-0.json':'d2d4806c1337dc8e60958ac06647c630716479695bac029336f0e8ae3ba2234b',
 'hotpot-100.json':'442a605c314ce2e4554b8b65e4e822ccee0d27918ad9734107e33046797ca79c',
 'scifact/corpus.jsonl':'dec31c8182f3d744c7d2c09423756fd1d17cbef75808db13ba01cc0aab4d1ac6',
 'scifact/queries.jsonl':'8ff84a7c903f722981cd8d595c022660140c51867b27608a6d4910db86080313',
 'scifact/qrels/test.tsv':'0864bb985e0ca2367ba217977e72004d549054b2b06666ed9d4825ac7c21284c'
};
const read=async(dir,path)=>{const b=await readFile(join(dir,path));if(createHash('sha256').update(b).digest('hex')!==hashes[path])throw Error('Checksum mismatch: '+path);return b.toString('utf8');};
export function hotpotCase(row){
 const {title,sentences}=row.context;
 const offsets=new Map();
 if(new Set(title).size!==title.length)throw Error('Ambiguous duplicate title');
 const sources=title.map((t,i)=>{
  let text=t+'\n';
  const spans=sentences[i].map(s=>{const start=text.length;text+=s.trim();const end=text.length;text+='\n';return {sourceId:'p'+i,start,end};});
  offsets.set(t,spans);return {id:'p'+i,text:text.trimEnd()};
 });
 const targets=row.supporting_facts.title.map((t,i)=>offsets.get(t)?.[row.supporting_facts.sent_id[i]]);
 if(!targets.length||targets.some(t=>!t||t.start===t.end))throw Error('Missing support annotation '+row.id);
 return {id:row.id,query:row.question,sources,targets,type:row.type};
}
export async function loadHotpot(dir){
 const data=(await Promise.all(['hotpot-0.json','hotpot-100.json'].map(p=>read(dir,p)))).flatMap(s=>JSON.parse(s).rows);
 if(data.length!==200||data.some((r,i)=>r.row_idx!==i))throw Error('Unexpected HotpotQA row range');
 return data.map(({row})=>hotpotCase(row));
}
const tokens=t=>t.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
export function buildCandidateIndex(docs){
 const postings=new Map(), lengths=[];
 docs.forEach((d,i)=>{const ts=tokens(d.text),freq=new Map();lengths.push(ts.length);for(const t of ts)freq.set(t,(freq.get(t)||0)+1);for(const [t,f] of freq){if(!postings.has(t))postings.set(t,[]);postings.get(t).push([i,f]);}});
 const avg=lengths.reduce((a,b)=>a+b,0)/docs.length||1;
 return query=>{const scores=new Float64Array(docs.length);for(const t of new Set(tokens(query))){const list=postings.get(t)||[],idf=Math.log(1+(docs.length-list.length+.5)/(list.length+.5));for(const [i,f] of list)scores[i]+=idf*f*2.2/(f+1.2*(.25+.75*lengths[i]/avg));}return docs.map((d,i)=>({d,score:scores[i]})).sort((a,b)=>b.score-a.score||a.d.id.localeCompare(b.d.id)).slice(0,10).map(x=>x.d);};
}
export async function loadSciFact(dir){
 const [corpus,queries,qrels]=await Promise.all(['scifact/corpus.jsonl','scifact/queries.jsonl','scifact/qrels/test.tsv'].map(p=>read(dir,p)));
 const rows=t=>t.trim().split('\n').map(JSON.parse), docs=rows(corpus).map(d=>({id:String(d._id),text:d.title+'\n'+d.text})), queryMap=new Map(rows(queries).map(q=>[String(q._id),q.text])), labels=new Map();
 for(const line of qrels.trim().split(/\r?\n/).slice(1)){const [qid,did,score]=line.split('\t');if(Number(score)>0){if(!labels.has(qid))labels.set(qid,new Set());labels.get(qid).add(did);}}
 const candidates=buildCandidateIndex(docs);
 return {corpusSize:docs.length,cases:[...labels].map(([id,relevant])=>{const query=queryMap.get(id);if(!query)throw Error('Missing query '+id);return {id,query,sources:candidates(query),relevant:[...relevant]};})};
}
export function spanRetained(target,sources,provenance){
 const source=sources.find(s=>s.id===target.sourceId);if(!source)return false;
 const ranges=provenance.filter(p=>p.sourceId===target.sourceId);
 for(let i=target.start;i<target.end;i++)if(!/\s/.test(source.text[i])&&!ranges.some(p=>p.start<=i&&p.end>i))return false;
 return true;
}
export function scoreEvidence(c,result){
 if(c.targets){const matches=c.targets.map(t=>spanRetained(t,c.sources,result.provenance));return {recall:matches.filter(Boolean).length/matches.length,complete:matches.every(Boolean),hit:matches.some(Boolean)};}
 const retained=new Set(result.provenance.map(p=>p.sourceId));const matches=c.relevant.map(id=>retained.has(id));
 return {recall:matches.filter(Boolean).length/matches.length,complete:matches.every(Boolean),hit:matches.some(Boolean)};
}
