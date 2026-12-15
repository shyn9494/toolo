import { checkAuth } from '../../lib/auth.js';
export async function onRequest({ request, env, next }) {
  const deny = checkAuth(request, env);
  if (deny) return deny;
  const r = await next();
  const out = new Response(r.body, r);
  out.headers.set('cache-control', 'no-store');
  out.headers.set('x-robots-tag', 'noindex');
  return out;
}
