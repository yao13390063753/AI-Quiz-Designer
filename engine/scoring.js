// Pure ESM: the same validation and scoring code is embedded in the offline page.
const DIMENSIONS = ['novelty', 'structure'];
const ITEM_TYPES = ['scenario', 'tradeoff', 'degree'];
function requireValue(condition, message) { if (!condition) throw new Error(message); }
function object(value, label) {
  requireValue(value !== null && typeof value === 'object' && !Array.isArray(value)
    && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null), `${label} must be an object`);
}
function keys(value, required, optional, label) {
  object(value, label);
  for (const key of required) requireValue(Object.hasOwn(value, key), `${label}.${key} is required`);
  for (const key of Object.keys(value)) requireValue([...required, ...optional].includes(key), `${label}.${key} is unknown`);
}
function string(value, label) { requireValue(typeof value === 'string' && value.trim().length > 0, `${label} must be a nonempty string`); }
function identifier(value, label) { string(value, label); requireValue(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(value), `${label} is not a safe ID`); }
function integer(value, min, max, label) { requireValue(Number.isInteger(value) && value >= min && value <= max, `${label} must be an integer in [${min}, ${max}]`); }
function unique(values, label) { requireValue(new Set(values).size === values.length, `${label} must be unique`); }

export function validateBrief(brief) {
  keys(brief, ['schemaVersion', 'id', 'title', 'subtitle', 'audience', 'purpose', 'itemCount', 'dimensions', 'slots', 'requirements', 'scoring'], [], 'brief');
  requireValue(brief.schemaVersion === '1.0', 'Unsupported brief schemaVersion');
  identifier(brief.id, 'brief.id');
  for (const name of ['title', 'subtitle', 'audience', 'purpose']) string(brief[name], `brief.${name}`);
  integer(brief.itemCount, 1, 100, 'brief.itemCount');
  requireValue(Array.isArray(brief.dimensions) && brief.dimensions.length === 2, 'V0.1 requires exactly two dimensions');
  for (const dimension of brief.dimensions) {
    keys(dimension, ['id', 'label', 'negative', 'positive'], [], 'dimension');
    requireValue(DIMENSIONS.includes(dimension.id), 'V0.1 supports only novelty and structure');
    for (const name of ['label', 'negative', 'positive']) string(dimension[name], `dimension.${name}`);
  }
  unique(brief.dimensions.map(d => d.id), 'dimension IDs');
  requireValue(Array.isArray(brief.slots) && brief.slots.length === brief.itemCount, 'brief.slots must match itemCount');
  for (const slot of brief.slots) {
    keys(slot, ['id', 'type', 'dimension'], [], 'slot'); identifier(slot.id, 'slot.id');
    requireValue(ITEM_TYPES.includes(slot.type), `Unsupported slot type: ${slot.type}`);
    requireValue(DIMENSIONS.includes(slot.dimension), `Unknown slot dimension: ${slot.dimension}`);
  }
  unique(brief.slots.map(s => s.id), 'slot IDs');
  requireValue(Array.isArray(brief.requirements) && brief.requirements.length > 0, 'brief.requirements must be nonempty');
  brief.requirements.forEach((r, i) => string(r, `requirements[${i}]`));
  const scoring = brief.scoring;
  keys(scoring, ['version', 'weightMin', 'weightMax', 'minAnsweredPerDimension', 'neutralBand', 'normalization', 'missing', 'ties', 'results'], [], 'scoring');
  identifier(scoring.version, 'scoring.version');
  requireValue(scoring.weightMin === -2 && scoring.weightMax === 2, 'V0.1 requires weights from -2 to 2');
  requireValue(scoring.normalization === 'mean answered weight / 2', 'Unsupported normalization');
  integer(scoring.minAnsweredPerDimension, 1, brief.itemCount, 'minAnsweredPerDimension');
  requireValue(typeof scoring.neutralBand === 'number' && Number.isFinite(scoring.neutralBand) && scoring.neutralBand >= 0 && scoring.neutralBand < 1, 'neutralBand must be in [0, 1)');
  string(scoring.missing, 'scoring.missing'); string(scoring.ties, 'scoring.ties');
  for (const dimension of DIMENSIONS) requireValue(brief.slots.filter(s => s.dimension === dimension).length >= scoring.minAnsweredPerDimension, `${dimension} has too few slots for minimum answers`);
  requireValue(Array.isArray(scoring.results) && scoring.results.length === 4, 'Exactly four directional results are required');
  for (const result of scoring.results) {
    keys(result, ['id', 'title', 'novelty', 'structure', 'description'], [], 'result');
    identifier(result.id, 'result.id'); string(result.title, 'result.title'); string(result.description, 'result.description');
    requireValue(!['mixed', 'insufficient'].includes(result.id), 'Reserved result ID');
    for (const dimension of DIMENSIONS) requireValue(result[dimension] === -1 || result[dimension] === 1, `result.${dimension} must be -1 or 1`);
  }
  unique(scoring.results.map(r => r.id), 'result IDs');
  unique(scoring.results.map(r => `${r.novelty}/${r.structure}`), 'result direction pairs');
  return true;
}

export function validateQuiz(quiz, brief) {
  validateBrief(brief);
  keys(quiz, ['schemaVersion', 'id', 'title', 'subtitle', 'version', 'items'], [], 'quiz');
  requireValue(quiz.schemaVersion === '1.0', 'Unsupported quiz schemaVersion');
  identifier(quiz.id, 'quiz.id'); string(quiz.title, 'quiz.title'); string(quiz.subtitle, 'quiz.subtitle');
  integer(quiz.version, 1, Number.MAX_SAFE_INTEGER, 'quiz.version');
  requireValue(Array.isArray(quiz.items) && quiz.items.length === brief.itemCount, 'quiz item count does not match brief');
  unique(quiz.items.map(item => item?.id), 'item IDs');
  for (const [index, item] of quiz.items.entries()) {
    keys(item, ['id', 'version', 'type', 'dimension', 'prompt', 'options', 'rationale'], [], `item[${index}]`);
    const slot = brief.slots[index];
    requireValue(item.id === slot.id && item.type === slot.type && item.dimension === slot.dimension, `Item ${index + 1} must match slot ${slot.id}`);
    integer(item.version, 1, Number.MAX_SAFE_INTEGER, 'item.version');
    string(item.prompt, 'item.prompt'); string(item.rationale, 'item.rationale');
    const minimum = item.type === 'tradeoff' ? 2 : 3;
    requireValue(Array.isArray(item.options) && item.options.length >= minimum && item.options.length <= 5, `${item.id} needs ${minimum}–5 options`);
    unique(item.options.map(option => option?.id), `${item.id} option IDs`);
    for (const option of item.options) {
      keys(option, ['id', 'text', 'weights'], [], `${item.id}.option`);
      identifier(option.id, 'option.id'); string(option.text, 'option.text');
      keys(option.weights, [item.dimension], [], 'option.weights');
      integer(option.weights[item.dimension], -2, 2, 'option weight');
    }
    const weights = item.options.map(o => o.weights[item.dimension]);
    requireValue(weights.some(w => w < 0) && weights.some(w => w > 0), `${item.id} must cover both scoring directions`);
  }
  return true;
}

export function scoreQuiz(quiz, answers, brief) {
  validateQuiz(quiz, brief); object(answers, 'answers');
  const items = new Map(quiz.items.map(item => [item.id, item]));
  for (const [itemId, optionId] of Object.entries(answers)) {
    requireValue(items.has(itemId), `Unknown answer item: ${itemId}`);
    if (optionId === null) continue;
    requireValue(typeof optionId === 'string' && items.get(itemId).options.some(o => o.id === optionId), `Unknown answer option: ${itemId}/${String(optionId)}`);
  }
  const dimensions = {}; const evidence = [];
  for (const dimension of DIMENSIONS) {
    const group = quiz.items.filter(i => i.dimension === dimension);
    let sum = 0; let answered = 0;
    for (const item of group) {
      if (!Object.hasOwn(answers, item.id) || answers[item.id] === null) continue;
      const option = item.options.find(o => o.id === answers[item.id]);
      sum += option.weights[dimension]; answered++;
      evidence.push({ itemId: item.id, optionId: option.id, text: option.text, dimension, weight: option.weights[dimension] });
    }
    const score = answered === 0 ? null : sum / answered / 2;
    const direction = score === null || Math.abs(score) <= brief.scoring.neutralBand + 1e-12 ? 0 : (score < 0 ? -1 : 1);
    dimensions[dimension] = { score, answered, total: group.length, direction };
  }
  evidence.sort((a, b) => quiz.items.findIndex(i => i.id === a.itemId) - quiz.items.findIndex(i => i.id === b.itemId));
  const answered = evidence.length;
  const insufficient = DIMENSIONS.some(d => dimensions[d].answered < brief.scoring.minAnsweredPerDimension);
  let result;
  if (insufficient) result = { id: 'insufficient', title: '先留一点空白', description: `每个方向至少需要 ${brief.scoring.minAnsweredPerDimension} 个有效回答，才能给出本次娱乐结果。跳过不会被算作中间分。` };
  else if (DIMENSIONS.some(d => dimensions[d].direction === 0)) result = { id: 'mixed', title: '交界处的旅行家', description: '本次选择至少有一个方向处在中间区域，可能随场景而变化。可以同时参考相邻倾向，不必强行归类。' };
  else {
    const matched = brief.scoring.results.find(r => DIMENSIONS.every(d => r[d] === dimensions[d].direction));
    result = { id: matched.id, title: matched.title, description: matched.description };
  }
  return { status: insufficient ? 'insufficient' : 'complete', answered, total: quiz.items.length, dimensions, result, evidence };
}
