// Runs in the visitor's browser between the page and the website. It adds the two headers a multi-threaded game needs,
// which GitHub Pages cannot send, and keeps downloaded pieces so the next start is quick.
const CACHE = 'balkan-63b8175fb829';

addEventListener('install', () => skipWaiting());
addEventListener('activate', event => event.waitUntil((async () => {
	for (const name of await caches.keys()) {
		if (name.startsWith('balkan-') && name !== CACHE) await caches.delete(name);
	}
	await clients.claim();
})()));

async function answer(request) {
	const keep = /\.(bin|bowp|jpg)$/.test(new URL(request.url).pathname);
	const stored = keep && await caches.match(request.url, {cacheName: CACHE}).catch(() => null);
	const reply = stored || await fetch(request);
	if (reply.status === 0 || reply.type === 'opaque') return reply;
	if (keep && !stored && reply.status === 200) {
		const copy = reply.clone();
		caches.open(CACHE).then(cache => cache.put(request.url, copy)).catch(() => {});  // a full phone simply keeps nothing
	}
	const headers = new Headers(reply.headers);
	headers.delete('Content-Encoding');  // the browser has unpacked it already
	headers.delete('Content-Length');
	headers.set('Cross-Origin-Opener-Policy', 'same-origin');
	headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
	headers.set('Cross-Origin-Resource-Policy', 'same-origin');
	return new Response(reply.body, {status: reply.status, statusText: reply.statusText, headers});
}

addEventListener('fetch', event => {
	const request = event.request;
	if (request.method === 'GET' && new URL(request.url).origin === location.origin) event.respondWith(answer(request));
});
