/* CAD-916（Opus 12/05）：アプリを丸ごとスマホにしまっておく（電波の無い現場でも開ける）
   翔伍さん「アプリを、まるごとしまっておく仕組みもやって」
   ・開く時はまずネットから新しい版を取りに行く（4秒待っても来なければ、しまっておいた版で開く）
   ・ネットから取れた物は、しまい直す（次に電波が無くても最新に近い版で開ける）
   ・カタログなどのデータ（アプリのページの data/）も同じ扱い
   CAD-1212：カタログの読み先を、置き場（raw.githubusercontent.com）からアプリのページの data/ に替えた（置き場を非公開にしても読める様に）。
   前の名前でしまってある分は、新しい名前に付け替える（電波の無い現場でも、今までしまった物がそのまま使える） */
var C = "mcad-916";
function tsukekae1212(){
  return caches.open(C).then(function(c){ return c.keys().then(function(ks){ return Promise.all(ks.map(function(q){
    var m = q.url.match(/^https:\/\/raw\.githubusercontent\.com\/[^\/]+\/mitsumori-cad\/data\/data\/([^?#]+)/); if (!m) return null;
    var n = new URL("data/" + m[1], self.registration.scope).href;
    return c.match(n).then(function(h){ return h ? null : c.match(q).then(function(r){ return r && r.ok ? c.put(n, r) : null; }); }).then(function(){ return c.delete(q); }).catch(function(){});
  })); }); }).catch(function(){});
}
self.addEventListener("install", function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(function(c){ return c.addAll(["./", "./index.html", "./version.json"]).catch(function(){}); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k.indexOf("mcad-") === 0 && k !== C; }).map(function(k){ return caches.delete(k); })); }).then(tsukekae1212).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch", function(e){
  var q = e.request; if (q.method !== "GET") return;
  var u = new URL(q.url), same = u.origin === self.location.origin, raw = u.hostname === "raw.githubusercontent.com";
  if (!same && !raw) return;
  e.respondWith(new Promise(function(done){
    /* CAD-1201：「アプリ本体を開く時」だけ index.html としてしまう。同じ場所にある別アプリ（巻物 makimono.html・見積帳 mitsumoricho.html）を開いた時まで
       index.html の名前でしまうと、電波の無い所でCADを開いた時に巻物・見積帳が出てしまう */
    var nav = q.mode === "navigate" && /(\/|\/index\.html)$/.test(u.pathname);
    var fin = false, key = nav ? "./index.html" : q;
    var fromCache = function(){ return caches.match(key, {ignoreSearch: nav}).then(function(r){ return r || caches.match(q, {ignoreSearch: true}); }); };
    var t = setTimeout(function(){ fromCache().then(function(r){ if (r && !fin){ fin = true; done(r); } }); }, 4000);
    fetch(q).then(function(r){
      /* CAD-1213：読めなかった（404 など。配り直しの間・ページが一時的に無い時）は、しまってある物があればそちらを出す */
      if (r && !r.ok && r.type !== "opaque"){ clearTimeout(t); fromCache().then(function(h){ if (!fin){ fin = true; done(h || r); } }, function(){ if (!fin){ fin = true; done(r); } }); return; }
      if (r && (r.ok || r.type === "opaque")){ var cp = r.clone(); caches.open(C).then(function(c){ c.put(key, cp); }); }
      clearTimeout(t); if (!fin){ fin = true; done(r); }
    }).catch(function(){
      clearTimeout(t); fromCache().then(function(r){ if (!fin){ fin = true; done(r || new Response("電波がありません。一度ネットのある所で開くと、次からはしまっておいた版で開けます。", {status: 503, headers: {"Content-Type": "text/plain; charset=utf-8"}})); } });
    });
  }));
});
