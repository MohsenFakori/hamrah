// features/education.js — موتور آموزش (فاز ۷): تب آموزش با ۵ ماژول + پیشرفت + «ادامه بده»،
// پخش‌کننده‌ی درس (بلوک‌ها)، آزمون، «قبلاً بلدم»، کتابخانه‌ی مستقل (فاز ۱۳) با جست‌وجو/فیلتر
import { h, iconEl } from '../ui/dom.js';
import { t } from '../core/labels.js';
import { Store } from '../core/store.js';
import { Router } from '../core/router.js';
import { Repo } from '../data/repository.js';
import { Events, EV } from '../core/events.js';
import { pageHead, refreshAll } from './core-pages.js';
import { Card, Badge, Button, ProgressBar, QuizOption, Toast, EmptyState, Accordion, Segmented, Sheet, ListRow, ListCard } from '../ui/components.js';
import { TRAININGS, LIBRARY, FEATURES, PLANS } from '../data/content.js';
import { quizPassed } from '../domain/featuregate.js';
import { faDigits, formatNumber } from '../utils/digits.js';
import { uuidv7 } from '../utils/uuid.js';
import { formatDateFa } from '../utils/calendar.js';

// ═══════════ تب آموزش (P7-US1) ═══════════
export async function renderEdu() {
  const root = h('div', {});
  root.appendChild(pageHead(t('edu.title'), t('app.tagline')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const edu = Store.state.edu;

  // ۵ ماژول مسیر اصلی با درصد پیشرفت و «ادامه بده»
  body.appendChild(h('p', { class: 'section-label', style: { margin: '0 0 8px' } }, t('edu.modules')));
  for (const training of TRAININGS) {
    const lessons = training.lessons || [];
    const completedCount = lessons.filter((l) => edu.completedLessons.has(l.slug)).length;
    const pct = lessons.length ? completedCount / lessons.length : 0;
    const inProgressLesson = lessons.find((l) => edu.lessonProgress[l.slug] && edu.lessonProgress[l.slug].status === 'in_progress');
    const resumeLesson = inProgressLesson || lessons.find((l) => !edu.completedLessons.has(l.slug)) || lessons[0];
    body.appendChild(Card({ children: [
      h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' } },
        h('div', {},
          h('p', { style: { margin: 0, fontWeight: 700, fontSize: '13px' } }, t('edu.' + training.slug)),
          h('p', { style: { margin: '0 0 6px', fontSize: '10.5px', color: 'var(--fg-muted)' } }, t('edu.lessons') + ': ' + faDigits(lessons.length) + ' · ' + t('edu.min', { min: faDigits(training.lessons.reduce((x, l) => x + (l.duration_min || 0), 0)) })),
        ),
        pct >= 1 ? Badge({ tone: 'success', icon: 'check-circle', label: t('edu.completed') }) : pct > 0 ? Badge({ tone: 'info', label: t('edu.inProgress') }) : null,
      ),
      ProgressBar({ value: pct, label: t('edu.progress', { pct: formatNumber(Math.round(pct * 100)) }) }),
      h('div', { style: { height: '8px' } }),
      h('button', {
        style: { background: 'none', border: 'none', color: 'var(--brand)', fontFamily: 'inherit', fontSize: '12px', fontWeight: 600, cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: '6px' },
        onclick: () => Router.navigate('/edu/lesson/' + resumeLesson.slug),
      }, iconEl('play', 13), pct > 0 && pct < 1 ? t('edu.continue') : t('edu.start')),
    ] }));
    body.appendChild(h('div', { style: { height: '10px' } }));
  }

  // پیشنهادی بر اساس پله‌ی هرم (فاز ۱۳ جدول پیشنهاد + باور بدهی فعال)
  body.appendChild(h('p', { class: 'section-label', style: { margin: '6px 0 8px' } }, t('edu.recommended')));
  const level = Store.state.displayedLevel || 1;
  const hasActiveDebt = (Store.state.stores.debts || []).some((d) => !d.deleted_at && d.status === 'active');
  const recs = recommendForLevel(level, hasActiveDebt);
  if (recs.length) {
    body.appendChild(ListCard({ rows: recs.map((lib) => ListRow({
      icon: 'book-open', tone: 'info', title: lib.title, sub: lib.summary,
      onClick: () => Router.navigate('/edu/lesson/' + (lib.lessons ? lib.lessons[0].slug : lib.slug)),
    })) }));
  } else {
    body.appendChild(EmptyState({ icon: 'sparkles', title: t('edu.libraryEmpty'), body: '' }));
  }
  body.appendChild(h('div', { style: { height: '12px' } }));

  // کتابخانه (فاز ۱۳)
  body.appendChild(h('button', { style: { background: 'none', border: 'none', color: 'var(--brand)', fontFamily: 'inherit', fontSize: '12px', fontWeight: 600, cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: '6px' }, onclick: () => Router.navigate('/library') }, iconEl('search', 13), t('edu.library')));
  return root;
}

function recommendForLevel(level, hasActiveDebt) {
  const published = LIBRARY.filter((l) => l.status === 'published');
  const byLevel = {
    1: ['lib-goals'], 2: ['lib-debt', 'lib-loan', 'lib-anxiety'], 3: ['lib-habits', 'lib-insurance', 'lib-goals'],
    4: ['lib-risk', 'lib-insurance', 'lib-legal'], 5: ['lib-global', 'lib-ipo', 'lib-property', 'lib-market-intro'],
    6: ['lib-idealjob', 'lib-eco-travel', 'lib-kids'], 7: ['lib-idealjob', 'lib-eco-travel', 'lib-kids'],
  };
  const keys = new Set(byLevel[level] || byLevel[1]);
  if (hasActiveDebt) keys.add('lib-debt'); // بدهی فعال → آموزش بدهی فارغ از پله
  return published.filter((l) => keys.has(l.slug)).slice(0, 3);
}

// ═══════════ پخش‌کننده‌ی درس (P7-US2) ═══════════
export async function renderLesson(query) {
  const slug = query.slug;
  let lesson = null;
  let training = null;
  for (const tr of [...TRAININGS, ...LIBRARY]) {
    const found = (tr.lessons || []).find((l) => l.slug === slug);
    if (found) { lesson = found; training = tr; break; }
  }
  const root = h('div', {});
  if (!lesson) {
    root.appendChild(pageHead(t('err404.title')));
    root.appendChild(h('div', { class: 'content-pad' }, EmptyState({ icon: 'help-circle', title: t('err404.title'), body: t('err404.body'), actionLabel: t('err404.cta'), onAction: () => Router.navigate('/edu') })));
    return root;
  }
  const edu = Store.state.edu;
  const blocks = lesson.blocks || [];
  const progress = edu.lessonProgress[slug];
  let blockIdx = progress && Number.isInteger(progress.last_block_idx) ? Math.max(0, Math.min(blocks.length - 1, progress.last_block_idx)) : 0;

  root.appendChild(pageHead(t('edu.lesson') + ': ' + (training.kind === 'standalone' ? training.title : t('edu.' + training.slug)), t('edu.min', { min: faDigits(lesson.duration_min || 5) })));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);

  const blockHost = h('div', {});
  const footer = h('div', { style: { position: 'sticky', bottom: '12px', marginTop: '14px' } });
  body.appendChild(blockHost);
  body.appendChild(footer);

  function renderBlock() {
    blockHost.innerHTML = '';
    footer.innerHTML = '';
    const block = blocks[blockIdx];
    if (!block) return;
    // ذخیره‌ی پیشرفت
    saveProgress(slug, 'in_progress', blockIdx);
    if (block.type === 'text') {
      blockHost.appendChild(Card({ children: [h('p', { style: { margin: 0, fontSize: '12.5px', lineHeight: 2.2 } }, block.body)] }));
    } else if (block.type === 'exercise') {
      const toolStatus = block.tool_key ? Store.featureStatus(block.tool_key) : { status: 'unlocked' };
      const locked = toolStatus.status !== 'unlocked';
      blockHost.appendChild(Card({ children: [
        h('p', { style: { margin: '0 0 8px', fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' } }, iconEl('lightbulb', 16), t('edu.exercise')),
        h('p', { style: { margin: '0 0 10px', fontSize: '12px', color: 'var(--fg-muted)' }, }, block.body),
        Button({ variant: 'brand', icon: 'calculator', label: t('tools.open'), onClick: () => Router.navigate('/tools/' + block.tool_key.split('tool.')[1]) }),
      ] }));
    } else if (block.type === 'quiz_ref') {
      const quiz = findQuiz(block.quiz || (lesson.quiz && lesson.quiz.key));
      blockHost.appendChild(Card({ children: [
        h('p', { style: { margin: '0 0 10px', fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' } }, iconEl('graduation-cap', 16), t('edu.quiz')),
        Button({ variant: 'cta', icon: 'check', label: t('edu.quiz'), block: true, onClick: () => renderQuiz(quiz) }),
      ] }));
    }
    // ناوبری بلوک‌ها
    footer.appendChild(h('div', { style: { display: 'flex', gap: '10px', background: 'rgba(10,22,40,0.9)', padding: '10px', borderRadius: '14px', border: '1px solid var(--line)' } },
      blockIdx > 0 ? Button({ variant: 'ghost', icon: 'chevron-right', label: t('common.prev'), onClick: () => { blockIdx -= 1; renderBlock(); } }) : null,
      blockIdx < blocks.length - 1
        ? Button({ variant: 'cta', icon: 'chevron-left', label: t('edu.nextBlock'), block: true, onClick: () => { blockIdx += 1; renderBlock(); window.scrollTo(0, 0); } })
        : Button({ variant: 'cta', icon: 'check-circle', label: t('edu.finishLesson'), block: true, onClick: () => finishLesson() }),
    ));
    ProgressBar({ value: (blockIdx + 1) / blocks.length, thin: true });
    body.insertBefore(ProgressBar({ value: (blockIdx + 1) / blocks.length, thin: true }), blockHost);
  }

  async function finishLesson() {
    await saveProgress(slug, 'completed', null);
    const quiz = lesson.quiz;
    if (quiz) renderQuiz(quiz, true);
    else {
      Toast(t('edu.updated'), 'success');
      unlockToolsForLesson(slug);
      Router.navigate('/edu');
    }
  }

  function renderQuiz(quiz, final = false) {
    if (!quiz) { Router.navigate('/edu'); return; }
    let qIdx = 0;
    let correct = 0;
    let selected = null; // انتخاب باید بین رندرها زنده بماند
    const answers = [];
    const quizHost = h('div', {});
    blockHost.innerHTML = '';
    footer.innerHTML = '';
    blockHost.appendChild(quizHost);
    renderQ();

    function renderQ() {
      quizHost.innerHTML = '';
      const q = quiz.questions[qIdx];
      quizHost.appendChild(Card({ children: [
        h('p', { style: { margin: '0 0 12px', fontWeight: 700, fontSize: '13px' } }, faDigits(qIdx + 1) + '. ' + q.prompt),
        ...q.options.map((opt, i) => QuizOption({
          text: opt, selected: selected === i, state: null,
          onClick: () => {
            selected = i;
            renderQ();
          },
        })),
        h('div', { style: { height: '12px' } }),
        Button({
          variant: 'cta', icon: 'check', label: qIdx < quiz.questions.length - 1 ? t('common.next') : t('edu.finishLesson'), block: true,
          onClick: () => {
            if (selected === null) { Toast(t('err.invalidInput'), 'error'); return; }
            answers.push(selected);
            if (selected === q.correct) correct += 1;
            if (qIdx < quiz.questions.length - 1) { qIdx += 1; renderQ(); }
            else finishQuiz(quiz, correct, answers);
          },
        }),
      ] }));
    }
  }

  async function finishQuiz(quiz, correct, answers) {
    const params = Store.params();
    const passed = quizPassed(correct, quiz.questions.length, params.get('quiz.pass_score_pct'));
    await Repo.put('user_quiz_attempts', {
      entity_type: 'user_quiz_attempts', quiz_id: quiz.key, score: Math.round((correct / quiz.questions.length) * 100),
      passed, answers, attempted_at: new Date().toISOString(),
    });
    Store.recomputeEdu();
    // باز شدن ابزارها اگر قبول شد (۵٫۷)
    if (passed) unlockToolsForLesson(slug);
    blockHost.innerHTML = '';
    footer.innerHTML = '';
    blockHost.appendChild(Card({ children: [
      h('div', { style: { textAlign: 'center', padding: '10px 0' } },
        iconEl(passed ? 'check-circle' : 'alert-circle', 42),
        h('p', { style: { margin: '10px 0 4px', fontWeight: 700, fontSize: '15px' } }, t('edu.quizResult', { correct: faDigits(correct), total: faDigits(quiz.questions.length) })),
        h('p', { style: { margin: 0, fontSize: '12px', color: passed ? 'var(--success)' : 'var(--warning)' } }, passed ? t('edu.quizPassed') : t('edu.quizFailed')),
      ),
      h('div', { style: { height: '14px' } }),
      Button({ variant: 'brand', icon: 'home', label: t('err404.cta'), block: true, onClick: () => Router.navigate('/edu') }),
    ] }));
  }

  renderBlock();
  return root;
}

async function saveProgress(slug, status, blockIdx) {
  const existing = (Store.state.stores.user_lesson_progress || []).find((p) => p.lesson_id === slug);
  const fields = {
    entity_type: 'user_lesson_progress', lesson_id: slug, status,
    last_block_idx: Number.isInteger(blockIdx) ? blockIdx : (existing ? existing.last_block_idx ?? 0 : 0),
    percent: status === 'completed' ? 1 : (existing ? existing.percent : 0),
    completed_at: status === 'completed' ? new Date().toISOString() : null,
  };
  if (existing) await Repo.put('user_lesson_progress', { ...fields, id: existing.id });
  else await Repo.put('user_lesson_progress', fields);
  await Store.reloadStore('user_lesson_progress');
  Store.recomputeEdu();
}

function currentLessonBlocks(slug) {
  for (const tr of [...TRAININGS, ...LIBRARY]) {
    const l = (tr.lessons || []).find((x) => x.slug === slug);
    if (l) return l.blocks || [];
  }
  return [];
}

function findQuiz(key) {
  for (const tr of [...TRAININGS, ...LIBRARY]) {
    for (const l of tr.lessons || []) {
      if (l.quiz && l.quiz.key === key) return l.quiz;
    }
    if (tr.already_know_quiz && tr.already_know_quiz.key === key) return tr.already_know_quiz;
  }
  return null;
}

/** باز شدن ابزارها پس از تکمیل درس (ثبت user_feature_unlocks — ۵٫۷ بدون پس‌گرفتن) */
async function unlockToolsForLesson(slug) {
  const features = FEATURES.filter((f) => f.unlock_rules && f.unlock_rules.some((r) => r.rule_type === 'lesson_completed' && r.ref_id === slug));
  for (const f of features) {
    if (Store.state.edu.unlockedFeatures.has(f.key)) continue;
    await Repo.put('user_feature_unlocks', { entity_type: 'user_feature_unlocks', feature_key: f.key, unlocked_by: 'lesson:' + slug, unlocked_at: new Date().toISOString() });
  }
  await Store.reloadStore('user_feature_unlocks');
  Store.recomputeEdu();
  if (features.length) Events.emit(EV.FEATURE_UNLOCKED, { features: features.map((f) => f.key) });
}

// ═══════════ «قبلاً بلدم» (آزمون ۳ سؤالی — P7-US3) ═══════════
export function openAlreadyKnow(featureKey) {
  const feature = FEATURES.find((f) => f.key === featureKey);
  if (!feature) return;
  const training = TRAININGS.find((tr) => tr.module_code === feature.module_code);
  const quiz = training && training.already_know_quiz;
  if (!quiz) { Toast(t('common.soon'), 'info'); return; }
  let qIdx = 0;
  let correct = 0;
  const host = h('div', {});
  const panel = Sheet.open({
    title: t('edu.alreadyKnow'),
    children: [h('p', { style: { margin: '0 0 10px', fontSize: '11.5px', color: 'var(--fg-muted)' } }, t('edu.alreadyKnowBody', { pct: faDigits(Store.params().get('quiz.pass_score_pct')) })), host],
  });
  renderQ();

  function renderQ() {
    host.innerHTML = '';
    const q = quiz.questions[qIdx];
    let selected = null;
    host.appendChild(h('p', { style: { margin: '0 0 10px', fontWeight: 700, fontSize: '13px' } }, faDigits(qIdx + 1) + '. ' + q.prompt));
    for (const [i, opt] of q.options.entries()) {
      host.appendChild(QuizOption({ text: opt, selected: selected === i, onClick: () => { selected = i; renderQ(); } }));
    }
    host.appendChild(h('div', { style: { height: '10px' } }));
    host.appendChild(Button({ variant: 'cta', icon: 'check', label: t('common.ok'), block: true, onClick: async () => {
      if (selected === null) { Toast(t('err.invalidInput'), 'error'); return; }
      if (selected === q.correct) correct += 1;
      if (qIdx < quiz.questions.length - 1) { qIdx += 1; renderQ(); return; }
      const passed = quizPassed(correct, quiz.questions.length, Store.params().get('quiz.pass_score_pct'));
      await Repo.put('user_quiz_attempts', { entity_type: 'user_quiz_attempts', quiz_id: quiz.key, score: Math.round((correct / quiz.questions.length) * 100), passed, answers: [], attempted_at: new Date().toISOString() });
      if (passed) {
        await Repo.put('user_feature_unlocks', { entity_type: 'user_feature_unlocks', feature_key: featureKey, unlocked_by: 'quiz:' + quiz.key, unlocked_at: new Date().toISOString() });
        await Store.reloadStore('user_feature_unlocks');
        Store.recomputeEdu();
        Toast(t('edu.quizPassed'), 'success');
      } else {
        Toast(t('edu.quizFailed'), 'warning');
      }
      Sheet.close(panel);
      refreshAll();
    } }));
  }
}


// ═══════════ کتابخانه (فاز ۱۳ — P13-US1) ═══════════
export async function renderLibrary() {
  const root = h('div', {});
  root.appendChild(pageHead(t('lib.title'), t('edu.librarySearch')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  let search = '';
  let tag = 'all';
  const searchInput = h('input', { class: 'input', placeholder: t('edu.librarySearch'), type: 'search' });
  searchInput.addEventListener('input', () => { search = searchInput.value.trim(); renderList(); });
  const tags = [
    { key: 'all', labelKey: 'lib.tag.all' },
    { key: 'topic:debt', label: 'بدهی' }, { key: 'topic:insurance', label: 'بیمه' }, { key: 'topic:loan', label: 'وام' },
    { key: 'topic:kids', label: 'کودکان' }, { key: 'topic:goals', label: 'هدف‌گذاری' }, { key: 'topic:habits', label: 'عادت‌ها' },
  ];
  const chips = Segmented({ options: tags.slice(0, 1), value: 'all', onChange: () => {} });
  const chipsRow = h('div', { class: 'chips no-scrollbar', style: { margin: '10px 0' } });
  for (const tg of tags) {
    chipsRow.appendChild(h('button', { class: `chip${tag === tg.key ? ' active' : ''}`, onclick: (e) => {
      tag = tg.key;
      for (const c of chipsRow.children) c.classList.remove('active');
      e.currentTarget.classList.add('active');
      renderList();
    } }, tg.labelKey ? t(tg.labelKey) : tg.label));
  }
  body.appendChild(searchInput);
  body.appendChild(chipsRow);
  const listHost = h('div', {});
  body.appendChild(listHost);

  function renderList() {
    listHost.innerHTML = '';
    const items = LIBRARY.filter((lib) => {
      if (tag !== 'all' && !(lib.tags || []).includes(tag)) return false;
      if (search && !(lib.title + ' ' + (lib.summary || '')).includes(search)) return false;
      return true;
    });
    if (items.length === 0) {
      listHost.appendChild(EmptyState({ icon: 'search', title: t('lib.empty'), body: '' }));
      return;
    }
    const rows = items.map((lib) => ListRow({
      icon: 'book-open',
      tone: lib.status === 'published' ? 'info' : 'brand',
      title: lib.title,
      sub: lib.status === 'published' ? (lib.summary || '') : t('edu.comingSoon'),
      end: lib.status === 'published' ? null : Badge({ tone: 'warning', label: t('edu.comingSoon') }),
      onClick: () => {
        if (lib.status !== 'published') { Toast(t('edu.comingSoon'), 'info'); return; }
        Router.navigate('/edu/lesson/' + (lib.lessons ? lib.lessons[0].slug : lib.slug));
      },
    }));
    listHost.appendChild(ListCard({ rows }));
  }
  renderList();
  return root;
}
