/* La Ruleta de Raz — lógica del concurso */
(function () {
  const D = window.GAME_DATA, A = window.ART, E = window.ENGINE;
  const { SFX, Voice, Wheel, Board, Confetti, baseOf } = E;
  const $ = s => document.querySelector(s);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rand = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (t, p) => t.replace(/\{(\w+)\}/g, (_, k) => (p && p[k] != null ? p[k] : ''));
  const H = D.HOST;

  /* ---------------- Ajustes ---------------- */
  const ROUND_ORDER = ['board', 'order', 'corrige', 'tiempo', 'responde', 'vf', 'trad', 'entrevista', 'final', 'super'];
  const store = {
    get(k, d) { try { const v = localStorage.getItem('rdr_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('rdr_' + k, JSON.stringify(v)); } catch (e) { } }
  };
  const DEFAULTS = { lang: 'hy', subs: false, sound: true, voice: true, diagnostic: false, startLevel: 1, topics: Object.keys(D.TOPICS), rounds: ROUND_ORDER.slice(), tasks: 4, oppErr: 0.55, rate: 1 };
  let S = Object.assign({}, DEFAULTS, store.get('settings', {}));
  S.topics = S.topics.filter(t => D.TOPICS[t]); if (!S.topics.length) S.topics = DEFAULTS.topics.slice();
  if (!S.noDiag) { S.diagnostic = false; S.noDiag = true; }
  if (!S.esOnly) { S.subs = false; S.esOnly = true; }
  if (!S.superKnown) { if (S.rounds.includes('final') && !S.rounds.includes('super')) S.rounds.push('super'); S.superKnown = true; }
  S.rounds = ROUND_ORDER.filter(r => S.rounds.includes(r)); if (!S.rounds.length) S.rounds = ROUND_ORDER.slice();
  const ES_UI = { tr: 'Traducción', rule: 'Regla', correctIs: 'Correcto', yourAns: 'Tu respuesta', sample: 'Ejemplo de respuesta', cont: 'Continuar', useStruct: 'Usa la estructura', tooShort: 'Responde con una frase completa (mínimo 3 palabras).', spinRule: 'Respuesta correcta = girar la ruleta y abrir una letra de la frase secreta.' };
  const UI = () => ES_UI;
  const hyOf = k => (D.UI[S.lang] && D.UI[S.lang][k]) || '';
  const ROUND_DESC = {
    diag: 'Un calentamiento rápido: elige la opción correcta. Así sabremos tu nivel.',
    board: 'Adivina la palabra de fútbol: gira la ruleta, di letras o resuelve la palabra.',
    order: 'Ordena las palabras y construye una frase correcta.',
    corrige: 'Los rivales se equivocan. Encuentra el error y corrígelo.',
    tiempo: 'Primero elige el tiempo verbal y después escribe la forma correcta.',
    responde: 'Responde a la pregunta con tus propias palabras, con una frase completa.',
    vf: '¿La frase está bien construida? Si no, corrígela.',
    trad: 'Traduce la frase al español.',
    entrevista: 'Entrevista después del partido. Las preguntas dependen de tus respuestas.',
    final: '¡La gran final! Adivina una frase completa en el tablero.',
    super: 'Una palabra difícil, cinco letras y sesenta segundos. ¡Superpremio y 3000 puntos!'
  };
  const tr = o => (o ? (o[S.lang] || o.ru || '') : '');

  /* ---------------- Estado ---------------- */
  const PL = {
    razmik: { id: 'razmik', name: 'Raz', human: true, score: 0, roundStart: 0, prizes: [] },
    alejandro: { id: 'alejandro', name: 'Ricardo', human: false, score: 0, roundStart: 0, prizes: [] },
    diego: { id: 'diego', name: 'Diego', human: false, score: 0, roundStart: 0, prizes: [] }
  };
  const TURN = ['razmik', 'alejandro', 'diego'];
  const G = { level: 1, used: new Set(), stats: {}, mistakes: [], streak: 0, bestStreak: 0, ok: 0, total: 0, okRow: 0, badRow: 0, levelUp: false, active: null, humanInput: false, running: false, lastTr: null, corrections: 0 };

  /* ---------------- Texto y comparación ---------------- */
  const LET = 'a-záéíóúüñ';
  const norm = s => (s || '').toLowerCase().replace(/[¿?¡!.,;:«»"“”()…\-–—]/g, ' ').replace(/\s+/g, ' ').trim();
  const deacc = s => s.replace(/[áà]/g, 'a').replace(/[éè]/g, 'e').replace(/[íì]/g, 'i').replace(/[óò]/g, 'o').replace(/[úùü]/g, 'u').replace(/ñ/g, 'n');
  const PRON = ['yo', 'tú', 'él', 'ella', 'nosotros', 'nosotras', 'vosotros', 'vosotras', 'ellos', 'ellas', 'usted', 'ustedes'];
  const TIME = ['el sábado pasado', 'todos los días', 'cuando era pequeño', 'cuando llegué', 'ahora mismo', 'esta tarde', 'esta mañana', 'los sábados', 'los domingos', 'por la noche', 'el sábado', 'cada día', 'mañana', 'ayer', 'hoy', 'ahora', 'pronto', 'antes'];
  const dropPron = s => s.split(' ').filter(w => !PRON.includes(w)).join(' ');
  function timeless(s) {
    let t = ' ' + s + ' '; const found = [];
    TIME.forEach(e => { if (t.includes(' ' + e + ' ')) { found.push(e); t = t.replace(' ' + e + ' ', ' '); } });
    return t.replace(/\s+/g, ' ').trim() + '#' + found.sort().join('|');
  }
  function forms(x) { const n = norm(x), d = dropPron(n); return [n, d, timeless(n), timeless(d)]; }
  function matchSentence(input, answers) {
    const fi = forms(input);
    for (const a of answers) { const fa = forms(a); if (fi.some(f => fa.includes(f))) return 'exact'; }
    const fid = fi.map(deacc);
    for (const a of answers) { const fa = forms(a).map(deacc); if (fid.some(f => fa.includes(f))) return 'accent'; }
    return false;
  }
  function matchWord(input, answers) {
    const n = norm(input);
    if (answers.some(a => norm(a) === n)) return 'exact';
    if (answers.some(a => deacc(norm(a)) === deacc(n))) return 'accent';
    return false;
  }
  function similarity(a, b) {
    const wa = norm(a).split(' '), wb = norm(b).split(' ');
    const set = new Set(wb); const common = wa.filter(w => set.has(w)).length;
    return common / Math.max(wa.length, wb.length, 1);
  }
  const rx = frag => new RegExp('(?:^|[^' + LET + '])(?:' + frag.replace(/\{L\}/g, '[' + LET + ']') + ')(?=$|[^' + LET + '])');
  const hasAny = (t, frags) => frags.some(f => rx(f).test(t));
  const detectErrors = text => { const t = norm(text); return D.DETECTORS.filter(d => rx(d.re).test(t)); };
  function resolveNeed(need) {
    if (typeof need === 'string') return D.P[need];
    return need.flatMap(n => D.P[n] || [n]);
  }
  function evalOpen(text, need) {
    const t = norm(text);
    const words = t.split(' ').filter(Boolean);
    const errs = detectErrors(text);
    const ok = hasAny(t, need);
    if (words.length < 3) return { grade: 0, short: true, errs, ok };
    if (ok && !errs.length) return { grade: 2, errs, ok };
    if (ok || !errs.length) return { grade: 1, errs, ok };
    return { grade: 0, errs, ok };
  }
  const fixCaps = s => s.replace(/\b(raz|diego|ricardo|barcelona|madrid|arman)\b/g, w => w[0].toUpperCase() + w.slice(1)).replace(/españa/g, 'España');
  const sentenceOf = (s, q) => { s = fixCaps(s); s = s.charAt(0).toUpperCase() + s.slice(1); return q ? '¿' + s + '?' : s + '.'; };
  const fillHTML = f => esc(f.s).replace('___', '<span class="blank">______</span>') + ` <span class="vhint">(${esc(f.v)})</span>`;

  /* ---------------- Selección de tareas ---------------- */
  function pick(pool, fn) {
    const topics = new Set(S.topics);
    const okF = it => !fn || fn(it);
    let c = pool.filter(it => topics.has(it.topic) && it.lvl <= G.level && !G.used.has(it.id) && okF(it));
    if (!c.length) c = pool.filter(it => topics.has(it.topic) && !G.used.has(it.id) && okF(it));
    if (!c.length) c = pool.filter(it => topics.has(it.topic) && okF(it));
    if (!c.length) c = pool.filter(okF);
    if (!c.length) c = pool;
    const same = c.filter(it => it.lvl === G.level);
    const it = (same.length && Math.random() < 0.6) ? rand(same) : rand(c);
    G.used.add(it.id);
    return it;
  }
  const boardOK = f => f.a.length === 1 && /^[a-záéíóúüñ ]+$/i.test(f.a[0]) && f.a[0].replace(/ /g, '').length >= 4 && f.a[0].length <= 16;
  function mcOptions(f) {
    let opts = [f.a[0], f.w];
    if (f.v.includes('/')) f.v.split('/').map(s => s.trim()).forEach(o => opts.push(o));
    else { const inf = f.v.split(',')[0].replace('estar + ', 'estar ').trim(); if (/^[a-záéíóúñ]+$/i.test(inf)) opts.push(inf); }
    const seen = new Set(); opts = opts.filter(o => { const k = norm(o); if (seen.has(k)) return false; seen.add(k); return true; });
    opts = [opts[0], ...opts.slice(1).filter(o => !f.a.some(a => norm(a) === norm(o)))].slice(0, 3);
    return shuffle(opts);
  }

  /* ---------------- Personajes y escenario ---------------- */
  function buildStage() {
    $('#fig-host').innerHTML = A.person(A.CAST.host);
    const pos = { alejandro: 335, razmik: 515, diego: 695 };
    $('#players').innerHTML = ['alejandro', 'razmik', 'diego'].map(id =>
      `<div class="player" id="fig-${id}" style="left:${pos[id]}px"><div class="spotcone"></div><div class="bubble"></div><div class="tag">${PL[id].name}${id === 'razmik' ? ' · 7' : ''}</div>${A.person(A.CAST[id])}<div class="floatpts"></div></div>`).join('');
    $('#audience').innerHTML = A.audience();
    $('#audience2').innerHTML = A.audience();
    renderScores(); renderVitrina();
  }
  function gesture(id, g, ms = 1800) {
    const el = $('#fig-' + id); if (!el) return;
    [...el.classList].filter(c => c.startsWith('g-')).forEach(c => el.classList.remove(c));
    void el.offsetWidth; el.classList.add('g-' + g);
    clearTimeout(el._gt); if (ms) el._gt = setTimeout(() => el.classList.remove('g-' + g), ms);
  }
  function expr(id, e, ms = 2200) {
    const el = $('#fig-' + id); if (!el) return;
    const m = el.querySelector('.mouth'); if (!m) return;
    m.setAttribute('d', A.MOUTH[e] || A.MOUTH.neutral);
    el.dataset.expr = e;
    clearTimeout(el._et);
    const base = A.MOUTH[(A.CAST[id] && A.CAST[id].mouth) || 'neutral'];
    if (ms) el._et = setTimeout(() => { m.setAttribute('d', base); delete el.dataset.expr; }, ms);
  }
  function setTalking(id, on) { const el = $('#fig-' + id); if (el) el.classList.toggle('talking', on); }
  function setActive(id) {
    G.active = id;
    document.querySelectorAll('.player').forEach(p => p.classList.toggle('active', p.id === 'fig-' + id));
    renderScores();
  }
  function celebrate(id, big) {
    gesture(id, 'cheer', 2000); expr(id, 'smile', 2400);
    crowdCheer(); SFX.applause(big ? 0.6 : 0.35);
    if (big) { const x = { alejandro: 420, razmik: 600, diego: 780 }[id] || 600; Confetti.burst(130, x, 360); }
  }
  function sad(id) { gesture(id, 'sad', 1800); expr(id, 'sad', 2200); }
  function crowdCheer() { ['#audience', '#audience2'].forEach(s => { const a = $(s); a.classList.add('cheer'); clearTimeout(a._t); a._t = setTimeout(() => a.classList.remove('cheer'), 2400); }); }

  /* ---------------- Marcador ---------------- */
  function renderScores() {
    $('#scoreboard').innerHTML = TURN.map(id => {
      const p = PL[id], c = A.CAST[id];
      return `<div class="sc ${G.active === id ? 'active' : ''}" id="sc-${id}">
        <div class="sc-badge" style="background:linear-gradient(140deg,${c.c1},${c.c2});color:${c.numColor}">${c.number}</div>
        <div class="sc-name">${p.name}${p.human ? '<small>tú</small>' : ''}</div>
        <div class="sc-pts">${p.score}</div></div>`;
    }).join('');
  }
  function animateScore(p, from) {
    const el = $(`#sc-${p.id} .sc-pts`); if (!el) return;
    const to = p.score, t0 = performance.now(), dur = 700;
    const step = now => { const t = Math.min(1, (now - t0) / dur); el.textContent = Math.round(from + (to - from) * t); if (t < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    el.parentElement.classList.remove('bump'); void el.offsetWidth; el.parentElement.classList.add('bump');
  }
  function addPoints(p, n) {
    if (!n) return;
    const from = p.score; p.score = Math.max(0, p.score + n);
    animateScore(p, from);
    const f = $(`#fig-${p.id} .floatpts`);
    if (f) { f.textContent = (n > 0 ? '+' : '') + n; f.className = 'floatpts show ' + (n < 0 ? 'neg' : ''); setTimeout(() => f.className = 'floatpts', 1500); }
    if (n > 0) SFX.coin();
  }
  function setScore(p, v) { const from = p.score; p.score = v; animateScore(p, from); }
  function renderVitrina() {
    const pr = PL.razmik.prizes;
    $('#vitrina').innerHTML = pr.length ? `<span class="vt-label">Vitrina de Raz</span>` + pr.map(x => `<span class="vt-item" title="${esc(x.es)}">${A.icon(x.icon, 22)}<em>${esc(x.es)}</em></span>`).join('') : '';
  }
  const LVL_NAME = { 1: 'Principiante', 2: 'Liga', 3: 'Champions' };
  function setLevelBadge() { $('#levelBadge').innerHTML = `Nivel ${G.level} · ${LVL_NAME[G.level]} <span class="stars">${'<i></i>'.repeat(G.level)}${'<i class="off"></i>'.repeat(3 - G.level)}</span>`; }

  /* ---------------- Diálogo y voz ---------------- */
  const skipSet = new Set();
  function skippable(p) {
    let r; const sp = new Promise(res => { r = res; skipSet.add(r); });
    return Promise.race([p, sp]).finally(() => skipSet.delete(r));
  }
  function skip() { Voice.stop(); [...skipSet].forEach(r => r()); skipSet.clear(); }
  async function say(who, es, trObj) {
    const name = who === 'host' ? 'Presentador' : PL[who].name;
    $('#dlgWho').textContent = name; $('#dlgWho').className = 'who who-' + who;
    $('#dlgText').textContent = es;
    G.lastTr = trObj || null;
    $('#dlgTr').textContent = S.subs && trObj ? tr(trObj) : '';
    $('#dlgTr').classList.remove('hy-on');
    const dlg = $('#dialog'); dlg.classList.remove('pop'); void dlg.offsetWidth; dlg.classList.add('pop');
    let bubble = null;
    if (who !== 'host') { bubble = $(`#fig-${who} .bubble`); bubble.textContent = es; bubble.classList.add('show'); }
    else if (Math.random() < 0.6) gesture('host', rand(['talk', 'talk2', 'point']), 1600);
    setTalking(who, true);
    const p = Voice.available() ? Voice.speak(es, who) : sleep(Math.min(4600, 900 + es.length * 45));
    await skippable(p);
    setTalking(who, false);
    await sleep(160);
    if (bubble) setTimeout(() => bubble.classList.remove('show'), 900);
  }
  const hostSay = (key, p) => { const h = H[key]; return say('host', fmt(h.es, p), { ru: fmt(h.ru, p), hy: fmt(h.hy, p) }); };

  /* ---------------- Pantalla y tarjeta de tarea ---------------- */
  function setScreen(title, topicKey) {
    $('#screenTitle').textContent = title;
    $('#screenTopic').textContent = topicKey ? D.TOPICS[topicKey].es : '';
  }
  function screenQuestion(html) { Board.clear(); $('#board').innerHTML = `<div class="screen-q">${html}</div>`; }
  function setClue(html) { $('#screenClue').innerHTML = html || ''; }
  function setTask(tag, topic, html) {
    $('#taskTag').textContent = tag;
    $('#topicTag').textContent = topic ? `${D.TOPICS[topic].es} · nivel ${D.TOPICS[topic].lvl}` : '';
    $('#taskBody').innerHTML = html;
    $('#hintLine').innerHTML = ''; $('#ruleBox').hidden = true;
  }
  function appendTask(html) { $('#taskBody').insertAdjacentHTML('beforeend', html); }
  function clearTask() { setTask('', null, ''); setCtx({}); $('#answer').innerHTML = ''; }

  const CTX = {};
  function setCtx(o) {
    Object.keys(CTX).forEach(k => delete CTX[k]);
    Object.assign(CTX, { tr: null, listen: null, hint: null, hintFree: false, hintUsed: false, noHint: false, topic: null }, o);
    $('#taskTr').hidden = true; G.trShown = false;
    updateTools();
  }
  function updateTools() {
    $('#tListen').disabled = !CTX.listen;
    $('#tTr').disabled = !CTX.tr;
    $('#tRule').disabled = !CTX.topic;
    const h = $('#tHint');
    h.disabled = !(CTX.hint && G.humanInput && !CTX.hintUsed && !CTX.noHint);
    h.querySelector('small').textContent = CTX.hintFree ? 'gratis' : '−200';
  }
  function showTr() {
    if (!CTX.tr) return;
    const el = $('#taskTr');
    el.innerHTML = `<b>${UI().tr}:</b> ${esc(tr(CTX.tr))}`; el.dataset.hy = '';
    el.hidden = G.trShown; G.trShown = !G.trShown;
    if (G.trShown) el.hidden = false;
  }
  function ruleHTML(topic) {
    const t = D.TOPICS[topic]; if (!t) return '';
    return `<div class="rule" data-hy="${esc(t[S.lang])}"><div class="rule-h">${UI().rule}: ${esc(t.es)}</div><div class="rule-tap">Haz clic para ver la explicación</div></div>`;
  }

  /* ---------------- Teclado en pantalla ---------------- */
  const KB = {
    mode: 'off', onLetter: null, target: null, disabled: new Set(),
    render() {
      const rows = ['QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM', 'ÁÉÍÓÚÜ'];
      let h = rows.map((r, i) => `<div class="kr">${[...r].map(k => `<button class="key ${i === 3 ? 'acc' : ''}" data-k="${k}">${k}</button>`).join('')}${i === 2 ? '<button class="key wide" data-k="BACK" aria-label="Borrar">⌫</button>' : ''}${i === 3 ? '<button class="key wide2" data-k="SPACE">espacio</button>' : ''}</div>`).join('');
      $('#keyboard').innerHTML = h;
      $('#keyboard').onclick = e => {
        const b = e.target.closest('.key'); if (!b || b.disabled) return;
        const k = b.dataset.k;
        if (this.mode === 'letter' && k.length === 1) { this.onLetter && this.onLetter(k); }
        else if (this.mode === 'type' && this.target) {
          const inp = this.target;
          if (k === 'BACK') { const s = inp.selectionStart ?? inp.value.length, en = inp.selectionEnd ?? s; if (s !== en) insertAt(inp, ''); else if (s > 0) { inp.value = inp.value.slice(0, s - 1) + inp.value.slice(s); inp.selectionStart = inp.selectionEnd = s - 1; } inp.focus(); }
          else insertAt(inp, k === 'SPACE' ? ' ' : k.toLowerCase());
        }
      };
    },
    setMode(m, o = {}) {
      this.mode = m; this.onLetter = o.onLetter || null; this.target = o.target || null;
      this.disabled = o.disabled || new Set();
      const kb = $('#keyboard'); kb.className = 'kb-' + m;
      kb.querySelectorAll('.key').forEach(b => {
        const k = b.dataset.k;
        b.disabled = m === 'off' || (m === 'letter' && (k.length > 1 || this.disabled.has(baseOf(k))));
      });
    }
  };
  function insertAt(inp, txt) {
    const s = inp.selectionStart ?? inp.value.length, e = inp.selectionEnd ?? s;
    inp.value = inp.value.slice(0, s) + txt + inp.value.slice(e);
    inp.selectionStart = inp.selectionEnd = s + txt.length; inp.focus();
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { skip(); return; }
    if (KB.mode !== 'letter') return;
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    const k = (e.key || '').toUpperCase();
    if (/^[A-ZÑÁÉÍÓÚÜ]$/.test(k) && !KB.disabled.has(baseOf(k))) { e.preventDefault(); KB.onLetter && KB.onLetter(k); }
  });

  /* ---------------- Entradas del jugador ---------------- */
  const MIC = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  const hasSR = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  function humanOn(on) { G.humanInput = on; updateTools(); }
  function askSpin() {
    return new Promise(res => {
      humanOn(false);
      const z = $('#answer');
      z.innerHTML = `<button class="btn spin" id="btnSpin"><span>GIRAR LA RULETA</span><small>o pulsa la barra espaciadora</small></button>
        ${Board.tiles.length ? '<button class="btn word-btn" id="btnWord">¡Sé la palabra! Decir toda la palabra</button>' : ''}`;
      const ww = $('#wheelWrap'); ww.classList.add('ready');
      const go = () => { document.removeEventListener('keydown', kd); ww.onclick = null; ww.classList.remove('ready'); z.innerHTML = ''; SFX.init(); res(); };
      const kd = e => { if (e.code === 'Space' && !(document.activeElement && document.activeElement.tagName === 'INPUT')) { e.preventDefault(); go(); } };
      $('#btnSpin').onclick = go; ww.onclick = go; document.addEventListener('keydown', kd);
      const wb = $('#btnWord'); if (wb) wb.onclick = () => { document.removeEventListener('keydown', kd); ww.onclick = null; ww.classList.remove('ready'); z.innerHTML = ''; SFX.init(); res('word'); };
    });
  }
  function askText(o = {}) {
    return new Promise(res => {
      humanOn(true);
      const z = $('#answer');
      z.innerHTML = `<div class="ans-text">
        ${o.label ? `<label class="ans-label">${o.label}</label>` : ''}
        <div class="inrow"><input id="ansInput" type="text" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${esc(o.placeholder || 'Escribe aquí…')}">
        ${hasSR ? `<button class="btn icon mic" id="btnMic" title="Responder con la voz">${MIC}</button>` : ''}</div>
        <div class="btnrow"><button class="btn gold" id="btnSend">Responder</button>
        ${o.allowCorrect ? '<button class="btn" id="btnIsOk">La frase es correcta</button>' : ''}
        ${o.allowBack ? '<button class="btn ghost" id="btnBack">Volver</button>' : ''}</div></div>`;
      const inp = $('#ansInput'); inp.value = o.prefill || '';
      KB.setMode('type', { target: inp });
      setTimeout(() => { inp.focus(); inp.selectionStart = inp.selectionEnd = inp.value.length; }, 60);
      const done = v => { KB.setMode('off'); z.innerHTML = ''; humanOn(false); res(v); };
      $('#btnSend').onclick = () => { if (!inp.value.trim()) { inp.focus(); inp.classList.add('shake'); setTimeout(() => inp.classList.remove('shake'), 400); return; } done({ text: inp.value.trim() }); };
      inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#btnSend').click(); } };
      if (o.allowCorrect) $('#btnIsOk').onclick = () => done({ correct: true, text: inp.value.trim() });
      if (o.allowBack) $('#btnBack').onclick = () => done({ back: true });
      if (hasSR) $('#btnMic').onclick = () => dictate(inp, $('#btnMic'));
    });
  }
  function dictate(inp, btn) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return;
    try {
      const r = new SR(); r.lang = 'es-ES'; r.interimResults = true;
      const base = inp.value ? inp.value.trim() + ' ' : '';
      btn.classList.add('rec');
      r.onresult = e => { let t = ''; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; inp.value = base + t; };
      r.onend = r.onerror = () => btn.classList.remove('rec');
      r.start();
    } catch (e) { btn.classList.remove('rec'); }
  }
  function askChoice(opts, label, timerSec) {
    return new Promise(res => {
      humanOn(true);
      const z = $('#answer');
      z.innerHTML = `<div class="ans-choice">${label ? `<label class="ans-label">${label}</label>` : ''}
        <div class="choices">${opts.map((o, i) => `<button class="btn choice" data-i="${i}"><b>${'ABCD'[i]}</b>${esc(o)}</button>`).join('')}</div>
        ${timerSec ? '<div class="qtimer"><i></i></div>' : ''}</div>`;
      let t;
      const done = i => { clearTimeout(t); z.innerHTML = ''; humanOn(false); document.removeEventListener('keydown', kd); res(i); };
      z.querySelectorAll('.choice').forEach(b => b.onclick = () => done(+b.dataset.i));
      const kd = e => { const i = 'abcd'.indexOf((e.key || '').toLowerCase()); const j = '1234'.indexOf(e.key); const k = i >= 0 ? i : j; if (k >= 0 && k < opts.length && !(document.activeElement && document.activeElement.tagName === 'INPUT')) done(k); };
      document.addEventListener('keydown', kd);
      if (timerSec) { const bar = z.querySelector('.qtimer i'); bar.style.transition = `width ${timerSec}s linear`; requestAnimationFrame(() => requestAnimationFrame(() => bar.style.width = '0%')); t = setTimeout(() => done(-1), timerSec * 1000); }
    });
  }
  function askTF() {
    return new Promise(res => {
      humanOn(true);
      const z = $('#answer');
      z.innerHTML = `<div class="ans-choice"><label class="ans-label">¿La frase está bien construida?</label><div class="choices two"><button class="btn choice ok" id="bV"><b>V</b>Verdadero</button><button class="btn choice bad" id="bF"><b>F</b>Falso</button></div></div>`;
      const done = v => { z.innerHTML = ''; humanOn(false); res(v); };
      $('#bV').onclick = () => done(true); $('#bF').onclick = () => done(false);
    });
  }
  function askOrder(chips, label, inLine) {
    return new Promise(res => {
      humanOn(true);
      const z = $('#answer');
      z.innerHTML = `<div class="ans-order"><label class="ans-label">${label || 'Pulsa las palabras en orden o arrástralas'}</label>
        <div class="ord-line" id="ordLine"></div><div class="ord-pool" id="ordPool"></div>
        <div class="btnrow"><button class="btn gold" id="ordOk">Comprobar</button><button class="btn ghost" id="ordReset">Empezar de nuevo</button></div></div>`;
      const line = $('#ordLine'), pool = $('#ordPool'), box = z.querySelector('.ans-order');
      const mk = (txt, i) => { const c = document.createElement('button'); c.className = 'chip'; c.textContent = txt; c.dataset.i = i; c.draggable = true; return c; };
      const all = chips.map(mk);
      all.forEach(c => (inLine ? line : pool).appendChild(c));
      const refresh = () => { $('#ordOk').disabled = pool.children.length > 0; line.classList.toggle('empty', !line.children.length); };
      box.addEventListener('click', e => {
        const c = e.target.closest('.chip'); if (!c || c._dragged) { if (c) c._dragged = false; return; }
        if (c.parentElement === pool) line.appendChild(c); else pool.appendChild(c);
        SFX.flip(); refresh();
      });
      let drag = null;
      box.addEventListener('dragstart', e => { const c = e.target.closest('.chip'); if (!c) return; drag = c; c.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', c.dataset.i); } catch (er) { } });
      box.addEventListener('dragend', () => { if (drag) { drag.classList.remove('dragging'); drag._dragged = false; } drag = null; refresh(); });
      [line, pool].forEach(zone => {
        zone.addEventListener('dragover', e => {
          if (!drag) return; e.preventDefault();
          const after = [...zone.querySelectorAll('.chip:not(.dragging)')].find(ch => { const r = ch.getBoundingClientRect(); return e.clientY < r.top + r.height / 2 ? true : (e.clientY < r.bottom && e.clientX < r.left + r.width / 2); });
          if (after) zone.insertBefore(drag, after); else zone.appendChild(drag);
        });
        zone.addEventListener('drop', e => { e.preventDefault(); refresh(); });
      });
      $('#ordReset').onclick = () => { all.forEach(c => pool.appendChild(c)); refresh(); };
      $('#ordOk').onclick = () => { if (pool.children.length) return; const arr = [...line.children].map(c => c.textContent); z.innerHTML = ''; humanOn(false); res(arr); };
      refresh();
    });
  }

  /* ---------------- Resultado, reglas y niveles ---------------- */
  let fbToken = 0;
  function showFeedback(o) {
    return new Promise(res => {
      const tok = ++fbToken;
      const f = $('#feedback');
      const cls = o.ok === true ? 'ok' : o.ok === 'partial' ? 'part' : 'bad';
      const ic = o.ok === true ? '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 12l5 5L19 7" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/></svg>'
        : o.ok === 'partial' ? '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 6v8M12 18v.5" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/></svg>'
          : '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
      f.className = 'fb ' + cls;
      f.innerHTML = `<div class="fb-head">${ic}<span>${esc(o.title)}</span></div>${(o.lines || []).join('')}${o.ok !== true && o.topic ? ruleHTML(o.topic) : ''}
        <div class="btnrow"><button class="btn gold" id="fbCont">${UI().cont}</button></div>`;
      f.hidden = false;
      f.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      const fin = () => { if (tok !== fbToken) return; fbToken++; f.hidden = true; f.innerHTML = ''; document.removeEventListener('keydown', kd); res(); };
      const kd = e => { if (e.key === 'Enter' && !(document.activeElement && document.activeElement.tagName === 'INPUT')) { e.preventDefault(); fin(); } };
      $('#fbCont').onclick = fin;
      setTimeout(() => document.addEventListener('keydown', kd), 300);
      if (o.auto) setTimeout(fin, o.auto);
    });
  }
  const line = (label, txt, cls, hy) => `<div class="fb-line ${cls || ''}"${hy ? ` data-hy="${esc(hy)}"` : ''}><span>${label}</span> ${txt}</div>`;
  const warnLine = e => line('·', esc(e.es), 'warn', e[S.lang]);
  function record(topic, ok, entry) {
    const s = G.stats[topic] || (G.stats[topic] = { ok: 0, total: 0 }); s.total++;
    G.total++;
    if (ok) { s.ok++; G.ok++; G.streak++; G.bestStreak = Math.max(G.bestStreak, G.streak); G.okRow++; G.badRow = 0; }
    else { G.streak = 0; G.badRow++; G.okRow = 0; if (entry) G.mistakes.push(Object.assign({ topic }, entry)); }
    if (G.okRow >= 4 && G.level < 3) { G.level++; G.okRow = 0; G.levelUp = true; setLevelBadge(); }
    if (G.badRow >= 3 && G.level > 1) { G.level--; G.badRow = 0; setLevelBadge(); }
  }
  async function checkLevel() {
    if (!G.levelUp) return;
    G.levelUp = false; SFX.fanfare(); celebrate('razmik', true);
    await hostSay('levelUp', { n: G.level });
  }
  function gainFor(p, stake, frac) {
    if (stake.practice) return 0;
    if (stake.doble) return frac >= 0.99 ? Math.max(400, Math.min(p.score, 1500)) : frac > 0 ? 200 : 0;
    return Math.round(((stake.value || 0) * frac) / 10) * 10;
  }
  // Resultado de Raz: puntos, celebración, explicación
  async function award(stake, frac, topic, fb) {
    const p = PL.razmik;
    const ok = frac >= 0.99, part = !ok && frac > 0;
    record(topic, ok || frac >= 0.75, ok ? null : { q: fb.q || '', you: fb.you || '', right: fb.right || '' });
    let gain = gainFor(p, stake, frac);
    if (ok && G.gold) { gain *= 3; G.gold = false; }
    if (ok) { SFX.ding(); celebrate('razmik', gain >= 500 || G.streak >= 3); await hostSay(G.streak >= 3 ? 'impress' : 'correct'); }
    else if (part) { SFX.coin(); expr('razmik', 'think'); await hostSay(fb.tilde ? 'tilde' : 'almost'); }
    else { SFX.buzz(); sad('razmik'); await hostSay('wrong'); }
    if (gain) addPoints(p, gain);
    if (ok && stake.prize) await givePrize(p);
    if (ok && stake.superp) await givePrize(p, D.SUPERPRIZE);
    const lines = [];
    if (fb.you && !ok) lines.push(line(UI().yourAns + ':', `<span class="strike">${esc(fb.you)}</span>`));
    if (fb.right) lines.push(line(UI().correctIs + ':', `<b>${esc(fb.right)}</b>`, 'good'));
    (fb.extra || []).forEach(x => lines.push(x));
    await showFeedback({ ok: ok ? true : part ? 'partial' : false, title: ok ? '¡Correcto!' + (gain ? ` +${gain}` : '') : part ? `Casi${gain ? ' · +' + gain : ''}` : 'Incorrecto', lines, topic, auto: ok ? 2600 : 0 });
    await checkLevel();
    if (ok && G.streak > 0 && G.streak % 3 === 0) {
      SFX.fanfare(); crowdCheer(); Confetti.burst(120, 600, 300);
      await eventBanner('¡RACHA DE CAMPEÓN!'); await hostSay('evStreak'); addPoints(p, 500);
    }
    return frac >= 0.75;
  }

  /* ---------------- Ruleta: turno y sectores ---------------- */
  async function spinFor(p) {
    if (p.human) { await hostSay('spinR'); if (await askSpin() === 'word') return { t: 'word' }; } else await sleep(450);
    gesture(p.id, 'spin', 900);
    SFX.whoosh();
    const sec = await Wheel.spin(p.human ? 5200 : 3300, p.human, p.human);
    const f = $('#flash'); f.textContent = Wheel.sectorName(sec); f.className = 'show t-' + sec.t;
    setTimeout(() => f.className = '', 1700);
    if (sec.t === 'bank') SFX.bankrupt(); else if (sec.t === 'lose') SFX.buzz(); else if (sec.t === 'pts') SFX.ding(); else SFX.sting();
    await sleep(450);
    return sec;
  }

  /* ---------------- Premios, sorpresas y penalti ---------------- */
  async function givePrize(p, prize) {
    prize = prize || rand(D.PRIZES);
    const sc = $('#suitcase'); sc.classList.add('open');
    SFX.fanfare(); await sleep(800);
    const card = $('#prizeCard');
    card.innerHTML = `<div class="pc-in"><div class="pc-k">${esc(p.name)} gana</div>${A.icon(prize.icon, 86)}<div class="pc-name">${esc(prize.es)}</div></div>`;
    card.classList.add('show'); Confetti.burst(90, 940, 520); celebrate(p.id, false);
    await say('host', fmt(H.prize.es, { p: prize.es }), { ru: fmt(H.prize.ru, { p: prize.ru }), hy: fmt(H.prize.hy, { p: prize.hy }) });
    p.prizes.push(prize); renderVitrina();
    await sleep(900);
    card.classList.remove('show'); sc.classList.remove('open');
  }
  async function surprise(p, board) {
    await hostSay('sorpresa');
    const kind = rand(board ? ['publico', 'relampago', 'maletin', 'letra'] : ['publico', 'relampago', 'maletin']);
    if (kind === 'publico') { crowdCheer(); SFX.applause(0.5); await hostSay('giftPublic'); addPoints(p, 300); }
    else if (kind === 'maletin') await givePrize(p);
    else if (kind === 'letra') {
      await hostSay('pista');
      const hb = Board.hiddenBases(); if (hb.length > 1) { const n = Board.reveal(rand(hb)); addPoints(p, 100 * n); await sleep(400 + n * 260); }
    } else {
      await hostSay('lightning');
      const f = pick(D.FILL); const opts = mcOptions(f);
      let ok;
      if (p.human) {
        const i = await askChoice(opts, `<span class="q-inline">${fillHTML(f)}</span>`, 12);
        ok = i >= 0 && norm(opts[i]) === norm(f.a[0]);
        record(f.topic, ok, ok ? null : { q: D.fillBlank(f.s, '___'), you: i >= 0 ? opts[i] : '—', right: D.fillBlank(f.s, f.a[0]) });
      } else {
        await sleep(900); ok = Math.random() > S.oppErr * 0.8;
        await say(p.id, ok ? f.a[0] : f.w);
      }
      if (ok) { SFX.ding(); await hostSay(p.human ? 'correct' : 'oppRight', { name: p.name }); addPoints(p, 400); }
      else { SFX.buzz(); await say('host', fmt(H.notQuite.es, { a: D.fillBlank(f.s, f.a[0]) }), { ru: fmt(H.notQuite.ru, { a: D.fillBlank(f.s, f.a[0]) }), hy: fmt(H.notQuite.hy, { a: D.fillBlank(f.s, f.a[0]) }) }); }
    }
  }
  async function penalty(p) {
    await hostSay('desafio'); SFX.whistle();
    const f = pick(D.FILL); const opts = mcOptions(f);
    const pen = $('#penalty');
    pen.innerHTML = `<div class="pen-card"><div class="pen-title">Desafío futbolístico · ${esc(p.name)}</div>
      <div class="pen-q">${fillHTML(f)}</div><div class="pen-opts" id="penOpts"></div>
      <div class="pen-goal">${A.goal()}<div class="zones" id="penZones"><button data-z="0">Izquierda</button><button data-z="1">Centro</button><button data-z="2">Derecha</button></div></div>
      <div class="pen-msg" id="penMsg"></div></div>`;
    pen.classList.add('show');
    let ok;
    if (p.human) {
      ok = await new Promise(res => {
        const box = $('#penOpts');
        box.innerHTML = opts.map((o, i) => `<button class="btn choice" data-i="${i}"><b>${'ABC'[i]}</b>${esc(o)}</button>`).join('') + '<div class="qtimer"><i></i></div>';
        const bar = box.querySelector('.qtimer i'); bar.style.transition = 'width 12s linear';
        requestAnimationFrame(() => requestAnimationFrame(() => bar.style.width = '0%'));
        const t = setTimeout(() => fin(-1), 12000);
        const fin = i => { clearTimeout(t); box.innerHTML = i >= 0 ? `<div class="pen-chosen">${esc(opts[i])}</div>` : '<div class="pen-chosen">⏱</div>'; res(i >= 0 && norm(opts[i]) === norm(f.a[0])); };
        box.querySelectorAll('.choice').forEach(b => b.onclick = () => fin(+b.dataset.i));
      });
      record(f.topic, ok, ok ? null : { q: D.fillBlank(f.s, '___'), you: '', right: D.fillBlank(f.s, f.a[0]) });
    } else {
      await sleep(1100); ok = Math.random() > S.oppErr * 0.7;
      $('#penOpts').innerHTML = `<div class="pen-chosen">${esc(ok ? f.a[0] : f.w)}</div>`;
    }
    const msg = $('#penMsg');
    if (!ok) {
      SFX.buzz(); msg.innerHTML = `${esc(H.noShot.es)}<br><b>${esc(D.fillBlank(f.s, f.a[0]))}</b>`;
      await hostSay('noShot'); await sleep(1400); pen.classList.remove('show'); return;
    }
    SFX.ding(); msg.textContent = '¡Correcto! Elige dónde chutar.';
    const zone = p.human ? await new Promise(res => { const zs = $('#penZones'); zs.classList.add('on'); zs.querySelectorAll('button').forEach(b => b.onclick = () => { zs.classList.remove('on'); res(+b.dataset.z); }); }) : (await sleep(700), rand([0, 1, 2]));
    const keeperZ = Math.random() < 0.36 ? zone : rand([0, 1, 2].filter(z => z !== zone));
    const ball = pen.querySelector('#ball'), keeper = pen.querySelector('#keeper');
    const BX = [-170, 0, 170];
    SFX.kick();
    ball.style.transform = `translate(${BX[zone]}px, -215px) scale(.62)`;
    keeper.style.transform = keeperZ === 1 ? 'translate(0px,-14px)' : `translate(${keeperZ === 0 ? -120 : 120}px, 30px) rotate(${keeperZ === 0 ? -62 : 62}deg)`;
    await sleep(750);
    if (zone !== keeperZ) {
      msg.innerHTML = '<span class="gol">¡GOOOL!</span>'; SFX.applause(0.7); Confetti.burst(160, 600, 300); celebrate(p.id, true);
      await hostSay('gol'); addPoints(p, 500);
    } else {
      msg.textContent = '¡Parada del portero! +100 por la respuesta.'; SFX.buzz(); sad(p.id);
      await hostSay('saved'); addPoints(p, 100);
    }
    await sleep(900); pen.classList.remove('show');
  }

  /* ---------------- Ronda de tablero ---------------- */
  function puzzleFromFill(f) {
    return { answer: f.a[0].toUpperCase(), wrong: f.w.toUpperCase(), html: fillHTML(f), listen: f.s.replace('___', '…'), tr: { ru: f.ru, hy: f.hy }, topic: f.topic, full: D.fillBlank(f.s, f.a[0]) };
  }
  function checkSolve(text, pz) {
    const a = norm(pz.answer), t = norm(text);
    if (a === t) return 'exact';
    if (deacc(a) === deacc(t)) return 'accent';
    return false;
  }
  const LETTER_NAMES = { 'uve doble': 'W', 'doble uve': 'W', 'i griega': 'Y', 'be larga': 'B', a: 'A', be: 'B', ce: 'C', de: 'D', e: 'E', efe: 'F', ge: 'G', hache: 'H', i: 'I', jota: 'J', ka: 'K', ele: 'L', eme: 'M', ene: 'N', 'eñe': 'Ñ', o: 'O', pe: 'P', cu: 'Q', erre: 'R', ere: 'R', ese: 'S', te: 'T', u: 'U', uve: 'V', equis: 'X', ye: 'Y', zeta: 'Z', ceta: 'Z' };
  function letterFromSpeech(t) {
    t = norm(t).replace(/^(la |letra |la letra |quiero la |digo la )+/, '').trim();
    for (const k of Object.keys(LETTER_NAMES)) if (t === k || t.startsWith(k + ' ')) return LETTER_NAMES[k];
    const w = t.split(' ')[0];
    if (LETTER_NAMES[w]) return LETTER_NAMES[w];
    if (/^[a-zñáéíóú]$/.test(w)) return baseOf(w.toUpperCase());
    return null;
  }
  async function humanBoardAction(guessed) {
    while (true) {
      const a = await new Promise(res => {
        humanOn(true);
        const z = $('#answer');
        z.innerHTML = `<div class="ans-board pick-letter"><div class="pl-big">¡Di una letra!</div>
          <div class="ans-label">Elige una letra del alfabeto${hasSR ? ' o dila en voz alta con el micrófono' : ''}:</div>
          <div class="abc">${[...'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'].map(L => `<button class="abc-k" data-l="${L}" ${guessed.has(L) ? 'disabled' : ''}>${L}</button>`).join('')}</div>
          <div class="btnrow">${hasSR ? `<button class="btn" id="btnSayLetter">${MIC} Decir la letra</button>` : ''}<button class="btn gold" id="btnSolve">¡Sé la palabra! Decir toda la palabra</button></div></div>`;
        const fin = v => { KB.setMode('off'); z.innerHTML = ''; humanOn(false); res(v); };
        KB.setMode('letter', { disabled: guessed, onLetter: L => fin({ type: 'letter', L }) });
        $('#btnSolve').onclick = () => fin({ type: 'open' });
        z.querySelectorAll('.abc-k').forEach(b => b.onclick = () => fin({ type: 'letter', L: b.dataset.l }));
        if (hasSR) $('#btnSayLetter').onclick = () => {
          const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
          const btn = $('#btnSayLetter');
          try {
            const r = new SR(); r.lang = 'es-ES'; r.maxAlternatives = 3;
            btn.classList.add('rec');
            r.onresult = e => {
              const alts = [...e.results[0]].map(x => x.transcript);
              const L = alts.map(letterFromSpeech).find(Boolean);
              if (L) fin({ type: 'letter', L }); else flash(`No he entendido «${alts[0]}». Prueba otra vez o pulsa la letra.`);
            };
            r.onend = r.onerror = () => btn && btn.classList.remove('rec');
            r.start();
          } catch (er) { btn.classList.remove('rec'); }
        };
      });
      if (a.type === 'open') {
        const r = await askText({ label: 'Escribe toda la palabra', placeholder: 'Palabra…', allowBack: true });
        if (r.back) continue;
        return { type: 'solve', text: r.text };
      }
      if (guessed.has(baseOf(a.L))) { await hostSay('letterUsed'); continue; }
      return a;
    }
  }
  async function aiBoardAction(p, pz, guessed) {
    await sleep(500); expr(p.id, 'think', 1400); gesture(p.id, 'think', 1400);
    await sleep(700);
    const hidden = Board.hiddenBases();
    if ((Board.openRatio() >= 0.55 || hidden.length <= 2) && Math.random() < 0.7) {
      const right = Math.random() > Math.min(0.85, S.oppErr * 1.1);
      const text = right ? pz.answer : pz.wrong;
      await say(p.id, `¡Quiero resolver! Es «${text.toLowerCase()}».`);
      return { type: 'solve', text };
    }
    const FREQ = 'EAOSRNIDLCTUMPBGVYQHFZJÑX';
    let L;
    if (hidden.length && Math.random() < 0.32) L = rand(hidden);
    else L = [...FREQ].find(c => !guessed.has(c) && !Board.hasBase(c)) || rand(hidden);
    await say(p.id, rand([`¡La ${L}!`, `Quiero la ${L}.`, `Mmm... ¿la ${L}?`, `Digo la ${L}.`]));
    return { type: 'letter', L };
  }
  async function solved(p, pz, bonus) {
    Board.revealAll();
    await sleep(500);
    celebrate(p.id, true); SFX.fanfare();
    await hostSay('solved', { w: pz.answer.toLowerCase() });
    if (bonus) addPoints(p, bonus);
    if (pz.full || pz.tr) {
      await showFeedback({ ok: true, title: `${p.name} resuelve el tablero`, lines: [pz.full ? line('Frase:', `<b>${esc(pz.full)}</b>`, 'good') : ''], auto: 3200 });
    }
  }
  async function handleSolve(p, text, pz, value) {
    const m = checkSolve(text, pz);
    if (m && (p.human || m === 'exact')) {
      if (p.human) record(pz.topic, true);
      if (m === 'accent') await hostSay('tilde');
      await solved(p, pz, value + 100 * Board.tiles.filter(t => !t.open).length + (m === 'exact' ? 300 : 0));
      return 'solved';
    }
    SFX.buzz(); sad(p.id);
    await hostSay('wrong');
    if (p.human) { record(pz.topic, false, { q: pz.listen, you: text, right: pz.answer.toLowerCase() }); return 'next'; }
    // Raz puede corregir al rival
    setActive('razmik');
    await hostSay('canFix');
    const variants = [text.toUpperCase()]; for (let k = 0; k < 12; k++) variants.push(mutateWord(pz.answer));
    const opts = shuffle(uniqNorm([pz.answer, ...variants]).slice(0, 4));
    const ci = await askChoice(opts, `Corrige a ${p.name}: ¿cuál es la palabra correcta?`);
    const r = { text: ci >= 0 ? opts[ci] : '' };
    if (true) {
      const m2 = r.text && checkSolve(r.text, pz);
      if (m2) { record(pz.topic, true); G.corrections++; await hostSay('fixOk'); await solved(PL.razmik, pz, 500); return 'solved'; }
      SFX.buzz(); record(pz.topic, false, { q: pz.listen, you: r.text, right: '' }); await hostSay('wrong');
    }
    setActive(p.id);
    return 'next';
  }
  async function boardSector(p, sec, pz, guessed) {
    switch (sec.t) {
      case 'word': {
        const r = await askText({ label: 'Escribe toda la palabra', placeholder: 'Palabra…' });
        return handleSolve(p, r.text, pz, 500);
      }
      case 'lose': sad(p.id); await hostSay('lose'); return 'next';
      case 'bank': sad(p.id); await hostSay('bank'); setScore(p, Math.min(p.score, p.roundStart)); return 'next';
      case 'pista': {
        await hostSay('pista');
        const hb = Board.hiddenBases();
        if (hb.length > 1) { const L = rand(hb); guessed.add(L); const n = Board.reveal(L); addPoints(p, 100 * n); await sleep(300 + n * 260); }
        return 'again';
      }
      case 'sorpresa': await surprise(p, true); return 'again';
      case 'desafio': await penalty(p); return 'again';
      case 'super': {
        await hostSay('super');
        let text;
        if (p.human) { const r = await askText({ label: '¡Superpremio! Escribe la respuesta completa', placeholder: 'Respuesta…' }); text = r.text; }
        else { await sleep(900); const right = Math.random() < (Board.openRatio() > 0.45 ? 0.55 : 0.25); text = right ? pz.answer : pz.wrong; await say(p.id, `Creo que es «${text.toLowerCase()}».`); }
        const m = checkSolve(text, pz);
        if (m && (p.human || m === 'exact')) {
          if (p.human) record(pz.topic, true);
          await solved(p, pz, 2000); await givePrize(p, D.SUPERPRIZE); return 'solved';
        }
        SFX.buzz(); sad(p.id); await hostSay('wrong');
        if (p.human) record(pz.topic, false, { q: pz.listen, you: text, right: '' });
        return 'next';
      }
      default: {
        const value = sec.t === 'pts' ? sec.v : sec.t === 'premio' ? 300 : 500;
        if (sec.t === 'doble') await hostSay('doble'); else if (sec.t === 'premio') await hostSay('premio'); else if (!sec.quiet) await hostSay('sectorPts', { v: value });
        let act;
        if (p.human) { setCtx(Object.assign({}, CTX, { hintUsed: false })); await hostSay('askLetter'); act = await humanBoardAction(guessed); G.named = true; }
        else act = await aiBoardAction(p, pz, guessed);
        if (act.type === 'letter') {
          const L = baseOf(act.L); guessed.add(L);
          const n = Board.reveal(L);
          if (n > 0) {
            await sleep(250 + n * 260);
            SFX.ding(); expr(p.id, 'smile');
            await say('host', fmt(H.letterYes.es, { n, L }), { ru: fmt(H.letterYes.ru, { n, L }), hy: fmt(H.letterYes.hy, { n, L }) });
            addPoints(p, sec.t === 'doble' ? Math.max(400, Math.min(p.score, 1500)) : value * n);
            if (sec.t === 'premio') await givePrize(p);
            if (Board.done()) { if (p.human) record(pz.topic, true); await solved(p, pz, 300); return 'solved'; }
            return 'again';
          }
          SFX.buzz(); sad(p.id);
          await say('host', fmt(H.letterNo.es, { L }), { ru: fmt(H.letterNo.ru, { L }), hy: fmt(H.letterNo.hy, { L }) });
          return 'next';
        }
        return handleSolve(p, act.text, pz, value);
      }
    }
  }
  async function runBoard(pz, start, title, guessedIn) {
    const guessed = guessedIn || new Set();
    SEC.pz = pz; SEC.guessed = guessed;
    showMain();
    setTask(title, pz.football ? null : pz.topic, `${pz.football ? '<div class="q-label">Palabra de fútbol:</div>' : ''}<div class="q-main">${pz.html}</div><div class="q-sub">Gira la ruleta, di letras o resuelve la palabra.</div>`);
    setCtx({ tr: pz.tr, listen: pz.listen, topic: pz.topic, hint: boardHint(guessed) });
    await say('host', pz.listen, pz.tr);
    let cur = start, turns = 0, first = true;
    while (true) {
      if (++turns > 26) { Board.revealAll(); await hostSay('roundEnd'); return null; }
      const p = PL[TURN[cur]];
      if (first) {
        await maybeEvent(turns);
        if (G.redCard === p.id) { G.redCard = null; await hostSay('evRedSkip', { name: p.name }); cur = (cur + 1) % 3; continue; }
        setCtx({ tr: pz.tr, listen: pz.listen, topic: pz.topic, hint: boardHint(guessed) });
      }
      setActive(p.id);
      if (first) await hostSay(p.human ? 'turnR' : 'turnO', { name: p.name });
      first = false;
      if (p.human) {
        // Raz: primero una pregunta; solo con respuesta correcta abre una letra
        const item = pickFor('palabra');
        prepare('palabra', item, title);
        await say('host', CTX.listen, CTX.tr);
        const ok = await humanTask('palabra', item, { value: 100 * G.level });
        showMain();
        setTask(title, null, `<div class="q-label">Palabra de fútbol:</div><div class="q-main">${pz.html}</div><div class="q-sub">Tu respuesta fue correcta: gira la ruleta y elige una letra.</div>`);
        setCtx({ tr: pz.tr, listen: pz.listen, topic: pz.topic, hint: boardHint(guessed) });
        if (!ok) { await hostSay('noSpin'); cur = (cur + 1) % 3; first = true; continue; }
      }
      const sec = await spinFor(p);
      const r = await boardSector(p, sec, pz, guessed);
      if (r === 'solved') return p;
      if (r === 'next') { cur = (cur + 1) % 3; first = true; }
      else { await hostSay(p.human ? 'againQ' : 'again', { name: p.name }); }
    }
  }

  /* ---------------- Frase secreta, eventos y tiradas ganadas ---------------- */
  const SEC = { pz: null, guessed: new Set() };
  function pickSecret() {
    const ok = x => S.topics.includes(x.topic) && !G.used.has('s' + x.p);
    let pool = D.SECRETS.filter(x => ok(x) && x.lvl <= G.level);
    if (!pool.length) pool = D.SECRETS.filter(ok);
    if (!pool.length) pool = D.SECRETS.filter(x => !G.used.has('s' + x.p));
    if (!pool.length) pool = D.SECRETS;
    const f = rand(pool); G.used.add('s' + f.p);
    return { answer: f.p, wrong: f.w, html: esc(f.clue), listen: f.clue, tr: { ru: f.ru, hy: f.hy }, topic: f.topic, full: sentenceOf(f.p.toLowerCase(), false) };
  }
  function mutateWord(w) {
    const pos = [...w].map((c, i) => i).filter(i => w[i] !== ' ');
    const i = rand(pos); const vowels = 'AEIOU'.replace(baseOf(w[i]), '');
    return w.slice(0, i) + rand([...vowels]) + w.slice(i + 1);
  }
  function pickFootball(minLen) {
    const ok = x => !G.used.has('w' + x[0]) && x[0].replace(/ /g, '').length >= (minLen || 0);
    let pool = D.FOOTBALL.filter(x => ok(x) && x[4] <= G.level);
    if (!pool.length) pool = D.FOOTBALL.filter(ok);
    if (!pool.length) pool = D.FOOTBALL.filter(x => x[0].replace(/ /g, '').length >= (minLen || 0));
    const f = rand(pool); G.used.add('w' + f[0]);
    return { answer: f[0], wrong: mutateWord(f[0]), html: esc(f[1]), listen: f[1], tr: { ru: f[2], hy: f[3] }, topic: 'concord', full: f[0].charAt(0) + f[0].slice(1).toLowerCase(), football: true };
  }
  // Palabra principal: siempre visible en la pantalla
  function showMain() {
    if (!SEC.pz) return;
    setScreen('PALABRA PRINCIPAL');
    Board.set(SEC.pz.answer);
    SEC.guessed.forEach(L => Board.tiles.filter(t => t.base === L).forEach(t => { t.open = true; t.el.classList.add('open'); }));
    setClue(`<span class="clue-k">Palabra principal:</span> ${SEC.pz.html}`);
  }
  // Raz acierta → abre una letra de la palabra principal
  async function openLetter() {
    if (!SEC.pz) return;
    const p = PL.razmik;
    showMain(); setActive('razmik');
    setCtx({ tr: SEC.pz.tr, listen: SEC.pz.listen, topic: SEC.pz.topic, hint: boardHint(SEC.guessed) });
    await hostSay('letterBonus');
    const r = await boardSector(p, { t: 'pts', v: 100, quiet: true }, SEC.pz, SEC.guessed);
    if (r === 'solved' || Board.done()) { await sleep(400); loadSecret(); await hostSay('secretNew'); }
  }
  function loadSecret() {
    SEC.pz = pickFootball(); SEC.guessed = new Set();
    Board.set(SEC.pz.answer);
    setScreen('PALABRA PRINCIPAL');
    setClue(`<span class="clue-k">Palabra principal:</span> ${SEC.pz.html}`);
  }
  function boardHint(guessed) {
    return () => {
      const hb = Board.hiddenBases(); if (hb.length < 2) return 'Ya casi está: ¡intenta resolver!';
      const L = rand(hb); guessed.add(L); Board.reveal(L);
      KB.setMode('letter', { disabled: guessed, onLetter: KB.onLetter });
      return `Abrimos la letra ${L}.`;
    };
  }
  async function earnedSpin(p) {
    showMain();
    await hostSay(p.human ? 'spinEarnedR' : 'spinEarnedO', { name: p.name });
    setActive(p.id);
    setCtx({ tr: SEC.pz.tr, listen: SEC.pz.listen, topic: SEC.pz.topic, hint: boardHint(SEC.guessed) });
    const max = p.human ? 1 : 2;
    G.named = false;
    let solvedNow = false;
    for (let k = 0; k < max; k++) {
      const sec = await spinFor(p);
      const r = await boardSector(p, sec, SEC.pz, SEC.guessed);
      if (r === 'solved') { solvedNow = true; break; }
      if (r !== 'again') break;
      if (k < max - 1) await hostSay('again', { name: p.name });
    }
    // Una respuesta correcta siempre da derecho a nombrar una letra
    if (p.human && !G.named && !solvedNow && Board.hiddenBases().length) {
      await hostSay('letterBonus');
      const r = await boardSector(p, { t: 'pts', v: 100, quiet: true }, SEC.pz, SEC.guessed);
      if (r === 'solved') solvedNow = true;
    }
    if (solvedNow) { await sleep(400); loadSecret(); await hostSay('secretNew'); }
  }
  function eventBanner(txt) { SFX.sting(); return showBanner(txt, 'Momento especial', null, 2300); }
  let lastEvent = -9;
  async function maybeEvent(turn) {
    if (turn - lastEvent < 2 || Math.random() > 0.3) return;
    lastEvent = turn;
    const canMystery = SEC.pz && Board.tiles.length && Board.hiddenBases().length > 2;
    const k = rand(['coach', 'gold', 'red', 'fans', 'var', ...(canMystery ? ['mystery'] : [])]);
    if (k === 'coach') { await eventBanner('LLAMADA DEL ENTRENADOR'); SFX.ding(); await hostSay('evCoach'); G.freeHint = true; }
    else if (k === 'gold') { await eventBanner('MINUTO DE ORO'); await hostSay('evGold'); G.gold = true; }
    else if (k === 'red') { const o = PL[rand(['alejandro', 'diego'])]; await eventBanner('TARJETA ROJA'); sad(o.id); await hostSay('evRed', { name: o.name }); G.redCard = o.id; }
    else if (k === 'fans') {
      await eventBanner('¡RAZ! ¡RAZ! ¡RAZ!'); crowdCheer(); SFX.applause(0.7); celebrate('razmik', false);
      await say('host', '¡Raz! ¡Raz! ¡Raz!', { ru: 'Раз! Раз! Раз!', hy: 'Ռազ։ Ռազ։ Ռազ։' });
      await hostSay('evFans'); addPoints(PL.razmik, 200);
    } else if (k === 'mystery') {
      await eventBanner('LETRA MISTERIOSA'); await hostSay('evMystery');
      const L = rand(Board.hiddenBases()); SEC.guessed.add(L); Board.reveal(L); SFX.ding(); await sleep(900);
    } else {
      await eventBanner('VAR'); await hostSay('evVar');
      const c = pick(D.CORR);
      const item = c.fromFill && Math.random() < 0.4 ? Object.assign({}, c, { sentence: c.fixes[0], ok: true }) : c;
      setActive('razmik');
      setTask('VAR · revisión', item.topic, `<div class="q-main quote">«${esc(item.sentence)}»</div>`);
      setCtx({ tr: { ru: item.ru, hy: item.hy }, listen: item.sentence, topic: item.topic });
      const i = await askChoice(['La frase es correcta', 'La frase tiene un error'], '¿Qué dice el VAR? Tienes 10 segundos', 10);
      const ok = i >= 0 && (i === 0) === item.ok;
      record(item.topic, ok, ok ? null : { q: item.sentence, you: i === 0 ? 'Correcta' : 'Con error', right: item.ok ? item.sentence : item.fixes[0] });
      if (ok) { SFX.ding(); celebrate('razmik', false); addPoints(PL.razmik, 300); } else SFX.buzz();
      await showFeedback({ ok, title: ok ? 'VAR: ¡decisión correcta! +300' : 'VAR: decisión incorrecta', lines: [line(UI().correctIs + ':', `<b>${esc(item.ok ? item.sentence : item.fixes[0])}</b>`, 'good')], topic: item.topic, auto: ok ? 2200 : 0 });
      clearTask();
      if (ok) await openLetter();
    }
  }
  function firstWords(s, n) { return s.split(' ').slice(0, n).join(' '); }
  function diffWords(wrong, right) { const rs = new Set(norm(right).split(' ')); return norm(wrong).split(' ').filter(w => !rs.has(w)); }

  // Construye la tarjeta de la tarea y su contexto
  function prepare(type, item, roundTitle) {
    const T = roundTitle;
    if (type === 'palabra') {
      setTask(T, item.topic, `<div class="q-main">${fillHTML(item)}</div><div class="q-sub">Escribe la palabra que falta.</div>`);
      setCtx({ tr: { ru: item.ru, hy: item.hy }, listen: item.s.replace('___', '…'), topic: item.topic, hint: () => `Empieza por: «${item.a[0].slice(0, Math.ceil(item.a[0].length / 2))}…»` });
    } else if (type === 'tiempo') {
      setTask(T, item.topic, `<div class="q-main">${fillHTML(item)}</div><div class="q-sub">Elige el tiempo y escribe la forma correcta.</div>`);
      setCtx({ tr: { ru: item.ru, hy: item.hy }, listen: item.s.replace('___', '…'), topic: item.topic, hint: () => `Empieza por: «${item.a[0].slice(0, Math.ceil(item.a[0].length / 2))}…»` });
    } else if (type === 'order') {
      const mixed = shuffle(item.chips);
      setTask(T, item.topic, `<div class="q-main">Ordena las palabras:</div><div class="chips-static">${mixed.map(c => `<span>${esc(c)}</span>`).join('')}</div>`);
      const first = item.chips.find(c => norm(item.a[0]).startsWith(norm(c))) || item.chips[0];
      setCtx({ tr: { ru: item.ru, hy: item.hy }, listen: null, topic: item.topic, hint: () => `La frase empieza con: «${first}»` });
    } else if (type === 'corrige' || type === 'vf') {
      setTask(T, item.topic, `<div class="q-main quote">«${esc(item.sentence)}»</div>`);
      const dw = item.ok ? [] : diffWords(item.sentence, item.fixes[0]);
      setCtx({ tr: { ru: item.ru, hy: item.hy }, listen: item.sentence, topic: item.topic, hint: () => item.ok ? 'Lee con atención: ¿de verdad hay un error?' : `Fíjate en: «${dw.join(' ') || item.sentence.split(' ')[0]}»` });
    } else if (type === 'trad') {
      setTask(T, item.topic, `<div class="q-label">Traduce al español:</div><div class="q-main trsrc">${esc(tr(item))}</div>`);
      setCtx({ tr: null, listen: null, topic: item.topic, hint: () => `Empieza así: «${firstWords(item.a[0], 2)}…»` });
    } else if (type === 'responde') {
      setTask(T, item.topic, `<div class="q-main">${esc(item.q)}</div><div class="q-sub">Contesta con una frase completa. Usa: <b>${esc(D.TOPICS[item.topic].es)}</b>.</div>`);
      setCtx({ tr: { ru: item.ru, hy: item.hy }, listen: item.q, topic: item.topic, hint: () => `Por ejemplo: «${firstWords(item.sample, 4)}…»` });
    }
  }
  function pickFor(type, wantTrue) {
    if (type === 'palabra') return pick(D.FILL);
    if (type === 'tiempo') return pick(D.FILL, f => !!D.TENSE_OF[f.topic]);
    if (type === 'order') return pick(D.ORDER);
    if (type === 'corrige') return pick(D.CORR, c => wantTrue ? c.ok : !c.ok);
    if (type === 'vf') {
      const c = pick(D.CORR);
      if (c.fromFill && Math.random() < 0.45) return Object.assign({}, c, { sentence: c.fixes[0], ok: true });
      return c;
    }
    if (type === 'trad') return pick(D.TRANS);
    if (type === 'responde') return pick(D.OPEN);
  }

  /* ---------------- Respuestas para elegir (4 opciones) ---------------- */
  function uniqNorm(arr) { const seen = new Set(); return arr.filter(x => { if (!x) return false; const k = norm(x); if (!k || seen.has(k)) return false; seen.add(k); return true; }); }
  const HINT_SKIP = ['yo', 'tú', 'él', 'ella', 'nosotros', 'negación'];
  function fillDistractors(f) {
    const valid = new Set(f.a.map(norm));
    const pool = [f.w];
    f.v.split(/[\/,+]/).map(x => x.trim()).filter(x => /^[a-záéíóúñ]+$/i.test(x) && !HINT_SKIP.includes(x.toLowerCase())).forEach(x => pool.push(x));
    shuffle(D.FILL.filter(o => o.topic === f.topic && o !== f)).forEach(o => { pool.push(o.w); pool.push(o.a[0]); });
    shuffle(D.FILL.filter(o => o !== f)).slice(0, 6).forEach(o => pool.push(o.a[0]));
    return uniqNorm(pool).filter(x => !valid.has(norm(x)));
  }
  const isQ = s => /^\s*¿/.test(s);
  function swapVariants(base) {
    const words = norm(base).split(' '); const out = [];
    for (let i = 0; i < words.length - 1; i++) { const c = [...words]; [c[i], c[i + 1]] = [c[i + 1], c[i]]; out.push(sentenceOf(c.join(' '), isQ(base))); }
    return shuffle(out);
  }
  function sentenceDistractors(item) {
    const valid = new Set([...(item.fixes || []), ...(item.ok ? [item.sentence] : [])].map(norm));
    const base = item.ok ? item.sentence : item.fixes[0];
    const pool = [];
    if (!item.ok) pool.push(item.sentence);
    if (item.fromFill) fillDistractors(item.fromFill).slice(0, 4).forEach(o => pool.push(D.fillBlank(item.fromFill.s, o)));
    swapVariants(base).forEach(x => pool.push(x));
    return uniqNorm(pool).filter(x => !valid.has(norm(x)));
  }
  // Muestra 4 opciones (una correcta) y devuelve si acertó
  async function mc(correct, distractors, label) {
    const opts = shuffle(uniqNorm([correct, ...distractors]).slice(0, 4));
    const i = await askChoice(opts, label);
    return { ok: i >= 0 && norm(opts[i]) === norm(correct), chosen: i >= 0 ? opts[i] : '—' };
  }
  function orderOptions(item) {
    const pool = [];
    for (let k = 0; k < 30; k++) { const arr = shuffle(item.chips); if (!matchSentence(arr.join(' '), item.a)) pool.push(sentenceOf(arr.join(' '), item.q)); }
    return pool;
  }
  const OKTXT = 'La frase ya es correcta';
  const INTERVIEW_BAD = {
    start: ['Me he sentir muy bien en el partido.', 'Yo es muy contento durante el partido.'],
    won: ['En la primera parte corro mucho y marco un gol ayer.', 'En la primera parte he corrí mucho.'],
    lost: ['Perdemos porque el otro equipo es más rápido ayer.', 'Perdimos porque nosotros no marcar.'],
    draw: ['En la segunda parte jugamos mejor, pero no marcar.', 'En la segunda parte juego mejor ayer.'],
    coach: ['El entrenador dijo me que juego bueno.', 'El entrenador me decí que jugué bien.'],
    next: ['En el próximo partido jugué con más confianza.', 'En el próximo partido juego ayer mejor.'],
    improve: ['Necesito mejoro mi pase.', 'Tengo correr más en defensa.'],
    fans: ['Quiero dar las gracias por todos para su apoyo.', 'Yo quiere dar las gracias a todos.']
  };

  // Raz responde eligiendo una de 4 opciones
  async function humanTask(type, item, stake) {
    if (G.freeHint) { G.freeHint = false; CTX.hintFree = true; updateTools(); }
    if (type === 'palabra' || type === 'tiempo') {
      let tenseOk = true;
      if (type === 'tiempo') {
        const correct = D.TENSE_OF[item.topic];
        const opts = shuffle([correct, ...shuffle(Object.values(D.TENSE_OF).filter(t => t !== correct)).slice(0, 3)]);
        const i = await askChoice(opts, '1 · ¿Qué tiempo verbal necesitas?');
        tenseOk = opts[i] === correct;
        if (tenseOk) { SFX.ding(); appendTask(`<div class="tag-ok">✓ ${esc(correct)}</div>`); } else { SFX.buzz(); appendTask(`<div class="tag-bad">${esc(opts[i] || '—')} → <b>${esc(correct)}</b></div>`); }
      }
      const r = await mc(item.a[0], fillDistractors(item), type === 'tiempo' ? '2 · Elige la forma correcta del verbo' : 'Elige la respuesta correcta');
      let frac = r.ok ? 1 : 0; if (!tenseOk) frac *= 0.75;
      return award(stake, frac, item.topic, { q: item.s, you: D.fillBlank(item.s, r.chosen), right: D.fillBlank(item.s, item.a[0]) });
    }
    if (type === 'order') {
      const correct = sentenceOf(item.a[0], item.q);
      const r = await mc(correct, orderOptions(item), 'Elige la frase bien ordenada');
      return award(stake, r.ok ? 1 : 0, item.topic, { q: item.chips.join(' / '), you: r.chosen, right: correct });
    }
    if (type === 'vf') {
      const v = await askTF();
      if (item.ok) return award(stake, v ? 1 : 0, item.topic, { q: item.sentence, you: v ? 'Verdadero' : 'Falso', right: `Verdadero: «${item.sentence}»` });
      if (v) return award(stake, 0, item.topic, { q: item.sentence, you: 'Verdadero', right: `Falso → ${item.fixes[0]}` });
      SFX.ding();
      const r = await mc(item.fixes[0], sentenceDistractors(item), '¡Bien visto, es falsa! Elige la frase correcta:');
      return award(stake, r.ok ? 1 : 0.5, item.topic, { q: item.sentence, you: r.chosen, right: item.fixes[0] });
    }
    if (type === 'trad') {
      const others = shuffle(D.TRANS.filter(t => t !== item && t.topic !== item.topic)).slice(0, 4).map(t => t.a[0]);
      const r = await mc(item.a[0], [item.w, ...others], 'Elige la traducción correcta');
      return award(stake, r.ok ? 1 : 0, item.topic, { q: tr(item), you: r.chosen, right: item.a[0] });
    }
    if (type === 'responde') {
      const others = shuffle(D.OPEN.filter(o => o !== item)).slice(0, 4).map(o => o.w);
      const r = await mc(item.sample, [item.w, ...others], 'Elige la mejor respuesta');
      return award(stake, r.ok ? 1 : 0, item.topic, { q: item.q, you: r.chosen, right: item.sample });
    }
  }

  // Rival responde; si se equivoca, Raz corrige eligiendo la opción correcta
  async function oppTask(type, item, stake, p) {
    const right = Math.random() > (type === 'corrige' ? 0.85 : S.oppErr);
    expr(p.id, 'think', 1500); gesture(p.id, 'think', 1500);
    await sleep(900 + Math.random() * 700);
    let said, fixItem;
    if (type === 'palabra') {
      said = right ? item.a[0] : item.w;
      await say(p.id, `«${said}».`);
      fixItem = { mode: 'word' };
    } else if (type === 'tiempo') {
      const others = Object.values(D.TENSE_OF).filter(t => t !== D.TENSE_OF[item.topic]);
      said = right ? item.a[0] : item.w;
      await say(p.id, `${right ? D.TENSE_OF[item.topic] : rand(others)}: «${said}».`);
      fixItem = { mode: 'word' };
    } else if (type === 'order') {
      said = right ? sentenceOf(item.a[0], item.q) : rand(orderOptions(item));
      await say(p.id, said);
      fixItem = { mode: 'order' };
    } else if (type === 'vf') {
      const judge = right ? item.ok : !item.ok;
      said = judge ? '¡Verdadero!' : (right ? `Falso. Se dice: «${item.fixes[0]}»` : 'Falso.');
      await say(p.id, said);
      fixItem = { mode: 'corr', corr: item };
    } else if (type === 'trad') {
      said = right ? item.a[0] : item.w;
      await say(p.id, said);
      fixItem = { mode: 'trad' };
    } else if (type === 'responde') {
      said = right ? item.sample : item.w;
      await say(p.id, said);
      fixItem = { mode: 'open' };
    }
    appendTask(`<div class="opp-ans"><b>${p.name}:</b> «${esc(said)}»</div>`);
    if (right) {
      SFX.ding(); celebrate(p.id, false);
      await hostSay('oppRight', { name: p.name });
      addPoints(p, gainFor(p, stake, 1));
      return p.id;
    }
    SFX.buzz(); sad(p.id);
    await hostSay('wrong');
    setActive('razmik');
    await hostSay('canFix');
    const bonus = { value: 250 };
    setCtx(Object.assign({}, CTX, { hintUsed: false }));
    let ok, r;
    if (fixItem.mode === 'word') {
      r = await mc(item.a[0], fillDistractors(item), `Corrige a ${p.name}: elige la forma correcta`);
      ok = await award(bonus, r.ok ? 1 : 0, item.topic, { q: item.s, you: D.fillBlank(item.s, r.chosen), right: D.fillBlank(item.s, item.a[0]) });
    } else if (fixItem.mode === 'order') {
      const correct = sentenceOf(item.a[0], item.q);
      r = await mc(correct, orderOptions(item), `Corrige a ${p.name}: elige la frase bien ordenada`);
      ok = await award(bonus, r.ok ? 1 : 0, item.topic, { q: item.chips.join(' / '), you: r.chosen, right: correct });
    } else if (fixItem.mode === 'corr') {
      ok = await humanCorrect(fixItem.corr, null, bonus, `${p.name} se equivoca. ¿Cuál es la respuesta correcta?`);
    } else if (fixItem.mode === 'trad') {
      const others = shuffle(D.TRANS.filter(t => t !== item && t.topic !== item.topic)).slice(0, 3).map(t => t.a[0]);
      r = await mc(item.a[0], [item.w, ...others], `Corrige a ${p.name}: elige la traducción correcta`);
      ok = await award(bonus, r.ok ? 1 : 0, item.topic, { q: tr(item), you: r.chosen, right: item.a[0] });
    } else {
      const others = shuffle(D.OPEN.filter(o => o !== item)).slice(0, 3).map(o => o.w);
      r = await mc(item.sample, [item.w, ...others], `Corrige a ${p.name}: elige la respuesta correcta`);
      ok = await award(bonus, r.ok ? 1 : 0, item.topic, { q: item.q, you: r.chosen, right: item.sample });
    }
    if (ok) G.corrections++;
    return ok ? 'razmik' : null;
  }
  async function humanCorrect(item, prefill, stake, label) {
    const correct = item.ok ? OKTXT : item.fixes[0];
    const dis = item.ok ? sentenceDistractors(item) : [OKTXT, ...sentenceDistractors(item).filter(x => norm(x) !== norm(item.sentence))];
    const r = await mc(correct, dis, label || '¿Cuál es la frase correcta?');
    const extra = item.ok && !r.ok ? [line('·', '¡La frase original era correcta!', 'warn')] : [];
    return award(stake, r.ok ? 1 : 0, item.topic, { q: item.sentence, you: r.chosen, right: item.ok ? `${OKTXT}: «${item.sentence}»` : item.fixes[0], extra });
  }

  async function runTaskRound(type, title) {
    const N = S.tasks;
    if (!SEC.pz) loadSecret(); else showMain();
    const pattern = type === 'corrige'
      ? Array.from({ length: N }, (_, i) => i % 2 ? 'diego' : 'alejandro')
      : Array.from({ length: N }, (_, i) => i % 2 === 0 ? 'razmik' : (i % 4 === 1 ? 'alejandro' : 'diego'));
    let t = 0;
    for (const id of pattern) {
      t++;
      await maybeEvent(t);
      const p = PL[id];
      if (G.redCard === id) { G.redCard = null; await hostSay('evRedSkip', { name: p.name }); continue; }
      setActive(id); clearTask();
      const base = 100 * G.level;
      await hostSay(p.human ? 'turnR' : 'turnO', { name: p.name });
      let winner = null;
      if (type === 'corrige') {
        const item = pickFor('corrige', Math.random() < 0.18);
        prepare('corrige', item, title);
        expr(id, 'think', 1200); await sleep(800);
        await say(id, item.sentence);
        appendTask(`<div class="opp-ans"><b>${p.name}:</b> «${esc(item.sentence)}»</div>`);
        setActive('razmik');
        await hostSay('canJudge', { name: p.name });
        const ok = await humanCorrect(item, item.sentence, { value: Math.max(250, base) });
        if (ok) { G.corrections++; winner = PL.razmik; }
        else if (item.ok) { addPoints(p, base); winner = p; }
      } else {
        const item = pickFor(type);
        prepare(type, item, title);
        if (p.human) {
          if (CTX.listen) await say('host', CTX.listen, CTX.tr);
          if (await humanTask(type, item, { value: base })) winner = p;
        } else {
          const w = await oppTask(type, item, { value: base }, p);
          if (w) winner = PL[w];
        }
      }
      if (winner) await earnedSpin(winner);
      else await hostSay('noSpin');
    }
    clearTask();
  }

  /* ---------------- Superjuego ---------------- */
  function askLetters(n) {
    return new Promise(res => {
      humanOn(true);
      const chosen = [];
      const z = $('#answer');
      const fin = () => { KB.setMode('off'); z.innerHTML = ''; humanOn(false); res(chosen.slice()); };
      const add = L => {
        const b = baseOf(L); if (chosen.includes(b) || chosen.length >= n) return;
        chosen.push(b); SFX.flip(); KB.setMode('letter', { disabled: new Set(chosen), onLetter: add }); draw();
      };
      const draw = () => {
        z.innerHTML = `<div class="ans-board"><label class="ans-label">Elige ${n} letras (${chosen.length}/${n})</label>
          <div class="sel-letters">${Array.from({ length: n }, (_, i) => `<span>${chosen[i] || ''}</span>`).join('')}</div>
          <div class="btnrow"><button class="btn gold" id="lettersOk" ${chosen.length === n ? '' : 'disabled'}>Abrir las letras</button><button class="btn ghost" id="lettersClr">Borrar</button></div></div>`;
        $('#lettersOk').onclick = fin;
        $('#lettersClr').onclick = () => { chosen.length = 0; KB.setMode('letter', { disabled: new Set(), onLetter: add }); draw(); };
      };
      KB.setMode('letter', { disabled: new Set(), onLetter: add }); draw();
    });
  }
  async function superAnswer(pz, secs) {
    let left = secs, done = false;
    setClue(`<div class="stimer"><b id="stNum">${secs}</b><i><s id="stBar"></s></i></div>`);
    const iv = setInterval(() => {
      left--;
      const n = $('#stNum'), b = $('#stBar');
      if (n) n.textContent = Math.max(0, left);
      if (b) b.style.width = (Math.max(0, left) / secs * 100) + '%';
      if (left <= 10 && left > 0) SFX.tick();
      if (left <= 0) { clearInterval(iv); if (!done) { const i = $('#ansInput'); if (i) { i.value = '#timeout#'; $('#btnSend').click(); } } }
    }, 1000);
    try {
      while (left > 0) {
        const r = await askText({ label: 'Escribe la respuesta completa (puedes intentarlo varias veces)', placeholder: 'Respuesta…' });
        if (r.text === '#timeout#') return false;
        if (checkSolve(r.text, pz)) return true;
        SFX.buzz(); flash('No es correcto. ¡Inténtalo otra vez!');
      }
      return false;
    } finally { done = true; clearInterval(iv); }
  }
  async function runSuperGame() {
    setActive('razmik'); clearTask();
    screenQuestion('<span class="logo-big">SUPERJUEGO</span>'); setClue('Una palabra · cinco letras · sesenta segundos');
    SFX.fanfare(); crowdCheer();
    await hostSay('superIntro');
    const k = await askChoice(['¡Acepto el reto!', 'No, gracias'], 'Superjuego');
    if (k !== 0) { await hostSay('superNo'); return; }
    const pz = pickFootball(8);
    const f = { topic: pz.topic, s: pz.listen };
    Board.set(pz.answer); setClue(pz.html);
    setTask('Superjuego', null, `<div class="q-label">Palabra de fútbol:</div><div class="q-main">${pz.html}</div><div class="q-sub">Elige 5 letras. Después tienes 60 segundos.</div>`);
    setCtx({ tr: pz.tr, listen: pz.listen, topic: f.topic });
    await say('host', pz.listen, pz.tr);
    await hostSay('superLetters');
    const letters = await askLetters(5);
    letters.forEach(L => Board.reveal(L));
    await sleep(1500);
    SFX.whistle(); await hostSay('superGo');
    const won = await superAnswer(pz, 60);
    Board.revealAll(); setClue(pz.html);
    if (won) {
      SFX.fanfare(); celebrate('razmik', true); Confetti.burst(220, 600, 300);
      record(f.topic, true);
      await hostSay('superWin'); addPoints(PL.razmik, 3000);
      await givePrize(PL.razmik, D.SUPERPRIZE);
    } else {
      sad('razmik'); record(f.topic, false, { q: f.s, you: '', right: pz.full });
      await hostSay('superLose', { w: pz.answer.toLowerCase() });
    }
    await showFeedback({ ok: won, title: won ? '¡Superjuego ganado! +3000' : 'Superjuego', lines: [line('Frase:', `<b>${esc(pz.full)}</b>`, 'good')], topic: f.topic, auto: won ? 3500 : 0 });
    clearTask();
  }

  /* ---------------- Entrevista ---------------- */
  async function runInterview(title) {
    setActive('razmik');
    if (!SEC.pz) loadSecret(); else showMain();
    gesture('host', 'point', 1500);
    await hostSay('interviewIntro');
    let node = 'start', n = 0;
    while (node && n < 9) {
      const it = D.INTERVIEW[node];
      const need = resolveNeed(it.need);
      setTask(title, it.topic, `<div class="q-label">Periodista:</div><div class="q-main">${esc(it.q)}</div>`);
      setCtx({ tr: { ru: it.ru, hy: it.hy }, listen: it.q, topic: it.topic, hint: () => `Por ejemplo: «${firstWords(it.sample, 5)}…»` });
      await say('host', it.q, { ru: it.ru, hy: it.hy });
      let ok, chosen;
      if (it.branch) {
        const opts = shuffle(['Ganamos dos a uno.', 'Perdimos cero a uno.', 'Empatamos dos a dos.', 'Nosotros ganar dos a uno.']);
        const i = await askChoice(opts, 'Elige tu respuesta al periodista');
        chosen = i >= 0 ? opts[i] : '—';
        ok = i >= 0 && chosen !== 'Nosotros ganar dos a uno.';
      } else {
        const others = Object.values(D.INTERVIEW).filter(x => x !== it && !x.branch).map(x => x.sample);
        const r = await mc(it.sample, [...(INTERVIEW_BAD[node] || []), ...shuffle(others)], 'Elige tu respuesta al periodista');
        ok = r.ok; chosen = r.chosen;
      }
      if (await award({ value: 300 }, ok ? 1 : 0, it.topic, { q: it.q, you: chosen, right: ok ? '' : it.sample })) await openLetter();
      if (it.branch) { const t = norm(chosen || ''); node = /perd/.test(t) ? 'lost' : /empat/.test(t) ? 'draw' : 'won'; }
      else node = it.next;
      n++;
    }
    crowdCheer(); SFX.applause(0.6);
    await hostSay('interviewEnd');
    clearTask();
  }

  /* ---------------- Calentamiento (diagnóstico) ---------------- */
  async function runDiagnostic() {
    await showBanner('CALENTAMIENTO', D.ROUNDS.diag.es, ROUND_DESC.diag);
    $('#roundName').textContent = 'Calentamiento';
    setActive('razmik');
    if (!SEC.pz) loadSecret(); else showMain();
    await hostSay('diagIntro');
    const levels = [1, 1, 1, 2, 2, 2, 3, 3];
    let score = 0, hi = 0;
    for (let i = 0; i < levels.length; i++) {
      G.level = levels[i];
      const f = pick(D.FILL, it => it.lvl === levels[i]);
      setTask(`Calentamiento ${i + 1}/8`, f.topic, `<div class="q-main">${fillHTML(f)}</div>`);
      setCtx({ tr: { ru: f.ru, hy: f.hy }, listen: f.s.replace('___', '…'), topic: f.topic });
      await say('host', f.s.replace('___', '…'), { ru: f.ru, hy: f.hy });
      const opts = mcOptions(f);
      const k = await askChoice(opts, 'Elige la opción correcta (A, B, C)');
      const ok = norm(opts[k]) === norm(f.a[0]);
      const s = G.stats[f.topic] || (G.stats[f.topic] = { ok: 0, total: 0 }); s.total++; if (ok) s.ok++;
      G.total++; if (ok) G.ok++; else G.mistakes.push({ topic: f.topic, q: f.s, you: opts[k], right: D.fillBlank(f.s, f.a[0]) });
      if (ok) { score++; if (levels[i] === 3) hi++; SFX.ding(); expr('razmik', 'smile', 1000); }
      else { SFX.buzz(); expr('razmik', 'sad', 1000); }
      await showFeedback({ ok, title: ok ? '¡Bien!' : 'No exactamente', lines: [line(UI().correctIs + ':', `<b>${esc(D.fillBlank(f.s, f.a[0]))}</b>`, 'good')], topic: f.topic, auto: ok ? 1300 : 0 });
      if (ok) await openLetter();
    }
    G.level = score >= 7 || (score >= 6 && hi >= 1) ? 3 : score >= 4 ? 2 : 1;
    G.okRow = 0; G.badRow = 0; G.streak = 0;
    setLevelBadge();
    crowdCheer(); SFX.applause(0.4);
    await hostSay('diagDone', { n: G.level });
    clearTask();
  }

  /* ---------------- Rondas ---------------- */
  async function runRound(type, n) {
    TURN.forEach(id => PL[id].roundStart = PL[id].score);
    const info = D.ROUNDS[type];
    const special = type === 'final' || type === 'super';
    const title = special ? info.es : `Ronda ${n} · ${info.es}`;
    $('#roundName').textContent = title;
    setScreen(special ? info.es.toUpperCase() : `RONDA ${n} · ${info.es.toUpperCase()}`);
    const taskRound = !['board', 'final', 'super', 'entrevista'].includes(type);
    await showBanner(type === 'final' ? 'GRAN FINAL' : type === 'super' ? 'SUPERJUEGO' : `RONDA ${n}`, info.es, (ROUND_DESC[type] || '') + (taskRound ? ' ' + UI().spinRule : ''), taskRound ? 5000 : 3600);
    if (type === 'super') { /* el presentador lo anuncia dentro */ }
    else if (type === 'final') await hostSay('final');
    else await hostSay('roundIntro', { n, name: info.es });
    if (type === 'board') {
      if (!SEC.pz) loadSecret();
      const w = await runBoard(SEC.pz, 0, title, SEC.guessed);
      if (w) { await sleep(300); addPoints(w, 500); }
      loadSecret(); await hostSay('secretNew');
    } else if (type === 'final') {
      loadSecret();
      const w = await runBoard(SEC.pz, 0, title, SEC.guessed);
      if (w) { await sleep(300); addPoints(w, 1000); }
      loadSecret();
    } else if (type === 'super') { await runSuperGame(); clearTask(); showMain(); return; }
    else if (type === 'entrevista') await runInterview(title);
    else await runTaskRound(type, title);
    await hostSay('roundEnd');
    clearTask(); showMain();
  }

  async function runGame() {
    G.running = true;
    setLevelBadge();
    $('#roundName').textContent = 'Presentación';
    setScreen('LA RULETA DE RAZ');
    screenQuestion('<span class="logo-big">LA RULETA<br>DE RAZ</span>');
    SFX.fanfare(); SFX.applause(0.5); crowdCheer();
    setActive('razmik'); gesture('host', 'wave', 2000); gesture('razmik', 'wave', 2000); expr('razmik', 'smile', 2500);
    await hostSay('helloRaz');
    gesture('host', 'point', 2000);
    await hostSay('welcome');
    setActive('alejandro'); gesture('alejandro', 'wave', 2000);
    await say('alejandro', '¡Hola a todos! Soy Ricardo y hoy voy a ganar.', { ru: 'Всем привет! Я Рикардо, и сегодня я выиграю.', hy: 'Բոլորին բարև։ Ես Ռիկարդոն եմ, և այսօր հաղթելու եմ։' });
    setActive('diego'); gesture('diego', 'wave', 2000);
    await say('diego', 'Hola, me llamo Diego. ¡Suerte a todos!', { ru: 'Привет, меня зовут Диего. Всем удачи!', hy: 'Բարև, ես Դիեգոն եմ։ Բոլորին հաջողություն։' });
    setActive('razmik'); celebrate('razmik', true);
    await hostSay('introPlayers');
    loadSecret();
    await hostSay('secretIntro');
    if (S.diagnostic) await runDiagnostic(); else { G.level = S.startLevel; setLevelBadge(); }
    let n = 0;
    for (const r of S.rounds) { if (r !== 'final' && r !== 'super') n++; await runRound(r, n); }
    await finishGame();
  }

  async function finishGame() {
    const rank = TURN.map(id => PL[id]).sort((a, b) => b.score - a.score);
    const win = rank[0];
    setActive(win.id);
    screenQuestion(`<span class="logo-big">${esc(win.name.toUpperCase())}</span><br><span class="sq-wait">${win.score} puntos</span>`);
    setScreen('CAMPEÓN DE HOY');
    if (win.human) {
      celebrate('razmik', true); SFX.fanfare();
      await hostSay('winnerR');
      await givePrize(PL.razmik, D.SECRETPRIZE);
    } else {
      celebrate(win.id, true);
      await hostSay('winnerO', { name: win.name });
    }
    const best = store.get('best', 0);
    if (PL.razmik.score > best) store.set('best', PL.razmik.score);
    const hist = store.get('history', []); hist.push({ d: new Date().toISOString().slice(0, 10), s: PL.razmik.score, lvl: G.level, pct: G.total ? Math.round(G.ok / G.total * 100) : 0 }); store.set('history', hist.slice(-20));
    showResults(rank, best);
    await hostSay('bye');
  }

  /* ---------------- Pantallas superpuestas ---------------- */
  function showBanner(big, sub, desc, ms = 3600) {
    return new Promise(res => {
      const b = $('#banner');
      b.innerHTML = `<div class="bn"><div class="bn-k">La Ruleta de Raz</div><div class="bn-big">${esc(big)}</div><div class="bn-sub">${esc(sub)}</div>${desc ? `<div class="bn-desc">${esc(desc)}</div>` : ''}<div class="bn-tap">clic para continuar</div></div>`;
      b.classList.add('show'); SFX.sting();
      let t;
      const fin = () => { clearTimeout(t); b.onclick = null; b.classList.remove('show'); setTimeout(res, 350); };
      t = setTimeout(fin, ms); b.onclick = fin;
    });
  }
  function showResults(rank, prevBest) {
    const o = $('#overlay');
    const pct = G.total ? Math.round(G.ok / G.total * 100) : 0;
    const topics = Object.entries(G.stats).map(([k, v]) => ({ k, ...v, p: Math.round(v.ok / v.total * 100) })).sort((a, b) => a.p - b.p);
    const podium = [rank[1], rank[0], rank[2]].map((p, i) => `<div class="pod pod${[2, 1, 3][i]}"><div class="pod-fig">${A.person(A.CAST[p.id])}</div><div class="pod-name">${p.name}</div><div class="pod-pts">${p.score}</div><div class="pod-step">${[2, 1, 3][i]}</div></div>`).join('');
    const seen = new Set();
    const mist = G.mistakes.filter(m => { const k = m.q + m.right; if (seen.has(k) || !m.right) return false; seen.add(k); return true; }).slice(-10);
    o.innerHTML = `<div class="ov-card results">
      <div class="res-head"><div class="bn-k">La Ruleta de Raz</div><h2>Resultados del concurso</h2></div>
      <div class="podium">${podium}</div>
      <div class="res-kpis">
        <div><b>${PL.razmik.score}</b><span>puntos de Raz</span></div>
        <div><b>${pct}%</b><span>respuestas correctas</span></div>
        <div><b>${G.bestStreak}</b><span>mejor racha</span></div>
        <div><b>${G.corrections}</b><span>errores corregidos</span></div>
        <div><b>${G.level}</b><span>nivel alcanzado</span></div>
      </div>
      ${PL.razmik.score > prevBest ? '<div class="res-record">¡Nuevo récord personal!</div>' : `<div class="res-sub">Récord personal: ${Math.max(prevBest, PL.razmik.score)} puntos</div>`}
      <div class="res-cols">
        <div><h3>Temas</h3>${topics.length ? topics.map(t => `<div class="tbar"><span>${esc(D.TOPICS[t.k].es)}</span><div class="bar"><i style="width:${t.p}%" class="${t.p >= 75 ? 'g' : t.p >= 50 ? 'm' : 'b'}"></i></div><em>${t.ok}/${t.total}</em></div>`).join('') : '<p class="muted">—</p>'}</div>
        <div><h3>Para repasar</h3>${mist.length ? mist.map(m => `<div class="rev"><div class="rev-t">${esc(D.TOPICS[m.topic] ? D.TOPICS[m.topic].es : '')}</div>${m.you ? `<div class="strike">${esc(m.you)}</div>` : ''}<div class="good">${esc(m.right)}</div></div>`).join('') : '<p class="muted">¡Sin errores! Perfecto.</p>'}
        ${PL.razmik.prizes.length ? `<h3>Premios</h3><div class="res-prizes">${PL.razmik.prizes.map(p => `<span>${A.icon(p.icon, 26)}${esc(p.es)}</span>`).join('')}</div>` : ''}</div>
      </div>
      <div class="btnrow center"><button class="btn gold big" id="resAgain">Jugar otra vez</button><button class="btn" id="resTeacher">Modo profesor</button></div>
    </div>`;
    o.classList.add('show');
    $('#resAgain').onclick = () => location.reload();
    $('#resTeacher').onclick = () => showTeacher(true);
  }
  function showStart() {
    const o = $('#overlay');
    const best = store.get('best', 0);
    o.innerHTML = `<div class="ov-card start">
      <div class="st-mark">R7</div>
      <div class="bn-k">El gran concurso de español</div>
      <h1>La Ruleta de Raz</h1>
      <p class="st-lead">Gira la ruleta, abre letras, corrige a tus rivales y gana el maletín secreto.</p>
      <div class="st-cast">${['alejandro', 'razmik', 'diego'].map(id => `<div class="st-p ${id === 'razmik' ? 'main' : ''}">${A.person(A.CAST[id])}<span>${PL[id].name}</span></div>`).join('')}</div>
      <div class="lvl-pick"><div class="lvl-h">Elige el nivel</div><div class="lvl-btns">
        ${[1, 2, 3].map(l => `<button class="lvlb ${S.startLevel === l ? 'on' : ''}" data-l="${l}"><b>Nivel ${l}</b><span>${LVL_NAME[l]}</span><em>${'★'.repeat(l)}</em></button>`).join('')}
      </div></div>
      <div class="btnrow center"><button class="btn gold big" id="stGo">Empezar el concurso</button><button class="btn" id="stTeacher">Modo profesor</button></div>
      <div class="st-foot">${best ? `Récord de Raz: <b>${best}</b> puntos · ` : ''}${S.rounds.length} rondas · ${S.topics.length} temas · ${S.diagnostic ? 'con calentamiento' : 'nivel ' + S.startLevel}</div>
    </div>`;
    o.classList.add('show');
    o.querySelectorAll('.lvlb').forEach(b => b.onclick = () => {
      o.querySelectorAll('.lvlb').forEach(x => x.classList.remove('on')); b.classList.add('on');
      const l = +b.dataset.l; S.diagnostic = l === 0; if (l) S.startLevel = l; store.set('settings', S);
    });
    $('#stGo').onclick = () => { SFX.init(); Voice.init(); o.classList.remove('show'); o.innerHTML = ''; runGame().catch(err => console.error(err)); };
    $('#stTeacher').onclick = () => showTeacher(false);
  }
  function showTeacher(fromResults) {
    const o = $('#overlay');
    const byLvl = [1, 2, 3].map(l => Object.entries(D.TOPICS).filter(([, t]) => t.lvl === l));
    o.innerHTML = `<div class="ov-card teacher">
      <h2>Modo profesor</h2>
      <p class="muted">Elige los temas, las rondas y la dificultad antes de empezar. Los cambios se guardan en este navegador.</p>
      <div class="t-sec"><div class="t-h">Temas gramaticales <span><button class="lnk" id="tAll">todos</button> · <button class="lnk" id="tNone">ninguno</button></span></div>
        ${byLvl.map((arr, i) => `<div class="t-lvl"><div class="t-lv">Nivel ${i + 1}</div><div class="t-grid">${arr.map(([k, t]) => `<label class="ck"><input type="checkbox" name="topic" value="${k}" ${S.topics.includes(k) ? 'checked' : ''}><span>${esc(t.es)}</span></label>`).join('')}</div></div>`).join('')}
      </div>
      <div class="t-sec"><div class="t-h">Rondas</div><div class="t-grid">${ROUND_ORDER.map(r => `<label class="ck"><input type="checkbox" name="round" value="${r}" ${S.rounds.includes(r) ? 'checked' : ''}><span>${esc(D.ROUNDS[r].es)}</span></label>`).join('')}</div></div>
      <div class="t-sec t-row">
        <label class="ck"><input type="checkbox" id="tDiag" ${S.diagnostic ? 'checked' : ''}><span>Calentamiento (diagnóstico de nivel)</span></label>
        <label>Nivel inicial sin diagnóstico <select id="tLvl">${[1, 2, 3].map(l => `<option ${S.startLevel === l ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>Tareas por ronda <select id="tTasks">${[2, 3, 4, 5, 6, 8].map(n => `<option ${S.tasks === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label>Errores de los rivales <input type="range" id="tErr" min="0.2" max="0.9" step="0.05" value="${S.oppErr}"><output id="tErrO">${Math.round(S.oppErr * 100)}%</output></label>
        <label>Velocidad de la voz <input type="range" id="tRate" min="0.7" max="1.2" step="0.05" value="${S.rate}"></label>
        <label class="ck"><input type="checkbox" id="tVoice" ${S.voice ? 'checked' : ''}><span>Voz del presentador</span></label>
        <label class="ck"><input type="checkbox" id="tSubs" ${S.subs ? 'checked' : ''}><span>Subtítulos (ruso / armenio)</span></label>
      </div>
      <div class="t-warn" id="tWarn"></div>
      <div class="btnrow center"><button class="btn gold big" id="tSave">Guardar</button><button class="btn ghost" id="tReset">Valores por defecto</button></div>
    </div>`;
    o.classList.add('show');
    const boxes = n => [...o.querySelectorAll(`input[name=${n}]`)];
    $('#tAll').onclick = () => boxes('topic').forEach(b => b.checked = true);
    $('#tNone').onclick = () => boxes('topic').forEach(b => b.checked = false);
    $('#tErr').oninput = e => $('#tErrO').textContent = Math.round(e.target.value * 100) + '%';
    $('#tReset').onclick = () => { S = Object.assign({}, DEFAULTS, { lang: S.lang }); store.set('settings', S); showTeacher(fromResults); };
    $('#tSave').onclick = () => {
      const topics = boxes('topic').filter(b => b.checked).map(b => b.value);
      const rounds = boxes('round').filter(b => b.checked).map(b => b.value);
      if (!topics.length || !rounds.length) { $('#tWarn').textContent = 'Elige al menos un tema y una ronda.'; return; }
      Object.assign(S, { topics, rounds, diagnostic: $('#tDiag').checked, startLevel: +$('#tLvl').value, tasks: +$('#tTasks').value, oppErr: +$('#tErr').value, rate: +$('#tRate').value, voice: $('#tVoice').checked, subs: $('#tSubs').checked });
      store.set('settings', S); applySettings();
      if (G.running && !fromResults) { o.classList.remove('show'); o.innerHTML = ''; }
      else if (fromResults) location.reload();
      else showStart();
    };
  }

  /* ---------------- Barra superior y herramientas ---------------- */
  function applySettings() {
    SFX.enabled = S.sound; Voice.enabled = S.voice; Voice.rate = S.rate;
    document.querySelectorAll('#langSeg button').forEach(b => b.classList.toggle('on', b.dataset.lang === S.lang));
    $('#btnSound').classList.toggle('off', !S.sound);
    $('#btnVoice').classList.toggle('off', !S.voice);
    $('#btnSubs').classList.toggle('off', !S.subs);
    $('#dlgTr').textContent = S.subs && G.lastTr ? tr(G.lastTr) : '';
    if (G.trShown && CTX.tr) $('#taskTr').innerHTML = `<b>${UI().tr}:</b> ${esc(tr(CTX.tr))}`;
    const st = $('#stTr'); if (st) showStart();
  }
  function wireTop() {
    document.querySelectorAll('#langSeg button').forEach(b => b.onclick = () => { S.lang = b.dataset.lang; store.set('settings', S); applySettings(); });
    $('#btnSound').onclick = () => { S.sound = !S.sound; store.set('settings', S); SFX.init(); applySettings(); };
    $('#btnVoice').onclick = () => { S.voice = !S.voice; if (!S.voice) Voice.stop(); store.set('settings', S); applySettings(); };
    $('#btnSubs').onclick = () => { S.subs = !S.subs; store.set('settings', S); applySettings(); };
    $('#btnTeacher').onclick = () => showTeacher(false);
    $('#dialog').onclick = skip;
    // Clic en el texto español → traducción al armenio
    $('#dlgText').onclick = e => {
      e.stopPropagation();
      const d = $('#dlgTr');
      if (d.classList.contains('hy-on')) { d.classList.remove('hy-on'); d.textContent = S.subs && G.lastTr ? tr(G.lastTr) : ''; return; }
      if (G.lastTr && G.lastTr.hy) { d.textContent = G.lastTr.hy; d.classList.add('hy-on'); }
    };
    const showHy = e => {
      if (!e.target.closest('.q-main, .screen-q, .screen-clue, .opp-ans') || !CTX.tr || !CTX.tr.hy) return;
      const el = $('#taskTr');
      if (!el.hidden && el.dataset.hy === '1') { el.hidden = true; el.dataset.hy = ''; G.trShown = false; return; }
      el.innerHTML = `<b>Հայերեն:</b> ${esc(CTX.tr.hy)}`; el.hidden = false; el.dataset.hy = '1'; G.trShown = true;
    };
    $('#screenClue').addEventListener('click', showHy);
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-hy]'); if (!el || !el.dataset.hy) return;
      const nx = el.nextElementSibling;
      if (nx && nx.classList.contains('hy-pop')) { nx.remove(); return; }
      el.insertAdjacentHTML('afterend', `<div class="hy-pop">${esc(el.dataset.hy)}</div>`);
    });
    // Clic en la frase correcta de la explicación → armenio (otro clic lo oculta)
    $('#feedback').addEventListener('click', e => {
      const ln = e.target.closest('.fb-line.good'); if (!ln || !CTX.tr || !CTX.tr.hy) return;
      const nx = ln.nextElementSibling;
      if (nx && nx.classList.contains('hy-line')) { nx.remove(); return; }
      ln.insertAdjacentHTML('afterend', `<div class="fb-line hy-line"><span>Հայերեն:</span> ${esc(CTX.tr.hy)}</div>`);
    });
    $('#taskBody').addEventListener('click', showHy);
    $('#board').addEventListener('click', showHy);
    $('#tListen').onclick = () => { if (CTX.listen) { if (Voice.available()) Voice.speak(CTX.listen, 'host'); else flash('La voz no está disponible en este navegador.'); } };
    $('#tTr').onclick = showTr;
    $('#tRule').onclick = () => { const b = $('#ruleBox'); if (!CTX.topic) return; b.innerHTML = ruleHTML(CTX.topic); b.hidden = !b.hidden; };
    $('#tHint').onclick = () => {
      if (!CTX.hint || CTX.hintUsed || CTX.noHint || !G.humanInput) return;
      const cost = CTX.hintFree ? 0 : 200;
      if (PL.razmik.score < cost) { flash('Necesitas 200 puntos para comprar una pista.'); return; }
      if (cost) addPoints(PL.razmik, -cost);
      CTX.hintUsed = true; updateTools();
      const txt = CTX.hint();
      if (txt) $('#hintLine').innerHTML = `<span class="hint-ic">?</span> ${esc(txt)}`;
    };
  }
  function flash(msg) { const h = $('#hintLine'); h.innerHTML = `<span class="hint-ic">!</span> ${esc(msg)}`; }

  function fitStage() {
    const st = $('#stage'), sc = $('#scene');
    const k = Math.min(st.clientWidth / 1000, st.clientHeight / 820);
    sc.style.transform = `translate(${(st.clientWidth - 1000 * k) / 2}px, ${(st.clientHeight - 820 * k) / 2}px) scale(${k})`;
  }

  function init() {
    buildStage(); KB.render(); KB.setMode('off');
    Wheel.init(); wireTop(); applySettings(); setLevelBadge();
    Voice.init();
    fitStage(); window.addEventListener('resize', fitStage);
    if (window.ResizeObserver) new ResizeObserver(fitStage).observe($('#stage'));
    showStart();
  }
  document.addEventListener('DOMContentLoaded', init);
})();
