// @block meas963
/* ---------- CAD-963（翔伍 12/07「図面書かずに距離計ではかっていくだけで図面できるようにできる？」）----------
   ［描き直す］の「指でなぞって、家の形を描く」の下に［📏 距離計で測って描く］。1部屋を測るだけで外形ができる。
   ・角に立って、壁に沿って1周。1本目は右へ。次の角が入隅なら右へ（最初から選んである）、出隅なら［出隅］を押すと左へ
   ・最後の壁も測る（翔伍 12/07）。始めの角に戻ったら（300mm以内）、横・縦のずれを出す。ずれは同じ向きの壁に長さの割合で配って閉じる
   ・距離計は壁の面から面（内法）。図面は通り芯なので、外壁の厚み150（芯から75ずつ）を外へ足して芯に直す。角の位置が455の倍数から25mm以内ならそろえる
   ・数字は距離計（LZ932 の put を先に受ける）か、数字を押して手で入れる
   ---------- CAD-964（翔伍 12/07「隣の部屋をつなぐ」を選んだ）----------
   ・1部屋作ったら画面は閉じずに家の絵になる（同じ画面で次へ）。緑の壁を押す → 向こうの部屋の橙の角から1周測る → 家に足す
   ・測った部屋は S.m963 = {rooms:[{o,w}], off, hist} に持つ。部屋の座標＝1部屋目の始めの角（内側）が0,0。図面の座標＝部屋の座標＋off
   ・家は毎回、測った部屋ぜんぶから作り直す：内法を60（間仕切り120の半分）ずつ外へ広げて重ね、外周はさらに15足して芯75に。
     部屋と部屋の間は間仕切り（m963:true の印。手で足した間仕切りは触らない）。50mm以内の小さなずれは先に測った部屋にそろえる。
     測っていない中の空き（廊下など）は家の中として扱い、まわりに壁を立てる
   ・図面を手で直した後（hist が今の図面と合わない）は、つながず新しく測る。戻すで戻した時は、合う所まで戻ってつなげる
   ・建具・付けた物は、前の位置に近い壁へ付け直す（無ければ配置だけ外して残す＝thinParts142 と同じ安全側）
   ---------- CAD-966（翔伍 12/07「窓・ドアも測って置く」。高さは「押した人だけ」＝ア）----------
   ・家の絵（pick）の［🪟 窓・ドアを測る］→ 窓かドアを選ぶ → 壁（青）を押す（押した所に近い角が始め＝橙）
   ・距離計で「角から端」「幅」の2回。窓だけ［高さも測る］を押すと「床から窓の下」「窓の高さ」も続けて測る
   ・置くのは測り終わった時にすぐ（先に場所・あとで物）。種類は幅・高さに一番近い物を仮に入れ、仕様で選び直す
   ・測った窓・ドアは今ある物なので「既存のまま」（st:"keep"＝見積に入らない）。付け直しは CAD-964 の rehost を使う
   ・置けない時は理由を出す：壁の長さを超える・もう建具がある・撤去する壁
   ---------- CAD-967（翔伍 12/07「測った方を優先」「消しましたはなんで出るの？直して」）----------
   ・高さも測った窓は sa.sill に窓の下の高さ。アプリ全体で MS966(sa) が決まり（上端2030など）より先に使う
   ・作り直しで70mm以内に壁が無い窓・ドア・壁の物は、同じ面の壁へ付け直す（rehost の2回目）。外した時だけ数を出す
   ・作り直しの保存では「〜を消しました［元に戻す］」を出さない（BAN788_QUIET） */
(function(){
  "use strict";
  if (window.MEAS963) return;
  var T = 150, TP = 120, CLOSE = 300, SNAP = 25, MERGE = 50, ADD = (T - TP) / 2;
  var RIGHT = { R: "D", D: "L", L: "U", U: "R" }, LEFT = { R: "U", U: "L", L: "D", D: "R" }, REV = { R: "L", L: "R", U: "D", D: "U" };
  var VEC = { R: [1, 0], D: [0, 1], L: [-1, 0], U: [0, -1] };
  var F = function(v){ return Math.round(v).toLocaleString("ja-JP"); };
  var circ = function(n){ return n >= 1 && n <= 20 ? String.fromCharCode(0x245F + n) : "(" + n + ")"; };
  var $ = function(i){ return document.getElementById(i); };
  var hz = function(d){ return d === "R" || d === "L"; };
  var nrm = function(d){ var v = VEC[d]; return [v[1], -v[0]]; };   /* 外向き（進む向きの左）。中は右 */
  var num = function(a, b){ return a - b; };
  var clone = function(o){ return JSON.parse(JSON.stringify(o)); };
  var P = null, W = [], turn = "in", closed = null;
  var R = [], mode = "meas", base = null, err = "", view = null, cands = [], edited = false;
  var wk = { kind: "win", tall: false, sel: null, v: [], last: null, n: 0 }, wc = [];   /* CAD-966 窓・ドアを測る */
  try { if (Array.isArray(FLOOR_KEYS) && FLOOR_KEYS.indexOf("m963") < 0) FLOOR_KEYS.push("m963"); } catch(e){}   /* 階ごとに持つ */

  function o0(){ return base ? base.o : [0, 0]; }
  function nextDir(){ if (!W.length) return base ? base.d0 : "R"; return (turn === "out" ? LEFT : RIGHT)[W[W.length - 1].d]; }
  function walk(list, o){ o = o || [0, 0]; var x = o[0], y = o[1], out = [[x, y]]; list.forEach(function(w){ x += VEC[w.d][0] * w.v; y += VEC[w.d][1] * w.v; out.push([x, y]); }); return out; }
  /* 1周したか：4本以上・最後の壁が1本目と直角・始めの角から300mm以内 */
  function closeCheck(force){
    if (W.length < 4) return null;
    var e = walk(W)[W.length], last = W[W.length - 1].d;
    if (!force && (hz(last) === hz(W[0].d) || Math.abs(e[0]) > CLOSE || Math.abs(e[1]) > CLOSE)) return null;
    var sh = 0, sv = 0; W.forEach(function(w){ if (hz(w.d)) sh += w.v; else sv += w.v; });
    if (!sh || !sv) return null;
    var fixW = W.map(function(w){ var h = hz(w.d), s = (w.d === "R" || w.d === "D") ? 1 : -1, dd = h ? e[0] : e[1], tot = h ? sh : sv; return { d: w.d, v: w.v - s * dd * w.v / tot }; });
    return { dx: e[0], dy: e[1], W: fixW };
  }

  /* ---------- 形の道具（全部 mm・直角の多角形） ---------- */
  function clean(p){
    p = p.map(function(q){ return [Math.round(q[0]), Math.round(q[1])]; });
    for (var go = true; go && p.length > 2;){
      go = false;
      for (var i = 0; i < p.length; i++){
        var a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length];
        if ((a[0] === b[0] && a[1] === b[1]) || (a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1])){ p.splice(i, 1); go = true; break; }
      }
    }
    return p;
  }
  function dirsOf(p){ return p.map(function(a, i){ var b = p[(i + 1) % p.length]; return b[0] > a[0] ? "R" : b[0] < a[0] ? "L" : b[1] > a[1] ? "D" : "U"; }); }
  function grow(p, h){ var d = dirsOf(p), n = p.length; return p.map(function(q, i){ var a = nrm(d[(i + n - 1) % n]), b = nrm(d[i]); return [q[0] + (a[0] + b[0]) * h, q[1] + (a[1] + b[1]) * h]; }); }
  function area(p){ var a = 0; p.forEach(function(q, i){ var r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }); return a / 2; }   /* 時計回り（中が右）で＋ */
  function inPoly(pt, poly){ var c = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++){ var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; }
  /* 測った部屋 → 内法の角（部屋の座標）。丸めで閉じなくならないよう、最後の角を始めの角にそろえる */
  function roomPoly(r){
    var n = r.w.length, p = walk(r.w, r.o).slice(0, n).map(function(q){ return [Math.round(q[0]), Math.round(q[1])]; });
    if (hz(r.w[n - 1].d)) p[n - 1][1] = p[0][1]; else p[n - 1][0] = p[0][0];
    p = clean(p); if (p.length >= 4 && area(p) < 0) p.reverse();   /* 逆回りに測った時も、中を右にそろえる */
    return p;
  }
  /* 455にそろえる時の基準＝1部屋目の始めの角の芯（CAD-963 と同じ） */
  function origin(r){ var n = r.w.length, a = nrm(r.w[n - 1].d), b = nrm(r.w[0].d), h = T / 2; return [r.o[0] + (a[0] + b[0]) * h, r.o[1] + (a[1] + b[1]) * h]; }
  function mergeSegs(S0){
    var out = [];
    [true, false].forEach(function(vert){
      var g = {};
      S0.forEach(function(s){
        var v = s[0] === s[2]; if (v !== vert) return;
        var k = v ? s[0] : s[1], lo = v ? Math.min(s[1], s[3]) : Math.min(s[0], s[2]), hi = v ? Math.max(s[1], s[3]) : Math.max(s[0], s[2]);
        if (hi - lo < 1) return; (g[k] = g[k] || []).push([lo, hi]);
      });
      Object.keys(g).forEach(function(k){
        var L = g[k].sort(function(a, b){ return a[0] - b[0]; }), cur = null, kk = +k;
        L.forEach(function(r){ if (cur && r[0] <= cur[1]) cur[1] = Math.max(cur[1], r[1]); else { if (cur) out.push(vert ? [kk, cur[0], kk, cur[1]] : [cur[0], kk, cur[1], kk]); cur = [r[0], r[1]]; } });
        if (cur) out.push(vert ? [kk, cur[0], kk, cur[1]] : [cur[0], kk, cur[1], kk]);
      });
    });
    return out;
  }

  /* ---------- 測った部屋ぜんぶ → 家（外形の芯・間仕切り）。部屋の座標で返す ---------- */
  function build(rooms){
    var polys = [], i, j, m;
    for (i = 0; i < rooms.length; i++){ var rp = roomPoly(rooms[i]); if (rp.length < 4) return { bad: "部屋" + (i + 1) + "の形が作れません" }; polys.push(rp); }
    /* 内法を60ずつ外へ。隣の部屋とは間仕切りの芯でちょうど接する */
    var gp = polys.map(function(p){ return grow(p, TP / 2); });
    /* 50mm以内の座標は、先に測った部屋の値にそろえる（測りの小さなずれ・すき間をなくす） */
    var KX = [], KY = [];
    var near = function(K, v){ var b = null; K.forEach(function(k){ if (Math.abs(k - v) <= MERGE && (b === null || Math.abs(k - v) < Math.abs(b - v))) b = k; }); if (b === null){ K.push(v); return v; } return b; };
    gp = gp.map(function(p){ return clean(p.map(function(q){ return [near(KX, q[0]), near(KY, q[1])]; })); });
    for (i = 0; i < gp.length; i++) if (gp[i].length < 4) return { bad: "部屋" + (i + 1) + "が小さすぎます" };
    var xs = [], ys = [];
    gp.forEach(function(p){ p.forEach(function(q){ if (xs.indexOf(q[0]) < 0) xs.push(q[0]); if (ys.indexOf(q[1]) < 0) ys.push(q[1]); }); });
    xs.sort(num); ys.sort(num);
    var nx = xs.length - 1, ny = ys.length - 1, own = new Array(nx * ny);
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++){
      var c = [(xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2], k = -1;
      for (m = 0; m < gp.length; m++) if (inPoly(c, gp[m])){ if (k >= 0) return { bad: "部屋" + (k + 1) + "と部屋" + (m + 1) + "が重なります（測り間違いか、つなぐ角がちがうかも）" }; k = m; }
      own[j * nx + i] = k;
    }
    /* 外とつながらない空き（廊下など測っていない所）は家の中（-2） */
    var OUT = -9, st = [];
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) if ((i === 0 || j === 0 || i === nx - 1 || j === ny - 1) && own[j * nx + i] === -1){ own[j * nx + i] = OUT; st.push([i, j]); }
    while (st.length){
      var q0 = st.pop();
      for (m = 0; m < 4; m++){ var a1 = q0[0] + [1, -1, 0, 0][m], b1 = q0[1] + [0, 0, 1, -1][m]; if (a1 >= 0 && b1 >= 0 && a1 < nx && b1 < ny && own[b1 * nx + a1] === -1){ own[b1 * nx + a1] = OUT; st.push([a1, b1]); } }
    }
    var hole = false;
    for (i = 0; i < own.length; i++) if (own[i] === -1){ own[i] = -2; hole = true; }
    var In = function(a, b){ return a >= 0 && b >= 0 && a < nx && b < ny && own[b * nx + a] !== OUT; };
    /* 外周：家のマスと外の境目（時計回り＝中が右） */
    var E = [];
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++){
      if (!In(i, j)) continue;
      if (!In(i, j - 1)) E.push([xs[i], ys[j], xs[i + 1], ys[j]]);
      if (!In(i + 1, j)) E.push([xs[i + 1], ys[j], xs[i + 1], ys[j + 1]]);
      if (!In(i, j + 1)) E.push([xs[i + 1], ys[j + 1], xs[i], ys[j + 1]]);
      if (!In(i - 1, j)) E.push([xs[i], ys[j + 1], xs[i], ys[j]]);
    }
    if (!E.length) return { bad: "家の形が作れません" };
    var from = {}, sd = function(e){ return e[2] > e[0] ? "R" : e[2] < e[0] ? "L" : e[3] > e[1] ? "D" : "U"; };
    E.forEach(function(e, k2){ var key = e[0] + "," + e[1]; (from[key] = from[key] || []).push(k2); });
    var s0 = 0; E.forEach(function(e, k2){ if (e[1] < E[s0][1] || (e[1] === E[s0][1] && e[0] < E[s0][0])) s0 = k2; });
    var used = {}, nUsed = 0, loop = [], cur = s0;
    while (!used[cur]){
      used[cur] = 1; nUsed++; var e0 = E[cur]; loop.push([e0[0], e0[1]]);
      var cand = (from[e0[2] + "," + e0[3]] || []).filter(function(k2){ return !used[k2]; });
      if (!cand.length) break;
      if (cand.length > 1){ var d0 = sd(e0), rk = function(d){ return d === RIGHT[d0] ? 0 : d === d0 ? 1 : 2; }; cand.sort(function(a, b){ return rk(sd(E[a])) - rk(sd(E[b])); }); }   /* 角で触れている所は右へ */
      cur = cand[0];
    }
    if (nUsed !== E.length) return { bad: "離れた部屋があります（つなぐ壁がちがうかも）" };
    var out = clean(loop);
    /* 間仕切り：ちがう部屋（または測っていない空き）の境目 */
    var segs = [];
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++){
      var a0 = own[j * nx + i]; if (a0 === OUT) continue;
      if (i < nx - 1){ var b0 = own[j * nx + i + 1]; if (b0 !== OUT && b0 !== a0) segs.push([xs[i + 1], ys[j], xs[i + 1], ys[j + 1]]); }
      if (j < ny - 1){ var c0 = own[(j + 1) * nx + i]; if (c0 !== OUT && c0 !== a0) segs.push([xs[i], ys[j + 1], xs[i + 1], ys[j + 1]]); }
    }
    segs = mergeSegs(segs);
    /* 外周は芯75に（今は60なので15外へ）。外周に当たっている間仕切りの端も一緒に動かす */
    var od = dirsOf(out), n = out.length;
    var moveEnd = function(px, py, vert){
      for (var k3 = 0; k3 < n; k3++){
        var a = out[k3], b = out[(k3 + 1) % n];
        if (vert && a[1] === b[1] && py === a[1] && px >= Math.min(a[0], b[0]) && px <= Math.max(a[0], b[0])) return [px, py + nrm(od[k3])[1] * ADD];
        if (!vert && a[0] === b[0] && px === a[0] && py >= Math.min(a[1], b[1]) && py <= Math.max(a[1], b[1])) return [px + nrm(od[k3])[0] * ADD, py];
      }
      return [px, py];
    };
    segs = segs.map(function(s){ var v = s[0] === s[2], p1 = moveEnd(s[0], s[1], v), p2 = moveEnd(s[2], s[3], v); return [p1[0], p1[1], p2[0], p2[1]]; });
    out = grow(out, ADD);
    /* 455にそろえる（角の位置で。外周も間仕切りも同じ物差しなので、ずれない） */
    var O = origin(rooms[0]), mod = 455;
    try { if (typeof MOD === "number" && MOD > 0) mod = MOD * 2; } catch(e){}
    var sn = function(v, o){ var d = v - o, mm = Math.round(d / mod) * mod; return o + (Math.abs(d - mm) <= SNAP ? mm : Math.round(d)); };
    out = clean(out.map(function(q){ return [sn(q[0], O[0]), sn(q[1], O[1])]; }));
    segs = mergeSegs(segs.map(function(s){ return [sn(s[0], O[0]), sn(s[1], O[1]), sn(s[2], O[0]), sn(s[3], O[1])]; }).filter(function(s){ return Math.abs(s[2] - s[0]) + Math.abs(s[3] - s[1]) >= 100; }));
    if (out.length < 4) return { bad: "家の形が作れません" };
    if (area(out) < 0) out.reverse();
    return { out: out, parts: segs, polys: polys, hole: hole };
  }
  /* 外形（芯の角）→ S.edges。始めは左上の角（そこから右へ）。各向きの最後の辺は solve で閉じる */
  function edgesOf(out){
    var s = 0, n = out.length; out.forEach(function(q, i){ if (q[1] < out[s][1] || (q[1] === out[s][1] && q[0] < out[s][0])) s = i; });
    var p = out.slice(s).concat(out.slice(0, s));
    var E = p.map(function(a, i){ var b = p[(i + 1) % n]; return { d: b[0] > a[0] ? "R" : b[0] < a[0] ? "L" : b[1] > a[1] ? "D" : "U", v: Math.round(Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1])), set: true }; });
    [["R", "L"], ["D", "U"]].forEach(function(ax){ var ii = E.map(function(q, j){ return j; }).filter(function(j){ return ax.indexOf(E[j].d) >= 0; }); if (ii.length) E[ii[ii.length - 1]].set = false; });
    return { E: E, start: p[0] };
  }

  /* ---------- 図面に入れる ---------- */
  function sig(){
    var v = [];
    (S.edges || []).forEach(function(e){ v.push(+e.v || 0); });
    if (S.po) v.push(+S.po[0] || 0, +S.po[1] || 0);
    (S.parts2D || []).forEach(function(q){ if (q && q.m963) v.push(q.x1, q.y1, q.x2, q.y2); });
    return { d: (S.edges || []).map(function(e){ return e.d; }).join("") + "|" + (S.parts2D || []).filter(function(q){ return q && q.m963; }).length, v: v };
  }
  function same(a, b){ if (!a || !b || a.d !== b.d || !a.v || a.v.length !== b.v.length) return false; for (var i = 0; i < a.v.length; i++) if (Math.abs(a.v[i] - b.v[i]) > 5) return false; return true; }   /* 2.5mm の丸め（snap5All）では外れない */
  function resume(){
    var st = S.m963; if (!st || !Array.isArray(st.rooms) || !Array.isArray(st.hist) || !S.edges) return 0;
    var cur = sig();
    for (var k = Math.min(st.hist.length, st.rooms.length); k >= 1; k--) if (same(st.hist[k - 1], cur)) return k;
    return 0;
  }
  function hostSeg(t, i){
    if (t === "p"){ var q = (S.parts2D || [])[i]; return q ? [[q.x1, q.y1], [q.x2, q.y2]] : null; }
    var pv = pts(); if (!pv[i]) return null; return [pv[i], pv[(i + 1) % pv.length]];
  }
  /* 建具・付けた物の今の位置（図面の座標）を控える */
  function spans(){
    var L = [];
    var put = function(o, k, t, i, p0, w){
      var g = hostSeg(t, i); if (!g) return; var len = Math.hypot(g[1][0] - g[0][0], g[1][1] - g[0][1]); if (!(len > 1)) return;
      var u = [(g[1][0] - g[0][0]) / len, (g[1][1] - g[0][1]) / len];
      L.push({ o: o, k: k, t: t, a: [g[0][0] + u[0] * p0, g[0][1] + u[1] * p0], b: [g[0][0] + u[0] * (p0 + w), g[0][1] + u[1] * (p0 + w)] });
    };
    (S.sashes || []).forEach(function(s){
      if (!s || s.drawn === false) return;
      var t = s.host ? s.host.t : (typeof s.wall === "number" ? "e" : null), i = s.host ? s.host.i : s.wall;
      if (t !== "e" && t !== "p") return; put(s, "s", t, i, +s.pos || 0, +s.w || 0);
    });
    (S.fx || []).forEach(function(f){ if (!f || typeof f.w !== "number" || f.w < 0) return; put(f, "f", f.w >= 100 ? "p" : "e", f.w >= 100 ? f.w - 100 : f.w, +f.u || 0, +f.len || 0); });
    return L;
  }
  /* 作り直した図面で、一番近い同じ向きの壁へ付け直す（70mm以内）。無ければ建具は配置だけ外す */
  function rehost(L){
    if (!L.length) return 0;
    var H = [], pv = pts();
    pv.forEach(function(a, i){ if (S.edges[i] && S.edges[i].d !== "A") H.push({ t: "e", i: i, a: a, b: pv[(i + 1) % pv.length] }); });
    (S.parts2D || []).forEach(function(q, i){ H.push({ t: "p", i: i, a: [q.x1, q.y1], b: [q.x2, q.y2] }); });
    var miss = [], placed = [], hid = 0;
    var setS = function(o, best){ o.host = { t: best.h.t, i: best.h.i }; o.wall = best.h.t === "e" ? best.h.i : -1; o.pos = Math.round(best.pos); placed.push({ t: best.h.t, i: best.h.i, lo: o.pos, hi: o.pos + (+o.w || 0) }); };
    L.forEach(function(sp){
      var best = null;
      H.forEach(function(h){
        var len = Math.hypot(h.b[0] - h.a[0], h.b[1] - h.a[1]); if (len < 1) return;
        var u = [(h.b[0] - h.a[0]) / len, (h.b[1] - h.a[1]) / len];
        var pr = function(p){ var vx = p[0] - h.a[0], vy = p[1] - h.a[1]; return [vx * u[0] + vy * u[1], Math.abs(vx * u[1] - vy * u[0])]; };
        var A = pr(sp.a), B = pr(sp.b), lo = Math.min(A[0], B[0]), hi = Math.max(A[0], B[0]);
        if (A[1] > 70 || B[1] > 70 || lo < -70 || hi > len + 70) return;
        var sc = A[1] + B[1]; if (!best || sc < best.sc) best = { h: h, sc: sc, pos: Math.max(0, Math.min(lo, len - (hi - lo))) };
      });
      var o = sp.o;
      if (!best){ miss.push(sp); return; }
      if (sp.k === "s") setS(o, best);
      else { o.w = best.h.t === "p" ? 100 + best.h.i : best.h.i; o.u = Math.round(best.pos); }
    });
    /* CAD-967：70mm以内に壁が無い時（部屋の大きさが変わった時など）は、同じ面の壁（外壁は同じ向き・間仕切りは平行で600mm以内）へ。
       位置は前の真ん中に一番近い所。窓・ドアは他の建具と重ならない所だけ。それでも無い時だけ図面から外す */
    miss.forEach(function(sp){
      var w = Math.hypot(sp.b[0] - sp.a[0], sp.b[1] - sp.a[1]), o = sp.o, best = null;
      if (w > 0) {
        var su = [(sp.b[0] - sp.a[0]) / w, (sp.b[1] - sp.a[1]) / w], mid = [(sp.a[0] + sp.b[0]) / 2, (sp.a[1] + sp.b[1]) / 2];
        H.forEach(function(h){
          if (sp.t && h.t !== sp.t) return;
          var len = Math.hypot(h.b[0] - h.a[0], h.b[1] - h.a[1]); if (len < w) return;
          var u = [(h.b[0] - h.a[0]) / len, (h.b[1] - h.a[1]) / len], dot = u[0] * su[0] + u[1] * su[1];
          if (sp.t === "e" ? dot < 0.99 : Math.abs(dot) < 0.99) return;
          var vx = mid[0] - h.a[0], vy = mid[1] - h.a[1], along = vx * u[0] + vy * u[1], perp = Math.abs(vx * u[1] - vy * u[0]);
          if (sp.t !== "e" && perp > 600) return;
          var pos = Math.max(0, Math.min(len - w, along - w / 2)), out = along < 0 ? -along : along > len ? along - len : 0;
          if (sp.k === "s"){
            var busy = function(v){ return placed.some(function(q){ return q.t === h.t && q.i === h.i && v < q.hi && q.lo < v + w; }); };
            if (busy(pos)){
              var cs = []; placed.forEach(function(q){ if (q.t === h.t && q.i === h.i) cs.push(q.hi + 50, q.lo - w - 50); });
              cs = cs.filter(function(v){ return v >= 0 && v <= len - w && !busy(v); }).sort(function(a, b){ return Math.abs(a - pos) - Math.abs(b - pos); });
              if (!cs.length) return; pos = cs[0];
            }
          }
          var sc = perp + out * 2; if (!best || sc < best.sc) best = { h: h, sc: sc, pos: pos };
        });
      }
      if (sp.k === "s"){ if (best) setS(o, best); else { o.host = null; o.drawn = false; hid++; } }
      else if (best){ o.w = best.h.t === "p" ? 100 + best.h.i : best.h.i; o.u = Math.round(best.pos); }
    });
    return hid;
  }
  function shiftAll(dx, dy){
    var mv = function(o, kx, ky){ if (o && typeof o[kx] === "number") o[kx] += dx; if (o && typeof o[ky] === "number") o[ky] += dy; };
    (S.parts2D || []).forEach(function(q){ mv(q, "x1", "y1"); mv(q, "x2", "y2"); });
    (S.tare || []).forEach(function(q){ mv(q, "x1", "y1"); mv(q, "x2", "y2"); });
    ["tatami", "zones", "roomRecs"].forEach(function(k){ (S[k] || []).forEach(function(r){ mv(r, "x0", "y0"); mv(r, "x1", "y1"); }); });
    ["tenken", "lights"].forEach(function(k){ (S[k] || []).forEach(function(o){ mv(o, "x", "y"); }); });
    ["roomNames", "roomFin"].forEach(function(k){ (S[k] || []).forEach(function(e){ if (e && Array.isArray(e.p)) mv(e.p, 0, 1); }); });
    if (Array.isArray(S.roomPt)) mv(S.roomPt, 0, 1);
  }
  /* 測った間仕切り（m963）を入れ替える。同じ物はそのまま残し、手で足した間仕切りは触らない */
  function setParts(segs){
    var key = function(a){ return [Math.min(a[0], a[2]), Math.min(a[1], a[3]), Math.max(a[0], a[2]), Math.max(a[1], a[3])].map(Math.round).join(","); };
    var want = {}, done = {}, keep = [];
    segs.forEach(function(s){ want[key(s)] = s; });
    (S.parts2D || []).forEach(function(q){
      if (!q || !q.m963){ keep.push(q); return; }
      var k = key([q.x1, q.y1, q.x2, q.y2]); if (want[k] && !done[k]){ done[k] = 1; keep.push(q); }
    });
    segs.forEach(function(s){ var k = key(s); if (done[k]) return; done[k] = 1; keep.push({ x1: Math.min(s[0], s[2]), y1: Math.min(s[1], s[3]), x2: Math.max(s[0], s[2]), y2: Math.max(s[1], s[3]), isNew: S.mode === "zo", m963: true }); });
    S.parts2D = keep;
  }
  function apply(res, rooms){
    var st0 = S.m963, k = edgesOf(res.out), multi = Array.isArray(S.fl) && S.fl.length > 1, joining = R.length > 0 && st0 && st0.off;
    var off, dx = 0, dy = 0;
    if (joining && multi) off = st0.off.slice();   /* 2階がある時は物を動かさず、外形の始点（S.po）をずらす（CAD-477 と同じ） */
    else { var po = (multi && S.po) ? S.po : [0, 0]; off = [po[0] - k.start[0], po[1] - k.start[1]]; }
    if (joining){ dx = off[0] - st0.off[0]; dy = off[1] - st0.off[1]; }
    var L = spans();
    if (S.edges) pushUndo();
    if (dx || dy){ shiftAll(dx, dy); L.forEach(function(sp){ sp.a[0] += dx; sp.a[1] += dy; sp.b[0] += dx; sp.b[1] += dy; }); }
    S.edges = k.E; S.house = -1;
    if (joining && multi) S.po = [k.start[0] + off[0], k.start[1] + off[1]];
    solve();
    setParts(res.parts.map(function(s){ return [s[0] + off[0], s[1] + off[1], s[2] + off[0], s[3] + off[1]]; }));
    var hid = rehost(L);
    S.m963 = { rooms: clone(rooms), off: off, hist: (joining ? st0.hist.slice(0, R.length) : []).concat([sig()]) };
    try { if (window.BAN788_QUIET) BAN788_QUIET(); } catch(e){}   /* アプリが作り直しただけなので「消しました」は出さない */
    save();
    return hid;
  }

  /* ---------- 数字を入れる ---------- */
  function add(mm){
    if (mode === "win"){ winAdd(mm); return; }
    mm = Math.round(+mm); if (!(mm >= 100) || mm > 60000){ say("短すぎる・長すぎる数字は入れません（" + F(mm || 0) + "mm）"); return; }
    if (mode === "pick"){ say("先に、つなぐ壁（緑）を押してください"); return; }
    if (closed){ say("1周しました。［" + (R.length ? "家につなぐ" : "この形で作る") + "］か［最後の壁を測り直す］を押してください"); return; }
    W.push({ d: nextDir(), v: mm, turn: null });
    if (W.length > 1) W[W.length - 2].turn = turn;
    turn = "in"; err = "";
    closed = closeCheck(false);
    say(circ(W.length) + " " + F(mm) + "mm" + (closed ? "　1周しました" : "　→ 次は " + circ(W.length + 1)));
    draw();
  }
  /* 距離計の数字（LZ932 の put より先に受ける）。寸法パッドが開いている時は、パッドに任せる */
  function take(mm){
    if (!P) return false;
    var pd = $("pad"); if (pd && !pd.hidden) return false;
    add(mm); return true;
  }
  function say(t){ var m = $("m963Say"); if (m) m.textContent = t || ""; try { if (window.LZ932 && LZ932.status && t) LZ932.status("on", t); } catch(e){} }
  function lzOn(){ var b = $("lzBar932"); return !!(b && !b.hidden); }
  function connect(){ if (lzOn()){ say("距離計につながっています。距離計のボタンを押すと入ります"); return; } var b = $("padLzBtn932"); if (b) b.click(); else say("この画面では距離計につなげません"); }
  function refocus(){ setTimeout(function(){ var i = $("lzIn932"); if (i && lzOn() && i.offsetParent) try { i.focus(); } catch(e){} }, 0); }
  function hand(){ if (mode === "win"){ winHand(); return; } if (closed || mode === "pick" || typeof openPad !== "function") return; var k = W.length + 1; openPad({ title: circ(k) + "の壁の長さ（内法）", unit: "mm", value: "", done: function(v){ if (v > 0) add(v); } }); }
  function undo(){
    if (mode === "win"){ winUndo(); return; }
    if (!W.length){ if (base){ base = null; mode = "pick"; err = ""; say("つなぐ壁を押してください"); draw(); } return; }
    closed = null; err = ""; var w = W.pop(); turn = "in"; if (W.length) W[W.length - 1].turn = null; say(circ(W.length + 1) + " を消しました（" + F(w.v) + "mm）"); draw();
  }
  /* ---------- つなぐ所を選ぶ ---------- */
  function freeEdges(){
    var polys = R.map(roomPoly), L = [];
    polys.forEach(function(p, ri){
      var d = dirsOf(p);
      p.forEach(function(a, ei){
        var b = p[(ei + 1) % p.length], n = nrm(d[ei]), len = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]); if (len < 300) return;
        var cov = 0; [0.15, 0.5, 0.85].forEach(function(t){ var q = [a[0] + (b[0] - a[0]) * t + n[0] * (TP + 60), a[1] + (b[1] - a[1]) * t + n[1] * (TP + 60)]; if (polys.some(function(pp, k){ return k !== ri && inPoly(q, pp); })) cov++; });
        L.push({ r: ri, e: ei, a: a, b: b, free: cov < 3 });
      });
    });
    return L;
  }
  /* 部屋 ri の壁 ei の向こうに、角 end（0＝壁の始め・1＝終わり）からずれ sh で、次の部屋の始めの角を置く */
  function setBase(ri, ei, end, sh){
    var p = roomPoly(R[ri]), d = dirsOf(p)[ei], a = p[ei], b = p[(ei + 1) % p.length], n = nrm(d), c = end ? b : a, t = VEC[end ? REV[d] : d];
    sh = Math.round(+sh || 0);
    base = { r: ri, e: ei, end: end, sh: sh, d0: end ? REV[d] : RIGHT[REV[d]], o: [c[0] + n[0] * TP + t[0] * sh, c[1] + n[1] * TP + t[1] * sh], a: a, b: b };
    mode = "meas"; W = []; turn = "in"; closed = null; err = "";
  }
  function tap(ev){
    if (P && view && mode === "win"){ winTap(ev); return; }
    if (!P || !view || !(mode === "pick" || (base && !W.length))) return;
    var bx = $("m963Svg").getBoundingClientRect(), px = ev.clientX - bx.left, py = ev.clientY - bx.top, best = null;
    cands.forEach(function(c){
      if (!c.free) return;
      var a = [c.a[0] * view.sc + view.ox, c.a[1] * view.sc + view.oy], b = [c.b[0] * view.sc + view.ox, c.b[1] * view.sc + view.oy];
      var vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((px - a[0]) * vx + (py - a[1]) * vy) / L2));
      var dd = Math.hypot(px - (a[0] + vx * t), py - (a[1] + vy * t)); if (dd <= 32 && (!best || dd < best.dd)) best = { c: c, dd: dd, t: t };
    });
    if (!best){ say("緑の壁の近くを押してください"); return; }
    setBase(best.c.r, best.c.e, best.t > 0.5 ? 1 : 0, 0);
    say("オレンジの点の角に立って、" + circ(1) + "（ピンクの矢印）から測ってください");
    draw();
  }
  function shiftPad(){
    if (!base || typeof openPad !== "function") return;
    openPad({ title: "前の部屋の角からのずれ（mm）", unit: "mm", value: base.sh ? String(base.sh) : "", done: function(v){ setBase(base.r, base.e, base.end, Math.max(0, +v || 0)); say(base.sh ? "角から " + F(base.sh) + "mm ずらしました" : "角にそろえました"); draw(); } });
  }
  function finish(){
    var c = closed || closeCheck(true); if (!c){ say("4本以上の壁を測ってから作れます"); return; }
    var rooms = R.concat([{ o: o0().slice(), w: c.W.map(function(w){ return { d: w.d, v: Math.round(w.v) }; }) }]);
    var res = build(rooms);
    if (res.bad){ err = res.bad; draw(); return; }
    var hid = 0;
    try { hid = apply(res, rooms) || 0; } catch(e){ say("作れませんでした"); try { console.warn("[CAD-964]", e); } catch(x){} return; }
    R = rooms; W = []; closed = null; base = null; turn = "in"; err = ""; mode = "pick"; edited = false;
    try { if (window.KAKU) KAKU.cancel(); } catch(e){}
    try { ZUMEN.redraw(); ZUMEN.home(); } catch(e){}
    say("部屋" + R.length + "を作りました。" + (hid ? "合う壁が無い窓・ドア" + hid + "つは、図面から外しました。" : "") + "隣の部屋も測るなら、つなぐ壁（緑）を押す");
    draw();
  }
  function done(){ var had = R.length > 0; close(); if (had){ try { ZUMEN.redraw(); ZUMEN.home(); } catch(e){} try { toast("測った寸法で家を作りました（戻すで戻せます）"); } catch(e){} } }
  function restart(){ R = []; mode = "meas"; base = null; W = []; turn = "in"; closed = null; err = ""; say("最初の部屋の角に立って、" + circ(1) + "（右の壁）から測ってください（作ると今の図面と入れ替わります）"); draw(); }

  /* ---------- CAD-966 窓・ドアを測る ---------- */
  var DOORX = /玄関|勝手口|室内ドア|クローゼット|開口/;
  function wName(){ return wk.kind === "door" ? "ドア" : "窓"; }
  function wNeed(){ return wk.kind === "door" || !wk.tall ? 2 : 4; }
  function wLab(k){ var n = wName(); return ["角から" + n + "の端", n + "の幅", "床から窓の下", "窓の高さ"][k]; }
  function allEdges(){
    var L = [];
    R.map(roomPoly).forEach(function(p, ri){ var d = dirsOf(p); p.forEach(function(a, ei){ var b = p[(ei + 1) % p.length]; if (Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) >= 300) L.push({ r: ri, e: ei, a: a, b: b, d: d[ei] }); }); });
    return L;
  }
  /* 選んだ壁：始めの角 c・角から壁に沿う向き t・外向き n・内法の長さ len（部屋の座標） */
  function wGeo(){
    var s = wk.sel; if (!s || !R[s.r]) return null;
    var p = roomPoly(R[s.r]), d = dirsOf(p)[s.e], a = p[s.e], b = p[(s.e + 1) % p.length]; if (!a || !b) return null;
    return { a: a, b: b, c: s.end ? b : a, t: VEC[s.end ? REV[d] : d], n: nrm(d), len: Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) };
  }
  function winOpen(){ if (!R.length){ say("先に部屋を1つ測ってください"); return; } mode = "win"; wk.sel = null; wk.v = []; err = ""; say(wName() + "のある壁（青）を押してください"); draw(); }
  function winSel(ri, ei, end){ wk.sel = { r: ri, e: ei, end: end ? 1 : 0 }; wk.v = []; err = ""; }
  function winTap(ev){
    if (wk.v.length) return;
    var bx = $("m963Svg").getBoundingClientRect(), px = ev.clientX - bx.left, py = ev.clientY - bx.top, best = null;
    wc.forEach(function(c){
      var a = [c.a[0] * view.sc + view.ox, c.a[1] * view.sc + view.oy], b = [c.b[0] * view.sc + view.ox, c.b[1] * view.sc + view.oy];
      var vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((px - a[0]) * vx + (py - a[1]) * vy) / L2));
      var dd = Math.hypot(px - (a[0] + vx * t), py - (a[1] + vy * t)); if (dd <= 32 && (!best || dd < best.dd)) best = { c: c, dd: dd, t: t };
    });
    if (!best){ say("青い壁の近くを押してください"); return; }
    winSel(best.c.r, best.c.e, best.t > 0.5 ? 1 : 0);
    say("オレンジの角から、" + circ(1) + " " + wLab(0) + "を測ってください");
    draw();
  }
  function winAdd(mm){
    mm = Math.round(+mm);
    if (!wk.sel){ say("先に、" + wName() + "のある壁（青）を押してください"); return; }
    var g = wGeo(); if (!g) return;
    var k = wk.v.length, ok = true, why = "";
    if (!(mm >= 0) || mm > 60000) ok = false;
    else if (k === 0 && mm > g.len - 100){ ok = false; why = "角からの長さが壁（" + F(g.len) + "mm）より長いです"; }
    else if (k === 1 && mm < 100){ ok = false; why = "幅が短すぎます（" + F(mm) + "mm）"; }
    else if (k === 1 && wk.v[0] + mm > g.len + 30){ ok = false; why = "壁の長さ（" + F(g.len) + "mm）を超えます。角からの長さか幅を測り直してください"; }
    else if (k === 2 && mm > 2500){ ok = false; why = "窓の下までが高すぎます（" + F(mm) + "mm）"; }
    else if (k === 3 && (mm < 100 || mm > 3000)){ ok = false; why = "窓の高さがおかしいです（" + F(mm) + "mm）"; }
    if (!ok){ err = why || "この数字は入れません（" + F(mm || 0) + "mm）"; say(err); draw(); return; }
    wk.v.push(mm); err = "";
    if (wk.v.length >= wNeed()){ winPlace(); return; }
    say(circ(k + 1) + " " + F(mm) + "mm　→ 次は " + circ(k + 2) + " " + wLab(k + 1));
    draw();
  }
  function winHand(){ if (!wk.sel || typeof openPad !== "function") return; var k = wk.v.length; openPad({ title: circ(k + 1) + " " + wLab(k), unit: "mm", value: "", done: function(v){ if (v >= 0 && v !== "" && v != null) winAdd(v); } }); }
  function winUndo(){
    if (wk.v.length){ var v = wk.v.pop(); err = ""; say(circ(wk.v.length + 1) + " を消しました（" + F(v) + "mm）"); draw(); return; }
    if (wk.sel){ wk.sel = null; err = ""; say(wName() + "のある壁（青）を押してください"); draw(); return; }
    mode = "pick"; err = ""; say("隣の部屋も測るなら、つなぐ壁（緑）を押す"); draw();
  }
  /* 幅・高さに一番近い物を仮に入れる（種類はあとで仕様で） */
  function wPick(w, h, host){
    var L;
    if (wk.kind === "door") L = SASH.filter(function(q){ return q.cat === "室内ドア" && /^(片開き|片引き戸)$/.test(q.name); });   /* 1部屋だけ測ると壁は全部外壁になるので、外壁でも室内ドアを仮に入れる（玄関・勝手口は仕様で） */
    else if (h) L = SASH.filter(function(q){ return h >= 1800 ? q.cat === "掃き出し" : /腰窓|小窓/.test(q.cat); });
    else L = SASH.filter(function(q){ return q.cat === "腰窓"; });
    var best = null; L.forEach(function(q){ var sc = Math.abs(q.w - w) + (h ? Math.abs(q.h - h) : 0); if (!best || sc < best.sc) best = { q: q, sc: sc }; });
    return best ? best.q : null;
  }
  function winPlace(){
    var g = wGeo(), st = S.m963, v = wk.v.slice();
    var fail = function(t){ err = t; wk.v.pop(); say(t); draw(); };
    if (!g || !st || !st.off || !S.edges){ fail("図面と合わないので置けません（測り直してください）"); return; }
    var IN = 67, off = st.off;   /* 内法の面 → 壁の芯の近く（外壁75・間の壁60のどちらにも近い所） */
    var at = function(s){ return [g.c[0] + g.t[0] * s + g.n[0] * IN + off[0], g.c[1] + g.t[1] * s + g.n[1] * IN + off[1]]; };
    var A = at(v[0]), B = at(v[0] + v[1]);
    var tall = v.length >= 4, rec = { cat: "", name: "", w: v[1], h: 0, wall: -1, n: 1, price: 0, drawn: true, host: { t: "e", i: 0 }, pos: 0, flip: 0, st: "keep", m966: true };
    rehost([{ o: rec, k: "s", a: A, b: B }]);
    if (!rec.host){ fail("この壁が図面で見つかりません（図面を手で直した時は、測り直してください）"); return; }
    try { if (typeof hgRemHost === "function" && hgRemHost(rec.host)){ fail("撤去する壁には置けません"); return; } } catch(e){}
    var q = wPick(v[1], tall ? v[3] : 0, rec.host); if (!q){ fail("置ける種類が見つかりません"); return; }
    rec.cat = q.cat; rec.name = q.name; rec.h = tall ? v[3] : q.h; if (tall) rec.sill = v[2];   /* CAD-967：測った窓の下の高さを優先（MS966） */
    if (rec.host.t === "e") rec.wall = rec.host.i;
    if (rec.host.t === "e" && /玄関|勝手口/.test(rec.cat) && !/引/.test(rec.name || "")) rec.flip = 1;
    var hit = (S.sashes || []).some(function(o){ return o && o.drawn !== false && o.host && o.host.t === rec.host.t && o.host.i === rec.host.i && rec.pos < (+o.pos || 0) + (+o.w || 0) && (+o.pos || 0) < rec.pos + rec.w; });
    if (hit){ fail("そこには もう窓・ドアがあります（先に図面で動かすか消してください）"); return; }
    try {
      pushUndo();
      if (!Array.isArray(S.sashes)) S.sashes = [];
      S.sashes.push(rec); rec._o752 = 1; rec._f752 = +rec.flip || 0;   /* CAD-752：ドアはおすすめの向き */
      save();
      try { ZUMEN.redraw(); } catch(e){}
    } catch(e){ fail("置けませんでした"); try { console.warn("[CAD-966]", e); } catch(x){} return; }
    wk.last = rec; wk.n++; wk.sel = null; wk.v = []; err = "";
    say(rec.cat + "（幅 " + F(rec.w) + (tall ? "・高さ " + F(rec.h) : "") + "）を置きました。種類はあとで仕様で。続けるなら次の壁を押す");
    draw();
  }
  function winDel(){
    var i = (S.sashes || []).indexOf(wk.last); if (i < 0){ wk.last = null; draw(); return; }
    pushUndo(); S.sashes.splice(i, 1); try { if (window.BAN788_QUIET) BAN788_QUIET(); } catch(e){} save(); try { ZUMEN.redraw(); } catch(e){}
    wk.last = null; wk.n = Math.max(0, wk.n - 1); say("置いた" + wName() + "を消しました"); draw();
  }
  /* 置いてある窓・ドア（部屋の座標）。見取り図に出す */
  function sashRoom(){
    var st = S.m963; if (!st || !st.off || !R.length || !S.edges) return [];
    try { return spans().filter(function(sp){ return sp.k === "s"; }).map(function(sp){ return { a: [sp.a[0] - st.off[0], sp.a[1] - st.off[1]], b: [sp.b[0] - st.off[0], sp.b[1] - st.off[1]], door: DOORX.test(sp.o.cat || ""), last: sp.o === wk.last }; }); } catch(e){ return []; }
  }

  /* ---------- 画面 ---------- */
  function seg(on){ return "flex:1 1 0;min-width:0;min-height:46px;border-radius:10px;font:inherit;font-size:14px;font-weight:800;border:2px solid " + (on ? "#1F9D63;background:#EAF7F0;color:#14532D" : "#DCE3EB;background:#fff;color:#5B6673"); }
  var BB = "flex:1 1 0;min-width:0;min-height:46px;border-radius:10px;border:1px solid #DCE3EB;background:#fff;font:inherit;font-size:14px;font-weight:800;color:#18202A";
  var GO = BB + ";background:#1F9D63;border-color:#1F9D63;color:#fff";
  function mk(tag, css, html){ var e = document.createElement(tag); if (css) e.style.cssText = css; if (html != null) e.innerHTML = html; return e; }
  function bt(label, css, fn){ var b = mk("button", css, label); b.type = "button"; b.onclick = function(e){ e.stopPropagation(); fn(); refocus(); }; return b; }
  function draw(){
    if (!P) return;
    var ctl = $("m963Ctl"); ctl.innerHTML = "";
    var k = W.length + 1, row = function(css){ var r = mk("div", "display:flex;gap:8px;align-items:center;margin-top:8px" + (css || "")); ctl.appendChild(r); return r; };
    var sub = $("m963Sub"), tb = $("m963Top") && $("m963Top").querySelector("button");
    if (sub) sub.textContent = mode === "win" ? "壁を押して、距離計で「角から端」「幅」の2回。種類はあとで仕様で選べます" : mode === "pick" ? "緑の壁を押すと、その向こうの部屋を測れます（間の壁は120mmで計算）" : base ? "オレンジの点の角に立って、壁に沿って1周。出隅（でっぱり）の角だけ［出隅］を押す" : "角に立って、壁に沿って1周。出隅（でっぱり）の角だけ［出隅］を押す";
    if (tb) tb.textContent = R.length ? "終わる" : "やめる";
    if (mode === "pick"){
      ctl.appendChild(mk("div", "", "<div style='font-size:12px;font-weight:700;color:#5B6673'>家に部屋をつなぐ（今 " + R.length + "部屋）</div><div style='font-size:20px;font-weight:900;line-height:1.25;color:#18202A'>つなぐ壁（<span style='color:#1F9D63'>緑</span>）を押す</div>"));
      var rw = row(); rw.appendChild(bt("🪟 窓・ドアを測る", BB + ";border-color:#2563B0;color:#2563B0", winOpen));
      var rp = row(); rp.appendChild(bt("最初から測る", BB, restart)); rp.appendChild(bt("図面で見る（終わる）", GO, done));
    } else if (mode === "win"){
      var kk = wk.v.length, sel = !!wk.sel;
      var w0 = row(";margin-top:0"); w0.appendChild(mk("div", "flex:1 1 auto;min-width:0", "<div style='font-size:12px;font-weight:700;color:#5B6673'>窓・ドアを測る（置いた数 " + wk.n + "）</div><div style='font-size:" + (sel ? 22 : 20) + "px;font-weight:900;line-height:1.2;color:#18202A'>" + (sel ? "<span style='color:#C0008F'>" + circ(kk + 1) + "</span> " + wLab(kk) : wName() + "のある壁（<span style='color:#2563B0'>青</span>）を押す") + "</div>"));
      if (sel) w0.appendChild(bt("<span style='display:block;font-size:11px;color:#5B6673'>手で入れる</span>⌨", BB + ";flex:0 0 72px", hand));
      if (err) ctl.appendChild(mk("div", "font-size:14px;font-weight:800;color:#B91C1C;margin-top:4px", err));
      if (kk < 2){
        var wr = row();
        wr.appendChild(bt("窓", seg(wk.kind === "win"), function(){ wk.kind = "win"; draw(); }));
        wr.appendChild(bt("ドア", seg(wk.kind === "door"), function(){ wk.kind = "door"; wk.tall = false; draw(); }));
        if (wk.kind === "win") wr.appendChild(bt(wk.tall ? "✓ 高さも測る" : "高さも測る", seg(wk.tall), function(){ wk.tall = !wk.tall; draw(); }));
      }
      if (sel && !kk){ var wb = row(); wb.appendChild(bt("反対の角から", BB, function(){ wk.sel.end = wk.sel.end ? 0 : 1; say("反対の角にしました"); draw(); })); }
      if (!sel && wk.last){ var wd = row(); wd.appendChild(bt("置いた" + (DOORX.test(wk.last.cat || "") ? "ドア" : "窓") + "を消す", BB + ";color:#B91C1C;border-color:#F3C1C1", winDel)); }
      var w3 = row(); w3.appendChild(bt(lzOn() ? "📏 つながっています" : "📏 距離計につなぐ", BB + (lzOn() ? ";color:#15803D;border-color:#15803D" : ";border-color:#2563B0;color:#2563B0"), connect));
      w3.appendChild(bt(kk ? "戻す" : sel ? "壁を選び直す" : "部屋に戻る", BB + ";flex:0 0 auto;padding:0 10px", undo));
    } else if (closed){
      var ad = Math.max(Math.abs(closed.dx), Math.abs(closed.dy)), col = ad <= 30 ? "#15803D" : ad <= 100 ? "#B45309" : "#B91C1C";
      var tx = ad <= 30 ? "ほぼ合っています" : ad <= 100 ? "少しずれています" : "ずれが大きいです（測り間違いかも）";
      ctl.appendChild(mk("div", "font-size:17px;font-weight:900;color:#18202A", "1周しました"));
      ctl.appendChild(mk("div", "font-size:14px;font-weight:800;color:" + col + ";margin-top:2px", tx + "：横 " + F(Math.abs(closed.dx)) + "mm・縦 " + F(Math.abs(closed.dy)) + "mm"));
      ctl.appendChild(mk("div", "font-size:12px;color:#5B6673;margin-top:2px", "ずれは同じ向きの壁に配って閉じます。図面は通り芯（外壁は厚み150・間の壁は120）になります"));
      if (err) ctl.appendChild(mk("div", "font-size:14px;font-weight:800;color:#B91C1C;margin-top:4px", err));
      var r1 = row(); r1.appendChild(bt("最後の壁を測り直す", BB, undo)); r1.appendChild(bt(R.length ? "家につなぐ" : "この形で作る", GO, finish));
    } else {
      var lab = k === 1 ? (base ? "オレンジの角から矢印の壁" : "角から右の壁") : "次の壁";
      var r0 = row(";margin-top:0"); r0.appendChild(mk("div", "flex:1 1 auto;min-width:0", "<div style='font-size:12px;font-weight:700;color:#5B6673'>いま測る壁" + (R.length ? "（部屋" + (R.length + 1) + "）" : "") + "</div><div style='font-size:22px;font-weight:900;line-height:1.2;color:#18202A'><span style='color:#C0008F'>" + circ(k) + "</span> " + lab + "</div>"));
      r0.appendChild(bt("<span style='display:block;font-size:11px;color:#5B6673'>手で入れる</span>⌨", BB + ";flex:0 0 72px", hand));
      if (base && !W.length){
        var rb = row(); rb.appendChild(bt("反対の角から", BB, function(){ setBase(base.r, base.e, base.end ? 0 : 1, base.sh); say("反対の角にしました"); draw(); }));
        rb.appendChild(bt(base.sh ? "ずれ " + F(base.sh) : "角がずれている", BB, shiftPad));
      }
      if (k > 1){ var r2 = row(); r2.appendChild(bt("入隅（右へ）", seg(turn === "in"), function(){ turn = "in"; draw(); })); r2.appendChild(bt("出隅（左へ）", seg(turn === "out"), function(){ turn = "out"; draw(); })); }
      var r3 = row(); r3.appendChild(bt(lzOn() ? "📏 つながっています" : "📏 距離計につなぐ", BB + (lzOn() ? ";color:#15803D;border-color:#15803D" : ";border-color:#2563B0;color:#2563B0"), connect));
      var canU = W.length || base, ub = bt(base && !W.length ? "壁を選び直す" : "戻す", BB + ";flex:0 0 " + (base && !W.length ? "auto;padding:0 10px" : "72px"), undo); ub.disabled = !canU; ub.style.opacity = canU ? "" : ".4"; r3.appendChild(ub);
      if (W.length >= 4){ r3.appendChild(bt("閉じる", BB + ";flex:0 0 72px", function(){ closed = closeCheck(true); if (!closed) say("閉じられませんでした（横・縦の壁が要ります）"); draw(); })); }
    }
    pic();
  }
  /* 見取り図：前の部屋＝灰（つなげる壁は緑）、測った壁＝緑＋長さ、いま測る壁＝ピンクの点線の矢印、始めの角＝橙。寸法は壁の外側（重ならないように） */
  function pic(){
    var sv = $("m963Svg"); if (!sv) return;
    var box = sv.getBoundingClientRect(), Wd = box.width || 360, Ht = box.height || 300;
    var meas = mode === "meas", list = closed ? closed.W : W, st = o0(), p = meas ? walk(list, st) : [], cur = p.length ? p[p.length - 1] : st, nd = meas && !closed ? nextDir() : null;
    var polys = R.map(roomPoly);
    cands = R.length && mode !== "win" ? freeEdges() : [];
    var all = [];
    polys.forEach(function(pp){ all = all.concat(pp); });
    all = all.concat(p);
    var span = 1, cx = 0, cy = 0; all.forEach(function(q){ cx += q[0]; cy += q[1]; }); if (all.length){ cx /= all.length; cy /= all.length; }
    all.forEach(function(q){ span = Math.max(span, Math.abs(q[0] - cx), Math.abs(q[1] - cy)); });
    if (!all.length) span = 2000;
    var arrow = nd ? Math.max(1200, span * 0.5) : 0, pend = nd ? [cur[0] + VEC[nd][0] * arrow, cur[1] + VEC[nd][1] * arrow] : null;
    if (pend) all.push(pend); if (!all.length) all.push([0, 0]);
    var xs = all.map(function(q){ return q[0]; }), ys = all.map(function(q){ return q[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var MX = 88, MY = 44, sc = Math.min((Wd - MX * 2) / Math.max(x1 - x0, 1), (Ht - MY * 2) / Math.max(y1 - y0, 1), 0.12);   /* 縦の壁の寸法は横に出るので、左右を広く空ける */
    var ox = (Wd - (x1 - x0) * sc) / 2 - x0 * sc, oy = (Ht - (y1 - y0) * sc) / 2 - y0 * sc;
    view = { sc: sc, ox: ox, oy: oy };
    var X = function(q){ return [q[0] * sc + ox, q[1] * sc + oy]; }, h = [];
    var ln = function(a, b, col, w, dash){ return "<line x1='" + a[0] + "' y1='" + a[1] + "' x2='" + b[0] + "' y2='" + b[1] + "' stroke='" + col + "' stroke-width='" + w + "' stroke-linecap='round'" + (dash ? " stroke-dasharray='" + dash + "'" : "") + "/>"; };
    /* 前に作った部屋 */
    polys.forEach(function(pp, i){
      h.push("<polygon points='" + pp.map(function(q){ return X(q).join(","); }).join(" ") + "' fill='#F1F3F5' stroke='none'/>");
      var bx0 = Math.min.apply(null, pp.map(function(q){ return q[0]; })), bx1 = Math.max.apply(null, pp.map(function(q){ return q[0]; })), by0 = Math.min.apply(null, pp.map(function(q){ return q[1]; })), by1 = Math.max.apply(null, pp.map(function(q){ return q[1]; }));
      var c = X([(bx0 + bx1) / 2, (by0 + by1) / 2]); h.push("<text x='" + c[0] + "' y='" + (c[1] + 4) + "' text-anchor='middle' font-size='12' font-weight='700' fill='#8A96A3'>部屋" + (i + 1) + "</text>");
    });
    cands.forEach(function(c){
      var on = base && c.r === base.r && c.e === base.e;
      h.push(ln(X(c.a), X(c.b), on ? "#EF9F27" : !c.free ? "#C3CBD4" : mode === "pick" ? "#1F9D63" : "#9AA5B1", on ? 5 : !c.free ? 2 : mode === "pick" ? 6 : 3));
    });
    if (closed && p.length > 2){ h.push("<polygon points='" + p.slice(0, -1).map(function(q){ return X(q).join(","); }).join(" ") + "' fill='rgba(31,157,99,.10)' stroke='none'/>"); }
    if (meas) list.forEach(function(w, i){
      var a = X(p[i]), b = X(p[i + 1]); h.push(ln(a, b, "#1F9D63", 4));
      var v = VEC[w.d], n = [v[1], -v[0]], mx = (a[0] + b[0]) / 2 + n[0] * 20, my = (a[1] + b[1]) / 2 + n[1] * 20, anc = n[0] > 0 ? "start" : n[0] < 0 ? "end" : "middle";
      h.push("<text x='" + mx + "' y='" + (my + (n[1] > 0 ? 10 : n[1] < 0 ? -2 : 5)) + "' text-anchor='" + anc + "' font-size='13' font-weight='700' fill='#18202A'><tspan fill='#C0008F'>" + circ(i + 1) + "</tspan> " + F(w.v) + "</text>");
    });
    if (closed && (Math.abs(closed.dx) > 0.5 || Math.abs(closed.dy) > 0.5)){ var e0 = X(walk(W, st)[W.length]), s0 = X(st); h.push(ln(e0, s0, "#B91C1C", 2, "3 3")); }
    if (pend){ var a2 = X(cur), b2 = X(pend), v2 = VEC[nd], n2 = [v2[1], -v2[0]];
      h.push("<line x1='" + a2[0] + "' y1='" + a2[1] + "' x2='" + b2[0] + "' y2='" + b2[1] + "' stroke='#C0008F' stroke-width='4' stroke-dasharray='10 7' marker-end='url(#m963A)'/>");
      var vt = v2[1] !== 0, lx = vt ? b2[0] : (a2[0] + b2[0]) / 2, ly = vt ? b2[1] + v2[1] * 22 + (v2[1] > 0 ? 6 : 0) : (a2[1] + b2[1]) / 2 + n2[1] * 22 + (n2[1] > 0 ? 12 : -2);   /* 縦の矢印は先の上下に（横に出すと切れる） */
      h.push("<text x='" + lx + "' y='" + ly + "' text-anchor='middle' font-size='14' font-weight='900' fill='#C0008F'>" + circ(W.length + 1) + " ここを測る</text>"); }
    if (meas){ var s = X(st); h.push("<circle cx='" + s[0] + "' cy='" + s[1] + "' r='7' fill='#EF9F27' stroke='#fff' stroke-width='2'/>"); }
    /* CAD-966：置いてある窓（青）・ドア（茶）。窓・ドアを測る時は、押せる壁＝青、選んだ壁＝橙、測った所＝緑と青、次に測る所＝ピンク */
    if (!meas) sashRoom().forEach(function(o){ h.push(ln(X(o.a), X(o.b), o.door ? "#A16207" : "#2563B0", o.last ? 8 : 6)); });
    wc = mode === "win" ? allEdges() : [];
    if (mode === "win"){
      var g = wGeo();
      if (!g) wc.forEach(function(c){ h.push(ln(X(c.a), X(c.b), "#2563B0", 3, "6 5")); });
      else {
        wc.forEach(function(c){ h.push(ln(X(c.a), X(c.b), "#C3CBD4", 2)); });
        h.push(ln(X(g.a), X(g.b), "#EF9F27", 4));
        var at = function(v){ return [g.c[0] + g.t[0] * v, g.c[1] + g.t[1] * v]; }, ins = [-g.n[0] * 22, -g.n[1] * 22];
        var lab = function(q, t, col){ var c = X(q); h.push("<text x='" + (c[0] + ins[0]) + "' y='" + (c[1] + ins[1] + 5) + "' text-anchor='middle' font-size='13' font-weight='800' fill='" + col + "'>" + t + "</text>"); };
        var v0 = wk.v[0], v1 = wk.v[1];
        if (v0 != null){ h.push(ln(X(g.c), X(at(v0)), "#1F9D63", 4)); lab(at(v0 / 2), "<tspan fill='#C0008F'>" + circ(1) + "</tspan> " + F(v0), "#18202A"); }
        if (v1 != null){ h.push(ln(X(at(v0)), X(at(v0 + v1)), wk.kind === "door" ? "#A16207" : "#2563B0", 8)); lab(at(v0 + v1 / 2), "<tspan fill='#C0008F'>" + circ(2) + "</tspan> " + F(v1), "#18202A"); }
        if (wk.v.length < 2){
          var s1 = v0 != null ? v0 : 0, len1 = Math.min(Math.max(600, g.len * 0.4), g.len - s1);
          if (len1 > 0){ var pa = X(at(s1)), pb = X(at(s1 + len1)); h.push("<line x1='" + pa[0] + "' y1='" + pa[1] + "' x2='" + pb[0] + "' y2='" + pb[1] + "' stroke='#C0008F' stroke-width='4' stroke-dasharray='10 7' marker-end='url(#m963A)'/>"); }
        }
        var cc = X(g.c); h.push("<circle cx='" + cc[0] + "' cy='" + cc[1] + "' r='7' fill='#EF9F27' stroke='#fff' stroke-width='2'/>");
      }
    }
    sv.setAttribute("viewBox", "0 0 " + Wd + " " + Ht);
    sv.innerHTML = "<defs><marker id='m963A' viewBox='0 0 10 10' refX='7' refY='5' markerWidth='4' markerHeight='4' orient='auto'><path d='M1 1L8 5L1 9' fill='none' stroke='#C0008F' stroke-width='2'/></marker></defs>" + h.join("");
  }
  var tm = null;
  function open(){
    if (P) return;
    W = []; turn = "in"; closed = null; base = null; err = "";
    var k = resume(); edited = !k && !!(S.m963 && S.edges);
    R = k ? clone(S.m963.rooms.slice(0, k)) : []; mode = k ? "pick" : "meas";
    P = mk("div", "position:fixed;inset:0;z-index:2147482995;background:#fff;display:flex;flex-direction:column;font-family:inherit;color:#18202A;-webkit-user-select:none;user-select:none");
    P.id = "meas963";
    var top = mk("div", "padding:10px 12px 8px;display:flex;align-items:center;gap:8px;border-bottom:1px solid #DCE3EB");
    top.id = "m963Top";
    top.appendChild(mk("div", "flex:1 1 auto;min-width:0", "<div style='font-size:17px;font-weight:900'>📏 測って描く</div><div id='m963Sub' style='font-size:12px;color:#5B6673;margin-top:2px'></div>"));
    top.appendChild(bt("やめる", BB + ";flex:0 0 auto;padding:0 14px", done));
    P.appendChild(top);
    var mid = mk("div", "flex:1 1 auto;min-height:0;position:relative");
    mid.innerHTML = "<svg id='m963Svg' width='100%' height='100%' style='display:block'></svg><div id='m963Say' style='position:absolute;left:10px;right:10px;bottom:6px;text-align:center;font-size:13px;font-weight:700;color:#5B6673;pointer-events:none'></div>";
    P.appendChild(mid);
    var ctl = mk("div", "padding:10px 10px calc(env(safe-area-inset-bottom,0px) + 10px);border-top:1px solid #DCE3EB;background:#fff");
    ctl.id = "m963Ctl"; P.appendChild(ctl);
    document.body.appendChild(P);
    $("m963Svg").addEventListener("click", tap);
    say(k ? "隣の部屋を測るなら、つなぐ壁（緑）を押す" : edited ? "図面を手で直したので、新しく測ります（作ると今の図面と入れ替わります）" : lzOn() ? "距離計で " + circ(1) + " を測ってください" : "［📏 距離計につなぐ］を押すか、⌨ で手で入れます");
    draw();
    /* 距離計の帯（上）が出ている時は、題の下に隠れないように空ける。つながったら札を変える */
    var was = null;
    var place = function(){ if (!P) return; var hb = 0; try { var hd = document.querySelector("header.top"), hr = hd ? hd.getBoundingClientRect() : null; if (hr && hr.height > 0 && getComputedStyle(hd).visibility !== "hidden") hb = Math.max(0, Math.round(hr.bottom)); } catch(e){}   /* 上の題（1F・見積即答CAD）の下から */
      var b = $("lzBar932"), lb = lzOn() && b ? Math.round(b.getBoundingClientRect().bottom) : 0; P.style.top = Math.max(hb, lb) + "px"; };
    place();
    tm = setInterval(function(){ if (!P) return; place(); var on = lzOn(); if (on !== was){ was = on; if (!closed) draw(); } }, 400);
    window.addEventListener("resize", pic);
  }
  function close(){ if (!P) return; clearInterval(tm); window.removeEventListener("resize", pic); try { P.remove(); } catch(e){} P = null; }
  window.MEAS963 = {
    open: open, close: close, take: take, add: add, finish: finish,
    pick: function(ri, ei, end, sh){ if (!R[ri]) return false; setBase(ri, ei, end ? 1 : 0, sh || 0); draw(); return true; },
    state: function(){ return { open: !!P, mode: mode, rooms: R.length, base: base ? { r: base.r, e: base.e, end: base.end, o: base.o, d0: base.d0 } : null, walls: W.map(function(w){ return w.d + w.v; }), turn: turn, closed: closed ? { dx: closed.dx, dy: closed.dy } : null, err: err }; },
    edges: function(){ var c = closed || closeCheck(true); if (!c) return null; var res = build(R.concat([{ o: o0().slice(), w: c.W }])); return res.bad ? null : edgesOf(res.out).E; },
    build: build, edgesOf: edgesOf,
    win: winOpen, winPick: function(ri, ei, end){ if (mode !== "win" || !R[ri]) return false; winSel(ri, ei, end); draw(); return true; },
    winState: function(){ return { kind: wk.kind, tall: wk.tall, sel: wk.sel, v: wk.v.slice(), n: wk.n, err: err }; },
    winSet: function(o){ if (o && o.kind) wk.kind = o.kind; if (o && "tall" in o) wk.tall = !!o.tall; draw(); }
  };
})();
