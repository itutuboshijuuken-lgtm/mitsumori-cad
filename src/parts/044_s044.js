
/* ---------- カウンター（間取り）：キッチンの幅・奥行にそろえる。ストレート／L字 ---------- */
TKN.counter = "カウンター";
function ctDef(){ const k = (S.tenken || []).filter(o => o.k === "kitchen").pop(); return {w: k ? k.w : 2550, d: k ? (k.d || 650) : 650}; }
// 壁に沿う向き(u)と、壁から離れる向き(v)。どの向きでも、同じ手のむきにそろえる
const CT_V = {n: [[1, 0], [0, 1]], s: [[-1, 0], [0, -1]], w: [[0, -1], [1, 0]], e: [[0, 1], [-1, 0]]};
function ctPoly(o){
  const [u, v] = CT_V[o.dir] || CT_V.n, w = o.w, d = o.d, e = o.e === 0 ? -1 : 1;
  let L = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  if (o.sh === "L"){ const l2 = Math.max(d + 100, o.l2 || 1200); L = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, -d / 2 + l2], [w / 2 - d, -d / 2 + l2], [w / 2 - d, d / 2], [-w / 2, d / 2]].map(([a, b]) => [a, b]); if (e < 0) L = L.map(([a, b]) => [-a, b]); }
  return L.map(([a, b]) => [o.x + a * u[0] + b * v[0], o.y + a * u[1] + b * v[1]]);
}
function ctArea(o){ return (o.w * o.d + (o.sh === "L" ? Math.max(0, Math.max(o.d + 100, o.l2 || 1200) - o.d) * o.d : 0)) / 1e6; }
function ctLen(o){ return o.w + (o.sh === "L" ? Math.max(0, Math.max(o.d + 100, o.l2 || 1200) - o.d) : 0); }
// カウンターの文字：他の文字（範囲の名前・寸法、ほかの物）と重ならない場所を選ぶ（中央→上→下→左→右）
function ctLabelPos(o, i, P, poly, c){
  const xs = poly.map(q => q[0]), ys = poly.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const LW = 70, LH = 22, boxes = [];
  (S.zones || []).forEach(z => { const t = ZT[z.k]; if (!t || z.k === "hall") return; const a = P([z.x0, z.y0]), b = P([z.x1, z.y1]); boxes.push([(a[0] + b[0]) / 2 - 42, (a[1] + b[1]) / 2 - 12, (a[0] + b[0]) / 2 + 42, (a[1] + b[1]) / 2 + 24]); });
  (S.tenken || []).forEach((q, j) => { if (j === i || q.k === "counter") return; try { const [hx, hy] = tkExt(q), a = P([q.x - hx, q.y - hy]), b = P([q.x + hx, q.y + hy]); boxes.push([Math.min(a[0], b[0]) - 2, Math.min(a[1], b[1]) - 2, Math.max(a[0], b[0]) + 2, Math.max(a[1], b[1]) + 14]); } catch(e){} });
  const cand = [[c[0], c[1] - 1], [c[0], y0 - 14], [c[0], y1 + 10], [x0 - LW / 2 - 2, c[1] - 1], [x1 + LW / 2 + 2, c[1] - 1]];
  const hit = p => boxes.some(b => p[0] - LW / 2 < b[2] && p[0] + LW / 2 > b[0] && p[1] - 10 < b[3] && p[1] + LH - 10 > b[1]);
  for (const p of cand){ if (!hit(p)) return p; }
  return cand[0];
}
function counterSvg(o, i, P){
  const pts2 = ctPoly(o).map(q => P(q)), pp = pts2.map(q => q.join(",")).join(" "), isSel = sel && sel.t === "k" && sel.i === i;
  const [hx, hy] = tkExt(o), c = P([o.x, o.y]);
  let g = `<g data-tk2="${i}"><polygon points="${pp}" fill="#EBD9B8" stroke="${isSel ? "#FF00C8" : "#8A6A3A"}" stroke-width="1.6"/>`;
  const lp = ctLabelPos(o, i, P, pts2, c);
  g += `<text x="${lp[0]}" y="${lp[1]}" text-anchor="middle" class="halo" style="font-size:9px;font-weight:800;fill:#6B4F1D">カウンター${o.sh === "L" ? "(L)" : ""}</text><text x="${lp[0]}" y="${lp[1] + 10}" text-anchor="middle" class="halo" style="font-size:8px;font-weight:700;fill:#6B4F1D">${fmt(o.w)}×${fmt(o.d)}</text></g>`;
  if (isSel && Date.now() - flashAt < 2500){ g += pulseAt(c); flashClear(); }
  return g;
}
(function(){
  /* 旧 addEquip ラッパー（別名 ae・後段のみ。ただし件数 n0 は本体の前に捕っていた）は段階2で blk02 の統合 addEquip へ畳み込み済み（後段の原文は統合側へ移設）。
     このブロックが読み込まれた事を統合側が判別できるよう、印だけを残す（HB 内部専用の印。registry の95種には含めない）。 */
  HB.__aeSeg26 = true;
  /* 旧 drawSelBarK ラッパー（別名 dk・内側：counter の振り分け＋kitchen の後段）は段階2で blk02 の統合 drawSelBarK へ畳み込み済み（振り分け・後段とも原文は統合側へ移設。drawSelBarC はこのブロックのトップレベル関数のため残置・無変更）。
     このブロックが読み込まれた事を統合側が判別できるよう、印だけを残す（HB 内部専用の印。registry の95種には含めない）。 */
  HB.__dskSeg26 = true;
  /* 旧 fxRows ラッパー（別名 fr・カウンターの後段）は段階1で blk02 の統合 fxRows へ畳み込み済み（後段3として取り込み）。
     後段は全局関数（ctLen／ctArea／ctFreeEnds）だけを使うため実体は統合側へ移し、ここには段の在否の印だけを残す（registry の94種には含めない HB 内部専用の印）。 */
  HB.__fxSeg26 = true;
})();
function ctFreeEnds(o){
  const [u, v] = CT_V[o.dir] || CT_V.n, e = o.e === 0 ? -1 : 1, pol = pts(), N = pol.length;
  const segs = pol.map((a, i) => [a, pol[(i + 1) % N]]).concat((S.parts2D || []).filter(q => pState(q) !== "remove").map(q => [[q.x1, q.y1], [q.x2, q.y2]]));
  const touch = (p, dir) => segs.some(([a, b]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L; return Math.abs(dx * dir[0] + dy * dir[1]) < 0.3 && segDist(p, a, b).d < 40; });
  const at = (a, b) => [o.x + a * u[0] + b * v[0], o.y + a * u[1] + b * v[1]];
  let free = 0;
  if (o.sh === "L"){
    const l2 = Math.max(o.d + 100, o.l2 || 1200);
    if (!touch(at(-e * (o.w / 2 + 60), 0), u)) free++;
    if (!touch(at(e * (o.w / 2 - o.d / 2), -o.d / 2 + l2 + 60), v)) free++;
  } else {
    if (!touch(at(-(o.w / 2 + 60), 0), u)) free++;
    if (!touch(at(o.w / 2 + 60, 0), u)) free++;
  }
  return free;
}
const KIT_W = [1200, 1350, 1500, 1650, 1800, 1950, 2100, 2250, 2400, 2550, 2700, 2850, 3000], KIT_D = [600, 650, 750];
function kitchenSheet(i){
  const o = S.tenken[i]; if (!o) return;
  const grid = "display:grid;grid-template-columns:repeat(3,1fr);gap:6px";
  const chip = (g, v, cur, lab) => `<button type="button" class="btn sub" data-kt="${g}" data-v="${v}" style="min-height:42px;font-size:14px;padding:0 4px;${cur === v ? "background:var(--ai);color:#fff" : ""}">${lab || fmt(v)}</button>`;
  const render = () => {
    $("mbox").innerHTML = `<h3>キッチンの寸法（規格）</h3><p class="hint" style="margin:0 0 4px">間口は150mm刻みです。標準は 2550×650 です。メーカーによって無い寸法もあります。</p>
    <h3 style="font-size:14px;margin:8px 0 4px">間口</h3><div style="${grid}">${KIT_W.map(v => chip("w", v, o.w, v === 2550 ? "2,550<br><small>標準</small>" : "")).join("")}${chip("w", "pad", 0, "数字で")}</div>
    <h3 style="font-size:14px;margin:8px 0 4px">奥行</h3><div style="${grid}">${KIT_D.map(v => chip("d", v, o.d || 650, v === 650 ? "650<br><small>標準</small>" : "")).join("")}${chip("d", "pad", 0, "数字で")}</div>
    <div class="row" style="margin-top:12px"><button class="btn pri" id="ktOk" type="button">閉じる</button></div>`;
    $("ktOk").onclick = () => { $("modal").hidden = true; };
    $("mbox").querySelectorAll("[data-kt]").forEach(b => b.onclick = () => {
      const g = b.dataset.kt, v = b.dataset.v;
      const apply = x => { pushUndo(); if (g === "w") o.w = x; else ctShift(o, x); try { moveTenken(o, 0, 0); } catch(er){} save(); drawPlan(); render(); };
      if (v === "pad"){ $("modal").hidden = true; openPad({title: g === "w" ? "キッチンの間口" : "キッチンの奥行", unit: "mm", value: g === "w" ? o.w : (o.d || 650), done: x => { if (x) apply(Math.max(300, Math.round(x))); }}); const tm = setInterval(() => { if ($("pad").hidden){ clearInterval(tm); $("modal").hidden = false; render(); } }, 150); }
      else apply(+v);
    });
  };
  $("modal").hidden = false; render();
}
function ctEndLabel(o, e){ const [u] = CT_V[o.dir] || CT_V.n, s = e === 0 ? -1 : 1, x = u[0] * s, y = u[1] * s; return x > 0 ? "右" : x < 0 ? "左" : y > 0 ? "下" : "上"; }
function ctShift(o, nd){ const [, v] = CT_V[o.dir] || CT_V.n, sh = (nd - o.d) / 2; o.x += v[0] * sh; o.y += v[1] * sh; o.d = nd; }
function ctSheet(i){
  const o = S.tenken[i]; if (!o) return;
  const kit = (S.tenken || []).filter(x => x.k === "kitchen").pop();
  const W = [...new Set([kit && kit.w, 1800, 2100, 2400, 2550, 2700, 3000].filter(Boolean))].sort((a, b) => a - b), D = [150, 300, 450, 600, 650], LG = [900, 1200, 1500, 1800];
  const grid = "display:grid;grid-template-columns:repeat(3,1fr);gap:6px";
  const chip = (g, v, cur, lab) => `<button type="button" class="btn sub" data-ct="${g}" data-v="${v}" style="min-height:42px;font-size:14px;padding:0 4px;${cur === v ? "background:var(--ai);color:#fff" : ""}">${lab || fmt(v)}</button>`;
  const render = () => {
    const use = o.use === "wall" ? "wall" : "kitchen", HH = use === "wall" ? [700, 720, 850, 1000] : [850, 900, 1000];
    $("mbox").innerHTML = `<h3>カウンターの寸法</h3>
    <h3 style="font-size:14px;margin:8px 0 4px">つかう所</h3><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px">${chip("u", "kitchen", use, "キッチン<br><small>腰壁つき</small>")}${chip("u", "wall", use, "書斎など<br><small>壁付け（受け・サポート）</small>")}</div>
    <h3 style="font-size:14px;margin:8px 0 4px">高さ</h3><div style="${grid}">${HH.map(v => chip("h", v, o.h || 850)).join("")}${chip("h", "pad", 0, "数字で")}</div>
    <h3 style="font-size:14px;margin:8px 0 4px">幅（壁に沿って）</h3><div style="${grid}">${W.map(v => chip("w", v, o.w, kit && v === kit.w ? fmt(v) + "<br><small>キッチン</small>" : "")).join("")}${chip("w", "pad", 0, "数字で")}</div>
    <h3 style="font-size:14px;margin:8px 0 4px">奥行</h3><div style="${grid}">${D.map(v => chip("d", v, o.d, kit && v === (kit.d || 650) ? fmt(v) + "<br><small>キッチン</small>" : "")).join("")}${chip("d", "pad", 0, "数字で")}</div>
    ${o.sh === "L" ? `<h3 style="font-size:14px;margin:8px 0 4px">L字の脚の長さ（壁から）</h3><div style="${grid}">${LG.map(v => chip("l", v, o.l2 || 1200)).join("")}${chip("l", "pad", 0, "数字で")}</div><h3 style="font-size:14px;margin:8px 0 4px">脚をつける端</h3><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px">${chip("e", 1, o.e === 0 ? 0 : 1, "図の " + ctEndLabel(o, 1))}${chip("e", 0, o.e === 0 ? 0 : 1, "図の " + ctEndLabel(o, 0))}</div>` : ""}
    <div class="row" style="margin-top:12px"><button class="btn pri" id="ctOk" type="button">閉じる</button></div>`;
    $("ctOk").onclick = () => { $("modal").hidden = true; };
    $("mbox").querySelectorAll("[data-ct]").forEach(b => b.onclick = () => {
      const g = b.dataset.ct, v = b.dataset.v;
      const apply = x => { pushUndo(); if (g === "u"){ o.use = x; o.h = x === "wall" ? (o.h === 850 ? 720 : o.h) : (o.h === 720 ? 850 : o.h); } else if (g === "h") o.h = x; else if (g === "w") o.w = x; else if (g === "d") ctShift(o, x); else if (g === "l") o.l2 = x; else if (g === "e") o.e = x; try { moveTenken(o, 0, 0); } catch(er){} save(); drawPlan(); render(); };
      if (v === "pad"){
        $("modal").hidden = true;
        openPad({title: {w: "カウンターの幅", d: "カウンターの奥行", l: "L字の脚の長さ", h: "カウンターの高さ"}[g], unit: "mm", value: g === "w" ? o.w : g === "d" ? o.d : g === "h" ? (o.h || 850) : (o.l2 || 1200), done: x => { if (x) apply(Math.max(100, Math.round(x))); }});
        const tm = setInterval(() => { if ($("pad").hidden){ clearInterval(tm); $("modal").hidden = false; render(); } }, 150);
      } else apply(g === "u" ? v : +v);
    });
  };
  $("modal").hidden = false; render();
}
function drawSelBarC(bar, o){
  const title = `カウンター ${fmt(o.w)}×${fmt(o.d)}（${o.sh === "L" ? "L字" : "ストレート"}・${o.use === "wall" ? "壁付け" : "キッチン"}）`;
  if (HOLD.dir && bar.dataset.k === sel.t + sel.i && bar.firstElementChild){ const t = bar.querySelector(".r1 > span"); if (t) t.textContent = title; return; }
  bar.dataset.k = sel.t + sel.i;
  bar.innerHTML = `<div class="r1"><span>${title}</span><span class="r1b"><button id="sbOk" type="button" style="background:#2563B0;color:#fff;border-color:#2563B0;min-width:72px;min-height:36px;font-size:15px">OK</button><button id="sbDel" class="del" type="button">消す</button><button id="sbClose" type="button" aria-label="選択をやめる">✕</button></span></div>
    <div class="sbw"><div class="sbL o"><button id="sbStep" class="stp" type="button">${selStep}mm</button><button id="sbCS" type="button">寸法 ▸</button>${o.sh === "L" ? `<button id="sbCV" type="button" aria-label="反転（脚を反対の端に）">反転</button>` : "<span></span>"}</div>
    <div class="dpad"><button class="ar" data-ar="0,-1" type="button" aria-label="上へ" style="grid-area:1/2">▲</button><button class="ar" data-ar="-1,0" type="button" aria-label="左へ" style="grid-area:2/1">◀</button><button class="ar" data-ar="1,0" type="button" aria-label="右へ" style="grid-area:2/3">▶</button><button class="ar" data-ar="0,1" type="button" aria-label="下へ" style="grid-area:3/2">▼</button><button id="sbCK" class="rot" type="button">⟳<small>向き</small></button></div>
    <div class="sbR"><button id="sbCF" type="button" style="font-size:12px;line-height:1.15;padding:0 2px;display:flex;flex-direction:column;align-items:center;justify-content:center">${o.sh === "L" ? "ストレート" : "L字"}<small style="font-size:11px">にする</small></button><button id="sbUndo" type="button">↶<small>戻す</small></button></div></div>`;
  $("sbClose").onclick = () => { sel = null; drawPlan(); };
  $("sbOk").onclick = () => { sel = null; HB.__put = null; HB.__sashAct = null; try { ltTool = null; } catch(er){} try { drawToolsUI(); } catch(er){} drawPlan(); toast("決定しました"); };
  $("sbUndo").onclick = () => $("undoBtn").click();
  $("sbDel").onclick = () => { pushUndo(); S.tenken.splice(sel.i, 1); sel = null; save(); drawPlan(); };
  $("sbStep").onclick = () => { selStep = selStep === 5 ? 10 : selStep === 10 ? 100 : selStep === 100 ? 222.5 : selStep === 222.5 ? 455 : 5; bar.dataset.k = ""; drawSelBar(); };
  $("sbCS").onclick = () => ctSheet(sel.i);
  $("sbCK").onclick = () => { pushUndo(); o.dir = ({n: "e", e: "s", s: "w", w: "n"})[o.dir] || "n"; moveTenken(o, 0, 0); save(); bar.dataset.k = ""; drawPlan(); };
  if ($("sbCV")) $("sbCV").onclick = () => { pushUndo(); o.e = o.e === 0 ? 1 : 0; save(); bar.dataset.k = ""; drawPlan(); };
  $("sbCF").onclick = () => { pushUndo(); if (o.sh === "L") o.sh = "I"; else { o.sh = "L"; o.l2 = o.l2 || 1200; if (o.e == null) o.e = 1; } save(); bar.dataset.k = ""; drawPlan(); if (o.sh === "L") ctSheet(sel.i); };
  const nudge = (dir, first) => { if (first){ pushUndo(); HOLD.lock = false; } else if (HOLD.lock) return; const [ax, ay] = dir.split(",").map(Number); moveTenken(o, ...alignStopT(o, ax * selStep, ay * selStep)); save(); drawPlan(); };
  bar.querySelectorAll("[data-ar]").forEach(b => {
    if (b.dataset.ar === HOLD.dir) b.classList.add("on");
    b.addEventListener("pointerdown", e => { e.preventDefault(); holdStop(); HOLD.dir = b.dataset.ar; const k = sel.t + sel.i; nudge(HOLD.dir, true);
      const t0 = Date.now(); HOLD.t1 = setTimeout(() => { HOLD.t2 = setInterval(() => { if (!sel || sel.t + sel.i !== k || $("selBar").hidden || Date.now() - t0 > 6000) return holdStop(); nudge(HOLD.dir, false); }, 110); }, 400); });
    ["pointerup", "pointercancel", "touchend", "touchcancel"].forEach(ev => b.addEventListener(ev, holdStop));
  });
}
