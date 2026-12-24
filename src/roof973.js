// @block roof973
/* CAD-973（Opus 12/07）：屋根の形を、外周の辺ごとの［軒／ケラバ／壁際］から作る
   （翔伍 12/07「実際にリフォームする屋根の形とか、新築でもこだわった屋根の形とかも対応できる？」）
   ・計算は重み付きストレートスケルトン：軒の辺は勾配の速さで内へ進み、ケラバ・壁際の辺は動かない（妻・水上・雨押えになる）
   ・棟・隅棟・谷・ケラバ・水上は辺の決まりから自動で出る。面ごとの形・実の長さ・面積は ROOF973.calc()
   ・記録：S.roof973 = { on:true, e:[{t:"n"|"k"|"w", k:寸(こだわり・無ければ全体)} …外周の辺の順], n:辺の数 }
   ・見積の計算はまだ変えない（②工事の選び方でつなぐ）。屋根伏図・垂木伏図・野地板の図は roofPlanes413 を通してこの形を使う */
(function(G){
"use strict";
var EPS = 0.5;
function area(P){ var s = 0; for (var i = 0; i < P.length; i++){ var a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
function dot(a, b){ return a[0] * b[0] + a[1] * b[1]; }
function crs(a, b){ return a[0] * b[1] - a[1] * b[0]; }
function sub(a, b){ return [a[0] - b[0], a[1] - b[1]]; }
function dist(a, b){ return Math.hypot(a[0] - b[0], a[1] - b[1]); }
function vd(a, b){ return Math.hypot(a.x - b.x, a.y - b.y); }
function segD(v, p, q){ var dx = q.x - p.x, dy = q.y - p.y, L2 = dx * dx + dy * dy, t = L2 > 0 ? Math.max(0, Math.min(1, ((v.x - p.x) * dx + (v.y - p.y) * dy) / L2)) : 0; return Math.hypot(v.x - p.x - dx * t, v.y - p.y - dy * t); }

/* ---------- 重み付きストレートスケルトン ----------
   P：反時計回り（area>0）の多角形。W[i]：辺 P[i]→P[i+1] の進む速さ（高さ1mmあたり、水平に何mm内へ進むか。0＝動かない）
   返す arcs：{a:[x,y,高さ], b:[x,y,高さ], L, R（両側の面＝辺の番号）, k:"v"（出隅の動き）|"r"（入隅の動き）|"h"（水平：棟）} */
function skel(P, W){
  var n = P.length, N = [], C = [], arcs = [], T = 0, i;
  for (i = 0; i < n; i++){ var a0 = P[i], b0 = P[(i + 1) % n], dx = b0[0] - a0[0], dy = b0[1] - a0[1], L = Math.hypot(dx, dy) || 1; N.push([-dy / L, dx / L]); C.push(N[i][0] * a0[0] + N[i][1] * a0[1]); }
  var rings = [P.map(function(p, k){ return { x: p[0], y: p[1], ei: (k + n - 1) % n, eo: k }; })];
  function vel(v){ var a = N[v.ei], b = N[v.eo], wa = W[v.ei], wb = W[v.eo], det = a[0] * b[1] - a[1] * b[0];
    if (Math.abs(det) < 1e-9){ var m = (wa + wb) / 2; return [a[0] * m, a[1] * m]; }
    return [(wa * b[1] - wb * a[1]) / det, (a[0] * wb - b[0] * wa) / det]; }
  function isRf(r, k){ var p = r[(k + r.length - 1) % r.length], v = r[k], q = r[(k + 1) % r.length]; return crs([v.x - p.x, v.y - p.y], [q.x - v.x, q.y - v.y]) < -1e-7; }
  function step(r){
    var m = r.length, k, j;
    if (m < 3) return false;
    for (k = 0; k < m; k++){ var a = r[k], b = r[(k + 1) % m]; if (vd(a, b) < EPS){ a.eo = b.eo; r.splice((k + 1) % m, 1); return true; } }   /* 重なった点をまとめる */
    for (k = 0; k < m; k++){   /* とげ（行って戻る辺）＝その幅0の所は棟 */
      var p = r[(k + m - 1) % m], v = r[k], q = r[(k + 1) % m], d1 = [v.x - p.x, v.y - p.y], d2 = [q.x - v.x, q.y - v.y], l1 = Math.hypot(d1[0], d1[1]), l2 = Math.hypot(d2[0], d2[1]);
      if (dot(d1, d2) < 0 && Math.abs(crs(d1, d2)) < EPS * Math.max(l1, l2)){
        if (l2 <= l1){ arcs.push({ a: [q.x, q.y, T], b: [v.x, v.y, T], L: v.ei, R: v.eo, k: "h" }); q.ei = v.ei; }
        else { arcs.push({ a: [p.x, p.y, T], b: [v.x, v.y, T], L: v.ei, R: v.eo, k: "h" }); p.eo = v.eo; }
        r.splice(k, 1); return true;
      }
    }
    for (k = 0; k < m; k++){ var V = r[k];   /* 点が向こうの辺に当たった＝2つに分かれる */
      for (j = 0; j < m; j++){
        if (j === k || (j + 1) % m === k) continue; var P1 = r[j], Q1 = r[(j + 1) % m];
        if (segD(V, P1, Q1) < EPS){
          var A = [{ x: V.x, y: V.y, ei: P1.eo, eo: V.eo }], B = [{ x: V.x, y: V.y, ei: V.ei, eo: P1.eo }], t;
          for (t = (k + 1) % m; ; t = (t + 1) % m){ A.push(r[t]); if (t === j) break; }
          for (t = (j + 1) % m; t !== k; t = (t + 1) % m) B.push(r[t]);
          return [A, B];
        }
      }
    }
    return false;
  }
  function clean(rs){
    var out = [], work = rs.slice(), g = 0;
    while (work.length && g++ < 20000){
      var r = work.pop(), res = step(r);
      if (res === true){ work.push(r); continue; }
      if (res){ work.push(res[0], res[1]); continue; }
      if (r.length >= 3) out.push(r);
      else if (r.length === 2 && vd(r[0], r[1]) > EPS) arcs.push({ a: [r[0].x, r[0].y, T], b: [r[1].x, r[1].y, T], L: r[0].eo, R: r[1].eo, k: "h" });
    }
    return out;
  }
  rings = clean(rings);
  for (var it = 0; it < 3000 && rings.length; it++){
    rings.forEach(function(r){ r.forEach(function(v, k){ var u = vel(v); v.vx = u[0]; v.vy = u[1]; v.rf = isRf(r, k); }); });
    var dt = Infinity;
    rings.forEach(function(r){
      var m = r.length, k, j;
      for (k = 0; k < m; k++){ var a = r[k], b = r[(k + 1) % m], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), cl = L > 0 ? ((a.vx - b.vx) * dx + (a.vy - b.vy) * dy) / L : 0; if (cl > 1e-12 && L / cl < dt) dt = L / cl; }
      for (k = 0; k < m; k++){ var v = r[k]; if (!v.rf) continue;
        for (j = 0; j < m; j++){
          if (j === k || (j + 1) % m === k) continue; var p = r[j], q = r[(j + 1) % m], e = p.eo, nn = N[e];
          var c = C[e] + W[e] * T, num = nn[0] * v.x + nn[1] * v.y - c, den = W[e] - (nn[0] * v.vx + nn[1] * v.vy);
          if (den <= 1e-12 || num < -EPS) continue; var t2 = Math.max(0, num / den); if (t2 >= dt) continue;
          var X = [v.x + v.vx * t2, v.y + v.vy * t2], P0 = [p.x + p.vx * t2, p.y + p.vy * t2], Q0 = [q.x + q.vx * t2, q.y + q.vy * t2], dq = sub(Q0, P0), LL = dot(dq, dq); if (LL < 1e-9) continue;
          var s = dot(sub(X, P0), dq) / LL; if (s < -1e-6 || s > 1 + 1e-6) continue; dt = t2;
        }
      }
    });
    if (!(dt < Infinity)) break;
    rings.forEach(function(r){ r.forEach(function(v){ var nx = v.x + v.vx * dt, ny = v.y + v.vy * dt; if (dt > 1e-9) arcs.push({ a: [v.x, v.y, T], b: [nx, ny, T + dt], L: v.ei, R: v.eo, k: v.rf ? "r" : "v" }); v.x = nx; v.y = ny; }); });
    T += dt;
    rings = clean(rings);
  }
  return { arcs: arcs, T: T, open: rings.length, N: N, C: C };
}

/* 面の多角形：底の辺＋その面に接する線をつないで一周 */
function chain(base, segs){
  var pts = [base[0], base[1]], cur = base[1], used = segs.map(function(){ return false; }), g = 0;
  var near = function(a, b){ return Math.abs(a[0] - b[0]) < 1 && Math.abs(a[1] - b[1]) < 1 && Math.abs(a[2] - b[2]) < 1; };
  while (g++ < 4000){
    if (pts.length > 2 && near(cur, base[0])) break;
    var k = -1, nx = null;
    for (var i = 0; i < segs.length; i++){ if (used[i]) continue; if (near(segs[i][0], cur)){ k = i; nx = segs[i][1]; break; } if (near(segs[i][1], cur)){ k = i; nx = segs[i][0]; break; } }
    if (k < 0) return null;
    used[k] = true; cur = nx; if (!near(cur, base[0])) pts.push(cur); else break;
  }
  var out = [];   /* 一直線に並んだ点を省く */
  for (var j = 0; j < pts.length; j++){ var a = pts[(j + pts.length - 1) % pts.length], b = pts[j], c = pts[(j + 1) % pts.length];
    var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - b[0], c[1] - b[1], c[2] - b[2]], cx = u[1] * w[2] - u[2] * w[1], cy = u[2] * w[0] - u[0] * w[2], cz = u[0] * w[1] - u[1] * w[0];
    var lu = Math.hypot(u[0], u[1], u[2]), lw = Math.hypot(w[0], w[1], w[2]); if (lu < 0.5) continue; if (Math.hypot(cx, cy, cz) < 1e-6 * lu * lw && (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) > 0) continue; out.push(b); }
  return out.length >= 3 ? out : null;
}
function clip(poly, nn, c){   /* nn・x ≧ c の側だけ残す（高さも直線で切る） */
  var out = [];
  for (var i = 0; i < poly.length; i++){ var a = poly[i], b = poly[(i + 1) % poly.length], da = nn[0] * a[0] + nn[1] * a[1] - c, db = nn[0] * b[0] + nn[1] * b[1] - c;
    if (da >= -1e-6) out.push(a);
    if ((da > 1e-6 && db < -1e-6) || (da < -1e-6 && db > 1e-6)){ var t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } }
  return out.length >= 3 ? out : null;
}
function lineX(n1, c1, n2, c2){ var det = n1[0] * n2[1] - n1[1] * n2[0]; if (Math.abs(det) < 1e-9) return null; return [(c1 * n2[1] - c2 * n1[1]) / det, (n1[0] * c2 - n2[0] * c1) / det]; }
function segX(a, b, c, d){ var r = sub(b, a), s = sub(d, c), den = crs(r, s); if (Math.abs(den) < 1e-9) return false; var t = crs(sub(c, a), s) / den, u = crs(sub(c, a), r) / den; return t > 1e-6 && t < 1 - 1e-6 && u > 1e-6 && u < 1 - 1e-6; }
function selfX(E){ var n = E.length; for (var i = 0; i < n; i++) for (var j = i + 2; j < n; j++){ if (i === 0 && j === n - 1) continue; if (segX(E[i], E[(i + 1) % n], E[j], E[(j + 1) % n])) return true; } return false; }

/* ---------- 屋根を計算する ----------
   o.P：外壁の線（外周）[[x,y]…]（向きはどちらでも）　o.t[i]：辺 P[i]→P[i+1] の "n"軒／"k"ケラバ／"w"壁際
   o.s[i]：その辺の勾配（寸÷10。無ければ o.k/10）　o.noki・o.keraba：出（mm）　o.href：外壁の線の所の屋根の高さ（mm） */
function calc(o){
  var P0 = (o.P || []).map(function(p){ return [+p[0], +p[1]]; }), n0 = P0.length, warn = [];
  if (n0 < 3) return { ok: false, msg: "外形がありません" };
  var t0 = [], s0 = [], i, k0 = (+o.k || 4) / 10;
  for (i = 0; i < n0; i++){ var tt = (o.t && o.t[i]) || "n"; t0.push(tt === "k" || tt === "w" ? tt : "n"); s0.push(o.s && +o.s[i] > 0 ? +o.s[i] : k0); }
  if (t0.indexOf("n") < 0) return { ok: false, msg: "軒の辺が1つもないと屋根ができません（どこか1辺を［軒］に）" };
  /* 向きを反時計回りにそろえる。org[i]＝元の辺の番号 */
  var P = P0.slice(), ty = t0.slice(), sl = s0.slice(), org = P0.map(function(_, j){ return j; });
  if (area(P) < 0){ P.reverse(); var n = P.length; ty = []; sl = []; org = []; for (i = 0; i < n; i++){ var e0 = (n - 2 - i + 2 * n) % n; ty.push(t0[e0]); sl.push(s0[e0]); org.push(e0); } }
  /* 同じ点・一直線で決まりも同じ辺をまとめる */
  (function(){ var ch = true, g = 0; while (ch && g++ < 500 && P.length > 3){ ch = false;
    for (var j = 0; j < P.length; j++){ var m = P.length, a = P[(j + m - 1) % m], b = P[j], c = P[(j + 1) % m];
      if (dist(a, b) < 1){ P.splice(j, 1); ty.splice(j, 1); sl.splice(j, 1); org.splice(j, 1); ch = true; break; }
      var u = sub(b, a), w = sub(c, b); if (Math.abs(crs(u, w)) < 1e-6 * Math.hypot(u[0], u[1]) * Math.hypot(w[0], w[1]) && dot(u, w) > 0 && ty[(j + m - 1) % m] === ty[j] && Math.abs(sl[(j + m - 1) % m] - sl[j]) < 1e-9){
        P.splice(j, 1); ty.splice(j, 1); sl.splice(j, 1); org.splice(j, 1); ch = true; break; } } } })();
  var noki = Math.max(0, +o.noki || 0), ker = Math.max(0, +o.keraba || 0), href = +o.href || 0;
  /* 小さい凹み（幅が軒の出×2より狭い）は、屋根では埋める（両側の軒がぶつかるため） */
  (function(){ var g = 0, done = false; while (!done && g++ < 50 && P.length > 4){ done = true; var m = P.length;
    var cv = function(j){ var a = P[(j + m - 1) % m], b = P[j], c = P[(j + 1) % m]; return crs(sub(b, a), sub(c, b)); };
    for (var j = 0; j < m; j++){ var j1 = (j + 1) % m, jA = (j + m - 1) % m, jD = (j + 2) % m;
      if (!(cv(j) < -1e-6 && cv(j1) < -1e-6 && cv(jA) > 1e-6 && cv(jD) > 1e-6)) continue;
      var wd = dist(P[j], P[j1]), need = 2 * Math.max(ty[jA] === "n" ? noki : ker, ty[jD] === "n" ? noki : ker); if (wd >= need) continue;
      var A = P[jA], D = P[jD], pa = P[(jA + m - 1) % m], u = sub(A, pa), w = sub(D, A); if (Math.abs(crs(u, w)) > 1e-3 * Math.hypot(u[0], u[1]) * Math.hypot(w[0], w[1]) || dot(u, w) <= 0) continue;
      var rm = [j, j1].sort(function(x, y){ return y - x; }); rm.forEach(function(x){ P.splice(x, 1); ty.splice(x, 1); sl.splice(x, 1); org.splice(x, 1); });
      var jA2 = P.indexOf(A); ty[jA2] = ty[(jA2 + P.length - 1) % P.length]; sl[jA2] = sl[(jA2 + P.length - 1) % P.length];
      warn.push("幅 " + Math.round(wd) + " の凹みは、屋根では埋めました"); done = false; break; } } })();
  var n = P.length, Nw = [], Cw = [];
  for (i = 0; i < n; i++){ var a = P[i], b = P[(i + 1) % n], L = dist(a, b) || 1; Nw.push([-(b[1] - a[1]) / L, (b[0] - a[0]) / L]); Cw.push(Nw[i][0] * a[0] + Nw[i][1] * a[1]); }
  /* 軒の先の高さをそろえる：いちばん低い軒先 z0 から。勾配がちがう辺は、仮に外へ伸ばして後で本当の軒先で切る */
  var zr = 0; for (i = 0; i < n; i++) if (ty[i] === "n") zr = Math.max(zr, noki * sl[i]);
  var z0 = href - zr, off = [], Wt = [];
  for (i = 0; i < n; i++){ off.push(ty[i] === "n" ? zr / sl[i] : ty[i] === "k" ? ker : 0); Wt.push(ty[i] === "n" ? 1 / sl[i] : 0); }
  /* 軒先の線（外へ出した多角形） */
  var E = [], Et = [], Ew = [], Eo = [], Es = [];
  for (i = 0; i < n; i++){ var ip = (i + n - 1) % n, X = lineX(Nw[ip], Cw[ip] - off[ip], Nw[i], Cw[i] - off[i]);
    if (X && dist(X, P[i]) < 50 * Math.max(off[ip], off[i], 1) + 1000){ E.push(X); Et.push(ty[i]); Ew.push(Wt[i]); Eo.push(org[i]); Es.push(i); }
    else { var A1 = [P[i][0] - Nw[ip][0] * off[ip], P[i][1] - Nw[ip][1] * off[ip]], B1 = [P[i][0] - Nw[i][0] * off[i], P[i][1] - Nw[i][1] * off[i]];
      E.push(A1); Et.push("w"); Ew.push(0); Eo.push(-1); Es.push(-1); if (dist(A1, B1) > 1){ E.push(B1); Et.push(ty[i]); Ew.push(Wt[i]); Eo.push(org[i]); Es.push(i); } else { Et[Et.length - 1] = ty[i]; Ew[Ew.length - 1] = Wt[i]; Eo[Eo.length - 1] = org[i]; Es[Es.length - 1] = i; } } }
  if (selfX(E)) return { ok: false, msg: "軒の出が大きすぎて、屋根どうしが重なります（軒の出を小さく）" };
  var SK = skel(E, Ew);
  if (SK.open) warn.push("屋根の形が閉じきりませんでした（辺の決まりを見直してください）");
  var mE = E.length, faces = [], lines = [], tot = { area: 0, mune: 0, sumi: 0, tani: 0, kera: 0, mizu: 0, kabe: 0, noki: 0 };
  var tyE = function(e){ return Et[e]; };
  /* 線の種類 */
  SK.arcs.forEach(function(r){
    var A = [r.a[0], r.a[1], r.a[2] + z0], B = [r.b[0], r.b[1], r.b[2] + z0], L3 = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); if (L3 < 0.5) return;
    var tl = tyE(r.L), tr = tyE(r.R), flat = Math.abs(B[2] - A[2]) < 1, k = null;
    if (tl === "n" && tr === "n") k = flat || r.k === "h" ? "mune" : r.k === "r" ? "tani" : "sumi";
    else if (tl === "n" || tr === "n"){ var other = tl === "n" ? tr : tl; k = other === "k" ? (flat ? "mizu" : "kera") : "kabe"; }
    if (!k) return;
    lines.push({ k: k, a: A, b: B, len: L3, L: r.L, R: r.R }); tot[k] += L3;
  });
  /* 面 */
  for (var e = 0; e < mE; e++){
    if (Et[e] !== "n") continue;
    var segs = SK.arcs.filter(function(r){ return r.L === e || r.R === e; }).map(function(r){ return [[r.a[0], r.a[1], r.a[2] + z0], [r.b[0], r.b[1], r.b[2] + z0]]; }).filter(function(sg){ return Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1], sg[1][2] - sg[0][2]) > 1e-6; });
    var base = [[E[e][0], E[e][1], z0], [E[(e + 1) % mE][0], E[(e + 1) % mE][1], z0]], poly = chain(base, segs);
    if (!poly){ warn.push("面を作れなかった所があります"); continue; }
    var w = Es[e], s = sl[w], nn = Nw[w];
    if (zr / s > noki + 1) poly = clip(poly, nn, Cw[w] - noki);   /* 本当の軒先で切る */
    [(e + mE - 1) % mE, (e + 1) % mE].forEach(function(nb){   /* 出隅でとなりの軒が仮に伸びている時は、となりの本当の軒先でも切る */
      var wn = Es[nb]; if (!poly || Et[nb] !== "n" || wn < 0 || !(zr / sl[wn] > noki + 1)) return;
      var vA = E[nb === (e + 1) % mE ? (e + 1) % mE : e], vP = E[(E.indexOf(vA) + mE - 1) % mE], vN = E[(E.indexOf(vA) + 1) % mE];
      if (crs(sub(vA, vP), sub(vN, vA)) > 1e-6) poly = clip(poly, Nw[wn], Cw[wn] - noki); });
    if (!poly) continue;
    var pa = 0; for (i = 0; i < poly.length; i++){ var q1 = poly[i], q2 = poly[(i + 1) % poly.length]; pa += q1[0] * q2[1] - q2[0] * q1[1]; }
    pa = Math.abs(pa) / 2; var ar = pa * Math.sqrt(1 + s * s) / 1e6, zE = href - noki * s, eaveLen = 0;
    for (i = 0; i < poly.length; i++){ var u1 = poly[i], u2 = poly[(i + 1) % poly.length]; if (Math.abs(u1[2] - zE) < 1 && Math.abs(u2[2] - zE) < 1) eaveLen += Math.hypot(u2[0] - u1[0], u2[1] - u1[1]); }
    faces.push({ ei: e, e: Eo[e], w: w, poly: poly, s: s, n: [-nn[0], -nn[1]], c: Cw[w], area: ar, eave: eaveLen, zE: zE });
    tot.area += ar; tot.noki += eaveLen;
  }
  /* 元の辺ごとの呼び名（ケラバの辺で、水平の線が乗る＝片流れの上＝水上） */
  var edges = t0.map(function(t){ return { t: t, lbl: t === "n" ? "軒" : t === "k" ? "ケラバ" : "壁際" }; });
  for (i = 0; i < mE; i++){ if (Et[i] !== "k" || Eo[i] < 0) continue; var hz = 0; lines.forEach(function(l){ if ((l.L === i || l.R === i) && l.k === "mizu") hz += l.len; }); if (hz > 0.5 * dist(E[i], E[(i + 1) % mE])) edges[Eo[i]].lbl = "水上"; }
  return { ok: true, faces: faces, lines: lines, tot: tot, eave: E, eaveOrg: Eo, edges: edges, warn: warn, z0: z0, href: href, top: z0 + SK.T, P: P, org: org };
}
/* ---------- CAD-1211（翔伍 12/24「斜めの家の構造計算」）：斜めの辺のケラバ ----------
   斜めの外壁の上の屋根（切妻・片流れ）は、斜めの辺を［ケラバ］にする＝四角い家の屋根をそのまま掛けて、斜めの壁の線（＋ケラバの出）で切った形。
   ＝棟・母屋・小屋梁は 910 の縦横のまま。斜めの所の屋根の端は、斜めに上がる破風になる（見積の CAD-784 と同じ考え：斜めの辺は破風・矢切の間柱）。
   寄棟の様に斜めの辺も軒にしたい時は、屋根の画面でその辺を［軒］にする（今まで通り、斜めの面ができる）。
   ふつうの斜めの角（出隅を切った形）は、今までの計算（ケラバの辺は動かない）で、そのままこの形になる（切った形と同じ結果。node で確かめた）。
   ちがうのは、斜めの辺の端が入隅の時だけ：今までの計算だと、屋根の段が斜めの線の先（家の中）へ伸びる。この時だけ「切る」：
   sqOff：斜めの辺 A→B を、外側の角 C を足した A→C→B に置き換えた外形（角を直角に戻した形）。足した辺の決まりは、一直線につながるとなりの辺と同じ（無ければ legs か ケラバ）。
   calcC：その形で calc して、面と線を斜めの線で切る。切るのは、斜めの辺のそば（辺に直角の帯の中）だけ。うまく切れない時は、今までの計算に戻す */
function isDg(P, i){ var a = P[i], b = P[(i + 1) % P.length]; return Math.abs(a[0] - b[0]) > 1 && Math.abs(a[1] - b[1]) > 1; }
/* 切る辺：ケラバの斜めの辺で、端が入隅・となりの辺は縦横 */
function cutIdx(P, t){
  var n = P.length, sg = area(P) > 0 ? 1 : -1, o = [], rf = function(j){ var a = P[(j + n - 1) % n], b = P[j], c = P[(j + 1) % n]; return crs(sub(b, a), sub(c, b)) * sg < -1e-6; };
  for (var i = 0; i < n; i++){ if (t[i] !== "k" || !isDg(P, i) || isDg(P, (i + n - 1) % n) || isDg(P, (i + 1) % n)) continue; if (rf(i) || rf((i + 1) % n)) o.push(i); }
  return o;
}
/* 角を直角に戻した外形。mark[i] が真の辺（斜め）を A→C→B にする。続いた斜めの辺（mark が続く）は、まとめて1つの角にする（ひな形用） */
function sqOff(P0, t0, s0, legs, mark){
  var n = P0.length, sg = area(P0) > 0 ? 1 : -1, P = [], t = [], s = [], cuts = [], idx = [], back = [];
  var col = function(u, w){ return Math.abs(crs(u, w)) < 1e-6 * Math.hypot(u[0], u[1]) * Math.hypot(w[0], w[1]) && dot(u, w) > 0; };
  var mk = function(i){ return !!(mark && mark[i]) && isDg(P0, i); };
  var st = 0; if (mk(0)){ for (var z = 0; z < n; z++){ if (!mk((n - z) % n)){ st = (n - z + 1) % n; break; } } }   /* 斜めの並びの頭から始める */
  for (var q = 0; q < n; q++){ var i = (st + q) % n, A = P0[i];
    if (!mk(i)){ idx[i] = P.length; P.push([A[0], A[1]]); t.push(t0[i]); s.push(s0 ? s0[i] : 0); back.push(i); continue; }
    var j = i, m = 1; while (m < n && mk((j + 1) % n)){ j = (j + 1) % n; m++; }   /* i〜j が続いた斜め */
    var B = P0[(j + 1) % n], C1 = [B[0], A[1]], C2 = [A[0], B[1]], C = crs(sub(B, A), sub(C1, A)) * sg < 0 ? C1 : C2;   /* 外側の角 */
    var ip = (i + n - 1) % n, ix = (j + 1) % n, pv = sub(A, P0[ip]), l1 = sub(C, A), nv = sub(P0[(ix + 1) % n], B), l2 = sub(B, C), cA = col(pv, l1) && !mk(ip), cB = col(nv, l2) && !mk(ix);
    for (var w = 0; w < m; w++) idx[(i + w) % n] = P.length;
    P.push([A[0], A[1]]); t.push(cA ? t0[ip] : ((legs && legs[i] && legs[i][0]) || "k")); s.push(cA && s0 ? s0[ip] : (s0 ? s0[i] : 0)); back.push(cA ? ip : -1);
    P.push(C); t.push(cB ? t0[ix] : ((legs && legs[i] && legs[i][1]) || "k")); s.push(cB && s0 ? s0[ix] : (s0 ? s0[i] : 0)); back.push(cB ? ix : -1);
    if (m === 1) cuts.push({ A: [A[0], A[1]], B: [B[0], B[1]], C: C, e: i });
    q += m - 1;
  }
  return { P: P, t: t, s: s, cuts: cuts, idx: idx, back: back };
}
function calcC(o){
  var t0 = (o.t || []).map(function(t){ return t === "c" ? "k" : t; }), P0 = (o.P || []).map(function(p){ return [+p[0], +p[1]]; }), n0 = P0.length;
  var plain = function(){ return calc(Object.assign({}, o, { t: t0 })); };
  var ci = n0 >= 4 ? cutIdx(P0, P0.map(function(_, j){ return t0[j] || "n"; })) : [];
  if (!ci.length) return plain();
  var mark = P0.map(function(_, j){ return ci.indexOf(j) >= 0; });
  var Q = sqOff(P0, P0.map(function(_, j){ return t0[j] || "n"; }), P0.map(function(_, j){ return o.s && +o.s[j] > 0 ? +o.s[j] : 0; }), o.legs, mark);
  var r = calc({ P: Q.P, t: Q.t, s: Q.s, k: o.k, noki: o.noki, keraba: o.keraba, href: o.href });
  if (!r.ok || !r.faces.length || (r.warn && r.warn.length)) return plain();
  var ker = Math.max(0, +o.keraba || 0), noki = Math.max(0, +o.noki || 0), m = Math.max(noki, ker) + 100, faces = r.faces, lines = r.lines;
  var bk = function(v){ return v >= 0 && Q.back[v] != null ? Q.back[v] : -1; }, Eo = (r.eaveOrg || []).map(bk);
  var pA = function(q){ var a = 0; for (var j = 0; j < q.length; j++){ var u = q[j], w = q[(j + 1) % q.length]; a += u[0] * w[1] - w[0] * u[1]; } return Math.abs(a) / 2; };
  var mk = function(f, poly, cut){ var ev = 0; for (var j = 0; j < poly.length; j++){ var u = poly[j], w = poly[(j + 1) % poly.length]; if (Math.abs(u[2] - f.zE) < 1 && Math.abs(w[2] - f.zE) < 1) ev += Math.hypot(w[0] - u[0], w[1] - u[1]); }
    var g = Object.assign({}, f, { poly: poly, area: pA(poly) * Math.sqrt(1 + f.s * f.s) / 1e6, eave: ev }); if (cut) g.cut = true; return g; };
  Q.cuts.forEach(function(c){
    var L = dist(c.A, c.B), u = [(c.B[0] - c.A[0]) / L, (c.B[1] - c.A[1]) / L], nin = [-u[1], u[0]]; if (dot(nin, sub(c.C, c.A)) > 0) nin = [-nin[0], -nin[1]];   /* 家の中へ向く向き（角 C と反対の側） */
    var c0 = dot(nin, c.A) - ker, nout = [-nin[0], -nin[1]], tA = dot(u, c.A), inSlab = function(p){ var t = dot(u, p) - tA; return t >= -m && t <= L + m; }, nf = [], nl = [];
    Eo.push(c.e); var vi = Eo.length - 1;   /* 切った線の「外の側」＝もとの斜めの辺（外の工事の破風が、この番号で辺を見つける） */
    faces.forEach(function(f){ var outp = clip(f.poly, nout, -c0); if (!outp || pA(outp) < 100){ nf.push(f); return; }
      var inp = clip(f.poly, nin, c0), conf = outp.every(inSlab);
      if (inp && pA(inp) >= 100){ nf.push(mk(f, inp, true));
        for (var j = 0; j < inp.length; j++){ var a = inp[j], b = inp[(j + 1) % inp.length]; if (Math.abs(dot(nin, a) - c0) < 0.5 && Math.abs(dot(nin, b) - c0) < 0.5){ var l3 = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (l3 > 1) nl.push({ k: "kera", a: a, b: b, len: l3, L: f.ei, R: vi, cut: c.e }); } } }
      if (!conf) [clip(outp, [-u[0], -u[1]], -(tA - m)), clip(outp, u, tA + L + m)].forEach(function(pc){ if (pc && pA(pc) >= 100) nf.push(mk(f, pc, false)); });
    });
    lines.forEach(function(l){ var da = dot(nin, l.a) - c0, db = dot(nin, l.b) - c0;
      if (da >= -1e-6 && db >= -1e-6){ nl.push(l); return; }
      if (da < 0 && db < 0){ if (!inSlab([(l.a[0] + l.b[0]) / 2, (l.a[1] + l.b[1]) / 2])) nl.push(l); return; }
      var tt = da / (da - db), X = [l.a[0] + (l.b[0] - l.a[0]) * tt, l.a[1] + (l.b[1] - l.a[1]) * tt, l.a[2] + (l.b[2] - l.a[2]) * tt], kA = da >= 0, ia = kA ? l.a : X, ib = kA ? X : l.b, oa = kA ? X : l.a, ob = kA ? l.b : X;
      if (!inSlab([(oa[0] + ob[0]) / 2, (oa[1] + ob[1]) / 2])){ nl.push(l); return; }
      var len = Math.hypot(ib[0] - ia[0], ib[1] - ia[1], ib[2] - ia[2]); if (len > 0.5) nl.push(Object.assign({}, l, { a: ia, b: ib, len: len })); });
    faces = nf; lines = nl;
  });
  if (!faces.length) return plain();
  var tot = { area: 0, mune: 0, sumi: 0, tani: 0, kera: 0, mizu: 0, kabe: 0, noki: 0 };
  faces.forEach(function(f){ tot.area += f.area; tot.noki += f.eave; }); lines.forEach(function(l){ if (tot[l.k] != null) tot[l.k] += l.len; });
  faces = faces.map(function(f){ return Object.assign({}, f, { e: bk(f.e) }); });
  var edges = P0.map(function(_, j){ if (mark[j]) return { t: "k", lbl: "ケラバ" }; return r.edges[Q.idx[j]] || { t: t0[j], lbl: t0[j] === "n" ? "軒" : t0[j] === "k" ? "ケラバ" : "壁際" }; });
  return Object.assign({}, r, { faces: faces, lines: lines, tot: tot, edges: edges, eaveOrg: Eo, org: (r.org || []).map(bk), cutC: Q.cuts, Psq: Q.P });
}
/* 屋根の上の高さ（平面の点 x,y）。どの面にも入らなければ null */
function inPoly(poly, x, y){ var c = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++){ var a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function hAt(R, x, y){ var best = null; (R.faces || []).forEach(function(f){ if (!inPoly(f.poly, x, y)) return; var z = R.href + ((-f.n[0]) * x + (-f.n[1]) * y - f.c) * f.s; if (best === null || z > best) best = z; }); return best; }

var API = { calc: calcC, calc0: calc, sqOff: sqOff, cutIdx: cutIdx, skel: skel, hAt: hAt, inPoly: inPoly, v: 973 };   /* CAD-1211：calc は、端が入隅の斜めのケラバを「切る」 */   /* live・redraw・close は下で足す（CAD-974） */
G.ROOF973 = Object.assign(G.ROOF973 || {}, API);
if (typeof module !== "undefined" && module.exports) module.exports = API;
if (typeof document === "undefined") return;

/* ================= ここから アプリの中 ================= */
var R973 = G.ROOF973, SHOW3D = false, CACHE = { k: "", r: null };
function S_(){ return (typeof S !== "undefined" && S) ? S : null; }
function isTwo(){ var s = S_(); if (!s) return false; return s.mode === "rf" ? (Array.isArray(s.fl) && s.fl.length > 1) : s.floors === 2; }   /* CAD-1156：リフォームでも2階を描いてあれば、屋根は2階の外形から（今までは開いている階の外形で、1階の上に屋根がのっていた） */
function outline(){ try { return fl416(isTwo() ? 2 : 1).p; } catch(e){ try { return pts(); } catch(x){ return []; } } }
function edgeGeo(P){ return P.map(function(a, i){ var b = P[(i + 1) % P.length], L = dist(a, b) || 1; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / L, (b[1] - a[1]) / L, L]; }); }
function sigOf(P){ return P.length + ":" + P.map(function(q){ return Math.round(q[0]) + "," + Math.round(q[1]); }).join(";"); }
function outN(P, i){ var a = P[i], b = P[(i + 1) % P.length], L = dist(a, b) || 1, nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L; return area(P) > 0 ? [nx, ny] : [-nx, -ny]; }   /* 外向き（平面の y は下向き） */
/* ひな形（今の屋根の形の選び方から）：yose 寄棟／kata 片流れ（low＝低い側 U/D/L/R）／それ以外 切妻（ridge x＝棟が横） */
/* CAD-1211：斜めの辺がある家のひな形。切妻・片流れは、斜めの辺をケラバ（屋根を斜めの壁の線で切る）。ほかの辺は、角を直角に戻した形（一直線の点は省く）のひな形から。
   前は、斜めの辺が向きだけで軒になったり、辺が5本以上＝L字の決まり（腕の先だけケラバ）に入って、屋根がばらばらになった。
   寄棟は、今まで通り全部の辺が軒（斜めの辺にも面ができる） */
function simp1211(P){ var Q = P.map(function(p){ return [p[0], p[1]]; }), ch = true; while (ch && Q.length > 3){ ch = false; for (var j = 0; j < Q.length; j++){ var m = Q.length, a = Q[(j + m - 1) % m], b = Q[j], c = Q[(j + 1) % m], u = sub(b, a), w = sub(c, b);
      if (dist(a, b) < 1 || (Math.abs(crs(u, w)) < 1e-6 * Math.hypot(u[0], u[1]) * Math.hypot(w[0], w[1]) && dot(u, w) > 0)){ Q.splice(j, 1); ch = true; break; } } }
  var on = function(p, a, b){ var dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 > 0 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2 : 0; return t >= -1e-6 && t <= 1 + 1e-6 && Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t) < 1; };
  return { P: Q, of: function(a, b){ for (var k = 0; k < Q.length; k++) if (on(a, Q[k], Q[(k + 1) % Q.length]) && on(b, Q[k], Q[(k + 1) % Q.length])) return k; return -1; } }; }
function tmpl(P, shape, opt){
  var dg = P.map(function(_, i){ return isDg(P, i); });
  if (shape === "yose" || !dg.some(Boolean) || dg.every(Boolean)) return tmpl0(P, shape, opt);
  var s = S_() || {}, hsI = (s.house >= 0) ? s.house : -1, Q = sqOff(P, P.map(function(){ return "n"; }), null, null, dg), M = simp1211(Q.P), tm = tmpl0(M.P, shape, Object.assign({}, opt || {}, { noHouse: true }));
  var t = P.map(function(a, i){ if (i === hsI && s.mode !== "shin") return "w"; if (dg[i]) return "k"; var k = M.of(a, P[(i + 1) % P.length]); return k >= 0 ? tm[k] : "n"; });
  if (t.indexOf("n") < 0) return tmpl0(P, shape, opt);   /* 軒が1つも無い形にはしない（今までの決め方に戻す） */
  return t;
}
/* 「切る」辺で足した辺（角 C までの2本）のうち、となりの辺と一直線でない物の決まり：向きだけで決める（切妻＝棟と平行の辺が軒、片流れ＝低い側が軒） */
function legs1211(P, t){ var ci = P.length >= 4 ? cutIdx(P, t) : []; if (!ci.length) return null;
  var out = {}, s = S_() || {}, mark = P.map(function(_, i){ return ci.indexOf(i) >= 0; }), Q = sqOff(P, t, null, null, mark), tq = tmpl0(Q.P, shapeNow(), { ridge: s.ridge || "x", noHouse: true });
  Q.cuts.forEach(function(c){ out[c.e] = [tq[Q.idx[c.e]], tq[Q.idx[c.e] + 1]]; }); return out; }
function tmpl0(P, shape, opt){
  var s = S_() || {}, hsI = (s.house >= 0 && !(opt && opt.noHouse)) ? s.house : -1, t = [];
  var dirOf = function(nv){ return Math.abs(nv[0]) >= Math.abs(nv[1]) ? (nv[0] > 0 ? "R" : "L") : (nv[1] > 0 ? "D" : "U"); };
  var low = (opt && opt.low) || null;
  if (shape === "kata" && !low){ var hs = ""; try { hs = houseSide(); } catch(e){} var hi = s.high === "auto" || !s.high ? (hs || "U") : s.high; low = { U: "D", D: "U", L: "R", R: "L" }[hi] || "D"; }
  for (var i = 0; i < P.length; i++){
    var d = dirOf(outN(P, i)), v;
    if (shape === "yose") v = "n";
    else if (shape === "kata") v = d === low ? "n" : "k";
    else { var rx = (opt && opt.ridge) || s.ridge || "x"; v = (rx === "x") === (d === "U" || d === "D") ? "n" : "k"; }
    if (i === hsI && s.mode !== "shin") v = "w";
    t.push(v);
  }
  if (shape === "kiri" && P.length > 4 && (!opt || !opt.ridge || opt.ridge === "arm")){   /* L字・T字など：腕の先の短い辺だけケラバ、ほかは軒（腕ごとに切妻、つなぎ目は谷） */
    var n = P.length, sg = area(P) > 0 ? 1 : -1, cvx = function(j){ var a = P[(j + n - 1) % n], b = P[j], c = P[(j + 1) % n]; return crs(sub(b, a), sub(c, b)) * sg > 1e-6; }, Ls = P.map(function(a, j){ return dist(a, P[(j + 1) % n]); });
    var t2 = t.map(function(v, j){ if (v === "w") return v; return cvx(j) && cvx((j + 1) % n) && Ls[j] <= Math.min(Ls[(j + n - 1) % n], Ls[(j + 1) % n]) + 1 ? "k" : "n"; });
    if (t2.indexOf("n") >= 0 && t2.indexOf("k") >= 0) return t2;
  }
  return t;
}
function shapeNow(){ var s = S_() || {}; return s.roof === "yose" ? "yose" : s.roof === "kata" ? "kata" : "kiri"; }
/* 屋根の形のもとの選び方（種類・片流れの高い側・棟の向き・母屋の側）。これが変わったら、辺ごとの軒・ケラバを作り直す（st） */
function tkOf1209(s){ s = s || {}; var sh = shapeNow(); return [sh, sh === "kata" ? (s.high || "auto") : "", sh === "kiri" ? (s.ridge || "x") : "", s.house >= 0 ? s.house : ""].join(":"); }
/* 記録をいまの外形に合わせる（辺の数・位置が変わったら、向きと場所が近い辺の決まりを引き継ぐ） */
function st(){
  var s = S_(); if (!s) return null; var P = outline(); if (!P || P.length < 3) return null;
  var sg = sigOf(P), r = s.roof973, tk = tkOf1209(s);
  if (r && r.sig === sg && Array.isArray(r.e) && r.e.length === P.length){
    if (r.tk == null) r.tk = tk;   /* 前の記録：今の形のまま、もとの選び方だけ覚える */
    if (r.tk === tk) return { P: P, r: r };
    /* CAD-1209（見回りの網 D22 が見つけた）：屋根の種類・片流れの高い側・棟の向きが、屋根の画面の外（③屋根の設定の ［切妻］［寄棟］［片流れ］ ボタン・前の屋根の画面・読み込み）で変わった。
       前は、見積の予備・矩計図・立面図（roof）だけ新しい種類になって、立体の屋根・小屋伏図・母屋・束・垂木・屋根の面積（ここ）は前の種類のままだった。
       辺ごとの軒・ケラバを、今の選び方のひな形から作り直す（屋根の画面で辺ごとに変えた分は、種類を選び直したので ひな形に戻る） */
    s.roof973 = Object.assign({}, r, { e: tmpl(P, shapeNow()).map(function(t){ return { t: t }; }), tk: tk });
    return { P: P, r: s.roof973 };
  }
  var def = tmpl(P, shapeNow()), geo = edgeGeo(P), og = (r && r.g) || [], oe = (r && r.e) || [], e = [];
  for (var i = 0; i < P.length; i++){
    var best = -1, bd = 1e9, g = geo[i];
    for (var j = 0; j < og.length; j++){ var q = og[j]; if (!q || q[2] * g[2] + q[3] * g[3] < 0.99) continue; var dd = Math.hypot(q[0] - g[0], q[1] - g[1]) - Math.min(q[4], g[4]) / 2; if (dd < bd){ bd = dd; best = j; } }
    e.push(best >= 0 && bd < 900 && oe[best] ? { t: oe[best].t } : { t: def[i] });
  }
  s.roof973 = Object.assign({}, r || {}, { e: e, sig: sg, g: geo, n: P.length, tk: tk });
  return { P: P, r: s.roof973 };
}
function prm(){
  var s = S_() || {}, two = isTwo(), ch = two ? (+s.ch2 || +s.ch || 2400) : (+s.ch || 2400), fk = two ? (s.fuko2 != null ? +s.fuko2 : +s.fuko || 100) : (+s.fuko || 100);
  return { k: +s.k > 0 ? +s.k : 4, noki: s.noki != null ? +s.noki : 450, keraba: s.keraba != null ? +s.keraba : 300, href: ch + fk + (+s.keta || 180) + 80 + (two ? 40 : 0) };
}
function res(){
  var x = st(); if (!x) return { ok: false, msg: "外形がありません" };
  var p = prm(), t = x.r.e.map(function(q){ return q.t; }), key = JSON.stringify([x.r.sig, t, p]);
  if (CACHE.k === key) return CACHE.r;
  var r = calcC({ P: x.P, t: t, k: p.k, noki: p.noki, keraba: p.keraba, href: p.href, legs: legs1211(x.P, t) }); r.P0 = x.P; r.t0 = t; r.prm = p;   /* CAD-1211：端が入隅の斜めのケラバは「切る」 */
  CACHE = { k: key, r: r }; return r;
}
/* 屋根伏図・垂木伏図・野地板の図・断面が使う面の形（roofPlanes413 と同じ形で渡す） */
function planes413(){
  var r = res(), p = prm(), t = p.k / 10, out = { planes: [], ridges: [], hips: [], t: t, n: Math.sqrt(1 + t * t), r973: 1 };
  if (!r.ok) return out;
  r.faces.forEach(function(f){ var ax = Math.abs(f.n[0]) >= Math.abs(f.n[1]) ? "x" : "y", e0 = null;
    f.poly.forEach(function(q){ if (Math.abs(q[2] - f.zE) < 1){ var v = ax === "x" ? q[0] : q[1]; if (e0 === null || (ax === "x" ? (f.n[0] > 0 ? v > e0 : v < e0) : (f.n[1] > 0 ? v > e0 : v < e0))) e0 = v; } });
    out.planes.push({ poly: f.poly.map(function(q){ return [q[0], q[1]]; }), run: ax, eave: e0 === null ? 0 : e0, z: f.poly.map(function(q){ return q[2]; }) }); });
  r.lines.forEach(function(l){ var sg = [[l.a[0], l.a[1]], [l.b[0], l.b[1]]]; if (l.k === "mune" || l.k === "mizu") out.ridges.push(sg); else if (l.k === "sumi" || l.k === "tani") out.hips.push(sg); });
  return out;
}
/* CAD-1211：新築・増築で、外形に斜めの辺がある家は、屋根の画面を開いていなくても、いつもこの形（斜めの辺で切った屋根）を使う。
   前は、小屋組・立体だけこの形で、垂木伏図・野地板・屋根の面積（見積）は四角い屋根のままだった（同じ家で屋根の形が2つ） */
function dgOn1211(s){ try { if (!s || s.mode !== "zo") return false; var P = outline(); return P.some(function(_, i){ return isDg(P, i); }); } catch(e){ return false; } }
function on(){ var s = S_(); return !!(s && ((s.roof973 && s.roof973.on) || dgOn1211(s))); }
/* CAD-974：②工事の選び方・見積が使う（①の形で作った屋根。作っていない家は null） */
G.ROOF973.live = function(){ if (!on()) return null; try { var r = res(); return r && r.ok ? r : null; } catch(e){ return null; } };
(function hook(){ if (typeof G.roofPlanes413 !== "function"){ setTimeout(hook, 300); return; } if (G.roofPlanes413.__r973) return;
  var orig = G.roofPlanes413, f = function(){ if (on()){ try { var o = planes413(); if (o.planes.length) return o; } catch(e){ try { console.warn("[CAD-973]", e); } catch(x){} } } return orig.apply(this, arguments); };
  f.__r973 = 1; f.orig = orig; G.roofPlanes413 = f; })();

/* ---------- 屋根の画面（1から作り直し） ---------- */
var BOX = null, VW = null, SEL = -1, PTR = {}, GES = null, MSG = "";
var CSS = "#roof973{position:fixed;left:0;right:0;bottom:0;z-index:2147482993;display:none;flex-direction:column;background:#fff;color:#1d1d1f;font:14px/1.4 system-ui,-apple-system,sans-serif;-webkit-user-select:none;user-select:none}"
  + "#roof973 .pv{flex:1 1 0;min-height:0;position:relative;touch-action:none;background:#fff;overflow:hidden}#roof973 .pv svg{position:absolute;inset:0;width:100%;height:100%}"
  + "#roof973 .tip{position:absolute;left:8px;right:8px;top:6px;font-size:12px;color:#555;pointer-events:none;text-align:center}"
  + "#roof973 .pn{flex:0 0 auto;padding:4px 8px calc(env(safe-area-inset-bottom,0px) + 6px);border-top:1px solid #e3e3e6;background:#fff}"
  + "#roof973 .rw{display:flex;gap:4px;align-items:center;margin:4px 0}#roof973 .rw>b{flex:0 0 5.4em;white-space:nowrap;font-size:12px;color:#555;font-weight:600}"
  + "#roof973 .rw button{flex:1 1 0;min-width:0;min-height:38px;margin:0;padding:2px 3px;border:1px solid #c7c7cc;border-radius:7px;background:#fff;color:#1d1d1f;font:600 13px/1.15 system-ui,sans-serif}"
  + "#roof973 .rw button small{display:block;font-size:10px;font-weight:500;color:#777}"
  + "#roof973 .rw button[aria-pressed=true]{background:#1d1d1f;color:#fff;border-color:#1d1d1f}#roof973 .rw button[aria-pressed=true] small{color:#ddd}#roof973 .rw.mo1210{flex-wrap:wrap}#roof973 .rw.mo1210>b{flex:0 0 100%;white-space:normal}"
  + "#roof973 .sm{font-size:12px;color:#333;margin:2px 0 4px;display:flex;flex-wrap:wrap;gap:2px 10px}#roof973 .sm b{font-weight:700}"
  + "#roof973 .wn{font-size:12px;color:#b42318;margin:2px 0}#roof973 .ft{display:flex;gap:6px;margin-top:4px}#roof973 .ft button{flex:1;min-height:40px;margin:0;border:1px solid #c7c7cc;border-radius:8px;background:#fff;font:600 13px system-ui;color:#1d1d1f}"
  + "#roof973 .ft button.go{background:#1d1d1f;color:#fff;border-color:#1d1d1f}";
var LBLC = { "軒": ["#fff", "#1d1d1f", "#1d1d1f"], "ケラバ": ["#e9e9ec", "#1d1d1f", "#8e8e93"], "水上": ["#e9e9ec", "#1d1d1f", "#8e8e93"], "壁際": ["#fde9c8", "#7a4b00", "#b7791f"] };
function esc(x){ return String(x).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function fm(v){ return (Math.round(v / 100) / 10).toFixed(1); }
function draw(){
  if (!BOX) return; var pv = BOX.querySelector(".pv"), W = pv.clientWidth, H = pv.clientHeight; if (!(W > 0 && H > 0)) return;
  if (BOX._tab === "w" && G.RW974){ var rw = res(); panel(rw); W = pv.clientWidth; H = pv.clientHeight; try { G.RW974.draw(pv, W, H, rw, BOX); } catch(e){ try { console.warn("[CAD-974]", e); } catch(x){} } return; }   /* 下の段を先に作ってから、残った高さで断面を描く */   /* CAD-974：② 工事の選び方は上の段に断面 */
  var r = res(), x = st(), P = x ? x.P : [];
  /* CAD-1210：下の段（選ぶ所）を先に作ってから、残った高さで絵を描く。前は絵を先に描いていて、その日はじめて開いた時（下の段がまだ空）に、絵の下（軒の辺）が下の段に隠れて切れていた */
  panel(r); W = pv.clientWidth; H = pv.clientHeight; if (!(W > 0 && H > 0)) return;
  var allP = (r.ok ? r.eave : P).concat(P); if (!allP.length){ pv.querySelector("svg").innerHTML = ""; return; }
  var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; allP.forEach(function(q){ x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
  var M = 46, s0 = Math.min((W - 2 * M) / Math.max(1, x1 - x0), (H - 2 * M - 14) / Math.max(1, y1 - y0));
  if (!VW || VW.sig !== (x && x.r.sig)) VW = { z: 1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, sig: x && x.r.sig };
  var sc = s0 * VW.z, ox = W / 2 - VW.cx * sc, oy = (H + 14) / 2 - VW.cy * sc, X = function(q){ return (q[0] * sc + ox).toFixed(1) + "," + (q[1] * sc + oy).toFixed(1); };
  VW.sc = sc; VW.ox = ox; VW.oy = oy;
  var h = "";
  if (r.ok){
    r.faces.forEach(function(f){ var lt = 0.5 + 0.5 * (f.n[1] * 0.8 - f.n[0] * 0.35), g = Math.round(236 + lt * 14); h += '<polygon points="' + f.poly.map(X).join(" ") + '" fill="rgb(' + g + "," + g + "," + (g + 2 > 255 ? 255 : g + 2) + ')" stroke="#555" stroke-width="0.8" stroke-linejoin="round"/>'; });
    r.lines.forEach(function(l){ var w = l.k === "mune" || l.k === "mizu" ? 2.4 : 1.4, da = l.k === "tani" ? ' stroke-dasharray="7 3 1.5 3"' : ""; if (l.k === "kera" || l.k === "kabe") return;
      h += '<line x1="' + X(l.a).split(",")[0] + '" y1="' + X(l.a).split(",")[1] + '" x2="' + X(l.b).split(",")[0] + '" y2="' + X(l.b).split(",")[1] + '" stroke="#111" stroke-width="' + w + '"' + da + ' stroke-linecap="round"/>'; });
    r.faces.forEach(function(f){   /* 流れの矢印（面の真ん中あたり） */
      var cx = 0, cy = 0; f.poly.forEach(function(q){ cx += q[0]; cy += q[1]; }); cx /= f.poly.length; cy /= f.poly.length;
      if (!inPoly(f.poly, cx, cy) || f.area * 1e6 / Math.sqrt(1 + f.s * f.s) * sc * sc < 1600) return;
      var L = 16, ax = cx * sc + ox, ay = cy * sc + oy, bx = ax + f.n[0] * L, by = ay + f.n[1] * L, px = -f.n[1] * 4.5, py = f.n[0] * 4.5;
      h += '<path d="M' + (ax - f.n[0] * L).toFixed(1) + " " + (ay - f.n[1] * L).toFixed(1) + "L" + bx.toFixed(1) + " " + by.toFixed(1) + "M" + (bx - f.n[0] * 7 + px).toFixed(1) + " " + (by - f.n[1] * 7 + py).toFixed(1) + "L" + bx.toFixed(1) + " " + by.toFixed(1) + "L" + (bx - f.n[0] * 7 - px).toFixed(1) + " " + (by - f.n[1] * 7 - py).toFixed(1) + '" fill="none" stroke="#2f6fdf" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>';
    });
  }
  h += '<polygon points="' + P.map(X).join(" ") + '" fill="none" stroke="#8e8e93" stroke-width="1" stroke-dasharray="5 3"/>';   /* 外壁の線 */
  var p = prm(), lbls = r.ok ? r.edges : (x ? x.r.e.map(function(q){ return { t: q.t, lbl: q.t === "n" ? "軒" : (q.t === "k" || q.t === "c") ? "ケラバ" : "壁際" }; }) : []), boxes = [];
  P.forEach(function(a, i){
    var b = P[(i + 1) % P.length], A = [a[0] * sc + ox, a[1] * sc + oy], B = [b[0] * sc + ox, b[1] * sc + oy], Lp = Math.hypot(B[0] - A[0], B[1] - A[1]), nv = outN(P, i), t = (x.r.e[i] || {}).t || "n";
    h += '<line data-i="' + i + '" x1="' + A[0].toFixed(1) + '" y1="' + A[1].toFixed(1) + '" x2="' + B[0].toFixed(1) + '" y2="' + B[1].toFixed(1) + '" stroke="' + (i === SEL ? "#2f6fdf" : "transparent") + '" stroke-width="' + (i === SEL ? 3 : 1) + '" stroke-dasharray="' + (i === SEL ? "4 3" : "") + '"/>';
    h += '<line data-i="' + i + '" x1="' + A[0].toFixed(1) + '" y1="' + A[1].toFixed(1) + '" x2="' + B[0].toFixed(1) + '" y2="' + B[1].toFixed(1) + '" stroke="transparent" stroke-width="26"/>';
    var lb = (lbls[i] || {}).lbl || "軒", off = (t === "n" ? p.noki : (t === "k" || t === "c") ? p.keraba : 0) * sc + 15, mx = (A[0] + B[0]) / 2 + nv[0] * off, my = (A[1] + B[1]) / 2 + nv[1] * off;
    var w = lb.length * 12 + 12, hh = 20, bx = { x: mx - w / 2, y: my - hh / 2, w: w, h: hh };
    if (Lp < 18) return;
    if (boxes.some(function(o){ return bx.x < o.x + o.w + 2 && bx.x + bx.w + 2 > o.x && bx.y < o.y + o.h + 2 && bx.y + bx.h + 2 > o.y; })){   /* 重なる時は小さい点だけ */
      h += '<circle data-i="' + i + '" cx="' + mx.toFixed(1) + '" cy="' + my.toFixed(1) + '" r="7" fill="' + LBLC[lb][0] + '" stroke="' + (i === SEL ? "#2f6fdf" : LBLC[lb][2]) + '" stroke-width="1.2"/>'; return; }
    boxes.push(bx); var c = LBLC[lb] || LBLC["軒"];
    h += '<g data-i="' + i + '"><rect x="' + bx.x.toFixed(1) + '" y="' + bx.y.toFixed(1) + '" width="' + w + '" height="' + hh + '" rx="10" fill="' + c[0] + '" stroke="' + (i === SEL ? "#2f6fdf" : c[2]) + '" stroke-width="' + (i === SEL ? 2 : 1) + '"' + (i === SEL ? ' stroke-dasharray="3 2"' : "") + '/><text x="' + mx.toFixed(1) + '" y="' + (my + 4.5).toFixed(1) + '" text-anchor="middle" font-size="12.5" font-weight="700" fill="' + c[1] + '">' + esc(lb) + "</text></g>";
  });
  pv.querySelector("svg").innerHTML = h;
  pv.querySelector(".tip").textContent = MSG || (r.ok ? (P.some(function(_, i){ return isDg(P, i); }) ? "辺の札をタップで［軒］⇄［ケラバ］（斜めの辺：ケラバ＝屋根を壁の線で切る／軒＝斜めの面）。2本指で拡大" : "辺の札をタップで［軒］⇄［ケラバ］。2本指で拡大") : r.msg);
}
function seg(k, list, cur, extra){ return list.map(function(v){ return '<button type="button" data-' + k + '="' + v[0] + '" aria-pressed="' + (String(cur) === String(v[0])) + '">' + v[1] + (v[2] ? "<small>" + v[2] + "</small>" : "") + "</button>"; }).join("") + (extra || ""); }
function panel(r){
  var pn = BOX.querySelector(".pn"), p = prm(), x = st(), sh = BOX._tp || "", h = "";
  h += '<div class="rw tb">' + seg("tab", [["f", "① 屋根の形"], ["w", "② 工事の選び方"]], BOX._tab === "w" ? "w" : "f") + "</div>";   /* CAD-974：同じ画面で次の作業へ（タブ） */
  if (BOX._tab === "w" && G.RW974){ var hw = ""; try { hw = G.RW974.panel(r, BOX); } catch(e){ hw = '<div class="wn">' + esc(String(e && e.message || e)) + "</div>"; }
    pn.innerHTML = h + hw + '<div class="ft"><button type="button" data-back="1">◀ 図面に戻る</button><button type="button" class="go" data-v3="1">3Dで見る</button></div>'; return; }
  h += '<div class="rw"><b>形のもと</b>' + seg("tp", [["yose", "寄棟"], ["kiri", "切妻", "もう1回で棟の向き"], ["kata", "片流れ", "もう1回で向き"]], sh) + "</div>";
  if (SEL >= 0 && x && x.r.e[SEL]) h += '<div class="rw"><b>選んだ辺</b>' + seg("et", [["n", "軒"], ["k", "ケラバ"], ["w", "壁際", "家・壁に付く"]], x.r.e[SEL].t === "c" ? "k" : x.r.e[SEL].t) + "</div>";
  var KS = [2, 3, 4, 5, 6]; h += '<div class="rw"><b>勾配</b>' + seg("k", KS.map(function(v){ return [v, v + "寸"]; }), p.k) + '<button type="button" data-kx="1" aria-pressed="' + (KS.indexOf(p.k) < 0) + '">' + (KS.indexOf(p.k) < 0 ? p.k + "寸" : "他") + "</button></div>";
  /* CAD-1210（翔伍 12/24「選択できるようにして。おすすめを標準にして」）：束が立たない母屋の納め方。屋根がゆるくて束の立たない母屋がある家の時だけ、勾配のすぐ下に出す。
     何も選ばなければ標準（梁の間に掛ける）。前の屋根の画面の［詳しい設定］・立体の小屋組の板と同じ名前・同じ記録（S.moyaOsame） */
  try { var I1210 = typeof osameInfo1210 === "function" ? osameInfo1210() : null; if (I1210) h += '<div class="rw mo1210"><b>' + esc(OSAME_T1210) + "</b>" + seg("mo", G.KOYA985.OSAME.map(function(q){ return q[0] === "kake" ? [q[0], q[1], "標準（おすすめ）"] : [q[0], q[1]]; }), I1210.now) + '</div><div class="sm" style="color:#777">' + esc(I1210.setsu) + "</div>"; } catch(e){}
  var NS = [300, 450, 600, 750]; h += '<div class="rw"><b>軒の出</b>' + seg("nk", NS.map(function(v){ return [v, v]; }), p.noki) + '<button type="button" data-nx="noki" aria-pressed="' + (NS.indexOf(p.noki) < 0) + '">' + (NS.indexOf(p.noki) < 0 ? p.noki : "他") + "</button></div>";
  var KR = [150, 300, 450]; h += '<div class="rw"><b>ケラバの出</b>' + seg("kr", KR.map(function(v){ return [v, v]; }), p.keraba) + '<button type="button" data-nx="keraba" aria-pressed="' + (KR.indexOf(p.keraba) < 0) + '">' + (KR.indexOf(p.keraba) < 0 ? p.keraba : "他") + "</button></div>";
  if (r.ok){ var T = r.tot, m = function(v){ return (Math.round(v / 100) / 10).toFixed(1) + "m"; };
    h += '<div class="sm"><span>屋根 <b>' + T.area.toFixed(1) + "㎡</b></span><span>棟 <b>" + m(T.mune + T.mizu) + "</b></span><span>隅棟 <b>" + m(T.sumi) + "</b></span><span>谷 <b>" + m(T.tani) + "</b></span><span>ケラバ <b>" + m(T.kera) + "</b></span><span>軒先 <b>" + m(T.noki) + "</b></span>" + (T.kabe > 0 ? "<span>壁際 <b>" + m(T.kabe) + "</b></span>" : "") + "</div>";
    if (r.warn.length) h += '<div class="wn">' + esc(r.warn.join("／")) + "</div>";
    h += '<div class="sm" style="color:#777">' + (S_() && S_().mode === "zo" ? "見積の屋根の面積は、この形で計算しています" : "見積は［② 工事の選び方］で工事を選ぶと入ります") + "</div>"; }
  else h += '<div class="wn">' + esc(r.msg) + "</div>";
  h += '<div class="ft"><button type="button" data-back="1">◀ 図面に戻る</button><button type="button" data-old="1">前の屋根の画面</button><button type="button" class="go" data-v3="1">3Dで見る</button></div>';
  pn.innerHTML = h;
}
function setT(i, t){ var x = st(); if (!x || !x.r.e[i]) return; x.r.e[i].t = t; x.r.on = true; done(); }
function done(){ try { save(); } catch(e){} CACHE.k = ""; draw(); }
function act(e){
  var b = e.target.closest && e.target.closest("button"); if (!b || !BOX.contains(b)) return; var d = b.dataset, s = S_(), x = st(); if (!s || !x) return;
  if (d.tab){ BOX._tab = d.tab; BOX._rwPick = ""; SEL = -1; MSG = ""; draw(); return; }   /* CAD-974 */
  if (BOX._tab === "w" && G.RW974 && G.RW974.act(b, d)) return;
  if (d.back){ close(); return; }
  if (d.old){ close(); try { (G.roof805old || G.roof805)(); } catch(x2){} return; }
  if (d.mo){ s.moyaOsame = d.mo; done(); return; }   /* CAD-1210：束が立たない母屋の納め方 */
  if (d.v3){ x.r.on = true; try { save(); } catch(e2){} SHOW3D = true; close(); open3d(); return; }
  if (d.tp){ var tp = d.tp, o = {};
    if (tp === "kiri"){ var bb = bbox2(x.P), lng = bb.w >= bb.h ? "x" : "y", cyc = x.P.length > 4 ? ["arm", "x", "y"] : [lng, lng === "x" ? "y" : "x"];
      o.ridge = BOX._tp === "kiri" ? cyc[(cyc.indexOf(BOX._rx) + 1) % cyc.length] : cyc[0]; BOX._rx = o.ridge; }
    if (tp === "kata"){ var seq = ["D", "L", "U", "R"]; o.low = BOX._tp === "kata" ? seq[(seq.indexOf(BOX._lw || "D") + 1) % 4] : null; var t0 = tmpl(x.P, "kata", o); if (!o.low){ var lw = null; t0.forEach(function(t, i){ if (t === "n" && !lw){ var nv = outN(x.P, i); lw = Math.abs(nv[0]) >= Math.abs(nv[1]) ? (nv[0] > 0 ? "R" : "L") : (nv[1] > 0 ? "D" : "U"); } }); o.low = lw || "D"; } BOX._lw = o.low; }
    var tt = tmpl(x.P, tp, o); x.r.e = tt.map(function(t){ return { t: t }; }); x.r.on = true; BOX._tp = tp; SEL = -1; MSG = "";
    s.roof = tp; s.riku412 = false; s.iri446 = false; if (tp === "kiri") s.ridge = o.ridge === "arm" ? (bbox2(x.P).w >= bbox2(x.P).h ? "x" : "y") : o.ridge; if (tp === "kata") s.high = { D: "U", U: "D", L: "R", R: "L" }[o.low] || "U";   /* 前からの計算（小屋組・見積）も同じ形のもとにそろえる */
    x.r.tk = tkOf1209(s);   /* CAD-1209：今の選び方で作った形、と覚える */
    done(); return; }
  if (d.et){ setT(SEL, d.et); return; }
  if (d.k){ s.k = +d.k; x.r.on = true; done(); return; }
  if (d.kx){ openPad({ title: "屋根の勾配（寸）", unit: "寸", value: prm().k, done: function(n){ if (n !== null && n !== "" && +n > 0 && +n <= 20){ s.k = +n; done(); } } }); return; }
  if (d.nk){ s.noki = +d.nk; done(); return; }
  if (d.kr){ s.keraba = +d.kr; done(); return; }
  if (d.nx){ var key = d.nx; openPad({ title: key === "noki" ? "軒の出（壁の外から）" : "ケラバの出（壁の外から）", unit: "mm", value: prm()[key], done: function(n){ if (n !== null && n !== "" && +n >= 0 && +n <= 2000){ s[key] = +n; done(); } } }); return; }
}
function bbox2(P){ var xs = P.map(function(q){ return q[0]; }), ys = P.map(function(q){ return q[1]; }); return { w: Math.max.apply(null, xs) - Math.min.apply(null, xs), h: Math.max.apply(null, ys) - Math.min.apply(null, ys) }; }
/* 図面の上の指：タップ＝辺の切り替え、1本指＝動かす、2本指＝拡大（iPhone と同じ） */
function pdn(e){ var pv = BOX.querySelector(".pv"); try { pv.setPointerCapture(e.pointerId); } catch(x){} PTR[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.target }; GES = null; }
function pmv(e){ var q = PTR[e.pointerId]; if (!q || !VW || BOX._tab === "w") return; var ids = Object.keys(PTR);
  if (ids.length === 2){ var a = PTR[ids[0]], b = PTR[ids[1]], d0 = Math.hypot(a.x - b.x, a.y - b.y); q.x = e.clientX; q.y = e.clientY; var d1 = Math.hypot(a.x - b.x, a.y - b.y);
    if (d0 > 10){ var rc = BOX.querySelector(".pv").getBoundingClientRect(), mx = (a.x + b.x) / 2 - rc.left, my = (a.y + b.y) / 2 - rc.top, wx = (mx - VW.ox) / VW.sc, wy = (my - VW.oy) / VW.sc, z = Math.max(0.6, Math.min(8, VW.z * d1 / d0));
      VW.cx = wx - (mx - rc.width / 2) / (VW.sc / VW.z * z); VW.cy = wy - (my - (rc.height + 14) / 2) / (VW.sc / VW.z * z); VW.z = z; GES = "pinch"; draw(); } return; }
  var dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY;
  if (GES === "pan" || Math.hypot(q.x - q.x0, q.y - q.y0) > 8){ if (GES !== "pinch"){ GES = "pan"; VW.cx -= dx / VW.sc; VW.cy -= dy / VW.sc; draw(); } } }
function pup(e){ var q = PTR[e.pointerId]; delete PTR[e.pointerId]; if (!q || GES) { if (!Object.keys(PTR).length) GES = null; return; }
  var el = document.elementFromPoint(e.clientX, e.clientY), g = el && el.closest ? el.closest("[data-i]") : null;
  if (BOX._tab === "w"){ if (G.RW974) G.RW974.tap(el); return; }   /* CAD-974：断面の絵を押す */
  if (g && BOX.contains(g)){ var i = +g.getAttribute("data-i"), x = st(); if (!x || !x.r.e[i]) return; var t = x.r.e[i].t;
    if (SEL !== i){ SEL = i; } setT(i, t === "n" ? "k" : "n"); MSG = ""; }
  else if (SEL >= 0){ SEL = -1; draw(); } }
function open(){
  if (!BOX){
    var stl = document.createElement("style"); stl.id = "roof973css"; stl.textContent = CSS; document.head.appendChild(stl);
    BOX = document.createElement("div"); BOX.id = "roof973"; BOX.innerHTML = '<div class="pv"><svg xmlns="http://www.w3.org/2000/svg"></svg><div class="tip"></div></div><div class="pn"></div>';
    document.body.appendChild(BOX); BOX.querySelector(".pn").addEventListener("click", act);
    var pv = BOX.querySelector(".pv"); pv.addEventListener("pointerdown", pdn); pv.addEventListener("pointermove", pmv); pv.addEventListener("pointerup", pup); pv.addEventListener("pointercancel", function(e){ delete PTR[e.pointerId]; GES = null; });
    window.addEventListener("resize", function(){ if (BOX && BOX.style.display === "flex") draw(); });
  }
  var x = st(); if (x){ x.r.on = true; try { save(); } catch(e){} }
  var hb = 0; try { hb = Math.max(0, Math.round(document.querySelector("header.top").getBoundingClientRect().bottom)); } catch(e){}
  BOX.style.top = hb + "px"; BOX.style.display = "flex"; SEL = -1; MSG = ""; VW = null; BOX._tp = ""; BOX._rwPick = ""; draw();
}
function close(){ if (BOX) BOX.style.display = "none"; try { if (G.ZUMEN && ZUMEN.redraw) ZUMEN.redraw(); } catch(e){} }
G.ROOF973.redraw = function(){ CACHE.k = ""; if (BOX && BOX.style.display === "flex") draw(); }; G.ROOF973.close = close;   /* CAD-974 */
function open3d(){ var r3 = G.RITTAI; if (!r3) return; Promise.resolve(r3.open({})).then(function(){ try { r3.view("top"); } catch(x){} try { r3.roof973 && r3.roof973(); } catch(x){} }); }
(function hookOpen(){ if (typeof G.roof805 !== "function"){ setTimeout(hookOpen, 300); return; } if (G.roof805.__r973) return; G.roof805old = G.roof805; var f = function(){ open(); }; f.__r973 = 1; G.roof805 = f; })();
(function hookOut(){ if (typeof G.kansei806 !== "function"){ setTimeout(hookOut, 400); return; } if (G.kansei806.__r973) return;   /* 「外から見る」は屋根もかけて見せる */
  var o = G.kansei806, f = function(){ var r = o.apply(this, arguments); try { var bt = document.querySelector('#kansei806 [data-k="out"]'); if (bt && !bt.__r973){ bt.__r973 = 1; bt.addEventListener("click", function(){ SHOW3D = true; }, true); } } catch(e){} return r; }; f.__r973 = 1; G.kansei806 = f; })();

/* ---------- 3D（立体）の屋根：立体の「外まわり」と一緒に作る（RITTAI の outBuild から呼ぶ） ---------- */
var MAT = null;
function roofTex(T){
  var c = document.createElement("canvas"); c.width = 256; c.height = 256; var g = c.getContext("2d"), i, j;
  g.fillStyle = "#5d636b"; g.fillRect(0, 0, 256, 256);
  for (j = 0; j < 8; j++){ var y = j * 32; g.fillStyle = "rgba(255,255,255,.07)"; g.fillRect(0, y + 2, 256, 12); g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(0, y + 28, 256, 4);
    for (i = 0; i < 8; i++){ var xx = i * 32 + (j % 2) * 16; g.fillStyle = "rgba(0,0,0,.16)"; g.fillRect(xx, y, 2, 30); g.fillStyle = "rgba(255,255,255," + (0.02 + ((i * 7 + j * 3) % 5) * 0.012).toFixed(3) + ")"; g.fillRect(xx + 2, y, 30, 28); } }
  var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if ("colorSpace" in t) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function mats(T){ if (MAT) return MAT; MAT = { roof: new T.MeshStandardMaterial({ map: roofTex(T), roughness: 0.62, metalness: 0.08, side: T.DoubleSide }), soffit: new T.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.8, side: T.DoubleSide }), fascia: new T.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.6, side: T.DoubleSide }), cap: new T.MeshStandardMaterial({ color: 0x4b5057, roughness: 0.5, metalness: 0.1 }), wall: new T.MeshStandardMaterial({ color: 0xeee8dc, roughness: 0.85, side: T.DoubleSide }) }; return MAT; }
function sig3d(M){ if (!SHOW3D) return "r973:off"; try { var r = res(); return "r973:" + CACHE.k + ":" + (M && M.fi) + ":" + (M && M.ch); } catch(e){ return "r973:x"; } }
function build3d(T, Gp, M, K, matFn){
  if (!SHOW3D || !T || !Gp) return 0;
  var two = isTwo(); if (two && !(M && M.fi >= 1)) return 0;   /* 2階建ての1階を見ている時は出さない */
  var r = res(); if (!r.ok) return 0;
  var A = mats(T), grp = new T.Group(); grp.name = "roof973"; var TK = 120, tris = 0;
  var wallM = A.wall; try { if (typeof matFn === "function"){ var mm = matFn("ext"); if (mm) wallM = mm; } } catch(e){}
  function addMesh(pos, uv, m, flipUp){ if (!pos.length) return; var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); var me = new T.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; grp.add(me); tris += pos.length / 9; }
  r.faces.forEach(function(f){
    var poly = f.poly, n = poly.length, d = [-f.n[1], f.n[0]], sl = Math.sqrt(1 + f.s * f.s), TS = 1100;
    var tri = T.ShapeUtils.triangulateShape(poly.map(function(q){ return new T.Vector2(q[0], q[1]); }), []);
    var top = [], uvT = [], bot = [];
    tri.forEach(function(t3){ var ids = t3.slice(), a = poly[ids[0]], b = poly[ids[1]], c = poly[ids[2]];
      if (crs([b[0] - a[0], b[1] - a[1]], [c[0] - a[0], c[1] - a[1]]) > 0) ids = [ids[0], ids[2], ids[1]];   /* 上を向く順に（平面の y は奥＝ワールドの Z） */
      ids.forEach(function(k){ var q = poly[k]; top.push(q[0] * K, q[2] * K, q[1] * K); uvT.push((q[0] * d[0] + q[1] * d[1]) / TS, (q[0] * f.n[0] + q[1] * f.n[1]) * sl / TS); });
      [ids[0], ids[2], ids[1]].forEach(function(k){ var q = poly[k]; bot.push(q[0] * K, (q[2] - TK) * K, q[1] * K); }); });
    addMesh(top, uvT, A.roof); addMesh(bot, null, A.soffit);
    var sd = [];   /* 屋根の厚み（鼻隠し・破風） */
    for (var i = 0; i < n; i++){ var a = poly[i], b = poly[(i + 1) % n], a0 = [a[0] * K, a[2] * K, a[1] * K], b0 = [b[0] * K, b[2] * K, b[1] * K], a1 = [a0[0], (a[2] - TK) * K, a0[2]], b1 = [b0[0], (b[2] - TK) * K, b0[2]];
      sd.push.apply(sd, a0.concat(b0, b1, a0, b1, a1)); }
    addMesh(sd, null, A.fascia);
  });
  r.lines.forEach(function(l){   /* 棟・隅棟の上の冠（棟瓦） */
    if (l.k !== "mune" && l.k !== "sumi" && l.k !== "mizu") return;
    var a = new T.Vector3(l.a[0] * K, l.a[2] * K, l.a[1] * K), b = new T.Vector3(l.b[0] * K, l.b[2] * K, l.b[1] * K), L = a.distanceTo(b); if (L < 0.05) return;
    var me = new T.Mesh(new T.BoxGeometry(L, l.k === "mizu" ? 0.05 : 0.09, l.k === "mizu" ? 0.12 : 0.22), A.cap); me.position.copy(a).add(b).multiplyScalar(0.5); me.position.y += 0.025;
    me.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), b.clone().sub(a).normalize()); me.castShadow = true; grp.add(me); tris += 12; });
  /* 外壁の上（天井の高さ〜屋根の下）を外壁でふさぐ：妻の三角・軒の帯・片流れの高い壁
     CAD-1160（翔伍 12/16「中が透けるの治ってない」）：この壁は片面の材なので、表を外へ向けて並べる（今までは外形の回り方しだいで表が家の中を向き、
     外から見ると消えて、片流れの高い側などから中が透けていた）。角で隣の辺とすき間が出ないよう、両端を外壁の厚み分（75）のばす */
  var P = r.P0, wt = (M && M.ch) || (+(S_() || {}).ch || 2400), pos = [], uv = [], OF = 75;
  for (var i = 0; i < P.length; i++){
    var a = P[i], b = P[(i + 1) % P.length], L = dist(a, b); if (L < 50) continue; var N = Math.max(2, Math.ceil(L / 120)), nv = outN(P, i), prev = null;
    var dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L, flip = (-dy * nv[0] + dx * nv[1]) < 0;   /* 下の並び（前→今→今の上）の表が、外（nv）を向かない時は並びを逆に */
    for (var j = 0; j <= N; j++){ var uu = -OF + (L + 2 * OF) * j / N, us = Math.max(2, Math.min(L - 2, uu)), x = a[0] + dx * uu, y = a[1] + dy * uu, z = hAt(r, a[0] + dx * us - nv[0] * 2, a[1] + dy * us - nv[1] * 2); z = z === null ? wt : z - TK; var cur = [x + nv[0] * OF, y + nv[1] * OF, Math.max(wt, z), uu];
      if (prev && (cur[2] > wt + 5 || prev[2] > wt + 5)){ var p0 = [prev[0] * K, wt * K, prev[1] * K], p1 = [cur[0] * K, wt * K, cur[1] * K], p2 = [cur[0] * K, cur[2] * K, cur[1] * K], p3 = [prev[0] * K, prev[2] * K, prev[1] * K];
        var q0 = [prev[3] * K, wt * K], q1 = [cur[3] * K, wt * K], q2 = [cur[3] * K, cur[2] * K], q3 = [prev[3] * K, prev[2] * K];
        if (!flip){ pos.push.apply(pos, p0.concat(p1, p2, p0, p2, p3)); uv.push.apply(uv, q0.concat(q1, q2, q0, q2, q3)); }
        else { pos.push.apply(pos, p0.concat(p2, p1, p0, p3, p2)); uv.push.apply(uv, q0.concat(q2, q1, q0, q3, q2)); } }
      prev = cur; } }
  addMesh(pos, uv, wallM);
  grp.userData.tris = tris; Gp.add(grp); return tris;
}
/* 立体の［屋根］ボタン（上から見ている時だけ） */
var B3 = null;
function ui3d(mid, view){
  if (!mid) return; if (!B3){ B3 = document.createElement("button"); B3.type = "button"; B3.id = "roof973b";
    B3.style.cssText = "position:absolute;left:8px;top:8px;z-index:3;min-width:64px;min-height:38px;padding:0 12px;border-radius:19px;border:1px solid #c7c7cc;background:rgba(255,255,255,.96);color:#1d1d1f;font:700 13px system-ui,sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.2)";
    B3.addEventListener("click", function(e){ e.stopPropagation(); SHOW3D = !SHOW3D; try { G.RITTAI.roof973(); } catch(x){} lbl(); }); }
  if (B3.parentNode !== mid) mid.appendChild(B3);
  B3.style.display = view === "top" ? "" : "none"; lbl();
  function lbl(){ B3.textContent = SHOW3D ? "屋根をはずす" : "屋根をのせる"; B3.setAttribute("aria-pressed", String(SHOW3D)); }
}
Object.assign(R973, { res: res, st: st, planes413: planes413, open: open, close: close, build3d: build3d, sig3d: sig3d, ui3d: ui3d, show3d: function(v){ if (arguments.length) SHOW3D = !!v; return SHOW3D; }, tmpl: tmpl });
})(typeof window !== "undefined" ? window : globalThis);
