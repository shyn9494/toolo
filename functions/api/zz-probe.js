// Временная проверка: доступ к OLX с сервера Cloudflare и распознавание фото. Будет удалена.
export async function onRequest({ env, request }) {
  const u = new URL(request.url);
  if (u.searchParams.get('k') !== 'p7q') return new Response('no', { status: 404 });
  const out = {};
  const H = { 'accept': 'application/json', 'accept-language': 'ru', 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' };
  try {
    const r = await fetch('https://www.olx.kz/api/v1/offers/?offset=0&limit=10&category_id=80&city_id=87&sort_by=created_at:desc', { headers: H });
    out.olx_status = r.status;
    const t = await r.text();
    out.olx_len = t.length;
    try {
      const j = JSON.parse(t);
      out.items = (j.data || []).map(x => ({ id: x.id, title: x.title, price: (x.params.find(p => p.key === 'price') || {}).value?.value, photo: x.photos?.[0]?.link, desc: (x.description || '').slice(0, 80) }));
    } catch (e) { out.olx_head = t.slice(0, 300); }
  } catch (e) { out.olx_err = String(e); }
  for (const [name, url] of [['kolesa', 'https://kolesa.kz/cars/astana/'], ['krisha', 'https://krisha.kz/prodazha/kvartiry/astana/']]) {
    try { const r = await fetch(url, { headers: { ...H, accept: 'text/html' } }); const t = await r.text(); out[name] = { status: r.status, len: t.length, title: (t.match(/<title>([^<]*)/) || [])[1] }; } catch (e) { out[name] = String(e); }
  }
  const want = u.searchParams.get('id'); const pick = (out.items || []).find(x => want ? String(x.id) === want : x.photo) || (want ? { id: want, title: 'by id', photo: u.searchParams.get('ph') } : null);
  if (pick && env.AI && u.searchParams.get('ai')) {
    try {
      const img = await fetch((u.searchParams.get('ph') || pick.photo).replace('{width}', '800').replace('{height}', '800'));
      const buf = new Uint8Array(await img.arrayBuffer());
      const model = u.searchParams.get('m') || '@cf/meta/llama-3.2-11b-vision-instruct';
      if (model.includes('llama-3.2')) { try { await env.AI.run(model, { prompt: 'agree' }); } catch (e) {} }
      const r = await env.AI.run(model, {
        messages: [{ role: 'user', content: [
          { type: 'text', text: (u.searchParams.get('q') || '') + 'Это фото из объявления о продаже ноутбука. Определи бренд, модель, процессор, ОЗУ, накопитель, видимые дефекты. Ответь строго JSON: {"brand":"","model":"","cpu":"","ram_gb":0,"storage":"","defects":[]}. Если не видно — null.' },
          { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + btoa(String.fromCharCode(...buf.slice(0, 0))) + b64(buf) } }
        ] }], max_tokens: 300 });
      out.ai = { title: pick.title, img_bytes: buf.length, answer: r.response || r };
    } catch (e) { out.ai_err = String(e); }
  }
  return new Response(JSON.stringify(out, null, 1), { headers: { 'content-type': 'application/json; charset=utf-8' } });
}
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
