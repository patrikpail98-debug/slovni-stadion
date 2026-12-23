/* Online hra pro dva. Zakladatel hry (hráč 0) rozhoduje, host (hráč 1) posílá tahy. */
'use strict';
const ROUNDS = 6, ROUND_MS = 45000, GOAL_LEAD = 25, PREFIX = 'pismstadion-';
const $ = (id) => document.getElementById(id);
const code = new URLSearchParams(location.search).get('hra');
const isHost = !code;
const me = isHost ? 0 : 1;

let dict, peer, conn, view, endsAt = 0, picked = [], shownRound = 0;
let S; // úplný stav, jen u zakladatele
let roundTimer;

const points = (w) => w.length + Math.max(0, w.length - 4) * 2;
const cleanName = (n, fallback) => String(n || '').trim().slice(0, 14) || fallback;

async function loadDict() {
  const [aff, dic] = await Promise.all(['dict/index.aff', 'dict/index.dic'].map(async (u) => {
    const r = await fetch(u);
    if (!r.ok) throw new Error(u);
    return r.text();
  }));
  dict = Words.parse(aff, dic);
}

/* ---------- zakladatel ---------- */

function newMatch(names) {
  return { names, goals: [0, 0], total: [0, 0], round: 0, phase: 'lobby',
           letters: [], words: [[], []], lead: 0, ready: [false, false], best: '' };
}

function startRound() {
  Object.assign(S, { round: S.round + 1, phase: 'play', letters: Words.drawLetters(dict),
                     words: [[], []], lead: 0, ready: [false, false], best: '' });
  endsAt = Date.now() + ROUND_MS;
  clearTimeout(roundTimer);
  roundTimer = setTimeout(endRound, ROUND_MS);
  const round = S.round, match = S;
  Words.longest(dict, S.letters, (w) => {
    if (S !== match || S.round !== round) return;
    S.best = w;
    if (S.phase !== 'play') broadcast();
  });
  broadcast();
}

function endRound() {
  S.phase = S.round >= ROUNDS ? 'end' : 'break';
  broadcast();
}

// Vrací text chyby, nebo null po přijetí slova.
function submit(player, word) {
  if (S.phase !== 'play' || Date.now() > endsAt) return 'Kolo už skončilo';
  if (word.length < 3) return 'Aspoň 3 písmena';
  if (!Words.fits(word, S.letters)) return 'Tato písmena nemáš';
  if (S.words[player].includes(word)) return 'Už máš';
  if (!Words.isWord(dict, word)) return 'Neznámé slovo';
  S.words[player].push(word);
  S.total[player] += points(word);
  S.lead += player === 0 ? points(word) : -points(word);
  if (Math.abs(S.lead) >= GOAL_LEAD) {
    S.goals[S.lead > 0 ? 0 : 1]++;
    S.lead = 0;
    S.scorer = { player, id: Date.now() };
  }
  broadcast();
  return null;
}

function markReady(player) {
  if (S.phase !== 'break' && S.phase !== 'end') return;
  S.ready[player] = true;
  if (!S.ready[0] || !S.ready[1]) return broadcast();
  if (S.phase === 'end') S = newMatch(S.names);
  startRound();
}

// Soupeřova slova během kola neposíláme, jen jejich počet.
function viewFor(player) {
  return {
    ...S,
    words: S.words.map((w, i) => (S.phase === 'play' && i !== player ? w.map(() => '•••') : w)),
    best: S.phase === 'play' ? '' : S.best,
    left: Math.max(0, endsAt - Date.now()),
  };
}

function broadcast() {
  if (conn && conn.open) conn.send({ type: 'state', state: viewFor(1) });
  render(viewFor(0));
}

function onGuestData(c, m) {
  if (c !== conn || !m) return;
  if (m.type === 'join') {
    const name = cleanName(m.name, 'Soupeř');
    if (S.phase === 'lobby') { S.names[1] = name; startRound(); }
    else { S.names[1] = name; broadcast(); } // návrat po obnovení stránky
  } else if (m.type === 'word') {
    const word = String(m.word).slice(0, 15);
    c.send({ type: 'result', word, error: submit(1, word) });
  } else if (m.type === 'ready') markReady(1);
}

function host(name) {
  S = newMatch([cleanName(name, 'Hráč 1'), '']);
  const id = Math.random().toString(36).slice(2, 8);
  peer = new Peer(PREFIX + id);
  peer.on('open', () => {
    $('menu').hidden = true;
    $('lobby').hidden = false;
    $('link').value = location.origin + location.pathname + '?hra=' + id;
    status('');
  });
  peer.on('connection', (c) => {
    if (conn && conn.open) {
      c.on('open', () => { c.send({ type: 'full' }); setTimeout(() => c.close(), 500); });
      return;
    }
    conn = c;
    c.on('data', (m) => onGuestData(c, m));
    c.on('open', () => status(''));
    c.on('close', () => status('Soupeř se odpojil. Může znovu otevřít stejný odkaz.'));
  });
  peer.on('disconnected', () => peer.reconnect());
  peer.on('error', peerError);
}

/* ---------- host ---------- */

function join(name) {
  status('Připojuji se…');
  peer = new Peer();
  peer.on('open', () => {
    conn = peer.connect(PREFIX + code, { reliable: true });
    conn.on('open', () => { status(''); conn.send({ type: 'join', name }); });
    conn.on('data', (m) => {
      if (m.type === 'state') render(m.state);
      else if (m.type === 'result') feedback(m.word, m.error);
      else if (m.type === 'full') status('V této hře už dva hráči jsou.');
    });
    conn.on('close', () => status('Spojení se přerušilo. Obnov stránku.'));
  });
  peer.on('error', peerError);
}

function peerError(e) {
  status(e.type === 'peer-unavailable'
    ? 'Hra s tímto odkazem neběží. Ať ti kamarád pošle nový.'
    : 'Chyba spojení (' + e.type + '). Obnov stránku.');
  $('start').disabled = false;
}

/* ---------- obrazovka ---------- */

const status = (t) => { $('status').textContent = t; };

function feedback(word, error) {
  $('msg').textContent = error ? `${word.toUpperCase()}: ${error}` : `${word.toUpperCase()} +${points(word)}`;
}

function render(v) {
  const newRound = v.phase === 'play' && (v.round !== shownRound || !view || view.phase !== 'play');
  const goal = v.scorer && view && (!view.scorer || view.scorer.id !== v.scorer.id);
  view = v;
  $('menu').hidden = $('lobby').hidden = true;
  $('game').hidden = false;
  endsAt = Date.now() + v.left;
  if (newRound) { shownRound = v.round; picked = []; $('msg').textContent = ''; }
  if (goal) $('msg').textContent = `GÓL! ${v.names[v.scorer.player]} ⚽`;

  for (const i of [0, 1]) {
    $('n' + i).textContent = v.names[i] + (i === me ? ' (ty)' : '');
    $('g' + i).textContent = v.goals[i];
    $('p' + i).textContent = `${v.total[i]} b.`;
    $('w' + i).replaceChildren(...v.words[i].map((w) => {
      const li = document.createElement('li');
      li.textContent = w === '•••' ? w : `${w} ${points(w)}`;
      return li;
    }));
  }
  $('round').textContent = `Kolo ${v.round}/${ROUNDS}`;
  // Modrý útočí doprava, červený doleva.
  $('ball').style.left = `${50 + (v.lead / GOAL_LEAD) * 45}%`;

  const playing = v.phase === 'play';
  $('play').hidden = !playing;
  $('summary').hidden = playing;
  if (!playing) {
    let verdict = `Konec ${v.round}. kola`;
    if (v.phase === 'end') {
      const diff = v.goals[0] - v.goals[1] || v.total[0] - v.total[1];
      verdict = diff === 0 ? 'Remíza!' : (diff > 0) === (me === 0) ? '🏆 Vyhráváš!' : 'Tentokrát vyhrál soupeř';
    }
    $('verdict').textContent = verdict;
    $('best').textContent = v.best ? `Nejdelší možné slovo: ${v.best.toUpperCase()} (${v.best.length})` : 'Hledám nejdelší slovo…';
    $('ready').textContent = v.ready[me] ? 'Čekám na soupeře…' : v.phase === 'end' ? 'Odveta' : 'Další kolo';
    $('ready').disabled = v.ready[me];
  }
  renderTiles();
}

function renderTiles() {
  $('typed').textContent = picked.map((i) => view.letters[i]).join('');
  $('tiles').replaceChildren(...view.letters.map((c, i) => {
    const b = document.createElement('button');
    b.textContent = c;
    b.disabled = picked.includes(i);
    b.onclick = () => { picked.push(i); renderTiles(); };
    return b;
  }));
}

function send() {
  const word = picked.map((i) => view.letters[i]).join('');
  if (!word) return;
  picked = [];
  if (isHost) feedback(word, submit(0, word));
  else { conn.send({ type: 'word', word }); renderTiles(); }
}

setInterval(() => {
  if (!view) return;
  $('clock').textContent = view.phase === 'play' ? Math.ceil(Math.max(0, endsAt - Date.now()) / 1000) : '–';
}, 200);

$('send').onclick = send;
$('clear').onclick = () => { picked = []; renderTiles(); };
$('back').onclick = () => { picked.pop(); renderTiles(); };
$('ready').onclick = () => (isHost ? markReady(0) : conn.send({ type: 'ready' }));
$('copy').onclick = () => {
  $('link').select();
  navigator.clipboard.writeText($('link').value).then(() => { $('copy').textContent = 'Zkopírováno ✓'; });
};

document.addEventListener('keydown', (e) => {
  if (!view || view.phase !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Enter') { e.preventDefault(); send(); }
  else if (e.key === 'Backspace') { e.preventDefault(); picked.pop(); renderTiles(); }
  else if (e.key === 'Escape') { picked = []; renderTiles(); }
  else {
    const i = view.letters.findIndex((c, k) => c === e.key.toLowerCase() && !picked.includes(k));
    if (i >= 0) { picked.push(i); renderTiles(); }
  }
});

$('start').onclick = () => {
  if (!window.Peer) return status('Nepodařilo se načíst knihovnu pro spojení. Zkontroluj internet.');
  $('start').disabled = true;
  (isHost ? host : join)($('name').value);
};

loadDict().then(() => {
  $('start').disabled = false;
  $('start').textContent = isHost ? 'Vytvořit hru' : 'Připojit se ke hře';
}).catch(() => status('Slovník se nenačetl. Stránku je potřeba otevřít přes web server.'));
