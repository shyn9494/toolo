/* toolo — аркады: сапёр, блоки, арканоид, захват поля. Свой код, без библиотек. */
(function (T) {
  'use strict';
  const g = (b, s) => b.querySelector(s);
  const TOOL = {};
  const alive = el => document.body.contains(el);
  const sc = (L, best, k) => `<div class="gm-sc"><div><small>${L({ ru: 'Очки', kk: 'Ұпай', en: 'Score' })}</small><b data-s>0</b></div><div><small>${L({ ru: 'Рекорд', kk: 'Рекорд', en: 'Best' })}</small><b data-b>${best(k)}</b></div></div>`;
  const ovl = (L, title, msg) => `<div class="gm-ov" data-ov><b data-t>${title}</b><p data-msg>${msg}</p><button type="button" class="tm-btn" data-go>${L({ ru: 'Играть', kk: 'Ойнау', en: 'Play' })}</button></div>`;
  function overlay(box, L, t, m, btn) { const ov = g(box, '[data-ov]'); ov.hidden = false; g(ov, '[data-t]').textContent = t; g(ov, '[data-msg]').textContent = m; g(ov, '[data-go]').textContent = btn || L({ ru: 'Ещё раз', kk: 'Тағы да', en: 'Play again' }); }
  // кнопки удержания для телефона: повтор, пока палец на кнопке
  function hold(btn, fn, rep) {
    let t = null, t2 = null;
    const stop = () => { clearTimeout(t); clearInterval(t2); };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); fn(); if (rep) t = setTimeout(() => { t2 = setInterval(fn, rep); }, 220); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, stop));
  }

  // ---------- Сапёр ----------
  TOOL.mines = (c, GM) => {
    const { L, best, shell } = GM;
    const LV = [{ k: 'e', w: 9, h: 9, m: 10, t: L({ ru: 'Новичок', kk: 'Бастауыш', en: 'Beginner' }) }, { k: 'm', w: 16, h: 16, m: 40, t: L({ ru: 'Любитель', kk: 'Әуесқой', en: 'Intermediate' }) }, { k: 'h', w: 30, h: 16, m: 99, t: L({ ru: 'Профи', kk: 'Шебер', en: 'Expert' }) }];
    const box = shell(c, L({ ru: '💣 Сапёр', kk: '💣 Сапер', en: '💣 Minesweeper' }), `
      <div class="gm-top"><div class="gm-sc"><div><small>${L({ ru: 'Мины', kk: 'Миналар', en: 'Mines' })}</small><b data-m>10</b></div><div><small>${L({ ru: 'Время', kk: 'Уақыт', en: 'Time' })}</small><b data-tm>0</b></div><div><small>${L({ ru: 'Рекорд', kk: 'Рекорд', en: 'Best' })}</small><b data-b>—</b></div></div>
      <div class="tm-chips" data-lv>${LV.map((l, i) => `<button type="button" data-i="${i}" class="${i ? '' : 'on'}">${l.t}</button>`).join('')}</div></div>
      <div class="tm-chips" style="margin-bottom:8px"><button type="button" data-fl>🚩 ${L({ ru: 'Режим флажков', kk: 'Жалауша режимі', en: 'Flag mode' })}</button></div>
      <div class="gm-cv" style="overflow:auto"><div data-g style="display:grid;gap:2px;padding:6px;background:#9aa8b2;border-radius:14px;width:max-content;margin:0 auto"></div></div>
      <p class="tm-note" style="text-align:center">${L({ ru: 'Нажмите на клетку, чтобы открыть. Флажок — правая кнопка мыши, долгое нажатие или режим флажков. Нажатие на открытую цифру открывает соседей, если флажков вокруг достаточно.', kk: 'Ашу үшін ұяшықты басыңыз. Жалауша — тінтуірдің оң жақ батырмасы, ұзақ басу не жалауша режимі. Ашық санды басу көршілерін ашады.', en: 'Tap a cell to open it. Flag with right click, long press or flag mode. Tapping an opened number opens its neighbours when enough flags are around.' })}</p>`);
    const gb = g(box, '[data-g]'); let lv = LV[0], cells, open, flags, started, over, timer, t0, flagMode = false;
    const COL = ['', '#1d4ed8', '#15803d', '#dc2626', '#1e3a8a', '#7f1d1d', '#0e7490', '#111', '#6b7280'];
    const at = (x, y) => (x >= 0 && y >= 0 && x < lv.w && y < lv.h) ? cells[y * lv.w + x] : null;
    const nb = c => { const r = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) { const n = at(c.x + dx, c.y + dy); if (n) r.push(n); } return r; };
    function setup() {
      clearInterval(timer); started = false; over = false; open = 0; flags = 0;
      cells = []; for (let y = 0; y < lv.h; y++) for (let x = 0; x < lv.w; x++) cells.push({ x, y, m: false, o: false, f: false, n: 0 });
      const sz = Math.max(22, Math.min(34, Math.floor((Math.min(560, box.clientWidth - 40)) / Math.min(lv.w, 16)) - 2));
      gb.style.gridTemplateColumns = `repeat(${lv.w},${sz}px)`;
      gb.innerHTML = cells.map((c, i) => `<button type="button" data-c="${i}" style="all:unset;box-sizing:border-box;width:${sz}px;height:${sz}px;border-radius:5px;background:#dfe7ec;box-shadow:inset 0 -2px #b6c3cb;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:${sz * .55}px;cursor:pointer;user-select:none"></button>`).join('');
      g(box, '[data-m]').textContent = lv.m; g(box, '[data-tm]').textContent = 0; GM.lb.show(box, 'mines_' + lv.k); const b = best('mines_' + lv.k); g(box, '[data-b]').textContent = b ? b + ' c' : '—';
    }
    function plant(safe) {
      const ban = new Set([safe, ...nb(safe)]); let k = 0;
      while (k < lv.m) { const c = cells[Math.random() * cells.length | 0]; if (!c.m && !ban.has(c)) { c.m = true; k++; } }
      cells.forEach(c => { c.n = nb(c).filter(n => n.m).length; });
      started = true; t0 = Date.now(); timer = setInterval(() => { g(box, '[data-tm]').textContent = Math.floor((Date.now() - t0) / 1000); }, 500);
    }
    const el = c => gb.children[c.y * lv.w + c.x];
    function paint(c) { const e = el(c); if (c.o) { e.style.background = c.m ? '#ef4444' : '#f8fafc'; e.style.boxShadow = 'none'; e.textContent = c.m ? '💣' : (c.n || ''); e.style.color = COL[c.n] || ''; } else { e.textContent = c.f ? '🚩' : ''; } }
    function reveal(c) {
      if (c.o || c.f) return; const st = [c];
      while (st.length) { const k = st.pop(); if (k.o || k.f) continue; k.o = true; open++; paint(k); if (!k.n && !k.m) nb(k).forEach(n => { if (!n.o) st.push(n); }); }
    }
    function lose(c) { over = true; clearInterval(timer); cells.forEach(k => { if (k.m) { k.o = true; paint(k); } else if (k.f) { el(k).textContent = '❌'; } }); el(c).style.background = '#b91c1c'; setTimeout(() => alert0(L({ ru: 'Бум! Мина', kk: 'Бум! Мина', en: 'Boom!' })), 50); }
    function alert0(t) { const n = document.createElement('div'); n.className = 'tm-msg ' + (t.includes('!') && !t.includes('Бум') && !t.includes('Boom') ? 'ok' : 'bad'); n.style.textAlign = 'center'; n.textContent = t; const old = g(box, '[data-res]'); if (old) old.remove(); n.dataset.res = 1; gb.parentNode.after(n); }
    function check() {
      if (open === cells.length - lv.m) {
        over = true; clearInterval(timer); const s = Math.max(1, Math.round((Date.now() - t0) / 1000)), b = best('mines_' + lv.k);
        cells.forEach(k => { if (k.m && !k.f) { k.f = true; paint(k); } }); g(box, '[data-m]').textContent = 0;
        if (!b || s < b) { best('mines_' + lv.k, s); g(box, '[data-b]').textContent = s + ' c'; }
        GM.lb.offer(box, 'mines_' + lv.k, s);
        alert0(L({ ru: `Победа! ${s} c`, kk: `Жеңіс! ${s} с`, en: `You win! ${s} s` }) + (!b || s < b ? ' — ' + L({ ru: 'новый рекорд!', kk: 'жаңа рекорд!', en: 'new best!' }) : ''));
      }
    }
    function act(c, flag) {
      if (over) return;
      if (flag) { if (c.o) return; c.f = !c.f; flags += c.f ? 1 : -1; paint(c); g(box, '[data-m]').textContent = lv.m - flags; return; }
      if (!started) plant(c);
      if (c.o) { const n = nb(c); if (c.n && n.filter(k => k.f).length === c.n) { for (const k of n) if (!k.o && !k.f) { if (k.m) return lose(k); reveal(k); } check(); } return; }
      if (c.f) return; if (c.m) { c.o = true; paint(c); return lose(c); }
      reveal(c); check();
    }
    let lp = null, lpFired = false;
    gb.addEventListener('pointerdown', e => { const b = e.target.closest('[data-c]'); if (!b || e.button === 2) return; lpFired = false; lp = setTimeout(() => { lpFired = true; act(cells[+b.dataset.c], true); if (navigator.vibrate) navigator.vibrate(20); }, 380); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => gb.addEventListener(ev, () => clearTimeout(lp)));
    gb.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; if (lpFired) { lpFired = false; return; } act(cells[+b.dataset.c], flagMode); });
    gb.addEventListener('contextmenu', e => { const b = e.target.closest('[data-c]'); if (!b) return; e.preventDefault(); act(cells[+b.dataset.c], true); });
    box.addEventListener('click', e => {
      const l = e.target.closest('[data-lv] [data-i]'); if (l) { lv = LV[+l.dataset.i]; T.qa('[data-lv] [data-i]', box).forEach(x => x.classList.toggle('on', x === l)); const r = g(box, '[data-res]'); if (r) r.remove(); setup(); }
      const f = e.target.closest('[data-fl]'); if (f) { flagMode = !flagMode; f.classList.toggle('on', flagMode); }
    });
    gb.parentNode.insertAdjacentHTML('afterend', `<div class="tm-btns" style="justify-content:center"><button type="button" class="tm-btn alt sm" data-new>${L({ ru: 'Новая игра', kk: 'Жаңа ойын', en: 'New game' })}</button></div>`);
    g(box, '[data-new]').onclick = () => { const r = g(box, '[data-res]'); if (r) r.remove(); setup(); };
    setup();
  };

  // ---------- Блоки ----------
  const SH = { I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]], T: [[1, 0], [0, 1], [1, 1], [2, 1]], S: [[1, 0], [2, 0], [0, 1], [1, 1]], Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]] };
  const SC = { I: '#06b6d4', O: '#f2b705', T: '#a855f7', S: '#22c55e', Z: '#ef4444', J: '#3b82f6', L: '#f97316' };
  TOOL.blocks = (c, GM) => {
    const { L, best, shell, swipe, KEYS } = GM;
    const box = shell(c, L({ ru: '🧱 Блоки', kk: '🧱 Блоктар', en: '🧱 Blocks' }), `
      <div class="gm-top">${sc(L, best, 'blocks')}<div class="gm-sc"><div><small>${L({ ru: 'Уровень', kk: 'Деңгей', en: 'Level' })}</small><b data-l>1</b></div><div><small>${L({ ru: 'Ряды', kk: 'Қатарлар', en: 'Lines' })}</small><b data-r>0</b></div></div></div>
      <div style="display:flex;gap:10px;justify-content:center;align-items:flex-start"><div class="gm-cv" style="flex:0 1 300px"><canvas width="300" height="600" style="width:100%;display:block;background:#0f172a"></canvas>${ovl(L, L({ ru: 'Блоки', kk: 'Блоктар', en: 'Blocks' }), L({ ru: 'Собирайте сплошные ряды. Стрелки, ↑ — поворот, пробел — сбросить. На телефоне — кнопки или свайпы.', kk: 'Толық қатар жинаңыз. Көрсеткілер, ↑ — бұру, бос орын — тастау. Телефонда — батырмалар не сырғыту.', en: 'Fill complete rows. Arrows, ↑ rotates, space drops. On phones use the buttons or swipes.' }))}</div>
      <div style="flex:0 0 90px"><small style="font-size:11px;color:var(--muted);font-weight:700;text-transform:uppercase">${L({ ru: 'Далее', kk: 'Келесі', en: 'Next' })}</small><canvas data-nx width="90" height="90" style="width:90px;background:#0f172a;border-radius:12px;display:block;margin-top:4px"></canvas></div></div>
      <div class="gm-pad" style="grid-template-columns:repeat(5,56px)"><button type="button" class="tm-btn alt" data-k="L">◀</button><button type="button" class="tm-btn alt" data-k="R">▶</button><button type="button" class="tm-btn alt" data-k="U">⟳</button><button type="button" class="tm-btn alt" data-k="D">▼</button><button type="button" class="tm-btn alt" data-k="X">⤓</button></div>`);
    const cv = g(box, 'canvas'), x = cv.getContext('2d'), nx = g(box, '[data-nx]').getContext('2d'), W = 10, H = 20, S = 30;
    let grid, cur, next, score, lines, level, tm, run = false, bag = [];
    const draw1 = (cx, X, Y, col, s) => { cx.fillStyle = col; cx.fillRect(X * s + 1, Y * s + 1, s - 2, s - 2); cx.fillStyle = 'rgba(255,255,255,.25)'; cx.fillRect(X * s + 1, Y * s + 1, s - 2, 4); };
    const take = () => { if (!bag.length) bag = Object.keys(SH).sort(() => Math.random() - .5); return bag.pop(); };
    const piece = t => ({ t, c: SH[t].map(p => p.slice()), x: 3, y: t === 'I' ? -1 : 0 });
    const fits = (p, dx, dy, cs) => (cs || p.c).every(([a, b]) => { const X = p.x + a + dx, Y = p.y + b + dy; return X >= 0 && X < W && Y < H && (Y < 0 || !grid[Y][X]); });
    function rot(p) { if (p.t === 'O') return; const n = p.t === 'I' ? 4 : 3, cs = p.c.map(([a, b]) => [n - 1 - b, a]); for (const k of [0, -1, 1, -2, 2]) if (fits(p, k, 0, cs)) { p.c = cs; p.x += k; return; } }
    function draw() {
      x.fillStyle = '#0f172a'; x.fillRect(0, 0, cv.width, cv.height); x.strokeStyle = 'rgba(255,255,255,.04)';
      for (let i = 1; i < W; i++) { x.beginPath(); x.moveTo(i * S, 0); x.lineTo(i * S, H * S); x.stroke(); }
      grid.forEach((r, y) => r.forEach((v, X) => { if (v) draw1(x, X, y, v, S); }));
      if (cur) { let gy = 0; while (fits(cur, 0, gy + 1)) gy++; x.globalAlpha = .22; cur.c.forEach(([a, b]) => draw1(x, cur.x + a, cur.y + b + gy, SC[cur.t], S)); x.globalAlpha = 1; cur.c.forEach(([a, b]) => { if (cur.y + b >= 0) draw1(x, cur.x + a, cur.y + b, SC[cur.t], S); }); }
      nx.fillStyle = '#0f172a'; nx.fillRect(0, 0, 90, 90); if (next) SH[next].forEach(([a, b]) => draw1(nx, a + .5, b + 1, SC[next], 20));
    }
    function lock() {
      cur.c.forEach(([a, b]) => { if (cur.y + b >= 0) grid[cur.y + b][cur.x + a] = SC[cur.t]; });
      if (cur.c.some(([, b]) => cur.y + b < 0)) return end();
      let n = 0; for (let y = H - 1; y >= 0; y--) if (grid[y].every(Boolean)) { grid.splice(y, 1); grid.unshift(Array(W).fill(0)); n++; y++; }
      if (n) { score += [0, 100, 300, 500, 800][n] * level; lines += n; const nl = 1 + Math.floor(lines / 10); if (nl !== level) { level = nl; restart(); } }
      g(box, '[data-s]').textContent = score; g(box, '[data-r]').textContent = lines; g(box, '[data-l]').textContent = level;
      cur = piece(next); next = take(); if (!fits(cur, 0, 0)) return end();
    }
    const tick = () => { if (fits(cur, 0, 1)) cur.y++; else lock(); draw(); };
    const restart = () => { clearInterval(tm); tm = setInterval(tick, Math.max(90, 800 - (level - 1) * 70)); };
    function key(k) {
      if (!run) return; if (k === 'L' && fits(cur, -1, 0)) cur.x--; if (k === 'R' && fits(cur, 1, 0)) cur.x++; if (k === 'U') rot(cur);
      if (k === 'D') { if (fits(cur, 0, 1)) { cur.y++; score += 1; } else lock(); }
      if (k === 'X') { while (fits(cur, 0, 1)) { cur.y++; score += 2; } lock(); }
      g(box, '[data-s]').textContent = score; draw();
    }
    function start() { grid = Array.from({ length: H }, () => Array(W).fill(0)); score = 0; lines = 0; level = 1; bag = []; cur = piece(take()); next = take(); run = true; g(box, '[data-ov]').hidden = true; restart(); draw(); ['s', 'r'].forEach(k => { g(box, `[data-${k}]`).textContent = 0; }); g(box, '[data-l]').textContent = 1; }
    function end() { run = false; clearInterval(tm); GM.lb.offer(box, 'blocks', score); const b = best('blocks'); if (score > b) { best('blocks', score); g(box, '[data-b]').textContent = score; } overlay(box, L, score > b ? L({ ru: 'Новый рекорд!', kk: 'Жаңа рекорд!', en: 'New best!' }) : L({ ru: 'Игра окончена', kk: 'Ойын аяқталды', en: 'Game over' }), L({ ru: 'Очки', kk: 'Ұпай', en: 'Score' }) + ': ' + score); }
    g(box, '[data-go]').onclick = start;
    T.qa('[data-k]', box).forEach(b => hold(b, () => key(b.dataset.k), b.dataset.k === 'U' || b.dataset.k === 'X' ? 0 : 90));
    const kd = e => { if (!alive(cv)) return document.removeEventListener('keydown', kd); const k = KEYS[e.code] || (e.code === 'Space' ? 'X' : null); if (k && run) { e.preventDefault(); key(k); } };
    document.addEventListener('keydown', kd); swipe(g(box, '.gm-cv'), d => key(d === 'D' ? 'X' : d));
    document.addEventListener('visibilitychange', () => { if (document.hidden && run) { run = false; clearInterval(tm); overlay(box, L, '⏸', L({ ru: 'Пауза', kk: 'Үзіліс', en: 'Paused' }), L({ ru: 'Продолжить', kk: 'Жалғастыру', en: 'Resume' })); g(box, '[data-go]').onclick = () => { g(box, '[data-ov]').hidden = true; run = true; restart(); g(box, '[data-go]').onclick = start; }; } });
    grid = Array.from({ length: H }, () => Array(W).fill(0)); draw(); GM.lb.show(box, 'blocks');
  };

  // ---------- Арканоид ----------
  TOOL.bricks = (c, GM) => {
    const { L, best, shell } = GM;
    const box = shell(c, L({ ru: '🏓 Арканоид', kk: '🏓 Арканоид', en: '🏓 Brick breaker' }), `
      <div class="gm-top">${sc(L, best, 'bricks')}<div class="gm-sc"><div><small>${L({ ru: 'Жизни', kk: 'Өмір', en: 'Lives' })}</small><b data-lv>3</b></div><div><small>${L({ ru: 'Уровень', kk: 'Деңгей', en: 'Level' })}</small><b data-l>1</b></div></div></div>
      <div class="gm-cv"><canvas width="480" height="560" style="width:100%;display:block;background:linear-gradient(#0b1f33,#12324f)"></canvas>${ovl(L, L({ ru: 'Арканоид', kk: 'Арканоид', en: 'Brick breaker' }), L({ ru: 'Двигайте платформу мышью, пальцем или стрелками. Разбейте все кирпичи.', kk: 'Платформаны тінтуірмен, саусақпен не көрсеткілермен жылжытыңыз. Барлық кірпішті қиратыңыз.', en: 'Move the paddle with the mouse, your finger or arrow keys. Break every brick.' }))}</div>`);
    const cv = g(box, 'canvas'), x = cv.getContext('2d'), Wd = cv.width, Hd = cv.height;
    let pad, ball, bricks, score, lives, level, run = false, raf, keys = {}, stuck = true, last = 0;
    const COLS = ['#ef4444', '#f97316', '#f2b705', '#22c55e', '#06b6d4', '#a855f7'];
    function build() {
      bricks = []; const rows = Math.min(4 + level, 8), cols = 9, bw = (Wd - 40) / cols;
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { if (level > 1 && (r + k + level) % 7 === 0) continue; bricks.push({ x: 20 + k * bw, y: 60 + r * 24, w: bw - 4, h: 18, hp: r < level - 1 ? 2 : 1, c: COLS[r % COLS.length] }); }
    }
    function reset() { pad = { x: Wd / 2 - 45, w: 90 }; ball = { x: Wd / 2, y: Hd - 52, vx: 3.2, vy: -4.2 - level * .35, r: 7 }; stuck = true; }
    function start() { score = 0; lives = 3; level = 1; build(); reset(); run = true; g(box, '[data-ov]').hidden = true; upd(); last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }
    const upd = () => { g(box, '[data-s]').textContent = score; g(box, '[data-lv]').textContent = lives; g(box, '[data-l]').textContent = level; };
    function loop(t) {
      if (!alive(cv)) return; const dt = last ? Math.min(2.5, (t - last) / 16.7) : 1; last = t;
      if (run) {
        if (keys.L) pad.x -= 8 * dt; if (keys.R) pad.x += 8 * dt; pad.x = Math.max(0, Math.min(Wd - pad.w, pad.x));
        if (stuck) { ball.x = pad.x + pad.w / 2; ball.y = Hd - 52; }
        else {
          ball.x += ball.vx * dt; ball.y += ball.vy * dt;
          if (ball.x < ball.r) { ball.x = ball.r; ball.vx *= -1; } if (ball.x > Wd - ball.r) { ball.x = Wd - ball.r; ball.vx *= -1; } if (ball.y < ball.r) { ball.y = ball.r; ball.vy *= -1; }
          if (ball.vy > 0 && ball.y + ball.r >= Hd - 40 && ball.y + ball.r <= Hd - 26 && ball.x > pad.x - 6 && ball.x < pad.x + pad.w + 6) {
            const k = (ball.x - (pad.x + pad.w / 2)) / (pad.w / 2), sp = Math.hypot(ball.vx, ball.vy); ball.vx = sp * Math.sin(k * 1.05); ball.vy = -Math.abs(sp * Math.cos(k * 1.05));
          }
          for (const b of bricks) {
            if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + b.w && ball.y + ball.r > b.y && ball.y - ball.r < b.y + b.h) {
              const ox = Math.min(ball.x + ball.r - b.x, b.x + b.w - (ball.x - ball.r)), oy = Math.min(ball.y + ball.r - b.y, b.y + b.h - (ball.y - ball.r));
              if (ox < oy) ball.vx *= -1; else ball.vy *= -1;
              b.hp--; if (b.hp <= 0) { b.dead = true; score += 10 * level; } else score += 5; upd(); break;
            }
          }
          bricks = bricks.filter(b => !b.dead);
          if (!bricks.length) { level++; build(); reset(); upd(); }
          if (ball.y > Hd + 20) { lives--; upd(); if (lives <= 0) return end(); reset(); }
        }
      }
      x.clearRect(0, 0, Wd, Hd);
      bricks.forEach(b => { x.fillStyle = b.c; x.globalAlpha = b.hp > 1 ? 1 : .88; x.beginPath(); x.roundRect ? x.roundRect(b.x, b.y, b.w, b.h, 5) : x.rect(b.x, b.y, b.w, b.h); x.fill(); if (b.hp > 1) { x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke(); } });
      x.globalAlpha = 1; x.fillStyle = '#f2b705'; x.beginPath(); x.roundRect ? x.roundRect(pad.x, Hd - 40, pad.w, 12, 6) : x.rect(pad.x, Hd - 40, pad.w, 12); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(ball.x, ball.y, ball.r, 0, 7); x.fill();
      if (run && stuck) { x.fillStyle = 'rgba(255,255,255,.7)'; x.font = '600 15px system-ui'; x.textAlign = 'center'; x.fillText(L({ ru: 'Нажмите, чтобы запустить мяч', kk: 'Допты ұшыру үшін басыңыз', en: 'Tap to launch the ball' }), Wd / 2, Hd / 2 + 60); }
      raf = requestAnimationFrame(loop);
    }
    function end() { run = false; GM.lb.offer(box, 'bricks', score); const b = best('bricks'); if (score > b) { best('bricks', score); g(box, '[data-b]').textContent = score; } overlay(box, L, score > b ? L({ ru: 'Новый рекорд!', kk: 'Жаңа рекорд!', en: 'New best!' }) : L({ ru: 'Игра окончена', kk: 'Ойын аяқталды', en: 'Game over' }), L({ ru: 'Очки', kk: 'Ұпай', en: 'Score' }) + ': ' + score); raf = requestAnimationFrame(loop); }
    const move = e => { const r = cv.getBoundingClientRect(); pad.x = (e.clientX - r.left) / r.width * Wd - pad.w / 2; };
    cv.addEventListener('pointermove', e => { if (run) move(e); }); cv.addEventListener('pointerdown', e => { if (!run) return; move(e); if (stuck) stuck = false; });
    cv.style.touchAction = 'none';
    const kd = e => { if (!alive(cv)) return document.removeEventListener('keydown', kd); if (e.code === 'ArrowLeft') { keys.L = true; e.preventDefault(); } if (e.code === 'ArrowRight') { keys.R = true; e.preventDefault(); } if (e.code === 'Space' && run) { stuck = false; e.preventDefault(); } };
    document.addEventListener('keydown', kd); document.addEventListener('keyup', e => { if (e.code === 'ArrowLeft') keys.L = false; if (e.code === 'ArrowRight') keys.R = false; });
    g(box, '[data-go]').onclick = start; level = 1; build(); reset(); raf = requestAnimationFrame(loop); GM.lb.show(box, 'bricks');
  };

  // ---------- Захват поля ----------
  TOOL.xonix = (c, GM) => {
    const { L, best, shell, swipe, KEYS } = GM;
    const box = shell(c, L({ ru: '🟦 Захват поля', kk: '🟦 Алаңды басып алу', en: '🟦 Field capture' }), `
      <div class="gm-top">${sc(L, best, 'xonix')}<div class="gm-sc"><div><small>${L({ ru: 'Захвачено', kk: 'Басып алынды', en: 'Captured' })}</small><b data-p>0%</b></div><div><small>${L({ ru: 'Жизни', kk: 'Өмір', en: 'Lives' })}</small><b data-lv>3</b></div></div></div>
      <div class="gm-cv"><canvas width="560" height="400" style="width:100%;display:block;background:#0b1f33"></canvas>${ovl(L, L({ ru: 'Захват поля', kk: 'Алаңды басып алу', en: 'Field capture' }), L({ ru: 'Выходите с берега в море и возвращайтесь — отрезанная часть без шаров станет вашей. Не дайте шарам коснуться следа. Захватите 75%.', kk: 'Жағадан теңізге шығып, қайта оралыңыз — шарсыз қиылған бөлік сіздікі болады. Шарлар ізге тимесін. 75% басып алыңыз.', en: 'Leave the shore, cross the sea and come back — the cut-off part without balls becomes yours. Keep balls off your trail. Capture 75%.' }))}</div>
      <div class="gm-pad"><span></span><button type="button" class="tm-btn alt" data-d="U">▲</button><span></span><button type="button" class="tm-btn alt" data-d="L">◀</button><button type="button" class="tm-btn alt" data-d="S">■</button><button type="button" class="tm-btn alt" data-d="R">▶</button><span></span><button type="button" class="tm-btn alt" data-d="D">▼</button><span></span></div>`);
    const cv = g(box, 'canvas'), x = cv.getContext('2d'), CW = 70, CH = 50, S = 8;
    // 0 — море, 1 — суша, 2 — след
    let f, p, dir, balls, score, lives, level, tm, run = false, seaTotal;
    const V = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0], S: [0, 0] };
    function lvl() {
      f = new Uint8Array(CW * CH); for (let y = 0; y < CH; y++) for (let X = 0; X < CW; X++) if (X < 2 || y < 2 || X >= CW - 2 || y >= CH - 2) f[y * CW + X] = 1;
      seaTotal = f.filter(v => !v).length; p = { x: CW / 2 | 0, y: 0 }; dir = 'S';
      balls = Array.from({ length: 1 + level }, () => ({ x: 10 + Math.random() * (CW - 20), y: 10 + Math.random() * (CH - 20), vx: Math.random() < .5 ? -.45 : .45, vy: Math.random() < .5 ? -.45 : .45 }));
    }
    const at = (X, Y) => f[(Y | 0) * CW + (X | 0)];
    const pctNow = () => Math.round((1 - f.filter(v => !v).length / seaTotal) * 100);
    function fill() {
      // всё море, достижимое из шаров, остаётся морем; остальное и след — суша
      const keep = new Uint8Array(CW * CH), st = [];
      balls.forEach(b => { const i = (b.y | 0) * CW + (b.x | 0); if (!f[i] && !keep[i]) { keep[i] = 1; st.push(i); } });
      while (st.length) { const i = st.pop(), X = i % CW, Y = i / CW | 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const nx = X + a, ny = Y + b; if (nx < 0 || ny < 0 || nx >= CW || ny >= CH) return; const j = ny * CW + nx; if (!f[j] && !keep[j]) { keep[j] = 1; st.push(j); } }); }
      let got = 0; for (let i = 0; i < f.length; i++) if (f[i] === 2 || (!f[i] && !keep[i])) { f[i] = 1; got++; }
      score += got; g(box, '[data-s]').textContent = score; const pc = pctNow(); g(box, '[data-p]').textContent = pc + '%';
      if (pc >= 75) { score += 1000 * level; level++; lvl(); g(box, '[data-p]').textContent = '0%'; }
    }
    function die() { lives--; g(box, '[data-lv]').textContent = lives; for (let i = 0; i < f.length; i++) if (f[i] === 2) f[i] = 0; p = { x: CW / 2 | 0, y: 0 }; dir = 'S'; if (lives <= 0) end(); }
    function step() {
      if (!alive(cv)) return clearInterval(tm);
      // шары
      for (const b of balls) {
        let nx = b.x + b.vx, ny = b.y + b.vy;
        if (at(nx, b.y) === 1) { b.vx *= -1; nx = b.x + b.vx; } if (at(b.x, ny) === 1) { b.vy *= -1; ny = b.y + b.vy; }
        if (at(nx, ny) === 1) { b.vx *= -1; b.vy *= -1; nx = b.x; ny = b.y; }
        b.x = nx; b.y = ny; if (at(b.x, b.y) === 2 || ((b.x | 0) === p.x && (b.y | 0) === p.y && at(p.x, p.y) !== 1)) { die(); if (!run) return; }
      }
      // игрок
      if (dir !== 'S') {
        const nx = p.x + V[dir][0], ny = p.y + V[dir][1];
        if (nx >= 0 && ny >= 0 && nx < CW && ny < CH) {
          const was = at(p.x, p.y), nv = at(nx, ny);
          if (nv === 2) { die(); }
          else { p.x = nx; p.y = ny; if (nv === 0) f[ny * CW + nx] = 2; else if (was === 2) { fill(); dir = 'S'; } else if (nv === 1 && was === 1) { /* по суше */ } }
        }
      }
      draw();
    }
    function draw() {
      const img = x.createImageData(CW, CH); for (let i = 0; i < f.length; i++) { const v = f[i], o = i * 4; const c3 = v === 1 ? [0, 175, 202] : v === 2 ? [242, 183, 5] : [11, 31, 51]; img.data[o] = c3[0]; img.data[o + 1] = c3[1]; img.data[o + 2] = c3[2]; img.data[o + 3] = 255; }
      const off = draw.off || (draw.off = document.createElement('canvas')); off.width = CW; off.height = CH; off.getContext('2d').putImageData(img, 0, 0);
      x.imageSmoothingEnabled = false; x.drawImage(off, 0, 0, CW * S, CH * S);
      balls.forEach(b => { x.fillStyle = '#fff'; x.beginPath(); x.arc(b.x * S, b.y * S, S * .75, 0, 7); x.fill(); });
      x.fillStyle = '#ef4444'; x.fillRect(p.x * S - 1, p.y * S - 1, S + 2, S + 2); x.strokeStyle = '#fff'; x.lineWidth = 2; x.strokeRect(p.x * S - 1, p.y * S - 1, S + 2, S + 2);
    }
    function start() { score = 0; lives = 3; level = 1; lvl(); run = true; g(box, '[data-ov]').hidden = true; g(box, '[data-s]').textContent = 0; g(box, '[data-lv]').textContent = 3; g(box, '[data-p]').textContent = '0%'; clearInterval(tm); tm = setInterval(step, 45); }
    function end() { run = false; clearInterval(tm); GM.lb.offer(box, 'xonix', score); const b = best('xonix'); if (score > b) { best('xonix', score); g(box, '[data-b]').textContent = score; } overlay(box, L, score > b ? L({ ru: 'Новый рекорд!', kk: 'Жаңа рекорд!', en: 'New best!' }) : L({ ru: 'Игра окончена', kk: 'Ойын аяқталды', en: 'Game over' }), L({ ru: 'Очки', kk: 'Ұпай', en: 'Score' }) + ': ' + score); }
    const go = d => { if (run) dir = d; };
    g(box, '[data-go]').onclick = start; T.qa('[data-d]', box).forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); go(b.dataset.d); }));
    const kd = e => { if (!alive(cv)) return document.removeEventListener('keydown', kd); const d = KEYS[e.code]; if (d) { e.preventDefault(); go(d); } if (e.code === 'Space') { e.preventDefault(); go('S'); } };
    document.addEventListener('keydown', kd); swipe(g(box, '.gm-cv'), go);
    level = 1; lvl(); draw(); GM.lb.show(box, 'xonix');
  };

  T.arcade = async function (c, sub, opts = {}) {
    if (!T.GM) await T.load('/assets/mod/games.js?v=16');
    c.innerHTML = ''; const pane = document.createElement('div'); c.appendChild(pane);
    T.css('/assets/mod/mod.css'); (TOOL[opts.only] || TOOL.mines)(pane, T.GM);
  };
})(window.TM);
