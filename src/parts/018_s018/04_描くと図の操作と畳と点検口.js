/* ---------- ① 手書き → まっすぐ ---------- */
const svgD = $("draw"); let strokes = [], cur = null, curEl = null, inkM = null, inkPend = false;
function svgPt(e){ const p = svgD.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(inkM || svgD.getScreenCTM().inverse()); return [q.x, q.y]; }
function renderInk(){
  $("inkG").innerHTML = strokes.map(s => `<polyline points="${s.map(p => p.join(",")).join(" ")}"/>`).join("");
  curEl = cur && $("inkG").lastElementChild ? $("inkG").lastElementChild : null;
  $("drawHint").style.display = strokes.length ? "none" : "";
  /* CAD-795：描き直す（外形）も、描きながら直線に直る（NAZORU794）。薄い線＝指の跡、濃い線＝直した線 */
  const sg = $("inkSt795"); if (sg) sg.innerHTML = strokes.map(s => `<polyline points="${st795(s).map(p => p.join(",")).join(" ")}"/>`).join("");
}
function st795(s){ try { return window.NAZORU794 ? NAZORU794.straight(s) : s; } catch(_){ return s; } }
function inkDraw(){ inkPend = false; if (curEl && cur){ curEl.setAttribute("points", cur.map(p => p.join(",")).join(" ")); const sg = $("inkSt795"), el = sg && sg.lastElementChild; if (el) el.setAttribute("points", st795(cur).map(p => p.join(",")).join(" ")); } }
function inkQueue(){ if (!inkPend){ inkPend = true; requestAnimationFrame(inkDraw); } }
function clearInk(){ strokes = []; curEl = null; renderInk(); }
svgD.addEventListener("pointerdown", e => { e.preventDefault(); clearTimeout(HB.__inkT); svgD.setPointerCapture(e.pointerId); try { inkM = svgD.getScreenCTM().inverse(); } catch(_){ inkM = null; } cur = [svgPt(e)]; strokes.push(cur); const pl = document.createElementNS("http://www.w3.org/2000/svg", "polyline"); pl.setAttribute("points", cur.map(p => p.join(",")).join(" ")); $("inkG").appendChild(pl); curEl = pl; const sg795 = $("inkSt795"); if (sg795) sg795.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "polyline")); $("drawHint").style.display = "none"; });
svgD.addEventListener("pointermove", e => { if (!cur) return; const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const ce of evs){ const p = svgPt(ce); if (window.NAZORU794 && NAZORU794.backUp(cur, p)) continue; const l = cur[cur.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 2) cur.push(p); } inkQueue(); });
function endStroke(){
  if (!cur) return; if (curEl) curEl.setAttribute("points", cur.map(p => p.join(",")).join(" ")); inkM = null; cur = null; curEl = null;
  const all = strokes.flat(); if (all.length < 8) return;
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const diag = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const a = all[0], b = all[all.length - 1];
  clearTimeout(HB.__inkT);
  if (diag > 60 && Math.hypot(a[0] - b[0], a[1] - b[1]) < diag * 0.15) fixInk();
  else if (diag > 90) HB.__inkT = setTimeout(() => { if (cur || !strokes.length) return; try { if (recognize()) fixInk(); } catch(er){} }, 1300);
}
svgD.addEventListener("pointerup", endStroke); svgD.addEventListener("pointercancel", endStroke);
document.addEventListener("pointerdown", e => { document.querySelectorAll("details.mo[open]").forEach(d => { if (!d.contains(e.target)) d.open = false; }); });
$("clearInk").addEventListener("click", clearInk);
$("fixInk").addEventListener("click", fixInk);

function rdp(pts, eps){
  if (pts.length < 3) return pts.slice();
  const [a, b] = [pts[0], pts[pts.length - 1]]; let dm = 0, idx = 0;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
  for (let i = 1; i < pts.length - 1; i++){
    const d = L < 1e-6 ? Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (b[1] - a[1])) / L;
    if (d > dm){ dm = d; idx = i; }
  }
  if (dm > eps){ const l = rdp(pts.slice(0, idx + 1), eps), r = rdp(pts.slice(idx), eps); return l.slice(0, -1).concat(r); }
  return [a, b];
}
function recognize(){
  /* CAD-783：はっきり斜め（縦横から20°以上傾いた所）は斜めの辺のまま残す。少しの傾きは今まで通り縦横に直す */
  const all = strokes.flat(); if (all.length < 8) return null;
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const bb = {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)};
  const diag = Math.hypot(bb.x1 - bb.x0, bb.y1 - bb.y0); if (diag < 40) return null;
  const pts = rdp(all.concat([all[0]]), Math.max(10, diag * 0.05));
  const ORI = (dx, dy) => { const a = Math.abs(Math.atan2(dy, dx) * 180 / Math.PI), t = Math.min(a, 180 - a); return t < 32 ? "H" : t > 58 ? "V" : "D";   /* CAD-865（翔伍 12/1「斜め対応で描きにくい」）：縦横に寄せる範囲を広げ、斜めは45°前後をはっきり引いた時だけ */ };
  const AD = (a, b) => { let d = Math.abs(a - b) % (2 * Math.PI); if (d > Math.PI) d = 2 * Math.PI - d; return d; };
  const same = (r, o, ang) => r && r.o === o && (o !== "D" || AD(r.ang, ang) < Math.PI / 12);
  let runs = [];
  for (let i = 0; i < pts.length - 1; i++){
    const [p, q] = [pts[i], pts[i + 1]], dx = q[0] - p[0], dy = q[1] - p[1];
    if (Math.hypot(dx, dy) < diag * 0.04) continue;
    const o = ORI(dx, dy), ang = Math.atan2(dy, dx), last = runs[runs.length - 1];
    if (same(last, o, ang)){ last.pts.push(p, q); last.len += Math.hypot(dx, dy); }
    else runs.push({o, ang, pts: [p, q], len: Math.hypot(dx, dy)});
  }
  if (runs.length > 1 && same(runs[0], runs[runs.length - 1].o, runs[runs.length - 1].ang)){ const l = runs.pop(); runs[0].pts = l.pts.concat(runs[0].pts); runs[0].len += l.len; }
  /* 角を丸くなぞった時にできる短い斜め（角の丸み）は、斜めの辺にしない。消して、前後をつなぎ直す */
  runs = runs.filter(r => !(r.o === "D" && r.len < diag * 0.2));
  for (let k = runs.length - 1; k > 0; k--){ if (same(runs[k - 1], runs[k].o, runs[k].ang)){ runs[k - 1].pts = runs[k - 1].pts.concat(runs[k].pts); runs[k - 1].len += runs[k].len; runs.splice(k, 1); } }
  if (runs.length > 1 && same(runs[0], runs[runs.length - 1].o, runs[runs.length - 1].ang)){ const l = runs.pop(); runs[0].pts = l.pts.concat(runs[0].pts); runs[0].len += l.len; }
  // 短すぎる段差を消す（前後が同じ向きの時だけ）
  let changed = true;
  while (changed && runs.length > 4){
    changed = false;
    const n = runs.length, mi = runs.reduce((m, r, i) => r.len < runs[m].len ? i : m, 0), pi = (mi - 1 + n) % n, ni = (mi + 1) % n;
    if (runs[mi].len < diag * 0.08 && same(runs[pi], runs[ni].o, runs[ni].ang)){
      runs[pi].pts = runs[pi].pts.concat(runs[ni].pts); runs[pi].len += runs[ni].len;
      runs = runs.filter((_, i) => i !== mi && i !== ni); changed = true;
    }
  }
  const hasD = runs.some(r => r.o === "D");
  if (runs.length < (hasD ? 3 : 4) || (!hasD && runs.length % 2)) return rectFrom(bb);
  runs.forEach(r => {
    const m = r.pts.length, cx = r.pts.reduce((s, p) => s + p[0], 0) / m, cy = r.pts.reduce((s, p) => s + p[1], 0) / m;
    if (r.o === "H"){ r.P = [cx, cy]; r.u = [1, 0]; }
    else if (r.o === "V"){ r.P = [cx, cy]; r.u = [0, 1]; }
    else { const a = r.pts[0], b = r.pts[m - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; r.P = [cx, cy]; r.u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; }
  });
  const X = (a, b) => { const den = a.u[0] * b.u[1] - a.u[1] * b.u[0]; if (Math.abs(den) < 1e-6) return null; const t = ((b.P[0] - a.P[0]) * b.u[1] - (b.P[1] - a.P[1]) * b.u[0]) / den; return [a.P[0] + a.u[0] * t, a.P[1] + a.u[1] * t]; };
  const n = runs.length, corners = [];
  for (let i = 0; i < n; i++){ const c = X(runs[i], runs[(i + 1) % n]); if (!c) return rectFrom(bb); corners.push(c); }
  const edges = [];
  for (let i = 0; i < n; i++){
    const p = corners[(i - 1 + n) % n], q = corners[i], r = runs[i], dx = q[0] - p[0], dy = q[1] - p[1];
    if (r.o === "D"){ const L = Math.hypot(dx, dy); if (L < 1) return rectFrom(bb); edges.push({d: "A", pdx: dx, pdy: dy, px: L}); continue; }
    const d = r.o === "H" ? (dx > 0 ? "R" : "L") : (dy > 0 ? "D" : "U"), len = r.o === "H" ? Math.abs(dx) : Math.abs(dy);
    if (len < 1) return rectFrom(bb);
    edges.push({d, px: len});
  }
  return edges;
}
function rectFrom(bb){ return [{d:"R", px: bb.x1 - bb.x0}, {d:"D", px: bb.y1 - bb.y0}, {d:"L", px: bb.x1 - bb.x0}, {d:"U", px: bb.y1 - bb.y0}]; }
function resetPV(){ PV.z = 1; PV.cx = null; PV.cy = null; }
function fixInk(){ resetPV();
  const e = recognize(); if (!e){ toast("もう少し大きく描いてください"); return; }
  if (S.edges) pushUndo();   /* CAD-259：既存の輪郭を描き直す時は、戻すで戻れるように記録 */
  const mx = Math.max(...e.map(x => x.px)), sg783 = v => (v < 0 ? -1 : 1) * gLen(Math.abs(v)), L957 = MOD * 24;   /* CAD-957：長い辺＝3間（5,460／6,000） */
  S.edges = e.map(x => x.d === "A" ? (() => { const dx = sg783(x.pdx / mx * L957), dy = sg783(x.pdy / mx * L957); return {d: "A", dx: dx, dy: dy, v: Math.round(Math.hypot(dx, dy)), set: true}; })() : ({d: x.d, v: Math.max(455, gLen(x.px / mx * L957)), set: false}));   /* CAD-783：斜めの辺は横・縦のずれで持つ（決まった辺） */
  if (!HB.__nbtut){ [["R","L"],["D","U"]].forEach(ax => { const ii = S.edges.map((q, j) => j).filter(j => ax.includes(S.edges[j].d)); ii.slice(0, -1).forEach(j => { S.edges[j].set = true; }); }); } /* CAD-82: 本番はなぞった長さをそのまま寸法にする（各軸の最後の辺だけ閉じ合わせ用に残す） */
  S.house = -1; solve(); save(); clearInk(); try { HB.__presetSig400 = ""; } catch(e){} toast("直線に整えました"); HB.__sy = HB.__sy || {}; HB.__sy[2] = 0; go(2);
}
document.querySelectorAll("[data-preset]").forEach(b => b.addEventListener("click", () => { resetPV(); if (S.edges) pushUndo();   /* CAD-259 */
  if (b.dataset.preset === "rect") S.edges = [{d:"R",v:3640,set:true},{d:"D",v:2730,set:true},{d:"L",v:3640,set:false},{d:"U",v:2730,set:false}];
  else S.edges = [{d:"R",v:3640,set:true},{d:"D",v:1820,set:true},{d:"L",v:1820,set:true},{d:"D",v:1820,set:true},{d:"L",v:1820,set:false},{d:"U",v:3640,set:false}];
  try { HB.__presetSig400 = S.edges.map(function(e){ return e.d + e.v; }).join(","); } catch(e){}
  S.house = -1; solve(); save(); go(2);
}));


/* ---------- 坪数から縦横を決める ---------- */
const ken = n => { const v = n / 2; return (Number.isInteger(v) ? v : v.toFixed(1)) + "間"; };
function tsuboOpts(t){
  const cell = (MOD * 4 / 1000) * (MOD * 4 / 1000), want = MOD === 250 ? Math.round(t * 3.305785 / cell) : Math.round(t * 4), out = [];   /* CAD-957：メーターは1m角のマスで数える */
  [want, want - 1, want + 1, want - 2, want + 2].forEach((c, k) => {
    if (c < 4) return;
    for (let a = 2; a * a <= c; a++){ if (c % a) continue; const b = c / a; if (b / a > 4) continue; out.push({a, b, c, near: k > 0}); }
  });
  const exact = out.filter(o => !o.near).sort((x, y) => x.b / x.a - y.b / y.a);
  const near = out.filter(o => o.near).sort((x, y) => Math.abs(x.c - want) - Math.abs(y.c - want) || x.b / x.a - y.b / y.a);
  return exact.concat(exact.length >= 4 ? [] : near).slice(0, 6);
}
function drawTsubo(){
  if (!$("tsuboOpts")) return;
  const t = S.tsuboWant;
  $("tsuboV").textContent = t ? `${fmt(t, 2)} 坪` : "— 坪";
  if (!t){ $("tsuboOpts").innerHTML = ""; return; }
  const ops = tsuboOpts(t);
  $("tsuboOpts").innerHTML = ops.length ? ops.map((o, i) => {
    const W = o.b * 910, D = o.a * 910, sc = 40 / Math.max(o.a, o.b);
    return `<button data-ts="${i}" type="button"><svg viewBox="0 0 46 46"><rect x="${23 - o.b * sc / 2}" y="${23 - o.a * sc / 2}" width="${o.b * sc}" height="${o.a * sc}" fill="#EEF4FB" stroke="#2563B0" stroke-width="2"/></svg><span><b>${kenL957(o.a)} × ${kenL957(o.b)}</b><small>${fmt(D)} × ${fmt(W)}<br>${fmt(o.c / 4, 2)}坪（${fmt(o.c * 0.8281, 1)}㎡）${o.near ? "・近い広さ" : ""}</small></span></button>`;
  }).join("") : `<p class="hint">この坪数では、910モジュールのちょうどいい形が見つかりません。</p>`;
  $("tsuboOpts").querySelectorAll("[data-ts]").forEach(b => b.onclick = () => {
    const o = ops[+b.dataset.ts], W = o.b * MOD * 4, D = o.a * MOD * 4;
    if (S.edges) pushUndo();   /* CAD-259 */
    S.edges = [{d:"R", v:W, set:true}, {d:"D", v:D, set:true}, {d:"L", v:W, set:false}, {d:"U", v:D, set:false}];
    try { HB.__presetSig400 = S.edges.map(function(e){ return e.d + e.v; }).join(","); } catch(e){}
    S.house = -1; solve(); save(); toast(`${kenL957(o.a)}×${kenL957(o.b)}で作りました`); go(2);
  });
}
$("tsuboIn").addEventListener("click", () => openPad({title: "広さ（坪）", unit: "坪", value: S.tsuboWant || "", done: v => { S.tsuboWant = v || 0; save(); drawTsubo(); }}));


/* ---------- 図の拡大・移動 ---------- */
const PV = {z: 1, cx: null, cy: null, W: 360, H: 300};
function mCard(){ return $("plan").parentNode; }
function applyPV(){
  PV.z = Math.max(1, Math.min(8, PV.z));
  if (HB.__pageM){
    const c = mCard(), sv = $("plan"), fx = PV.cx / PV.W, fy = PV.cy / PV.H;
    c.style.height = ""; c.style.overflow = ""; c.style.touchAction = ""; sv.style.touchAction = "";
    sv.setAttribute("viewBox", `0 0 ${PV.W} ${PV.H}`);
    sv.style.width = (PV.z * 100) + "%"; sv.style.height = HB.__pinH ? (HB.__pinH * PV.z) + "px" : (PV.z * 100) + "%";
    c.scrollLeft = fx * sv.clientWidth - c.clientWidth / 2; c.scrollTop = fy * sv.clientHeight - c.clientHeight / 2;
    return;
  }
  // ②寸法：拡大したら③間取りと同じ「指でそのまま滑らかにスクロール」にする
  const sv = $("plan"), c = sv.parentNode;
  if (PV.z <= 1.01){
    PV.z = 1; PV.cx = PV.W / 2; PV.cy = PV.H / 2;
    sv.style.width = ""; sv.style.height = ""; sv.style.touchAction = "none"; sv.setAttribute("viewBox", `0 0 ${PV.W} ${PV.H}`);
    c.style.height = ""; c.style.overflow = "hidden"; c.style.touchAction = "";
  } else {
    if (!c.style.height) c.style.height = c.getBoundingClientRect().height + "px";
    c.style.overflow = "auto"; c.style.overscrollBehavior = "contain"; c.style.webkitOverflowScrolling = "touch"; c.style.touchAction = "pan-x pan-y";
    sv.setAttribute("viewBox", `0 0 ${PV.W} ${PV.H}`); sv.style.width = (PV.z * 100) + "%"; sv.style.height = "auto"; sv.style.touchAction = "pan-x pan-y";
    c.scrollLeft = PV.cx / PV.W * sv.clientWidth - c.clientWidth / 2; c.scrollTop = PV.cy / PV.H * sv.clientHeight - c.clientHeight / 2;
  }
  if ($("zInfo")) $("zInfo").textContent = PV.z > 1.01 ? `${fmt(PV.z, 1)}倍　指でずらすと移動` : "";
}
function zoomAt(f, x, y){ if (x == null && (HB.__pageM || PV.z > 1.01)){ const vc = mViewCenterSvg(); PV.cx = vc[0]; PV.cy = vc[1]; } const z0 = PV.z; PV.z = Math.max(1, Math.min(8, PV.z * f)); if (x != null){ PV.cx = x + (PV.cx - x) * z0 / PV.z; PV.cy = y + (PV.cy - y) * z0 / PV.z; } applyPV(); }
/* CAD-215: ②寸法の ＋・－・全体 ボタンは廃止（拡大はピンチだけ）。ボタンの配線も撤去 */
const touches = new Map(); let pinch = null, panning = null, lastTap = 0, moved = false, tapCancel = false, dragging = null;
$("plan").addEventListener("pointerdown", e => {
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size >= 2){ tapCancel = true; e.stopImmediatePropagation(); return; }
  tapCancel = false;
  moved = false;
  const now = Date.now();
  lastTap = now;
  const onItem = e.target.closest && (e.target.closest("[data-edge]") || e.target.closest("[data-pt]") || e.target.closest("[data-op]"));
  if (HB.__pageM && sel && HB.__grab476 && HB.__grab476 === sel.t + sel.i) HB.__pickGrab477 = true;   /* CAD-477：置いた直後の物は構え中でも候補に入れる */
  const cands = HB.__pageM ? pickCands(toMM(planPt(e))) : [];
  HB.__pickGrab477 = false;
HB.__tap25=toMM(planPt(e)); HB.__cands = cands;
  const keep = sel && cands.find(c => c.t === sel.t && c.i === sel.i);
  const pk = keep || cands[0] || null;
  if (pk && pk.t === "r"){ touches.delete(e.pointerId); tareEdit(pk.i); e.stopImmediatePropagation(); return; }
  if (pk){
    const isP = pk.t === "p", i = pk.i;
    sel = {t: pk.t, i, tapMM:HB.__tap25}; pushUndo();
    const obj = isP ? S.parts2D[i] : pk.t === "k" ? S.tenken[i] : S.sashes[i];
    dragging = {isP, kind: pk.t, obj, start: [e.clientX, e.clientY], orig: JSON.parse(JSON.stringify(obj)), moved: false, cands, wasSel: !!keep, armed: false, cancel: false};
    { const dg = dragging; dg.timer = setTimeout(() => { if (dragging === dg && !dg.cancel){ dg.armed = true; try { navigator.vibrate && navigator.vibrate(15); } catch(er){} $("planWrap").classList.add("dragArmed"); } }, 280); }   /* CAD-476：間仕切りも長押しでつかめるようにした（dg.isP の除外を外した。トイレ等の部屋パーツの壁もこれで動かせる） */
    /* CAD-476：置いた直後の物は、選択が続いている間だけ長押しなしでつかめる（ドラッグで位置を決めるため）。
       選択を外すと固定され、もう一度動かす時は長押しが要る（本人の確定仕様 2026-11-21） */
    if (keep && HB.__grab476 && HB.__grab476 === pk.t + pk.i){ dragging.armed = true; dragging.cands = []; clearTimeout(dragging.timer); try { $("planWrap").classList.add("dragArmed"); } catch(er){} }   /* CAD-477：置いた直後の物のタップで選択が別の物へ切り替わらないように、endT の重なり切替をこのドラッグでは無効化 */
    try { $("plan").setPointerCapture(e.pointerId); } catch(er){}
    drawSelBar(); e.stopImmediatePropagation(); return;
  }
  /* CAD-476：照明も他の置く物と同じく、長押しでつかんでドラッグできるようにする（従来は選ぶだけだった）。
     照明の道具を構えている時・置く物の配置中・辺や建具の要素の上では受けない（従来の流れを守る） */
  /* CAD-477：照明も置いた直後は、構えたまま長押しなしでつかんでドラッグできる（置く物の流れを統一） */
  if (HB.__pageM && ltTool && !HB.__put && !onItem && sel && sel.t === "lt" && HB.__grab476 === "lt" + sel.i && S.lights && S.lights[sel.i] && ltNear(toMM(planPt(e))) === sel.i){
    pushUndo(); const objL477 = S.lights[sel.i];
    dragging = {isP: false, kind: "lt", obj: objL477, start: [e.clientX, e.clientY], orig: JSON.parse(JSON.stringify(objL477)), moved: false, cands: [], wasSel: true, armed: true, cancel: false};
    try { $("plan").setPointerCapture(e.pointerId); } catch(er){}
    try { $("planWrap").classList.add("dragArmed"); } catch(er){}
    drawSelBar(); e.stopImmediatePropagation(); return;
  }
  if (HB.__pageM && !ltTool && !HB.__put && !onItem){ const li476 = ltNear(toMM(planPt(e))); if (li476 >= 0 && S.lights && S.lights[li476]){ sel = {t: "lt", i: li476}; pushUndo(); const obj476 = S.lights[li476]; dragging = {isP: false, kind: "lt", obj: obj476, start: [e.clientX, e.clientY], orig: JSON.parse(JSON.stringify(obj476)), moved: false, cands: [], wasSel: false, armed: false, cancel: false}; { const dg = dragging; dg.timer = setTimeout(() => { if (dragging === dg && !dg.cancel){ dg.armed = true; try { navigator.vibrate && navigator.vibrate(15); } catch(er){} $("planWrap").classList.add("dragArmed"); } }, 280); } try { $("plan").setPointerCapture(e.pointerId); } catch(er){} drawSelBar(); e.stopImmediatePropagation(); return; } }
  /* CAD-217：ドア・窓・玄関の配置中（置いた建具が選択中）は、押した瞬間の選択解除をしない。
     解除→再描画で図面の収まりが変わると、続くクリックの位置がずれて次の1つが置けなくなるため。
     タップの意味（選ぶ／次を置く／外す）はクリック側の ltPlanClick（段5a・段5）が決める。
     CAD-223：照明の配置中（置いた照明が選択中）も同じ。解除→再描画で押した要素が消えて
     クリックが取り消され、次の1つが1回のタップで置けなくなるため、押した瞬間は解除しない。
     タップの意味（選び直し／次を置く）はクリック側の ltPlanClick（段4・本体）が決める。 */
  if (HB.__pageM && !onItem && sel && PV.z <= 1 && !(HB.__put && sel.t === "o" && (HB.__put.g === "door" || HB.__put.g === "win" || HB.__put.g === "gen")) && !(ltTool && sel.t === "lt")){ sel = null; if (typeof window.__dpDefer374 === "function") window.__dpDefer374(); else drawPlan(); }   /* CAD-374：解除は即時、描き直しだけ遅らせる（この指がピンチの 1 本目なら、ピンチが終わるまで描かない） */
  if (false && !HB.__pageM && !tool && PV.z > 1 && !onItem){ try { $("plan").setPointerCapture(e.pointerId); } catch(er){} const r = $("plan").getBoundingClientRect(); panning = {p: [e.clientX, e.clientY], c: [PV.cx, PV.cy], k: (PV.W / PV.z) / r.width, dx: 0, dy: 0}; $("plan").style.willChange = "transform"; }
}, true);
$("plan").addEventListener("pointermove", e => {
  if (!touches.has(e.pointerId)) return;
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && touches.size >= 2){
    const [a, b] = [...touches.values()], d = Math.max(12, Math.hypot(a[0] - b[0], a[1] - b[1])), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    PV.z = Math.max(1, Math.min(8, pinch.z * d / pinch.d)); applyPV();
    if (pinch.a && PV.cx != null){ const nw = planPt({ clientX: m[0], clientY: m[1] }); PV.cx += pinch.a[0] - nw[0]; PV.cy += pinch.a[1] - nw[1]; applyPV(); }
    e.stopImmediatePropagation(); return;
  }
  if (dragging && touches.size === 1){
    if (!dragging.armed){ const mv474 = Math.abs(e.clientX - dragging.start[0]) + Math.abs(e.clientY - dragging.start[1]);
      /* CAD-476：CAD-474の「動かしたらすぐ動く」は廃止（本人の確定仕様 2026-11-21：触ってすぐ反応して
         間違えて動かしてしまうため、普段は長押しでつかんだ時だけ動く。置いた直後の物は pointerdown 側で armed 済み） */
      if (mv474 > 12) dragging.cancel = true; e.stopImmediatePropagation(); return; }
    const r = $("plan").getBoundingClientRect(), k = (HB.__pageM ? PV.W : PV.W / PV.z) / r.width / HB.__planT.s;
    const dx = (e.clientX - dragging.start[0]) * k, dy = (e.clientY - dragging.start[1]) * k;
    if (Math.abs(dx) + Math.abs(dy) > 20 || dragging.armed) dragging.moved = true;
    if (dragging.moved){
      dragging.dx = dx; dragging.dy = dy;
      if (!dragging.raf) dragging.raf = requestAnimationFrame(() => {
        if (!dragging) return; dragging.raf = 0;
        Object.assign(dragging.obj, JSON.parse(JSON.stringify(dragging.orig)));
        const r5 = v => Math.round(v / 5) * 5;
        if (dragging.kind === "k"){ moveTenken(dragging.obj, r5(dragging.dx), r5(dragging.dy)); snapTenken474(dragging.obj); } else if (dragging.kind === "lt"){ moveLight476(dragging.obj, r5(dragging.dx), r5(dragging.dy)); } else if (dragging.isP){ movePart476(dragging.obj, r5(dragging.dx), r5(dragging.dy)); /* CAD-476：CAD-137で廃止した間仕切りのドラッグを、長押しでつかんだ時だけ復活（トイレ等の部屋パーツも動かせるように） */ } else if(HB.__pageM) slideOnHost25(dragging.obj,dragging.dx,dragging.dy); else moveOpening(dragging.obj, dragging.dx, dragging.dy);
        drawPlan();
      });
    }
    e.stopImmediatePropagation(); return;
  }
  if (panning){
    panning.dx = e.clientX - panning.p[0]; panning.dy = e.clientY - panning.p[1];
    if (Math.abs(panning.dx) + Math.abs(panning.dy) > 5) moved = true;
    if (!panning.raf) panning.raf = requestAnimationFrame(() => { if (!panning) return; panning.raf = 0; $("plan").style.transform = `translate3d(${panning.dx}px,${panning.dy}px,0)`; });
  }
}, true);
const endT = e => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; if (!touches.size){
    if (panning){ PV.cx = panning.c[0] - panning.dx * panning.k; PV.cy = panning.c[1] - panning.dy * panning.k; $("plan").style.transform = ""; $("plan").style.willChange = ""; applyPV(); }
    panning = null; $("planWrap").classList.remove("dragArmed"); if (dragging){ clearTimeout(dragging.timer); if (!dragging.moved){ undoStack.pop(); const cs = dragging.cands || []; if (dragging.wasSel && cs.length > 1){ const k = cs.findIndex(c => c.t === sel.t && c.i === sel.i); const nx = cs[(k + 1) % cs.length]; sel = {t:nx.t,i:nx.i,tapMM:HB.__tap25}; toast("重なっている物を順に選んでいます"); } } dragging = null; save(); drawPlan(); } } };
["lostpointercapture", "pointerleave"].forEach(ev => $("plan").addEventListener(ev, e => { if (e.type === "lostpointercapture" || !e.buttons) endT(e); }, true));
$("plan").addEventListener("pointerup", endT, true); $("plan").addEventListener("pointercancel", endT, true);
$("plan").addEventListener("click", e => { if (moved){ e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
$("plan").addEventListener("click", e => { if (!HB.__pageM || moved) return; const mm = toMM(planPt(e)); if (ltPlanClick(mm)){ e.stopImmediatePropagation(); return; } });

const DIRJ = {R: "→", L: "←", D: "↓", U: "↑"};
function drawEdgeList(){
  if (!S.edges) { $("edgeList").innerHTML = ""; return; }
  const fu = HB.__nbtut ? -1 : S.edges.findIndex(x => !x.set && !x.auto);
  $("edgeList").innerHTML = `<div class="card" style="margin-top:8px;padding:4px 10px"><div style="font-size:12.5px;line-height:1.55;color:#5B6673;padding:4px 2px 2px">丸い数字は、辺の番号です。図のチップ・辺の一覧・入力画面で、同じ番号が同じ辺を指します。</div>${S.edges.map((e, i) => `<button class="set${i === fu ? " armBlink" : ""}" data-el="${i}" type="button"><span><i style="display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#2563B0;color:#fff;font-size:12px;font-style:normal;font-weight:900;margin-right:6px">${i + 1}</i>${wallLabel(i).split(" ")[0]}<small style="display:inline;margin-left:6px">${DIRJ[e.d]}${e.auto ? "・自動" : ""}</small></span><b style="${e.set ? "" : e.auto ? "color:#8A96A3;background:#EEF2F6" : "color:#E8742C;background:#FFF3E6"}">${fmtD319(e.v)}</b></button>`).join("")}</div>`;
  $("edgeList").querySelectorAll("[data-el]").forEach(b => b.onclick = () => editEdge(+b.dataset.el));
}
/* ---------- 図に描く：間仕切り・建具 ---------- */
let drawMode = false, pInk = null;
const DOOR_TYPES = [["part", "間仕切り"], ["door", "片開きドア"], ["hiki", "引戸"], ["chigai", "引違い戸"], ["closet", "クローゼット"], ["win", "窓"]];
const TYPE_CATS = {door: s2 => s2.cat === "室内ドア" && s2.name === "片開き", hiki: s2 => s2.cat === "室内ドア" && s2.name === "片引き戸", chigai: s2 => s2.cat === "室内ドア" && s2.name === "引違い戸", tsuri: s2 => s2.cat === "室内ドア" && /上吊り/.test(s2.name), closet: s2 => s2.cat === "クローゼット", win: s2 => /腰窓|小窓|FIX|掃き出し/.test(s2.cat), winK: s2 => s2.cat === "腰窓", winS: s2 => s2.cat === "小窓", winH: s2 => s2.cat === "掃き出し", winF: s2 => s2.cat === "FIX", genS: s2 => s2.cat === "玄関" && /シングル/.test(s2.name), genO: s2 => s2.cat === "玄関" && /親子/.test(s2.name), genK: s2 => s2.cat === "玄関" && /片引き/.test(s2.name), genH: s2 => s2.cat === "玄関" && /2枚建/.test(s2.name), genD: s2 => s2.cat === "勝手口"};
function typeOf(sa){ if (sa.cat === "クローゼット") return "closet"; if (/玄関|勝手口/.test(sa.cat)) return /引/.test(sa.name || "") ? "hiki" : "door"; if (sa.cat === "室内ドア") return (sa.name === "片引き戸" || /上吊り/.test(sa.name || "")) ? "hiki" : sa.name === "引違い戸" ? "chigai" : "door"; return "win"; }
/* CAD-308：片引き戸（室内ドア）の戸袋の型。対象は cat が室内ドアで typeOf が "hiki" の物だけ（片引き戸・片引き戸（上吊り））。引違い・玄関の引き戸は対象外。
   枠は「開口の半分＋中方立＋戸袋の半分」で扉は枠幅の約半分（ウッドワン納まり図・LIXIL の寸法式 DW=(W−12)/2 で裏取り。study-katabiki-2026-11-16.md）。
   戸袋の向きは flip のビット2（片引きでは従来未使用。吊元ボタン・種類シートの反転ボタンは typeOf==="door" の時だけ出る）を使う：
   0＝戸袋は B 側（pos から遠い半分）で、閉じた扉の位置（A 側の半分）が従来の描き方と一致する。1＝戸袋は A 側。
   frame が "outset" の時は戸袋なし（扉が壁の面の外側を走る）。 */
function kata308(sa){ if (!sa || sa.cat !== "室内ドア" || typeof typeOf !== "function" || typeOf(sa) !== "hiki") return null; return {out: sa.frame === "outset", pk: !!((sa.flip || 0) & 2)}; }
/* CAD-308：見積で開口として壁から抜く幅。戸袋ありの片引きは開口の半分だけを抜き、戸袋の半分は壁として拾う。アウトセット・対象外は従来通り枠幅全部 */
function opW308(sa){ const k = kata308(sa); return k && !k.out ? (sa.w || 0) / 2 : (sa.w || 0); }
function hostSeg(h){
  if (h.t === "e"){ const p = pts(); return [p[h.i], p[(h.i + 1) % p.length]]; }
  const q = (S.parts2D || [])[h.i]; return q ? [[q.x1, q.y1], [q.x2, q.y2]] : null;
}
function segDist(pt, a, c){ const dx = c[0] - a[0], dy = c[1] - a[1], L2 = dx * dx + dy * dy || 1; let t = ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / L2; t = Math.max(0, Math.min(1, t)); const q = [a[0] + dx * t, a[1] + dy * t]; return {d: Math.hypot(pt[0] - q[0], pt[1] - q[1]), t, L: Math.sqrt(L2)}; }
function nearestHost(pt){
  const p = pts(); let best = null;
  p.forEach((a, i) => { const r = segDist(pt, a, p[(i + 1) % p.length]); if (!best || r.d < best.d) best = {h: {t: "e", i}, ...r}; });
  (S.parts2D || []).forEach((q, i) => { if (pState(q) === "remove") return; const r = segDist(pt, [q.x1, q.y1], [q.x2, q.y2]); if (!best || r.d < best.d) best = {h: {t: "p", i}, ...r}; });
  return best;
}
// CAD-167: 解体で「撤去」にする壁・間仕切りには、新しい窓・建具は置けない（状態「撤去」の間仕切りと同じ扱い。第2ラウンドで直されていた物の移植）
function hgRemHost(h){ const o = h.t === "e" ? (S.edges || [])[h.i] : (S.parts2D || [])[h.i]; return !!(o && o.hg && o.hgD === "rem"); }
const pState = q => q.state || (q.isNew ? "new" : "keep");
/* CAD-292: 間仕切りの形（普通の壁／垂れ壁／腰壁／開放）。記録は q.wf（無い＝普通の壁）。
   腰壁は従来の高さ指定 q.top（床からの高さ）も同じ形として扱う（互換）。垂れ壁は
   q.wfh が天井からの下がり。開放は壁として拾わないが、線の区切りは従来通り効く。 */
const PFN292 = {full: "普通の壁", tare: "垂れ壁", koshi: "腰壁", fuka: "壁をふかす", open: "開放"};   /* CAD-385: 壁をふかす（片面の増し壁） */
const partForm292 = q => { if (!q) return "full"; if (q.wf === "open" || q.wf === "tare" || q.wf === "koshi" || q.wf === "fuka") return q.wf; return q.top ? "koshi" : "full"; };
const partHq292 = (q, ch) => { const f = partForm292(q), c = ch || 2400; if (f === "open") return 0; if (f === "tare") return Math.max(0, c - (q.wfh || 600)); return Math.min(q.top || c, c); };
function setPartForm292(q, f, h){
  const ch = (typeof S !== "undefined" && S && +S.ch) || 2400;
  if (f === "open"){ q.wf = "open"; delete q.wfh; delete q.top; }
  else if (f === "tare"){ q.wf = "tare"; q.wfh = Math.max(50, Math.min(Math.round(h || q.wfh || 600), Math.max(50, ch - 50))); delete q.top; }
  else if (f === "koshi"){ const v = Math.max(50, Math.min(Math.round(h || q.top || q.wfh || 900), ch)); q.wf = "koshi"; q.wfh = v; q.top = v; }
  else if (f === "fuka"){ q.wf = "fuka"; delete q.wfh; delete q.top; }   /* CAD-385: ふかしは高さ指定なし（天井まで） */
  else { delete q.wf; delete q.wfh; delete q.top; }
}
const PST = {keep: ["既存", "#2563B0"], new: ["新設", "#E8742C"], remove: ["撤去", "#C62828"]};
// 壁の撤去：910以上なら柱や梁を受けていることが多いので、梁補強を提案する（q.beam：true＝入れる／false＝入れない／未回答＝要確認として入れる）
const BEAM_MIN = 910;
const beamNeed = q => pState(q) === "remove" && Math.hypot(q.x2 - q.x1, q.y2 - q.y1) >= BEAM_MIN;
const beamOn = q => pState(q) === "remove" && (q.beam === true || (q.beam == null && beamNeed(q)));
const beamWall = q => Math.round(Math.hypot(q.x2 - q.x1, q.y2 - q.y1));
const beamH = q => q.beamH || 240, beamW = q => q.beamW || 105;
// 梁補強：柱があるのは壁の所と独立柱だけ。撤去する壁の両端から、先にある壁（または独立柱）まで届かせる
function beamStops(q){
  const vert = Math.abs(q.x1 - q.x2) < 1, hor = Math.abs(q.y1 - q.y2) < 1; if (!vert && !hor) return null;
  const c0 = vert ? q.x1 : q.y1, lo = vert ? Math.min(q.y1, q.y2) : Math.min(q.x1, q.x2), hi = vert ? Math.max(q.y1, q.y2) : Math.max(q.x1, q.x2), cand = [], pol = pts();
  const seg = (ax, ay, bx, by) => { const perp = vert ? Math.abs(ay - by) < 1 : Math.abs(ax - bx) < 1; if (!perp) return; const pos = vert ? ay : ax, s0 = vert ? Math.min(ax, bx) : Math.min(ay, by), s1 = vert ? Math.max(ax, bx) : Math.max(ay, by); if (c0 >= s0 - 1 && c0 <= s1 + 1) cand.push({pos, t: "壁"}); };
  pol.forEach((a, i) => { const d = pol[(i + 1) % pol.length]; seg(a[0], a[1], d[0], d[1]); });
  (S.parts2D || []).forEach(z => { if (z !== q && pState(z) !== "remove") seg(z.x1, z.y1, z.x2, z.y2); });
  (S.tenken || []).forEach(o => { if (o.k === "pillar" && Math.abs((vert ? o.x : o.y) - c0) <= 150) cand.push({pos: vert ? o.y : o.x, t: "独立柱"}); });
  const uniq = arr => arr.filter((c, i) => arr.findIndex(d => Math.abs(d.pos - c.pos) < 1.5) === i);
  return {vert, c0, lo, hi, below: uniq(cand.filter(c => c.pos <= lo + 1).sort((a, b) => b.pos - a.pos)), above: uniq(cand.filter(c => c.pos >= hi - 1).sort((a, b) => a.pos - b.pos))};
}
function beamSpan(q){
  const L = Math.hypot(q.x2 - q.x1, q.y2 - q.y1), vert = Math.abs(q.x1 - q.x2) < 1, hor = Math.abs(q.y1 - q.y2) < 1;
  const lo = vert ? Math.min(q.y1, q.y2) : Math.min(q.x1, q.x2), hi = vert ? Math.max(q.y1, q.y2) : Math.max(q.x1, q.x2);
  if (q.beamL > 0){ const ex = Math.max(0, (q.beamL - L) / 2); return (vert || hor) ? {lo: lo - ex, hi: hi + ex, al: true, vert} : {lo: 0, hi: q.beamL, al: false, vert}; }
  const st = beamStops(q); if (!st) return {lo: 0, hi: Math.ceil(L / 910 - 1e-3) * 910, al: false, vert};
  const na = q.beamNa != null ? q.beamNa : (q.beamN || 0), nb = q.beamNb != null ? q.beamNb : (q.beamN || 0);
  const A = st.below[Math.min(na, st.below.length - 1)], B = st.above[Math.min(nb, st.above.length - 1)];
  return {lo: A ? A.pos : st.lo, hi: B ? B.pos : st.hi, al: true, vert, ta: A ? A.t : "壁", tb: B ? B.t : "壁", st};
}
const beamLen = q => { const s = beamSpan(q); return Math.round(s.hi - s.lo); };
function beamAsk(q){
  const wl = beamWall(q), b = {on: q.beam !== false, Na: q.beamNa != null ? q.beamNa : (q.beamN || 0), Nb: q.beamNb != null ? q.beamNb : (q.beamN || 0), H: beamH(q), W: beamW(q)};
  const tmp = () => ({x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2, beamNa: b.Na, beamNb: b.Nb});
  const total = () => beamLen(tmp());
  const chip = (attr, v, label, on) => `<button data-${attr}="${v}" aria-pressed="${on}" type="button">${label}</button>`;
  const render = () => {
    const sp = beamSpan(tmp()), st = sp.st, nm = sp.vert ? ["上", "下"] : ["左", "右"];
    const SZ = [120, 150, 180, 210, 240, 270, 300, 330, 360, 390, 420, 450, 480, 540, 600], need = total() / 12, sug = SZ.find(v => v >= need - 1e-6) || 600;
    const side = (key, label, e, ty, N, cnt) => `<div class="sub2" style="margin-top:8px">${label}側：<b>${ty || "壁"}</b>まで　${e > 0 ? "（撤去する壁から ＋" + fmt(e) + "）" : "（壁の端にある）"}</div><div class="chips">${chip(key, 0, "いちばん近い", N === 0)}${cnt > 1 ? chip(key, 1, "ひとつ先", N === 1) : ""}</div>`;
    $("mbox").innerHTML = `<h3>梁補強（壁 ${fmt(wl)} を撤去）</h3>
      <p class="hint" style="margin-top:0"><b>柱を撤去するときは、必ず補強を考えてください。</b>柱があるのは壁の所だけなので、梁は、撤去する壁の先にある壁（または独立柱）まで届かせます。</p>
      <div class="seg">${chip("bon", 1, "梁補強を入れる", b.on)}${chip("bon", 0, "入れない", !b.on)}</div>
      ${b.on ? `<div class="sub2" style="margin-top:10px">① 補強の長さ　<b>${fmt(total())}</b>（壁・柱から壁・柱まで）</div>
        ${st ? side("bna", nm[0], Math.round(st.lo - sp.lo), sp.ta, b.Na, st.below.length) + side("bnb", nm[1], Math.round(sp.hi - st.hi), sp.tb, b.Nb, st.above.length) : ""}
        <p class="hint" style="margin:6px 0 0">独立柱があるときは、間取りの「その他」→「独立柱」で置くと、そこで止まります。</p>
        <div class="sub2" style="margin-top:10px">② 梁成（高さ）</div>
        <p class="hint" style="margin:2px 0 4px">目安：スパン ${fmt(total())} ÷ 12 ＝ ${Math.ceil(need)} → <b>${sug}</b> 以上。実際は荷重や材種で決まるので、構造を確認してください。</p>
        ${b.H < sug ? `<p class="hint" style="color:#B3261E;margin:0 0 4px">いまの ${b.H} は目安より小さいです。 <button id="bhSug" type="button" style="min-height:34px;padding:0 10px;font-weight:800">${sug}にする</button></p>` : ""}
        <div class="chips">${SZ.map(v => chip("bh", v, v, b.H === v)).join("")}</div>
        <div class="sub2" style="margin-top:10px">③ 梁の幅</div>
        <div class="chips">${[105, 120].map(v => chip("bw", v, v, b.W === v)).join("")}</div>
        ${total() > 6000 ? `<p class="hint" style="color:#B3261E">6mを超えます。長尺材か、継ぎ手の位置を現場で決めてください。</p>` : ""}` : `<p class="hint" style="color:#B3261E;margin-top:8px">補強なしで柱を抜くと、上の重さを支えられなくなることがあります。入れない場合は、構造を確認してから決めてください。</p>`}
      <div class="row"><button class="btn pri" id="bkOk" type="button">OK</button><button class="btn sub" id="bkNo" type="button">×</button></div>`;
    $("modal").hidden = false;
    const mb = $("mbox");
    mb.querySelectorAll("[data-bon]").forEach(x => x.onclick = () => { b.on = x.dataset.bon === "1"; render(); });
    mb.querySelectorAll("[data-bna]").forEach(x => x.onclick = () => { b.Na = +x.dataset.bna; render(); });
    mb.querySelectorAll("[data-bnb]").forEach(x => x.onclick = () => { b.Nb = +x.dataset.bnb; render(); });
    mb.querySelectorAll("[data-bh]").forEach(x => x.onclick = () => { b.H = +x.dataset.bh; render(); });
    if ($("bhSug")) $("bhSug").onclick = () => { b.H = sug; render(); };
    mb.querySelectorAll("[data-bw]").forEach(x => x.onclick = () => { b.W = +x.dataset.bw; render(); });
    $("bkNo").onclick = () => { $("modal").hidden = true; };
    $("bkOk").onclick = () => {
      pushUndo(); q.beam = b.on; delete q.beamExt; delete q.beamN; delete q.beamL;
      if (b.on){ q.beamH = b.H; q.beamW = b.W; q.beamNa = b.Na; q.beamNb = b.Nb; }
      save(); $("modal").hidden = true; drawPlan();
      toast(b.on ? `梁補強 ${b.W}×${b.H}・長さ ${fmt(beamLen(q))} を見積に入れました` : "梁補強は入れません（あとで変えられます）");
    };
  };
  render();
}
function setPState(q, st){ q.state = st; q.isNew = st === "new"; }
function dimOverlay(P, sc){
  if (!HB.__pageM || !S.edges) return "";
  const p = pts(), pol = p, out = [];
  const tx = (x, y, t, col, rot, cls) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" ${rot ? `transform="rotate(-90 ${x} ${y})"` : ""} class="halo${cls ? " " + cls : ""}" style="font-size:7px;font-weight:800;fill:${col}">${t}</text>`;   /* CAD-252：cls で「拡大時だけ出す」文字を指定できる。CAD-426：寸法の数字は 10→7px（図面の大きさ優先・翔伍の決定） */
  const parts = (S.parts2D || []).filter(q => pState(q) !== "remove");
  const swings252 = [];   /* CAD-252：外側へ開くドア（flip の内外反転）の弧が届く範囲。弧と重なる寸法文字を全体表示で隠す判定に使う */
  (S.sashes || []).forEach(sa => { if (!sa.drawn || !sa.host || sa.host.t !== "e" || !(sa.flip & 1) || sState(sa) === "remove" || typeof typeOf !== "function" || typeOf(sa) !== "door") return; const pos = sa.pos || 0, w = sa.w; if (/親子/.test(sa.name || "")){ const wp = Math.round(w * 0.7 / 5) * 5, fl = !!(sa.flip & 2); swings252.push({e: sa.host.i, t: fl ? pos + w : pos, r: wp}); swings252.push({e: sa.host.i, t: fl ? pos : pos + w, r: w - wp}); } else swings252.push({e: sa.host.i, t: (sa.flip & 2) ? pos + w : pos, r: w}); });
  const chainVals = new Set();   /* CAD-210: 外周チェーンに実際に描いた区間寸法の値（選択間仕切りの距離ピルの二重描き防止に使う） */
  // 外周の各辺：間仕切りが当たる所で区切って寸法を出す
  p.forEach((a, i) => {
    const c = p[(i + 1) % p.length], e = S.edges[i], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 1) return;
    const u = [(c[0] - a[0]) / L, (c[1] - a[1]) / L]; let n = [-u[1], u[0]]; const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    if (inside([m[0] + n[0] * 50, m[1] + n[1] * 50], pol)) n = [-n[0], -n[1]];
    const ts = [0, L];
    parts.forEach(q => [[q.x1, q.y1], [q.x2, q.y2]].forEach(pt => { const r = segDist(pt, a, c); if (r.d < 3){ const t = r.t * L; if (t > 5 && t < L - 5) ts.push(t); } }));
    ts.sort((x, y) => x - y);
    let off = 120; swings252.forEach   /* CAD-426: 寸法線の位置 185→120mm */   /* CAD-425: 寸法線の位置 300→185mm（ドアの弧の逃がしは従来どおり sw.r + 120） */(sw => { if (sw.e === i) off = Math.max(off, sw.r + 120); });   /* CAD-258：外へ開くドアの弧が届く辺は、寸法線ごと弧の外へ逃がす（寸法の値は変えない） */
    const col = e.set ? "#1E3A8A" : "#8A96A3", vert = Math.abs(u[0]) < 0.5;
    const A0 = P([a[0] + n[0] * off, a[1] + n[1] * off]), C0 = P([c[0] + n[0] * off, c[1] + n[1] * off]);
    out.push(`<line x1="${A0[0]}" y1="${A0[1]}" x2="${C0[0]}" y2="${C0[1]}" stroke="${col}" stroke-width=".8"/>`);
    for (let k = 0; k < ts.length; k++){ const q0 = P([a[0] + u[0] * ts[k] + n[0] * off, a[1] + u[1] * ts[k] + n[1] * off]); out.push(`<circle cx="${q0[0]}" cy="${q0[1]}" r="1.8" fill="${col}"/>`); }
    for (let k = 0; k < ts.length - 1; k++){
      const d = ts[k + 1] - ts[k]; const tiny348 = d * sc < 18;   /* CAD-348：小さすぎる区間も数字を消さない（消すと区間の合計が全長と合わなくなる）。全体表示では隠し、拡大で出す（zx252） */
      const ex = (d * sc < dimTxtW319(fmtDR319(d)) * 4.7 + 5   /* CAD-426: 7px の文字幅 */ && k % 2) ? 14 / sc : 0;
      const mid = (ts[k] + ts[k + 1]) / 2, q0 = P([a[0] + u[0] * mid + n[0] * (off + 70 + ex   /* CAD-426: 区間数字 310→190mm */), a[1] + u[1] * mid + n[1] * (off + 70 + ex   /* CAD-426: 区間数字 310→190mm */)   /* CAD-425: 区間数字 430→310mm */]);
      const tw252 = dimTxtW319(fmtDR319(d)) * 4.7 / sc   /* CAD-426 */, crossed252 = swings252.some(sw => sw.e === i && Math.hypot(Math.max(0, Math.abs(mid - sw.t) - tw252 / 2), off + 70 + ex   /* CAD-426: 区間数字 310→190mm */) < sw.r   /* CAD-425 */);   /* CAD-252：ドアの開く線と重なる寸法文字は全体表示で隠し、拡大で出す */
      out.push(tx(q0[0], q0[1], fmtDR319(d), ts.length > 2 ? "#1B7A43" : col, vert, (crossed252 || tiny348) ? "zx252" : ""));
      chainVals.add(Math.round(d));
    }
    if (ts.length > 2){ const q0 = P([m[0] + n[0] * (off + 175), m[1] + n[1] * (off + 175)]);   /* CAD-426: 全長 500→295mm */   /* CAD-425: 全長 630→500mm */ out.push(tx(q0[0], q0[1], `全長 ${fmtDR319(L)}${e.set ? "" : "（自動）"}`, col, vert)); }
  });
  /* CAD-591：選んだ間仕切りの距離ピル（旧 dimOverlay のこの部分）は廃止した。
     同じ距離は v432 の大きいチップが両方向とも出していて、ピルが二重に出ると tidyPlanLabels の
     回避移動で外周の壁際までずれて「オレンジの帯」に見えた（翔伍の実機指摘 2026-11-23）。
     距離の値は v432 チップと下の「位置を直す」欄に出る。外周チェーンは従来どおり残す。 */
  return '<g id="dimChain426">' + out.join("") + "</g>";   /* CAD-645：外周チェーン寸法を1つのグループにまとめる（view432 の大きい寸法と二重に出るため、画面では view432 側を残してこちらを隠す） */
}
/* ---------- 畳（指で囲んだ所を畳にする） ---------- */
let tatMode = false, tatInk = null;
const tatGrid = r => [Math.max(1, Math.round((r.x1 - r.x0) / 910)), Math.max(1, Math.round((r.y1 - r.y0) / 910))];
// 床組の大引・2階床梁：建物の輪郭（L字など）の中だけを数える。
// alongX=true なら横向き（y一定）の線、false なら縦向きの線。線の間隔は910以内。
/* CAD-401: 新築の床の大引の向き。リフォーム床（CAD-241）と同じ決まり：標準は長手、S.obikiDir="short"で短手、
   長い方が4mを超えて短い方が4m以内なら短い方に通す（4m材で継ぎなし）。長さは柱面（芯芯−柱）で見る。trueなら大引はX方向。 */
function obikiAlongX264(b){
  const PIL = +S.pil || 105, wf = b.w - PIL, hf = b.h - PIL;
  let alongW = wf >= hf;
  if (S.obikiDir === "short") alongW = !alongW;
  const al = alongW ? wf : hf, ac = alongW ? hf : wf;
  if (al > 4000 && ac <= 4000) alongW = !alongW;
  return alongW;
}
function joistRuns(alongX, P0, b0){
  const P = P0 || pts(), b = b0 || bbox(), sw = p => alongX ? p : [p[1], p[0]];
  const lo = alongX ? b.y0 : b.x0, hi = alongX ? b.y1 : b.x1;
  const across = hi - lo, N = Math.max(1, Math.ceil(across / 910 - 1e-9));
  const out = {n: N - 1, raw: [], posts: 0};
  for (let k = 1; k < N; k++){
    const c = lo + k * across / N, xs = [];
    for (let i = 0; i < P.length; i++){
      const a = sw(P[i]), d = sw(P[(i + 1) % P.length]);
      if ((a[1] <= c && c < d[1]) || (d[1] <= c && c < a[1])) xs.push(a[0] + (c - a[1]) * (d[0] - a[0]) / (d[1] - a[1]));
    }
    xs.sort((p, q) => p - q);
    for (let j = 0; j + 1 < xs.length; j += 2){
      const L = xs[j + 1] - xs[j];
      if (L > 0){ out.raw.push(L); out.posts += Math.max(0, Math.ceil(L / 910 - 1e-9) - 1); }
    }
  }
  return out;
}
/* CAD-264: 床組の格子を数えるための線分リスト。joistRuns と同じ流儀（輪郭の中だけ・間隔は pitch 以内）。
   alongX=true なら横向き（y一定）の線。lines は {c: 線の位置, segs: [[始,終],...]}、pos は内側の線の位置の一覧。 */
function gridLines264(alongX, pitch){
  const P = pts(), b = bbox(), sw = p => alongX ? p : [p[1], p[0]];
  const lo = alongX ? b.y0 : b.x0, hi = alongX ? b.y1 : b.x1;
  const across = hi - lo, N = Math.max(1, Math.ceil(across / pitch - 1e-9));
  const lines = [], pos = [];
  for (let k = 1; k < N; k++){
    const c = lo + k * across / N; pos.push(c);
    const xs = [];
    for (let i = 0; i < P.length; i++){
      const a = sw(P[i]), d = sw(P[(i + 1) % P.length]);
      if ((a[1] <= c && c < d[1]) || (d[1] <= c && c < a[1])) xs.push(a[0] + (c - a[1]) * (d[0] - a[0]) / (d[1] - a[1]));
    }
    xs.sort((p, q) => p - q);
    const segs = [];
    for (let j = 0; j + 1 < xs.length; j += 2){ if (xs[j + 1] - xs[j] > 0) segs.push([xs[j], xs[j + 1]]); }
    if (segs.length) lines.push({c, segs});
  }
  return {lines, pos};
}
/* CAD-588：帖数は割り付け（tatTile）で実際に敷く畳の面積合計から出す（1帖＝1820×910）。
   910の倍数の大きさでは従来（nx×ny÷2）と同数。倍数でない大きさでは、切り畳の分も
   面積なりに数える（従来は格子数の切り上げで、細い帯のレコードでも1.5帖などになっていた） */
/* CAD-958（2-2 翔伍：畳の種類は選べるだけでよい）：京間・中京間（今の標準）・江戸間・団地間。S.tatami958。
   帖の表示と畳の枚数は、ぜんぶ jo958 を通す（合板・ボードの 1.6562 は畳ではないので別）。
   CAD-959（翔伍 12/07「選んでない時は標準で」）：選んでいない間は標準の中京間（910×1820）。表示も枚数も同じ */
const TATA958 = {kyo: ["京間", 955, 1910], chukyo: ["中京間", 910, 1820], edo: ["江戸間", 880, 1760], danchi: ["団地間", 850, 1700]};
function tatSize958(){ return TATA958[S.tatami958] || TATA958.chukyo; }
function jo958(m2, cnt){ const t = tatSize958(); return m2 / (t[1] * t[2] / 1e6); }
function tatCount(r){
  const W = r.x1 - r.x0, H = r.y1 - r.y0; if (!(W > 0) || !(H > 0)) return 0;
  const a = tatTile(W, H).reduce((s, m) => s + m.w * m.h, 0);
  return Math.round(jo958(a / 1e6, true) * 10) / 10;
}
const tatArea = () => (S.tatami || []).reduce((a, r) => a + (r.x1 - r.x0) * (r.y1 - r.y0), 0) / 1e6;
// CAD-192: 土間・浴室ゾーンの足元は、ゾーン側の工事（土間打ち一式・UB一式）で数えるので、
// 残りの床（標準の床仕上げ）からは引く。引く量は「ゾーンの足元 − 床の記録と重なっている部分」で、
// ゾーン同士の重なりも二重に引かない（rectSub で和集合にする）。
// トイレ・収納・廊下・階段室のゾーンは、床仕上げを残りの床で払うのが正しいので引かない。
// 階の扱いは tatArea と同じ（今読み込まれている階の S.zones / S.tatami をそのまま使う）。
// CAD-198: rf で「床CF張替え」が付いたトイレゾーンは、足元の床を CF 側（一式）で払うので、
// 標準仕上げからも引く（cf が付いていないトイレは従来どおり引かない。zo は cf が付かないので不変）。
const zoneCutQ198 = z => !!z && (z.k === "doma" || z.k === "ub" || (S.mode === "rf" && z.k === "toilet" && (S.extras || []).some(e => e && e.k === "toilet" && e.zid === z.id && e.cf)));
const zoneFinCut = () => {
  const zs = (S.zones || []).filter(z => zoneCutQ198(z) && z.x1 - z.x0 >= 100 && z.y1 - z.y0 >= 100);
  if (!zs.length) return 0;
  let pieces = [];
  zs.forEach(z => { let ps = [z]; pieces.forEach(q => { ps = ps.flatMap(p => rectSub(p, q)); }); pieces = pieces.concat(ps); });
  const rs = (S.tatami || []).filter(r => r && r.x1 > r.x0 && r.y1 > r.y0);
  let a = 0;
  pieces.forEach(p0 => { let ps = [p0]; rs.forEach(r => { ps = ps.flatMap(p => rectSub(p, r)); }); ps.forEach(p => { a += (p.x1 - p.x0) * (p.y1 - p.y0); }); });
  return a / 1e6;
};
// CAD-198: トイレゾーンの4辺のうち、家全体のクロスの壁に実際に入っている面の面積（㎡）。
// 輪郭の壁・間仕切りと重なる辺だけが家全体側に数えられている（ゾーンの合成壁は家全体側に無い）。
// その辺にかかる開口は家全体側で既に引かれているので、開口ぶんは差し引く。
function toiletWallOverlap198(z, ch){
  const P = pts(); if (!P || !P.length) return 0;
  const segs = [];
  for (let i = 0; i < P.length; i++){ const a = P[i], c = P[(i + 1) % P.length]; segs.push({x1: a[0], y1: a[1], x2: c[0], y2: c[1], t: "e", i}); }
  (S.parts2D || []).forEach((q, j) => { if (pState(q) !== "remove") segs.push({x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2, t: "p", i: j}); });
  const sashSpan = sa => {
    if (!sa.host) return null;
    const sg = segs.find(s => s.t === sa.host.t && s.i === sa.host.i); if (!sg) return null;
    const L = Math.hypot(sg.x2 - sg.x1, sg.y2 - sg.y1); if (!(L > 0)) return null;
    const ux = (sg.x2 - sg.x1) / L, uy = (sg.y2 - sg.y1) / L, p0 = sa.pos || 0;
    const ax = sg.x1 + ux * p0, ay = sg.y1 + uy * p0, bx = sg.x1 + ux * (p0 + (sa.w || 0)), by = sg.y1 + uy * (p0 + (sa.w || 0));
    return Math.abs(sg.x2 - sg.x1) >= Math.abs(sg.y2 - sg.y1) ? [Math.min(ax, bx), Math.max(ax, bx)] : [Math.min(ay, by), Math.max(ay, by)];
  };
  let area = 0;
  [[true, z.y0, z.x0, z.x1], [true, z.y1, z.x0, z.x1], [false, z.x0, z.y0, z.y1], [false, z.x1, z.y0, z.y1]].forEach(([hz, fc, lo, hi]) => {
    const hit = [];
    segs.forEach(sg => {
      if (hz ? (Math.abs(sg.y1 - sg.y2) < 1 && Math.abs(sg.y1 - fc) < 2) : (Math.abs(sg.x1 - sg.x2) < 1 && Math.abs(sg.x1 - fc) < 2)){
        const a = hz ? Math.max(lo, Math.min(sg.x1, sg.x2)) : Math.max(lo, Math.min(sg.y1, sg.y2)), b = hz ? Math.min(hi, Math.max(sg.x1, sg.x2)) : Math.min(hi, Math.max(sg.y1, sg.y2));
        if (b > a) hit.push({sg, a, b});
      }
    });
    if (!hit.length) return;
    const ivs = hit.map(h => [h.a, h.b]).sort((p, q) => p[0] - q[0]); let cov = 0, ca = null, cb = null;
    ivs.forEach(([a, b]) => { if (ca === null){ ca = a; cb = b; } else if (a <= cb) cb = Math.max(cb, b); else { cov += cb - ca; ca = a; cb = b; } });
    if (ca !== null) cov += cb - ca;
    area += cov * ch / 1e6;
    hit.forEach(h => {
      (S.sashes || []).forEach(sa => {
        if (!sa.host || sa.host.t !== h.sg.t || sa.host.i !== h.sg.i) return;
        const sp = sashSpan(sa); if (!sp) return;
        const ov = Math.min(hi, sp[1]) - Math.max(lo, sp[0]);
        if (ov > 0) area -= ov * (sa.h || 0) * (sa.n || 1) / 1e6;
      });
    });
  });
  return Math.max(0, area);
}
const TST = {new: ["新調", "#5A6230"], omote: ["表替え", "#2F6B4F"], keep: ["既存", "#8A8F70"]};
function tatSheet(i){
  /* ===== 段階1・周辺一本化：tatSheet（旧連鎖 blk66 → blk50 → 本体 を畳み込み） =====
     判定順は元の連鎖通り：blk66 の分岐（za／det 持ちなら detSheet138）→ blk50 の分岐（r.fk があれば床の範囲の
     シート）→ 本体（畳のシート）。分岐はどちらも排他で、当たればそこで終わる。全段とも戻り値は実質 undefined。
     分岐の実体は各 IIFE の局所を使うため、旧ラッパー位置に HB.__tatSheetBranch66／HB.__tatSheetBranch50 として
     登録だけ残す（当たれば true、外れれば false を返す形。registry の94種には含めない HB 内部専用の口）。
     登録が無い分岐は飛ばすため、読み込み途中の段階（blk50 評価前は本体だけ等）も元の連鎖と一致する。本体の
     文面は無変更。 */
  if (HB.__tatSheetBranch66 && HB.__tatSheetBranch66(i)) return;   /* 旧 blk66 分岐：det／za 持ちは決め直しシートへ */
  if (HB.__tatSheetBranch50 && HB.__tatSheetBranch50(i)) return;   /* 旧 blk50 分岐：床の範囲は仕上げのシートへ */
  const r = S.tatami[i]; if (!r) return;
  $("mbox").innerHTML = `<h3>畳 ${fmt(tatCount(r), 1)}帖</h3><p class="hint" style="margin-top:0">${fmt(r.x1 - r.x0)}×${fmt(r.y1 - r.y0)}　見積への入れ方を選んでください</p>
    <div class="seg">${Object.keys(TST).map(k => `<button type="button" data-tst="${k}" aria-pressed="${(r.st || "new") === k}">${TST[k][0]}</button>`).join("")}</div>
    <p class="hint">新調・表替えは「畳 新調／表替え」として帖数で見積に入ります。既存は入りません。どれでも、畳の所はフローリングの床から外します。</p>
    <div class="row"><button class="btn sub" id="tsDel" type="button" style="color:var(--ng)">この畳を消す</button><button class="btn pri" id="tsOk" type="button">OK</button></div>`;
  $("modal").hidden = false;
  $("mbox").querySelectorAll("[data-tst]").forEach(b => b.onclick = () => { pushUndo(); r.st = b.dataset.tst; save(); drawPlan(); tatSheet(i); });
  $("tsOk").onclick = () => { $("modal").hidden = true; };
  $("tsDel").onclick = () => { pushUndo(); S.tatami.splice(i, 1); save(); $("modal").hidden = true; drawPlan(); };
}
// 4つの角が1点に集まらない敷き方（祝儀敷き）を探す。奇数なら半畳を1枚
function tatLayout(nx, ny){
  const key = nx + "x" + ny; tatLayout.c = tatLayout.c || {}; if (tatLayout.c[key]) return tatLayout.c[key];
  const N = nx * ny, g = Array(N).fill(-1), mats = []; let half = N % 2 === 1, steps = 0;
  const bad = (r, c) => { if (r < 1 || c < 1 || r >= ny || c >= nx) return false; const a = g[(r - 1) * nx + c - 1], b = g[(r - 1) * nx + c], d = g[r * nx + c - 1], e = g[r * nx + c]; if (a < 0 || b < 0 || d < 0 || e < 0) return false; return a !== b && d !== e && a !== d && b !== e; };
  const chk = (cells) => cells.every(k => { const r = Math.floor(k / nx), c = k % nx; return !bad(r, c) && !bad(r + 1, c) && !bad(r, c + 1) && !bad(r + 1, c + 1); });
  function go(k){
    if (++steps > 40000) return false;
    while (k < N && g[k] >= 0) k++;
    if (k >= N) return true;
    const r = Math.floor(k / nx), c = k % nx, id = mats.length;
    const tries = (r + c) % 2 ? ["v", "h", "s"] : ["h", "v", "s"];
    for (const t of tries){
      let cells;
      if (t === "h"){ if (c + 1 >= nx || g[k + 1] >= 0) continue; cells = [k, k + 1]; }
      else if (t === "v"){ if (r + 1 >= ny) continue; cells = [k, k + nx]; }
      else { if (!half) continue; cells = [k]; }
      cells.forEach(x => g[x] = id); mats.push({r, c, t});
      if (t === "s") half = false;
      if (chk(cells) && go(k + 1)) return true;
      cells.forEach(x => g[x] = -1); mats.pop(); if (t === "s") half = true;
    }
    return false;
  }
  let out;
  if (half && N <= 80){ // 半畳はまん中に置く（四畳半の形）
    const k0 = Math.floor(ny / 2) * nx + Math.floor(nx / 2); g[k0] = 0; mats.push({r: Math.floor(ny / 2), c: Math.floor(nx / 2), t: "s"}); half = false;
    if (go(0)) out = mats.slice(); else { g.fill(-1); mats.length = 0; half = true; steps = 0; }
  }
  if (out){}
  else if (N <= 80 && go(0)) out = mats.slice();
  else { out = []; for (let r = 0; r < ny; r++) for (let c = 0; c < nx; ){ const sh = r % 2 && c === 0; if (!sh && c + 1 < nx){ out.push({r, c, t: "h"}); c += 2; } else { out.push({r, c, t: "s"}); c += 1; } } }
  return (tatLayout.c[key] = out);
}
/* CAD-588：畳の割り付け（mm・左上原点の {x,y,w,h,k} の列。k: f=一帖畳, h=半畳, c=切り畳）。
   翔伍の実機指摘（2026-11-24）：「畳の割り付けもおかしい」。従来は部屋・レコードの外形に
   格子を引き伸ばして合わせていたため、910の倍数でない大きさでは畳が 1767×1100 や
   883×2200 の様な規格外サイズになり、継ぎ目がモジュールの位置に出なかった。
   ここでは 910 の実グリッドで割り、余り（右・下）は現場の普通の形どおり切り畳にする。
   余りが 30mm 未満の時は、端の畳へ吸収させる（見た目に出ない範囲の引き伸ばし）。
   tatSvg（間取りのレコード）と tat286 の matsForBox（部屋・完成図）の両方が使う。 */
function tatTile(W, H){
  if (!(W > 0) || !(H > 0)) return [];
  var nc = Math.floor(W / 910), nr = Math.floor(H / 910);
  var rw = W - nc * 910, rh = H - nr * 910;
  var out = [];
  if (nc === 0 && nr === 0) return [{x: 0, y: 0, w: W, h: H, k: "c"}];
  if (nc === 0){ var y = 0; while (y < H){ var hh = Math.min(1820, H - y); out.push({x: 0, y: y, w: W, h: hh, k: "c"}); y += hh; } return out; }
  if (nr === 0){ var x = 0; while (x < W){ var ww = Math.min(1820, W - x); out.push({x: x, y: 0, w: ww, h: H, k: "c"}); x += ww; } return out; }
  tatLayout(nc, nr).forEach(function(m){
    out.push({x: m.c * 910, y: m.r * 910, w: (m.t === "h" ? 1820 : 910), h: (m.t === "v" ? 1820 : 910), k: m.t === "s" ? "h" : "f"});
  });
  var cutX = rw >= 30, cutY = rh >= 30;
  if (!cutX && rw > 0) out.forEach(function(m){ if (m.x + m.w === nc * 910) m.w += rw; });
  if (!cutY && rh > 0) out.forEach(function(m){ if (m.y + m.h === nr * 910) m.h += rh; });
  if (cutX){ var y2 = 0, tot = nr * 910 + (cutY ? 0 : rh); while (y2 < tot){ var hh2 = Math.min(1820, tot - y2); out.push({x: nc * 910, y: y2, w: rw, h: hh2, k: "c"}); y2 += hh2; } }
  if (cutY){ var x2 = 0, tot2 = nc * 910 + (cutX ? 0 : rw); while (x2 < tot2){ var ww2 = Math.min(1820, tot2 - x2); out.push({x: x2, y: nr * 910, w: ww2, h: rh, k: "c"}); x2 += ww2; } }
  if (cutX && cutY) out.push({x: nc * 910, y: nr * 910, w: rw, h: rh, k: "c"});
  return out;
}
function tatSvg(r, P){
  /* 段階1統合：分岐置き換え（blk66→blk50）と文字列後加工（blk78→blk80）を本体位置へ畳み込み済み。
     分岐は HB.__tatBranch66（座上げ／無垢）→ HB.__tatBranch50（r.fk）の順に判定し、どちらも
     null なら本体を走らせる。後加工は HB.__tatPost78 → HB.__tatPost80 の順（順序自体が意味を持つ）。
     登録が無い段は飛ばすため、読み込み途中の段階（初期描画では本体だけ）も元の連鎖と一致する。 */
  let out = null;
  if (HB.__tatBranch66) out = HB.__tatBranch66(r, P);
  if (out === null && HB.__tatBranch50) out = HB.__tatBranch50(r, P);
  if (out === null) out = (function(){
  const a = P([r.x0, r.y0]), b = P([r.x1, r.y1]);
  const st = r.st || "new";
  let h = `<g pointer-events="none"${st === "keep" ? ' opacity=".55"' : ""}><rect x="${a[0]}" y="${a[1]}" width="${b[0] - a[0]}" height="${b[1] - a[1]}" fill="#E4E9C4"/>`;
  tatTile(r.x1 - r.x0, r.y1 - r.y0).forEach(m => {
    const p0 = P([r.x0 + m.x, r.y0 + m.y]), p1 = P([r.x0 + m.x + m.w, r.y0 + m.y + m.h]);
    h += `<rect x="${p0[0] + 1}" y="${p0[1] + 1}" width="${Math.max(0, p1[0] - p0[0] - 2)}" height="${Math.max(0, p1[1] - p0[1] - 2)}" fill="${m.k === "f" ? "#DCE3B5" : "#D6DDAE"}" stroke="#7E8752" stroke-width="1"/>`;
  });
  const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
  h += (Math.abs(b[0] - a[0]) >= 34 && Math.abs(b[1] - a[1]) >= 22 ? `<text x="${cx}" y="${cy + 6}" text-anchor="middle" class="halo" style="font-size:16px;font-weight:900;fill:#5A6230">${fmt(tatCount(r), 1)}帖</text><text x="${cx}" y="${cy + 22}" text-anchor="middle" class="halo" style="font-size:11px;font-weight:800;fill:${TST[st][1]}">${TST[st][0]}</text>` : "") + "</g>";
  return h;
  })();
  if (HB.__tatPost78) out = HB.__tatPost78(r, P, out);
  if (HB.__tatPost80) out = HB.__tatPost80(r, P, out);
  return out;
}
// CAD-158: 囲んだ形そのままの四角。壁・間仕切り・部屋には広げない。
// 227.5 のグリッドにだけそろえ、家の輪郭の中に収める（床の囲みの共通形）。
function floorRectFromStroke(pm){
  const xs = pm.map(q => q[0]), ys = pm.map(q => q[1]);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (x1 - x0 < 400 || y1 - y0 < 400) return null;
  const b = bbox();
  const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  x0 = cl(gSnap(x0, b.x0), b.x0, b.x1); x1 = cl(gSnap(x1, b.x0), b.x0, b.x1);
  y0 = cl(gSnap(y0, b.y0), b.y0, b.y1); y1 = cl(gSnap(y1, b.y0), b.y0, b.y1);
  if (x1 - x0 < 400 || y1 - y0 < 400) return null;
  return {x0, y0, x1, y1};
}
// 囲んだ線 → 囲んだ形そのままの四角（CAD-158: 壁への吸着はやめた）
function tatFromStroke(pm){ return floorRectFromStroke(pm); }
(() => {
  const slot = $("slotM"); if (!slot) return;
  const svgPt = e => planPt(e);
  slot.addEventListener("pointerdown", e => {
    if (!tatMode || !HB.__pageM || (e.target.closest && e.target.closest("button"))) return;
    e.preventDefault(); e.stopPropagation();
    try { slot.setPointerCapture(e.pointerId); } catch(er){}
    const p = svgPt(e); tatInk = {id: e.pointerId, sv: [p], mm: [toMM(p)]};
    const pl = document.createElementNS("http://www.w3.org/2000/svg", "polyline"); pl.id = "tatInk"; pl.setAttribute("fill", "rgba(126,135,82,.12)"); pl.setAttribute("stroke", "#7E8752"); pl.setAttribute("stroke-width", "3"); pl.setAttribute("stroke-linejoin", "round"); pl.setAttribute("stroke-dasharray", "6 4"); $("plan").appendChild(pl); tatInk.el = pl;
  }, true);
  slot.addEventListener("pointermove", e => {
    if (!tatInk || e.pointerId !== tatInk.id) return; e.preventDefault(); e.stopPropagation();
    const p = svgPt(e), l = tatInk.sv[tatInk.sv.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 2) return;
    tatInk.sv.push(p); tatInk.mm.push(toMM(p)); tatInk.el.setAttribute("points", tatInk.sv.map(q => q.join(",")).join(" "));
  }, true);
  const end = e => {
    if (!tatInk || e.pointerId !== tatInk.id) return; e.stopPropagation();
    const mm = tatInk.mm; tatInk.el.remove(); tatInk = null;
    if (mm.length < 6){ // 短いタップ：畳の上なら消すか聞く
      const q = mm[0], i = (S.tatami || []).findIndex(r => q[0] > r.x0 && q[0] < r.x1 && q[1] > r.y0 && q[1] < r.y1);
      if (i >= 0){ tatMode = false; document.body.classList.remove("tatmode"); drawPlan(); tatSheet(i); }
      return;
    }
    const r = tatFromStroke(mm); if (!r){ toast("もう少し大きくなぞってください"); return; }
    // CAD-141: 重なる既存レコードは丸ごと消さず、重なり分だけ引く（他の床経路と
    // 同じ式に統一。検査1110 指摘6・潜在経路）
    pushUndo(); S.tatami = (S.tatami || []).flatMap(o => rectSub(o, r)); S.tatami.push(r);
    save(); tatMode = false; document.body.classList.remove("tatmode"); drawPlan(); toast(`畳 ${fmt(tatCount(r), 1)}帖（新調）にしました`);
  };
  slot.addEventListener("pointerup", end, true); slot.addEventListener("pointercancel", end, true);
})();
/* ---------- 床下・天井点検口 ---------- */
const STN = {s: "直階段", L: "かね折れ", M: "回り（3等分）", N: "回り（2等分）"};
const TKN = {floor: "床下点検口", ceil: "天井点検口", dansa: "段差解消・敷居撤去", pillar: "独立柱", acout: "エアコン用コンセント（天井付け）", kitchen: "キッチン", senmen: "洗面化粧台", makura: "枕棚", chudan: "中段棚", wc: "便器", bath: "浴槽", tearai: "手洗い", geta: "下駄箱", senpan: "洗濯機パン", yukashu: "床下収納庫", yukaten: "床下点検口（開口410×560）", stair: "階段"};
const tkExt = o => o.k === "dansa" ? (o.dir === "v" ? [60, o.w / 2] : [o.w / 2, 60]) : (o.k === "kitchen" || o.k === "senmen" || o.k === "counter" || o.k === "makura" || o.k === "chudan" || o.k === "wc" || o.k === "bath" || o.k === "tearai" || o.k === "geta" || o.k === "senpan" || o.k === "stair" || o.k === "yukaten" || o.k === "acout") ? ((o.dir === "e" || o.dir === "w") ? [o.d / 2, o.w / 2] : [o.w / 2, o.d / 2]) : [o.w / 2, o.w / 2];
const isShelf = o => o.k === "makura" || o.k === "chudan", isKS = o => o.k === "kitchen" || o.k === "senmen" || isShelf(o) || o.k === "wc" || o.k === "bath" || o.k === "tearai" || o.k === "geta" || o.k === "senpan" || o.k === "stair";
function moveTenken(o, dx, dy){ const b = bbox(), [hx, hy] = tkExt(o), sn = (v, h) => Math.round((v - h) / 2.5) * 2.5 + h; const ox = o.x, oy = o.y; o.x = Math.max(b.x0 + hx, Math.min(b.x1 - hx, sn(o.x + dx, hx))); o.y = Math.max(b.y0 + hy, Math.min(b.y1 - hy, sn(o.y + dy, hy)));
  // CAD-148: 外形ポリゴンの外（L字の凹みを含む）へは動かさない
  try { if (HB.__g148 && !HB.__g148.rect(o)){ o.x = ox; o.y = oy; } } catch(e){} }
/* CAD-831：壁・天井のカタログ（S.wcat827）の見積。部屋ごとの壁の面積（窓・ドアを引いた）と天井の面積を、
   選んだ商品の「定価×掛率（材料・5%増し）」と「張り手間」の2行にする。その分は元のクロス（塗装・左官）の数量から引く（二重に数えない）。 */
const WCLAB831 = { "クロス": "wcClothL", "羽目板": "wcHameL", "腰壁パネル": "wcKoshiL", "内装タイル": "wcTileL", "エコカラット": "wcEcoL", "天井材": "wcCeilL" };
const CATK839 = new Set(["eco", "tile", "board", "waist", "shikkui"]);   /* CAD-841：塗り壁の一部分も */
function fxRoom839(g, f){   /* CAD-839：壁の物が付いている面の部屋（cid）。間仕切りは付けた側、外壁は家の中の側 */
  try { const w = fxWall(g, f.w), u = (+f.u || 0) + (+f.len || 0) / 2, x = w.a[0] + w.ux * u, y = w.a[1] + w.uy * u, nx = -w.uy, ny = w.ux;
    const at = sd => { const q = roomAt(x + nx * sd * 160, y + ny * sd * 160); return q && q.cid != null ? q.cid : null; };
    if (f.w >= 100) return at(f.sd === -1 ? -1 : 1);
    const a = at(1); return a != null ? a : at(-1); } catch(e){ return null; }
}
function wcCuts831(ch){
  const out = { cutW: {}, cutC: {}, tw: 0, tc: 0, items: [] }, L = Array.isArray(S.wcat827) ? S.wcat827 : [];
  let ms = []; try { ms = roomStats(ch); } catch(e){ return out; }
  /* CAD-832：カタログから選んだアクセントの面（その部屋に面した長さ×高さ） */
  const accA = {}; try { const g = fxProj(), R = roomsCalc(); (S.fx || []).filter(f => f.k === "accent" && f.pat === "cat" && f.cat).forEach(f => { const w = fxWall(g, f.w), a = accLen829(w, f) * w.H / 1e6; if (!(a > 0)) return; const r = f.rm != null && R.byCid ? R.byCid[f.rm] : null;
    if (f.cat.k1106){ out.items.push({ part: "アクセント", cid: f.rm != null ? f.rm : null, r: r, a: a, it: f.cat, k1106: 1, own: !!(r && wcKeep1106(r)) }); if (f.rm != null) accA[f.rm] = (accA[f.rm] || 0) + a; return; }   /* CAD-1106：標準の色の面は今のクロスの行のまま（壁がそのままの部屋は、この面だけ張り替え） */
    out.items.push({ part: "アクセント", cid: f.rm != null ? f.rm : null, r: r, a: a, it: f.cat }); out.tw += a; if (f.rm != null){ out.cutW[f.rm] = (out.cutW[f.rm] || 0) + a; accA[f.rm] = (accA[f.rm] || 0) + a; } }); } catch(e){}
  /* CAD-839：一部分に貼ったカタログの物（エコカラット・タイル・羽目板・腰壁）。部屋は貼った面の側 */
  try { const g = fxProj(), R2 = roomsCalc(); (S.fx || []).filter(f => f.k !== "accent" && f.cat && CATK839.has(f.k) && f.len > 0 && f.hgt > 0).forEach(f => { const a = f.len * f.hgt / 1e6, cid = fxRoom839(g, f), r = cid != null && R2.byCid ? R2.byCid[cid] : null; out.items.push({ part: "壁の一部", cid: cid, r: r, a: a, it: f.cat }); }); } catch(e){}
  if (!L.length) return out;
  const seen = new Set();
  L.forEach(o => {
    let r = null; try { r = roomAt(o.x, o.y); } catch(e){} if (!r || seen.has(r.cid)) return; seen.add(r.cid);
    const m = ms.find(q => q.cid === r.cid); if (!m) return;
    if (o.w && o.w.k1106){ const a = Math.max(0, (m.wall || 0) - (accA[r.cid] || 0)); if (a > 0 && !wcKeep1106(m.r || r)) out.items.push({ part: "壁", cid: r.cid, r: m.r, a: a, it: o.w, k1106: 1 }); }   /* CAD-1106：今のクロスの行から引かない（差額だけ） */
    else if (o.w){ const a = Math.max(0, (m.wall || 0) - (accA[r.cid] || 0)); if (a > 0){ out.cutW[r.cid] = (out.cutW[r.cid] || 0) + a; out.tw += a; out.items.push({ part: "壁", cid: r.cid, r: m.r, a: a, it: o.w }); } }   /* アクセントの面は、壁の商品から除く */
    if (o.c && o.c.k1106){ const a = Math.max(0, m.ca || m.area || 0); if (a > 0 && !wcKeep1106(m.r || r, "c")) out.items.push({ part: "天井", cid: r.cid, r: m.r, a: a, it: o.c, k1106: 1 }); }
    else if (o.c){ const a = Math.max(0, m.ca || m.area || 0); if (a > 0){ out.cutC[r.cid] = a; out.tc += a; out.items.push({ part: "天井", cid: r.cid, r: m.r, a: a, it: o.c }); } }
  });
  return out;
}
/* CAD-1212：家ぜんぶの壁・天井の商品（新築・増築の見積）。2階を1階にまとめて数えている間（__pure765）は、間仕切りが2階分重なっていて部屋が細かく切れるので、
   階ごとの本当の部屋で数えて足す（前は LDK 30.4㎡ の天井が、2階の壁で切れた 7.4㎡ になり、部屋の名前も違っていた。2階の間仕切りのアクセントは抜けていた） */
function wcCutsIe1212(ch){
  const Q = window.__pure765; if (!Q || !Q.a || !Q.b) return wcCuts831(ch);
  const out = { cutW: {}, cutC: {}, tw: 0, tc: 0, items: [] };
  [1, 2].forEach(f => { const c = withFloor416(f, () => { const o = wcCuts831(S.ch); o.items.forEach(x => { x.lb = (f === 2 ? "2階 " : "") + (x.r ? roomLbl(x.r) : "部屋の外"); }); return o; }); out.tw += c.tw; out.tc += c.tc; out.items = out.items.concat(c.items); });
  return out;
}
/* CAD-1106：部屋の壁（天井）が「そのまま（工事なし）」か（リフォームだけ） */
function wcKeep1106(r, k){ if (S.mode !== "rf") return false; const e = (typeof roomFinOf === "function" ? roomFinOf(r) : null) || {}; return (e[k || "w"] || (k === "c" ? S.rfCeil : S.rfWall) || "none") === "none"; }
/* CAD-1106：1画面で選んだ品の行。標準の色＝今のクロスの行のまま（何も足さない）。色・柄物＝差額、機能＝差額。壁がそのままの部屋の「一面だけ」＝その面の張り替え */
function wcRows1106(cuts, rows, workP, cid){
  const G = new Map();
  cuts.items.filter(x => x.k1106 && (cid == null || x.cid === cid)).forEach(x => {
    const it = x.it, pn = x.part === "天井" ? "天井クロス" : "壁クロス", add = (k, nm) => { const key = k + "|" + nm; if (!G.has(key)) G.set(key, { k: k, nm: nm, a: 0, rooms: [] }); const g = G.get(key); g.a += x.a; const rl = x.lb || (x.r ? roomLbl(x.r) : "部屋の外"); if (g.rooms.indexOf(rl) < 0) g.rooms.push(rl); };
    if (x.own) add("cloth", "壁クロス 張替え（一面だけ）");
    if (it.k1106 === "k1000") add("cl1000d1106", pn + " " + (x.part === "アクセント" ? "一面を" : "") + (it.colName || "色・柄物") + "にする（差額）");
    else if (Array.isArray(it.func) && it.func.length){ const FL = { "汚れ": "汚れが拭ける", "キズ": "キズに強い", "におい": "においを減らす", "カビ": "カビに強い" }; add("clFnd1106", pn + " " + it.func.map(f => FL[f] || f).join("・") + "タイプにする（差額）"); }
  });
  G.forEach(g => { const w = workP(g.k), wh = cid == null ? g.rooms.join("・") + "　" : "";
    rows.push({ name: g.nm, spec: `${wh}${fmt(g.a, 1)}㎡ × ${fmt(w.p)}円`, qty: "", cost: g.a * w.p, avg: w.avg, miss: !w.p, fix: { kind: "work", key: g.k }, q: g.a }); });
}
function wcRows831(cuts, rows, workP, cid){
  if (!cuts || !cuts.items.length) return;
  wcRows1106(cuts, rows, workP, cid);
  const G = new Map();
  cuts.items.filter(x => !x.k1106 && (cid == null || x.cid === cid)).forEach(x => { const k = [x.part, x.it.maker, x.it.name, x.it.colName || "", x.it.hb || ""].join("|"); if (!G.has(k)) G.set(k, { part: x.part, it: x.it, a: 0, rooms: [], r: x.r }); const g = G.get(k), lb = x.lb || (x.r ? roomLbl(x.r) : "部屋の外"); g.a += x.a; if (g.rooms.indexOf(lb) < 0) g.rooms.push(lb); });
  G.forEach(g => {
    if (g.it.g === "塗り壁" && g.it.wk){   /* CAD-841：塗り壁（珪藻土・聚楽・漆喰）は材工の単価で。下地調整も今までの決まり（付けない設定でなければ付ける） */
      const it2 = g.it, w2 = workP(it2.wk), nm2 = (g.part === "アクセント" ? "壁（この面）" : g.part) + " " + it2.name + (it2.colName ? "（" + it2.colName + "）" : ""), wh2 = cid == null ? g.rooms.join("・") + "　" : "";
      rows.push({ name: nm2 + "（材工）", spec: `${wh2}${fmt(g.a, 1)}㎡ × ${fmt(w2.p)}円`, qty: "", cost: g.a * w2.p, avg: w2.avg, miss: !w2.p, fix: { kind: "work", key: it2.wk }, q: g.a });
      if (S.rfSakanBase !== false){ const ws = workP("wallShitaji"); rows.push({ name: nm2 + "（下地調整）", spec: `${fmt(g.a, 1)}㎡ × ${fmt(ws.p)}円`, qty: "", cost: g.a * ws.p, avg: ws.avg, miss: !ws.p, fix: { kind: "work", key: "wallShitaji" }, q: g.a }); }
      return;
    }
    /* CAD-1212：前に選んで保存してある、㎡の値段が無い品（帯・1式の物）は0円になっていた → カタログから値段を探し、無ければ仮の値段（理由を書く）。行を押すと選び直せる */
    const hz = g.it.price > 0 ? { p: g.it.price } : (window.WCAT828 && WCAT828.hosei ? WCAT828.hosei(g.it) : { p: 0 });
    const it = g.it, a = g.a, rate = tkRatePct379(it.maker), u = hz.p > 0 ? Math.round(hz.p * rate / 100) : 0, nm = g.part + " " + it.maker + " " + it.name + (it.colName ? "（" + it.colName + "）" : ""), where = cid == null ? g.rooms.join("・") + "　" : "";
    const hbT = it.hb && String(it.hb).length <= 40 && !hz.kari ? `品番 ${it.hb}　` : "";   /* CAD-1212：クロスは名前が「一般壁紙」だけなので、頼む時に要る品番を出す（職人さんに送る拾い出しにも出る） */
    rows.push({ name: nm + "（材料）", spec: u ? `${hbT}${where}${fmt(a, 1)}㎡ ＋5%（切り物の余り）＝ ${fmt(a * 1.05, 1)}㎡ × ${fmt(u)}円（定価${fmt(hz.p)}円/㎡ × 掛率${fmt(rate, 1)}%・${it.maker}）${hz.kari ? "　※" + hz.msg : ""}` : `${where}${fmt(a, 1)}㎡　${hz.wait ? "カタログを読んでいます…" : "カタログに㎡あたりの値段が無い品です。選び直してください"}`, qty: "", cost: a * u * 1.05, avg: !!hz.kari, miss: !u, fix: hz.kari || !u ? { kind: "wcat1212", part: g.part, it: it, r: g.r, maker: it.maker } : { kind: "teika379", maker: it.maker }, q: a, wcg: it.g });
    const lk = WCLAB831[it.g] || "wcClothL", lw = workP(lk);
    rows.push({ name: nm + "（張り手間）", spec: `${fmt(a, 1)}㎡ × ${fmt(lw.p)}円`, qty: "", cost: a * lw.p, avg: lw.avg, miss: !lw.p, fix: { kind: "work", key: lk }, q: a, wcg: it.g });
  });
}
/* CAD-1212：見積の行（値段の無い壁・天井の商品）から、その場で選び直す。同じ品を使っている所をまとめて替える */
function wcErabi1212(f){
  if (!f || !f.it || !window.WCAT828 || !WCAT828.pick) return;
  const nmOf = c => [c.maker, c.name, c.hb || "", c.colName || ""].join("|"), key = nmOf(f.it), wc = f.part === "壁" ? "w" : f.part === "天井" ? "c" : "";
  WCAT828.pick(f.r || { label: "" }, wc || (f.part === "アクセント" ? "a" : "p"), null, null, it => {
    if (!it && !wc) return;
    pushUndo(); let n = 0;
    /* CAD-1213：開いていない階の物も替える（前は今の階だけで、見積に出ている別の階の商品を選び直しても何も変わらなかった） */
    [S].concat((S.fl || []).map((g, i) => i !== (S.fi || 0) && g ? g.snap : null).filter(Boolean)).forEach(q => {
      if (wc){ if (Array.isArray(q.wcat827)) q.wcat827 = q.wcat827.filter(o => { if (o[wc] && nmOf(o[wc]) === key){ n++; if (it) o[wc] = it; else delete o[wc]; } return o.w || o.c; }); }
      else (q.fx || []).forEach(x => { if (x.cat && nmOf(x.cat) === key){ x.cat = it; n++; } });
    });
    save(); try { drawPlan(); } catch(e){} try { RITTAI.sync(); } catch(e){}
    toast(it ? `${n}か所を「${it.maker} ${it.name || it.hb || ""}${it.colName ? "・" + it.colName : ""}」にしました` : "商品を外しました（標準の仕上げに戻ります）");
    drawEst();
  });
}
/* CAD-830：壁に沿って付ける物（枕棚・中段・カウンター・キッチン・洗面・下駄箱など）の、壁と壁の間の長さ（内法）。
   翔伍「2275なのに壁からはみ出てる」：図面の寸法は壁の芯から芯。仕上がった壁の内側は、両側の壁の厚みの半分ずつ短い。
   物の真ん中の線にかかる壁の面（外周は芯から75・間仕切りは60。開口・垂れ壁・腰壁の仕切りは数えない）の間を返す。 */
const TKALONG830 = new Set(["makura", "chudan", "counter", "kitchen", "senmen", "geta", "senpan", "tearai", "acout"]);
function tkSpan830(o){
  if (!o || !TKALONG830.has(o.k) || !(o.w > 0)) return null;
  const ay = o.dir === "e" || o.dir === "w", [hx, hy] = tkExt(o), c = ay ? o.y : o.x, m = ay ? o.x : o.y, hm = (ay ? hx : hy) - 5, W = [];
  /* CAD-954：壁の面は決め打ち（外周75・間仕切り60）をやめ、壁ごとの［壁の中］（芯から 柱/2＋ボード）にする */
  try { walls954().forEach(w => W.push([w.x1, w.y1, w.x2, w.y2, w.p / 2 + w.b])); } catch(e){ return null; }
  let lo = -Infinity, hi = Infinity;
  W.forEach(w => {
    const across = ay ? Math.abs(w[1] - w[3]) < 1 : Math.abs(w[0] - w[2]) < 1; if (!across) return;
    const p0 = ay ? Math.min(w[0], w[2]) : Math.min(w[1], w[3]), p1 = ay ? Math.max(w[0], w[2]) : Math.max(w[1], w[3]); if (m + hm <= p0 || m - hm >= p1) return;   /* 物の奥行の帯にかかる壁だけ */
    const at = ay ? w[1] : w[0], t = w[4];
    if (at + t <= c + .5 && at + t > lo) lo = at + t; else if (at - t >= c - .5 && at - t < hi) hi = at - t;
    else if (at - t < c && at + t > c){ /* 真ん中の線が壁の中：近い側の面 */ if (c - (at - t) < (at + t) - c){ if (at - t < hi) hi = at - t; } else if (at + t > lo) lo = at + t; }
  });
  if (!isFinite(lo) || !isFinite(hi) || hi - lo < 100) return null;
  return { ay: ay, lo: lo, hi: hi, span: Math.round(hi - lo) };
}
/* CAD-833：物の背の壁（長い向きと平行な壁）にある、ふさいではいけない開口の区間（長い向きの座標） */
function tkOpenIv830(o){
  const out = []; let r = null; try { r = window.MADO && MADO.read(); } catch(e){} if (!r || !r.ok) return out;
  const ay = o.dir === "e" || o.dir === "w", [hx, hy] = tkExt(o), high = o.k === "makura", W = {}; (r.walls || []).forEach(w => { W[w.id] = w; });
  (r.things || []).forEach(t => {
    if (t.list !== "sashes" || !t.drawn || t.state === "remove") return; const w = W[t.wall]; if (!w || !(t.w > 0)) return;
    if (!((t.sill || 0) < 600) && !high) return;
    const par = ay ? Math.abs(w.ux) < .01 : Math.abs(w.uy) < .01; if (!par) return;
    const at = ay ? w.a[0] : w.a[1], lo = ay ? o.x - hx : o.y - hy, hi = ay ? o.x + hx : o.y + hy, d = (lo <= at && at <= hi) ? 0 : Math.min(Math.abs(lo - at), Math.abs(hi - at)); if (d > (w.th || 120) / 2 + 40) return;
    const p0 = ay ? w.a[1] + w.uy * t.u : w.a[0] + w.ux * t.u, p1 = ay ? w.a[1] + w.uy * (t.u + t.w) : w.a[0] + w.ux * (t.u + t.w);
    out.push([Math.min(p0, p1), Math.max(p0, p1)]);
  });
  return out;
}
/* 長すぎれば内法に縮め、はみ出していれば内側へ寄せる。avoid＝ドア・開口もよける（置いた時）。返り {cut: 縮めた前の幅 or 0, moved: bool, span, door: よけた開口があれば true} */
function tkFit830(o, avoid){
  const sp = tkSpan830(o); if (!sp) return null;
  let cut = 0, moved = false, door = false;
  if (avoid){   /* 壁と壁の間から開口を除いた、空いている区間のうち、物の真ん中に一番近い所へ */
    const iv = tkOpenIv830(o).sort((a, b) => a[0] - b[0]), c0 = sp.ay ? o.y : o.x; let segs = [[sp.lo, sp.hi]];
    iv.forEach(q => { const nx = []; segs.forEach(g => { if (q[1] <= g[0] || q[0] >= g[1]){ nx.push(g); return; } if (q[0] > g[0]) nx.push([g[0], q[0]]); if (q[1] < g[1]) nx.push([q[1], g[1]]); }); segs = nx; });
    segs = segs.filter(g => g[1] - g[0] >= 300);
    if (iv.length && segs.length){ let best = null, bd = Infinity; segs.forEach(g => { const d = c0 < g[0] ? g[0] - c0 : c0 > g[1] ? c0 - g[1] : 0; if (d < bd || (d === bd && best && g[1] - g[0] > best[1] - best[0])){ bd = d; best = g; } });
      if (best && (best[0] > sp.lo + .5 || best[1] < sp.hi - .5)){ const k0 = sp.ay ? "y" : "x", h0 = o.w / 2; if (o.w > best[1] - best[0] || o[k0] - h0 < best[0] - .5 || o[k0] + h0 > best[1] + .5){ door = true; sp.lo = best[0]; sp.hi = best[1]; sp.span = Math.round(best[1] - best[0]); } } }
  }
  if (o.w > sp.span){ cut = o.w; o.w = Math.floor(sp.span / 5) * 5; }
  const k = sp.ay ? "y" : "x", h = o.w / 2;
  if (o[k] - h < sp.lo - .5){ o[k] = sp.lo + h; moved = true; } else if (o[k] + h > sp.hi + .5){ o[k] = sp.hi - h; moved = true; }
  return { cut: cut, moved: moved || !!cut, span: sp.span, door: door };
}
/* CAD-1044（翔伍 12/09「枕棚、中段棚は置いたら壁いっぱいに自動で。途中で棚を止める時は専用のエンド板か、造作で壁を上から下まで立てるか、上から枕棚の下端ぐらいまで垂らすかも、絵と見積もりが必要」）：
   棚の両端のうち、壁に届いていない端（20mmより離れている端）の納め。o.se＝"plate"（専用エンド板・初め）／"sode"（袖壁 床から天井）／"tare"（垂れ壁 天井から棚の下まで）。
   返り [小さい側, 大きい側]（壁に届いている端は ""） */
