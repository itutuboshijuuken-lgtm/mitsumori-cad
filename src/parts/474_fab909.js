
/* ===== CAD-909（Fable）：配置図（図面集の A-10）と、用途地域などの区域・面積 =====
   付近見取図で囲んだ敷地の形（S.fukin.lot）を下書きにして、4つのタブで決める：
     敷地＝辺の長さを数字で直す／建物＝指で置く・向き・境界からの離れ／道路＝接する辺と幅と種類／区域と面積＝用途地域・建蔽率・容積率・敷地面積
   保存：S.haichi＝{ok, n（敷地の角の数）, len:[m…]（書き入れた辺の長さ。無い辺は null）, bld:{x, y, e, q}（建物のまん中の位置 m・合わせた辺・90°の回数）,
                    roads:{辺の番号:{w（幅 m）, kind}}, zone:{toshi, yoto, boka, kenpei, yoseki}, area（敷地面積 ㎡。無ければ null）}
   座標は m（x＝東、y＝南。敷地の角の平均が原点）。敷地の角の数が変わったら、辺の長さと道路は入れ直しになる。
   地図から起こした形は目安（1m近くずれる事がある）。紙には「約」と注記を出す。境界・寸法は測量図による。
   CAD-1076（Fable・翔伍 12/11「見つけたところは全部直してほしい」）：確認申請の配置図に要る「土地の高低・建物の各部分の高さ・排水の経路」を足した。
     5つ目のタブ［高さ・排水］：S.haichi.gl＝{road（設計GLが道路の中心より何mm高いか。無ければ null）, diff（敷地の中の高低差 mm。0＝ほぼ平ら）, yoheki}
                               S.haichi.drain＝{osui（汚水・雑排水の行き先）, usui（雨水の行き先）, road（排水を出す道路の辺。無ければ いちばん広い道路）}
     CAD-1080（翔伍 12/12「3番をすすめて」）：擁壁の位置と、敷地の角の高さを図に描く。S.haichi.gl.yw＝{辺の番号: 擁壁の高さ m}、gl.cor＝[角ごとの高さ mm（設計GLから）。無ければ null]、
       gl.diff＝0（ほぼ平ら）／1以上（高低差がある＝角の高さを図に書く）。［高さ・排水］のタブは 図＋えらぶ所。図の辺の札を押すと擁壁、角の札を押すと角の高さ（道路・敷地のタブと同じ「押す→下で決める」）
     建物の高さは立面図と同じ式（048 の elevGeo1076）。軒の高さ（施行令2条1項7号）は、片流れは原則 高い側（日本建築主事会議「高さ・階数の算定方法・同解説」Ⅲ 軒の高さ）。
     排水の経路（目安。route）：汚水・雑排水＝1階の水まわりの外のます→建物のまわり→最終ます（浄化槽）→道路（破線・□）。雨水＝軒先のある側の建物の角のます→道路（点線・⊠。浸透は ますだけ）。
       境界に近い面は輪を離れの中に寄せる・旗竿やL字の敷地は角を1回曲がる・それでも敷地の外を通る時は画面に知らせる（route.cross）。位置はどれも目安（設備の図で確かめる）
     紙の字の置き方（draw）：図面集は字のうしろに白い四角を敷くので、字の四角はその大きさで見る（tsz）。当たりは傾いた四角どうしで見る（sat）。線（排水・離れの寸法線）も相手に入れる。
       辺の長さは境界から白い四角が掛からない離れ（前は 2.6mm で、白い四角が境界線を消していた）。離れの寸法は、中に入らない時は境界の外（寸法線の先）。道路の辺の長さは、置けない時は書かない（表に「接する長さ」） */
window.HAICHI909 = (function(){
  "use strict";
  var TOSHI = ["市街化区域", "市街化調整区域", "区域区分のない都市計画区域", "準都市計画区域", "都市計画区域・準都市計画区域の外"];
  var YOTO = ["第一種低層住居専用地域", "第二種低層住居専用地域", "第一種中高層住居専用地域", "第二種中高層住居専用地域", "第一種住居地域", "第二種住居地域", "準住居地域", "田園住居地域", "近隣商業地域", "商業地域", "準工業地域", "工業地域", "工業専用地域", "指定なし"];
  var BOKA = ["防火地域", "準防火地域", "法22条区域", "指定なし"], KENPEI = [30, 40, 50, 60, 70, 80], YOSEKI = [50, 60, 80, 100, 150, 200, 300, 400, 500];
  var GLS = [0, 100, 200, 300, 400, 500, 600, 800, 1000, -100, -200, -300, -500], CORS = [0, 100, 200, 300, 500, -100, -200, -300, -500], YWS = [0.5, 1, 1.5, 2, 3];
  var OSUI = ["公共下水道", "合併処理浄化槽から道路の側溝へ", "合併処理浄化槽から水路へ", "まだ分からない"], USUI = ["道路の側溝", "公共下水道（雨水管）", "敷地の中で浸透（浸透ます）", "水路", "まだ分からない"];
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
    return {cx: cx, cy: cy, P: p.map(function(q){ return [(q[0] - cx) / 1000, (q[1] - cy) / 1000]; }), hw: (x1 - x0) / 2000, hh: (y1 - y0) / 2000, f1: Math.floor(Math.abs(area(p)) / 1e6 * 100) / 100, two: two}; }
  function edgeAng(P, e){ var a = P[e % P.length], b = P[(e + 1) % P.length], d = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; while (d > 45) d -= 90; while (d <= -45) d += 90; return d; }
  function longest(P){ var bi = 0, bl = -1; P.forEach(function(p, i){ var l = dist(p, P[(i + 1) % P.length]); if (l > bl){ bl = l; bi = i; } }); return bi; }
  /* 建物の高さ（設計GLから。m）：立面図（A-04）と同じ式 */
  function heights(){ try { if (typeof elevGeo1076 !== "function") return null; var G = elevGeo1076(), top = G.zTopAll > 0 ? G.zTopAll : G.zMax, ev = G.zEaveHi > 0 ? G.zEaveHi : G.zW; if (!(top > 0) || !(G.zW > 0)) return null;
      var kata = S.roof === "kata" && Math.round(ev) > Math.round(G.zW); return {top: Math.round(top) / 1000, eave: Math.round(ev) / 1000, low: Math.round(G.zW) / 1000, kata: kata, high: S.roof === "kata" ? (G.R.high || null) : null}; } catch(e){ return null; } }
  var sgnMM = function(v){ return v === 0 ? "±0" : (v > 0 ? "+" : "−") + Math.abs(v); };
  /* 排水の経路（目安）。座標は配置図と同じ m。
     汚水・雑排水：1階の水まわり（キッチン・洗面・トイレ・浴室）にいちばん近い外壁の外（外壁の芯から 0.6m）にます → 建物のまわりを近い方へ回る → 道路の手前の最終ます（浄化槽）→ 道路
     雨水：軒先のある側の建物の角（外壁の芯から 1.1m）に雨水ます → 建物のまわり → 道路（浸透の時は、ますだけ）
     境界に近い面は、輪を離れの中に寄せる。汚水と雨水の出口は、建物のまん中の線（離れの寸法線）の左右に分ける */
  function route(M, B0){
    if (!M.B || !B0 || !M.roads.length) return null; var rd = (M.drain.road !== null && M.sides[M.drain.road] && M.sides[M.drain.road].road) ? M.sides[M.drain.road] : M.roads.slice().sort(function(a, b){ return b.road.w - a.road.w; })[0]; if (!rd) return null;
    var known = function(v){ return !!v && !/まだ分からない/.test(v); }, doS = known(M.drain.osui), doR = known(M.drain.usui); if (!doS && !doR) return null;
    var t = M.B.rot * Math.PI / 180, c = Math.cos(t), sn = Math.sin(t), F = M.B.faces || [], cl = function(i){ return (F[i] && F[i].d !== null && F[i].d > 0.05) ? F[i].d : 99; };   /* 面の離れ：右・左・下・上 */
    var toSite = function(q){ return [M.B.x + q[0] * c - q[1] * sn, M.B.y + q[0] * sn + q[1] * c]; }, toLoc = function(q){ var dx = q[0] - M.B.x, dy = q[1] - M.B.y; return [dx * c + dy * sn, -dx * sn + dy * c]; };
    /* 建物の四角を外へ off（m）広げた輪。u＝左上の角から右回りの道のり */
    var ring = function(off, f){ var xr = B0.hw + Math.min(off, cl(0) * f), xl = -B0.hw - Math.min(off, cl(1) * f), yb = B0.hh + Math.min(off, cl(2) * f), yt = -B0.hh - Math.min(off, cl(3) * f), w = xr - xl, h = yb - yt, per = 2 * (w + h), md = function(v){ return ((v % per) + per) % per; };
      var at = function(u){ u = md(u); if (u <= w) return [xl + u, yt]; u -= w; if (u <= h) return [xr, yt + u]; u -= h; if (u <= w) return [xr - u, yb]; u -= w; return [xl, yb - u]; };
      var on = function(q){ var x = Math.max(xl, Math.min(xr, q[0])), y = Math.max(yt, Math.min(yb, q[1])), side;
        if (q[0] > xl && q[0] < xr && q[1] > yt && q[1] < yb){ var dT = y - yt, dR = xr - x, dB = yb - y, dL = x - xl, m = Math.min(dT, dR, dB, dL); side = m === dT ? "T" : m === dR ? "R" : m === dB ? "B" : "L"; }
        else side = x >= xr - 1e-9 ? "R" : x <= xl + 1e-9 ? "L" : y >= yb - 1e-9 ? "B" : "T";
        return side === "T" ? {p: [x, yt], u: x - xl} : side === "R" ? {p: [xr, y], u: w + (y - yt)} : side === "B" ? {p: [x, yb], u: w + h + (xr - x)} : {p: [xl, y], u: 2 * w + h + (yb - y)}; };
      var CU = [0, w, w + h, 2 * w + h];
      /* u0 から u1 へ、近い方へ回る道（角で折れる）。dir＝回る向き・len＝道のり */
      var arc = function(u0, u1){ var d = md(u1 - u0), dir = d <= per / 2 ? 1 : -1, len = dir > 0 ? d : per - d, P = [at(u0)];
        CU.map(function(cu){ return {cu: cu, dd: dir > 0 ? md(cu - u0) : md(u0 - cu)}; }).filter(function(o){ return o.dd > 1e-6 && o.dd < len - 1e-6; }).sort(function(a, b){ return a.dd - b.dd; }).forEach(function(o){ P.push(at(o.cu)); });
        P.push(at(u1)); return {P: P, dir: dir, len: len}; };
      /* ますの集まりから出口（u1）までの線：同じ向きに回る線は重なるので、向きごとにいちばん長い1本だけ */
      var lines = function(us, u1){ var best = {}; us.forEach(function(u0){ var a = arc(u0, u1); if (a.len < 1e-6) return; if (!best[a.dir] || a.len > best[a.dir].len) best[a.dir] = a; }); return Object.keys(best).map(function(k){ return best[k].P.map(toSite); }); };
      return {at: at, on: on, lines: lines, cor: {TL: 0, TR: w, BR: w + h, BL: 2 * w + h}}; };
    var a = rd.a, b = rd.b, Ld = dist(a, b) || 1, ex = (b[0] - a[0]) / Ld, ey = (b[1] - a[1]) / Ld, t0 = (M.B.x - a[0]) * ex + (M.B.y - a[1]) * ey, kk = 1000 / (M.N || 300), inD = Math.min(1.2, rd.road.w / 2, Math.max(2.6 / kk, rd.road.w / 2 - 3.7 / kk));   /* 矢印は、道路の字（帯のまん中）に届かない長さ */
    var dRoad = 99; M.B.poly.forEach(function(p){ dRoad = Math.min(dRoad, -((p[0] - a[0]) * rd.nx + (p[1] - a[1]) * rd.ny)); }); dRoad = Math.max(0, dRoad);   /* 建物から、出す道路の境界まで */
    var eg = Math.min(0.8, Ld / 2), clampT = function(v){ return Math.max(eg, Math.min(Ld - eg, v)); }, pt = function(tt, d){ return [a[0] + ex * tt - rd.nx * d, a[1] + ey * tt - rd.ny * d]; };
    var wet = []; try { var s1 = (window.KOZO && KOZO.pure && KOZO.pure(1)) || S; (s1.tenken || []).forEach(function(o){ if (o && /^(bath|kitchen|senmen|senpan|wc)$/.test(o.k) && isFinite(o.x) && isFinite(o.y)) wet.push([(o.x - B0.cx) / 1000, (o.y - B0.cy) / 1000]); }); } catch(e){ wet = []; }
    var wsum = 0; wet.forEach(function(w){ var q = toSite(w); wsum += ((q[0] - a[0]) * ex + (q[1] - a[1]) * ey) - t0; }); var sg = wsum < 0 ? -1 : 1;   /* 汚水は水まわりの多い側・雨水は反対側 */
    var offE = Math.max(1.5, 5.5 * (M.N || 300) / 1000), inR = function(v){ return v >= eg && v <= Ld - eg; };   /* 寸法線（建物のまん中）から、紙の上で 5.5mm 以上離す */
    var tS = [t0 + sg * offE, t0 - sg * offE].filter(inR)[0]; if (tS === undefined) tS = clampT(t0 + sg * offE); var sS = tS >= t0 ? 1 : -1;
    var tR = [t0 - sS * offE, tS + sS * offE].filter(inR)[0]; if (tR === undefined){ tR = clampT(t0 - sS * offE); if (Math.abs(tS - tR) < 0.4) tR = clampT(tS + sS * offE); }
    var out = {side: rd, ex: ex, ey: ey, nWet: wet.length, sew: null, rain: null, cross: false};
    /* 輪から出口までの道：まっすぐが敷地の外を通る時（旗竿・L字の敷地）は、敷地の角の内側を1回曲がる。それでも無理なら、まっすぐのまま（cross＝外を通る） */
    var segIn = function(p, q){ var L = dist(p, q), n = Math.max(1, Math.ceil(L / 0.25)); for (var i = 1; i < n; i++){ if (!inPoly(M.P, p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n)) return false; } return true; };
    var path = function(p, q, off){ if (segIn(p, q)) return [p, q]; var best = null, n = M.P.length;   /* off＝角からの離れ（汚水と雨水で変えて、線を重ねない） */
      M.P.forEach(function(v, i){ var a0 = M.P[(i + n - 1) % n], b0 = M.P[(i + 1) % n], l1 = dist(a0, v) || 1, l2 = dist(b0, v) || 1, bx = (a0[0] - v[0]) / l1 + (b0[0] - v[0]) / l2, by = (a0[1] - v[1]) / l1 + (b0[1] - v[1]) / l2, bl = Math.hypot(bx, by); if (bl < 1e-6) return;
        [off, -off].forEach(function(sg1){ var w = [v[0] + bx / bl * sg1, v[1] + by / bl * sg1]; if (!inPoly(M.P, w[0], w[1]) || !segIn(p, w) || !segIn(w, q)) return; var L = dist(p, w) + dist(w, q); if (!best || L < best.L) best = {L: L, w: w}; }); });
      if (best) return [p, best.w, q]; out.cross = true; return [p, q]; };
    if (doS){ var R1 = ring(0.6, 0.4), fin = pt(tS, Math.min(1.0, Math.max(0.2, dRoad * 0.5))), rf = R1.on(toLoc(fin)), mas = [];
      wet.forEach(function(w){ var r = R1.on(w); if (Math.hypot(r.p[0] - rf.p[0], r.p[1] - rf.p[1]) < 0.9 || mas.some(function(m){ return Math.hypot(m.p[0] - r.p[0], m.p[1] - r.p[1]) < 0.9; })) return; mas.push(r); });
      out.sew = {mas: mas.map(function(m){ return toSite(m.p); }).concat(dist(toSite(rf.p), fin) * kk < 2.6 ? [] : [toSite(rf.p)]), fin: fin,   /* 輪の出口のますが最終ますと重なる時（道路に近い建物）は、最終ますだけ */ out: pt(tS, -inD), lines: R1.lines(mas.map(function(m){ return m.u; }), rf.u).concat([path(toSite(rf.p), fin, 0.5).concat([pt(tS, -inD)])]), tank: /浄化槽/.test(M.drain.osui) }; }
    if (doR){ var R2 = ring(1.1, 0.75), soak = /浸透/.test(M.drain.usui), hi = M.hts && M.hts.high, ck = hi === "U" ? ["BR", "BL"] : hi === "D" ? ["TL", "TR"] : hi === "L" ? ["TR", "BR"] : hi === "R" ? ["TL", "BL"] : ["TL", "TR", "BR", "BL"];
      var us = ck.map(function(kk){ return R2.cor[kk]; }), rm = us.map(function(u){ return toSite(R2.at(u)); });
      if (soak) out.rain = {mas: rm, fin: null, out: null, lines: [], soak: true};
      else { var finR = pt(tR, Math.min(0.6, Math.max(0.1, dRoad * 0.15))), rr = R2.on(toLoc(finR)); out.rain = {mas: rm, fin: finR, out: pt(tR, -inD), lines: R2.lines(us, rr.u).concat([path(toSite(rr.p), finR, 1.0).concat([pt(tR, -inD)])]), soak: false}; } }
    /* 輪やますが敷地の外に出ていないか（建物が境界に近い・敷地が斜めの時） */
    [out.sew, out.rain].forEach(function(o){ if (!o) return; o.lines.forEach(function(Ln, li){ var last = (o.fin && li === o.lines.length - 1) ? Ln.length - 2 : Ln.length - 1; for (var i = 0; i < last; i++){ if (!segIn(Ln[i], Ln[i + 1])) out.cross = true; } });   /* 出口の線の最後（最終ます→道路）は、外へ出て当たり前 */ o.mas.forEach(function(q){ if (!inPoly(M.P, q[0], q[1])) out.cross = true; }); });
    return out;
  }
  /* 紙の縮尺（1/N）：敷地と道路が、紙の図の所（DW×DH mm）に入るいちばん大きい縮尺 */
  var DW909 = 246, DH909 = 204;
  function scaleOf(M){ var xs = M.P.map(function(p){ return p[0]; }), ys = M.P.map(function(p){ return p[1]; }), mg = 3 + (M.wmax || 0), bw = Math.max.apply(null, xs) - Math.min.apply(null, xs) + mg * 2, bh = Math.max.apply(null, ys) - Math.min.apply(null, ys) + mg * 2;
    var N = 1000; [100, 150, 200, 250, 300, 400, 500, 600, 800].some(function(v){ if (bw * 1000 / v <= DW909 && bh * 1000 / v <= DH909){ N = v; return true; } return false; }); return N; }
  /* 今の中身をまとめて出す（図面・画面・試験が同じ物を使う） */
  function model(H){
    var f = fk(), P0 = lotM(f); if (!P0) return null; H = H || (function(){ try { return S.haichi || null; } catch(e){ return null; } })() || {};
    var n = P0.length, same = H.n === n, len = []; for (var i = 0; i < n; i++) len.push(same && H.len && H.len[i] > 0 ? +H.len[i] : null);
    var P = adjust(P0, len), sgn = area(P) >= 0 ? 1 : -1, B = bld0(), M = {f: f, n: n, P: P, len: len, sides: [], roads: [], B: null, zone: H.zone || {}, areaIn: H.area > 0 ? +H.area : null};
    var g1 = H.gl || {}, d1 = H.drain || {}, numOK = function(v){ return v !== null && v !== undefined && v !== "" && isFinite(+v); };
    M.gl = {road: numOK(g1.road) ? Math.round(+g1.road) : null, diff: numOK(g1.diff) ? Math.max(0, Math.round(+g1.diff)) : null, yoheki: g1.yoheki || ""};
    M.drain = {osui: d1.osui || "", usui: d1.usui || "", road: (same && numOK(d1.road)) ? +d1.road : null}; M.hts = heights(); M.route = null;
    /* CAD-1080：角の高さ（設計GLから mm）と、擁壁のある辺（高さ m）。敷地の角の数が変わった時は使わない */
    M.gl.cor = []; for (var ci = 0; ci < n; ci++){ var cv = (same && Array.isArray(g1.cor)) ? g1.cor[ci] : null; M.gl.cor.push(numOK(cv) ? Math.round(+cv) : null); }
    M.gl.yw = {}; if (same && g1.yw) Object.keys(g1.yw).forEach(function(k){ var hv = +g1.yw[k]; if (+k >= 0 && +k < n && hv > 0 && hv <= 20) M.gl.yw[+k] = Math.round(hv * 100) / 100; });
    var cvs = M.gl.diff > 0 ? M.gl.cor.filter(function(v){ return v !== null; }) : []; M.gl.corR = cvs.length ? [Math.min.apply(null, cvs), Math.max.apply(null, cvs)] : null;
    for (i = 0; i < n; i++){ var a = P[i], b = P[(i + 1) % n], l = dist(a, b), nx = (b[1] - a[1]) / l * sgn, ny = -(b[0] - a[0]) / l * sgn;   /* 外向き */
      var dir = Math.abs(nx) > Math.abs(ny) ? (nx > 0 ? "東" : "西") : (ny > 0 ? "南" : "北"), r = (same && H.roads && H.roads[i]) || null;
      M.sides.push({i: i, a: a, b: b, l: len[i] || l, ask: !!len[i], nx: nx, ny: ny, dir: dir, road: r ? {w: +r.w || 4, kind: r.kind || RKIND[5]} : null}); if (r) M.roads.push(M.sides[i]); }
    M.areaMap = Math.abs(area(P)); M.area = M.areaIn || M.areaMap; var z = M.zone, wmax = 0; M.roads.forEach(function(sd){ wmax = Math.max(wmax, sd.road.w); }); M.wmax = wmax; M.N = scaleOf(M);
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
    if (M.drain.road !== null && !(M.sides[M.drain.road] && M.sides[M.drain.road].road)) M.drain.road = null;
    try { if (M.drain.osui || M.drain.usui) M.route = route(M, B); } catch(e){ M.route = null; }
    M.glSet = M.gl.road !== null; M.drainSet = !!(M.drain.osui && M.drain.usui);
    return M;
  }
  function on(){ try { return !!(S.haichi && S.haichi.ok && model()); } catch(e){ return false; } }
  function notes(){ var M = model(); return ["敷地の形は、付近見取図の地図で合わせた形を、書き入れた辺の長さに合わせて整えた物。「約」の寸法は地図からの目安。境界は測量図による。",
    "建物の位置は、境界線から外壁の芯までの寸法。単位はmm。図の上が北。", "建蔽率・容積率は、敷地面積と1階の外形から出した面積による（軒の出・バルコニー・車庫などは別に確かめる）。" + ((M && !M.areaIn) ? "敷地面積は地図からの目安。" : ""),
    (M && M.glSet && M.drainSet) ? "高さは設計GL（敷地の地盤）から。道路との高さの差・排水の経路とますの位置は、えらんだ内容からの目安（現地・設備の図で確かめる）。" : "土地の高低・道路との高低差・排水の経路は、まだ入っていない（配置図を直す→［高さ・排水］で入れる）。", "確認申請に出す前に、建築士・審査機関の確認を受ける事。"]; }

  /* ---- 図面集の紙（1単位＝紙の上の1mm。左＝配置図、右＝概要の表） ---- */
  function draw(){
    var svg = document.getElementById("pvSvg"), M = model(); if (!svg || !M) return; var g = "", DW = DW909, DH = DH909, X0 = 6, Y0 = 12;
    var xs = M.P.map(function(p){ return p[0]; }), ys = M.P.map(function(p){ return p[1]; });
    var N = M.N, k = 1000 / N, ox = X0 + DW / 2 - (Math.max.apply(null, xs) + Math.min.apply(null, xs)) / 2 * k, oy = Y0 + DH / 2 - (Math.max.apply(null, ys) + Math.min.apply(null, ys)) / 2 * k, X = function(p){ return [ox + p[0] * k, oy + p[1] * k]; };
    var r2 = function(v){ return Math.round(v * 100) / 100; }, pl = function(Q){ return Q.map(function(p){ var q = X(p); return r2(q[0]) + "," + r2(q[1]); }).join(" "); };
    /* 字・線の四角の集まり（傾きも持つ）。当たりは、傾いた四角どうしで見る（CAD-1076：前は傾いた字を外側の大きい四角で見ていた） */
    var OB = [], obb = function(c, w, h, ang){ var a = (ang || 0) * Math.PI / 180; return {c: c, hw: w / 2, hh: h / 2, ux: Math.cos(a), uy: Math.sin(a)}; };
    var sat = function(A, B){ var ax = [[A.ux, A.uy], [-A.uy, A.ux], [B.ux, B.uy], [-B.uy, B.ux]], dx = B.c[0] - A.c[0], dy = B.c[1] - A.c[1];
      for (var i = 0; i < 4; i++){ var e = ax[i], d = Math.abs(dx * e[0] + dy * e[1]), ra = A.hw * Math.abs(A.ux * e[0] + A.uy * e[1]) + A.hh * Math.abs(-A.uy * e[0] + A.ux * e[1]), rb = B.hw * Math.abs(B.ux * e[0] + B.uy * e[1]) + B.hh * Math.abs(-B.uy * e[0] + B.ux * e[1]); if (d >= ra + rb) return false; } return true; };
    var hitO = function(o){ return OB.some(function(q){ return sat(o, q); }); };
    var BX = {push: function(b){ OB.push({c: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], hw: (b[2] - b[0]) / 2, hh: (b[3] - b[1]) / 2, ux: 1, uy: 0}); }}, hit = function(b){ return hitO({c: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], hw: (b[2] - b[0]) / 2, hh: (b[3] - b[1]) / 2, ux: 1, uy: 0}); };
    /* 字を置く：傾けた字は、まわりを四角で取って重なりを見る。重なる時は次の候補へ */
    /* 字の大きさ（mm）。CAD-1076：図面集は字のうしろに白い四角（字より左右0.8・上下0.4 大きい）を敷くので、その分も入れる（前は字だけで見ていて、白い四角が近くの線を消す事があった） */
    var tsz = function(t, fs){ var w = 0; for (var i = 0; i < t.length; i++) w += t.charCodeAt(i) < 256 ? 0.62 : 1; return [w * fs * 0.3 + 1.8, fs * 0.3 * (/[^\x00-\xff]/.test(t) ? 1.7 : 1.25) + 1.0]; };   /* 漢字・かなの入る字は、白い四角が背が高い */
    /* 字の四角（傾きも見る）が、線の輪 Q（紙の上の点の列）に掛かるか */
    var lineHit = function(Q, c, w, h, ang){ var a = -(ang || 0) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a); for (var i = 0; i < Q.length; i++){ var p = Q[i], q = Q[(i + 1) % Q.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(L / 0.5));
        for (var j = 0; j <= n; j++){ var dx = p[0] + (q[0] - p[0]) * j / n - c[0], dy = p[1] + (q[1] - p[1]) * j / n - c[1]; if (Math.abs(dx * cs - dy * sn) < w / 2 && Math.abs(dx * sn + dy * cs) < h / 2) return true; } } return false; };
    /* 候補のうち、字の四角が 境界線・建物の線に掛からず、建物の中でもない物（CAD-1080：せまい敷地で、字の白い四角が建物の線を消すのを防ぐ） */
    var clean = function(cands, t, fs, ang){ var z = tsz(t, fs); return cands.filter(function(c1){ return !lineHit(Pm0, c1, z[0] + 0.7, z[1] + 0.5, ang) && !(Bm0.length && (lineHit(Bm0, c1, z[0] + 0.7, z[1] + 0.5, ang) || inPoly(Bm0, c1[0], c1[1]))); }); };
    var put = function(cands, t, fs, ang, bold, cls, must){ var z = tsz(t, fs), pick = null;
      for (var j = 0; j < cands.length && !pick; j++){ if (!hitO(obb(cands[j], z[0], z[1], ang))) pick = cands[j]; } if (!pick){ if (must) return ""; pick = cands[0]; } OB.push(obb(pick, z[0], z[1], ang));
      return '<text class="' + (cls || "hzTx909") + '" x="' + r2(pick[0]) + '" y="' + r2(pick[1]) + '" text-anchor="middle" dominant-baseline="central"' + (ang ? ' transform="rotate(' + r2(ang) + " " + r2(pick[0]) + " " + r2(pick[1]) + ')"' : "") + ' style="font-size:' + fs + "px;fill:#111" + (bold ? ";font-weight:700" : "") + '">' + esc(t) + "</text>"; };
    var tang = function(a, b){ var d = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; if (d > 90) d -= 180; if (d <= -90) d += 180; return d; };
    BX.push([X0 - 1, Y0 - 1, X0 + 16, Y0 + 23]);   /* 方位の枠 */
    var Pm0 = M.P.map(X), Bm0 = M.B ? M.B.poly.map(X) : [];
    /* CAD-1076：高さの基準にする道路（排水を出す道路。決めていなければ いちばん広い道路） */
    var REF = (M.route && M.route.side) || M.roads.slice().sort(function(a, b){ return b.road.w - a.road.w; })[0] || null;
    /* CAD-1076：線の上に字を置かない。線を小さい四角の列にして、字がよける相手（BX）に入れる。排水の線は、字を置く前に入れておく */
    var segBox = function(p, q, hw){ var L = Math.hypot(q[0] - p[0], q[1] - p[1]), nn = Math.max(1, Math.ceil(L / 1.2)); for (var i = 0; i <= nn; i++){ var x = p[0] + (q[0] - p[0]) * i / nn, y = p[1] + (q[1] - p[1]) * i / nn; BX.push([x - hw, y - hw, x + hw, y + hw]); } };
    var RT = M.route, RS = RT ? [RT.sew, RT.rain].filter(function(o){ return !!o; }) : [];
    RS.forEach(function(o){ o.lines.forEach(function(Ln){ for (var i = 0; i + 1 < Ln.length; i++) segBox(X(Ln[i]), X(Ln[i + 1]), 0.5); }); if (o.out){ var q = X(o.out), f0 = X(o.fin), al = Math.hypot(q[0] - f0[0], q[1] - f0[1]) || 1, mx0 = q[0] - (q[0] - f0[0]) / al * 1.1, my0 = q[1] - (q[1] - f0[1]) / al * 1.1; BX.push([mx0 - 1.6, my0 - 1.6, mx0 + 1.6, my0 + 1.6]); } });
    /* 道路（敷地の外側に帯） */
    M.roads.forEach(function(sd){ var w = sd.road.w, a = sd.a, b = sd.b, ex = (b[0] - a[0]) / dist(a, b), ey = (b[1] - a[1]) / dist(a, b), xt = 2.5, A1 = [a[0] - ex * xt, a[1] - ey * xt], B1 = [b[0] + ex * xt, b[1] + ey * xt], A2 = [A1[0] + sd.nx * w, A1[1] + sd.ny * w], B2 = [B1[0] + sd.nx * w, B1[1] + sd.ny * w];
      g += '<g class="hzRoad909"><polygon points="' + pl([A1, B1, B2, A2]) + '" fill="#111" fill-opacity="0.06"/><polyline points="' + pl([A2, B2]) + '" fill="none" style="stroke:#111;stroke-width:0.3px"/><polyline points="' + pl([A1, a]) + '" fill="none" style="stroke:#111;stroke-width:0.3px"/><polyline points="' + pl([b, B1]) + '" fill="none" style="stroke:#111;stroke-width:0.3px"/></g>';
      var mid = X([(a[0] + b[0]) / 2 + sd.nx * w / 2, (a[1] + b[1]) / 2 + sd.ny * w / 2]), sh = function(u){ return [mid[0] + ex * u, mid[1] + ey * u]; }; var rt0 = "道路　幅員" + mm(w), rt1 = rt0 + "（中心の高さ ±0）", rtx = (M.glSet && sd === REF && tsz(rt1, 10)[0] < (dist(a, b) + xt * 2) * k - 2) ? rt1 : rt0;
      var rmax = ((dist(a, b) + xt * 2) * k - tsz(rtx, 10)[0]) / 2 - 1, rc = [mid]; [6, 12, 18, 24, 32, 40, 50].forEach(function(u){ if (u <= rmax) rc.push(sh(u), sh(-u)); });   /* 排水の矢印に当たる時は、帯の中で道路に沿ってずらす */
      g += put(rc, rtx, 10, tang(a, b), true, "hzRoadTx909"); });
    /* 敷地境界線（一点鎖線）と角の印 */
    g += '<polygon class="hzLot909" points="' + pl(M.P) + '" fill="none" style="stroke:#111;stroke-width:0.55px;stroke-dasharray:6 1.2 0.8 1.2"/>';
    M.P.forEach(function(p){ var q = X(p); g += '<circle cx="' + r2(q[0]) + '" cy="' + r2(q[1]) + '" r="0.9" fill="#fff" style="stroke:#111;stroke-width:0.3px"/>'; BX.push([q[0] - 1.2, q[1] - 1.2, q[0] + 1.2, q[1] + 1.2]); });
    /* 建物と、境界からの離れ */
    if (M.B){ g += '<polygon class="hzBld909" points="' + pl(M.B.poly) + '" fill="#111" fill-opacity="0.13" style="stroke:#111;stroke-width:0.6px"/>'; var c0 = X([M.B.x, M.B.y]);
      var bwp = Math.max.apply(null, Bm0.map(function(q){ return q[0]; })) - Math.min.apply(null, Bm0.map(function(q){ return q[0]; })), fsA = Math.max(6.5, Math.min(11, (bwp - 2.8) / 1.2)), fsB = Math.max(6, Math.min(9, (bwp - 2.8) / 1.67));   /* CAD-1076：小さい縮尺で、字が建物の線を消さない大きさに */
      g += put([c0], "申請建物", fsA, 0, true) + put([[c0[0], c0[1] + 4.6 * fsA / 11]], "木造" + (M.B.two ? "2階建て" : "平屋建て"), fsB, 0);
      M.B.faces.forEach(function(fc){ if (fc.d === null || fc.d < 0.05) return; var p = X(fc.o), q = X(fc.hit); g += '<line class="hzDim909" x1="' + r2(p[0]) + '" y1="' + r2(p[1]) + '" x2="' + r2(q[0]) + '" y2="' + r2(q[1]) + '" style="stroke:#111;stroke-width:0.2px"/><circle cx="' + r2(p[0]) + '" cy="' + r2(p[1]) + '" r="0.45" fill="#111"/><circle cx="' + r2(q[0]) + '" cy="' + r2(q[1]) + '" r="0.45" fill="#111"/>';
        var ang = tang(fc.o, fc.hit), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, px = -(q[1] - p[1]), py = q[0] - p[0], pn = Math.hypot(px, py) || 1; px = px / pn * 2.2; py = py / pn * 2.2; var cd = [], tz = tsz(mm(fc.d), 8.5), L1 = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, e1x = (q[0] - p[0]) / L1, e1y = (q[1] - p[1]) / L1; [0.5, 0.68, 0.32, 0.82].forEach(function(u){ var ux = p[0] + (q[0] - p[0]) * u, uy = p[1] + (q[1] - p[1]) * u; cd.push([ux + px, uy + py], [ux - px, uy - py]); }); cd.push([mx + px * 2.2, my + py * 2.2], [mx - px * 2.2, my - py * 2.2]);
        [1.2, 3.2, 5.2].forEach(function(e){ cd.push([q[0] + e1x * (tz[0] / 2 + e), q[1] + e1y * (tz[0] / 2 + e)]); });   /* CAD-1076：中に入らない時は、境界の外（寸法線の先）へ */
        var okc = cd.filter(function(c1){ var a1 = ang * Math.PI / 180, hw1 = (Math.abs(tz[0] * Math.cos(a1)) + Math.abs(tz[1] * Math.sin(a1))) / 2, hh1 = (Math.abs(tz[0] * Math.sin(a1)) + Math.abs(tz[1] * Math.cos(a1))) / 2;
          return c1[0] - hw1 > X0 && c1[0] + hw1 < X0 + DW && c1[1] - hh1 > Y0 && c1[1] + hh1 < Y0 + DH && !lineHit(Pm0, c1, tz[0] + 0.7, tz[1] + 0.5, ang) && !lineHit(Bm0, c1, tz[0] + 0.7, tz[1] + 0.5, ang); });   /* +0.7・+0.5＝線の太さの分 */
        g += put(okc.length ? okc : cd, mm(fc.d), 8.5, ang, false, "hzDimTx909"); });
      M.B.faces.forEach(function(fc){ if (fc.d === null || fc.d < 0.05) return; segBox(X(fc.o), X(fc.hit), 0.4); }); }
    /* CAD-1076：排水の経路。汚水・雑排水＝破線と□ます（浄化槽は角の丸い四角）、雨水＝点線と⊠ます。出口に矢印と字 */
    if (RT){ var mk = function(q, r, cls, cross){ var c = X(q), o = '<rect class="' + cls + '" x="' + r2(c[0] - r) + '" y="' + r2(c[1] - r) + '" width="' + r2(r * 2) + '" height="' + r2(r * 2) + '" fill="#fff" style="stroke:#111;stroke-width:0.3px"/>'; BX.push([c[0] - r - 0.4, c[1] - r - 0.4, c[0] + r + 0.4, c[1] + r + 0.4]);
        if (cross) o += '<path d="M' + r2(c[0] - r) + " " + r2(c[1] - r) + "L" + r2(c[0] + r) + " " + r2(c[1] + r) + "M" + r2(c[0] + r) + " " + r2(c[1] - r) + "L" + r2(c[0] - r) + " " + r2(c[1] + r) + '" fill="none" style="stroke:#111;stroke-width:0.2px"/>'; return o; };
      var arrow = function(fin, out){ var po = X(out), pf = X(fin), ax = po[0] - pf[0], ay = po[1] - pf[1], al = Math.hypot(ax, ay) || 1; ax /= al; ay /= al; return '<polygon class="hzArr1076" points="' + [[po[0], po[1]], [po[0] - ax * 2.2 - ay * 0.9, po[1] - ay * 2.2 + ax * 0.9], [po[0] - ax * 2.2 + ay * 0.9, po[1] - ay * 2.2 - ax * 0.9]].map(function(q){ return r2(q[0]) + "," + r2(q[1]); }).join(" ") + '" fill="#111"/>'; };
      var lab = function(fin, tx, gap){ var pf = X(fin), d1 = gap + tsz(tx, 7.5)[0] / 2 + 0.6, e1 = [RT.ex, RT.ey], n1 = [-RT.side.nx, -RT.side.ny], cs = [];
        [1, -1].forEach(function(sg1){ [0, 3, 6].forEach(function(dn){ cs.push([pf[0] + e1[0] * d1 * sg1 + n1[0] * dn, pf[1] + e1[1] * d1 * sg1 + n1[1] * dn]); }); });
        cs = cs.filter(function(c1){ var z1 = tsz(tx, 7.5); return !lineHit(Pm0, c1, z1[0], z1[1], 0) && !lineHit(Bm0, c1, z1[0], z1[1], 0); }); return cs.length ? put(cs, tx, 7.5, 0, false, "hzFinTx1076", true) : ""; };
      if (RT.sew){ var SW = RT.sew; SW.lines.forEach(function(Ln){ g += '<polyline class="hzDrain1076" points="' + pl(Ln) + '" fill="none" style="stroke:#111;stroke-width:0.3px;stroke-dasharray:1.6 0.9"/>'; });
        SW.mas.forEach(function(q){ g += mk(q, 0.8, "hzMas1076"); }); var gapS = 1.0;
        if (SW.tank){ var tc = X(SW.fin), ta = tang(RT.side.a, RT.side.b), tw = Math.max(3.4, Math.min(2.0 * k, 9)), th = Math.max(2.0, Math.min(1.0 * k, 4.5)), hx = Math.abs(tw / 2 * Math.cos(ta * Math.PI / 180)) + Math.abs(th / 2 * Math.sin(ta * Math.PI / 180)), hy = Math.abs(tw / 2 * Math.sin(ta * Math.PI / 180)) + Math.abs(th / 2 * Math.cos(ta * Math.PI / 180));
          g += '<rect class="hzTank1076" x="' + r2(tc[0] - tw / 2) + '" y="' + r2(tc[1] - th / 2) + '" width="' + r2(tw) + '" height="' + r2(th) + '" rx="0.6" fill="#fff" transform="rotate(' + r2(ta) + " " + r2(tc[0]) + " " + r2(tc[1]) + ')" style="stroke:#111;stroke-width:0.35px"/>'; BX.push([tc[0] - hx - 0.4, tc[1] - hy - 0.4, tc[0] + hx + 0.4, tc[1] + hy + 0.4]); gapS = tw / 2; }
        else g += mk(SW.fin, 1.0, "hzFin1076");
        g += arrow(SW.fin, SW.out) + (SW.tank ? lab(SW.fin, "浄化槽", gapS) : ""); }
      if (RT.rain){ var RN = RT.rain; RN.lines.forEach(function(Ln){ g += '<polyline class="hzRain1076" points="' + pl(Ln) + '" fill="none" style="stroke:#111;stroke-width:0.3px;stroke-dasharray:0.5 0.9"/>'; });
        RN.mas.forEach(function(q){ g += mk(q, 0.8, "hzRainMas1076", true); });
        if (RN.fin) g += mk(RN.fin, 0.9, "hzRainFin1076", true) + arrow(RN.fin, RN.out); } }
    /* 辺の長さ（敷地の内側・辺に沿わせる）と、外側の「隣地」 */
    M.sides.forEach(function(sd){ var a = sd.a, b = sd.b, ang = tang(a, b), t = (sd.ask ? "" : "約") + mm(sd.l), yw1 = M.gl.yw[sd.i] || 0, o1 = tsz(t, 9)[1] / 2 + 0.6 + (yw1 ? 1.5 : 0), us1 = [0.5, 0.3, 0.7, 0.18, 0.82], cs = us1.map(function(u){ return X([a[0] + (b[0] - a[0]) * u - sd.nx * o1 / k, a[1] + (b[1] - a[1]) * u - sd.ny * o1 / k]); }).concat(us1.map(function(u){ return X([a[0] + (b[0] - a[0]) * u + sd.nx * o1 / k, a[1] + (b[1] - a[1]) * u + sd.ny * o1 / k]); }));   /* 中に置けない時は、境界の外 */   /* CAD-1076：白い四角が境界線を消さない離れ（前は 2.6mm で掛かっていた） */ g += put(cs, t, 9, ang, false, "hzLenTx909", !!sd.road);   /* 道路の辺は、置けない時は書かない（表に「接する長さ」がある） */
      /* CAD-1080：擁壁のある辺：境界線の内側に細い線と、はしごの形の刻み。字「擁壁 H=○m」は、辺の長さの字の内側（置けない時は書かない。表に出る） */
      if (yw1){ var pa = X(a), pb = X(b), Ls = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) || 1, ux1 = (pb[0] - pa[0]) / Ls, uy1 = (pb[1] - pa[1]) / Ls, inx = -sd.nx, iny = -sd.ny, d0 = 1.2, dd = "";
        for (var tk = 1.1; tk < Ls - 0.5; tk += 2.2) dd += "M" + r2(pa[0] + ux1 * tk + inx * 0.3) + " " + r2(pa[1] + uy1 * tk + iny * 0.3) + "L" + r2(pa[0] + ux1 * tk + inx * d0) + " " + r2(pa[1] + uy1 * tk + iny * d0);
        g += '<path class="hzYw1080" d="M' + r2(pa[0] + inx * d0) + " " + r2(pa[1] + iny * d0) + "L" + r2(pb[0] + inx * d0) + " " + r2(pb[1] + iny * d0) + dd + '" fill="none" style="stroke:#111;stroke-width:0.25px"/>';
        var ty = "擁壁 H=" + yw1 + "m", o3 = o1 + tsz(t, 9)[1] / 2 + tsz(ty, 7.5)[1] / 2 + 0.3, o4 = tsz(ty, 7.5)[1] / 2 + 0.8;
        var cy = clean(us1.map(function(u){ return X([a[0] + (b[0] - a[0]) * u - sd.nx * o3 / k, a[1] + (b[1] - a[1]) * u - sd.ny * o3 / k]); }).concat(us1.map(function(u){ return X([a[0] + (b[0] - a[0]) * u + sd.nx * o4 / k, a[1] + (b[1] - a[1]) * u + sd.ny * o4 / k]); })), ty, 7.5, ang);   /* 中に置けない時は、境界の外 */
        if (cy.length) g += put(cy, ty, 7.5, ang, false, "hzYwTx1080", true); }
      if (!sd.road){ var o2 = tsz("隣地", 8.5)[1] / 2 + 0.7, o = [0.5, 0.36, 0.64, 0.22, 0.78].map(function(u){ return X([a[0] + (b[0] - a[0]) * u + sd.nx * o2 / k, a[1] + (b[1] - a[1]) * u + sd.ny * o2 / k]); }); g += put(o, "隣地", 8.5, ang, false, "hzRinTx909"); } });
    /* CAD-1080：角の高さ（▽＋数字。設計GLから mm）。角から敷地のまん中の方へ寄せて書く */
    if (M.gl.diff > 0 && M.gl.corR){ var gcx = 0, gcy = 0; M.P.forEach(function(q){ gcx += q[0] / M.P.length; gcy += q[1] / M.P.length; });
      M.P.forEach(function(q, i){ var hv = M.gl.cor[i]; if (hv === null) return; var c1 = X(q), c2 = X([gcx, gcy]), dl = Math.hypot(c2[0] - c1[0], c2[1] - c1[1]) || 1, vx = (c2[0] - c1[0]) / dl, vy = (c2[1] - c1[1]) / dl;
        var cc = [6, 8.5, 11, 14, -5, -7.5].map(function(d){ return [c1[0] + vx * d, c1[1] + vy * d]; }), ck = clean(cc, "▽" + sgnMM(hv), 7.5, 0);   /* 中（敷地のまん中の方）に置けない時は、角の外 */
        g += put(ck.length ? ck : cc, "▽" + sgnMM(hv), 7.5, 0, false, "hzCor1080"); }); }
    /* CAD-1076：設計GL の字（いちばん最後）。字の四角がぜんぶ敷地の中で、建物・線・ほかの字に当たらない所のうち、建物に近い所 */
    if (M.glSet && M.B){ var glT = "設計GL " + sgnMM(M.gl.road), gz = tsz(glT, 8), gw = gz[0] / 2 + 0.4, gh = gz[1] / 2 + 0.4, cs1076 = [];   /* 道路の字に「中心の高さ ±0」と書いてあるので、ここは高さだけ */
      var Pm = M.P.map(X), Bm = M.B.poly.map(X), bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9, lx0 = 1e9, ly0 = 1e9, lx1 = -1e9, ly1 = -1e9; Bm.forEach(function(q){ bx0 = Math.min(bx0, q[0]); by0 = Math.min(by0, q[1]); bx1 = Math.max(bx1, q[0]); by1 = Math.max(by1, q[1]); }); Pm.forEach(function(q){ lx0 = Math.min(lx0, q[0]); ly0 = Math.min(ly0, q[1]); lx1 = Math.max(lx1, q[0]); ly1 = Math.max(ly1, q[1]); });
      var bcx = (bx0 + bx1) / 2, bcy = (by0 + by1) / 2;
      for (var gy = ly0 + gh; gy <= ly1 - gh; gy += 1.5) for (var gx = lx0 + gw; gx <= lx1 - gw; gx += 1.5) cs1076.push([gx, gy]);
      cs1076.sort(function(u, v){ return Math.hypot(u[0] - bcx, u[1] - bcy) - Math.hypot(v[0] - bcx, v[1] - bcy); });   /* 建物に近い順に見て、はじめに置ける所 */
      for (var ci = 0; ci < cs1076.length; ci++){ var gx1 = cs1076[ci][0], gy1 = cs1076[ci][1]; if (gx1 + gw > bx0 - 2 && gx1 - gw < bx1 + 2 && gy1 + gh > by0 - 2 && gy1 - gh < by1 + 2) continue;
        if (![[gx1 - gw, gy1 - gh], [gx1 + gw, gy1 - gh], [gx1 - gw, gy1 + gh], [gx1 + gw, gy1 + gh], [gx1, gy1 - gh], [gx1, gy1 + gh]].every(function(q){ return inPoly(Pm, q[0], q[1]); }) || hit([gx1 - gw, gy1 - gh, gx1 + gw, gy1 + gh])) continue;
        g += put([cs1076[ci]], glT, 8, 0, false, "hzGl1076"); break; } }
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
    /* CAD-1076：高さ・排水 */
    if (M.hts) rows.push(["最高の高さ", M.hts.top.toFixed(3) + "m（設計GLから）"], ["軒の高さ", M.hts.eave.toFixed(3) + "m" + (M.hts.kata ? "（片流れの高い側。低い側は " + M.hts.low.toFixed(3) + "m）" : "（設計GLから）")]);
    rows.push(["敷地の高さ", M.glSet ? "設計GL＝道路の中心 " + sgnMM(M.gl.road) + "mm" + (M.gl.diff === 0 ? "・敷地の中はほぼ平ら" : M.gl.diff > 0 ? (M.gl.corR ? "・角の高さ " + sgnMM(M.gl.corR[0]) + (M.gl.corR[1] !== M.gl.corR[0] ? "〜" + sgnMM(M.gl.corR[1]) : "") + "mm（図の▽・設計GLから）" : M.gl.diff > 1 ? "・敷地の中の高低差 約" + M.gl.diff + "mm（高い所・低い所は図に書き足す）" : "・敷地の中に高低差あり（角の高さは図に書き足す）") : "") : "（未入力）"]);
    var ywS = M.sides.filter(function(sd){ return M.gl.yw[sd.i]; });   /* CAD-1080：擁壁は、ある辺と高さを書く */
    if (ywS.length) rows.push(["擁壁", ywS.map(function(sd){ return sd.dir + "側 高さ" + M.gl.yw[sd.i] + "m"; }).join("・") + "（図の境界線の内側の刻み）"]);
    else if (M.gl.yoheki) rows.push(["擁壁", M.gl.yoheki + (/^あり/.test(M.gl.yoheki) ? "　※位置は図に書き足す" : "")]);
    rows.push(["汚水・雑排水", M.drain.osui || "（未入力）"], ["雨水", M.drain.usui || "（未入力）"]);
    var TX = 258, TY = 12, C1 = 32, TW = 124, RH = 6.4; g += '<g class="hzTbl909"><text x="' + TX + '" y="5.5" dominant-baseline="central" style="font-size:12px;font-weight:700;fill:#111">敷地と建物の概要</text><rect x="' + TX + '" y="' + TY + '" width="' + TW + '" height="' + r2(RH * rows.length) + '" fill="none" style="stroke:#111;stroke-width:0.35px"/><line x1="' + (TX + C1) + '" y1="' + TY + '" x2="' + (TX + C1) + '" y2="' + r2(TY + RH * rows.length) + '" style="stroke:#111;stroke-width:0.2px"/>';
    rows.forEach(function(r, i){ var y = TY + RH * i; if (i) g += '<line x1="' + TX + '" y1="' + r2(y) + '" x2="' + (TX + TW) + '" y2="' + r2(y) + '" style="stroke:#111;stroke-width:0.2px"/>'; var v = String(r[1]), fs = 8.5, wv = 0; for (var j = 0; j < v.length; j++) wv += v.charCodeAt(j) < 256 ? 0.56 : 1; if (wv * fs * 0.3 > TW - C1 - 3) fs = Math.max(6, Math.floor((TW - C1 - 3) / (wv * 0.3) * 10) / 10);
      g += '<text x="' + (TX + 1.5) + '" y="' + r2(y + RH / 2) + '" dominant-baseline="central" style="font-size:8.5px;fill:#111">' + esc(r[0]) + '</text><text class="hzVal909" x="' + (TX + C1 + 1.5) + '" y="' + r2(y + RH / 2) + '" dominant-baseline="central" style="font-size:' + fs + "px;fill:#111" + (/こえている/.test(v) ? ";font-weight:700" : "") + '">' + esc(v) + "</text>"; }); g += "</g>";
    g += '<g class="hzLeg909"><line x1="' + TX + '" y1="' + r2(TY + RH * rows.length + 8) + '" x2="' + (TX + 16) + '" y2="' + r2(TY + RH * rows.length + 8) + '" style="stroke:#111;stroke-width:0.55px;stroke-dasharray:6 1.2 0.8 1.2"/><text x="' + (TX + 19) + '" y="' + r2(TY + RH * rows.length + 8) + '" dominant-baseline="central" style="font-size:8.5px;fill:#111">敷地境界線（○は境界の角）</text>'
      + (function(){ var o = "", y = TY + RH * rows.length + 14, tx = function(t){ return '<text x="' + (TX + 19) + '" y="' + r2(y) + '" dominant-baseline="central" style="font-size:8.5px;fill:#111">' + t + "</text>"; }, bx = function(cross){ return '<rect x="' + (TX + 12.4) + '" y="' + r2(y - 0.9) + '" width="1.8" height="1.8" fill="#fff" style="stroke:#111;stroke-width:0.3px"/>' + (cross ? '<path d="M' + (TX + 12.4) + " " + r2(y - 0.9) + "l1.8 1.8m0 -1.8l-1.8 1.8" + '" fill="none" style="stroke:#111;stroke-width:0.2px"/>' : ""); };
          if (M.route && M.route.sew){ o += '<line x1="' + TX + '" y1="' + r2(y) + '" x2="' + (TX + 11) + '" y2="' + r2(y) + '" style="stroke:#111;stroke-width:0.3px;stroke-dasharray:1.6 0.9"/>' + bx(false) + tx("汚水・雑排水の経路（目安）・□はます" + (M.route.sew.tank ? "・角の丸い四角は浄化槽" : "")); y += 6; }
          if (M.route && M.route.rain){ o += (M.route.rain.soak ? "" : '<line x1="' + TX + '" y1="' + r2(y) + '" x2="' + (TX + 11) + '" y2="' + r2(y) + '" style="stroke:#111;stroke-width:0.3px;stroke-dasharray:0.5 0.9"/>') + bx(true) + tx(M.route.rain.soak ? "雨水ます（浸透ます・位置は目安）" : "雨水の経路（目安）・⊠は雨水ます"); y += 6; }
          if (Object.keys(M.gl.yw).length){ var dd2 = "M" + TX + " " + r2(y + 0.6) + "h11"; for (var t2 = 1.1; t2 < 10.6; t2 += 2.2) dd2 += "M" + r2(TX + t2) + " " + r2(y - 0.3) + "v0.9"; o += '<line x1="' + TX + '" y1="' + r2(y - 0.6) + '" x2="' + (TX + 11) + '" y2="' + r2(y - 0.6) + '" style="stroke:#111;stroke-width:0.55px"/><path d="' + dd2 + '" fill="none" style="stroke:#111;stroke-width:0.25px"/>' + tx("擁壁（境界線の内側の刻み）"); y += 6; }
          if (M.gl.diff > 0 && M.gl.corR) o += '<text x="' + (TX + 5.5) + '" y="' + r2(y) + '" text-anchor="middle" dominant-baseline="central" style="font-size:8.5px;fill:#111">▽+100</text>' + tx("地盤の高さ（設計GLから・mm）");
          return o; })() + "</g>";
    svg.setAttribute("viewBox", "0 0 386 228"); svg.innerHTML = g; var info = {title: "配置図", fit: true}; sheetInfo409 = info; sheetFinish409(svg); info.scale = "1/" + N;
  }

  /* ---- 決める画面（4つのタブ） ---- */
  var cssDone = false;
  function css(){ if (cssDone) return; cssDone = true; var st = document.createElement("style"); st.id = "hzCss909"; st.textContent = [
    "#hz909{position:fixed;inset:0;z-index:2147483647;background:#fff;display:flex;flex-direction:column;color:#111;font-family:'Hiragino Sans','Noto Sans JP','Yu Gothic',sans-serif}",
    "#hz909 .hzHead{display:flex;align-items:center;gap:8px;padding:10px;background:#1f2a37;color:#fff}#hz909 .hzHead b{flex:1;font-size:16px}",
    "#hz909 button{font-size:15px;padding:9px 12px;border-radius:8px;border:1px solid #c5ccd6;background:#fff;color:#111}",
    "#hz909 .hzTabs{display:flex;gap:6px;padding:8px 10px 0}#hz909 .hzTabs button{flex:1 1 auto;min-width:0;padding:9px 2px;font-size:13px;white-space:nowrap}#hz909 .hzTabs button.on{border:2px solid #1a7f37;background:#eaf6ec;font-weight:700}",
    "#hz909 .hzMsg{padding:6px 12px;font-size:13px;line-height:18px;min-height:36px;color:#333}#hz909 .hzMsg.warn{color:#b35a00;font-weight:700}",
    "#hz909 .hzView{position:relative;flex:1;min-height:0;background:#f4f6f8;touch-action:none;user-select:none;-webkit-user-select:none}#hz909 .hzView svg{position:absolute;inset:0;width:100%;height:100%}",
    "#hz909 .hzForm{flex:1;min-height:0;overflow:auto;padding:4px 12px 12px}#hz909 .hzForm label{display:block;font-size:13px;color:#333;margin-top:10px}#hz909 select,#hz909 input{font-size:16px;padding:9px 10px;border:1px solid #c5ccd6;border-radius:8px;background:#fff;color:#111;width:100%;box-sizing:border-box}",
    "#hz909 .hzForm.gl{flex:none;overflow:visible;padding:0 10px 6px;border-top:1px solid #d5dae1}#hz909 .hzG2{display:grid;grid-template-columns:1fr 1fr;gap:0 8px}#hz909 .hzG2 label{margin-top:6px;font-size:12px}#hz909 .hzG2 .wide{grid-column:1 / 3}#hz909 .hzG2 select,#hz909 .hzG2 input{padding:8px 6px;font-size:15px}#hz909 .hzInfo{font-size:12px;line-height:17px;color:#333;margin-top:6px}#hz909 .hzInfo .ng{color:#b35a00;font-weight:700}",
    "#hz909 .hzCalc{margin-top:12px;padding:10px;border:1px solid #d5dae1;border-radius:8px;font-size:14px;line-height:1.7}#hz909 .hzCalc .ng{color:#b35a00;font-weight:700}#hz909 .hzCalc .ok{color:#1a7f37;font-weight:700}",
    "#hz909 .hzPan{padding:8px 10px;border-top:1px solid #d5dae1;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px;min-height:46px}#hz909 .hzPan input{width:110px}#hz909 .hzPan select{width:auto;max-width:100%}#hz909 .hzPan button.on{border:2px solid #1a7f37;background:#eaf6ec;font-weight:700}#hz909 .hzPan .del{color:#c62828;border-color:#c62828}",
    "#hz909 .hzBot{padding:8px 10px calc(10px + env(safe-area-inset-bottom));border-top:1px solid #d5dae1}#hz909 .hzOk{width:100%;background:#1a7f37;color:#fff;border-color:#1a7f37;font-weight:700;font-size:17px;padding:12px}",
    "#dz411 .fkAdd906 .hzOpen909{margin-left:0}", "@media print{#hz909{display:none!important}}"].join("\n"); document.head.appendChild(st); }
  function open(){
    css(); var old = document.getElementById("hz909"); if (old) old.remove(); var f = fk(); if (!f || !f.lot) return;
    var H = {}; try { H = JSON.parse(JSON.stringify(S.haichi || {})); } catch(e){ H = {}; } if (H.n !== f.lot.length){ H = {zone: H.zone || {}, area: H.area || null, gl: {road: (H.gl || {}).road, diff: (H.gl || {}).diff, yoheki: (H.gl || {}).yoheki}, drain: {osui: (H.drain || {}).osui || "", usui: (H.drain || {}).usui || ""}}; } H.n = f.lot.length; H.len = H.len || []; H.roads = H.roads || {}; H.zone = H.zone || {}; H.bld = H.bld || {}; H.gl = H.gl || {}; H.drain = H.drain || {};
    var tab = "lot", sel = -1, selF = -1, selC = -1, el = document.createElement("div"); el.id = "hz909";
    el.innerHTML = '<div class="hzHead"><b>配置図</b><button type="button" class="hzClose">閉じる</button></div><div class="hzTabs"><button type="button" data-t="lot">敷地</button><button type="button" data-t="bld">建物</button><button type="button" data-t="road">道路</button><button type="button" data-t="zone">区域と面積</button><button type="button" data-t="gl">高さ・排水</button></div>'
      + '<div class="hzMsg"></div><div class="hzView"><svg xmlns="http://www.w3.org/2000/svg"></svg></div><div class="hzForm" style="display:none"></div><div class="hzPan"></div><div class="hzBot"><button type="button" class="hzOk">これで決める</button></div>';
    document.body.appendChild(el);
    var q = function(s){ return el.querySelector(s); }, view = q(".hzView"), svg = q(".hzView svg"), form = q(".hzForm"), pan = q(".hzPan"), msgEl = q(".hzMsg"), M = null, T = null;
    var HINT = {lot: "辺の数字を押すと、長さを書き直せます（「約」は地図からの目安）", bld: "建物を指で動かします。離れの数字を押すと、数字で合わせられます", road: "道路に接している辺を押して、幅と種類を決めます", zone: "役所の都市計画図などで調べて、えらびます", gl: "辺の札を押すと擁壁、角の札を押すと角の高さ。下で、高さと排水をえらびます"};
    var msg = function(t, warn){ msgEl.textContent = t || HINT[tab]; msgEl.className = "hzMsg" + (warn ? " warn" : ""); };
    var num = function(v){ v = parseFloat(String(v).replace(/[０-９．]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) - 65248); }).replace(/,/g, "")); return isFinite(v) ? v : NaN; };
    var render = function(){ M = model(H); if (!M) return; var w = view.clientWidth || 300, h = view.clientHeight || 300, xs = M.P.map(function(p){ return p[0]; }), ys = M.P.map(function(p){ return p[1]; }), mg = tab === "gl" ? 2 + Math.min(M.wmax || 0, 4) : 4 + (M.wmax || 0), x0 = Math.min.apply(null, xs) - mg, x1 = Math.max.apply(null, xs) + mg, y0 = Math.min.apply(null, ys) - mg, y1 = Math.max.apply(null, ys) + mg, vs = Math.min(w / (x1 - x0), h / (y1 - y0));
      T = {vs: vs, X: function(p){ return [w / 2 + (p[0] - (x0 + x1) / 2) * vs, h / 2 + (p[1] - (y0 + y1) / 2) * vs]; }}; var X = T.X, pl = function(Q){ return Q.map(function(p){ var c = X(p); return c[0].toFixed(1) + "," + c[1].toFixed(1); }).join(" "); }, g = "";
      var lab = function(c, t, cls, i, on2){ var wd = 0; for (var j = 0; j < t.length; j++) wd += t.charCodeAt(j) < 256 ? 7.6 : 13.5; return '<g class="' + cls + '" data-i="' + i + '"><rect x="' + (c[0] - wd / 2 - 6).toFixed(1) + '" y="' + (c[1] - 13).toFixed(1) + '" width="' + (wd + 12).toFixed(1) + '" height="26" rx="6" fill="' + (on2 ? "#eaf6ec" : "#fff") + '" stroke="' + (on2 ? "#1a7f37" : "#9aa4b2") + '" stroke-width="' + (on2 ? 2 : 1) + '"/><text x="' + c[0].toFixed(1) + '" y="' + (c[1] + 0.5).toFixed(1) + '" text-anchor="middle" dominant-baseline="central" style="font-size:13px;fill:#111">' + esc(t) + "</text></g>"; };
      M.roads.forEach(function(sd){ var w2 = sd.road.w; g += '<polygon points="' + pl([sd.a, sd.b, [sd.b[0] + sd.nx * w2, sd.b[1] + sd.ny * w2], [sd.a[0] + sd.nx * w2, sd.a[1] + sd.ny * w2]]) + '" fill="#9aa4b2" fill-opacity=".45"/>'; });
      g += '<polygon points="' + pl(M.P) + '" fill="#fff" stroke="#1a7f37" stroke-width="3" stroke-linejoin="round"/>';
      if (tab === "gl") M.sides.forEach(function(sd){ if (M.gl.yw[sd.i]) g += '<polyline points="' + pl([sd.a, sd.b]) + '" fill="none" stroke="#8d6e63" stroke-width="7" stroke-linecap="round"/>'; });   /* CAD-1080：擁壁のある辺 */
      if (tab === "gl" && M.route) [M.route.sew, M.route.rain].forEach(function(o){ if (!o) return; o.lines.forEach(function(Ln){ g += '<polyline points="' + pl(Ln) + '" fill="none" stroke="#5f6b7a" stroke-width="1.5" stroke-dasharray="' + (o === M.route.rain ? "2 4" : "7 4") + '"/>'; });
          o.mas.concat(o.fin ? [o.fin] : []).forEach(function(q2){ var c2 = X(q2); g += '<rect x="' + (c2[0] - 3.5).toFixed(1) + '" y="' + (c2[1] - 3.5).toFixed(1) + '" width="7" height="7" fill="#fff" stroke="#5f6b7a" stroke-width="1.2"/>'; }); });
      if (tab === "road" || tab === "lot" || tab === "gl") M.sides.forEach(function(sd){ if (tab === "road" || sd.i === sel) g += '<polyline points="' + pl([sd.a, sd.b]) + '" fill="none" stroke="' + (sd.i === sel ? "#1565c0" : (sd.road ? "#5f6b7a" : "#1a7f37")) + '" stroke-width="' + (sd.i === sel ? 7 : 3) + '" stroke-linecap="round"/>'; });
      if (M.B){ g += '<polygon class="hzB" points="' + pl(M.B.poly) + '" fill="#1565c0" fill-opacity="' + (tab === "bld" ? ".28" : ".12") + '" stroke="#1565c0" stroke-width="' + (tab === "bld" ? 2.5 : 1.2) + '"/>';
        if (tab === "bld") M.B.faces.forEach(function(fc, i){ if (fc.d === null) return; var a = X(fc.o), b = X(fc.hit); g += '<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '" stroke="#1565c0" stroke-width="1.5" stroke-dasharray="4 3"/>' + lab([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], fc.d.toFixed(2) + "m", "hzFace", i, i === selF); }); }
      if (tab === "lot" || tab === "road" || tab === "gl") M.sides.forEach(function(sd){ var c = X([(sd.a[0] + sd.b[0]) / 2, (sd.a[1] + sd.b[1]) / 2]); var tg = tab === "gl" ? (M.gl.yw[sd.i] ? "擁壁 " + M.gl.yw[sd.i] + "m" : "擁壁 なし") : "";
        if (tab === "gl"){ var twd = 12; for (var tj = 0; tj < tg.length; tj++) twd += tg.charCodeAt(tj) < 256 ? 7.6 : 13.5; var of = 6 + Math.abs(sd.nx) * twd / 2 + Math.abs(sd.ny) * 13;   /* ［高さ・排水］は、辺の札を敷地の外側・角の札を内側に置く（小さい画面で重ならない）。図からはみ出さない所まで */
          c = [Math.max(twd / 2 + 2, Math.min(w - twd / 2 - 2, c[0] + sd.nx * of)), Math.max(15, Math.min(h - 15, c[1] + sd.ny * of))]; }
        g += lab(c, tab === "gl" ? tg : tab === "road" ? (sd.road ? "道路 " + sd.road.w + "m" : "隣地") : (sd.ask ? "" : "約") + sd.l.toFixed(2) + "m", "hzSide", sd.i, sd.i === sel); });
      if (tab === "gl" && M.gl.diff > 0){ var ccx = 0, ccy = 0; M.P.forEach(function(q2){ ccx += q2[0] / M.P.length; ccy += q2[1] / M.P.length; });   /* CAD-1080：角の高さの札（高低差が「ある」の時） */
        M.P.forEach(function(q2, i){ var c1 = X(q2), c2 = X([ccx, ccy]), dl = Math.hypot(c2[0] - c1[0], c2[1] - c1[1]) || 1; g += lab([c1[0] + (c2[0] - c1[0]) / dl * 30, c1[1] + (c2[1] - c1[1]) / dl * 30], M.gl.cor[i] === null ? "高さ？" : sgnMM(M.gl.cor[i]), "hzCor", i, i === selC); }); }
      g += '<g><text x="16" y="22" style="font-size:13px;font-weight:700;fill:#111">N</text><path d="M20 28L24 46L20 42L16 46Z" fill="#111"/></g>'; svg.innerHTML = g; panel(); if (tab === "gl") glInfo(); };
    var panel = function(){ var h = "";
      if (tab === "lot"){ if (sel >= 0){ var sd = M.sides[sel]; h = '<span>この辺の長さ（m）</span><input type="text" inputmode="decimal" class="hzIn" value="' + sd.l.toFixed(2) + '"><button type="button" class="hzSet on">決める</button>' + (sd.ask ? '<button type="button" class="hzRst">地図の値に戻す</button>' : ""); } else h = "<span>敷地の形は、付近見取図の「敷地を囲む」で直します</span>"; }
      else if (tab === "bld"){ if (!M.B) h = "<span>平面図の外形がまだありません</span>"; else if (selF >= 0 && M.B.faces[selF].d !== null) h = "<span>" + M.B.faces[selF].dir + '側の離れ（m）</span><input type="text" inputmode="decimal" class="hzIn" value="' + M.B.faces[selF].d.toFixed(2) + '"><button type="button" class="hzSet on">決める</button>'; else h = '<button type="button" class="hzRot">90°回す</button><button type="button" class="hzAl">ちがう辺に合わせる</button><button type="button" class="hzCen">まん中に戻す</button>'; }
      else if (tab === "road"){ if (sel >= 0){ var s2 = M.sides[sel], r = s2.road; h = "<span>幅（m）</span>" + [4, 5, 6, 8].map(function(v){ return '<button type="button" class="hzW' + (r && r.w === v ? " on" : "") + '" data-w="' + v + '">' + v + "</button>"; }).join("") + '<input type="text" inputmode="decimal" class="hzIn" placeholder="ほかの幅" value="' + (r && [4, 5, 6, 8].indexOf(r.w) < 0 ? r.w : "") + '"><button type="button" class="hzSet">幅を決める</button>'
          + (r ? '<select class="hzKind">' + RKIND.map(function(k){ return "<option" + (k === r.kind ? " selected" : "") + ">" + esc(k) + "</option>"; }).join("") + '</select><button type="button" class="hzNo del">道路ではない</button>' : ""); } else h = "<span>辺を押してください</span>"; }
      else if (tab === "gl"){   /* CAD-1080：辺＝擁壁の高さ／角＝角の高さ。道路の幅と同じ「ボタンか、ほかの数字」 */
        if (sel >= 0){ var s3 = M.sides[sel], yh = M.gl.yw[sel] || 0; h = "<span>" + s3.dir + '側の辺の擁壁　高さ（m）</span><button type="button" class="hzYw' + (!yh ? " on" : "") + '" data-h="0">なし</button>' + YWS.map(function(v){ return '<button type="button" class="hzYw' + (yh === v ? " on" : "") + '" data-h="' + v + '">' + v + "</button>"; }).join("") + '<input type="text" inputmode="decimal" class="hzIn" placeholder="ほかの高さ" value="' + (yh && YWS.indexOf(yh) < 0 ? yh : "") + '"><button type="button" class="hzSet">高さを決める</button><button type="button" class="hzBack">もどる</button>'; }
        else if (selC >= 0){ var cvv = M.gl.cor[selC]; h = "<span>この角の高さ（設計GLから・mm）</span>" + CORS.map(function(v){ return '<button type="button" class="hzCh' + (cvv === v ? " on" : "") + '" data-v="' + v + '">' + sgnMM(v) + "</button>"; }).join("") + '<input type="text" inputmode="text" class="hzIn" placeholder="ほかの数字" value="' + (cvv !== null && CORS.indexOf(cvv) < 0 ? cvv : "") + '"><button type="button" class="hzSet">高さを決める</button><button type="button" class="hzBack">もどる</button>'; } }
      var glIdle = tab === "gl" && sel < 0 && selC < 0;
      pan.innerHTML = h; pan.style.display = (tab === "zone" || glIdle) ? "none" : ""; if (tab === "gl") form.style.display = glIdle ? "" : "none";
      var b = pan.querySelector(".hzSet"), inp = pan.querySelector(".hzIn");
      if (b) b.addEventListener("click", function(){ var v = num(inp.value); if (tab === "lot"){ if (!(v >= 0.5 && v <= 500)){ msg("0.5〜500 の数字を入れてください", true); return; } H.len[sel] = Math.round(v * 1000) / 1000; msg(""); }
        else if (tab === "bld"){ var fc = M.B.faces[selF]; if (!(v >= 0 && v <= 200)){ msg("0〜200 の数字を入れてください", true); return; } H.bld.x = M.B.x + fc.n[0] * (fc.d - v); H.bld.y = M.B.y + fc.n[1] * (fc.d - v); H.bld.e = M.B.e; H.bld.q = M.B.q; selF = -1; msg(""); }
        else if (tab === "road"){ if (!(v >= 1 && v <= 60)){ msg("1〜60 の数字を入れてください", true); return; } H.roads[sel] = {w: Math.round(v * 100) / 100, kind: (H.roads[sel] && H.roads[sel].kind) || RKIND[5]}; msg(""); }
        else if (tab === "gl" && sel >= 0){ if (!(v >= 0.1 && v <= 20)){ msg("0.1〜20 の数字を入れてください（擁壁の高さ m）", true); return; } H.gl.yw = H.gl.yw || {}; H.gl.yw[sel] = Math.round(v * 100) / 100; H.gl.yoheki = ""; msg(""); }
        else if (tab === "gl" && selC >= 0){ var v2 = num(String(inp.value).replace(/[−ー―]/g, "-")); if (!(Math.abs(v2) <= 20000)){ msg("数字を入れてください（低い時は −200 のように）", true); return; } H.gl.cor = H.gl.cor || []; H.gl.cor[selC] = Math.round(v2); msg(""); } render(); warn(); });
      if (inp) inp.addEventListener("keydown", function(e){ if (e.key === "Enter" && b){ e.preventDefault(); b.click(); } });
      var x = pan.querySelector(".hzRst"); if (x) x.addEventListener("click", function(){ H.len[sel] = null; render(); });
      x = pan.querySelector(".hzRot"); if (x) x.addEventListener("click", function(){ H.bld.e = M.B.e; H.bld.q = (M.B.q + 1) % 4; H.bld.x = M.B.x; H.bld.y = M.B.y; render(); warn(); });
      x = pan.querySelector(".hzAl"); if (x) x.addEventListener("click", function(){ H.bld.e = (M.B.e + 1) % M.n; H.bld.q = M.B.q; H.bld.x = M.B.x; H.bld.y = M.B.y; render(); warn(); });
      x = pan.querySelector(".hzCen"); if (x) x.addEventListener("click", function(){ H.bld.x = 0; H.bld.y = 0; H.bld.e = M.B.e; H.bld.q = M.B.q; render(); warn(); });
      Array.prototype.forEach.call(pan.querySelectorAll(".hzW"), function(wb){ wb.addEventListener("click", function(){ H.roads[sel] = {w: +wb.dataset.w, kind: (H.roads[sel] && H.roads[sel].kind) || RKIND[5]}; render(); }); });
      var kd = pan.querySelector(".hzKind"); if (kd) kd.addEventListener("change", function(){ if (H.roads[sel]) H.roads[sel].kind = kd.value; });
      x = pan.querySelector(".hzNo"); if (x) x.addEventListener("click", function(){ delete H.roads[sel]; render(); });
      Array.prototype.forEach.call(pan.querySelectorAll(".hzYw"), function(yb){ yb.addEventListener("click", function(){ H.gl.yw = H.gl.yw || {}; if (+yb.dataset.h > 0) H.gl.yw[sel] = +yb.dataset.h; else delete H.gl.yw[sel]; H.gl.yoheki = ""; render(); }); });
      Array.prototype.forEach.call(pan.querySelectorAll(".hzCh"), function(cb){ cb.addEventListener("click", function(){ H.gl.cor = H.gl.cor || []; H.gl.cor[selC] = +cb.dataset.v; render(); }); });
      x = pan.querySelector(".hzBack"); if (x) x.addEventListener("click", function(){ sel = -1; selC = -1; render(); }); };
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
    /* CAD-1076・1080：［高さ・排水］のえらぶ所（図の下・2列）。えらぶだけ（数字は、よくある高さから。ほかの数字も入れられる）。えらぶと、上の図がすぐ変わる */
    var glInfo = function(){ var c = form.querySelector(".hzInfo"); if (!c || !M) return; var t = M.hts ? "建物の高さ：最高 " + M.hts.top.toFixed(3) + "m・軒 " + M.hts.eave.toFixed(3) + "m" + (M.hts.kata ? "（片流れは高い側の軒）" : "") : "建物の高さは、屋根を決めると出ます";
      if (!M.roads.length) t += '<br><span class="ng">道路がまだです（［道路］のタブで、接する辺を押す）。排水の線は、道路を決めると描けます</span>';
      else if (M.route && M.route.cross) t += '<br><span class="ng">排水の線の一部が、敷地の外を通っています。線は目安なので、設備の図で直してください</span>';
      if (M.gl.diff > 0 && M.gl.cor.some(function(v){ return v === null; })) t += "<br>図の角の札「高さ？」を押して、角の高さを入れます";
      c.innerHTML = t; };
    var glForm = function(){ var G = H.gl, D = H.drain, has = function(v){ return v !== null && v !== undefined && v !== ""; }, gv = has(G.road) ? String(Math.round(+G.road)) : "", inL = GLS.map(String).indexOf(gv) >= 0, other = gv !== "" && !inL;
      var opt = function(a, v){ return '<option value="">（まだ）</option>' + a.map(function(o){ return '<option value="' + esc(o) + '"' + (String(v) === String(o) ? " selected" : "") + ">" + esc(o) + "</option>"; }).join(""); };
      M = model(H); var dfv = !has(G.diff) ? "" : (+G.diff === 0 ? "0" : "1");
      form.innerHTML = '<div class="hzG2"><label>設計GL（道路の中心より）<select class="hzGlSel"><option value="">（まだ）</option>' + GLS.map(function(v){ return '<option value="' + v + '"' + (gv === String(v) ? " selected" : "") + ">" + (v === 0 ? "同じ高さ（±0）" : v > 0 ? v + "mm 高い" : (-v) + "mm 低い") + "</option>"; }).join("") + '<option value="x"' + (other ? " selected" : "") + '>ほかの数字を入れる</option></select></label>'
        + '<label>敷地の中の高低差<select class="hzDfSel"><option value="">（まだ）</option><option value="0"' + (dfv === "0" ? " selected" : "") + '>ほぼ平ら</option><option value="1"' + (dfv === "1" ? " selected" : "") + ">ある（角を押す）</option></select></label>"
        + '<label class="hzGlX wide" style="display:' + (other ? "" : "none") + '">設計GL：何mm 高いか（低い時は −200 のように）<input type="text" inputmode="text" class="hzGlIn" value="' + (other ? gv : "") + '"></label>'
        + '<label>汚水・雑排水の行き先<select data-d="osui">' + opt(OSUI, D.osui) + '</select></label><label>雨水の行き先<select data-d="usui">' + opt(USUI, D.usui) + "</select></label>"
        + ((M && M.roads.length > 1) ? '<label class="wide">排水を出す道路<select class="hzDrSel">' + M.roads.map(function(sd){ return '<option value="' + sd.i + '"' + ((M.route ? M.route.side === sd : M.drain.road === sd.i) ? " selected" : "") + ">" + sd.dir + "側の道路（幅" + sd.road.w + "m）</option>"; }).join("") + "</select></label>" : "")
        + '</div><div class="hzInfo"></div>';
      var gs = form.querySelector(".hzGlSel"), gx = form.querySelector(".hzGlX"), gi = form.querySelector(".hzGlIn");
      gs.addEventListener("change", function(){ if (gs.value === "x"){ gx.style.display = ""; var v0 = num(String(gi.value).replace(/[−ー―]/g, "-")); H.gl.road = isFinite(v0) ? Math.round(v0) : null; } else { gx.style.display = "none"; H.gl.road = gs.value === "" ? null : +gs.value; } render(); });
      gi.addEventListener("input", function(){ var v = num(String(gi.value).replace(/[−ー―]/g, "-")); H.gl.road = (isFinite(v) && Math.abs(v) <= 20000) ? Math.round(v) : null; render(); });
      form.querySelector(".hzDfSel").addEventListener("change", function(e){ H.gl.diff = e.target.value === "" ? null : (e.target.value === "0" ? 0 : Math.max(1, +H.gl.diff || 0)); render(); });
      Array.prototype.forEach.call(form.querySelectorAll("select[data-d]"), function(sl){ sl.addEventListener("change", function(){ H.drain[sl.dataset.d] = sl.value; render(); }); });
      var ds = form.querySelector(".hzDrSel"); if (ds) ds.addEventListener("change", function(){ H.drain.road = +ds.value; render(); }); };
    var setTab = function(t){ tab = t; sel = -1; selF = -1; selC = -1; Array.prototype.forEach.call(el.querySelectorAll(".hzTabs button"), function(b){ b.classList.toggle("on", b.dataset.t === t); }); view.style.display = t === "zone" ? "none" : ""; form.style.display = (t === "zone" || t === "gl") ? "" : "none"; form.classList.toggle("gl", t === "gl"); msg("");
      if (t === "zone"){ pan.style.display = "none"; zone(); } else { if (t === "gl") glForm(); render(); warn(); } };
    Array.prototype.forEach.call(el.querySelectorAll(".hzTabs button"), function(b){ b.addEventListener("click", function(){ setTab(b.dataset.t); }); });
    /* 指：数字の札＝えらぶ／辺のそば＝辺をえらぶ／建物の上から引く＝建物を動かす */
    var drag = null;
    view.addEventListener("pointerdown", function(e){ if (!M || !T) return; var rc = view.getBoundingClientRect(), mx = e.clientX - rc.left, my = e.clientY - rc.top, g = e.target.closest ? e.target.closest(".hzSide,.hzFace,.hzCor") : null;
      if (g){ var i = +g.getAttribute("data-i"); if (g.classList.contains("hzFace")){ selF = selF === i ? -1 : i; } else if (g.classList.contains("hzCor")){ selC = selC === i ? -1 : i; sel = -1; } else { sel = sel === i ? -1 : i; selC = -1; if (tab === "road" && sel >= 0 && !H.roads[sel]) H.roads[sel] = {w: 4, kind: RKIND[5]}; } render(); e.preventDefault(); return; }
      if (tab === "bld" && M.B){ var px = (mx - view.clientWidth / 2), py = (my - view.clientHeight / 2), c0 = T.X([M.B.x, M.B.y]); var inB = inPoly(M.B.poly.map(T.X), mx, my); if (inB){ try { view.setPointerCapture(e.pointerId); } catch(x){} drag = {x: mx, y: my, bx: M.B.x, by: M.B.y}; selF = -1; e.preventDefault(); return; } }
      if (tab === "lot" || tab === "road" || tab === "gl"){ var bi = -1, bd = 26; M.sides.forEach(function(sd){ var a = T.X(sd.a), b = T.X(sd.b), dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((mx - a[0]) * dx + (my - a[1]) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(mx - a[0] - dx * u, my - a[1] - dy * u); if (d < bd){ bd = d; bi = sd.i; } });
        if (bi >= 0){ sel = sel === bi ? -1 : bi; selC = -1; if (tab === "road" && sel >= 0 && !H.roads[sel]) H.roads[sel] = {w: 4, kind: RKIND[5]}; render(); } e.preventDefault(); } });
    view.addEventListener("pointermove", function(e){ if (!drag) return; var rc = view.getBoundingClientRect(), mx = e.clientX - rc.left, my = e.clientY - rc.top; H.bld.x = Math.round((drag.bx + (mx - drag.x) / T.vs) * 100) / 100; H.bld.y = Math.round((drag.by + (my - drag.y) / T.vs) * 100) / 100; H.bld.e = M.B.e; H.bld.q = M.B.q; render(); warn(); });
    var up = function(){ drag = null; }; view.addEventListener("pointerup", up); view.addEventListener("pointercancel", up);
    var close = function(){ window.removeEventListener("resize", render); el.remove(); };
    q(".hzClose").addEventListener("click", close);
    q(".hzOk").addEventListener("click", function(){ var Mx = model(H), out = {ok: 1, n: H.n, len: [], bld: Mx.B ? {x: Math.round(Mx.B.x * 100) / 100, y: Math.round(Mx.B.y * 100) / 100, e: Mx.B.e, q: Mx.B.q} : {}, roads: {}, zone: H.zone, area: H.area > 0 ? H.area : null, gl: {road: Mx.gl.road, diff: Mx.gl.diff, yoheki: Mx.gl.yoheki, cor: Mx.gl.cor, yw: Mx.gl.yw}, drain: {osui: Mx.drain.osui, usui: Mx.drain.usui, road: Mx.drain.road}}; for (var i = 0; i < H.n; i++) out.len.push(H.len[i] > 0 ? H.len[i] : null); Object.keys(H.roads).forEach(function(k){ if (+k < H.n && H.roads[k]) out.roads[k] = H.roads[k]; });
      try { S.haichi = out; save(); } catch(e){} close(); try { var box = document.getElementById("dz411"); if (box && box.style.display !== "none" && typeof dzOpen411 === "function") dzOpen411(); } catch(e){} });
    window.addEventListener("resize", render); try { if (window.ResizeObserver){ var ro = new ResizeObserver(function(){ if (document.body.contains(el)){ if (tab !== "zone") render(); } else ro.disconnect(); }); ro.observe(view); } } catch(e){}
    setTab("lot");
  }
  /* 図面集の一番上の列に「配置図を作る／直す」 */
  function bar(box){ try { var row = box && box.querySelector(".fkAdd906"); if (!row) return; var oldB = row.querySelector(".hzOpen909"), oldS = row.querySelector(".hzHint909"); if (oldB) oldB.remove(); if (oldS) oldS.remove(); var f = fk(); if (!f) return;
      if (f.lot){ css(); var b = document.createElement("button"); b.type = "button"; b.className = "hzOpen909"; b.textContent = on() ? "配置図を直す" : "＋ 配置図を作る"; b.addEventListener("click", function(){ open(); }); row.insertBefore(b, row.querySelector("span")); }
      else { var s = document.createElement("span"); s.className = "hzHint909"; s.textContent = "　配置図は、場所を変える画面で「敷地を囲む」と作れます"; row.appendChild(s); } } catch(e){} }
  try { if (window.FUKIN906 && !FUKIN906.__hz909){ var bar0 = FUKIN906.bar; FUKIN906.bar = function(box){ bar0(box); bar(box); }; FUKIN906.__hz909 = 1; } } catch(e){}
  return {on: on, draw: draw, notes: notes, open: open, model: model, _adjust: adjust, _area: area, _route: route, _heights: heights};
})();
