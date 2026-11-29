self.addEventListener('install', function(e){ self.skipWaiting(); });
self.addEventListener('activate', function(e){ e.waitUntil(self.clients.claim()); });
self.addEventListener('push', function(e){
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch(x){ d = {title: 'Happy Family', body: e.data ? e.data.text() : ''}; }
  e.waitUntil(self.registration.showNotification(d.title || 'Happy Family', {body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || 'hf', renotify: true, data: {url: d.url || './'}}));
});
self.addEventListener('notificationclick', function(e){
  e.notification.close();
  var url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(function(cs){
    for (var i = 0; i < cs.length; i++){ var c = cs[i]; if ('focus' in c){ try { c.postMessage({chat: new URL(url).searchParams.get('chat')}); } catch(x){} return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
