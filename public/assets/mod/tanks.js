/* toolo — танчики: защитите юрту-штаб от вражеских танков. Свои карты и графика.
   Как в классике: мигающие красные танки (4-й, 11-й и 18-й) при попадании оставляют бонус;
   звезда усиливает танк в три ступени, граната, каска, лопата, часы, танк-жизнь и пистолет. */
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
  // виды врагов: обычный, быстрый, скорострельный, броневик (4 попадания)
  const KINDS = { basic: { sp: .9, bs: 3.2, hp: 1, pts: 100, col: '#9ca3af' }, fast: { sp: 1.8, bs: 3.2, hp: 1, pts: 200, col: '#cbd5e1' }, power: { sp: 1.05, bs: 5.2, hp: 1, pts: 300, col: '#a3a3a3' }, armor: { sp: .8, bs: 3.6, hp: 4, pts: 400, col: '#64748b' } };
  const ARMOR_COL = ['', '#9ca3af', '#a3e635', '#f2b705', '#64748b'];
  const BONUS = ['star', 'grenade', 'helmet', 'shovel', 'clock', 'tank', 'gun'];
  // кольцо стен вокруг юрты (в полуклетках)
  const RING = []; for (let i = 11; i <= 14; i++) for (let j = 23; j <= 25; j++) if (!(i >= 12 && i <= 13 && j >= 24)) RING.push([i, j]);
  T.tanks = async function (c) {
    if (!T.GM) await T.load('/assets/mod/games.js?v=17');
    const { L, best, shell, KEYS } = T.GM; c.innerHTML = ''; const pane = document.createElement('div'); c.appendChild(pane); T.css('/assets/mod/mod.css');
    const box = shell(pane, L({ ru: '🛡️ Танчики', kk: '🛡️ Танкілер', en: '🛡️ Tanks' }), `
      <div class="gm-top"><div class="gm-sc"><div><small>${L({ ru: 'Очки', kk: 'Ұпай', en: 'Score' })}</small><b data-s>0</b></div><div><small>${L({ ru: 'Рекорд', kk: 'Рекорд', en: 'Best' })}</small><b data-b>${best('tanks')}</b></div></div>
      <div class="gm-sc"><div><small>${L({ ru: 'Жизни', kk: 'Өмір', en: 'Lives' })}</small><b data-lv>3</b></div><div><small>${L({ ru: 'Сила', kk: 'Күш', en: 'Power' })}</small><b data-pw>—</b></div><div><small>${L({ ru: 'Врагов', kk: 'Жау', en: 'Enemies' })}</small><b data-en>20</b></div><div><small>${L({ ru: 'Карта', kk: 'Карта', en: 'Map' })}</small><b data-l>1</b></div></div></div>
      <div class="gm-cv"><canvas width="416" height="416" style="width:100%;display:block;background:#111;image-rendering:pixelated"></canvas>
      <div class="gm-ov" data-ov><b data-t>${L({ ru: 'Танчики', kk: 'Танкілер', en: 'Tanks' })}</b><p data-msg>${L({ ru: 'Защитите юрту внизу карты. Стрелки или WASD — ехать, пробел — стрелять. Подбейте мигающий красный танк — появится бонус.', kk: 'Картаның төменгі жағындағы киіз үйді қорғаңыз. Көрсеткілер не WASD — жүру, бос орын — ату. Жыпылықтаған қызыл танкіні атсаңыз — бонус шығады.', en: 'Defend the yurt at the bottom. Arrows or WASD to drive, space to fire. Hit a flashing red tank to get a bonus.' })}</p><button type="button" class="tm-btn" data-go>${L({ ru: 'Играть', kk: 'Ойнау', en: 'Play' })}</button></div></div>
      <div style="display:flex;justify-content:space-between;align-items:center;max-width:420px;margin:12px auto 0"><div class="gm-pad" style="margin:0"><span></span><button type="button" class="tm-btn alt" data-d="U">▲</button><span></span><button type="button" class="tm-btn alt" data-d="L">◀</button><span></span><button type="button" class="tm-btn alt" data-d="R">▶</button><span></span><button type="button" class="tm-btn alt" data-d="D">▼</button><span></span></div>
      <button type="button" class="tm-btn" data-f style="width:88px;height:88px;border-radius:50%;font-size:26px;margin:0">💥</button></div>
      <div class="tm-note" style="text-align:center;margin-top:10px">${L({ ru: 'Бонусы: ⭐ звезда — сильнее танк (быстрые снаряды → два снаряда → пробивают сталь), 🔫 пистолет — сразу максимум, 💣 граната — взрыв всех врагов, ⛑ каска — защита, ⛏ лопата — стальные стены у юрты, ⏱ часы — враги замирают, 🛡️ танк — жизнь.', kk: 'Бонустар: ⭐ жұлдыз — танк күшейеді (жылдам снаряд → екі снаряд → болатты тесу), 🔫 тапанша — бірден ең жоғары деңгей, 💣 граната — барлық жау жарылады, ⛑ дулыға — қорғаныс, ⛏ күрек — киіз үй маңындағы болат қабырға, ⏱ сағат — жау қатып қалады, 🛡️ танк — өмір.', en: 'Bonuses: ⭐ star powers up your tank (faster shells → two shells → pierce steel), 🔫 gun maxes it at once, 💣 grenade blows up every enemy, ⛑ helmet shields you, ⛏ shovel makes steel walls round the yurt, ⏱ clock freezes enemies, 🛡️ tank gives a life.' })}</div>`);
    const cv = g(box, 'canvas'), x = cv.getContext('2d');
    let map, tanks, bullets, booms, score, lives, level, left, onField, spawned, run = false, raf, held = null, fire = false, spawnT = 0, baseDead = false, tick = 0;
    let power = 0, bonus = null, freeze = 0, fort = 0, nextLife = 20000, toast = null;
    const cell = (i, j) => (i < 0 || j < 0 || i >= N || j >= N) ? 'S' : map[j][i];
    const setCell = (i, j, v) => { if (i >= 0 && j >= 0 && i < N && j < N) map[j][i] = v; };
    function load() {
      map = Array.from({ length: N }, () => Array(N).fill('.'));
      MAPS[(level - 1) % MAPS.length].forEach((row, y) => [...row].forEach((ch, X) => { for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) map[y * 2 + b][X * 2 + a] = ch; }));
      tanks = []; bullets = []; booms = []; left = 20; onField = 0; spawned = 0; baseDead = false; spawnT = 30; bonus = null; freeze = 0; fort = 0;
      spawnPlayer();
    }
    const spawnPlayer = () => { tanks = tanks.filter(t => !t.me); tanks.push({ me: true, x: 8 * C, y: 24 * C, d: 'U', sp: 1.6, cd: 0, sh: 150 }); };
    function spawnEnemy() {
      const xs = [0, 12 * C, 24 * C], px = xs[spawned % 3];
      if (tanks.some(t => Math.abs(t.x - px) < 2 * C && t.y < 2 * C)) return;
      spawned++;
      const r = Math.random(), lvBias = Math.min(.4, (level - 1) * .1);
      const kind = r < .45 - lvBias ? 'basic' : r < .7 - lvBias / 2 ? 'fast' : r < .87 ? 'power' : 'armor', k = KINDS[kind];
      const flash = spawned === 4 || spawned === 11 || spawned === 18;
      if (flash) bonus = null; // как в оригинале: новый мигающий танк убирает старый бонус
      tanks.push({ me: false, kind, x: px, y: 0, d: 'D', sp: k.sp, bs: k.bs, hp: k.hp, pts: k.pts, cd: 60, turn: 60 + Math.random() * 90, flash, sh: 40 });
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
      if (t.d !== d) { if (d === 'U' || d === 'D') t.x = Math.round(t.x / C) * C; else t.y = Math.round(t.y / C) * C; t.d = d; }
      const [a, b] = DIR[d], nx = t.x + a * t.sp, ny = t.y + b * t.sp;
      if (free(t, nx, ny)) { t.x = nx; t.y = ny; return true; } return false;
    }
    function shoot(t) {
      const maxB = t.me && power >= 2 ? 2 : 1; if (t.cd > 0 || bullets.filter(b => b.o === t).length >= maxB) return;
      const [a, b] = DIR[t.d];
      bullets.push({ o: t, x: t.x + C + a * C, y: t.y + C + b * C, d: t.d, sp: t.me ? (power >= 1 ? 7 : 4.6) : t.bs, steel: t.me && power >= 3 });
      t.cd = t.me ? (power >= 2 ? 9 : 16) : 40;
    }
    function hitWall(b) {
      if (b.x < 0 || b.y < 0 || b.x >= N * C || b.y >= N * C) return true;
      const i = Math.floor(b.x / C), j = Math.floor(b.y / C), k = cell(i, j);
      if (k === 'B' || k === 'S' || k === 'E') {
        if (k === 'E') { baseDead = true; return true; }
        const pts = (b.d === 'U' || b.d === 'D') ? [[i, j], [i + (b.x % C < C / 2 ? -1 : 1), j]] : [[i, j], [i, j + (b.y % C < C / 2 ? -1 : 1)]];
        pts.forEach(([p, q]) => { const v = cell(p, q); if (v === 'B' || (v === 'S' && b.steel)) setCell(p, q, '.'); });
        booms.push({ x: b.x, y: b.y, t: 10, s: 8 }); return true;
      }
      return false;
    }
    function dropBonus() {
      for (let k = 0; k < 40; k++) { const i = 1 + (Math.random() * 22 | 0), j = 1 + (Math.random() * 20 | 0); if (cell(i, j) !== 'W' && cell(i + 1, j + 1) !== 'W' && cell(i, j) !== 'E') { bonus = { k: BONUS[Math.random() * BONUS.length | 0], x: i * C, y: j * C, t: 1200 }; return; } }
    }
    function say(t) { toast = { t, n: 110 }; }
    function take(k) {
      score += 500; const me = tanks.find(t => t.me);
      if (k === 'star') { power = Math.min(3, power + 1); say(['', L({ ru: 'Быстрые снаряды', kk: 'Жылдам снаряд', en: 'Faster shells' }), L({ ru: 'Два снаряда', kk: 'Екі снаряд', en: 'Two shells' }), L({ ru: 'Пробивают сталь', kk: 'Болатты тесу', en: 'Pierce steel' })][power]); }
      if (k === 'gun') { power = 3; say(L({ ru: 'Максимальная сила!', kk: 'Ең жоғары күш!', en: 'Maximum power!' })); }
      if (k === 'grenade') { tanks.filter(t => !t.me).forEach(t => { booms.push({ x: t.x + C, y: t.y + C, t: 22, s: 24 }); t.dead = true; onField--; }); say(L({ ru: 'Граната!', kk: 'Граната!', en: 'Grenade!' })); }
      if (k === 'helmet' && me) { me.sh = 600; say(L({ ru: 'Защита', kk: 'Қорғаныс', en: 'Shield' })); }
      if (k === 'shovel') { fort = 1100; RING.forEach(([i, j]) => setCell(i, j, 'S')); say(L({ ru: 'Стальные стены у юрты', kk: 'Киіз үй маңы болат', en: 'Steel walls round the yurt' })); }
      if (k === 'clock') { freeze = 600; say(L({ ru: 'Враги замерли', kk: 'Жау қатып қалды', en: 'Enemies frozen' })); }
      if (k === 'tank') { lives++; say(L({ ru: '+1 жизнь', kk: '+1 өмір', en: '+1 life' })); }
      upd();
    }
    function step() {
      tick++;
      if (left > 0 && onField < Math.min(4, 2 + level) && --spawnT <= 0) { spawnEnemy(); spawnT = 150; }
      if (freeze > 0) freeze--;
      if (fort > 0 && --fort === 0) RING.forEach(([i, j]) => setCell(i, j, 'B'));
      if (bonus && --bonus.t <= 0) bonus = null;
      if (toast && --toast.n <= 0) toast = null;
      for (const t of tanks) {
        if (t.cd > 0) t.cd--; if (t.sh > 0) t.sh--;
        if (t.me) {
          if (held) drive(t, held); if (fire) shoot(t);
          if (bonus && t.x < bonus.x + 2 * C && t.x + 2 * C > bonus.x && t.y < bonus.y + 2 * C && t.y + 2 * C > bonus.y) { const k = bonus.k; bonus = null; take(k); }
        } else if (!freeze) {
          t.turn--; const moved = drive(t, t.d);
          if (!moved || t.turn <= 0) { const toBase = Math.random() < .35, opts = toBase ? [t.x < 12 * C ? 'R' : 'L', 'D'] : ['U', 'D', 'L', 'R', 'D', 'D']; t.d = opts[Math.random() * opts.length | 0]; t.turn = 40 + Math.random() * 120; }
          if (Math.random() < .025) shoot(t);
        }
      }
      for (const b of bullets) {
        const [a, c2] = DIR[b.d]; let dead = false;
        for (let s = 0; s < b.sp && !dead; s++) {
          b.x += a; b.y += c2; if (hitWall(b)) { dead = true; break; }
          for (const t of tanks) if (t !== b.o && !t.dead && b.x > t.x && b.x < t.x + 2 * C && b.y > t.y && b.y < t.y + 2 * C) {
            dead = true; if (t.me === b.o.me) break;
            if (t.me) { if (t.sh <= 0) { booms.push({ x: t.x + C, y: t.y + C, t: 20, s: 22 }); lives--; power = 0; upd(); if (lives <= 0) return end(); spawnPlayer(); } }
            else {
              if (t.flash) { t.flash = false; dropBonus(); }
              t.hp--; if (t.hp <= 0) { t.dead = true; onField--; score += t.pts; booms.push({ x: t.x + C, y: t.y + C, t: 20, s: 22 }); } else booms.push({ x: b.x, y: b.y, t: 8, s: 8 });
              upd();
            }
            break;
          }
          for (const o of bullets) if (o !== b && !o.dead && o.o.me !== b.o.me && Math.abs(o.x - b.x) < 5 && Math.abs(o.y - b.y) < 5) { o.dead = true; dead = true; }
        }
        if (dead) b.dead = true;
      }
      bullets = bullets.filter(b => !b.dead); tanks = tanks.filter(t => !t.dead);
      booms.forEach(b => b.t--); booms = booms.filter(b => b.t > 0);
      if (score >= nextLife) { lives++; nextLife += 20000; say(L({ ru: '+1 жизнь за очки', kk: 'Ұпай үшін +1 өмір', en: '+1 life for points' })); upd(); }
      if (baseDead) return end();
      if (left <= 0 && onField <= 0) { score += 500; level++; upd(); load(); say(L({ ru: 'Карта', kk: 'Карта', en: 'Map' }) + ' ' + level); }
    }
    function yurt(X, Y, s, dead) {
      x.fillStyle = dead ? '#555' : '#f5f0e1'; x.beginPath(); x.moveTo(X + s * .1, Y + s * .9); x.lineTo(X + s * .1, Y + s * .5); x.quadraticCurveTo(X + s * .5, Y + s * .02, X + s * .9, Y + s * .5); x.lineTo(X + s * .9, Y + s * .9); x.closePath(); x.fill();
      x.fillStyle = dead ? '#333' : '#c2410c'; x.fillRect(X + s * .1, Y + s * .5, s * .8, s * .07); x.fillRect(X + s * .42, Y + s * .62, s * .16, s * .28);
      x.fillStyle = dead ? '#333' : '#f2b705'; x.beginPath(); x.arc(X + s * .5, Y + s * .2, s * .07, 0, 7); x.fill();
    }
    function tank(t) {
      x.save(); x.translate(t.x + C, t.y + C); x.rotate({ U: 0, R: Math.PI / 2, D: Math.PI, L: -Math.PI / 2 }[t.d]);
      let body = t.me ? ['#f2b705', '#facc15', '#fde047', '#fef08a'][power] : (t.kind === 'armor' ? ARMOR_COL[t.hp] : KINDS[t.kind].col);
      if (t.flash && tick % 16 < 8) body = '#ef4444';
      const dark = t.me ? '#a16207' : '#374151';
      x.fillStyle = dark; x.fillRect(-15, -14, 7, 28); x.fillRect(8, -14, 7, 28);
      x.fillStyle = 'rgba(0,0,0,.35)'; for (let k = -12 + ((t.me || !freeze) ? tick % 4 : 0); k < 14; k += 4) { x.fillRect(-15, k, 7, 1.5); x.fillRect(8, k, 7, 1.5); }
      x.fillStyle = body; x.fillRect(-9, -10, 18, 22);
      if (t.kind === 'fast') { x.fillStyle = dark; x.fillRect(-9, 6, 18, 3); }
      if (t.kind === 'armor') { x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(-9, -10, 18, 4); x.fillRect(-9, 8, 18, 4); }
      x.beginPath(); x.arc(0, 2, 7, 0, 7); x.fillStyle = dark; x.fill(); x.fillRect(-2, -16, 4, 14); if (t.kind === 'power' || (t.me && power >= 3)) x.fillRect(-3, -17, 6, 4);
      x.restore();
      if (t.me && t.sh > 0 && tick % 6 < 3) { x.strokeStyle = '#7dd3fc'; x.lineWidth = 2; x.beginPath(); x.arc(t.x + C, t.y + C, 18, 0, 7); x.stroke(); }
    }
    const ICON = { star: '⭐', grenade: '💣', helmet: '⛑', shovel: '⛏', clock: '⏱', tank: '🛡️', gun: '🔫' };
    function draw() {
      x.fillStyle = '#111'; x.fillRect(0, 0, 416, 416);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const k = map[j][i], X = i * C, Y = j * C;
        if (k === 'B') { x.fillStyle = '#b45309'; x.fillRect(X, Y, C, C); x.fillStyle = '#7c2d12'; x.fillRect(X, Y + 7, C, 2); x.fillRect(X + ((j % 2) ? 4 : 11), Y, 2, 7); x.fillRect(X + ((j % 2) ? 11 : 4), Y + 9, 2, 7); }
        else if (k === 'S') { const blink = fort > 0 && fort < 180 && RING.some(([a, b]) => a === i && b === j) && tick % 20 < 10; x.fillStyle = blink ? '#b45309' : '#9ca3af'; x.fillRect(X, Y, C, C); x.fillStyle = '#e5e7eb'; x.fillRect(X + 3, Y + 3, 10, 10); x.fillStyle = '#6b7280'; x.fillRect(X + 6, Y + 6, 4, 4); }
        else if (k === 'W') { x.fillStyle = (i + j + (tick >> 4)) % 2 ? '#1d4ed8' : '#2563eb'; x.fillRect(X, Y, C, C); }
      }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (map[j][i] === 'E' && (i === 0 || map[j][i - 1] !== 'E') && (j === 0 || map[j - 1][i] !== 'E')) yurt(i * C, j * C, 2 * C, baseDead);
      tanks.forEach(tank);
      x.fillStyle = '#fff'; bullets.forEach(b => x.fillRect(b.x - 2, b.y - 2, 4, 4));
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (map[j][i] === 'F') { x.fillStyle = '#15803d'; x.beginPath(); x.arc(i * C + 8, j * C + 8, 8, 0, 7); x.fill(); x.fillStyle = '#22c55e'; x.beginPath(); x.arc(i * C + 6, j * C + 6, 4, 0, 7); x.fill(); }
      if (bonus && (bonus.t > 240 || tick % 16 < 10)) { x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(bonus.x + 2, bonus.y + 2, 2 * C - 4, 2 * C - 4); x.strokeStyle = '#ef4444'; x.lineWidth = 2; x.strokeRect(bonus.x + 2, bonus.y + 2, 2 * C - 4, 2 * C - 4); x.font = '20px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ICON[bonus.k], bonus.x + C, bonus.y + C + 1); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; }
      booms.forEach(b => { x.fillStyle = `rgba(255,${140 + b.t * 5},0,${b.t / 20})`; x.beginPath(); x.arc(b.x, b.y, b.s * (1.2 - b.t / 25), 0, 7); x.fill(); });
      if (freeze > 0) { x.fillStyle = 'rgba(125,211,252,.08)'; x.fillRect(0, 0, 416, 416); }
      if (toast) { x.globalAlpha = Math.min(1, toast.n / 30); x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(88, 190, 240, 34); x.fillStyle = '#fde047'; x.font = '800 15px system-ui'; x.textAlign = 'center'; x.fillText(toast.t, 208, 212); x.textAlign = 'left'; x.globalAlpha = 1; }
    }
    const upd = () => { g(box, '[data-s]').textContent = score; g(box, '[data-lv]').textContent = lives; g(box, '[data-en]').textContent = left + onField; g(box, '[data-l]').textContent = level; g(box, '[data-pw]').textContent = power ? '★'.repeat(power) : '—'; };
    let last = 0, acc = 0;
    function loop(t) { if (!document.body.contains(cv)) return; acc += last ? Math.min(100, t - last) : 16; last = t; while (acc >= 16) { if (run) step(); acc -= 16; } draw(); raf = requestAnimationFrame(loop); }
    function start() { score = 0; lives = 3; level = 1; power = 0; nextLife = 20000; load(); upd(); run = true; g(box, '[data-ov]').hidden = true; }
    function end() { run = false; T.GM.lb.offer(box, 'tanks', score); const b = best('tanks'); if (score > b) { best('tanks', score); g(box, '[data-b]').textContent = score; } const ov = g(box, '[data-ov]'); ov.hidden = false; g(ov, '[data-t]').textContent = baseDead ? L({ ru: 'Юрту разрушили', kk: 'Киіз үй қирады', en: 'The yurt fell' }) : L({ ru: 'Игра окончена', kk: 'Ойын аяқталды', en: 'Game over' }); g(ov, '[data-msg]').textContent = L({ ru: 'Очки', kk: 'Ұпай', en: 'Score' }) + ': ' + score + (score > b ? ' — ' + L({ ru: 'новый рекорд!', kk: 'жаңа рекорд!', en: 'new best!' }) : ''); g(ov, '[data-go]').textContent = L({ ru: 'Ещё раз', kk: 'Тағы да', en: 'Play again' }); }
    g(box, '[data-go]').onclick = start;
    T.qa('[data-d]', box).forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); held = b.dataset.d; }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => { if (held === b.dataset.d) held = null; })); });
    const fb = g(box, '[data-f]'); fb.addEventListener('pointerdown', e => { e.preventDefault(); fire = true; }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => fb.addEventListener(ev, () => { fire = false; }));
    const keys = new Set();
    const kd = e => { if (!document.body.contains(cv)) return document.removeEventListener('keydown', kd); const d = KEYS[e.code]; if (d) { e.preventDefault(); keys.add(d); held = d; } if (e.code === 'Space') { e.preventDefault(); fire = true; } };
    document.addEventListener('keydown', kd);
    document.addEventListener('keyup', e => { const d = KEYS[e.code]; if (d) { keys.delete(d); held = keys.size ? [...keys].pop() : null; } if (e.code === 'Space') fire = false; });
    level = 1; load(); raf = requestAnimationFrame(loop); T.GM.lb.show(box, 'tanks');
  };
})(window.TM);
