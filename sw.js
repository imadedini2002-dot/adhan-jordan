self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));

const alarmTimers = [];

self.addEventListener('message', e => {
  if (!e.data || e.data.type !== 'SCHEDULE') return;
  alarmTimers.forEach(t => clearTimeout(t));
  alarmTimers.length = 0;
  e.data.alarms.forEach(a => {
    const delay = a.time - Date.now();
    if (delay > 0 && delay < 86400000) {
      alarmTimers.push(setTimeout(() => {
        self.registration.showNotification(a.title, {
          body: a.body,
          tag: a.tag,
          renotify: true,
          requireInteraction: true,
          vibrate: [500, 200, 500, 200, 500],
          data: { url: '/?adhan=' + encodeURIComponent(a.ar) + '&t=' + Date.now() },
          actions: [{ action: 'open', title: '🕌 فتح التطبيق والاستماع' }]
        });
      }, delay));
    }
  });
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
      // لو التطبيق مفتوح — ركّز عليه وأرسل له رسالة لتشغيل الأذان
      for (const c of cs) {
        if (c.url.includes(self.location.origin)) {
          c.focus();
          c.postMessage({ type: 'PLAY_ADHAN', name: e.notification.data ? e.notification.data.url : '' });
          return;
        }
      }
      // لو التطبيق مغلق — افتحه مع parameter لتشغيل الأذان تلقائياً
      return clients.openWindow(url);
    })
  );
});
