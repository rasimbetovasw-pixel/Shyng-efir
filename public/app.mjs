import { topics, modes } from '../topics.mjs';
import { createLessonView } from './lessons.mjs';

const demo = document.documentElement.dataset.runtime === 'static';
const demoRequest = demo ? (await import('./demo.mjs')).createDemoTransport(topics, modes) : null;

const icons = {
  mountain: '<path d="m2 19 6-10 4 6 4-11 6 15H2Z"/><path d="m13.8 10 2.2 2 2.3-2"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  swords: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6m-3 3 4 4m-1 1 2-2M14 6l3-3h4v4l-3 3M10 14l-3 3m-2-4 6 6m-3-3-4 4m1 1-2-2"/>',
  chart: '<path d="M3 3v18h18M8 16v-4m5 4V8m5 8V5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/><circle cx="9" cy="7" r="4"/>',
  school: '<path d="m2 10 10-6 10 6-10 6-10-6Zm4 3v5c3 3 9 3 12 0v-5m4-3v6"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  upRight: '<path d="M6 18 18 6M8 6h10v10"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M10 2h4m3 4 2-2m-7 5v4l2 1"/>',
  percent: '<path d="m19 5-14 14"/><circle cx="7" cy="7" r="2.4"/><circle cx="17" cy="17" r="2.4"/>',
  landmark: '<path d="M3 10h18L12 4 3 10Zm1 10h16M6 10v7m6-7v7m6-7v7M2 20h20"/>',
  languages: '<path d="m13 21 4-9 4 9m-6.8-2.5h5.6M3 6h11M8 3v3M5 9c1 3 3 5 6 7M12 6c-.7 5-3.3 8.5-8 11"/>',
  zap: '<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  volume: '<path d="M11 5 6 9H3v6h3l5 4V5Zm4 4a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
  mute: '<path d="M11 5 6 9H3v6h3l5 4V5Zm5 4 6 6m0-6-6 6"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  back: '<path d="M20 12H4m6 6-6-6 6-6"/>',
  crown: '<path d="m3 7 4 4 5-6 5 6 4-4-2 12H5L3 7Z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 12h.01"/>',
  book: '<path d="M12 7v14M12 7C9 4 6 4 3 5v14c3-1 6-1 9 2 3-3 6-3 9-2V5c-3-1-6-1-9 2Z"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
  type: '<path d="M4 7V4h16v3m-8-3v16m-4 0h8"/>',
  drop: '<path d="M12 2C8 8 5 10.5 5 15a7 7 0 0 0 14 0c0-4.5-3-7-7-13Z"/><path d="M8 15a4 4 0 0 0 4 4"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Zm6-3v15m6-12v15"/>'
};
const icon = (name, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const app = document.querySelector('#app');
const modal = document.querySelector('#modal');
const query = new URLSearchParams(location.search);
const studentPage = query.has('join');
const lessonRequested = !studentPage && (query.has('lessons') || query.has('lesson'));
const learnerPage = lessonRequested && query.has('learn');
const storageKey = studentPage ? 'shyng-player' : 'shyng-host';

function readSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (!studentPage || saved?.code === query.get('join') || !query.get('join')) return saved;
  } catch { return null; }
  return null;
}

let auth = readSession();
let session = null;
let pane = lessonRequested ? 'lessons' : 'home';
let chosenTopic = 'percent';
let chosenMode = 'raid';
let audio = localStorage.getItem('shyng-audio') !== 'off';
let audioContext;
let toastTimer;
let pending = false;
let mutation = 0;
let pollInFlight = false;
let lastRender = '';
let word = [];
let wordId = -1;
let mobileNav = false;

const escapeText = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const topicById = (id) => topics.find((topic) => topic.id === id);
const logo = () => `<span class="logo-symbol">${icon('mountain', 23)}</span><span class="wordmark">ШЫҢ<span>-</span>ЭФИР<small>МЕКТЕП АРЕНАСЫ</small></span>`;
const navItems = [
  { id: 'home', text: 'Битва алаңы', icon: 'grid' },
  { id: 'lessons', text: 'Сынақ сабақтары', icon: 'book' },
  { id: 'battle', text: 'Менің битвам', icon: 'swords' },
  { id: 'report', text: 'Ертеңгі старт', icon: 'chart' }
];
const navTitle = () => navItems.find((item) => item.id === pane).text;
const soundButton = () => `<button type="button" class="icon-button sound-button" data-action="sound" aria-label="${audio ? 'Дыбысты өшіру' : 'Дыбысты қосу'}" title="${audio ? 'Дыбысты өшіру' : 'Дыбысты қосу'}">${icon(audio ? 'volume' : 'mute', 19)}</button>`;
const primary = (action, label, glyph = 'arrow', attrs = '') => `<button type="button" class="primary-button" data-action="${action}" ${attrs}>${label}${icon(glyph, 18)}</button>`;
const lessonView = lessonRequested ? createLessonView({ lessonId: query.get('lesson'), learner: learnerPage, topics, icon, primary }) : null;

function navItem(item) {
  const current = item.id === pane;
  const attrs = `class="nav-item ${current ? 'current' : ''}" ${current ? 'aria-current="page"' : ''}`;
  const content = `${icon(item.icon, 19)}<span>${item.text}</span>${current ? '<i></i>' : ''}`;
  if (item.id === 'lessons') return `<a href="./?lessons=1" ${attrs}>${content}</a>`;
  return `<button type="button" ${attrs} data-action="navigate" data-value="${item.id}">${content}</button>`;
}

function teacherShell(content) {
  return `<div class="shell">
    <aside class="sidebar ${mobileNav ? 'open' : ''}">
      <a href="./" class="brand" aria-label="Шың-Эфир">${logo()}</a>
      <div class="sidebar-content">
        <div class="nav-label">БАСҚАРУ</div>
        <nav aria-label="Басқару">${navItems.map(navItem).join('')}</nav>
      </div>
      <div class="sidebar-bottom"><div class="system-status"><i></i><span>${session?.state === 'live' ? 'Раунд жүріп жатыр' : 'Арена дайын'}</span></div><div class="profile"><span class="profile-icon">${icon('school', 20)}</span><span><strong>Мұғалім</strong><small>Жүргізуші</small></span></div></div>
    </aside>
    ${mobileNav ? '<button type="button" class="nav-scrim" data-action="menu" aria-label="Мәзірді жабу"></button>' : ''}
    <div class="workspace">
      <header class="topbar"><div class="breadcrumb"><button type="button" class="icon-button mobile-menu" data-action="menu" aria-label="Мәзір">${icon('menu')}</button><span>Мұғалім панелі</span>${icon('chevron', 14)}<strong>${navTitle()}</strong></div><div class="top-actions">${soundButton()}<a class="secondary-button student-switch" href="./?join=">${icon('users', 17)}<span>Оқушы экраны</span>${icon('upRight', 15)}</a></div></header>
      <main id="main" class="main-content">${content}</main>
    </div>
  </div>`;
}

function dashboard() {
  return `<section class="hero" aria-labelledby="hero-title">
    <div class="hero-art"></div>
    <div class="hero-content">
      <div class="hero-label">${icon('timer', 15)} 60 СЕКУНДТЫҚ РАУНД</div>
      <h1 id="hero-title">БИТВАНЫ <em>БАСТА.</em></h1>
      <p>Тақырыпты таңда. Сыныпты қос. Білімді жарысқа айналдыр.</p>
      <div class="hero-actions">${primary('create', `${icon('zap', 18)} Битва ашу`)}<a class="secondary-button" href="./?lessons=1">${icon('book', 18)} Сынақ сабақтары</a></div>
    </div>
  </section>
  <section class="topics-section" aria-labelledby="topics-heading">
    <div class="section-heading"><div><h2 id="topics-heading">Тақырыпты таңда</h2><p>Сабаққа дайын 60 секундтық раундтар.</p></div><span class="section-count">${topics.length} ТАҚЫРЫП</span></div>
    <div class="topic-grid">${topics.map((item) => `<button type="button" class="topic-card ${item.color} ${item.id === chosenTopic ? 'selected' : ''}" data-action="topic" data-value="${item.id}" aria-pressed="${item.id === chosenTopic}">
      <div class="topic-top"><span class="topic-icon">${icon(item.icon, 23)}</span><span class="topic-arrow">${icon('upRight', 17)}</span></div>
      <span class="subject">${item.subject}</span><strong>${item.name}</strong><span class="topic-meta">${icon('timer', 14)} 60 сек <span></span> ${item.questions.length} сұрақ</span>
    </button>`).join('')}</div>
  </section>
  <div class="dashboard-bottom">
    <section aria-labelledby="mode-heading"><div class="section-heading"><div><h2 id="mode-heading">Ойын режимі</h2><p>Сыныбыңа сай форматты таңда.</p></div></div>
    <div class="mode-grid">${Object.entries(modes).map(([id, mode]) => `<button type="button" class="mode-card ${id} ${id === chosenMode ? 'selected' : ''}" data-action="mode" data-value="${id}" aria-pressed="${id === chosenMode}"><span class="mode-icon">${icon(mode.icon, 21)}</span><span><strong>${mode.name}</strong><small>${id === 'raid' ? 'Жеке жарыс' : 'Ортақ босс'}</small></span><i>${id === chosenMode ? icon('check', 11) : ''}</i></button>`).join('')}</div></section>
    <section aria-labelledby="report-heading"><div class="section-heading"><div><h2 id="report-heading">Ертеңгі старт</h2><p>Келесі сабақты қай жерден бастау керек?</p></div></div>
    <button type="button" class="report-card" data-action="navigate" data-value="report"><span class="report-icon">${icon('chart', 21)}</span><span><strong>Сабақ есебі</strong><small>${lastReport ? 'Соңғы раундтың нәтижесі' : 'Үлгі есепті қарап көр'}</small></span>${icon('arrow', 18)}</button></section>
  </div>`;
}

const backButton = (action = 'navigate', value = 'home') => `<button type="button" class="back-button" data-action="${action}" data-value="${value}">${icon('back', 17)} Битва алаңы</button>`;
const timerTag = (seconds) => `<span class="timer-tag ${seconds < 11 ? 'urgent' : ''}" data-clock>${icon('timer', 18)} <span>${seconds}</span> сек</span>`;
const boss = (health) => `<div class="boss"><div><span>${icon('swords', 18)} Босс ${health === 0 ? 'жеңілді' : ''}</span><strong>${health}%</strong></div><div class="meter"><span style="width:${health}%"></span></div></div>`;

function battle() {
  if (!session) return `<div class="page-heading">${backButton()}<h1>Менің битвам</h1></div><div class="state-card"><span class="state-icon">${icon('swords', 26)}</span><h2>Битва ашуға дайынсың ба?</h2><p>Сыныпқа қосылу кодын алу үшін тақырып пен режимді таңда.</p>${primary('create', 'Битва ашу')}</div>`;
  if (session.state === 'ended') return report(session);
  const topic = topicById(session.topic);
  return `<div class="page-heading">${backButton()}<div class="page-title"><div><div class="eyebrow">${modes[session.mode].name.toUpperCase()} РЕЖИМІ</div><h1>${topic.name}</h1></div>${session.state === 'live' ? timerTag(session.remaining) : '<span class="badge"><i></i> Қосылу ашық</span>'}</div></div>
  ${session.mode === 'storm' && session.state === 'live' ? boss(session.boss) : ''}
  <div class="live-grid">
    <section class="panel"><h2>${session.state === 'lobby' ? 'Сыныпты қос' : 'Сұрақтар'}</h2>
    ${session.state === 'lobby' ? `<p>${demo ? 'Демо битва осы браузердің екі қойындысында ойналады. Оқушы экранын ашып, есім енгіз де, осы қойындыға оралып раундты баста.' : 'Оқушыларға сілтемені немесе кодты жібер.'}</p><div class="join-code">${session.code}</div><div class="lobby-actions">${demo ? '' : `<button class="secondary-button" data-action="copy">${icon('copy', 17)} Сілтемені көшіру</button>`}<a class="secondary-button" href="./?join=${session.code}" target="_blank" rel="noopener">Оқушы ретінде ашу ${icon('upRight', 16)}</a></div>` : `<div class="question-stats">${session.questions.map((q, i) => `<div><span>${i + 1}. ${q.text}</span><strong>${q.correct} / ${q.tried}</strong></div>`).join('')}</div>`}
    </section>
    <section class="panel"><h2>Қатысушылар <span class="counter">${session.count}</span></h2>
      <div class="participant-list">${session.players.length ? session.players.map((player) => `<div class="participant"><span class="avatar">${escapeText(player.name.slice(0, 1).toUpperCase())}</span><strong>${escapeText(player.name)}</strong><span class="player-progress">${player.answers.map((correct) => `<i class="${correct ? 'good' : 'miss'}" title="${correct ? 'Дұрыс жауап' : 'Қате жауап'}"></i>`).join('')}</span></div>`).join('') : '<p>Оқушылардың қосылуын күтіп тұрмыз.</p>'}</div>
      ${session.state === 'lobby' ? primary('start', 'Раундты бастау', 'zap', session.count ? '' : 'disabled') : '<button type="button" class="secondary-button" data-action="stop">Раундты аяқтау</button>'}
    </section>
  </div>`;
}

const sample = { topic: 'percent', count: 10, total: 4, questions: [
  { text: topics[0].questions[0].text, tried: 10, correct: 9 },
  { text: topics[0].questions[1].text, tried: 10, correct: 5 },
  { text: topics[0].questions[2].text, tried: 10, correct: 6 },
  { text: topics[0].questions[3].text, tried: 10, correct: 8 }
], players: [] };

function report(data) {
  const demo = !data;
  const { topic, count, total, questions, players } = data || sample;
  const answered = questions.reduce((sum, q) => sum + q.tried, 0);
  const correct = questions.reduce((sum, q) => sum + q.correct, 0);
  const percent = answered ? Math.round(correct / answered * 100) : 0;
  const needsPractice = questions.filter((q) => q.tried < count || q.correct < q.tried).sort((a, b) => a.correct - b.correct).slice(0, 3);
  return `<div class="page-heading">${backButton()}<div class="page-title"><div><div class="eyebrow">${topicById(topic).name}</div><h1>Ертеңгі старт</h1></div>${demo ? '<span class="badge">Үлгі есеп</span>' : ''}</div></div>
  <div class="metrics">
    <div class="panel"><span>Дұрыс жауаптар үлесі</span><strong>${percent}%</strong></div><div class="panel"><span>Қатысқан оқушы</span><strong>${count}</strong></div><div class="panel"><span>Берілген жауаптар</span><strong>${answered}<small> / ${count * total}</small></strong></div>
  </div>
  <div class="panel report-detail"><h2>Келесі сабақты осы жерден баста</h2>${needsPractice.length ? `<div class="question-stats">${needsPractice.map((q) => `<div><span>${q.text}</span><strong>${q.correct} / ${count}</strong></div>`).join('')}</div>` : '<p>Сынып барлық тапсырманы дұрыс орындады.</p>'}</div>
  ${players.length ? `<div class="panel report-detail"><h2>Оқушы нәтижелері</h2><div class="question-stats">${players.map((player) => `<div><span>${escapeText(player.name)}</span><strong>${player.answers.filter(Boolean).length} / ${total}</strong></div>`).join('')}</div></div>` : ''}
  <div class="report-actions">${primary('create', 'Жаңа битва ашу', 'plus')}<a class="secondary-button" href="./?lesson=${topic}">${icon('book', 17)} Тақырыпты қайталау</a></div>`;
}

function studentShell(content) {
  return `<div class="student-shell ${learnerPage ? 'learner-shell' : ''}"><header class="student-top"><a href="${learnerPage ? './?join=' : './'}" class="brand" aria-label="Шың-Эфир">${logo()}</a>${soundButton()}</header><main class="student-main">${content}</main></div>`;
}

function student() {
  if (!session) return `<section class="panel join-panel">
    <span class="state-icon">${icon('users', 27)}</span><h1>Битваға қосыл</h1><p>${demo ? 'Осы браузерде ашылған демо битваның алты таңбалы кодын енгіз.' : 'Мұғалім берген алты таңбалы кодты енгіз.'}</p>
    <form id="join-form"><label>Битва коды<input name="code" type="text" inputmode="numeric" autocomplete="off" pattern="[0-9]{6}" maxlength="6" value="${escapeText(query.get('join'))}" placeholder="000000" required></label>
    <label>Есімің<input name="name" type="text" autocomplete="given-name" maxlength="24" placeholder="Есіміңді жаз" required></label>
    <button type="submit" class="primary-button" ${pending ? 'disabled' : ''}>Қосылу ${icon('arrow', 18)}</button></form>
    <div class="join-alternatives"><a class="back-button" href="./?lessons=1&learn=1">${icon('book', 17)} Сынақ сабақтары</a>${backButton('leave')}</div>
  </section>`;
  const topic = topicById(session.topic);
  if (session.state === 'lobby') return `<section class="panel state-card"><span class="state-icon">${icon('timer', 28)}</span><div class="eyebrow">${topic.name}</div><h1>Аренаға қош келдің, ${escapeText(session.player.name)}!</h1><p>Мұғалім раундты бастағанда тапсырмалар осында шығады.</p><span class="badge"><i></i> ${session.count} оқушы қосылды</span></section>`;
  const score = session.player.answers.filter(Boolean).length;
  const level = 1 + Math.floor(score / 2);
  if (!session.question) return `<section class="panel state-card result-card"><span class="state-icon">${icon('crown', 29)}</span><div class="eyebrow">${topic.name}</div><h1>${session.state === 'ended' ? 'Раунд аяқталды!' : 'Жауаптарың қабылданды!'}</h1><p>${session.state === 'ended' ? 'Сенің раундтағы нәтижең.' : 'Қалған оқушылар раундты аяқтап жатыр.'}</p><div class="score"><strong>${score}</strong> / ${session.total} дұрыс жауап</div><span class="badge">${level}-деңгей</span>${session.state === 'live' ? timerTag(session.remaining) : '<button data-action="leave-student" class="secondary-button">Басқа битваға қосылу</button>'}</section>`;
  const question = session.question;
  const playerIndex = session.player.index;
  if (wordId !== playerIndex) { word = []; wordId = playerIndex; }
  return `<div class="game-top"><div><div class="eyebrow">${modes[session.mode].name.toUpperCase()} · ${level}-ДЕҢГЕЙ</div><h1>${topic.name}</h1></div>${timerTag(session.remaining)}</div>
  ${session.mode === 'storm' ? boss(session.boss) : ''}
  <section class="panel game-panel">
  <div class="progress-steps">${Array.from({ length: session.total }, (_, index) => `<span class="${index <= playerIndex ? 'filled' : ''}"></span>`).join('')}</div>
  <div class="game-counter"><span class="eyebrow">${playerIndex + 1} / ${session.total} СҰРАҚ</span>${question.type === 'word' ? `<span class="badge word-clock" data-word-clock>${question.wordRemaining} сек</span>` : ''}</div>
  <h2>${question.text}</h2>
  ${question.type === 'word' ? `<div class="word-slots" aria-label="Жиналған сөз">${question.letters.map((_, i) => `<span>${word[i] === undefined ? '' : question.letters[word[i]]}</span>`).join('')}</div><div class="letter-tiles">${question.letters.map((letter, i) => `<button type="button" data-action="letter" data-value="${i}" ${word.includes(i) ? 'disabled' : ''}>${letter}</button>`).join('')}</div><div class="word-actions"><button type="button" class="secondary-button" data-action="reset-word">Тазарту</button>${primary('send-word', 'Жіберу', 'check', word.length === question.letters.length ? '' : 'disabled')}</div>` :
  `<div class="options ${question.type === 'image' ? 'picture-options' : ''}">${question.options.map((option, i) => `<button type="button" class="option" data-action="answer" data-value="${i}"><span class="option-letter">${'ABCD'[i]}</span><span>${option}${question.bars ? `<span class="diagram"><i style="width:${question.bars[i]}%"></i></span>` : ''}</span></button>`).join('')}</div>`}
  </section>`;
}

let lastReport;
try { lastReport = JSON.parse(sessionStorage.getItem('shyng-report')); } catch { lastReport = null; }

function updateClocks() {
  const clock = app.querySelector('[data-clock]');
  if (clock && session) {
    clock.querySelector('span').textContent = session.remaining;
    clock.classList.toggle('urgent', session.remaining < 11);
  }
  const wordClock = app.querySelector('[data-word-clock]');
  if (wordClock && session) wordClock.textContent = `${session.wordRemaining} сек`;
}

function render(force = false) {
  const view = session ? { ...session, remaining: 0, wordRemaining: 0 } : null;
  const signature = JSON.stringify([pane, chosenTopic, chosenMode, audio, view, word, mobileNav]);
  if (!force && signature === lastRender) { updateClocks(); return; }
  lastRender = signature;
  const content = studentPage ? student() : pane === 'lessons' ? lessonView.render() : pane === 'home' ? dashboard() : pane === 'battle' ? battle() : report(lastReport);
  app.innerHTML = studentPage || learnerPage ? studentShell(content) : teacherShell(content);
  if (pane === 'lessons') lessonView.restoreFilters(app);
}

function setSession(next) {
  session = next;
  if (!studentPage && next.state === 'ended') {
    lastReport = next;
    sessionStorage.setItem('shyng-report', JSON.stringify(next));
  }
}

function saveAuth(result) {
  auth = { key: result.key, code: result.session.code };
  sessionStorage.setItem(storageKey, JSON.stringify(auth));
  setSession(result.session);
}

async function request(path, { method = 'GET', data, key } = {}) {
  if (demoRequest) {
    const result = await demoRequest(path, { method, data, key });
    if (result.status < 400) return result.data;
    throw Object.assign(new Error(result.data.error), { status: result.status });
  }
  const response = await fetch('./api/sessions' + path, {
    method,
    headers: { ...(data ? { 'Content-Type': 'application/json' } : {}), ...(key ? { Authorization: key } : {}) },
    body: data ? JSON.stringify(data) : undefined
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error);
    error.status = response.status;
    throw error;
  }
  return result;
}

function notify(message, kind = '') {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.className = kind + ' visible';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.className = ''; }, 2400);
}

function prepareAudio() {
  if (!audio) return;
  try {
    audioContext ||= new AudioContext();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  } catch {}
}

function playSound(correct) {
  if (!audio || !audioContext || audioContext.state !== 'running') return;
  const start = audioContext.currentTime;
  const tones = correct ? [520, 660, 790] : [280, 200];
  tones.forEach((pitch, i) => {
    const note = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const time = start + i * 0.07;
    note.type = 'triangle';
    note.frequency.value = pitch;
    gain.gain.setValueAtTime(0.09, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    note.connect(gain).connect(audioContext.destination);
    note.start(time);
    note.stop(time + 0.15);
  });
}

function createDialog() {
  const topic = topicById(chosenTopic);
  modal.innerHTML = `<form id="create-form"><div class="dialog-heading"><span class="state-icon">${icon('zap', 24)}</span><button type="button" class="icon-button" data-action="close" aria-label="Жабу">${icon('x', 20)}</button></div>
    <h2>Битва ашу</h2><p>Тақырып пен режимді таңдасаң, қосылу коды дайын болады.</p>
    <label>Тақырып<select name="topic">${topics.map((item) => `<option value="${item.id}" ${item === topic ? 'selected' : ''}>${item.name}</option>`).join('')}</select></label>
    <label>Ойын режимі<select name="mode">${Object.entries(modes).map(([id, mode]) => `<option value="${id}" ${id === chosenMode ? 'selected' : ''}>${mode.name}</option>`).join('')}</select></label>
    <button type="submit" class="primary-button">Битва ашу ${icon('arrow', 18)}</button>
  </form>`;
  modal.showModal();
}

async function submitAnswer(answer) {
  if (!auth || !session?.question || pending) return;
  const index = session.player.index;
  pending = true;
  mutation++;
  try {
    const next = await request(`/${auth.code}/answer`, { method: 'POST', data: { index, answer }, key: auth.key });
    setSession(next);
    if (next.player.index > index) {
      const correct = next.player.answers[index];
      playSound(correct);
      notify(correct ? 'Дұрыс жауап!' : answer === null ? 'Уақыт бітті!' : 'Жауап қате', correct ? 'positive' : 'negative');
    }
    render();
  } catch (error) { notify(error.message, 'negative'); } finally { pending = false; }
}

async function poll() {
  if (!auth || pollInFlight || pending || pane === 'lessons') return;
  pollInFlight = true;
  const current = auth;
  const observedMutation = mutation;
  try {
    const next = await request('/' + current.code, { key: current.key });
    if (auth !== current || pending || mutation !== observedMutation) return;
    setSession(next);
    render();
    if (next.question?.type === 'word' && next.wordRemaining === 0) await submitAnswer(null);
  } catch (error) {
    if (auth === current && [403, 404].includes(error.status)) {
      auth = null;
      session = null;
      sessionStorage.removeItem(storageKey);
      render();
      notify(error.message, 'negative');
    }
  } finally { pollInFlight = false; }
}

document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const { action, value } = button.dataset;
  if (action === 'navigate') {
    if (pane === 'lessons') history.replaceState(null, '', './');
    pane = value;
    mobileNav = false;
    render();
    window.scrollTo(0, 0);
  }
  if (action === 'menu') { mobileNav = !mobileNav; render(); }
  if (action === 'topic') { chosenTopic = value; render(); app.querySelector(`[data-action="topic"][data-value="${value}"]`)?.focus({ preventScroll: true }); }
  if (action === 'mode') { chosenMode = value; render(); app.querySelector(`[data-action="mode"][data-value="${value}"]`)?.focus({ preventScroll: true }); }
  if (action === 'create' && !modal.open) createDialog();
  if (action === 'lesson-battle' && !modal.open) {
    chosenTopic = value;
    createDialog();
  }
  if (pane === 'lessons' && action.startsWith('lesson-') && action !== 'lesson-battle') {
    const next = lessonView.advance(action, value);
    if (!next) return;
    if (next.correct !== undefined) {
      prepareAudio();
      playSound(next.correct);
    }
    render(true);
    app.querySelector(next.focus)?.focus();
  }
  if (action === 'close') modal.close();
  if (action === 'sound') {
    audio = !audio;
    localStorage.setItem('shyng-audio', audio ? 'on' : 'off');
    prepareAudio();
    if (audio) setTimeout(() => playSound(true), 80);
    render();
  }
  if (action === 'leave') location.href = './';
  if (action === 'leave-student') { sessionStorage.removeItem(storageKey); location.href = './?join='; }
  if (action === 'copy') {
    const link = new URL('./?join=' + session.code, location.href).href;
    try { await navigator.clipboard.writeText(link); notify('Сілтеме көшірілді.', 'positive'); }
    catch { modal.innerHTML = '<div class="dialog-heading"><h2>Қосылу сілтемесі</h2><button class="icon-button" data-action="close" aria-label="Жабу">' + icon('x') + '</button></div><input aria-label="Қосылу сілтемесі" readonly>'; modal.querySelector('input').value = link; modal.showModal(); modal.querySelector('input').select(); }
  }
  if ((action === 'start' || action === 'stop') && !pending) {
    pending = true;
    mutation++;
    try {
      setSession(await request(`/${auth.code}/${action}`, { method: 'POST', key: auth.key }));
      if (session.state === 'ended') pane = 'report';
      render();
    } catch (error) { notify(error.message, 'negative'); } finally { pending = false; }
  }
  if (action === 'answer') { prepareAudio(); await submitAnswer(Number(value)); }
  if (action === 'letter' && !word.includes(Number(value))) {
    prepareAudio();
    word.push(Number(value));
    render();
    if (event.detail === 0) app.querySelector('[data-action="letter"]:not(:disabled), [data-action="send-word"]:not(:disabled)')?.focus();
  }
  if (action === 'reset-word') { word = []; render(); }
  if (action === 'send-word') { prepareAudio(); await submitAnswer(word.map((i) => session.question.letters[i]).join('')); }
});

document.addEventListener('input', (event) => {
  if (pane === 'lessons') lessonView.filter(event.target, app);
});

document.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (pending) return;
  prepareAudio();
  const form = event.target;
  const data = Object.fromEntries(new FormData(form));
  const submit = form.querySelector('[type="submit"]');
  pending = true;
  mutation++;
  submit.disabled = true;
  try {
    if (form.id === 'create-form') {
      saveAuth(await request('', { method: 'POST', data }));
      chosenTopic = data.topic;
      chosenMode = data.mode;
      modal.close();
      if (pane === 'lessons') history.replaceState(null, '', './');
      pane = 'battle';
      window.scrollTo(0, 0);
    } else if (form.id === 'join-form') {
      saveAuth(await request('/' + data.code + '/join', { method: 'POST', data: { name: data.name } }));
      history.replaceState(null, '', './?join=' + auth.code);
    }
    render();
  } catch (error) { notify(error.message, 'negative'); } finally { pending = false; submit.disabled = false; }
});

render();
if (auth) poll();
setInterval(poll, 450);
