// @block tsugi987
/* ===== CAD-987：4m材の継ぎ目（土台・桁・母屋）を1か所で決める（翔伍 12/08） =====
   決まり：
   ・土台：柱の真下を避けて継ぐ。継ぎ目は柱の芯から350（腰掛け鎌継ぎが柱にかからない）。
     アンカーは継手の上木の端＝柱のある側の材（上木）の、継ぎ目から150＝柱の芯から200（CAD-907 の「通り芯から200」と同じ数字になる）
   ・桁・母屋：柱・束の真上で継ぐ。平行な材の継ぎ目を一直線にそろえない（ほかの材の継ぎ目から455以上ずらす。無理な時だけそろう）
   ・1本は4m材から：土台は1本ごとに150、桁は300（今までの見積と同じ見込み）、母屋は継ぎ目のある材に150を足して4m以内
   使うところ：見積（土台・桁・母屋の長さ）・立体（kt980）・伏図（基礎伏図・1階床伏図・小屋伏図）・アンカー（KOZO.kiso） */
(function(){
  "use strict";
  if (window.TSUGI987) return;
  var STOCK = 4000, SEG = {dodai: 3850, keta: 3700, moya: 3850}, ADD = {dodai: 150, keta: 300, moya: 150};
  /* 線（0〜L）の継ぎ目：前の継ぎ目から seg 以内で、いちばん遠い候補。bad(t) が true の候補（そろう所）は、ほかに無い時だけ。
     候補が無い時は seg の所（nudge で直す） */
  function pick(L, cands, seg, bad, nudge){
    var js = [], cur = 0, g = 0; cands = (cands || []).slice().sort(function(a, b){ return a - b; });
    while (L - cur > seg + 0.5 && g++ < 60){
      var ok = cands.filter(function(t){ return t > cur + 600 && t <= cur + seg + 0.5 && L - t >= 900; }), good = ok.filter(function(t){ return !(bad && bad(t)); });
      var t = good.length ? good[good.length - 1] : ok.length ? ok[ok.length - 1] : (nudge ? nudge(cur + seg, cur) : cur + seg);
      if (!(t > cur + 1)) t = cur + seg; js.push(t); cur = t;
    }
    return js;
  }
  /* 土台：d＝{a, b}（線の上の位置）、posts＝その線の上の柱の位置、avoid(t)＝人通口・ほかの土台の取り合いに掛かる時 true。
     返す：[{t: 継ぎ目, anc: アンカーの位置}] */
  function dodai(a, b, posts, avoid){
    var L = b - a; if (!(L > SEG.dodai)) return [];
    var P = (posts || []).map(function(p){ return p - a; }), far = function(t){ return P.every(function(p){ return Math.abs(p - t) >= 200; }) && !(avoid && avoid(t + a)); };
    var cands = [], ancOf = {};
    P.forEach(function(p){ [[p - 350, p - 200], [p + 350, p + 200]].forEach(function(c){ if (c[0] > 300 && c[0] < L - 300 && far(c[0]) && !(avoid && avoid(c[1] + a))){ cands.push(c[0]); ancOf[Math.round(c[0])] = c[1]; } }); });
    var nudge = function(t0, cur){ for (var k = 0; k < 60; k++){ var t = t0 - k * 50; if (t <= cur + 600) break; if (far(t) && !(avoid && avoid(t + 150 + a))) return t; } return t0; };
    return pick(L, cands, SEG.dodai, null, nudge).map(function(t){ var an = ancOf[Math.round(t)]; return {t: a + t, anc: a + (an != null ? an : t + 150)}; });
  }
  /* 平行な材の継ぎ目をそろえない：向き（"x"＝x が変わる線）ごとに、使った継ぎ目の座標と、その材の通り（c）。near＝となりの材とみる通りの間（母屋は1,000＝となりの段だけ） */
  function stagger(near){ var U = {x: [], y: []}, N = near || Infinity; return {bad: function(ax, v, c){ return (U[ax] || []).some(function(u){ return Math.abs(u.v - v) < 455 && Math.abs(u.c - c) <= N; }); }, add: function(ax, v, c){ (U[ax] = U[ax] || []).push({v: v, c: c}); }}; }
  /* 桁（外まわり）：framePos() の外周の壁（kind e）ごと。柱（postT）の真上 */
  function keta(F){
    var out = {}, st = stagger();
    ((F && F.runs) || []).forEach(function(r, ri){
      if (r.kind !== "e" || !(r.L > SEG.keta)) return;
      var ax = Math.abs(r.ux) > 0.99 ? "x" : Math.abs(r.uy) > 0.99 ? "y" : "", co = function(t){ return ax === "x" ? r.ax + r.ux * t : r.ay + r.uy * t; };
      var cc = ax === "x" ? r.ay : r.ax, js = pick(r.L, (r.postT || []).filter(function(t){ return t > 1 && t < r.L - 1; }), SEG.keta, ax ? function(t){ return st.bad(ax, co(t), cc); } : null);
      js.forEach(function(t){ if (ax) st.add(ax, co(t), cc); }); out[ri] = js;
    });
    return out;
  }
  /* 母屋・棟木：KOYA985.calc() の mem ごと。小屋束の真上。KC に覚えておく（KC は KOYA985 が覚えている） */
  function moya(KC){
    if (!KC || !KC.ok) return [];
    if (KC.__j987) return KC.__j987;
    var st = stagger(1000), out = [];
    var order = KC.mem.map(function(m, i){ return i; }).sort(function(i, j){ return (KC.mem[j].top ? 1 : 0) - (KC.mem[i].top ? 1 : 0); });   /* 棟木が先 */
    order.forEach(function(i){
      var m = KC.mem[i], dx = m.b[0] - m.a[0], dy = m.b[1] - m.a[1], L = Math.hypot(dx, dy); out[i] = [];
      if (!(L > SEG.moya)) return;
      var ux = dx / L, uy = dy / L, ax = Math.abs(ux) > 0.99 ? "x" : Math.abs(uy) > 0.99 ? "y" : "";
      var cands = [];
      KC.tsuka.forEach(function(t){ var s = (t.x - m.a[0]) * ux + (t.y - m.a[1]) * uy, d = Math.abs((t.x - m.a[0]) * uy - (t.y - m.a[1]) * ux); if (d < 30 && s > 1 && s < L - 1) cands.push(s); });
      var co = function(s){ return ax === "x" ? m.a[0] + ux * s : m.a[1] + uy * s; };
      var cc = ax === "x" ? m.a[1] : m.a[0];
      out[i] = pick(L, cands, SEG.moya, ax ? function(s){ return st.bad(ax, co(s), cc); } : null);
      out[i].forEach(function(s){ if (ax) st.add(ax, co(s), cc); });
    });
    KC.__j987 = out; return out;
  }
  /* 見積の材の長さ：a〜b を継ぎ目 js（絶対の位置）で切った長さ。kind ごとの見込み（プレカットは見込みなし） */
  function pcs(a, b, js, kind, precut){
    var cut = [a].concat((js || []).filter(function(t){ return t > a + 1 && t < b - 1; }).sort(function(p, q){ return p - q; }), [b]), add = precut ? 0 : ADD[kind] || 0, o = [];
    for (var i = 0; i + 1 < cut.length; i++){ var s = cut[i + 1] - cut[i], end = i + 2 < cut.length; o.push(Math.round(s + (kind === "moya" ? (end ? add : 0) : add))); }
    return o;
  }
  /* 立体：a〜b を継ぎ目で分けた区間（継ぎ目は gap だけすき間＝目で見える） */
  function split(a, b, js, gap){
    var g = gap == null ? 6 : gap, cut = (js || []).filter(function(t){ return t > a + 1 && t < b - 1; }).sort(function(p, q){ return p - q; }), o = [], s = a;
    cut.forEach(function(t){ o.push([s, t - g / 2]); s = t + g / 2; }); o.push([s, b]); return o;
  }
  /* 伏図の継ぎ目の印（斜めの2本線＝継ぎ目）。fr.P は図面の座標→紙の座標 */
  function mark(fr, P, u, wMm){
    try {
      var c = fr.P(P), c2 = fr.P([P[0] + u[0] * 100, P[1] + u[1] * 100]), dx = c2[0] - c[0], dy = c2[1] - c[1], L = Math.hypot(dx, dy) || 1, ex = dx / L, ey = dy / L, nx = -ey, ny = ex;
      var h = Math.max(2.6, (wMm || 105) * fr.s * 0.85), k = h * 0.45, f = function(v){ return (Math.round(v * 100) / 100); }, s = "";
      [-0.9, 0.9].forEach(function(o){ var x0 = c[0] + ex * (o - k) - nx * h, y0 = c[1] + ey * (o - k) - ny * h, x1 = c[0] + ex * (o + k) + nx * h, y1 = c[1] + ey * (o + k) + ny * h;
        s += "<line class=\"fsTsugi987\" x1=\"" + f(x0) + "\" y1=\"" + f(y0) + "\" x2=\"" + f(x1) + "\" y2=\"" + f(y1) + "\" stroke=\"#111\" stroke-width=\"0.8\"/>"; });
      return s;
    } catch(e){ return ""; }
  }
  /* 火打梁（小屋）：外まわりの角ごとに1本（見積の「外周の角に1本」と同じ数）。角から530ずつの桁の芯の2点を結ぶ（芯々で約750）。
     入隅は家の中の側（前の壁の延長と次の壁の間）。立体・小屋伏図が使う */
  function hiuchi(P){
    var n = (P || []).length, o = []; if (n < 3) return o; var ar = 0; for (var i = 0; i < n; i++){ var p = P[i], q = P[(i + 1) % n]; ar += p[0] * q[1] - q[0] * p[1]; }
    for (var j = 0; j < n; j++){ var V = P[j], A0 = P[(j - 1 + n) % n], B0 = P[(j + 1) % n], li = Math.hypot(V[0] - A0[0], V[1] - A0[1]), lo = Math.hypot(B0[0] - V[0], B0[1] - V[1]); if (li < 1 || lo < 1) continue;
      var di = [(V[0] - A0[0]) / li, (V[1] - A0[1]) / li], dO = [(B0[0] - V[0]) / lo, (B0[1] - V[1]) / lo], cr = di[0] * dO[1] - di[1] * dO[0]; if (Math.abs(cr) < 0.3) continue;
      var cvx = (cr > 0) === (ar > 0), a = Math.min(530, li / 2, lo / 2);
      o.push({a: cvx ? [V[0] - di[0] * a, V[1] - di[1] * a] : [V[0] + di[0] * a, V[1] + di[1] * a], b: [V[0] + dO[0] * a, V[1] + dO[1] * a], cvx: cvx}); }
    return o;
  }
  window.TSUGI987 = {v: 987, SEG: SEG, ADD: ADD, pick: pick, dodai: dodai, keta: keta, moya: moya, pcs: pcs, split: split, mark: mark, hiuchi: hiuchi};
})();
