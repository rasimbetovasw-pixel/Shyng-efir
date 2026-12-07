import { lessons } from './lesson-content.mjs';

export function createLessonView({ lessonId, learner, topics, icon, primary }) {
  const catalog = lessons.map((lesson) => ({ ...lesson, topic: topics.find((topic) => topic.id === lesson.id) }));
  const lesson = catalog.find((item) => item.id === lessonId);
  const learnerQuery = learner ? '&learn=1' : '';
  const catalogUrl = './?lessons=1' + learnerQuery;
  const lessonUrl = (id) => './?lesson=' + id + learnerQuery;
  let search = '';
  let subject = '';
  let showTheory = false;

  function readProgress(id) {
    try {
      const saved = JSON.parse(localStorage.getItem('shyng-lesson-' + id));
      if (saved && Array.isArray(saved.answers) && Number.isInteger(saved.step)) return saved;
    } catch {
      // Lessons also work with browser storage disabled.
    }
    return { answers: [], step: 0, started: false, best: null };
  }

  let progress = lesson ? readProgress(lesson.id) : null;

  function saveProgress() {
    try { localStorage.setItem('shyng-lesson-' + lesson.id, JSON.stringify(progress)); } catch {}
  }

  function catalogCards() {
    const term = search.trim().toLocaleLowerCase('kk');
    const results = catalog.filter(({ topic, grades }) =>
      (!subject || topic.subject === subject) &&
      [topic.name, topic.subject, topic.description, grades].some((text) => text.toLocaleLowerCase('kk').includes(term))
    );
    return results.length ? results.map((item) => {
      const { topic, grades, minutes, quiz } = item;
      const saved = readProgress(item.id);
      const status = saved.started && saved.step < quiz.length ? 'Жалғастыру' :
        saved.best !== null ? `Үздік нәтиже ${saved.best}/${quiz.length}` : 'Сабақты ашу';
      return `<a href="${lessonUrl(item.id)}" class="lesson-card ${topic.color}">
        <div class="topic-top"><span class="topic-icon">${icon(topic.icon, 23)}</span><span class="topic-arrow">${icon('upRight', 18)}</span></div>
        <div><div class="subject">${topic.subject} · ${grades}</div><h2>${topic.name}</h2><p>${topic.description}</p></div>
        <div class="lesson-card-footer"><span>${icon('timer', 15)} ${minutes} мин</span><strong>${status}</strong></div>
      </a>`;
    }).join('') : '<p class="panel lesson-empty" role="status">Сабақ табылмады. Іздеу сөзін немесе пәнді өзгертіп көр.</p>';
  }

  function catalogView() {
    return `<section class="lesson-catalog" aria-labelledby="lesson-catalog-title">
      <header class="lesson-banner">
        <div><h1 id="lesson-catalog-title">Сынақ сабақтары</h1><p>Тақырыпты қысқа мысал арқылы түсініп, шағын тестпен өзіңді тексер.</p></div>
        <span class="lesson-banner-icon">${icon('book', 44)}</span>
      </header>
      <div class="lesson-tools">
        <label>${icon('search', 18)}<input id="lesson-search" type="search" placeholder="Тақырыпты іздеу" aria-label="Тақырыпты іздеу"></label>
        <select id="lesson-subject" aria-label="Пәнді сүзу"><option value="">Барлық пән</option>${catalog.map(({ topic }) => `<option>${topic.subject}</option>`).join('')}</select>
      </div>
      <div id="lesson-results" class="lesson-grid">${catalogCards()}</div>
    </section>`;
  }

  function lessonOverview() {
    const { topic, grades, minutes, goal, notes, example, quiz } = lesson;
    return `<header class="lesson-banner ${topic.color}"><div><div class="eyebrow">${topic.subject} · ${grades}</div><h1 class="lesson-focus" tabindex="-1">${topic.name}</h1><p>${goal}</p></div><span class="lesson-banner-icon">${icon(topic.icon, 44)}</span></header>
      <div class="lesson-overview">
        <section class="panel lesson-notes"><h2>Қысқаша түсіндірме</h2><ul>${notes.map((note) => `<li>${note}</li>`).join('')}</ul><div class="lesson-example"><h3>${icon('zap', 17)} Мысал</h3><p>${example}</p></div></section>
        <aside class="panel lesson-summary"><div class="state-icon">${icon('target', 23)}</div><h2>Өзіңді тексер</h2><p>${quiz.length} сұрақ · шамамен ${minutes} минуттық сабақ</p>
          ${progress.best !== null ? `<p>Үздік нәтиже — ${progress.best}/${quiz.length}.</p>` : ''}
          ${progress.started ? primary('lesson-continue', progress.step < quiz.length ? 'Тестті жалғастыру' : 'Нәтижені көру') : primary('lesson-start', 'Тестті бастау')}
          ${learner ? '' : `<button type="button" class="secondary-button" data-action="lesson-battle" data-value="${lesson.id}">${icon('swords', 17)} Сыныпқа битва ашу</button>`}
        </aside>
      </div>`;
  }

  function quizView() {
    const { step, answers } = progress;
    const { quiz, topic } = lesson;
    const item = quiz[step];
    const answered = answers.length > step;
    const correct = answers[step] === item.answer;
    return `<div class="practice">
      <div class="game-top"><div><div class="eyebrow">${topic.subject}</div><h1>${topic.name}</h1></div><span class="badge">${step + 1} / ${quiz.length} сұрақ</span></div>
      <section class="panel game-panel">
        <div class="progress-steps" aria-hidden="true">${quiz.map((_, index) => `<span class="${index <= step ? 'filled' : ''}"></span>`).join('')}</div>
        <h2 class="lesson-focus" tabindex="-1">${item.question}</h2>
        <div class="options practice-options">${item.options.map((option, index) => {
          const status = !answered ? '' : index === item.answer ? ' correct' : index === answers[step] ? ' incorrect' : '';
          return `<button type="button" class="option${status}" data-action="lesson-answer" data-value="${index}" ${answered ? 'disabled' : ''}><span class="option-letter">${'ABCD'[index]}</span><span>${option}</span>${status ? icon(index === item.answer ? 'check' : 'x', 19) : ''}</button>`;
        }).join('')}</div>
        ${answered ? `<div class="practice-feedback ${correct ? 'correct' : 'incorrect'}" role="status"><strong>${correct ? 'Дұрыс жауап!' : 'Дұрыс жауап — ' + item.options[item.answer]}</strong><p>${item.why}</p></div>` : ''}
        <div class="practice-actions"><button type="button" class="secondary-button" data-action="lesson-theory">${icon('book', 17)} Түсіндірме</button>${answered ? primary('lesson-next', step + 1 === quiz.length ? 'Нәтижені көру' : 'Келесі сұрақ') : ''}</div>
      </section>
    </div>`;
  }

  function score() {
    return lesson.quiz.reduce((count, item, index) => count + Number(item.answer === progress.answers[index]), 0);
  }

  function resultView() {
    const hits = score();
    const total = lesson.quiz.length;
    return `<div class="practice">
      <section class="panel state-card result-card lesson-result"><span class="state-icon">${icon('crown', 27)}</span><div class="eyebrow">${lesson.topic.name}</div><h1 class="lesson-focus" tabindex="-1">Сынақ сабағы аяқталды!</h1><div class="score"><strong>${hits}</strong> / ${total} дұрыс жауап</div><p>Үздік нәтиже — ${progress.best}/${total}.</p>
        <div class="lesson-result-actions">${primary('lesson-retry', 'Қайта өту')}<button type="button" class="secondary-button" data-action="lesson-theory">Түсіндірме</button><a class="secondary-button" href="${catalogUrl}">Басқа сабақ таңдау</a></div>
      </section>
      <section class="panel report-detail lesson-review"><h2>Жауаптарды талдау</h2>
        ${lesson.quiz.map((item, index) => {
          const selected = progress.answers[index];
          const correct = selected === item.answer;
          return `<details ${correct ? '' : 'class="incorrect" open'}><summary>${icon(correct ? 'check' : 'x', 17)} ${item.question}</summary>
            <p>Сенің жауабың — ${item.options[selected]}.</p>${correct ? '' : `<p>Дұрыс жауап — ${item.options[item.answer]}.</p>`}<p>${item.why}</p></details>`;
        }).join('')}
      </section>
    </div>`;
  }

  return {
    render() {
      if (!lesson) return catalogView();
      const content = !progress.started || showTheory ? lessonOverview() : progress.step < lesson.quiz.length ? quizView() : resultView();
      return `<a class="back-button" href="${catalogUrl}">${icon('back', 17)} Сынақ сабақтары</a>${content}`;
    },
    filter(input, root) {
      if (input.id === 'lesson-search') search = input.value;
      else if (input.id === 'lesson-subject') subject = input.value;
      else return;
      root.querySelector('#lesson-results').innerHTML = catalogCards();
    },
    restoreFilters(root) {
      const input = root.querySelector('#lesson-search');
      if (input) {
        input.value = search;
        root.querySelector('#lesson-subject').value = subject;
      }
    },
    advance(action, value) {
      if (!lesson) return null;
      if (action === 'lesson-theory' || action === 'lesson-continue') {
        showTheory = action === 'lesson-theory';
        return { focus: '.lesson-focus' };
      }
      if (action === 'lesson-start' || action === 'lesson-retry') {
        showTheory = false;
        progress = { answers: [], step: 0, started: true, best: progress.best };
      } else {
        const item = progress.started && lesson.quiz[progress.step];
        if (!item) return null;
        const answered = progress.answers.length > progress.step;
        if (action === 'lesson-answer' && !answered && Object.hasOwn(item.options, value)) {
          const answer = Number(value);
          progress.answers.push(answer);
          saveProgress();
          return { correct: answer === item.answer, focus: '[data-action="lesson-next"]' };
        }
        if (action !== 'lesson-next' || !answered) return null;
        progress.step++;
        if (progress.step === lesson.quiz.length) progress.best = Math.max(progress.best ?? 0, score());
      }
      saveProgress();
      return { focus: '.lesson-focus' };
    }
  };
}
