
/* CAD-97: 描き足す部品 */
// ============================================================
// 部品-描き足す.js ― 「描き足す」機能（CAD-97 用の新しい部品）
// 外に描くと増える／中に描くと切り取る。コの字は3辺でOK。
//
// 入れ方：CAD-96 の <script> の中に、このファイルの中身をそのまま貼る。
//   寸法画面に <button onclick="openKakitasu()">描き足す</button> を1つ置く。
// CAD-96 から使うもの：S, MOD, gLen, solve, save, go, toast, fmt, resetPV
//   （無い時は代わりの動きをする。テスト用）
// 約束：S.edges は「決める」を押した時だけ書き換える。
// ============================================================
(function(){
"use strict";
const EPS = 0.5;
const rnd = v => Math.round(v * 100) / 100;
function modv(){ try { return MOD; } catch(e){ return 227.5; } }
function gl(len){
  if (typeof gLen === "function") return gLen(len);
  const M = modv(), a = Math.round(len / 455) * 455;
  if (a >= 455 && Math.abs(len - a) <= 120) return a;
  return Math.max(M, Math.round(len / M) * M);
}
function say(m){ if (typeof toast === "function") toast(m); else console.log(m); }
function num(v){ return (typeof fmt === "function") ? fmt(v) : String(Math.round(v)); }

// ---------- 形の計算（画面に関係なし） ----------
function polyOf(edges){
  let x = (edges === S.edges && S.po) ? +S.po[0] || 0 : 0, y = (edges === S.edges && S.po) ? +S.po[1] || 0 : 0; const p = [[x, y]]; const x0p = x, y0p = y;   /* CAD-477 */
  edges.forEach(e => {
    if (e.d === "R") x += e.v; if (e.d === "L") x -= e.v;
    if (e.d === "D") y += e.v; if (e.d === "U") y -= e.v;
    if (e.d === "A"){ x += +e.dx || 0; y += +e.dy || 0; }   /* CAD-783：斜めの辺（横 dx・縦 dy） */
    p.push([rnd(x), rnd(y)]);
  });
  const end = p.pop(); return {pts: p, gap: Math.hypot(end[0] - x0p, end[1] - y0p)};
}
function inside(P, x, y){
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++){
    const a = P[i], b = P[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
function area2(P){ let a = 0; P.forEach((q, i) => { const r = P[(i + 1) % P.length]; a += q[0] * r[1] - r[0] * q[1]; }); return a; }

// 手書きの線（mm の点列）→ 四角か「コの字」か見分ける
function analyze(pts, minDiag){
  if (pts.length < 5) return null;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const w = x1 - x0, h = y1 - y0, diag = Math.hypot(w, h);
  if (diag < (minDiag || 1)) return null;
  if (Math.min(w, h) < diag * 0.1) return {bad: true};
  const a = pts[0], b = pts[pts.length - 1];
  if (Math.hypot(a[0] - b[0], a[1] - b[1]) < diag * 0.15) return {x0, y0, x1, y1, open: null};
  const c = [["L", Math.max(a[0] - x0, b[0] - x0) / w], ["R", Math.max(x1 - a[0], x1 - b[0]) / w],
             ["U", Math.max(a[1] - y0, b[1] - y0) / h], ["D", Math.max(y1 - a[1], y1 - b[1]) / h]];
  c.sort((p, q) => p[1] - q[1]);
  if (c[0][1] > 0.3) return {bad: true};
  return {x0, y0, x1, y1, open: c[0][0]};
}
// 開いた側（壁）を探す：座標 o に一番近い壁を、中線ぞいに探す
function findWall(P, ax, o, mid, tol){
  const lat = 1 - ax; let best = null;
  for (let i = 0; i < P.length; i++){
    const a = P[i], b = P[(i + 1) % P.length];
    if (Math.abs(a[ax] - b[ax]) > EPS) continue;
    if (mid < Math.min(a[lat], b[lat]) || mid > Math.max(a[lat], b[lat])) continue;
    const d = Math.abs(a[ax] - o);
    if (d <= tol && (!best || d < best.d)) best = {c: a[ax], d};
  }
  return best ? best.c : null;
}
// 座標をそろえる：近い角にはくっつく／離れていればモジュール寸法にする
function snapC(c, A, pull){
  let c0 = A[0], bd = Infinity;
  A.forEach(a => { const d = Math.abs(a - c); if (d < bd){ bd = d; c0 = a; } });
  if (bd <= Math.max(modv() * 0.5, pull)) return c0;
  return c0 + (c > c0 ? 1 : -1) * gl(bd);
}
const FAIL = m => ({ok: false, msg: m});

// 輪郭 edges に、手書きの形 sh を足す／引く。tol = 壁につなぐ許容(mm)
function applyShape(edges, sh, tol){
  const M = modv(), pp = polyOf(edges);
  if (pp.gap > 1) return FAIL("図面が閉じていません");
  const P = pp.pts, open = sh.open;
  const lo = [sh.x0, sh.y0], hi = [sh.x1, sh.y1];
  const A = [[...new Set(P.map(q => q[0]))], [...new Set(P.map(q => q[1]))]];
  const mode = sh.force ? sh.force : (inside(P, (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2) ? "cut" : "add");
  const pullOf = k => Math.min(sh.pull != null ? sh.pull : tol, (hi[k] - lo[k]) * 0.35);   /* CAD-1058：sh.pull＝角に吸い付く近さ（新しい図面は 110mm。227.5 の目に止める） */
  if (open){
    const ax = (open === "D" || open === "U") ? 1 : 0, lat = 1 - ax, openHi = (open === "D" || open === "R");
    const o = openHi ? hi[ax] : lo[ax], far = openHi ? lo[ax] : hi[ax];
    const wall = findWall(P, ax, o, (lo[lat] + hi[lat]) / 2, tol * 1.5);
    if (wall === null) return FAIL("壁につなげて描いてください");
    if (openHi ? far > wall - M * 0.5 : far < wall + M * 0.5) return FAIL("小さすぎます。もう少し大きく");
    const dep = gl(Math.abs(far - wall));
    if (openHi){ hi[ax] = wall; lo[ax] = wall - dep; } else { lo[ax] = wall; hi[ax] = wall + dep; }
    const pl = pullOf(lat);
    lo[lat] = snapC(lo[lat], A[lat], pl); hi[lat] = snapC(hi[lat], A[lat], pl);
  } else {
    [0, 1].forEach(k => { const pl = pullOf(k); lo[k] = snapC(lo[k], A[k], pl); hi[k] = snapC(hi[k], A[k], pl); });
  }
  const R = {x0: rnd(lo[0]), y0: rnd(lo[1]), x1: rnd(hi[0]), y1: rnd(hi[1])};
  const w = R.x1 - R.x0, h = R.y1 - R.y0;
  if (w < M - 1 || h < M - 1) return FAIL("小さすぎます。もう少し大きく");

  // 格子に分けて、足す／引く
  const X = [...new Set([...P.map(q => q[0]), R.x0, R.x1])].sort((a, b) => a - b);
  const Y = [...new Set([...P.map(q => q[1]), R.y0, R.y1])].sort((a, b) => a - b);
  const nx = X.length - 1, ny = Y.length - 1, cell = [];
  for (let i = 0; i < nx; i++){ cell[i] = [];
    for (let j = 0; j < ny; j++){
      const mx = (X[i] + X[i + 1]) / 2, my = (Y[j] + Y[j + 1]) / 2;
      const inP = inside(P, mx, my), inR = mx > R.x0 && mx < R.x1 && my > R.y0 && my < R.y1;
      cell[i][j] = mode === "add" ? (inP || inR) : (inP && !inR);
    } }
  const get = (i, j) => i >= 0 && i < nx && j >= 0 && j < ny && cell[i][j];
  const segs = new Map(); let pinch = false;
  const put = (a, b, c, d) => { const k = a + "," + b; if (segs.has(k)) pinch = true; segs.set(k, [c, d]); };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++){
    if (!cell[i][j]) continue;
    if (!get(i, j - 1)) put(X[i], Y[j], X[i + 1], Y[j]);
    if (!get(i + 1, j)) put(X[i + 1], Y[j], X[i + 1], Y[j + 1]);
    if (!get(i, j + 1)) put(X[i + 1], Y[j + 1], X[i], Y[j + 1]);
    if (!get(i - 1, j)) put(X[i], Y[j + 1], X[i], Y[j]);
  }
  if (!segs.size) return FAIL("全部なくなってしまいます");
  if (pinch) return FAIL("この形にはできません");
  const k0 = segs.keys().next().value; let k = k0, V = [];
  do { const n = segs.get(k); if (!n) return FAIL("この形にはできません");
       V.push(k.split(",").map(Number)); k = n[0] + "," + n[1]; } while (k !== k0 && V.length <= segs.size);
  if (V.length !== segs.size) return FAIL("つながっていない形になります。壁につなげて描いてください");
  let C = V.filter((q, i) => { const p = V[(i - 1 + V.length) % V.length], n = V[(i + 1) % V.length];
    return !((p[0] === q[0] && q[0] === n[0]) || (p[1] === q[1] && q[1] === n[1])); });
  if (C.length < 4) return FAIL("この形にはできません");
  if ((area2(C) > 0) !== (area2(P) > 0)) C.reverse();
  if (Math.abs(Math.abs(area2(C)) - Math.abs(area2(P))) < 1) return FAIL("形が変わりません。壁につなげて描いてください");
  let s = 0, bd = Infinity;                       // 始点は、元の始点にいちばん近い角
  C.forEach((q, i) => { const d = Math.hypot(q[0] - P[0][0], q[1] - P[0][1]); if (d < bd){ bd = d; s = i; } });
  C = C.slice(s).concat(C.slice(0, s));

  // 辺に直す。形が変わらない辺は、元の印（数字で入れた寸法など）を残す
  const key = (a, b) => rnd(a[0]) + "," + rnd(a[1]) + ">" + rnd(b[0]) + "," + rnd(b[1]);
  const old = new Map(); edges.forEach((e, i) => old.set(key(P[i], P[(i + 1) % P.length]), e));
  const out = C.map((q, i) => { const n = C[(i + 1) % C.length], dx = n[0] - q[0], dy = n[1] - q[1];
    const o = old.get(key(q, n));
    if (o) return Object.assign({}, o);
    return {d: dx > 0 ? "R" : dx < 0 ? "L" : dy > 0 ? "D" : "U", v: Math.abs(dx) + Math.abs(dy), set: true}; });
  [["R", "L"], ["D", "U"]].forEach(g => {         // 各方向に「合計を合わせる辺」を1つ残す
    const ix = out.map((e, i) => i).filter(i => g.includes(out[i].d));
    if (ix.some(i => !out[i].set)) return;
    const f = ix.filter(i => !out[i].usr).pop(); if (f !== undefined) out[f].set = false;
  });
  return {ok: true, edges: out, loop: C, rect: R, mode, w, h};
}


// CAD-98: 辺の数が変わる時の付け替え（本体の eraseRect と同じ考え方）
// 建具（辺の番号で持っている物）と、座標で持っている物（点検口・畳・照明・
// ゾーン・間仕切り）が、輪郭の組み替えでずれないようにする。
function remap97(oldEdges, res){
  const P = polyOf(oldEdges).pts, C = res.loop, N = P.length;
  const V = {R: [1, 0], L: [-1, 0], D: [0, 1], U: [0, -1]};
  const newE = res.edges;
  const onLine = oi => {
    const e0 = oldEdges[oi], A = P[oi], dv = V[e0.d], out = [];
    if (!dv) return out;   /* CAD-783：斜めの辺は付け替えの対象にしない */
    newE.forEach((ne, k) => {
      if (ne.d !== e0.d) return;
      const a = C[k];
      if (dv[0] ? Math.abs(a[1] - A[1]) > 0.5 : Math.abs(a[0] - A[0]) > 0.5) return;
      const t0 = (a[0] - A[0]) * dv[0] + (a[1] - A[1]) * dv[1];
      out.push({k, t0, t1: t0 + ne.v});
    });
    return out;
  };
  const whole = oi => {
    const L = oldEdges[oi].v; let best = -1, bo = 0.5;
    onLine(oi).forEach(q => { const o = Math.min(q.t1, L) - Math.max(q.t0, 0); if (o > bo){ bo = o; best = q.k; } });
    return best;
  };
  let dropped = 0;
  const keepS = [];
  (S.sashes || []).forEach(sa => {
    const hostE = sa.host && sa.host.t === "e";
    const cur = hostE ? sa.host.i : (typeof sa.wall === "number" ? sa.wall : -1);
    if (cur < 0 || cur >= N){ keepS.push(sa); return; }
    if (!hostE){ const k = whole(cur); sa.wall = k < 0 ? 0 : k; keepS.push(sa); return; }
    const p0 = sa.pos || 0, p1 = p0 + (sa.w || 0), L = onLine(cur);
    let hit = L.find(q => q.t0 <= p0 + 1 && q.t1 >= p1 - 1);
    if (hit){ sa.pos = p0 - hit.t0; }
    else {
      let bo = 0.5;
      L.forEach(q => { const o = Math.min(q.t1, p1) - Math.max(q.t0, p0); if (o > bo){ bo = o; hit = q; } });
      if (!hit){ dropped++; return; }
      sa.pos = Math.max(0, Math.min(Math.max(p0, hit.t0) - hit.t0, (hit.t1 - hit.t0) - (sa.w || 0)));
    }
    sa.host.i = hit.k; sa.wall = hit.k; keepS.push(sa);
  });
  if (dropped) S.sashes = keepS;
  if (S.fx) S.fx = S.fx.filter(f => {
    if (typeof f.w === "number" && f.w >= 0 && f.w < 100){
      const k = f.w < N ? whole(f.w) : -1;
      if (k < 0) return false;
      f.w = k;
    }
    return true;
  });
  if (typeof S.house === "number" && S.house >= 0) S.house = S.house < N ? whole(S.house) : -1;
  if (typeof S.noWall === "number" && S.noWall >= 0) S.noWall = S.noWall < N ? whole(S.noWall) : -1;
  const tx = -C[0][0], ty = -C[0][1];
  if (tx || ty){
    (S.parts2D || []).forEach(q => { q.x1 += tx; q.x2 += tx; q.y1 += ty; q.y2 += ty; });
    (S.tatami || []).forEach(q => { q.x0 += tx; q.x1 += tx; q.y0 += ty; q.y1 += ty; });
    (S.tenken || []).forEach(o => { o.x += tx; o.y += ty; });
    (S.lights || []).forEach(l => { l.x += tx; l.y += ty; });
    (S.zones || []).forEach(z => { z.x0 += tx; z.x1 += tx; z.y0 += ty; z.y1 += ty; });
    (S.wallLines || []).forEach(q => { q.x1 += tx; q.x2 += tx; q.y1 += ty; q.y2 += ty; });
  }
  return dropped;
}

// ---------- 画面（寸法画面の上に出る専用ページ） ----------
let ov = null, st = null, cur = null;
const $k = id => document.getElementById(id);
function build(){
  if (ov) return;
  const css = document.createElement("style");
  css.textContent = "#kt-ov{position:fixed;inset:0;z-index:99999;display:none;flex-direction:column;background:#f4f3ef;color:#222;touch-action:none;-webkit-user-select:none;user-select:none}" +
    "#kt-ov .kt-top{padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 8px;font-size:14px;line-height:1.5}#kt-ov .kt-top b{font-size:17px}" +
    "#kt-svg{flex:1;min-height:0;width:100%;touch-action:none;background:#fff}" +
    "#kt-ov .kt-bar{display:flex;gap:10px;padding:10px 14px calc(env(safe-area-inset-bottom,0px) + 10px)}" +
    "#kt-ov button{flex:1;min-height:48px;font-size:16px;border-radius:12px;border:1px solid #bbb;background:#fff;color:#222}" +
    "#kt-ov button.kt-ok{background:#1d7a46;border-color:#1d7a46;color:#fff;font-weight:700}#kt-ov button:disabled{opacity:.4}" +
    "#kt-lab{padding:0 14px 8px;font-size:15px;font-weight:700;min-height:22px;visibility:hidden}";
  document.head.appendChild(css);
  ov = document.createElement("div"); ov.id = "kt-ov";
  ov.innerHTML = '<div class="kt-top"><b>描き足す</b>　外に描くと増える・中に描くと切り取る<br>コの字は3辺でOK</div><div id="kt-lab"></div>' +
    '<svg id="kt-svg" xmlns="http://www.w3.org/2000/svg"><g id="kt-base"></g><g id="kt-pre"></g>' +
    '<polyline id="kt-ink" fill="none" stroke="#1565c0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>' +
    '<div class="kt-bar"><button id="kt-x">×</button><button id="kt-r" disabled>描き直す</button><button id="kt-ok" class="kt-ok" disabled>OK</button></div>';
  document.body.appendChild(ov);
  const svg = $k("kt-svg");
  const pt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; };
  const ink = () => $k("kt-ink").setAttribute("points", cur ? cur.map(p => p.join(",")).join(" ") : "");
  svg.addEventListener("pointerdown", e => { e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch(_){}
    clearPre(); cur = [pt(e)]; ink(); });
  svg.addEventListener("pointermove", e => { if (!cur) return;
    const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; const step = 2 / svg.getScreenCTM().a;
    for (const c of (ev.length ? ev : [e])){ const p = pt(c), l = cur[cur.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > step) cur.push(p); }
    ink(); });
  const fin = () => { if (!cur) return; const pts = cur; cur = null; ink(); decide(pts); };
  svg.addEventListener("pointerup", fin); svg.addEventListener("pointercancel", fin);
  $k("kt-x").onclick = closeK; $k("kt-r").onclick = clearPre;
  $k("kt-ok").onclick = () => { if (!st || !st.res) return;
    pushUndo();   /* CAD-259：描き減らすと同じく、確定前に記録 */
    const dr98 = remap97(S.edges, st.res);
    S.edges = st.res.edges;
    if (typeof resetPV === "function") resetPV();
    if (typeof solve === "function") solve();
    if (typeof save === "function") save();
    closeK(); say(dr98 ? "描き足しました（なくなった壁の建具 " + dr98 + " 件は外しました）" : "描き足しました"); if (typeof go === "function") go(2); };
}
function clearPre(){
  if (st) st.res = null;
  $k("kt-pre").innerHTML = ""; $k("kt-lab").style.visibility = "hidden"; $k("kt-ink").setAttribute("points", "");
  $k("kt-ok").disabled = true; $k("kt-r").disabled = true;
}
function decide(pts){
  const svg = $k("kt-svg"), pxmm = 1 / svg.getScreenCTM().a;
  const a = analyze(pts, 24 * pxmm); if (!a) return;
  if (a.bad){ say("コの字か四角で描いてください"); return; }
  const r = applyShape(st.edges, a, 28 * pxmm);
  if (!r.ok){ say(r.msg); return; }
  st.res = r;
  const col = r.mode === "add" ? "29,122,70" : "192,57,43", R = r.rect;
  $k("kt-pre").innerHTML = '<rect x="' + R.x0 + '" y="' + R.y0 + '" width="' + (R.x1 - R.x0) + '" height="' + (R.y1 - R.y0) + '" fill="rgba(' + col + ',.35)"/>' +
    '<polygon points="' + r.loop.map(p => p.join(",")).join(" ") + '" fill="none" stroke="#111" stroke-width="3" stroke-linejoin="miter" vector-effect="non-scaling-stroke"/>';
  const lab = $k("kt-lab");
  lab.textContent = (r.mode === "add" ? "増える " : "切り取る ") + num(r.w) + " × " + num(r.h); lab.style.visibility = "visible";
  $k("kt-ok").disabled = false; $k("kt-r").disabled = false;
}
function closeK(){ if (ov) ov.style.display = "none"; st = null; cur = null; }
function openKakitasu(){
  if (typeof S === "undefined" || !S.edges || S.edges.length < 4){ say("先に図面を描いてください"); return; }
  if (S.edges.some(e => e.d === "A")){ say("斜めの壁がある外形は、まだ描き足せません。［描き直す］で外形ごとなぞり直してください"); return; }   /* CAD-785 */
  build();
  const pp = polyOf(S.edges); if (pp.gap > 1){ say("図面が閉じていません"); return; }
  st = {edges: S.edges.map(e => Object.assign({}, e)), res: null};
  const xs = pp.pts.map(p => p[0]), ys = pp.pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const m = Math.max(x1 - x0, y1 - y0) * 0.3 + 600;
  ov.style.display = "flex";
  $k("kt-svg").setAttribute("viewBox", [x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m].join(" "));
  $k("kt-base").innerHTML = '<polygon points="' + pp.pts.map(p => p.join(",")).join(" ") + '" fill="#e6e3da" stroke="#555" stroke-width="3" stroke-linejoin="miter" vector-effect="non-scaling-stroke"/>';
  clearPre();
}
if (typeof window !== "undefined"){ window.openKakitasu = openKakitasu; HB.__kt120 = {polyOf, applyShape, analyze, inside, remap97}; }
if (typeof module !== "undefined" && module.exports) module.exports = {polyOf, applyShape, analyze, inside};
})();

