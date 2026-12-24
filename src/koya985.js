// @block koya985
/* ===== CAD-985：小屋組の並び（小屋梁・飛び梁・小屋束）を1か所で決める（翔伍 12/08） =====
   「小屋梁の間隔が飛びすぎて、棟上げの時に母屋・母屋束を組めない」「寄棟の隅は飛び梁で束を受ける」
   決まり：
   ・小屋梁は 910 の格子の上に、1,820 以内ごと（妻の端から。最後の間が 455 未満にならない様に、1つ手前の格子へ）＝ pos()
   ・母屋（910ごと）と棟木には、小屋梁と交わる所すべてに小屋束。端（隅木・谷の所）にも束。束と束の間が 1,820 を超える所は、910 の格子に束を足す
   ・束の下は「小屋梁・外まわりの桁・屋根を受ける通りの内部の桁」のどれか。どれも無い束（寄棟の隅・小屋梁と平行な母屋）は、飛び梁で受ける：
     飛び梁＝小屋梁と直交（棟と平行）に、束をはさむ支え（外まわりの桁・小屋梁）から支えまで
   ・形は屋根の面（ROOF973.res）、小屋梁は KOZO.koya()（小屋伏図・見積と同じ）。KOZO が使えない家は、短い向きに同じ決まりで
   使うところ：立体の小屋組（kt980）・小屋伏図（fsKoya）・見積（寄棟の小屋束の本数・飛び梁） */
(function(){
  "use strict";
  if (window.KOYA985) return;
  var GP = 910, MAXS = 1820, TOL = 60, CACHE = null, TMIN = 30;   /* TMIN：これより短い束は立てない（束にならない） */
  /* 小屋梁の位置（0〜D の中、妻の端からの距離） */
  function pos(D, mx){
    mx = Math.min(MAXS, +mx || MAXS); var st = Math.min(GP, mx), J = Math.max(1, Math.floor(mx / st + 1e-9)), out = [], p = 0;
    for (var it = 0; it < 400 && D - p > mx + 1; it++){ var j = J; while (j > 1 && D - (p + j * st) < 455) j--; p += j * st; out.push(p); }
    return out;
  }
  function inPoly(P, x, y){ var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++){ var a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function segD(p, a, b){ var dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, u = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0; return Math.hypot(p[0] - a[0] - dx * u, p[1] - a[1] - dy * u); }
  /* 多角形 P と、m・p＝t の線が重なる所（線に沿う向き e＝(−m1, m0)）。kt980 の clipLine と同じ */
  function clipLine(P, m, t){
    var e = [-m[1], m[0]], ss = [];
    for (var i = 0; i < P.length; i++){ var a = P[i], b = P[(i + 1) % P.length], fa = m[0] * a[0] + m[1] * a[1] - t, fb = m[0] * b[0] + m[1] * b[1] - t;
      if ((fa < 0) !== (fb < 0)){ var u = fa / (fa - fb), x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u; ss.push(e[0] * x + e[1] * y); } }
    ss.sort(function(p, q){ return p - q; }); var out = [];
    for (var j = 0; j + 1 < ss.length; j += 2) if (ss[j + 1] - ss[j] > 30) out.push([[m[0] * t + e[0] * ss[j], m[1] * t + e[1] * ss[j]], [m[0] * t + e[0] * ss[j + 1], m[1] * t + e[1] * ss[j + 1]]]);
    return out;
  }
  /* CAD-1198：外形の線の真上（高い側の壁の上の母屋など）も「中」に数える。前は、上・左の辺の上は中、下・右の辺の上は外、になっていて、
     片流れの高い側を下にした家だけ、壁の上の母屋に束が立たなかった（同じ家を180°回して描くと、母屋の継ぎ目が変わった） */
  function onEdge1198(P, x, y){ for (var i = 0; i < P.length; i++) if (segD([x, y], P[i], P[(i + 1) % P.length]) < 1) return true; return false; }
  /* 線分 A→B が外形の中にある区間（A からの距離） */
  function inside(P, A, B){
    var dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy); if (L < 1) return [];
    var ts = [0, L]; for (var i = 0; i < P.length; i++){ var a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
      var u = ((a[0] - A[0]) * ey - (a[1] - A[1]) * ex) / den, v = ((a[0] - A[0]) * dy - (a[1] - A[1]) * dx) / den; if (u > 0 && u < 1 && v >= -1e-9 && v <= 1 + 1e-9) ts.push(u * L); }
    ts.sort(function(p, q){ return p - q; }); var iv = [];
    for (var k = 0; k + 1 < ts.length; k++){ var m = (ts[k] + ts[k + 1]) / 2; if (ts[k + 1] - ts[k] > 1 && (inPoly(P, A[0] + dx / L * m, A[1] + dy / L * m) || onEdge1198(P, A[0] + dx / L * m, A[1] + dy / L * m))){ var last = iv[iv.length - 1]; if (last && ts[k] <= last[1] + 1) last[1] = ts[k + 1]; else iv.push([ts[k], ts[k + 1]]); } }
    return iv;
  }
  function calc(){
    var R = window.ROOF973, RR = null, KY = null;
    try { RR = R && R.res ? R.res() : null; } catch(e){ RR = null; }
    if (!RR || !RR.ok || !RR.faces || !RR.faces.length) return {ok: false, why: "屋根の形がありません"};
    try { KY = (window.KOZO && KOZO.koya) ? KOZO.koya() : null; } catch(e){ KY = null; }
    var moyaP = +S.moyaP || 910, mk1198 = {fx: 1, fy: 1}; try { if (window.MUKI1198) mk1198 = MUKI1198.ie(); } catch(e){}
    var key = [moyaP, +S.hari || 180, +S.hariP || 1820, mk1198.fx, mk1198.fy, +S.moya || 105, osame1210()].join(",");
    if (CACHE && CACHE.RR === RR && CACHE.KY === KY && CACHE.key === key) return CACHE.val;
    var val; try { val = calc1(RR, KY, moyaP); } catch(e){ val = {ok: false, why: String(e && e.message || e)}; }
    CACHE = {RR: RR, KY: KY, key: key, val: val}; return val;
  }
  function calc1(RR, KY, moyaP){
    var P = (RR.P0 || RR.P || []).map(function(q){ return [q[0], q[1]]; }); if (P.length < 3) return {ok: false, why: "外形がありません"};
    var xs = P.map(function(q){ return q[0]; }), ys = P.map(function(q){ return q[1]; }), bb = {x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), y0: Math.min.apply(null, ys), y1: Math.max.apply(null, ys)};
    var base = +S.hari || 180, beams = [], bc, src;
    /* CAD-1198：数える向き（家の形から。鏡に映して描いた家でも、梁・束が同じ場所に来る様に） */
    var MK = {fx: 1, fy: 1}; try { MK = (KY && KY.muki) || (window.MUKI1198 ? MUKI1198.ie() : MK); } catch(e){}
    /* 小屋梁：bc＝梁が「x＝一定」の線（梁は y の向きに掛かる）なら "x" */
    if (KY && KY.ok && KY.beams && KY.beams.length){ src = "KOZO"; bc = KY.axis === "y" ? "x" : "y";
      KY.beams.forEach(function(B){ (B.spans || []).forEach(function(q){ var a = bc === "x" ? [B.c, q.a] : [q.a, B.c], b = bc === "x" ? [B.c, q.b] : [q.b, B.c]; beams.push({a: a, b: b, h: q.h || base, c: B.c, lo: q.a, hi: q.b}); }); });
    } else { src = "rule"; var lxx = bb.x1 - bb.x0 >= bb.y1 - bb.y0; bc = lxx ? "x" : "y";   /* 長い向きに並べる＝梁は短い向きに掛かる */
      var o = lxx ? bb.x0 : bb.y0, D = lxx ? bb.x1 - bb.x0 : bb.y1 - bb.y0;
      var PS1198 = pos(D, +S.hariP); if ((lxx ? MK.fx : MK.fy) < 0) PS1198 = PS1198.map(function(v){ return D - v; }).reverse();
      PS1198.forEach(function(p){ var c = o + p, mv = bc === "x" ? [1, 0] : [0, 1], sA = clipLine(P, mv, c - 0.5), sB = clipLine(P, mv, c + 0.5), both = [];   /* CAD-1198：入隅の辺の真上の梁は、線の両側とも家の中の所だけ（KOZO.koya と同じ決まり） */
        sA.forEach(function(q){ sB.forEach(function(w){ var k = bc === "x" ? 1 : 0, a0 = Math.max(Math.min(q[0][k], q[1][k]), Math.min(w[0][k], w[1][k])), b0 = Math.min(Math.max(q[0][k], q[1][k]), Math.max(w[0][k], w[1][k])); if (b0 - a0 > 30) both.push(bc === "x" ? [[c, a0], [c, b0]] : [[a0, c], [b0, c]]); }); });
        both.forEach(function(sg){ var lo = bc === "x" ? sg[0][1] : sg[0][0], hi = bc === "x" ? sg[1][1] : sg[1][0]; beams.push({a: sg[0], b: sg[1], h: base, c: c, lo: Math.min(lo, hi), hi: Math.max(lo, hi)}); }); });
    }
    /* 屋根を受ける通り（内部の桁。平屋は端から端まで、2階建は2階の壁の所だけ）も、束の下の支え＝桁と同じ */
    var tori = [];
    if (KY && KY.ok && KY.lines) KY.lines.forEach(function(l){ var bx = KY.bax === "x";
      if (KY.two) (l.cov || []).forEach(function(v){ tori.push(bx ? [[v[0], l.c], [v[1], l.c]] : [[l.c, v[0]], [l.c, v[1]]]); });
      else clipLine(P, bx ? [0, 1] : [1, 0], l.c).forEach(function(sg){ tori.push(sg); }); });
    var onBeam = function(p){ for (var i = 0; i < beams.length; i++) if (segD(p, beams[i].a, beams[i].b) < TOL) return true; return false; };
    var onWall = function(p){ for (var i = 0; i < P.length; i++) if (segD(p, P[i], P[(i + 1) % P.length]) < TOL) return true; for (var j = 0; j < tori.length; j++) if (segD(p, tori[j][0], tori[j][1]) < TOL) return true; return false; };
    /* 母屋（面ごと：桁の通りから moyaP ごと。棟の近く200は棟木にまかせる）＝立体の母屋と同じ線 */
    var mem = [];
    /* CAD-1209（翔伍 12/24「通り芯にあわせる」）：屋根の流れが1つの向きだけの家（片流れ・切妻・棟違い）は、母屋を通り芯に合わせる。
       通り芯＝外形の端（左上）から moyaP ごとの格子（柱の割り付け・図面の通り芯 KOZO.tori と同じ）。母屋の両端の束が、妻の壁の柱の真上に来る。
       軒の桁から最初の母屋までは moyaP より短くなる事がある（確認の家：梁間 7,735 で 455）。桁に近すぎる線（EMIN より近い）には置かない。
       寄棟など流れが2方向ある家は、母屋を同じ高さで四角く回すので、今まで通り軒の桁から moyaP ごと（面ごとに格子へ寄せると、隅で高さが合わなくなる）。
       d＝軒の桁からの水平の距離。k＝軒から何本目か（継ぎ目をずらす順に使う） */
    var EMIN = 150, oneAx = moyaP > 0 && RR.faces.length > 0 && (RR.faces.every(function(f){ return Math.abs(f.n[0]) < 0.01; }) || RR.faces.every(function(f){ return Math.abs(f.n[1]) < 0.01; }));
    RR.faces.forEach(function(f, fi){ var P2 = f.poly.map(function(q){ return [q[0], q[1]]; }), upv = [-f.n[0], -f.n[1]], uMax = Math.max.apply(null, P2.map(function(q){ return upv[0] * q[0] + upv[1] * q[1]; })), ds = [];
      if (oneAx){ var g0 = upv[0] * bb.x0 + upv[1] * bb.y0; for (var v = g0 + Math.ceil((f.c + EMIN - g0) / moyaP - 1e-9) * moyaP; v < uMax - 200; v += moyaP) ds.push(v - f.c); }
      else for (var k = 1; f.c + k * moyaP < uMax - 200; k++) ds.push(k * moyaP);
      ds.forEach(function(d, i){ clipLine(P2, upv, f.c + d).forEach(function(sg){ if (!inside(P, sg[0], sg[1]).length) return;   /* 壁の外（屋根の出の中）だけを通る線には置かない */
        mem.push({a: sg[0], b: sg[1], k: i + 1, d: d, f: fi, top: false, zs: RR.href + d * f.s}); }); }); });
    /* CAD-1208（Opus 12/23 の点検「片流れの棟木が、壁の芯から300外に浮いている。高い側の壁の真上に垂木を受ける材が無い」。翔伍 12/18「棟の母屋を忘れない」）：
       片流れの水上の線（mizu）は「屋根の出の先」なので、そこには材を置かない。垂木を受ける材は、その下の「高い側の壁の線の上」に置く（見積 roof().ms の top と同じ場所。束は壁の桁の上に立つ）。
       その壁の線に、ふつうの母屋（910ごと）がもう通っている時は足さない（二重にしない）。壁が見つからない時も足さない（外に浮いた材は作らない）。棟（mune）は今まで通り */
    (RR.lines || []).forEach(function(l){
      if (l.k === "mune"){ mem.push({a: [l.a[0], l.a[1]], b: [l.b[0], l.b[1]], k: 0, top: true, zs: Math.max(l.a[2], l.b[2])}); return; }
      if (l.k !== "mizu") return;
      var A = [l.a[0], l.a[1]], B = [l.b[0], l.b[1]], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 100) return;
      var ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], f = null, fi = -1;
      RR.faces.forEach(function(g, i){ if (f) return; var z = function(x, y){ return RR.href + ((-g.n[0]) * x + (-g.n[1]) * y - g.c) * g.s; }; if (Math.abs(z(A[0], A[1]) - l.a[2]) > 3 || Math.abs(z(B[0], B[1]) - l.b[2]) > 3) return;
        var Pg = g.poly.map(function(q){ return [q[0], q[1]]; }), dm = Infinity; for (var j = 0; j < Pg.length; j++) dm = Math.min(dm, segD(mid, Pg[j], Pg[(j + 1) % Pg.length])); if (dm < 5){ f = g; fi = i; } });
      if (!f) return;
      var dn = [f.n[0], f.n[1]], best = null;   /* dn＝水下の向き */
      for (var i = 0; i < P.length; i++){ var p = P[i], q = P[(i + 1) % P.length], el = Math.hypot(q[0] - p[0], q[1] - p[1]); if (el < 300) continue;
        if (Math.abs(ux * (q[1] - p[1]) - uy * (q[0] - p[0])) / el > 0.02) continue;
        var off = ((p[0] + q[0]) / 2 - A[0]) * dn[0] + ((p[1] + q[1]) / 2 - A[1]) * dn[1]; if (off < 1 || off > 1500) continue;
        var s0 = (p[0] - A[0]) * ux + (p[1] - A[1]) * uy, s1 = (q[0] - A[0]) * ux + (q[1] - A[1]) * uy, w0 = Math.min(s0, s1), w1 = Math.max(s0, s1); if (Math.min(L, w1) - Math.max(0, w0) < 300) continue;
        if (!best || off < best.off) best = {off: off, w0: w0, w1: w1}; }
      if (!best) return;
      var t0 = Math.min(0, best.w0), t1 = Math.max(L, best.w1), pa = [A[0] + ux * t0 + dn[0] * best.off, A[1] + uy * t0 + dn[1] * best.off], pb = [A[0] + ux * t1 + dn[0] * best.off, A[1] + uy * t1 + dn[1] * best.off];
      var dup = mem.some(function(m){ if (m.top || m.f !== fi) return false; var d0 = Math.abs((m.a[0] - pa[0]) * uy - (m.a[1] - pa[1]) * ux); if (d0 > 200) return false;
        var m0 = (m.a[0] - pa[0]) * ux + (m.a[1] - pa[1]) * uy, m1 = (m.b[0] - pa[0]) * ux + (m.b[1] - pa[1]) * uy, LL = t1 - t0; return Math.min(LL, Math.max(m0, m1)) - Math.max(0, Math.min(m0, m1)) >= LL * 0.95; });
      if (dup) return;
      mem.push({a: pa, b: pb, k: 0, top: true, zs: RR.href + ((-f.n[0]) * pa[0] + (-f.n[1]) * pa[1] - f.c) * f.s});
    });
    /* 束：母屋ごとに、外形の中の区間の両端＋小屋梁と交わる所＋間が1,820を超える所に格子で足す */
    var TS = {}, addT = function(p, m){ var kk = Math.round(p[0] / 5) + "," + Math.round(p[1] / 5), t = TS[kk]; if (!t){ t = TS[kk] = {x: p[0], y: p[1], zs: m.zs, k: m.k, top: m.top, f: m.f}; } else if (m.zs > t.zs){ t.zs = m.zs; t.k = m.k; t.top = m.top; t.f = m.f; } };
    mem.forEach(function(m){
      var dx = m.b[0] - m.a[0], dy = m.b[1] - m.a[1], L = Math.hypot(dx, dy); if (L < 100) return; var ux = dx / L, uy = dy / L, ax = Math.abs(ux) > 0.999 ? "x" : Math.abs(uy) > 0.999 ? "y" : "";
      var at = function(t){ return [m.a[0] + ux * t, m.a[1] + uy * t]; }, gO = ax === "x" ? bb.x0 : ax === "y" ? bb.y0 : 0, coord = function(t){ return ax === "x" ? m.a[0] + ux * t : ax === "y" ? m.a[1] + uy * t : t; }, tOf = function(c){ return ax === "x" ? (c - m.a[0]) / ux : ax === "y" ? (c - m.a[1]) / uy : c; };
      inside(P, m.a, m.b).forEach(function(iv){
        var ts = [iv[0], iv[1]];
        beams.forEach(function(B){ var ex = B.b[0] - B.a[0], ey = B.b[1] - B.a[1], den = ux * ey - uy * ex; if (Math.abs(den) < 1e-6) return;
          var t = ((B.a[0] - m.a[0]) * ey - (B.a[1] - m.a[1]) * ex) / den, s = ((B.a[0] - m.a[0]) * uy - (B.a[1] - m.a[1]) * ux) / den; if (t > iv[0] - 1 && t < iv[1] + 1 && s > -0.02 && s < 1.02) ts.push(Math.max(iv[0], Math.min(iv[1], t))); });
        var cs = ts.map(coord).sort(function(p, q){ return p - q; }), u = [];
        cs.forEach(function(c){ if (!u.length || Math.abs(c - u[u.length - 1]) > 30) u.push(c); });
        var all = u.slice();
        var rv1198 = (ax === "x" ? MK.fx : ax === "y" ? MK.fy : 1) < 0;   /* 束を足していく向き：家の形から決めた手前の側から */
        for (var i = 0; i + 1 < u.length; i++){ var cur = rv1198 ? u[i + 1] : u[i], b = rv1198 ? u[i] : u[i + 1];
          for (var it = 0; it < 60 && Math.abs(b - cur) > MAXS + 1; it++){ var sg = b > cur ? 1 : -1, g = sg > 0 ? gO + Math.floor((cur + MAXS + 1e-6 - gO) / GP) * GP : gO + Math.ceil((cur - MAXS - 1e-6 - gO) / GP) * GP;
            if (ax && Math.abs(b - g) < 455 && Math.abs(g - sg * GP - cur) > 1 && (g - sg * GP - cur) * sg > 0) g -= sg * GP;
            if (!ax || (g - cur) * sg <= 1) g = cur + sg * MAXS; all.push(g); cur = g; } }
        all.forEach(function(c){ addT(at(tOf(c)), m); });
      });
    });
    var tsuka = Object.keys(TS).map(function(k){ var t = TS[k], p = [t.x, t.y]; t.on = onBeam(p) ? "beam" : onWall(p) ? "wall" : ""; return t; });
    /* CAD-1209：束の長さは、屋根の高さからじかに決める（見積・矩計図と同じ決まり：母屋の天＝垂木の下、小屋梁・桁の天＝軒の桁の天 → 束＝軒からの上がり − 母屋のせい）。
       前は roof().ms の表を「軒から何本目」で引いていた（母屋を通り芯に合わせると、左右の流れで軒からの距離が変わるので、表では引けない）。
       束を立てない所（翔伍 12/24「B：束なしで母屋を梁に直接乗せる」）：束が TMIN より短くなる所。
       ・長さが 0 以下＝母屋が梁に当たる → 当たる分（kaki）だけ母屋の下を欠いて、梁・桁に直接乗せる
       ・0〜TMIN＝束にならない短さ → 飼い木（kai）で調整して直接乗せる */
    var MS = +S.moya || 105;
    tsuka.forEach(function(t){ t.L0 = t.zs - RR.href - MS; });   /* 桁の天から数えた長さ（納め方を入れる前）。納め方は、束の下が何か（小屋梁・飛び梁・壁）が決まってから＝下の飛び梁の後 */
    /* 飛び梁：下に何も無い束を、小屋梁と直交の向きに、両側の支え（外まわりの桁・小屋梁）から支えまで */
    var tobi = [], seen = {};
    tsuka.forEach(function(t){ if (t.on) return;
      var c = bc === "x" ? t.y : t.x, s0 = bc === "x" ? t.x : t.y, iv = clipLine(P, bc === "x" ? [0, 1] : [1, 0], c), hit = null;
      iv.forEach(function(sg){ var a = bc === "x" ? sg[0][0] : sg[0][1], b = bc === "x" ? sg[1][0] : sg[1][1], lo = Math.min(a, b), hi = Math.max(a, b); if (s0 >= lo - 1 && s0 <= hi + 1) hit = [lo, hi]; });
      if (!hit) return; var sup = [hit[0], hit[1]];
      beams.forEach(function(B){ if (B.c > hit[0] + 1 && B.c < hit[1] - 1 && c >= B.lo - TOL && c <= B.hi + TOL) sup.push(B.c); });
      var lo2 = -Infinity, hi2 = Infinity; sup.forEach(function(v){ if (v <= s0 + 1 && v > lo2) lo2 = v; if (v >= s0 - 1 && v < hi2) hi2 = v; });
      if (!isFinite(lo2) || !isFinite(hi2) || hi2 - lo2 < 100){ t.on = "beam"; return; }
      var kk = Math.round(c) + ":" + Math.round(lo2) + ":" + Math.round(hi2); t.on = "tobi";
      if (seen[kk]) return; seen[kk] = 1; var Lg = hi2 - lo2, h = Lg > 2730 ? Math.max(base, (KY && KY.maxH) || base) : base;
      tobi.push({a: bc === "x" ? [lo2, c] : [c, lo2], b: bc === "x" ? [hi2, c] : [c, hi2], c: c, lo: lo2, hi: hi2, L: Lg, h: h});
    });
    /* CAD-1210：飛び梁の上を通る母屋が、飛び梁に当たる所（桁の天からの長さが 0 以下）も「乗せる所」に数える。
       束の点は「母屋×小屋梁」と決まった所だけなので、ゆるい寄棟で、母屋が別の束のための飛び梁（の端）をまたぐ所が抜けていた（立体では母屋が飛び梁に食い込むのに、欠く・掛けるの数に入らない＝網 H5k）。
       当たらない所（すき間がある）は今まで通り数えない（飛び梁は、決まった束だけを受ける） */
    tobi.forEach(function(B){ mem.forEach(function(m){ if (m.top) return; var L0 = m.zs - RR.href - MS; if (L0 > 0.5) return;
      var ux = m.b[0] - m.a[0], uy = m.b[1] - m.a[1], ex = B.b[0] - B.a[0], ey = B.b[1] - B.a[1], den = ux * ey - uy * ex; if (Math.abs(den) < 1e-6) return;
      var t = ((B.a[0] - m.a[0]) * ey - (B.a[1] - m.a[1]) * ex) / den, q = ((B.a[0] - m.a[0]) * uy - (B.a[1] - m.a[1]) * ux) / den; if (t < -0.001 || t > 1.001 || q < -0.01 || q > 1.01) return;
      var px = m.a[0] + ux * t, py = m.a[1] + uy * t; if (tsuka.some(function(w){ return Math.hypot(w.x - px, w.y - py) < 30; })) return;
      tsuka.push({x: px, y: py, zs: m.zs, k: m.k, top: false, f: m.f, on: "tobi", L0: L0, ate: true}); }); });
    /* CAD-1210（翔伍 12/24「選択できるようにして。手間が増えるからおすすめを標準にして」）：束が立たない母屋の納め方を選べる（S.moyaOsame。③屋根の詳細設定・立体の小屋組の板）。
       kake（標準・おすすめ）：当たる分が母屋のせいの 1/3（LIM）までは、母屋の下を欠いて梁に乗せる。それより深く当たる所は、欠かずに、母屋を小屋梁・桁の間に掛ける（大入れ蟻掛け。t.kake）。
                              屋根も梁も高さは変わらない。母屋は梁ごとに切る（m.kake）。掛ける母屋は壁の芯で止める（ケラバの出へは通せない。m.kabe）
       sage：小屋梁・飛び梁の天を、桁の天より sage だけ下げて、母屋を梁の上にじかに乗せる（欠かない）。下げる量＝梁の上で当たる分のいちばん深い所（5mm 単位に切り上げ）。
             壁（外まわりの桁・内部の桁）は下げられないので、壁の所で当たる分は kake と同じ決まり
       kaki（CAD-1209 の形）：当たる分だけ母屋の下を欠いて乗せる（深くても）。深い所は注意が出る
       束の長さ t.L＝その束の下の材の天から。t.L0＝桁の天から（壁の上の束・矩計図・見積の予備 roof().ms と同じ） */
    var OS = osame1210(), LIM = Math.floor(MS / 3), sage = 0;
    if (OS === "sage"){ var mx = 0; tsuka.forEach(function(t){ if (t.on !== "wall" && -t.L0 > mx) mx = -t.L0; }); sage = mx > 0.5 ? Math.ceil(mx / 5 - 1e-9) * 5 : 0; }
    tsuka.forEach(function(t){ t.L = t.L0 + (t.on === "wall" ? 0 : sage); t.jika = t.L < TMIN; var X = t.L < 0 ? -t.L : 0;
      t.kake = OS !== "kaki" && !t.top && X > LIM + 0.5; t.kx = t.kake ? X : 0; t.kaki = (t.jika && X > 0 && !t.kake) ? X : 0; t.kai = t.jika && t.L > 0 ? t.L : 0; });
    mem.forEach(function(m){ m.kake = false; m.kabe = false; if (m.top) return;
      var on = tsuka.filter(function(t){ return segD([t.x, t.y], m.a, m.b) < 30; }), hung = on.filter(function(t){ return t.kake; }); if (!hung.length) return;
      m.kake = hung.length === on.length; m.kabe = true;
      var dx = m.b[0] - m.a[0], dy = m.b[1] - m.a[1], L = Math.hypot(dx, dy), iv = L > 1 ? inside(P, m.a, m.b) : []; if (!iv.length) return;
      var a0 = m.a, s0 = iv[0][0], s1 = iv[iv.length - 1][1]; m.a = [a0[0] + dx / L * s0, a0[1] + dy / L * s0]; m.b = [a0[0] + dx / L * s1, a0[1] + dy / L * s1]; });
    /* 束なしで梁に乗せる母屋の通り（見積の字・小屋伏図の注記・注意に使う）：通りごとに、欠き込みのいちばん深い所（kaki）・飼い木（kai）・掛ける時の当たる深さ（kx） */
    var jikaL = [];
    mem.forEach(function(m){ var on = tsuka.filter(function(t){ return segD([t.x, t.y], m.a, m.b) < 30; }); if (!on.length || on.some(function(t){ return !t.jika; })) return;
      jikaL.push({a: m.a, b: m.b, d: m.d, k: m.k, top: !!m.top, n: on.length, kake: !!m.kake, kx: Math.max.apply(null, on.map(function(t){ return t.kx || 0; })), kaki: Math.max.apply(null, on.map(function(t){ return t.kaki; })), kai: Math.max.apply(null, on.map(function(t){ return t.kai; }))}); });
    var need = tsuka.some(function(t){ return !t.top && t.L0 < TMIN; });   /* 束が立たない母屋がある家（納め方を選ぶ所を出す） */
    return {ok: true, src: src, bc: bc, bb: bb, beams: beams, tobi: tobi, tori: tori, mem: mem, tsuka: tsuka, moyaP: moyaP, muki: MK, grid: oneAx, MS: MS, tmin: TMIN, jika: jikaL,
      osame: OS, lim: LIM, sage: sage, need: need, kakeP: tsuka.filter(function(t){ return t.kake; })};
  }
  /* 束が立たない母屋の納め方（標準＝kake） */
  function osame1210(){ var v = ""; try { v = S.moyaOsame; } catch(e){} return v === "sage" || v === "kaki" ? v : "kake"; }
  var OSAME1210 = [["kake", "梁の間に掛ける"], ["sage", "小屋梁を下げる"], ["kaki", "欠いて乗せる"]];
  /* 見積・小屋伏図の束の長さ：今までの見積（roof() の ms）と同じ長さを、束ごとに（母屋の段 k・棟） */
  function lenOf(R, t){
    if (t && typeof t.L === "number" && isFinite(t.L)) return t.L >= TMIN ? t.L : 0;   /* CAD-1209：束ごとに持っている長さ。束を立てない所（短い・梁に当たる）は 0 */
    if (!R || !R.ms) return 0; if (t.top){ var tp = R.ms.filter(function(m){ return m.top; })[0]; return tp ? tp.L : 0; }
    /* CAD-1208：片流れは、軒からの距離そのままで探す（前は切妻と同じ様に左右で折り返していて、梁間の半分より高い側の束の長さが 0 になり、
       いちばん背の高い束に振れ止め・桁行筋交いが入っていなかった）。高い側の壁の上の母屋（軒から W の所）は、見積の top と同じ長さ */
    var kata1208 = false; try { kata1208 = S.roof === "kata"; } catch(e){}
    var d = t.k * (+S.moyaP || 910), best = null; R.ms.forEach(function(m){ if (m.top && !kata1208) return; var x = kata1208 ? m.x : Math.min(m.x, R.W - m.x), e = Math.abs(x - d); if (!best || e < best.e) best = {e: e, L: m.L}; });
    return best && best.e < 30 ? best.L : 0;
  }
  /* CAD-987（翔伍 12/08）：小屋束の振れ止めと桁行筋交い。どちらも 15×90 の貫。切妻・片流れ・寄棟とも同じ決まり（前は切妻・片流れの見積に雲筋交いだけ）
     ・振れ止め：小屋梁（飛び梁も）の上に立つ束を、梁間の向き（梁に沿って）に水平につなぐ。束の高さ300以上の束だけ（短い束は母屋・梁で足りる）
     ・桁行筋交い：母屋・棟木の通りごとに、束から束へ斜め（束の頭→となりの束の足、向きを交互に）。束の高さ400以上のところ
     ・壁の上の束（妻壁など）は壁で振れが止まるので入れない
     hOf(t)＝束の長さ。返す：fure [{a, b, L, ts}]・suji [{a, b, ta, tb, g, L}]（a・b は平面の点） */
  function brace(KC, hOf){
    var out = {fure: [], suji: []}; if (!KC || !KC.ok) return out;
    var H = function(t){ var h = 0; try { h = +hOf(t) || 0; } catch(e){ h = 0; } return h; };
    var lines = KC.beams.concat(KC.tobi || []);
    lines.forEach(function(B){ var dx = B.b[0] - B.a[0], dy = B.b[1] - B.a[1], L = Math.hypot(dx, dy); if (L < 300) return; var ux = dx / L, uy = dy / L;
      var on = KC.tsuka.filter(function(t){ return t.on !== "wall" && segD([t.x, t.y], B.a, B.b) < TOL && H(t) >= 300; }).map(function(t){ return {t: t, s: (t.x - B.a[0]) * ux + (t.y - B.a[1]) * uy}; }).sort(function(p, q){ return p.s - q.s; });
      if (on.length < 2) return; var s0 = on[0].s - 75, s1 = on[on.length - 1].s + 75;
      out.fure.push({a: [B.a[0] + ux * s0, B.a[1] + uy * s0], b: [B.a[0] + ux * s1, B.a[1] + uy * s1], L: Math.round(s1 - s0), ts: on.map(function(o){ return o.t; })}); });
    KC.mem.forEach(function(m){ var dx = m.b[0] - m.a[0], dy = m.b[1] - m.a[1], L = Math.hypot(dx, dy); if (L < 300) return; var ux = dx / L, uy = dy / L, k = 0;
      var on = KC.tsuka.filter(function(t){ return t.on !== "wall" && segD([t.x, t.y], m.a, m.b) < 30; }).map(function(t){ return {t: t, s: (t.x - m.a[0]) * ux + (t.y - m.a[1]) * uy}; }).sort(function(p, q){ return p.s - q.s; });
      for (var i = 0; i + 1 < on.length; i++){ var A = on[i], C = on[i + 1], g = C.s - A.s, h = Math.min(H(A.t), H(C.t)) - 100; if (g < 300 || g > MAXS + 1 || h < 300) continue;
        var dn = (k++ % 2) === 0; out.suji.push({a: [A.t.x, A.t.y], b: [C.t.x, C.t.y], ta: dn ? A.t : C.t, tb: dn ? C.t : A.t, g: Math.round(g), L: Math.round(Math.hypot(g, h) + 100)}); } });
    return out;
  }
  window.koyaPos985 = pos;
  window.KOYA985 = {calc: calc, pos: pos, lenOf: lenOf, brace: brace, TMIN: TMIN, osame: osame1210, OSAME: OSAME1210, v: 1210};
})();
