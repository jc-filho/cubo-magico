{
  const COL = {
    U: '#f4f4f0',
    D: '#ffd500',
    F: '#009b48',
    B: '#0046ad',
    R: '#c41e3a',
    L: '#ff5800'
  };

  const BG = {
    N: ['#14151a', '#f1efe9'],
    U: ['#2b2e36', '#f1efe9'],
    D: ['#3a3318', '#f1efe9'],
    F: ['#0a3d2a', '#f1efe9'],
    B: ['#0a2a5e', '#f1efe9'],
    R: ['#5a0f1f', '#f1efe9'],
    L: ['#5c2400', '#f1efe9']
  };

  const DIRS = [
    [0, 1, 0, 'U'],
    [0, -1, 0, 'D'],
    [0, 0, 1, 'F'],
    [0, 0, -1, 'B'],
    [1, 0, 0, 'R'],
    [-1, 0, 0, 'L']
  ];

  const NAMES = {
    U: 'Cima',
    D: 'Baixo',
    R: 'Direita',
    L: 'Esquerda',
    F: 'Frente',
    B: 'Trás'
  };

  const MOVES = {
    U: [1, 1, -1],
    D: [1, -1, 1],
    R: [0, 1, -1],
    L: [0, -1, 1],
    F: [2, 1, -1],
    B: [2, -1, 1]
  };

  const AX = ['x', 'y', 'z'];
  const $ = id => document.getElementById(id);

  function bg(f) {
    const [b, i] = BG[f];
    const s = document.body.style;
    s.setProperty('--bg', b);
    s.setProperty('--ink', i);
  }

  /* ---------- Álgebra linear ---------- */
  const I3 = () => [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const mul = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const mv = (A, v) => A.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const tr = A => [0, 1, 2].map(i => [0, 1, 2].map(j => A[j][i]));
  const rnd = A => A.map(r => r.map(x => Math.round(x) + 0));

  function rot(ax, t) {
    const c = Math.cos(t);
    const s = Math.sin(t);
    if (ax === 0) return [[1, 0, 0], [0, c, -s], [0, s, c]];
    if (ax === 1) return [[c, 0, s], [0, 1, 0], [-s, 0, c]];
    return [[c, -s, 0], [s, c, 0], [0, 0, 1]];
  }

  const det = A => (
    A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1])
    - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0])
    + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0])
  );

  /* ---------- Estado: 26 peças com posição p e orientação O ---------- */
  let cubies = [];

  function build() {
    cubies = [];
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          if (!x && !y && !z) continue;
          cubies.push({
            p: [x, y, z],
            O: I3(),
            faces: DIRS.map(d => ({
              n: [d[0], d[1], d[2]],
              col: (x * d[0] + y * d[1] + z * d[2]) === 1 ? COL[d[3]] : null
            }))
          });
        }
      }
    }
  }

  build();

  const C = $('cv');
  const ctx = C.getContext('2d');
  const stage = $('stage');
  const DEFAULT_YAW = -0.62;
  const DEFAULT_PITCH = 0.5;
  const D = 9;
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

  let yaw = DEFAULT_YAW;
  let pitch = DEFAULT_PITCH;
  let queue = [];
  let cur = null;
  let hist = [];
  let count = 0;
  let scrambled = false;
  let solving = false;
  let t0 = null;
  let elapsed = 0;
  let timing = false;
  let SPD = 1;
  let lastInt = 0;
  let tIntro = Infinity;

  function solved() {
    const m = {};
    for (const c of cubies) {
      for (const f of c.faces) {
        if (!f.col) continue;
        const k = mv(c.O, f.n).join(',');
        if (m[k] && m[k] !== f.col) return false;
        m[k] = f.col;
      }
    }
    return true;
  }

  function enqueue(f, prime, opt = {}) {
    queue.push({
      f,
      prime,
      fast: !!opt.fast,
      rec: opt.rec !== false,
      user: !!opt.user
    });
  }

  function startNext(now) {
    if (cur || !queue.length) return;
    const m = queue.shift();
    const [ai, L, q0] = MOVES[m.f];
    const q = m.prime ? -q0 : q0;

    cur = { ...m, ai, L, q, t0: now, dur: (m.fast ? 130 : 260) / SPD };
    if (m.rec) hist.push({ f: m.f, prime: m.prime });
    if (m.user && scrambled && !timing && !solved()) {
      timing = true;
      t0 = performance.now() - elapsed;
    }

    count++;
    bg(m.f);
    showMove(cur);
    syncButtons();
  }

  function commit() {
    const R = rnd(rot(cur.ai, (cur.q * Math.PI) / 2));
    for (const c of cubies) {
      if (c.p[cur.ai] === cur.L) {
        c.p = mv(R, c.p).map(Math.round);
        c.O = rnd(mul(R, c.O));
      }
    }
    cur = null;

    if (!queue.length && solved()) {
      if (timing || solving) {
        timing = false;
        solving = false;
        msg('Resolvido! O cubo voltou ao ponto de partida.');
      }
      scrambled = false;
    }

    stats();
    syncButtons();
  }

  /* ---------- Leitura da matriz ---------- */
  const fm = x => {
    const v = Math.abs(x) < 5e-4 ? 0 : x;
    return (v < 0 ? '−' : '') + Math.abs(v);
  };
  const matH = A => A.flat().map(x => `<span>${fm(x)}</span>`).join('');

  function showMove(m) {
    const R = rnd(rot(m.ai, (m.q * Math.PI) / 2));
    $('mName').textContent = m.f + (m.prime ? '′' : '') + ' · ' + NAMES[m.f];
    $('mR').innerHTML = matH(R);
    $('mProp').textContent = `R · p gira ${m.q > 0 ? '+' : '−'}90° no eixo ${AX[m.ai]} · det = ${det(R)} · Rᵀ = R⁻¹`;
  }

  function stats() {
    $('sMoves').textContent = count;
  }

  function msg(t) {
    $('cap').textContent = t;
  }

  /* ---------- Desenho ---------- */
  let W = 0;
  let H = 0;
  let dpr = 1;

  new ResizeObserver(() => {
    dpr = devicePixelRatio || 1;
    W = stage.clientWidth;
    H = stage.clientHeight;
    C.width = W * dpr;
    C.height = H * dpr;
  }).observe(stage);

  const ease = k => (k < 0.5 ? 2 * k * k : 1 - ((-2 * k + 2) ** 2) / 2);
  const eo = k => 1 - Math.pow(1 - k, 4);

  function proj(v) {
    const f = Math.min(W * 1.1, H) * 1.7;
    const k = f / (D - v[2]);
    return [W / 2 + v[0] * k, H * 0.46 - v[1] * k];
  }

  function tang(n) {
    const k = n[0] ? 0 : n[1] ? 1 : 2;
    const u = [0, 0, 0];
    const v = [0, 0, 0];
    u[(k + 1) % 3] = 1;
    v[(k + 2) % 3] = 1;
    return [u, v];
  }

  const kc = {};
  let drag = null;
  const bigEl = document.querySelector('.big');

  function poly(p, col, lw) {
    ctx.beginPath();
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < 4; i++) ctx.lineTo(p[i][0], p[i][1]);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.fill();
    ctx.stroke();
  }

  function frame(now) {
    const ik = reduce ? 1 : Math.max(0, Math.min(1, (now - tIntro) / 2000));
    const ex = 1 + 3.2 * (1 - eo(ik));
    if (ik >= 1) startNext(now);

    let A = null;
    if (cur) {
      const k = Math.min(1, (now - cur.t0) / cur.dur);
      A = rot(cur.ai, (cur.q * Math.PI) / 2 * ease(k));
      if (k >= 1) {
        commit();
        A = null;
        startNext(now);
        if (cur) A = rot(cur.ai, 0);
      }
    }

    if (kc.camL) { yaw -= 0.035; lastInt = now; }
    if (kc.camR) { yaw += 0.035; lastInt = now; }
    if (kc.camU) { pitch = Math.max(-1.45, pitch - 0.03); lastInt = now; }
    if (kc.camD) { pitch = Math.min(1.45, pitch + 0.03); lastInt = now; }
    if (!reduce && !drag && !cur && !queue.length && now - lastInt > 2500) yaw += 0.0025;

    const V = mul(rot(0, pitch), rot(1, yaw + (1 - eo(ik)) * 2.4));
    bigEl.style.setProperty('--px', Math.sin(yaw) * W * 0.07 + 'px');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const sh = proj(mv(V, [0, -2.7, 0]));
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.beginPath();
    ctx.ellipse(sh[0], sh[1] + 8, Math.min(W, H) * 0.3 * ik, Math.min(W, H) * 0.055 * ik, 0, 0, 7);
    ctx.fill();

    const groups = [[], []];
    for (const c of cubies) {
      const inL = !!(cur && c.p[cur.ai] === cur.L);
      const P = sc(inL ? mv(A, c.p) : c.p, ex);
      const M = inL ? mul(A, c.O) : c.O;

      for (const f of c.faces) {
        let show = !!f.col;
        if (!show && cur) {
          const s = Math.sign(cur.L);
          const n0 = mv(c.O, f.n)[cur.ai];
          if (inL && n0 === -s) show = true;
          else if (!inL && c.p[cur.ai] === cur.L - s && n0 === s) show = true;
        }
        if (!show) continue;

        const nw = mv(M, f.n);
        const cw = add(P, sc(nw, 0.5));
        const nv = mv(V, nw);
        const cv = mv(V, cw);
        if (dot(nv, [-cv[0], -cv[1], D - cv[2]]) <= 0) continue;

        const [u, v] = tang(f.n);
        const pts = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) =>
          proj(mv(V, add(P, mv(M, add(sc(f.n, 0.5), add(sc(u, a * 0.5), sc(v, b * 0.5)))))))
        );
        groups[inL ? 1 : 0].push({ pts, col: f.col });
      }
    }

    let order = [groups[0]];
    if (cur) {
      const camW = mv(tr(V), [0, 0, D]);
      const s = Math.sign(cur.L);
      order = camW[cur.ai] * s > 0.5 ? [groups[0], groups[1]] : [groups[1], groups[0]];
    }

    ctx.lineJoin = 'round';
    for (const g of order) {
      for (const q of g) {
        poly(q.pts, '#101114', 2.5);
        if (q.col) {
          const cx = q.pts.reduce((s, p) => s + p[0], 0) / 4;
          const cy = q.pts.reduce((s, p) => s + p[1], 0) / 4;
          poly(q.pts.map(p => [cx + (p[0] - cx) * 0.84, cy + (p[1] - cy) * 0.84]), q.col, 3);
        }
      }
    }

    if (timing) elapsed = performance.now() - t0;
    const s = Math.floor(elapsed / 1000);
    $('sTime').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    requestAnimationFrame(frame);
  }

  /* ---------- Controles ---------- */
  stage.addEventListener('pointerdown', e => {
    drag = [e.clientX, e.clientY];
    lastInt = performance.now();
    stage.setPointerCapture(e.pointerId);
    stage.style.cursor = 'grabbing';
  });

  stage.addEventListener('pointermove', e => {
    if (!drag) return;
    yaw += (e.clientX - drag[0]) * 0.01;
    pitch = Math.max(-1.45, Math.min(1.45, pitch + (e.clientY - drag[1]) * 0.01));
    drag = [e.clientX, e.clientY];
  });

  const endDrag = () => {
    drag = null;
    lastInt = performance.now();
    stage.style.cursor = 'grab';
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('dblclick', () => {
    yaw = DEFAULT_YAW;
    pitch = DEFAULT_PITCH;
    lastInt = performance.now();
    msg('Câmera centralizada.');
  });

  $('moves').innerHTML = ['U', 'D', 'R', 'L', 'F', 'B'].flatMap(f =>
    [false, true].map(p => (
      `<button class="mv" style="--c:${COL[f]}" data-f="${f}" data-p="${p ? 1 : 0}" title="${NAMES[f]} ${p ? 'anti-horário' : 'horário'}"><i></i>${f}${p ? '′' : ''}</button>`
    ))
  ).join('');

  $('moves').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) enqueue(b.dataset.f, b.dataset.p === '1', { user: true });
  });

  const idle = () => !cur && !queue.length;

  function syncButtons() {
    const ready = idle();
    $('bScr').disabled = !ready;
    $('bSol').disabled = !ready || !hist.length;
    $('bUndo').disabled = !ready || !hist.length;
  }

  function scramble() {
    if (!idle()) return;
    let last = '';
    for (let i = 0; i < 22; i++) {
      let f;
      do {
        f = 'UDRLFB'[Math.floor(Math.random() * 6)];
      } while (f === last);
      last = f;
      enqueue(f, Math.random() < 0.5, { fast: true });
    }
    scrambled = true;
    solving = false;
    timing = false;
    elapsed = 0;
    syncButtons();
    msg('22 giros aleatórios. O tempo conta a partir do seu primeiro giro.');
  }

  function solve() {
    if (!idle()) return;
    if (!hist.length) {
      msg('Já está resolvido.');
      return;
    }
    const inv = hist.slice().reverse();
    hist = [];
    inv.forEach(h => enqueue(h.f, !h.prime, { fast: true, rec: false }));
    solving = true;
    timing = false;
    syncButtons();
    msg(`Aplicando ${inv.length} matrizes inversas, da última para a primeira.`);
  }

  function undo() {
    if (!idle() || !hist.length) return;
    const h = hist.pop();
    enqueue(h.f, !h.prime, { rec: false });
    syncButtons();
  }

  function reset() {
    queue = [];
    cur = null;
    build();
    hist = [];
    count = 0;
    scrambled = false;
    solving = false;
    timing = false;
    elapsed = 0;
    bg('N');
    $('mName').textContent = '—';
    $('mR').innerHTML = matH(I3());
    $('mProp').textContent = 'p′ = R · p';
    stats();
    syncButtons();
    msg('Cubo reiniciado.');
  }

  $('bScr').onclick = scramble;
  $('bSol').onclick = solve;
  $('bUndo').onclick = undo;
  $('bReset').onclick = reset;

  function setSpd(v) {
    SPD = Math.max(0.25, Math.min(8, v));
    $('spd').value = SPD;
    $('spdOut').textContent = SPD + '×';
  }

  $('spd').addEventListener('input', e => setSpd(+e.target.value));
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b && e.detail) b.blur();
  });

  const flash = sel => {
    const b = document.querySelector(sel);
    if (b) {
      b.classList.add('hit');
      setTimeout(() => b.classList.remove('hit'), 140);
    }
  };

  function run(a) {
    if (a.startsWith('m:')) {
      const f = a[2];
      const p = a.length > 3;
      enqueue(f, p, { user: true });
      flash(`[data-f=${f}][data-p="${p ? 1 : 0}"]`);
      return;
    }

    const actions = {
      scr: () => { scramble(); flash('#bScr'); },
      sol: () => { solve(); flash('#bSol'); },
      undo: () => { undo(); flash('#bUndo'); },
      reset: () => { reset(); flash('#bReset'); },
      up: () => setSpd(SPD + 0.25),
      dn: () => setSpd(SPD - 0.25),
      about: () => openDeck()
    };
    actions[a]?.();
  }

  addEventListener('keydown', e => {
    if (!dlg.hidden || deckOn()) return;
    const t = e.target.tagName;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      undo();
      flash('#bUndo');
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || t === 'INPUT') return;

    const c = combo(e);
    let a = actOf(c);
    if (!a) {
      if ((c === '=' || c === 'Shift++') && BIND.up === '+') a = 'up';
      else if ((c === '_' || c === 'Shift+-') && BIND.dn === '-') a = 'dn';
    }
    if (!a) return;
    if (t === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;

    e.preventDefault();
    if (a.startsWith('cam')) {
      kc[a] = true;
      return;
    }
    run(a);
  });

  addEventListener('keyup', e => {
    const k = nk(e);
    for (const a of ['camL', 'camR', 'camU', 'camD']) {
      if (BIND[a].replace('Shift+', '') === k) delete kc[a];
    }
  });

  addEventListener('blur', () => {
    for (const k in kc) delete kc[k];
  });

  /* ---------- Teclas personalizáveis ---------- */
  const FACES = ['U', 'D', 'R', 'L', 'F', 'B'];
  const ACT = [
    ...FACES.flatMap(f => [0, 1].map(p => [
      'm:' + f + (p ? '′' : ''),
      NAMES[f] + (p ? ' anti-horário' : ' horário') + ' (' + f + (p ? '′' : '') + ')'
    ])),
    ['scr', 'Embaralhar'],
    ['sol', 'Resolver'],
    ['undo', 'Desfazer'],
    ['reset', 'Reiniciar'],
    ['up', 'Velocidade +'],
    ['dn', 'Velocidade −'],
    ['camL', 'Câmera para a esquerda'],
    ['camR', 'Câmera para a direita'],
    ['camU', 'Câmera para cima'],
    ['camD', 'Câmera para baixo'],
    ['about', 'Abrir os slides (Sobre)']
  ];

  const DEF = {
    scr: 'Espaço',
    sol: 'Enter',
    undo: 'Backspace',
    reset: 'Escape',
    up: '+',
    dn: '-',
    camL: 'ArrowLeft',
    camR: 'ArrowRight',
    camU: 'ArrowUp',
    camD: 'ArrowDown',
    about: 'M'
  };
  FACES.forEach(f => {
    DEF['m:' + f] = f;
    DEF['m:' + f + '′'] = 'Shift+' + f;
  });

  let BIND = { ...DEF };
  try {
    Object.assign(BIND, JSON.parse(localStorage.getItem('cubo.keys') || '{}'));
  } catch (_) {}

  const saveB = () => {
    try {
      localStorage.setItem('cubo.keys', JSON.stringify(BIND));
    } catch (_) {}
  };

  const nk = e => (e.key === ' ' ? 'Espaço' : e.key.length === 1 ? e.key.toUpperCase() : e.key);
  const combo = e => {
    const k = nk(e);
    return ((e.shiftKey && (k.length > 1 || /[A-Z]/.test(k))) ? 'Shift+' : '') + k;
  };
  const actOf = c => Object.keys(BIND).find(a => BIND[a] === c);
  const AR = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' };
  const disp = c => c.replace('Shift+', '⇧ ').replace(/Arrow\w+/, m => AR[m]);

  const dlg = $('dlg');
  let capId = null;

  function renderCfg() {
    $('dL').innerHTML = ACT.map(a => (
      `<div><span>${a[1]}</span><button data-a="${a[0]}" class="${capId === a[0] ? 'cap' : ''}">${capId === a[0] ? 'Aperte…' : disp(BIND[a[0]])}</button></div>`
    )).join('');
  }

  function openCfg() {
    dlg.hidden = false;
    capId = null;
    renderCfg();
    $('dOk').focus();
  }

  function closeCfg() {
    dlg.hidden = true;
    capId = null;
    $('bGear').focus();
  }

  $('bGear').onclick = openCfg;
  $('dX').onclick = closeCfg;
  $('dOk').onclick = closeCfg;
  $('dR').onclick = () => {
    BIND = { ...DEF };
    saveB();
    capId = null;
    renderCfg();
  };
  $('dL').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) {
      capId = b.dataset.a;
      renderCfg();
    }
  });
  dlg.addEventListener('click', e => {
    if (e.target === dlg) closeCfg();
  });

  addEventListener('keydown', e => {
    if (dlg.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (capId) {
        capId = null;
        renderCfg();
      } else {
        closeCfg();
      }
      return;
    }
    if (!capId) return;
    if (['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;

    e.preventDefault();
    e.stopPropagation();
    const c = combo(e);
    const o = actOf(c);
    if (o && o !== capId) BIND[o] = BIND[capId];
    BIND[capId] = c;
    saveB();
    capId = null;
    renderCfg();
  }, true);

  /* ---------- Slides de abertura ---------- */
  const deckOn = () => document.body.classList.contains('deck');
  const dk = $('deck');
  const sls = [...dk.querySelectorAll('.sl')];
  let di = 0;

  sls.forEach(x => x.querySelectorAll('h2').forEach(h => {
    h.innerHTML = h.textContent.split(' ').map((w, i) => `<span class='w' style='--i:${i}'><span>${w}</span></span>`).join(' ');
  }));

  function countUp(el) {
    const to = +el.dataset.n;
    const t = performance.now();
    (function f(n) {
      const k = Math.min(1, (n - t) / 1400);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(f);
    })(t);
  }

  function slide(n, first) {
    n = Math.max(0, Math.min(sls.length - 1, n));
    if (!first && n === di) return;
    const old = sls[di];
    const s = sls[n];

    sls.forEach(x => {
      if (x !== old && x !== s) x.classList.remove('on', 'out');
    });
    if (!first) {
      old.classList.remove('on');
      old.classList.add('out');
    }

    di = n;
    s.classList.remove('out');
    s.classList.add('on');
    setTimeout(() => {
      if (old !== s) old.classList.remove('out');
    }, 1050);

    dk.style.setProperty('--nk', s.style.getPropertyValue('--k'));
    dk.style.setProperty('--ns', s.style.getPropertyValue('--s'));
    $('dPr').style.transform = `scaleX(${(n + 1) / sls.length})`;
    $('dN').textContent = `${n + 1} / ${sls.length}`;
    $('dBk').disabled = n === 0;
    $('dNx').hidden = n === sls.length - 1;
    s.querySelectorAll('[data-n]').forEach(countUp);
  }

  function openDeck() {
    document.body.classList.add('deck');
    sls.forEach(x => x.classList.remove('on', 'out'));
    setTimeout(() => slide(0, true), 350);
  }

  function closeDeck() {
    document.body.classList.remove('deck');
    if (tIntro === Infinity) tIntro = performance.now() + 500;
    lastInt = performance.now();
  }

  const nextS = () => (di < sls.length - 1 ? slide(di + 1) : closeDeck());
  const prevS = () => slide(di - 1);

  $('dNx').onclick = nextS;
  $('dBk').onclick = prevS;
  $('dSk').onclick = closeDeck;
  $('dGo').onclick = closeDeck;
  $('bAbout').onclick = openDeck;

  addEventListener('keydown', e => {
    if (!deckOn() || !dlg.hidden) return;
    const b = e.target.tagName === 'BUTTON';
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || (!b && (e.key === ' ' || e.key === 'Enter'))) nextS();
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') prevS();
    else if (e.key === 'Escape') closeDeck();
    else return;
    e.preventDefault();
  });

  let sx = null;
  dk.addEventListener('pointerdown', e => { sx = e.clientX; });
  dk.addEventListener('pointerup', e => {
    if (sx !== null && Math.abs(e.clientX - sx) > 60) (e.clientX < sx ? nextS : prevS)();
    sx = null;
  });

  let wl = 0;
  dk.addEventListener('wheel', e => {
    const n = Date.now();
    if (n - wl < 1000 || Math.abs(e.deltaY) < 20) return;
    wl = n;
    if (e.deltaY > 0) nextS();
    else prevS();
  }, { passive: true });

  setTimeout(() => slide(0, true), 700);

  $('mR').innerHTML = matH(I3());
  bg('N');
  stats();
  syncButtons();
  setTimeout(() => document.documentElement.classList.add('go'), 250);
  requestAnimationFrame(frame);
}
