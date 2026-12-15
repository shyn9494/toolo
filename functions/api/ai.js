// toolo — запасной ИИ на Cloudflare Workers AI (бесплатный дневной лимит аккаунта). Нужна привязка AI в настройках проекта.
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8' } });
const TEXT_MODEL = '@cf/meta/llama-3.1-8b-instruct';
const IMAGE_MODEL = '@cf/black-forest-labs/flux-1-schnell';
export async function onRequestPost({ request, env }) {
  if (!env.AI || typeof env.AI.run !== 'function') return J({ error: 'not_connected' }, 503);
  let b = {};
  try { b = await request.json(); } catch (e) { return J({ error: 'bad_request' }, 400); }
  try {
    if (b.kind === 'image') {
      const prompt = String(b.prompt || '').slice(0, 1500);
      if (!prompt) return J({ error: 'empty' }, 400);
      const r = await env.AI.run(IMAGE_MODEL, { prompt, steps: 4 });
      const bin = Uint8Array.from(atob(r.image), c => c.charCodeAt(0));
      return new Response(bin, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'no-store' } });
    }
    const messages = (Array.isArray(b.messages) ? b.messages : []).slice(-14).map(m => ({ role: m.role === 'assistant' ? 'assistant' : m.role === 'system' ? 'system' : 'user', content: String(m.content || '').slice(0, 6000) }));
    if (!messages.length) return J({ error: 'empty' }, 400);
    const r = await env.AI.run(TEXT_MODEL, { messages, max_tokens: 1500 });
    return J({ text: (r && r.response || '').trim(), model: 'Llama 3.1 (Cloudflare)' });
  } catch (e) {
    return J({ error: 'ai_failed', message: String(e && e.message || e).slice(0, 200) }, 502);
  }
}
export async function onRequestGet({ env }) { return J({ connected: !!(env.AI && env.AI.run) }); }
