
/* ---------- CAD-786／787：下絵（新しい画面）2026-11-29 Claude ----------
   翔伍「下絵の機能はどこいったの？前は写真とりこんでも使いものにならなかった」。一番困ったのは「写真が見えない・薄い」。
   CAD-787 翔伍「使いにくい。iPhoneと同じやり方にして」→ ①2本指で拡大・移動（拡大鏡はやめる） ②書類スキャンのように紙の四隅を自動で見つけて真上から見た形に ③切り抜き・回す。
   ・新しい図面の上の帯に［下絵］。写真を選ぶ → 四隅の画面（四隅を自動で見つけた青い枠・角をつまんで直す・回す・全体）→［完了］で真上から見た形に直して敷く。
   ・見え方：くっきり（線だけを赤茶色に・紙は透明）／写真のまま。濃さ：薄い・普通・濃い。
   ・寸法で大きさを合わせる：寸法線のはしを2か所タップ（2本指で拡大できる・置いた点は指で動かせる）→［長さを入れる］。
   ・外形が無い時：なぞる画面（#kakuLayer）に写真を出す（2本指で拡大してなぞれる）。寸法を合わせてあれば、なぞった外形を写真の寸法の大きさにする。
     なぞった後は、写真を外形にぴったり重なる位置・大きさで図面に敷く。
   ・外形がある時：図面（mm）の上に敷く。［指で位置を合わせる］＝1本指で写真を動かす・2本指で図面の拡大。
   ・写真は見積データ（S）に入れない。端末に保存（古い画面と同じ trace437:案件ID。長辺1600・JPEG）。印刷には出さない。 */
(function(){
  "use strict";
  if (window.SHITAE786) return;
  var NS = "http://www.w3.org/2000/svg", LINE = [181, 83, 46], OPS = [.35, .65, 1];
  var TR = null, TRpid = null, IMG = null, CACHE = { k: "", url: "", busy: "" }, md = null, ZK = { s: 1, tx: 0, ty: 0 };
  var BB = "min-height:44px;padding:0 14px;border-radius:4px;border:1px solid #AB9479;background:#FFFAF0;color:#382E24;font:inherit;font-size:15px;font-weight:700;box-shadow:0 1px 2px rgba(60,40,20,.35)";

  function on(){ try { return !!(window.WALK2 && WALK2.isOn()); } catch(e){ return false; } }
  function pid(){ try { return PJ.cur || "x"; } catch(e){ return "x"; } }
  function msg(t){ try { toast(t); } catch(e){} }
  function root(){ return document.getElementById("zumenRoot"); }
  function zsvg(){ var r = root(); return r ? r.querySelector('svg[aria-label="平面図"]') : null; }
  function paper(){ var s = zsvg(); return s ? s.parentNode : null; }
  function hasOutline(){ try { return !!(S.edges && S.edges.length >= 3); } catch(e){ return false; } }
  function op(){ return OPS[TR && TR.dk != null ? TR.dk : 2]; }
  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function dist(a, b){ return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function midp(a, b){ return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
  function redraw(){ try { if (window.ZUMEN && ZUMEN.redraw) ZUMEN.redraw(); } catch(e){} kSync(true); }

  /* ===== 指の受け方（1本指＝つまむ・タップ、2本指＝拡大・移動）。iPhone の写真と同じ ===== */
  function gest(el, h){
    var P = {}, one = null, pin = null;
    el.addEventListener("pointerdown", function(e){
      e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch(x){}
      P[e.pointerId] = [e.clientX, e.clientY]; var ids = Object.keys(P);
      if (ids.length === 1){ one = { id: e.pointerId, p0: [e.clientX, e.clientY], t: Date.now(), moved: false }; if (h.down) h.down(one.p0, one); }
      else if (ids.length === 2 && !pin){ if (one && h.cancel) h.cancel(one); one = null; var a = P[ids[0]], b = P[ids[1]]; pin = { m0: midp(a, b), d0: Math.max(1, dist(a, b)) }; if (h.pinchStart) h.pinchStart(pin); }
    });
    el.addEventListener("pointermove", function(e){
      if (!P[e.pointerId]) return; P[e.pointerId] = [e.clientX, e.clientY]; var ids = Object.keys(P);
      if (pin && ids.length >= 2){ var a = P[ids[0]], b = P[ids[1]]; if (h.pinch) h.pinch(midp(a, b), dist(a, b) / pin.d0, pin); }
      else if (one && e.pointerId === one.id){ var p = [e.clientX, e.clientY]; if (dist(p, one.p0) > 8) one.moved = true; if (h.move) h.move(p, one); }
    });
    var up = function(e){
      if (!P[e.pointerId]) return; delete P[e.pointerId]; var ids = Object.keys(P);
      if (pin){ if (ids.length < 2){ if (h.pinchEnd) h.pinchEnd(pin); pin = null; } one = null; return; }
      if (one && e.pointerId === one.id){ var o = one; one = null; if (e.type === "pointerup"){ if (h.up) h.up([e.clientX, e.clientY], o); } else if (h.cancel) h.cancel(o); }
    };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  }

  /* ===== 保存・読み込み ===== */
  function load(){
    var p = pid(); if (TRpid === p) return TR;
    TRpid = p; IMG = null; CACHE = { k: "", url: "", busy: "" };
    try { TR = JSON.parse(localStorage.getItem("trace437:" + p) || "null"); } catch(e){ TR = null; }
    if (TR && TR.src) natLoad(); else TR = null;
    return TR;
  }
  function store(){
    try { if (TR) localStorage.setItem("trace437:" + pid(), JSON.stringify(TR)); else localStorage.removeItem("trace437:" + pid()); return true; }
    catch(e){ msg("写真が大きすぎて端末に保存できません（この画面の間だけ使えます）"); return false; }
  }
  function natLoad(){
    var im = new Image();
    im.onload = function(){ IMG = im; if (TR){ TR.nw = im.naturalWidth; TR.nh = im.naturalHeight; } CACHE.k = ""; view(); };
    im.src = TR.src;
  }

  /* ===== 見え方（絵を作る） =====
     くっきり：近くの明るさの平均より11%以上暗い所だけを線として赤茶色に塗り、ほかは透明（影や紙のむらに強い）。
     写真のまま：暗い2%・明るい2%で明るさを引き伸ばす（白っぽい写真でも線が見える） */
  function view(){
    if (!TR || !IMG) return "";
    var k = TR.src.length + ":" + TR.src.slice(-40) + ":" + (TR.vm || "c");
    if (CACHE.k === k) return CACHE.url;
    if (CACHE.busy === k) return "";
    CACHE.busy = k;
    var w = IMG.naturalWidth, h = IMG.naturalHeight, c = document.createElement("canvas"); c.width = w; c.height = h;
    var g = c.getContext("2d"); g.drawImage(IMG, 0, 0);
    var d = g.getImageData(0, 0, w, h), px = d.data, n = w * h, Y = new Float32Array(n), i, x, y;
    for (i = 0; i < n; i++) Y[i] = px[i * 4] * .299 + px[i * 4 + 1] * .587 + px[i * 4 + 2] * .114;
    var png = (TR.vm || "c") === "c";
    if (png){
      var W1 = w + 1, I = new Float64Array(W1 * (h + 1)), s = Math.max(6, Math.round(Math.max(w, h) / 40)), T = .11;
      for (y = 0; y < h; y++){ var row = 0; for (x = 0; x < w; x++){ row += Y[y * w + x]; I[(y + 1) * W1 + x + 1] = I[y * W1 + x + 1] + row; } }
      for (y = 0; y < h; y++){
        var y0 = Math.max(0, y - s), y1 = Math.min(h, y + s + 1);
        for (x = 0; x < w; x++){
          var x0 = Math.max(0, x - s), x1 = Math.min(w, x + s + 1), m = (I[y1 * W1 + x1] - I[y0 * W1 + x1] - I[y1 * W1 + x0] + I[y0 * W1 + x0]) / ((y1 - y0) * (x1 - x0));
          var v = Y[y * w + x], j = (y * w + x) * 4, lim = m * (1 - T);
          if (v < lim && m - v > 9){ px[j] = LINE[0]; px[j + 1] = LINE[1]; px[j + 2] = LINE[2]; px[j + 3] = Math.min(255, 160 + (lim - v) * 4); } else px[j + 3] = 0;
        }
      }
    } else {
      var hist = new Uint32Array(256), lo = 0, hi = 255, acc = 0;
      for (i = 0; i < n; i++) hist[Y[i] | 0]++;
      for (i = 0; i < 256; i++){ acc += hist[i]; if (acc > n * .02){ lo = i; break; } }
      acc = 0; for (i = 255; i >= 0; i--){ acc += hist[i]; if (acc > n * .02){ hi = i; break; } }
      var sc = 255 / Math.max(30, hi - lo);
      for (i = 0; i < n * 4; i++){ if ((i & 3) !== 3) px[i] = Math.max(0, Math.min(255, (px[i] - lo) * sc)); }
    }
    g.putImageData(d, 0, 0);
    c.toBlob(function(b){
      if (CACHE.busy !== k) return;
      try { if (CACHE.url) URL.revokeObjectURL(CACHE.url); } catch(e){}
      CACHE = { k: k, url: b ? URL.createObjectURL(b) : c.toDataURL(), busy: "" };
      redraw(); sheetThumb();
    }, png ? "image/png" : "image/jpeg", .85);
    return "";
  }

  /* ===== 図面（mm）に敷く：ZUMEN の描く所から呼ばれる（白い紙のすぐ上・壁や部屋の下） ===== */
  function fill(svg){
    if (!on() || !load() || TR.hide || !TR.nw || !(TR.w > 0)) return;
    var url = view(); if (!url) return;
    var im = document.createElementNS(NS, "image");
    im.setAttribute("href", url); im.setAttribute("x", TR.x); im.setAttribute("y", TR.y);
    im.setAttribute("width", TR.w); im.setAttribute("height", TR.w * TR.nh / TR.nw);
    im.setAttribute("preserveAspectRatio", "none"); im.setAttribute("opacity", op());
    im.setAttribute("pointer-events", "none"); im.setAttribute("data-sh786", "1");
    svg.appendChild(im);
  }
  function liveImg(){ var s = zsvg(); var im = s && s.querySelector("[data-sh786]"); if (!im) return; im.setAttribute("x", TR.x); im.setAttribute("y", TR.y); im.setAttribute("width", TR.w); im.setAttribute("height", TR.w * TR.nh / TR.nw); }

  /* ===== なぞる画面（#kakuLayer）に出す。座標は「なぞる画面の拡大前の点」（拡大は ZK の transform） ===== */
  function kLayer(){ var l = document.getElementById("kakuLayer"); return (l && l.style.display === "block") ? l : null; }
  function kOrigin(l){ var m = l.parentNode, R = m.getBoundingClientRect(); return [R.left + m.clientLeft, R.top + m.clientTop]; }
  function kApply(){
    var l = document.getElementById("kakuLayer"); if (!l) return;
    var t = (ZK.s === 1 && !ZK.tx && !ZK.ty) ? "" : "translate(" + ZK.tx.toFixed(1) + "px," + ZK.ty.toFixed(1) + "px) scale(" + ZK.s.toFixed(4) + ")";
    if (l.style.transform !== t){ l.style.transformOrigin = "0 0"; l.style.transform = t; }
    if (t && l.parentNode && getComputedStyle(l.parentNode).overflow !== "hidden") l.parentNode.style.overflow = "hidden";
  }
  function kReset(){ if (ZK.s !== 1 || ZK.tx || ZK.ty){ ZK = { s: 1, tx: 0, ty: 0 }; kApply(); } }
  function kGeo(){   /* なぞる画面の中での写真の四角（拡大前の点）。外形が無い時は画面いっぱいに収める。ある時は図面の上と同じ所 */
    var l = kLayer(); if (!l || !TR || !TR.nw || TR.hide) return null;
    var W = l.offsetWidth, H = l.offsetHeight; if (!(W > 0 && H > 0)) return null;
    if (!hasOutline()){ var s = Math.min((W - 24) / TR.nw, (H - 24) / TR.nh), w = TR.nw * s, h = TR.nh * s; return { l: l, W: W, H: H, left: (W - w) / 2, top: (H - h) / 2, w: w, h: h }; }
    var sv = zsvg(), m = sv && sv.getScreenCTM(); if (!m || !(TR.w > 0)) return null;
    var O = kOrigin(l), p0 = sv.createSVGPoint(), p1 = sv.createSVGPoint(); p0.x = TR.x; p0.y = TR.y; p1.x = TR.x + TR.w; p1.y = TR.y + TR.w * TR.nh / TR.nw;
    p0 = p0.matrixTransform(m); p1 = p1.matrixTransform(m);
    return { l: l, W: W, H: H, left: p0.x - O[0], top: p0.y - O[1], w: p1.x - p0.x, h: p1.y - p0.y };
  }
  var kKey = "", kBase = null;
  function hint(l){   /* 写真を出している間は、なぞる画面の真ん中の案内（「指で外形を…」）を隠す（写真の字と重なるため） */
    var L = document.getElementById("kakuLayer"); if (!L) return;
    Array.prototype.forEach.call(L.children, function(c){ if (c.id === "sh786K" || c.tagName === "svg" || !/指で外形/.test(c.textContent || "")) return; var want = l ? "hidden" : ""; if (c.style.visibility !== want) c.style.visibility = want; });
  }
  function kSync(force){
    var l = kLayer(), g = null; try { if (on() && load() && l) g = kGeo(); } catch(e){}
    var im = document.getElementById("sh786K"), url = g ? view() : "";
    hint(g && url ? g.l : null);
    if (!g || !url){ if (im) im.style.display = "none"; kKey = ""; kBase = null; if (!l) kReset(); return; }
    if (ZK.s !== 1 && kBase){ g.left = kBase.left; g.top = kBase.top; g.w = kBase.w; g.h = kBase.h; }   /* 拡大中は、写真の置き場所を拡大前のまま止める */
    else kBase = { left: g.left, top: g.top, w: g.w, h: g.h };
    kBind(g.l);
    if (!im || im.parentNode !== g.l){ if (im) im.remove(); im = document.createElement("img"); im.id = "sh786K"; im.alt = ""; im.style.cssText = "position:absolute;z-index:-1;pointer-events:none;max-width:none"; g.l.insertBefore(im, g.l.firstChild); kKey = ""; }
    var key = [url, g.left, g.top, g.w, op()].map(String).join("|"); if (key === kKey && !force) return; kKey = key;
    if (im.getAttribute("src") !== url) im.src = url;
    im.style.left = g.left.toFixed(1) + "px"; im.style.top = g.top.toFixed(1) + "px"; im.style.width = g.w.toFixed(1) + "px"; im.style.height = g.h.toFixed(1) + "px";
    im.style.opacity = op(); im.style.display = "block";
  }
  function kGeoNow(){ var g = kGeo(); if (g && kBase){ g.left = kBase.left; g.top = kBase.top; g.w = kBase.w; g.h = kBase.h; } return g; }
  function kShown(){ var im = document.getElementById("sh786K"); return !!(im && im.style.display === "block"); }
  /* 2本指の拡大・移動：なぞる画面（写真を出している時）は画面ごと拡大、図面は ZUMEN の見え方を変える */
  function zoomer(){
    var l = kLayer();
    if (l && kShown()) return {
      start: function(pin){ var O = kOrigin(l); pin.z0 = { s: ZK.s, tx: ZK.tx, ty: ZK.ty }; pin.L0 = [(pin.m0[0] - O[0] - ZK.tx) / ZK.s, (pin.m0[1] - O[1] - ZK.ty) / ZK.s]; },
      move: function(m, r, pin){ var O = kOrigin(l), W = l.offsetWidth, H = l.offsetHeight, s = clamp(pin.z0.s * r, 1, 10); ZK.s = s; ZK.tx = clamp(m[0] - O[0] - pin.L0[0] * s, W - W * s, 0); ZK.ty = clamp(m[1] - O[1] - pin.L0[1] * s, H - H * s, 0); kApply(); },
      end: function(){ if (ZK.s < 1.03) kReset(); }
    };
    var sv = zsvg(); if (!sv || !window.ZUMEN || !ZUMEN.view) return null;
    return {
      start: function(pin){ pin.vb0 = ZUMEN.view(); pin.mm0 = toMM(pin.m0); },
      move: function(m, r, pin){
        if (!pin.vb0 || !pin.mm0) return; var v = pin.vb0, s = clamp(r, .05, 40), vb = [v[0], v[1], v[2] / s, v[3] / s];
        ZUMEN.view(vb, true); var q = toScr(pin.mm0), M = sv.getScreenCTM(); if (!q || !M) return;
        var k = Math.hypot(M.a, M.b) || 1; vb[0] -= (m[0] - q[0]) / k; vb[1] -= (m[1] - q[1]) / k; ZUMEN.view(vb, true);
      },
      end: function(){ var v = ZUMEN.view(); if (v) ZUMEN.view(v); }
    };
  }
  function toMM(c){ var sv = zsvg(), m = sv && sv.getScreenCTM(); if (!m) return null; var p = sv.createSVGPoint(); p.x = c[0]; p.y = c[1]; p = p.matrixTransform(m.inverse()); return [p.x, p.y]; }
  function toScr(q){ var sv = zsvg(), m = sv && sv.getScreenCTM(); if (!m) return null; var p = sv.createSVGPoint(); p.x = q[0]; p.y = q[1]; p = p.matrixTransform(m); return [p.x, p.y]; }
  function kBind(l){   /* なぞる画面の上で2本指 → 拡大（なぞる線は KAKU が「2本目の指で取り消し」するので邪魔しない） */
    if (l._sh787) return; l._sh787 = 1; var P = {}, pin = null, zm = null;
    l.addEventListener("pointerdown", function(e){ if (!kShown()) return; P[e.pointerId] = [e.clientX, e.clientY]; var ids = Object.keys(P); if (ids.length === 2 && !pin){ var a = P[ids[0]], b = P[ids[1]]; pin = { m0: midp(a, b), d0: Math.max(1, dist(a, b)) }; zm = zoomer(); if (zm) zm.start(pin); } });
    l.addEventListener("pointermove", function(e){ if (!P[e.pointerId]) return; P[e.pointerId] = [e.clientX, e.clientY]; var ids = Object.keys(P); if (pin && zm && ids.length >= 2){ var a = P[ids[0]], b = P[ids[1]]; zm.move(midp(a, b), dist(a, b) / pin.d0, pin); } });
    var up = function(e){ if (!P[e.pointerId]) return; delete P[e.pointerId]; if (pin && Object.keys(P).length < 2){ if (zm) zm.end(); pin = null; zm = null; } };
    l.addEventListener("pointerup", up); l.addEventListener("pointercancel", up);
  }

  /* ===== なぞった後：写真を外形に重ねる（寸法を合わせてあれば外形もその大きさに） ===== */
  function scaleEdges(f){
    var keep = JSON.stringify(S.edges), sg = function(v){ return (v < 0 ? -1 : 1) * gLen(Math.abs(v) * f); };
    S.edges.forEach(function(e){ if (!e.set) return; if (e.d === "A"){ e.dx = sg(+e.dx || 0); e.dy = sg(+e.dy || 0); e.v = Math.round(Math.hypot(e.dx, e.dy)); } else e.v = gLen(e.v * f); });
    try { solve(); } catch(x){}
    var gx = 0, gy = 0; S.edges.forEach(function(e){ if (e.d === "R") gx += e.v; else if (e.d === "L") gx -= e.v; else if (e.d === "D") gy += e.v; else if (e.d === "U") gy -= e.v; else if (e.d === "A"){ gx += +e.dx || 0; gy += +e.dy || 0; } });
    var ok = Math.hypot(gx, gy) <= 1;
    if (!ok){ S.edges = JSON.parse(keep); return false; }
    return true;
  }
  function afterTrace(st, g){
    var k = g.W / 360, P = [];
    st.forEach(function(s){ s.forEach(function(p){ P.push([(p[0] * k - g.left) * TR.nw / g.w, (p[1] * k - g.top) * TR.nh / g.h]); }); });
    if (P.length < 4) return;
    var xs = P.map(function(p){ return p[0]; }), ys = P.map(function(p){ return p[1]; }), sb = { x0: Math.min.apply(null, xs), y0: Math.min.apply(null, ys) };
    sb.w = Math.max.apply(null, xs) - sb.x0; sb.h = Math.max.apply(null, ys) - sb.y0;
    if (!(sb.w > 5 && sb.h > 5)) return;
    var O = bbox(), sc, scaled = false;
    if (TR.cal && TR.mmpp > 0){
      var f = (sb.w + sb.h) * TR.mmpp / (O.w + O.h);
      if (f > .2 && f < 20 && Math.abs(f - 1) > .015){ scaled = scaleEdges(f); if (scaled){ try { save(); } catch(x){} O = bbox(); } }
      sc = TR.mmpp;
    } else sc = (O.w + O.h) / (sb.w + sb.h);
    TR.x = O.x0 - sb.x0 * sc; TR.y = O.y0 - sb.y0 * sc; TR.w = TR.nw * sc; store();
    if (scaled) setTimeout(function(){ msg("写真の寸法に合わせて外形の大きさを直しました（寸法は数字で直せます）"); }, 600);
  }
  var fix0 = window.fixInk;
  if (typeof fix0 === "function") window.fixInk = function(){
    var g = null, st = null, before = "";
    try { if (on() && load() && kShown()){ g = kGeoNow(); if (g && Array.isArray(strokes) && strokes.length) st = strokes.map(function(s){ return s.map(function(p){ return [p[0], p[1]]; }); }); before = JSON.stringify(S.edges || []); } } catch(e){ g = null; }
    var r = fix0.apply(this, arguments);
    try { if (g && st && JSON.stringify(S.edges || []) !== before){ afterTrace(st, g); kReset(); } } catch(e){ try { console.warn("[下絵] 重ねる", e); } catch(x){} }
    return r;
  };

  /* ===== 下の帯（寸法で合わせる・位置を合わせる の間だけ。下の道具の列の上に重ねる＝図面は隠さない） ===== */
  var bar = null;
  function barShow(text, btns){
    barHide();
    bar = document.createElement("div"); bar.id = "sh786Bar";
    bar.style.cssText = "position:fixed;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);z-index:2147483000;background:#43301d;border-radius:6px;padding:10px;box-shadow:0 2px 8px rgba(0,0,0,.35);color:#FFF6E0;font-size:15px;font-weight:700;line-height:1.45";
    var t = document.createElement("div"); t.id = "sh786BarT"; t.textContent = text; bar.appendChild(t);
    var row = document.createElement("div"); row.style.cssText = "display:flex;gap:8px;margin-top:8px;justify-content:flex-end";
    btns.forEach(function(b){ var e = document.createElement("button"); e.type = "button"; e.textContent = b[0]; e.style.cssText = BB; e.onclick = b[1]; row.appendChild(e); });
    bar.appendChild(row); document.body.appendChild(bar);
  }
  function barHide(){ if (bar){ bar.remove(); bar = null; } }

  /* ===== 指を受ける幕（図面の紙の上だけ） ===== */
  var cap = null, ov = null, loupe = null;
  function capOn(){
    capOff(); var pp = paper(); if (!pp) return null;
    if (getComputedStyle(pp).position === "static") pp.style.position = "relative";
    cap = document.createElement("div"); cap.id = "sh786Cap"; cap.style.cssText = "position:absolute;left:0;top:0;right:0;bottom:0;z-index:7;touch-action:none;background:rgba(255,255,255,0)";
    ov = document.createElementNS(NS, "svg"); ov.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible"; cap.appendChild(ov);
    ["pointerdown", "pointermove", "pointerup", "pointercancel", "click", "touchstart", "touchmove", "touchend"].forEach(function(t){ cap.addEventListener(t, function(e){ e.stopPropagation(); }); });   /* 図面やほかの道具にタップを渡さない */
    pp.appendChild(cap); return cap;
  }
  function capOff(){ if (cap){ cap.remove(); cap = null; ov = null; } loupeOff(); }
  function photoAt(c){   /* 画面の点 → 写真の点（写真の画素） */
    var g = kGeoNow();
    if (g){ var O = kOrigin(g.l), lx = (c[0] - O[0] - ZK.tx) / ZK.s, ly = (c[1] - O[1] - ZK.ty) / ZK.s; return [(lx - g.left) * TR.nw / g.w, (ly - g.top) * TR.nh / g.h]; }
    var q = toMM(c); if (!q || !(TR.w > 0)) return null;
    return [(q[0] - TR.x) * TR.nw / TR.w, (q[1] - TR.y) * TR.nw / TR.w];
  }
  function photoScr(p){   /* 写真の点 → 画面の点 */
    var g = kGeoNow();
    if (g){ var O = kOrigin(g.l), lx = g.left + p[0] * g.w / TR.nw, ly = g.top + p[1] * g.h / TR.nh; return [O[0] + ZK.tx + lx * ZK.s, O[1] + ZK.ty + ly * ZK.s]; }
    return toScr([TR.x + p[0] * TR.w / TR.nw, TR.y + p[1] * TR.w / TR.nw]);
  }
  function loupeShow(url, nw, nh, z, c, p){   /* 角をつまんでいる時だけの拡大鏡（iPhone の書類スキャンと同じ） */
    if (!url || !p) return;
    if (!loupe){ loupe = document.createElement("div"); loupe.id = "sh786Lp"; loupe.style.cssText = "position:fixed;width:120px;height:120px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,.5);background-color:#fff;background-repeat:no-repeat;z-index:2147483400;pointer-events:none;overflow:hidden";
      var cr = document.createElement("div"); cr.style.cssText = "position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(#2F80ED,#2F80ED) center/1.5px 100% no-repeat,linear-gradient(#2F80ED,#2F80ED) center/100% 1.5px no-repeat;opacity:.9"; loupe.appendChild(cr); document.body.appendChild(loupe); }
    loupe.style.backgroundImage = "url(" + url + ")"; loupe.style.backgroundSize = (nw * z).toFixed(1) + "px " + (nh * z).toFixed(1) + "px";
    loupe.style.backgroundPosition = (60 - p[0] * z).toFixed(1) + "px " + (60 - p[1] * z).toFixed(1) + "px";
    loupe.style.left = clamp(c[0] - 60, 4, window.innerWidth - 124) + "px"; loupe.style.top = Math.max(4, c[1] - 170) + "px";
  }
  function loupeOff(){ if (loupe){ loupe.remove(); loupe = null; } }

  /* ===== 寸法で大きさを合わせる（2本指で拡大・置いた点は指で動かせる） ===== */
  function calib(then){
    if (!TR || !TR.nw){ msg("先に写真を入れてください"); return; }
    if (!capOn()){ msg("図面の画面で使ってください"); return; }
    md = "cal"; var P = [], zm = null, quit = [then === "after" ? "あとで" : "やめる", function(){ endMode(); }];
    function marks(){
      if (!ov) return; while (ov.firstChild) ov.removeChild(ov.firstChild);
      var r = cap.getBoundingClientRect(), S2 = P.map(function(p){ var s = photoScr(p); return s ? [s[0] - r.left, s[1] - r.top] : null; });
      if (S2.length === 2 && S2[0] && S2[1]){ var ln = document.createElementNS(NS, "line"); ln.setAttribute("x1", S2[0][0]); ln.setAttribute("y1", S2[0][1]); ln.setAttribute("x2", S2[1][0]); ln.setAttribute("y2", S2[1][1]); ln.setAttribute("stroke", "#2563B0"); ln.setAttribute("stroke-width", 2); ln.setAttribute("stroke-dasharray", "6 4"); ov.appendChild(ln); }
      S2.forEach(function(s, i){ if (!s) return;
        var c = document.createElementNS(NS, "circle"); c.setAttribute("cx", s[0]); c.setAttribute("cy", s[1]); c.setAttribute("r", 9); c.setAttribute("fill", "rgba(37,99,176,.15)"); c.setAttribute("stroke", "#2563B0"); c.setAttribute("stroke-width", 2.5); ov.appendChild(c);
        var c2 = document.createElementNS(NS, "circle"); c2.setAttribute("cx", s[0]); c2.setAttribute("cy", s[1]); c2.setAttribute("r", 1.8); c2.setAttribute("fill", "#2563B0"); ov.appendChild(c2);
        var t = document.createElementNS(NS, "text"); t.setAttribute("x", s[0] + 12); t.setAttribute("y", s[1] - 11); t.setAttribute("font-size", 15); t.setAttribute("font-weight", 800); t.setAttribute("fill", "#2563B0"); t.textContent = String(i + 1); ov.appendChild(t); });
    }
    function stage(){
      if (P.length === 0) barShow("写真の中の寸法線の、はしを2か所タップ（1か所目）。2本指で拡大できます", [quit]);
      else if (P.length === 1) barShow("もう1つのはしをタップ（2か所目）。点は指で動かして直せます", [["やり直す", reset], quit]);
      else barShow("点は指で動かして直せます。合ったら［長さを入れる］", [["やり直す", reset], quit, ["長さを入れる", askLen]]);
    }
    function reset(){ P = []; marks(); stage(); }
    function askLen(){
      var d = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]);
      if (d < 8){ msg("2か所が近すぎます。寸法線の両はしをタップしてください"); reset(); return; }
      try { openPad({ title: "2か所の間の長さ", sub: "写真に書いてある寸法（例：5460）", unit: "mm", value: "", done: function(v){ if (v > 0) setCal(P[0], d, v, then); } }); } catch(x){}
    }
    gest(cap, {
      down: function(p, o){ o.k = -1; P.forEach(function(q, i){ var s = photoScr(q); if (s && dist(s, p) < 30 && (o.k < 0 || dist(s, p) < o.dk)){ o.k = i; o.dk = dist(s, p); } }); },
      move: function(p, o){ if (o.k < 0) return; var q = photoAt(p); if (q){ P[o.k] = q; marks(); } },
      up: function(p, o){ if (o.k >= 0){ marks(); return; } if (o.moved || Date.now() - o.t > 700 || P.length >= 2) return; var q = photoAt(p); if (!q) return; P.push(q); marks(); stage(); },
      pinchStart: function(pin){ zm = zoomer(); if (zm) zm.start(pin); },
      pinch: function(m, r, pin){ if (zm){ zm.move(m, r, pin); marks(); } },
      pinchEnd: function(){ if (zm) zm.end(); zm = null; marks(); }
    });
    stage();
  }
  function setCal(p1, d, v, then){
    var mmpp = v / d, out = hasOutline() && TR.w > 0;
    if (out){ var k0 = TR.w / TR.nw, m1x = TR.x + p1[0] * k0, m1y = TR.y + p1[1] * k0; TR.w = TR.nw * mmpp; TR.x = m1x - p1[0] * mmpp; TR.y = m1y - p1[1] * mmpp; }
    TR.cal = 1; TR.mmpp = mmpp; store(); endMode(); redraw();
    if (out){ msg("写真の大きさを合わせました。次に、指で写真を外形に重ねてください"); setTimeout(move, 50); }
    else msg("寸法を覚えました。このまま写真の外形をなぞってください（2本指で拡大できます。なぞった形が写真の寸法になります）");
  }

  /* ===== 指で位置を合わせる（1本指＝写真を動かす・2本指＝図面の拡大・移動） ===== */
  function move(){
    if (!TR || !TR.nw || !hasOutline()){ msg("外形を描いてから使えます"); return; }
    if (!capOn()){ msg("図面の画面で使ってください"); return; }
    md = "mv"; var g0s = { x: TR.x, y: TR.y, w: TR.w }, zm = null;
    barShow("1本指で写真を動かす。2本指で拡大・移動。外形に重なったら［OK］", [["元に戻す", function(){ TR.x = g0s.x; TR.y = g0s.y; TR.w = g0s.w; liveImg(); }], ["OK", function(){ store(); endMode(); redraw(); msg("下絵の位置を決めました"); }]]);
    gest(cap, {
      down: function(p, o){ o.mm0 = toMM(p); o.x0 = TR.x; o.y0 = TR.y; },
      move: function(p, o){ var q = toMM(p); if (!q || !o.mm0) return; TR.x = o.x0 + q[0] - o.mm0[0]; TR.y = o.y0 + q[1] - o.mm0[1]; liveImg(); },
      pinchStart: function(pin){ zm = zoomer(); if (zm) zm.start(pin); },
      pinch: function(m, r, pin){ if (zm) zm.move(m, r, pin); },
      pinchEnd: function(){ if (zm) zm.end(); zm = null; }
    });
  }
  function endMode(){ md = null; capOff(); barHide(); }

  /* ===== 四隅を合わせる・切り抜き・回す（iPhone の「書類をスキャン」と同じ形） ===== */
  function order(Q){   /* 左上・右上・右下・左下 の順に並べ直す */
    var tl = Q[0], tr = Q[0], br = Q[0], bl = Q[0];
    Q.forEach(function(p){ if (p[0] + p[1] < tl[0] + tl[1]) tl = p; if (p[0] + p[1] > br[0] + br[1]) br = p; if (p[0] - p[1] > tr[0] - tr[1]) tr = p; if (p[0] - p[1] < bl[0] - bl[1]) bl = p; });
    return [tl, tr, br, bl].map(function(p){ return [p[0], p[1]]; });
  }
  function area(Q){ var a = 0; for (var i = 0; i < 4; i++){ var p = Q[i], q = Q[(i + 1) % 4]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; }
  function detect(C){   /* 紙の四隅を探す：小さく縮めて明るい所（紙）の一番大きなかたまりの四隅。見つからなければ null */
    try {
      var k = 320 / Math.max(C.width, C.height), w = Math.max(8, Math.round(C.width * k)), h = Math.max(8, Math.round(C.height * k)), c = document.createElement("canvas"); c.width = w; c.height = h;
      var g = c.getContext("2d"); g.drawImage(C, 0, 0, w, h); var px = g.getImageData(0, 0, w, h).data, n = w * h, Y = new Uint8Array(n), hist = new Uint32Array(256), i;
      for (i = 0; i < n; i++){ Y[i] = (px[i * 4] * .299 + px[i * 4 + 1] * .587 + px[i * 4 + 2] * .114) | 0; hist[Y[i]]++; }
      var sum = 0, sB = 0, wB = 0, best = 0, thr = 128; for (i = 0; i < 256; i++) sum += i * hist[i];
      for (i = 0; i < 256; i++){ wB += hist[i]; if (!wB) continue; var wF = n - wB; if (!wF) break; sB += i * hist[i]; var mB = sB / wB, mF = (sum - sB) / wF, vv = wB * wF * (mB - mF) * (mB - mF); if (vv > best){ best = vv; thr = i; } }
      var lab = new Int32Array(n), st = new Int32Array(n), bestA = 0, bestL = 0, L = 0;
      for (i = 0; i < n; i++){
        if (lab[i] || Y[i] <= thr) continue; L++; var sp = 0, a = 0; st[sp++] = i; lab[i] = L;
        while (sp){ var j = st[--sp], x = j % w; a++;
          if (x > 0 && !lab[j - 1] && Y[j - 1] > thr){ lab[j - 1] = L; st[sp++] = j - 1; }
          if (x < w - 1 && !lab[j + 1] && Y[j + 1] > thr){ lab[j + 1] = L; st[sp++] = j + 1; }
          if (j >= w && !lab[j - w] && Y[j - w] > thr){ lab[j - w] = L; st[sp++] = j - w; }
          if (j < n - w && !lab[j + w] && Y[j + w] > thr){ lab[j + w] = L; st[sp++] = j + w; } }
        if (a > bestA){ bestA = a; bestL = L; }
      }
      if (bestA < n * .15) return null;
      var Q = null; for (i = 0; i < n; i++){ if (lab[i] !== bestL) continue; var p = [i % w + .5, ((i / w) | 0) + .5]; if (!Q) Q = [p, p, p, p]; else { if (p[0] + p[1] < Q[0][0] + Q[0][1]) Q[0] = p; if (p[0] - p[1] > Q[1][0] - Q[1][1]) Q[1] = p; if (p[0] + p[1] > Q[2][0] + Q[2][1]) Q[2] = p; if (p[0] - p[1] < Q[3][0] - Q[3][1]) Q[3] = p; } }
      Q = Q.map(function(p){ return [clamp(p[0] / k, 0, C.width), clamp(p[1] / k, 0, C.height)]; });
      return area(Q) > C.width * C.height * .15 ? Q : null;
    } catch(e){ return null; }
  }
  function inset(C){ var w = C.width, h = C.height; return [[w * .04, h * .04], [w * .96, h * .04], [w * .96, h * .96], [w * .04, h * .96]]; }
  function solveH(D, Sq){   /* 出来上がりの点 (u,v) → 元の写真の点 (x,y) の変換（4点から） */
    var A = [], b = [], i, c, r, k;
    for (i = 0; i < 4; i++){ var u = D[i][0], v = D[i][1], x = Sq[i][0], y = Sq[i][1]; A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]); b.push(x); A.push([0, 0, 0, u, v, 1, -u * y, -v * y]); b.push(y); }
    for (c = 0; c < 8; c++){
      var p = c; for (r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      var t = A[c]; A[c] = A[p]; A[p] = t; t = b[c]; b[c] = b[p]; b[p] = t;
      if (Math.abs(A[c][c]) < 1e-12) return null;
      for (r = c + 1; r < 8; r++){ var f = A[r][c] / A[c][c]; for (k = c; k < 8; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; }
    }
    var hh = new Array(8); for (c = 7; c >= 0; c--){ var s = b[c]; for (k = c + 1; k < 8; k++) s -= A[c][k] * hh[k]; hh[c] = s / A[c][c]; }
    return hh;
  }
  function warp(C, Q){   /* 四隅の中を、真上から見た長方形に直す */
    var wA = (dist(Q[0], Q[1]) + dist(Q[3], Q[2])) / 2, hA = (dist(Q[0], Q[3]) + dist(Q[1], Q[2])) / 2, k = Math.min(1, 1600 / Math.max(wA, hA));
    var W = Math.max(16, Math.round(wA * k)), H = Math.max(16, Math.round(hA * k)), h = solveH([[0, 0], [W, 0], [W, H], [0, H]], Q); if (!h) return null;
    var sw = C.width, sh = C.height, sd = C.getContext("2d").getImageData(0, 0, sw, sh).data, o = document.createElement("canvas"); o.width = W; o.height = H;
    var og = o.getContext("2d"), od = og.createImageData(W, H), D = od.data, j = 0, u, v, ch;
    for (v = 0; v < H; v++){ for (u = 0; u < W; u++, j += 4){
      var z = h[6] * u + h[7] * v + 1, x = (h[0] * u + h[1] * v + h[2]) / z, y = (h[3] * u + h[4] * v + h[5]) / z;
      if (x < 0) x = 0; else if (x > sw - 1.001) x = sw - 1.001; if (y < 0) y = 0; else if (y > sh - 1.001) y = sh - 1.001;
      var x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i0 = (y0 * sw + x0) * 4, i1 = i0 + 4, i2 = i0 + sw * 4, i3 = i2 + 4;
      for (ch = 0; ch < 3; ch++) D[j + ch] = (sd[i0 + ch] * (1 - fx) + sd[i1 + ch] * fx) * (1 - fy) + (sd[i2 + ch] * (1 - fx) + sd[i3 + ch] * fx) * fy;
      D[j + 3] = 255; } }
    og.putImageData(od, 0, 0); return o;
  }
  function editor(srcIm, done){
    var SRC = document.createElement("canvas"), k0 = Math.min(1, 2400 / Math.max(srcIm.width, srcIm.height));
    SRC.width = Math.round(srcIm.width * k0); SRC.height = Math.round(srcIm.height * k0); SRC.getContext("2d").drawImage(srcIm, 0, 0, SRC.width, SRC.height);
    var found = detect(SRC), Q = found || inset(SRC), Z = { s: 1, tx: 0, ty: 0 }, G = null, url = SRC.toDataURL("image/jpeg", .85);
    var ed = document.createElement("div"); ed.id = "sh787Ed";
    ed.style.cssText = "position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483300;background:#111;display:flex;flex-direction:column;color:#fff;font-size:15px;font-weight:700";
    var top = document.createElement("div"); top.style.cssText = "padding:calc(env(safe-area-inset-top,0px) + 12px) 14px 10px;text-align:center;line-height:1.5";
    top.innerHTML = '<div id="sh787T">' + (found ? "紙の四隅を見つけました。ずれていたら角を指で動かしてください" : "青い枠の角を、紙の四隅に合わせてください") + '</div><div style="font-size:12px;font-weight:500;opacity:.75">2本指で拡大できます</div>';
    var stg = document.createElement("div"); stg.style.cssText = "flex:1 1 auto;position:relative;overflow:hidden;touch-action:none";
    var wrap = document.createElement("div"); wrap.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;transform-origin:0 0";
    var img = document.createElement("img"); img.alt = ""; img.style.cssText = "position:absolute;max-width:none;pointer-events:none;user-select:none"; img.src = url;
    var sv = document.createElementNS(NS, "svg"); sv.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none";
    wrap.appendChild(img); wrap.appendChild(sv); stg.appendChild(wrap);
    var bot = document.createElement("div"); bot.style.cssText = "display:flex;gap:8px;padding:10px 10px calc(env(safe-area-inset-bottom,0px) + 10px);background:#1d1d1d";
    function btn(t, fn, main){ var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.style.cssText = BB + ";flex:1 1 0;padding:0 6px" + (main ? ";background:#2F80ED;color:#fff;border-color:#2F80ED" : ""); b.onclick = fn; bot.appendChild(b); return b; }
    ["pointerdown", "pointermove", "pointerup", "pointercancel", "click", "touchstart", "touchmove", "touchend"].forEach(function(t){ ed.addEventListener(t, function(e){ e.stopPropagation(); }); });
    ed.appendChild(top); ed.appendChild(stg); ed.appendChild(bot); document.body.appendChild(ed);
    function layout(){ var W = stg.clientWidth, H = stg.clientHeight, dk = Math.min((W - 40) / SRC.width, (H - 40) / SRC.height); G = { W: W, H: H, dk: dk, ox: (W - SRC.width * dk) / 2, oy: (H - SRC.height * dk) / 2 };
      img.style.left = G.ox + "px"; img.style.top = G.oy + "px"; img.style.width = SRC.width * dk + "px"; img.style.height = SRC.height * dk + "px"; draw(); }
    function apply(){ wrap.style.transform = (Z.s === 1 && !Z.tx && !Z.ty) ? "" : "translate(" + Z.tx + "px," + Z.ty + "px) scale(" + Z.s + ")"; draw(); }
    function loc(p){ return [G.ox + p[0] * G.dk, G.oy + p[1] * G.dk]; }
    function scr(p){ var R = stg.getBoundingClientRect(), l = loc(p); return [R.left + Z.tx + l[0] * Z.s, R.top + Z.ty + l[1] * Z.s]; }
    function src(c){ var R = stg.getBoundingClientRect(), lx = (c[0] - R.left - Z.tx) / Z.s, ly = (c[1] - R.top - Z.ty) / Z.s; return [clamp((lx - G.ox) / G.dk, 0, SRC.width), clamp((ly - G.oy) / G.dk, 0, SRC.height)]; }
    function draw(){
      if (!G) return; var L = Q.map(loc), r = 13 / Z.s, sw = 2 / Z.s, poly = L.map(function(p){ return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ");
      var h = '<path fill="rgba(0,0,0,.5)" fill-rule="evenodd" d="M-5000 -5000H' + (G.W + 5000) + "V" + (G.H + 5000) + 'H-5000Z M' + L.map(function(p){ return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" L") + 'Z"/>';
      h += '<polygon points="' + poly + '" fill="rgba(47,128,237,.12)" stroke="#2F80ED" stroke-width="' + sw + '"/>';
      L.forEach(function(p){ h += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + r + '" fill="rgba(255,255,255,.25)" stroke="#fff" stroke-width="' + (sw * 1.4) + '"/>'; });
      sv.innerHTML = h;
    }
    function close(){ ed.remove(); loupeOff(); window.removeEventListener("resize", layout); }
    gest(stg, {
      down: function(p, o){ o.c = -1; Q.forEach(function(q, i){ var s = scr(q), d = dist(s, p); if (d < 40 && (o.c < 0 || d < o.d)){ o.c = i; o.d = d; } }); o.z0 = { tx: Z.tx, ty: Z.ty }; },
      move: function(p, o){
        if (o.c >= 0){ Q[o.c] = src(p); draw(); loupeShow(url, SRC.width, SRC.height, Math.max(G.dk * Z.s * 3, .9), p, Q[o.c]); return; }
        if (Z.s > 1){ Z.tx = clamp(o.z0.tx + p[0] - o.p0[0], G.W - G.W * Z.s, 0); Z.ty = clamp(o.z0.ty + p[1] - o.p0[1], G.H - G.H * Z.s, 0); apply(); }
      },
      up: function(){ loupeOff(); }, cancel: function(){ loupeOff(); },
      pinchStart: function(pin){ var R = stg.getBoundingClientRect(); loupeOff(); pin.z0 = { s: Z.s, tx: Z.tx, ty: Z.ty }; pin.L0 = [(pin.m0[0] - R.left - Z.tx) / Z.s, (pin.m0[1] - R.top - Z.ty) / Z.s]; },
      pinch: function(m, r, pin){ var R = stg.getBoundingClientRect(), s = clamp(pin.z0.s * r, 1, 8); Z.s = s; Z.tx = clamp(m[0] - R.left - pin.L0[0] * s, G.W - G.W * s, 0); Z.ty = clamp(m[1] - R.top - pin.L0[1] * s, G.H - G.H * s, 0); apply(); },
      pinchEnd: function(){ if (Z.s < 1.03){ Z = { s: 1, tx: 0, ty: 0 }; apply(); } }
    });
    btn("やめる", function(){ close(); });
    btn("⟳ 回す", function(){ var c = document.createElement("canvas"); c.width = SRC.height; c.height = SRC.width; var g = c.getContext("2d"); g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(SRC, 0, 0); var H0 = SRC.height; Q = order(Q.map(function(p){ return [H0 - p[1], p[0]]; })); SRC = c; url = SRC.toDataURL("image/jpeg", .85); img.src = url; Z = { s: 1, tx: 0, ty: 0 }; apply(); layout(); });
    btn("全体", function(){ Q = [[0, 0], [SRC.width, 0], [SRC.width, SRC.height], [0, SRC.height]]; draw(); });
    btn("完了", function(){ document.getElementById("sh787T").textContent = "真上から見た形に直しています…"; setTimeout(function(){ var out = null; try { out = warp(SRC, order(Q)); } catch(e){ out = null; } close(); if (out) done(out); else msg("写真を直せませんでした。角の位置を確かめてください"); }, 30); }, true);
    window.addEventListener("resize", layout); layout();
  }

  /* ===== 写真を入れる ===== */
  function pick(){
    var inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*";
    inp.onchange = function(){
      var f = inp.files && inp.files[0]; if (!f) return; var rd = new FileReader();
      rd.onload = function(){ var im = new Image(); im.onload = function(){ closeSheet(); editor(im, take); }; im.onerror = function(){ msg("写真を読めませんでした"); }; im.src = rd.result; };
      rd.readAsDataURL(f);
    };
    inp.click();
  }
  function recrop(){ if (!TR || !IMG) return; closeSheet(); editor(IMG, take); }
  function take(im){
    var enc = function(L, q){ var k = Math.min(1, L / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); return { src: c.toDataURL("image/jpeg", q), nw: c.width, nh: c.height }; };
    var e = enc(1600, .72), vm = TR ? TR.vm : "c", dk = TR ? TR.dk : 2;
    TR = { src: e.src, nw: e.nw, nh: e.nh, ar: e.nh / e.nw, x: 0, y: 0, w: e.nw * 5, op: .85, vm: vm || "c", dk: dk == null ? 2 : dk, cal: 0 };
    if (hasOutline()){ var O = bbox(), s = Math.min(O.w / e.nw, O.h / e.nh); TR.w = e.nw * s; TR.x = O.x0 + (O.w - TR.w) / 2; TR.y = O.y0 + (O.h - TR.w * e.nh / e.nw) / 2; }
    if (!store()){ var e2 = enc(1200, .6); TR.src = e2.src; TR.nw = e2.nw; TR.nh = e2.nh; TR.ar = e2.nh / e2.nw; TR.w = TR.w * e.nw / e2.nw; store(); }
    TRpid = pid(); IMG = null; CACHE = { k: "", url: "", busy: "" }; natLoad(); kReset();
    var wait = setInterval(function(){ if (CACHE.url || !TR){ clearInterval(wait); redraw(); calib("after"); } }, 120);
    setTimeout(function(){ clearInterval(wait); }, 8000);
  }

  /* ===== 下絵の画面（上の［下絵］から） ===== */
  function closeSheet(){ var m = document.getElementById("modal"); if (m && document.getElementById("sh786Sheet")) m.hidden = true; }
  function sheetThumb(){ var t = document.getElementById("sh786Th"); if (t && CACHE.url){ t.src = CACHE.url; t.style.opacity = op(); } }
  function sheet(){
    endMode(); load();
    var mb = document.getElementById("mbox"), mo = document.getElementById("modal"); if (!mb || !mo) return;
    var B = function(id, t, pr){ return '<button type="button" id="' + id + '"' + (pr != null ? ' aria-pressed="' + (pr ? "true" : "false") + '"' : "") + ' style="flex:1 1 0;min-height:46px;font-size:15px">' + t + "</button>"; };
    var h = '<div id="sh786Sheet"><h3 style="margin:0 0 6px">下絵（図面の写真）</h3>';
    if (!TR){
      h += '<p class="hint" style="margin:0 0 10px;line-height:1.6">紙の図面の写真を、図面の下に敷いてなぞれます。<br>斜めに撮っても、紙の四隅を合わせれば真上から見た形に直します。</p>';
      h += '<div style="display:flex;gap:8px">' + B("sh786Pick", "📷 写真を入れる") + "</div>";
    } else {
      h += '<div style="background:#fff;border:1px solid #D8CBB2;border-radius:4px;padding:4px;text-align:center;margin-bottom:8px"><img id="sh786Th" alt="" style="max-width:100%;max-height:150px;opacity:' + op() + '"></div>';
      h += '<div style="font-size:13px;font-weight:700;color:#6B5B45;margin:2px 0 4px">見え方</div><div style="display:flex;gap:8px">' + B("sh786Vc", "くっきり（線だけ）", (TR.vm || "c") === "c") + B("sh786Vp", "写真のまま", TR.vm === "p") + "</div>";
      h += '<div style="font-size:13px;font-weight:700;color:#6B5B45;margin:8px 0 4px">濃さ</div><div style="display:flex;gap:8px">' + B("sh786D0", "薄い", TR.dk === 0) + B("sh786D1", "普通", TR.dk === 1) + B("sh786D2", "濃い", TR.dk == null || TR.dk === 2) + "</div>";
      h += '<div style="display:flex;gap:8px;margin-top:12px">' + B("sh786Cal", TR.cal ? "寸法で合わせ直す" : "寸法で大きさを合わせる") + (hasOutline() ? B("sh786Mv", "指で位置を合わせる") : "") + "</div>";
      h += '<div style="display:flex;gap:8px;margin-top:8px">' + B("sh786Crop", "切り抜き・四隅") + B("sh786Pick", "写真を変える") + "</div>";
      h += '<div style="display:flex;gap:8px;margin-top:8px">' + B("sh786Hide", TR.hide ? "下絵を出す" : "下絵を隠す") + B("sh786Del", "下絵を消す") + "</div>";
      if (TR.cal) h += '<p class="hint" style="margin:8px 0 0">寸法を合わせてあります（写真の1画素＝' + (Math.round(TR.mmpp * 10) / 10) + 'mm）</p>';
    }
    h += '<button type="button" id="sh786X" style="width:100%;margin-top:12px;min-height:44px">閉じる</button></div>';
    mb.innerHTML = h; mo.hidden = false; sheetThumb(); if (TR && !CACHE.url) view();
    var $$ = function(id){ return document.getElementById(id); }, set = function(k, v){ TR[k] = v; store(); kKey = ""; redraw(); sheet(); };
    $$("sh786X").onclick = closeSheet;
    if ($$("sh786Pick")) $$("sh786Pick").onclick = pick;
    if (!TR) return;
    $$("sh786Vc").onclick = function(){ set("vm", "c"); };
    $$("sh786Vp").onclick = function(){ TR.vm = "p"; if (TR.dk == null || TR.dk === 2) TR.dk = 1; set("vm", "p"); };
    [0, 1, 2].forEach(function(i){ $$("sh786D" + i).onclick = function(){ set("dk", i); }; });
    $$("sh786Cal").onclick = function(){ closeSheet(); calib(); };
    if ($$("sh786Mv")) $$("sh786Mv").onclick = function(){ closeSheet(); move(); };
    $$("sh786Crop").onclick = recrop;
    $$("sh786Hide").onclick = function(){ set("hide", !TR.hide); };
    $$("sh786Del").onclick = function(){ var b = $$("sh786Del"); if (b.dataset.k !== "1"){ b.dataset.k = "1"; b.textContent = "本当に消す"; return; } TR = null; store(); CACHE = { k: "", url: "", busy: "" }; IMG = null; closeSheet(); redraw(); msg("下絵を消しました"); };
  }

  /* ===== 上の帯の［下絵］ ===== */
  function ensureBtn(){
    var r = root(), b = document.getElementById("sh786Btn");
    if (!on() || !r || r.style.display === "none"){ if (b) b.remove(); return; }
    var top = r.firstElementChild, g = document.getElementById("fl709"); if (!top || !g || g.parentNode !== top) return;
    if (!b || b.parentNode !== top){ if (b) b.remove(); b = document.createElement("button"); b.type = "button"; b.id = "sh786Btn"; b.textContent = "下絵"; b.style.cssText = "margin-left:auto;height:44px;min-width:56px;padding:0 10px;font-size:15px;flex:0 0 auto"; b.onclick = sheet; top.insertBefore(b, g); }
    if (g.style.marginLeft !== "6px") g.style.marginLeft = "6px";
    var has = !!(load() && !TR.hide); if (b.getAttribute("aria-pressed") !== String(has)) b.setAttribute("aria-pressed", String(has));
    /* CAD-787 翔伍「ずっと下絵あると邪魔、隠したい時隠せる様に」：写真がある時は［下絵］の右に［隠す］／［出す］。1回押すだけで切り替え */
    var eye = document.getElementById("sh787Eye");
    if (!TR){ if (eye) eye.remove(); return; }
    if (!eye || eye.parentNode !== top){ if (eye) eye.remove(); eye = document.createElement("button"); eye.type = "button"; eye.id = "sh787Eye"; eye.style.cssText = "margin-left:4px;height:44px;min-width:48px;padding:0 8px;font-size:14px;flex:0 0 auto";
      eye.onclick = function(){ if (!load()) return; TR.hide = !TR.hide; store(); kKey = ""; redraw(); msg(TR.hide ? "下絵を隠しました（［出す］でまた出ます）" : "下絵を出しました"); ensureBtn(); };
      top.insertBefore(eye, g); }
    var lab = TR.hide ? "出す" : "隠す"; if (eye.textContent !== lab) eye.textContent = lab;
  }
  setInterval(function(){ try { ensureBtn(); if (md !== "cal") kSync(false); } catch(e){} }, 400);
  window.addEventListener("resize", function(){ kKey = ""; kBase = null; });

  /* CAD-813（翔伍「置いた物も隠すボタンが欲しい。電気とか下駄箱で見たい所が見れない」）：上の帯に［物を隠す］／［物を出す］。1回押すだけで切り替え。覚えておく */
  (function(){
    var st = document.createElement("style"); st.textContent = "svg.zz813 text[data-lk]{display:none} svg.hd813 .zobj{display:none}"; document.head.appendChild(st);
    function ensure813(){
      var r = root(), b = document.getElementById("obj813Btn"); if (!on() || !r || r.style.display === "none"){ if (b) b.remove(); return; }
      var sv = null, sa = 0; r.querySelectorAll("svg").forEach(function(x){ var q = x.getBoundingClientRect(); if (q.width * q.height > sa && !x.closest("#kakuLayer")){ sa = q.width * q.height; sv = x; } }); var mid = sv && sv.parentElement; if (!mid || sa < 40000) return;   /* 図面の右上の角（上の帯は 1F・2F が押し出されるので置かない） */
      if (!b || b.parentNode !== mid){ if (b) b.remove(); b = document.createElement("button"); b.type = "button"; b.id = "obj813Btn"; b.style.cssText = "position:absolute;top:8px;right:8px;z-index:4;min-height:40px;padding:0 10px;border-radius:10px;border:1px solid #B8923F;background:#fff;color:#382E24;font:inherit;font-size:13px;font-weight:800;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.12)";
        /* CAD-896（翔伍 12/03 の仕様）：ボタンはいつでも指で引っぱって動かせる（iPhone のコントロールセンターのボタンと同じ）。押すだけなら今まで通り切り替え。
           置いた場所は新しい保存キー obj896Pos（図面の枠の中の割合）に覚える。前からあるキーは変えない */
        b.addEventListener("pointerdown", function(e){ e.stopPropagation(); if (!e.isPrimary) return;
          var R = mid.getBoundingClientRect(), Q = b.getBoundingClientRect(), d = { sx: e.clientX, sy: e.clientY, ox: Q.left - R.left, oy: Q.top - R.top, mv: false };
          try { b.setPointerCapture(e.pointerId); } catch(x){}
          var mv = function(ev){ var dx = ev.clientX - d.sx, dy = ev.clientY - d.sy; if (!d.mv && Math.hypot(dx, dy) < 8) return; d.mv = true; ev.preventDefault();
            var R2 = mid.getBoundingClientRect(), W = b.offsetWidth, H = b.offsetHeight, x = Math.max(4, Math.min(R2.width - W - 4, d.ox + dx)), y = Math.max(4, Math.min(R2.height - H - 4, d.oy + dy));
            b.style.left = x + "px"; b.style.top = y + "px"; b.style.right = "auto"; b.style.opacity = ".85"; };
          var up = function(){ b.removeEventListener("pointermove", mv); b.removeEventListener("pointerup", up); b.removeEventListener("pointercancel", up); b.style.opacity = "";
            if (d.mv){ b.__drag896 = true; setTimeout(function(){ b.__drag896 = false; }, 350); var R3 = mid.getBoundingClientRect(); try { localStorage.setItem("obj896Pos", JSON.stringify({ x: parseFloat(b.style.left) / Math.max(1, R3.width - b.offsetWidth), y: parseFloat(b.style.top) / Math.max(1, R3.height - b.offsetHeight) })); } catch(x){} } };
          b.addEventListener("pointermove", mv); b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); });
        b.style.touchAction = "none";
        b.onclick = function(){ if (b.__drag896) return; var h = localStorage.getItem("hideObj813") !== "1"; try { localStorage.setItem("hideObj813", h ? "1" : "0"); } catch(e){} try { if (window.ZUMEN) ZUMEN.view(ZUMEN.view()); } catch(e){} msg(h ? "置いた物（電気・設備・家具）を隠しました。［物を出す］で戻ります" : "置いた物を出しました"); ensure813(); };
        mid.appendChild(b);
        try { var P896 = JSON.parse(localStorage.getItem("obj896Pos") || "null"); if (P896 && isFinite(P896.x) && isFinite(P896.y)){ var R4 = mid.getBoundingClientRect(); b.style.right = "auto"; b.style.left = Math.max(4, Math.min(R4.width - b.offsetWidth - 4, P896.x * (R4.width - b.offsetWidth))) + "px"; b.style.top = Math.max(4, Math.min(R4.height - b.offsetHeight - 4, P896.y * (R4.height - b.offsetHeight))) + "px"; } } catch(x){} }
      var hd = localStorage.getItem("hideObj813") === "1", lab = hd ? "物を出す" : "物を隠す"; if (b.textContent !== lab || b.__hd896 !== hd){ b.textContent = lab; b.__hd896 = hd;
        /* CAD-896（翔伍 12/03）：隠している間はボタンを赤くする（テーマの !important に負けないよう important で付ける） */
        if (hd){ b.style.setProperty("background", "#C62828", "important"); b.style.setProperty("color", "#fff", "important"); b.style.setProperty("border-color", "#C62828", "important"); }
        else { b.style.removeProperty("background"); b.style.removeProperty("color"); b.style.removeProperty("border-color"); b.style.background = "#fff"; } }
    }
    setInterval(function(){ try { ensure813(); } catch(e){} }, 400);
  })();
  window.SHITAE786 = { v: 2, fill: fill, sheet: sheet, calib: calib, move: move, state: function(){ load(); return TR ? { x: TR.x, y: TR.y, w: TR.w, nw: TR.nw, nh: TR.nh, cal: TR.cal || 0, mmpp: TR.mmpp || 0, vm: TR.vm || "c", dk: TR.dk, hide: !!TR.hide, ready: !!CACHE.url } : null; },
    zoom: function(){ return { s: ZK.s, tx: ZK.tx, ty: ZK.ty }; }, _take: take, _setCal: setCal, _end: endMode, _detect: detect, _warp: warp };
})();
