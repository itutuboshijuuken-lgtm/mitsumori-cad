
/* ================= CAD-271 B4: 文字×置いた物／番号バッジ×ドアの円弧 の重なり解消 =================
   CAD-267 の tidyPlanLabels は「文字同士・太い線・番号丸」しか避けておらず、
   (1) 部屋名や床のラベルが置いた物（便器など）の上に乗る、(2) 番号バッジが
   ドアの開き円弧（CAD-265 の g[data-d265]）の上に乗る、が残っていた（Claude 動画の実測）。
   tidyPlanLabels を最後尾で包み、本体と 264〜266 の装飾が終わった後に、この2つだけを足しで直す。
   速さ対策（CAD-262）と同じく、ドラッグ中・ピンチ中は何もしない。 */
(function(){
  "use strict";
  var prev = window.tidyPlanLabels;
  if (typeof prev !== "function") return;
  window.tidyPlanLabels = function(){
    var r = prev.apply(this, arguments);
    try { fix271(); } catch(e){}
    return r;
  };
  function fix271(){
    var svg = document.getElementById("plan");
    if (!svg || !svg.getScreenCTM) return;
    if ((typeof dragging !== "undefined" && dragging && dragging.moved) || window.__lite498) return;
    if (document.body.classList.contains("pz262")) return;
    var root = svg.getScreenCTM(); if (!root) return;
    var inv = root.inverse();
    function box(el){
      var bb; try { bb = el.getBBox(); } catch(e){ return null; }
      var ctm = el.getScreenCTM(); if (!bb || !ctm) return null;
      var m = inv.multiply(ctm);
      var ps = [[bb.x, bb.y], [bb.x + bb.width, bb.y], [bb.x, bb.y + bb.height], [bb.x + bb.width, bb.y + bb.height]].map(function(q){ return [m.a * q[0] + m.c * q[1] + m.e, m.b * q[0] + m.d * q[1] + m.f]; });
      var xs = ps.map(function(q){ return q[0]; }), ys = ps.map(function(q){ return q[1]; });
      return { el: el, m: m, x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), y0: Math.min.apply(null, ys), y1: Math.max.apply(null, ys) };
    }
    function move(b, dx, dy){
      var m = b.m, det = m.a * m.d - m.b * m.c;
      if (Math.abs(det) < 1e-9) return;
      var lx = (m.d * dx - m.c * dy) / det, ly = (-m.b * dx + m.a * dy) / det;
      b.el.setAttribute("transform", (b.el.getAttribute("transform") || "") + " translate(" + lx + " " + ly + ")");
      b.x0 += dx; b.x1 += dx; b.y0 += dy; b.y1 += dy;
    }
    function hit(a, dx, dy, list){ return list.some(function(b){ return a.x0 + dx < b.x1 && a.x1 + dx > b.x0 && a.y0 + dy < b.y1 && a.y1 + dy > b.y0; }); }
    function shift(b, obstacles){
      if (!hit(b, 0, 0, obstacles)) return;
      var w = b.x1 - b.x0, h = b.y1 - b.y0, best = null;
      for (var ix = -8; ix <= 8; ix++) for (var iy = -10; iy <= 10; iy++){
        if (!ix && !iy) continue;
        var dx = ix * w * 0.3, dy = iy * h * 0.4, d = Math.hypot(dx / (w || 1), dy / (h || 1));
        if ((best == null || d < best.d) && !hit(b, dx, dy, obstacles)) best = { dx: dx, dy: dy, d: d };
      }
      if (best) move(b, best.dx, best.dy);
    }
    /* (1) 文字 × 置いた物（便器・浴槽など g[data-tk2]） */
    var fixBoxes = [];
    svg.querySelectorAll("g[data-tk2]").forEach(function(g){ var b = box(g); if (b) fixBoxes.push(b); });
    if (fixBoxes.length){
      var placedT = [];
      svg.querySelectorAll("text").forEach(function(t){
        if (t.closest("#planInk") || t.closest("[data-sno]") || t.closest("[data-tk2]")) return;
        if (!(t.textContent || "").trim()) return;
        var b = box(t); if (!b) return;
        shift(b, fixBoxes.concat(placedT));
        placedT.push(b);
      });
    }
    /* (2) 番号バッジ × ドアの開き円弧 */
    var arcs = [];
    svg.querySelectorAll("g[data-d265]").forEach(function(g){ var b = box(g); if (b) arcs.push(b); });
    if (arcs.length){
      var placedB = [];
      svg.querySelectorAll("g[data-sno]").forEach(function(g){
        var b = box(g); if (!b) return;
        shift(b, arcs.concat(placedB));
        placedB.push(b);
      });
    }
  }
})();
