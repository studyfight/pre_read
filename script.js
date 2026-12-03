const $ = (selector) => document.querySelector(selector);
let criteria = [
  { id: 'ai', title: '涉及生成式 AI', subtitle: '研究对象含 AI 工具' },
  { id: 'learner', title: '面向高校学习者', subtitle: '大学生或研究生' },
  { id: 'empirical', title: '有用户研究', subtitle: '实验、访谈或问卷' },
  { id: 'outcome', title: '关注效率或准确率', subtitle: '能回答本次开题问题' },
];
let papers = [
  {
    id: 'A01', title: '生成式 AI 辅助文献初筛的效率与误判研究',
    authors: '林川、周宁', source: '示例学术期刊 · 2025',
    tags: ['AI 辅助阅读', '对照实验', '研究生'],
    abstract: '研究将研究生分为常规阅读组和 AI 辅助阅读组，比较初筛 20 篇论文所需时间，以及对研究相关性的判断准确率。结果显示，AI 辅助组平均用时更短，但在边界相关论文上仍出现误判。作者建议保留人工复核步骤。',
    evidence: { ai: '使用生成式 AI 辅助阅读组作为对照条件', learner: '参与者为正在进行开题的研究生', empirical: '两组对照实验，记录筛选时间与判断结果', outcome: '报告用时与相关性判断准确率' },
    excerpt: '摘要节选：本研究比较常规阅读与生成式 AI 辅助阅读在文献初筛中的表现。研究生参与者对 20 篇论文作出相关性判断。AI 辅助组用时较短，但边界相关论文仍需人工复核。',
  },
  {
    id: 'A02', title: '对话式 AI 在大学生课程阅读中的使用体验',
    authors: '许洁、陈卓', source: '示例教育研究辑刊 · 2024',
    tags: ['对话式 AI', '访谈研究', '课程阅读'],
    abstract: '研究通过半结构访谈了解大学生使用对话式 AI 阅读课程材料的过程。受访者认为问题追问有助于理解概念，同时也担心直接采用工具给出的解释。论文重点讨论信任与学习体验，没有测量论文初筛效率或判断准确率。',
    evidence: { ai: '聚焦对话式 AI 阅读工具', learner: '访谈对象为大学生', empirical: '采用半结构访谈', outcome: null },
    excerpt: '摘要节选：本研究访谈大学生使用对话式 AI 阅读课程资料的经历。分析重点包括概念理解、信任与依赖。研究未记录学术论文初筛用时。',
  },
  {
    id: 'A03', title: '开放论文集上的自动摘要模型性能比较',
    authors: '王禾、李舟', source: '示例计算方法论文集 · 2023',
    tags: ['自动摘要', '模型评测', '公开数据集'],
    abstract: '论文比较三种自动摘要模型在开放论文数据集上的文本重合度指标，并分析摘要长度对评测结果的影响。研究对象是算法输出，没有真实读者参与，也没有讨论研究者如何决定哪些论文值得精读。',
    evidence: { ai: '比较自动摘要模型', learner: null, empirical: null, outcome: null },
    excerpt: '摘要节选：本文在开放论文数据集上比较三种自动摘要模型，并报告文本重合度指标。实验对象为模型生成的摘要，不涉及读者的筛选行为。',
  },
];
const reasonOptions = ['紧贴研究问题', '研究方法可借鉴', '样本或场景合适', '结论需要核查', '相关性较弱'];
const priorityNames = { deep: '优先精读', scan: '快速略读', later: '暂缓阅读' };
const storageKey = 'paperqueue-demo-decisions-v1';
const contentKey = 'paperqueue-demo-content-v1';
const initialCriteria = JSON.parse(JSON.stringify(criteria));
const initialPapers = JSON.parse(JSON.stringify(papers));
const content = (() => { try { return JSON.parse(localStorage.getItem(contentKey) || 'null'); } catch { return null; } })();
if (content && Array.isArray(content.criteria) && Array.isArray(content.papers)) {
  criteria = content.criteria;
  papers = content.papers;
}
const saved = (() => { try { return JSON.parse(localStorage.getItem(storageKey) || '{}'); } catch { return {}; } })();
const state = { selected: papers[0]?.id || null, enabled: new Set(content?.enabled || criteria.map((item) => item.id)), sort: 'match', saved, drafts: {} };

function isMatched(paper, id) { return paper.overrides?.[id] ?? Boolean(paper.evidence?.[id]); }
function score(paper) { return [...state.enabled].filter((id) => isMatched(paper, id)).length; }
function selectedCriteriaCount() { return state.enabled.size; }
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]); }
function draftFor(id) { return state.drafts[id] || (state.saved[id] ? { ...state.saved[id], reasons: [...state.saved[id].reasons], customReason: state.saved[id].customReason || '' } : { priority: null, reasons: [], customReason: '', note: '' }); }
function persist() {
  localStorage.setItem(storageKey, JSON.stringify(state.saved));
  localStorage.setItem(contentKey, JSON.stringify({ criteria, papers, enabled: [...state.enabled] }));
}

function renderCriteria() {
  $('#criteriaList').innerHTML = criteria.map((item) => `<div class="criterion"><label class="criterion-main"><input type="checkbox" data-criterion="${item.id}" ${state.enabled.has(item.id) ? 'checked' : ''}><span><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.subtitle || '自定义线索')}</small></span></label><button type="button" class="criterion-delete" data-delete-criterion="${item.id}" aria-label="删除线索：${escapeHtml(item.title)}" title="删除线索">×</button></div>`).join('');
  document.querySelectorAll('[data-criterion]').forEach((input) => input.addEventListener('change', () => {
    if (input.checked) state.enabled.add(input.dataset.criterion); else state.enabled.delete(input.dataset.criterion);
    persist();
    renderPapers();
    renderDetail();
  }));
  document.querySelectorAll('[data-delete-criterion]').forEach((button) => button.addEventListener('click', () => {
    const id = button.dataset.deleteCriterion;
    const item = criteria.find((entry) => entry.id === id);
    criteria = criteria.filter((entry) => entry.id !== id);
    state.enabled.delete(id);
    papers.forEach((paper) => {
      if (paper.custom) paper.tags = paper.tags.filter((tag) => tag !== item.title);
      if (paper.evidence) delete paper.evidence[id];
      if (paper.overrides) delete paper.overrides[id];
    });
    persist();
    renderCriteria();
    renderPapers();
    renderDetail();
    showToast(`已删除线索“${item.title}”`);
  }));
}

function openCriterionForm() {
  $('#criterionForm').classList.remove('hidden');
  $('#criterionTitle').focus();
}
function closeCriterionForm() {
  $('#criterionForm').reset();
  $('#criterionError').textContent = '';
  $('#criterionForm').classList.add('hidden');
}
function addCriterion(event) {
  event.preventDefault();
  const title = $('#criterionTitle').value.trim();
  const subtitle = $('#criterionSubtitle').value.trim();
  if (!title) { $('#criterionError').textContent = '请填写线索名称。'; return; }
  if (criteria.some((item) => item.title === title)) { $('#criterionError').textContent = '这条线索已经存在。'; return; }
  const id = `C${Date.now().toString(36)}`;
  criteria.push({ id, title, subtitle });
  state.enabled.add(id);
  persist();
  closeCriterionForm();
  renderCriteria();
  renderPapers();
  renderDetail();
  showToast('线索已添加；可在论文详情里手动标记匹配');
}

function sortedPapers() {
  const list = [...papers];
  if (state.sort === 'match') list.sort((a, b) => score(b) - score(a));
  if (state.sort === 'saved') list.sort((a, b) => Number(Boolean(state.saved[b.id])) - Number(Boolean(state.saved[a.id])));
  return list;
}

function renderPapers() {
  const total = selectedCriteriaCount();
  $('#paperCount').textContent = String(papers.length).padStart(2, '0');
  $('#paperList').innerHTML = sortedPapers().map((paper) => {
    const matched = score(paper);
    const decision = state.saved[paper.id];
    return `<button class="paper-card ${state.selected === paper.id ? 'selected' : ''}" data-paper="${paper.id}">
      <div class="paper-top"><span class="paper-id ${paper.custom ? 'custom-id' : ''}">${paper.id} / ${paper.custom ? 'MY PAPER' : 'SAMPLE PAPER'}</span><span class="match-badge ${matched === 0 ? 'low' : ''}">${total ? `匹配 ${matched}/${total} 条线索` : '暂无线索'}</span></div>
      <h3>${escapeHtml(paper.title)}</h3><div class="paper-meta">${escapeHtml(paper.authors || '作者未填')} · ${escapeHtml(paper.source || '来源未填')}</div>
      <p class="paper-abstract">${escapeHtml(paper.abstract)}</p>
      <div class="paper-bottom">${(paper.tags || []).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}${decision ? `<span class="saved-pill">✓ ${priorityNames[decision.priority]}</span>` : ''}</div>
    </button>`;
  }).join('');
  document.querySelectorAll('[data-paper]').forEach((button) => button.addEventListener('click', () => {
    state.selected = button.dataset.paper;
    renderPapers();
    renderDetail();
    if (window.innerWidth < 1150) $('#detailContent').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  $('#queueCount').textContent = Object.keys(state.saved).length;
}

function renderDetail() {
  const paper = papers.find((item) => item.id === state.selected);
  const draft = draftFor(paper.id);
  const active = criteria.filter((item) => state.enabled.has(item.id));
  $('#detailContent').innerHTML = `<div class="detail-head"><span class="eyebrow">READING DECISION · ${paper.id}</span><h2>这篇值得读吗？</h2><p>先看线索，再记录你自己的理由。</p></div>
    <div class="detail-body"><h3 class="detail-title">${escapeHtml(paper.title)}</h3><div class="detail-meta">${escapeHtml(paper.authors || '作者未填')}<br>${escapeHtml(paper.source || '来源未填')}</div>
      <div class="divider"></div><div class="field-title">与本次问题的匹配线索</div>
      <div class="evidence-grid">${active.length ? active.map((item) => { const matched = isMatched(paper, item.id); const original = paper.evidence?.[item.id]; const summary = matched ? (original || '由你手动标记为相关，请核对摘要') : paper.overrides?.[item.id] === false && original ? '你已取消这条线索的匹配' : '尚未标记对应证据'; return `<div class="evidence-row ${matched ? '' : 'miss'}"><span>${matched ? '✓ 匹配' : '— 未见'}</span><p><strong>${escapeHtml(item.title)}</strong><br>${escapeHtml(summary)}</p><button type="button" class="manual-toggle" data-toggle-evidence="${item.id}" aria-label="${matched ? '取消' : '标记'}${escapeHtml(item.title)}匹配">${matched ? '取消' : '标记'}</button></div>`; }).join('') : '<div class="evidence-row miss"><p>请在左侧添加或勾选一条关注线索。</p></div>'}</div>
      <div class="divider"></div><div class="field-title">摘要 <span style="font-weight:400;color:#a1a9b7">· ${paper.custom ? '你手动录入的内容' : '虚构样例材料'}</span></div><div class="abstract-box">${escapeHtml(paper.excerpt)}</div>
      <div class="divider"></div><div class="field-title">你的阅读优先级</div><div class="priority-options">${Object.entries(priorityNames).map(([id, label]) => `<button class="priority-btn ${draft.priority === id ? 'active' : ''}" data-priority="${id}">${label}</button>`).join('')}</div>
      <div style="height:18px"></div><div class="field-title">判断理由 <span style="font-weight:400;color:#a1a9b7">· 选一项或自己填写</span></div><div class="reason-list">${reasonOptions.map((reason) => `<button class="reason-chip ${draft.reasons.includes(reason) ? 'active' : ''}" data-reason="${reason}">${reason}</button>`).join('')}</div>
      <input id="customReasonInput" class="custom-reason-input" maxlength="40" value="${escapeHtml(draft.customReason)}" placeholder="其他理由：写下你自己的判断依据" aria-label="自定义判断理由">
      <div style="height:18px"></div><div class="field-title">补充笔记 <span style="font-weight:400;color:#a1a9b7">· 可选</span></div><textarea id="noteInput" class="note-input" maxlength="120" placeholder="例如：重点核对误判样本的定义">${escapeHtml(draft.note)}</textarea>
    </div><div class="detail-footer"><button id="saveDecisionBtn" class="save-btn">${state.saved[paper.id] ? '更新我的判断' : '保存到决策清单'} →</button><p id="validation" class="validation"></p></div>`;
  document.querySelectorAll('[data-priority]').forEach((button) => button.addEventListener('click', () => {
    const next = draftFor(paper.id);
    next.priority = button.dataset.priority;
    state.drafts[paper.id] = next;
    renderDetail();
  }));
  document.querySelectorAll('[data-reason]').forEach((button) => button.addEventListener('click', () => {
    const next = draftFor(paper.id);
    const reason = button.dataset.reason;
    next.reasons = next.reasons.includes(reason) ? next.reasons.filter((value) => value !== reason) : [...next.reasons, reason];
    state.drafts[paper.id] = next;
    renderDetail();
  }));
  document.querySelectorAll('[data-toggle-evidence]').forEach((button) => button.addEventListener('click', () => {
    paper.overrides ||= {};
    paper.overrides[button.dataset.toggleEvidence] = !isMatched(paper, button.dataset.toggleEvidence);
    persist();
    renderPapers();
    renderDetail();
  }));
  $('#noteInput').addEventListener('input', (event) => { const next = draftFor(paper.id); next.note = event.target.value; state.drafts[paper.id] = next; });
  $('#customReasonInput').addEventListener('input', (event) => { const next = draftFor(paper.id); next.customReason = event.target.value; state.drafts[paper.id] = next; });
  $('#saveDecisionBtn').addEventListener('click', () => saveDecision(paper.id));
}

function saveDecision(id) {
  const draft = draftFor(id);
  if (!draft.priority || (draft.reasons.length === 0 && !draft.customReason.trim())) { $('#validation').textContent = '请选择优先级，并选择或填写一项判断理由。'; return; }
  state.saved[id] = { ...draft, reasons: [...draft.reasons] };
  persist();
  renderPapers();
  renderDetail();
  showToast('已保存判断，可继续筛选下一篇论文');
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 3000);
}

function openQueue() {
  const list = papers.filter((paper) => state.saved[paper.id]);
  const counts = { deep: 0, scan: 0, later: 0 };
  list.forEach((paper) => counts[state.saved[paper.id].priority]++);
  $('#queueContent').innerHTML = list.length === 0 ? '<div class="queue-empty"><strong>还没有做出阅读判断</strong>从论文列表选一篇，标记优先级和理由后，这里会形成对照清单。</div>' : `<div class="queue-summary"><span class="summary-chip"><strong>${counts.deep}</strong>优先精读</span><span class="summary-chip"><strong>${counts.scan}</strong>快速略读</span><span class="summary-chip"><strong>${counts.later}</strong>暂缓阅读</span></div>
    <div class="queue-row heading"><span>优先级</span><span>论文</span><span>判断理由</span><span>补充笔记</span></div>
    ${list.sort((a, b) => ['deep','scan','later'].indexOf(state.saved[a.id].priority) - ['deep','scan','later'].indexOf(state.saved[b.id].priority)).map((paper) => { const decision = state.saved[paper.id]; const allReasons = [...decision.reasons, ...(decision.customReason ? [escapeHtml(decision.customReason)] : [])]; return `<div class="queue-row"><span><span class="priority-pill ${decision.priority}">${priorityNames[decision.priority]}</span></span><strong>${escapeHtml(paper.title)}</strong><span>${allReasons.join('、')}</span><span>${escapeHtml(decision.note || '—')}</span></div>`; }).join('')}`;
  $('#queueModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}
function closeQueue() { $('#queueModal').classList.add('hidden'); document.body.style.overflow = ''; }
function openPaperForm() {
  $('#paperForm').reset();
  $('#paperFormError').textContent = '';
  $('#newPaperCriteria').innerHTML = criteria.length ? criteria.map((item) => `<label><input type="checkbox" data-new-paper-criterion="${item.id}"><span>${escapeHtml(item.title)}</span></label>`).join('') : '<p>当前没有关注线索。可以先添加论文，再回到左侧添加线索。</p>';
  $('#paperModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  $('#newPaperTitle').focus();
}
function closePaperForm() { $('#paperModal').classList.add('hidden'); document.body.style.overflow = ''; }
function addPaper(event) {
  event.preventDefault();
  const title = $('#newPaperTitle').value.trim();
  const authors = $('#newPaperAuthors').value.trim();
  const source = $('#newPaperSource').value.trim();
  const abstract = $('#newPaperAbstract').value.trim();
  if (!title || abstract.length < 20) { $('#paperFormError').textContent = '请填写标题，以及至少 20 字的摘要。'; return; }
  const number = Math.max(0, ...papers.filter((paper) => /^U\d+$/.test(paper.id)).map((paper) => Number(paper.id.slice(1)))) + 1;
  const id = `U${String(number).padStart(2, '0')}`;
  const matchedIds = [...document.querySelectorAll('[data-new-paper-criterion]:checked')].map((input) => input.dataset.newPaperCriterion);
  const matchedTitles = criteria.filter((item) => matchedIds.includes(item.id)).map((item) => item.title);
  papers.push({ id, title, authors, source, abstract, excerpt: abstract, tags: matchedTitles.length ? matchedTitles : ['手动录入'], evidence: {}, overrides: Object.fromEntries(matchedIds.map((criterionId) => [criterionId, true])), custom: true });
  state.selected = id;
  persist();
  closePaperForm();
  renderPapers();
  renderDetail();
  showToast('论文已加入待筛列表，可继续记录阅读判断');
}
function resetDemo() {
  criteria = JSON.parse(JSON.stringify(initialCriteria));
  papers = JSON.parse(JSON.stringify(initialPapers));
  state.saved = {};
  state.drafts = {};
  state.selected = 'A01';
  state.enabled = new Set(criteria.map((item) => item.id));
  state.sort = 'match';
  $('#sortSelect').value = 'match';
  localStorage.removeItem(storageKey);
  localStorage.removeItem(contentKey);
  closeQueue();
  closePaperForm();
  closeCriterionForm();
  renderCriteria();
  renderPapers();
  renderDetail();
  showToast('演示已重置');
}

$('#sortSelect').addEventListener('change', (event) => { state.sort = event.target.value; renderPapers(); });
$('#addCriterionBtn').addEventListener('click', openCriterionForm);
$('#cancelCriterionBtn').addEventListener('click', closeCriterionForm);
$('#criterionForm').addEventListener('submit', addCriterion);
$('#addPaperBtn').addEventListener('click', openPaperForm);
$('#closePaperBtn').addEventListener('click', closePaperForm);
$('#cancelPaperBtn').addEventListener('click', closePaperForm);
$('#paperForm').addEventListener('submit', addPaper);
document.querySelector('[data-close="paper"]').addEventListener('click', closePaperForm);
$('#openQueueBtn').addEventListener('click', openQueue);
$('#closeQueueBtn').addEventListener('click', closeQueue);
$('#closeQueueFoot').addEventListener('click', closeQueue);
document.querySelector('[data-close="queue"]').addEventListener('click', closeQueue);
$('#resetBtn').addEventListener('click', resetDemo);
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') { closeQueue(); closePaperForm(); } });
renderCriteria();
renderPapers();
renderDetail();
