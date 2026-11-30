/* Local-only experience. QuizCore is the sole scoring implementation. */
(() => {
  'use strict';
  const DATA = window.QUIZ_DATA;
  const app = document.getElementById('app');
  const STORE_KEY = 'ai-quiz-designer.midnight.v1';
  const FLAGS = [
    ['overlap', '多个选项同样合适'], ['no_fit', '没有合适的选项'],
    ['unclear', '题意不够清楚'], ['boring', '读起来有点无聊'], ['obvious', '容易猜到结果方向']
  ];
  const RATINGS = [
    ['fun', '这一套有多有趣？', '不太有趣', '很有趣'],
    ['choiceEase', '选出答案有多顺畅？', '经常卡住', '比较顺畅'],
    ['resultFit', '结果能否对应你的回答？', '不太对应', '比较对应']
  ];
  const e = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const now = () => new Date().toISOString();
  let state;
  let signature;
  let saveTimer;
  let storageAvailable = true;
  let storageMessage = '';
  const quizById = new Map();

  function announce(message) {
    document.getElementById('announcement').textContent = message;
  }
  function storageNotice(message) {
    storageMessage = message;
    document.getElementById('storage-note').textContent = message;
  }
  function fingerprint(value) {
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
    return (hash >>> 0).toString(16);
  }
  function randomBit() {
    try { return window.crypto.getRandomValues(new Uint8Array(1))[0] & 1; }
    catch { return Math.random() < 0.5 ? 0 : 1; }
  }
  function sessionId() {
    try { return window.crypto.randomUUID(); }
    catch { return `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`; }
  }
  function emptyResponse(quiz) {
    return {
      startedAt: null, completedAt: null, feedbackSubmittedAt: null,
      answers: Object.fromEntries(quiz.items.map(item => [item.id, null])),
      visited: Object.fromEntries(quiz.items.map(item => [item.id, false])),
      itemTimes: {},
      feedback: Object.fromEntries(quiz.items.map(item => [item.id, { reviewed: false, noIssues: false, flags: [], comment: '', updatedAt: null }])),
      ratings: { fun: null, choiceEase: null, resultFit: null }, overallComment: ''
    };
  }
  function freshState() {
    const order = DATA.quizzes.map(quiz => quiz.id);
    if (randomBit()) order.reverse();
    return {
      schemaVersion: '1.0', signature, sessionId: sessionId(), startedAt: now(), updatedAt: now(),
      phase: 'intro', order, quizIndex: 0, itemIndex: 0, feedbackIndex: 0,
      preference: null, responses: Object.fromEntries(DATA.quizzes.map(quiz => [quiz.id, emptyResponse(quiz)]))
    };
  }
  function validStoredState(candidate) {
    const isPlainObject = value => value !== null && typeof value === 'object' && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
    const isTimestamp = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
    if (!candidate || candidate.signature !== signature || candidate.schemaVersion !== '1.0') return false;
    if (!['intro', 'quiz', 'result', 'feedback', 'reveal'].includes(candidate.phase)) return false;
    if (!Array.isArray(candidate.order) || candidate.order.length !== 2 || new Set(candidate.order).size !== 2 || !candidate.order.every(id => quizById.has(id))) return false;
    if (![0, 1].includes(candidate.quizIndex) || !Number.isInteger(candidate.itemIndex) || !Number.isInteger(candidate.feedbackIndex)) return false;
    if (candidate.itemIndex < 0 || candidate.itemIndex >= quizById.get(candidate.order[candidate.quizIndex]).items.length) return false;
    if (candidate.feedbackIndex < 0 || candidate.feedbackIndex > quizById.get(candidate.order[candidate.quizIndex]).items.length) return false;
    if (typeof candidate.sessionId !== 'string' || typeof candidate.startedAt !== 'string') return false;
    if (![null, 'first', 'second', 'equal', 'unsure'].includes(candidate.preference)) return false;
    for (const quiz of DATA.quizzes) {
      const response = candidate.responses?.[quiz.id];
      if (!response || typeof response.overallComment !== 'string' || response.overallComment.length > 3000 || !isPlainObject(response.itemTimes)) return false;
      for (const [itemId, timing] of Object.entries(response.itemTimes)) {
        if (!quiz.items.some(item => item.id === itemId) || !isPlainObject(timing) || !isTimestamp(timing.firstSeenAt)) return false;
        if (timing.answeredAt !== null && !isTimestamp(timing.answeredAt)) return false;
        if (timing.skippedAt !== null && !isTimestamp(timing.skippedAt)) return false;
      }
      for (const [key] of RATINGS) if (![null, 1, 2, 3, 4, 5].includes(response.ratings?.[key])) return false;
      for (const item of quiz.items) {
        const answer = response.answers?.[item.id];
        if (answer !== null && !item.options.some(option => option.id === answer)) return false;
        if (typeof response.visited?.[item.id] !== 'boolean') return false;
        const feedback = response.feedback?.[item.id];
        if (!feedback || typeof feedback.reviewed !== 'boolean' || typeof feedback.noIssues !== 'boolean' || typeof feedback.comment !== 'string' || feedback.comment.length > 3000) return false;
        if (!Array.isArray(feedback.flags) || !feedback.flags.every(flag => FLAGS.some(([id]) => id === flag))) return false;
        if (feedback.noIssues && feedback.flags.length > 0) return false;
      }
    }
    if (candidate.quizIndex === 1 && !candidate.responses[candidate.order[0]].feedbackSubmittedAt) return false;
    if (candidate.phase === 'reveal' && !candidate.order.every(id => candidate.responses[id].feedbackSubmittedAt)) return false;
    return true;
  }
  function restore() {
    try {
      const stored = localStorage.getItem(STORE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (validStoredState(parsed)) {
          if (parsed.phase !== 'intro') storageNotice('已恢复这台设备上保存的进度。');
          return parsed;
        }
        storageNotice('保存的记录与当前测试版本不匹配，已开启新的体验。');
      }
    } catch {
      storageAvailable = false;
      storageNotice('浏览器未能读取本地记录。本次仍可完成；关闭页面前请导出反馈。');
    }
    return freshState();
  }
  function save(immediate = false) {
    state.updatedAt = now();
    clearTimeout(saveTimer);
    const write = () => {
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(state));
        if (!storageAvailable) { storageAvailable = true; storageNotice('本地保存已恢复。'); }
        return true;
      } catch {
        storageAvailable = false;
        storageNotice('本地保存不可用，记录仅保留在当前页面。关闭前请在完成页导出。');
        return false;
      }
    };
    if (immediate) return write();
    saveTimer = setTimeout(write, 180);
  }
  function currentQuiz() { return quizById.get(state.order[state.quizIndex]); }
  function currentResponse() { return state.responses[currentQuiz().id]; }
  function ordinal(index = state.quizIndex) { return index === 0 ? '一' : '二'; }
  function score(quiz) { return window.QuizCore.scoreQuiz(quiz, state.responses[quiz.id].answers, DATA.brief); }
  function constellation() {
    return `<svg class="constellation" viewBox="0 0 370 230" role="img" aria-label="连接灯塔、月亮与星星的夜游星图">
      <ellipse cx="181" cy="117" rx="143" ry="78" fill="none" stroke="currentColor" stroke-opacity=".25" transform="rotate(-19 181 117)"/>
      <ellipse cx="181" cy="117" rx="104" ry="107" fill="none" stroke="currentColor" stroke-opacity=".17" transform="rotate(37 181 117)"/>
      <path d="M52 157 106 91 188 135 253 61 316 105" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 6"/>
      <g fill="#f6f1e5"><circle cx="52" cy="157" r="3"/><circle cx="106" cy="91" r="3"/><circle cx="188" cy="135" r="4"/><circle cx="316" cy="105" r="2"/><circle cx="75" cy="43" r="1"/><circle cx="294" cy="183" r="1.5"/><circle cx="227" cy="204" r="1"/></g>
      <circle cx="188" cy="135" r="11" fill="none" stroke="#ff876e" stroke-opacity=".6"/>
      <path d="m253 45 4 12 12 4-12 4-4 12-4-12-12-4 12-4z" fill="#ff876e"/>
      <path d="M100 75a18 18 0 1 1 18-27 15 15 0 0 0-18 27" fill="#c5cdbd"/>
      <text x="38" y="185" font-size="8" fill="#b6c4cb">START HERE</text><text x="226" y="34" font-size="8" fill="#b6c4cb">SOMEWHERE NEW</text>
      <text x="166" y="164" font-size="8" fill="#b6c4cb">YOU ARE HERE</text>
    </svg>`;
  }
  function side(kind) {
    if (kind === 'intro') return `<aside class="side-story"><span class="eyebrow">OPEN AFTER DARK / 00:01</span><h1 class="intro-title">今晚，<br>由你决定<br><em>往哪里走。</em></h1><p class="side-description">一家只在午夜营业的旅行社，<br>正在等它的新主理人。</p>${constellation()}<p class="side-detail">没有标准答案。<br>只有你此刻更想选择的那一种夜晚。</p></aside>`;
    const quiz = currentQuiz();
    const response = currentResponse();
    const headlines = { quiz: '把这个夜晚，<br>交给<em>你的直觉。</em>', result: '每一个选择，<br>都留下<em>一点星光。</em>', feedback: '回望来时的路，<br>哪里<em>让你停了停？</em>' };
    const descriptions = { quiz: '设想安全、时间和费用都已安排妥当。按题目中的情境，选出你此刻更倾向的做法。', result: '这是根据你这一次的选择写下的夜航名片。它描述倾向，不定义你。', feedback: '现在重新看看题目。难以选择也很有价值，你的感受会帮助我们理解这份测试。' };
    const dots = quiz.items.map((item, index) => `<span class="step-dot ${state.phase === 'quiz' && index === state.itemIndex ? 'current' : response.visited[item.id] ? response.answers[item.id] === null ? 'skipped' : 'done' : ''}"></span>`).join('');
    return `<aside class="side-story"><span class="eyebrow">NIGHT JOURNEY / 0${state.quizIndex + 1}</span><h1>${headlines[kind]}</h1><p class="side-description">${descriptions[kind]}</p><div class="step-dots" aria-hidden="true">${dots}</div><p class="side-meta">测试${ordinal()} · 共 ${quiz.items.length} 个选择${state.quizIndex === 1 ? ' · 最后一段旅程' : ''}</p>${constellation()}<div class="small-rule"></div><p class="side-detail">两套测试的顺序已随机安排。<br>完成全部体验与反馈后，再揭晓它们的来历。</p></aside>`;
  }
  function layout(kind, content) { return `<div class="layout ${kind === 'intro' ? 'intro-layout' : ''}">${side(kind)}${content}</div>`; }
  function intro() {
    return layout('intro', `<section class="panel intro-panel" aria-labelledby="intro-heading"><span class="eyebrow">你的夜航邀请函</span><h2 id="intro-heading" data-focus tabindex="-1">接管一家<br>午夜奇遇旅行社</h2><p class="intro-lede">从一张车票到一条小巷，做几个小决定，看看你会把旅人带向怎样的夜晚。</p><ol class="intro-list"><li><span class="step-number">01</span><div><strong>体验两套小测试</strong><p>每套 10 道题，顺序随机。先按直觉作答，再看到你的结果。</p></div></li><li><span class="step-number">02</span><div><strong>告诉我们哪里难选</strong><p>每套结束后，再看一遍题目，标记不清楚、不贴切或不够有趣的地方。</p></div></li><li><span class="step-number">03</span><div><strong>最后揭晓设计来源</strong><p>看看两种设计方式有什么不同，也可以把自己的反馈下载留存。</p></div></li></ol><button type="button" class="primary-button coral-button full-width" data-action="start">收下邀请，开始夜游 <span class="button-arrow" aria-hidden="true">↗</span></button><p class="privacy-note">不想回答可以跳过。页面可离线运行，答案不会自动上传；只在你选择导出时生成本地文件。这是娱乐体验，不作心理测量或诊断。</p></section>`);
  }
  function quizPage() {
    const quiz = currentQuiz();
    const item = quiz.items[state.itemIndex];
    const response = currentResponse();
    if (!response.itemTimes[item.id]) { response.itemTimes[item.id] = { firstSeenAt: now(), answeredAt: null, skippedAt: null }; save(); }
    const selected = response.answers[item.id];
    const answered = selected !== null;
    return layout('quiz', `<section class="panel" aria-labelledby="question-heading"><div class="panel-topline"><span>测试${ordinal()} / 夜游进行中</span><span class="round-stamp">${String(state.itemIndex + 1).padStart(2, '0')} / ${quiz.items.length}</span></div><div class="progress-track" role="progressbar" aria-label="本套题目进度" aria-valuemin="0" aria-valuemax="${quiz.items.length}" aria-valuenow="${state.itemIndex + 1}"><div class="progress-fill" style="width:${(state.itemIndex + 1) / quiz.items.length * 100}%"></div></div><span class="question-label">CHOICE ${String(state.itemIndex + 1).padStart(2, '0')}</span><h2 class="question-heading" id="question-heading" data-focus tabindex="-1">${e(item.prompt)}</h2><p class="question-hint">选择最接近你想法的一项。</p><fieldset class="answer-list" aria-labelledby="question-heading"><legend class="sr-only">你的选择</legend>${item.options.map((option, index) => `<label class="answer-option ${selected === option.id ? 'is-selected' : ''}"><input type="radio" name="answer" value="${e(option.id)}" ${selected === option.id ? 'checked' : ''}><span class="answer-letter" aria-hidden="true">${String.fromCharCode(65 + index)}</span><span class="answer-text">${e(option.text)}</span><span class="answer-check" aria-hidden="true">${selected === option.id ? '✓' : ''}</span></label>`).join('')}</fieldset><div class="question-nav"><button type="button" class="secondary-button" data-action="back" ${state.itemIndex === 0 ? 'disabled' : ''}>上一题</button><button type="button" class="primary-button" id="next-button" data-action="next" ${answered ? '' : 'disabled'}>${state.itemIndex === quiz.items.length - 1 ? '看看我的结果' : '下一题'} <span class="button-arrow" aria-hidden="true">→</span></button></div><div class="skip-area"><button type="button" class="text-button" data-action="skip">这题无法选择 / 跳过</button><p class="question-state" id="question-state">${response.visited[item.id] && selected === null ? '这题已跳过，不会被当作中间选项计分。' : '不需要勉强自己选一个答案。'}</p></div></section>`);
  }
  function resultPage() {
    const quiz = currentQuiz();
    const result = score(quiz);
    const dimensions = DATA.brief.dimensions.map(dimension => {
      const value = result.dimensions[dimension.id];
      const marker = value.score === null ? '' : `<span class="dimension-marker" style="left:${Math.max(0, Math.min(100, (value.score + 1) * 50))}%"></span>`;
      return `<div class="dimension"><div class="dimension-title">${e(dimension.label)}<span>${value.answered} / ${value.total} 题已回答</span></div><div class="dimension-track" aria-hidden="true">${marker}</div><div class="dimension-labels"><span>${e(dimension.negative)}</span><span>${e(dimension.positive)}</span></div><span class="sr-only">${value.score === null ? '暂无可用回答' : value.direction < 0 ? `本次较偏向${e(dimension.negative)}` : value.direction > 0 ? `本次较偏向${e(dimension.positive)}` : '本次没有明显偏向'}</span></div>`;
    }).join('');
    return layout('result', `<section class="panel" aria-labelledby="result-heading"><div class="panel-topline"><span>测试${ordinal()} / 夜航名片</span><span class="round-stamp">已回答 ${result.answered} / ${result.total}</span></div><div class="result-icon" aria-hidden="true">${result.status === 'insufficient' ? '☾' : result.result.id === 'mixed' ? '✧' : '✳'}</div><p class="result-intro">你的第${ordinal()}张夜航名片</p><h2 class="result-title" id="result-heading" data-focus tabindex="-1">${e(result.result.title)}</h2><p class="result-description">${e(result.result.description)}</p><div class="dimension-list">${dimensions}</div><p class="result-note">${result.status === 'insufficient' ? '有些选择留白了，所以这次不勉强分配类型。你仍然可以继续反馈。' : '星图上的位置只概括本次回答，不是人格测量，也不是某种类型的概率。'} 跳过的题目没有计入倾向。</p><div class="result-actions"><button type="button" class="primary-button full-width" data-action="review">回看题目，留下感受 <span class="button-arrow" aria-hidden="true">→</span></button><button type="button" class="text-button" data-action="edit-answers">返回调整答案</button></div></section>`);
  }
  function reviewPage() {
    const quiz = currentQuiz();
    if (state.feedbackIndex === quiz.items.length) return ratingsPage();
    const item = quiz.items[state.feedbackIndex];
    const response = currentResponse();
    const feedback = response.feedback[item.id];
    const chosen = item.options.find(option => option.id === response.answers[item.id]);
    const reviewedCount = quiz.items.filter(q => response.feedback[q.id].reviewed).length;
    return layout('feedback', `<section class="panel" aria-labelledby="feedback-heading"><div class="panel-topline"><span>测试${ordinal()} / 第二遍回看</span><span class="round-stamp">${state.feedbackIndex + 1} / ${quiz.items.length}</span></div><h2 id="feedback-heading" data-focus tabindex="-1">这一题，选起来怎么样？</h2><p class="feedback-callout">请按自己的体验标记，可以多选。没有意见也可以跳过；未评价的题目会保留为未评价。</p><div class="recap-box"><h3>${e(item.prompt)}</h3><ul class="recap-options">${item.options.map((option, index) => `<li class="${chosen?.id === option.id ? 'chosen' : ''}"><span>${String.fromCharCode(65 + index)}</span><span>${e(option.text)}${chosen?.id === option.id ? ' ✓' : ''}</span></li>`).join('')}</ul><p class="recap-answer">${chosen ? '✓ 标记的是你刚才的选择' : '你刚才跳过了这一题'}</p></div><fieldset class="feedback-options"><legend>有什么值得改进？</legend><div class="flag-grid">${FLAGS.map(([id, label]) => `<label class="flag-option"><input type="checkbox" name="flag" value="${id}" ${feedback.flags.includes(id) ? 'checked' : ''}><span>${e(label)}</span></label>`).join('')}<label class="flag-option clear-flag"><input type="checkbox" name="no-issues" ${feedback.noIssues ? 'checked' : ''}><span>我没有遇到上述问题</span></label></div></fieldset><label class="field-label" for="item-comment">补充一句 <small>（可选）</small></label><textarea id="item-comment" maxlength="1500" placeholder="例如：A 和 C 都很像我；这里还缺少一种情况……">${e(feedback.comment)}</textarea><p class="review-state" id="review-state">${feedback.reviewed ? '已记录这题的标记' : feedback.comment.trim() ? '已记录补充文字；问题标记尚未评价' : '这题尚未评价'} · 本套 ${reviewedCount} 题已标记</p><div class="question-nav"><button type="button" class="secondary-button" data-action="review-back" ${state.feedbackIndex === 0 ? 'disabled' : ''}>上一题</button><button type="button" class="primary-button" data-action="review-next">${state.feedbackIndex === quiz.items.length - 1 ? '整体感受' : '下一题'} <span class="button-arrow" aria-hidden="true">→</span></button></div></section>`);
  }
  function ratingsPage() {
    const response = currentResponse();
    const quiz = currentQuiz();
    const count = quiz.items.filter(item => response.feedback[item.id].reviewed).length;
    return layout('feedback', `<section class="panel" aria-labelledby="ratings-heading"><span class="eyebrow">测试${ordinal()} / 最后一点感受</span><h2 id="ratings-heading" data-focus tabindex="-1">这一段夜游，<br>你愿意给几颗星？</h2><p class="rating-help">以下均为可选，没有默认评分。已为 ${count} / ${quiz.items.length} 道题留下问题标记。</p>${RATINGS.map(([id, label, low, high]) => `<fieldset class="rating-fieldset"><legend>${e(label)}</legend><div class="rating-scale">${[1, 2, 3, 4, 5].map(value => `<label class="rating-choice"><input type="radio" name="rating-${id}" value="${value}" ${response.ratings[id] === value ? 'checked' : ''} aria-label="${value} 分${value === 1 ? `，${e(low)}` : value === 5 ? `，${e(high)}` : ''}"><span>${value}</span></label>`).join('')}</div><div class="rating-endpoints"><span>${e(low)}</span><span>${e(high)}</span></div><button type="button" class="rating-clear" data-action="clear-rating" data-rating="${id}">清除这项评分</button></fieldset>`).join('')}<label class="field-label" for="overall-comment">还有什么想说的？ <small>（可选）</small></label><textarea id="overall-comment" maxlength="2000" placeholder="哪些情境让你有画面，哪些地方值得重新设计？">${e(response.overallComment)}</textarea><div class="question-nav"><button type="button" class="secondary-button" data-action="review-back">返回题目</button><button type="button" class="primary-button" data-action="submit-feedback">${state.quizIndex === 0 ? '保存并体验第二套' : '保存并揭晓来源'} <span class="button-arrow" aria-hidden="true">→</span></button></div><p class="privacy-note">这里只保存到本机，不会提交至服务器。留空的评分按未评价保存。</p></section>`);
  }
  function changeItemMarkup(value) {
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        if (parsed && typeof parsed === 'object') return changeItemMarkup(parsed);
      } catch { /* Older stage records may contain plain text. */ }
      return `<p>${e(value)}</p>`;
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) return '<p class="muted">这一阶段未提供可展示的题面。</p>';
    const prompt = typeof value.prompt === 'string' ? value.prompt : typeof value.text === 'string' ? value.text : '';
    const options = Array.isArray(value.options) ? value.options.map(option => typeof option === 'string' ? option : typeof option?.text === 'string' ? option.text : '').filter(Boolean) : [];
    if (!prompt && !options.length) return '<p class="muted">这一阶段未提供可展示的题面。</p>';
    return `${prompt ? `<p>${e(prompt)}</p>` : ''}${options.length ? `<ol class="change-options" type="A">${options.map(option => `<li>${e(option)}</li>`).join('')}</ol>` : ''}`;
  }
  function changesMarkup(quiz, changes) {
    if (!Array.isArray(changes) || !changes.length) return '';
    const grouped = new Map();
    changes.forEach((change, index) => {
      if (!change || typeof change !== 'object') return;
      const key = typeof change.itemId === 'string' ? change.itemId : `change-${index}`;
      const existing = grouped.get(key);
      const reason = typeof change.reason === 'string' ? change.reason : '';
      if (existing) {
        existing.after = change.after;
        if (reason && !existing.reasons.includes(reason)) existing.reasons.push(reason);
      } else grouped.set(key, { itemId: change.itemId, before: change.before, after: change.after, reasons: reason ? [reason] : [] });
    });
    const entries = Array.from(grouped.values());
    if (!entries.length) return '';
    return `<details class="change-summary"><summary>查看具体修改（${entries.length}题）<span aria-hidden="true">＋</span></summary><p class="change-context">以下来自这套题实际保存的修订记录。修改理由是设计者的判断，效果仍需要真人反馈验证。</p>${entries.slice(0, 5).map((change, index) => {
      const itemIndex = quiz.items.findIndex(item => item.id === change.itemId);
      return `<article class="change-entry"><h3>${itemIndex >= 0 ? `第 ${itemIndex + 1} 题` : `修改 ${index + 1}`}</h3>${change.reasons.length ? `<p class="change-reason">${e(change.reasons.join('；'))}</p>` : '<p class="change-reason">这条记录未提供修改理由。</p>'}<section class="change-version"><h4>修改前</h4>${changeItemMarkup(change.before)}</section><section class="change-version revised"><h4>修改后</h4>${changeItemMarkup(change.after)}</section></article>`;
    }).join('')}${entries.length > 5 ? '<p class="change-context">这里展示前 5 道题的修订，完整过程保留在项目记录中。</p>' : ''}</details>`;
  }
  function revealPage() {
    const cards = state.order.map((id, index) => {
      const quiz = quizById.get(id);
      const response = state.responses[id];
      const result = score(quiz);
      const source = id.startsWith('baseline') ? DATA.reveal.baseline : DATA.reveal.pipeline;
      const reviewed = quiz.items.filter(item => response.feedback[item.id].reviewed).length;
      const flagged = quiz.items.filter(item => response.feedback[item.id].flags.length > 0).length;
      return `<article class="panel comparison-card"><div class="panel-topline"><span>你体验的测试${ordinal(index)}</span><span class="round-stamp">${result.answered} / ${result.total} 已回答</span></div><h2>${e(source.label)}</h2><p class="source-description">${e(source.description)}</p><div class="comparison-result"><span>你的夜航名片</span><strong>${e(result.result.title)}</strong></div><div class="feedback-stats"><div class="feedback-stat"><strong>${reviewed}<small> / ${quiz.items.length}</small></strong><span>已标记的题目</span></div><div class="feedback-stat"><strong>${flagged}</strong><span>你标出了问题</span></div><div class="feedback-stat"><strong>${response.ratings.fun ?? '—'}<small>${response.ratings.fun === null ? '' : ' / 5'}</small></strong><span>你的趣味性评分</span></div></div><p class="stats-detail">未评价 ${quiz.items.length - reviewed} 题；“标出了问题”按题目计数，不代表这些题已被判定不合格。</p>${id.startsWith('pipeline') ? changesMarkup(quiz, source.changes) : ''}</article>`;
    }).join('');
    return `<section class="reveal-layout" aria-labelledby="reveal-heading"><div class="reveal-header"><span class="eyebrow">BEHIND THE JOURNEY / 设计揭晓</span><h1 id="reveal-heading" class="section-heading" data-focus tabindex="-1">同一间旅行社，<br>两种写题的方法。</h1><p>谢谢你走完两段夜游。现在可以看看它们的设计来源。你的感受会被如实保留，两套结果不同也不意味着某一套更准确。</p></div><div class="comparison-grid">${cards}</div><div class="reveal-bottom"><section class="preference-panel" aria-labelledby="preference-heading"><h2 id="preference-heading">回头看，你更喜欢哪一套？</h2><p>可选。此时已揭晓来源，这项偏好不属于盲评。</p><fieldset class="preference-options" aria-labelledby="preference-heading"><legend class="sr-only">你更喜欢的测试</legend>${[['first', '测试一'], ['second', '测试二'], ['equal', '差不多'], ['unsure', '还不确定']].map(([id, label]) => `<label class="flag-option"><input type="radio" name="preference" value="${id}" ${state.preference === id ? 'checked' : ''}><span>${label}</span></label>`).join('')}</fieldset><button type="button" class="quiet-button" data-action="clear-preference" style="margin-top:14px">清除偏好</button></section><section class="export-panel"><h2>把这次体验带走</h2><p>下载包含作答顺序、答案、评分与逐题反馈的 JSON 文件。它只记录你实际输入的内容，不补齐未填写的评价，也不会自动上传。</p><button type="button" class="primary-button coral-button" data-action="export">下载我的反馈 <span class="button-arrow" aria-hidden="true">↓</span></button><p id="export-status" class="export-status" role="status" aria-live="polite"></p></section></div><p class="reveal-fineprint">这两份示例均由 Codex 在本项目会话中创作；多阶段中的模拟答题属于合成压力测试。当前体验仅随机隐藏展示顺序，源代码中的来源仍可查看，因此不构成严格实验盲法。单次体验不能证明工作流优劣或心理测量效度。本页面不收集姓名、联系方式或设备标识；导出前请留意自行填写的文字中是否有个人信息。</p></section>`;
  }
  function render(focus = true) {
    try {
      app.innerHTML = state.phase === 'intro' ? intro() : state.phase === 'quiz' ? quizPage() : state.phase === 'result' ? resultPage() : state.phase === 'feedback' ? reviewPage() : revealPage();
      if (focus) {
        const heading = app.querySelector('[data-focus]');
        heading?.focus({ preventScroll: true });
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    } catch (error) { showError(error); }
  }
  function showError(error) {
    app.innerHTML = `<section class="panel error-panel"><span class="eyebrow">暂时没能展开星图</span><h1 data-focus tabindex="-1">测试数据无法正常读取</h1><p>页面没有继续猜测或生成结果。请使用项目构建后的完整 HTML 文件；如果刚更新过题库，也可以重新开始。</p><p>${e(error?.message || '未知错误')}</p></section>`;
    app.querySelector('[data-focus]')?.focus();
  }
  function transition(phase) { state.phase = phase; save(true); render(); }
  function advanceQuestion(skipped) {
    const quiz = currentQuiz();
    const item = quiz.items[state.itemIndex];
    const response = currentResponse();
    if (!skipped && response.answers[item.id] === null) return;
    response.visited[item.id] = true;
    if (skipped) {
      response.answers[item.id] = null;
      response.itemTimes[item.id].skippedAt = now();
    }
    if (state.itemIndex < quiz.items.length - 1) { state.itemIndex++; save(true); render(); }
    else { response.completedAt = now(); transition('result'); }
  }
  function updateReviewState() {
    const quiz = currentQuiz();
    const response = currentResponse();
    const feedback = response.feedback[quiz.items[state.feedbackIndex].id];
    const count = quiz.items.filter(item => response.feedback[item.id].reviewed).length;
    const node = document.getElementById('review-state');
    if (node) node.textContent = `${feedback.reviewed ? '已记录这题的标记' : feedback.comment.trim() ? '已记录补充文字；问题标记尚未评价' : '这题尚未评价'} · 本套 ${count} 题已标记`;
  }
  function exportFeedback() {
    if (state.phase !== 'reveal' || !state.order.every(id => state.responses[id].feedbackSubmittedAt)) return;
    save(true);
    const payload = {
      schemaVersion: '1.0', format: 'ai-quiz-designer-feedback', exportedAt: now(),
      dataOrigin: 'user-entered-local-session', identityVerified: false,
      sessionId: state.sessionId, startedAt: state.startedAt, updatedAt: state.updatedAt,
      briefId: DATA.brief.id, scoringVersion: DATA.brief.scoring.version,
      datasetFingerprint: signature, provenance: DATA.provenance,
      displayedOrder: state.order.map((id, index) => ({ quizId: id, displayPosition: index + 1, displayLabel: `测试${ordinal(index)}`, items: quizById.get(id).items.map(item => ({ itemId: item.id, itemVersion: item.version, optionIds: item.options.map(option => option.id) })) })),
      quizzes: state.order.map((id, index) => {
        const quiz = quizById.get(id);
        const response = state.responses[id];
        return { quizId: id, quizVersion: quiz.version, displayPosition: index + 1, startedAt: response.startedAt, completedAt: response.completedAt, feedbackSubmittedAt: response.feedbackSubmittedAt, answers: response.answers, visited: response.visited, itemTimes: response.itemTimes, questionFeedback: response.feedback, ratings: response.ratings, overallComment: response.overallComment, score: score(quiz) };
      }),
      preferenceAfterReveal: state.preference,
      interpretation: { unreviewedIsNotNoIssue: true, nullRatingMeansUnanswered: true, sourceMasking: 'display-only-source-inspectable', strictBlindedStudy: false, syntheticRespondentData: false }
    };
    let url;
    let link;
    try {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      url = URL.createObjectURL(blob);
      link = document.createElement('a');
      link.href = url;
      link.download = `midnight-feedback-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      app.querySelector('[data-action="export"]')?.focus({ preventScroll: true });
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      document.getElementById('export-status').textContent = '已生成下载文件，请在浏览器下载记录中查看。';
    } catch {
      link?.remove();
      if (url) URL.revokeObjectURL(url);
      document.getElementById('export-status').textContent = '浏览器未能下载文件。请允许此页面下载后再试，当前记录仍保留在页面中。';
    }
  }
  function reset() {
    clearTimeout(saveTimer);
    let removed = false;
    try { localStorage.removeItem(STORE_KEY); removed = true; }
    catch { /* A successful write below can still replace the previous record. */ }
    state = freshState();
    storageNotice('');
    const saved = save(true);
    render();
    if (saved) announce('已开启新的夜游，本机进度已重置并保存。');
    else if (removed) announce('已开启新的夜游，旧的本机记录已清除；新进度暂时只能保留在当前页面。');
    else {
      const message = '已在当前页面开启新夜游，但无法清除或覆盖此前保存的记录。刷新页面可能恢复旧进度。';
      storageNotice(message);
      announce(message);
    }
  }
  app.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button || button.disabled || !state) return;
    const action = button.dataset.action;
    if (action === 'start') { currentResponse().startedAt ??= now(); transition('quiz'); }
    else if (action === 'back' && state.phase === 'quiz') { state.itemIndex = Math.max(0, state.itemIndex - 1); save(true); render(); }
    else if (action === 'next' && state.phase === 'quiz') advanceQuestion(false);
    else if (action === 'skip' && state.phase === 'quiz') advanceQuestion(true);
    else if (action === 'review' && state.phase === 'result') { state.feedbackIndex = 0; transition('feedback'); }
    else if (action === 'edit-answers' && state.phase === 'result') { state.itemIndex = 0; transition('quiz'); }
    else if (action === 'review-back' && state.phase === 'feedback') { state.feedbackIndex = Math.max(0, state.feedbackIndex - 1); save(true); render(); }
    else if (action === 'review-next' && state.phase === 'feedback') { state.feedbackIndex = Math.min(currentQuiz().items.length, state.feedbackIndex + 1); save(true); render(); }
    else if (action === 'clear-rating' && state.phase === 'feedback') {
      const key = button.dataset.rating;
      if (!RATINGS.some(([id]) => id === key)) return;
      currentResponse().ratings[key] = null;
      app.querySelectorAll(`input[name="rating-${key}"]`).forEach(input => { input.checked = false; });
      save(); announce('这项评分已清除，按未评价保存。');
    }
    else if (action === 'submit-feedback' && state.phase === 'feedback' && state.feedbackIndex === currentQuiz().items.length) {
      currentResponse().feedbackSubmittedAt = now();
      if (state.quizIndex === 0) { state.quizIndex = 1; state.itemIndex = 0; state.feedbackIndex = 0; currentResponse().startedAt = now(); transition('quiz'); }
      else transition('reveal');
    }
    else if (action === 'clear-preference' && state.phase === 'reveal') { state.preference = null; app.querySelectorAll('input[name="preference"]').forEach(input => { input.checked = false; }); save(); announce('偏好已清除。'); }
    else if (action === 'export') exportFeedback();
  });
  app.addEventListener('change', event => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    if (input.name === 'answer' && state.phase === 'quiz') {
      const item = currentQuiz().items[state.itemIndex];
      if (!item.options.some(option => option.id === input.value)) return;
      const response = currentResponse();
      response.answers[item.id] = input.value;
      response.visited[item.id] = true;
      response.itemTimes[item.id].answeredAt = now();
      app.querySelectorAll('.answer-option').forEach(label => {
        const checked = label.querySelector('input').checked;
        label.classList.toggle('is-selected', checked);
        label.querySelector('.answer-check').textContent = checked ? '✓' : '';
      });
      document.getElementById('next-button').disabled = false;
      document.getElementById('question-state').textContent = '选择已记录，可以继续，也可以换一个答案。';
      save();
    } else if ((input.name === 'flag' || input.name === 'no-issues') && state.phase === 'feedback') {
      const item = currentQuiz().items[state.feedbackIndex];
      if (!item) return;
      const feedback = currentResponse().feedback[item.id];
      if (input.name === 'no-issues') {
        feedback.noIssues = input.checked;
        if (input.checked) { feedback.flags = []; app.querySelectorAll('input[name="flag"]').forEach(node => { node.checked = false; }); }
      } else {
        feedback.flags = Array.from(app.querySelectorAll('input[name="flag"]:checked')).map(node => node.value);
        if (feedback.flags.length) { feedback.noIssues = false; app.querySelector('input[name="no-issues"]').checked = false; }
      }
      feedback.reviewed = feedback.noIssues || feedback.flags.length > 0;
      feedback.updatedAt = now(); updateReviewState(); save();
    } else if (input.name.startsWith('rating-') && state.phase === 'feedback') {
      const key = input.name.slice(7);
      if (RATINGS.some(([id]) => id === key) && [1, 2, 3, 4, 5].includes(Number(input.value))) { currentResponse().ratings[key] = Number(input.value); save(); }
    } else if (input.name === 'preference' && state.phase === 'reveal' && ['first', 'second', 'equal', 'unsure'].includes(input.value)) { state.preference = input.value; save(); }
  });
  app.addEventListener('input', event => {
    if (!(event.target instanceof HTMLTextAreaElement) || state.phase !== 'feedback') return;
    if (event.target.id === 'item-comment') {
      const item = currentQuiz().items[state.feedbackIndex];
      if (!item) return;
      const feedback = currentResponse().feedback[item.id];
      feedback.comment = event.target.value.slice(0, 1500); feedback.updatedAt = now(); updateReviewState(); save();
    } else if (event.target.id === 'overall-comment') { currentResponse().overallComment = event.target.value.slice(0, 2000); save(); }
  });
  document.getElementById('brand-link').addEventListener('click', event => { event.preventDefault(); app.querySelector('[data-focus]')?.focus(); });
  const dialog = document.getElementById('reset-dialog');
  document.getElementById('reset-button').addEventListener('click', () => {
    if (!state) { window.location.reload(); return; }
    dialog.returnValue = 'cancel';
    try { dialog.showModal(); }
    catch { if (window.confirm('清除本次答案与反馈，重新随机开始？')) reset(); }
  });
  dialog.addEventListener('close', () => { if (dialog.returnValue === 'reset') reset(); });
  window.addEventListener('pagehide', () => { if (state) save(true); });
  try {
    if (!DATA?.brief || !Array.isArray(DATA.quizzes) || DATA.quizzes.length !== 2 || typeof window.QuizCore?.scoreQuiz !== 'function') throw new Error('缺少完整题库或评分模块。');
    DATA.quizzes.forEach(quiz => { if (!quiz.id || !Array.isArray(quiz.items) || !quiz.items.length) throw new Error('题库结构不完整。'); quizById.set(quiz.id, quiz); });
    if (quizById.size !== 2 || !DATA.reveal?.baseline || !DATA.reveal?.pipeline) throw new Error('缺少两份可比较的测试或来源说明。');
    signature = fingerprint(JSON.stringify({ brief: DATA.brief, quizzes: DATA.quizzes }));
    state = restore();
    render(false);
    save(true);
  } catch (error) { showError(error); }
})();
