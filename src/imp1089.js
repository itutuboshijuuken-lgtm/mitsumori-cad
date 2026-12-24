// @block imp1089
/* ===== CAD-1089（翔伍 12/13「図面の読み込みまだ改善できる？」「ドアがぬける。階段。もっと正確に」）=====
   図面の写真から作る（CAD-439）で家を入れた「後」の所を、新しい図面（ZUMEN）でちゃんと動くようにする。
   ① 階段の上り口のタップ
      CAD-480 は古い図面（#plan）のタップだけを見ていたので、新しい図面では「上り口をタップ」と出るのに、押しても階段が置かれなかった
      （押すと壁のパネルが開くだけ）。新しい図面の上に透明の板を1枚出して受ける：
      ・タップ＝上り口（置き方は今まで通り CAD-480／747／748 の HB.__stairApply747）
      ・1本指で動かす、2本指で拡大（板の下の図面を動かす）。階段の部屋へ自動で寄り、点線で囲む
      ・［あとで］：AIが読んだ上り口（階段の部屋のふちの開口）があれば、それで仮に置く（階段なしのまま見積に進まないように）
   ② 入口の無い部屋
      AIが扉を読み落とすと、壁で囲まれて入れない部屋ができる。今までは新しい図面で何も出ず、2階と収納は調べてもいなかった。
      読み込んだ後、階ごとに調べて上に札で出す。部屋の名前を押すとその階・その部屋へ寄る。扉を足すと札から消える。
      ［AIに聞き直す文をコピー］：足りない部屋だけを書いた文を作る（AIに貼る → 返ってきた答えを貼り直す）。
   ・調べるのは「その階を開いている時」だけ（ほかの階の記録を一時的に入れ替えたりしない）。
   ・記録（S）の形は変えない。新しい保存キーは無し。古い図面の時は、今まで通り CAD-480 が動く。 */
(function(){
  "use strict";
  if (window.IMP1089) return;
  var Z_OV = 2147483590, Z_TOP = 2147483600;

  /* ---------- 共通 ---------- */
  function zsvg(){ var r = document.getElementById("zumenRoot"); return r ? r.querySelector('svg[aria-label="平面図"]') : null; }
  function zOn(){ try { var sv = zsvg(); if (!(window.ZUMEN && ZUMEN.isOpen && ZUMEN.isOpen() && sv)) return false; var q = sv.getBoundingClientRect(); return q.width > 50 && q.height > 50; } catch(e){ return false; } }
  function toMM(cx, cy){ var sv = zsvg(), m = sv && sv.getScreenCTM(); if (!m) return null; var p = sv.createSVGPoint(); p.x = cx; p.y = cy; p = p.matrixTransform(m.inverse()); return [p.x, p.y]; }
  function toScr(x, y){ var sv = zsvg(), m = sv && sv.getScreenCTM(); if (!m) return null; var p = sv.createSVGPoint(); p.x = x; p.y = y; p = p.matrixTransform(m); return [p.x, p.y]; }
  function pxMM(){ var sv = zsvg(), m = sv && sv.getScreenCTM(); return m ? (Math.hypot(m.a, m.b) || 1) : 1; }
  function say(t){ try { toast(t); } catch(e){} }
  function quiet(fn){ var t0 = window.toast; window.toast = function(){}; try { fn(); } catch(e){} finally { window.toast = t0; } }
  function two(){ return Array.isArray(S.fl) && S.fl.length > 1; }
  function flName(fi){ return (fi + 1) + "階"; }
  function el(tag, css, txt){ var e = document.createElement(tag); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; }
  function esc(t){ return String(t).replace(/[<>&"]/g, ""); }
  function pid(){ try { return (JSON.parse(localStorage.getItem("zochiku-projects-v1") || "{}").cur) || ""; } catch(e){ return ""; } }
  /* 図面を、その四角が見える所へ寄せる（今の縦横の比のまま）。前の見え方を返す */
  function zoomTo(box, pad){
    try { var v = ZUMEN.view(); if (!v || !box) return v || null;
      var a = v[3] / v[2], w = Math.max(box.x1 - box.x0 + pad * 2, (box.y1 - box.y0 + pad * 2) / a, 3200), h = w * a;
      var x = (box.x0 + box.x1) / 2 - w / 2, y = (box.y0 + box.y1) / 2 - h / 2, ex = ZUMEN.ext ? ZUMEN.ext() : null, m = 200;
      if (ex){   /* 図面の外の白い所ばかりを映さない（家の範囲の中に収める） */
        x = (w < ex[2] - ex[0] + 2 * m) ? Math.max(ex[0] - m, Math.min(x, ex[2] + m - w)) : (ex[0] + ex[2]) / 2 - w / 2;
        y = (h < ex[3] - ex[1] + 2 * m) ? Math.max(ex[1] - m, Math.min(y, ex[3] + m - h)) : (ex[1] + ex[3]) / 2 - h / 2; }
      ZUMEN.view([x, y, w, h]); return v;
    } catch(e){ return null; }
  }
  /* 点線の枠（図面の上。触っても何も起きない） */
  function frameFit(fr, box, base){
    var a = toScr(box.x0, box.y0), b = toScr(box.x1, box.y1); if (!a || !b) return;
    fr.style.left = (Math.min(a[0], b[0]) - base[0]) + "px"; fr.style.top = (Math.min(a[1], b[1]) - base[1]) + "px";
    fr.style.width = Math.abs(b[0] - a[0]) + "px"; fr.style.height = Math.abs(b[1] - a[1]) + "px";
  }
  var flashEl = null, flashTm = 0;
  function flash(box){
    if (!box) return; if (flashEl){ flashEl.remove(); clearInterval(flashTm); }
    var fr = flashEl = el("div", "position:fixed;z-index:" + Z_OV + ";border:2px dashed #E8742C;border-radius:3px;background:rgba(232,116,44,.08);pointer-events:none;box-sizing:border-box");
    document.body.appendChild(fr); frameFit(fr, box, [0, 0]);
    var n = 0; flashTm = setInterval(function(){ n++; if (n > 40 || !zOn() || flashEl !== fr){ clearInterval(flashTm); fr.remove(); if (flashEl === fr) flashEl = null; return; } frameFit(fr, box, [0, 0]); }, 100);
  }

  /* ---------- 部屋（今開いている階） ---------- */
  function rmAt(R, x, y){ var i = Math.floor((x - R.b.x0) / R.st), j = Math.floor((y - R.b.y0) / R.st); if (i < 0 || j < 0 || i >= R.NX || j >= R.NY) return null; var c = R.comp[j * R.NX + i]; return c >= 0 ? (R.byCid[c] || null) : null; }
  function rmBox(R, r){ var i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1; r.cells.forEach(function(c){ var i = c % R.NX, j = (c - i) / R.NX; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; }); return {x0: R.b.x0 + i0 * R.st, y0: R.b.y0 + j0 * R.st, x1: R.b.x0 + (i1 + 1) * R.st, y1: R.b.y0 + (j1 + 1) * R.st}; }
  function rmName(r){ try { return (typeof roomDispNm366 === "function" && roomDispNm366(r)) || (typeof roomNm === "function" && roomNm(r)) || ""; } catch(e){ return ""; } }
  var SKIP = /PS|パイプ|吹抜|吹き抜け|バルコニー|ベランダ|テラス|デッキ|ポーチ|床下|小屋裏|ロフト|屋根/;
  var LIVE = /洋室|寝室|LDK|ＬＤＫ|リビング|ダイニング|子供|和室|居間|書斎|フリールーム/;   /* 窓が要る部屋（居室） */
  /* 入口の無い部屋・窓の無い居室・まだの階段。返す物：{fi, kind:"room"|"win"|"stair", name, box, ai:[AIの座標 x,y]} */
  function scanCur(fi){
    var out = []; if (!S || !S.edges || typeof roomsCalc !== "function") return out;
    var R = roomsCalc(), has = {}, win = {}, ext = {}, off = R.st + 80;
    var both = function(m, n, to){ [1, -1].forEach(function(sg){ var r = rmAt(R, m[0] + n[0] * off * sg, m[1] + n[1] * off * sg); if (r) (to || has)[r.cid] = 1; }); };
    /* 扉・開口は入口。窓は入口にならない（窓は win に数える） */
    (S.sashes || []).forEach(function(sa){ try {
      if (!sa.drawn || !sa.host) return; var sg = hostSeg(sa.host); if (!sg) return;
      var a = sg[0], c = sg[1], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, u = [(c[0] - a[0]) / L, (c[1] - a[1]) / L];
      var p0 = Math.max(0, Math.min(sa.pos || 0, L - sa.w)), w = Math.min(sa.w, L);
      both([a[0] + u[0] * (p0 + w / 2), a[1] + u[1] * (p0 + w / 2)], [-u[1], u[0]], (typeOf(sa) === "win" && sa.cat !== "開口") ? win : has);
    } catch(e){} });
    /* 外壁に面している部屋（窓が付けられる部屋） */
    try { var OP = pts(); OP.forEach(function(a, i){ var c = OP[(i + 1) % OP.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 300) return; var u = [(c[0] - a[0]) / L, (c[1] - a[1]) / L];
      for (var d = 200; d < L; d += 200) both([a[0] + u[0] * d, a[1] + u[1] * d], [-u[1], u[0]], ext); }); } catch(e){}
    /* 壁の無い境目（開放）・垂れ壁は通れる */
    (S.parts2D || []).forEach(function(q){ try {
      if (pState(q) === "remove") return; var f = partForm292(q); if (f !== "open" && f !== "tare") return;
      var L = Math.hypot(q.x2 - q.x1, q.y2 - q.y1); if (L < 100) return; var u = [(q.x2 - q.x1) / L, (q.y2 - q.y1) / L];
      for (var d = Math.min(150, L / 2); d < L; d += 250) both([q.x1 + u[0] * d, q.y1 + u[1] * d], [-u[1], u[0]]);
    } catch(e){} });
    var I = window.__imp1089 || null, aiOf = {};
    try { if (I && I.rooms && I.rooms[fi]) I.rooms[fi].forEach(function(rr){ if (!rr || !isFinite(+rr.x) || !isFinite(+rr.y)) return; var r = rmAt(R, +rr.x + I.dx, +rr.y + I.dy); if (r && !aiOf[r.cid]) aiOf[r.cid] = [Math.round(+rr.x), Math.round(+rr.y)]; }); } catch(e){}
    var named = {}; (S.roomNames || []).forEach(function(n){ try { var r = rmAt(R, n.p[0], n.p[1]); if (r) named[r.cid] = 1; } catch(e){} });
    var big = R.rooms.filter(function(r){ return r.area >= 0.4; }); if (big.length < 2) return out;
    /* 階段：1階は階段そのものが無い時、上の階は下り口（階段の部屋の入口）が無い時 */
    var stCid = -1;
    try { var lb = (S.roomNames || []).find(function(r){ return /階段/.test(r.name || ""); });
      if (lb && two()){ var rs = rmAt(R, lb.p[0], lb.p[1]); stCid = rs ? rs.cid : -1;
        var hasSt = (S.tenken || []).some(function(o){ return o && o.k === "stair"; }) || (S.zones || []).some(function(z){ return z && z.k === "stair"; });
        if (fi === 0 && !hasSt) out.push({fi: fi, kind: "stair", name: "階段がまだです", box: rs ? rmBox(R, rs) : null});
        else if (fi > 0 && rs && !has[rs.cid]) out.push({fi: fi, kind: "stair", name: "階段の下り口がまだです", box: rmBox(R, rs)});
      } } catch(e){}
    big.forEach(function(r){
      if (has[r.cid] || r.cid === stCid) return; var nm = rmName(r); if (/階段/.test(nm) || SKIP.test(nm)) return;
      if (!named[r.cid] && r.area < 1.5) return;   /* 名前の無い小さなすき間は数えない */
      out.push({fi: fi, kind: "room", name: nm || "名前の無い部屋", box: rmBox(R, r), ai: aiOf[r.cid] || null});
    });
    /* 窓の無い居室：外壁に面しているのに窓が1つも無い（AIが窓を読み落とした見込み） */
    big.forEach(function(r){
      if (win[r.cid] || !ext[r.cid] || r.area < 4) return; var nm = rmName(r); if (!LIVE.test(nm)) return;
      out.push({fi: fi, kind: "win", name: nm, box: rmBox(R, r), ai: aiOf[r.cid] || null});
    });
    return out;
  }

  /* ---------- ① 階段の上り口（新しい図面） ---------- */
  var Q = null;   /* 今出している質問 */
  function endQ(){ if (!Q) return; var q = Q; Q = null; clearInterval(q.tm); try { q.ov.remove(); } catch(e){} try { q.bn.remove(); } catch(e){} }
  /* AIが読んだ上り口：階段の部屋のふちに乗っている「開口」の真ん中 */
  function guess(R){
    var best = null;
    (S.sashes || []).forEach(function(sa){ try {
      if (best || sa.cat !== "開口" || !sa.host) return; var sg = hostSeg(sa.host); if (!sg) return;
      var L = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]) || 1, u = [(sg[1][0] - sg[0][0]) / L, (sg[1][1] - sg[0][1]) / L], m = [sg[0][0] + u[0] * ((sa.pos || 0) + sa.w / 2), sg[0][1] + u[1] * ((sa.pos || 0) + sa.w / 2)];
      if (m[0] < R.x0 - 5 || m[0] > R.x1 + 5 || m[1] < R.y0 - 5 || m[1] > R.y1 + 5) return;
      if (Math.min(Math.abs(m[0] - R.x0), Math.abs(m[0] - R.x1), Math.abs(m[1] - R.y0), Math.abs(m[1] - R.y1)) > 5) return;
      best = m;
    } catch(e){} });
    return best;
  }
  /* fi の階へ行き、階段の上り口（first）・下り口を聞く。silent＝聞かずにAIの読みで決める。done("ok"|"skip"|"abort") */
  function askStair(fi, first, silent, done){
    var run = function(){
      var R = null; try { R = HB.__stairRect1089 ? HB.__stairRect1089(first) : null; } catch(e){}
      var fin = function(r){ try { LIST[fi] = scanCur(fi); } catch(e){ LIST[fi] = []; } done(r); };
      if (!R){ fin(silent ? "skip" : "ok"); return; }
      if (silent){ var g0 = guess(R); if (g0){ try { HB.__stairApply747(g0, first); } catch(e){} } fin("skip"); return; }
      if (!zOn()){ fin("abort"); return; }
      var prev = zoomTo(R, 1500), P = {}, pin = null, moved = 0, t0 = 0, multi = false;
      var ov = el("div", "position:fixed;z-index:" + Z_OV + ";touch-action:none;background:transparent;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none");
      var fr = el("div", "position:absolute;border:2px dashed #1E3A8A;border-radius:3px;background:rgba(30,58,138,.08);pointer-events:none;box-sizing:border-box");
      ov.appendChild(fr); document.body.appendChild(ov);
      var fit = function(){ var sv = zsvg(); if (!sv) return; var r = sv.getBoundingClientRect(); ov.style.left = r.left + "px"; ov.style.top = r.top + "px"; ov.style.width = r.width + "px"; ov.style.height = r.height + "px"; frameFit(fr, R, [r.left, r.top]); };
      var bn = el("div", "position:fixed;left:8px;right:8px;top:calc(8px + env(safe-area-inset-top, 0px));z-index:" + Z_TOP + ";background:#1E3A8A;color:#fff;border-radius:12px;padding:10px 12px;box-shadow:0 4px 16px rgba(0,0,0,.3);display:flex;gap:8px;align-items:center");
      bn.innerHTML = '<span style="flex:1;font-size:15px;font-weight:800;line-height:1.35">' + (first ? "1階：階段の上り口をタップしてください" : flName(fi) + "：階段の下り口をタップしてください") + '<br><span style="font-size:12px;font-weight:600;opacity:.9">' + (first ? "上り始める所（UP）です。" : "下り始める所（DN）です。") + '2本指で拡大できます</span></span><button type="button" style="background:#fff;color:#1E3A8A;border:0;border-radius:8px;min-height:40px;padding:0 12px;font-weight:800;font-size:14px;flex:0 0 auto">あとで</button>';
      document.body.appendChild(bn);
      var settle = function(){ try { var v = ZUMEN.view(); if (v) ZUMEN.view(v); } catch(e){} fit(); };
      var answer = function(t){
        var dx = Math.max(R.x0 - t[0], 0, t[0] - R.x1), dy = Math.max(R.y0 - t[1], 0, t[1] - R.y1);
        if (Math.hypot(dx, dy) > 900){ say("点線で囲んだ階段の、上り口の所を押してください"); return; }
        var err = null; try { err = HB.__stairApply747(t, first); } catch(e){ err = "階段を置けませんでした"; }
        endQ(); try { if (prev) ZUMEN.view(prev); ZUMEN.redraw(); } catch(e){}
        if (err) say(err); else say(first ? "1階の階段を置きました（階段を押すと形を変えられます）" : "下り口を決めました");
        setTimeout(function(){ fin("ok"); }, 500);
      };
      bn.querySelector("button").onclick = function(){
        var g = guess(R), ok = false; endQ(); try { if (prev) ZUMEN.view(prev); } catch(e){}
        if (g){ try { ok = !HB.__stairApply747(g, first); } catch(e){ ok = false; } }
        try { ZUMEN.redraw(); } catch(e){}
        say(ok ? (first ? "階段は、AIが読んだ上り口で仮に置きました。違う時は階段を押して直せます" : "下り口は、AIが読んだ所で仮に決めました") : "階段は、あとで上の札の［階段がまだです］から置けます");
        setTimeout(function(){ fin("skip"); }, 400);
      };
      var mid = function(a, b){ return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }, dist = function(a, b){ return Math.hypot(a[0] - b[0], a[1] - b[1]); };
      ov.addEventListener("pointerdown", function(e){
        e.preventDefault(); try { ov.setPointerCapture(e.pointerId); } catch(x){}
        P[e.pointerId] = [e.clientX, e.clientY]; var ids = Object.keys(P);
        if (ids.length === 1){ moved = 0; t0 = Date.now(); multi = false; }
        else { multi = true; if (ids.length === 2){ var a = P[ids[0]], b = P[ids[1]], m = mid(a, b); pin = {d0: Math.max(1, dist(a, b)), vb0: ZUMEN.view(), mm0: toMM(m[0], m[1])}; } }
      });
      ov.addEventListener("pointermove", function(e){
        var p = P[e.pointerId]; if (!p) return; var dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
        var ids = Object.keys(P);
        try {
          if (ids.length === 1 && !multi){ if (moved > 8){ var v = ZUMEN.view(), k = 1 / pxMM(); if (v){ v[0] -= dx * k; v[1] -= dy * k; ZUMEN.view(v, true); fit(); } } }
          else if (ids.length >= 2 && pin && pin.vb0 && pin.mm0){
            var a = P[ids[0]], b = P[ids[1]], m = mid(a, b), v0 = pin.vb0, ext = ZUMEN.ext ? ZUMEN.ext() : null, full = ext ? Math.max(ext[2] - ext[0], ext[3] - ext[1]) * 1.6 : 60000;
            var w = Math.max(600, Math.min(full, v0[2] / Math.max(.05, dist(a, b) / pin.d0))), nv = [v0[0], v0[1], w, v0[3] * w / v0[2]];
            ZUMEN.view(nv, true); var q = toScr(pin.mm0[0], pin.mm0[1]), kk = pxMM(); if (q){ nv[0] -= (m[0] - q[0]) / kk; nv[1] -= (m[1] - q[1]) / kk; ZUMEN.view(nv, true); } fit();
          }
        } catch(x){}
      });
      var up = function(e){
        var p = P[e.pointerId]; if (!p) return; delete P[e.pointerId]; var n = Object.keys(P).length;
        if (n < 2) pin = null;
        if (n > 0) return;
        if (!multi && moved < 8 && Date.now() - t0 < 600 && e.type === "pointerup"){ var t = toMM(e.clientX, e.clientY); if (t) answer(t); }
        else settle();
      };
      ov.addEventListener("pointerup", up); ov.addEventListener("pointercancel", up);
      ov.addEventListener("click", function(e){ e.preventDefault(); e.stopPropagation(); });
      ov.addEventListener("wheel", function(e){ e.preventDefault(); try { var v = ZUMEN.view(), c = toMM(e.clientX, e.clientY), f = e.deltaY > 0 ? 1.12 : .89; if (v && c){ ZUMEN.view([c[0] - (c[0] - v[0]) * f, c[1] - (c[1] - v[1]) * f, v[2] * f, v[3] * f]); fit(); } } catch(x){} }, {passive: false});
      Q = {ov: ov, bn: bn, tm: setInterval(function(){ if (!Q) return; if (!zOn()){ endQ(); fin("abort"); return; } fit(); }, 400)};
      setTimeout(fit, 0); setTimeout(fit, 250);
    };
    if (two() && S.fi !== fi && S.fl[fi]){ quiet(function(){ flSwitch(fi); }); lastFi = fi; setTimeout(run, 450); } else setTimeout(run, 60);
  }
  /* 読み込んだ後の流れ：1階の上り口 → 上の階の下り口 → 1階に戻る → 入口の無い部屋の札 */
  /* CAD-1215（12/24）：図面に描いてある設備（AIが equipment に書いた物）を置く。壁に付く物は今までの置き方（addTenken）で壁の面にそろう。便器は一番近い壁に背を向ける。浴室はその部屋をユニットバスに */
  var EQ14 = { toilet: "wc", kitchen: "kitchen", washbasin: "senmen", handwash: "tearai", washer: "senpan", shoebox: "geta" }, EN14 = { wc: "便器", kitchen: "キッチン", senmen: "洗面化粧台", tearai: "手洗い器", senpan: "防水パン", geta: "下駄箱", ub: "ユニットバス" };
  function eqOne(q){
    var I = window.__imp1089 || {}, t = String(q && q.type || "").toLowerCase(), x = +q.x + (I.dx || 0), y = +q.y + (I.dy || 0); if (!isFinite(x) || !isFinite(y)) return "";
    if (!inside([x, y], pts())) return "";
    var R = roomsCalc(), r = rmAt(R, x, y), b = r ? rmBox(R, r) : null;
    if (/^(bath|ub|unitbath)$/.test(t)){ if (!b || (S.zones || []).some(function(z){ return z.k === "ub"; })) return ""; placeAssign("ub", { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 }); try { syncZoneExtras(); } catch(e){} return "ub"; }
    var k = EQ14[t]; if (!k) return ""; var n0 = (S.tenken || []).length, a0 = HB.__putAt, p0 = HB.__put, dir = "";
    if (k === "wc" && b){ var D = [[y - b.y0, "n"], [b.y1 - y, "s"], [x - b.x0, "w"], [b.x1 - x, "e"]].sort(function(u, v){ return u[0] - v[0]; })[0]; dir = D[1];   /* dir＝背（タンク）の側 */
      if (dir === "n") y = b.y0 + 415; else if (dir === "s") y = b.y1 - 415; else if (dir === "w") x = b.x0 + 415; else x = b.x1 - 415; }
    try { HB.__putAt = [Math.round(x), Math.round(y)]; HB.__put = null; addTenken(k); } catch(e){} finally { HB.__putAt = a0; HB.__put = p0; }
    if ((S.tenken || []).length <= n0) return "";
    var o = S.tenken[S.tenken.length - 1]; if (dir) o.dir = dir;
    if (+q.w >= 300 && +q.w <= 4500 && /^(kitchen|senmen|geta|tearai)$/.test(k)) o.w = Math.round(+q.w / 5) * 5;
    try { moveTenken(o, 0, 0); } catch(e){} return k;
  }
  function eqAll(){
    var I = window.__imp1089, E = I && I.eq, C = {}, f0 = S.fi || 0, n = two() ? S.fl.length : 1, fi; if (!E) return ""; delete I.eq;
    for (fi = 0; fi < n; fi++){ if (!(E[fi] || []).length) continue; if (two() && (S.fi || 0) !== fi) quiet(function(){ flSwitch(fi); });
      quiet(function(){ E[fi].forEach(function(q){ var k = ""; try { k = eqOne(q); } catch(e){ k = ""; } if (k) C[k] = (C[k] || 0) + 1; }); try { sel = null; } catch(e){} save(); drawPlan(); }); }
    if (two() && (S.fi || 0) !== f0) quiet(function(){ flSwitch(f0); });
    return Object.keys(C).map(function(k){ return EN14[k] + (C[k] > 1 ? C[k] + "つ" : ""); }).join("・");
  }
  function startFlow(){
    var eq14 = ""; try { eq14 = eqAll(); } catch(e){} if (eq14) say("図面の設備を置きました：" + eq14 + "（違う物は、触って直せます）");
    endQ(); closeCard(); LIST = {}; ACTIVE = true; FLOW = true; PID = pid();
    var n = two() ? S.fl.length : 1;
    var last = function(){ setTimeout(function(){ try { LIST[S.fi || 0] = scanCur(S.fi || 0); } catch(e){} lastFi = S.fi || 0; FLOW = false; showCard(true); }, 450); };
    var step = function(fi, silent){
      if (fi >= n){ if (two() && S.fi !== 0) quiet(function(){ flSwitch(0); }); last(); return; }
      askStair(fi, fi === 0, silent, function(r){ if (r === "abort"){ last(); return; } step(fi + 1, silent || r === "skip"); });
    };
    step(0, false);
  }

  /* ---------- ② 入口の無い部屋の札 ---------- */
  var LIST = {}, CARD = null, ACTIVE = false, FLOW = false, MINI = false, PID = "", lastFi = -1, tmR = 0, copied = false;   /* FLOW＝階段を聞いている途中（札を出さない・調べ直さない） */
  function items(){ var out = []; Object.keys(LIST).map(Number).sort(function(a, b){ return a - b; }).forEach(function(fi){ (LIST[fi] || []).forEach(function(o){ out.push(o); }); }); return out; }
  function skips(){ try { return (ACTIVE && window.__imp1089 && window.__imp1089.skip) || []; } catch(e){ return []; } }
  function closeCard(){ if (CARD){ CARD.remove(); CARD = null; } }
  function askText(){
    var L = items().filter(function(o){ return o.kind === "room"; }), LW = items().filter(function(o){ return o.kind === "win"; }), sk = skips(), out = [];
    out.push("さっき読んでもらった図面のJSONを、アプリに入れて確かめました。次の所が足りません。図面をもう一度よく見て直してください。");
    if (L.length){
      out.push(""); out.push("■ 入口（扉・開口）が無い部屋");
      L.forEach(function(o){ out.push("・" + flName(o.fi) + "「" + o.name + "」" + (o.ai ? "（" + (o.fi ? "floors2.rooms" : "rooms") + " の x:" + o.ai[0] + ", y:" + o.ai[1] + " の部屋）" : "")); });
      out.push("→ その部屋の壁に付いている扉（door・sliding・folding）か、戸の無い開口（opening）を探して、openings（2階の部屋は floors2.openings）に足す。");
    }
    if (LW.length){
      out.push(""); out.push("■ 窓が1つも無い部屋（外壁に面している）");
      LW.forEach(function(o){ out.push("・" + flName(o.fi) + "「" + o.name + "」" + (o.ai ? "（" + (o.fi ? "floors2.rooms" : "rooms") + " の x:" + o.ai[0] + ", y:" + o.ai[1] + " の部屋）" : "")); });
      out.push("→ その部屋の外壁に、窓（window）・掃き出し窓（sweep）が描かれていないか見直して、openings（2階の部屋は floors2.openings）に足す。");
    }
    if (sk.length){
      out.push(""); out.push("■ 近くに壁が無くて、入れられなかった窓・ドア");
      sk.forEach(function(o){ out.push("・" + flName(o.fl) + "の" + o.name + "（x:" + Math.round(o.x) + ", y:" + Math.round(o.y) + "）"); });
      out.push("→ その窓・ドアが付いている壁が walls から抜けていないか、x,y が壁の線の上に乗っているかを直す。");
    }
    out.push(""); out.push("決まり：");
    out.push("・扉の x,y は、その扉が付いている壁の線の上に置く。壁は扉の所で切らない。");
    out.push("・クローゼット・押入の折れ戸は type \"folding\"、引き戸は \"sliding\"、開き戸は \"door\"。");
    out.push("・図面に本当に扉・窓が描かれていない部屋は、unsure に「○○の入口（窓）は図面に無い」と書く。");
    out.push("・直した JSON を、最初から最後まで全部、もう一度返す（説明文は不要）。");
    return out.join("\n");
  }
  function goItem(it){
    var run = function(){
      if (it.kind === "stair"){
        var R = null; try { R = HB.__stairRect1089 ? HB.__stairRect1089(it.fi === 0) : null; } catch(e){}
        if (!R){ say("階段の部屋が壁で囲まれていません。先に階段のまわりの壁を描いてください"); return; }
        if (CARD) CARD.style.display = "none"; FLOW = true;
        askStair(it.fi, it.fi === 0, false, function(){ setTimeout(function(){ FLOW = false; showCard(false); }, 300); });
        return;
      }
      zoomTo(it.box, 1300); setTimeout(function(){ flash(it.box); }, 80);
      if (it.kind === "win") say("外壁を押して［付ける］で、窓を足せます"); else say("壁を押して［付ける］で、扉を足せます");
    };
    if (two() && S.fi !== it.fi && S.fl[it.fi]){ quiet(function(){ flSwitch(it.fi); }); lastFi = it.fi; setTimeout(run, 500); } else run();
  }
  var CSS_FULL = "position:fixed;left:8px;right:8px;top:calc(8px + env(safe-area-inset-top, 0px));z-index:" + (Z_TOP - 1) + ";background:#fff;color:#1d2a3a;border:1.5px solid #E8742C;border-radius:12px;padding:9px 11px;box-shadow:0 4px 16px rgba(0,0,0,.25);font-size:14px;max-height:46vh;overflow:auto";
  var CSS_MINI = "position:fixed;z-index:" + (Z_TOP - 1) + ";background:#fff;border:1.5px solid #E8742C;border-radius:20px;box-shadow:0 2px 8px rgba(0,0,0,.2);padding:0";
  function placeMini(){ if (!CARD || !MINI) return; var sv = zsvg(); if (!sv) return; var r = sv.getBoundingClientRect(); CARD.style.left = (r.left + 8) + "px"; CARD.style.top = (r.top + 8) + "px"; }
  function r3On1091(){ try { return !!(window.RITTAI && RITTAI.isOpen && RITTAI.isOpen()); } catch(e){ return false; } }
  (function w1091(){ var r = window.RITTAI; if (!r || !r.watch){ setTimeout(w1091, 600); return; } r.watch(function(ev){ if ((ev === "open" || ev === "close") && CARD) setTimeout(function(){ try { if (CARD) CARD.style.display = (zOn() && !Q && !FLOW && !r3On1091()) ? "" : "none"; } catch(e){} }, 60); }); })();
  function showCard(fresh){
    var L = items(), sk = skips();
    if (!L.length && !sk.length){ var had = !!CARD; closeCard(); ACTIVE = false; if (had && !fresh) say("読み落としの所は、なくなりました"); return; }
    if (!ACTIVE) return;
    if (fresh){ copied = false; MINI = false; }
    if (!CARD){ CARD = el("div", CSS_FULL); document.body.appendChild(CARD); }
    var nR = L.filter(function(o){ return o.kind === "room"; }).length, nW = L.filter(function(o){ return o.kind === "win"; }).length, nS = L.length - nR - nW, show = (zOn() && !Q && !FLOW && !r3On1091()) ? "" : "none";   /* CAD-1091：立体を開いている間は、札を出さない（立体の上に被っていた） */
    var miss = nR + nW;
    if (MINI){
      /* 小さい札：部屋へ寄った後は図面を広く見せる（押すと元の札に戻る） */
      CARD.style.cssText = CSS_MINI; CARD.style.display = show; placeMini();
      CARD.innerHTML = '<button type="button" data-o="1" style="min-height:40px;padding:0 13px;border:0;border-radius:20px;background:#fff;color:#C2410C;font-weight:800;font-size:13.5px">' + (miss ? (nW ? "読み落とし あと" + miss : "入口の無い部屋 あと" + nR) : nS ? "階段がまだです" : "入れられなかった物 " + sk.length) + ' ▾</button>';
      CARD.querySelector("[data-o]").onclick = function(){ MINI = false; showCard(false); };
      return;
    }
    CARD.style.cssText = CSS_FULL; CARD.style.display = show;
    var ttl = (nR && nW) ? "入口の無い部屋 " + nR + "・窓の無い部屋 " + nW : nR ? "入口の無い部屋が " + nR + " つあります" : nW ? "窓の無い部屋が " + nW + " つあります" : nS ? "階段がまだ決まっていません" : "入れられなかった窓・ドアがあります";
    var h = '<div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:15px;color:#C2410C">' + ttl + '</b><button type="button" data-x="1" style="min-height:36px;padding:0 10px;border:1px solid #c7cfd9;border-radius:8px;background:#fff;color:#37474F;font-weight:800;font-size:13px">閉じる</button></div>';
    if (miss) h += '<div style="font-size:12.5px;color:#546e7a;line-height:1.45;margin:2px 0 5px">AIの読み落としのようです。名前を押すとそこへ寄ります。</div>';
    if (L.length){ h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 6px">';
      L.forEach(function(o, i){ var col = o.kind === "stair" ? "#1E3A8A" : o.kind === "win" ? "#0369A1" : "#C2410C", bd = o.kind === "stair" ? "#1E3A8A" : o.kind === "win" ? "#0EA5E9" : "#E8742C";
        h += '<button type="button" data-i="' + i + '" style="min-height:38px;padding:0 11px;border:1.5px solid ' + bd + ';border-radius:19px;background:#fff;color:' + col + ';font-weight:800;font-size:13.5px">' + esc((o.kind === "win" ? "窓なし：" : (o.kind === "room" && nW) ? "扉なし：" : "") + flName(o.fi) + " " + o.name) + '</button>'; });
      h += '</div>'; }
    if (sk.length) h += '<div style="font-size:12.5px;color:#546e7a;line-height:1.45;margin:0 0 6px">近くに壁が無くて入れられなかった物：' + esc(sk.slice(0, 6).map(function(o){ return flName(o.fl) + "の" + o.name; }).join("・")) + (sk.length > 6 ? "…" : "") + '</div>';
    if (miss || sk.length) h += '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" data-c="1" style="flex:1 1 auto;min-height:40px;padding:0 10px;border:0;border-radius:10px;background:#1a73e8;color:#fff;font-weight:800;font-size:14px">' + (copied ? "もう一度コピー" : "AIに聞き直す文をコピー") + '</button>' + (copied ? '<button type="button" data-p="1" style="flex:1 1 auto;min-height:40px;padding:0 10px;border:1.5px solid #1a73e8;border-radius:10px;background:#fff;color:#1a73e8;font-weight:800;font-size:14px">AIの答えを貼る</button>' : "") + '</div>';
    CARD.innerHTML = h;
    CARD.querySelector("[data-x]").onclick = function(){ closeCard(); ACTIVE = false; };
    [].forEach.call(CARD.querySelectorAll("[data-i]"), function(b){ b.onclick = function(){ var it = L[+b.dataset.i]; if (!it) return; if (it.kind !== "stair"){ MINI = true; showCard(false); } goItem(it); }; });
    var bc = CARD.querySelector("[data-c]"); if (bc) bc.onclick = function(){
      var t = askText(), ok = function(){ copied = true; say("コピーしました。図面を読ませたAIに貼って送り、返ってきた答えを［AIの答えを貼る］から入れ直してください"); showCard(false); };
      try { navigator.clipboard.writeText(t).then(ok, function(){ try { prompt("コピーしてください", t); } catch(e){} ok(); }); } catch(e){ try { prompt("コピーしてください", t); } catch(e2){} ok(); }
    };
    var bp = CARD.querySelector("[data-p]"); if (bp) bp.onclick = function(){ try { if (window.IMP439open) IMP439open(); } catch(e){} };
  }
  function rescan(){ if (!ACTIVE || Q || FLOW) return;
    try { var nf = two() ? S.fl.length : 1; Object.keys(LIST).forEach(function(k){ if (+k >= nf) delete LIST[k]; });   /* 戻す などで階が減った時、無くなった階の分は捨てる */
      var fi = S.fi || 0; LIST[fi] = scanCur(fi); } catch(e){}
    showCard(false); }
  window.addEventListener("mado-change", function(){ if (!ACTIVE) return; clearTimeout(tmR); tmR = setTimeout(rescan, 600); });
  setInterval(function(){
    if (!ACTIVE) return;
    try {
      if (PID && pid() !== PID){ endQ(); closeCard(); ACTIVE = false; FLOW = false; LIST = {}; return; }   /* ほかの現場を開いたら、やめる */
      var on = zOn(); if (CARD){ CARD.style.display = (on && !Q && !FLOW && !r3On1091()) ? "" : "none"; placeMini(); }
      if (on && !Q && !FLOW && lastFi !== (S.fi || 0)){ lastFi = S.fi || 0; rescan(); }
    } catch(e){}
  }, 500);

  /* ---------- つなぐ：読み込んだ後に呼ばれる CAD-480 の入口を、新しい図面の時だけこちらへ ---------- */
  try {
    var old480 = HB.__stairAsk480;
    HB.__stairAsk480 = function(){ if (!zOn()){ if (typeof old480 === "function") return old480.apply(this, arguments); return; } startFlow(); };
  } catch(e){}

  window.IMP1089 = { start: startFlow, scan: scanCur, text: askText, list: items, state: function(){ return {q: !!Q, card: !!(CARD && CARD.style.display !== "none"), active: ACTIVE}; } };
})();
