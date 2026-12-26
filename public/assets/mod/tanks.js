/* toolo — танчики: защитите юрту-штаб от вражеских танков. Свои карты и графика. */
(function (T) {
  'use strict';
  const g = (b, s) => b.querySelector(s);
  // 13×13 клеток: . пусто, B кирпич, S сталь, W вода, F лес, E штаб (юрта)
  const MAPS = [
    ['.............', '.B.B.B.B.B.B.', '.B.B.B.B.B.B.', '.B.B.BSB.B.B.', '.B.B.B.B.B.B.', '...B.....B...', 'S.BB.....BB.S', '...B.B.B.B...', '.B...BBB...B.', '.B.B.B.B.B.B.', '.B.B.....B.B.', '.B.B.BBB.B.B.', '.....BEB.....'],
    ['...S...S.....', '.B.S...B.B.B.', '.B...BB.BSB.B', '...B......S..', 'F..B..S..BS.F', 'FF....B....FF', '.BBBF...FBBB.', '...SFBBBFS...', 'WW.B.....B.WW', '...B.BBB.B...', '.B.........B.', '.B.B.BBB.B.B.', '.....BEB.....'],
    ['....S...S....', '.BB.......BB.', '.B..WWWWW..B.', '...........S.', 'SB.BBB.BBB.BS', '.F.B.F.F.B.F.', '.F.B.FFF.B.F.', '...B.....B...', 'BB.B.S.S.B.BB', '.....B.B.....', '.B.BB...BB.B.', '.B...BBB...B.', '.....BEB.....']
  ];
  const N = 26, C = 16; // полуклетки по 16 px, поле 416×416
  const DIR = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
  T.tanks = async function (c) {
    if (!T.GM) await T.load('/assets/mod/games.js?v=15');
    const { L, best, shell, KEYS } = T.GM; c.innerHTML = ''; const pane = document.createElement('div'); c.appendChild(pane); T.css('/assets/mod/mod.css');
    const box = shell(pane, L({ ru: '🛡️ Танчики', kk: '🛡️ Танкілер', en: '🛡️ Tanks' }), `
      <div class="gm-top"><div class="gm-sc"><div><small>${L({ ru: 'Очки', kk: 'Ұпай', en: 'Score' })}</small><b data-s>0</b></div><div><small>${L({ ru: 'Рекорд', kk: 'Рекорд', en: 'Best' })}</small><b data-b>${best('tanks')}</b></div></div>
      <div class="gm-sc"><div><small>${L({ ru: 'Жизни', kk: 'Өмір', en: 'Lives' })}</small><b data-lv>3</b></div><div><small>${L({ ru: 'Врагов', kk: 'Жау', en: 'Enemies' })}</small><b data-en>12</b></div><div><small>${L({ ru: 'Карта', kk: 'Карта', en: 'Map' })}</small><b data-l>1</b></div></div></div>
      <div class="gm-cv"><canvas width="416" height="416" style="width:100%;display:block;background:#111;image-rendering:pixelated"></canvas>
      <div class="gm-ov" data-ov><b data-t>${L({ ru: 'Танчики', kk: 'Танкілер', en: 'Tanks' })}</b><p data-msg>${L({ ru: 'Защитите юрту внизу карты. Стрелки или WASD — ехать, пробел — стрелять. На телефоне — кнопки.', kk: 'Картаның төменгі жағындағы киіз үйді қорғаңыз. Көрсеткілер не WASD — жүру, бос орын — ату. Телефонда — батырмалар.', en: 'Defend the yurt at the bottom. Arrows or WASD to drive, space to fire. Buttons on phones.' })}</p><button type="button" class="tm-btn" data-go>${L({ ru: 'Играть', kk: 'Ойнау', en: 'Play' })}</button></div></div>
      <div style="display:flex;justify-content:space-between;align-items:center;max-width:420px;margin:12px auto 0"><div class="gm-pad" style="margin:0"><span></span><button type="button" class="tm-btn alt" data-d="U">▲</button><span></span><button type="button" class="tm-btn alt" data-d="L">◀</button><span></span><button type="button" class="tm-btn alt" data-d="R">▶</button><span></span><button type="button" class="tm-btn alt" data-d="D">▼</button><span></span></div>
      <button type="button" class="tm-btn" data-f style="width:88px;height:88px;border-radius:50%;font-size:26px;margin:0">💥</button></div>`);
    const cv = g(box, 'canvas'), x = cv.getContext('2d');
    let map, tanks, bullets, booms, score, lives, level, left, onField, run = false, raf, held = null, fire = false, spawnT = 0, baseDead = false, tick = 0;
    const cell = (i, j) => (i < 0 || j < 0 || i >= N || j >= N) ? 'S' : map[j][i];
    function load() {
      map = Array.from({ length: N }, () => Array(N).fill('.'));
      MAPS[(level - 1) % MAPS.length].forEach((row, y) => [...row].forEach((ch, X) => { for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) map[y * 2 + b][X * 2 + a] = ch; }));
      tanks = []; bullets = []; booms = []; left = 10 + level * 2; onField = 0; baseDead = false; spawnT = 0;
      spawnPlayer();
    }
    const spawnPlayer = () => { tanks = tanks.filter(t => !t.me); tanks.push({ me: true, x: 8 * C, y: 24 * C, d: 'U', sp: 1.6, cd: 0, sh: 120 }); };
    function spawnEnemy() {
      const xs = [0, 12 * C, 24 * C], px = xs[Math.random() * 3 | 0];
      if (tanks.some(t => Math.abs(t.x - px) < 2 * C && t.y < 2 * C)) return;
      const heavy = Math.random() < .2 + level * .05;
      tanks.push({ me: false, x: px, y: 0, d: 'D', sp: heavy ? .8 : 1.1, hp: heavy ? 3 : 1, cd: 60, turn: 60 + Math.random() * 90, heavy, sh: 40 });
      left--; onField++;
    }
    const solid = (i, j) => { const k = cell(i, j); return k === 'B' || k === 'S' || k === 'W' || k === 'E'; };
    function free(t, nx, ny) {
      if (nx < 0 || ny < 0 || nx > (N - 2) * C || ny > (N - 2) * C) return false;
      const i0 = Math.floor(nx / C), j0 = Math.floor(ny / C), i1 = Math.floor((nx + 2 * C - 1) / C), j1 = Math.floor((ny + 2 * C - 1) / C);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (solid(i, j)) return false;
      return !tanks.some(o => o !== t && Math.abs(o.x - nx) < 2 * C - 1 && Math.abs(o.y - ny) < 2 * C - 1);
    }
    function drive(t, d) {
      if (t.d !== d) { // при повороте выравниваем по сетке, чтобы проезжать в проёмы
        if (d === 'U' || d === 'D') t.x = Math.round(t.x / C) * C; else t.y = Math.round(t.y / C) * C; t.d = d;
      }
      const [a, b] = DIR[d], nx = t.x + a * t.sp, ny = t.y + b * t.sp;
      if (free(t, nx, ny)) { t.x = nx; t.y = ny; return true; } return false;
    }
    function shoot(t) { if (t.cd > 0 || bullets.some(b => b.o === t)) return; const [a, b] = DIR[t.d]; bullets.push({ o: t, x: t.x + C + a * C, y: t.y + C + b * C, d: t.d, sp: t.me ? 5 : 3.4 }); t.cd = t.me ? 16 : 40; }
    function hitWall(b) {
      const i = Math.floor(b.x / C), j = Math.floor(b.y / C), k = cell(i, j);
      if (b.x < 0 || b.y < 0 || b.x >= N * C || b.y >= N * C) return true;
      if (k === 'B' || k === 'S' || k === 'E') {
        if (k === 'E') { baseDead = true; return true; }
        // кирпич ломается полосой в две полуклетки поперёк полёта
        const pts = (b.d === 'U' || b.d === 'D') ? [[i, j], [i + (b.x % C < C / 2 ? -1 : 1), j]] : [[i, j], [i, j + (b.y % C < C / 2 ? -1 : 1)]];
        pts.forEach(([p, q]) => { if (cell(p, q) === 'B' && p >= 0 && q >= 0 && p < N && q < N) map[q][p] = '.'; });
        booms.push({ x: b.x, y: b.y, t: 10, s: 8 }); return true;
      }
      return false;
    }
    function step() {
      tick++;
      if (left > 0 && onField < Math.min(4, 2 + level) && --spawnT <= 0) { spawnEnemy(); spawnT = 120; }
      for (const t of tanks) {
        if (t.cd > 0) t.cd--; if (t.sh > 0) t.sh--;
        if (t.me) { if (held) drive(t, held); if (fire) shoot(t); }
        else {
          t.turn--; const moved = drive(t, t.d);
          if (!moved || t.turn <= 0) { const opts = ['U', 'D', 'L', 'R', 'D', 'D']; t.d = opts[Math.random() * opts.length | 0]; t.turn = 40 + Math.random() * 120; }
          if (Math.random() < .025) shoot(t);
        }
      }
      for (const b of bullets) {
        const [a, c2] = DIR[b.d]; let dead = false;
        for (let s = 0; s < b.sp && !dead; s++) {
          b.x += a; b.y += c2; if (hitWall(b)) { dead = true; break; }
          for (const t of tanks) if (t !== b.o && b.x > t.x && b.x < t.x + 2 * C && b.y > t.y && b.y < t.y + 2 * C) {
            dead = true; if (t.me === b.o.me) break;
            if (t.me) { if (t.sh <= 0) { booms.push({ x: t.x + C, y: t.y + C, t: 20, s: 22 }); lives--; upd(); if (lives <= 0) return end(false); spawnPlayer(); } }
            else { t.hp--; if (t.hp <= 0) { t.dead = true; onField--; score += t.heavy ? 300 : 100; booms.push({ x: t.x + C, y: t.y + C, t: 20, s: 22 }); upd(); } }
            break;
          }
          for (const o of bullets) if (o !== b && !o.dead && Math.abs(o.x - b.x) < 4 && Math.abs(o.y - b.y) < 4) { o.dead = true; dead = true; }
        }
        if (dead) b.dead = true;
      }
      bullets = bullets.filter(b => !b.dead); tanks = tanks.filter(t => !t.dead);
      booms.forEach(b => b.t--); booms = booms.filter(b => b.t > 0);
      if (baseDead) return end(false);
      if (left <= 0 && onField <= 0) { score += 500; level++; upd(); load(); }
    }
    function yurt(X, Y, s, dead) { // штаб — юрта
      x.fillStyle = dead ? '#555' : '#f5f0e1'; x.beginPath(); x.moveTo(X + s * .1, Y + s * .9); x.lineTo(X + s * .1, Y + s * .5); x.quadraticCurveTo(X + s * .5, Y + s * .02, X + s * .9, Y + s * .5); x.lineTo(X + s * .9, Y + s * .9); x.closePath(); x.fill();
      x.fillStyle = dead ? '#333' : '#c2410c'; x.fillRect(X + s * .1, Y + s * .5, s * .8, s * .07); x.fillRect(X + s * .42, Y + s * .62, s * .16, s * .28);
      x.fillStyle = dead ? '#333' : '#f2b705'; x.beginPath(); x.arc(X + s * .5, Y + s * .2, s * .07, 0, 7); x.fill();
    }
    function tank(t) {
      x.save(); x.translate(t.x + C, t.y + C); x.rotate({ U: 0, R: Math.PI / 2, D: Math.PI, L: -Math.PI / 2 }[t.d]);
      const body = t.me ? '#f2b705' : t.heavy ? (t.hp > 1 ? '#b91c1c' : '#ef4444') : '#9ca3af', dark = t.me ? '#a16207' : '#374151';
      x.fillStyle = dark; x.fillRect(-15, -14, 7, 28); x.fillRect(8, -14, 7, 28);
      x.fillStyle = 'rgba(0,0,0,.35)'; for (let k = -12 + (tick % 4); k < 14; k += 4) { x.fillRect(-15, k, 7, 1.5); x.fillRect(8, k, 7, 1.5); }
      x.fillStyle = body; x.fillRect(-9, -10, 18, 22); x.beginPath(); x.arc(0, 2, 7, 0, 7); x.fillStyle = dark; x.fill(); x.fillRect(-2, -16, 4, 14);
      x.restore();
      if (t.me && t.sh > 0 && tick % 6 < 3) { x.strokeStyle = '#7dd3fc'; x.lineWidth = 2; x.beginPath(); x.arc(t.x + C, t.y + C, 18, 0, 7); x.stroke(); }
    }
    function draw() {
      x.fillStyle = '#111'; x.fillRect(0, 0, 416, 416);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const k = map[j][i], X = i * C, Y = j * C;
        if (k === 'B') { x.fillStyle = '#b45309'; x.fillRect(X, Y, C, C); x.fillStyle = '#7c2d12'; x.fillRect(X, Y + 7, C, 2); x.fillRect(X + ((j % 2) ? 4 : 11), Y, 2, 7); x.fillRect(X + ((j % 2) ? 11 : 4), Y + 9, 2, 7); }
        else if (k === 'S') { x.fillStyle = '#9ca3af'; x.fillRect(X, Y, C, C); x.fillStyle = '#e5e7eb'; x.fillRect(X + 3, Y + 3, 10, 10); x.fillStyle = '#6b7280'; x.fillRect(X + 6, Y + 6, 4, 4); }
        else if (k === 'W') { x.fillStyle = (i + j + (tick >> 4)) % 2 ? '#1d4ed8' : '#2563eb'; x.fillRect(X, Y, C, C); }
      }
      // штаб: 2×2 клетки буквы E
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (map[j][i] === 'E' && (i === 0 || map[j][i - 1] !== 'E') && (j === 0 || map[j - 1][i] !== 'E')) yurt(i * C, j * C, 2 * C, baseDead);
      tanks.forEach(tank);
      x.fillStyle = '#fff'; bullets.forEach(b => x.fillRect(b.x - 2, b.y - 2, 4, 4));
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (map[j][i] === 'F') { x.fillStyle = '#15803d'; x.beginPath(); x.arc(i * C + 8, j * C + 8, 8, 0, 7); x.fill(); x.fillStyle = '#22c55e'; x.beginPath(); x.arc(i * C + 6, j * C + 6, 4, 0, 7); x.fill(); }
      booms.forEach(b => { x.fillStyle = `rgba(255,${140 + b.t * 5},0,${b.t / 20})`; x.beginPath(); x.arc(b.x, b.y, b.s * (1.2 - b.t / 25), 0, 7); x.fill(); });
    }
    const upd = () => { g(box, '[data-s]').textContent = score; g(box, '[data-lv]').textContent = lives; g(box, '[data-en]').textContent = left + onField; g(box, '[data-l]').textContent = level; };
    let last = 0, acc = 0;
    function loop(t) { if (!document.body.contains(cv)) return; acc += last ? Math.min(100, t - last) : 16; last = t; while (acc >= 16) { if (run) step(); acc -= 16; } draw(); raf = requestAnimationFrame(loop); }
    function start() { score = 0; lives = 3; level = 1; load(); upd(); run = true; g(box, '[data-ov]').hidden = true; }
    function end() { run = false; const b = best('tanks'); if (score > b) { best('tanks', score); g(box, '[data-b]').textContent = score; } const ov = g(box, '[data-ov]'); ov.hidden = false; g(ov, '[data-t]').textContent = baseDead ? L({ ru: 'Юрту разрушили', kk: 'Киіз үй қирады', en: 'The yurt fell' }) : L({ ru: 'Игра окончена', kk: 'Ойын аяқталды', en: 'Game over' }); g(ov, '[data-msg]').textContent = L({ ru: 'Очки', kk: 'Ұпай', en: 'Score' }) + ': ' + score + (score > b ? ' — ' + L({ ru: 'новый рекорд!', kk: 'жаңа рекорд!', en: 'new best!' }) : ''); g(ov, '[data-go]').textContent = L({ ru: 'Ещё раз', kk: 'Тағы да', en: 'Play again' }); }
    g(box, '[data-go]').onclick = start;
    T.qa('[data-d]', box).forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); held = b.dataset.d; }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => { if (held === b.dataset.d) held = null; })); });
    const fb = g(box, '[data-f]'); fb.addEventListener('pointerdown', e => { e.preventDefault(); fire = true; }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => fb.addEventListener(ev, () => { fire = false; }));
    const keys = new Set();
    const kd = e => { if (!document.body.contains(cv)) return document.removeEventListener('keydown', kd); const d = KEYS[e.code]; if (d) { e.preventDefault(); keys.add(d); held = d; } if (e.code === 'Space') { e.preventDefault(); fire = true; } };
    document.addEventListener('keydown', kd);
    document.addEventListener('keyup', e => { const d = KEYS[e.code]; if (d) { keys.delete(d); held = keys.size ? [...keys].pop() : null; } if (e.code === 'Space') fire = false; });
    level = 1; load(); raf = requestAnimationFrame(loop);
  };
})(window.TM);
