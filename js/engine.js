/* La Ruleta de Raz — sonido, voz, ruleta, tablero y confeti */
(function () {
  const $ = s => document.querySelector(s);

  /* ---------------- Sonido (Web Audio, sintetizado) ---------------- */
  const SFX = {
    ctx: null, master: null, noise: null, clapBuf: null, enabled: true,
    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp); comp.connect(this.ctx.destination);
      const sr = this.ctx.sampleRate;
      const b = this.ctx.createBuffer(1, sr, sr), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noise = b;
      this.clapBuf = this.makeApplause(3.4);
    },
    ok() { return this.ctx && this.enabled; },
    tone(f, dur, type = 'sine', vol = 0.25, when = 0, glide) {
      if (!this.ok()) return;
      const t = this.ctx.currentTime + when;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + dur + 0.05);
    },
    noiseBurst(dur, freq, q, vol, when = 0, type = 'bandpass') {
      if (!this.ok()) return;
      const t = this.ctx.currentTime + when;
      const s = this.ctx.createBufferSource(); s.buffer = this.noise;
      const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(this.master);
      s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    },
    tick() { this.noiseBurst(0.035, 3400, 4, 0.5); this.tone(2100, 0.025, 'square', 0.04); },
    flip() { this.noiseBurst(0.08, 1800, 1.5, 0.25); },
    ding() { this.tone(880, 0.7, 'sine', 0.22); this.tone(1320, 0.6, 'sine', 0.14, 0.03); this.tone(1760, 0.5, 'triangle', 0.06, 0.06); },
    coin() { this.tone(988, 0.09, 'square', 0.08); this.tone(1319, 0.35, 'square', 0.08, 0.08); },
    buzz() { this.tone(140, 0.5, 'sawtooth', 0.16); this.tone(147, 0.5, 'square', 0.07); },
    bankrupt() { this.tone(420, 1.1, 'sawtooth', 0.14, 0, 70); this.tone(300, 1.1, 'triangle', 0.1, 0.1, 60); },
    whoosh() { if (!this.ok()) return; const t = this.ctx.currentTime; const s = this.ctx.createBufferSource(); s.buffer = this.noise; const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.45); const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6); s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + 0.7); },
    whistle() { this.tone(2650, 0.18, 'sine', 0.14); this.tone(2600, 0.45, 'sine', 0.14, 0.24); },
    kick() { this.tone(130, 0.2, 'sine', 0.45, 0, 45); this.noiseBurst(0.06, 900, 1, 0.35); },
    fanfare() {
      const n = [523.25, 659.25, 783.99, 1046.5];
      n.forEach((f, i) => { this.tone(f, 0.22, 'sawtooth', 0.06, i * 0.11); this.tone(f, 0.22, 'triangle', 0.1, i * 0.11); });
      [523.25, 659.25, 783.99, 1046.5].forEach(f => { this.tone(f, 1.1, 'sawtooth', 0.04, 0.48); this.tone(f, 1.1, 'triangle', 0.07, 0.48); });
    },
    sting() { [392, 523.25, 659.25].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.1, i * 0.05)); },
    makeApplause(sec) {
      const sr = this.ctx.sampleRate, len = Math.floor(sr * sec);
      const b = this.ctx.createBuffer(2, len, sr);
      for (let ch = 0; ch < 2; ch++) {
        const d = b.getChannelData(ch);
        const claps = Math.floor(sec * 110);
        for (let k = 0; k < claps; k++) {
          const st = Math.floor(Math.random() * (len - 2000));
          const pos = st / len;
          const env = Math.min(1, pos / 0.08) * (pos > 0.55 ? Math.max(0, 1 - (pos - 0.55) / 0.45) : 1);
          const amp = (0.15 + Math.random() * 0.35) * env;
          const cl = Math.floor(sr * (0.006 + Math.random() * 0.01));
          for (let i = 0; i < cl; i++) d[st + i] += (Math.random() * 2 - 1) * amp * Math.exp(-i / (cl / 4));
        }
      }
      return b;
    },
    applause(vol = 0.5) {
      if (!this.ok() || !this.clapBuf) return;
      const s = this.ctx.createBufferSource(); s.buffer = this.clapBuf;
      const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 700;
      const g = this.ctx.createGain(); g.gain.value = vol;
      s.connect(f); f.connect(g); g.connect(this.master); s.start();
    }
  };

  /* ---------------- Voz (speechSynthesis en español) ---------------- */
  const Voice = {
    list: [], enabled: true, rate: 1,
    init() {
      if (!('speechSynthesis' in window)) return;
      const load = () => { this.list = speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang)); };
      load();
      speechSynthesis.onvoiceschanged = load;
    },
    available() { return this.enabled && 'speechSynthesis' in window; },
    pick(role) {
      // Evita las voces de efectos de macOS (Eddy, Flo, Grandma…): suenan poco naturales
      const silly = /eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|bells|bubbles|jester|organ|superstar|trinoids|whisper|wobble|zarvox|bahh|boing|cellos|albert|fred|junior|kathy|ralph|bad news|good news/i;
      const good = this.list.filter(v => !silly.test(v.name));
      const pool = good.length ? good : this.list;
      const by = names => pool.find(v => names.some(n => v.name.toLowerCase().includes(n)));
      const esES = pool.filter(v => /es[-_]ES/i.test(v.lang));
      if (role === 'host') return by(['jorge', 'álvaro', 'alvaro', 'pablo', 'enrique', 'google español']) || esES[0] || pool[0];
      if (role === 'alejandro') return by(['juan', 'carlos', 'google español de estados']) || pool.find(v => /es[-_](MX|US)/i.test(v.lang)) || pool[1] || pool[0];
      if (role === 'diego') return by(['diego', 'enrique', 'jorge']) || pool.find(v => /es[-_](AR|CO|CL)/i.test(v.lang)) || pool[0];
      return by(['mónica', 'monica', 'paulina']) || pool[0];
    },
    speak(text, role) {
      return new Promise(res => {
        if (!this.available() || !text) return res(false);
        try {
          if (!this.list.length) this.list = speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang));
          const busy = speechSynthesis.speaking || speechSynthesis.pending;
          if (busy) speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text.replace(/«|»|_+/g, ' '));
          this.cur = u; // evita que Chrome libere el objeto antes de tiempo
          const v = this.pick(role); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-ES';
          u.rate = this.rate * (role === 'alejandro' ? 1.08 : role === 'diego' ? 0.96 : 1);
          u.pitch = role === 'alejandro' ? 1.12 : role === 'diego' ? 0.88 : role === 'host' ? 0.95 : 1;
          let done = false;
          const fin = () => { if (!done) { done = true; res(true); } };
          u.onend = fin; u.onerror = fin;
          setTimeout(fin, 3000 + text.length * 95);
          setTimeout(() => { try { speechSynthesis.resume(); speechSynthesis.speak(u); } catch (e) { fin(); } }, busy ? 120 : 0);
        } catch (e) { res(false); }
      });
    },
    stop() { try { speechSynthesis.cancel(); } catch (e) { } }
  };

  /* ---------------- Ruleta ---------------- */
  const SECTORS = [
    { t: 'pts', v: 100 }, { t: 'bank' }, { t: 'pts', v: 300 }, { t: 'premio' },
    { t: 'pts', v: 500 }, { t: 'pista' }, { t: 'pts', v: 200 }, { t: 'lose' },
    { t: 'pts', v: 750 }, { t: 'doble' }, { t: 'pts', v: 200 }, { t: 'sorpresa' },
    { t: 'pts', v: 1000 }, { t: 'pts', v: 400 }, { t: 'pts', v: 500 }, { t: 'super' }
  ];
  const SECTOR_STYLE = {
    bank: { bg: '#07070b', fg: '#ff4b4b', l: ['BANCA', 'RROTA'], name: 'BANCARROTA' },
    premio: { bg: '#c8992c', fg: '#3b0812', l: ['PREMIO'], name: 'PREMIO' },
    super: { bg: '#f2c94c', fg: '#6a0f24', l: ['SUPER', 'PREMIO'], name: 'SUPERPREMIO' },
    lose: { bg: '#9aa3b2', fg: '#0b1633', l: ['PIERDES', 'EL TURNO'], name: 'PIERDES EL TURNO' },
    doble: { bg: '#4a0b1f', fg: '#f4d47e', l: ['×2', 'DOBLE'], name: 'DOBLE PUNTUACIÓN' },
    pista: { bg: '#cdd4df', fg: '#0b1633', l: ['PISTA'], name: 'PISTA' },
    sorpresa: { bg: '#11508a', fg: '#f4d47e', l: ['SORPRESA'], name: 'SORPRESA' },
    desafio: { bg: '#1d6a42', fg: '#ffffff', l: ['DESAFÍO', 'FÚTBOL'], name: 'DESAFÍO FUTBOLÍSTICO' }
  };
  const PTS_COLORS = ['#13306f', '#7d1530', '#1c4595', '#5c0f26'];

  function shade(hex, pct) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = pct / 100;
    r = Math.round(Math.min(255, Math.max(0, r + (f > 0 ? (255 - r) * f : r * f))));
    g = Math.round(Math.min(255, Math.max(0, g + (f > 0 ? (255 - g) * f : g * f))));
    b = Math.round(Math.min(255, Math.max(0, b + (f > 0 ? (255 - b) * f : b * f))));
    return `rgb(${r},${g},${b})`;
  }

  const Wheel = {
    angle: 0, spinning: false, bulbPhase: 0, bulbSpeed: 160,
    sectorName(s) { return s.t === 'pts' ? `${s.v} PUNTOS` : SECTOR_STYLE[s.t].name; },
    init() {
      this.canvas = $('#wheelCanvas'); this.rot = $('#wheelRot'); this.bulbs = $('#bulbs');
      this.draw();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => this.draw());
      this.bulbLoop();
    },
    draw() {
      const c = this.canvas, x = c.getContext('2d'), S = 1100;
      c.width = c.height = S;
      const cx = S / 2, R = S / 2 - 40, n = SECTORS.length, w = (Math.PI * 2) / n;
      x.clearRect(0, 0, S, S);
      // aro exterior
      const rim = x.createLinearGradient(0, 0, S, S);
      rim.addColorStop(0, '#f6dc8e'); rim.addColorStop(0.3, '#b88a26'); rim.addColorStop(0.55, '#f4d47e'); rim.addColorStop(0.8, '#8a6a1e'); rim.addColorStop(1, '#e8c25e');
      x.beginPath(); x.arc(cx, cx, R + 34, 0, Math.PI * 2); x.fillStyle = rim; x.fill();
      x.beginPath(); x.arc(cx, cx, R + 6, 0, Math.PI * 2); x.fillStyle = '#1a1206'; x.fill();
      let pi = 0;
      SECTORS.forEach((s, i) => {
        const a0 = -Math.PI / 2 + i * w, a1 = a0 + w, mid = a0 + w / 2;
        const st = s.t === 'pts' ? { bg: PTS_COLORS[pi++ % 4], fg: '#f4d47e' } : SECTOR_STYLE[s.t];
        const g = x.createRadialGradient(cx, cx, R * 0.12, cx, cx, R);
        g.addColorStop(0, shade(st.bg, -45)); g.addColorStop(0.55, st.bg); g.addColorStop(0.92, shade(st.bg, 12)); g.addColorStop(1, shade(st.bg, -25));
        x.beginPath(); x.moveTo(cx, cx); x.arc(cx, cx, R, a0, a1); x.closePath(); x.fillStyle = g; x.fill();
        // brillo
        const sh = x.createLinearGradient(cx + Math.cos(a0) * R, cx + Math.sin(a0) * R, cx + Math.cos(a1) * R, cx + Math.sin(a1) * R);
        sh.addColorStop(0, 'rgba(255,255,255,0.10)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.15)');
        x.fillStyle = sh; x.fill();
        // texto
        x.save(); x.translate(cx, cx); x.rotate(mid);
        x.fillStyle = st.fg; x.textAlign = 'right'; x.textBaseline = 'middle';
        x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 6; x.shadowOffsetY = 2;
        if (s.t === 'pts') {
          x.font = '700 74px Oswald, Impact, sans-serif'; x.fillText(String(s.v), R - 52, -4);
          x.font = '600 26px Oswald, Impact, sans-serif'; x.fillStyle = '#c5cdd9'; x.fillText('PUNTOS', R - 56 - (String(s.v).length * 38), 2);
        } else if (st.l.length === 1) {
          x.font = '700 46px Oswald, Impact, sans-serif'; x.fillText(st.l[0], R - 50, 0);
        } else {
          x.font = s.t === 'doble' ? '700 64px Oswald, Impact, sans-serif' : '700 40px Oswald, Impact, sans-serif';
          x.fillText(st.l[0], R - 50, -21);
          x.font = '600 32px Oswald, Impact, sans-serif'; x.fillText(st.l[1], R - 50, 23);
        }
        x.restore();
      });
      // separadores y clavijas
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + i * w;
        x.beginPath(); x.moveTo(cx + Math.cos(a) * R * 0.2, cx + Math.sin(a) * R * 0.2); x.lineTo(cx + Math.cos(a) * R, cx + Math.sin(a) * R);
        x.strokeStyle = '#e0b54a'; x.lineWidth = 5; x.stroke();
        const px = cx + Math.cos(a) * (R - 14), py = cx + Math.sin(a) * (R - 14);
        const pg = x.createRadialGradient(px - 3, py - 3, 1, px, py, 11);
        pg.addColorStop(0, '#ffffff'); pg.addColorStop(1, '#7d8798');
        x.beginPath(); x.arc(px, py, 10, 0, Math.PI * 2); x.fillStyle = pg; x.fill();
      }
      // anillo interior y buje
      x.beginPath(); x.arc(cx, cx, R * 0.24, 0, Math.PI * 2);
      const hub = x.createRadialGradient(cx - 30, cx - 30, 10, cx, cx, R * 0.24);
      hub.addColorStop(0, '#fff1c2'); hub.addColorStop(0.45, '#d6a93a'); hub.addColorStop(1, '#6b4f12');
      x.fillStyle = hub; x.fill();
      x.lineWidth = 8; x.strokeStyle = '#3d2c08'; x.stroke();
      x.beginPath(); x.arc(cx, cx, R * 0.17, 0, Math.PI * 2);
      const hub2 = x.createRadialGradient(cx, cx - 20, 5, cx, cx, R * 0.17);
      hub2.addColorStop(0, '#1c3266'); hub2.addColorStop(1, '#060d22');
      x.fillStyle = hub2; x.fill();
      x.fillStyle = '#f4d47e'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '700 64px Oswald, Impact, sans-serif'; x.fillText('R7', cx, cx - 6);
      x.font = '600 18px Oswald, Impact, sans-serif'; x.fillStyle = '#c5cdd9'; x.fillText('LA RULETA', cx, cx + 38);
    },
    bulbLoop() {
      const b = this.bulbs, x = b.getContext('2d'), S = 1100; b.width = b.height = S;
      const N = 40, cx = S / 2, R = S / 2 - 22;
      const frame = () => {
        x.clearRect(0, 0, S, S);
        for (let i = 0; i < N; i++) {
          const a = (i / N) * Math.PI * 2;
          const px = cx + Math.cos(a) * R, py = cx + Math.sin(a) * R;
          const lit = this.spinning ? ((i + this.bulbPhase) % 3 === 0) : ((i + this.bulbPhase) % 2 === 0);
          const g = x.createRadialGradient(px, py, 1, px, py, lit ? 20 : 10);
          if (lit) { g.addColorStop(0, '#fffbe8'); g.addColorStop(0.35, '#ffd96b'); g.addColorStop(1, 'rgba(255,200,60,0)'); }
          else { g.addColorStop(0, '#8a6a2a'); g.addColorStop(1, 'rgba(90,60,20,0)'); }
          x.beginPath(); x.arc(px, py, lit ? 20 : 10, 0, Math.PI * 2); x.fillStyle = g; x.fill();
        }
        this.bulbPhase++;
        setTimeout(frame, this.spinning ? 70 : 380);
      };
      frame();
    },
    weightedIndex(human, safe) {
      const wt = s => safe ? (['pts', 'premio', 'doble'].includes(s.t) ? 1 : 0) : s.t === 'bank' ? (human ? 0.55 : 0.8) : s.t === 'lose' ? (human ? 0.75 : 1) : s.t === 'super' ? 0.6 : 1;
      const tot = SECTORS.reduce((a, s) => a + wt(s), 0);
      let r = Math.random() * tot;
      for (let i = 0; i < SECTORS.length; i++) { r -= wt(SECTORS[i]); if (r <= 0 && wt(SECTORS[i]) > 0) return i; }
      return 0;
    },
    spin(dur, human, safe) {
      return new Promise(res => {
        this.spinning = true;
        const n = SECTORS.length, w = 360 / n;
        const idx = this.weightedIndex(human, safe);
        const jitter = (Math.random() - 0.5) * w * 0.6;
        const target = 180 - (idx + 0.5) * w + jitter;
        const A = this.angle;
        const delta = (((target - A) % 360) + 360) % 360;
        const final = A + (human ? 5 : 3) * 360 + delta;
        const t0 = performance.now();
        let lastSeg = Math.floor(A / w);
        const ptr = $('#pointer');
        const step = now => {
          const t = Math.min(1, (now - t0) / dur);
          const e = 1 - Math.pow(1 - t, 3.4);
          const a = A + (final - A) * e;
          this.rot.style.transform = `rotate(${a}deg)`;
          const seg = Math.floor(a / w);
          if (seg !== lastSeg) {
            lastSeg = seg; SFX.tick();
            ptr.classList.remove('flick'); void ptr.offsetWidth; ptr.classList.add('flick');
          }
          if (t < 1) requestAnimationFrame(step);
          else {
            this.angle = final % 360;
            this.rot.style.transform = `rotate(${this.angle}deg)`;
            this.spinning = false;
            res(SECTORS[idx]);
          }
        };
        requestAnimationFrame(step);
      });
    }
  };

  /* ---------------- Tablero de letras ---------------- */
  const ACC = { 'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U', 'Ü': 'U' };
  const baseOf = ch => ACC[ch] || ch;
  const Board = {
    answer: '', tiles: [],
    set(answer) {
      this.answer = answer.toUpperCase();
      const el = $('#board'); el.innerHTML = '';
      this.tiles = [];
      const words = this.answer.split(' ');
      const total = this.answer.replace(/ /g, '').length;
      const size = total <= 8 ? 66 : total <= 14 ? 56 : total <= 20 ? 48 : 42;
      el.style.setProperty('--ts', size + 'px');
      const maxRow = Math.floor(640 / (size + 6));
      const rows = []; let cur = [];
      let len = 0;
      words.forEach(wd => {
        const add = wd.length + (cur.length ? 1 : 0);
        if (len + add > maxRow && cur.length) { rows.push(cur); cur = []; len = 0; }
        cur.push(wd); len += wd.length + (cur.length > 1 ? 1 : 0);
      });
      if (cur.length) rows.push(cur);
      rows.forEach(r => {
        const row = document.createElement('div'); row.className = 'brow';
        r.forEach((wd, wi) => {
          if (wi) { const gap = document.createElement('div'); gap.className = 'tile gap'; row.appendChild(gap); }
          [...wd].forEach(ch => {
            const t = document.createElement('div');
            t.className = 'tile';
            t.innerHTML = `<div class="tin"><div class="tf tback"></div><div class="tf tfront">${ch}</div></div>`;
            row.appendChild(t);
            this.tiles.push({ ch, base: baseOf(ch), el: t, open: false });
          });
        });
        el.appendChild(row);
      });
    },
    hasBase(L) { return this.tiles.some(t => t.base === baseOf(L)); },
    hiddenBases() { return [...new Set(this.tiles.filter(t => !t.open).map(t => t.base))]; },
    openRatio() { return this.tiles.filter(t => t.open).length / Math.max(1, this.tiles.length); },
    done() { return this.tiles.every(t => t.open); },
    reveal(L) {
      const b = baseOf(L);
      const list = this.tiles.filter(t => !t.open && t.base === b);
      list.forEach((t, i) => { t.open = true; setTimeout(() => { t.el.classList.add('open'); SFX.flip(); }, i * 260); });
      return list.length;
    },
    revealAll() {
      this.tiles.filter(t => !t.open).forEach((t, i) => { t.open = true; setTimeout(() => { t.el.classList.add('open'); SFX.flip(); }, i * 90); });
    },
    clear() { $('#board').innerHTML = ''; this.tiles = []; this.answer = ''; }
  };

  /* ---------------- Confeti ---------------- */
  const Confetti = {
    parts: [], running: false,
    burst(n = 160, x = 600, y = 380) {
      const cols = ['#f4d47e', '#d6a93a', '#c5cdd9', '#a8243f', '#ffffff', '#1c4595'];
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = 4 + Math.random() * 9;
        this.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 6, r: 4 + Math.random() * 6, c: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, life: 120 + Math.random() * 60 });
      }
      if (!this.running) this.loop();
    },
    loop() {
      const cv = $('#confetti'), x = cv.getContext('2d');
      this.running = true;
      const step = () => {
        x.clearRect(0, 0, cv.width, cv.height);
        this.parts = this.parts.filter(p => p.life > 0 && p.y < 900);
        this.parts.forEach(p => {
          p.vy += 0.22; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
          x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.globalAlpha = Math.min(1, p.life / 40);
          x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore();
        });
        if (this.parts.length) requestAnimationFrame(step); else { this.running = false; x.clearRect(0, 0, cv.width, cv.height); }
      };
      step();
    }
  };

  window.ENGINE = { SFX, Voice, Wheel, Board, Confetti, SECTORS, baseOf };
})();
