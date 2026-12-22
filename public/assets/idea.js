/* toolo — блок «Предложить инструмент»: отправляет только текст предложения, адрес страницы и язык. */
(function () {
  'use strict';
  if (/^\/statistika/.test(location.pathname) || document.getElementById('tl-idea')) return;
  var lang = (document.documentElement.lang || 'ru').slice(0, 2);
  var L = ({
    ru: ['Не нашли нужный инструмент?', 'Напишите, что добавить на toolo. Имя и контакты не нужны.', 'Например: калькулятор пошлины на посылки', 'Отправить', 'Спасибо! Предложение получено.', 'Не удалось отправить. Попробуйте позже.', 'На сегодня предложений достаточно, спасибо!', 'Напишите хотя бы несколько слов.'],
    kk: ['Қажетті құралды таппадыңыз ба?', 'toolo-ға не қосу керегін жазыңыз. Аты-жөн мен байланыс қажет емес.', 'Мысалы: сәлемдеме бажының калькуляторы', 'Жіберу', 'Рақмет! Ұсыныс қабылданды.', 'Жіберу мүмкін болмады. Кейінірек көріңіз.', 'Бүгінге ұсыныстар жеткілікті, рақмет!', 'Кем дегенде бірнеше сөз жазыңыз.'],
    en: ['Missing a tool?', 'Tell us what to add to toolo. No name or contact details needed.', 'For example: a customs duty calculator for parcels', 'Send', 'Thank you! Your suggestion has been received.', 'Could not send. Please try again later.', 'That is enough suggestions for today, thank you!', 'Please write at least a few words.']
  })[lang] || null;
  if (!L) return;
  function mount() {
    var foot = document.querySelector('footer');
    if (!foot) return;
    var st = document.createElement('style');
    st.textContent = '#tl-idea{max-width:760px;margin:28px auto 8px;padding:18px 20px;border:1px solid var(--line,#e4e9f0);border-radius:16px;background:var(--panel,#fff);color:var(--ink,#0b1220)}#tl-idea b{display:block;font-size:17px;margin-bottom:4px}#tl-idea p{margin:0 0 10px;color:var(--muted,#64748b);font-size:14px}#tl-idea form{display:flex;gap:8px;flex-wrap:wrap}#tl-idea textarea{flex:1 1 260px;min-height:44px;max-height:160px;resize:vertical;padding:10px 12px;border:1px solid var(--line,#e4e9f0);border-radius:10px;font:inherit;font-size:15px;background:var(--bg,#f6f8fb);color:inherit}#tl-idea button{flex:0 0 auto;width:auto;margin:0;padding:10px 18px;border:0;border-radius:10px;background:var(--accent,#1d4ed8);color:#fff;font:inherit;font-weight:700;cursor:pointer}#tl-idea button[disabled]{opacity:.6}#tl-idea .hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}#tl-idea .r{margin-top:8px;font-size:14px}';
    document.head.appendChild(st);
    var box = document.createElement('section');
    box.id = 'tl-idea';
    box.innerHTML = '<b></b><p></p><form><textarea maxlength="500" rows="1"></textarea><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><button type="submit"></button></form><div class="r" role="status"></div>';
    box.querySelector('b').textContent = L[0];
    box.querySelector('p').textContent = L[1];
    var ta = box.querySelector('textarea'), bt = box.querySelector('button'), r = box.querySelector('.r');
    ta.placeholder = L[2]; ta.setAttribute('aria-label', L[0]); bt.textContent = L[3];
    box.querySelector('form').onsubmit = function (e) {
      e.preventDefault();
      var t = ta.value.trim();
      if (t.length < 3) { r.textContent = L[7]; return; }
      bt.disabled = true;
      fetch('/api/idea', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ t: t, p: location.pathname, l: lang, hp: box.querySelector('.hp').value }) })
        .then(function (x) { return x.json().catch(function () { return {}; }).then(function (j) { return [x.status, j]; }); })
        .then(function (a) {
          if (a[1].ok) { ta.value = ''; r.textContent = L[4]; }
          else { r.textContent = a[0] === 429 ? L[6] : L[5]; bt.disabled = false; }
        })
        .catch(function () { r.textContent = L[5]; bt.disabled = false; });
    };
    foot.parentNode.insertBefore(box, foot);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
