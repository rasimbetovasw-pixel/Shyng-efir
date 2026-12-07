const phase = (session) => !session.endsAt ? 'lobby' : Date.now() < session.endsAt ? 'live' : 'ended';
const response = (data, status = 200) => ({ data, status });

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

export function createSessionEngine({ topics, modes, getSession, saveSession, generateCode, generateToken, missingSessionMessage = 'Бұл кодпен битва табылмады.' }) {
  function current(session, key) {
    const state = snapshot(session, key);
    saveSession(session);
    return state;
  }

  return function handle(path, { method = 'GET', data = {}, key } = {}) {
    if (path && !/^\/\d{6}(?:\/(?:join|start|stop|answer))?$/.test(path)) return response({ error: 'Бет табылмады.' }, 404);
    const [code, action] = path.slice(1).split('/');
    if (!code && method === 'POST') {
      const topic = topics.find((item) => item.id === data.topic);
      if (!topic || !Object.hasOwn(modes, data.mode)) return response({ error: 'Тақырып пен режимді таңдаңыз.' }, 400);
      let newCode;
      do { newCode = generateCode(); } while (getSession(newCode));
      const session = { code: newCode, host: generateToken(), topic, mode: data.mode, endsAt: null, players: new Map(), goal: 1 };
      return response({ key: session.host, session: current(session, session.host) }, 201);
    }
    const session = getSession(code);
    if (!session) return response({ error: missingSessionMessage }, 404);
    if (method === 'GET' && !action) {
      if (key !== session.host && !session.players.has(key)) return response({ error: 'Сессияға қайта қосылыңыз.' }, 403);
      return response(current(session, key));
    }
    if (method !== 'POST') return response({ error: 'Бет табылмады.' }, 404);
    if (action === 'join') {
      if (phase(session) !== 'lobby') return response({ error: 'Бұл раунд басталып кетті.' }, 409);
      const name = typeof data.name === 'string' ? data.name.trim().slice(0, 24) : '';
      if (!name) return response({ error: 'Есіміңізді жазыңыз.' }, 400);
      if (session.players.size >= 100) return response({ error: 'Битвада бос орын қалмады.' }, 409);
      const playerKey = generateToken();
      session.players.set(playerKey, { name, answers: [], questionStartedAt: null });
      return response({ key: playerKey, session: current(session, playerKey) });
    }
    if (action === 'start' && key === session.host) {
      if (phase(session) === 'lobby') {
        if (!session.players.size) return response({ error: 'Кемінде бір оқушы қосылуы керек.' }, 409);
        session.goal = Math.ceil(session.players.size * session.topic.questions.length * 0.75);
        session.endsAt = Date.now() + 60_000;
      }
      return response(current(session, key));
    }
    if (action === 'stop' && key === session.host && session.endsAt) {
      if (phase(session) === 'live') session.endsAt = Date.now();
      return response(current(session, key));
    }
    const player = session.players.get(key);
    if (action === 'answer' && player) {
      if (phase(session) !== 'live') return response(current(session, key));
      const question = session.topic.questions[player.answers.length];
      if (data.index === player.answers.length && question && phase(session) === 'live') {
        const expired = question.type === 'word' && (!player.questionStartedAt || Date.now() - player.questionStartedAt > 5000);
        player.answers.push(!expired && data.answer === question.answer);
        player.questionStartedAt = null;
      }
      return response(current(session, key));
    }
    return response({ error: 'Бұл әрекет қолжетімсіз.' }, 403);
  };
}
