import { createServer } from 'node:http';
import { randomBytes, randomInt } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { topics, modes } from './topics.mjs';

const sessions = new Map();
const publicFiles = {
  '/': ['public/index.html', 'text/html'],
  '/style.css': ['public/style.css', 'text/css'],
  '/app.mjs': ['public/app.mjs', 'text/javascript'],
  '/lessons.mjs': ['public/lessons.mjs', 'text/javascript'],
  '/lesson-content.mjs': ['public/lesson-content.mjs', 'text/javascript'],
  '/hero.webp': ['public/hero.webp', 'image/webp']
};
const publicTopics = topics.map(({ questions, ...topic }) => ({
  ...topic, questions: questions.map(({ text }) => ({ text }))
}));
const token = () => randomBytes(18).toString('hex');
const phase = (session) => !session.endsAt ? 'lobby' : Date.now() < session.endsAt ? 'live' : 'ended';
const json = (res, data, code = 200) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
};

function snapshot(session, key) {
  const state = phase(session);
  const host = key === session.host;
  const player = session.players.get(key);
  const index = player?.answers.length ?? 0;
  const questions = session.topic.questions;
  const question = state === 'live' && player && questions[index];
  if (question && !player.questionStartedAt) player.questionStartedAt = Date.now();
  const players = [...session.players.values()];
  const correct = players.reduce((sum, item) => sum + item.answers.filter(Boolean).length, 0);
  const result = {
    code: session.code, topic: session.topic.id, mode: session.mode, state,
    endsAt: session.endsAt, remaining: session.endsAt ? Math.max(0, Math.ceil((session.endsAt - Date.now()) / 1000)) : 60,
    count: players.length, boss: Math.max(0, 100 - Math.round(100 * correct / Math.max(1, session.goal))),
    total: questions.length
  };
  if (player) {
    result.player = { name: player.name, index, answers: player.answers };
    if (question) {
      const { answer, ...display } = question;
      result.question = display;
      if (question.type === 'word') result.wordRemaining = Math.max(0, Math.ceil((player.questionStartedAt + 5000 - Date.now()) / 1000));
    }
  }
  if (host) {
    result.players = players.map(({ name, answers }) => ({ name, answers }));
    result.questions = questions.map(({ text }, i) => ({
      text,
      tried: players.filter((p) => p.answers.length > i).length,
      correct: players.filter((p) => p.answers[i]).length
    }));
  }
  return result;
}

async function body(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 4096) throw new Error('bad request');
  }
  return JSON.parse(raw || '{}');
}

async function api(req, res, url) {
  const [, , resource, code, action] = url.pathname.split('/');
  if (resource !== 'sessions') return json(res, { error: 'Бет табылмады.' }, 404);
  if (!code && req.method === 'POST') {
    const data = await body(req);
    const topic = topics.find((item) => item.id === data.topic);
    if (!topic || !Object.hasOwn(modes, data.mode)) return json(res, { error: 'Тақырып пен режимді таңдаңыз.' }, 400);
    let newCode;
    do { newCode = String(randomInt(100000, 1000000)); } while (sessions.has(newCode));
    const session = { code: newCode, host: token(), topic, mode: data.mode, endsAt: null, players: new Map(), goal: 1 };
    sessions.set(newCode, session);
    return json(res, { key: session.host, session: snapshot(session, session.host) }, 201);
  }
  const session = sessions.get(code);
  if (!session) return json(res, { error: 'Бұл кодпен битва табылмады.' }, 404);
  const key = req.headers.authorization;
  if (req.method === 'GET' && !action) {
    if (key !== session.host && !session.players.has(key)) return json(res, { error: 'Сессияға қайта қосылыңыз.' }, 403);
    return json(res, snapshot(session, key));
  }
  if (req.method !== 'POST') return json(res, { error: 'Бет табылмады.' }, 404);
  if (action === 'join') {
    const data = await body(req);
    if (phase(session) !== 'lobby') return json(res, { error: 'Бұл раунд басталып кетті.' }, 409);
    const name = typeof data.name === 'string' ? data.name.trim().slice(0, 24) : '';
    if (!name) return json(res, { error: 'Есіміңізді жазыңыз.' }, 400);
    if (session.players.size >= 100) return json(res, { error: 'Битвада бос орын қалмады.' }, 409);
    const playerKey = token();
    session.players.set(playerKey, { name, answers: [], questionStartedAt: null });
    return json(res, { key: playerKey, session: snapshot(session, playerKey) });
  }
  if (action === 'start' && key === session.host) {
    if (phase(session) === 'lobby') {
      if (!session.players.size) return json(res, { error: 'Кемінде бір оқушы қосылуы керек.' }, 409);
      session.goal = Math.ceil(session.players.size * session.topic.questions.length * 0.75);
      session.endsAt = Date.now() + 60_000;
    }
    return json(res, snapshot(session, key));
  }
  if (action === 'stop' && key === session.host && session.endsAt) {
    if (phase(session) === 'live') session.endsAt = Date.now();
    return json(res, snapshot(session, key));
  }
  const player = session.players.get(key);
  if (action === 'answer' && player) {
    if (phase(session) !== 'live') return json(res, snapshot(session, key));
    const data = await body(req);
    const question = session.topic.questions[player.answers.length];
    if (data.index === player.answers.length && question && phase(session) === 'live') {
      const expired = question.type === 'word' && (!player.questionStartedAt || Date.now() - player.questionStartedAt > 5000);
      player.answers.push(!expired && data.answer === question.answer);
      player.questionStartedAt = null;
    }
    return json(res, snapshot(session, key));
  }
  return json(res, { error: 'Бұл әрекет қолжетімсіз.' }, 403);
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (url.pathname === '/topics.mjs') {
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
      res.end(`export const topics = ${JSON.stringify(publicTopics)}; export const modes = ${JSON.stringify(modes)};`);
      return;
    }
    const file = publicFiles[url.pathname];
    if (!file) { res.writeHead(404); res.end(); return; }
    const contents = await readFile(new URL(file[0], import.meta.url));
    res.writeHead(200, { 'Content-Type': file[1] + (file[1].startsWith('image/') ? '' : '; charset=utf-8') });
    res.end(contents);
  } catch (error) {
    if (!res.headersSent) json(res, { error: 'Сұрау орындалмады.' }, error instanceof SyntaxError ? 400 : 500);
  }
});
const portIndex = process.argv.indexOf('--port');
server.listen(Number(process.env.PORT || (portIndex >= 0 && process.argv[portIndex + 1]) || 3000), '0.0.0.0');
