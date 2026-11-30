import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {validateBrief, validateQuiz} from '../engine/validation.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = name => readFile(path.join(root,name),'utf8');
const brief = JSON.parse(await read('examples/midnight/brief.json'));
const baseline = JSON.parse(await read('examples/midnight/baseline/01-direct.json'));
const revision = JSON.parse(await read('examples/midnight/pipeline/06-revision.json'));
const pipeline = revision.quiz;
validateBrief(brief);
validateQuiz(baseline,brief);
validateQuiz(pipeline,brief);
const [baseProvenance, pipelineProvenance] = await Promise.all(['baseline','pipeline'].map(async flow => JSON.parse(await read(`examples/midnight/${flow}/provenance.json`))));
const data = {
  version:'0.1.0',brief,quizzes:[baseline,pipeline],
  reveal:{
    baseline:{label:'Baseline · 直接生成',description:'同一份设计简报、题型配额与评分契约，一次直接创作完整测试。未做语义返修。'},
    pipeline:{label:'Pipeline · 分阶段设计',description:'蓝图 → 初稿 → 单题审计 → 合成答题 → 全局审计 → 修订 → 复审。改动有记录，仍待真人检验。',changes:revision.changes}
  },
  provenance:{mode:'codex-authored-replay',externalApiCalls:0,baseline:baseProvenance,pipeline:pipelineProvenance,disclaimer:'这是本轮 Codex 创作样例的本地体验，不是独立 API 对照实验。模拟反馈不是你的作答，也不是调查样本。'}
};
// Escape script terminators in content. The output is standalone and makes no network requests.
const safeJSON = value => JSON.stringify(value).replaceAll('<','\\u003c').replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029');
const core = (await read('engine/scoring.js')).replace(/^export\s+(?=(?:function|const|let|class)\b)/gm,'').replace(/^export\s*\{[^}]*\};?\s*$/gm,'');
if (/^\s*import\s/m.test(core)) throw new Error('Browser scoring module must remain import-free.');
const sections = {
  '<!--APP_STYLE-->': `<style>${await read('web/styles.css')}</style>`,
  '<!--QUIZ_DATA-->': `<script>window.QUIZ_DATA=${safeJSON(data)};</script>`,
  '<!--CORE_SCRIPT-->': `<script>(()=>{${core}\nwindow.QuizCore={scoreQuiz};})();</script>`,
  '<!--APP_SCRIPT-->': `<script>${await read('web/app.js')}</script>`
};
let html = await read('web/index.html');
for (const [marker,value] of Object.entries(sections)) {
  if (!html.includes(marker)) throw new Error(`Missing template marker: ${marker}`);
  html = html.replace(marker,()=>value);
}
await mkdir(path.join(root,'dist'),{recursive:true});
await writeFile(path.join(root,'dist/index.html'),html,'utf8');
console.log(`Built dist/index.html (${Buffer.byteLength(html)} bytes). Open directly; no server or API needed.`);
