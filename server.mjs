import { createServer } from 'node:http';
import { randomBytes, randomInt } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createSessionEngine } from './public/session-engine.mjs';
import { topics, modes } from './topics.mjs';

const sessions = new Map();
const publicFiles = {
  '': ['index.html', 'text/html'],
  'style.css': ['public/style.css', 'text/css'],
  'app.mjs': ['public/app.mjs', 'text/javascript'],
  'lessons.mjs': ['public/lessons.mjs', 'text/javascript'],
  'lesson-content.mjs': ['public/lesson-content.mjs', 'text/javascript'],
  'hero.webp': ['public/hero.webp', 'image/webp']
};
const publicTopics = topics.map(({ questions, ...topic }) => ({
  ...topic, questions: questions.map(({ text }) => ({ text }))
}));
const handle = createSessionEngine({
  topics, modes,
  getSession: (code) => sessions.get(code),
  saveSession: (session) => sessions.set(session.code, session),
  generateCode: () => String(randomInt(100000, 1000000)),
  generateToken: () => randomBytes(18).toString('hex')
});

const json = (res, data, code = 200) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
};

async function body(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 4096) throw new Error('bad request');
  }
  return JSON.parse(raw || '{}');
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/sessions' || url.pathname.startsWith('/api/sessions/')) {
      const data = req.method === 'POST' ? await body(req) : undefined;
      const result = handle(url.pathname.slice('/api/sessions'.length), {
        method: req.method, data, key: req.headers.authorization
      });
      return json(res, result.data, result.status);
    }
    if (url.pathname === '/topics.mjs') {
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
      res.end(`export const topics = ${JSON.stringify(publicTopics)}; export const modes = ${JSON.stringify(modes)};`);
      return;
    }
    const asset = url.pathname.replace(/^\/(?:public\/)?/, '');
    const file = Object.hasOwn(publicFiles, asset) ? publicFiles[asset] : null;
    if (!file) { res.writeHead(404); res.end(); return; }
    const contents = await readFile(new URL(file[0], import.meta.url));
    res.writeHead(200, { 'Content-Type': file[1] + (file[1].startsWith('image/') ? '' : '; charset=utf-8') });
    res.end(file[1] === 'text/html' ? contents.toString().replace('data-runtime="static"', 'data-runtime="server"') : contents);
  } catch (error) {
    if (!res.headersSent) json(res, { error: 'Сұрау орындалмады.' }, error instanceof SyntaxError ? 400 : 500);
  }
});
const portIndex = process.argv.indexOf('--port');
server.listen(Number(process.env.PORT || (portIndex >= 0 && process.argv[portIndex + 1]) || 3000), '0.0.0.0');
