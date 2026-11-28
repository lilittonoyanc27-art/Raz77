/* La Ruleta de Raz — gráficos SVG: personajes, público, maletín, iconos de premios */
(function () {
  const HAIR = {
    short: c => `
      <path d="M75 56 C71 30 86 17 102 18 C119 18 130 31 125 56 C123 46 119 39 113 36 C104 40 92 40 84 37 C80 42 77 48 75 56 Z" fill="${c}"/>
      <path d="M84 30 Q96 24 110 28 M88 34 Q100 29 114 33" stroke="rgba(255,255,255,.08)" stroke-width="2" fill="none"/>`,
    side: c => `
      <path d="M74 57 C69 28 90 13 109 17 C126 21 131 37 126 57 C124 47 121 41 116 38 C106 33 92 37 80 45 C77 49 75 53 74 57 Z" fill="${c}"/>
      <path d="M79 46 C90 30 112 26 123 40 C114 33 96 33 79 46 Z" fill="${c}" opacity=".85"/>
      <path d="M86 28 Q102 20 118 28" stroke="rgba(255,255,255,.12)" stroke-width="2" fill="none"/>`,
    curly: c => {
      let s = `<path d="M74 58 C70 30 88 16 102 17 C118 17 132 30 126 58 C122 46 116 40 100 40 C86 40 78 46 74 58 Z" fill="${c}"/>`;
      const pts = [[76, 46], [78, 36], [84, 28], [92, 22], [101, 20], [110, 22], [118, 28], [123, 36], [125, 46], [88, 32], [100, 28], [112, 32]];
      pts.forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="7.5" fill="${c}"/><circle cx="${x - 2}" cy="${y - 2}" r="2.5" fill="rgba(255,255,255,.06)"/>`; });
      return s;
    },
    quiff: c => `
      <path d="M76 58 C74 50 75 45 77 41 L80 58 Z M124 58 C126 50 125 45 123 41 L120 58 Z" fill="${c}" opacity=".45"/>
      <path d="M77 46 C74 30 84 18 98 15 C108 9 124 11 128 22 C131 30 128 38 124 44 C121 40 116 37 110 36 C100 38 90 38 82 37 C79 39 78 42 77 46 Z" fill="${c}"/>
      <path d="M84 30 C90 16 108 9 124 16 C112 14 98 18 90 28 Z" fill="rgba(255,255,255,.13)"/>
      <path d="M88 33 C96 24 108 21 120 24 M92 36 C101 30 111 28 122 31 M86 28 C94 19 104 15 114 15" stroke="rgba(255,255,255,.14)" stroke-width="1.5" fill="none" stroke-linecap="round"/>`,
    host: c => `
      <path d="M75 55 C71 30 87 17 103 18 C120 19 130 32 125 55 C123 45 119 38 112 35 L98 35 C90 36 83 38 79 44 C77 47 76 51 75 55 Z" fill="${c}"/>
      <path d="M98 35 C92 30 86 30 80 34" stroke="rgba(0,0,0,.25)" stroke-width="1.5" fill="none"/>
      <path d="M78 52 C77 46 78 42 80 40 M122 52 C123 46 122 42 120 40" stroke="#c9c4bf" stroke-width="2" fill="none" opacity=".6"/>`
  };

  // Cabeza detallada de Raz: rostro juvenil y atractivo, estilo de videojuego deportivo
  function razHead(o) {
    const id = o.id, sk = o.skin, sh = o.shade, hl = o.light, h = o.hair;
    return `
    <g class="head" style="transform-origin:100px 90px">
      <defs>
        <linearGradient id="rhair-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a3222"/><stop offset=".45" stop-color="${h}"/><stop offset="1" stop-color="#0d0805"/></linearGradient>
        <radialGradient id="riris-${id}" cx="45%" cy="40%" r="60%"><stop offset="0" stop-color="#9a6a3c"/><stop offset=".6" stop-color="#5b3518"/><stop offset="1" stop-color="#2a170a"/></radialGradient>
        <linearGradient id="rlip-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8705e"/><stop offset="1" stop-color="#d08d7a"/></linearGradient>
      </defs>
      <path d="M76 52 C74 44 78 38 80 37 L82 62 Z M124 52 C126 44 122 38 120 37 L118 62 Z" fill="${h}" opacity=".55"/>
      <ellipse cx="76.5" cy="60" rx="5" ry="8" fill="${sk}"/><path d="M76 55 Q73.5 60 76.5 65" stroke="${sh}" stroke-width="1.3" fill="none"/>
      <ellipse cx="123.5" cy="60" rx="5" ry="8" fill="${sk}"/><path d="M124 55 Q126.5 60 123.5 65" stroke="${sh}" stroke-width="1.3" fill="none"/>
      <path d="M77 46 C77 24 123 24 123 46 C123 57 122.5 64 120 71 C116 81 108 88 100 88 C92 88 84 81 80 71 C77.5 64 77 57 77 46 Z" fill="url(#face-${id})"/>
      <path d="M81 71 C85 82 92 88 100 88 C108 88 115 82 119 71 C116 78 109 84 100 84 C91 84 84 78 81 71 Z" fill="${sh}" opacity=".28"/>
      <g class="hairg">
        <path d="M77 49 C73 33 80 20 92 15 C100 10 114 9 122 15 C129 20 130 31 126 43 L124 49 C122 42 118 37 112 35 C103 38 92 37 84 35 C80 38 78 43 77 49 Z" fill="url(#rhair-${id})"/>
        <path d="M84 35 C88 24 98 15 112 13 C104 18 98 24 95 33 Z" fill="#5d4130" opacity=".55"/>
        <path d="M95 33 C100 22 110 16 122 16 C114 20 108 26 106 34 Z" fill="#3a271a" opacity=".6"/>
        <path d="M88 30 C93 21 102 15 113 14 M97 31 C102 23 110 18 120 18 M106 33 C110 26 116 22 124 23 M84 34 C86 28 90 23 95 20" stroke="#8a6448" stroke-width="1.2" fill="none" opacity=".55" stroke-linecap="round"/>
        <path d="M112 35 C118 36 122 40 124 46" stroke="#0d0805" stroke-width="1.5" fill="none" opacity=".5"/>
      </g>
      <g class="brows">
        <path class="browL" d="M83 47.5 Q89.5 43.8 97.5 46.5 L97.2 48.6 Q90 46.4 83.4 49.6 Z" fill="#1c120b"/>
        <path class="browR" d="M102.5 46.5 Q110.5 43.8 117 47.5 L116.6 49.6 Q110 46.4 102.8 48.6 Z" fill="#1c120b"/>
      </g>
      <g class="eyes" style="transform-origin:100px 55px">
        <path d="M84.5 55.5 Q90.5 49.6 96.5 55 Q90.5 59.6 84.5 55.5 Z" fill="#fbf7f1"/>
        <path d="M103.5 55 Q109.5 49.6 115.5 55.5 Q109.5 59.6 103.5 55 Z" fill="#fbf7f1"/>
        <circle cx="90.6" cy="54.8" r="3.2" fill="url(#riris-${id})"/><circle cx="109.4" cy="54.8" r="3.2" fill="url(#riris-${id})"/>
        <circle cx="90.6" cy="54.8" r="1.4" fill="#120a05"/><circle cx="109.4" cy="54.8" r="1.4" fill="#120a05"/>
        <circle cx="91.8" cy="53.5" r="1" fill="#fff"/><circle cx="110.6" cy="53.5" r="1" fill="#fff"/><circle cx="89.6" cy="56" r=".45" fill="#fff" opacity=".8"/><circle cx="108.4" cy="56" r=".45" fill="#fff" opacity=".8"/>
        <path d="M84.2 55.4 Q90.5 49.2 96.8 54.8" stroke="#1a100a" stroke-width="1.15" fill="none" stroke-linecap="round"/>
        <path d="M103.2 54.8 Q109.5 49.2 115.8 55.4" stroke="#1a100a" stroke-width="1.15" fill="none" stroke-linecap="round"/>
        <path d="M86 57.6 Q90.5 59.4 95 57.4 M105 57.4 Q109.5 59.4 114 57.6" stroke="${sh}" stroke-width=".8" fill="none" opacity=".6"/>
      </g>
      <path d="M101 59 C100.4 63 99.4 65.5 98.4 67" stroke="${sh}" stroke-width="1" fill="none" opacity=".45"/>
      <path d="M101.4 59 L101.1 65" stroke="${hl}" stroke-width="1.5" opacity=".75" stroke-linecap="round"/>
      <path d="M96.8 68.4 Q98.6 70.2 100.5 69.6 Q102.4 70.2 104.2 68.4" stroke="${sh}" stroke-width="1.1" fill="none" stroke-linecap="round"/>
      <ellipse cx="85" cy="67" rx="5" ry="2.8" fill="#e2846f" opacity=".16"/><ellipse cx="115" cy="67" rx="5" ry="2.8" fill="#e2846f" opacity=".16"/>
      <path d="M94.5 78.2 Q100 81.6 105.5 78.2 Q100 85.4 94.5 78.2 Z" fill="#fff" opacity=".9"/>
      <path d="M94.5 78.2 Q100 86.6 105.5 78.2 Q100 84.6 94.5 78.2 Z" fill="url(#rlip-${id})"/>
      <path class="mouth" d="${MOUTH[o.mouth || 'neutral']}" stroke="#7a3a2e" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <ellipse class="mouth-open" cx="100" cy="80.5" rx="5" ry="3.4" fill="#3a1410" style="transform-origin:100px 80px"/>
      <path d="M98 86 Q100 87 102 86" stroke="${sh}" stroke-width=".9" fill="none" opacity=".5"/>
    </g>`;
  }

  function head(o) {
    const id = o.id;
    if (o.pretty) return razHead(o);
    return `
    <g class="head" style="transform-origin:100px 92px">
      <ellipse cx="75" cy="63" rx="5.5" ry="9" fill="${o.skin}"/>
      <ellipse cx="125" cy="63" rx="5.5" ry="9" fill="${o.skin}"/>
      <path d="M76 50 C76 24 124 24 124 50 L123 70 C121 87 110 97 100 97 C90 97 79 87 77 70 Z" fill="url(#face-${id})"/>
      <path d="M79 74 C83 88 92 95 100 95 C108 95 117 88 121 74 C117 84 109 90 100 90 C91 90 83 84 79 74 Z" fill="${o.shade}" opacity="${o.stubble ? .55 : .25}"/>
      ${HAIR[o.hairStyle](o.hair)}
      <g class="brows">
        <path class="browL" d="M83 49 Q90 45 97 48" stroke="${o.brow || o.hair}" stroke-width="3.2" stroke-linecap="round" fill="none"/>
        <path class="browR" d="M103 48 Q110 45 117 49" stroke="${o.brow || o.hair}" stroke-width="3.2" stroke-linecap="round" fill="none"/>
      </g>
      <g class="eyes" style="transform-origin:100px 56px">
        <ellipse cx="90.5" cy="56" rx="4.6" ry="2.7" fill="#f6f1ea"/>
        <ellipse cx="109.5" cy="56" rx="4.6" ry="2.7" fill="#f6f1ea"/>
        <circle class="iris" cx="91" cy="56.2" r="2.2" fill="${o.eye || '#2a1c12'}"/>
        <circle class="iris" cx="110" cy="56.2" r="2.2" fill="${o.eye || '#2a1c12'}"/>
        <circle cx="91.8" cy="55.4" r=".8" fill="#fff"/><circle cx="110.8" cy="55.4" r=".8" fill="#fff"/>
        <path d="M85.5 54.5 Q90.5 52 95.5 54.5 M104.5 54.5 Q109.5 52 114.5 54.5" stroke="rgba(40,20,10,.55)" stroke-width="1.2" fill="none"/>
      </g>
      ${o.age ? '<path d="M84 61 Q88 63 92 61.5 M108 61.5 Q112 63 116 61 M86 79 Q84 74 85 70 M114 79 Q116 74 115 70" stroke="rgba(90,50,30,.35)" stroke-width="1" fill="none"/>' : ''}
      <path d="M100 58 L97 70 Q100 72.6 103.4 70.6" stroke="${o.shade}" stroke-width="1.7" fill="none" stroke-linecap="round"/>
      ${o.pretty ? `<path d="M101 60 L100 68" stroke="${o.light}" stroke-width="1.4" opacity=".7" stroke-linecap="round"/>
      <ellipse cx="84" cy="70" rx="5" ry="3" fill="#e08a7a" opacity=".18"/><ellipse cx="116" cy="70" rx="5" ry="3" fill="#e08a7a" opacity=".18"/>
      <path d="M86 88 Q100 99 114 88" stroke="${o.shade}" stroke-width="1" fill="none" opacity=".45"/>` : ''}
      <path class="mouth" d="${MOUTH[o.mouth || 'neutral']}" stroke="#6e3329" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <ellipse class="mouth-open" cx="100" cy="82" rx="5.5" ry="3.6" fill="#3a1410" style="transform-origin:100px 81px"/>
    </g>`;
  }

  function defs(o) {
    const id = o.id;
    return `<defs>
      <radialGradient id="face-${id}" cx="44%" cy="38%" r="70%"><stop offset="0" stop-color="${o.light}"/><stop offset=".62" stop-color="${o.skin}"/><stop offset="1" stop-color="${o.shade}"/></radialGradient>
      <linearGradient id="skin-${id}" x1="0" x2="1"><stop offset="0" stop-color="${o.shade}"/><stop offset=".5" stop-color="${o.skin}"/><stop offset="1" stop-color="${o.shade}"/></linearGradient>
      <linearGradient id="cloth-${id}" x1="0" x2="1"><stop offset="0" stop-color="${o.c2}"/><stop offset=".38" stop-color="${o.c1}"/><stop offset=".62" stop-color="${o.c1}"/><stop offset="1" stop-color="${o.c2}"/></linearGradient>
      <linearGradient id="clothV-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(255,255,255,.12)"/><stop offset=".5" stop-color="rgba(255,255,255,0)"/><stop offset="1" stop-color="rgba(0,0,0,.3)"/></linearGradient>
    </defs>`;
  }

  // Brazo: hombro (sx,sy) → codo (ex,ey) → mano (hx,hy)
  function arm(o, side, sleeveFull) {
    const L = side === 'L';
    const sx = L ? 58 : 142, ex = L ? 48 : 152, hx = L ? 50 : 150;
    const sleeve = `url(#cloth-${o.id})`;
    const upper = sleeveFull
      ? `<path d="M${sx} 118 L${ex} 196" stroke="${o.c1}" stroke-width="25" stroke-linecap="round"/><path d="M${sx} 118 L${ex} 196" stroke="${o.c2}" stroke-width="25" stroke-linecap="round" opacity=".35"/>`
      : `<path d="M${sx} 118 L${ex} 196" stroke="url(#skin-${o.id})" stroke-width="17" stroke-linecap="round"/>
         <path d="M${sx} 117 L${(sx + ex) / 2 + (L ? 1 : -1)} 158" stroke="${o.c1}" stroke-width="28" stroke-linecap="round"/>
         <path d="M${(sx + ex) / 2 + (L ? 3 : -3)} 152 L${(sx + ex) / 2 + (L ? 1 : -1)} 160" stroke="${o.trim}" stroke-width="27" stroke-linecap="butt" opacity=".9"/>`;
    const fore = sleeveFull
      ? `<path d="M${ex} 196 L${hx} 256" stroke="${o.c1}" stroke-width="22" stroke-linecap="round"/><path d="M${ex} 196 L${hx} 256" stroke="${o.c2}" stroke-width="22" stroke-linecap="round" opacity=".3"/>
         <path d="M${hx - 9} 254 L${hx + 9} 254" stroke="#f1eee8" stroke-width="5"/>`
      : `<path d="M${ex} 196 L${hx} 258" stroke="url(#skin-${o.id})" stroke-width="15" stroke-linecap="round"/>`;
    const mic = (o.mic && L) ? `<g class="mic"><rect x="${hx - 4}" y="262" width="8" height="30" rx="3" fill="#2a2f3a"/><rect x="${hx - 3}" y="264" width="2" height="26" fill="#6b7384"/><circle cx="${hx}" cy="298" r="9" fill="url(#micg)"/><path d="M${hx - 7} 295 H${hx + 7} M${hx - 7} 300 H${hx + 7}" stroke="#555d6b" stroke-width="1"/></g>` : '';
    const band = (o.captain && !L) ? `<path d="M131 141 L157 147" stroke="#0b1633" stroke-width="10"/><path d="M131 141 L157 147" stroke="#f4d47e" stroke-width="10" stroke-dasharray="1 25" opacity=".6"/><text x="144" y="148" text-anchor="middle" font-family="Oswald, sans-serif" font-weight="700" font-size="9" fill="#ffffff">C</text>` : '';
    return `<g class="arm arm${side}" style="transform-origin:${sx}px 118px">
      ${upper}${band}
      <g class="fore" style="transform-origin:${ex}px 196px">
        ${fore}
        <ellipse cx="${hx}" cy="268" rx="9" ry="11" fill="${o.skin}"/>
        <path d="M${hx - 6} 262 Q${hx} 258 ${hx + 6} 262" stroke="${o.shade}" stroke-width="1.2" fill="none"/>
        ${mic}
      </g>
    </g>`;
  }

  function jerseyTorso(o) {
    const id = o.id;
    return `
      <path d="M89 76 L89 100 Q100 107 111 100 L111 76 Z" fill="url(#skin-${id})"/>
      <path d="M62 104 C70 98 84 96 90 95 L110 95 C116 96 130 98 138 104 C150 110 156 120 156 132 L151 330 L49 330 L44 132 C44 120 50 110 62 104 Z" fill="url(#cloth-${id})"/>
      <path d="M62 104 C70 98 84 96 90 95 L110 95 C116 96 130 98 138 104 C150 110 156 120 156 132 L151 330 L49 330 L44 132 C44 120 50 110 62 104 Z" fill="url(#clothV-${id})"/>
      <path d="M49 140 L53 330 M151 140 L147 330" stroke="${o.trim}" stroke-width="5" opacity=".75"/>
      ${o.stripes ? `<path d="M68 112 L67 330 M82 100 L82 330 M118 100 L118 330 M132 112 L133 330" stroke="${o.trim}" stroke-width="1.3" opacity=".22"/>` : ''}
      <path d="M89 95 L100 114 L111 95 Z" fill="${o.shade}"/>
      <path d="M87 95 L100 116 L113 95" stroke="${o.trim}" stroke-width="5" fill="none" stroke-linejoin="round"/>
      <path d="M72 128 l9 0 l0 9 q0 6 -4.5 8 q-4.5 -2 -4.5 -8 z" fill="${o.trim}" opacity=".9"/>
      <path d="M118 128 h12 M118 133 h9" stroke="${o.trim}" stroke-width="2" opacity=".7"/>
      <text x="100" y="205" text-anchor="middle" font-family="Oswald, Impact, sans-serif" font-weight="700" font-size="58" fill="${o.numColor}" stroke="${o.numStroke || o.trim}" stroke-width="1.6" letter-spacing="1">${o.number}</text>
      <path d="M58 225 C80 232 120 232 142 225" stroke="rgba(0,0,0,.18)" stroke-width="6" fill="none"/>`;
  }

  function suitTorso(o) {
    const id = o.id;
    return `
      <path d="M89 76 L89 100 Q100 107 111 100 L111 76 Z" fill="url(#skin-${id})"/>
      <path d="M85 95 L100 140 L115 95 Z" fill="#eef1f6"/>
      <path d="M96 100 L104 100 L106 108 L102 170 L100 176 L98 170 L94 108 Z" fill="#8a1631"/>
      <path d="M96 100 L104 100 L106 108 L94 108 Z" fill="#6a0f24"/>
      <path d="M62 104 C70 98 80 96 86 95 L100 150 L114 95 C120 96 130 98 138 104 C150 110 156 120 156 132 L152 330 L48 330 L44 132 C44 120 50 110 62 104 Z" fill="url(#cloth-${id})"/>
      <path d="M62 104 C70 98 80 96 86 95 L100 150 L114 95 C120 96 130 98 138 104 C150 110 156 120 156 132 L152 330 L48 330 L44 132 C44 120 50 110 62 104 Z" fill="url(#clothV-${id})"/>
      <path d="M86 95 L78 128 L92 132 L100 150 Z M114 95 L122 128 L108 132 L100 150 Z" fill="${o.c2}" opacity=".9"/>
      <path d="M86 95 L78 128 L92 132 L100 150 M114 95 L122 128 L108 132 L100 150" stroke="rgba(255,255,255,.12)" stroke-width="1.2" fill="none"/>
      <path d="M100 150 L100 330" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/>
      <circle cx="104" cy="200" r="3" fill="#0a0f1d"/><circle cx="104" cy="240" r="3" fill="#0a0f1d"/>
      <path d="M118 140 L136 138 L136 143 L118 145 Z" fill="#d6a93a"/>
      <path d="M126 136 l3 -6 l3 6" fill="#f4d47e"/>`;
  }

  function legs(o) {
    return `<g class="legs">
      <path d="M50 326 L98 326 L96 432 L62 432 Z" fill="${o.c1}"/>
      <path d="M102 326 L150 326 L138 432 L104 432 Z" fill="${o.c1}"/>
      <path d="M50 326 L98 326 L96 432 L62 432 Z M102 326 L150 326 L138 432 L104 432 Z" fill="url(#clothV-${o.id})"/>
      <path d="M58 432 L98 432 L100 446 L52 446 Q52 438 58 432 Z" fill="#07090f"/>
      <path d="M104 432 L142 432 Q148 438 148 446 L102 446 Z" fill="#07090f"/>
      <path d="M56 440 H96 M106 440 H144" stroke="rgba(255,255,255,.12)" stroke-width="1"/>
    </g>`;
  }

  function person(o) {
    const isHost = o.outfit === 'suit';
    const h = isHost ? 450 : 330;
    return `<svg class="person" viewBox="0 0 200 ${h}" xmlns="http://www.w3.org/2000/svg" aria-label="${o.name}">
      ${defs(o)}
      <defs><radialGradient id="micg" cx="35%" cy="35%" r="70%"><stop offset="0" stop-color="#e8edf5"/><stop offset="1" stop-color="#596273"/></radialGradient></defs>
      <g class="body">
        ${isHost ? legs(o) : ''}
        ${isHost ? suitTorso(o) : jerseyTorso(o)}
        ${arm(o, 'L', isHost)}
        ${arm(o, 'R', isHost)}
        ${head(o)}
      </g>
    </svg>`;
  }

  const CAST = {
    razmik: { id: 'razmik', name: 'Raz', skin: '#e2b08a', light: '#f8dcc0', shade: '#b07a56', hair: '#24170e', hairStyle: 'quiff', pretty: true, captain: true, stripes: true, mouth: 'soft', c1: '#f07c1e', c2: '#a8480a', trim: '#ffffff', number: '7', numColor: '#ffffff', numStroke: '#8a3a06', eye: '#3a2414' },
    alejandro: { id: 'alejandro', name: 'Ricardo', skin: '#e3b693', light: '#f6d6b9', shade: '#b07f5e', hair: '#5a391f', hairStyle: 'side', c1: '#1d4596', c2: '#0a1d4c', trim: '#cfd6e2', number: '10', numColor: '#ffffff', numStroke: '#8b97ad', eye: '#4a5a2a' },
    diego: { id: 'diego', name: 'Diego', skin: '#b67f55', light: '#d6a076', shade: '#855432', hair: '#100b09', hairStyle: 'curly', c1: '#e9edf3', c2: '#9aa6b8', trim: '#1b2d5e', number: '9', numColor: '#1b2d5e', numStroke: '#0b1633', eye: '#1e130c' },
    host: { id: 'host', name: 'Presentador', skin: '#dcad88', light: '#f2cfae', shade: '#a77955', hair: '#7b7570', brow: '#5c5652', hairStyle: 'host', c1: '#151d36', c2: '#0a0f20', trim: '#d6a93a', outfit: 'suit', mic: true, age: true, stubble: true }
  };

  const MOUTH = {
    neutral: 'M92 81.5 Q100 85 108 81.5',
    soft: 'M93 77.8 Q100 81.4 107 77.8',
    smile: 'M89.5 79.5 Q100 91 110.5 79.5',
    sad: 'M92 86 Q100 79.5 108 86',
    think: 'M93 83 Q100 82 107 80.5',
    surprised: 'M96 82 Q100 78 104 82 Q100 86 96 82'
  };

  function audience() {
    let s = `<svg viewBox="0 0 300 220" xmlns="http://www.w3.org/2000/svg" class="crowd">
      <defs><linearGradient id="crowdFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1633" stop-opacity="0"/><stop offset="1" stop-color="#03060f" stop-opacity=".9"/></linearGradient>
      <radialGradient id="rim" cx="50%" cy="0%" r="80%"><stop offset="0" stop-color="#3b5ba8" stop-opacity=".5"/><stop offset="1" stop-color="#3b5ba8" stop-opacity="0"/></radialGradient></defs>`;
    const rows = [[40, 0.62, 9], [92, 0.8, 8], [150, 1, 7]];
    const tones = ['#0d1730', '#111d3b', '#0a1229', '#151f3d', '#0f1934'];
    rows.forEach(([y, sc, n], ri) => {
      for (let i = 0; i < n; i++) {
        const x = 18 + i * (290 / n) + (ri % 2 ? 12 : 0) + Math.sin(i * 7.3) * 4;
        const t = tones[(i + ri) % tones.length];
        const d = (0.4 + ((i * 37 + ri * 13) % 10) / 10).toFixed(2);
        s += `<g transform="translate(${x.toFixed(1)} ${y}) scale(${sc})"><g class="fan" style="animation-delay:-${d}s">
          <g class="fan-arms"><path d="M-14 22 L-22 -14 M14 22 L22 -14" stroke="${t}" stroke-width="7" stroke-linecap="round"/></g>
          <path d="M-22 60 C-22 34 -14 26 0 26 C14 26 22 34 22 60 Z" fill="${t}"/>
          <ellipse cx="0" cy="12" rx="11" ry="13" fill="${t}"/>
          <ellipse cx="0" cy="6" rx="10" ry="9" fill="url(#rim)"/>
        </g></g>`;
      }
    });
    s += `<rect width="300" height="220" fill="url(#crowdFade)"/></svg>`;
    return s;
  }

  const ICONS = {
    ball: '<circle cx="32" cy="32" r="22"/><path d="M32 22 l9 6.5 -3.4 10.5 h-11.2 L23 28.5 Z"/><path d="M32 22 V10 M41 28.5 l11 -4 M37.6 39 l6.5 9.5 M26.4 39 l-6.5 9.5 M23 28.5 l-11 -4"/>',
    boot: '<path d="M14 18 h16 v16 l18 6 q6 2 6 8 v4 H12 Z"/><path d="M18 52 v4 M28 52 v4 M38 52 v4 M48 52 v4"/><path d="M30 26 h-6 M30 30 h-6"/>',
    shirt: '<path d="M22 10 l-12 8 5 10 6 -3 v29 h22 V25 l6 3 5 -10 -12 -8 q-4 6 -10 6 t-10 -6 Z"/><text x="32" y="44" text-anchor="middle" font-size="16" font-family="Oswald" stroke="none" fill="currentColor">7</text>',
    ticket: '<path d="M8 20 h48 v8 a4 4 0 0 0 0 8 v8 H8 v-8 a4 4 0 0 0 0 -8 Z"/><path d="M24 20 v24" stroke-dasharray="3 3"/><path d="M32 28 h16 M32 36 h12"/>',
    headset: '<path d="M14 36 v-6 a18 18 0 0 1 36 0 v6"/><rect x="10" y="34" width="10" height="16" rx="4"/><rect x="44" y="34" width="10" height="16" rx="4"/><path d="M50 50 q0 6 -10 7 h-6"/>',
    pad: '<path d="M18 22 h28 q10 0 12 12 l2 10 q1 8 -6 8 q-4 0 -7 -5 l-3 -5 H20 l-3 5 q-3 5 -7 5 q-7 0 -6 -8 l2 -10 q2 -12 12 -12 Z"/><path d="M20 31 v8 M16 35 h8"/><circle cx="43" cy="32" r="2"/><circle cx="48" cy="37" r="2"/>',
    scarf: '<path d="M12 14 l40 22 -6 10 -40 -22 Z"/><path d="M20 18 l-6 10 M30 24 l-6 10 M40 29 l-6 10"/><path d="M46 46 l-4 10 M50 42 l2 12"/>',
    trophy: '<path d="M20 10 h24 v12 a12 12 0 0 1 -24 0 Z"/><path d="M20 14 h-8 q0 12 10 14 M44 14 h8 q0 12 -10 14"/><path d="M32 34 v10 M24 54 h16 l-2 -10 h-12 Z"/>',
    plane: '<path d="M8 36 l48 -18 q4 0 2 4 l-22 26 -6 -10 -10 6 -2 -6 Z"/><path d="M30 38 l26 -20"/>'
  };
  function icon(name, size) {
    return `<svg viewBox="0 0 64 64" width="${size || 48}" height="${size || 48}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="picon">${ICONS[name] || ICONS.trophy}</svg>`;
  }

  function goal() {
    let net = '';
    for (let x = 40; x <= 560; x += 20) net += `<path d="M${x} 40 L${x + (x - 300) * 0.06} 250"/>`;
    for (let y = 40; y <= 250; y += 18) net += `<path d="M40 ${y} L560 ${y}"/>`;
    return `<svg viewBox="0 0 600 380" class="goal-svg" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f6b43"/><stop offset="1" stop-color="#0d3a22"/></linearGradient></defs>
      <rect x="0" y="250" width="600" height="130" fill="url(#grass)"/>
      <path d="M0 290 H600 M0 335 H600" stroke="rgba(255,255,255,.06)" stroke-width="20"/>
      <path d="M120 250 L80 380 M480 250 L520 380" stroke="rgba(255,255,255,.5)" stroke-width="3"/>
      <g stroke="rgba(255,255,255,.22)" stroke-width="1">${net}</g>
      <path d="M40 252 V40 H560 V252" stroke="#f3f5f8" stroke-width="10" fill="none" stroke-linejoin="round"/>
      <g id="keeper" class="keeper">
        <ellipse cx="300" cy="140" rx="15" ry="17" fill="#c8946c"/>
        <path d="M300 122 c-14 0 -17 10 -15 16 c4 -6 26 -6 30 0 c2 -6 -1 -16 -15 -16 Z" fill="#1b130e"/>
        <path d="M274 160 Q300 152 326 160 L322 222 H278 Z" fill="#d6a93a"/>
        <text x="300" y="200" text-anchor="middle" font-family="Oswald" font-size="24" font-weight="700" fill="#0b1633">1</text>
        <path d="M276 166 L240 132 M324 166 L360 132" stroke="#d6a93a" stroke-width="13" stroke-linecap="round"/>
        <circle cx="238" cy="128" r="9" fill="#f3f5f8"/><circle cx="362" cy="128" r="9" fill="#f3f5f8"/>
        <path d="M284 222 L278 250 M316 222 L322 250" stroke="#0b1633" stroke-width="14" stroke-linecap="round"/>
      </g>
      <g id="ball" class="pball"><circle cx="300" cy="340" r="17" fill="#f6f7fa"/><path d="M300 330 l8 6 -3 9 h-10 l-3 -9 Z" fill="#141a28"/><path d="M300 323 v7 M308 336 l7 -2 M305 345 l4 6 M295 345 l-4 6 M292 336 l-7 -2" stroke="#141a28" stroke-width="2"/></g>
    </svg>`;
  }

  window.ART = { person, CAST, MOUTH, audience, icon, goal };
})();
