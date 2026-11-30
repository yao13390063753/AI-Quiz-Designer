import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {validateQuiz} from '../engine/validation.js';
const root=fileURLToPath(new URL('..',import.meta.url));
const json=async p=>JSON.parse(await readFile(path.join(root,p),'utf8'));
const brief=await json('examples/midnight/brief.json');
const revision=await json('examples/midnight/pipeline/06-revision.json');
const quizzes=[await json('examples/midnight/baseline/01-direct.json'),revision.quiz];
function sumCounts(items,dim) {
  let counts=new Map([[0,1]]);
  for(const item of items) {
    const next=new Map();
    for(const [sum,count] of counts) for(const opt of item.options) {
      const s=sum+opt.weights[dim];next.set(s,(next.get(s)||0)+count);
    }
    counts=next;
  }
  return counts;
}
const report={
  version:'0.1.0',kind:'deterministic-design-check',
  note:'All counts enumerate legal fully answered paths; these are software properties, not real response frequencies or evidence of psychometric discrimination.',
  apiCalls:0,humanParticipants:0,
  quizzes:quizzes.map(quiz=>{
    validateQuiz(quiz,brief);
    const dimensions=Object.fromEntries(brief.dimensions.map(dim=>{
      const items=quiz.items.filter(q=>q.dimension===dim.id);
      const sums=sumCounts(items,dim.id);
      const buckets={'-1':0,'0':0,'1':0};
      for(const [sum,n] of sums) {const s=sum/items.length/2;const dir=Math.abs(s)<=brief.scoring.neutralBand?0:Math.sign(s);buckets[dir]+=n;}
      return [dim.id,{itemCount:items.length,possibleNormalizedScores:[...sums.keys()].sort((a,b)=>a-b).map(s=>s/items.length/2),pathBuckets:buckets}];
    }));
    const resultPaths=Object.fromEntries(brief.scoring.results.map(r=>[r.id,dimensions.novelty.pathBuckets[r.novelty]*dimensions.structure.pathBuckets[r.structure]]));
    const totalPaths=quiz.items.reduce((n,q)=>n*q.options.length,1);
    resultPaths.mixed=totalPaths-Object.values(resultPaths).reduce((a,b)=>a+b,0);
    return {id:quiz.id,itemCount:quiz.items.length,types:quiz.items.reduce((a,q)=>(a[q.type]=(a[q.type]||0)+1,a),{}),optionCounts:quiz.items.map(q=>q.options.length),dimensions,totalPaths,resultPaths,allFourResultsReachable:brief.scoring.results.every(r=>resultPaths[r.id]>0)};
  }),
  revisionCount:revision.changes.length,
  revisedItemIds:[...new Set(revision.changes.map(c=>c.itemId))],
  knownLimits:['One topic and one sample per flow; no causal quality comparison.','Codex critiques and synthetic respondents share authoring context.','Weights and neutral band are design conventions, not calibrated parameters.','Potential score separation does not establish discrimination in real users.']
};
await mkdir(path.join(root,'artifacts/v0.1'),{recursive:true});
await writeFile(path.join(root,'artifacts/v0.1/design-check.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
