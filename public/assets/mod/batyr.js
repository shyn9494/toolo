/* toolo — «Батыр»: платформер о степном богатыре. Собирайте золотые монеты, побеждайте волков и ворон,
   доберитесь до бунчука в конце уровня. Своя графика на canvas, без библиотек. */
(function (T) {
  'use strict';
  const g = (b, s) => b.querySelector(s);
  const TS = 32, VW = 640, VH = 352;
  // # земля, = каменная платформа, ? сундук с монетой, c монета, w волк, b ворона, ^ колючки, h сердце, F бунчук-финиш, y юрта (фон)
  const LEVELS = [
    { name: { ru: 'Степь', kk: 'Дала', en: 'Steppe' }, sky: ['#7dd3fc', '#e0f2fe'], hill: '#84cc16', far: '#94a3b8', map: [
      '                                                                                                                        ',
      '                                                                                                                        ',
      '                                                    ccc                                                                 ',
      '                     ?                             =====             c c c                                              ',
      '                                c c                                                    ??           b                   ',
      '            ccc              =======                       b       =======                                    ccc       ',
      '        ?  =====                          c   c                                     ======        =====      =====      ',
      '                       y                 ===  ===               y                                                    F  ',
      '   y               ccc        w        h              ^^   w          w      ccc   w        ^^^       w       y        F  ',
      '################  ########################  ########################  #########################  ###################### ',
      '################  ########################  ########################  #########################  ###################### '] },
    { name: { ru: 'Горы', kk: 'Таулар', en: 'Mountains' }, sky: ['#a5b4fc', '#eef2ff'], hill: '#65a30d', far: '#64748b', map: [
      '                                                                                                                              ',
      '                                                         c c c                                          b                     ',
      '                               b                        =======                         ccc                                   ',
      '                    ccc                     ?                          b               =====        ?           ccc           ',
      '         ?         =====       c c        =====    ==                        ccc                  =====        =====          ',
      '                           ==========                ==         ==         =====    ==                                        ',
      '      =====    ==                          ^^           ==   ==                         ==   h                      ==     F  ',
      '                           w        ccc   ====              w        ccc            w     ==       w     ccc       ==      F  ',
      '  y          ^      w            =======        ccc   ^^^           =====   ^^              ^^^         ======  w           F  ',
      '#############  #######  ##########################  ######  ##########################  ####  ############################### ',
      '#############  #######  ##########################  ######  ##########################  ####  ############################### '] },
    { name: { ru: 'Ночь в степи', kk: 'Дала түні', en: 'Steppe night' }, sky: ['#1e1b4b', '#4338ca'], hill: '#14532d', far: '#312e81', night: true, map: [
      '                                                                                                                                  ',
      '                   b                         c c c                       b                         b                              ',
      '                                    ?       =======               ccc                                         ccc                 ',
      '            ccc            ccc    =====                    ==    =====         ?      ccc                    =====               ',
      '           =====          =====                  ==             ^^^^^        =====   =====      ==                     ==         ',
      '                     ==                     ==        ==     ==========                    ==        ==   h       ==              ',
      '     ==                          ==    ==                                 ==                                   ==            F    ',
      '              w          w                   w      ccc     w          w        w     ccc       w     ccc   w                F    ',
      '  y    ^^^         ^^^       ccc      ^^          =====        ^^^              ^^^^   ====   ^^^^          =====   ^^^      F    ',
      '##########  #########  ##########  #######  ######################  ######  ######################  ############################  ',
      '##########  #########  ##########  #######  ######################  ######  ######################  ############################  '] }
  ];
  T.batyr = async function (c) {
    if (!T.GM) await T.load('/assets/mod/games.js?v=17');
    const { L, best, shell } = T.GM; c.innerHTML = ''; const pane = document.createElement('div'); c.appendChild(pane); T.css('/assets/mod/mod.css');
    const box = shell(pane, L({ ru: '🏇 Батыр', kk: '🏇 Батыр', en: '🏇 Batyr' }), `
      <div class="gm-cv" style="background:#000"><canvas width="${VW}" height="${VH}" style="width:100%;display:block"></canvas>
      <div class="gm-ov" data-ov><b data-t>${L({ ru: 'Батыр', kk: 'Батыр', en: 'Batyr' })}</b><p data-msg>${L({ ru: 'Степной богатырь идёт к бунчуку. Собирайте алтын, прыгайте на волков и ворон или бейте их копьём. Стрелки — бег, ↑ или пробел — прыжок, X — удар.', kk: 'Дала батыры тұғырға қарай жол тартты. Алтын жинап, қасқыр мен қарғаға секіріңіз не найзамен ұрыңыз. Көрсеткілер — жүгіру, ↑ не бос орын — секіру, X — соққы.', en: 'A steppe hero heads for the banner. Collect gold, jump on wolves and crows or strike with the spear. Arrows run, ↑ or space jumps, X strikes.' })}</p><button type="button" class="tm-btn" data-go>${L({ ru: 'В путь!', kk: 'Жолға!', en: 'Let’s go!' })}</button></div></div>
      <div style="display:flex;justify-content:space-between;gap:10px;margin-top:12px;user-select:none;-webkit-user-select:none">
        <div style="display:flex;gap:10px"><button type="button" class="tm-btn alt" data-k="L" style="width:72px;height:64px;font-size:24px;margin:0">◀</button><button type="button" class="tm-btn alt" data-k="R" style="width:72px;height:64px;font-size:24px;margin:0">▶</button></div>
        <div style="display:flex;gap:10px"><button type="button" class="tm-btn alt" data-k="A" style="width:72px;height:64px;font-size:24px;margin:0">⚔️</button><button type="button" class="tm-btn" data-k="J" style="width:72px;height:64px;font-size:24px;margin:0">⤒</button></div></div>`);
    const cv = g(box, 'canvas'), x = cv.getContext('2d'), K = { L: 0, R: 0, J: 0, A: 0 };
    let lv, map, W, H, P, mobs, coins, parts, camX, score, lives, li, run = false, raf, t0, jumpHeld = false, finished = false, tick = 0;
    const tile = (i, j) => (j < 0) ? ' ' : (j >= H || i < 0 || i >= W) ? (j >= H ? ' ' : '#') : map[j][i];
    const solidT = ch => ch === '#' || ch === '=' || ch === '?' || ch === 'x';
    function load(n) {
      lv = LEVELS[n]; map = lv.map.map(r => [...r]); H = map.length; W = Math.max(...map.map(r => r.length)); map.forEach(r => { while (r.length < W) r.push(' '); });
      mobs = []; coins = 0; parts = [];
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const ch = map[j][i];
        if (ch === 'w') { mobs.push({ k: 'w', x: i * TS, y: j * TS + 6, w: 30, h: 26, vx: -1, vy: 0, hp: 1 }); map[j][i] = ' '; }
        if (ch === 'b') { mobs.push({ k: 'b', x: i * TS, y: j * TS, w: 28, h: 20, vx: -1.3, y0: j * TS, ph: Math.random() * 6, hp: 1 }); map[j][i] = ' '; }
      }
      P = { x: 64, y: 6 * TS, w: 22, h: 30, vx: 0, vy: 0, on: false, f: 1, atk: 0, inv: 0, cool: 0 };
      camX = 0; finished = false;
    }
    function collide(o, dx, dy) {
      o.x += dx; let hit = false;
      const box1 = () => [Math.floor(o.x / TS), Math.floor((o.x + o.w - 1) / TS), Math.floor(o.y / TS), Math.floor((o.y + o.h - 1) / TS)];
      let [i0, i1, j0, j1] = box1();
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (solidT(tile(i, j))) { if (dx > 0) o.x = i * TS - o.w; else if (dx < 0) o.x = (i + 1) * TS; o.vx = 0; hit = true; [i0, i1] = box1(); }
      o.y += dy; o.on = false; [i0, i1, j0, j1] = box1();
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const ch = tile(i, j); if (!solidT(ch)) continue;
        if (dy > 0) { o.y = j * TS - o.h; o.vy = 0; o.on = true; }
        else if (dy < 0) { o.y = (j + 1) * TS; o.vy = 0; if (o === P && ch === '?') { map[j][i] = 'x'; coin(i * TS + 16, j * TS - 8, true); } }
        [i0, i1, j0, j1] = box1();
      }
      return hit;
    }
    function coin(px, py, pop) { coins++; score += 10; parts.push({ x: px, y: py, vy: pop ? -5 : -2, t: 30, k: 'c' }); }
    function hurt() { if (P.inv > 0) return; lives--; P.inv = 90; P.vy = -7; if (lives <= 0) end(false); }
    function step() {
      tick++;
      // батыр
      const acc = P.on ? .55 : .35, max = 3.4;
      if (K.L) { P.vx = Math.max(-max, P.vx - acc); P.f = -1; } else if (K.R) { P.vx = Math.min(max, P.vx + acc); P.f = 1; } else P.vx *= P.on ? .78 : .95;
      if (Math.abs(P.vx) < .05) P.vx = 0;
      if (K.J && !jumpHeld && P.on) { P.vy = -10.6; jumpHeld = true; }
      if (!K.J) { jumpHeld = false; if (P.vy < -4) P.vy *= .82; }
      if (K.A && P.cool <= 0) { P.atk = 14; P.cool = 26; }
      if (P.atk > 0) P.atk--; if (P.cool > 0) P.cool--; if (P.inv > 0) P.inv--;
      P.vy = Math.min(12, P.vy + .55);
      collide(P, P.vx, 0); collide(P, 0, P.vy);
      if (P.x < 0) P.x = 0;
      if (P.y > H * TS + 40) { hurt(); if (run) { P.x = Math.max(32, P.x - 160); P.y = 2 * TS; P.vy = 0; P.inv = 90; } }
      // предметы под батыром
      const ci = [Math.floor((P.x + 4) / TS), Math.floor((P.x + P.w - 4) / TS)], cj = [Math.floor((P.y + 4) / TS), Math.floor((P.y + P.h - 2) / TS)];
      for (let j = cj[0]; j <= cj[1]; j++) for (let i = ci[0]; i <= ci[1]; i++) {
        const ch = tile(i, j);
        if (ch === 'c') { map[j][i] = ' '; coin(i * TS + 16, j * TS + 8); }
        if (ch === 'h') { map[j][i] = ' '; lives = Math.min(5, lives + 1); parts.push({ x: i * TS + 16, y: j * TS, vy: -2, t: 30, k: 'h' }); }
        if (ch === '^' && P.y + P.h > j * TS + 14) hurt();
        if (ch === 'F' && !finished) { finished = true; score += 500 + Math.max(0, 300 - Math.floor((Date.now() - t0) / 1000)) * 2; return next(); }
      }
      // враги
      for (const m of mobs) {
        if (m.dead) { m.dt--; continue; }
        if (Math.abs(m.x - P.x) > VW * 1.2) continue;
        if (m.k === 'w') { m.vy = Math.min(12, (m.vy || 0) + .55); const hit = collide(m, m.vx, 0); collide(m, 0, m.vy); const ahead = tile(Math.floor((m.x + (m.vx > 0 ? m.w + 2 : -2)) / TS), Math.floor((m.y + m.h + 4) / TS)); if (hit || (m.on && !solidT(ahead))) m.vx *= -1; }
        else { m.ph += .06; m.x += m.vx; m.y = m.y0 + Math.sin(m.ph) * 26; if (tick % 240 === 0) m.vx *= -1; }
        // удар копьём
        const sx = P.f > 0 ? P.x + P.w : P.x - 34;
        if (P.atk > 4 && m.x < sx + 34 && m.x + m.w > sx && m.y < P.y + P.h && m.y + m.h > P.y) { kill(m); continue; }
        if (P.x < m.x + m.w && P.x + P.w > m.x && P.y < m.y + m.h && P.y + P.h > m.y) {
          if (P.vy > 1 && P.y + P.h - m.y < 16) { kill(m); P.vy = K.J ? -10 : -6.5; } else hurt();
        }
      }
      mobs = mobs.filter(m => !m.dead || m.dt > 0);
      parts.forEach(p => { p.y += p.vy; p.vy += .15; p.t--; }); parts = parts.filter(p => p.t > 0);
      camX += ((P.x - VW * .38) - camX) * .12; camX = Math.max(0, Math.min(W * TS - VW, camX));
    }
    function kill(m) { m.dead = true; m.dt = 20; score += m.k === 'w' ? 50 : 80; parts.push({ x: m.x + m.w / 2, y: m.y, vy: -3, t: 26, k: m.k === 'w' ? '+50' : '+80' }); }
    // ---------- рисование ----------
    function bg() {
      const gr = x.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, lv.sky[0]); gr.addColorStop(1, lv.sky[1]); x.fillStyle = gr; x.fillRect(0, 0, VW, VH);
      if (lv.night) { x.fillStyle = '#fff'; for (let k = 0; k < 60; k++) { const sx = (k * 97 - camX * .05) % VW, sy = (k * 53) % 180; x.globalAlpha = .4 + (k % 5) / 8; x.fillRect((sx + VW) % VW, sy, 2, 2); } x.globalAlpha = 1; x.fillStyle = '#fef3c7'; x.beginPath(); x.arc(520 - camX * .02, 70, 26, 0, 7); x.fill(); }
      else { x.fillStyle = '#fde047'; x.beginPath(); x.arc(540 - camX * .02, 70, 30, 0, 7); x.fill(); x.strokeStyle = 'rgba(253,224,71,.6)'; x.lineWidth = 3; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + tick / 200; x.beginPath(); x.moveTo(540 - camX * .02 + Math.cos(a) * 40, 70 + Math.sin(a) * 40); x.lineTo(540 - camX * .02 + Math.cos(a) * 52, 70 + Math.sin(a) * 52); x.stroke(); } }
      // дальние горы со снежными шапками
      x.fillStyle = lv.far; x.beginPath(); x.moveTo(0, VH); for (let k = -1; k < 12; k++) { const bx = k * 120 - (camX * .15) % 120; x.lineTo(bx, 210); x.lineTo(bx + 60, 120 + (k * 37 % 50)); x.lineTo(bx + 120, 210); } x.lineTo(VW, VH); x.fill();
      x.fillStyle = 'rgba(255,255,255,.75)'; for (let k = -1; k < 12; k++) { const bx = k * 120 - (camX * .15) % 120, py = 120 + (k * 37 % 50); x.beginPath(); x.moveTo(bx + 60, py); x.lineTo(bx + 46, py + 24); x.lineTo(bx + 74, py + 24); x.fill(); }
      // холмы
      x.fillStyle = lv.hill; x.globalAlpha = .55; x.beginPath(); x.moveTo(0, VH); for (let px = 0; px <= VW; px += 16) x.lineTo(px, 250 + Math.sin((px + camX * .35) / 90) * 18); x.lineTo(VW, VH); x.fill(); x.globalAlpha = 1;
    }
    function yurtAt(X, Y) { x.fillStyle = '#f5f0e1'; x.beginPath(); x.moveTo(X, Y + 32); x.lineTo(X, Y + 14); x.quadraticCurveTo(X + 30, Y - 14, X + 60, Y + 14); x.lineTo(X + 60, Y + 32); x.fill(); x.fillStyle = '#c2410c'; x.fillRect(X, Y + 14, 60, 4); x.fillRect(X + 24, Y + 18, 12, 14); }
    function draw() {
      bg(); x.save(); x.translate(-Math.round(camX), 0);
      const i0 = Math.max(0, Math.floor(camX / TS) - 1), i1 = Math.min(W, i0 + VW / TS + 3);
      for (let j = 0; j < H; j++) for (let i = i0; i < i1; i++) {
        const ch = map[j][i], X = i * TS, Y = j * TS;
        if (ch === 'y') yurtAt(X - 14, Y);
        if (ch === '#') { const top = tile(i, j - 1) !== '#'; x.fillStyle = lv.night ? '#3f2a1d' : '#8b5a2b'; x.fillRect(X, Y, TS, TS); x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(X + (i * 7 % 20), Y + 12, 6, 4); if (top) { x.fillStyle = lv.night ? '#166534' : '#4d7c0f'; x.fillRect(X, Y, TS, 8); x.fillStyle = lv.night ? '#15803d' : '#65a30d'; for (let k = 0; k < 4; k++) x.fillRect(X + k * 8 + 2, Y - 3, 3, 4); } }
        if (ch === '=') { x.fillStyle = '#78716c'; x.fillRect(X, Y, TS, 18); x.fillStyle = '#a8a29e'; x.fillRect(X, Y, TS, 4); x.fillStyle = '#57534e'; x.fillRect(X + 15, Y + 4, 2, 14); }
        if (ch === '?' || ch === 'x') { x.fillStyle = ch === '?' ? '#b45309' : '#78716c'; x.fillRect(X + 1, Y + 1, TS - 2, TS - 2); x.strokeStyle = ch === '?' ? '#f2b705' : '#57534e'; x.lineWidth = 3; x.strokeRect(X + 3, Y + 3, TS - 6, TS - 6); if (ch === '?') { x.fillStyle = '#f2b705'; x.beginPath(); x.arc(X + 16, Y + 16, 6 + Math.sin(tick / 10), 0, 7); x.fill(); } }
        if (ch === 'c') { const s = Math.abs(Math.sin(tick / 15 + i)); x.fillStyle = '#f2b705'; x.beginPath(); x.ellipse(X + 16, Y + 16, 9 * s + 1, 9, 0, 0, 7); x.fill(); x.fillStyle = '#a16207'; x.fillRect(X + 15, Y + 11, 2 * s + .5, 10); }
        if (ch === 'h') { x.fillStyle = '#ef4444'; x.font = '22px system-ui'; x.fillText('❤', X + 5, Y + 24 + Math.sin(tick / 12) * 3); }
        if (ch === '^') { x.fillStyle = '#57534e'; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(X + k * 8, Y + TS); x.lineTo(X + k * 8 + 4, Y + 14); x.lineTo(X + k * 8 + 8, Y + TS); x.fill(); } }
        if (ch === 'F' && tile(i, j - 1) !== 'F') { x.fillStyle = '#78350f'; x.fillRect(X + 14, Y - 40, 4, TS * 3 + 40); const wv = Math.sin(tick / 8) * 4; x.fillStyle = '#00afca'; x.beginPath(); x.moveTo(X + 18, Y - 38); x.quadraticCurveTo(X + 40, Y - 30 + wv, X + 62, Y - 34); x.lineTo(X + 62, Y - 8); x.quadraticCurveTo(X + 40, Y - 4 + wv, X + 18, Y - 12); x.fill(); x.fillStyle = '#f2b705'; x.beginPath(); x.arc(X + 38, Y - 22, 6, 0, 7); x.fill(); x.fillStyle = '#e5e7eb'; x.beginPath(); x.arc(X + 16, Y - 46, 6, 0, 7); x.fill(); }
      }
      mobs.forEach(m => {
        x.save(); x.translate(m.x + m.w / 2, m.y + m.h / 2); if (m.vx > 0) x.scale(-1, 1); if (m.dead) { x.globalAlpha = m.dt / 20; x.scale(1, .4); }
        if (m.k === 'w') { const lg = Math.sin(tick / 4) * 3; x.fillStyle = '#6b7280'; x.fillRect(-14, -6, 26, 14); x.beginPath(); x.moveTo(-14, -6); x.lineTo(-22, -2); x.lineTo(-14, 4); x.fill(); x.fillRect(-20, -12, 10, 10); x.beginPath(); x.moveTo(-18, -12); x.lineTo(-15, -18); x.lineTo(-12, -12); x.fill(); x.fillStyle = '#4b5563'; x.fillRect(-12, 8, 4, 6 + lg); x.fillRect(6, 8, 4, 6 - lg); x.beginPath(); x.moveTo(12, -4); x.lineTo(20, -10); x.lineTo(16, 0); x.fill(); x.fillStyle = '#fde047'; x.fillRect(-18, -9, 3, 2); }
        else { const wg = Math.sin(tick / 3) * 6; x.fillStyle = '#111827'; x.beginPath(); x.ellipse(0, 0, 12, 7, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(-4, -2); x.lineTo(4, -2); x.lineTo(0, -12 - wg); x.fill(); x.beginPath(); x.arc(-11, -3, 5, 0, 7); x.fill(); x.fillStyle = '#f59e0b'; x.beginPath(); x.moveTo(-15, -3); x.lineTo(-21, -1); x.lineTo(-15, 0); x.fill(); x.fillStyle = '#fff'; x.fillRect(-13, -5, 2, 2); }
        x.restore();
      });
      hero(); parts.forEach(p => { x.globalAlpha = Math.min(1, p.t / 15); if (p.k === 'c') { x.fillStyle = '#f2b705'; x.beginPath(); x.arc(p.x, p.y, 7, 0, 7); x.fill(); } else if (p.k === 'h') { x.fillStyle = '#ef4444'; x.font = '18px system-ui'; x.fillText('❤', p.x - 8, p.y); } else { x.fillStyle = '#fff'; x.font = '800 14px system-ui'; x.fillText(p.k, p.x - 12, p.y); } x.globalAlpha = 1; });
      x.restore(); hud();
    }
    function hero() {
      if (P.inv > 0 && tick % 8 < 4) return;
      const cx = P.x + P.w / 2, by = P.y + P.h, run2 = P.on && Math.abs(P.vx) > .3, lg = run2 ? Math.sin(tick / 3) * 5 : 0;
      x.save(); x.translate(cx, by); x.scale(P.f, 1);
      // плащ
      x.fillStyle = '#b91c1c'; x.beginPath(); x.moveTo(-4, -24); x.quadraticCurveTo(-16 - Math.abs(P.vx) * 2, -14, -12 - Math.abs(P.vx) * 3, -4 + Math.sin(tick / 5) * 2); x.lineTo(-2, -8); x.fill();
      // ноги, сапоги
      x.fillStyle = '#1f2937'; x.fillRect(-6, -10, 5, 8 + lg * .4); x.fillRect(2, -10, 5, 8 - lg * .4); x.fillStyle = '#78350f'; x.fillRect(-7 + lg * .3, -3, 7, 3); x.fillRect(1 - lg * .3, -3, 7, 3);
      // тело — чапан с поясом
      x.fillStyle = '#1d4ed8'; x.fillRect(-7, -24, 14, 15); x.fillStyle = '#f2b705'; x.fillRect(-7, -13, 14, 3); x.fillRect(-1, -24, 2, 11);
      // голова и дулыға (шлем) с навершием
      x.fillStyle = '#f2c79b'; x.fillRect(-5, -32, 10, 8); x.fillStyle = '#111'; x.fillRect(2, -30, 2, 2);
      x.fillStyle = '#9ca3af'; x.beginPath(); x.moveTo(-7, -31); x.quadraticCurveTo(0, -42, 7, -31); x.fill(); x.fillStyle = '#6b7280'; x.fillRect(-7, -32, 14, 2); x.fillStyle = '#f2b705'; x.fillRect(-1, -44, 2, 6); x.fillStyle = '#ef4444'; x.beginPath(); x.arc(0, -45, 2, 0, 7); x.fill();
      // копьё
      const thrust = P.atk > 0 ? Math.sin((14 - P.atk) / 14 * Math.PI) * 16 : 0;
      x.strokeStyle = '#78350f'; x.lineWidth = 3; x.beginPath(); x.moveTo(-2, -18); x.lineTo(22 + thrust, -24); x.stroke();
      x.fillStyle = '#e5e7eb'; x.beginPath(); x.moveTo(22 + thrust, -28); x.lineTo(32 + thrust, -25); x.lineTo(22 + thrust, -20); x.fill();
      x.fillStyle = '#ef4444'; x.fillRect(18 + thrust, -27, 3, 5);
      x.restore();
    }
    function hud() {
      x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(8, 8, 300, 30); x.fillStyle = '#fff'; x.font = '700 15px system-ui';
      x.fillText(`❤ ${lives}   🪙 ${coins}   ${L({ ru: 'Очки', kk: 'Ұпай', en: 'Score' })} ${score}`, 16, 28);
      x.textAlign = 'right'; x.fillText(`${li + 1}/3 · ${L(lv.name)}`, VW - 14, 28); x.textAlign = 'left';
    }
    function next() {
      run = false;
      if (li + 1 < LEVELS.length) { const ov = g(box, '[data-ov]'); ov.hidden = false; g(ov, '[data-t]').textContent = L({ ru: 'Уровень пройден!', kk: 'Деңгей өтілді!', en: 'Level complete!' }); g(ov, '[data-msg]').textContent = L({ ru: 'Очки', kk: 'Ұпай', en: 'Score' }) + ': ' + score + ' · ' + L({ ru: 'Дальше', kk: 'Келесі', en: 'Next' }) + ': ' + L(LEVELS[li + 1].name); g(ov, '[data-go]').textContent = L({ ru: 'Дальше →', kk: 'Ары қарай →', en: 'Next →' }); g(ov, '[data-go]').onclick = () => { li++; load(li); t0 = Date.now(); run = true; ov.hidden = true; }; }
      else end(true);
    }
    function end(won) {
      run = false; T.GM.lb.offer(box, 'batyr', score); const b = best('batyr'); if (score > b) best('batyr', score);
      const ov = g(box, '[data-ov]'); ov.hidden = false;
      g(ov, '[data-t]').textContent = won ? L({ ru: 'Батыр дошёл до конца!', kk: 'Батыр мақсатқа жетті!', en: 'The batyr made it!' }) : L({ ru: 'Попробуйте ещё раз', kk: 'Тағы байқап көріңіз', en: 'Try again' });
      g(ov, '[data-msg]').textContent = L({ ru: 'Очки', kk: 'Ұпай', en: 'Score' }) + ': ' + score + (score > b ? ' — ' + L({ ru: 'новый рекорд!', kk: 'жаңа рекорд!', en: 'new best!' }) : ' · ' + L({ ru: 'Рекорд', kk: 'Рекорд', en: 'Best' }) + ': ' + Math.max(b, score));
      g(ov, '[data-go]').textContent = L({ ru: 'Сначала', kk: 'Басынан', en: 'Restart' }); g(ov, '[data-go]').onclick = start;
    }
    function start() { li = 0; score = 0; lives = 3; load(0); t0 = Date.now(); run = true; g(box, '[data-ov]').hidden = true; }
    let last = 0, accT = 0;
    function loop(t) { if (!document.body.contains(cv)) return; accT += last ? Math.min(100, t - last) : 16.7; last = t; while (accT >= 16.7) { if (run) step(); accT -= 16.7; } draw(); raf = requestAnimationFrame(loop); }
    g(box, '[data-go]').onclick = start;
    T.qa('[data-k]', box).forEach(b => { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); K[k] = 1; b.setPointerCapture(e.pointerId); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, () => { K[k] = 0; })); b.addEventListener('contextmenu', e => e.preventDefault()); });
    const MAP = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'J', KeyW: 'J', Space: 'J', KeyX: 'A', KeyJ: 'A', KeyK: 'A' };
    const kd = e => { if (!document.body.contains(cv)) return document.removeEventListener('keydown', kd); const k = MAP[e.code]; if (k) { e.preventDefault(); K[k] = 1; } };
    document.addEventListener('keydown', kd); document.addEventListener('keyup', e => { const k = MAP[e.code]; if (k) K[k] = 0; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) Object.keys(K).forEach(k => { K[k] = 0; }); });
    li = 0; score = 0; lives = 3; load(0); raf = requestAnimationFrame(loop); T.GM.lb.show(box, 'batyr');
  };
})(window.TM);
