// Статистика переехала в админку: старый адрес ведёт туда.
export async function onRequest() {
  return new Response(null, { status: 301, headers: { location: '/admin/#stats', 'cache-control': 'no-store' } });
}
