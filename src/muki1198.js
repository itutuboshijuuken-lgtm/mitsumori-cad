// @block muki1198
/* ===== CAD-1198：家の「数える向き」を、家の形から決める（翔伍 12/18「どう描いても同じ見積に」・見回りが見つけた） =====
   前は、継ぎ目・人通口・小屋梁などを「画面の左から・上から」「描いた順」に決めていた。
   同じ家でも、描き始めの角を変える・鏡に映した形で描く、で材の数が変わっていた（桁 9本⇄8本 など）。
   ここで、家の形だけから「数え始める側」を決める：
   ・家を 左右・上下に裏返した4通りを、形の並び（文字にした物）で比べて、いちばん小さい物を基準にする
   ・比べる順：外まわり → 間仕切り → 窓・ドア → 片流れの高い側 → 母屋の側 → 部屋の名前 → 点検口 → 照明
     （壁と窓が左右対称なら、壁から決まる物はどちらから数えても同じ。照明を1つ足しただけで柱や桁の数は動かない）
   ・fx＝+1 なら左から、−1 なら右から数える。fy＝+1 なら上から、−1 なら下から
   これで、鏡に映した家は、数える向きも鏡に映る＝同じ見積になる。柱の割り付け（外形の左上から455）は変えない。
   使う所：KOZO.muki()（1階の形から。階を見ている向きに左右されない）→ 桁・母屋・土台の継ぎ目、小屋梁・小屋束、基礎の割り方・人通口、分電盤の仮の場所 */
(function(){
  "use strict";
  if (window.MUKI1198) return;
  var ONE = {fx: 1, fy: 1};
  /* segs：[{a: [x, y], b: [x, y], k: 種類の字（a〜。字の順に比べる）, n: 名前（あれば）}]。bb＝壁の外形 */
  function of(segs, bb){
    try {
      if (!segs || !segs.length) return ONE;
      var x0 = bb.x0, x1 = bb.x1, y0 = bb.y0, y1 = bb.y1, OFF = 1000000;
      var pad = function(v){ return ("00000000" + Math.round(v + OFF)).slice(-8); }, best = null;
      [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function(t){
        var L = segs.map(function(s){
          var ax = t[0] > 0 ? s.a[0] - x0 : x1 - s.a[0], ay = t[1] > 0 ? s.a[1] - y0 : y1 - s.a[1], bx = t[0] > 0 ? s.b[0] - x0 : x1 - s.b[0], by = t[1] > 0 ? s.b[1] - y0 : y1 - s.b[1];
          var p = pad(ax) + pad(ay), q = pad(bx) + pad(by); return s.k + (p < q ? p + q : q + p) + (s.n || ""); }).sort().join(";");
        if (best === null || L < best.s) best = {s: L, fx: t[0], fy: t[1]};
      });
      return {fx: best.fx, fy: best.fy};
    } catch(e){ return ONE; }
  }
  /* 軸組・構造の「線」（framePos の runs・KOZO の raw().runs：{ax, ay, bx, by, L, kind, ops: [[t0, t1]]}）と、
     ex＝{high: 片流れの高い側 "U/D/L/R", house: 母屋の側, roomNames, tenken, lights} から */
  function ofRuns(runs, ex){
    var segs = [], x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    (runs || []).forEach(function(r){ if (!r || !isFinite(r.ax) || !isFinite(r.bx) || !isFinite(r.ay) || !isFinite(r.by)) return;
      var L = r.L || Math.hypot(r.bx - r.ax, r.by - r.ay) || 1, ux = (r.bx - r.ax) / L, uy = (r.by - r.ay) / L;
      x0 = Math.min(x0, r.ax, r.bx); x1 = Math.max(x1, r.ax, r.bx); y0 = Math.min(y0, r.ay, r.by); y1 = Math.max(y1, r.ay, r.by);
      segs.push({a: [r.ax, r.ay], b: [r.bx, r.by], k: r.kind === "e" ? "a" : "b"});
      (r.ops || []).forEach(function(o){ if (!o || !isFinite(o[0]) || !isFinite(o[1])) return; segs.push({a: [r.ax + ux * o[0], r.ay + uy * o[0]], b: [r.ax + ux * o[1], r.ay + uy * o[1]], k: "c"}); }); });
    if (!segs.length) return ONE;
    var side = function(s){ return s === "U" ? [(x0 + x1) / 2, y0] : s === "D" ? [(x0 + x1) / 2, y1] : s === "L" ? [x0, (y0 + y1) / 2] : s === "R" ? [x1, (y0 + y1) / 2] : null; };
    var pt = function(k, x, y, n){ if (isFinite(x) && isFinite(y)) segs.push({a: [x, y], b: [x, y], k: k, n: n == null ? "" : String(n)}); };
    try { if (ex){
      var h = side(ex.high); if (h) pt("d", h[0], h[1]);
      var hs = side(ex.house); if (hs) pt("e", hs[0], hs[1]);
      (ex.roomNames || []).forEach(function(q){ if (q && q.p) pt("f", q.p[0], q.p[1], q.name); });
      (ex.tenken || []).forEach(function(q){ if (q) pt("g", q.x, q.y, q.k); });
      (ex.lights || []).forEach(function(q){ if (q) pt("h", q.x, q.y, q.k); });
    } } catch(e){}
    return of(segs, {x0: x0, x1: x1, y0: y0, y1: y1});
  }
  /* 今の家の向き。新築・増築は KOZO.muki()（1階の形）。それ以外は、今の画面の軸組から */
  function ie(){
    try { if (window.KOZO && KOZO.muki && typeof S !== "undefined" && S.mode === "zo") return KOZO.muki(); } catch(e){}
    try { return ofRuns(framePos().runs, {roomNames: S.roomNames, tenken: S.tenken, lights: S.lights}); } catch(e){ return ONE; }
  }
  /* 半端（ちょうど まん中）の丸め：f＝その軸の向き（fx か fy）。+1 は今までどおり（大きい方へ）、−1 はその鏡（小さい方へ） */
  function round(v, f){ return f < 0 ? -Math.round(-v) : Math.round(v); }
  window.MUKI1198 = {of: of, ofRuns: ofRuns, ie: ie, round: round, ONE: ONE};
})();
