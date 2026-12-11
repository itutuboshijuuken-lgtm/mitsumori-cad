
/* CAD-120: 項目35「減らす」系の統一（本人の案・理解の一致済み）
   描き足す（CAD-97）の対として、3つを同じ導線（寸法画面の #zRow）に並べる。
   1) 描き減らす：描き足すと同じページ型。囲んだ領域を外形から切り取る。
      形の計算は描き足すの applyShape を force:"cut" で使う（中心が外でも切り取る）。
      凹み（辺に食い込む囲み）と切り取り（角を落とす囲み）の両方を扱う。
      内側に浮いた穴は輪郭が2つになるので applyShape が弾く（形は変わらない）。
   2) 辺を消す：寸法画面で辺をタップ → S.noWall に入れる。項目14 B案（仕様画面の
      「壁のない辺」チップ）と全く同じ状態なので、仕様側と描く側は常に一致する。
      見積では従来の除外（外壁面積・耐力面材・筋交いの外まわり）に加えて、
      その辺の柱（途中柱）・間柱を calc00 と pvFrame の両方で数えない。
      床・屋根は形のまま。もう一度タップで壁を戻す。
   3) 線だけ増やす（袖壁）：部屋・床を作らない壁だけの線。S.wallLines に
      {x1,y1,x2,y2,h}（mm・h=null は天井まで）で持つ。外形の辺・角から外へ引く。
      拾いは calc00 の __wlRows フックで「透湿防水シート・胴縁（両面）＋
      外壁仕上げ（両面＋先端の小口 105mm×高さ）」のみ。屋根・床・部屋は触らない。
      袖壁の上に屋根はかけない（項目27の判断保留：屋根は本体の軒のまま）。
   どの操作も pushUndo してから変えるので「戻る」で復元できる
   （undoSnap/undoRestore に nw・wl を追加済み）。
   描き足す・描き減らすで輪郭が組み替わると、remap97 が noWall の付け替えと
   wallLines の平行移動も行う（CAD-120で remap97 に追加）。 */
(function(){
  "use strict";
  const $id = id => document.getElementById(id);
  const kt = () => HB.__kt120;
  function say(m){ if (typeof toast === "function") toast(m); else console.log(m); }
  function num(v){ return (typeof fmt === "function") ? fmt(v) : String(Math.round(v)); }
  const inTut = () => { try { return !!HB.__nbtut; } catch(e){ return false; } };

  const css = document.createElement("style");
  css.textContent =
    "#zRow{flex-wrap:wrap}" +
    "#zHen[aria-pressed=\"true\"]{background:#FFC400;border-color:#B8860B}" +
    "body.nbtutRun #zKagen, body.nbtutRun #zHen, body.nbtutRun #zSen{display:none!important}" +
    ".ov120{position:fixed;inset:0;z-index:99999;display:none;flex-direction:column;background:#f4f3ef;color:#222;touch-action:none;-webkit-user-select:none;user-select:none}" +
    ".ov120 .ov-top{padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 8px;font-size:14px;line-height:1.5}.ov120 .ov-top b{font-size:17px}" +
    ".ov120 svg{flex:1;min-height:0;width:100%;touch-action:none;background:#fff}" +
    ".ov120 .ov-lab{padding:0 14px 8px;font-size:15px;font-weight:700;min-height:22px;visibility:hidden}" +
    ".ov120 .ov-bar{display:flex;gap:10px;padding:10px 14px calc(env(safe-area-inset-bottom,0px) + 10px)}" +
    ".ov120 button{min-height:48px;font-size:15px;border-radius:12px;border:1px solid #bbb;background:#fff;color:#222;padding:0 10px}" +
    ".ov120 .ov-bar button{flex:1}" +
    ".ov120 button.ov-ok{background:#1d7a46;border-color:#1d7a46;color:#fff;font-weight:700}" +
    ".ov120 button.ov-on{background:#FFC400;border-color:#B8860B;font-weight:700}" +
    ".ov120 button:disabled{opacity:.4}" +
    ".ov120 .ov-hrow{display:flex;gap:6px;flex-wrap:wrap;padding:0 14px 8px}" +
    ".ov120 .ov-hrow span{font-size:13px;font-weight:700;align-self:center}" +
    ".ov120 .ov-hrow button{min-height:38px;font-size:13px}" +
    ".ov120 .ov-hrow button.ov-on{background:#1d7a46;border-color:#1d7a46;color:#fff}";
  document.head.appendChild(css);

  /* ============ 間取り・寸法図への重ね描き（開放辺・袖壁の線） ============ */
  function overlay120(){
    const svg = $id("plan");
    if (!svg || !S.edges || !S.edges.length || !HB.__planT) return;
    const T = HB.__planT, P = q => [q[0] * T.s + T.ox, q[1] * T.s + T.oy];
    const p = pts(), sp = p.map(P);
    let h = "";
    if (S.noWall >= 0 && p[S.noWall]){
      const a = sp[S.noWall], c = sp[(S.noWall + 1) % sp.length], m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
      let nx = (c[1] - a[1]), ny = -(c[0] - a[0]); const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      if (inside([m[0] + nx * 4, m[1] + ny * 4], sp)){ nx = -nx; ny = -ny; }
      h += `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#fff" stroke-width="5" pointer-events="none"/>`;
      h += `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#8A96A3" stroke-width="2" stroke-dasharray="7 6" pointer-events="none"/>`;
      h += `<text x="${m[0] + nx * 13}" y="${m[1] + ny * 13 + 4}" text-anchor="middle" style="font-size:11px;font-weight:900;fill:#5B6B7A" pointer-events="none">開放</text>`;
    }
    (S.wallLines || []).forEach(w => {
      const a = P([w.x1, w.y1]), c = P([w.x2, w.y2]);
      h += `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#2563B0" stroke-width="6" stroke-linecap="round" pointer-events="none"/>`;
      h += `<circle cx="${c[0]}" cy="${c[1]}" r="3.4" fill="#2563B0" pointer-events="none"/>`;
    });
    if (!h) return;
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("id", "ov120"); g.innerHTML = h;
    svg.appendChild(g);
  }
  /* 旧 drawPlan ラッパー（別名 dp0）は段階1で blk02 の統合 drawPlan へ畳み込み済み（後段として取り込み）。
     後段の実体 overlay120 はこの IIFE の局所関数のため、統合側が HB 経由で呼べる様に登録だけ残す
     （registry の94種には含めない HB 内部専用の口）。 */
  HB.__overlay120 = overlay120;

  /* ============ 辺を消す ============ */
  HB.__henMode = false;
  function paintHen(){
    const b = $id("zHen");
    if (b) b.setAttribute("aria-pressed", HB.__henMode ? "true" : "false");
  }
  window.toggleHenDel120 = function(){
    if (inTut()) return;
    HB.__henMode = !HB.__henMode;
    paintHen();
    if (HB.__henMode) say("辺を消す：消したい辺をタップしてください（もう一度タップで壁を戻します）");
    drawPlan();
  };
  function henOff(){ if (HB.__henMode){ HB.__henMode = false; paintHen(); } }
  /* 描き足すを開く時も「辺を消す」は外す */
  if (typeof window.openKakitasu === "function"){
    const ok0 = window.openKakitasu;
    window.openKakitasu = function(){ henOff(); return ok0.apply(this, arguments); };
  }
  document.addEventListener("click", e => {
    if (!HB.__henMode || HB.__pageM || inTut()) return;
    const t = e.target;
    const g = t && t.closest ? t.closest("[data-edge]") : null;
    const svg = $id("plan");
    if (!g || !svg || !svg.contains(g)) return;
    e.preventDefault(); e.stopPropagation();
    const i = +g.dataset.edge;
    if (!(i >= 0) || !S.edges || !S.edges[i]) return;
    pushUndo();
    S.noWall = (S.noWall === i) ? -1 : i;
    save(); drawPlan();
    say(S.noWall >= 0 ? `辺${i + 1}を開放しました（壁のない辺）` : "壁を戻しました");
  }, true);

  /* ============ 共通：輪郭の組み替え後に残った袖壁の掃除 ============ */
  function cleanupWL(){
    if (!S.wallLines || !S.wallLines.length) return 0;
    const P = pts(); let drop = 0;
    const onSeg = (x, y, a, c) => {
      const dx = c[0] - a[0], dy = c[1] - a[1], L2 = dx * dx + dy * dy;
      let t = L2 ? ((x - a[0]) * dx + (y - a[1]) * dy) / L2 : 0;
      t = Math.max(0, Math.min(1, t));
      return Math.hypot(x - (a[0] + dx * t), y - (a[1] + dy * t)) <= 1.5;
    };
    S.wallLines = S.wallLines.filter(w => {
      for (let i = 0; i < P.length; i++) if (onSeg(w.x1, w.y1, P[i], P[(i + 1) % P.length])) return true;
      drop++; return false;
    });
    return drop;
  }

  /* ============ 描き減らすページ ============ */
  let kgOv = null, kgSt = null, kgCur = null;
  function kgBuild(){
    if (kgOv) return;
    kgOv = document.createElement("div"); kgOv.id = "kg-ov"; kgOv.className = "ov120";
    kgOv.innerHTML = '<div class="ov-top"><b>描き減らす</b>　切り取る所を囲んでください<br>壁にくっつけて囲むと凹み・角に囲むと切り取りになります</div><div class="ov-lab" id="kg-lab"></div>' +
      '<svg id="kg-svg" xmlns="http://www.w3.org/2000/svg"><g id="kg-base"></g><g id="kg-pre"></g>' +
      '<polyline id="kg-ink" fill="none" stroke="#c0392b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>' +
      '<div class="ov-bar"><button id="kg-x">×</button><button id="kg-r" disabled>描き直す</button><button id="kg-ok" class="ov-ok" disabled>OK</button></div>';
    document.body.appendChild(kgOv);
    const svg = $id("kg-svg");
    const pt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; };
    const ink = () => $id("kg-ink").setAttribute("points", kgCur ? kgCur.map(p => p.join(",")).join(" ") : "");
    svg.addEventListener("pointerdown", e => { e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch(_){}
      kgClear(); kgCur = [pt(e)]; ink(); });
    svg.addEventListener("pointermove", e => { if (!kgCur) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; const step = 2 / svg.getScreenCTM().a;
      for (const c of (evs.length ? evs : [e])){ const p = pt(c), l = kgCur[kgCur.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > step) kgCur.push(p); }
      ink(); });
    const fin = () => { if (!kgCur) return; const p = kgCur; kgCur = null; ink(); kgDecide(p); };
    svg.addEventListener("pointerup", fin); svg.addEventListener("pointercancel", fin);
    $id("kg-x").onclick = kgClose; $id("kg-r").onclick = kgClear;
    $id("kg-ok").onclick = () => {
      if (!kgSt || !kgSt.res) return;
      const K = kt(); if (!K) return;
      pushUndo();
      const dr = K.remap97(S.edges, kgSt.res);
      S.edges = kgSt.res.edges;
      const dw = cleanupWL();
      if (typeof resetPV === "function") resetPV();
      if (typeof solve === "function") solve();
      save();
      kgClose();
      let m = "描き減らしました";
      if (dr) m += `（なくなった壁の建具 ${dr} 件は外しました）`;
      if (dw) m += `（付く壁が無くなった線 ${dw} 本は外しました）`;
      say(m);
      if (typeof go === "function") go(2);
    };
  }
  function kgClear(){
    if (kgSt) kgSt.res = null;
    $id("kg-pre").innerHTML = ""; $id("kg-lab").style.visibility = "hidden"; $id("kg-ink").setAttribute("points", "");
    $id("kg-ok").disabled = true; $id("kg-r").disabled = true;
  }
  function kgDecide(raw){
    const K = kt(); if (!K || !kgSt) return;
    const svg = $id("kg-svg"), pxmm = 1 / svg.getScreenCTM().a;
    const a = K.analyze(raw, 24 * pxmm); if (!a) return;
    if (a.bad){ say("コの字か四角で描いてください"); return; }
    const r = K.applyShape(kgSt.edges, Object.assign({}, a, {force: "cut"}), 28 * pxmm);
    if (!r.ok){ say(r.msg); return; }
    kgSt.res = r;
    const R = r.rect;
    $id("kg-pre").innerHTML = '<rect x="' + R.x0 + '" y="' + R.y0 + '" width="' + (R.x1 - R.x0) + '" height="' + (R.y1 - R.y0) + '" fill="rgba(192,57,43,.35)"/>' +
      '<polygon points="' + r.loop.map(p => p.join(",")).join(" ") + '" fill="none" stroke="#111" stroke-width="3" stroke-linejoin="miter" vector-effect="non-scaling-stroke"/>';
    const lab = $id("kg-lab");
    lab.textContent = "切り取る " + num(r.w) + " × " + num(r.h); lab.style.visibility = "visible";
    $id("kg-ok").disabled = false; $id("kg-r").disabled = false;
  }
  function kgClose(){ if (kgOv) kgOv.style.display = "none"; kgSt = null; kgCur = null; }
  window.openKakigen = function(){
    if (inTut()) return;
    const K = kt(); if (!K){ say("準備ができていません"); return; }
    if (typeof S === "undefined" || !S.edges || S.edges.length < 4){ say("先に図面を描いてください"); return; }
    henOff();
    kgBuild();
    const pp = K.polyOf(S.edges); if (pp.gap > 1){ say("図面が閉じていません"); return; }
    kgSt = {edges: S.edges.map(e => Object.assign({}, e)), res: null};
    const xs = pp.pts.map(p => p[0]), ys = pp.pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const m = Math.max(x1 - x0, y1 - y0) * 0.3 + 600;
    kgOv.style.display = "flex";
    $id("kg-svg").setAttribute("viewBox", [x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m].join(" "));
    let base = '<polygon points="' + pp.pts.map(p => p.join(",")).join(" ") + '" fill="#e6e3da" stroke="#555" stroke-width="3" stroke-linejoin="miter" vector-effect="non-scaling-stroke"/>';
    (S.wallLines || []).forEach(w => { base += `<line x1="${w.x1}" y1="${w.y1}" x2="${w.x2}" y2="${w.y2}" stroke="#2563B0" stroke-width="5" vector-effect="non-scaling-stroke"/>`; });
    $id("kg-base").innerHTML = base;
    kgClear();
  };

  /* ============ 線だけ増やすページ（袖壁） ============ */
  let wlOv = null, wlSt = null, wlCur = null;
  function wlBuild(){
    if (wlOv) return;
    wlOv = document.createElement("div"); wlOv.id = "wl-ov"; wlOv.className = "ov120";
    wlOv.innerHTML = '<div class="ov-top"><b>線だけ増やす（袖壁）</b>　壁・角から外へ線を引いてください<br>部屋・床は作りません。壁の下地と仕上げだけを拾います</div><div class="ov-lab" id="wl-lab"></div>' +
      '<svg id="wl-svg" xmlns="http://www.w3.org/2000/svg"><g id="wl-base"></g><g id="wl-pre"></g>' +
      '<polyline id="wl-ink" fill="none" stroke="#1565c0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>' +
      '<div class="ov-hrow" id="wl-hrow"><span>高さ</span></div>' +
      '<div class="ov-bar"><button id="wl-x">×</button><button id="wl-del">線を消す</button><button id="wl-r" disabled>描き直す</button><button id="wl-ok" class="ov-ok" disabled>OK</button></div>';
    document.body.appendChild(wlOv);
    const hrow = $id("wl-hrow");
    [["", "天井まで"], ["2400", "2400"], ["2100", "2100"], ["1800", "1800"], ["1500", "1500"], ["1200", "1200"], ["900", "900"]].forEach(([v, t]) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = t; b.dataset.h = v; b.className = "wl-hbtn" + (v === "" ? " ov-on" : "");
      b.onclick = () => { if (wlSt) wlSt.h = v === "" ? null : +v; hrow.querySelectorAll(".wl-hbtn").forEach(x => x.classList.toggle("ov-on", x === b)); wlLab(); };
      hrow.appendChild(b);
    });
    const svg = $id("wl-svg");
    const pt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; };
    const ink = () => $id("wl-ink").setAttribute("points", wlCur ? wlCur.map(p => p.join(",")).join(" ") : "");
    svg.addEventListener("pointerdown", e => { e.preventDefault();
      const p0 = pt(e);
      if (wlSt && wlSt.del){ wlTapDelete(p0); return; }
      try { svg.setPointerCapture(e.pointerId); } catch(_){}
      wlClearPre(); wlCur = [p0]; ink(); });
    svg.addEventListener("pointermove", e => { if (!wlCur) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; const step = 2 / svg.getScreenCTM().a;
      for (const c of (evs.length ? evs : [e])){ const p = pt(c), l = wlCur[wlCur.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > step) wlCur.push(p); }
      ink(); });
    const fin = () => { if (!wlCur) return; const p = wlCur; wlCur = null; ink(); wlDecide(p); };
    svg.addEventListener("pointerup", fin); svg.addEventListener("pointercancel", fin);
    $id("wl-x").onclick = wlClose;
    $id("wl-r").onclick = wlClearPre;
    $id("wl-del").onclick = () => { if (!wlSt) return; wlSt.del = !wlSt.del; $id("wl-del").classList.toggle("ov-on", wlSt.del); if (wlSt.del) say("消したい線をタップしてください"); };
    $id("wl-ok").onclick = () => {
      if (!wlSt || !wlSt.line) return;
      const L = wlSt.line;
      pushUndo();
      S.wallLines = (S.wallLines || []).concat([{x1: L.x1, y1: L.y1, x2: L.x2, y2: L.y2, h: wlSt.h}]);
      save();
      wlClose();
      say("線を増やしました（壁の下地・仕上げだけを拾います）");
      if (typeof go === "function") go(2);
    };
  }
  function wlBase(){
    const K = kt(); if (!K || !wlSt) return;
    const pp = K.polyOf(S.edges);
    let base = '<polygon points="' + pp.pts.map(p => p.join(",")).join(" ") + '" fill="#e6e3da" stroke="#555" stroke-width="3" stroke-linejoin="miter" vector-effect="non-scaling-stroke"/>';
    (S.wallLines || []).forEach(w => { base += `<line x1="${w.x1}" y1="${w.y1}" x2="${w.x2}" y2="${w.y2}" stroke="#2563B0" stroke-width="6" vector-effect="non-scaling-stroke"/><circle cx="${w.x2}" cy="${w.y2}" r="90" fill="#2563B0"/>`; });
    $id("wl-base").innerHTML = base;
  }
  function wlLab(){
    if (!wlSt || !wlSt.line) return;
    const lab = $id("wl-lab");
    lab.textContent = "長さ " + num(wlSt.line.len) + "mm・高さ " + (wlSt.h ? num(wlSt.h) + "mm" : "天井まで");
    lab.style.visibility = "visible";
  }
  function wlClearPre(){
    if (wlSt) wlSt.line = null;
    $id("wl-pre").innerHTML = ""; $id("wl-lab").style.visibility = "hidden"; $id("wl-ink").setAttribute("points", "");
    $id("wl-ok").disabled = true; $id("wl-r").disabled = true;
  }
  function wlTapDelete(p0){
    const list = S.wallLines || []; if (!list.length) return;
    let bi = -1, bd = Infinity;
    list.forEach((w, i) => {
      const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L2 = dx * dx + dy * dy;
      let t = L2 ? ((p0[0] - w.x1) * dx + (p0[1] - w.y1) * dy) / L2 : 0;
      t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(p0[0] - (w.x1 + dx * t), p0[1] - (w.y1 + dy * t));
      if (d < bd){ bd = d; bi = i; }
    });
    const svg = $id("wl-svg"), tol = 30 / svg.getScreenCTM().a;
    if (bi < 0 || bd > tol) return;
    pushUndo();
    S.wallLines.splice(bi, 1);
    save(); wlBase(); wlClearPre();
    say("線を消しました（↶で戻せます）");
  }
  function wlDecide(raw){
    const K = kt(); if (!K || !wlSt) return;
    if (!raw || raw.length < 2) return;
    const svg = $id("wl-svg"), pxmm = 1 / svg.getScreenCTM().a;
    const P = pts();
    const a = raw[0], b = raw[raw.length - 1];
    /* 始点：輪郭の辺・角へ吸着 */
    let best = null;
    for (let i = 0; i < P.length; i++){
      const A = P[i], C = P[(i + 1) % P.length], dx = C[0] - A[0], dy = C[1] - A[1], L2 = dx * dx + dy * dy;
      let t = L2 ? ((a[0] - A[0]) * dx + (a[1] - A[1]) * dy) / L2 : 0;
      t = Math.max(0, Math.min(1, t));
      const q = [A[0] + dx * t, A[1] + dy * t], d = Math.hypot(a[0] - q[0], a[1] - q[1]);
      if (!best || d < best.d) best = {pt: q, d};
    }
    if (!best || best.d > 34 * pxmm){ say("壁・角から描き始めてください"); return; }
    const st = best.pt;
    let dx = b[0] - st[0], dy = b[1] - st[1];
    if (Math.abs(dx) >= Math.abs(dy)){ dy = 0; dx = dx > 0 ? 1 : -1; } else { dx = 0; dy = dy > 0 ? 1 : -1; }
    if (!dx && !dy){ say("線を引いてください"); return; }
    let len = Math.abs((b[0] - st[0]) * dx + (b[1] - st[1]) * dy);
    len = Math.max(0, Math.round(len / 227.5) * 227.5);
    if (len < 455){ say("短すぎます。もう少し長く"); return; }
    const en = [st[0] + dx * len, st[1] + dy * len];
    const distB = (x, y) => {
      let bd2 = Infinity;
      for (let i = 0; i < P.length; i++){
        const A = P[i], C = P[(i + 1) % P.length], ex = C[0] - A[0], ey = C[1] - A[1], L2 = ex * ex + ey * ey;
        let t = L2 ? ((x - A[0]) * ex + (y - A[1]) * ey) / L2 : 0;
        t = Math.max(0, Math.min(1, t));
        bd2 = Math.min(bd2, Math.hypot(x - (A[0] + ex * t), y - (A[1] + ey * t)));
      }
      return bd2;
    };
    const mid = [(st[0] + en[0]) / 2, (st[1] + en[1]) / 2];
    if (K.inside(P, mid[0], mid[1]) || K.inside(P, en[0], en[1])){ say("外側へ引いてください（内側は間仕切りで）"); return; }
    if (distB(mid[0], mid[1]) <= 30){ say("壁に沿う線は、角から引いてください"); return; }
    wlSt.line = {x1: Math.round(st[0] * 100) / 100, y1: Math.round(st[1] * 100) / 100, x2: Math.round(en[0] * 100) / 100, y2: Math.round(en[1] * 100) / 100, len};
    $id("wl-pre").innerHTML = `<line x1="${wlSt.line.x1}" y1="${wlSt.line.y1}" x2="${wlSt.line.x2}" y2="${wlSt.line.y2}" stroke="#1565c0" stroke-width="6" vector-effect="non-scaling-stroke"/><circle cx="${wlSt.line.x2}" cy="${wlSt.line.y2}" r="90" fill="#1565c0"/>`;
    wlLab();
    $id("wl-ok").disabled = false; $id("wl-r").disabled = false;
  }
  function wlClose(){ if (wlOv) wlOv.style.display = "none"; wlSt = null; wlCur = null; }
  window.openSode = function(){
    if (inTut()) return;
    const K = kt(); if (!K){ say("準備ができていません"); return; }
    if (typeof S === "undefined" || !S.edges || S.edges.length < 4){ say("先に図面を描いてください"); return; }
    henOff();
    wlBuild();
    const pp = K.polyOf(S.edges); if (pp.gap > 1){ say("図面が閉じていません"); return; }
    wlSt = {line: null, h: null, del: false};
    $id("wl-del").classList.remove("ov-on");
    $id("wl-hrow").querySelectorAll(".wl-hbtn").forEach(x => x.classList.toggle("ov-on", x.dataset.h === ""));
    const xs = pp.pts.map(p => p[0]), ys = pp.pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const m = Math.max(x1 - x0, y1 - y0) * 0.3 + 900;
    wlOv.style.display = "flex";
    $id("wl-svg").setAttribute("viewBox", [x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m].join(" "));
    wlBase();
    wlClearPre();
  };

  /* ============ 見積フック：袖壁の拾い（下地＋仕上げのみ） ============ */
  HB.__wlRows = function(hooks){
    const list = S.wallLines || [];
    if (!list.length || typeof S === "undefined") return;
    const grp = hooks.grp, work = hooks.work;
    let any = false;
    list.forEach((w, i) => {
      const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1);
      if (L < 1) return;
      if (!any){ grp("袖壁（壁だけの線）"); any = true; }
      const H = w.h || S.ch || 2400;
      const a2 = 2 * L * H / 1e6, cap = 105 * H / 1e6, aF = a2 + cap;
      const spec = `長さ${num(Math.round(L))}mm×高さ${num(H)}mm・両面＋先端の小口`;
      work("sheet", `袖壁${i + 1} 透湿防水シート・胴縁`, a2, "㎡", spec);
      if (S.gaiheki === "siding"){ work("siding", `袖壁${i + 1} 外壁 サイディング`, aF, "㎡", spec); work("caulk", `袖壁${i + 1} 外壁 コーキング（目地）`, aF, "㎡", spec); }
      else if (S.gaiheki === "yakisugi"){ work("yakisugi", `袖壁${i + 1} 外壁 焼杉`, aF, "㎡", spec); }
      else work("nuri", `袖壁${i + 1} 外壁 塗り壁`, aF, "㎡", spec);
    });
  };
})();
