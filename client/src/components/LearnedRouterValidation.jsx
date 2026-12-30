import {useState} from 'react';
import report from '../data/learned-router.json';
const pct=n=>(n*100).toFixed(2)+'%';
const labels={bm25:'BM25',fusion:'Rank fusion',adaptive:'Adaptive',learned:'Learned router','learned-compact':'Learned + extractive'};
export default function LearnedRouterValidation(){
 const [budget,setBudget]=useState(384);
 return <section className="rounded-2xl border border-line bg-surface p-5 space-y-4">
  <div><h2 className="font-semibold text-lg">Learned router · held-out comparison</h2><p className="text-sm text-mute mt-2">{report.trainingCases} training cases · {report.holdoutCases} disjoint router-test IDs · {report.runs} measured runs. Previously evaluated public cases, not independent human validation.</p></div>
  <div className="flex gap-2" role="group" aria-label="Learned router token budget">{report.budgets.map(b=><button key={b} aria-pressed={budget===b} onClick={()=>setBudget(b)} className={`rounded-lg px-3 py-2 text-sm border border-line ${budget===b?'bg-gauge text-white':'text-ink'}`}>{b} router tokens</button>)}</div>
  {Object.entries(report.datasets).map(([name,d])=><div key={name} className="rounded-xl border border-line p-3 overflow-x-auto"><h3 className="font-medium">{name==='hotpotqa'?'HotpotQA · supporting sentences':'SciFact · relevant documents'}</h3><table className="w-full text-sm mt-2 text-left"><thead><tr>{['Method','Recall','Budget','Provenance','Median','p95'].map(s=><th key={s} scope="col" className="p-2">{s}</th>)}</tr></thead><tbody>{report.methods.map(m=>{const r=d.metrics[budget][m];return <tr key={m} className="border-t border-line"><th className="p-2 font-medium" scope="row">{labels[m]}</th><td className="p-2">{pct(r.recall)}</td><td className="p-2">{pct(r.budgetCompliance)}</td><td className="p-2">{pct(r.provenanceValidity)}</td><td className="p-2">{r.medianMs} ms</td><td className="p-2">{r.p95Ms} ms</td></tr>})}</tbody></table></div>)}
  <p className="text-xs text-mute">Mixed recall improvements; fusion remains default. Local serial latency is not production latency. LLMLingua-2 and BGE real-weight inference were not evaluated.</p>
  <a className="text-sm text-gauge underline" href="https://github.com/Zephyrex21/context-engineering-toolkit/blob/main/docs/PHASES_21_25.md">Protocol, release gates and raw results</a>
 </section>;
}
