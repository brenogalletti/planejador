// Service Worker - Planejador Diário PWA
const CACHE_NAME = 'planejador-v1';
const ASSETS = [
  '/',
  '/index.html'
];

// Instala e faz cache dos assets principais
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS).catch(() => {
        // Ignora erros de cache durante install
      });
    })
  );
  self.skipWaiting();
});

// Ativa e limpa caches antigos
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Estratégia: Network First (sempre tenta buscar online, fallback para cache)
self.addEventListener('fetch', (event) => {
  // Ignora requisições do Firebase (sempre precisam de rede)
  if (event.request.url.includes('firebase') || 
      event.request.url.includes('firestore') ||
      event.request.url.includes('gstatic')) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Salva no cache se for uma resposta válida
        if (response.status === 200) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        // Se offline, tenta cache
        return caches.match(event.request).then((cached) => {
          return cached || new Response(
            '<h2 style="font-family:sans-serif;padding:20px;color:#2d4a2b">Você está offline. Reconecte para sincronizar seus dados.</h2>',
            { headers: { 'Content-Type': 'text/html' } }
          );
        });
      })
  );
});
