/* CAD-916（Opus 12/05）：アプリを丸ごとスマホにしまっておく（電波の無い現場でも開ける）
   翔伍さん「アプリを、まるごとしまっておく仕組みもやって」
   ・開く時はまずネットから新しい版を取りに行く（4秒待っても来なければ、しまっておいた版で開く）
   ・ネットから取れた物は、しまい直す（次に電波が無くても最新に近い版で開ける）
   ・カタログなどのデータ（raw.githubusercontent.com）も同じ扱い */
var C = "mcad-916";
self.addEventListener("install", function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(function(c){ return c.addAll(["./", "./index.html", "./version.json"]).catch(function(){}); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k.indexOf("mcad-") === 0 && k !== C; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch", function(e){
  var q = e.request; if (q.method !== "GET") return;
  var u = new URL(q.url), same = u.origin === self.location.origin, raw = u.hostname === "raw.githubusercontent.com";
  if (!same && !raw) return;
  e.respondWith(new Promise(function(done){
    var fin = false, key = q.mode === "navigate" ? "./index.html" : q;
    var fromCache = function(){ return caches.match(key, {ignoreSearch: q.mode === "navigate"}).then(function(r){ return r || caches.match(q, {ignoreSearch: true}); }); };
    var t = setTimeout(function(){ fromCache().then(function(r){ if (r && !fin){ fin = true; done(r); } }); }, 4000);
    fetch(q).then(function(r){
      if (r && (r.ok || r.type === "opaque")){ var cp = r.clone(); caches.open(C).then(function(c){ c.put(key, cp); }); }
      clearTimeout(t); if (!fin){ fin = true; done(r); }
    }).catch(function(){
      clearTimeout(t); fromCache().then(function(r){ if (!fin){ fin = true; done(r || new Response("電波がありません。一度ネットのある所で開くと、次からはしまっておいた版で開けます。", {status: 503, headers: {"Content-Type": "text/plain; charset=utf-8"}})); } });
    });
  }));
});
