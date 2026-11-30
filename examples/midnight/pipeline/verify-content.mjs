// Read-only reproduction of the checks actually performed before 07-final-audit.
// This script never rewrites the seven workflow artifacts.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { validateBrief, validateQuiz, scoreQuiz } from '../../../engine/scoring.js';

const dir = fileURLToPath(new URL('./', import.meta.url));
const brief = JSON.parse(fs.readFileSync(new URL('../brief.json', import.meta.url), 'utf8'));
const files = [
  '01-blueprint.json', '02-items.json', '03-item-audit.json',
  '04-simulation.json', '05-global-audit.json', '06-revision.json',
];
const parsed = Object.fromEntries(files.map(file => [file, JSON.parse(fs.readFileSync(`${dir}${file}`, 'utf8'))]));
validateBrief(brief);
const initial = parsed['02-items.json'].quiz;
const revised = parsed['06-revision.json'];
validateQuiz(initial, brief);
validateQuiz(revised.quiz, brief);
assert.equal(parsed['04-simulation.json'].synthetic, true);
assert.equal(parsed['04-simulation.json'].scenarios.length, 8);
for (const scenario of parsed['04-simulation.json'].scenarios) {
  assert.equal(scenario.responses.length, 10);
  assert.equal(new Set(scenario.responses.map(response => response.itemId)).size, 10);
  for (const response of scenario.responses) {
    const item = initial.items.find(item => item.id === response.itemId);
    assert.ok(item);
    assert.ok(response.chosenOption === null || item.options.some(option => option.id === response.chosenOption));
    assert.ok(response.alternatives.every(id => item.options.some(option => option.id === id)));
  }
}
const knownFindings = new Set(['03-item-audit.json', '05-global-audit.json'].flatMap(file => parsed[file].findings.map(finding => finding.id)));
for (const change of revised.changes) {
  assert.deepEqual(change.before, initial.items.find(item => item.id === change.itemId));
  assert.deepEqual(change.after, revised.quiz.items.find(item => item.id === change.itemId));
  assert.ok(change.after.version > change.before.version);
  assert.ok(change.findingIds.every(id => knownFindings.has(id)));
}
const quiz = revised.quiz;
const maxPromptLength = Math.max(...quiz.items.map(item => [...item.prompt].length));
const maxOptionLength = Math.max(...quiz.items.flatMap(item => item.options.map(option => [...option.text].length)));
assert.ok(maxPromptLength <= 140);
assert.ok(maxOptionLength <= 50);
const resultCounts = {};
let count = 0;
const answers = {};
function visit(index) {
  if (index === quiz.items.length) {
    const result = scoreQuiz(quiz, answers, brief);
    assert.equal(result.status, 'complete');
    resultCounts[result.result.id] = (resultCounts[result.result.id] ?? 0) + 1;
    count++;
    return;
  }
  const item = quiz.items[index];
  for (const option of item.options) {
    answers[item.id] = option.id;
    visit(index + 1);
  }
}
visit(0);
for (const result of brief.scoring.results) assert.ok(resultCounts[result.id] > 0);
assert.equal(scoreQuiz(quiz, {}, brief).status, 'insufficient');
assert.equal(scoreQuiz(quiz, { q1:'a', q3:'a', q5:'a', q2:'a', q4:'a', q6:'d' }, brief).status, 'complete');
assert.equal(scoreQuiz(quiz, { q1:'a', q3:'a', q2:'a', q4:'a', q6:'d' }, brief).status, 'insufficient');
const checks = {
  jsonParsedFiles: files,
  briefValidated: true,
  initialAndFinalQuizzesValidated: true,
  items: quiz.items.length,
  types: Object.fromEntries(['scenario', 'tradeoff', 'degree'].map(type => [type, quiz.items.filter(item => item.type === type).length])),
  dimensionItems: Object.fromEntries(['novelty', 'structure'].map(dimension => [dimension, quiz.items.filter(item => item.dimension === dimension).length])),
  syntheticScenarios: 8,
  syntheticResponses: 80,
  changedItems: revised.changes.map(change => change.itemId),
  allBeforeAfterAndFindingReferencesValid: true,
  maxPromptLength,
  maxOptionLength,
  enumeratedCompletePaths: count,
  resultPathCounts: resultCounts,
  emptyAnswersInsufficient: true,
  minimumThreePerDimensionChecked: true,
  interpretation: '枚举数量是答题组合的程序属性，不是概率、模拟用户比例或真人结果分布。',
};
const savedAudit = JSON.parse(fs.readFileSync(`${dir}07-final-audit.json`, 'utf8'));
assert.deepEqual(checks, savedAudit.deterministicChecks);
console.log(JSON.stringify({
  command: 'node examples/midnight/pipeline/verify-content.mjs',
  execution: 'Actual Node execution; no external API calls',
  matchesSavedFinalAudit: true,
  checks,
}, null, 2));
