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
     grid＝その線の上の通り芯（CAD-1075）。返す：[{t: 継ぎ目, anc: アンカーの位置（決められない時 null）, bad: 決まり通りに置けなかった時 true}]
     CAD-1075（Fable・翔伍 12/11「見つけたところは全部直してほしい」）：
       前は、候補（柱の芯から350）が無いと「前の継ぎ目から3,850」に継いで、残りが 245mm の切れ端になったり、継ぎ目が1つ余分に増えたりしていた。
       ・どの材も 900 以上（MINPC。鎌継ぎ＋アンカー2本が入る長さ。Fable の線引き）
       ・継ぎ目の数は、4m材で足りるいちばん少ない数から試す（先の継ぎ目が置けなくなる時は、手前を選び直す）
       ・位置の候補は ①柱の芯から350（アンカーは柱の芯から200） ②通り芯から350（柱の無い土台。アンカーは通り芯から200・柱から150以上）
         ③柱から350以上離れた 10 きざみの所（アンカーは継ぎ目から150・柱から150以上）の順。どれも人通口・直交の土台の取り合いは避ける
       ・それでも決まらない時（柱が455おきに並ぶ・人通口が近い）だけ、柱から200以上離れた所に継いで bad を付ける（アンカーは KOZO.kiso が近くに探す。チェックに出す） */
  var MINPC = 900;
  function dodai(a, b, posts, avoid, grid){
    var L = b - a; if (!(L > SEG.dodai)) return [];
    var P = (posts || []).map(function(p){ return p - a; }), far = function(t){ return P.every(function(p){ return Math.abs(p - t) >= 200; }) && !(avoid && avoid(t + a)); };
    var ancOK = function(t){ return P.every(function(p){ return Math.abs(p - t) >= 150; }) && !(avoid && avoid(t + a)); };
    var inR = function(t){ return t >= MINPC - 0.5 && t <= L - MINPC + 0.5; }, seen = {}, C = [];
    var add = function(t, anc, bad){ var k = Math.round(t); if (seen[k] || !inR(t)) return; seen[k] = 1; C.push({t: t, anc: anc, bad: !!bad}); };
    var mk = function(src){ src.forEach(function(p){ [[p - 350, p - 200], [p + 350, p + 200]].forEach(function(q){ if (far(q[0]) && ancOK(q[1])) add(q[0], q[1]); }); }); };
    var plan = function(n){ var memo = {}, S = C.slice().sort(function(u, v){ return (u.bad ? 1 : 0) - (v.bad ? 1 : 0) || v.t - u.t; }), go = function(cur, left){ if (L - cur <= SEG.dodai + 0.5) return []; if (left <= 0) return null; var k = Math.round(cur) + "|" + left; if (memo[k] !== undefined) return memo[k];
        var r = null; for (var i = 0; i < S.length && !r; i++){ var c = S[i]; if (c.t < cur + MINPC - 0.5 || c.t > cur + SEG.dodai + 0.5) continue; var rest = go(c.t, left - 1); if (rest) r = [c].concat(rest); }
        memo[k] = r; return r; }; return go(0, n); };
    var nMin = Math.max(1, Math.ceil((L - 0.5) / SEG.dodai) - 1), tiers = [function(){ mk(P); }, function(){ mk((grid || []).map(function(v){ return v - a; })); },
      function(){ for (var t = Math.ceil(MINPC / 10) * 10; t <= L - MINPC + 0.5; t += 10) if (far(t) && P.every(function(p){ return Math.abs(p - t) >= 350; })){ if (ancOK(t + 150)) add(t, t + 150); else if (ancOK(t - 150)) add(t, t - 150); } }];   /* ③は柱から350以上（柱の横200のアンカーの場所を空けておく） */
    var r = null, n, ti;
    for (n = nMin; n <= nMin + 1 && !r; n++){ C = []; seen = {}; for (ti = 0; ti < tiers.length && !r; ti++){ tiers[ti](); r = plan(n); } }
    if (!r){ for (var t2 = Math.ceil(MINPC / 50) * 50; t2 <= L - MINPC + 0.5; t2 += 50) if (far(t2)) add(t2, null, true); for (n = nMin; n <= nMin + 2 && !r; n++) r = plan(n); }
    if (!r){ r = []; for (var cur = 0, g = 0; L - cur > SEG.dodai + 0.5 && g < 40; g++){ cur = Math.min(cur + SEG.dodai, Math.max(cur + 1, L - MINPC)); r.push({t: cur, anc: null, bad: true}); } }
    return r.map(function(c){ return {t: a + c.t, anc: c.anc == null ? null : a + c.anc, bad: !!c.bad}; });
  }
  /* 平行な材の継ぎ目をそろえない：向き（"x"＝x が変わる線）ごとに、使った継ぎ目の座標と、その材の通り（c）。near＝となりの材とみる通りの間（母屋は1,000＝となりの段だけ） */
  function stagger(near){ var U = {x: [], y: []}, N = near || Infinity; return {bad: function(ax, v, c){ return (U[ax] || []).some(function(u){ return Math.abs(u.v - v) < 455 && Math.abs(u.c - c) <= N; }); }, add: function(ax, v, c){ (U[ax] = U[ax] || []).push({v: v, c: c}); }}; }
  /* 桁（外まわり）：framePos() の外周の壁（kind e）ごと。柱（postT）の真上 */
  /* CAD-1198：1本の線の継ぎ目を、基準の向き（fwd）とその逆の両方で決めて、良い方を使う。
     良い順＝となりとそろう継ぎ目が少ない → 材の本数が少ない → 材（3m・4m）の合計が短い。同じなら基準の向き。
     前は描いた向きにだけ決めていたので、同じ家でも描き方で本数が変わった（桁 9本⇄8本） */
  function stock1198(l){ return l <= 3000 ? 3000 : l <= 4000 ? 4000 : 6000; }
  function pick2(L, cands, seg, badAt, kind, rev0){
    var one = function(rev){
      var c = rev ? (cands || []).map(function(t){ return L - t; }) : cands, bad = badAt ? function(t){ return badAt(rev ? L - t : t); } : null;
      var js = pick(L, c, seg, bad); if (rev) js = js.map(function(t){ return L - t; }).sort(function(p, q){ return p - q; });
      var pc = pcs(0, L, js, kind, false), st = 0; pc.forEach(function(v){ st += stock1198(v); });
      return {js: js, key: [badAt ? js.filter(badAt).length : 0, pc.length, st]};
    };
    var A = one(!!rev0), B = one(!rev0);
    for (var k = 0; k < 3; k++){ if (B.key[k] < A.key[k]) return B.js; if (B.key[k] > A.key[k]) break; }
    return A.js;
  }
  function muki1198(){ try { return window.MUKI1198 ? MUKI1198.ie() : {fx: 1, fy: 1}; } catch(e){ return {fx: 1, fy: 1}; } }
  /* 土台：両方の向きで決めて良い方（決まり通りに置けない継ぎ目が少ない → 継ぎ目が少ない → 材の合計が短い。同じなら基準の向き。rev0＝基準は b の側から） */
  function dodai2(a, b, posts, avoid, grid, rev0){
    var fw = function(){ return dodai(a, b, posts, avoid, grid); };
    var bk = function(){ return dodai(-b, -a, (posts || []).map(function(p){ return -p; }), avoid ? function(t){ return avoid(-t); } : null, (grid || []).map(function(v){ return -v; }).reverse())
      .map(function(q){ return {t: -q.t, anc: q.anc == null ? null : -q.anc, bad: q.bad}; }).sort(function(p, q){ return p.t - q.t; }); };
    var key = function(r){ var st = 0; pcs(a, b, r.map(function(q){ return q.t; }), "dodai", false).forEach(function(v){ st += stock1198(v); }); return [r.filter(function(q){ return q.bad; }).length, r.length, st]; };
    var A = rev0 ? bk() : fw(), B = rev0 ? fw() : bk(), ka = key(A), kb = key(B);
    for (var k = 0; k < 3; k++){ if (kb[k] < ka[k]) return B; if (kb[k] > ka[k]) break; }
    return A;
  }
  /* 桁（外まわり）：framePos() の外周の壁（kind e）ごと。柱（postT）の真上。
     CAD-1198：決める順番は、描いた順でなく家の形から（数える向きの基準の側から）。1本ごとに両方の向きで決めて良い方 */
  function keta(F){
    var out = {}, st = stagger(), M = muki1198(), E = [];
    ((F && F.runs) || []).forEach(function(r, ri){
      if (r.kind !== "e" || !(r.L > SEG.keta)) return;
      var ax = Math.abs(r.ux) > 0.99 ? "x" : Math.abs(r.uy) > 0.99 ? "y" : "", f = ax === "x" ? M.fx : ax === "y" ? M.fy : 1, g = ax === "x" ? M.fy : ax === "y" ? M.fx : 1;
      var cc = ax === "x" ? r.ay : r.ax, s0 = ax === "x" ? Math.min(f * r.ax, f * r.bx) : ax === "y" ? Math.min(f * r.ay, f * r.by) : ri;
      E.push({r: r, ri: ri, ax: ax, cc: cc, rank: [ax === "x" ? 0 : ax === "y" ? 1 : 2, ax ? g * cc : ri, s0], rev: ax ? ((ax === "x" ? r.ux : r.uy) * f < 0) : false});
    });
    E.sort(function(p, q){ for (var k = 0; k < 3; k++){ if (Math.abs(p.rank[k] - q.rank[k]) > 0.5) return p.rank[k] - q.rank[k]; } return p.ri - q.ri; });
    /* 決める順で結果が変わる（先に決めた材の継ぎ目を、あとの材がよける）ので、基準の順と その逆の順の両方でやって、全体で良い方を使う */
    var run = function(list){ var o = {}, st = stagger(), nb = 0, np = 0, ns = 0;
      list.forEach(function(e){
        var r = e.r, ax = e.ax, co = function(t){ return ax === "x" ? r.ax + r.ux * t : r.ay + r.uy * t; }, badAt = ax ? function(t){ return st.bad(ax, co(t), e.cc); } : null;
        var js = pick2(r.L, (r.postT || []).filter(function(t){ return t > 1 && t < r.L - 1; }), SEG.keta, badAt, "keta", e.rev);
        if (badAt) nb += js.filter(badAt).length; pcs(0, r.L, js, "keta", false).forEach(function(v){ np++; ns += stock1198(v); });
        js.forEach(function(t){ if (ax) st.add(ax, co(t), e.cc); }); o[e.ri] = js;
      });
      return {out: o, key: [nb, np, ns]}; };
    return better1198(run(E), E.length > 1 ? run(E.slice().reverse()) : null);
  }
  function better1198(A, B){ if (!B) return A.out; for (var k = 0; k < A.key.length; k++){ if (B.key[k] < A.key[k]) return B.out; if (B.key[k] > A.key[k]) break; } return A.out; }
  /* 母屋・棟木：KOYA985.calc() の mem ごと。小屋束の真上。KC に覚えておく（KC は KOYA985 が覚えている） */
  function moya(KC){
    if (!KC || !KC.ok) return [];
    if (KC.__j987) return KC.__j987;
    var st = stagger(1000), out = [], M = (KC.muki && isFinite(KC.muki.fx)) ? KC.muki : muki1198();
    /* CAD-1198：棟木が先。あとは軒に近い段から、同じ段は家の形から決めた順（描いた順・屋根の面の順に頼らない）。1本ごとに両方の向きで決めて良い方 */
    var E = KC.mem.map(function(m, i){ var dx = m.b[0] - m.a[0], dy = m.b[1] - m.a[1], L = Math.hypot(dx, dy), ux = L ? dx / L : 0, uy = L ? dy / L : 0, ax = Math.abs(ux) > 0.99 ? "x" : Math.abs(uy) > 0.99 ? "y" : "";
      var f = ax === "x" ? M.fx : ax === "y" ? M.fy : 1, g = ax === "x" ? M.fy : ax === "y" ? M.fx : 1, cc = ax === "x" ? m.a[1] : m.a[0], s0 = ax === "x" ? Math.min(f * m.a[0], f * m.b[0]) : ax === "y" ? Math.min(f * m.a[1], f * m.b[1]) : i;
      return {m: m, i: i, L: L, ux: ux, uy: uy, ax: ax, cc: cc, rank: [m.top ? 0 : 1, +m.k || 0, ax === "x" ? 0 : ax === "y" ? 1 : 2, ax ? g * cc : i, s0], rev: ax ? ((ax === "x" ? ux : uy) * f < 0) : false}; });
    E.sort(function(p, q){ for (var k = 0; k < 5; k++){ if (Math.abs(p.rank[k] - q.rank[k]) > 0.5) return p.rank[k] - q.rank[k]; } return p.i - q.i; });
    /* 決める順：棟木のあと、軒に近い段から／棟に近い段から の両方でやって、全体で良い方（そろう継ぎ目が少ない → 本数が少ない → 材の合計が短い） */
    var run = function(list){ var o = [], st = stagger(1000), nb = 0, np = 0, ns = 0;
      list.forEach(function(e){
        var m = e.m, i = e.i, L = e.L, ux = e.ux, uy = e.uy, ax = e.ax; o[i] = [];
        /* CAD-1210：梁の間に掛ける母屋（大入れ蟻掛け。KOYA985 の m.kake）は、継がない。支え（小屋梁・飛び梁・内部の桁）ごとに切る＝切る所を継ぎ目の代わりに返す（印 kake。重なりの見込みは足さない） */
        if (m.kake){ var ck = [];
          KC.tsuka.forEach(function(t){ var s = (t.x - m.a[0]) * ux + (t.y - m.a[1]) * uy, d = Math.abs((t.x - m.a[0]) * uy - (t.y - m.a[1]) * ux); if (d < 30 && s > 30 && s < L - 30) ck.push(Math.round(s)); });
          ck.sort(function(p, q){ return p - q; }); ck = ck.filter(function(v, j){ return !j || v - ck[j - 1] > 30; }); ck.kake = true; o[i] = ck;
          pcs(0, L, ck, "moyaK", false).forEach(function(v){ np++; ns += stock1198(v); }); return; }
        if (!(L > SEG.moya)){ np++; ns += stock1198(L); return; }
        var cands = [];
        KC.tsuka.forEach(function(t){ var s = (t.x - m.a[0]) * ux + (t.y - m.a[1]) * uy, d = Math.abs((t.x - m.a[0]) * uy - (t.y - m.a[1]) * ux); if (d < 30 && s > 1 && s < L - 1) cands.push(s); });
        var co = function(s){ return ax === "x" ? m.a[0] + ux * s : m.a[1] + uy * s; }, badAt = ax ? function(s){ return st.bad(ax, co(s), e.cc); } : null;
        o[i] = pick2(L, cands, SEG.moya, badAt, "moya", e.rev);
        if (badAt) nb += o[i].filter(badAt).length; pcs(0, L, o[i], "moya", false).forEach(function(v){ np++; ns += stock1198(v); });
        o[i].forEach(function(s){ if (ax) st.add(ax, co(s), e.cc); });
      });
      return {out: o, key: [nb, np, ns]}; };
    var tops = E.filter(function(e){ return e.m.top; }), rest = E.filter(function(e){ return !e.m.top; });
    out = better1198(run(E), rest.length > 1 ? run(tops.concat(rest.slice().reverse())) : null);
    KC.__j987 = out; return out;
  }
  /* 見積の材の長さ：a〜b を継ぎ目 js（絶対の位置）で切った長さ。kind ごとの見込み（プレカットは見込みなし） */
  function pcs(a, b, js, kind, precut){
    var cut = [a].concat((js || []).filter(function(t){ return t > a + 1 && t < b - 1; }).sort(function(p, q){ return p - q; }), [b]), add = precut ? 0 : ADD[kind] || 0, o = [];
    /* CAD-1198：母屋は、継ぎ目の重なり（150）を継ぎ目ごとに片方の材に足す。前は「線の始めの側の材」に足していて、線の向き（描き方で変わる）で材の長さが変わった。
       始めの側に足す・終わりの側に足す の両方を作って、買う材（3m・4m）の合計が短い方 → いちばん長い材が短い方 → 並べた長さの小さい方。線の向きに頼らない */
    if (kind === "moya" && add && cut.length > 2){
      var A = [], B = [], key = function(l){ var st = 0, mx = 0; l.forEach(function(v){ st += stock1198(v); if (v > mx) mx = v; }); return [st, mx, l.slice().sort(function(p, q){ return p - q; }).join(",")]; };
      for (var j = 0; j + 1 < cut.length; j++){ var sj = cut[j + 1] - cut[j]; A.push(Math.round(sj + (j + 2 < cut.length ? add : 0))); B.push(Math.round(sj + (j > 0 ? add : 0))); }
      var ka = key(A), kb = key(B); return (kb[0] < ka[0] || (kb[0] === ka[0] && (kb[1] < ka[1] || (kb[1] === ka[1] && kb[2] < ka[2])))) ? B : A;
    }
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
      if (Math.abs(cr) < 0.99) continue;   /* CAD-1211：火打梁は直角の角だけ（斜めの外壁の角には入れない） */
      var cvx = (cr > 0) === (ar > 0), a = Math.min(530, li / 2, lo / 2);
      o.push({a: cvx ? [V[0] - di[0] * a, V[1] - di[1] * a] : [V[0] + di[0] * a, V[1] + di[1] * a], b: [V[0] + dO[0] * a, V[1] + dO[1] * a], cvx: cvx}); }
    return o;
  }
  window.TSUGI987 = {v: 987, SEG: SEG, ADD: ADD, pick: pick, dodai: dodai, dodai2: dodai2, keta: keta, moya: moya, pcs: pcs, split: split, mark: mark, hiuchi: hiuchi};
})();
