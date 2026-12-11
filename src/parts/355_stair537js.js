
/* ===== CAD-537（Opus）：階段を3Dにする下準備 =====
   図面の階段（S.tenken の k:"stair"、中心 x,y・向き dir・並び parts）から、
   ・階段の外形（図面の mm）・上りの道すじ（walk、1段目→最上段）・段数・1段の高さ
   ・図面の点 (x,y) の床からの高さ heightAt（階段の外なら null）
   ・3D用の段の箱（step ごとの四角の集まり）
   を出す。形は CAD-395 の layoutGen（図面の階段の絵と同じ幾何）をそのまま使う。
   次の段（歩いて登る）は heightAt を目の高さに使う。見積・保存は触らない。 */
(function(){
  "use strict";
  function geo(o){
    var A = window.__st306; if (!A || !o) return null;
    var pa = A.partsOf(o); if (!pa || !pa.length) return null;
    var L = A.layoutGen(pa), fw = L.fw, fd = L.fd, N = Math.max(1, A.totalOf(pa) || 14);
    var kh = (o.kh) || ((S.ch || 2400) + (S.dosa || 240)), rise = kh / N;
    var th = ({n: 0, e: 90, s: 180, w: 270}[o.dir || "n"] || 0) * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th);
    var toP = function(u, v){ var x = u - fw / 2, y = v - fd / 2; return [o.x + x * c - y * sn, o.y + x * sn + y * c]; };
    var toL = function(X, Y){ var x = X - o.x, y = Y - o.y; return [x * c + y * sn + fw / 2, -x * sn + y * c + fd / 2]; };
    var RC585 = L.rects || null;   /* CAD-592：階段が実際に占有する rect の和。外形の四角（fw×fd）には、かね折れ等の空き角が含まれる */
    function inR585(u, v){ if (!RC585) return true; for (var ri = 0; ri < RC585.length; ri++){ var r = RC585[ri]; if (u >= r.x - .5 && u <= r.x + r.w + .5 && v >= r.y - .5 && v <= r.y + r.h + .5) return true; } return false; }
    function inB585(u0, v0, g){ if (!RC585) return true; for (var ri = 0; ri < RC585.length; ri++){ var r = RC585[ri]; if (u0 < r.x + r.w + .5 && u0 + g > r.x - .5 && v0 < r.y + r.h + .5 && v0 + g > r.y - .5) return true; } return false; }   /* CAD-592：箱用はセルと rect の重なりで判定（端の部分セルを落とさない） */
    var W = (L.walk || []).slice(); if (W.length < 2) W = [[fw / 2, fd], [fw / 2, 0]];
    var seg = [], tot = 0; for (var i = 1; i < W.length; i++){ var l = Math.hypot(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1]); seg.push(l); tot += l; }
    function stepAtL(u, v){
      var best = 1e18, bs = 0, acc = 0;
      for (var i = 1; i < W.length; i++){
        var a = W[i - 1], b = W[i], vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1, t = ((u - a[0]) * vx + (v - a[1]) * vy) / L2; t = Math.max(0, Math.min(1, t));
        var d = Math.hypot(u - a[0] - t * vx, v - a[1] - t * vy); if (d < best){ best = d; bs = acc + t * seg[i - 1]; } acc += seg[i - 1];
      }
      return Math.max(0, Math.min(N - 1, Math.floor(bs / tot * N)));
    }
    function heightAt(X, Y){ var q = toL(X, Y); if (q[0] < -1 || q[1] < -1 || q[0] > fw + 1 || q[1] > fd + 1) return null; if (!inR585(q[0], q[1])) return null; return (stepAtL(q[0], q[1]) + 1) * rise; }
    /* 3D用：40mm角で段番号を塗り、横の連続×同じ幅の縦を四角にまとめる（向きは90°刻みなので図面でも四角のまま） */
    function boxes(){
      var g = 40, nx = Math.ceil(fw / g), ny = Math.ceil(fd / g), runs = [], out = [];
      for (var j = 0; j < ny; j++){ var s0 = 0, cur = null;
        for (var i2 = 0; i2 <= nx; i2++){ var k = (i2 < nx && inB585(i2 * g, j * g, g)) ? stepAtL((i2 + .5) * g, (j + .5) * g) : -1;   /* CAD-592：占有外（空き角）は箱にしない */ if (k !== cur){ if (cur !== null && cur >= 0) runs.push([j, s0, i2 - 1, cur]); cur = k; s0 = i2; }   /* CAD-592：k=-1（占有外）のランは箱にしない */ } }
      var open = {}; runs.forEach(function(r){ var key = r[1] + "," + r[2] + "," + r[3], q = open[key]; if (q && q.j1 === r[0] - 1) q.j1 = r[0]; else { q = open[key] = {i0: r[1], i1: r[2], j0: r[0], j1: r[0], k: r[3]}; out.push(q); } });
      return out.map(function(q){ var a = toP(q.i0 * g, q.j0 * g), b = toP(Math.min(fw, (q.i1 + 1) * g), Math.min(fd, (q.j1 + 1) * g)); return {x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]), top: (q.k + 1) * rise, k: q.k}; });
    }
    var cs = [toP(0, 0), toP(fw, 0), toP(fw, fd), toP(0, fd)];
    return {o: o, N: N, rise: rise, kh: kh, fw: fw, fd: fd, corners: cs, walk: W.map(function(p){ return toP(p[0], p[1]); }), heightAt: heightAt, boxes: boxes, bottom: toP(W[0][0], W[0][1]), top: toP(W[W.length - 1][0], W[W.length - 1][1])};
  }
  HB.__stairs537 = function(){ try { return (S.tenken || []).filter(function(o){ return o && o.k === "stair"; }).map(geo).filter(Boolean); } catch(e){ return []; } };
  HB.__stairGeo537 = geo;
})();
