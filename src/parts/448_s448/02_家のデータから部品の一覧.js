  /* ===== 1. 家のデータ → 立体の部品の一覧（three.js を使わない。検査でそのまま見られる） ===== */

  /* 床の種類。アプリの決め方（部屋の決め直し ＞ 名前からの標準 ＞ 全体の床仕様）と同じ順 */
  function nameMat(nm){
    nm = nm || "";
    if (/浴/.test(nm)) return "Bt";
    if (/トイレ|便所|WC/.test(nm)) return "Ti";
    if (/洗面|脱衣|サニタリー/.test(nm)) return "Cf";
    if (/玄関|土間|ポーチ/.test(nm)) return "Do";
    if (/和|畳/.test(nm)) return "Ta";
    if (/収納|クローゼット|物入|押入|納戸|C$/.test(nm)) return "Ply";
    return "Fl";
  }
  function floorKind(room, base){
    var f = room.fin || null;
    if (f && f.f === "none") return "none";
    if (f && f.rr && f.rr.aft === "tatami" && f.f && f.f !== "none") return "tatami";   /* CAD-1162：リフォームで「あとの床＝畳」の部屋は畳に見せる（今までは前の種類の床のまま見えていた） */
    if (f && f.t) return f.t === "flSheet" ? "flComp" : f.t;
    var m = nameMat(room.name || room.label || "");
    if (m === "Bt") return "ub";
    if (m === "Ti") return "wcF";
    if (m === "Ply") return "ply";
    if (m === "Ta") return "tatami";
    if (m === "Cf") return "flCF";
    if (m === "Do") return "flDoma";
    var t = (base && base.flType) || "floorFin";
    return t === "flSheet" ? "flComp" : t;
  }
  var ZK = { ub: "ub", toilet: "wcF", doma: "flDoma", closet: "ply" };

  /* 床の高さの違い（CAD-687）。土間は FL から下げ、小上がりは上げる。DH＝土間の下がり（mm）。
     家ごとの記録の字がまだ無いので、立体の設定（walk2-v1 の dh）に持つ。初めの 180 は「床の厚み40＋土台120＋基礎パッキン20」＝基礎の天端の高さ */
  var DH0 = 180;
  function dhGet(){ var v = DH0; try { var g = window.WALK2.get("dh"); if (fin(g) && g >= 0 && g <= 600) v = Math.round(g); } catch(e){} return v; }
  var NOHABA1116 = [];   /* CAD-1116：巾木を回さない畳の範囲（05 の巾木がここを避ける） */
  function lvOf(M, x, y){   /* その点の床の高さ（FL＝0、mm）。後から置いた範囲が勝つ。範囲の外は、部屋ごとの高さ */
    var L = M.lv || [], i, q;
    for (i = L.length - 1; i >= 0; i--){ q = L[i]; if (x > q[0] && x < q[2] && y > q[1] && y < q[3]) return q[4]; }
    var r = roomAt(M, x, y); return (r && M.rlv && M.rlv[r.id]) || 0;
  }
  function uniq(a){ a.sort(function(p, q){ return p - q; }); var o = []; a.forEach(function(v){ if (!o.length || v - o[o.length - 1] > .5) o.push(v); }); return o; }
  function axisPoly(R){ return R.every(function(Q){ for (var i = 0; i < Q.length; i++){ var a = Q[i], b = Q[(i + 1) % Q.length]; if (Math.abs(a[0] - b[0]) > .5 && Math.abs(a[1] - b[1]) > .5) return false; } return true; }); }

  /* 階段の段の形（Fable 695）。平面図と同じ並び（window.__st306.partsOf＝直の段数／廻り 910×910 の踊り場・2段・3段）から作る。
     歩く枠で組み立てる（アプリの絵 layoutGen395 と同じ進み方）：入口の辺の左の角 A と進む向き h。直は h へ 227.5 ずつ、廻りは角を中心に扇に割って向きを90°変える。
     返す物＝{ kh: 階の高さ, ch2: 上の階の天井高, bb: 外形, hb: 天井の穴（外形から壁の半分 60 だけ内）, tr: [[出口の辺の番号, [x,y]…]…] }。段は下から順、1つ目の辺が入口（蹴込みの面） */
  /* 段数の決まり（Fable 700。翔伍さんの決定 2026-11-27）：段数（上がり切り＝蹴上げの数）＝ 階高÷段数 が 200 に一番近くなる数。踏み板＝段数−1。
     廻りは図面のまま、直の所だけ枚数を割り直す（長さは変えない＝箱は変わらない。2か所以上ある時は長さに比例、どこも1枚以上）。
     割り直した踏面が 200〜350 に入らない時・直の所が無い時は、図面のまま（図面の段＝踏み板、段数＝図面の段＋1）。
     返す物＝{ n: 段数, treads: 踏み板の数, riser: 蹴上げ, div: 割り直したら 1, parts: [{t:"s", n, td: 踏面} | {t:"m", kind, dir}] } */
  function stairPlan(parts, kh){
    var TD = 227.5, W = 0, S = 0, ns = 0, N = 2, best = 1e9, n0 = Math.max(2, Math.round(kh / 200));
    var P2 = arr(parts).map(function(q){ return (q && q.t === "s") ? { t: "s", n: Math.max(0, Math.min(40, Math.round(+q.n || 0))), td: TD } : { t: "m", kind: (q && (q.kind === 1 || q.kind === 2)) ? q.kind : 3, dir: (q && q.dir === "R") ? "R" : "L" }; });
    P2.forEach(function(q){ if (q.t === "s"){ if (q.n > 0){ S += q.n; ns++; } } else W += q.kind; });
    var keep = { n: W + S + 1, treads: W + S, riser: kh / (W + S + 1), div: 0, parts: P2 };
    if (!(kh > 0) || !(S > 0)) return keep;
    [n0 - 1, n0, n0 + 1].forEach(function(c){ if (c >= 2 && Math.abs(kh / c - 200) < best - 1e-9){ best = Math.abs(kh / c - 200); N = c; } });
    var Ts = N - 1 - W, I = [], want = [], got = [], sum = 0, k, pick;
    if (Ts < ns || Ts === S) return keep;
    P2.forEach(function(q, i){ if (q.t !== "s" || !(q.n > 0)) return; var w = Ts * q.n / S, g = Math.max(1, Math.floor(w)); I.push(i); want.push(w); got.push(g); sum += g; });
    while (sum < Ts){ pick = 0; for (k = 1; k < got.length; k++) if (want[k] - got[k] > want[pick] - got[pick] + 1e-9) pick = k; got[pick]++; sum++; }
    while (sum > Ts){ pick = -1; for (k = 0; k < got.length; k++) if (got[k] > 1 && (pick < 0 || want[k] - got[k] < want[pick] - got[pick] - 1e-9)) pick = k; if (pick < 0) return keep; got[pick]--; sum--; }
    for (k = 0; k < I.length; k++){ var td = P2[I[k]].n * TD / got[k]; if (!(td >= 200 && td <= 350)) return keep; }
    var P3 = P2.map(function(q){ return q.t === "s" ? { t: "s", n: q.n, td: q.td } : q; });
    for (k = 0; k < I.length; k++){ P3[I[k]] = { t: "s", n: got[k], td: P2[I[k]].n * TD / got[k] }; }
    return { n: N, treads: N - 1, riser: kh / N, div: 1, parts: P3 };
  }
  function kaiAuto1208(ch, ds){ try { if (typeof kaidaka1208 === "function"){ var v = kaidaka1208(); if (v > 1500) return v; } } catch(e){} return ch + ((fin(+ds) && +ds >= 50 && +ds <= 1000) ? +ds : 240); }
  function stairGeo(o, cx, cy, dir, chDef, ds, khF){   /* khF＝階の高さを外から決める時（下の階の階段。Fable 700） */
    var A3 = window.__st306, MW = 910, TD = 227.5, HV = [[0, -1], [1, 0], [0, 1], [-1, 0]], hi = 0, A = [0, 0], tr = [], rn = [], k;
    if (!A3 || typeof A3.partsOf !== "function" || !o || typeof o !== "object") return null;
    if (!o.parts && !o.sf && o.st && String(o.st).toLowerCase() !== "s") return null;   /* 古い記録（並びも形も無い）で曲がる階段は、平面図の絵が前の描き方なので、今までの台のまま */
    var parts = A3.partsOf(o); if (!Array.isArray(parts) || !parts.length) return null;
    var ch = (fin(chDef) && chDef > 1500) ? chDef : 2400, kh = (fin(+khF) && +khF > 1500) ? +khF : (fin(+o.kh) && +o.kh > 1500) ? +o.kh : kaiAuto1208(ch, ds);   /* 階の高さ：記録の kh。無い時は正本（CAD-1208 kaidaka1208＝天井高＋ふところ＋胴差＋床40。矩計図と同じ） */
    var PL = stairPlan(parts, kh); parts = PL.parts;   /* 段数の決まりで、直の所の枚数を割り直す（Fable 700） */
    if (parts[0].t === "m") hi = parts[0].dir === "R" ? 3 : 1;   /* 最初が廻りの時は、箱へ横から入る */
    parts.forEach(function(q, qi){
      var h = HV[hi], r = HV[(hi + 1) % 4], P = function(a, b){ return [A[0] + r[0] * a + h[0] * b, A[1] + r[1] * a + h[1] * b]; };   /* a＝入口の辺に沿って、b＝進む向きへ */
      if (q.t === "s"){
        var n = Math.max(0, Math.min(40, Math.round(+q.n || 0))), td = (fin(q.td) && q.td > 0) ? q.td : TD;
        for (k = 0; k < n; k++) tr.push([2, P(0, td * k), P(MW, td * k), P(MW, td * (k + 1)), P(0, td * (k + 1))]);
        if (n >= 3){   /* まっすぐの所（Fable 697：手すり用）＝[最初の段の番号, 段数, 手すりを付けたい側（廻りの外側。1＝左・2＝右・0＝どちらでも）, 左の辺の始めと終わり, 右の辺の始めと終わり] */
          var pb = parts[qi - 1], pa = parts[qi + 1], tn = (pb && pb.t === "m") ? pb : (pa && pa.t === "m") ? pa : null;
          rn.push([tr.length - n, n, tn ? (tn.dir === "R" ? 1 : 2) : 0, P(0, 0), P(0, td * n), P(MW, 0), P(MW, td * n)]);
        }
        A = P(0, td * n);
      } else {
        var kd = (q.kind === 1 || q.kind === 2) ? q.kind : 3, R = q.dir === "R";
        var Q = function(u, v){ return R ? P(MW - u, v) : P(u, v); };   /* 角（左廻り＝A、右廻り＝入口の右の端）から、入口の辺に沿って u、進む向きへ v */
        var B = function(th){ var t = Math.tan(th); return th <= Math.PI / 4 + 1e-9 ? Q(MW, MW * t) : Q(MW / t, MW); };   /* 角から th の向きの線が、箱のふちに当たる点 */
        for (k = 0; k < kd; k++){
          var a0 = Math.PI / 2 * k / kd, a1 = Math.PI / 2 * (k + 1) / kd, pg = [Q(0, 0), k === 0 ? Q(MW, 0) : B(a0)];
          if (a0 < Math.PI / 4 - 1e-6 && a1 > Math.PI / 4 + 1e-6) pg.push(Q(MW, MW));
          pg.push(k === kd - 1 ? Q(0, MW) : B(a1));
          tr.push([pg.length - 1].concat(pg));
        }
        if (R){ A = P(MW, MW); hi = (hi + 1) % 4; } else hi = (hi + 3) % 4;
      }
    });
    if (!tr.length || tr.length > 60) return null;
    var x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18;
    tr.forEach(function(q){ q.slice(1).forEach(function(p){ x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }); });
    var mx = (x0 + x1) / 2, my = (y0 + y1) / 2, r1 = function(v){ return Math.round(v * 10) / 10; };
    var RT = { n: function(x, y){ return [x, y]; }, e: function(x, y){ return [-y, x]; }, s: function(x, y){ return [-x, -y]; }, w: function(x, y){ return [y, -x]; } }[dir];   /* 平面図と同じ回し方（上＝そのまま、右＝90°） */
    if (!RT) RT = function(x, y){ return [x, y]; };
    var bb = [1e18, 1e18, -1e18, -1e18];
    tr = tr.map(function(q){ return [q[0]].concat(q.slice(1).map(function(p){ var v = RT(p[0] - mx, p[1] - my), X = r1(cx + v[0]), Y = r1(cy + v[1]); bb[0] = Math.min(bb[0], X); bb[1] = Math.min(bb[1], Y); bb[2] = Math.max(bb[2], X); bb[3] = Math.max(bb[3], Y); return [X, Y]; })); });
    rn = rn.map(function(q){ return q.slice(0, 3).concat(q.slice(3).map(function(p){ var v = RT(p[0] - mx, p[1] - my); return [r1(cx + v[0]), r1(cy + v[1])]; })); });
    return { kh: r1(kh), ch2: ch, bb: bb, hb: [bb[0] + 60, bb[1] + 60, bb[2] - 60, bb[3] - 60], tr: tr, rn: rn, np: PL.n, div: PL.div, ub: (o.ub && window.UB976) ? (function(){ try { var u = window.UB976.geo(o, cx, cy, dir, parts, kh); return u && u.door ? u : null; } catch(e){ return null; } })() : null };   /* np＝段数（蹴上げの数）、div＝直の所を割り直した。ub＝階段下の物入（CAD-976） */
  }
  /* 丸棒（Fable 697）：3次元の2点（m）の間。8角 */
  function rod(acc, mk, a, b, r, tag){
    var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); if (!(L > 1e-5)) return;
    dx /= L; dy /= L; dz /= L;
    var ux, uy, uz, vx, vy, vz, m, i, N = 8, UV0 = [0, 0], UV4 = [UV0, UV0, UV0, UV0];
    if (Math.abs(dy) < .9){ ux = -dz; uy = 0; uz = dx; } else { ux = 1; uy = 0; uz = 0; }
    m = ux * dx + uy * dy + uz * dz; ux -= m * dx; uy -= m * dy; uz -= m * dz; m = Math.hypot(ux, uy, uz) || 1; ux /= m; uy /= m; uz /= m;
    vx = dy * uz - dz * uy; vy = dz * ux - dx * uz; vz = dx * uy - dy * ux;
    var P = function(c, q){ var cs = Math.cos(q) * r, sn = Math.sin(q) * r; return [c[0] + ux * cs + vx * sn, c[1] + uy * cs + vy * sn, c[2] + uz * cs + vz * sn]; };
    for (i = 0; i < N; i++){
      var q0 = i / N * 6.2832, q1 = (i + 1) / N * 6.2832, qm = (q0 + q1) / 2, cm = Math.cos(qm), sm = Math.sin(qm);
      acc.quad(mk, [P(a, q0), P(b, q0), P(b, q1), P(a, q1)], [ux * cm + vx * sm, uy * cm + vy * sm, uz * cm + vz * sm], UV4, tag);
      acc.tri(mk, a, P(a, q0), P(a, q1), [-dx, -dy, -dz], UV0, UV0, UV0, tag); acc.tri(mk, b, P(b, q0), P(b, q1), [dx, dy, dz], UV0, UV0, UV0, tag);
    }
  }
  /* 階段の手すりを付ける所（Fable 697）：まっすぐの所で、壁のある側（両側にある時は廻りの外側）。壁の面から 45 離す。返す物＝[始めの x, y, 終わりの x, y, 最初の段の番号, 段数, 壁への向き x, y] */
  function handRuns(M, st){
    var out = [];
    arr(st.rn).forEach(function(q){
      var L0 = q[3], L1 = q[4], R0 = q[5], R1 = q[6], wl = function(a, b){ return [.25, .5, .75].every(function(f){ return colD(M, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f) < 20; }); };
      var wL = wl(L0, L1), wR = wl(R0, R1), side = (q[2] === 1 && wL) ? 1 : (q[2] === 2 && wR) ? 2 : wR ? 2 : wL ? 1 : 0;
      if (!side) return;
      var a = side === 1 ? L0 : R0, b = side === 1 ? L1 : R1, o = side === 1 ? R0 : L0, w = Math.hypot(o[0] - a[0], o[1] - a[1]) || 1, ix = (o[0] - a[0]) / w, iy = (o[1] - a[1]) / w;
      var fo = Math.max(40, Math.min(110, -colD(M, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2))) + 45, r1 = function(v){ return Math.round(v * 10) / 10; };
      out.push([r1(a[0] + ix * fo), r1(a[1] + iy * fo), r1(b[0] + ix * fo), r1(b[1] + iy * fo), q[0], q[1], -ix, -iy]);
    });
    return out;
  }
  /* 床の穴のまわりで、落下防止の手すりを付ける辺（Fable 697）：壁の無い所。下り口（一番上の段の出口の辺）は空ける */
  function guardRuns(M, g){
    var hb = g.hb, last = g.tr[g.tr.length - 1], pg = last.slice(1), ex = last[0], E0 = pg[ex], E1 = pg[(ex + 1) % pg.length], out = [];
    [[hb[0], hb[1], hb[2], hb[1]], [hb[2], hb[1], hb[2], hb[3]], [hb[2], hb[3], hb[0], hb[3]], [hb[0], hb[3], hb[0], hb[1]]].forEach(function(s){
      var L = Math.hypot(s[2] - s[0], s[3] - s[1]); if (!(L > 1)) return;
      var n = Math.max(1, Math.round(L / 50)), k, run = null;
      for (k = 0; k <= n; k++){
        var x = s[0] + (s[2] - s[0]) * k / n, y = s[1] + (s[3] - s[1]) * k / n, need = segD(x, y, E0[0], E0[1], E1[0], E1[1]) > 70 && colD(M, x, y) > 70;
        if (need){ if (!run) run = [x, y, x, y]; else { run[2] = x; run[3] = y; } }
        if ((!need || k === n) && run){ if (Math.hypot(run[2] - run[0], run[3] - run[1]) >= 250) out.push(run.map(function(v){ return Math.round(v); })); run = null; }
      }
    });
    return out;
  }
  function ksmSig1151(){ try { var o = (typeof S !== "undefined" && S) ? S.ksm1151 : null; return (o && o.m === "on") ? "on:" + ((o.z && o.z.key) || "auto") : ""; } catch(e){ return ""; } }   /* CAD-1151：胴見切りの設定（壁の部品の名札に入れて、変えたら作り直す） */
  function model(rd){
    var M = { rev: rd.rev, pid: rd.pid, fi: rd.fi || 0, mode: rd.mode, ch: rd.ch, box: rd.box, units: [], rooms: [], segs: [], blocks: [], col: [], doors: [], nodes: [], entry: null, warn: [], note: [], n: { walls: 0, ghosts: 0, ops: 0, things: 0, doors: 0 } };
    var OUT = (Array.isArray(rd.outline) && rd.outline.length >= 3) ? rd.outline : null;
    M.outl = OUT; M.outOps = [];   /* outOps＝外壁の開口 [真ん中のx, y, 壁の向きx, y, 幅, 下端, 上端] */
    /* CAD-1151（翔伍 12/15 の録画「これどうにかならないの？」：吹き抜けの壁が、1階から見上げると上が白い箱・2階から見下ろすと下が白い壁で、貼った仕上げが途中で切れていた）。
       階段の穴（1階＝天井の穴 up、2階＝床の穴 dn）のふちに壁の面がある所は、穴を壁の面まで広げ（天井・床の細い帯を残さない）、
       その壁の面を上の階の天井まで（up）・下の階の床まで（dn）同じ仕上げのまま伸ばす（05 の buildWall）。吹き抜けの白い壁（06）は、壁の無い所だけに立てる。
       SW1151[壁の名札]＝[{s0, s1, sd, k, z0, z1, kz}]（s＝壁の長さの向きの位置、sd＝穴の側の面、kz＝2階の床の高さ＝胴見切りの真ん中）。g.hx＝広げた穴、g.cov＝辺ごとに壁がある所 */
    var SW1151 = Object.create(null), SWL1151 = 0;
    function holeSnap1151(g, k){
      var hb = g.hb, hx = hb.slice(), cov = [[], [], [], []], cand = [[], [], [], []], OUT = 160, IN = 40;
      var E = [[0, 1, 1], [1, 2, -1], [0, 3, -1], [1, 0, 1]];   /* 穴の辺：[0＝横の辺（y が同じ）・1＝縦の辺（x が同じ）, hb の番号, 穴の中への向き]。上・右・下・左の順 */
      var W = arr(rd.walls).filter(function(w){ return w && w.id && w.t !== "z" && w.state !== "remove" && w.form !== "open" && w.len > 1 && w.th > 0 && fin(w.a[0]) && fin(w.a[1]) && fin(w.b[0]) && fin(w.b[1]) && fin(w.ux) && fin(w.uy); });
      E.forEach(function(e, ei){
        var ax = e[0], c = hb[e[1]], dir = e[2], lo = ax ? hb[1] : hb[0], hi = ax ? hb[3] : hb[2];
        W.forEach(function(w){
          if (Math.abs(ax ? w.ux : w.uy) > .02) return;   /* 辺と平行な壁だけ */
          var f = (ax ? w.a[0] : w.a[1]) + dir * w.th / 2, dd = (f - c) * dir;   /* 穴の側の面の位置（穴の中へ入っていれば ＋） */
          if (dd < -OUT || dd > IN) return;
          var p0 = ax ? w.a[1] : w.a[0], p1 = ax ? w.b[1] : w.b[0], w0 = Math.min(p0, p1), w1 = Math.max(p0, p1);
          if (Math.min(hi, w1) - Math.max(lo, w0) < 100) return;
          cand[ei].push({ w: w, f: f, w0: w0, w1: w1, ov: Math.min(hi, w1) - Math.max(lo, w0) });
        });
        if (cand[ei].length) hx[e[1]] = cand[ei].slice().sort(function(p, q){ return q.ov - p.ov; })[0].f;
      });
      E.forEach(function(e, ei){
        var ax = e[0], lo = ax ? hx[1] : hx[0], hi = ax ? hx[3] : hx[2], dir = e[2];
        cand[ei].forEach(function(q){
          var w = q.w, o0 = Math.max(lo, q.w0), o1 = Math.min(hi, q.w1); if (o1 - o0 < 1) return;
          var uu = ax ? w.uy : w.ux, b0 = ax ? w.a[1] : w.a[0], sA = (o0 - b0) * uu, sB = (o1 - b0) * uu;
          var sd = ax ? -dir * (w.uy > 0 ? 1 : -1) : dir * (w.ux > 0 ? 1 : -1);   /* 穴の側の面（面の向き＝(−uy, ux)×面） */
          (SW1151[w.id] = SW1151[w.id] || []).push({ s0: Math.min(sA, sB), s1: Math.max(sA, sB), sd: sd, k: k, z0: k === "dn" ? -g.kh : 0, z1: k === "dn" ? 0 : g.kh + g.ch2, kz: k === "dn" ? 0 : g.kh });
          cov[ei].push([o0, o1]); SWL1151 += o1 - o0;
        });
      });
      g.hx = hx; g.cov = cov;
      return hx;
    }
    /* 階段（Fable 695）：段の形を先に作る。四角い部屋の中なら、天井に穴をあける（hole） */
    var STG = Object.create(null), STH = [];
    arr(rd.things).forEach(function(t){
      if (t.list !== "tenken" || t.kind !== "stair" || t.state === "remove" || !fin(t.x) || !fin(t.y)) return;
      var g = null; try { g = stairGeo((t.raw && typeof t.raw === "object") ? t.raw : t, t.x, t.y, String(t.dir || "n"), rd.ch, rd.base && rd.base.dosa); } catch(e){ g = null; }
      if (!g) return;
      var hb = g.hb, sq = hb[2] - hb[0] > 300 && hb[3] - hb[1] > 300, any = false;
      arr(rd.rooms).forEach(function(r){
        if (!Array.isArray(r.poly) || r.poly.length < 3 || !r.poly.every(function(p){ return fin(p[0]) && fin(p[1]); })) return;
        var xs = r.poly.map(function(p){ return p[0]; }), ys = r.poly.map(function(p){ return p[1]; });
        if (!(hb[0] < Math.max.apply(null, xs) - 1 && hb[2] > Math.min.apply(null, xs) + 1 && hb[1] < Math.max.apply(null, ys) - 1 && hb[3] > Math.min.apply(null, ys) + 1)) return;
        any = true;
        if (!axisPoly([ring(r.poly)].concat(arr(r.holes).filter(function(h){ return Array.isArray(h) && h.length >= 3; }).map(ring)))) sq = false;
      });
      if (sq && any){ g.hole = 1; STH.push(holeSnap1151(g, "up")); }   /* CAD-1151：穴は壁の面まで */
      STG[t.id || (t.list + "#" + t.i)] = g;
    });
    /* 下の階の階段（Fable 697）：MADO.read() の below.stairs がある時だけ。この階の床に穴をあけ、下りていく段を作る（かかる部屋が全部四角い時） */
    var BST = [], FHO = [];
    arr(rd.below && typeof rd.below === "object" ? rd.below.stairs : null).forEach(function(b, bi){
      if (!b || typeof b !== "object" || !fin(b.x) || !fin(b.y)) return;
      var g = null; try { g = stairGeo((b.raw && typeof b.raw === "object") ? b.raw : b, b.x, b.y, String(b.dir || "n"), rd.ch, rd.base && rd.base.dosa, b.kh); } catch(e){ g = null; }
      if (!g) return;
      if (fin(+b.kh) && +b.kh > 1500) g.kh = Math.round(+b.kh * 10) / 10;
      var hb = g.hb, sq = hb[2] - hb[0] > 300 && hb[3] - hb[1] > 300, any = false;
      arr(rd.rooms).forEach(function(r){
        if (!Array.isArray(r.poly) || r.poly.length < 3 || !r.poly.every(function(p){ return fin(p[0]) && fin(p[1]); })) return;
        var xs = r.poly.map(function(p){ return p[0]; }), ys = r.poly.map(function(p){ return p[1]; });
        if (!(hb[0] < Math.max.apply(null, xs) - 1 && hb[2] > Math.min.apply(null, xs) + 1 && hb[1] < Math.max.apply(null, ys) - 1 && hb[3] > Math.min.apply(null, ys) + 1)) return;
        any = true;
        if (!axisPoly([ring(r.poly)].concat(arr(r.holes).filter(function(h){ return Array.isArray(h) && h.length >= 3; }).map(ring)))) sq = false;
      });
      if (!sq || !any) return;   /* 四角い部屋でない時・部屋の外：この階は今までどおり */
      g.hole = 1; FHO.push(holeSnap1151(g, "dn")); BST.push({ id: "below:" + (b.id || bi), sid: b.id || null, g: g });   /* CAD-1151：穴は壁の面まで */
    });
    var UBZ = arr(rd.things).filter(function(t){ return t.list === "zones" && t.kind === "ub" && [t.x0, t.y0, t.x1, t.y1].every(fin); });
    function isUb(r){ return !!r && Array.isArray(r.poly) && r.poly.length >= 3 && (/浴|UB|ＵＢ|ユニットバス|バスルーム/i.test(r.disp || r.name || r.label || "") || UBZ.some(function(z){ return inPoly((z.x0 + z.x1) / 2, (z.y0 + z.y1) / 2, r.poly) && Math.abs((z.x1 - z.x0) * (z.y1 - z.y0)) >= Math.abs(polyArea(r.poly)) * .6; })); }   /* 浴室：壁と天井をパネルの見え方にする。部屋の名前か、浴室の区画が部屋の6割以上を占める時だけ（広い部屋の一部に浴室の区画がある時は、変えない） */
    var DH = dhGet(), LV = [], RLV = Object.create(null), LVT897 = [], SN897 = new Map();   /* LV＝高さの違う四角の範囲 [x0, y0, x1, y1, 高さ]／RLV＝部屋まるごとの高さ */
    arr(rd.things).forEach(function(t){
      if ((t.list !== "tatami" && t.list !== "zones") || t.state === "remove" || ![t.x0, t.y0, t.x1, t.y1].every(fin)) return;
      var rw0 = (t.raw && typeof t.raw === "object") ? t.raw : {}, dz = 0;
      if ((t.list === "tatami" && t.kind === "flDoma") || (t.list === "zones" && t.kind === "doma")){ var dzr = (fin(rw0.dz) && rw0.dz >= 0 && rw0.dz <= 600) ? Math.round(rw0.dz) : null; if (dzr === null) M.doma = 1; dz = -(dzr === null ? DH : dzr); }   /* M.doma＝立体の設定に従う土間がある（設定に「土間の段」を出す） */
      else if (t.list === "tatami" && t.kind === "flAge") dz = clamp(Math.round(fin(rw0.h) ? rw0.h : 300), 0, 900);
      if (dz){ LV.push([Math.min(t.x0, t.x1), Math.min(t.y0, t.y1), Math.max(t.x0, t.x1), Math.max(t.y0, t.y1), dz]); LVT897.push(t); }
    });
    /* CAD-897（Fable）：高さの違う範囲のふちが、壁のすぐ手前か壁の厚みの中（壁の面から 150 まで＝芯から 厚み÷2＋150 まで）で止まっている時は、壁の芯まであるものとして扱う。
       土間を壁の面まで（または少し手前まで）描くと、壁ぎわに細い床が残り、その段に框が付いて、壁ぎわ（玄関サッシの下まで）に框が見えていた（翔伍 12/03）。幅 150 より細い床は実際には作らないので、土間が壁まで届いているものとして描く。
       壁の無い線（開放・垂れ壁）と撤去する壁は見ない。壁が辺の6割より短い時は動かさない。立体の表示だけ（図面・見積が読む範囲は変えない） */
    (function(){ if (!LV.length) return; var WS897 = arr(rd.walls).filter(function(w){ return w && w.state !== "remove" && w.form !== "open" && w.form !== "tare" && Array.isArray(w.a) && Array.isArray(w.b) && fin(w.th); });
      LV.forEach(function(q){ [[0, 1, 3], [2, 1, 3], [1, 0, 2], [3, 0, 2]].forEach(function(e){   /* [動かす辺, その辺の始まり, 終わり]：0・2＝縦の辺（x）、1・3＝横の辺（y） */
        var vx = e[0] % 2 === 0, v = q[e[0]], s0 = q[e[1]], s1 = q[e[2]], best = null, cs914 = [];
        WS897.forEach(function(w){ var c, a, b; if (vx){ if (Math.abs(w.a[0] - w.b[0]) > 1) return; c = w.a[0]; a = Math.min(w.a[1], w.b[1]); b = Math.max(w.a[1], w.b[1]); } else { if (Math.abs(w.a[1] - w.b[1]) > 1) return; c = w.a[1]; a = Math.min(w.a[0], w.b[0]); b = Math.max(w.a[0], w.b[0]); }
          var d = Math.abs(v - c); if (d > w.th / 2 + 150) return; var ov = Math.min(s1, b + w.th / 2) - Math.max(s0, a - w.th / 2); if (!(ov > 0)) return;
          var g914 = null; cs914.forEach(function(k){ if (Math.abs(k.c - c) < 1) g914 = k; }); if (!g914){ g914 = { c: c, d: d, ov: 0 }; cs914.push(g914); } g914.ov += ov; });   /* CAD-914：同じ線の上の壁は、重なりを足す */
        if (!cs914.some(function(g){ return g.d < .5 && g.ov >= (s1 - s0) * .6; })) cs914.forEach(function(g){ if (g.d < .5 || g.ov < (s1 - s0) * .6) return; if (!best || g.d < best.d) best = g; });   /* もう壁の芯にある辺は動かさない */
        if (best){ q[e[0]] = best.c; q.sn897 = 1; if (M.n) M.n.lvSnap = (M.n.lvSnap || 0) + 1; } }); });
      for (var i897 = LV.length - 1; i897 >= 0; i897--){ var q897 = LV[i897]; if (q897[2] - q897[0] < 1 || q897[3] - q897[1] < 1){ LV.splice(i897, 1); continue; } if (q897.sn897 && LVT897[i897]) SN897.set(LVT897[i897], q897); }   /* SN897＝動かした範囲。床の仕上げ（土間のコンクリートなど）も同じ範囲に敷く */
    })();
    M.lv = LV; M.rlv = RLV; M.dh = DH;
    var roomBy = Object.create(null), wallBy = Object.create(null), facesBy = Object.create(null), used = Object.create(null);
    var RFR = Object.create(null);
    /* 板の向き（Fable 693）：アプリ共通の物差し（CAD-583 床の張り方向の決まり＝window.__judge582）に合わせる。
       床見切り「あり」＝各部屋の長手（収納は属する部屋の向き・階段の横の細い帯は本体の部屋の向き）／「なし」＝家全体を家の長手で統一。
       物差しが無い・その部屋が取れない時は、部屋の外形で決める（奥行が幅の 1.05 倍より大きい時だけ南北に流す。物差しと同じ決まり） */
    var JDG = null; try { JDG = (typeof window.__judge582 === "function") ? window.__judge582() : null; } catch(e){ JDG = null; }
    if (!JDG || typeof JDG.roomIdxAt !== "function" || !Array.isArray(JDG.infos)) JDG = null;
    function innerPts(poly, holes, bb){   /* 部屋の中の点：升目（7×7）のうち、壁から離れた順 */
      var C = [], i, j, k, x, y, dm, Q = [poly].concat(holes);
      for (i = 0; i < 7; i++) for (j = 0; j < 7; j++){
        x = bb[0] + (bb[2] - bb[0]) * (i + .5) / 7; y = bb[1] + (bb[3] - bb[1]) * (j + .5) / 7;
        if (!inPoly(x, y, poly) || holes.some(function(h){ return inPoly(x, y, h); })) continue;
        dm = 1e9; Q.forEach(function(P){ for (k = 0; k < P.length; k++){ var a = P[k], b = P[(k + 1) % P.length], dd = segD(x, y, a[0], a[1], b[0], b[1]); if (dd < dm) dm = dd; } });
        C.push([x, y, dm, C.length]);
      }
      return C.sort(function(a, b){ return (b[2] - a[2]) || (a[3] - b[3]); });
    }
    function vertOf(poly, holes, bb){
      var w = bb[2] - bb[0], dp = bb[3] - bb[1], own = w > 0 && dp > w * 1.05, C, i, ri;
      if (!JDG) return own;
      if (JDG.mode582 === "nashi") return !!JDG.houseVert582;   /* 床見切り「なし」：どの部屋も、家の長手の向き */
      C = innerPts(poly, holes, bb);
      for (i = 0; i < C.length && i < 12; i++){
        ri = -1; try { ri = JDG.roomIdxAt(C[i][0], C[i][1]); } catch(e){ ri = -1; }
        if (ri >= 0 && JDG.infos[ri]) return !!JDG.infos[ri].vert;
      }
      return own;
    }
    /* 畳を敷く範囲の寄せ（Fable 690）：範囲の4辺 [左, 上, 右, 下] を、壁がある辺は壁の厚みの半分、段の框がある辺は框の見込み（105）だけ内へ寄せる */
    NOHABA1116 = [];
    function sideIns(x0, y0, x1, y1, lvIn, kam){
      var yz = [0, 0, 0, 0], kk = -1;
      /* CAD-1114：となりが畳か（壁の無い所で、となりも畳なら何も付けない） */
      function tatAt(x, y){ return arr(rd.things).some(function(t){ return t && t.list === "tatami" && (!t.kind || t.kind === "tatami") && t.state !== "remove" && [t.x0, t.y0, t.x1, t.y1].every(fin) && x > Math.min(t.x0, t.x1) && x < Math.max(t.x0, t.x1) && y > Math.min(t.y0, t.y1) && y < Math.max(t.y0, t.y1); }); }
      function one(ax, ay, bx, by, ox, oy){
        kk++;
        var L = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / L, dy = (by - ay) / L, cov = 0, th = 0;
        arr(rd.walls).forEach(function(w){
          if (!w || !Array.isArray(w.a) || !Array.isArray(w.b) || w.state === "remove" || w.form === "open" || !fin(w.ux) || !fin(w.uy)) return;
          if (Math.abs(dx * w.uy - dy * w.ux) > .03 || Math.abs((w.a[0] - ax) * -dy + (w.a[1] - ay) * dx) > 45) return;
          var s0 = (w.a[0] - ax) * dx + (w.a[1] - ay) * dy, s1 = (w.b[0] - ax) * dx + (w.b[1] - ay) * dy, lo = Math.max(0, Math.min(s0, s1)), hi = Math.min(L, Math.max(s0, s1));
          if (hi - lo > 1){ cov += hi - lo; th = Math.max(th, (w.th || 120) / 2); }
        });
        if (cov >= L * .6){ yz[kk] = 3; return Math.round(th) + 1 + 18; }   /* CAD-1117（翔伍 12/15「残りの３方畳寄せが絵ではあるかわからない」）：壁ぎわも畳寄せ（見付18）を描く */
        if (lvOf(M, (ax + bx) / 2 + ox * 80, (ay + by) / 2 + oy * 80) < lvIn - 8) return 105;
        /* CAD-1114（翔伍 12/14 綾羅木の和室のLDK側＝畳寄せ）：壁の無い所で、となりが同じ高さの違う床なら畳寄せ（見付20）。範囲で畳框を選んだ時は畳框（見付45）。見積（068 の畳寄せ・畳框）と同じ決まり */
        if (!tatAt((ax + bx) / 2 + ox * 80, (ay + by) / 2 + oy * 80)){ yz[kk] = kam ? 2 : 1; return kam ? 45 : 20; }
        return 0;
      }
      var res = [one(x0, y0, x0, y1, -1, 0), one(x0, y0, x1, y0, 0, -1), one(x1, y0, x1, y1, 1, 0), one(x0, y1, x1, y1, 0, 1)];
      if (yz.some(Boolean)) res.yz = yz;
      return res;
    }
    function unit(key, kind, d){ while (used[key]){ M.warn.push("同じ名前の部品：" + key); key += "~"; } used[key] = 1; M.units.push({ key: key, kind: kind, d: d, sig: kind + JSON.stringify(d) }); }
    function mat1213(k, r){ try { return window.KS1213 ? (r ? KS1213.matR() : KS1213.mat(k)) : ""; } catch(e){ return ""; } }   /* CAD-1213：カタログで選んだ階段・窓枠の色（選んでいない時は ""＝今までの色） */
    function sm1213(d){ var a = mat1213("kaidan"); if (a) d.sm = [a, mat1213("kaidan", 1)]; return d; }
    function roomCh(id){ var r = id ? roomBy[id] : null; return (r && r.ch) || rd.ch; }
    arr(rd.rooms).forEach(function(r){ roomBy[r.id] = r; });
    arr(rd.walls).forEach(function(w){ if (w.id) wallBy[w.id] = w; });
    arr(rd.faces).forEach(function(f){ (facesBy[f.wall] = facesBy[f.wall] || []).push(f); });

    /* 部屋：床と天井 */
    arr(rd.rooms).forEach(function(r){
      var ok = Array.isArray(r.poly) && r.poly.length >= 3 && r.poly.every(function(p){ return fin(p[0]) && fin(p[1]); });
      if (!ok){ M.warn.push("部屋の形が取れない：" + r.id); return; }
      var holes = arr(r.holes).filter(function(h){ return Array.isArray(h) && h.length >= 3; }), fk = floorKind(r, rd.base), a = Math.abs(polyArea(r.poly));
      holes.forEach(function(h){ a -= Math.abs(polyArea(h)); });
      var d = { id: r.id, poly: r.poly, holes: holes, ch: r.ch || rd.ch, fk: fk, cf: isUb(r) ? "ubc" : (r.fin && r.fin.c === "none") ? "bare" : ((window.WCAT828 && WCAT828.mat(r.cid, "c")) || "ceil") };
      if (fk === "flDoma"){ M.doma = 1; if (DH > 0) RLV[r.id] = -DH; }
      try { var te61 = r.fin && r.fin.tk388 && typeof tkEntry388 === "function" ? tkEntry388(r.fin.tk388) : null, hx61 = te61 && (te61.fk === fk || (te61.fk === "flComp" && fk === "flHerring")) && window.tkHex827 ? tkHex827(r.fin.tk388) : null; if (hx61) d.hex = hx61; if (!d.hex && fk === "flCF" && r.fin && r.fin.pat888 && window.FL888 && FL888.cfHex){ var hc61r = FL888.cfHex(r.fin.pat888); if (hc61r) d.hex = hc61r; } } catch(e){}   /* CAD-1162：リフォームの部屋で選んだ床の商品の色 */
      var rxs = r.poly.map(function(p){ return p[0]; }), rys = r.poly.map(function(p){ return p[1]; }), rbb = [Math.min.apply(null, rxs), Math.min.apply(null, rys), Math.max.apply(null, rxs), Math.max.apply(null, rys)];
      if (vertOf(r.poly, holes, rbb)){ d.fr = 1; RFR[r.id] = 1; }   /* 板の向き（fr＝南北に流す）：アプリ共通の物差しに合わせる（Fable 693） */
      var rq = ring(r.poly); if (fk === "tatami" && rq.length === 4 && !holes.length && axisPoly([rq])) { d.ins = sideIns(rbb[0], rbb[1], rbb[2], rbb[3], RLV[r.id] || 0); if (d.ins.yz) d.yz = d.ins.yz; NOHABA1116.push({x0: rbb[0], y0: rbb[1], x1: rbb[2], y1: rbb[3]}); }   /* 四角い畳の部屋：畳を敷く。CAD-1114：壁の無い所の畳寄せ（yz） */
      var rlv = LV.filter(function(q){ return q[0] < rbb[2] - 1 && q[2] > rbb[0] + 1 && q[1] < rbb[3] - 1 && q[3] > rbb[1] + 1; });
      if (rlv.length) d.lv = rlv;
      if (RLV[r.id]) d.dz = RLV[r.id];
      var cho = STH.filter(function(b){ return b[0] < rbb[2] - 1 && b[2] > rbb[0] + 1 && b[1] < rbb[3] - 1 && b[3] > rbb[1] + 1; });
      if (cho.length) d.cho = cho;   /* 階段の上は、天井に穴（Fable 695） */
      var fho = FHO.filter(function(b){ return b[0] < rbb[2] - 1 && b[2] > rbb[0] + 1 && b[1] < rbb[3] - 1 && b[3] > rbb[1] + 1; });
      if (fho.length) d.fho = fho;   /* 下の階の階段の上は、床に穴（Fable 697） */
      M.rooms.push({ id: r.id, name: r.disp || r.name || r.label || "", nm: r.name || r.label || r.disp || "", poly: r.poly, holes: holes, ch: d.ch, fk: fk, area: a, fr: d.fr ? 1 : 0 });
      unit("r:" + r.id, "room", d);
    });

    var DSL1077 = [];   /* CAD-1077：歩いて通れるドアの開口（床の変わり目を扉の真下にする所） */
    /* 壁：芯と厚みの箱。角とT字は、すき間も重なりも出ないように端の長さを決める */
    var real = arr(rd.walls).filter(function(w){ return w.t !== "z" && w.id && w.len > 1 && fin(w.a[0]) && fin(w.a[1]) && fin(w.ux) && fin(w.uy); });
    var solid = real.filter(function(w){ return w.state !== "remove" && w.form !== "open"; });
    function endAdj(w, atB){
      var p = atB ? w.b : w.a, dx, dy, s, d, x, k, lowTh = -1, lowKey = Infinity, maxTh = 0, corner = false;
      for (k = 0; k < solid.length; k++){
        x = solid[k]; if (x === w) continue;
        if (Math.abs(w.ux * x.uy - w.uy * x.ux) < .02) continue;                 /* 一直線の続き：伸ばさない */
        dx = p[0] - x.a[0]; dy = p[1] - x.a[1]; s = dx * x.ux + dy * x.uy; d = Math.abs(dx * x.uy - dy * x.ux);
        if (d > 3 || s < -3 || s > x.len + 3) continue;
        if (s > 3 && s < x.len - 3) return -x.th / 2;                             /* 相手の途中に当たる（T字）：相手の面で止める */
        corner = true; if (x.th > maxTh) maxTh = x.th;
        if (x.key < lowKey){ lowKey = x.key; lowTh = x.th; }
      }
      if (corner) return (w.key < lowKey) ? maxTh / 2 : -lowTh / 2;               /* 角：番号の若い壁が角を埋め、ほかは相手の面で止める */
      if (w.t === "e") return 0;
      var dir = atB ? 1 : -1, best = -1, bth = 0;                                 /* 手前300mm以内で止まる壁は、相手の面まで届かせる */
      for (k = 0; k < solid.length; k++){
        x = solid[k]; if (x === w) continue;
        var den = (w.ux * dir) * x.uy - (w.uy * dir) * x.ux; if (Math.abs(den) < 1e-6) continue;
        var qx = x.a[0] - p[0], qy = x.a[1] - p[1], t = (qx * x.uy - qy * x.ux) / den, u = (qx * (w.uy * dir) - qy * (w.ux * dir)) / den;
        if (t > 3 && t <= 300 && u >= -2 && u <= x.len + 2 && (best < 0 || t < best)){ best = t; bth = x.th; }
      }
      return best > 0 ? best - bth / 2 : 0;
    }
    var cornerBy = Object.create(null);
    function corners(r){   /* 部屋のふちの角ごとに、入隅（部屋から見てへこんだ角）かどうか */
      if (cornerBy[r.id]) return cornerBy[r.id];
      var out = [];
      [r.poly].concat(arr(r.holes)).forEach(function(Q, qi){
        if (!Array.isArray(Q) || Q.length < 3) return; var A = polyArea(Q), n = Q.length;
        for (var i = 0; i < n; i++){ var a = Q[(i + n - 1) % n], b = Q[i], c = Q[(i + 1) % n], cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); out.push([b[0], b[1], qi === 0 ? cr * A > 0 : cr * A < 0]); }
      });
      return (cornerBy[r.id] = out);
    }
    function isIn(rm, w, s){ var x = w.a[0] + w.ux * s, y = w.a[1] + w.uy * s; return corners(rm).some(function(c){ return c[2] && Math.abs(c[0] - x) < 8 && Math.abs(c[1] - y) < 8; }); }
    function sideSegs(w, side){
      var out = arr(facesBy[w.id]).filter(function(f){ return f.side === side; }).sort(function(a, b){ return a.s0 - b.s0; }).map(function(f){
        var rm = f.room ? roomBy[f.room] : null, bare = !!(rm && rm.fin && rm.fin.w === "none"), inr = !!rm && !f.out && Array.isArray(rm.poly), ub = !f.out && isUb(rm);
        var wc828 = (!f.out && !ub && !bare && rm && window.WCAT828) ? WCAT828.mat(rm.cid, "w") : null;
        if (!wc828 && !f.out && !ub && !bare && rm){ var wm836 = (rm.fin && rm.fin.wm) || S.rfWallMat || "cloth", pl836 = { diato: "#e6d9c2", shikkui: "#f2f0ea", juraku: "#d6c3a0" }[wm836]; if (pl836) wc828 = "wc:wtPlaster:" + pl836; if (pl836 && (wm836 === "diato" || wm836 === "juraku")) var tk841 = 1; }   /* CAD-836：珪藻土・漆喰・聚楽の部屋は、塗り壁の絵 */
        var sgm = { tk: tk841 && S.tsuke841 !== false ? 1 : 0, s0: f.s0, s1: f.s1, q0: f.s0, q1: f.s1, room: f.room || null, m: f.out ? "ext" : ub ? "ubw" : bare ? "bare" : (wc828 || "cloth"), ch: inr ? (rm.ch || rd.ch) : 0, c0: inr && isIn(rm, w, f.s0) ? 1 : 0, c1: inr && isIn(rm, w, f.s1) ? 1 : 0, tr: inr && !bare && !ub ? 1 : 0 };
        if (inr && (LV.length || RLV[f.room])){   /* 床の高さがちがう所（CAD-687）：[始まり, 終わり, 高さ] */
          var off = side * (w.th / 2 + 40), bp = [f.s0, f.s1], lr = [];
          LV.forEach(function(q){ [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]].forEach(function(c){ var sc = (c[0] - w.a[0]) * w.ux + (c[1] - w.a[1]) * w.uy; if (sc > f.s0 + 1 && sc < f.s1 - 1) bp.push(sc); }); });
          bp = uniq(bp);
          for (var bi = 0; bi < bp.length - 1; bi++){
            var sm2 = (bp[bi] + bp[bi + 1]) / 2, lz = lvOf(M, w.a[0] + w.ux * sm2 - w.uy * off, w.a[1] + w.uy * sm2 + w.ux * off);
            if (!lz) continue;
            if (lr.length && lr[lr.length - 1][2] === lz && Math.abs(lr[lr.length - 1][1] - bp[bi]) < .5) lr[lr.length - 1][1] = bp[bi + 1]; else lr.push([bp[bi], bp[bi + 1], lz]);
          }
          if (lr.length) sgm.lv = lr;
        }
        if ((sgm.m === "cloth" || sgm.m === wc828) && ACCW[w.id]) ACCW[w.id].forEach(function(q){ if ((!q.side || q.side === side) && (!q.rm || q.rm === f.room)){ sgm.m = q.m; sgm.tk = q.tk && S.tsuke841 !== false ? 1 : 0; } });   /* アクセントクロスの面（Fable 694） */
        return sgm;
      });
      if (!out.length) out.push({ s0: 0, s1: w.len, q0: 0, q1: w.len, room: null, m: "cloth", ch: 0, c0: 0, c1: 0, tr: 0 });
      if (out[0].lv && out[0].lv[0][0] <= out[0].q0 + 1) out[0].lv[0][0] = -1e7;
      var olv = out[out.length - 1].lv; if (olv && olv[olv.length - 1][1] >= out[out.length - 1].q1 - 1) olv[olv.length - 1][1] = 1e7;
      out[0].s0 = -1e7; out[out.length - 1].s1 = 1e7;
      return out;
    }
    var ACCW = Object.create(null), ACCM = window.ACCMK929 || { dark: "accD", gray: "accent", tile: "accT", pattern: "accP", wood: "accW" };   /* アクセントクロス（Fable 694）：壁の名札 → [{side, m, rm}] */
    arr(rd.things).forEach(function(t){
      if (t.list !== "fx" || t.kind !== "accent" || !t.wall || t.state === "remove") return;
      var rw = (t.raw && typeof t.raw === "object") ? t.raw : {};
      (ACCW[t.wall] = ACCW[t.wall] || []).push({ tk: (rw.pat === "cat" && rw.cat && rw.cat.g === "塗り壁" && (rw.cat.k841 === "diato" || rw.cat.k841 === "juraku")) ? 1 : 0, side: t.side || 0, m: (rw.pat === "cat" && rw.cat && /^#[0-9a-f]{6}$/i.test(rw.cat.hex || "")) ? "wc:" + (rw.cat.tx || "cloth") + ":" + rw.cat.hex.toLowerCase() : (ACCM[rw.pat] || "accent"), rm: (rw.rm !== undefined && rw.rm !== null && roomBy["r" + rw.rm]) ? "r" + rw.rm : null });
    });
    var sashBy = Object.create(null);
    arr(rd.things).forEach(function(t){ if (t.list === "sashes" && t.wall && t.drawn && fin(t.u) && t.w > 0 && t.h > 0) (sashBy[t.wall] = sashBy[t.wall] || []).push(t); });
    arr(rd.things).forEach(function(t){   /* ユニットバスの入口（ゾーンに付いたドア）：その辺の上にある壁へ、開口として足す */
      var dr = (t.list === "zones" && t.kind === "ub" && t.raw && t.raw.door) ? t.raw.door : null; if (!dr || ![t.x0, t.y0, t.x1, t.y1].every(fin) || !fin(dr.pos)) return;
      var x0 = Math.min(t.x0, t.x1), x1 = Math.max(t.x0, t.x1), y0 = Math.min(t.y0, t.y1), y1 = Math.max(t.y0, t.y1), wd = dr.w > 0 ? dr.w : dr.type === "hiraki" ? 700 : 800, sd = dr.side | 0, hz = sd === 0 || sd === 2;
      var c = sd === 0 ? [x0 + dr.pos, y0] : sd === 2 ? [x0 + dr.pos, y1] : sd === 3 ? [x0, y0 + dr.pos] : [x1, y0 + dr.pos], k, w;
      for (k = 0; k < solid.length; k++){
        w = solid[k]; if (w.form !== "full" || Math.abs(hz ? w.uy : w.ux) > .02) continue;
        var dx = c[0] - w.a[0], dy = c[1] - w.a[1], s = dx * w.ux + dy * w.uy;
        if (Math.abs(dx * w.uy - dy * w.ux) > 90 || s - wd / 2 < 20 || s + wd / 2 > w.len - 20) continue;
        (sashBy[w.id] = sashBy[w.id] || []).push({ id: (t.id || ("zones#" + t.i)) + ":in", kind: "浴室ドア", name: String(dr.type || "ore"), state: t.state, u: s - wd / 2, w: wd, h: 2000, sill: 0, flip: 0, ub: (((x0 + x1) / 2 - w.a[0]) * -w.uy + ((y0 + y1) / 2 - w.a[1]) * w.ux) > 0 ? 1 : -1, raw: {} });
        break;
      }
    });
    real.forEach(function(w){ if (w.t === "e" && (w.state === "remove" || w.form !== "full")) M.outAlways = 1; });   /* 外壁に、撤去する壁や低い壁・開放がある時は、いつも外が見える */
    real.forEach(function(w){
      if (w.form === "open") return;
      if (w.state === "remove"){ M.n.ghosts++; unit("w:" + w.id, "wall", { id: w.id, ghost: 1, a: w.a, ux: w.ux, uy: w.uy, th: w.th, len: w.len, top: rd.ch }); return; }
      var low = w.form === "tare" || w.form === "koshi", top = low ? w.z1 : rd.ch;
      if (!low) arr(facesBy[w.id]).forEach(function(f){ var c = f.room ? roomCh(f.room) : 0; if (c > top) top = c; });
      var e0 = endAdj(w, false), e1 = endAdj(w, true), ops = [], xop = [], nIn = 1;   /* ops＝建具（図面 CAD-662 も読む。s0・s1 は今までどおり）／xop＝浴室の入口など、建具の一覧に無い開口 */
      if (w.t === "e" && OUT && !inPoly(w.a[0] + w.ux * w.len / 2 - w.uy * 50, w.a[1] + w.uy * w.len / 2 + w.ux * 50, OUT)) nIn = -1;   /* 外壁で、部屋の側が −t の時 */
      arr(sashBy[w.id]).slice().sort(function(a, b){ return a.u - b.u; }).forEach(function(t){
        var s0 = Math.max(t.u, -e0), s1 = Math.min(t.u + t.w, w.len + e1), z0 = Math.max(low ? w.z0 : 0, t.sill || 0), z1 = Math.min(top, (t.sill || 0) + t.h), gone = t.state === "remove" ? 1 : 0;
        if (s1 - s0 < 50 || z1 - z0 < 50){ M.note.push("開口が壁に収まらない：" + (t.id || t.i)); return; }
        if (!gone && ops.concat(xop).some(function(o){ return !o.gone && o.s0 < s1 - 1 && o.s1 > s0 + 1 && o.z0 < z1 - 1 && o.z1 > z0 + 1; })){ M.note.push("開口が重なっている（後の1つは抜かない）：" + (t.id || t.i)); return; }
        if (!gone && !t.ub) M.n.ops++;
        var id = t.id || ("sashes#" + t.i), cat = String(t.kind || ""), name = String(t.name || ""), raw = (t.raw && typeof t.raw === "object") ? t.raw : {}, ty = tyOf(cat, name), fl = t.flip || 0, ext = w.t === "e" ? 1 : 0, mid = (s0 + s1) / 2;
        var o = { id: id, cat: cat, s0: s0, s1: s1, z0: z0, z1: z1, flip: fl, gone: gone, ty: ty, c0: s0, c1: s1, w0: s0, w1: s1, n: t.ub ? t.ub : ((fl & 1) ? -nIn : nIn), pk: 0, walk: 0 , cw: raw.waku1135 === "cloth" ? 1 : 0 }; if (ty === "win" && !o.cw){ var cm13 = mat1213("madowaku"); if (cm13){ o.cm = cm13; if (KS1213.ring()) o.cs = 1; } }   /* CAD-1213：カタログで選んだ窓枠の色 */   /* CAD-1136：クロス巻きの窓は額縁なし */   /* c0・c1＝壁を抜く範囲／w0・w1＝歩いて通れる範囲 */
        var v0 = z0, v1 = z1;   /* 立体での下端・上端（CAD-687：床の高さに合わせる）。図面が読む z0・z1 は今までどおり */
        var cc = (ty !== "win" && !t.ub) ? dcolKey(raw.cat705) : null, shp = (ty !== "win" && ty !== "gap" && !t.ub && raw.cat705 && typeof raw.cat705 === "object" && typeof raw.cat705.shape === "string" && DSHAPE[raw.cat705.shape]) ? raw.cat705.shape : null;
        if (cc) o.col = cc;
        if (ext) o.ext = 1;
        if (!gone && !t.ub && !low && ty !== "win" && (t.sill || 0) <= 1 && (LV.length || M.doma)){
          var omx = w.a[0] + w.ux * mid, omy = w.a[1] + w.uy * mid, oof = w.th / 2 + 120, opx = omx - w.uy * oof, opy = omy + w.ux * oof, onx = omx + w.uy * oof, ony = omy - w.ux * oof;
          var lp = roomAt(M, opx, opy) ? lvOf(M, opx, opy) : null, lm = roomAt(M, onx, ony) ? lvOf(M, onx, ony) : null;
          var zb = (lp !== null && lm !== null) ? Math.max(lp, lm) : lp !== null ? lp : lm !== null ? lm : 0;
          if (zb < 0){ v0 = zb; v1 = Math.min(top, zb + t.h); } else if (zb > 0) v0 = Math.min(zb, z1 - 600);
          if (v0 !== z0 || v1 !== z1){ o.v0 = v0; o.v1 = v1; }
          if (lp !== null && lp < v0 - 8) o.rp = lp;
          if (lm !== null && lm < v0 - 8) o.rm = lm;
        }
        (t.ub ? xop : ops).push(o);
        if (ext && !gone) M.outOps.push([w.a[0] + w.ux * mid, w.a[1] + w.uy * mid, w.ux, w.uy, s1 - s0, v0, v1]);
        if (gone || ty === "win") return;
        var kata = cat === "室内ドア" && ty === "hiki";
        if (kata){ o.pk = (fl & 2) ? 1 : -1; if (o.pk > 0) o.c0 = mid; else o.c1 = mid; o.w0 = o.c0; o.w1 = o.c1;   /* 片引き戸：開口の半分だけ壁を抜く。残りの半分は戸袋 */
          if (raw.tob581 !== "both" && raw.frame !== "outset"){ o.pb = 1; o.p0 = o.pk > 0 ? s0 : mid; o.p1 = o.pk > 0 ? mid : s1; } }   /* 標準の形（Fable 698）：戸袋の区間は、戸が走る面の反対側に半分の厚みの壁だけ */
        else if (t.ub && ty === "hiki") o.pk = 1;                                                                   /* 浴室の引き戸：開口は全幅。扉は浴室の側の壁の面を走る */
        else if (ty === "chigai" || ty === "hiki") o.w1 = mid;                                                      /* 引違い：開くのは片側 */
        o.walk = (!ext && z0 <= 250 && v1 - v0 >= 1700 - Math.max(0, v0) && o.w1 - o.w0 >= 500) ? 1 : 0;
        o.out1091 = (ext && (ty === "door" || ty === "hiki") && /玄関|勝手口/.test(cat || "") && !gone && z0 <= 250 && v1 - v0 >= 1700 - Math.max(0, v0) && o.w1 - o.w0 >= 500) ? 1 : 0;   /* CAD-1091：玄関・勝手口は、歩いて外へ出られる（足あとは置かない。当たる壁だけ抜く） */                                /* 歩いて通れる開口（外へは出ない） */
        if (o.walk && !t.ub) DSL1077.push({ id: id, sid: raw.id || id /* CAD-1125：建具そのもののid（S.dsl1124 の鍵） */, shk: !!(raw.cat705 && raw.cat705.shikii === true), shx: (raw.cat705 && raw.cat705.colorHex) || "" /* CAD-1126：ドアのセットに敷居が入っているか・ドアの色 */, a: w.a, ux: w.ux, uy: w.uy, th: w.th, s0: s0, s1: s1, t: (kata && raw.frame === "outset") ? o.n * (w.th / 2 + 26) : o.pb ? o.n * Math.max(w.th / 4, 18) : 0 });   /* CAD-1077：t＝扉が走る線（壁の芯から +t の向きへ。05 の tcn と同じ） */
        if (ty !== "gap"){ M.n.doors++; unit("d:" + id, "door", { id: id, ty: ty, oya: /親子/.test(name) ? 1 : 0, a: w.a, ux: w.ux, uy: w.uy, th: w.th, s0: o.c0, s1: o.c1, z0: v0, z1: v1, n: o.n, hs: (fl & 2) ? 1 : 0, pk: o.pk, pb: o.pb || undefined, out: ((kata && raw.frame === "outset") || (t.ub && ty === "hiki")) ? 1 : 0, ext: ext, ub: t.ub ? 1 : 0, col: cc || undefined, shape: shp || undefined }); }
        M.doors.push({ id: id, ty: ty, x: w.a[0] + w.ux * (o.w0 + o.w1) / 2, y: w.a[1] + w.uy * (o.w0 + o.w1) / 2, ux: w.ux, uy: w.uy, half: w.th / 2, w: o.w1 - o.w0, nIn: nIn, walk: o.walk, ext: ext, entry: (ext && /玄関/.test(cat)) ? 1 : 0, zb: v0 });
      });
      M.n.walls++;
      if ((low ? w.z0 : 0) < 1750 && top > 350){   /* 歩く時に当たる壁（歩いて通れる開口の所は除く） */
        var at = -e0;
        ops.concat(xop).filter(function(o){ return o.walk || o.out1091; }).map(function(o){ return [o.w0 + 30, o.w1 - 30]; }).sort(function(a, b){ return a[0] - b[0]; }).concat([[w.len + e1, w.len + e1]]).forEach(function(c){
          if (c[0] - at > 5) M.col.push([w.a[0] + w.ux * at, w.a[1] + w.uy * at, w.a[0] + w.ux * c[0], w.a[1] + w.uy * c[0], w.th / 2, top]);   /* 6番目＝壁の上端（CAD-1024：キッチンの後ろの腰壁の高さを見る） */
          at = Math.max(at, c[1]);
        });
      }
      if ((low ? w.z0 : 0) < EYE && top > EYE) M.segs.push([w.a[0] - w.ux * e0, w.a[1] - w.uy * e0, w.b[0] + w.ux * e1, w.b[1] + w.uy * e1, w.th / 2]);   /* 目の高さで視界をふさぐ壁 */
      unit("w:" + w.id, "wall", { id: w.id, a: w.a, ux: w.ux, uy: w.uy, th: w.th, len: w.len, e0: e0, e1: e1, z0: low ? w.z0 : 0, top: top, form: w.form, kt: w.form === "koshi" ? (w.kt || "kasa") : "", sp: sideSegs(w, 1), sm: sideSegs(w, -1), ops: ops, xop: xop, sw: SW1151[w.id] || null, ksm: SW1151[w.id] ? ksmSig1151() : "" });   /* CAD-1151：sw＝吹き抜けに伸ばす所。ksm＝胴見切りの設定（変えたら作り直す） */
    });

    function mkEdges(t, d){   /* 見切り（Fable 701。CAD-755 の記録 mk）：その範囲の辺のうち、壁の面にも同じ材の範囲にも接していない所 [x0, y0, x1, y1]。道具（RITTAI.rect）の open と同じ決まり */
      var x0 = Math.min(d.x0, d.x1), x1 = Math.max(d.x0, d.x1), y0 = Math.min(d.y0, d.y1), y1 = Math.max(d.y0, d.y1), TOL = 15, o2 = [], F = [], SM = [];
      arr(rd.walls).forEach(function(w){
        if (!w.id || w.t === "z" || w.form === "open" || w.form === "tare" || w.state === "remove") return;
        arr(facesBy[w.id]).forEach(function(f){ if (t.room && f.room !== t.room) return; var tt = f.side * w.th / 2, ex = w.th / 2 + 2, s0 = f.s0 - ex, s1 = f.s1 + ex; F.push([w.a[0] + w.ux * s0 - w.uy * tt, w.a[1] + w.uy * s0 + w.ux * tt, w.a[0] + w.ux * s1 - w.uy * tt, w.a[1] + w.uy * s1 + w.ux * tt]); });
      });
      arr(rd.things).forEach(function(q){ if (q === t || q.list !== "tatami" || q.state === "remove" || q.kind !== t.kind || ![q.x0, q.y0, q.x1, q.y1].every(fin)) return; SM.push([Math.min(q.x0, q.x1), Math.min(q.y0, q.y1), Math.max(q.x0, q.x1), Math.max(q.y0, q.y1)]); });
      function edge(horiz, fixed, lo, hi){
        var cov = [], at = lo;
        F.forEach(function(f){ if (horiz ? Math.abs(f[1] - f[3]) >= 1 : Math.abs(f[0] - f[2]) >= 1) return; if (Math.abs((horiz ? f[1] : f[0]) - fixed) > TOL) return; cov.push(horiz ? [Math.min(f[0], f[2]), Math.max(f[0], f[2])] : [Math.min(f[1], f[3]), Math.max(f[1], f[3])]); });
        SM.forEach(function(r){ var a0 = horiz ? r[1] : r[0], a1 = horiz ? r[3] : r[2]; if (fixed >= a0 - TOL && fixed <= a1 + TOL) cov.push(horiz ? [r[0], r[2]] : [r[1], r[3]]); });
        cov.sort(function(a, b){ return a[0] - b[0]; });
        cov.forEach(function(c){ if (c[1] <= at) return; var e = Math.min(c[0], hi); if (e - at >= 30) o2.push(horiz ? [at, fixed, e, fixed] : [fixed, at, fixed, e]); at = Math.max(at, c[1]); });
        if (hi - at >= 30) o2.push(horiz ? [at, fixed, hi, fixed] : [fixed, at, fixed, hi]);
      }
      edge(true, y0, x0, x1); edge(true, y1, x0, x1); edge(false, x0, y0, y1); edge(false, x1, y0, y1);
      return o2;
    }
    /* 物：壁の物・照明・設備・床の範囲 */
    arr(rd.things).forEach(function(t){
      var id = t.id || (t.list + "#" + t.i), w, d = null;
      (M.ti || (M.ti = Object.create(null)))[id] = { list: t.list, i: fin(t.i) ? t.i : null, k: t.kind || null };
      if (t.list === "fx"){
        w = t.wall ? wallBy[t.wall] : null;
        if (!w || w.state === "remove" || !t.side || !fin(t.u)) return;
        d = { id: id, list: "fx", k: t.kind, shape: t.shape || "pt", state: t.state, a: w.a, ux: w.ux, uy: w.uy, th: w.th, wlen: w.len, side: t.side, u: t.u, z: t.z || 0, len: t.len, hgt: t.hgt, v: t.v, top: roomCh(t.room) };
        if (t.raw && /^(sq|blk|tog)$/.test(t.raw.dz || "")) d.dz = t.raw.dz;   /* CAD-929：スイッチのデザイン */
        if (t.kind === "kpanel" && t.raw && t.raw.kpj === "caulk") d.kpj = "caulk";   /* CAD-1166：キッチンパネルの継ぎ目（コーキング／ジョイナー） */
        if (t.kind !== "accent" && t.raw && t.raw.cat && /^#[0-9a-f]{6}$/i.test(t.raw.cat.hex || "")) d.mk = "wc:" + (t.raw.cat.tx || "cloth") + ":" + t.raw.cat.hex.toLowerCase();   /* CAD-839：カタログから選んだエコカラット・タイルなどは、その商品の色・柄 */
        if (d.shape === "area" || d.shape === "wall"){ var ct = arr(sashBy[w.id]).filter(function(q){ return q.state !== "remove" && fin(q.u) && q.w > 0 && q.h > 0; }).map(function(q){ return [q.u, q.u + q.w, q.sill || 0, (q.sill || 0) + q.h]; }); if (ct.length) d.cut = ct; }   /* その壁の窓・ドアの範囲（Fable 694） */
      } else if (t.list === "lights"){
        if (!fin(t.x) || !fin(t.y)) return;
        var lr = t.room ? roomBy[t.room] : null, rb = null;
        if (lr && Array.isArray(lr.poly) && lr.poly.length >= 3){ var lx = lr.poly.map(function(q){ return q[0]; }), ly = lr.poly.map(function(q){ return q[1]; }); rb = [Math.min.apply(null, lx), Math.min.apply(null, ly), Math.max.apply(null, lx), Math.max.apply(null, ly)]; }
        d = { id: id, list: "lights", k: t.kind, state: t.state, x: t.x, y: t.y, len: t.len, dir: t.dir, ch: roomCh(t.room), rb: rb };
        var lfz = lvOf(M, t.x, t.y); if (lfz) d.fz = lfz;
      } else if (t.list === "tenken"){
        if (!fin(t.x) || !fin(t.y)) return;
        var hx = t.ext ? t.ext[0] : (t.w || 600) / 2, hy = t.ext ? t.ext[1] : (t.d || t.w || 600) / 2;
        if (!(hx > 0) || !(hy > 0)) return;
        var rw = (t.raw && typeof t.raw === "object") ? t.raw : {}, dr2 = String(t.dir || "n"), ro = { n: 0, e: 1, s: 2, w: 3 }[dr2] || 0, fux = [1, 0, -1, 0][ro], fuy = [0, 1, 0, -1][ro], fw = (fin(t.w) && t.w > 0) ? t.w : hx * 2, fd = (fin(t.d) && t.d > 0) ? t.d : hy * 2, bwn = 0;
        var bg25 = { g: null, t: 0, th: 0 }; if (t.kind === "kitchen"){ var gs25 = []; [-fw / 3, 0, fw / 3].forEach(function(s){ var sg25 = rw.fb ? 1 : -1; for (var g = 0; g <= 400; g += 5){ var tt = sg25 * (fd / 2 + g), px = t.x + fux * s - fuy * tt, py = t.y + fuy * s + fux * tt, hc = null; for (var ci = 0; ci < M.col.length && !hc; ci++){ var c = M.col[ci]; if (segD(px, py, c[0], c[1], c[2], c[3]) - c[4] < 0) hc = c; } if (hc){ gs25.push(Math.max(0, g - 5)); bg25.t = Math.max(bg25.t, hc[5] || 9999); bg25.th = Math.max(bg25.th, hc[4] * 2); break; } } }); if (gs25.length >= 2) bg25.g = Math.min.apply(null, gs25); }   /* CAD-1025（翔伍「治ってない」）：キッチンの奥から後ろの壁・腰壁までの離れ（400まで）と、その壁の上端・厚み。腰壁が少し離れて立っていても見つける */
        var bwt = 0; if (t.kind === "kitchen") [-fw / 3, 0, fw / 3].forEach(function(s){ var tt = (rw.fb ? 1 : -1) * (fd / 2 + 70), px = t.x + fux * s - fuy * tt, py = t.y + fuy * s + fux * tt; if (colD(M, px, py) < 40){ bwn++; M.col.forEach(function(c){ if (segD(px, py, c[0], c[1], c[2], c[3]) - c[4] < 40) bwt = Math.max(bwt, c[5] || 9999); }); } });   /* CAD-1024：後ろの壁の上端（腰壁なら低い） */   /* 奥のすぐ後ろが壁か（壁付けのキッチン） */
        d = { id: id, list: "tenken", k: t.kind, state: t.state, x: t.x, y: t.y, hx: hx, hy: hy, ch: roomCh(t.room), dir: dr2, w: fw, dd: fd, fb: rw.fb ? 1 : 0, hp: (t.kind === "makura" && (rw.hp1118 === "shita" || rw.hp1118 === "kabe")) ? rw.hp1118 : "", lr: rw.lr ? 1 : 0, gs: String(rw.gs || ""), bw: bwn >= 2 ? 1 : 0, bwt: bwt, bg: bg25.g, bwt2: bg25.t, bth: bg25.th, kf: (rw.kf === "island" || rw.kf === "peni") ? rw.kf : "", kc: t.kind === "kitchen" ? kcol1038(rw.cat705) : "", se: (t.kind === "makura" || t.kind === "chudan") && typeof window.shelfEnds1044 === "function" ? window.shelfEnds1044(rw, true) : null };   /* CAD-1044：棚の壁の無い端の納め */   /* CAD-1038：カタログで選んだキッチンの扉の色 */
        if (t.kind === "stair" && STG[id]){ d.st = STG[id]; sm1213(d); M.blocks.push([d.st.bb[0] - 120, d.st.bb[1] - 120, d.st.bb[2] + 120, d.st.bb[3] + 120, "t:" + id]); }   /* 段の形（Fable 695）。階段は通り抜けない */
        if (d.st && d.st.hole){ var hr0 = []; try { hr0 = handRuns(M, d.st); } catch(e){ hr0 = []; } if (hr0.length) d.hr = hr0; }   /* 手すり（Fable 697） */
        var tdz = lvOf(M, t.x, t.y); if (tdz) d.dz = tdz;   /* 土間や小上がりの上の器具は、その床の高さに置く */
        var tz = TKH[t.kind] || [0, 500]; if (t.state !== "remove" && tz[0] >= 0 && tz[0] < EYE && (tz[1] < 0 || tz[1] > 300)) M.blocks.push([t.x - hx - 120, t.y - hy - 120, t.x + hx + 120, t.y + hy + 120]);
      } else if (t.list === "tatami"){
        if (![t.x0, t.y0, t.x1, t.y1].every(fin)) return;
        var rw2 = (t.raw && typeof t.raw === "object") ? t.raw : {};
        d = { id: id, list: "tatami", k: (t.kind === "flAge" || t.kind === "flOki") ? (FLOORS[rw2.fin] ? rw2.fin : (t.kind === "flAge" ? "tatami" : t.kind)) : t.kind /* CAD-895：置き床も上の仕上げで */, x0: t.x0, y0: t.y0, x1: t.x1, y1: t.y1 }; var sn897 = SN897.get(t); if (sn897){ d.x0 = sn897[0]; d.y0 = sn897[1]; d.x1 = sn897[2]; d.y1 = sn897[3]; }   /* CAD-897：壁まで届かせた土間・小上がりは、仕上げも壁まで */ try { var hx827b = window.tkHex827 && tkHex827(rw2.tk388); if (hx827b && d.k !== "tatami") d.hex = hx827b; } catch(e){} try { if (!d.hex && d.k === "flCF" && rw2.pat888 && window.FL888 && FL888.cfHex){ var hc61 = FL888.cfHex(rw2.pat888); if (hc61) d.hex = hc61; } } catch(e){}   /* CAD-1162：CFは選んだ色み */   /* CAD-827：カタログの床の色 */ if (rw2.mk){ var me = []; try { me = mkEdges(t, d); } catch(e){ me = []; } if (me.length) d.mke = me; }   /* 小上がりは、上の仕上げ（畳・フローリングなど）で張る */
        var tz2 = lvOf(M, (t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2); if (tz2) d.z = tz2;
        /* CAD-914（Fable）：土間・小上がりの範囲に重なる「ほかの床の仕上げ」は、重なった所を描かない。残りは、その場所の床の高さで張る。
           今までは床の四角1枚を「真ん中の高さ」で平らに張っていたので、土間を置いた時に壁ぎわへ残った細い床（切り分けの残り）が、土間の上に浮いて見えていた（玄関ドアの足元の木の帯。翔伍 12/05）。
           立体の表示だけ（図面・見積が読む範囲は変えない）。畳（敷き方がある）は今までどおり */
        if (LV.length && LVT897.indexOf(t) < 0 && d.k !== "tatami"){
          var pc914 = [[Math.min(d.x0, d.x1), Math.min(d.y0, d.y1), Math.max(d.x0, d.x1), Math.max(d.y0, d.y1)]], ch914 = 0;
          LV.forEach(function(q){ var nx914 = []; pc914.forEach(function(p){ var ix0 = Math.max(p[0], q[0]), ix1 = Math.min(p[2], q[2]), iy0 = Math.max(p[1], q[1]), iy1 = Math.min(p[3], q[3]);
            if (ix0 >= ix1 - .5 || iy0 >= iy1 - .5){ nx914.push(p); return; } ch914 = 1;
            if (iy0 > p[1] + .5) nx914.push([p[0], p[1], p[2], iy0]); if (iy1 < p[3] - .5) nx914.push([p[0], iy1, p[2], p[3]]);
            if (ix0 > p[0] + .5) nx914.push([p[0], iy0, ix0, iy1]); if (ix1 < p[2] - .5) nx914.push([ix1, iy0, p[2], iy1]); }); pc914 = nx914; });
          if (ch914){ d.pcs = pc914.map(function(p){ return [p[0], p[1], p[2], p[3], lvOf(M, (p[0] + p[2]) / 2, (p[1] + p[3]) / 2) || 0]; }); if (M.n) M.n.lvCut = (M.n.lvCut || 0) + 1; }
        }
        if (t.room ? RFR[t.room] : Math.abs(t.y1 - t.y0) > Math.abs(t.x1 - t.x0) * 1.05) d.fr = 1;   /* 部屋の中の物は部屋の向き。部屋の外の物は、その物の外形で（物差しと同じ 1.05 倍の決まり） */
        if (d.k === "tatami"){ d.ins = sideIns(Math.min(t.x0, t.x1), Math.min(t.y0, t.y1), Math.max(t.x0, t.x1), Math.max(t.y0, t.y1), tz2 || 0, rw2.ed1114 === "kam"); if (d.ins.yz) d.yz = d.ins.yz; if (!rw2.hb1116) NOHABA1116.push({x0: Math.min(t.x0, t.x1), y0: Math.min(t.y0, t.y1), x1: Math.max(t.x0, t.x1), y1: Math.max(t.y0, t.y1)}); }   /* CAD-1116：巾木を回さない畳（標準）は、その壁ぎわの巾木を描かない */   /* CAD-1114：壁の無い所の畳寄せ・畳框（yz） */
      } else if (t.list === "zones"){
        if (!ZK[t.kind] || ![t.x0, t.y0, t.x1, t.y1].every(fin)) return;
        d = { id: id, list: "zones", k: ZK[t.kind], x0: t.x0, y0: t.y0, x1: t.x1, y1: t.y1 };
        var zz2 = lvOf(M, (t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2); if (zz2) d.z = zz2;
      }
      if (d && FHO.length && (t.list === "tatami" || t.list === "zones") && [d.x0, d.y0, d.x1, d.y1].every(fin)){   /* 階段の穴にかかる床の仕上げ（Fable 697） */
        var fh2 = FHO.filter(function(b){ return b[0] < Math.max(d.x0, d.x1) - 1 && b[2] > Math.min(d.x0, d.x1) + 1 && b[1] < Math.max(d.y0, d.y1) - 1 && b[3] > Math.min(d.y0, d.y1) + 1; });
        if (fh2.length) d.fho = fh2;
      }
      if (d){ M.n.things++; unit((t.list === "fx" ? "f:" : "t:") + id, "thing", d); }
    });
    BST.forEach(function(q){   /* 下の階の階段：この階では「下りていく段」（Fable 697） */
      var g = q.g, bb = g.bb, gr = []; try { gr = guardRuns(M, g); } catch(e){ gr = []; }
      (M.ti || (M.ti = Object.create(null)))[q.id] = { list: "below", i: null, k: "stair" };
      M.blocks.push([bb[0] - 120, bb[1] - 120, bb[2] + 120, bb[3] + 120, "t:" + q.id]);
      M.n.things++; unit("t:" + q.id, "thing", sm1213({ id: q.id, sid: q.sid, list: "below", k: "stair", state: "new", x: (bb[0] + bb[2]) / 2, y: (bb[1] + bb[3]) / 2, hx: (bb[2] - bb[0]) / 2, hy: (bb[3] - bb[1]) / 2, ch: rd.ch, st: g, dn: 1, gr: gr }));
    });
    /* CAD-1077（翔伍 12/11「いつも扉のセンターで変わる様に。見切を扉が走る真下に持っていくのが1番キレイな収まり」）：
       歩いて通れるドアの開口（壁の厚みの所）の床は、扉の真下の線で両側の床に分ける。開き戸・引違い・折れ戸＝壁の芯、
       片引き戸（標準）＝戸が走る線（芯から 厚み÷4）、アウトセット＝壁の面の外の戸の下。畳の側は敷居（木）。
       床の高さが違う所（土間・小上がり）は今まで通り（CAD-897）。両側が同じ床の時は何もしない。立体の見た目だけ（記録・見積は変えない） */
    (function(){
      var flAt = function(x, y){
        var i, u, d;
        for (var pass = 0; pass < 2; pass++) for (i = M.units.length - 1; i >= 0; i--){ u = M.units[i]; d = u.d;
          if (u.kind !== "thing" || !d || d.list !== (pass ? "zones" : "tatami") || ![d.x0, d.y0, d.x1, d.y1].every(fin)) continue;
          if (x > Math.min(d.x0, d.x1) && x < Math.max(d.x0, d.x1) && y > Math.min(d.y0, d.y1) && y < Math.max(d.y0, d.y1)) return { k: d.k, hex: d.hex || "", fr: d.fr ? 1 : 0, tg: { k: "floor", id: d.id, list: d.list } }; }
        var r = roomAt(M, x, y); return r ? { k: r.fk, hex: "", fr: r.fr ? 1 : 0, tg: { k: "floor", room: r.id } } : null;
      };
      DSL1077.forEach(function(q){
        if (Math.abs(q.ux) > .01 && Math.abs(q.uy) > .01) return;   /* 斜めの壁は今まで通り */
        var nx = -q.uy, ny = q.ux, h = q.th / 2, sm = (q.s0 + q.s1) / 2, mx = q.a[0] + q.ux * sm, my = q.a[1] + q.uy * sm, g = h + 40;
        var ax = mx - nx * g, ay = my - ny * g, bx = mx + nx * g, by = my + ny * g, A = flAt(ax, ay), B = flAt(bx, by);
        if (!A || !B || lvOf(M, ax, ay) || lvOf(M, bx, by)) return;
        /* CAD-1120：見切りの帯（見積の見切り材と同じ決まり）。床が違う所、同じ床でも床見切り「あり」で板の向きが変わる所。畳の側は今まで通り敷居 */
        var same20 = A.k === B.k && A.hex === B.hex, mk20 = false;
        if (A.k !== "tatami" && B.k !== "tatami"){
          if (!same20) mk20 = true;
          else if (window.dirAt1120 && (rd.fi == null || typeof S === "undefined" || rd.fi === (S.fi || 0))){ var da20 = window.dirAt1120(ax, ay), db20 = window.dirAt1120(bx, by); mk20 = !!(da20 && db20 && da20 !== db20); }
        }
        /* CAD-1125：ドアごとに選んだ物（S.dsl1124）。なし＝帯を出さない／見切り＝選んだ商品の幅・色／敷居＝壁の厚みいっぱい。帯は触ると「ドアの下」を選び直せる */
        var ov24 = null; try { ov24 = (typeof S !== "undefined" && S && S.dsl1124) ? S.dsl1124[q.sid] : null; } catch(e){ ov24 = null; }
        var sk24 = !!(q.shk && A.k !== "tatami" && B.k !== "tatami" && (!ov24 || ov24.m === "shikii")), z24 = ov24 && ov24.z ? ov24.z : null;   /* CAD-1126：敷居はドアのセットに入っている時だけ（自動＝敷居） */
        if (sk24 || (ov24 && ov24.m === "none")) mk20 = false; else if (ov24 && ov24.m === "mikiri") mk20 = true;
        var tg24 = { k: "thing", list: "mk1120", id: "mk1120:" + q.sid };
        if (sk24){ var sw24 = h + 8, sh24 = (/^#[0-9a-f]{6}$/i.test(q.shx) ? q.shx : "") || "#c9a77a", s0x = q.a[0] + q.ux * q.s0 - nx * sw24, s0y = q.a[1] + q.uy * q.s0 - ny * sw24, s1x = q.a[0] + q.ux * q.s1 + nx * sw24, s1y = q.a[1] + q.uy * q.s1 + ny * sw24;
          unit("t:mk1120:" + q.id, "thing", { id: "mk1120:" + q.id, list: "mk1120", k: "plain", hex: sh24, x0: Math.min(s0x, s1x), y0: Math.min(s0y, s1y), x1: Math.max(s0x, s1x), y1: Math.max(s0y, s1y), tg: tg24, zz: 9 }); }
        else if (mk20){ var mw24 = z24 ? Math.max(10, Math.min(60, Math.max(+z24.H || 0, +z24.D || 0) || 30)) / 2 : 15, mh24 = (z24 && colOf1124(z24.col, z24.label)) || "#9c7a4e";
          var mc0x = q.a[0] + q.ux * q.s0 + nx * (q.t - mw24), mc0y = q.a[1] + q.uy * q.s0 + ny * (q.t - mw24), mc1x = q.a[0] + q.ux * q.s1 + nx * (q.t + mw24), mc1y = q.a[1] + q.uy * q.s1 + ny * (q.t + mw24);
          unit("t:mk1120:" + q.id, "thing", { id: "mk1120:" + q.id, list: "mk1120", k: "plain", hex: mh24, x0: Math.min(mc0x, mc1x), y0: Math.min(mc0y, mc1y), x1: Math.max(mc0x, mc1x), y1: Math.max(mc0y, mc1y), tg: tg24, zz: 7 }); }
        /* CAD-1125（翔伍 12/15「扉のしただけ色が明るいのは」）：同じ床でも、ドアの下は両側の床と同じ商品の色で張る（今までは部屋の下地の床＝カタログの色が付いていない床が見えて、明るく見えていた） */
        var e = Math.max(h, Math.abs(q.t)) + 2;
        [[A, -e, q.t], [B, q.t, e]].forEach(function(p, j){
          var src = p[0]; if (p[2] - p[1] < 1) return;
          var tat = src.k === "tatami", k = tat ? "flMuku" : (FLOORS[src.k] ? src.k : "floorFin");
          var c0x = q.a[0] + q.ux * q.s0 + nx * p[1], c0y = q.a[1] + q.uy * q.s0 + ny * p[1], c1x = q.a[0] + q.ux * q.s1 + nx * p[2], c1y = q.a[1] + q.uy * q.s1 + ny * p[2];
          var d = { id: "dsl1077:" + q.id + ":" + j, list: "dsl1077", k: k, x0: Math.min(c0x, c1x), y0: Math.min(c0y, c1y), x1: Math.max(c0x, c1x), y1: Math.max(c0y, c1y), tg: src.tg, zz: 4 };
          if (tat) d.hex = "#dcc08e"; else if (src.hex) d.hex = src.hex;   /* 畳の側は敷居 */
          if (src.fr) d.fr = 1;
          unit("t:dsl1077:" + q.id + ":" + j, "thing", d);
        });
      });
      M.dsl1077 = DSL1077.length;
      /* CAD-1158：歩いて通れるドアの開口（壁の芯の上の線）を部屋に渡す。床の陰の帯を、開口の所で切るため（buildRoom の aoCuts1158） */
      var dop58 = DSL1077.map(function(q){ return [Math.round(q.a[0] + q.ux * q.s0), Math.round(q.a[1] + q.uy * q.s0), Math.round(q.a[0] + q.ux * q.s1), Math.round(q.a[1] + q.uy * q.s1)]; });
      if (dop58.length) M.units.forEach(function(u){ if (u.kind === "room" && u.d){ u.d.dop = dop58; u.sig = u.kind + JSON.stringify(u.d); } });
    })();
    /* 戸の警告（Fable 700）：開けた先に床が無い戸に、赤い印 */
    var DWN = []; try { DWN = doorWarnList(rd); } catch(e){ DWN = []; }
    M.dwarn = DWN;
    DWN.forEach(function(q){ (M.note || (M.note = [])).push(q.msg + "（" + q.id + "）");   /* 形の点検の「問題」ではなく「知らせ」に入れる（部品は正しく作れているため） */ M.units.forEach(function(u){ if (u.kind === "door" && u.d && u.d.id === q.id){ u.d.wv = q.side; u.sig = u.kind + JSON.stringify(u.d); } }); });
    /* 歩いて階段を上る・下りる（Fable 699）：階段ごとの「歩く記録」（stw）と、タップする印（smark。行き先の階がある時だけ） */
    M.fls = arr(rd.floors).map(function(f){ return { i: (f && f.i) | 0, name: String((f && f.name) || "") }; });
    M.stw = []; M.smark = [];
    M.units.forEach(function(u){
      if (u.kind !== "thing" || !u.d || !u.d.st || u.d.k !== "stair") return;
      var w = null; try { w = stairRec(u); } catch(e){ w = null; }
      if (!w) return;
      M.stw.push(w);
      var to = (M.fi || 0) + (w.dn ? -1 : 1), fl = M.fls.filter(function(f){ return f.i === to; })[0]; if (!fl) return;
      var g = w.dn ? w.gout : w.gin, D = [600, 450, 780, 330], k, x, y, r;   /* 印を置く所：門の先 600。置けない時は、近く・遠く・すぐ先 */
      for (k = 0; k < D.length; k++){
        x = Math.round(g.x + g.nx * D[k]); y = Math.round(g.y + g.ny * D[k]); r = roomAt(M, x, y);
        if (r && okPt(M, x, y, 170)){ M.smark.push({ key: w.key, id: w.id, up: w.dn ? 0 : 1, x: x, y: y, room: r.id, lv: lvOf(M, x, y), yaw: Math.atan2(-g.nx, g.ny), label: (fl.name || ((to + 1) + "階")) + "へ" }); break; }
      }
    });
    if (LV.length || M.doma) M.units.forEach(function(u){
      if (u.kind !== "room") return;
      var ob = [];
      function wallAt(x, y){ return solid.some(function(w){ if (w.form === "tare") return false; var dx = x - w.a[0], dy = y - w.a[1], s = dx * w.ux + dy * w.uy; return s > -80 && s < w.len + 80 && Math.abs(dx * w.uy - dy * w.ux) < 60; }); }
      [u.d.poly].concat(u.d.holes).forEach(function(Q0, qi){
        var Q = ring(Q0), n = Q.length, sg = (polyArea(Q) > 0 ? 1 : -1) * (qi === 0 ? 1 : -1);
        for (var i = 0; i < n; i++){
          var a = Q[i], b = Q[(i + 1) % n], Ln = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Ln < 40) continue;
          var ux = (b[0] - a[0]) / Ln, uy = (b[1] - a[1]) / Ln, nx = -uy * sg, ny = ux * sg, st = 25, cur = null;   /* (nx,ny)＝部屋の内向き */
          var flush = function(){ if (!cur) return; var sA = cur[0], sB = cur[1]; ob.push(sg < 0 ? [Math.round(a[0] + ux * sA), Math.round(a[1] + uy * sA), ux, uy, Math.round(sB - sA), cur[2], cur[3]] : [Math.round(a[0] + ux * sB), Math.round(a[1] + uy * sB), -ux, -uy, Math.round(sB - sA), cur[2], cur[3]]); cur = null; };
          for (var s = st / 2; s < Ln; s += st){
            var px = a[0] + ux * s, py = a[1] + uy * s, ox = px - nx * 30, oy = py - ny * 30, q = roomAt(M, ox, oy), hit = null;
            if (q && q.id !== u.d.id && !wallAt(px, py)){ var mine = lvOf(M, px + nx * 30, py + ny * 30), nb = lvOf(M, ox, oy); if (nb < mine - 8) hit = [nb, mine]; }
            if (hit && cur && cur[2] === hit[0] && cur[3] === hit[1]) cur[1] = s + st / 2;
            else { flush(); if (hit) cur = [s - st / 2, s + st / 2, hit[0], hit[1]]; }
          }
          flush();
        }
      });
      if (ob.length) u.d.ob = ob;
      if (u.d.lv){   /* 部屋に立つ壁の線（芯）。その下になる高さの変わり目には、框を付けない */
        var px = u.d.poly.map(function(q){ return q[0]; }), py = u.d.poly.map(function(q){ return q[1]; }), bb = [Math.min.apply(null, px) - 10, Math.min.apply(null, py) - 10, Math.max.apply(null, px) + 10, Math.max.apply(null, py) + 10];
        var wl = solid.filter(function(w){ return w.form !== "tare" && Math.max(w.a[0], w.b[0]) >= bb[0] && Math.min(w.a[0], w.b[0]) <= bb[2] && Math.max(w.a[1], w.b[1]) >= bb[1] && Math.min(w.a[1], w.b[1]) <= bb[3]; }).map(function(w){ return [Math.round(w.a[0]), Math.round(w.a[1]), Math.round(w.b[0]), Math.round(w.b[1])]; });
        if (wl.length) u.d.wl = wl;
      }
      if (u.d.ob || u.d.wl) u.sig = u.kind + JSON.stringify(u.d);
    });
    M.nodes = mkNodes(M);
    M.smark.forEach(function(mk){ M.nodes.forEach(function(nd){ if (Math.hypot(nd.x - mk.x, nd.y - mk.y) < 400) nd.sm = 1; }); });   /* 階段の印と重なる足あとは、出さない（Fable 699） */
    M.ksmL = Math.round(SWL1151);   /* CAD-1151：吹き抜けの壁のまわりの長さ（胴見切りの見積に使う） */
    return M;
  }
  /* 建具の種類。新しい図面（CAD-662）・今のアプリと同じ見分け方 */
  function tyOf(cat, name){
    if (cat === "浴室ドア") return name === "hiraki" ? "door" : name === "hiki" ? "hiki" : "closet";   /* ユニットバスの入口：開き戸／引き戸／折れ戸 */
    if (cat === "クローゼット") return "closet";
    if (/玄関|勝手口/.test(cat)) return /引/.test(name) ? "hiki" : "door";
    if (cat === "室内ドア") return (name === "片引き戸" || /上吊り/.test(name)) ? "hiki" : name === "引違い戸" ? "chigai" : "door";
    return cat === "開口" ? "gap" : "win";
  }
