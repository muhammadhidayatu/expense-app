// Service Worker untuk ExpenSave
const CACHE_NAME = 'expensave-v2.0.0';
const OFFLINE_URL = 'index.html';
const urlsToCache = [
  '/',
  'index.html',
  'add-expense.html',
  'history.html',
  'statistics.html',
  'settings.html',
  'landing.html',
  'assets/css/style.css',
  'assets/js/app.js',
  'assets/js/expense-service.js',
  'assets/js/speech-service.js',
  'assets/js/chart-service.js',
  'assets/js/storage-service.js',
  'assets/js/ui-service.js',
  'manifest.json',
  'service-worker.js',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
  'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&family=Inter:wght@400;500;600&display=swap',
  'https://cdn.jsdelivr.net/npm/chart.js'
];

// Install event
self.addEventListener('install', event => {
  console.log('[ServiceWorker] Install');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('[ServiceWorker] Caching app shell');
        return cache.addAll(urlsToCache)
          .then(() => self.skipWaiting());
      })
      .catch(error => {
        console.error('[ServiceWorker] Cache failed:', error);
      })
  );
});

// Activate event
self.addEventListener('activate', event => {
  console.log('[ServiceWorker] Activate');
  
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('[ServiceWorker] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
    .then(() => {
      console.log('[ServiceWorker] Claiming clients');
      return self.clients.claim();
    })
  );
});

// Fetch event dengan strategi Cache First, fallback ke Network
self.addEventListener('fetch', event => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') return;
  
  // Skip chrome-extension requests
  if (event.request.url.startsWith('chrome-extension://')) return;
  
  // Skip analytics requests
  if (event.request.url.includes('google-analytics')) return;
  
  // Untuk halaman HTML, gunakan Network First, fallback ke Cache
  if (event.request.headers.get('accept').includes('text/html')) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          // Clone response untuk cache
          const responseToCache = response.clone();
          
          caches.open(CACHE_NAME)
            .then(cache => {
              cache.put(event.request, responseToCache);
            });
          
          return response;
        })
        .catch(() => {
          // Jika offline, coba dari cache
          return caches.match(event.request)
            .then(response => {
              // Jika ada di cache, kembalikan
              if (response) {
                return response;
              }
              
              // Jika tidak ada, kembalikan offline page
              return caches.match(OFFLINE_URL);
            });
        })
    );
    return;
  }
  
  // Untuk assets lainnya (CSS, JS, gambar), gunakan Cache First
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Jika ada di cache, kembalikan
        if (response) {
          return response;
        }
        
        // Jika tidak ada di cache, fetch dari network
        return fetch(event.request)
          .then(response => {
            // Cek response valid
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }
            
            // Clone response untuk cache
            const responseToCache = response.clone();
            
            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(event.request, responseToCache);
              });
            
            return response;
          })
          .catch(() => {
            // Untuk gambar, kembalikan placeholder
            if (event.request.url.match(/\.(jpg|jpeg|png|gif|svg)$/)) {
              return new Response(
                '<svg width="400" height="300" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#f0f0f0"/><text x="50%" y="50%" font-family="Arial" font-size="14" fill="#666" text-anchor="middle" dy=".3em">Image not available offline</text></svg>',
                { headers: { 'Content-Type': 'image/svg+xml' } }
              );
            }
            
            // Untuk fonts, kembalikan fallback
            if (event.request.url.includes('fonts.googleapis.com') || 
                event.request.url.includes('fonts.gstatic.com')) {
              return new Response('', { status: 404 });
            }
            
            // Untuk yang lainnya, throw error
            throw new Error('Offline');
          });
      })
  );
});

// Background sync untuk data yang belum tersimpan
self.addEventListener('sync', event => {
  console.log('[ServiceWorker] Background sync:', event.tag);
  
  if (event.tag === 'sync-expenses') {
    event.waitUntil(syncPendingExpenses());
  }
});

// Periodic sync untuk backup data
self.addEventListener('periodicsync', event => {
  if (event.tag === 'backup-data' && 'showNotification' in self.registration) {
    event.waitUntil(
      backupData()
        .then(() => {
          return self.registration.showNotification('ExpenSave', {
            body: 'Data Anda telah dibackup',
            icon: 'assets/icons/icon-192.png',
            tag: 'backup-notification'
          });
        })
    );
  }
});

// Push notifications
self.addEventListener('push', event => {
  console.log('[ServiceWorker] Push received');
  
  let data = {};
  if (event.data) {
    data = event.data.json();
  }
  
  const options = {
    body: data.body || 'Jangan lupa catat pengeluaran Anda hari ini!',
    icon: 'assets/icons/icon-192.png',
    badge: 'assets/icons/badge-72.png',
    tag: 'expense-reminder',
    data: {
      url: data.url || '/'
    },
    actions: [
      {
        action: 'open',
        title: 'Buka Aplikasi'
      },
      {
        action: 'snooze',
        title: 'Ingatkan nanti'
      }
    ]
  };
  
  event.waitUntil(
    self.registration.showNotification('ExpenSave', options)
  );
});

// Notification click handler
self.addEventListener('notificationclick', event => {
  console.log('[ServiceWorker] Notification click:', event.action);
  
  event.notification.close();
  
  if (event.action === 'open') {
    event.waitUntil(
      clients.openWindow(event.notification.data.url || '/')
    );
  } else if (event.action === 'snooze') {
    // Snooze untuk 1 jam
    event.waitUntil(
      self.registration.showNotification('ExpenSave', {
        body: 'Kami akan mengingatkan Anda dalam 1 jam',
        icon: 'assets/icons/icon-192.png',
        tag: 'snooze-notification',
        data: {
          url: event.notification.data.url
        }
      })
    );
  } else {
    // Klik pada notifikasi itu sendiri
    event.waitUntil(
      clients.openWindow(event.notification.data.url || '/')
    );
  }
});

// Helper functions
async function syncPendingExpenses() {
  console.log('[ServiceWorker] Syncing pending expenses');
  
  // Di versi PRO, ini akan sync ke cloud
  // Untuk sekarang, hanya log ke console
  const pendingExpenses = await getPendingExpenses();
  
  if (pendingExpenses.length > 0) {
    console.log(`[ServiceWorker] Found ${pendingExpenses.length} pending expenses`);
    // Di sini akan ada kode untuk sync ke server
  }
  
  return Promise.resolve();
}

async function getPendingExpenses() {
  // Mendapatkan expenses yang belum disync
  // Untuk implementasi cloud sync di versi PRO
  return [];
}

async function backupData() {
  console.log('[ServiceWorker] Backing up data');
  
  // Backup data ke IndexedDB atau service cloud
  // Untuk sekarang, hanya log ke console
  
  return Promise.resolve();
}

// Handle offline status
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Handle install prompt
let deferredPrompt;
self.addEventListener('beforeinstallprompt', (e) => {
  // Prevent Chrome 67 and earlier from automatically showing the prompt
  e.preventDefault();
  // Stash the event so it can be triggered later
  deferredPrompt = e;
  
  // Kirim event ke client
  self.clients.matchAll().then(clients => {
    clients.forEach(client => {
      client.postMessage({
        type: 'CAN_INSTALL',
        prompt: true
      });
    });
  });
});

// Cache strategies helper
const cacheStrategies = {
  cacheFirst: async (request) => {
    const cache = await caches.open(CACHE_NAME);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    try {
      const networkResponse = await fetch(request);
      cache.put(request, networkResponse.clone());
      return networkResponse;
    } catch (error) {
      throw error;
    }
  },
  
  networkFirst: async (request) => {
    try {
      const networkResponse = await fetch(request);
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone());
      return networkResponse;
    } catch (error) {
      const cachedResponse = await caches.match(request);
      if (cachedResponse) {
        return cachedResponse;
      }
      throw error;
    }
  },
  
  staleWhileRevalidate: async (request) => {
    const cache = await caches.open(CACHE_NAME);
    const cachedResponse = await cache.match(request);
    
    const fetchPromise = fetch(request)
      .then(networkResponse => {
        cache.put(request, networkResponse.clone());
        return networkResponse;
      })
      .catch(() => {
        // Ignore fetch errors
      });
    
    return cachedResponse || fetchPromise;
  }
};