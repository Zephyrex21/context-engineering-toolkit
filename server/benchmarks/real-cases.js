import {createHash} from 'node:crypto';
export const DATASET_URL='https://rajpurkar.github.io/SQuAD-explorer/dataset/dev-v2.0.json';
export const DATASET_SHA='80a5225e94905956a6446d296ca1093975c4d3b3260f1d6c8f68bc2ab77182d8';
const hash=s=>createHash('sha256').update(s).digest('hex');
export const SEED='context-studio-squad-v1';
export function selectCases(dataset,answerable=80,unanswerable=20){
  const pool=dataset.data.flatMap(article=>article.paragraphs.flatMap((paragraph,index)=>paragraph.qas.map(q=>({article,index,q}))));
  pool.sort((a,b)=>hash(SEED+a.q.id).localeCompare(hash(SEED+b.q.id)));
  const chosen=[...pool.filter(x=>!x.q.is_impossible&&x.q.answers.length).slice(0,answerable),...pool.filter(x=>x.q.is_impossible).slice(0,unanswerable)];
  return chosen.map(({article,index,q})=>{
    // Same-topic distractors, chosen independently of answer content. Gold paragraph position is randomized deterministically.
    const others=article.paragraphs.map((_,i)=>i).filter(i=>i!==index).sort((a,b)=>hash(q.id+a).localeCompare(hash(q.id+b))).slice(0,7);
    const indices=[index,...others].sort((a,b)=>hash('order'+q.id+a).localeCompare(hash('order'+q.id+b)));
    return {id:q.id,article:article.title,query:q.question,answerable:!q.is_impossible,answers:q.answers.map(a=>a.text),goldId:'p-'+index,spans:q.answers.map(a=>({start:a.answer_start,end:a.answer_start+a.text.length})),sources:indices.map(i=>({id:'p-'+i,text:article.paragraphs[i].context}))};
  });
}
