/* toolo — игры: змейка, 2048 и каталог игр. Свой код, без библиотек; рекорды хранятся в браузере. */
(function (T) {
  'use strict';
  const LG = () => window.TOOLO_LANG || 'ru';
  const L = o => o[LG()] || o.ru;
  const g = (b, s) => b.querySelector(s);
  const best = (k, v) => { try { if (v != null) localStorage.setItem('toolo_best_' + k, v); return +localStorage.getItem('toolo_best_' + k) || 0; } catch (e) { return 0; } };
  const CREDIT = () => `<div class="gm-cr">${L({ ru: 'Создано toolo и партнёром', kk: 'toolo және серіктесі жасаған:', en: 'Made by toolo and partner' })} <a href="https://daiyn-studio.pages.dev/" target="_blank" rel="noopener">Daiyn Studio</a></div>`;
  const CSS = `.gm{max-width:560px;margin:0 auto}.gm-top{display:flex;gap:8px;align-items:center;justify-content:space-between;margin-bottom:10px;flex-wrap:wrap}
  .gm-sc{display:flex;gap:8px}.gm-sc div{background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:6px 12px;text-align:center;min-width:76px}.gm-sc small{display:block;font-size:11px;color:var(--muted);font-weight:700;text-transform:uppercase;letter-spacing:.04em}.gm-sc b{font-size:20px}
  .gm-cv{position:relative;border-radius:16px;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
  .gm-ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(15,36,48,.72);color:#fff;text-align:center;padding:20px}
  .gm-ov[hidden]{display:none}.gm-ov b{font-size:26px}.gm-ov p{margin:0;font-size:14px;opacity:.9}
  .gm-pad{display:grid;grid-template-columns:repeat(3,64px);gap:8px;justify-content:center;margin-top:12px}.gm-pad button{height:56px;border-radius:14px;font-size:22px;margin:0;padding:0;width:auto}
  .gm-lb{margin-top:16px;border:1px solid var(--line);border-radius:16px;padding:14px;background:var(--bg)}.gm-lb-h{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}.gm-lb-l{list-style:none;margin:0;padding:0}.gm-lb-l li{display:flex;gap:10px;align-items:center;padding:7px 4px;border-bottom:1px solid var(--line);font-size:14px}.gm-lb-l li:last-child{border:0}.gm-lb-l li span{width:26px;text-align:center;font-weight:800}.gm-lb-l li b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gm-lb-l li em{font-style:normal;font-weight:800}.gm-lb-l li.me{background:color-mix(in srgb,#f2b705 18%,transparent);border-radius:8px}.gm-lb-e{color:var(--muted);justify-content:center}.gm-lb-f{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.gm-lb-f span{flex:1 1 100%;font-size:14px}.gm-lb-f input{flex:1 1 160px;margin:0}.gm-lb-f button{margin:0}
  .gm-cr{margin-top:14px;text-align:center;font-size:13px;color:var(--muted)}.gm-cr a{font-weight:800;color:var(--accent)}
  .gm-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
  .gm-card{display:block;border-radius:18px;padding:16px;color:#fff;text-decoration:none;min-height:130px;position:relative;overflow:hidden}
  .gm-card b{display:block;font-size:17px;margin-top:6px}.gm-card span{font-size:13px;opacity:.9}.gm-card i{font-style:normal;font-size:34px}
  .gm-card.soon{opacity:.6;filter:grayscale(.3)}.gm-card em{position:absolute;top:12px;right:12px;font-style:normal;font-size:11px;font-weight:800;background:rgba(255,255,255,.22);padding:3px 8px;border-radius:99px}
  .g2-b{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:10px;background:#bbada0;border-radius:16px;aspect-ratio:1}
  .g2-c{position:relative;background:rgba(238,228,218,.35);border-radius:10px}
  .g2-t{position:absolute;display:flex;align-items:center;justify-content:center;border-radius:10px;font-weight:800;transition:left .1s ease,top .1s ease;color:#776e65}
  .g2-t.new{animation:g2n .18s ease}.g2-t.mg{animation:g2m .18s ease}@keyframes g2n{from{transform:scale(.2)}}@keyframes g2m{50%{transform:scale(1.15)}}`;
  const shell = (c, title, inner) => { T.css('/assets/mod/mod.css'); if (!document.getElementById('gm-css')) { const s = document.createElement('style'); s.id = 'gm-css'; s.textContent = CSS; document.head.appendChild(s); } c.innerHTML = `<div class="tm-box gm"><h3 style="margin-top:0">${title}</h3>${inner}${CREDIT()}</div>`; return c.firstElementChild; };
  // свайпы на телефоне
  function swipe(el, fn) {
    let sx = 0, sy = 0, on = false;
    el.addEventListener('pointerdown', e => { on = true; sx = e.clientX; sy = e.clientY; });
    el.addEventListener('pointerup', e => { if (!on) return; on = false; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; fn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U')); });
  }
  const KEYS = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', KeyW: 'U', KeyS: 'D', KeyA: 'L', KeyD: 'R' };
  const TOOL = {};

  // ---------- Змейка ----------
  TOOL.snake = c => {
    const box = shell(c, L({ ru: '🐍 Змейка', kk: '🐍 Жылан', en: '🐍 Snake' }), `
      <div class="gm-top"><div class="gm-sc"><div><small>${L({ ru: 'Очки', kk: 'Ұпай', en: 'Score' })}</small><b data-s>0</b></div><div><small>${L({ ru: 'Рекорд', kk: 'Рекорд', en: 'Best' })}</small><b data-b>${best('snake')}</b></div></div>
      <div class="tm-chips" data-sp><button type="button" data-v="150">${L({ ru: 'Медленно', kk: 'Баяу', en: 'Slow' })}</button><button type="button" data-v="105" class="on">${L({ ru: 'Обычно', kk: 'Қалыпты', en: 'Normal' })}</button><button type="button" data-v="70">${L({ ru: 'Быстро', kk: 'Жылдам', en: 'Fast' })}</button></div></div>
      <div class="gm-cv"><canvas width="480" height="480" style="width:100%;display:block;background:#0f2a1f"></canvas>
      <div class="gm-ov" data-ov><b>${L({ ru: 'Змейка', kk: 'Жылан', en: 'Snake' })}</b><p data-msg>${L({ ru: 'Стрелки или WASD на компьютере, свайпы или кнопки на телефоне.', kk: 'Компьютерде көрсеткілер не WASD, телефонда сырғыту не батырмалар.', en: 'Arrow keys or WASD on a computer, swipes or buttons on a phone.' })}</p><button type="button" class="tm-btn" data-go>${L({ ru: 'Играть', kk: 'Ойнау', en: 'Play' })}</button></div></div>
      <div class="gm-pad"><span></span><button type="button" class="tm-btn alt" data-d="U" aria-label="Вверх">▲</button><span></span><button type="button" class="tm-btn alt" data-d="L" aria-label="Влево">◀</button><button type="button" class="tm-btn alt" data-p aria-label="Пауза">⏸</button><button type="button" class="tm-btn alt" data-d="R" aria-label="Вправо">▶</button><span></span><button type="button" class="tm-btn alt" data-d="D" aria-label="Вниз">▼</button><span></span></div>`);
    const cv = g(box, 'canvas'), x = cv.getContext('2d'), N = 20, S = cv.width / N, ov = g(box, '[data-ov]');
    let sn, dir, q, food, score, speed = 105, tm = null, run = false, gold = null;
    const place = () => { let p; do { p = { x: Math.random() * N | 0, y: Math.random() * N | 0 }; } while (sn.some(s => s.x === p.x && s.y === p.y)); return p; };
    const reset = () => { sn = [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }]; dir = 'R'; q = []; score = 0; food = place(); gold = null; g(box, '[data-s]').textContent = 0; };
    const V = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }, OPP = { U: 'D', D: 'U', L: 'R', R: 'L' };
    const turn = d => { const last = q.length ? q[q.length - 1] : dir; if (d !== last && d !== OPP[last] && q.length < 3) q.push(d); if (!run && ov.hidden) start(); };
    function draw() {
      x.fillStyle = '#0f2a1f'; x.fillRect(0, 0, cv.width, cv.height);
      x.fillStyle = 'rgba(255,255,255,.035)'; for (let i = 0; i < N; i++) for (let j = (i % 2); j < N; j += 2) x.fillRect(i * S, j * S, S, S);
      const dot = (p, col, r) => { x.fillStyle = col; x.beginPath(); x.arc(p.x * S + S / 2, p.y * S + S / 2, S * r, 0, 7); x.fill(); };
      dot(food, '#ef4444', .38); x.fillStyle = '#22c55e'; x.fillRect(food.x * S + S / 2 - 1, food.y * S + 3, 3, 5);
      if (gold) dot(gold, '#f2b705', .42);
      sn.forEach((s, i) => { x.fillStyle = i ? `hsl(${140 - i * 2},70%,${48 - Math.min(i, 20) * .6}%)` : '#86efac'; x.beginPath(); x.roundRect ? x.roundRect(s.x * S + 1.5, s.y * S + 1.5, S - 3, S - 3, 6) : x.rect(s.x * S + 1.5, s.y * S + 1.5, S - 3, S - 3); x.fill(); });
      const h = sn[0], v = V[dir], cx = h.x * S + S / 2 + v[0] * S * .15, cy = h.y * S + S / 2 + v[1] * S * .15; x.fillStyle = '#0f2a1f'; [-1, 1].forEach(k => { x.beginPath(); x.arc(cx + v[1] * k * S * .2, cy + v[0] * k * S * .2, 2.6, 0, 7); x.fill(); });
    }
    function step() {
      if (q.length) dir = q.shift();
      const h = { x: sn[0].x + V[dir][0], y: sn[0].y + V[dir][1] };
      if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N || sn.some((s, i) => i < sn.length - 1 && s.x === h.x && s.y === h.y)) return over();
      sn.unshift(h);
      if (h.x === food.x && h.y === food.y) { score += 10; food = place(); if (!gold && Math.random() < .2) { gold = place(); setTimeout(() => { gold = null; }, 5000); } }
      else if (gold && h.x === gold.x && h.y === gold.y) { score += 50; gold = null; }
      else sn.pop();
      g(box, '[data-s]').textContent = score; draw();
    }
    function start() { if (run) return; if (!sn || !ov.hidden) reset(); ov.hidden = true; run = true; clearInterval(tm); tm = setInterval(step, speed); }
    function pause() { if (!run) { if (ov.hidden && sn) start(); return; } run = false; clearInterval(tm); ov.hidden = false; g(ov, 'b').textContent = '⏸'; g(ov, '[data-msg]').textContent = L({ ru: 'Пауза', kk: 'Үзіліс', en: 'Paused' }); g(ov, '[data-go]').textContent = L({ ru: 'Продолжить', kk: 'Жалғастыру', en: 'Resume' }); ov.dataset.resume = 1; }
    function over() {
      run = false; clearInterval(tm); const b = best('snake'); if (score > b) best('snake', score); g(box, '[data-b]').textContent = Math.max(b, score);
      ov.hidden = false; delete ov.dataset.resume; g(ov, 'b').textContent = score > b ? L({ ru: 'Новый рекорд!', kk: 'Жаңа рекорд!', en: 'New best!' }) : L({ ru: 'Игра окончена', kk: 'Ойын аяқталды', en: 'Game over' });
      g(ov, '[data-msg]').textContent = L({ ru: 'Очки', kk: 'Ұпай', en: 'Score' }) + ': ' + score; g(ov, '[data-go]').textContent = L({ ru: 'Ещё раз', kk: 'Тағы да', en: 'Play again' });
      lb.offer(box, 'snake', score);
    }
    g(ov, '[data-go]').onclick = () => { if (ov.dataset.resume) { delete ov.dataset.resume; ov.hidden = true; run = false; start(); } else { ov.hidden = true; reset(); run = false; start(); } };
    box.onclick = e => { const d = e.target.closest('[data-d]'); if (d) turn(d.dataset.d); if (e.target.closest('[data-p]')) pause(); const sp = e.target.closest('[data-v]'); if (sp) { speed = +sp.dataset.v; T.qa('[data-v]', box).forEach(b => b.classList.toggle('on', b === sp)); if (run) { clearInterval(tm); tm = setInterval(step, speed); } } };
    const kd = e => { if (!document.body.contains(cv)) return document.removeEventListener('keydown', kd); const d = KEYS[e.code]; if (d) { e.preventDefault(); turn(d); } else if (e.code === 'Space' || e.code === 'KeyP') { e.preventDefault(); pause(); } };
    document.addEventListener('keydown', kd); swipe(g(box, '.gm-cv'), turn);
    document.addEventListener('visibilitychange', () => { if (document.hidden && run) pause(); });
    reset(); draw(); lb.show(box, 'snake');
  };

  // ---------- 2048 ----------
  const COL = { 2: ['#eee4da', '#776e65'], 4: ['#ede0c8', '#776e65'], 8: ['#f2b179', '#fff'], 16: ['#f59563', '#fff'], 32: ['#f67c5f', '#fff'], 64: ['#f65e3b', '#fff'], 128: ['#edcf72', '#fff'], 256: ['#edcc61', '#fff'], 512: ['#edc850', '#fff'], 1024: ['#00afca', '#fff'], 2048: ['#f2b705', '#fff'] };
  TOOL.g2048 = c => {
    const box = shell(c, '🔢 2048', `
      <div class="gm-top"><div class="gm-sc"><div><small>${L({ ru: 'Очки', kk: 'Ұпай', en: 'Score' })}</small><b data-s>0</b></div><div><small>${L({ ru: 'Рекорд', kk: 'Рекорд', en: 'Best' })}</small><b data-b>${best('2048')}</b></div></div>
      <div class="tm-btns" style="margin:0"><button type="button" class="tm-btn alt sm" data-u>↶ ${L({ ru: 'Отменить ход', kk: 'Жүрісті болдырмау', en: 'Undo' })}</button><button type="button" class="tm-btn sm" data-n>${L({ ru: 'Новая игра', kk: 'Жаңа ойын', en: 'New game' })}</button></div></div>
      <div class="gm-cv"><div class="g2-b" data-g></div><div class="gm-ov" data-ov hidden><b data-t></b><p data-msg></p><button type="button" class="tm-btn" data-go></button></div></div>
      <p class="tm-note" style="text-align:center">${L({ ru: 'Сдвигайте плитки стрелками или свайпом. Одинаковые числа складываются. Цель — собрать 2048.', kk: 'Тақташаларды көрсеткілермен не сырғытып жылжытыңыз. Бірдей сандар қосылады. Мақсат — 2048 жинау.', en: 'Slide tiles with arrow keys or swipes. Equal numbers merge. Reach 2048.' })}</p>`);
    const gb = g(box, '[data-g]'), ov = g(box, '[data-ov]');
    gb.innerHTML = '<div class="g2-c"></div>'.repeat(16);
    let grid, score, prev = null, won = false, keep = false, id = 0;
    const empty = () => { const e = []; grid.forEach((r, i) => r.forEach((t, j) => { if (!t) e.push([i, j]); })); return e; };
    const add = () => { const e = empty(); if (!e.length) return; const [i, j] = e[Math.random() * e.length | 0]; grid[i][j] = { v: Math.random() < .9 ? 2 : 4, id: ++id, n: 1 }; };
    function render() {
      const cs = gb.firstElementChild, rect = gb.getBoundingClientRect(), pad = 10, gap = 10, sz = (rect.width - pad * 2 - gap * 3) / 4;
      const seen = new Set();
      grid.forEach((r, i) => r.forEach((t, j) => {
        if (!t) return; seen.add(t.id);
        let el = gb.querySelector(`[data-id="${t.id}"]`);
        if (!el) { el = document.createElement('div'); el.className = 'g2-t' + (t.n ? ' new' : ''); el.dataset.id = t.id; gb.appendChild(el); }
        if (t.m) { el.classList.remove('mg'); void el.offsetWidth; el.classList.add('mg'); }
        const [bg, fg] = COL[t.v] || ['#3c3a32', '#fff'];
        Object.assign(el.style, { left: pad + j * (sz + gap) + 'px', top: pad + i * (sz + gap) + 'px', width: sz + 'px', height: sz + 'px', background: bg, color: fg, fontSize: (t.v < 100 ? sz * .45 : t.v < 1000 ? sz * .36 : sz * .28) + 'px' });
        el.textContent = t.v; t.n = 0; t.m = 0;
      }));
      gb.querySelectorAll('.g2-t').forEach(el => { if (!seen.has(+el.dataset.id)) el.remove(); });
      g(box, '[data-s]').textContent = score;
    }
    function move(d) {
      if (!ov.hidden) return;
      const before = JSON.stringify(grid.map(r => r.map(t => t && t.v))), snap = { g: grid.map(r => r.map(t => t && { ...t })), s: score };
      const line = arr => { const a = arr.filter(Boolean), out = []; for (let i = 0; i < a.length; i++) { if (a[i + 1] && a[i + 1].v === a[i].v) { const v = a[i].v * 2; out.push({ v, id: ++id, m: 1 }); score += v; if (v === 2048) won = true; i++; } else out.push(a[i]); } while (out.length < 4) out.push(null); return out; };
      for (let k = 0; k < 4; k++) {
        let cells = [0, 1, 2, 3].map(t => d === 'L' || d === 'R' ? grid[k][t] : grid[t][k]);
        if (d === 'R' || d === 'D') cells.reverse();
        let r = line(cells); if (d === 'R' || d === 'D') r.reverse();
        r.forEach((t, i) => { if (d === 'L' || d === 'R') grid[k][i] = t; else grid[i][k] = t; });
      }
      if (JSON.stringify(grid.map(r => r.map(t => t && t.v))) === before) return;
      prev = snap; add(); render();
      if (score > best('2048')) { best('2048', score); g(box, '[data-b]').textContent = score; }
      if (won && !keep) return end(true);
      if (!empty().length && !grid.some((r, i) => r.some((t, j) => (r[j + 1] && r[j + 1].v === t.v) || (grid[i + 1] && grid[i + 1][j].v === t.v)))) end(false);
    }
    function end(win) {
      ov.hidden = false; g(ov, '[data-t]').textContent = win ? L({ ru: 'Вы собрали 2048!', kk: '2048 жинадыңыз!', en: 'You made 2048!' }) : L({ ru: 'Ходов больше нет', kk: 'Жүріс қалмады', en: 'No moves left' });
      g(ov, '[data-msg]').textContent = L({ ru: 'Очки', kk: 'Ұпай', en: 'Score' }) + ': ' + score;
      g(ov, '[data-go]').textContent = win ? L({ ru: 'Играть дальше', kk: 'Ары қарай ойнау', en: 'Keep going' }) : L({ ru: 'Новая игра', kk: 'Жаңа ойын', en: 'New game' }); ov.dataset.win = win ? 1 : '';
      lb.offer(box, 'g2048', score);
    }
    function fresh() { grid = [0, 1, 2, 3].map(() => [null, null, null, null]); score = 0; won = false; keep = false; prev = null; gb.querySelectorAll('.g2-t').forEach(e => e.remove()); add(); add(); ov.hidden = true; render(); }
    g(ov, '[data-go]').onclick = () => { if (ov.dataset.win) { keep = true; ov.hidden = true; } else fresh(); };
    g(box, '[data-n]').onclick = fresh;
    g(box, '[data-u]').onclick = () => { if (!prev) return; grid = prev.g; score = prev.s; prev = null; ov.hidden = true; gb.querySelectorAll('.g2-t').forEach(e => e.remove()); grid.forEach(r => r.forEach(t => { if (t) t.n = 0; })); render(); };
    const kd = e => { if (!document.body.contains(gb)) return document.removeEventListener('keydown', kd); const d = KEYS[e.code]; if (d) { e.preventDefault(); move(d); } };
    document.addEventListener('keydown', kd); swipe(gb, move);
    window.addEventListener('resize', () => render());
    fresh(); lb.show(box, 'g2048');
  };

  // ---------- Каталог игр ----------
  const GAMES = [
    ['/igra-zmeyka', '🐍', { ru: 'Змейка', kk: 'Жылан', en: 'Snake' }, { ru: 'Классика: ешьте яблоки и растите', kk: 'Классика: алма жеп, өсіңіз', en: 'The classic: eat apples and grow' }, '#15803d', 1],
    ['/igra-2048', '🔢', { ru: '2048', kk: '2048', en: '2048' }, { ru: 'Складывайте плитки до 2048', kk: 'Тақташаларды 2048-ге дейін қосыңыз', en: 'Merge tiles up to 2048' }, '#c2410c', 1],
    ['/igra-batyr', '🏇', { ru: 'Батыр', kk: 'Батыр', en: 'Batyr' }, { ru: 'Платформер: батыр в степи', kk: 'Платформер: даладағы батыр', en: 'Platformer: a batyr in the steppe' }, '#00648a', 1],
    ['/igra-kosynka', '🃏', { ru: 'Косынка', kk: 'Косынка', en: 'Klondike solitaire' }, { ru: 'Пасьянс', kk: 'Пасьянс', en: 'Solitaire' }, '#166534', 1],
    ['/igra-pauk', '🕷️', { ru: 'Паук', kk: 'Өрмекші', en: 'Spider solitaire' }, { ru: 'Пасьянс в одну, две и четыре масти', kk: 'Бір, екі, төрт масть', en: 'One, two or four suits' }, '#1e293b', 1],
    ['/igra-saper', '💣', { ru: 'Сапёр', kk: 'Сапер', en: 'Minesweeper' }, { ru: 'Найдите все мины', kk: 'Барлық минаны табыңыз', en: 'Find all the mines' }, '#475569', 1],
    ['/igra-bloki', '🧱', { ru: 'Блоки', kk: 'Блоктар', en: 'Blocks' }, { ru: 'Собирайте ряды из фигур', kk: 'Фигуралардан қатар жинаңыз', en: 'Clear rows of falling shapes' }, '#7c3aed', 1],
    ['/igra-arkanoid', '🏓', { ru: 'Арканоид', kk: 'Арканоид', en: 'Brick breaker' }, { ru: 'Разбейте все кирпичи', kk: 'Барлық кірпішті қиратыңыз', en: 'Break all the bricks' }, '#be123c', 1],
    ['/igra-tanchiki', '🛡️', { ru: 'Танчики', kk: 'Танкілер', en: 'Tanks' }, { ru: 'Защитите штаб', kk: 'Штабты қорғаңыз', en: 'Defend the base' }, '#3f6212', 1],
    ['/igra-zahvat-polya', '🟦', { ru: 'Захват поля', kk: 'Алаңды басып алу', en: 'Field capture' }, { ru: 'Отрезайте территорию от шаров', kk: 'Шарлардан аумақ қиып алыңыз', en: 'Cut off territory from the balls' }, '#0e7490', 1]
  ];
  TOOL.list = c => {
    const box = shell(c, L({ ru: 'Игры', kk: 'Ойындар', en: 'Games' }), `<p class="tm-lead">${L({ ru: 'Маленькие игры прямо в браузере: без установки и регистрации, работают на телефоне и компьютере.', kk: 'Браузердегі шағын ойындар: орнатусыз және тіркеусіз, телефонда да, компьютерде де жұмыс істейді.', en: 'Small games right in your browser: no install, no sign-up, on phones and computers.' })}</p>
      <div class="gm-list" data-notr>${GAMES.map(x => x[5] ? `<a class="gm-card" href="${x[0]}" style="background:linear-gradient(135deg,${x[4]},color-mix(in srgb,${x[4]} 60%,#000))"><i>${x[1]}</i><b>${L(x[2])}</b><span>${L(x[3])}</span></a>` : `<div class="gm-card soon" style="background:linear-gradient(135deg,${x[4]},color-mix(in srgb,${x[4]} 60%,#000))"><em>${L({ ru: 'скоро', kk: 'жақында', en: 'soon' })}</em><i>${x[1]}</i><b>${L(x[2])}</b><span>${L(x[3])}</span></div>`).join('')}</div>`);
    return box;
  };


  // ---------- Общая таблица рекордов ----------
  const NICK = 'toolo_nick';
  const fmtV = (low, v) => low ? Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0') : Number(v).toLocaleString('ru-RU');
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const lb = {
    el(box) {
      let el = box.querySelector('.gm-lb');
      if (!el) { el = document.createElement('div'); el.className = 'gm-lb'; const cr = box.querySelector('.gm-cr'); box.insertBefore(el, cr); }
      return el;
    },
    async show(box, key, mine) {
      const el = lb.el(box); el.dataset.key = key; if (!el.dataset.tab) el.dataset.tab = 'all';
      if (!el.querySelector('[data-list]')) el.innerHTML = `<div class="gm-lb-h"><b>🏆 ${L({ ru: 'Таблица рекордов', kk: 'Рекордтар кестесі', en: 'Leaderboard' })}</b><div class="tm-chips"><button type="button" data-tab="all" class="on">${L({ ru: 'Всё время', kk: 'Барлық уақыт', en: 'All time' })}</button><button type="button" data-tab="today">${L({ ru: 'Сегодня', kk: 'Бүгін', en: 'Today' })}</button></div></div><div data-form></div><ol data-list class="gm-lb-l"><li class="gm-lb-e">…</li></ol>`;
      el.onclick = e => { const t = e.target.closest('[data-tab]'); if (!t) return; el.dataset.tab = t.dataset.tab; T.qa('[data-tab]', el).forEach(x => x.classList.toggle('on', x === t)); lb.render(el); };
      // таблица грузится, только когда до неё долистали: меньше запросов к бесплатному лимиту
      if (!mine && !el._seen && 'IntersectionObserver' in window) await new Promise(res => { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); res(); } }, { rootMargin: '150px' }); io.observe(el); });
      el._seen = true;
      try { const r = await fetch('/api/scores?g=' + encodeURIComponent(key)); el._d = await r.json(); } catch (e) { el._d = { all: [], today: [] }; }
      if (mine) el._mine = mine; lb.render(el);
    },
    render(el) {
      const d = el._d || { all: [], today: [] }, rows = (el.dataset.tab === 'today' ? d.today : d.all) || [];
      el.querySelector('[data-list]').innerHTML = rows.length ? rows.map((r, i) => `<li class="${el._mine && r.name === el._mine ? 'me' : ''}"><span>${['🥇', '🥈', '🥉'][i] || (i + 1)}</span><b>${esc(r.name)}</b><em>${fmtV(d.low, r.v)}</em></li>`).join('') : `<li class="gm-lb-e">${L({ ru: 'Пока пусто — станьте первым!', kk: 'Әзірге бос — бірінші болыңыз!', en: 'Empty so far — be the first!' })}</li>`;
    },
    offer(box, key, v) {
      if (!(v > 0)) return; const el = lb.el(box); lb.show(box, key);
      const low = /^(mines|klondike|spider)/.test(key); let nick = ''; try { nick = localStorage.getItem(NICK) || ''; } catch (e) {}
      const f = () => el.querySelector('[data-form]');
      setTimeout(() => {
        if (!f()) return;
        f().innerHTML = `<div class="gm-lb-f"><span>${L({ ru: 'Ваш результат', kk: 'Сіздің нәтижеңіз', en: 'Your result' })}: <b>${fmtV(low, v)}</b>. ${L({ ru: 'Записать в таблицу?', kk: 'Кестеге жазу керек пе?', en: 'Add to the leaderboard?' })}</span>
          <input data-nick maxlength="16" placeholder="${L({ ru: 'Ваш ник', kk: 'Лақап атыңыз', en: 'Nickname' })}" value="${esc(nick)}" autocomplete="nickname"><button type="button" class="tm-btn sm" data-send>${L({ ru: 'Записать', kk: 'Жазу', en: 'Submit' })}</button></div>
          <div class="tm-note" style="margin:4px 0 0">${L({ ru: 'Только ник, без имени и контактов. Ник виден всем.', kk: 'Тек лақап ат, атыңыз бен байланыссыз. Лақап атты бәрі көреді.', en: 'Nickname only, no real name or contacts. Everyone can see it.' })}</div>`;
        f().querySelector('[data-send]').onclick = async () => {
          const name = f().querySelector('[data-nick]').value.trim(); if (name.length < 2) return f().querySelector('[data-nick]').focus();
          try { localStorage.setItem(NICK, name); } catch (e) {}
          try {
            const r = await fetch('/api/scores', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ g: key, v, name }) }), d = await r.json();
            if (!r.ok) { const m = { name_bad: L({ ru: 'Этот ник нельзя использовать — выберите другой.', kk: 'Бұл лақап атты қолдануға болмайды — басқасын таңдаңыз.', en: 'This nickname is not allowed — pick another.' }), rate: L({ ru: 'Слишком много записей. Попробуйте позже.', kk: 'Жазба тым көп. Кейінірек көріңіз.', en: 'Too many entries. Try later.' }) }[d.error] || L({ ru: 'Не удалось записать. Попробуйте позже.', kk: 'Жазу мүмкін болмады. Кейінірек көріңіз.', en: 'Could not save. Try later.' }); f().insertAdjacentHTML('beforeend', `<div class="tm-msg bad" style="margin-top:6px">${m}</div>`); return; }
            el._d = d; el._mine = name; f().innerHTML = `<div class="tm-msg ok">${L({ ru: 'Записано! Ваше место', kk: 'Жазылды! Орныңыз', en: 'Saved! Your place' })}: ${d.place}</div>`; lb.render(el);
          } catch (e) { f().insertAdjacentHTML('beforeend', `<div class="tm-msg bad" style="margin-top:6px">${L({ ru: 'Нет связи. Попробуйте позже.', kk: 'Байланыс жоқ. Кейінірек көріңіз.', en: 'No connection. Try later.' })}</div>`); }
        };
      }, 300);
    }
  };
  T.GM = { L, best, shell, swipe, KEYS, CREDIT, lb };
  T.games = function (c, sub, opts = {}) { c.innerHTML = ''; const pane = document.createElement('div'); c.appendChild(pane); (TOOL[opts.only] || TOOL.list)(pane); };
})(window.TM);
