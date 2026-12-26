/* toolo — пасьянсы: косынка (Клондайк) и паук. Карты рисуются своим кодом, перетаскивание и нажатия. */
(function (T) {
  'use strict';
  const g = (b, s) => b.querySelector(s);
  const SU = ['♠', '♥', '♦', '♣'], RK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const red = s => s === 1 || s === 2;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const CSS = `.cd-tb{position:relative;touch-action:none;user-select:none;-webkit-user-select:none;background:radial-gradient(circle at 50% 0,#1f7a4d,#0f4d30);border-radius:16px;overflow:hidden}
  .cd{position:absolute;border-radius:7px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.35);font-weight:800;line-height:1;cursor:pointer;transition:left .12s,top .12s}
  .cd.dn{background:repeating-linear-gradient(45deg,#00648a 0 6px,#0a7aa3 6px 12px);border:2px solid #fff;box-sizing:border-box}
  .cd .r{position:absolute;left:5%;top:5%}.cd .s{position:absolute;right:6%;top:5%}.cd .b{position:absolute;left:0;right:0;bottom:8%;text-align:center}
  .cd.rd{color:#d01f2e}.cd.bk{color:#111827}.cd.drag{transition:none;z-index:999!important;box-shadow:0 10px 24px rgba(0,0,0,.4)}.cd.hint{outline:3px solid #f2b705}
  .cd-slot{position:absolute;border-radius:7px;border:2px dashed rgba(255,255,255,.35);box-sizing:border-box;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,.5);font-weight:800}`;

  function engine(box, rules, L) {
    const tb = g(box, '.cd-tb'); let st, hist = [], drag = null, W = 0, cw = 0, ch = 0;
    const save = () => { hist.push(JSON.stringify(st)); if (hist.length > 200) hist.shift(); };
    function layout() { W = tb.clientWidth; const cols = rules.cols; cw = Math.min(86, (W - 8 * (cols + 1)) / cols); ch = cw * 1.42; }
    function pos(pid, i, pile) {
      const p = rules.place(pid, cw, ch, W);
      if (p.fan) { let y = p.y; for (let k = 0; k < i; k++) y += pile[k].up ? p.fan * ch : p.fan * ch * .5; return { x: p.x, y }; }
      if (p.dx) return { x: p.x + Math.max(0, i - (pile.length - 3)) * p.dx * cw, y: p.y };
      return { x: p.x, y: p.y };
    }
    function render() {
      layout(); let maxY = ch * 1.5; tb.innerHTML = '';
      for (const pid of rules.order) {
        const pile = st[pid], p = rules.place(pid, cw, ch, W);
        if (p.slot !== false) { const s = document.createElement('div'); s.className = 'cd-slot'; Object.assign(s.style, { left: p.x + 'px', top: p.y + 'px', width: cw + 'px', height: ch + 'px', fontSize: cw * .35 + 'px' }); s.textContent = p.label || ''; s.dataset.p = pid; tb.appendChild(s); }
        // компактный веер, если колонка слишком длинная
        if (p.fan) { const room = Math.max(320, window.innerHeight * .8) - p.y - ch; let need = 0; pile.forEach((c, k) => { if (k < pile.length - 1) need += c.up ? p.fan * ch : p.fan * ch * .5; }); if (need > room && need > 0) p.fanK = room / need; }
        pile.forEach((c, i) => {
          const e = document.createElement('div'); let q = pos(pid, i, pile);
          if (p.fanK) q.y = p.y + (q.y - p.y) * p.fanK;
          e.className = 'cd ' + (c.up ? (red(c.s) ? 'rd' : 'bk') : 'dn');
          const small = cw < 46; Object.assign(e.style, { left: q.x + 'px', top: q.y + 'px', width: cw + 'px', height: ch + 'px', zIndex: i + 1, fontSize: (small ? Math.max(10, cw * .4) : cw * .27) + 'px' });
          if (c.up) e.innerHTML = small ? `<span class="r" style="left:3px;top:2px;line-height:1.05">${RK[c.r]}<br>${SU[c.s]}</span>` : `<span class="r">${RK[c.r]}</span><span class="s">${SU[c.s]}</span><span class="b" style="font-size:${cw * .5}px">${SU[c.s]}</span>`;
          e.dataset.p = pid; e.dataset.i = i; tb.appendChild(e); maxY = Math.max(maxY, q.y + ch + 12);
        });
      }
      tb.style.height = Math.max(maxY, ch * 4.5) + 'px';
      rules.status && rules.status(st);
      if (rules.won(st)) rules.onWin(st);
    }
    function target(x, y, cards, from) {
      let best = null, bd = 1e9;
      for (const pid of rules.order) {
        if (pid === from || !rules.canDrop(st, cards, pid)) continue;
        const pile = st[pid], p = rules.place(pid, cw, ch, W); let q = pile.length ? pos(pid, pile.length - 1, pile) : { x: p.x, y: p.y };
        const el = tb.querySelector(`.cd[data-p="${pid}"][data-i="${pile.length - 1}"]`); if (el) q = { x: parseFloat(el.style.left), y: parseFloat(el.style.top) };
        const d = Math.hypot(q.x + cw / 2 - x, q.y + ch / 2 - y); if (d < bd && d < cw * 1.6) { bd = d; best = pid; }
      }
      return best;
    }
    function move(from, idx, to) { save(); const cards = st[from].splice(idx); st[to].push(...cards); rules.after && rules.after(st, from, to); st.moves++; render(); }
    tb.addEventListener('pointerdown', e => {
      const el = e.target.closest('.cd, .cd-slot'); if (!el) return;
      const pid = el.dataset.p, i = el.classList.contains('cd') ? +el.dataset.i : -1;
      if (pid === 'stock') { save(); if (!rules.stock(st)) hist.pop(); else st.moves++; return render(); }
      if (i < 0 || !st[pid][i].up || !rules.canPick(st, pid, i)) return;
      const r = tb.getBoundingClientRect(), els = [...tb.querySelectorAll(`.cd[data-p="${pid}"]`)].filter(x => +x.dataset.i >= i);
      drag = { pid, i, els, sx: e.clientX, sy: e.clientY, moved: false, ox: els.map(x => [parseFloat(x.style.left), parseFloat(x.style.top)]), r };
      tb.setPointerCapture(e.pointerId);
    });
    tb.addEventListener('pointermove', e => {
      if (!drag) return; const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return; drag.moved = true;
      drag.els.forEach((x, k) => { x.classList.add('drag'); x.style.left = drag.ox[k][0] + dx + 'px'; x.style.top = drag.ox[k][1] + dy + 'px'; x.style.zIndex = 900 + k; });
    });
    const up = e => {
      if (!drag) return; const d = drag; drag = null; const cards = st[d.pid].slice(d.i);
      if (!d.moved) { const to = rules.auto(st, cards, d.pid); if (to) return move(d.pid, d.i, to); d.els.forEach(x => { x.classList.add('hint'); setTimeout(() => x.classList.remove('hint'), 300); }); return; }
      const x0 = parseFloat(d.els[0].style.left) + cw / 2, y0 = parseFloat(d.els[0].style.top) + ch / 2, to = target(x0, y0, cards, d.pid);
      if (to) move(d.pid, d.i, to); else render();
    };
    tb.addEventListener('pointerup', up); tb.addEventListener('pointercancel', () => { drag = null; render(); });
    window.addEventListener('resize', () => { if (document.body.contains(tb)) render(); });
    return {
      newGame(s) { st = s; st.moves = 0; st.time0 = Date.now(); hist = []; render(); },
      undo() { if (!hist.length) return; st = JSON.parse(hist.pop()); render(); },
      get state() { return st; }, render, move,
      autoAll(stepFn) { const tick = () => { const m = stepFn(st); if (!m) return; save(); st[m[0]].splice(st[m[0]].length - 1); st[m[1]].push(m[2]); rules.after && rules.after(st, m[0], m[1]); render(); setTimeout(tick, 70); }; tick(); }
    };
  }

  function frame(c, GM, title, extra) {
    const { L, shell } = GM;
    if (!document.getElementById('cd-css')) { const s = document.createElement('style'); s.id = 'cd-css'; s.textContent = CSS; document.head.appendChild(s); }
    return shell(c, title, `<div class="gm-top"><div class="gm-sc"><div><small>${L({ ru: 'Ходы', kk: 'Жүрістер', en: 'Moves' })}</small><b data-mv>0</b></div><div><small>${L({ ru: 'Время', kk: 'Уақыт', en: 'Time' })}</small><b data-tm>0:00</b></div></div>
      <div class="tm-btns" style="margin:0"><button type="button" class="tm-btn alt sm" data-u>↶ ${L({ ru: 'Отменить', kk: 'Болдырмау', en: 'Undo' })}</button><button type="button" class="tm-btn sm" data-n>${L({ ru: 'Новая раздача', kk: 'Жаңа тарату', en: 'New deal' })}</button></div></div>
      ${extra || ''}<div class="cd-tb"></div><div data-res></div>`);
  }
  const clock = (box, eng) => { const t = setInterval(() => { if (!document.body.contains(box)) return clearInterval(t); const st = eng.state; if (!st || st.done) return; const s = Math.floor((Date.now() - st.time0) / 1000); g(box, '[data-tm]').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); g(box, '[data-mv]').textContent = st.moves; }, 500); };
  const win = (box, GM, key, st) => {
    const { L, best } = GM; if (st.done) return; st.done = true; const s = Math.floor((Date.now() - st.time0) / 1000), b = best(key);
    if (!b || s < b) best(key, s);
    GM.lb.offer(box, key, s);
    g(box, '[data-res]').innerHTML = `<div class="tm-msg ok" style="text-align:center;margin-top:10px">🎉 ${L({ ru: 'Пасьянс сошёлся!', kk: 'Пасьянс жиналды!', en: 'Solved!' })} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}, ${st.moves} ${L({ ru: 'ходов', kk: 'жүріс', en: 'moves' })}${!b || s < b ? ' — ' + L({ ru: 'рекорд!', kk: 'рекорд!', en: 'best time!' }) : ''}</div>`;
  };

  // ---------- Косынка ----------
  function klondike(c, GM) {
    const { L } = GM; let draw3 = false;
    const box = frame(c, GM, L({ ru: '🃏 Косынка', kk: '🃏 Косынка', en: '🃏 Klondike solitaire' }), `<div class="tm-chips" data-dr style="margin-bottom:8px"><button type="button" data-v="1" class="on">${L({ ru: 'По одной карте', kk: 'Бір картадан', en: 'Draw one' })}</button><button type="button" data-v="3">${L({ ru: 'По три карты', kk: 'Үш картадан', en: 'Draw three' })}</button><button type="button" data-auto hidden>⚡ ${L({ ru: 'Разложить', kk: 'Жинау', en: 'Auto-finish' })}</button></div>`);
    const order = ['stock', 'waste', 'f0', 'f1', 'f2', 'f3', 't0', 't1', 't2', 't3', 't4', 't5', 't6'];
    const fit = (a, b) => b.up && red(a.s) !== red(b.s) && a.r === b.r - 1;
    const rules = {
      cols: 7, order,
      place(pid, cw, ch, W) { const gap = (W - cw * 7) / 8, col = k => gap + k * (cw + gap);
        if (pid === 'stock') return { x: col(0), y: 10, label: '↻' }; if (pid === 'waste') return { x: col(1), y: 10, slot: false, dx: draw3 ? .22 : 0 };
        if (pid[0] === 'f') return { x: col(3 + +pid[1]), y: 10, label: 'A' }; return { x: col(+pid[1]), y: 10 + ch + 16, fan: .26 }; },
      canPick(st, pid, i) { if (pid === 'waste' || pid[0] === 'f') return i === st[pid].length - 1; return true; },
      canDrop(st, cards, pid) {
        const top = st[pid][st[pid].length - 1], a = cards[0];
        if (pid[0] === 'f') return cards.length === 1 && (top ? top.s === a.s && a.r === top.r + 1 : a.r === 1);
        if (pid[0] === 't') return top ? fit(a, top) : a.r === 13; return false;
      },
      auto(st, cards, from) { if (cards.length === 1) for (let k = 0; k < 4; k++) if (rules.canDrop(st, cards, 'f' + k)) return 'f' + k; for (let k = 0; k < 7; k++) { const t = 't' + k; if (t !== from && rules.canDrop(st, cards, t) && !(cards[0].r === 13 && st[from].length === cards.length && from[0] === 't')) return t; } return null; },
      after(st, from) { const p = st[from]; if (from[0] === 't' && p.length && !p[p.length - 1].up) p[p.length - 1].up = true; },
      stock(st) { if (st.stock.length) { const n = draw3 ? 3 : 1; for (let k = 0; k < n && st.stock.length; k++) { const c1 = st.stock.pop(); c1.up = true; st.waste.push(c1); } return true; } if (!st.waste.length) return false; st.stock = st.waste.reverse().map(c1 => ({ ...c1, up: false })); st.waste = []; return true; },
      won: st => ['f0', 'f1', 'f2', 'f3'].every(f => st[f].length === 13), onWin: st => win(box, GM, 'klondike' + (draw3 ? 3 : 1), st),
      status(st) { g(box, '[data-auto]').hidden = !(st.stock.length === 0 && st.waste.length === 0 && order.filter(p => p[0] === 't').every(p => st[p].every(c1 => c1.up)) && !rules.won(st)); }
    };
    const eng = engine(box, rules, L);
    function deal() {
      const d = shuffle([].concat(...[0, 1, 2, 3].map(s => Array.from({ length: 13 }, (_, i) => ({ s, r: i + 1, up: false })))));
      const st = { stock: [], waste: [], f0: [], f1: [], f2: [], f3: [] };
      for (let k = 0; k < 7; k++) { st['t' + k] = d.splice(0, k + 1); st['t' + k][k].up = true; } st.stock = d; g(box, '[data-res]').innerHTML = ''; eng.newGame(st); GM.lb.show(box, 'klondike' + (draw3 ? 3 : 1));
    }
    box.addEventListener('click', e => {
      if (e.target.closest('[data-n]')) deal(); if (e.target.closest('[data-u]')) eng.undo();
      const v = e.target.closest('[data-dr] [data-v]'); if (v) { draw3 = v.dataset.v === '3'; T.qa('[data-dr] [data-v]', box).forEach(x => x.classList.toggle('on', x === v)); deal(); }
      if (e.target.closest('[data-auto]')) eng.autoAll(st => { for (const p of ['waste', 't0', 't1', 't2', 't3', 't4', 't5', 't6']) { const pile = st[p]; if (!pile.length) continue; const cc = pile[pile.length - 1]; for (let k = 0; k < 4; k++) if (rules.canDrop(st, [cc], 'f' + k)) return [p, 'f' + k, cc]; } return null; });
    });
    clock(box, eng); deal();
  }

  // ---------- Паук ----------
  function spider(c, GM) {
    const { L } = GM; let suits = 1;
    const box = frame(c, GM, L({ ru: '🕷️ Паук', kk: '🕷️ Өрмекші', en: '🕷️ Spider solitaire' }), `<div class="tm-chips" data-su style="margin-bottom:8px"><button type="button" data-v="1" class="on">${L({ ru: '1 масть', kk: '1 масть', en: '1 suit' })}</button><button type="button" data-v="2">${L({ ru: '2 масти', kk: '2 масть', en: '2 suits' })}</button><button type="button" data-v="4">${L({ ru: '4 масти', kk: '4 масть', en: '4 suits' })}</button><span style="align-self:center;font-size:13px;font-weight:700;color:var(--muted);margin-left:6px">${L({ ru: 'Собрано', kk: 'Жиналды', en: 'Done' })}: <b data-dn>0</b>/8</span></div>`);
    const order = ['stock'].concat(Array.from({ length: 10 }, (_, k) => 't' + k));
    const run = (pile, i) => { for (let k = i; k < pile.length - 1; k++) if (!pile[k].up || pile[k].s !== pile[k + 1].s || pile[k].r !== pile[k + 1].r + 1) return false; return pile[i].up; };
    const rules = {
      cols: 10, order,
      place(pid, cw, ch, W) { const gap = (W - cw * 10) / 11; if (pid === 'stock') return { x: W - gap - cw, y: 10, label: '' }; return { x: gap + +pid.slice(1) * (cw + gap), y: 10 + ch + 14, fan: .24 }; },
      canPick: (st, pid, i) => pid !== 'stock' && run(st[pid], i),
      canDrop(st, cards, pid) { if (pid === 'stock') return false; const top = st[pid][st[pid].length - 1]; return !top || top.r === cards[0].r + 1; },
      auto(st, cards, from) { let any = null; for (let k = 0; k < 10; k++) { const t = 't' + k; if (t === from) continue; const top = st[t][st[t].length - 1]; if (top && top.r === cards[0].r + 1) { if (top.s === cards[0].s) return t; any = any || t; } } if (any) return any; for (let k = 0; k < 10; k++) if (!st['t' + k].length && st[from].length > cards.length) return 't' + k; return null; },
      after(st, from, to) {
        const p = st[to]; if (p.length >= 13) { const i = p.length - 13; if (p[i].r === 13 && run(p, i)) { p.splice(i); st.done8++; } }
        [from, to].forEach(q => { const pp = st[q]; if (q !== 'stock' && pp.length && !pp[pp.length - 1].up) pp[pp.length - 1].up = true; });
      },
      stock(st) {
        if (!st.stock.length) return false;
        if (order.slice(1).some(t => !st[t].length)) { g(box, '[data-res]').innerHTML = `<div class="tm-msg" style="margin-top:8px">${L({ ru: 'Перед новой раздачей заполните пустые колонки.', kk: 'Жаңа тарату алдында бос бағандарды толтырыңыз.', en: 'Fill empty columns before dealing.' })}</div>`; return false; }
        g(box, '[data-res]').innerHTML = '';
        for (let k = 0; k < 10; k++) { const c1 = st.stock.pop(); c1.up = true; st['t' + k].push(c1); rules.after(st, 'stock', 't' + k); } return true;
      },
      won: st => st.done8 >= 8, onWin: st => win(box, GM, 'spider' + suits, st),
      status(st) { g(box, '[data-dn]').textContent = st.done8; const s = g(box, '.cd-slot[data-p="stock"]'); if (s) s.textContent = st.stock.length ? '×' + st.stock.length / 10 : ''; }
    };
    const eng = engine(box, rules, L);
    function deal() {
      const S = suits === 1 ? [0] : suits === 2 ? [0, 1] : [0, 1, 2, 3], d = [];
      for (let k = 0; k < 104; k++) d.push({ s: S[k % S.length], r: (k % 13) + 1, up: false });
      shuffle(d); const st = { done8: 0 };
      for (let k = 0; k < 10; k++) { st['t' + k] = d.splice(0, k < 4 ? 6 : 5); st['t' + k][st['t' + k].length - 1].up = true; }
      st.stock = d; g(box, '[data-res]').innerHTML = ''; eng.newGame(st); GM.lb.show(box, 'spider' + suits);
    }
    box.addEventListener('click', e => {
      if (e.target.closest('[data-n]')) deal(); if (e.target.closest('[data-u]')) eng.undo();
      const v = e.target.closest('[data-su] [data-v]'); if (v) { suits = +v.dataset.v; T.qa('[data-su] [data-v]', box).forEach(x => x.classList.toggle('on', x === v)); deal(); }
    });
    clock(box, eng); deal();
  }

  T.cards = async function (c, sub, opts = {}) {
    if (!T.GM) await T.load('/assets/mod/games.js?v=17');
    c.innerHTML = ''; const pane = document.createElement('div'); c.appendChild(pane); T.css('/assets/mod/mod.css');
    (opts.only === 'spider' ? spider : klondike)(pane, T.GM);
  };
})(window.TM);
