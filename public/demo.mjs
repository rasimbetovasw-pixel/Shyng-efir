import { createSessionEngine } from './session-engine.mjs';

export function createDemoTransport(topics, modes) {
  const prefix = 'shyng-demo-session-';
  const handle = createSessionEngine({
    topics, modes,
    getSession(code) {
      const saved = JSON.parse(localStorage.getItem(prefix + code));
      if (saved) saved.players = new Map(saved.players);
      return saved;
    },
    saveSession(session) {
      const key = prefix + session.code;
      const record = JSON.stringify({ ...session, players: [...session.players] });
      if (localStorage.getItem(key) !== record) localStorage.setItem(key, record);
    },
    generateCode: () => String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000),
    generateToken: () => crypto.randomUUID(),
    missingSessionMessage: 'Демо битва табылмады. Кодты битваны ашқан браузерде енгіз.'
  });

  return (path, options) => {
    const run = () => handle(path, options);
    return navigator.locks ? navigator.locks.request('shyng-demo-sessions', run) : run();
  };
}
