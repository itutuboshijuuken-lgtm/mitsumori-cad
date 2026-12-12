
/* CAD-855：新しい版へ自動で切り替える。公開のたびに、この番号と version.json の番号をそろえる */
(function(){
  var V = "CAD-1080", K = "cadUpd855";
  window.APP_VER = V;
  function num(v){ var m = String(v || "").match(/(\d+)/); return m ? +m[1] : 0; }
  function go(v){ try { if (typeof save === "function") save(); } catch(e){} try { sessionStorage.setItem(K, v); } catch(e){} var c = ""; try { c = new URLSearchParams(location.search).get("cat") || ""; } catch(e){} location.replace(location.pathname + "?v=" + encodeURIComponent(v) + (c ? "&cat=" + encodeURIComponent(c) : "") + location.hash); }
  function busy(){ var m = document.getElementById("modal"); var c = document.getElementById("cat849"); return (m && !m.hidden) || !!(c && !c.hidden && c.style.display !== "none"); }
  function bar(v){
    if (document.getElementById("upd855bar")) return;
    var b = document.createElement("div"); b.id = "upd855bar";
    b.style.cssText = "position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top,0px) + 6px);z-index:2147483647;background:#fff;border:1px solid #CBD3DC;border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.15);padding:8px 10px;display:flex;align-items:center;gap:8px;font-size:14px;font-weight:800";
    b.innerHTML = '<span style="flex:1">新しい版があります</span><button type="button" style="min-height:40px;padding:0 14px;border-radius:10px;border:0;background:#2563EB;color:#fff;font-weight:800;font-size:14px">更新する</button><button type="button" aria-label="閉じる" style="min-height:40px;width:40px;border-radius:10px;border:1px solid #CBD3DC;background:#fff;font-size:16px">×</button>';
    b.children[1].onclick = function(){ go(v); }; b.children[2].onclick = function(){ b.remove(); };
    document.body.appendChild(b);
  }
  function check(auto){
    if (!window.fetch || location.protocol === "file:") return;
    fetch("version.json?t=" + Date.now(), { cache: "no-store" }).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){
      if (!j || num(j.v) <= num(V)) return;
      var tried = null; try { tried = sessionStorage.getItem(K); } catch(e){}
      if (auto && tried !== j.v && !busy()) go(j.v); else bar(j.v);   /* 1回試してまだ古い時・何かを選んでいる最中は、押して更新 */
    }).catch(function(){});
  }
  var hid = 0;
  setTimeout(function(){ check(true); }, 1500);   /* 開いた時 */
  document.addEventListener("visibilitychange", function(){   /* しばらく閉じていて戻った時 */
    if (document.hidden){ hid = Date.now(); return; }
    if (hid && Date.now() - hid > 60000) check(true);
  });
})();
