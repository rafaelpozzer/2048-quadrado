// Service worker: guarda os arquivos do jogo no navegador para ele abrir
// sem internet.
//
// Ele só é registrado na versão de produção (npm run build), não no
// "npm run dev" — ver src/pwa.js.
//
// Estratégia:
//   - a página (index.html): tenta a rede primeiro, para pegar a versão mais
//     nova; sem internet, usa a cópia guardada;
//   - o resto (JS, CSS, ícones): usa a cópia guardada; se não tiver, baixa e
//     guarda. Os arquivos de JS/CSS do Vite têm um código no nome (ex.:
//     index-D6tO3LYS.js) que muda a cada versão, então a cópia nunca fica velha.

// Mude este nome para jogar fora todo o cache antigo numa atualização.
const CACHE_NAME = '2048-quadrado-v2';

// Arquivos fixos. Os de JS/CSS são descobertos lendo o index.html.
const FIXED_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

/** Lê o index.html e acha os arquivos que ele carrega (src="..." e href="..."). */
async function findPageAssets() {
  const response = await fetch('./index.html', { cache: 'no-cache' });
  const html = await response.text();
  const urls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((match) => match[1]);
  // Só arquivos do próprio site (nada de links externos).
  return urls.filter((url) => !/^[a-z]+:/i.test(url) && !url.startsWith('//'));
}

// Instalação: baixa e guarda tudo que o jogo precisa.
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const assets = await findPageAssets();
      await cache.addAll([...new Set([...FIXED_FILES, ...assets])]);
      // Ativa logo, sem esperar todas as abas do jogo serem fechadas.
      await self.skipWaiting();
    })(),
  );
});

// Ativação: apaga caches de versões antigas e assume as abas abertas.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
  } else {
    event.respondWith(cacheFirst(request));
  }
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put('./index.html', response.clone());
    return response;
  } catch {
    // Sem internet: a página guardada.
    return (await cache.match('./index.html', { ignoreVary: true })) ?? Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  // ignoreVary: alguns servidores mandam "Vary: Origin". Os arquivos foram
  // guardados por um pedido sem Origin, e a página os pede com Origin (o
  // <script> do Vite tem crossorigin); sem isto, a busca nunca acharia nada.
  const cached = await cache.match(request, { ignoreVary: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}
