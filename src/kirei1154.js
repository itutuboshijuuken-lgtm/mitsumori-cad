// @block kirei1154
/* ===== CAD-1154：［綺麗に撮る］（Opus 12/16）=====
   翔伍 12/16「綺麗に撮るをやって」（前に話して決めた形：歩けないモードで、押したらその場所で1枚だけ時間をかけて描く。
   紹介に使う絵は、アプリで本当に出せる物だけ＝この口で描いた絵だけを使う）
   ・歩ける立体の下の列に［綺麗に撮る］。押すと、今の場所・向きのまま、光の跳ね返りを計算して1枚を描く。
     描く仕組みは kirei.js（three-gpu-pathtracer・MIT）。押した時だけ読み込むので、普段のアプリは重くならない。
   ・描いている間も絵がだんだん綺麗になる。［ここで止める］＝その時点で仕上げ／［やめる］＝描かずに戻る。
   ・形・色・柄は今の立体と同じ物。写しを作って描くので、今の立体の中身は変えない。
   ・空と外の景色：今の立体の空の絵（sky）を、そのまま空の明かりにする。
     日ざし：北の向き（S.north）から、冬〜春の午後2時ごろの向き（南南西＝方位210°・高さ30°）。
   ・タップ用の透明な板・ダウンライトの光の溜まり（どちらも見せかけ）は描かない。光は計算で出す。
   ・ざらつき消し：色柄は普通の立体からくっきり取り、光だけをならしてから掛け合わせる（柄がぼやけない）。
   ・明るさは自動（部屋の明るさの真ん中に合わせる）。夜はまだ（器具の光の強さを合わせていない）。
   ・試して分かった事（12/16 綾羅木）：この部品は、色が何種類もある部品の色の番号を取り違える・片面の壁は裏から光が抜ける
     → 写しを作る時に、色ごとに部品を分ける・両面にする、で直してある。
   口：window.KIREI1154 = { start(opt), stop(), close(), state() }
       opt：long＝絵の長い辺の画素（1200）、target＝重ねる回数（160）、maxMs＝時間の上限（150000） */
(function(){
  "use strict";
  var AZ = 210, EL = 30, SUN = 8, KEY = 0.25;
  var BTN = null, RUN = null, LOADP = null;
  var BS = "height:44px;padding:0 16px;border:1px solid var(--line,#DCE3EB);border-radius:10px;background:#fff;color:var(--ink,#18202A);font-size:15px;font-weight:700;font-family:inherit";
  function el(t, css, txt){ var e = document.createElement(t); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; }
  function rit(){ return !!(window.RITTAI && RITTAI.isOpen && RITTAI.isOpen()); }
  /* CAD-1155：ボタンはいったん出さない（翔伍 12/16「綺麗に撮るはクオリティ低すぎ。あんなできならいらん」）。
     床・壁を写真の素材に替えてから、もう一度出すか決める。中身（KIREI1154.start）はそのまま残す */
  var SHOW = false;
  setInterval(function(){ try { if (SHOW && rit() && RITTAI.button && (!BTN || !BTN.isConnected)) BTN = RITTAI.button("kirei1154", "綺麗に撮る", function(){ start(); }); } catch(e){} }, 1500);

  function toast(t){
    var root = document.getElementById("rittaiRoot") || document.body, d = el("div", "position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);z-index:9999;background:rgba(24,32,42,.9);color:#fff;padding:12px 16px;border-radius:10px;font-size:14px;max-width:80%;text-align:center", t);
    root.appendChild(d); setTimeout(function(){ if (d.parentNode) d.parentNode.removeChild(d); }, 2600);
  }
  function load(){
    if (window.PT) return Promise.resolve(true);
    if (LOADP) return LOADP;
    LOADP = new Promise(function(res){ var s = document.createElement("script"); s.src = "kirei.js?v=" + encodeURIComponent(window.APP_VER || ""); s.async = true;
      s.onload = function(){ res(!!window.PT); }; s.onerror = function(){ LOADP = null; res(false); }; document.head.appendChild(s); });
    return LOADP;
  }

  /* ===== 画面（立体の上にかぶせる） ===== */
  function ui(){
    var root = document.getElementById("rittaiRoot") || document.body;
    var ov = el("div", "position:absolute;inset:0;z-index:9990;display:flex;flex-direction:column;background:var(--bg,#F7F9FC);color:var(--ink,#18202A);font-size:14px");
    var top = el("div", "display:flex;align-items:center;gap:10px;padding:10px 12px calc(6px);padding-top:calc(10px + env(safe-area-inset-top));min-height:44px");
    var ttl = el("div", "font-weight:700;font-size:16px;white-space:nowrap", "綺麗に撮る"), msg = el("div", "flex:1;font-size:13px;color:#4A5563", "準備しています…");
    top.appendChild(ttl); top.appendChild(msg);
    var bar = el("div", "height:4px;background:#E4E9F0;margin:0 12px;border-radius:2px;overflow:hidden"), barIn = el("div", "height:100%;width:0;background:var(--ai,#2563B0);transition:width .4s");
    bar.appendChild(barIn);
    var mid = el("div", "flex:1;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;margin:8px 0");
    var bot = el("div", "display:flex;gap:10px;justify-content:center;padding:10px 12px;padding-bottom:calc(10px + env(safe-area-inset-bottom))");
    ov.appendChild(top); ov.appendChild(bar); ov.appendChild(mid); ov.appendChild(bot); root.appendChild(ov);
    ["pointerdown", "touchstart", "wheel"].forEach(function(k){ ov.addEventListener(k, function(e){ e.stopPropagation(); }, { passive: true }); });
    return { ov: ov, msg: msg, barIn: barIn, mid: mid, bot: bot };
  }
  function buttons(list){
    var U = RUN && RUN.u; if (!U) return; U.bot.textContent = "";
    list.forEach(function(b){ var x = el("button", BS, b[0]); x.type = "button"; x.onclick = b[1]; U.bot.appendChild(x); });
  }
  function fit(node, W, H){
    var U = RUN && RUN.u; if (!U) return; var r = U.mid.getBoundingClientRect(), s = Math.min((r.width || W) / W, (r.height || H) / H);
    node.style.width = Math.floor(W * s) + "px"; node.style.height = Math.floor(H * s) + "px"; node.style.display = "block";
  }

  /* ===== 今の立体の写し（光の計算用） ===== */
  function skipMat(T, m){ return !m || m.visible === false || m.colorWrite === false || (m.isMeshBasicMaterial && m.transparent) || m.blending === T.AdditiveBlending || (m.transparent && m.opacity <= 0.01); }
  function copyScene(T, scene){
    var NS = new T.Scene(), geos = [], mats = new Map(), sky = null;
    NS.backgroundRotation = new T.Euler(); NS.environmentRotation = new T.Euler();
    scene.updateMatrixWorld(true);
    function mc(m){ if (!mats.has(m)){ var c = skipMat(T, m) ? null : m.clone(); if (c) c.side = T.DoubleSide; mats.set(m, c); } return mats.get(m); }   /* 両面に：片面の壁は、裏から日ざしが抜ける */
    function put(g, m, mw){ var c = mc(m); if (!c) return; var x = new T.Mesh(g, c); x.matrixAutoUpdate = false; x.matrix.copy(mw); NS.add(x); geos.push(g); }
    scene.traverseVisible(function(o){
      if (!o.isMesh || o.isSkinnedMesh) return;
      if (o.name === "sky"){ sky = o; return; }
      var G = o.geometry; if (!G || !G.attributes || !G.attributes.position) return;
      var mws = [];
      if (o.isInstancedMesh){ for (var i = 0; i < o.count; i++){ var mi = new T.Matrix4(); o.getMatrixAt(i, mi); mws.push(new T.Matrix4().multiplyMatrices(o.matrixWorld, mi)); } }
      else mws.push(o.matrixWorld);
      var parts = [];
      if (!Array.isArray(o.material)){ if (!skipMat(T, o.material)){ var g1 = G.clone(); g1.clearGroups(); parts.push([g1, o.material]); } }   /* 1色の部品：箱の面の組分けが、ほかの部品の色を指さないように */
      else {   /* 色が何種類もある部品は、色ごとに部品を分ける（この部品は、部品ごとにしか色の番号を数えない） */
        var gs = G.groups.length ? G.groups : [{ start: 0, count: G.index ? G.index.count : G.attributes.position.count, materialIndex: 0 }];
        gs.forEach(function(gr){
          var m = o.material[gr.materialIndex]; if (skipMat(T, m)) return; var g = new T.BufferGeometry(), end = gr.start + gr.count, k;
          if (G.index){ for (k in G.attributes) g.setAttribute(k, G.attributes[k]); g.setIndex(new T.BufferAttribute(G.index.array.slice(gr.start, end), 1)); }
          else for (k in G.attributes){ var a = G.attributes[k]; if (!a.array) continue; g.setAttribute(k, new T.BufferAttribute(a.array.slice(gr.start * a.itemSize, end * a.itemSize), a.itemSize, a.normalized)); }
          parts.push([g, m]);
        });
      }
      parts.forEach(function(p){ mws.forEach(function(mw, i){ put(i ? p[0].clone() : p[0], p[1], mw); }); });
    });
    return { NS: NS, geos: geos, mats: mats, sky: sky };
  }
  function skyTex(T, sky){   /* 今の立体の空の絵（球の内側に貼った絵）を、空の明かりの絵にする */
    var W = 512, H = 256, f = new Float32Array(W * H * 4), img = sky && sky.material && sky.material.map && sky.material.map.image, px = null;
    if (img && img.width){ var c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d"); g.drawImage(img, 0, 0, W, H); px = g.getImageData(0, 0, W, H).data; }
    var lin = function(v){ v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++){
      var di = (y * W + x) * 4;
      if (px){ var si = ((H - 1 - y) * W + (W - 1 - x)) * 4; f[di] = lin(px[si]); f[di + 1] = lin(px[si + 1]); f[di + 2] = lin(px[si + 2]); }   /* 球の貼り方→空の絵：左右を返す・下から上の順 */
      else { var v = y / (H - 1); if (v < 0.5){ f[di] = 0.32; f[di + 1] = 0.3; f[di + 2] = 0.27; } else { var t = (v - 0.5) * 2; f[di] = 0.95 - 0.5 * t; f[di + 1] = 0.97 - 0.37 * t; f[di + 2] = 1.0 - 0.1 * t; } }
      f[di + 3] = 1;
    }
    var tx = new T.DataTexture(f, W, H, T.RGBAFormat, T.FloatType); tx.mapping = T.EquirectangularReflectionMapping; tx.colorSpace = T.LinearSRGBColorSpace;
    tx.minFilter = tx.magFilter = T.NearestFilter; tx.generateMipmaps = false; tx.needsUpdate = true; return tx;
  }

  /* ===== 始める ===== */
  function start(opt){
    opt = opt || {};
    if (RUN) return false;
    var g = window.RITTAI && RITTAI.ptGet && RITTAI.ptGet();
    if (!g){ toast("立体を開いてから押してください"); return false; }
    if (g.night){ toast("夜は、まだ綺麗に撮れません（昼だけ）"); return false; }
    RUN = { opt: opt, t0: 0, phase: "load", u: ui() };
    buttons([["やめる", close]]);
    load().then(function(ok){ if (!RUN) return; if (!ok) return fail("描く仕組みを読み込めませんでした。電波のある所で、もう一度押してください。"); setTimeout(begin, 30); });
    return true;
  }
  function begin(){
    var T = window.THREE, R = RUN; if (!R) return;
    try {
      var g = RITTAI.ptGet(); if (!g) return fail("立体が閉じられました");
      var cw = g.R.domElement.clientWidth || 800, ch = g.R.domElement.clientHeight || 450, L = R.opt.long || 1200, sc = L / Math.max(cw, ch);
      var W = Math.max(64, Math.round(cw * sc)), H = Math.max(64, Math.round(ch * sc));
      if (!T.Scene.prototype.backgroundRotation){ T.Scene.prototype.backgroundRotation = new T.Euler(); T.Scene.prototype.environmentRotation = new T.Euler(); }   /* この three（r160）に無い項目を、計算の部品が読むため */
      var C = copyScene(T, g.scene); R.C = C; R.env = skyTex(T, C.sky);
      C.NS.environment = R.env; C.NS.background = R.env;
      var nd = (typeof S !== "undefined" && S && S.north) || 0, th = (AZ - nd) * Math.PI / 180, el = EL * Math.PI / 180;   /* S.north＝図面の上が何度の方位か */
      var dir = new T.Vector3(Math.sin(th) * Math.cos(el), Math.sin(el), -Math.cos(th) * Math.cos(el)), box = new T.Box3().setFromObject(C.NS), cen = box.isEmpty() ? new T.Vector3() : box.getCenter(new T.Vector3());
      var sun = new T.DirectionalLight(0xfff1dc, SUN); sun.position.copy(cen).addScaledVector(dir, 60); sun.target.position.copy(cen); C.NS.add(sun); C.NS.add(sun.target);
      C.NS.updateMatrixWorld(true);
      var cv = document.createElement("canvas"), rnd = new T.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }), gl = rnd.getContext();
      var o3 = gl.texImage3D; gl.texImage3D = function(){ gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return o3.apply(gl, arguments); };   /* 重ねた絵（3D）は上下を返さずに入れる決まり */
      rnd.setPixelRatio(1); rnd.setSize(W, H, false); rnd.toneMapping = T.ACESFilmicToneMapping; rnd.toneMappingExposure = 1; rnd.outputColorSpace = T.SRGBColorSpace;
      var cam = g.cam.clone(); cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      var pt = new window.PT.WebGLPathTracer(rnd);
      pt.renderDelay = 0; pt.fadeDuration = 0; pt.minSamples = 0; pt.rasterizeScene = false; pt.dynamicLowRes = false;
      pt.bounces = 5; pt.transmissiveBounces = 6; pt.filterGlossyFactor = 1; pt.multipleImportanceSampling = true;
      var tl = R.opt.tiles || Math.max(1, Math.ceil(Math.sqrt(W * H / 200000))); pt.tiles.set(tl, tl);
      pt.setScene(C.NS, cam);
      R.W = W; R.H = H; R.rnd = rnd; R.pt = pt; R.cam = cam; R.cv = cv; R.target = R.opt.target || 160; R.maxMs = R.opt.maxMs || 150000;
      R.u.mid.appendChild(cv); fit(cv, W, H); R.phase = "draw"; R.t0 = performance.now();
      R.u.msg.textContent = "描いています…（はじめだけ少し待ちます）";
      buttons([["ここで止める", function(){ if (RUN && RUN.phase === "draw" && RUN.pt.samples >= 1) RUN.stopReq = true; }], ["やめる", close]]);
      requestAnimationFrame(tick);
    } catch(e){ console.warn("綺麗に撮る", e); fail("うまく描けませんでした（" + (e && e.message || e) + "）"); }
  }
  function tick(){
    var R = RUN; if (!R || R.phase !== "draw") return;
    if (!rit()){ close(); return; }
    var pt = R.pt, s = pt.samples, full = s >= 1 && Math.abs(s - Math.round(s)) < 1e-3;   /* full＝分けて描いている区画が、全部同じ回数そろった時 */
    if (full && (R.stopReq || s >= R.target || (s >= 8 && performance.now() - R.t0 > R.maxMs))){ finish(); return; }
    if (!pt.isCompiling) pt.renderSample();
    s = pt.samples; full = s >= 1 && Math.abs(s - Math.round(s)) < 1e-3;
    if (full && s >= 3 && !R.ex1){ R.ex1 = true; expo(); }
    if (full && s >= 24 && !R.ex2){ R.ex2 = true; expo(); }
    var p = Math.min(1, s / R.target); R.u.barIn.style.width = Math.round(p * 100) + "%";
    if (s >= 1) R.u.msg.textContent = "描いています… " + Math.round(p * 100) + "%　（だんだん綺麗になります）";
    requestAnimationFrame(tick);
  }
  function readRaw(){ var R = RUN, tg = R.pt.target, buf = new Float32Array(tg.width * tg.height * 4); R.rnd.readRenderTargetPixels(tg, 0, 0, tg.width, tg.height, buf); return buf; }
  function expo(){   /* 明るさを自動で：部屋の明るさの真ん中（窓の外のまぶしい所に引っぱられない） */
    var R = RUN; try {
      /* 平均（まぶしい所は 0.3 で頭打ち）：重ねた回数が少なくても、ぶれにくい（真ん中の値は、はじめ暗い所が0で数えられずに明るく出る） */
      var b = readRaw(), n = b.length / 4, st = Math.max(1, Math.floor(n / 40000)), sum = 0, cnt = 0;
      for (var i = 0; i < n; i += st){ var l = 0.2126 * b[i * 4] + 0.7152 * b[i * 4 + 1] + 0.0722 * b[i * 4 + 2]; sum += Math.min(l, 0.3); cnt++; }
      var md = cnt ? sum / cnt : 0.05;
      R.expo = Math.max(0.5, Math.min(40, KEY / Math.max(md, 1e-4))); R.rnd.toneMappingExposure = R.expo; R.med = md; (R.medLog = R.medLog || []).push([R.pt.samples, md]);
    } catch(e){ console.warn("綺麗に撮る：明るさ", e); }
  }

  /* ===== 仕上げ：色柄はくっきり、光だけならす ===== */
  function finish(){
    var R = RUN; if (!R) return; R.phase = "finish"; R.u.msg.textContent = "仕上げています…（数秒）"; R.u.barIn.style.width = "100%"; buttons([]);
    setTimeout(function(){
      try { if (!R.ex1) expo(); var c = clean(); show(c); }
      catch(e){ console.warn("綺麗に撮る：仕上げ", e); fail("仕上げでうまくいきませんでした（" + (e && e.message || e) + "）"); }
    }, 60);
  }
  function clean(){
    var R = RUN, T = window.THREE, rnd = R.rnd, NS = R.C.NS, W = R.W, H = R.H, N = W * H, raw = readRaw();
    var keep = [], k, i, c;
    NS.traverse(function(m){ if (m.isMesh) keep.push([m, m.material, m.visible]); });
    var bg = NS.background, env = NS.environment; NS.environment = null;
    /* ① 色柄（2倍で描いて平均＝光の計算のなめらかな縁に合わせる） */
    keep.forEach(function(q){ var s = q[1]; if (s.transparent && s.opacity < 0.5){ q[0].visible = false; return; } q[0].material = new T.MeshBasicMaterial({ map: s.map || null, color: s.color ? s.color.clone() : new T.Color(1, 1, 1), side: T.DoubleSide, vertexColors: !!s.vertexColors }); });
    var S2 = N <= 1300000 ? 2 : 1, W2 = W * S2, H2 = H * S2, rt = new T.WebGLRenderTarget(W2, H2, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    NS.background = new T.Color(1, 1, 1); rnd.setRenderTarget(rt); rnd.render(NS, R.cam);
    var A2 = new Float32Array(W2 * H2 * 4); rnd.readRenderTargetPixels(rt, 0, 0, W2, H2, A2);
    keep.forEach(function(q){ if (q[0].material !== q[1]) q[0].material.dispose(); });
    /* ② 面の向きと奥行き（空は奥行き0） */
    var NM = new T.ShaderMaterial({ side: T.DoubleSide,
      vertexShader: "varying vec3 vN; varying float vD; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vD = -mv.z; gl_Position = projectionMatrix * mv; }",
      fragmentShader: "varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; gl_FragColor = vec4(n, vD); }" });
    keep.forEach(function(q){ if (q[0].visible) q[0].material = NM; });
    var rt1 = new T.WebGLRenderTarget(W, H, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    NS.background = null; rnd.setClearColor(0x000000, 0); rnd.setRenderTarget(rt1); rnd.clear(); rnd.render(NS, R.cam);
    var NB = new Float32Array(N * 4); rnd.readRenderTargetPixels(rt1, 0, 0, W, H, NB);
    keep.forEach(function(q){ q[0].material = q[1]; q[0].visible = q[2]; }); NS.background = bg; NS.environment = env; rnd.setRenderTarget(null);
    rt.dispose(); rt1.dispose(); NM.dispose();
    var A = new Float32Array(N * 3), D = new Float32Array(N), NV = new Float32Array(N * 3), NOK = new Uint8Array(N);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++){
      i = y * W + x; var ar = 0, ag = 0, ab = 0;
      for (var sy = 0; sy < S2; sy++) for (var sx = 0; sx < S2; sx++){ var j = ((y * S2 + sy) * W2 + (x * S2 + sx)) * 4; ar += A2[j]; ag += A2[j + 1]; ab += A2[j + 2]; }
      var q2 = S2 * S2; A[i * 3] = ar / q2; A[i * 3 + 1] = ag / q2; A[i * 3 + 2] = ab / q2;
      var nx = NB[i * 4], ny = NB[i * 4 + 1], nz = NB[i * 4 + 2], nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
      D[i] = NB[i * 4 + 3] > 0 ? NB[i * 4 + 3] : 0; if (nl > 0.5){ NV[i * 3] = nx / nl; NV[i * 3 + 1] = ny / nl; NV[i * 3 + 2] = nz / nl; NOK[i] = 1; }
    }
    A2 = null; NB = null;
    /* ③ 光 ＝ 絵 ÷ 色柄。ぽつんと光る点（ほたる）・ぽつんと暗い点を消す */
    var E = 0.03, Lt = new Float32Array(N * 3), Y = new Float32Array(N);
    for (i = 0; i < N; i++){ for (c = 0; c < 3; c++) Lt[i * 3 + c] = raw[i * 4 + c] / Math.max(A[i * 3 + c], E); Y[i] = 0.2126 * Lt[i * 3] + 0.7152 * Lt[i * 3 + 1] + 0.0722 * Lt[i * 3 + 2]; }
    var nb = new Array(8);
    for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++){
      i = y * W + x; if (!D[i]) continue; k = 0;
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) if (dx || dy) nb[k++] = i + dy * W + dx;
      nb.sort(function(a, b){ return Y[a] - Y[b]; });
      if (Y[i] > Y[nb[4]] * 3 + 0.05){ for (c = 0; c < 3; c++){ var s6 = 0; for (k = 0; k < 6; k++) s6 += Lt[nb[k] * 3 + c]; Lt[i * 3 + c] = s6 / 6; } }
      else if (Y[i] * 3 + 0.003 < Y[nb[3]]){ for (c = 0; c < 3; c++){ var s4 = 0; for (k = 2; k < 6; k++) s4 += Lt[nb[k] * 3 + c]; Lt[i * 3 + c] = s4 / 4; } }   /* ぽつんと暗い点も（縁をまたがないならしで残らないように） */
    }
    /* ④ 光だけをならす（形の縁・奥行きの段・日だまりの縁では止める） */
    var KW = [1 / 16, 1 / 4, 3 / 8, 1 / 4, 1 / 16], steps = [1, 2, 4, 8, 16], kL = 1.0, cur = Lt, nxt = new Float32Array(N * 3);
    steps.forEach(function(st){
      for (var y3 = 0; y3 < H; y3++) for (var x3 = 0; x3 < W; x3++){
        var p = y3 * W + x3, p3 = p * 3;
        if (!D[p]){ nxt[p3] = cur[p3]; nxt[p3 + 1] = cur[p3 + 1]; nxt[p3 + 2] = cur[p3 + 2]; continue; }
        var lp = 0.2126 * cur[p3] + 0.7152 * cur[p3 + 1] + 0.0722 * cur[p3 + 2], sr = 0, sg = 0, sb = 0, sw = 0;
        for (var ky = -2; ky <= 2; ky++){ var yy = y3 + ky * st; if (yy < 0 || yy >= H) continue;
          for (var kx = -2; kx <= 2; kx++){ var xx = x3 + kx * st; if (xx < 0 || xx >= W) continue; var q = yy * W + xx; if (!D[q]) continue; var q3 = q * 3, wn = 1;
            if (NOK[p] && NOK[q]){ var dn = NV[p3] * NV[q3] + NV[p3 + 1] * NV[q3 + 1] + NV[p3 + 2] * NV[q3 + 2]; if (dn < 0.8) continue; dn *= dn; dn *= dn; dn *= dn; dn *= dn; wn = dn * dn; }
            var wd = Math.exp(-Math.abs(D[p] - D[q]) / (0.03 * D[p] * st + 0.01));
            var lq = 0.2126 * cur[q3] + 0.7152 * cur[q3 + 1] + 0.0722 * cur[q3 + 2]; if (lp > 4 * lq + 0.02 || lq > 4 * lp + 0.02) continue;   /* 日だまりの縁（4倍以上の明るさの差）はまたがない＝くっきり残す */
            var rl = Math.abs(lp - lq) / (kL * 0.5 * (lp + lq) + 1e-4);
            var w = KW[ky + 2] * KW[kx + 2] * wn * wd * Math.exp(-rl * rl);
            sr += cur[q3] * w; sg += cur[q3 + 1] * w; sb += cur[q3 + 2] * w; sw += w; } }
        if (sw > 0){ nxt[p3] = sr / sw; nxt[p3 + 1] = sg / sw; nxt[p3 + 2] = sb / sw; } else { nxt[p3] = cur[p3]; nxt[p3 + 1] = cur[p3 + 1]; nxt[p3 + 2] = cur[p3 + 2]; }
      }
      var t = cur; cur = nxt; nxt = (t === Lt) ? new Float32Array(N * 3) : t;
    });
    /* ⑤ 掛け合わせて、明るさを整えて（three の ACES と同じ式）、写真にする */
    var cvo = document.createElement("canvas"); cvo.width = W; cvo.height = H; var g2 = cvo.getContext("2d"), im = g2.createImageData(W, H), od = im.data, ex = (R.expo || 1) / 0.6;
    var srgb = function(v){ v = v <= 0 ? 0 : v >= 1 ? 1 : v; return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); };
    var fitv = function(v){ return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); };
    for (y = 0; y < H; y++) for (x = 0; x < W; x++){
      i = y * W + x; var r, gg, b;
      if (D[i]){ r = cur[i * 3] * Math.max(A[i * 3], E); gg = cur[i * 3 + 1] * Math.max(A[i * 3 + 1], E); b = cur[i * 3 + 2] * Math.max(A[i * 3 + 2], E); }
      else { r = raw[i * 4]; gg = raw[i * 4 + 1]; b = raw[i * 4 + 2]; }
      r *= ex; gg *= ex; b *= ex;
      var ir = 0.59719 * r + 0.35458 * gg + 0.04823 * b, ig = 0.07600 * r + 0.90834 * gg + 0.01566 * b, ib = 0.02840 * r + 0.13383 * gg + 0.83777 * b;
      ir = fitv(ir); ig = fitv(ig); ib = fitv(ib);
      var o = ((H - 1 - y) * W + x) * 4;   /* 読み出しは下の行から */
      od[o] = srgb(1.60475 * ir - 0.53108 * ig - 0.07367 * ib); od[o + 1] = srgb(-0.10208 * ir + 1.10813 * ig - 0.00605 * ib); od[o + 2] = srgb(-0.00327 * ir - 0.07276 * ig + 1.07602 * ib); od[o + 3] = 255;
    }
    g2.putImageData(im, 0, 0);
    return cvo;
  }
  function show(cvo){
    var R = RUN; if (!R) return;
    R.phase = "done"; R.out = cvo; R.samplesDone = R.pt.samples;
    var sec = Math.round((performance.now() - R.t0) / 1000);
    R.u.msg.textContent = "できました（" + R.samplesDone + "回重ねて " + sec + "秒）";
    var img = el("img", "display:block;object-fit:contain"); img.alt = "綺麗に撮った絵";
    cvo.toBlob(function(b){
      if (!RUN || RUN !== R) return; R.blob = b; R.url = URL.createObjectURL(b); img.src = R.url;
      if (R.cv && R.cv.parentNode) R.cv.parentNode.removeChild(R.cv); R.u.mid.appendChild(img); fit(img, R.W, R.H);
      stopPT();
      buttons([["保存・共有", save], ["もう一度", again], ["閉じる", close]]);
    }, "image/jpeg", 0.92);
  }
  function save(){
    var R = RUN; if (!R || !R.blob) return; var name = "綺麗に撮る.jpg";
    try {
      var f = new File([R.blob], name, { type: "image/jpeg" });
      if (navigator.canShare && navigator.canShare({ files: [f] })){ navigator.share({ files: [f], title: "綺麗に撮る" }).catch(function(){}); return; }
    } catch(e){}
    var a = document.createElement("a"); a.href = R.url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }
  function again(){ var o = RUN && RUN.opt; close(); setTimeout(function(){ start(o); }, 50); }
  function stopPT(){
    var R = RUN; if (!R) return;
    try { if (R.pt) R.pt.dispose(); } catch(e){}
    try { if (R.rnd){ R.rnd.dispose(); R.rnd.forceContextLoss(); } } catch(e){}
    try { if (R.C){ R.C.geos.forEach(function(g){ g.dispose(); }); R.C.mats.forEach(function(m){ if (m) m.dispose(); }); } } catch(e){}
    try { if (R.env) R.env.dispose(); } catch(e){}
    R.pt = null; R.rnd = null;
  }
  function fail(t){ var R = RUN; if (!R) return; R.phase = "fail"; R.err = t; stopPT(); R.u.msg.textContent = t; R.u.barIn.style.width = "0"; buttons([["閉じる", close]]); }
  function close(){ var R = RUN; if (!R) return; R.phase = "closed"; stopPT(); try { if (R.url) URL.revokeObjectURL(R.url); } catch(e){} if (R.u.ov.parentNode) R.u.ov.parentNode.removeChild(R.u.ov); RUN = null; }

  window.KIREI1154 = {
    start: start, close: close,
    stop: function(){ if (RUN && RUN.phase === "draw") RUN.stopReq = true; },
    state: function(){ var R = RUN; return R ? { phase: R.phase, samples: R.pt ? R.pt.samples : R.samplesDone, W: R.W, H: R.H, expo: R.expo, med: R.med, medLog: R.medLog, err: R.err || null } : null; },
    png: function(){ return RUN && RUN.out ? RUN.out.toDataURL("image/png") : null; }
  };
})();
