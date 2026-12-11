
/* CAD-471／473（Opus）：戸・開口で壁を消す白い線を、下の床と同じ柄にする。
   CAD-473：iPhone で効いていなかったので、isPointInFill を使わず、四角・多角形の中かどうかを自分で計算する。白い線は属性だけでなく見た目の色（白・太さ3以上）で探す */
(function(){
  "use strict";
  function inRect(e, x, y){ var rx = +e.getAttribute("x") || 0, ry = +e.getAttribute("y") || 0, w = +e.getAttribute("width") || 0, h = +e.getAttribute("height") || 0; return x >= rx - 0.01 && x <= rx + w + 0.01 && y >= ry - 0.01 && y <= ry + h + 0.01; }
  function inPoly(e, x, y){ var pts = (e.getAttribute("points") || "").trim().split(/[\s,]+/).map(Number), n = pts.length / 2, ins = false; for (var i = 0, j = n - 1; i < n; j = i++){ var xi = pts[2 * i], yi = pts[2 * i + 1], xj = pts[2 * j], yj = pts[2 * j + 1]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-9) + xi)) ins = !ins; } return ins; }
  function inside(e, x, y){ if (e.getAttribute("transform")) return false; return e.tagName === "rect" ? inRect(e, x, y) : e.tagName === "polygon" ? inPoly(e, x, y) : false; }
  function inClip(el, x, y){
    for (var n = el; n && n.id !== "plan"; n = n.parentElement){
      var cp = n.getAttribute && n.getAttribute("clip-path");
      if (cp && cp.indexOf("clipF423") >= 0){ var c = document.getElementById("clipF423"); if (!c) return true; for (var i = 0; i < c.children.length; i++) if (inside(c.children[i], x, y)) return true; return false; }
    }
    return true;
  }
  function isWhiteMask(L){
    if (L.getAttribute("data-gap471")) return true;
    var st = (L.getAttribute("stroke") || "").toLowerCase(), sw = parseFloat(L.getAttribute("stroke-width") || "0");
    return (st === "#fff" || st === "#ffffff" || st === "white") && sw >= 3;
  }
  function run(){
    try {
      var sv = document.getElementById("plan"); if (!sv) return;
      var lines = [].filter.call(sv.querySelectorAll("line"), function(L){ return !L.closest("defs,pattern") && isWhiteMask(L); }); if (!lines.length) return;
      var fl = [].slice.call(sv.querySelectorAll('rect[fill^="url(#p"],polygon[fill^="url(#p"],rect[fill="#F2B84B"]')).filter(function(e){ return !e.closest("defs,pattern"); }).reverse();
      lines.forEach(function(L){
        if ((L.getAttribute("stroke") || "").toUpperCase() === "#FF00C8") return;
        var x = (+L.getAttribute("x1") + +L.getAttribute("x2")) / 2, y = (+L.getAttribute("y1") + +L.getAttribute("y2")) / 2, hit = null;
        for (var i = 0; i < fl.length && !hit; i++){ var e = fl[i]; if (inside(e, x, y) && inClip(e, x, y)) hit = e.getAttribute("fill"); }
        if (!L.getAttribute("data-gap471")) L.setAttribute("data-gap471", "1");
        var want = hit || "#fff"; if (L.getAttribute("stroke") !== want) L.setAttribute("stroke", want);
      });
    } catch(e){}
  }
  HB.__gap471 = run;
  try { var od = window.drawPlan; if (od && !od.__g471){ window.drawPlan = function(){ var r = od.apply(this, arguments); run(); return r; }; window.drawPlan.__g471 = true; } } catch(e){}
  var q = false;
  try { var mo = new MutationObserver(function(){ if (q) return; q = true; requestAnimationFrame(function(){ q = false; run(); }); }); var hk = function(){ var pl = document.getElementById("plan"); if (pl) mo.observe(pl, {childList: true, subtree: true}); else setTimeout(hk, 500); }; hk(); } catch(e){}
  setInterval(run, 1000);
})();
