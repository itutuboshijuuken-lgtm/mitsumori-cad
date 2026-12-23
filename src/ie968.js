// @block ie968
/* ===== CAD-968：家全体の骨組み（翔伍 12/07「部屋の床の3Dを家全体でも」「部屋を押したらその部屋の③へ」「床だけでなく天井・壁の下地も」）=====
   ・入口：完成図の［骨組み］／部屋の仕上げの③の下の［🏠 家全体の骨組みで見る］
   ・床＝基礎・土台・大引（長手・@910）・束（@910）・根太（大引と直角・@303）／壁＝柱（端・1820ごと・窓の両脇）・間柱（@455）・窓台・まぐさ・桁
     天井＝縁・野縁（短手・@303）・野縁受け（@910）・吊木（@910）。翔伍の決まり（floor-framing・ceiling-framing）と同じ向きとピッチ
   ・部屋は roomsCalc の升目から作る（L字の部屋もそのまま）。窓・ドアは S.sashes（測った窓の下の高さ MS966 も使う）
   ・部屋を押す → その部屋の仕上げ（roomFinSheet）を開いて「③ どこからやり直す？」へ。閉じたら家の骨組みに戻る
   ・部屋で「○○から」を選んでいたら、はがす所を赤で出す（RR959 の rr.sel と同じ並び）
   ・CAD-971：2階建なら2階も重ねる。2階の床＝胴差（1階の壁の上・せい S.dosa）と2階床梁（105×胴差のせい・910ごと・短手に飛ばす）＋剛床（FL まで40）。
     2階の壁・天井は1階と同じ決まり。［1F］［2F］で出し分け。2階の部屋を押すと2階に切り替えて、その部屋の③へ */
(function(){
  "use strict";
  if (window.IE968) return;
  var ORD = ["fin", "ply", "neda", "obiki", "tsuka"];
  var COL = {kiso: 0xc4c7cb, gnd: 0xd8cfbf, dodai: 0xa8b48e, obiki: 0xc9a06a, tsuka: 0x9aa3ad, neda: 0xe2c08f, hashira: 0xdcb784, ma: 0xe9cfa3, keta: 0xc49a63, ten: 0xead7b3, uke: 0xd8bd8e, tsuri: 0xcfae7d, doma: 0xb9bcc0, rm: 0xff6b6b};
  var SHOW = {yuka: true, kabe: true, ten: true}, FLS = {}, P = null, C = null;
  var $ = function(i){ return document.getElementById(i); };
  function mk(tag, css, html){ var e = document.createElement(tag); if (css) e.style.cssText = css; if (html != null) e.innerHTML = html; return e; }
  function loadThree(){
    if (window.THREE) return Promise.resolve(true);
    return new Promise(function(res){ setTimeout(function(){
      try { var bin = atob($("threeSrc254").textContent.replace(/\s+/g, "")), by = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) by[i] = bin.charCodeAt(i); var sc = document.createElement("script"); sc.textContent = new TextDecoder("utf-8").decode(by); document.head.appendChild(sc); } catch(e){}
      res(!!window.THREE);
    }, 20); });
  }
  function sillOf(sa){ var m = (typeof MS966 === "function") ? MS966(sa) : null; if (m != null) return m; return (/玄関|勝手口|室内ドア|クローゼット|開口|掃き出し/.test(String(sa.cat || ""))) ? 0 : Math.max(0, 2030 - (+sa.h || 0)); }
  function nm(r){ try { return (typeof roomDispNm366 === "function" && roomDispNm366(r)) || r.label || "部屋"; } catch(e){ return r.label || "部屋"; } }

  /* ---------- 骨組みを集める（mm・図面の座標） ---------- */
  function collect(){
    var p = pts(), W = [];
    p.forEach(function(a, i){ var b = p[(i + 1) % p.length]; W.push({a: a, b: b, h: {t: "e", i: i}}); });
    (S.parts2D || []).forEach(function(q, i){ if (!q) return; try { if (typeof pState === "function" && pState(q) === "remove") return; } catch(e){} if (Math.hypot(q.x2 - q.x1, q.y2 - q.y1) >= 100) W.push({a: [q.x1, q.y1], b: [q.x2, q.y2], h: {t: "p", i: i}}); });
    W.forEach(function(w){
      w.L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
      w.op = (S.sashes || []).filter(function(sa){ return sa && sa.drawn !== false && sa.host && sa.host.t === w.h.t && sa.host.i === w.h.i && +sa.w > 0; })
        .map(function(sa){ var s0 = Math.max(0, +sa.pos || 0), sl = sillOf(sa); return {s0: s0, s1: Math.min(w.L, s0 + (+sa.w)), sill: sl, head: sl + (+sa.h || 2030)}; });
    });
    return {W: W, R: roomsCalc(), O: p[0] || [0, 0]};
  }
  /* 部屋の中の、x（または y）一定の線の上の区間（升目で見る） */
  function spans(R, r, alongX, k){
    var b = R.b, st = R.st, out = [], cur = null, n = alongX ? R.NX : R.NY;
    var fix = Math.floor(((alongX ? k - b.y0 : k - b.x0)) / st); if (fix < 0 || fix >= (alongX ? R.NY : R.NX)) return out;
    for (var t = 0; t <= n; t++){
      var ok = t < n && R.comp[alongX ? fix * R.NX + t : t * R.NX + fix] === r.cid, v = (alongX ? b.x0 : b.y0) + t * st;
      if (ok && !cur) cur = [v, v]; if (ok) cur[1] = v + st; if (!ok && cur){ out.push(cur); cur = null; }
    }
    return out;
  }
  function bbox(R, r){ var i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1; r.cells.forEach(function(c){ var i = c % R.NX, j = (c - i) / R.NX; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; }); return {x0: R.b.x0 + i0 * R.st, x1: R.b.x0 + (i1 + 1) * R.st, y0: R.b.y0 + j0 * R.st, y1: R.b.y0 + (j1 + 1) * R.st, full: r.cells.length >= 0.97 * (i1 - i0 + 1) * (j1 - j0 + 1)}; }
  function grid(o, lo, hi, step, edge){ var a = [], k0 = Math.ceil((lo + edge - o) / step), k1 = Math.floor((hi - edge - o) / step); for (var k = k0; k <= k1; k++) a.push(o + k * step); return a; }

  /* ---------- 立体を作る ---------- */
  function multi(){ return Array.isArray(S.fl) && S.fl.length > 1; }
  /* 階ごとに S を入れ替えて読む（見積の計算と同じ flSnap／flLoad。最後に必ず今の階に戻す） */
  function eachFloor(fn){
    if (!multi()){ fn(0, 1); return; }
    var keep = flSnap(), cur = S.fi, n = S.fl.length;
    try { for (var i = 0; i < n; i++){ flLoad(i === cur ? keep : S.fl[i].snap); fn(i, n); } } finally { flLoad(keep); }
  }
  function build(){
    var T = C.T, G = {yuka: new T.Group(), kabe: new T.Group(), ten: new T.Group(), f: []}, xs = [], ys = [], has = [];
    eachFloor(function(i){ has[i] = !!(S.edges && S.edges.length); if (has[i]) pts().forEach(function(q){ xs.push(q[0]); ys.push(q[1]); }); });
    if (!xs.length) throw new Error("no outline");
    var cx = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, cy = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
    C.cx = cx; C.cy = cy; C.span = Math.max(Math.max.apply(null, xs) - Math.min.apply(null, xs), Math.max.apply(null, ys) - Math.min.apply(null, ys), 3000);
    (C.kts || []).forEach(function(k){ try { KT980.dispose(k); } catch(e){} }); C.kts = [];
    C.mats = {}; C.tags = []; C.fz = []; C.fn = [];
    var dz = 0, dosa = +S.dosa || 240;
    eachFloor(function(i, n){
      C.fz[i] = dz; C.fn[i] = (multi() && S.fl[i] && S.fl[i].name) || ((i + 1) + "階");
      var ch = +S.ch || 2400, zb = ch + Math.max(+S.fuko || 100, 330), up = false;
      for (var j = i + 1; j < n; j++) if (has[j]) up = true;
      var F = {yuka: new T.Group(), kabe: new T.Group(), ten: new T.Group()}; G.f[i] = F;
      ["yuka", "kabe", "ten"].forEach(function(k){ G[k].add(F[k]); });
      var KG = null;
      if (has[i] && window.KT980){   /* CAD-980：骨組みは図面集・見積と同じ所から（柱・間柱＝framePos、基礎・床組＝KOZO.kiso、筋交い＝耐力壁、2階の梁＝KOZO.build）。歩く立体の工程のつまみと同じ物 */
        try { KG = KT980.build(C.T, {fi: i, up: up, gl: ZK0, red: redAt, skipUp: true}); } catch(e){ KG = null; try { console.warn("[CAD-980]", e); } catch(x){} }
        if (KG){ C.kts.push(KG); var at = function(g){ g.position.set(-cx / 1000, dz / 1000, -cy / 1000); return g; };
          F.yuka.add(at(KG.kiso)); F.yuka.add(at(KG.yuka)); F.kabe.add(at(KG.hone)); F.ten.add(at(KG.ten)); F.ten.add(at(KG.koya));   /* 小屋組（小屋梁・束・母屋・棟木・隅木・垂木）は［天井］と一緒に出し分け */ tagsFor(i, dz, cx, cy); }
      }
      if (has[i] && !KG) floorParts(F, i, dz, zb, up, dosa, cx, cy);
      dz += step1208(up, !!KG);   /* 次の階の FL（step1208） */
    });
    C.top = dz;
    /* CAD-977（翔伍 12/08「めちゃくちゃ重たい」）：同じ色の部材を1つにまとめて描く（2階建で数千本→色の数だけ）。形・色・押す所は同じ */
    ["yuka", "kabe", "ten"].forEach(function(k){ pack(G[k]); G.f.forEach(function(F){ if (F) pack(F[k]); }); });
    return G;
  }
  /* CAD-1208・1209：次の階の FL までの高さ（階の重ね方）。上に階がある時＝階の高さの正本 kaidaka1208。いちばん上の階は今まで通り（画面の高さを決めるだけ） */
  function step1208(up, kg){ if (up){ try { if (typeof kaidaka1208 === "function"){ var v = kaidaka1208(); if (v > 1500) return v; } } catch(e){} }   /* CAD-1208：上に階がある時は、階の高さの正本（前は 天井高＋330＋150＋40＝2,920 で、柱が梁に届かなかった） */
    var ch = +S.ch || 2400, zb = ch + Math.max(+S.fuko || 100, 330), dosa = +S.dosa || 240; return zb + (up ? (kg ? 150 : dosa) : 180) + 40; }
  /* 各階の床の高さ（1階＝0）。骨組みの画面を開いていなくても出せる */
  function fz1208(){ var out = [], has = [], dz = 0; eachFloor(function(i){ has[i] = !!(S.edges && S.edges.length); }); eachFloor(function(i, n){ out[i] = dz; var up = false; for (var j = i + 1; j < n; j++) if (has[j]) up = true; dz += step1208(up, !!window.KT980); }); return out; }
  var ZK0 = -450;
  /* CAD-980：はがす所（部屋の「○○から」）を赤に。kind＝neda／obiki／tsuka。今読み込んでいる階の部屋で見る */
  function redAt(kind, x, y){ var r = null; try { r = roomAt(x, y); } catch(e){} if (!r) return false; var e = null; try { e = roomFinOf(r); } catch(x2){} var rr = e && e.rr, si = rr && rr.sel ? ORD.indexOf(rr.sel) : -1; return kind === "neda" ? si >= 2 : kind === "obiki" ? si >= 3 : kind === "tsuka" ? si >= 4 : false; }
  function tagsFor(fi, dz, cx, cy){ var T = C.T, R = null; try { R = roomsCalc(); } catch(e){ return; }
    R.rooms.forEach(function(r){ var e = null; try { e = roomFinOf(r); } catch(x){} var rr = e && e.rr, si = rr && rr.sel ? ORD.indexOf(rr.sel) : -1, sh = ""; try { sh = (window.RR959 && e) ? RR959.short(e) : ""; } catch(x){}
      C.tags.push({text: nm(r) + (sh && sh !== "工事なし" ? "・" + sh : ""), p: new T.Vector3((r.p[0] - cx) / 1000, (dz + 60) / 1000, (r.p[1] - cy) / 1000), on: si >= 0 || (sh && sh !== "工事なし"), fi: fi}); });
  }
  function floorParts(G, fi, dz, zb, up, dosa, cx, cy){
    var T = C.T, D = collect(), R = D.R, O = D.O, ch = +S.ch || 2400, low = fi === 0, ZD = low ? -69 : -40, ZK = -450, TOP = up ? dosa : 180;   /* 1階：土台の天＝床から69下（根太45＋合板12＋仕上げ12）／2階：胴差の天＝床から40下（剛床28＋仕上げ12） */
    var p = pts(), xs = p.map(function(q){ return q[0]; }), ys = p.map(function(q){ return q[1]; });
    var M = C.mats, mat = function(c, op){ var k = c + "|" + (op || 1); if (!M[k]) M[k] = new T.MeshStandardMaterial({color: c, roughness: 0.85, metalness: 0, transparent: !!op && op < 1, opacity: op || 1}); return M[k]; };
    var bx = function(g, x0, x1, y0, y1, z0, z1, c, op){ z0 += dz; z1 += dz; var m = new T.Mesh(C.UG, mat(c, op)); m.scale.set(Math.max(1, Math.abs(x1 - x0)) / 1000, Math.max(1, z1 - z0) / 1000, Math.max(1, Math.abs(y1 - y0)) / 1000); m.position.set(((x0 + x1) / 2 - cx) / 1000, (z0 + z1) / 2000, ((y0 + y1) / 2 - cy) / 1000); g.add(m); return m; };
    var bm = function(g, a, b, w, z0, z1, c){ z0 += dz; z1 += dz; var L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) return; var m = new T.Mesh(C.UG, mat(c)); m.scale.set(L / 1000, (z1 - z0) / 1000, w / 1000); m.position.set(((a[0] + b[0]) / 2 - cx) / 1000, (z0 + z1) / 2000, ((a[1] + b[1]) / 2 - cy) / 1000); m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); g.add(m); };
    /* 地面 */
    if (low) bx(G.yuka, Math.min.apply(null, xs) - 600, Math.max.apply(null, xs) + 600, Math.min.apply(null, ys) - 600, Math.max.apply(null, ys) + 600, ZK - 20, ZK, COL.gnd, 0.55);
    /* 壁：基礎・土台・柱・間柱・窓台・まぐさ・桁 */
    var postSeen = {};
    D.W.forEach(function(w){
      if (w.L < 1) return;
      var u = [(w.b[0] - w.a[0]) / w.L, (w.b[1] - w.a[1]) / w.L], at = function(t){ return [w.a[0] + u[0] * t, w.a[1] + u[1] * t]; };
      if (low){ bm(G.yuka, w.a, w.b, 150, ZK, ZD - 105, COL.kiso); bm(G.yuka, w.a, w.b, 105, ZD - 105, ZD, COL.dodai); }
      bm(G.kabe, w.a, w.b, 105, zb, zb + TOP, COL.keta);   /* 上に階がある時は胴差（せい S.dosa） */
      var posts = [0, w.L];
      for (var t = 1820; t < w.L - 455; t += 1820) posts.push(t);
      w.op.forEach(function(o){ posts.push(Math.max(0, o.s0 - 53), Math.min(w.L, o.s1 + 53)); });
      posts.sort(function(a, b){ return a - b; });
      var P2 = []; posts.forEach(function(t){ if (!P2.length || t - P2[P2.length - 1] > 160) P2.push(t); });
      P2.forEach(function(t){ var q = at(t), k = Math.round(q[0] / 20) + "," + Math.round(q[1] / 20); if (postSeen[k]) return; postSeen[k] = 1; bm(G.kabe, [q[0] - u[0] * 52, q[1] - u[1] * 52], [q[0] + u[0] * 52, q[1] + u[1] * 52], 105, ZD, zb, COL.hashira); });
      var inOp = function(t){ for (var i = 0; i < w.op.length; i++) if (t > w.op[i].s0 && t < w.op[i].s1) return w.op[i]; return null; };
      for (var s = 455; s < w.L - 100; s += 455){
        if (P2.some(function(t){ return Math.abs(t - s) < 150; })) continue;
        var q = at(s), a0 = [q[0] - u[0] * 15, q[1] - u[1] * 15], b0 = [q[0] + u[0] * 15, q[1] + u[1] * 15], o = inOp(s);
        if (!o) bm(G.kabe, a0, b0, 105, ZD, zb, COL.ma);
        else { if (o.sill > 50) bm(G.kabe, a0, b0, 105, ZD, o.sill - 45, COL.ma); if (o.head + 105 < zb - 30) bm(G.kabe, a0, b0, 105, o.head + 105, zb, COL.ma); }
      }
      w.op.forEach(function(o){ var a1 = at(o.s0), b1 = at(o.s1); if (o.sill > 50) bm(G.kabe, a1, b1, 105, o.sill - 45, o.sill, COL.uke); if (o.head < zb - 60) bm(G.kabe, a1, b1, 105, o.head, Math.min(zb, o.head + 105), COL.uke); });
    });
    /* 部屋ごとの床・天井 */
    /* 名札は build でまとめて（階ごとに消さない） */
    R.rooms.forEach(function(r){
      var bb = bbox(R, r), lx = bb.x1 - bb.x0 >= bb.y1 - bb.y0;   /* 大引・野縁受けは長手に流す */
      var e = null; try { e = roomFinOf(r); } catch(x){}
      var rr = e && e.rr, si = rr && rr.sel ? ORD.indexOf(rr.sel) : -1, doma = !!(rr && rr.now === "doma") || (e && e.cur === "dobuki");
      var cN = si >= 2 ? COL.rm : COL.neda, cO = si >= 3 ? COL.rm : COL.obiki, cT = si >= 4 ? COL.rm : COL.tsuka;
      var A = lx ? "y" : "x", B0 = lx ? bb.y0 : bb.x0, B1 = lx ? bb.y1 : bb.x1, oA = lx ? O[1] : O[0], oB = lx ? O[0] : O[1];
      var seg = function(g, fixed, lo, hi, w, z0, z1, c){ if (lx) bx(g, lo, hi, fixed - w / 2, fixed + w / 2, z0, z1, c); else bx(g, fixed - w / 2, fixed + w / 2, lo, hi, z0, z1, c); };
      var segX = function(g, fixed, lo, hi, w, z0, z1, c){ if (lx) bx(g, fixed - w / 2, fixed + w / 2, lo, hi, z0, z1, c); else bx(g, lo, hi, fixed - w / 2, fixed + w / 2, z0, z1, c); };
      if (!low){
        /* 2階の床：2階床梁（105×胴差のせい）を短手に飛ばし、長手に910ごと */
        grid(oB, lx ? bb.x0 : bb.y0, lx ? bb.x1 : bb.y1, 910, 120).forEach(function(k){
          spans(R, r, !lx, k).forEach(function(s){ if (s[1] - s[0] < 300) return; segX(G.yuka, k, s[0], s[1], 105, ZD - dosa, ZD, COL.keta); });
        });
      }
      else if (doma){ r.cells.length && spans2(R, r).forEach(function(s){ bx(G.yuka, s[0], s[1], s[2], s[3], -150, -40, COL.doma); }); }
      else {
        /* 大引（長手）＠910・束＠910 */
        grid(oA, B0, B1, 910, 120).forEach(function(k){
          spans(R, r, lx, k).forEach(function(s){
            var lo = s[0] + 75, hi = s[1] - 75; if (hi - lo < 300) return;
            seg(G.yuka, k, lo, hi, 90, ZD - 90, ZD, cO);
            grid(oB, lo, hi, 910, 150).forEach(function(t){ if (lx) bx(G.yuka, t - 45, t + 45, k - 45, k + 45, ZK, ZD - 90, cT); else bx(G.yuka, k - 45, k + 45, t - 45, t + 45, ZK, ZD - 90, cT); });
          });
        });
        /* 根太（大引と直角）＠303 */
        grid(oB, lx ? bb.x0 : bb.y0, lx ? bb.x1 : bb.y1, 910 / 3, 100).forEach(function(k){
          spans(R, r, !lx, k).forEach(function(s){ var lo = s[0] + 75, hi = s[1] - 75; if (hi - lo < 200) return; segX(G.yuka, k, lo, hi, 45, ZD, ZD + 45, cN); });
        });
      }
      /* 天井：野縁受け（長手）＠910・吊木＠910・野縁（短手）＠303・縁 */
      grid(oA, B0, B1, 910, 120).forEach(function(k){
        spans(R, r, lx, k).forEach(function(s){
          var lo = s[0] + 120, hi = s[1] - 120; if (hi - lo < 300) return;
          seg(G.ten, k, lo, hi, 45, ch + 40, ch + 80, COL.uke);
          grid(oB, lo, hi, 910, 150).forEach(function(t){ if (lx) bx(G.ten, t - 20, t + 20, k - 22, k + 22, ch + 80, zb, COL.tsuri); else bx(G.ten, k - 22, k + 22, t - 20, t + 20, ch + 80, zb, COL.tsuri); });
        });
      });
      grid(oB, lx ? bb.x0 : bb.y0, lx ? bb.x1 : bb.y1, 910 / 3, 100).forEach(function(k){
        spans(R, r, !lx, k).forEach(function(s){ var lo = s[0] + 120, hi = s[1] - 120; if (hi - lo < 200) return; segX(G.ten, k, lo, hi, 45, ch, ch + 40, COL.ten); });
      });
      if (bb.full){ var i0 = 75, X0 = bb.x0 + i0, X1 = bb.x1 - i0, Y0 = bb.y0 + i0, Y1 = bb.y1 - i0; bx(G.ten, X0, X1, Y0, Y0 + 45, ch, ch + 40, COL.uke); bx(G.ten, X0, X1, Y1 - 45, Y1, ch, ch + 40, COL.uke); bx(G.ten, X0, X0 + 45, Y0 + 45, Y1 - 45, ch, ch + 40, COL.uke); bx(G.ten, X1 - 45, X1, Y0 + 45, Y1 - 45, ch, ch + 40, COL.uke); }
      var sh = ""; try { sh = (window.RR959 && e) ? RR959.short(e) : ""; } catch(x){}
      C.tags.push({text: nm(r) + (sh && sh !== "工事なし" ? "・" + sh : ""), p: new T.Vector3((r.p[0] - cx) / 1000, (dz + 60) / 1000, (r.p[1] - cy) / 1000), on: si >= 0 || (sh && sh !== "工事なし"), fi: fi});
    });
  }
  /* 土間の部屋は升目の行ごとの四角で */
  function spans2(R, r){ var out = [], bb = bbox(R, r); for (var y = bb.y0 + R.st / 2; y < bb.y1; y += R.st * 4){ spans(R, r, true, y).forEach(function(s){ out.push([s[0], s[1], y - R.st / 2, Math.min(bb.y1, y + R.st * 3.5)]); }); } return out; }

  function pack(g){
    var T = C.T, by = {};
    g.children.slice().forEach(function(m){ if (m.isMesh && !m.isInstancedMesh && m.geometry === C.UG){ var k = m.material.uuid; (by[k] = by[k] || []).push(m); } });
    Object.keys(by).forEach(function(k){
      var a = by[k]; if (a.length < 2) return;
      var im = new T.InstancedMesh(C.UG, a[0].material, a.length);
      a.forEach(function(m, j){ m.updateMatrix(); im.setMatrixAt(j, m.matrix); g.remove(m); });
      im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; g.add(im);
    });
  }
  var rq977 = 0;
  function req(){ if (rq977) return; rq977 = requestAnimationFrame(function(){ rq977 = 0; draw(); }); }   /* 指を動かしている間は1コマに1回だけ描く */
  function rebuild(){
    if (!C || !C.R) return;
    if (C.root){ C.scene.remove(C.root); }
    Object.keys(C.mats || {}).forEach(function(k){ try { C.mats[k].dispose(); } catch(e){} });
    var G = null; try { G = build(); } catch(e){ try { console.warn("[CAD-968]", e); } catch(x){} say("骨組みを作れませんでした（外形を描いてから開いてください）"); return; }
    C.G = G; C.root = new C.T.Group(); ["yuka", "kabe", "ten"].forEach(function(k){ G[k].visible = SHOW[k]; C.root.add(G[k]); }); flVis(); C.scene.add(C.root); chips();
    if (!C.V){   /* 家がまるごと入る遠さ（縦長の画面は横が狭いので、横の見える角度で決める） */
      var vf = 35 * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * (C.cam.aspect || 0.6)), half = C.span / 1000 * 0.6 + 0.8;
      C.V = {az: 0.65, el: 0.72, d: Math.max(5, Math.max(half, (C.top || 0) / 1000 * 0.7) / Math.tan(Math.min(vf, hf) / 2)), tx: 0, ty: Math.max(0.6, (C.top || 0) / 2000 - 0.4), tz: 0};
    }
    draw();
  }
  function flOn(i){ return FLS[i] !== false; }
  function flVis(){ if (!C || !C.G || !C.G.f) return; C.G.f.forEach(function(F, i){ ["yuka", "kabe", "ten"].forEach(function(k){ F[k].visible = flOn(i); }); }); }
  function placeCam(){ var v = C.V; C.cam.position.set(v.tx + v.d * Math.cos(v.el) * Math.sin(v.az), v.ty + v.d * Math.sin(v.el), v.tz + v.d * Math.cos(v.el) * Math.cos(v.az)); C.cam.lookAt(v.tx, v.ty, v.tz); }
  function draw(){
    if (!C || !C.R || !C.V) return;
    placeCam(); C.R.render(C.scene, C.cam);
    var wrap = $("ie968W"), w = wrap.clientWidth, h = wrap.clientHeight, tb = $("ie968T"); tb.innerHTML = "";
    var placed = [];
    (C.tags || []).filter(function(t){ return flOn(t.fi || 0); }).map(function(t){ var p = t.p.clone().project(C.cam); return {t: t, x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h, z: p.z}; })
      .filter(function(o){ return o.z < 1 && o.x > -40 && o.x < w + 40 && o.y > -10 && o.y < h + 10; }).sort(function(a, b){ return a.y - b.y; }).forEach(function(o){
        var d = mk("div", "position:absolute;padding:2px 7px;border-radius:9px;font-size:12px;font-weight:800;white-space:nowrap;pointer-events:none;box-shadow:0 1px 3px rgba(0,0,0,.18);" + (o.t.on ? "background:#fff1f1;color:#B91C1C;border:1px solid #F3C1C1" : "background:rgba(255,255,255,.92);color:#18202A;border:1px solid #DCE3EB"), "");
        d.textContent = o.t.text; tb.appendChild(d);
        var ww = d.offsetWidth, hh = 20, x = Math.max(2, Math.min(o.x - ww / 2, w - ww - 2)), y = o.y - hh / 2;
        for (var k = 0; k < 3; k++) placed.forEach(function(q){ if (x < q.x + q.w && x + ww > q.x && y < q.y + q.h && y + hh > q.y) y = q.y + q.h + 1; });
        d.style.left = x + "px"; d.style.top = y + "px"; placed.push({x: x, y: y, w: ww, h: hh});
      });
  }
  function resize(){ if (!C || !C.R) return; var wrap = $("ie968W"), w = wrap.clientWidth || 320, h = wrap.clientHeight || 400; C.R.setSize(w, h); C.cam.aspect = w / h; C.cam.updateProjectionMatrix(); draw(); }
  /* 上の題（1F・見積即答CAD）の下から出す（測って描くと同じ） */
  function place(){
    if (!P) return; var hb = 0;
    try { var hd = document.querySelector("header.top"), hr = hd ? hd.getBoundingClientRect() : null; if (hr && hr.height > 0 && getComputedStyle(hd).visibility !== "hidden") hb = Math.max(0, Math.round(hr.bottom)); } catch(e){}
    var t = hb + "px"; if (P.style.top !== t){ P.style.top = t; setTimeout(resize, 0); }
  }
  function say(t){ var m = $("ie968Say"); if (m){ m.textContent = t || ""; m.style.display = t ? "" : "none"; } }

  /* ---------- 押す：床の高さで当たった所の部屋 ---------- */
  /* 見えている階の上から順に、その階の床の高さで当てる。返り値 {fi, x, y}（図面の mm） */
  function roomAtPx(cx, cy){
    var T = C.T, b = C.R.domElement.getBoundingClientRect(), v = new T.Vector2((cx - b.left) / b.width * 2 - 1, -((cy - b.top) / b.height) * 2 + 1), rc = new T.Raycaster(), hit = null;
    rc.setFromCamera(v, C.cam);
    var F = (C.fz && C.fz.length) ? C.fz : [0], keep = multi() ? flSnap() : null, cur = multi() ? S.fi : 0;
    try {
      for (var i = F.length - 1; i >= 0 && !hit; i--){
        if (!flOn(i)) continue; var pt = new T.Vector3(); if (!rc.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -F[i] / 1000), pt)) continue;
        var x = pt.x * 1000 + C.cx, y = pt.z * 1000 + C.cy;
        if (multi() && i !== cur) flLoad(S.fl[i].snap);
        var r = null; try { r = roomAt(x, y); } catch(e){}
        if (multi() && i !== cur) flLoad(keep);
        if (r) hit = {fi: i, x: x, y: y};
      }
    } finally { if (keep && S.fi === cur) flLoad(keep); }
    return hit;
  }
  function tapRoom(cx, cy){
    var h = roomAtPx(cx, cy); if (!h){ say("部屋の床を押してください"); setTimeout(function(){ say(""); }, 1400); return; }
    if (multi() && h.fi !== S.fi && typeof flSwitch === "function"){ try { flSwitch(h.fi); } catch(e){} }   /* 2階の部屋は2階に切り替えてから開く */
    var r = null; try { r = roomAt(h.x, h.y); } catch(e){}
    if (r) openRoom(r);
  }
  function openRoom(r){
    if (typeof roomFinSheet !== "function") return;
    P.style.display = "none"; C.away = true;
    try { roomFinSheet(r); } catch(e){ P.style.display = ""; C.away = false; return; }
    setTimeout(function(){ var q3 = document.querySelector("#modal [data-q3]"); if (q3) try { q3.scrollIntoView({block: "start"}); } catch(e){} }, 350);
  }
  function bind(cv){
    var ptr = new Map(), t0 = 0, moved = false, pin = 0, d0 = 0;
    cv.addEventListener("pointerdown", function(e){ try { cv.setPointerCapture(e.pointerId); } catch(x){} ptr.set(e.pointerId, {x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY}); if (ptr.size === 1){ t0 = Date.now(); moved = false; } if (ptr.size === 2){ moved = true; var ab = Array.from(ptr.values()); pin = Math.hypot(ab[0].x - ab[1].x, ab[0].y - ab[1].y); d0 = C.V.d; } });
    cv.addEventListener("pointermove", function(e){
      var p = ptr.get(e.pointerId); if (!p) return; var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (Math.hypot(p.x - p.sx, p.y - p.sy) > 8) moved = true; var v = C.V;
      if (ptr.size === 1 && moved){ v.az -= dx * 0.008; v.el = Math.max(0.08, Math.min(1.52, v.el + dy * 0.006)); req(); }
      else if (ptr.size === 2){ var ab = Array.from(ptr.values()), d = Math.hypot(ab[0].x - ab[1].x, ab[0].y - ab[1].y); if (pin > 0){ v.d = Math.max(1.5, Math.min(60, d0 * pin / d)); req(); } }
    });
    var up = function(e){ if (!ptr.has(e.pointerId)) return; var was = ptr.size; ptr.delete(e.pointerId); if (e.type === "pointerup" && was === 1 && !moved && Date.now() - t0 < 500) tapRoom(e.clientX, e.clientY); };
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    cv.addEventListener("wheel", function(e){ e.preventDefault(); C.V.d = Math.max(1.5, Math.min(60, C.V.d * (1 + e.deltaY * 0.001))); req(); }, {passive: false});
    cv.addEventListener("contextmenu", function(e){ e.preventDefault(); });
  }

  /* ---------- 画面 ---------- */
  var BB = "flex:1 1 0;min-width:0;min-height:44px;border-radius:10px;border:1px solid #DCE3EB;background:#fff;font:inherit;font-size:14px;font-weight:800;color:#18202A";
  function chips(){
    var c = $("ie968C"); if (!c) return; c.innerHTML = "";
    [["yuka", "床"], ["kabe", "壁"], ["ten", "天井"]].forEach(function(it){
      var on = SHOW[it[0]], b = mk("button", BB + (on ? ";border:2px solid #1F9D63;background:#EAF7F0;color:#14532D" : ";color:#8A96A3"), (on ? "✓ " : "") + it[1]); b.type = "button";
      b.onclick = function(){ SHOW[it[0]] = !SHOW[it[0]]; if (C && C.G) C.G[it[0]].visible = SHOW[it[0]]; chips(); draw(); };
      c.appendChild(b);
    });
    if (C && C.fn && C.fn.length > 1) C.fn.forEach(function(n, i){
      var on = flOn(i), b = mk("button", BB + ";flex:0 0 auto;padding:0 10px" + (on ? ";border:2px solid #2563B0;background:#EAF2FB;color:#1E3A8A" : ";color:#8A96A3"), String(n).replace(/^(\d+)階$/, "$1F")); b.type = "button";
      b.onclick = function(){ FLS[i] = !on; flVis(); chips(); draw(); };
      c.appendChild(b);
    });
  }
  function open(){
    if (P){ P.style.display = ""; return; }
    if (!S || !S.edges || !S.edges.length){ try { toast("先に家の外形を描いてください"); } catch(e){} return; }
    P = mk("div", "position:fixed;inset:0;z-index:2147482990;background:#fff;display:flex;flex-direction:column;font-family:inherit;color:#18202A;-webkit-user-select:none;user-select:none");
    P.id = "ie968";
    var top = mk("div", "padding:10px 12px 8px;display:flex;align-items:center;gap:8px;border-bottom:1px solid #DCE3EB");
    top.appendChild(mk("div", "flex:1 1 auto;min-width:0", "<div style='font-size:17px;font-weight:900'>🏠 家の骨組み</div><div style='font-size:12px;color:#5B6673;margin-top:2px'>部屋の床を押すと、その部屋の「③ どこからやり直す？」が開きます</div>"));
    /* CAD-980：いつもの立体（歩く）に、骨組みまでの工程で入る。上の段のつまみで、どんどん着せる・裸にする */
    if (window.RITTAI && RITTAI.open && window.KT980){
      var wb = mk("button", BB + ";flex:0 0 auto;padding:0 12px;border:2px solid #2563B0;color:#1E3A8A;background:#EAF2FB", "🚶 中を歩く"); wb.type = "button";
      wb.onclick = function(){ close(); try { RITTAI.open({step: 2}).then(function(r){ if (r && !r.ok && r.why === "switch-off") open(); }); } catch(e){ open(); } };
      top.appendChild(wb);
    }
    var cb = mk("button", BB + ";flex:0 0 auto;padding:0 14px", "閉じる"); cb.type = "button"; cb.onclick = close; top.appendChild(cb);
    P.appendChild(top);
    var mid = mk("div", "flex:1 1 auto;min-height:0;position:relative;overflow:hidden;touch-action:none;background:linear-gradient(#F6F8FA,#EEF1F4)");   /* CAD-978：指をさっと動かした時にページのスクロールに取られない（部屋の3Dと同じ） */
    mid.id = "ie968W";
    mid.innerHTML = "<div id='ie968T' style='position:absolute;inset:0;pointer-events:none'></div><div id='ie968Say' style='position:absolute;left:10px;right:10px;top:8px;text-align:center;font-size:13px;font-weight:800;color:#B45309;pointer-events:none'>立体を用意しています…</div>";
    P.appendChild(mid);
    var bot = mk("div", "padding:8px 10px calc(env(safe-area-inset-bottom,0px) + 10px);border-top:1px solid #DCE3EB;background:#fff");
    bot.innerHTML = "<div id='ie968C' style='display:flex;gap:8px'></div><div style='display:flex;gap:12px;flex-wrap:wrap;margin-top:6px;font-size:11.5px;color:#5B6673'><span>1本指で回す・2本指で拡大</span><span><i style='display:inline-block;width:10px;height:10px;border-radius:2px;background:#ff6b6b;vertical-align:-1px'></i> はがす（部屋で選んだ所）</span></div>";
    P.appendChild(bot);
    document.body.appendChild(P);
    place(); chips();
    C = {away: false};
    loadThree().then(function(ok){
      if (!P) return;
      if (!ok){ say("この端末では立体が出せません"); return; }
      var T = window.THREE, R = null; C.T = T;
      try { R = new T.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true}); } catch(e){}
      if (!R || !R.getContext()){ say("この端末では立体が出せません"); return; }
      C.R = R; R.setClearColor(0x000000, 0); R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      var wrap = $("ie968W"); wrap.insertBefore(R.domElement, wrap.firstChild); R.domElement.style.display = "block"; R.domElement.style.touchAction = "none";
      C.scene = new T.Scene(); C.cam = new T.PerspectiveCamera(35, 1, 0.05, 200); C.UG = new T.BoxGeometry(1, 1, 1);
      C.scene.add(new T.HemisphereLight(0xffffff, 0xa89f8f, 1.1));
      var s1 = new T.DirectionalLight(0xffffff, 1.0); s1.position.set(6, 12, 8); C.scene.add(s1);
      var s2 = new T.DirectionalLight(0xffffff, 0.35); s2.position.set(-8, 4, -5); C.scene.add(s2);
      bind(R.domElement); say(""); resize(); rebuild();
    });
    C.watch = setInterval(function(){
      if (!P) return; if (P.style.display !== "none") place();
      if (!C.away) return; var md = $("modal");
      if (!md || md.hidden){ C.away = false; P.style.display = ""; rebuild(); resize(); }
    }, 500);
    window.addEventListener("resize", resize);
  }
  function close(){
    if (!P) return;
    try { clearInterval(C.watch); } catch(e){}
    window.removeEventListener("resize", resize);
    try { if (C.R){ C.R.dispose(); if (C.R.forceContextLoss) C.R.forceContextLoss(); } } catch(e){}
    try { P.remove(); } catch(e){} P = null; C = null;
  }
  window.IE968 = {eachFloor: eachFloor, fz: fz1208, open: open, close: close, openRoom: function(r){ if (P && C) openRoom(r); }, state: function(){ return {open: !!P, away: !!(C && C.away), show: SHOW, fz: C && C.fz ? C.fz.slice() : [], fls: FLS, fi: S.fi || 0, tags: C && C.tags ? C.tags.map(function(t){ return t.text; }) : [], n: C && C.root ? (function(){ var n = 0; C.root.traverse(function(o){ if (o.isMesh) n++; }); return n; })() : 0}; }, tapAt: function(x, y){ if (C && C.R) tapRoom(x, y); }, scr: function(x, y, fi){ if (!C || !C.R) return null; var v = new C.T.Vector3((x - C.cx) / 1000, ((C.fz && C.fz[fi || 0]) || 0) / 1000, (y - C.cy) / 1000).project(C.cam), b = C.R.domElement.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; }, view: function(v){ if (C && C.V){ Object.assign(C.V, v); draw(); } }};
})();
