import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateBrief, validateQuiz, scoreQuiz } from '../engine/scoring.js';
import { RecordedCodexProvider, UnconfiguredApiProvider } from '../engine/providers.js';
import { runWorkflow, prepareWorkflow, respondWorkflow, inspectWorkflow, checkScoring, sha256, FLOW_STAGES } from '../engine/workflow.js';

const brief = JSON.parse(await readFile(fileURLToPath(new URL('../examples/midnight/brief.json', import.meta.url)), 'utf8'));
const clone = value => structuredClone(value);
function fixture(flow = 'baseline') {
  return { schemaVersion: '1.0', id: `${flow}-fixture-v1`, title: '测试夹具', subtitle: '仅用于软件断言，不是体验样本', version: 1,
    items: brief.slots.map(slot => ({ ...slot, version: 1, prompt: `${slot.id} 测试选择`, rationale: '测试夹具：覆盖评分边界', options: [-2, 0, 2].map((weight, i) => ({ id: ['a', 'b', 'c'][i], text: `测试选项 ${i + 1}`, weights: { [slot.dimension]: weight } })) })) };
}
function answersFor(quiz, selector) { return Object.fromEntries(quiz.items.map(item => [item.id, selector(item)])); }
async function temporary(t) {
  // Workspace-local scratch avoids redirected Windows AppContainer temp paths.
  const root = dirname(fileURLToPath(import.meta.url));
  const directory = await mkdtemp(join(root, '.engine-tmp-'));
  t.after(() => { assert.equal(dirname(directory), root); return rm(directory, { recursive: true, force: true }); });
  return directory;
}
function pipelineFixture() {
  const initial = fixture('pipeline'); const revised = clone(initial);
  revised.id = 'pipeline-fixture-v2'; revised.version = 2;
  revised.items[0].version = 2; revised.items[0].prompt = '修改后的测试选择';
  return {
    '01-blueprint.json': { stage: 'blueprint', dimensions: brief.dimensions, note: 'test fixture' },
    '02-items.json': initial,
    '03-item-audit.json': { findings: [{ id: 'I01', itemId: 'q1', severity: 'S1', evidence: 'test' }] },
    '04-simulation.json': { synthetic: true, scenarios: [{ id: 'P01', answers: { q1: 'a' }, note: 'synthetic software fixture' }] },
    '05-global-audit.json': { findings: [] },
    '06-revision.json': { quiz: revised, changes: [{ itemId: 'q1', findingIds: ['I01'], before: initial.items[0].prompt, after: revised.items[0].prompt, reason: 'test change trace' }] },
    '07-final-audit.json': { findings: [], limitation: 'not human validation' },
  };
}
async function writeSource(directory, flow, artifacts) {
  const source = join(directory, 'source'); await mkdir(join(source, flow), { recursive: true });
  for (const [name, value] of Object.entries(artifacts)) await writeFile(join(source, flow, name), `\uFEFF${JSON.stringify(value, null, 4)}\r\n`);
  return source;
}

test('validates frozen brief and quiz; all four results are reachable', () => {
  const quiz = fixture(); assert.equal(validateBrief(brief), true); assert.equal(validateQuiz(quiz, brief), true);
  const seen = new Set();
  for (const novelty of ['a', 'c']) for (const structure of ['a', 'c']) {
    const result = scoreQuiz(quiz, answersFor(quiz, item => item.dimension === 'novelty' ? novelty : structure), brief);
    assert.equal(result.status, 'complete'); assert.equal(result.answered, 10); seen.add(result.result.id);
  }
  assert.deepEqual(seen, new Set(brief.scoring.results.map(r => r.id)));
  assert.equal(checkScoring(quiz, brief).allDirectionalResultsReachable, true);
});

test('missing and null are excluded, not zero; minimum applies to each dimension', () => {
  const quiz = fixture(); const answers = { q1: 'c', q3: 'c', q5: 'c', q2: 'a', q4: 'a', q6: null };
  let result = scoreQuiz(quiz, answers, brief);
  assert.equal(result.status, 'insufficient'); assert.equal(result.dimensions.novelty.score, 1);
  assert.equal(result.dimensions.structure.score, -1); assert.equal(result.answered, 5);
  answers.q6 = 'a'; result = scoreQuiz(quiz, answers, brief);
  assert.equal(result.status, 'complete'); assert.equal(result.answered, 6);
  assert.equal(scoreQuiz(quiz, {}, brief).dimensions.novelty.score, null);
  assert.deepEqual(result.evidence.map(e => e.itemId), ['q1', 'q2', 'q3', 'q4', 'q5', 'q6']);
});

test('neutral boundary is inclusive and result is mixed, not a forced quadrant', () => {
  const quiz = fixture(); const answers = answersFor(quiz, () => 'c');
  ['q1', 'q3'].forEach(id => { answers[id] = 'a'; });
  const result = scoreQuiz(quiz, answers, brief);
  assert.equal(result.dimensions.novelty.score, 0.2); assert.equal(result.dimensions.novelty.direction, 0);
  assert.equal(result.result.id, 'mixed'); assert.equal(result.status, 'complete');
});

test('unknown item or option and malformed answer values fail explicitly', () => {
  const quiz = fixture();
  for (const answer of [{ q99: null }, { q1: 'unknown' }, { q1: 1 }, { q1: undefined }, []]) assert.throws(() => scoreQuiz(quiz, answer, brief));
});

test('schema rejects wrong dimensions, weights, slot order, duplicate IDs and absent coverage', () => {
  const mutations = [
    q => { q.items[0].options[0].weights.structure = 1; },
    q => { q.items[0].options[0].weights.novelty = NaN; },
    q => { q.items[0].options[0].weights.novelty = 3; },
    q => { q.items[0].options[0].weights.novelty = 0.5; },
    q => { q.items[0].options[1].id = 'a'; },
    q => { [q.items[0], q.items[1]] = [q.items[1], q.items[0]]; },
    q => { q.items[0].options.forEach(o => { o.weights.novelty = 0; }); },
    q => { q.scoring = {}; },
  ];
  for (const mutate of mutations) { const quiz = fixture(); mutate(quiz); assert.throws(() => validateQuiz(quiz, brief)); }
  const badBrief = clone(brief); badBrief.scoring.results[1].novelty = badBrief.scoring.results[0].novelty;
  badBrief.scoring.results[1].structure = badBrief.scoring.results[0].structure;
  assert.throws(() => validateBrief(badBrief));
});

test('tradeoff supports two real alternatives while scenario still needs at least three', () => {
  const quiz = fixture(); quiz.items[2].options.splice(1, 1);
  assert.equal(validateQuiz(quiz, brief), true);
  quiz.items[0].options.splice(1, 1); assert.throws(() => validateQuiz(quiz, brief));
});

test('unreachable directional results are detected even with schema-valid scores', () => {
  const quiz = fixture(); const strictBrief = clone(brief); strictBrief.scoring.neutralBand = 0.9;
  quiz.items.forEach(i => i.options.forEach(o => { o.weights[i.dimension] /= 2; }));
  assert.equal(validateQuiz(quiz, strictBrief), true); assert.throws(() => checkScoring(quiz, strictBrief), /unreachable/);
});

test('baseline replay preserves exact source bytes and hash, makes zero API calls, refuses overwrite', async t => {
  const directory = await temporary(t); const source = await writeSource(directory, 'baseline', { '01-direct.json': fixture() });
  const outDir = join(directory, 'run');
  const result = await runWorkflow({ flow: 'baseline', brief, provider: new RecordedCodexProvider({ sourceDir: source, flow: 'baseline' }), outDir });
  const raw = await readFile(join(source, 'baseline', '01-direct.json'));
  assert.deepEqual(await readFile(join(outDir, 'responses', '01-direct.json')), raw);
  assert.equal(result.manifest.artifacts[0].sha256, sha256(raw));
  assert.equal(result.manifest.provenance.externalApiCalls, 0);
  assert.equal(result.manifest.provenance.generatedDuringReplay, false);
  assert.equal((await inspectWorkflow({ outDir })).status, 'complete');
  await assert.rejects(() => runWorkflow({ flow: 'baseline', brief, provider: new RecordedCodexProvider({ sourceDir: source, flow: 'baseline' }), outDir }), /already exists/);
});

test('pipeline replay stores all seven artifacts, revision links and final deterministic audit', async t => {
  const directory = await temporary(t); const artifacts = pipelineFixture(); const source = await writeSource(directory, 'pipeline', artifacts);
  const result = await runWorkflow({ flow: 'pipeline', brief, provider: new RecordedCodexProvider({ sourceDir: source, flow: 'pipeline' }), outDir: join(directory, 'run') });
  assert.equal(result.manifest.artifacts.length, 7); assert.equal(result.final.version, 2);
  assert.deepEqual(result.final, artifacts['06-revision.json'].quiz);
  assert.equal(result.manifest.deterministicChecks.schemaValid, true);
  for (const stage of FLOW_STAGES.pipeline) assert.deepEqual(await readFile(join(source, 'pipeline', stage)), await readFile(join(result.outDir, 'responses', stage)));
});

test('audit findings may target the whole quiz with itemId:null, revision changes may not', async t => {
  const directory = await temporary(t); const artifacts = pipelineFixture();
  artifacts['05-global-audit.json'].findings.push({ id: 'GLOBAL01', itemId: null, evidence: 'Whole-quiz limitation' });
  artifacts['07-final-audit.json'].findings.push({ id: 'FINAL01', itemId: null, evidence: 'Still not human validated' });
  const source = await writeSource(directory, 'pipeline', artifacts);
  const result = await runWorkflow({ flow: 'pipeline', brief, provider: new RecordedCodexProvider({ sourceDir: source, flow: 'pipeline' }), outDir: join(directory, 'valid') });
  assert.equal(result.manifest.status, 'complete');
  artifacts['06-revision.json'].changes[0].itemId = null;
  const invalidSource = await writeSource(join(directory, 'invalid-source'), 'pipeline', artifacts);
  await assert.rejects(() => runWorkflow({ flow: 'pipeline', brief, provider: new RecordedCodexProvider({ sourceDir: invalidSource, flow: 'pipeline' }), outDir: join(directory, 'invalid') }), /Unknown itemId/);
});

test('manual prepare/respond resumes from saved stages and rejects invalid responses without advancing', async t => {
  const directory = await temporary(t); const outDir = join(directory, 'manual');
  const prepared = await prepareWorkflow({ flow: 'pipeline', brief, outDir }); assert.equal(prepared.pending, '01-blueprint.json');
  const responsePath = join(directory, 'response.json'); await writeFile(responsePath, '{}');
  await assert.rejects(() => respondWorkflow({ outDir, responsePath }), /nonempty/);
  assert.equal((await inspectWorkflow({ outDir })).completedStages, 0);
  const artifacts = pipelineFixture(); let result;
  for (const [index, stage] of FLOW_STAGES.pipeline.entries()) {
    const request = JSON.parse(await readFile(join(outDir, 'requests', stage), 'utf8'));
    assert.equal(request.previous.length, index); assert.deepEqual(request.brief, brief);
    await writeFile(responsePath, JSON.stringify(artifacts[stage]));
    result = await respondWorkflow({ outDir, responsePath });
  }
  assert.equal(result.manifest.executionMode, 'manual-codex-import');
  await assert.rejects(() => respondWorkflow({ outDir, responsePath }), /complete/);
});

test('tampering with an accepted response is detected before continuation', async t => {
  const directory = await temporary(t); const outDir = join(directory, 'manual'); const responsePath = join(directory, 'response.json');
  await prepareWorkflow({ flow: 'pipeline', brief, outDir });
  await writeFile(responsePath, JSON.stringify(pipelineFixture()['01-blueprint.json'])); await respondWorkflow({ outDir, responsePath });
  await writeFile(join(outDir, 'responses', '01-blueprint.json'), '{"tampered":true}');
  await assert.rejects(() => inspectWorkflow({ outDir }), /hash mismatch/);
});

test('changed items cannot skip version increments or invent finding references', async t => {
  const directory = await temporary(t); const artifacts = pipelineFixture();
  artifacts['06-revision.json'].changes[0].findingIds = ['invented-finding'];
  const source = await writeSource(directory, 'pipeline', artifacts);
  await assert.rejects(() => runWorkflow({ flow: 'pipeline', brief, provider: new RecordedCodexProvider({ sourceDir: source, flow: 'pipeline' }), outDir: join(directory, 'run') }), /findingIds/);
  assert.equal((await inspectWorkflow({ outDir: join(directory, 'run') })).completedStages, 5);
});

test('revision trace rejects item IDs used as findings, false snapshots, unchanged logs and version drift', async t => {
  const directory = await temporary(t);
  const cases = [
    { mutate: a => { a['06-revision.json'].changes[0].findingIds = ['q1']; }, pattern: /findingIds/ },
    { mutate: a => { a['06-revision.json'].changes[0].before = { ...a['02-items.json'].items[0], prompt: 'not the actual input' }; }, pattern: /before does not match/ },
    { mutate: a => { a['06-revision.json'].quiz.items[0] = clone(a['02-items.json'].items[0]); }, pattern: /did not change/ },
    { mutate: a => { a['06-revision.json'].quiz.items[0].version = 1; }, pattern: /increment version/ },
  ];
  for (const [index, entry] of cases.entries()) {
    const artifacts = pipelineFixture(); entry.mutate(artifacts);
    const source = await writeSource(join(directory, String(index)), 'pipeline', artifacts);
    await assert.rejects(() => runWorkflow({ flow: 'pipeline', brief, provider: new RecordedCodexProvider({ sourceDir: source, flow: 'pipeline' }), outDir: join(directory, `run-${index}`) }), entry.pattern);
  }
});

test('API provider fails explicitly and cannot be mislabeled as a replay', async t => {
  const provider = new UnconfiguredApiProvider(); await assert.rejects(() => provider.complete(), /No external API/);
  const directory = await temporary(t);
  await assert.rejects(() => runWorkflow({ flow: 'baseline', brief, provider, outDir: join(directory, 'run') }), /only recorded-codex/);
});
