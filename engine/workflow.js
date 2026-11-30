import { readFile, writeFile, mkdir, rename, open, unlink } from 'node:fs/promises';
import { resolve, join, dirname } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { validateBrief, validateQuiz, scoreQuiz } from './scoring.js';

export const FLOW_STAGES = Object.freeze({
  baseline: ['01-direct.json'],
  pipeline: ['01-blueprint.json', '02-items.json', '03-item-audit.json', '04-simulation.json', '05-global-audit.json', '06-revision.json', '07-final-audit.json'],
});
export function sha256(value) { return createHash('sha256').update(value).digest('hex'); }
const jsonBytes = value => Buffer.from(`${JSON.stringify(value, null, 2)}\n`, 'utf8');
const parse = raw => JSON.parse(raw.toString('utf8').replace(/^\uFEFF/, ''));
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const same = isDeepStrictEqual;
function invariant(condition, message) { if (!condition) throw new Error(message); }
function stagesFor(flow) { invariant(Object.hasOwn(FLOW_STAGES, flow), 'flow must be baseline or pipeline'); return FLOW_STAGES[flow]; }

async function writeOnce(path, bytes) {
  await mkdir(dirname(path), { recursive: true });
  try { await writeFile(path, bytes, { flag: 'wx' }); }
  catch (error) {
    if (error.code !== 'EEXIST') throw error;
    invariant(sha256(await readFile(path)) === sha256(bytes), `Refusing to overwrite different artifact: ${path}`);
  }
}
async function checkpoint(outDir, state) {
  const temporary = join(outDir, `.checkpoint-${randomUUID()}.tmp`);
  await writeFile(temporary, jsonBytes(state), { flag: 'wx' });
  await rename(temporary, join(outDir, 'checkpoint.json'));
}
async function withLock(outDir, callback) {
  const path = join(outDir, '.writer.lock');
  let handle;
  try { handle = await open(path, 'wx'); }
  catch (error) { if (error.code === 'EEXIST') throw new Error('Run is locked by another writer; inspect the owning process before removing a stale .writer.lock'); throw error; }
  try { await handle.writeFile(JSON.stringify({ pid: process.pid, at: new Date().toISOString() })); return await callback(); }
  finally { await handle.close(); await unlink(path); }
}
function resultQuiz(stage, artifact) {
  if (stage === '06-revision.json') return artifact.quiz;
  if (stage === '01-direct.json' || stage === '02-items.json') return artifact.quiz ?? artifact;
  return null;
}
function findingIds(value, ids = new Set()) {
  if (Array.isArray(value)) value.forEach(v => findingIds(v, ids));
  else if (isObject(value)) {
    for (const key of ['findings', 'issues']) if (Array.isArray(value[key])) {
      for (const finding of value[key]) if (isObject(finding)) {
        const id = finding.id ?? finding.findingId ?? finding.finding_id;
        if (typeof id === 'string') ids.add(id);
      }
    }
    Object.values(value).forEach(v => findingIds(v, ids));
  }
  return ids;
}
function validateStage(stage, artifact, brief, previous) {
  invariant(isObject(artifact) && Object.keys(artifact).length > 0, `${stage}: expected a nonempty JSON object`);
  const quiz = resultQuiz(stage, artifact);
  if (quiz) validateQuiz(quiz, brief);
  if (stage === '01-direct.json') invariant(quiz.id.startsWith('baseline'), 'Baseline quiz ID must start with baseline');
  if (stage === '02-items.json' || stage === '06-revision.json') invariant(quiz.id.startsWith('pipeline'), 'Pipeline quiz ID must start with pipeline');
  if (stage.includes('audit')) invariant(Array.isArray(artifact.findings), `${stage}: findings array required (may be empty)`);
  if (stage === '04-simulation.json') {
    invariant(Array.isArray(artifact.scenarios) && artifact.scenarios.length > 0, 'Simulation requires explicitly synthetic scenarios');
    invariant(artifact.synthetic === true || artifact.simulated === true || artifact.provenance?.synthetic === true, 'Simulation must declare synthetic:true');
  }
  const itemIds = new Set(brief.slots.map(s => s.id));
  function checkReferences(value, findingContext = false) {
    if (Array.isArray(value)) value.forEach(entry => checkReferences(entry, findingContext));
    else if (isObject(value)) {
      if (Object.hasOwn(value, 'itemId')) invariant(itemIds.has(value.itemId) || (value.itemId === null && findingContext && stage.includes('audit')), `Unknown itemId: ${value.itemId}`);
      if (Object.hasOwn(value, 'itemIds')) invariant(Array.isArray(value.itemIds) && value.itemIds.every(id => itemIds.has(id)), 'Unknown itemIds');
      Object.entries(value).forEach(([key, entry]) => checkReferences(entry, ['findings', 'issues'].includes(key)));
    }
  }
  checkReferences(artifact);
  if (stage === '06-revision.json') {
    invariant(Array.isArray(artifact.changes), 'Revision changes array required');
    const initial = resultQuiz('02-items.json', previous.find(p => p.stage === '02-items.json').artifact);
    const knownIds = findingIds(previous.filter(p => ['03-item-audit.json', '04-simulation.json', '05-global-audit.json'].includes(p.stage)).map(p => p.artifact));
    const changedIds = new Set();
    for (const change of artifact.changes) {
      invariant(isObject(change) && itemIds.has(change.itemId), 'Revision change requires a known itemId');
      invariant(!changedIds.has(change.itemId), 'Only one combined change record per item'); changedIds.add(change.itemId);
      invariant(Array.isArray(change.findingIds) && change.findingIds.length > 0 && change.findingIds.every(id => knownIds.has(id)), `Unknown or missing findingIds for ${change.itemId}`);
      for (const name of ['before', 'after', 'reason']) invariant(change[name] !== undefined && change[name] !== null && (typeof change[name] !== 'string' || change[name].trim()), `Revision ${name} is required`);
      const original = initial.items.find(item => item.id === change.itemId);
      const revised = quiz.items.find(item => item.id === change.itemId);
      invariant(!same(original, revised), `Logged item ${change.itemId} did not change`);
      if (isObject(change.before)) invariant(same(change.before, original), `Revision before does not match initial item ${change.itemId}`);
      if (isObject(change.after)) invariant(same(change.after, revised), `Revision after does not match final item ${change.itemId}`);
    }
    for (let i = 0; i < initial.items.length; i++) {
      const before = initial.items[i]; const after = quiz.items[i];
      if (!same(before, after)) {
        invariant(changedIds.has(before.id), `Changed item ${before.id} is missing from revision log`);
        invariant(after.version > before.version, `Changed item ${before.id} must increment version`);
      }
    }
    if (!same(initial, quiz)) invariant(quiz.version > initial.version, 'Changed quiz must increment version');
  }
}

export function checkScoring(quiz, brief) {
  validateQuiz(quiz, brief);
  const reachableDirections = {};
  for (const dimension of brief.dimensions) {
    const group = quiz.items.filter(i => i.dimension === dimension.id);
    let sums = new Set([0]);
    for (const item of group) sums = new Set([...sums].flatMap(sum => item.options.map(o => sum + o.weights[dimension.id])));
    reachableDirections[dimension.id] = [...new Set([...sums].map(sum => {
      const score = sum / group.length / 2;
      return Math.abs(score) <= brief.scoring.neutralBand + 1e-12 ? 0 : Math.sign(score);
    }))].sort();
  }
  invariant(brief.scoring.results.every(r => brief.dimensions.every(d => reachableDirections[d.id].includes(r[d.id]))), 'At least one declared result is unreachable');
  invariant(scoreQuiz(quiz, {}, brief).status === 'insufficient', 'Missing-answer behavior failed');
  return { schemaValid: true, allDirectionalResultsReachable: true, missingAnswersExcluded: true, reachableDirections, method: 'exact dynamic programming over independent dimension score sums; not a human distribution' };
}

const INSTRUCTIONS = {
  '01-direct.json': '直接生成完整题卷JSON，严格遵守brief与quiz schema。不进行审计或迭代。保留诚实基线，不故意降低质量。',
  '01-blueprint.json': '记录蓝图：维度定义、槽位、结果/评分依据和设计约束。不能改变brief中的评分契约。',
  '02-items.json': '根据冻结brief与蓝图生成初版quiz JSON，原样保留初版。',
  '03-item-audit.json': '审计初版每道题，输出findings数组：id、itemId、severity、具体证据/反例、建议。允许无发现，不能宣称真人验证。',
  '04-simulation.json': '输出synthetic:true和scenarios数组，使用多样行为情境试答、记录难选/无适合选项。仅为模型合成压力测试，不是真人或代表性人群。',
  '05-global-audit.json': '审计覆盖、重复、映射和体验负担，输出findings数组；每个发现有稳定id。',
  '06-revision.json': '返回{quiz,changes}。每个修改记录itemId、已有findingIds、before、after、reason；改变题目与题卷必须增加version，保留评分契约。',
  '07-final-audit.json': '对最终题卷输出findings数组及未解决问题。区分自评与真人证据；不可宣称已证实提升，不再修改quiz。',
};
async function readHistory(outDir, state) {
  const history = [];
  const input = await readFile(join(outDir, 'inputs', 'brief.json'));
  invariant(sha256(input) === state.briefSha256, 'Input brief hash mismatch');
  const brief = parse(input); validateBrief(brief);
  for (const entry of state.artifacts) {
    invariant(stagesFor(state.flow).includes(entry.stage) && entry.path === `responses/${entry.stage}` && entry.requestPath === `requests/${entry.stage}`, 'Checkpoint contains an invalid artifact path');
    const raw = await readFile(join(outDir, entry.path));
    invariant(sha256(raw) === entry.sha256, `Artifact hash mismatch: ${entry.stage}`);
    const request = await readFile(join(outDir, entry.requestPath));
    invariant(sha256(request) === entry.requestSha256, `Request hash mismatch: ${entry.stage}`);
    const artifact = parse(raw); validateStage(entry.stage, artifact, brief, history);
    history.push({ stage: entry.stage, artifact });
  }
  invariant(state.nextIndex === history.length && history.every((p, i) => p.stage === stagesFor(state.flow)[i]), 'Checkpoint stage sequence mismatch');
  return { brief, history };
}
async function requestFor(outDir, state) {
  const { brief, history } = await readHistory(outDir, state);
  const stage = stagesFor(state.flow)[state.nextIndex];
  if (!stage) return null;
  const request = {
    schemaVersion: '1.0', runId: state.runId, flow: state.flow, stage, brief,
    instruction: INSTRUCTIONS[stage], previous: history,
    contract: { quizFields: ['schemaVersion', 'id', 'title', 'subtitle', 'version', 'items'], itemFields: ['id', 'version', 'type', 'dimension', 'prompt', 'options', 'rationale'], optionFields: ['id', 'text', 'weights'], weights: 'Only the slot dimension; integer -2..2; cover both signs', version: 'positive integer; increment on revision', syntheticEvidenceIsNotHumanEvidence: true },
  };
  const requestPath = `requests/${stage}`;
  const bytes = jsonBytes(request);
  await writeOnce(join(outDir, requestPath), bytes);
  await writeOnce(join(outDir, 'requests', stage.replace('.json', '.md')), Buffer.from(`# ${state.flow} / ${stage}\n\n${INSTRUCTIONS[stage]}\n\n读取同名 JSON 中的 brief、contract 和全部 previous。只输出该阶段 JSON，并保存为外部响应文件，然后使用 cli.mjs respond 导入。这个请求不是一次 API 调用。\n`, 'utf8'));
  return { request, requestPath, requestSha256: sha256(bytes) };
}
async function start({ flow, brief, outDir, kind }) {
  stagesFor(flow); validateBrief(brief);
  outDir = resolve(outDir);
  await mkdir(dirname(outDir), { recursive: true });
  try { await mkdir(outDir); } catch (error) { if (error.code === 'EEXIST') throw new Error(`Run directory already exists; refusing overwrite: ${outDir}`); throw error; }
  const bytes = jsonBytes(brief);
  await writeOnce(join(outDir, 'inputs', 'brief.json'), bytes);
  const state = { schemaVersion: '1.0', runId: randomUUID(), flow, createdAt: new Date().toISOString(), provider: kind, executionMode: kind === 'recorded-codex' ? 'codex-authored-replay' : 'manual-codex-import', status: 'awaiting-response', externalApiCalls: 0, nextIndex: 0, briefSha256: sha256(bytes), artifacts: [] };
  await checkpoint(outDir, state);
  return { outDir, state };
}
async function finish(outDir, state) {
  const { brief, history } = await readHistory(outDir, state);
  const final = state.flow === 'baseline' ? resultQuiz('01-direct.json', history[0].artifact) : history.find(p => p.stage === '06-revision.json').artifact.quiz;
  const checks = checkScoring(final, brief); const bytes = jsonBytes(final);
  await writeOnce(join(outDir, 'final.json'), bytes);
  let completedAt = state.completedAt;
  try { completedAt ??= parse(await readFile(join(outDir, 'manifest.json'))).completedAt; } catch (error) { if (error.code !== 'ENOENT') throw error; }
  completedAt ??= new Date().toISOString();
  const manifest = { ...state, status: 'complete', completedAt, final: { path: 'final.json', sha256: sha256(bytes) }, deterministicChecks: checks,
    provenance: { provider: state.provider, executionMode: state.executionMode, externalApiCalls: 0, responseImports: history.length, generatedDuringReplay: false, authorship: 'Artifacts supplied from Codex session or manual import; provenance is recorded, not cryptographically verified', limitation: 'Replay validates stored workflow artifacts. It is not new model generation, an independent experiment, or proof of improved quality.' } };
  await writeOnce(join(outDir, 'manifest.json'), jsonBytes(manifest));
  Object.assign(state, { status: 'complete', completedAt }); await checkpoint(outDir, state);
  return { outDir, final, manifest };
}
async function accept(outDir, state, response) {
  invariant(state.status !== 'complete', 'Run is already complete');
  const pending = await requestFor(outDir, state);
  invariant(pending, 'No pending stage');
  invariant(response.externalApiCalls === 0, 'V0.1 accepts only zero-API recorded or manual responses');
  const raw = Buffer.isBuffer(response.raw) ? response.raw : Buffer.from(response.raw, 'utf8');
  invariant(raw.length > 0 && raw.length <= 5 * 1024 * 1024, 'Response must contain 1 byte to 5 MiB');
  // Keep rejected inputs too. Identical retries share a content-addressed blob.
  await writeOnce(join(outDir, 'attempts', pending.request.stage.replace('.json', ''), `${sha256(raw)}.json`), raw);
  const artifact = parse(raw);
  if (response.artifact !== undefined) invariant(same(artifact, response.artifact), 'Provider artifact does not match raw response');
  const { brief, history } = await readHistory(outDir, state);
  validateStage(pending.request.stage, artifact, brief, history);
  const path = `responses/${pending.request.stage}`;
  await writeOnce(join(outDir, path), raw);
  state.artifacts.push({ stage: pending.request.stage, path, sha256: sha256(raw), bytes: raw.length, requestPath: pending.requestPath, requestSha256: pending.requestSha256, source: response.source ?? 'manual-import' });
  state.nextIndex++; await checkpoint(outDir, state);
  if (state.nextIndex === stagesFor(state.flow).length) return finish(outDir, state);
  const next = await requestFor(outDir, state);
  return { outDir, pending: next.request.stage, requestPath: join(outDir, next.requestPath), state };
}

export async function runWorkflow({ flow, brief, provider, outDir }) {
  invariant(provider?.kind === 'recorded-codex' && typeof provider.complete === 'function', 'V0.1 run supports only recorded-codex; use prepare/respond for new authoring');
  const started = await start({ flow, brief, outDir, kind: provider.kind });
  return withLock(started.outDir, async () => {
    let result;
    for (const stage of stagesFor(flow)) {
      const pending = await requestFor(started.outDir, started.state);
      const response = await provider.complete({ stage, input: pending.request });
      result = await accept(started.outDir, started.state, response);
    }
    return result;
  });
}
export async function prepareWorkflow({ flow, brief, outDir }) {
  const started = await start({ flow, brief, outDir, kind: 'manual-codex' });
  const pending = await requestFor(started.outDir, started.state);
  return { outDir: started.outDir, pending: pending.request.stage, requestPath: join(started.outDir, pending.requestPath) };
}
export async function respondWorkflow({ outDir, responsePath }) {
  outDir = resolve(outDir);
  return withLock(outDir, async () => {
    const state = parse(await readFile(join(outDir, 'checkpoint.json')));
    await readHistory(outDir, state);
    if (state.nextIndex === stagesFor(state.flow).length && state.status !== 'complete') return finish(outDir, state);
    invariant(state.provider === 'manual-codex', 'respond is only for a manual prepare run');
    const raw = await readFile(resolve(responsePath));
    return accept(outDir, state, { raw, source: 'manual-import', externalApiCalls: 0 });
  });
}
export async function inspectWorkflow({ outDir }) {
  outDir = resolve(outDir); const state = parse(await readFile(join(outDir, 'checkpoint.json')));
  await readHistory(outDir, state);
  if (state.status === 'complete') {
    const manifest = parse(await readFile(join(outDir, 'manifest.json')));
    invariant(sha256(await readFile(join(outDir, 'final.json'))) === manifest.final.sha256, 'Final artifact hash mismatch');
  }
  return { outDir, status: state.status, flow: state.flow, completedStages: state.nextIndex, pending: stagesFor(state.flow)[state.nextIndex] ?? null, externalApiCalls: state.externalApiCalls };
}
