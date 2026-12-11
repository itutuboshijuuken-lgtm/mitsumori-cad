
/* ===== CAD-909（Fable）：配置図（図面集の A-10）と、用途地域などの区域・面積 =====
   付近見取図で囲んだ敷地の形（S.fukin.lot）を下書きにして、4つのタブで決める：
     敷地＝辺の長さを数字で直す／建物＝指で置く・向き・境界からの離れ／道路＝接する辺と幅と種類／区域と面積＝用途地域・建蔽率・容積率・敷地面積
   保存：S.haichi＝{ok, n（敷地の角の数）, len:[m…]（書き入れた辺の長さ。無い辺は null）, bld:{x, y, e, q}（建物のまん中の位置 m・合わせた辺・90°の回数）,
                    roads:{辺の番号:{w（幅 m）, kind}}, zone:{toshi, yoto, boka, kenpei, yoseki}, area（敷地面積 ㎡。無ければ null）}
   座標は m（x＝東、y＝南。敷地の角の平均が原点）。敷地の角の数が変わったら、辺の長さと道路は入れ直しになる。
   地図から起こした形は目安（1m近くずれる事がある）。紙には「約」と注記を出す。境界・寸法は測量図による。 */
window.HAICHI909 = (function(){
  "use strict";
  var TOSHI = ["市街化区域", "市街化調整区域", "区域区分のない都市計画区域", "準都市計画区域", "都市計画区域・準都市計画区域の外"];
  var YOTO = ["第一種低層住居専用地域", "第二種低層住居専用地域", "第一種中高層住居専用地域", "第二種中高層住居専用地域", "第一種住居地域", "第二種住居地域", "準住居地域", "田園住居地域", "近隣商業地域", "商業地域", "準工業地域", "工業地域", "工業専用地域", "指定なし"];
  var BOKA = ["防火地域", "準防火地域", "法22条区域", "指定なし"], KENPEI = [30, 40, 50, 60, 70, 80], YOSEKI = [50, 60, 80, 100, 150, 200, 300, 400, 500];
  var RKIND = ["法42条1項1号（国道・県道・市道など）", "法42条1項2号（開発などで造った道）", "法42条1項3号（昔からある道）", "法42条1項5号（位置指定道路）", "法42条2項（幅4m未満の道）", "まだ分からない"];
  var esc = function(v){ return String(v == null ? "" : v).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); };
  var mm = function(m){ return String(Math.round(m * 1000)).replace(/(\d)(?=(\d{3})+$)/g, "$1,"); }, m2 = function(v){ return (Math.round(v * 100) / 100).toFixed(2); };
  function fk(){ try { return (window.FUKIN906 && FUKIN906.cur()) || null; } catch(e){ return null; } }
  /* 敷地の角（緯度経度）→ m（東がx、南がy。角の平均が原点） */
  function lotM(f){ if (!f || !f.lot) return null; var la = 0, lo = 0, n = f.lot.length; f.lot.forEach(function(p){ la += p[0]; lo += p[1]; }); la /= n; lo /= n; var kx = 111320 * Math.cos(la * Math.PI / 180), ky = 110940; return f.lot.map(function(p){ return [(p[1] - lo) * kx, -(p[0] - la) * ky]; }); }
  function area(P){ var a = 0; for (var i = 0; i < P.length; i++){ var p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
  function dist(a, b){ return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  /* 書き入れた辺の長さに合わせて形を整える（辺の向きは地図のまま）。書き入れた辺は長さをそのまま守り、合わない分は「約」の辺に振り分ける（測量の「コンパス法」の考え方）。
     全部の辺を書き入れた時は、全部の辺に少しずつ振り分ける */
  function adjust(P, len){ var n = P.length, Q = [[P[0][0], P[0][1]]], L = [], W = [], tot = 0, i; for (i = 0; i < n; i++){ var a = P[i], b = P[(i + 1) % n], d = dist(a, b) || 1, ask = !!(len && len[i] > 0), l = ask ? +len[i] : d; L.push(l); W.push(ask ? 0 : l); tot += ask ? 0 : l; Q.push([Q[i][0] + (b[0] - a[0]) / d * l, Q[i][1] + (b[1] - a[1]) / d * l]); }
    if (!(tot > 0)){ W = L.slice(); tot = 0; W.forEach(function(v){ tot += v; }); }
    var ex = Q[n][0] - Q[0][0], ey = Q[n][1] - Q[0][1], cum = 0, R = []; for (i = 0; i < n; i++){ R.push([Q[i][0] - ex * cum / tot, Q[i][1] - ey * cum / tot]); cum += W[i]; }
    var cx = 0, cy = 0; R.forEach(function(p){ cx += p[0]; cy += p[1]; }); cx /= n; cy /= n; return R.map(function(p){ return [p[0] - cx, p[1] - cy]; }); }
  function inPoly(P, x, y){ var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++){ var a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  /* 建物（1階の外形）：m、まん中が原点。hw・hh＝半分の大きさ */
  function bld0(){ var p = []; try { p = pts(); } catch(e){ p = []; } if (!p || p.length < 3) return null; var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; p.forEach(function(q){ x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, two = false; try { two = !!roof().two; } catch(e){ two = false; }
    return {P: p.map(function(q){ return [(q[0] - cx) / 1000, (q[1] - cy) / 1000]; }), hw: (x1 - x0) / 2000, hh: (y1 - y0) / 2000, f1: Math.floor(Math.abs(area(p)) / 1e6 * 100) / 100, two: two}; }
  function edgeAng(P, e){ var a = P[e % P.length], b = P[(e + 1) % P.length], d = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; while (d > 45) d -= 90; while (d <= -45) d += 90; return d; }
  function longest(P){ var bi = 0, bl = -1; P.forEach(function(p, i){ var l = dist(p, P[(i + 1) % P.length]); if (l > bl){ bl = l; bi = i; } }); return bi; }
  /* 今の中身をまとめて出す（図面・画面・試験が同じ物を使う） */
  function model(H){
    var f = fk(), P0 = lotM(f); if (!P0) return null; H = H || (function(){ try { return S.haichi || null; } catch(e){ return null; } })() || {};
    var n = P0.length, same = H.n === n, len = []; for (var i = 0; i < n; i++) len.push(same && H.len && H.len[i] > 0 ? +H.len[i] : null);
    var P = adjust(P0, len), sgn = area(P) >= 0 ? 1 : -1, B = bld0(), M = {f: f, n: n, P: P, len: len, sides: [], roads: [], B: null, zone: H.zone || {}, areaIn: H.area > 0 ? +H.area : null};
    for (i = 0; i < n; i++){ var a = P[i], b = P[(i + 1) % n], l = dist(a, b), nx = (b[1] - a[1]) / l * sgn, ny = -(b[0] - a[0]) / l * sgn;   /* 外向き */
      var dir = Math.abs(nx) > Math.abs(ny) ? (nx > 0 ? "東" : "西") : (ny > 0 ? "南" : "北"), r = (same && H.roads && H.roads[i]) || null;
      M.sides.push({i: i, a: a, b: b, l: len[i] || l, ask: !!len[i], nx: nx, ny: ny, dir: dir, road: r ? {w: +r.w || 4, kind: r.kind || RKIND[5]} : null}); if (r) M.roads.push(M.sides[i]); }
    M.areaMap = Math.abs(area(P)); M.area = M.areaIn || M.areaMap; var z = M.zone, wmax = 0; M.roads.forEach(function(sd){ wmax = Math.max(wmax, sd.road.w); }); M.wmax = wmax;
    if (B){ var hb = (same && H.bld) || {}, e = isFinite(hb.e) ? ((+hb.e % n) + n) % n : longest(P), q = isFinite(hb.q) ? +hb.q : 0, rot = edgeAng(P, e) + q * 90, t = rot * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), bx = isFinite(hb.x) ? +hb.x : 0, by = isFinite(hb.y) ? +hb.y : 0;
      var odd = ((q % 2) + 2) % 2 === 1, hw = B.hw, hh = B.hh, poly = B.P.map(function(p){ return [bx + p[0] * c - p[1] * s, by + p[0] * s + p[1] * c]; });
      var faces = [[c, s, hw], [-c, -s, hw], [-s, c, hh], [s, -c, hh]].map(function(v){ var o = [bx + v[0] * v[2], by + v[1] * v[2]], best = null;
        for (var k = 0; k < n; k++){ var p1 = P[k], p2 = P[(k + 1) % n], dx = p2[0] - p1[0], dy = p2[1] - p1[1], den = v[0] * dy - v[1] * dx; if (Math.abs(den) < 1e-9) continue; var tt = ((p1[0] - o[0]) * dy - (p1[1] - o[1]) * dx) / den, uu = ((p1[0] - o[0]) * v[1] - (p1[1] - o[1]) * v[0]) / den; if (uu >= -1e-6 && uu <= 1 + 1e-6 && tt > -1e-6 && (best === null || tt < best)) best = tt; }
        return {o: o, n: [v[0], v[1]], d: best, hit: best === null ? null : [o[0] + v[0] * best, o[1] + v[1] * best], dir: Math.abs(v[0]) > Math.abs(v[1]) ? (v[0] > 0 ? "東" : "西") : (v[1] > 0 ? "南" : "北")}; });
      M.B = {poly: poly, x: bx, y: by, e: e, q: q, rot: rot, faces: faces, out: poly.some(function(p){ return !inPoly(P, p[0], p[1]); }), f1: B.f1, two: B.two, nobe: B.two ? B.f1 * 2 : B.f1, odd: odd};
      /* 建蔽率・容積率。容積率の限度は、前の道路（いちばん広い道路）が12m未満の時、幅×4/10（住居系）か 6/10 と、指定の小さい方 */
      var juu = /住居/.test(z.yoto || ""), rl = (wmax > 0 && wmax < 12) ? Math.round(wmax * (juu ? 0.4 : 0.6) * 1000) / 10 : null;
      M.kp = Math.ceil(M.B.f1 / M.area * 10000) / 100; M.yp = Math.ceil(M.B.nobe / M.area * 10000) / 100; M.kpMax = +z.kenpei || null; M.ypShitei = +z.yoseki || null; M.ypRoad = rl; M.ypMax = M.ypShitei ? (rl !== null ? Math.min(M.ypShitei, rl) : M.ypShitei) : null; M.juu = juu;
      M.kpOk = M.kpMax ? M.kp <= M.kpMax : null; M.ypOk = M.ypMax ? M.yp <= M.ypMax : null; }
    return M;
  }
  function on(){ try { return !!(S.haichi && S.haichi.ok && model()); } catch(e){ return false; } }
  function notes(){ var M = model(); return ["敷地の形は、付近見取図の地図で合わせた形を、書き入れた辺の長さに合わせて整えた物。「約」の寸法は地図からの目安。境界は測量図による。",
    "建物の位置は、境界線から外壁の芯までの寸法。単位はmm。図の上が北。", "建蔽率・容積率は、敷地面積と1階の外形から出した面積による（軒の出・バルコニー・車庫などは別に確かめる）。" + ((M && !M.areaIn) ? "敷地面積は地図からの目安。" : ""),
    "土地の高低・道路との高低差・排水の経路は、この図に入っていない（書き足す）。", "確認申請に出す前に、建築士・審査機関の確認を受ける事。"]; }

  /* ---- 図面集の紙（1単位＝紙の上の1mm。左＝配置図、右＝概要の表） ---- */
  function draw(){
    var svg = document.getElementById("pvSvg"), M = model(); if (!svg || !M) return; var g = "", DW = 246, DH = 204, X0 = 6, Y0 = 12;
    var xs = M.P.map(function(p){ return p[0]; }), ys = M.P.map(function(p){ return p[1]; }), mg = 3 + (M.wmax || 0), bw = Math.max.apply(null, xs) - Math.min.apply(null, xs) + mg * 2, bh = Math.max.apply(null, ys) - Math.min.apply(null, ys) + mg * 2;
    var N = 1000; [100, 150, 200, 250, 300, 400, 500, 600, 800].some(function(v){ if (bw * 1000 / v <= DW && bh * 1000 / v <= DH){ N = v; return true; } return false; });
    var k = 1000 / N, ox = X0 + DW / 2 - (Math.max.apply(null, xs) + Math.min.apply(null, xs)) / 2 * k, oy = Y0 + DH / 2 - (Math.max.apply(null, ys) + Math.min.apply(null, ys)) / 2 * k, X = function(p){ return [ox + p[0] * k, oy + p[1] * k]; };
    var r2 = function(v){ return Math.round(v * 100) / 100; }, pl = function(Q){ return Q.map(function(p){ var q = X(p); return r2(q[0]) + "," + r2(q[1]); }).join(" "); };
    var BX = [], hit = function(b){ return BX.some(function(o){ return b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]; }); };
    /* 字を置く：傾けた字は、まわりを四角で取って重なりを見る。重なる時は次の候補へ */
    var put = function(cands, t, fs, ang, bold, cls){ var w = 0; for (var i = 0; i < t.length; i++) w += t.charCodeAt(i) < 256 ? 0.56 : 1; w *= fs * 0.3; var h = fs * 0.3 * 1.25, a = (ang || 0) * Math.PI / 180, ww = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)), hh = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a)), pick = null, bb = null;
      for (var j = 0; j < cands.length && !pick; j++){ var c = cands[j], b = [c[0] - ww / 2, c[1] - hh / 2, c[0] + ww / 2, c[1] + hh / 2]; if (!hit(b)){ pick = c; bb = b; } } if (!pick){ pick = cands[0]; bb = [pick[0] - ww / 2, pick[1] - hh / 2, pick[0] + ww / 2, pick[1] + hh / 2]; } BX.push(bb);
      return '<text class="' + (cls || "hzTx909") + '" x="' + r2(pick[0]) + '" y="' + r2(pick[1]) + '" text-anchor="middle" dominant-baseline="central"' + (ang ? ' transform="rotate(' + r2(ang) + " " + r2(pick[0]) + " " + r2(pick[1]) + ')"' : "") + ' style="font-size:' + fs + "px;fill:#111" + (bold ? ";font-weight:700" : "") + '">' + esc(t) + "</text>"; };
    var tang = function(a, b){ var d = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; if (d > 90) d -= 180; if (d <= -90) d += 180; return d; };
    /* 道路（敷地の外側に帯） */
    M.roads.forEach(function(sd){ var w = sd.road.w, a = sd.a, b = sd.b, ex = (b[0] - a[0]) / dist(a, b), ey = (b[1] - a[1]) / dist(a, b), xt = 2.5, A1 = [a[0] - ex * xt, a[1] - ey * xt], B1 = [b[0] + ex * xt, b[1] + ey * xt], A2 = [A1[0] + sd.nx * w, A1[1] + sd.ny * w], B2 = [B1[0] + sd.nx * w, B1[1] + sd.ny * w];
      g += '<g class="hzRoad909"><polygon points="' + pl([A1, B1, B2, A2]) + '" fill="#111" fill-opacity="0.06"/><polyline points="' + pl([A2, B2]) + '" fill="none" style="stroke:#111;stroke-width:0.3px"/><polyline points="' + pl([A1, a]) + '" fill="none" style="stroke:#111;stroke-width:0.3px"/><polyline points="' + pl([b, B1]) + '" fill="none" style="stroke:#111;stroke-width:0.3px"/></g>';
      var mid = X([(a[0] + b[0]) / 2 + sd.nx * w / 2, (a[1] + b[1]) / 2 + sd.ny * w / 2]); g += put([mid], "道路　幅員" + mm(w), 10, tang(a, b), true, "hzRoadTx909"); });
    /* 敷地境界線（一点鎖線）と角の印 */
    g += '<polygon class="hzLot909" points="' + pl(M.P) + '" fill="none" style="stroke:#111;stroke-width:0.55px;stroke-dasharray:6 1.2 0.8 1.2"/>';
    M.P.forEach(function(p){ var q = X(p); g += '<circle cx="' + r2(q[0]) + '" cy="' + r2(q[1]) + '" r="0.9" fill="#fff" style="stroke:#111;stroke-width:0.3px"/>'; BX.push([q[0] - 1.2, q[1] - 1.2, q[0] + 1.2, q[1] + 1.2]); });
    /* 建物と、境界からの離れ */
    if (M.B){ g += '<polygon class="hzBld909" points="' + pl(M.B.poly) + '" fill="#111" fill-opacity="0.13" style="stroke:#111;stroke-width:0.6px"/>'; var c0 = X([M.B.x, M.B.y]);
      g += put([c0], "申請建物", 11, 0, true) + put([[c0[0], c0[1] + 4.6]], "木造" + (M.B.two ? "2階建て" : "平屋建て"), 9, 0);
      M.B.faces.forEach(function(fc){ if (fc.d === null || fc.d < 0.05) return; var p = X(fc.o), q = X(fc.hit); g += '<line class="hzDim909" x1="' + r2(p[0]) + '" y1="' + r2(p[1]) + '" x2="' + r2(q[0]) + '" y2="' + r2(q[1]) + '" style="stroke:#111;stroke-width:0.2px"/><circle cx="' + r2(p[0]) + '" cy="' + r2(p[1]) + '" r="0.45" fill="#111"/><circle cx="' + r2(q[0]) + '" cy="' + r2(q[1]) + '" r="0.45" fill="#111"/>';
        var ang = tang(fc.o, fc.hit), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, px = -(q[1] - p[1]), py = q[0] - p[0], pn = Math.hypot(px, py) || 1; px = px / pn * 2.2; py = py / pn * 2.2; g += put([[mx + px, my + py], [mx - px, my - py], [mx + px * 2.2, my + py * 2.2], [mx - px * 2.2, my - py * 2.2]], mm(fc.d), 8.5, ang, false, "hzDimTx909"); }); }
    /* 辺の長さ（敷地の内側・辺に沿わせる）と、外側の「隣地」 */
    M.sides.forEach(function(sd){ var a = sd.a, b = sd.b, ang = tang(a, b), t = (sd.ask ? "" : "約") + mm(sd.l), cs = [0.5, 0.3, 0.7, 0.18, 0.82].map(function(u){ return X([a[0] + (b[0] - a[0]) * u - sd.nx * 2.6 / k, a[1] + (b[1] - a[1]) * u - sd.ny * 2.6 / k]); }); g += put(cs, t, 9, ang, false, "hzLenTx909");
      if (!sd.road){ var o = X([(a[0] + b[0]) / 2 + sd.nx * 3.4 / k, (a[1] + b[1]) / 2 + sd.ny * 3.4 / k]); g += put([o], "隣地", 8.5, ang, false, "hzRinTx909"); } });
    /* 方位 */
    g += '<g class="hzNorth909"><rect x="' + X0 + '" y="' + Y0 + '" width="15" height="22" fill="#fff" style="stroke:#111;stroke-width:0.25px"/><text x="' + (X0 + 7.5) + '" y="' + (Y0 + 4.6) + '" text-anchor="middle" dominant-baseline="central" style="font-size:11px;font-weight:700;fill:#111">N</text><path d="M' + (X0 + 7.5) + " " + (Y0 + 8) + "L" + (X0 + 10.4) + " " + (Y0 + 19.5) + "L" + (X0 + 7.5) + " " + (Y0 + 17) + "L" + (X0 + 4.6) + " " + (Y0 + 19.5) + 'Z" fill="#111"/></g>';
    g += '<text x="' + (X0 + DW / 2) + '" y="5.5" text-anchor="middle" dominant-baseline="central" style="font-size:12px;font-weight:700;fill:#111">配置図　1/' + N + "</text>";
    /* 概要の表（右） */
    var z = M.zone, rows = [["建設地", M.f.ad || "（未入力）"], ["都市計画区域", z.toshi || "（未入力）"], ["用途地域", z.yoto || "（未入力）"], ["防火地域など", z.boka || "（未入力）"],
      ["敷地面積", m2(M.area) + " ㎡" + (M.areaIn ? "" : "（地図からの目安）")]];
    if (M.B){ rows.push(["建築面積", m2(M.B.f1) + " ㎡"], ["延べ面積", m2(M.B.nobe) + " ㎡" + (M.B.two ? "（1階＋2階）" : "")]);
      rows.push(["建蔽率", M.kp.toFixed(2) + " %" + (M.kpMax ? (M.kpOk ? " ≦ " : " ＞ ") + M.kpMax + " %　" + (M.kpOk ? "適" : "こえている") : "（指定が未入力）")]);
      rows.push(["容積率", M.yp.toFixed(2) + " %" + (M.ypMax ? (M.ypOk ? " ≦ " : " ＞ ") + M.ypMax + " %　" + (M.ypOk ? "適" : "こえている") : "（指定が未入力）")]);
      if (M.ypShitei) rows.push(["　限度の根拠", "指定 " + M.ypShitei + " %" + (M.ypRoad !== null ? "・道路 " + M.wmax + "m×" + (M.juu ? "4/10" : "6/10") + "＝" + M.ypRoad + " %" : "")]); }
    M.roads.forEach(function(sd){ rows.push([sd.dir + "側の道路", "幅員 " + sd.road.w + "m・接する長さ " + m2(sd.l) + "m"], ["　種類", sd.road.kind]); });
    if (!M.roads.length) rows.push(["道路", "（未入力）"]);
    var TX = 258, TY = 12, C1 = 32, TW = 124, RH = 6.4; g += '<g class="hzTbl909"><text x="' + TX + '" y="5.5" dominant-baseline="central" style="font-size:12px;font-weight:700;fill:#111">敷地と建物の概要</text><rect x="' + TX + '" y="' + TY + '" width="' + TW + '" height="' + r2(RH * rows.length) + '" fill="none" style="stroke:#111;stroke-width:0.35px"/><line x1="' + (TX + C1) + '" y1="' + TY + '" x2="' + (TX + C1) + '" y2="' + r2(TY + RH * rows.length) + '" style="stroke:#111;stroke-width:0.2px"/>';
    rows.forEach(function(r, i){ var y = TY + RH * i; if (i) g += '<line x1="' + TX + '" y1="' + r2(y) + '" x2="' + (TX + TW) + '" y2="' + r2(y) + '" style="stroke:#111;stroke-width:0.2px"/>'; var v = String(r[1]), fs = 8.5, wv = 0; for (var j = 0; j < v.length; j++) wv += v.charCodeAt(j) < 256 ? 0.56 : 1; if (wv * fs * 0.3 > TW - C1 - 3) fs = Math.max(6, Math.floor((TW - C1 - 3) / (wv * 0.3) * 10) / 10);
      g += '<text x="' + (TX + 1.5) + '" y="' + r2(y + RH / 2) + '" dominant-baseline="central" style="font-size:8.5px;fill:#111">' + esc(r[0]) + '</text><text class="hzVal909" x="' + (TX + C1 + 1.5) + '" y="' + r2(y + RH / 2) + '" dominant-baseline="central" style="font-size:' + fs + "px;fill:#111" + (/こえている/.test(v) ? ";font-weight:700" : "") + '">' + esc(v) + "</text>"; }); g += "</g>";
    g += '<g class="hzLeg909"><line x1="' + TX + '" y1="' + r2(TY + RH * rows.length + 8) + '" x2="' + (TX + 16) + '" y2="' + r2(TY + RH * rows.length + 8) + '" style="stroke:#111;stroke-width:0.55px;stroke-dasharray:6 1.2 0.8 1.2"/><text x="' + (TX + 19) + '" y="' + r2(TY + RH * rows.length + 8) + '" dominant-baseline="central" style="font-size:8.5px;fill:#111">敷地境界線（○は境界の角）</text></g>';
    svg.setAttribute("viewBox", "0 0 386 228"); svg.innerHTML = g; var info = {title: "配置図", fit: true}; sheetInfo409 = info; sheetFinish409(svg); info.scale = "1/" + N;
  }

  /* ---- 決める画面（4つのタブ） ---- */
  var cssDone = false;
  function css(){ if (cssDone) return; cssDone = true; var st = document.createElement("style"); st.id = "hzCss909"; st.textContent = [
    "#hz909{position:fixed;inset:0;z-index:2147483647;background:#fff;display:flex;flex-direction:column;color:#111;font-family:'Hiragino Sans','Noto Sans JP','Yu Gothic',sans-serif}",
    "#hz909 .hzHead{display:flex;align-items:center;gap:8px;padding:10px;background:#1f2a37;color:#fff}#hz909 .hzHead b{flex:1;font-size:16px}",
    "#hz909 button{font-size:15px;padding:9px 12px;border-radius:8px;border:1px solid #c5ccd6;background:#fff;color:#111}",
    "#hz909 .hzTabs{display:flex;gap:6px;padding:8px 10px 0}#hz909 .hzTabs button{flex:1;padding:9px 2px;font-size:14px}#hz909 .hzTabs button.on{border:2px solid #1a7f37;background:#eaf6ec;font-weight:700}",
    "#hz909 .hzMsg{padding:6px 12px;font-size:13px;line-height:18px;min-height:36px;color:#333}#hz909 .hzMsg.warn{color:#b35a00;font-weight:700}",
    "#hz909 .hzView{position:relative;flex:1;min-height:0;background:#f4f6f8;touch-action:none;user-select:none;-webkit-user-select:none}#hz909 .hzView svg{position:absolute;inset:0;width:100%;height:100%}",
    "#hz909 .hzForm{flex:1;min-height:0;overflow:auto;padding:4px 12px 12px}#hz909 .hzForm label{display:block;font-size:13px;color:#333;margin-top:10px}#hz909 select,#hz909 input{font-size:16px;padding:9px 10px;border:1px solid #c5ccd6;border-radius:8px;background:#fff;color:#111;width:100%;box-sizing:border-box}",
    "#hz909 .hzCalc{margin-top:12px;padding:10px;border:1px solid #d5dae1;border-radius:8px;font-size:14px;line-height:1.7}#hz909 .hzCalc .ng{color:#b35a00;font-weight:700}#hz909 .hzCalc .ok{color:#1a7f37;font-weight:700}",
    "#hz909 .hzPan{padding:8px 10px;border-top:1px solid #d5dae1;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px;min-height:46px}#hz909 .hzPan input{width:110px}#hz909 .hzPan select{width:auto;max-width:100%}#hz909 .hzPan button.on{border:2px solid #1a7f37;background:#eaf6ec;font-weight:700}#hz909 .hzPan .del{color:#c62828;border-color:#c62828}",
    "#hz909 .hzBot{padding:8px 10px calc(10px + env(safe-area-inset-bottom));border-top:1px solid #d5dae1}#hz909 .hzOk{width:100%;background:#1a7f37;color:#fff;border-color:#1a7f37;font-weight:700;font-size:17px;padding:12px}",
    "#dz411 .fkAdd906 .hzOpen909{margin-left:0}", "@media print{#hz909{display:none!important}}"].join("\n"); document.head.appendChild(st); }
  function open(){
    css(); var old = document.getElementById("hz909"); if (old) old.remove(); var f = fk(); if (!f || !f.lot) return;
    var H = {}; try { H = JSON.parse(JSON.stringify(S.haichi || {})); } catch(e){ H = {}; } if (H.n !== f.lot.length){ H = {zone: H.zone || {}, area: H.area || null}; } H.n = f.lot.length; H.len = H.len || []; H.roads = H.roads || {}; H.zone = H.zone || {}; H.bld = H.bld || {};
    var tab = "lot", sel = -1, selF = -1, el = document.createElement("div"); el.id = "hz909";
    el.innerHTML = '<div class="hzHead"><b>配置図</b><button type="button" class="hzClose">閉じる</button></div><div class="hzTabs"><button type="button" data-t="lot">敷地</button><button type="button" data-t="bld">建物</button><button type="button" data-t="road">道路</button><button type="button" data-t="zone">区域と面積</button></div>'
      + '<div class="hzMsg"></div><div class="hzView"><svg xmlns="http://www.w3.org/2000/svg"></svg></div><div class="hzForm" style="display:none"></div><div class="hzPan"></div><div class="hzBot"><button type="button" class="hzOk">これで決める</button></div>';
    document.body.appendChild(el);
    var q = function(s){ return el.querySelector(s); }, view = q(".hzView"), svg = q(".hzView svg"), form = q(".hzForm"), pan = q(".hzPan"), msgEl = q(".hzMsg"), M = null, T = null;
    var HINT = {lot: "辺の数字を押すと、長さを書き直せます（「約」は地図からの目安）", bld: "建物を指で動かします。離れの数字を押すと、数字で合わせられます", road: "道路に接している辺を押して、幅と種類を決めます", zone: "役所の都市計画図などで調べて、えらびます"};
    var msg = function(t, warn){ msgEl.textContent = t || HINT[tab]; msgEl.className = "hzMsg" + (warn ? " warn" : ""); };
    var num = function(v){ v = parseFloat(String(v).replace(/[０-９．]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) - 65248); }).replace(/,/g, "")); return isFinite(v) ? v : NaN; };
    var render = function(){ M = model(H); if (!M) return; var w = view.clientWidth || 300, h = view.clientHeight || 300, xs = M.P.map(function(p){ return p[0]; }), ys = M.P.map(function(p){ return p[1]; }), mg = 4 + (M.wmax || 0), x0 = Math.min.apply(null, xs) - mg, x1 = Math.max.apply(null, xs) + mg, y0 = Math.min.apply(null, ys) - mg, y1 = Math.max.apply(null, ys) + mg, vs = Math.min(w / (x1 - x0), h / (y1 - y0));
      T = {vs: vs, X: function(p){ return [w / 2 + (p[0] - (x0 + x1) / 2) * vs, h / 2 + (p[1] - (y0 + y1) / 2) * vs]; }}; var X = T.X, pl = function(Q){ return Q.map(function(p){ var c = X(p); return c[0].toFixed(1) + "," + c[1].toFixed(1); }).join(" "); }, g = "";
      var lab = function(c, t, cls, i, on2){ var wd = 0; for (var j = 0; j < t.length; j++) wd += t.charCodeAt(j) < 256 ? 7.6 : 13.5; return '<g class="' + cls + '" data-i="' + i + '"><rect x="' + (c[0] - wd / 2 - 6).toFixed(1) + '" y="' + (c[1] - 13).toFixed(1) + '" width="' + (wd + 12).toFixed(1) + '" height="26" rx="6" fill="' + (on2 ? "#eaf6ec" : "#fff") + '" stroke="' + (on2 ? "#1a7f37" : "#9aa4b2") + '" stroke-width="' + (on2 ? 2 : 1) + '"/><text x="' + c[0].toFixed(1) + '" y="' + (c[1] + 0.5).toFixed(1) + '" text-anchor="middle" dominant-baseline="central" style="font-size:13px;fill:#111">' + esc(t) + "</text></g>"; };
      M.roads.forEach(function(sd){ var w2 = sd.road.w; g += '<polygon points="' + pl([sd.a, sd.b, [sd.b[0] + sd.nx * w2, sd.b[1] + sd.ny * w2], [sd.a[0] + sd.nx * w2, sd.a[1] + sd.ny * w2]]) + '" fill="#9aa4b2" fill-opacity=".45"/>'; });
      g += '<polygon points="' + pl(M.P) + '" fill="#fff" stroke="#1a7f37" stroke-width="3" stroke-linejoin="round"/>';
      if (tab === "road" || tab === "lot") M.sides.forEach(function(sd){ if (tab === "road" || sd.i === sel) g += '<polyline points="' + pl([sd.a, sd.b]) + '" fill="none" stroke="' + (sd.i === sel ? "#1565c0" : (sd.road ? "#5f6b7a" : "#1a7f37")) + '" stroke-width="' + (sd.i === sel ? 7 : 3) + '" stroke-linecap="round"/>'; });
      if (M.B){ g += '<polygon class="hzB" points="' + pl(M.B.poly) + '" fill="#1565c0" fill-opacity="' + (tab === "bld" ? ".28" : ".12") + '" stroke="#1565c0" stroke-width="' + (tab === "bld" ? 2.5 : 1.2) + '"/>';
        if (tab === "bld") M.B.faces.forEach(function(fc, i){ if (fc.d === null) return; var a = X(fc.o), b = X(fc.hit); g += '<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '" stroke="#1565c0" stroke-width="1.5" stroke-dasharray="4 3"/>' + lab([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], fc.d.toFixed(2) + "m", "hzFace", i, i === selF); }); }
      if (tab === "lot" || tab === "road") M.sides.forEach(function(sd){ var c = X([(sd.a[0] + sd.b[0]) / 2, (sd.a[1] + sd.b[1]) / 2]); g += lab(c, tab === "road" ? (sd.road ? "道路 " + sd.road.w + "m" : "隣地") : (sd.ask ? "" : "約") + sd.l.toFixed(2) + "m", "hzSide", sd.i, sd.i === sel); });
      g += '<g><text x="16" y="22" style="font-size:13px;font-weight:700;fill:#111">N</text><path d="M20 28L24 46L20 42L16 46Z" fill="#111"/></g>'; svg.innerHTML = g; panel(); };
    var panel = function(){ var h = "";
      if (tab === "lot"){ if (sel >= 0){ var sd = M.sides[sel]; h = '<span>この辺の長さ（m）</span><input type="text" inputmode="decimal" class="hzIn" value="' + sd.l.toFixed(2) + '"><button type="button" class="hzSet on">決める</button>' + (sd.ask ? '<button type="button" class="hzRst">地図の値に戻す</button>' : ""); } else h = "<span>敷地の形は、付近見取図の「敷地を囲む」で直します</span>"; }
      else if (tab === "bld"){ if (!M.B) h = "<span>平面図の外形がまだありません</span>"; else if (selF >= 0 && M.B.faces[selF].d !== null) h = "<span>" + M.B.faces[selF].dir + '側の離れ（m）</span><input type="text" inputmode="decimal" class="hzIn" value="' + M.B.faces[selF].d.toFixed(2) + '"><button type="button" class="hzSet on">決める</button>'; else h = '<button type="button" class="hzRot">90°回す</button><button type="button" class="hzAl">ちがう辺に合わせる</button><button type="button" class="hzCen">まん中に戻す</button>'; }
      else if (tab === "road"){ if (sel >= 0){ var s2 = M.sides[sel], r = s2.road; h = "<span>幅（m）</span>" + [4, 5, 6, 8].map(function(v){ return '<button type="button" class="hzW' + (r && r.w === v ? " on" : "") + '" data-w="' + v + '">' + v + "</button>"; }).join("") + '<input type="text" inputmode="decimal" class="hzIn" placeholder="ほかの幅" value="' + (r && [4, 5, 6, 8].indexOf(r.w) < 0 ? r.w : "") + '"><button type="button" class="hzSet">幅を決める</button>'
          + (r ? '<select class="hzKind">' + RKIND.map(function(k){ return "<option" + (k === r.kind ? " selected" : "") + ">" + esc(k) + "</option>"; }).join("") + '</select><button type="button" class="hzNo del">道路ではない</button>' : ""); } else h = "<span>辺を押してください</span>"; }
      pan.innerHTML = h; pan.style.display = tab === "zone" ? "none" : "";
      var b = pan.querySelector(".hzSet"), inp = pan.querySelector(".hzIn");
      if (b) b.addEventListener("click", function(){ var v = num(inp.value); if (tab === "lot"){ if (!(v >= 0.5 && v <= 500)){ msg("0.5〜500 の数字を入れてください", true); return; } H.len[sel] = Math.round(v * 1000) / 1000; msg(""); }
        else if (tab === "bld"){ var fc = M.B.faces[selF]; if (!(v >= 0 && v <= 200)){ msg("0〜200 の数字を入れてください", true); return; } H.bld.x = M.B.x + fc.n[0] * (fc.d - v); H.bld.y = M.B.y + fc.n[1] * (fc.d - v); H.bld.e = M.B.e; H.bld.q = M.B.q; selF = -1; msg(""); }
        else if (tab === "road"){ if (!(v >= 1 && v <= 60)){ msg("1〜60 の数字を入れてください", true); return; } H.roads[sel] = {w: Math.round(v * 100) / 100, kind: (H.roads[sel] && H.roads[sel].kind) || RKIND[5]}; msg(""); } render(); warn(); });
      if (inp) inp.addEventListener("keydown", function(e){ if (e.key === "Enter" && b){ e.preventDefault(); b.click(); } });
      var x = pan.querySelector(".hzRst"); if (x) x.addEventListener("click", function(){ H.len[sel] = null; render(); });
      x = pan.querySelector(".hzRot"); if (x) x.addEventListener("click", function(){ H.bld.e = M.B.e; H.bld.q = (M.B.q + 1) % 4; H.bld.x = M.B.x; H.bld.y = M.B.y; render(); warn(); });
      x = pan.querySelector(".hzAl"); if (x) x.addEventListener("click", function(){ H.bld.e = (M.B.e + 1) % M.n; H.bld.q = M.B.q; H.bld.x = M.B.x; H.bld.y = M.B.y; render(); warn(); });
      x = pan.querySelector(".hzCen"); if (x) x.addEventListener("click", function(){ H.bld.x = 0; H.bld.y = 0; H.bld.e = M.B.e; H.bld.q = M.B.q; render(); warn(); });
      Array.prototype.forEach.call(pan.querySelectorAll(".hzW"), function(wb){ wb.addEventListener("click", function(){ H.roads[sel] = {w: +wb.dataset.w, kind: (H.roads[sel] && H.roads[sel].kind) || RKIND[5]}; render(); }); });
      var kd = pan.querySelector(".hzKind"); if (kd) kd.addEventListener("change", function(){ if (H.roads[sel]) H.roads[sel].kind = kd.value; });
      x = pan.querySelector(".hzNo"); if (x) x.addEventListener("click", function(){ delete H.roads[sel]; render(); }); };
    var warn = function(){ if (tab === "bld" && M && M.B && M.B.out) msg("建物が敷地からはみ出しています。動かすか、向きを変えてください", true); else if (tab === "bld") msg(""); };
    var zone = function(){ var z = H.zone, opt = function(a, v, unit){ return '<option value="">（まだ）</option>' + a.map(function(o){ return '<option value="' + esc(o) + '"' + (String(v) === String(o) ? " selected" : "") + ">" + esc(o) + (unit || "") + "</option>"; }).join(""); };
      form.innerHTML = '<label>都市計画区域<select data-k="toshi">' + opt(TOSHI, z.toshi) + '</select></label><label>用途地域<select data-k="yoto">' + opt(YOTO, z.yoto) + '</select></label><label>防火地域など<select data-k="boka">' + opt(BOKA, z.boka) + '</select></label>'
        + '<label>建蔽率（指定）<select data-k="kenpei">' + opt(KENPEI, z.kenpei, " %") + '</select></label><label>容積率（指定）<select data-k="yoseki">' + opt(YOSEKI, z.yoseki, " %") + '</select></label>'
        + '<label>敷地面積（㎡。測量図・登記の数字）<input type="text" inputmode="decimal" class="hzArea" placeholder="入れない時は地図からの目安" value="' + (H.area > 0 ? H.area : "") + '"></label><div class="hzCalc"></div>';
      var calc = function(){ M = model(H); var c = form.querySelector(".hzCalc"), t = "敷地面積 " + m2(M.area) + " ㎡" + (M.areaIn ? "" : "（地図からの目安）"); if (M.B){ t += "<br>建築面積 " + m2(M.B.f1) + " ㎡・延べ面積 " + m2(M.B.nobe) + " ㎡";
          t += "<br>建蔽率 " + M.kp.toFixed(2) + " %" + (M.kpMax ? '　<span class="' + (M.kpOk ? "ok" : "ng") + '">' + (M.kpOk ? "指定の " + M.kpMax + " % 以内" : "指定の " + M.kpMax + " % をこえています") + "</span>" : "");
          t += "<br>容積率 " + M.yp.toFixed(2) + " %" + (M.ypMax ? '　<span class="' + (M.ypOk ? "ok" : "ng") + '">' + (M.ypOk ? "限度の " + M.ypMax + " % 以内" : "限度の " + M.ypMax + " % をこえています") + "</span>" + (M.ypRoad !== null && M.ypRoad < M.ypShitei ? "<br>（道路の幅 " + M.wmax + "m×" + (M.juu ? "4/10" : "6/10") + "＝" + M.ypRoad + " % が限度）" : "") : ""); } c.innerHTML = t; };
      Array.prototype.forEach.call(form.querySelectorAll("select"), function(s){ s.addEventListener("change", function(){ var k = s.dataset.k; if (s.value === "") delete H.zone[k]; else H.zone[k] = (k === "kenpei" || k === "yoseki") ? +s.value : s.value; calc(); }); });
      var ar = form.querySelector(".hzArea"); ar.addEventListener("input", function(){ var v = num(ar.value); H.area = (v >= 10 && v <= 100000) ? Math.round(v * 100) / 100 : null; calc(); }); calc(); };
    var setTab = function(t){ tab = t; sel = -1; selF = -1; Array.prototype.forEach.call(el.querySelectorAll(".hzTabs button"), function(b){ b.classList.toggle("on", b.dataset.t === t); }); view.style.display = t === "zone" ? "none" : ""; form.style.display = t === "zone" ? "" : "none"; msg(""); if (t === "zone") { pan.style.display = "none"; zone(); } else { render(); warn(); } };
    Array.prototype.forEach.call(el.querySelectorAll(".hzTabs button"), function(b){ b.addEventListener("click", function(){ setTab(b.dataset.t); }); });
    /* 指：数字の札＝えらぶ／辺のそば＝辺をえらぶ／建物の上から引く＝建物を動かす */
    var drag = null;
    view.addEventListener("pointerdown", function(e){ if (!M || !T) return; var rc = view.getBoundingClientRect(), mx = e.clientX - rc.left, my = e.clientY - rc.top, g = e.target.closest ? e.target.closest(".hzSide,.hzFace") : null;
      if (g){ var i = +g.getAttribute("data-i"); if (g.classList.contains("hzFace")){ selF = selF === i ? -1 : i; } else { sel = sel === i ? -1 : i; if (tab === "road" && sel >= 0 && !H.roads[sel]) H.roads[sel] = {w: 4, kind: RKIND[5]}; } render(); e.preventDefault(); return; }
      if (tab === "bld" && M.B){ var px = (mx - view.clientWidth / 2), py = (my - view.clientHeight / 2), c0 = T.X([M.B.x, M.B.y]); var inB = inPoly(M.B.poly.map(T.X), mx, my); if (inB){ try { view.setPointerCapture(e.pointerId); } catch(x){} drag = {x: mx, y: my, bx: M.B.x, by: M.B.y}; selF = -1; e.preventDefault(); return; } }
      if (tab === "lot" || tab === "road"){ var bi = -1, bd = 26; M.sides.forEach(function(sd){ var a = T.X(sd.a), b = T.X(sd.b), dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((mx - a[0]) * dx + (my - a[1]) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(mx - a[0] - dx * u, my - a[1] - dy * u); if (d < bd){ bd = d; bi = sd.i; } });
        if (bi >= 0){ sel = sel === bi ? -1 : bi; if (tab === "road" && sel >= 0 && !H.roads[sel]) H.roads[sel] = {w: 4, kind: RKIND[5]}; render(); } e.preventDefault(); } });
    view.addEventListener("pointermove", function(e){ if (!drag) return; var rc = view.getBoundingClientRect(), mx = e.clientX - rc.left, my = e.clientY - rc.top; H.bld.x = Math.round((drag.bx + (mx - drag.x) / T.vs) * 100) / 100; H.bld.y = Math.round((drag.by + (my - drag.y) / T.vs) * 100) / 100; H.bld.e = M.B.e; H.bld.q = M.B.q; render(); warn(); });
    var up = function(){ drag = null; }; view.addEventListener("pointerup", up); view.addEventListener("pointercancel", up);
    var close = function(){ window.removeEventListener("resize", render); el.remove(); };
    q(".hzClose").addEventListener("click", close);
    q(".hzOk").addEventListener("click", function(){ var Mx = model(H), out = {ok: 1, n: H.n, len: [], bld: Mx.B ? {x: Math.round(Mx.B.x * 100) / 100, y: Math.round(Mx.B.y * 100) / 100, e: Mx.B.e, q: Mx.B.q} : {}, roads: {}, zone: H.zone, area: H.area > 0 ? H.area : null}; for (var i = 0; i < H.n; i++) out.len.push(H.len[i] > 0 ? H.len[i] : null); Object.keys(H.roads).forEach(function(k){ if (+k < H.n && H.roads[k]) out.roads[k] = H.roads[k]; });
      try { S.haichi = out; save(); } catch(e){} close(); try { var box = document.getElementById("dz411"); if (box && box.style.display !== "none" && typeof dzOpen411 === "function") dzOpen411(); } catch(e){} });
    window.addEventListener("resize", render); try { if (window.ResizeObserver){ var ro = new ResizeObserver(function(){ if (document.body.contains(el)){ if (tab !== "zone") render(); } else ro.disconnect(); }); ro.observe(view); } } catch(e){}
    setTab("lot");
  }
  /* 図面集の一番上の列に「配置図を作る／直す」 */
  function bar(box){ try { var row = box && box.querySelector(".fkAdd906"); if (!row) return; var oldB = row.querySelector(".hzOpen909"), oldS = row.querySelector(".hzHint909"); if (oldB) oldB.remove(); if (oldS) oldS.remove(); var f = fk(); if (!f) return;
      if (f.lot){ css(); var b = document.createElement("button"); b.type = "button"; b.className = "hzOpen909"; b.textContent = on() ? "配置図を直す" : "＋ 配置図を作る"; b.addEventListener("click", function(){ open(); }); row.insertBefore(b, row.querySelector("span")); }
      else { var s = document.createElement("span"); s.className = "hzHint909"; s.textContent = "　配置図は、場所を変える画面で「敷地を囲む」と作れます"; row.appendChild(s); } } catch(e){} }
  try { if (window.FUKIN906 && !FUKIN906.__hz909){ var bar0 = FUKIN906.bar; FUKIN906.bar = function(box){ bar0(box); bar(box); }; FUKIN906.__hz909 = 1; } } catch(e){}
  return {on: on, draw: draw, notes: notes, open: open, model: model, _adjust: adjust, _area: area};
})();
