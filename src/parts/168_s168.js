
(function(){ "use strict";
  var DEL = ["dp","do","dk","dt"], timer = null;
  function pos(b){
    try {
      var d = b.dataset, W = S.edges[0].v, D = S.edges[1].v;
      if (d.eo != null){ var a = S.sashes[+d.eo]; if (!a || !a.host) return null;
        var c = (a.pos || 0) + (a.w || 0) / 2, h = a.host, x, y;
        if (h.t === "e"){ if (h.i === 0){ x = c; y = 0; } else if (h.i === 1){ x = W; y = c; } else if (h.i === 2){ x = W - c; y = D; } else { x = 0; y = D - c; } }
        else { var q = S.parts2D[h.i]; if (!q) return null; var L = Math.hypot(q.x2 - q.x1, q.y2 - q.y1) || 1; x = q.x1 + (q.x2 - q.x1) * c / L; y = q.y1 + (q.y2 - q.y1) * c / L; }
        return {k: "dot", x: x, y: y}; }
      if (d.ek != null){ var o = S.tenken[+d.ek]; return o ? {k: "box", x: o.x, y: o.y, w: o.w || 400, h: o.d || o.w || 400} : null; }
      if (d.ep != null){ var p = S.parts2D[+d.ep]; return p ? {k: "line", x1: p.x1, y1: p.y1, x2: p.x2, y2: p.y2} : null; }
      if (d.et != null){ var r = S.tatami[+d.et]; return r ? {k: "rect", x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1} : null; }
    } catch(e){}
    return null;
  }
  /* 家の小さな図に、その物だけを赤く出す（数字ではなく、絵で場所が分かる） */
  function thumb(t){
    var W = S.edges[0].v, D = S.edges[1].v, w = 84, h = Math.max(36, Math.round(84 * D / W)), k = w / W, R = "#D32F2F";
    var s = '<svg class="th254" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><rect x="1" y="1" width="' + (w - 2) + '" height="' + (h - 2) + '" fill="#fff" stroke="#6b7a8c" stroke-width="2"/>';
    (S.parts2D || []).forEach(function(q){ s += '<line x1="' + q.x1 * k + '" y1="' + q.y1 * k + '" x2="' + q.x2 * k + '" y2="' + q.y2 * k + '" stroke="#b8c2cf" stroke-width="1.5"/>'; });
    if (t.k === "dot") s += '<circle cx="' + t.x * k + '" cy="' + t.y * k + '" r="5.5" fill="' + R + '" stroke="#fff" stroke-width="1.5"/>';
    else if (t.k === "box") s += '<rect x="' + (t.x - t.w / 2) * k + '" y="' + (t.y - t.h / 2) * k + '" width="' + Math.max(7, t.w * k) + '" height="' + Math.max(7, t.h * k) + '" fill="' + R + '" fill-opacity=".85" stroke="' + R + '"/>';
    else if (t.k === "line") s += '<line x1="' + t.x1 * k + '" y1="' + t.y1 * k + '" x2="' + t.x2 * k + '" y2="' + t.y2 * k + '" stroke="' + R + '" stroke-width="4" stroke-linecap="round"/>';
    else if (t.k === "rect") s += '<rect x="' + t.x0 * k + '" y="' + t.y0 * k + '" width="' + (t.x1 - t.x0) * k + '" height="' + (t.y1 - t.y0) * k + '" fill="' + R + '" fill-opacity=".55" stroke="' + R + '"/>';
    return s + '</svg>';
  }
  function decorate(){
    var L = document.getElementById("drawnList"); if (!L) return;
    L.querySelectorAll(".sprow").forEach(function(row){
      if (row.getAttribute("data-loc254")) return; row.setAttribute("data-loc254", "1");
      var b = row.querySelector("[data-eo],[data-ek],[data-ep],[data-et]"); if (!b) return;
      var t = pos(b), first = row.firstElementChild; if (!t || !first) return;
      var s = document.createElement("span"); s.className = "loc254"; s.innerHTML = thumb(t); first.appendChild(s);
    });
    L.querySelectorAll("button").forEach(function(b){ if (isDel(b) && !b.getAttribute("data-t254")){ b.setAttribute("data-t254", b.textContent); } });
  }
  function isDel(b){ var d = b.dataset; return DEL.some(function(k){ return d[k] != null; }); }
  function disarm(){
    clearTimeout(timer);
    document.querySelectorAll("#drawnList .arm254").forEach(function(e){
      if (e.tagName === "BUTTON"){ e.textContent = e.getAttribute("data-t254") || "消す"; e.removeAttribute("data-arm254"); }
      e.classList.remove("arm254");
    });
  }
  document.addEventListener("click", function(e){
    try {
      var lb = e.target.closest && e.target.closest("#listBtn"); if (lb){ setTimeout(decorate, 80); setTimeout(decorate, 300); return; }
      var b = e.target.closest && e.target.closest("#drawnList button"); if (!b) return;
      if (!isDel(b)){ disarm(); return; }
      if (b.getAttribute("data-arm254") === "1"){ disarm(); try { toast("消しました。まちがえたら「戻す」で戻せます"); } catch(x){} return; }   /* 2回目：そのまま本来の消す処理へ */
      e.stopPropagation(); e.preventDefault(); disarm();
      b.setAttribute("data-arm254", "1"); b.classList.add("arm254"); b.textContent = "ほんとに消す";
      var row = b.closest(".sprow"); if (row) row.classList.add("arm254");
      timer = setTimeout(disarm, 4000);
    } catch(err){}
  }, true);
})();
