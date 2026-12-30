// Candidate conflict signals, never an adjudication of factual truth.
const norm=s=>s.toLowerCase().replace(/\s+/g,' ').trim();
const evidence=c=>({sourceId:c.sourceId,start:c.start,end:c.end,text:c.text});
function assertion(chunk){
 const text=chunk.text.trim().replace(/[.!?]$/,'');
 if(text.length>280||/\b(?:if|unless|may|might|could|would|approximately|about|formerly|previously|expected)\b/i.test(text))return null;
 const explicitNegative=text.match(/^([\p{L}\p{N}][\p{L}\p{N} _-]{1,75}?)\s+(?:does not|do not|doesn't|don't)\s+(use|support|require)\s+(.{1,100})$/iu);
 const m=text.match(/^([\p{L}\p{N}][\p{L}\p{N} _-]{1,75}?)\s+(is|was|are|were|uses?|supports?|requires?)\s+(not\s+|no\s+)?(.{1,100})$/iu);
 if(!m&&!explicitNegative)return null;
 const subject=norm(explicitNegative?explicitNegative[1]:m[1]);
 const rawRelation=norm(explicitNegative?explicitNegative[2]:m[2]);
 const relation=['uses','supports','requires'].includes(rawRelation)?rawRelation.slice(0,-1):rawRelation;
 const value=norm(explicitNegative?explicitNegative[3]:m[4]);
 if(/\b(?:and|or|but|than|when|at|in|on)\b/.test(value))return null;
 const numeric=value.match(/^(-?\d+(?:\.\d+)?)\s*(%|seconds?|minutes?|hours?|days?|tokens?|ms|mb|gb|kg|km|meters?)$/i);
 return {key:subject+' '+relation,value,negative:!!explicitNegative||!!m[3],numeric:numeric?[Number(numeric[1]),numeric[2].replace(/s$/,'')]:null};
}
export function verifyContext(sources,provenance,all){
 const byId=new Map(sources.map(s=>[s.id,s]));
 const valid=provenance.every(p=>{const s=byId.get(p.sourceId);return s&&Number.isInteger(p.start)&&Number.isInteger(p.end)&&p.start>=0&&p.end<=s.text.length&&p.start<p.end&&s.text.slice(p.start,p.end)===p.text;});
 const pinned=sources.filter(s=>s.pinned).every(s=>provenance.some(p=>p.sourceId===s.id&&p.start===0&&p.end===s.text.length&&p.text===s.text));
 const conflicts=[],groups=new Map();let checked=0;
 // Bounded scan; do not claim absence of contradiction proves consistency.
 for(const c of all.slice(0,200)){
  const a=assertion(c);if(!a)continue;checked++;
  const prior=groups.get(a.key)||[];
  for(const p of prior){
   if(p.c.sourceId===c.sourceId)continue;
   const polarity=a.value===p.a.value&&a.negative!==p.a.negative;
   const numeric=!a.negative&&!p.a.negative&&a.numeric&&p.a.numeric&&a.numeric[1]===p.a.numeric[1]&&a.numeric[0]!==p.a.numeric[0];
   if((polarity||numeric)&&conflicts.length<20)conflicts.push({type:polarity?'opposite-polarity':'different-numeric-value',left:evidence(p.c),right:evidence(c)});
  }
  if(prior.length<12){prior.push({a,c});groups.set(a.key,prior);}
 }
 return {provenanceValid:valid,pinnedPreserved:pinned,checkedAssertions:checked,scannedSegments:Math.min(200,all.length),truncated:all.length>200,conflicts,method:'bounded-lexical-signals'};
}
