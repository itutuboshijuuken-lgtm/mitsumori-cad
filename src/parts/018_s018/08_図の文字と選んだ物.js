/* ---------- 図の文字：小さくして、重なったらずらす（拡大して読む前提） ---------- */
const PLAN_FONT_K = 0.6;
function tidyShrink342(){
  /* CAD-649（下地組み替え第2段・大きさの側）：tidyPlanLabels の「縮小」だけを切り出した物（中身は元のまま）。
     描いた直後にここで縮小まで済ませ、字は最初から最終の大きさで出す。 */
  const svg = $("plan"); if (!svg) return null;
  const texts = [...svg.querySelectorAll("text")].filter(t => !t.closest("#planInk") && !t.closest("[data-sno]"));
  /* CAD-652（公開しない・作業中）：読みと書きを分ける。元の形は「1つの字の
     computed style を読む→その字に書く」を字ごとに繰り返し、書くたびに
     スタイル再計算が無効化されて次の読みで払い直していた（実測：タップの
     流れで約550ms）。先に全部読んでから全部書けば、払うのは1回になる。
     読みの値も書きの内容も元のまま。 */
  const rd652 = [];
  texts.forEach(t => {
    if (t.__tidy342) return;   /* CAD-342：同じ DOM に tidy をかけ直しても、縮小は1回だけ */
    t.__tidy342 = 1;
    const cs = getComputedStyle(t);
    rd652.push({ t: t, fs: parseFloat(cs.fontSize), fill: cs.fill, sw: parseFloat(cs.strokeWidth), halo: t.classList.contains("halo") });
  });
  rd652.forEach(r => {
    if (r.fs && !((r.fill === "rgb(37, 99, 176)" || r.fill === "rgb(29, 42, 58)") && r.fs >= 10 && /^(\u5168\u9577\s*)?[\d,]+$/.test((r.t.textContent || "").trim()))) r.t.style.fontSize = (r.fs * PLAN_FONT_K) + "px";   /* CAD-642：寸法の数字（青→濃色に直された物も含む）は view432 が画面で一定の大きさに決めるので、ここでは縮めない（縮める側と決める側が交互に勝って数字の大きさが揺れるのを止める） */
    if (r.halo){ if (r.sw) r.t.style.strokeWidth = (r.sw * PLAN_FONT_K) + "px"; }
  });
  return texts;
}
function tidyPlanLabels(){
  const svg = $("plan"); if (!svg || !svg.getScreenCTM) return;
  const root = svg.getScreenCTM(); if (!root || !(Math.abs(root.a) > 1e-9) || !(Math.abs(root.d) > 1e-9)) return;  /* CAD-137: 変換が縮退 (レイアウト未確定) の時はラベルを動かさない */
  /* CAD-374：同じ DOM・同じ拡大側・同じ表示大きさでは計算し直さない（境の往復や連鎖の重複で連発させない。DOM は drawPlan のたびに入れ替わるので、その時は必ず計算する） */
  const memoKey374 = (typeof PV !== "undefined" && PV.z >= 1.5 ? "z" : "a") + "|" + Math.round(svg.getBoundingClientRect().width / 50) + "x" + Math.round(svg.getBoundingClientRect().height / 50);
  if (svg.__tidyMemo374 && svg.__tidyMemo374.dom === svg.firstElementChild && svg.__tidyMemo374.key === memoKey374) return;
  const texts = tidyShrink342() || [];
  svg.querySelectorAll("line.lead342").forEach(l => l.remove());   /* CAD-342：かけ直しの前に、前回の引き出し線を消す */
  /* CAD-374：基の transform の記録と復元。記録は tidy 本体の入口（連鎖の後段ラッパーが
     translate を足す前）に取る：後段が足した分まで「基」にしてしまうと、戻した時に残る。
     前回 tidy が付けた translate は基へ戻してから計算し直すので、同じ DOM へかけ直しても
     ずれが積み重ならず、縮小側でかけ直せば全体表示の並びに戻る */
  texts.forEach(t => {
    if (t.__tidyBase374 === undefined) t.__tidyBase374 = t.getAttribute("transform") || "";
    else { const b374 = t.__tidyBase374; if (b374) t.setAttribute("transform", b374); else t.removeAttribute("transform"); }
  });
  const inv = root.inverse(), items = [], grp342 = new Map();
  /* CAD-560：寸法ピル（rect＋その中に入った白文字）は、rect ごと1つの材料にする。
     これまではピルの文字だけが衝突判定の対象で、rect は判定の外にあり元の位置に残るため、
     文字同士が離れても rect が部屋名の上に被り続けていた（初めての人レビュー4件目：
     間仕切りを選ぶと両側の距離ピルが部屋の真ん中の部屋名に重なる）。
     判定は「直前の rect の箱の中に文字の中心が入り、rect がチップの大きさの時」だけ。
     大きな面の rect（床など）は対象にしない。値そのものは一切変えない（動くのは表示位置だけ）。 */
  const pillOf560 = t => {
    const r = t.previousElementSibling;
    if (!r || r.tagName !== "rect") return null;
    /* 畳・床の「面」の rect はピルの背景ではない：レコードのラベル（3帖など）の中心が
       たまたま最後の畳マットの上に乗り、大きさもチップの範囲に収まると、マットごと
       ラベル回避で動かされて畳がずれ、下に平色の帯が残った（実機指摘 2026-11-24）。
       畳マットは縁の色 #7E8752、写真柄に変換済みの面は fill が url() 始まりで見分ける。 */
    if (r.getAttribute("stroke") === "#7E8752") return null;
    if ((r.getAttribute("fill") || "").indexOf("url(") === 0) return null;
    /* CAD-374 と同じ流儀：tidy が触る前の transform を控え、かけ直しでは基へ戻してから測る */
    if (r.__tidyBase374 === undefined) r.__tidyBase374 = r.getAttribute("transform") || "";
    else { const pb = r.__tidyBase374; if (pb) r.setAttribute("transform", pb); else r.removeAttribute("transform"); }
    let rb, tb, rm, tm2;
    try { rb = r.getBBox(); tb = t.getBBox(); rm = r.getScreenCTM(); tm2 = t.getScreenCTM(); } catch(e){ return null; }
    if (!rb || !tb || !rb.width || !rb.height || !rm || !tm2) return null;
    const mm = inv.multiply(rm), mt = inv.multiply(tm2);
    const conv = (bb, m) => { const ps = [[bb.x, bb.y], [bb.x + bb.width, bb.y], [bb.x, bb.y + bb.height], [bb.x + bb.width, bb.y + bb.height]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]); const xs = ps.map(q => q[0]), ys = ps.map(q => q[1]); return {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)}; };
    const R = conv(rb, mm), T = conv(tb, mt), cx = (T.x0 + T.x1) / 2, cy = (T.y0 + T.y1) / 2;
    if (cx < R.x0 - 1 || cx > R.x1 + 1 || cy < R.y0 - 1 || cy > R.y1 + 1) return null;
    if (R.x1 - R.x0 > 130 || R.y1 - R.y0 > 70) return null;
    /* チップは文字に合わせた大きさのはず（本物の距離ピルの実測：幅=文字+38・高さ=文字+11）。
       文字よりずっと大きい rect は面の描画なのでピルにしない。 */
    if (R.x1 - R.x0 > (T.x1 - T.x0) + 44 || R.y1 - R.y0 > (T.y1 - T.y0) + 15) return null;
    return {el: r, m: mm, box: R};
  };
  texts.forEach(t => {
    let bb; try { bb = t.getBBox(); } catch(e){ return; }
    const ctm = t.getScreenCTM(); if (!bb || !bb.width || !bb.height || !ctm) return;
    const m = inv.multiply(ctm);
    const ps = [[bb.x, bb.y], [bb.x + bb.width, bb.y], [bb.x, bb.y + bb.height], [bb.x + bb.width, bb.y + bb.height]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
    const xs = ps.map(q => q[0]), ys = ps.map(q => q[1]);
    /* CAD-342：部屋ラベル（名前＋㎡＋バッジ）は組で1つの材料にする（個別に動くと組が離れるため） */
    const rec = {t, m, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)};
    /* CAD-560：ピルは rect と文字の合わさった箱で判定する */
    const pill560 = pillOf560(t);
    if (pill560){ rec.pill = pill560; rec.x0 = Math.min(rec.x0, pill560.box.x0); rec.x1 = Math.max(rec.x1, pill560.box.x1); rec.y0 = Math.min(rec.y0, pill560.box.y0); rec.y1 = Math.max(rec.y1, pill560.box.y1); }
    const gEl = t.closest ? t.closest("g[data-lbl310]") : null, key = gEl || t;
    if (grp342.has(key)){ const o = grp342.get(key); o.mem.push(rec); o.x0 = Math.min(o.x0, rec.x0); o.x1 = Math.max(o.x1, rec.x1); o.y0 = Math.min(o.y0, rec.y0); o.y1 = Math.max(o.y1, rec.y1); o.fs = Math.max(o.fs, parseFloat(t.style.fontSize) || 8); o.pill = o.pill || !!rec.pill; }
    else { const o = {t, m, mem: [rec], fixed: [...(t.parentNode ? t.parentNode.children : [])].some(c => c.tagName === "rect"), x0: rec.x0, x1: rec.x1, y0: rec.y0, y1: rec.y1, fs: parseFloat(t.style.fontSize) || 8, pill: !!rec.pill}; grp342.set(key, o); items.push(o); }
  });
  items.sort((a, b) => b.fs - a.fs);
  // 太い線（壁・間仕切り）も避ける：文字が線の上に乗ったり、線に貫かれたりしないように
  const segs = [];
  svg.querySelectorAll("line,polygon,polyline").forEach(e => {
    if (e.closest("#planInk")) return;
    const cs = getComputedStyle(e), sw = parseFloat(cs.strokeWidth) || 0;
    if (cs.stroke === "none" || sw < 2.5 || /rgba\(0, 0, 0, 0\)/.test(cs.stroke)) return;
    const ctm = e.getScreenCTM(); if (!ctm) return; const mm = inv.multiply(ctm);
    const pt = (x, y) => [mm.a * x + mm.c * y + mm.e, mm.b * x + mm.d * y + mm.f];
    let PP = [];
    try { PP = e.tagName === "line" ? [pt(+e.getAttribute("x1"), +e.getAttribute("y1")), pt(+e.getAttribute("x2"), +e.getAttribute("y2"))] : [...e.points].map(q => pt(q.x, q.y)); } catch(er){ return; }
    const hw = Math.max(1, sw * Math.hypot(mm.a, mm.b) / 2), closed = e.tagName === "polygon";
    for (let i = 0; i < PP.length - (closed ? 0 : 1); i++){
      const a = PP[i], c = PP[(i + 1) % PP.length];
      if (Math.abs(a[0] - c[0]) > 1.5 && Math.abs(a[1] - c[1]) > 1.5) continue;
      segs.push({x0: Math.min(a[0], c[0]) - hw, x1: Math.max(a[0], c[0]) + hw, y0: Math.min(a[1], c[1]) - hw, y1: Math.max(a[1], c[1]) + hw});
    }
  });
  svg.querySelectorAll("[data-sno] circle").forEach(ci => { const ctm = ci.getScreenCTM(); if (!ctm) return; const mm = inv.multiply(ctm), cx = +ci.getAttribute("cx"), cy = +ci.getAttribute("cy"), r = +ci.getAttribute("r"), k = Math.hypot(mm.a, mm.b), x = mm.a * cx + mm.c * cy + mm.e, y = mm.b * cx + mm.d * cy + mm.f; segs.push({x0: x - r * k, x1: x + r * k, y0: y - r * k, y1: y + r * k}); });
  const glows = [];   // 「見る人」で光る円：自分の円の中の文字（DL・CLなど）以外は、円を避ける
  svg.querySelectorAll("circle.selBlink").forEach(ci => { const ctm = ci.getScreenCTM(); if (!ctm) return; const mm = inv.multiply(ctm), cx = +ci.getAttribute("cx"), cy = +ci.getAttribute("cy"), r = +ci.getAttribute("r"), k = Math.hypot(mm.a, mm.b), x = mm.a * cx + mm.c * cy + mm.e, y = mm.b * cx + mm.d * cy + mm.f; glows.push({x0: x - r * k, x1: x + r * k, y0: y - r * k, y1: y + r * k, cx: x, cy: y, rr: r * k}); });
  items.forEach(it => { const mx = (it.x0 + it.x1) / 2, my = (it.y0 + it.y1) / 2; it.gl = glows.filter(g => Math.hypot(mx - g.cx, my - g.cy) > g.rr * 0.5); });
  /* CAD-342：配置の芯を CAD-316 の反発レイアウトと同じ仕組みに作り替える。
     文字同士は磁石の反発の様に押し合い（重なりの小さい方向へ半分ずつ）、各文字は
     元の位置（アンカー）へ引き寄せられる。太い線・番号丸・光る円は動かない
     障害物として、触れた文字を押し出す（rect を背負う文字は従来どおり線は避けない）。
     最後は反発だけの仕上げをして、重なりが残らない様にする。 */
  const PAD342 = 1.5;
  items.forEach(it => { it.w = it.x1 - it.x0; it.h = it.y1 - it.y0; it.ax = (it.x0 + it.x1) / 2; it.ay = (it.y0 + it.y1) / 2; it.cx = it.ax; it.cy = it.ay; it.obs = it.fixed ? (it.gl || []) : segs.concat(it.gl || []); });
  const sepPair342 = () => {
    let hitAny = false;
    for (let p = 0; p < items.length; p++) for (let q = p + 1; q < items.length; q++){
      const A = items[p], B = items[q];
      const dx = B.cx - A.cx, dy = B.cy - A.cy;
      const ox = (A.w + B.w) / 2 + PAD342 - Math.abs(dx), oy = (A.h + B.h) / 2 + PAD342 - Math.abs(dy);
      if (ox <= 0 || oy <= 0) continue;
      hitAny = true;
      /* CAD-560：ピル（逃がせるチップ）と他の文字が当たる時は、ピル側が全部動いて
         相手（部屋名など）は元の位置に残す。ピル同士・通常同士は従来通り半分ずつ。 */
      const wA560 = A.pill && !B.pill ? 1 : (B.pill && !A.pill ? 0 : 0.5), wB560 = 1 - wA560;
      if (ox < oy){ const sg = dx >= 0 ? 1 : -1; A.cx -= sg * ox * wA560; B.cx += sg * ox * wB560; }
      else { const sg = dy >= 0 ? 1 : -1; A.cy -= sg * oy * wA560; B.cy += sg * oy * wB560; }
    }
    return hitAny;
  };
  const sepStatic342 = () => {
    let hitAny = false;
    items.forEach(it => {
      it.obs.forEach(b => {
        const dx = it.cx - (b.x0 + b.x1) / 2, dy = it.cy - (b.y0 + b.y1) / 2;
        const ox = (it.w + (b.x1 - b.x0)) / 2 + PAD342 - Math.abs(dx), oy = (it.h + (b.y1 - b.y0)) / 2 + PAD342 - Math.abs(dy);
        if (ox <= 0 || oy <= 0) return;
        hitAny = true;
        if (ox < oy) it.cx += (dx >= 0 ? 1 : -1) * ox; else it.cy += (dy >= 0 ? 1 : -1) * oy;
      });
    });
    return hitAny;
  };
  const sep342 = () => { const a = sepPair342(), b = sepStatic342(); return a || b; };
  const clamp342 = () => { const W = PV.W || 0, H = PV.H || 0; if (!W || !H) return; items.forEach(it => {
    if (it.w <= W - 2) it.cx = Math.max(1 + it.w / 2, Math.min(W - 1 - it.w / 2, it.cx));
    if (it.h <= H - 2) it.cy = Math.max(1 + it.h / 2, Math.min(H - 1 - it.h / 2, it.cy));
  }); };
  for (let it = 0; it < 60; it++){
    items.forEach(o => { o.cx += (o.ax - o.cx) * 0.15; o.cy += (o.ay - o.cy) * 0.15; });
    clamp342();
    let dirty = false;
    for (let k = 0; k < 12 && sep342(); k++) dirty = true;
    clamp342();
    if (!dirty) break;
  }
  for (let k = 0; k < 60 && sep342(); k++) clamp342();
  clamp342();
  /* CAD-342：反発でも収まらなかった文字は、一番近い空きへ逃がす（密集時の最終段）。
     候補は今の位置の周りを近い順に探し、他の文字・障害物・画面の端すべてで判定する。 */
  const boxHit342 = (cx, cy, w, h, b) => Math.abs(cx - (b.x0 + b.x1) / 2) < (w + (b.x1 - b.x0)) / 2 + PAD342 && Math.abs(cy - (b.y0 + b.y1) / 2) < (h + (b.y1 - b.y0)) / 2 + PAD342;
  const free342 = (it, cx, cy) => {
    const W = PV.W || 0, H = PV.H || 0;
    if (W && (cx - it.w / 2 < 1 || cx + it.w / 2 > W - 1)) return false;
    if (H && (cy - it.h / 2 < 1 || cy + it.h / 2 > H - 1)) return false;
    for (const o of items){ if (o === it) continue; if (boxHit342(cx, cy, it.w, it.h, {x0: o.cx - o.w / 2, x1: o.cx + o.w / 2, y0: o.cy - o.h / 2, y1: o.cy + o.h / 2})) return false; }
    for (const b of it.obs){ if (boxHit342(cx, cy, it.w, it.h, b)) return false; }
    return true;
  };
  items.forEach(it => {
    if (free342(it, it.cx, it.cy)) return;
    const cand = [];
    for (let ix = -10; ix <= 10; ix++) for (let iy = -12; iy <= 12; iy++){ if (!ix && !iy) continue; cand.push([it.cx + ix * it.w * 0.3, it.cy + iy * it.h * 0.45]); }
    cand.sort((a, b) => Math.hypot(a[0] - it.cx, a[1] - it.cy) - Math.hypot(b[0] - it.cx, b[1] - it.cy));
    for (const c of cand){ if (free342(it, c[0], c[1])){ it.cx = c[0]; it.cy = c[1]; break; } }
  });
  /* 確定：元の位置からのずれを transform で適用する（組の材料は全員に同じずれ）。
     大きくずれた文字には、CAD-316 の札と同じ破線の引き出し線を元の位置から引く。 */
  items.forEach(it => {
    const dx = it.cx - it.ax, dy = it.cy - it.ay;
    if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return;
    it.mem.forEach(rec => {
      const m = rec.m, det = m.a * m.d - m.b * m.c;
      if (!(Math.abs(det) > 1e-9)) return;
      const lx = (m.d * dx - m.c * dy) / det, ly = (-m.b * dx + m.a * dy) / det;
      if (rec.t.__tidyBase374 === undefined) rec.t.__tidyBase374 = rec.t.getAttribute("transform") || "";   /* CAD-374：tidy が触る前の transform を控える */
      rec.t.setAttribute("transform", rec.t.__tidyBase374 + ` translate(${lx} ${ly})`);
      /* CAD-560：ピルの rect も同じずれを付ける（文字だけ動くとチップが割れて見える） */
      if (rec.pill){ const pm = rec.pill.m, pdet = pm.a * pm.d - pm.b * pm.c; if (Math.abs(pdet) > 1e-9){ const pel = rec.pill.el, plx = (pm.d * dx - pm.c * dy) / pdet, ply = (-pm.b * dx + pm.a * dy) / pdet; if (pel.__tidyBase374 === undefined) pel.__tidyBase374 = pel.getAttribute("transform") || ""; pel.setAttribute("transform", pel.__tidyBase374 + ` translate(${plx} ${ply})`); } }
    });
    it.x0 += dx; it.x1 += dx; it.y0 += dy; it.y1 += dy;
    if (Math.hypot(dx, dy) >= 18){
      try {
        const ln = document.createElementNS("http://www.w3.org/2000/svg", "line");
        ln.setAttribute("x1", it.ax); ln.setAttribute("y1", it.ay); ln.setAttribute("x2", it.cx); ln.setAttribute("y2", it.cy);
        ln.setAttribute("stroke", getComputedStyle(it.t).fill || "#666"); ln.setAttribute("stroke-width", "1.2");
        ln.setAttribute("stroke-dasharray", "3 2"); ln.setAttribute("opacity", ".6"); ln.setAttribute("pointer-events", "none");
        ln.setAttribute("class", "lead342");
        svg.appendChild(ln);
      } catch(e){}
    }
  });
  svg.__tidyMemo374 = { dom: svg.firstElementChild, key: memoKey374 };   /* CAD-374：計算済みの印 */
}

let nt = null;
let toolOpen = null;
// 1行のタブ：押すと下に開く（もう一度押すと仕舞う）。「囲む」は押すとすぐ囲むモード
function drawToolTabs(){
  /* CAD-136: 入口は「壁を描く」「選んで置く」の2つをここで描き、「床の仕様」は
     床モジュールが #floorBtn を #toolTabs へ足す (合計3つが常時表示)。
     選んで置く の中身は下段 #grpSub (建具／窓／玄関／設備・その他／照明)。
     状態は window.grp136 (null/"wall"/"put") と window.putLeaf136 に持ち、
     毎回 toolOpen から整合させる (他のモジュールが toolOpen を変えても追従)。 */
  if (window.grp136 === undefined){ window.grp136 = null; window.putLeaf136 = "door"; }
  var LEAVES136 = ["door", "win", "gen", "mizu", "etc", "light"];
  if (HB.__floorTab) window.grp136 = null;
  else if (toolOpen === "part") window.grp136 = "wall";
  else if (LEAVES136.indexOf(toolOpen) >= 0){ window.grp136 = "put"; window.putLeaf136 = toolOpen; }
  else if (toolOpen === null && window.grp136 === "wall") window.grp136 = null;
  const tabs = $("toolTabs");
  tabs.innerHTML = "";
  [["part", "👆 描く・選ぶ"], ["put", "置く"]].forEach(([k, n]) => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = n; b.dataset.tt = k;
    const on = k === "part" ? toolOpen === "part" : window.grp136 === "put";
    b.setAttribute("aria-pressed", on ? "true" : "false");
    if (k === "part" && HB.__partDraw && toolOpen === "part") b.classList.add("armBlink"); /* CAD-172：今いる画面の道具だけ点滅 */
    b.onclick = () => {
      if (enclMode) enclReset();
      if (HB.__floorOff384) HB.__floorOff384(true);   /* CAD-384: タブの持ち替えで床の構えを落とす */
      if (k === "part"){
        /* CAD-145: 「壁を描く」は押したらそのまま指で描ける (中の「指で描く」チップは廃止)。
           もう一度押すと閉じて、指描きも解除する。 */
        if (toolOpen === "part"){ toolOpen = null; if (HB.__partDrawOff) HB.__partDrawOff(true); }
        else { toolOpen = "part"; if (HB.__partDrawOn) HB.__partDrawOn(); }
      }
      else if (window.grp136 === "put"){ window.grp136 = null; toolOpen = null; if (HB.__partDrawOff) HB.__partDrawOff(true); /* CAD-172：置く側へ移ったら壁を描く状態を落とす */ }
      else { window.grp136 = "put"; toolOpen = window.putLeaf136 || "door"; if (HB.__partDrawOff) HB.__partDrawOff(true); /* CAD-172 */ }
      drawToolsUI(); drawPlan();
    };
    tabs.appendChild(b);
  });
  let sub = $("grpSub");
  if (!sub){ sub = document.createElement("div"); sub.id = "grpSub"; sub.className = "mrow"; tabs.insertAdjacentElement("afterend", sub); }
  if (window.grp136 === "put"){
    sub.hidden = false;
    sub.innerHTML = "";
    [["door", "建具"], ["win", "窓"], ["gen", "玄関"], ["mizu", "水まわり"], ["light", "電気" + (ltTool ? "·" + LTN[ltTool] : "")], ["etc", "造作・その他"]].forEach(([k, n]) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = n; b.dataset.tt = k;
      b.setAttribute("aria-pressed", (k === "light" ? toolOpen === "light" || !!ltTool : toolOpen === k) ? "true" : "false");
      b.onclick = () => {
        if (HB.__floorOff384) HB.__floorOff384(true);   /* CAD-384: 葉の持ち替えで床の構えを落とす */
        if (k === "light" && ltTool){ ltTool = null; toast("照明をやめました"); drawToolsUI(); drawPlan(); return; }
        if (enclMode) enclReset();
        window.putLeaf136 = k; toolOpen = toolOpen === k ? null : k; drawToolsUI(); drawPlan();
      };
      sub.appendChild(b);
    });
    const close = document.createElement("button");
    close.type = "button";
    close.className = "toolPanelClose";
    close.textContent = "× 閉じる";
    close.onclick = () => {
      window.grp136 = null;
      toolOpen = null;
      HB.__put = null;
      HB.__sashAct = null;
      HB.__ltAct = null;
      ltTool = null;
      drawToolsUI();
      drawPlan();
    };
    sub.appendChild(close);
  } else sub.hidden = true;
  $("partCh").hidden = toolOpen !== "part";
  $("toolCh").hidden = !(toolOpen === "door" || toolOpen === "win" || toolOpen === "gen");
  $("toolCh2").hidden = !(toolOpen === "etc" || toolOpen === "mizu");
  $("toolCh3").hidden = toolOpen !== "light";
  drawEnclBar();
  /* 段階1統合：旧 blk50 後段（床タブを閉じて floorPanelSync）は HB.__dttPost50 経由で最後に呼ぶ。 */
  if (HB.__dttPost50) HB.__dttPost50();
}
function drawNotchRow(){ drawToolTabs(); }
function notchSheet(){
  if (S.edges[nt.i] && S.edges[nt.i].d === "A"){ toast("斜めの壁には、へこみ・欠きはまだ付けられません"); return; }   /* CAD-785 */
  const e = S.edges[nt.i], sL = NT_START[e.d], eL = NT_END[e.d];
  const a = nt.from === "start" ? nt.off : e.v - nt.off - nt.w;
  const err = notchCheck(nt.i, a, nt.w, nt.h);
  const dim = (id, label, val) => `<div class="sub2" style="margin-top:8px">${label}：<b>${fmt(val)}</b>mm</div><div class="chips">${[455, 910, 1820].map(v => `<button data-${id}="${v}" aria-pressed="${val === v}" type="button">${fmt(v)}</button>`).join("")}<button data-${id}="pad" type="button">数字で</button></div>`;
  $("mbox").innerHTML = `<h3>へこみ・欠き：${wallLabel(nt.i)}</h3>
    <p class="hint">この壁の一部を、部屋の内側へへこませます。角の欠き込みもできます。</p>
    <div class="sub2">どの角から測る？</div>
    <div class="chips"><button data-nf="start" aria-pressed="${nt.from === "start"}" type="button">${sL}の角</button><button data-nf="end" aria-pressed="${nt.from === "end"}" type="button">${eL}の角</button></div>
    <div class="sub2" style="margin-top:8px">角からの距離：<b>${fmt(nt.off)}</b>mm（0＝角にぴったり）</div>
    <div class="chips"><button data-no="0" aria-pressed="${nt.off === 0}" type="button">角に作る</button><button data-no="pad" type="button">数字で</button></div>
    ${dim("nw", "幅（壁に沿って）", nt.w)}${dim("nh", "奥行（内側へ）", nt.h)}
    <p class="hint" style="margin-top:8px;color:${err ? "var(--ng)" : "var(--sub)"}">${err || "この内容で、外周の形を変えます（↶で戻せます）。"}</p>
    <div class="row"><button class="btn sub" id="ntNo" type="button">×</button><button class="btn pri" id="ntOk" type="button" ${err ? "disabled" : ""}>へこみを入れる</button></div>`;
  $("modal").hidden = false;
  const pad = (title, key) => { $("modal").hidden = true; openPad({title, value: nt[key], done: v => { if (v != null) nt[key] = v; notchSheet(); }}); };
  $("mbox").querySelectorAll("[data-nf]").forEach(b => b.onclick = () => { nt.from = b.dataset.nf; notchSheet(); });
  $("mbox").querySelectorAll("[data-no]").forEach(b => b.onclick = () => { if (b.dataset.no === "pad") pad("角からの距離", "off"); else { nt.off = 0; notchSheet(); } });
  $("mbox").querySelectorAll("[data-nw]").forEach(b => b.onclick = () => { if (b.dataset.nw === "pad") pad("へこみの幅（壁に沿って）", "w"); else { nt.w = +b.dataset.nw; notchSheet(); } });
  $("mbox").querySelectorAll("[data-nh]").forEach(b => b.onclick = () => { if (b.dataset.nh === "pad") pad("へこみの奥行（内側へ）", "h"); else { nt.h = +b.dataset.nh; notchSheet(); } });
  $("ntNo").onclick = () => { $("modal").hidden = true; };
  $("ntOk").onclick = () => { if (applyNotch(nt.i, a, nt.w, nt.h)) $("modal").hidden = true; };
}
function attachPartQ(len){
  const c = viewCenterMM(), pol = pts(), r5 = v => Math.round(v / 5) * 5;
  const wl = pol.map((a, i) => [a, pol[(i + 1) % pol.length]]), pl = (S.parts2D || []).filter(z => pState(z) !== "remove").map(z => [[z.x1, z.y1], [z.x2, z.y2]]), all = wl.concat(pl);
  const hosts = [];
  all.forEach(([a, d]) => { const vt = Math.abs(a[0] - d[0]) < 1, hz = Math.abs(a[1] - d[1]) < 1; if (vt || hz) hosts.push({sd: segDist(c, a, d).d, v: vt, a, d}); });
  hosts.sort((x, y) => x.sd - y.sd);
  let q = null;
  for (const host of hosts.slice(0, 6)){
    const v = host.v, w = v ? host.a[0] : host.a[1];
    const lo = v ? Math.min(host.a[1], host.d[1]) : Math.min(host.a[0], host.d[0]), hi = v ? Math.max(host.a[1], host.d[1]) : Math.max(host.a[0], host.d[0]);
    const pref = (v ? c[0] : c[1]) >= w ? 1 : -1;
    const lines = []; all.forEach(([a, d]) => { lines.push(v ? a[1] : a[0], v ? d[1] : d[0]); });
    const snap = x => { let bs = null; lines.forEach(l => { const dd = Math.abs(l - x); if (dd < 120 && (!bs || dd < bs.dd)) bs = {dd, l}; }); return bs ? bs.l : r5(x); };
    const base = v ? c[1] : c[0];
    for (const side of [pref, -pref]){
      for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6]){
        const cd = snap(base + k * 455); if (cd < lo + 50 || cd > hi - 50) continue;
        const e = w + side * len, a0 = Math.min(w, e), a1 = Math.max(w, e);
        const t = v ? {x1: a0, y1: cd, x2: a1, y2: cd, isNew: false} : {x1: cd, y1: a0, x2: cd, y2: a1, isNew: false};
        if (v){ if (side > 0) t.x2 = Math.min(t.x2, extendTo(t, false, 1)); else t.x1 = Math.max(t.x1, extendTo(t, false, -1)); }
        else { if (side > 0) t.y2 = Math.min(t.y2, extendTo(t, true, 1)); else t.y1 = Math.max(t.y1, extendTo(t, true, -1)); }
        const ln = v ? t.x2 - t.x1 : t.y2 - t.y1; if (ln < 200) continue;
        const mid = v ? [(t.x1 + t.x2) / 2, cd] : [cd, (t.y1 + t.y2) / 2]; if (!inside(mid, pol)) continue;
        const clash = all.some(([a, d]) => { const par = v ? Math.abs(a[1] - d[1]) < 1 : Math.abs(a[0] - d[0]) < 1; if (!par) return false; const pos = v ? a[1] : a[0]; if (Math.abs(pos - cd) > 150) return false; const s0 = v ? Math.min(a[0], d[0]) : Math.min(a[1], d[1]), s1 = v ? Math.max(a[0], d[0]) : Math.max(a[1], d[1]), t0 = v ? t.x1 : t.y1, t1 = v ? t.x2 : t.y2; return Math.min(s1, t1) - Math.max(s0, t0) > 50; });
        if (clash) continue;
        q = t; break;
      }
      if (q) break;
    }
    if (q) break;
  }
  return q;
}
function addStdPart(len){
  const q = attachPartQ(len); if (!q) return addStdPartFree(len);
  pushUndo(); S.parts2D = S.parts2D || []; S.parts2D.push(q); sel = {t: "p", i: S.parts2D.length - 1}; flashAt = Date.now(); save(); drawPlan();
  toast("近い壁にくっつけました。ずらす時は矢印で");
}
// 垂れ壁：近い壁にくっつけて入れる。高さは「天井から何mm下がり」で決める
function addStdTare(len){
  const q = attachPartQ(len); if (!q){ toast("置けません。長さを短くしてみてください"); return; }
  pushUndo(); S.tare = S.tare || []; const t = {x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2, h: 400}; S.tare.push(t); save(); drawPlan();
  tareAsk(t);
}
// 垂れ壁をタップしたとき：下がりを直す・削除・間仕切りに戻す
function tareEdit(i){
  const q = (S.tare || [])[i]; if (!q) return;
  const len = Math.round(Math.hypot(q.x2 - q.x1, q.y2 - q.y1)), upd = () => { save(); drawPlan(); try { drawEst(); } catch(e){} try { drawTare(); } catch(e){} };
  $("mbox").innerHTML = `<h3>垂れ壁　長さ ${fmt(len)}mm</h3>
    <p class="hint" style="margin-top:0">天井から <b>${q.h || 400}</b>mm 下がりです。下がりを選んでください。</p>
    <div class="seg">${TARE_H.map(h => `<button type="button" data-tz="${h}" aria-pressed="${(q.h || 400) === h}">${h}</button>`).join("")}</div>
    <div class="row" style="margin-top:8px"><button class="btn sub" id="tzNum" type="button">数字で直す</button><button class="btn sub" id="tzBack" type="button">間仕切りに戻す</button></div>
    <div class="row"><button class="btn sub" id="tzDel" type="button" style="color:#C62828">消す</button><button class="btn pri" id="tzOk" type="button">閉じる</button></div>`;
  $("modal").hidden = false;
  $("mbox").querySelectorAll("[data-tz]").forEach(b => b.onclick = () => { pushUndo(); q.h = +b.dataset.tz; upd(); tareEdit(i); });
  $("tzNum").onclick = () => { $("modal").hidden = true; openPad({title: "天井からの下がり", unit: "mm", std: false, value: q.h || 400, done: v => { if (v > 0){ pushUndo(); q.h = Math.round(v); upd(); } tareEdit(i); }}); };
  $("tzBack").onclick = () => { pushUndo(); S.tare.splice(i, 1); S.parts2D = S.parts2D || []; S.parts2D.push({x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2, isNew: false}); sel = {t: "p", i: S.parts2D.length - 1}; $("modal").hidden = true; upd(); drawSelBar(); toast("間仕切りに戻しました"); };
  $("tzDel").onclick = () => { pushUndo(); S.tare.splice(i, 1); $("modal").hidden = true; upd(); toast("垂れ壁を削除しました"); };
  $("tzOk").onclick = () => { $("modal").hidden = true; };
}
function tareAsk(t){
  const len = Math.round(Math.hypot(t.x2 - t.x1, t.y2 - t.y1));
  const fin = v => { t.h = Math.round(v); save(); drawPlan(); try { drawEst(); } catch(e){} toast(`垂れ壁 ${fmt(len)}mm を入れました`); };
  openPad({title: "天井から何mm下がる？", unit: "mm", std: false, value: t.h || 400, extra: [300, 400, 500, 600].map(v => ({label: String(v), fn: () => { closePad(); fin(v); }})), done: v => { if (v > 0) fin(v); }});
}
// 壁との接点の印：緑＝くっついている、オレンジ＝すき間、赤＝壁を突き抜けている
/* CAD-372：間仕切り1本の両端について、接点の状態を返す（jointMarks の印と
   「そろえる」で共用）。poke＝突き抜け量（最大）、pokeT＝そろえる先の線の
   座標（最後に越えた線＝端に一番近い越えた線）、gap＝向かいの線までの距離
   （一番近い線）、gapT＝その線の座標、touch＝どこかに接しているか。
   座標は軸方向の値（縦の間仕切りなら y、横なら x）。軸に沿わない物は null。
   判定の物差しは従来の jointMarks と同じ（突き抜けは300mmまで等）。 */
function jointEnds372(q){
  const vq = Math.abs(q.x1 - q.x2) < 1, hq = Math.abs(q.y1 - q.y2) < 1; if (!vq && !hq) return null;
  const parts = (S.parts2D || []).filter(z => pState(z) !== "remove");
  const pol = pts(), wl = pol.map((a, i) => [a, pol[(i + 1) % pol.length]]);
  const segs = wl.concat(parts.filter(z => z !== q).map(z => [[z.x1, z.y1], [z.x2, z.y2]]));
  return [[q.x1, q.y1, q.x2, q.y2], [q.x2, q.y2, q.x1, q.y1]].map(([px, py, ox, oy]) => {
    const out = vq ? Math.sign(py - oy) : Math.sign(px - ox); let touch = false, poke = 0, pokeMin = 1e9, pokeT = null, gap = 1e9, gapT = null;
    segs.forEach(([a, d]) => {
      if (segDist([px, py], a, d).d <= 1.5) touch = true;
      const hs = Math.abs(a[1] - d[1]) < 1, vs = Math.abs(a[0] - d[0]) < 1;
      if (vq && hs && px >= Math.min(a[0], d[0]) - 1 && px <= Math.max(a[0], d[0]) + 1){ const dd = (a[1] - py) * out; if (dd > 1.5){ if (dd < gap){ gap = dd; gapT = a[1]; } } else if (dd < -1.5 && -dd <= 300 && (a[1] - oy) * out > 1.5){ if (-dd > poke) poke = -dd; if (-dd < pokeMin){ pokeMin = -dd; pokeT = a[1]; } } }
      if (hq && vs && py >= Math.min(a[1], d[1]) - 1 && py <= Math.max(a[1], d[1]) + 1){ const dd = (a[0] - px) * out; if (dd > 1.5){ if (dd < gap){ gap = dd; gapT = a[0]; } } else if (dd < -1.5 && -dd <= 300 && (a[0] - ox) * out > 1.5){ if (-dd > poke) poke = -dd; if (-dd < pokeMin){ pokeMin = -dd; pokeT = a[0]; } } }
    });
    return {px, py, touch, poke, pokeT, gap, gapT};
  });
}
/* CAD-372：警告（突き抜け・すき間）のある間仕切りか */
function partWarn372(q){ try { const E = jointEnds372(q); return !!E && E.some(e => e.poke > 0 || (!e.touch && e.gap <= 300)); } catch(e){ return false; } }
/* CAD-372：「そろえる」。警告のある端を相手の線にぴったり合わせる。
   突き抜けは最後に越えた線まで戻し、すき間は一番近い向かいの線まで伸ばす。
   両端に警告があれば両方そろえる。長さが50mm未満になる形は変えない。 */
function alignPart372(q){
  const E = jointEnds372(q); if (!E) return false;
  const vq = Math.abs(q.x1 - q.x2) < 1;
  const nq = {x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2}; let moved = false;
  E.forEach((e, ei) => { const key = vq ? (ei === 0 ? "y1" : "y2") : (ei === 0 ? "x1" : "x2");
    if (e.poke > 0 && e.pokeT != null){ nq[key] = e.pokeT; moved = true; }
    else if (!e.touch && e.gap <= 300 && e.gapT != null){ nq[key] = e.gapT; moved = true; } });
  if (!moved) return false;
  if (Math.hypot(nq.x2 - nq.x1, nq.y2 - nq.y1) < 50) return false;
  q.x1 = nq.x1; q.y1 = nq.y1; q.x2 = nq.x2; q.y2 = nq.y2; return true;
}
function jointMarks(P){
  try {
    const parts = (S.parts2D || []).filter(q => pState(q) !== "remove"); if (!parts.length) return "";
    /* CAD-372：印は大きな丸をやめて四角にする。大きさは間仕切りの壁厚
       （120mm。完成図で壁の帯に使う bandP と同じ物差し）で、端点が中心。
       四角そのものは実寸で拡縮し、輪郭の線だけ拡大率に依らず細く保つ。 */
    const sc372 = (typeof HB !== "undefined" && HB.__planT && HB.__planT.s) || 0.05;
    const SQ372 = Math.max(3, 120 * sc372), SQ372s = Math.max(2.2, SQ372 * 0.62);
    const sq372 = (sx, sy, side, attrs) => `<rect x="${(sx - side / 2).toFixed(2)}" y="${(sy - side / 2).toFixed(2)}" width="${side.toFixed(2)}" height="${side.toFixed(2)}" ${attrs} pointer-events="none"/>`;
    let h = "";
    parts.forEach(q => {
      const oi369 = (S.parts2D || []).indexOf(q);   /* CAD-369：印をタップした時に選ぶための元の番号 */
      const ends = jointEnds372(q); if (!ends) return;
      const vq = Math.abs(q.x1 - q.x2) < 1;
      const isSel372 = (typeof sel !== "undefined" && sel && sel.t === "p" && sel.i === oi369);
      ends.forEach(E => {
        const [sx, sy] = P([E.px, E.py]);
        /* CAD-372：選んだ間仕切りは、はみ出した部分（突き抜け）と空いて
           いる部分（すき間）を実寸の長さで色を付けて見せる */
        if (isSel372 && E.poke > 0 && E.pokeT != null){ const tp = P(vq ? [E.px, E.pokeT] : [E.pokeT, E.py]); h += `<line x1="${tp[0].toFixed(2)}" y1="${tp[1].toFixed(2)}" x2="${sx}" y2="${sy}" stroke="#D32F2F" stroke-width="6" vector-effect="non-scaling-stroke" pointer-events="none"/>`; }
        else if (isSel372 && !E.touch && E.gap <= 300 && E.gapT != null){ const tp = P(vq ? [E.px, E.gapT] : [E.gapT, E.py]); h += `<line x1="${sx}" y1="${sy}" x2="${tp[0].toFixed(2)}" y2="${tp[1].toFixed(2)}" stroke="#1B7A43" stroke-width="6" stroke-dasharray="5 3" vector-effect="non-scaling-stroke" pointer-events="none"/>`; }
        if (E.poke > 0) h += sq372(sx, sy, SQ372, `fill="#D32F2F" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"`) + `<text x="${sx + 9}" y="${sy - 7}" class="halo" style="font-size:15px;font-weight:900;fill:#D32F2F" pointer-events="none">突き抜け ${Math.round(E.poke)}</text>` + (window.__hide369 && oi369 >= 0 ? `<rect class="jmHit369" data-jp="${oi369}" x="${sx - 8}" y="${sy - 17}" width="96" height="26" fill="#000" fill-opacity="0" stroke="none"/>` : "");   /* CAD-369：隠すモードでは印をタップできる */
        else if (E.touch) h += sq372(sx, sy, SQ372s, `fill="#1B9E4B" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"`);
        else if (E.gap <= 300) h += sq372(sx, sy, SQ372, `fill="none" stroke="#1B7A43" stroke-width="3" vector-effect="non-scaling-stroke"`) + `<text x="${sx + 9}" y="${sy - 7}" class="halo" style="font-size:15px;font-weight:900;fill:#1B7A43" pointer-events="none">すき間 ${Math.round(E.gap)}</text>` + (window.__hide369 && oi369 >= 0 ? `<rect class="jmHit369" data-jp="${oi369}" x="${sx - 8}" y="${sy - 17}" width="96" height="26" fill="#000" fill-opacity="0" stroke="none"/>` : "");   /* CAD-369：隠すモードでは印をタップできる */
        else h += sq372(sx, sy, SQ372s, `fill="none" stroke="#8A96A3" stroke-width="3" vector-effect="non-scaling-stroke"`);
      });
    });
    return h;
  } catch(e){ return ""; }
}
function addStdPartFree(len){
  pushUndo(); const b = bbox(), c = viewCenterMM(), r5 = v => Math.round(v / 5) * 5;
  let x1 = r5(Math.max(b.x0, Math.min(b.x1 - len, c[0] - len / 2))), y = r5(Math.max(b.y0, Math.min(b.y1, c[1])));
  // 外壁や他の間仕切りと重なる所には置かない（重なる時は455ずつ上下にずらす）
  const pol = pts(), segs = (S.parts2D || []).map(q => [[q.x1, q.y1], [q.x2, q.y2]]).concat(pol.map((a, i) => [a, pol[(i + 1) % pol.length]]));
  const clash = yy => segs.some(([a, d]) => Math.abs(a[1] - d[1]) < 1 && Math.abs(a[1] - yy) < 150 && Math.min(Math.max(a[0], d[0]), x1 + len) - Math.max(Math.min(a[0], d[0]), x1) > 50);
  for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8]){ const yy = r5(y + k * 455); if (yy < b.y0 || yy > b.y1) continue; if (!clash(yy) && inside([x1 + len / 2, yy], pol)){ y = yy; break; } }
  const q = {x1, y1: y, x2: x1 + len, y2: y, isNew: false};
  S.parts2D = S.parts2D || []; S.parts2D.push(q); sel = {t: "p", i: S.parts2D.length - 1}; flashAt = Date.now(); save(); drawPlan();
}
/* CAD-175: タップ点から壁までの距離を「画面px」で測る。
   本人の実機報告（2026-11-11）：置く判定が広すぎて、戻るボタンの少し下を
   押しただけで遠くの壁の端にドアが置けてしまう。nearestHost は距離の
   上限なしで一番近い壁を返すため、addStdOpening はどれだけ遠いタップでも
   一番近い壁へ吸着して置いていた。対策として、配置の成立を「タップが
   画面表示上で壁から 25px 以内（指の幅程度）」に限る。px基準なので
   ズーム・全画面でも体感距離は変わらない（mm基準だとズームで変わる）。
   測れない環境とチュートリアル中は null を返し、呼び出し側は従来通り
   通す（チュートリアルの配置判定には触らない）。 */
function wallTapPx175(pt, h, t){
  try {
    if (HB.__nbtut) return null;
    const svg = document.getElementById("plan"), T = HB.__planT;
    if (!svg || !T || !svg.getScreenCTM || !svg.createSVGPoint) return null;
    const seg = hostSeg(h); if (!seg) return null;
    const a = seg[0], b = seg[1], tt = Math.max(0, Math.min(1, t || 0));
    const proj = [a[0] + (b[0] - a[0]) * tt, a[1] + (b[1] - a[1]) * tt];
    const conv = mm => { const q = svg.createSVGPoint(); q.x = mm[0] * T.s + T.ox; q.y = mm[1] * T.s + T.oy; return q.matrixTransform(svg.getScreenCTM()); };
    const p1 = conv(pt), p2 = conv(proj);
    const dPx175 = Math.hypot(p1.x - p2.x, p1.y - p2.y);
    /* CAD-271 B5: 大きい画面では 25px が実寸で小さく（PCでは約144mm）、描かれている
       壁の帯の端のタップでも届かなかった。実寸200mm分は 25px 判定から割り引く
       （スマホでは 200mm は 25px 未満なので従来通り変わらない）。 */
    const mmD175 = Math.hypot(pt[0] - proj[0], pt[1] - proj[1]);
    if (mmD175 > 0 && dPx175 > 0){ const allow175 = Math.max(0, 200 * (dPx175 / mmD175) - 25); return Math.max(0, dPx175 - allow175); }
    return dPx175;
  } catch(e){ return null; }
}
function addStdOpening(ty, context){
  const c = context?.at || HB.__putAt || viewCenterMM();
  const segment = context && hostSeg(context.host);
  if (context && !segment) return;
  let nh = context ? {h:context.host, ...segDist(c,...segment)} : nearestHost(c);
  if (!nh) return;
  if ((context || HB.__putAt) && hgRemHost(nh.h)){ toast("撤去する壁には置けません"); return; }
  /* CAD-175: 実タップが画面上で一番近い壁から 25px より遠ければ置かない
     （何もしない。構えは残るので、壁の近くを押し直せば置ける）。
     判定は狙った壁までの距離。狙った壁が満杯の時に別の壁へ回す既存の
     fallback は、この先の従来処理にそのまま任せる。 */
  if (HB.__putAt){ const px175 = wallTapPx175(c, nh.h, nh.t); if (px175 != null && px175 > 25) return; }
  const ORD = ["腰窓", "小窓", "掃き出し", "FIX"];
  const x = (!context && HB.__pickSash && TYPE_CATS[ty](HB.__pickSash)) ? HB.__pickSash : SASH.filter(q => TYPE_CATS[ty](q)).sort((a, b) => ty === "win" ? ORD.indexOf(a.cat) - ORD.indexOf(b.cat) : 0)[0];
  let pos = Math.max(0, Math.min(nh.L - x.w, HB.__snap207 ? HB.__snap207.sash(x.cat, nh.t * nh.L - x.w / 2) : Math.round((nh.t * nh.L - x.w / 2) / 5) * 5));   /* CAD-207：壁に沿った位置の吸着 */
  // 同じ壁の建具と重なる時は横にずらす。その壁に空きが無ければ近い別の壁へ
  const spot = r => {
    const p0 = Math.max(0, Math.min(r.L - x.w, HB.__snap207 ? HB.__snap207.sash(x.cat, r.t * r.L - x.w / 2) : Math.round((r.t * r.L - x.w / 2) / 5) * 5));   /* CAD-207 */
    const same = S.sashes.filter(o => o.drawn && o.host && o.host.t === r.h.t && o.host.i === r.h.i);
    const free = v => v >= 0 && v <= r.L - x.w && same.every(o => v + x.w <= o.pos || v >= o.pos + o.w);
    if (free(p0)) return p0;
    const cs = same.flatMap(o => [o.pos + o.w + 50, o.pos - x.w - 50]).map(v => Math.round(v / 5) * 5).filter(free).sort((a, b2) => Math.abs(a - p0) - Math.abs(b2 - p0));
    return cs.length ? cs[0] : null;
  };
  if (context && spot(nh) == null){ toast("この壁には建具を付ける空きがありません"); return; }
  if (hgRemHost(nh.h) || spot(nh) == null){
    const p = pts(), hs = p.map((a, i) => (S.edges[i] && S.edges[i].hg && S.edges[i].hgD === "rem") ? null : ({h: {t: "e", i}, ...segDist(c, a, p[(i + 1) % p.length])})).filter(Boolean).concat((S.parts2D || []).map((q, i) => (pState(q) === "remove" || (q.hg && q.hgD === "rem")) ? null : ({h: {t: "p", i}, ...segDist(c, [q.x1, q.y1], [q.x2, q.y2])})).filter(Boolean)).filter(r => r.L >= x.w).sort((a, b2) => a.d - b2.d);
    for (const r of hs){ const v = spot(r); if (v != null){ nh = r; break; } }
  }
  if (hgRemHost(nh.h)){ toast("撤去する壁には置けません"); return; }
  pushUndo();
  { const v = spot(nh); if (v != null) pos = v; }
  S.sashes.push({cat: x.cat, name: x.name, w: x.w, h: x.h, wall: nh.h.t === "e" ? nh.h.i : -1, n: 1, price: 0, drawn: true, host: nh.h, pos, flip: (nh.h.t === "e" && /玄関|勝手口/.test(x.cat) && !/引/.test(x.name || "")) ? 1 : 0});
  try { var s752 = S.sashes[S.sashes.length - 1]; s752._o752 = 1; s752._f752 = +s752.flip || 0; } catch(e){}   /* CAD-752：取り込み・手で置く時も、おすすめの向き（少し後で） */
  sel = {t: "o", i: S.sashes.length - 1};
  const placed = S.sashes[sel.i]; HB.__cands=[]; HB.__tap25=null; HB.__grab476="o"+sel.i;
  if (context || (HB.__putAt && HB.__put?.meetingQuick)) placed.meetingPending = true;
  flashAt = Date.now(); save(); drawPlan();
  if (!placed.meetingPending && ipOK(placed)) sashAskState(S.sashes.length - 1);
}
// 窓を置いた直後：新設／既存／インプラスを選ぶ（あとで決める、も選べる）
function sashAskState(i){
  /* ===== 段階2・画面4前半：sashAskState（旧連鎖 blk06 → 本体 を畳み込み） =====
     実行順は元の連鎖通り：blk06 前段（条件に合えば S.sashes[i].st を入れて保存・再描画し、関数全体から return して本体を飛ばす）→ 本体 → blk06 後段（HB.__put の時だけ #mbox のボタンの onclick 差し替え等）。
     前段・後段とも全局（HB・S・save・drawPlan・drawSash・document）だけを使うため原文を取り込み、段の在否は blk06 の旧位置に立てる印 HB.__sashSeg06 で判定する（registry の95種には含めない HB 内部専用の印）。
     本体は早期 return（対象なし・増築の母屋側でない窓）を含むため無名関数で受け、その場合も後段が走る元の形を保つ。本体が例外を投げれば後段は走らず伝播する点も元のまま。 */
  if (HB.__sashSeg06){
    /* CAD-119：いちど答えたら（「あとで決める」を含む）置くたびに聞かない。__sashAct は道具の選び直しでも消さない */
    if (HB.__put && HB.__sashAct && S.sashes[i]){ const a119 = HB.__sashAct; if (!S.sashes[i].st && (a119 === "new" || a119 === "keep")) S.sashes[i].st = a119; save(); drawPlan(); try { drawSash(); } catch(e){} return; }
  }
  (function(i){
  const s = S.sashes[i]; if (!s) return;
  // 新築・増築では、窓は新しく付けるもの。「既存」を聞くのは、母屋の壁に置いた時だけ
  if (S.mode === "zo" && !(s.host && s.host.t === "e" && s.host.i === S.house)){ s.st = "new"; save(); return; }
  const O = [["new", "新設", "新しく付ける"], ["keep", "既存のまま", "見積に入りません（窓枠交換・インプラスは、このあとボタンで選べます）"]].concat(S.mode !== "zo" && window.RM1039 ? [["rm", "撤去（ふさぐ）", "外して壁にする（取外し・処分と開口ふさぎを見積に。図面に赤い点線）"]] : []);   /* CAD-1038 */
  $("mbox").innerHTML = `<h3>${i + 1}番　${s.cat} ${fmt(s.w)}</h3><p class="hint" style="margin-top:0">この${/ドア|玄関|勝手口|クローゼット/.test(s.cat || "") ? "ドア" : "窓"}は、どうしますか？</p><div class="seg v">${O.map(([k, n, d]) => `<button type="button" data-sa="${k}" style="min-height:54px;text-align:left;padding:6px 12px"><b>${n}</b><br><small style="font-weight:400;color:var(--sub)">${d}</small></button>`).join("")}</div><div class="row" style="margin-top:8px"><button class="btn sub" id="saLater" type="button">あとで決める</button></div>`;
  $("modal").hidden = false;
  $("mbox").querySelectorAll("[data-sa]").forEach(b => b.onclick = () => { if (b.dataset.sa === "rm"){ $("modal").hidden = true; RM1039.remove(i); return; } s.st = b.dataset.sa; $("modal").hidden = true; save(); drawPlan(); try { drawSash(); } catch(e){} toast(`${i + 1}番：${SST[s.st][0]}`); });
  $("saLater").onclick = () => { $("modal").hidden = true; };
  })(i);
  if (HB.__sashSeg06){
    if (HB.__put){
      document.querySelectorAll("#mbox [data-sa]").forEach(b => { const o = b.onclick; b.onclick = () => { HB.__sashAct = b.dataset.sa; o(); }; });
      const lt119 = document.getElementById("saLater");
      if (lt119 && !lt119.__w119){ lt119.__w119 = 1; const lo119 = lt119.onclick; lt119.onclick = () => { HB.__sashAct = "__later"; if (lo119) lo119(); }; }
    }
  }
}
function movePart(q, dx, dy){ const b = bbox(); const w = q.x2 - q.x1, h = q.y2 - q.y1; let nx = Math.max(b.x0, Math.min(b.x1 - w, q.x1 + dx)), ny = Math.max(b.y0, Math.min(b.y1 - h, q.y1 + dy));
  // CAD-148: 外形ポリゴンの外（L字の凹みを含む）へは動かさない。軸ごとにずらせば入る時は滑らせる
  try { if (HB.__g148 && !HB.__g148.seg({x1: nx, y1: ny, x2: nx + w, y2: ny + h})){
    if (HB.__g148.seg({x1: nx, y1: q.y1, x2: nx + w, y2: q.y1 + h})) ny = q.y1;
    else if (HB.__g148.seg({x1: q.x1, y1: ny, x2: q.x1 + w, y2: ny + h})) nx = q.x1;
    else { nx = q.x1; ny = q.y1; } } } catch(e){}
  q.x1 = nx; q.x2 = nx + w; q.y1 = ny; q.y2 = ny + h; }
function slideOnHost25(sa,dx,dy){
  const seg=hostSeg(sa.host);
  if(!seg) return;
  const [[ax,ay],[bx,by]]=seg, len=Math.hypot(bx-ax,by-ay);
  if(!len) return;
  let lo=0,hi=len-sa.w;
  for(const other of S.sashes){
    if(other===sa || !other.drawn || other.host?.t!==sa.host.t || other.host.i!==sa.host.i) continue;
    if(other.pos>=sa.pos+sa.w) hi=Math.min(hi,other.pos-sa.w);
    if(other.pos+other.w<=sa.pos) lo=Math.max(lo,other.pos+other.w);
  }
  const delta=(dx*(bx-ax)+dy*(by-ay))/len;
  if(hi>=lo) sa.pos=Math.max(lo,Math.min(hi,Math.round((sa.pos+delta)/5)*5));
}
function moveOpening(sa, dx, dy){
  const seg = hostSeg(sa.host); if (!seg) return;
  const L = Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]) || 1, u = [(seg[1][0] - seg[0][0]) / L, (seg[1][1] - seg[0][1]) / L];
  const cen = [seg[0][0] + u[0] * (sa.pos + sa.w / 2) + dx, seg[0][1] + u[1] * (sa.pos + sa.w / 2) + dy];
  const nh = nearestHost(cen); if (!nh) return;
  sa.host = nh.h; sa.wall = nh.h.t === "e" ? nh.h.i : -1;
  sa.pos = Math.max(0, Math.min(nh.L - sa.w, Math.round((nh.t * nh.L - sa.w / 2) / 5) * 5));
}
const HOLD = {dir: null, t1: 0, t2: 0};
function holdStop(){ clearTimeout(HOLD.t1); clearInterval(HOLD.t2); HOLD.dir = null; const b = document.querySelector("#selBar .ar.on, #fxBar .ar.on"); if (b) b.classList.remove("on"); }
["pointerup", "pointercancel", "blur"].forEach(ev => window.addEventListener(ev, holdStop));
/* ---------- 重なっている物の一覧（何を触っているか、すぐ分かる） ---------- */
/* ---------- 選んだ物の示し方（CAD-373・本人の決定 2026-11-18） ----------
   選択の点滅と、線の外側に光る表示（ハロー）は廃止する。選んだ物その物を
   ピンク（#FF00C8）で示す：壁・間仕切りは線その物（＝厚み分だけ）、
   物は枠その物、建具は壁を抜く帯その物がピンクになる。実体は
   planExtras（間仕切り・建具）／tenkenSvg・ltSvg（物・照明）側で描くため、
   この重ね描き関数は役目を終えて空にする（呼び出し側は従来通り）。 */
const SEL_COL = "#FF00C8";
function selBlinkSvg(P){
  return "";
}
function candLabel(c){
  if (c.t === "p"){ const q = S.parts2D[c.i]; return q ? `仕切${q.y1 === q.y2 ? "横" : "縦"}${fmt(Math.round(Math.hypot(q.x2 - q.x1, q.y2 - q.y1)))}` : null; }
  if (c.t === "o"){ const s = S.sashes[c.i]; if (!s) return null; const k = s.cat === "室内ドア" ? (/引/.test(s.name || "") ? "引戸" : "ドア") : s.cat === "クローゼット" ? "収納" : /玄関|勝手口/.test(s.cat) ? "玄関" : "窓"; return k + s.w; }
  if (c.t === "k"){ const o = (S.tenken || [])[c.i]; /* CAD-197: 種類ごとの名前を出す（従来は pillar/acout 以外すべて「点検口」になり、浴槽を選んでも「点検口」と出た） */ return o ? (o.k === "pillar" ? "独立柱" : o.k === "acout" ? "エアコン用コンセント" : o.k === "counter" ? "カウンター" : (TKN[o.k] || "点検口")) : null; }
  return null;
}
function candBarAdd(){
  const bar = $("selBar"); if (!bar) return; bar.querySelectorAll(".cands").forEach(e => e.remove());
  if (bar.hidden || !sel) return;
  const cs = (HB.__cands || []).map(c => ({c, n: candLabel(c)})).filter(x => x.n);
  if (cs.length < 2 || !cs.some(x => x.c.t === sel.t && x.c.i === sel.i)) return;
  const row = document.createElement("div"); row.className = "cands"; row.style.cssText = "display:flex;gap:5px;overflow-x:auto;padding:2px 2px 4px;align-items:center;-webkit-overflow-scrolling:touch";
  row.innerHTML = cs.map((x, k) => { const on = x.c.t === sel.t && x.c.i === sel.i; return `<button type="button" data-ci="${k}" data-on="${on ? 1 : 0}" style="flex:none;min-height:32px;padding:0 9px;border-radius:8px;font-size:12px;font-weight:800;border:1.5px solid ${on ? "var(--ai)" : "var(--line)"};background:${on ? "var(--ai)" : "#fff"};color:${on ? "var(--on-ai)" : "var(--ink)"}">${x.n}</button>`; }).join("");
  bar.insertBefore(row, bar.firstChild);
  const onb = row.querySelector('[data-on="1"]'); if (onb) row.scrollLeft = onb.offsetLeft - row.clientWidth / 2 + onb.clientWidth / 2;
  row.querySelectorAll("[data-ci]").forEach(b => b.onclick = () => { const x = cs[+b.dataset.ci]; sel = {t:x.c.t,i:x.c.i,tapMM:HB.__tap25}; flashAt=Date.now(); drawPlan(); });
}
// 下のパネルの高さを、なぞっている間は縮ませない（高さが変わると図面の枠が伸び縮みして、ビクビクして見えるため）
function enclBarLock(){
  const bar = $("enclBar"); if (!bar) return;
  if (bar.hidden || !enclMode || !encl || !encl.r){ bar.style.minHeight = ""; bar.__mh = 0; bar.__k = ""; return; }
  const k = encl.edit ? "e" + encl.edit.kind : "n";
  if (bar.__k !== k){ bar.__k = k; bar.__mh = 0; bar.style.minHeight = ""; }
  const h = Math.ceil(bar.getBoundingClientRect().height);
  if (h > (bar.__mh || 0)){ bar.__mh = h; bar.style.minHeight = h + "px"; }
}
function drawEnclBar(){
  /* ===== 段階1・周辺一本化：drawEnclBar（旧連鎖 blk83 → blk77 → blk72動的 → blk66 → blk50 → 本体 を畳み込み） =====
     実行順は元の連鎖通り：本体 → 後段は内側→外側の巻き戻し順（blk50 → blk66 → blk72の結線 → blk77 → blk83）。
     全段とも後段のみで、本体・全ラッパーの戻り値は実質 undefined（blk50 が内側の戻り値を捨てる）ため、
     統合後も戻り値なしで一致する。本体（drawEnclBar0）が例外を投げれば全後段が走らず伝播する点も元の連鎖
     （各ラッパーの apply は try の外）と同じ。
     blk72 の wrap157 は汎用（drawSelBar／drawEnclBar／drawFxBar の3関数に当たる）で、drawEnclBar では連鎖の
     途中（blk66 と blk77 の間）にあった。ただし実コードで確かめた範囲では、結線（bindBar157）より後ろの段は
     どちらもバーのボタンを作らず onclick も書き換えない：blk77 後段は fl177 編集時に [data-et] の行と #ecSt を
     外し見出しを書き換えるだけ、blk83 後段（sync185）は body のクラスとヘッダー高さの同期と drawPlan だけで
     バーには触れない。よって結線が最後段に移っても、残るボタンへの結線・700ms の二重実行ガードの効きは
     変わらない（外されるボタンは元の順序でも結線の直後に外されており、押せる状態にはならない）。
     そのため作業8（drawSelBar）と同じく blk72 は無変更で残し、統合体はその内側の最終段として従来通り包まれる
     （数え方は「静的統合体1本＋blk72 汎用動的1」）。blk50・blk66 の後段は IIFE 局所を使うため旧ラッパー位置に
     HB.__debPost50／HB.__debPost66 として登録だけ残し、blk77 後段は全局しか使わないため原文を取り込み
     （blk77 の旧位置に印 HB.__debSeg77）、blk83 後段は blk83 自身が登録済みの HB.__syncEncl185（94種の1つ）を
     使う。登録・印が無い段は飛ばすため、読み込み途中の呼び出しでも元の連鎖の段階と一致する。 */
  drawEnclBar0(); try { enclBarLock(); } catch(e){} try { ctlArbitrate(); } catch(e){}
  /* --- 後段（内側→外側の巻き戻し順） --- */
  /* CAD-211: 旧 blk50 後段（囲みバーに床仕様の行を足す）は呼ばない。本人の決定で
     「床仕様にする」チップをパネルから廃止したため（床は道具側で先に選んだ内容が
     pendEncl173 経由でそのまま決まる。HB.__debPost50 の登録自体は旧位置に残置）。 */
  if (HB.__debPost66) HB.__debPost66();   /* 旧 blk66 後段：チップのまとめ＋枝分かれバーの置き場＋選びの印 */
  /* （この位置の次が元の連鎖での blk72 の結線。上の判断の通り、統合体では blk72 が最外段として包む） */
  if (HB.__debSeg77){   /* 旧 blk77 後段：床レコード編集時の見た目（原文 verbatim・字下げのみ調整） */
    try {
      if (typeof encl !== "undefined" && encl && encl.edit && encl.edit.fl177){
        var bar = document.getElementById("enclBar");
        if (bar && !bar.hidden){
          var et = bar.querySelector("[data-et]");
          if (et && et.parentElement && et.parentElement !== bar) et.parentElement.remove();
          var stb = bar.querySelector("#ecSt"); if (stb) stb.remove();
          var hd = bar.querySelector(".r1 span");
          if (hd) hd.textContent = encl.edit.flName + "（置いた範囲を直す）";
        }
      }
    } catch(e){}
  }
  try { if (HB.__syncEncl185) HB.__syncEncl185(); } catch(e){}   /* 旧 blk83 後段：囲み寸法編集中は上の項目を閉じる同期 */
}
function closePlaceActions24(){
  $("placeActions24")?.remove();
  $("contextPoint24")?.remove();
}
function showPlaceActions(at,exactHost){
  if (typeof enclMode !== "undefined" && enclMode && typeof encl !== "undefined" && encl && encl.r) return false;
  if (HB.__nbtut || !HB.__pageM || !S.edges || (!exactHost && HB.__armedAny?.())) return false;
  const near=exactHost ? {h:exactHost,...segDist(at,...hostSeg(exactHost))} : nearestHost(at);
  const distance=near && wallTapPx175(at,near.h,near.t);
  const onOutside=near?.h.t==="e" && distance!=null && distance<=18;
  const room=onOutside ? null : roomAt(...at);
  if (!onOutside && !room) return false;
  sel=null;
  HB.__closeRoom176?.();
  const roomName=room ? roomDispNm366(room) || "部屋" : "";
  drawPlan();
  const panel=document.createElement("section");
  panel.id="placeActions24";
  panel.className="partitionDoorActions";
  const title=document.createElement("strong");
  title.textContent=onOutside ? "外周の壁" : roomName;
  const row=document.createElement("div");
  row.className="partitionDoorRow";
  const actions=document.createElement("div");
  actions.className="contextActionGrid";
  actions.hidden=true;
  const close=()=>{panel.remove();$("contextPoint24")?.remove();};
  const button=(label,action)=>{
    const b=document.createElement("button");
    b.type="button";
    b.textContent=label;
    b.onclick=action;
    return b;
  };
  const choice=(key,label,action)=>{
    const b=button(label,action);
    b.dataset.choice=key;
    actions.appendChild(b);
    return b;
  };
  if(onOutside){
    const place=kind=>{
      const count=S.sashes.length;
      addStdOpening(kind,{host:near.h,at});
      if (S.sashes.length>count) close();
    };
    row.append(button("＋ 窓・サッシ",()=>{actions.hidden=!actions.hidden;}),button("打ち合わせメモ",()=>editMeetingNote25(S.edges[near.h.i])));
    if(S.edges[near.h.i].meetingPending) row.append(button("詳細を確定",()=>{pushUndo();delete S.edges[near.h.i].meetingPending;close();save();drawPlan();}));
    choice("win","腰窓",()=>place("winK"));
    choice("small","小窓",()=>place("winS"));
    choice("sweep","掃き出し窓",()=>place("winH"));
    choice("fixed","FIX窓",()=>place("winF"));
    choice("gen","玄関ドア",()=>place("genS"));
    choice("back","勝手口",()=>place("genD"));
  } else {
    const chooseFloor=()=>{
      close(); HB.__setStep399("floor"); window.__rad381.activate("floor"); HB.__openRoomContext24?.(at);
    };
    row.append(button("この部屋に置く",()=>{actions.hidden=!actions.hidden;}),button("床を選ぶ",chooseFloor),button("部屋名",()=>roomNameSheet(room)));
    const place=k=>{
      close();
      HB.__contextEquip24?.(k,at);
    };
    for(const k of contextRoomEquipment(roomName)) choice(k,TKN[k],()=>place(k));
    for(const [key,label] of [["mizu","水まわり一覧"],["light","電気・照明"],["etc","造作・その他"],["furn","家具"]]){
      choice(key,label,()=>{
        close(); HB.__setStep399("put"); document.body.classList.remove("ux-sheet-off");
        window.__rad381.activate(key==="furn" ? "mizu" : key);
        if(key==="furn") requestAnimationFrame(()=>$("chips434")?.querySelector('[data-w="furn"]')?.click());
      });
    }
  }
  const status=document.createElement("p");
  status.hidden=true;
  status.setAttribute("aria-live","polite");
  row.append(button("🎤",()=>HB.__contextVoice24?.(message=>{
    if(!panel.isConnected) return;
    status.hidden=false;
    status.textContent=message.status;
    if(!message.text) return;
    const key=contextPlaceVoice(message.text,onOutside);
    if(key==="floor"){ row.children[1].classList.add("voiceMatch"); return; }
    if(key && !onOutside && TKN[key] && !actions.querySelector(`[data-choice="${key}"]`)) choice(key,TKN[key],()=>{close();HB.__contextEquip24?.(key,at);});
    actions.hidden=false;
    const target=actions.querySelector(`[data-choice="${key}"]`);
    actions.querySelectorAll("button").forEach(b=>b.classList.toggle("voiceMatch",b===target));
    if(target) target.focus({preventScroll:true});
  })),button("閉じる",close));
  panel.append(title,row,actions,status);
  const tray=$("oak556"); if(tray?.parentNode) tray.before(panel); else $("stM").append(panel);
  const svg=$("plan"), t=HB.__planT;
  if(svg && t){
    const point=document.createElementNS("http://www.w3.org/2000/svg","circle");
    point.id="contextPoint24";
    point.setAttribute("cx",at[0]*t.s+t.ox);
    point.setAttribute("cy",at[1]*t.s+t.oy);
    point.setAttribute("r",5);
    point.setAttribute("fill","#a76a26");
    point.setAttribute("stroke","#fff");
    point.setAttribute("pointer-events","none");
    svg.appendChild(point);
  }
  return true;
}
function contextRoomEquipment(name){
  if (/トイレ|便所/.test(name)) return ["wc","tearai"];
  if (/洗面|脱衣/.test(name)) return ["senmen","senpan","tearai"];
  if (/浴室|風呂/.test(name)) return ["bath"];
  if (/台所|キッチン|LDK/i.test(name)) return ["kitchen","counter"];
  if (/玄関/.test(name)) return ["geta"];
  if (/収納|クローゼット/.test(name)) return ["makura","chudan"];
  return [];
}
function contextPlaceVoice(text, outside){
  const spoken=text.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
  const commands=outside ? [
    [/勝手口|かってぐち/,"back"],[/玄関|げんかん|どあ/,"gen"],[/掃き出|はきだし/,"sweep"],
    [/小窓|こまど/,"small"],[/FIX|ふぃっくす/i,"fixed"],[/窓|まど|さっし/,"win"]
  ] : [
    [/床|ゆか|ふろーりんぐ/,"floor"],[/風呂|ふろ|浴槽|よくそう/,"bath"],[/トイレ|といれ|便器|べんき/,"wc"],
    [/洗面|せんめん/,"senmen"],[/洗濯機ぱん|せんたくきぱん/,"senpan"],[/洗濯機|せんたくき/,"furn"],[/台所|きっちん/,"kitchen"],
    [/照明|しょうめい|こんせんと|電気/,"light"],[/家具|かぐ/,"furn"],[/水まわり|設備|せつび/,"mizu"]
  ];
  return commands.find(([pattern])=>pattern.test(spoken))?.[1] || "";
}
function renderContextEdit24(){
  const bar=$("selBar");
  if(!bar) return;
  bar.classList.remove("contextCompact24");
  bar.querySelector(".contextEdit24")?.remove();
  if(bar.hidden || !sel) return;
  closePlaceActions24();
  const header=bar.querySelector(".r1b"), row=bar.querySelector(".meetingStatus");
  if(header && row){
    const note=row.querySelector("button[data-cad606-note]");
    if(note){
      if(header.querySelector("button[data-cad606-note]")) note.remove();
      else header.prepend(note);
    }
    const notes=header.querySelectorAll("button[data-cad606-note]");
    for(let ni=1; ni<notes.length; ni++) notes[ni].remove();
  }
  const explanation=bar.querySelector("#selNote576");
  if(header && explanation && !header.querySelector(".cad606help")){
    const help=document.createElement("button"); help.type="button"; help.className="cad606help"; help.textContent="?"; help.setAttribute("aria-label","操作説明"); help.onclick=()=>alert(explanation.textContent); header.prepend(help);
  }
}

function partitionDoorActions(){
  const bar=$("selBar");
  if (!bar || bar.hidden) return;
  const old=bar.querySelector(".partitionDoorActions");
  const wall=sel?.t === "p" ? S.parts2D?.[sel.i] : null;
  const header=bar.querySelector(".r1");
  if (!wall || !header || pState(wall)==="remove"){ old?.remove(); return; }
  if (old) return;
  const selection=sel;
  const section=document.createElement("div");
  section.className="partitionDoorActions";
  section.innerHTML=`<div class="partitionDoorRow">
    <button type="button" data-part-door="door">＋ ドアを付ける</button>
    <button type="button" data-part-door-options aria-expanded="false">種類</button>
    ${HB.__partitionVoice ? '<button type="button" data-part-door-voice aria-label="声でドアを探す">🎤</button>' : ''}
  </div><div class="partitionDoorRow" data-part-door-menu hidden>
    <button type="button" data-part-door="door">片開き</button>
    <button type="button" data-part-door="hiki">片引き</button>
  </div><span class="partitionVoiceStatus" aria-live="polite" hidden></span>`;
  const menu=section.querySelector("[data-part-door-menu]");
  const options=section.querySelector("[data-part-door-options]");
  const setOpen=open=>{menu.hidden=!open;options.setAttribute("aria-expanded",String(open));};
  options.onclick=()=>setOpen(menu.hidden);
  for(const button of section.querySelectorAll("[data-part-door]")){
    button.onclick=()=>{
      if (sel !== selection || S.parts2D?.[selection.i] !== wall) return;
      const host={t:"p",i:selection.i};
      const at=selection.tapMM || [(wall.x1+wall.x2)/2,(wall.y1+wall.y2)/2];
      addStdOpening(button.dataset.partDoor,{host,at});
    };
  }
  const mic=section.querySelector("[data-part-door-voice]");
  if(mic) mic.onclick=()=>HB.__partitionVoice((message, choice)=>{
    if(sel!==selection || !section.isConnected) return;
    const status=section.querySelector(".partitionVoiceStatus");
    status.textContent=message;status.hidden=false;
    if(choice){
      setOpen(true);
      const match=menu.querySelector(`[data-part-door="${choice}"]`);
      menu.querySelectorAll("[data-part-door]").forEach(button=>button.classList.toggle("voiceMatch",button===match));
    }
  });
  header.after(section);
}

function drawSelBar(){
  /* ===== 段階1・心臓部一本化：drawSelBar（旧連鎖 blk68 → blk67 → blk54 → blk46 → blk08 → blk07 → 本体 を畳み込み） =====
     実行順は元の連鎖通り：本体 → 後段は内側→外側の巻き戻し順（blk07 → blk08 → blk46 → blk54 → blk67 → blk68）。本体・全ラッパーとも戻り値は実質 undefined（blk54・67・68 は undefined をそのまま伝播していた）ため、統合後も戻り値なしで一致する。本体（drawSelBar0）が例外を投げた場合は全後段が走らずそのまま伝播する点も元の連鎖と同じ（各ラッパーの apply は try の外にあった）。
     最外側の blk72（wrap157 の動的ラップ）は drawSelBar 専用ではなく drawEnclBar・drawFxBar にも当たる汎用仕組みのため壊さず残してあり、統合体はその内側の最終段として従来通り包まれる（数え方は下の検証メモ通り「静的統合体1本＋blk72 汎用動的1」）。
     IIFE 局所の相方は HB 経由で呼ぶ：blk07 の addBtn は HB.__dsbPost07、blk08 の addHinge は HB.__dsbPost08、blk54 の後段（panSel96 と raf96 を使う）は HB.__dsbPost54、blk67 の後段（roomDimsFor・applyRoomDim を使う）は HB.__dsbPost67 として各ブロックの旧ラッパー位置で登録する。blk46 の upd は作業6で登録済みの HB.__upd46 を使う。blk68 の後段は全局しか使わないため原文をそのまま取り込んだが、読み込み途中の段階（blk68 評価前は段自体が無かった）を再現するため、blk68 の旧位置に立てる印 HB.__dsbSeg68 がある時だけ実行する（いずれも registry の94種には含めない HB 内部専用の口）。
     読み込み途中の呼び出し：blk02 評価中の初期 go(step) → drawPlan() → drawToolsUI() → drawToolsUICore() 末尾の drawSelBar() は、元の連鎖では本体だけが効いていた。blk14 評価末尾の drawToolsUI() 経由では blk07＋blk08 の段までが効いていた。登録がまだ無い段は「まだ無ければ呼ばない／実行しない」形にしてあるため、どちらの段階でも従来通りになる。 */
  /* --- 本体（旧 blk02 本体そのまま） --- */
  drawSelBar0(); try { candBarAdd(); ctlArbitrate(); } catch(e){}
  if (!HB.__nbtut){ renderMeetingSelection(); partitionDoorActions(); }
  /* --- 後段（内側→外側） --- */
  try { if (HB.__dsbPost07) HB.__dsbPost07(); } catch(e){}   /* 旧 blk07（dsb）後段：外のサッシに庇ボタンを足す addBtn（実体は blk07 で登録） */
  try { if (HB.__dsbPost08) HB.__dsbPost08(); } catch(e){}   /* 旧 blk08（dsb2）後段：ドア系に吊元ボタンを足す addHinge（実体は blk08 で登録。addHinge は関数宣言で巻き上げられるため登録位置で参照できる） */
  try { if (HB.__dsbPost308) HB.__dsbPost308(); } catch(e){}   /* CAD-308：片引きに戸袋の向きボタンを足す addTobukuro308（実体は CAD-308 ブロックで登録） */
  try { if (HB.__upd46) HB.__upd46(); } catch(e){}   /* 旧 blk46（_sb）後段：案内文・ボタンの説明の更新（実体 upd は blk46 で登録済みの HB.__upd46 に統一） */
  if (HB.__dsbPost54) HB.__dsbPost54();   /* 旧 blk54（_dsb96）後段：バーの下の余白調整＋rAF で panSel96。元のラッパーでも rAF 行は try の外にあり例外は伝播して外側の後段を止める形だったため、ここも try で包まない（実体は blk54 で登録） */
  if (HB.__dsbPost67) HB.__dsbPost67();   /* 旧 blk67（dsb139）後段：間仕切り選択時のバー書き換え（新築・増築で sbTop/sbNew を消す＋部屋の幅・奥行き行。try は実体側。実体は blk67 で登録） */
  /* --- 旧 blk68（_dsb140）後段：間仕切りバーの左ボタン群の行数調整（原文そのまま。blk68 の印がある時だけ） --- */
  if (HB.__dsbSeg68){
  try {
    if (typeof sel !== "undefined" && sel && sel.t === "p"){
      var bar = document.getElementById("selBar");
      var sbL = bar ? bar.querySelector(".sbL") : null;
      var sbw = bar ? bar.querySelector(".sbw") : null;
      if (sbL){
        var n = sbL.querySelectorAll("button").length;
        sbL.style.gridTemplateColumns = "1fr";
        sbL.style.gridTemplateRows = "repeat(" + Math.max(1, n) + ", 40px)";
        if (sbw) sbw.style.gridTemplateColumns = "132px 1fr 76px";
      }
    }
  } catch(e){}
  }
  /* --- CAD-576（レビュー15件目）：「10mm」とOK/✕の説明の一行をバーの末尾へ常時表示で足す。
     実測（CAD-575）：sbStep は十字キーで1回に動く幅で、押すたび 5→10→100→222.5→455 と切り替わる。
     移動などの変更は押した瞬間に save() され、OK でも✕でも取り消されない（✕は選択をやめて閉じるだけ、
     OK は決定の合図で「決定しました」と出る）。その実態を一行で出す。表示だけの追加で、
     ボタンの動作・操作の流れ・保存は無変更。スタイルは末尾の cad576Sty（専用IDで .hint の全域ルールの対象外）。 --- */
  try {
    var bar576 = document.getElementById("selBar");
    if (bar576 && !bar576.hidden && bar576.querySelector("#sbStep")){
      var txt576 = "矢印で " + selStep + "mm ずつ動きます。「" + selStep + "mm」のボタンで、動く幅を変えられます。変更はその場で保存され、✕で閉じても取り消しにはなりません。";
      var note576 = bar576.querySelector("#selNote576");
      if (!note576){ note576 = document.createElement("div"); note576.id = "selNote576"; bar576.appendChild(note576); }
      if (note576.textContent !== txt576) note576.textContent = txt576;
    }
  } catch(e){}
  if (!HB.__nbtut) renderContextEdit24();
  queuePlanControls25();
}
function drawSelBar0(){
  /* ===== 段階2・画面4前半：drawSelBar0（旧連鎖 blk22 → 本体 を畳み込み） =====
     旧 blk22 ラッパーは振り分けのみ：sel が照明（sel.t === "lt"）ならバーの表示を処理して drawSelBarL(bar) を返し、それ以外は本体へ。振り分け本文は原文 verbatim で冒頭へ取り込み、段の在否は blk22 の旧位置に立てる印 HB.__dsb0Seg22 で判定する（registry の95種には含めない HB 内部専用の印）。drawSelBarL は blk22 のトップレベル関数のため残置・無変更で、統合側からは全局として呼ぶ。
     本体は sel.t === "k" の時に drawSelBarK(bar) の戻り値を返すため無名関数で受け、その戻り値をそのまま返す。本体が例外を投げればそのまま伝播する点も元のまま。 */
  if (HB.__dsb0Seg22){
    if (sel && sel.t === "lt"){
      const bar = $("selBar"); if (!bar) return;
      const on = !!(HB.__pageM && S.lights && S.lights[sel.i]);
      const was = !bar.hidden; bar.hidden = !on; if (!on) holdStop();
      if (was !== on) setTimeout(() => { if (HB.__pageM && !(window.__dpAt338 && Date.now() - window.__dpAt338 < 250)) drawPlan(); }, 0);
      if (!on) return; return drawSelBarL(bar);
    }
  }
  return (function(){
  const bar = $("selBar"); if (!bar) return;
  const on = !!sel && HB.__pageM && ((sel.t === "p" && S.parts2D && S.parts2D[sel.i]) || (sel.t === "o" && S.sashes[sel.i]) || (sel.t === "k" && S.tenken && S.tenken[sel.i]));
  const was = !bar.hidden; bar.hidden = !on; if (!on) holdStop(); if (was !== !!on) setTimeout(() => { if (HB.__pageM && !(window.__dpAt338 && Date.now() - window.__dpAt338 < 250)) drawPlan(); }, 0); if (!on) return;
  if (sel.t === "k") return drawSelBarK(bar);
  const isP = sel.t === "p", q = isP ? S.parts2D[sel.i] : null, sa = isP ? null : S.sashes[sel.i];
  const title = isP ? `間仕切り ${fmtD319(Math.hypot(q.x2 - q.x1, q.y2 - q.y1))}（${q.y1 === q.y2 ? "横" : "縦"}）${document.body.classList.contains("zo472") ? "" : "・" + PST[pState(q)][0]}${partForm292(q) !== "full" ? "・" + PFN292[partForm292(q)] : ""}　${q.y1 === q.y2 ? "上から" + fmtDR319(q.y1 - bbox().y0) : "左から" + fmtDR319(q.x1 - bbox().x0)}` : `${sel.i + 1}番 ${sashLabel(sa)}（${fmtD319(sa.w)}）${document.body.classList.contains("zo472") ? "" : "・" + SST[sState(sa)][0]}　壁の端から${fmtDR319(sa.pos)} ▸`;
  // 十字キーを押している間はボタンを作り直さない（指を離したのが届かなくなるため）
  if (HOLD.dir && bar.dataset.k === sel.t + sel.i && bar.firstElementChild){ const t = bar.querySelector(".r1 > span"); if (t) t.textContent = title; return; }
  bar.dataset.k = sel.t + sel.i;
  // 左：あまり使わない操作　真ん中：十字キー（真ん中で回転）　右：戻す・消す
  const okTxt217 = (!isP && HB.__put && (HB.__put.g === "door" || HB.__put.g === "win" || HB.__put.g === "gen")) ? "終了" : "OK";   /* CAD-217：ドア・窓の配置の流れの中では終わるボタンは「終了」 */
  bar.innerHTML = `<div class="r1"><span>${title}</span><span class="r1b"><button id="sbOk" type="button" style="background:#2563B0;color:#fff;border-color:#2563B0;min-width:72px;min-height:36px;font-size:15px">${okTxt217}</button><button id="sbDel" class="del" type="button">消す</button><button id="sbClose" type="button" aria-label="選択をやめる">✕</button></span></div>
    <div class="sbw"><div class="sbL${isP ? "" : " o"}">${isP
      ? `<button id="sbLen" type="button">長さ寸法</button><button id="sbFit" type="button">壁まで伸ばす</button>${partWarn372(q) ? `<button id="sbAlign372" type="button" style="color:#C62828;font-weight:800">そろえる</button>` : ""}${pState(q) === "remove" ? `<button id="sbBeam" type="button" style="white-space:normal;line-height:1.15;font-size:11px;color:${beamOn(q) ? "#C62828" : "var(--sub)"}">梁補強 ${beamOn(q) ? (q.beam == null ? "要確認 " : "") + fmtD319(beamLen(q)) + "×" + fmtD319(beamH(q)) : "なし"} ▸</button><button id="sbForm292" type="button">形：${PFN292[partForm292(q)]}</button>` : `<button id="sbForm292" type="button">形：${PFN292[partForm292(q)]}</button>`}<button id="sbNew" type="button" style="color:${pState(q) === "remove" ? "#2563B0" : PST[pState(q)][1]}">${pState(q) === "remove" ? "既存に戻す" : PST[pState(q)][0] + " ▸"}</button>`
      : `<button id="sbStep" class="stp" type="button">${selStep}mm</button><button id="sbSt" type="button" style="color:${SST[sState(sa)][1]}">${SST[sState(sa)][0]} ▸</button><button id="sbSize" type="button">大きさ・種類</button>`}</div>
    <div class="dpad"><button class="ar" data-ar="0,-1" type="button" aria-label="上へ" style="grid-area:1/2">▲</button><button class="ar" data-ar="-1,0" type="button" aria-label="左へ" style="grid-area:2/1">◀</button><button class="ar" data-ar="1,0" type="button" aria-label="右へ" style="grid-area:2/3">▶</button><button class="ar" data-ar="0,1" type="button" aria-label="下へ" style="grid-area:3/2">▼</button>${isP ? `<button id="sbRot" class="rot" type="button">⟳<small>90°</small></button>` : `<button id="sbFlip" class="rot" type="button">⟳<small>向き</small></button>`}</div>
    <div class="sbR">${isP ? `<button id="sbStep" class="stp" type="button">${selStep}mm</button>` : "<span></span>"}<button id="sbUndo" type="button">↶<small>戻す</small></button></div></div>`;
  $("sbUndo").onclick = () => $("undoBtn").click();
  $("sbClose").onclick = () => { sel = null; drawPlan(); }; if ($("sbOk")) $("sbOk").onclick = () => { sel = null; HB.__put = null; HB.__sashAct = null; try { ltTool = null; } catch(er){} try { drawToolsUI(); } catch(er){} drawPlan(); toast(okTxt217 === "終了" ? "終了しました" : "決定しました"); };
if (!isP){ const tt = bar.querySelector(".r1 > span"); if (tt){ tt.style.cssText += ";text-decoration:underline dotted;cursor:pointer"; tt.onclick = () => changeSheet(sel.i); } }
  $("sbStep").onclick = () => { selStep = selStep === 5 ? 10 : selStep === 10 ? 100 : selStep === 100 ? 222.5 : selStep === 222.5 ? 455 : 5; drawSelBar(); };
  const nudge = (dir, first) => { if (first){ pushUndo(); HOLD.lock = false; } else if (HOLD.lock) return; const [ax, ay] = dir.split(",").map(Number);
    if (isP) movePart(q, ...alignStopP(q, ax * selStep, ay * selStep));
    else { const seg = hostSeg(sa.host); const L = seg ? Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]) || 1 : 1; const u = seg ? [(seg[1][0] - seg[0][0]) / L, (seg[1][1] - seg[0][1]) / L] : [1, 0];
      const along = ax * u[0] + ay * u[1];
      if (Math.abs(along) > 0.5) sa.pos = Math.max(0, Math.min(L - sa.w, sa.pos + alignStopS(sa, L, u, Math.sign(along) * selStep)));
      else moveOpening(sa, ax * Math.max(selStep, 455), ay * Math.max(selStep, 455)); }
    save(); drawPlan(); };
  // 押した瞬間に1回動き、押しっぱなしで連続して動く
  bar.querySelectorAll("[data-ar]").forEach(b => {
    if (b.dataset.ar === HOLD.dir) b.classList.add("on");
    b.addEventListener("pointerdown", e => { e.preventDefault(); holdStop(); HOLD.dir = b.dataset.ar; const k = sel.t + sel.i; nudge(HOLD.dir, true);
      const t0 = Date.now(); HOLD.t1 = setTimeout(() => { HOLD.t2 = setInterval(() => { if (!sel || sel.t + sel.i !== k || $("selBar").hidden || Date.now() - t0 > 6000) return holdStop(); nudge(HOLD.dir, false); }, 110); }, 400); });
    // スマホでは指を離した瞬間の知らせが「押したボタン」にしか届かないので、ボタン自身でも止める
    ["pointerup", "pointercancel", "touchend", "touchcancel"].forEach(ev => b.addEventListener(ev, holdStop));
    b.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " "){ e.preventDefault(); nudge(b.dataset.ar, true); } });
  });
  $("sbDel").onclick = () => { pushUndo(); if (isP) delPart(sel.i); else { S.sashes.splice(sel.i, 1); save(); } sel = null; drawPlan(); };
  if (isP){
    $("sbRot").onclick = () => { pushUndo(); const o148 = {x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2}; const cx = (q.x1 + q.x2) / 2, cy = (q.y1 + q.y2) / 2, L = Math.hypot(q.x2 - q.x1, q.y2 - q.y1), r5 = v => Math.round(v / 5) * 5;
      if (q.y1 === q.y2){ q.x1 = q.x2 = r5(cx); q.y1 = r5(cy - L / 2); q.y2 = q.y1 + L; } else { q.y1 = q.y2 = r5(cy); q.x1 = r5(cx - L / 2); q.x2 = q.x1 + L; }
      movePart(q, 0, 0); try { if (HB.__g148 && !HB.__g148.seg(q) && HB.__g148.seg(o148)){ q.x1 = o148.x1; q.y1 = o148.y1; q.x2 = o148.x2; q.y2 = o148.y2; } } catch(e){} save(); drawPlan(); };
    $("sbLen").onclick = () => openPad({title: "間仕切りの長さ", value: Math.round(Math.hypot(q.x2 - q.x1, q.y2 - q.y1)), extra: [455, 910, 1820, 2730, 3640].map(v => ({label: fmt(v), fn: () => { closePad(); pushUndo(); setLen(q, v); save(); drawPlan(); }})), done: v => { if (v){ pushUndo(); setLen(q, v); save(); drawPlan(); } }});
    $("sbFit").onclick = () => { pushUndo(); const o148 = {x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2}; if (q.y1 === q.y2){ q.x1 = extendTo(q, false, -1); q.x2 = extendTo(q, false, 1); } else { q.y1 = extendTo(q, true, -1); q.y2 = extendTo(q, true, 1); } try { if (HB.__g148 && !HB.__g148.seg(q) && HB.__g148.seg(o148)){ q.x1 = o148.x1; q.y1 = o148.y1; q.x2 = o148.x2; q.y2 = o148.y2; } } catch(e){} save(); drawPlan(); };
    if ($("sbAlign372")) $("sbAlign372").onclick = () => { pushUndo(); const o148c = {x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2}; if (alignPart372(q)){ let ok372 = true; try { if (HB.__g148 && !HB.__g148.seg(q) && HB.__g148.seg(o148c)){ q.x1 = o148c.x1; q.y1 = o148c.y1; q.x2 = o148c.x2; q.y2 = o148c.y2; ok372 = false; } } catch(e){} save(); drawPlan(); if (ok372) toast("そろえました"); } };   /* CAD-372：突き抜け・すき間を0にする */
    if ($("sbForm292")) $("sbForm292").onclick = () => partFormSheet292(sel.i);   /* CAD-292：間仕切りの形の選択シート（旧「高さ寸法」＝sbTop の置き換え。垂れ壁の別記録への変換は置く道具の垂れ壁モードが担う） */
    $("sbNew").onclick = () => { pushUndo(); setPState(q, (S.mode === "zo" ? {keep: "new", new: "keep", remove: "keep"} : {keep: "new", new: "remove", remove: "keep"})[pState(q)]); save(); drawPlan(); if (beamNeed(q) && q.beam == null) beamAsk(q); };
    if ($("sbBeam")) $("sbBeam").onclick = () => beamAsk(q);
  } else {
    $("sbFlip").onclick = () => { pushUndo(); sa.flip = (sa.flip || 0) ^ 1; save(); drawPlan(); };
if ($("sbHinge")) $("sbHinge").onclick = () => { pushUndo(); sa.flip = (sa.flip || 0) ^ 2; save(); drawPlan(); };
    if ($("sbSize")) $("sbSize").onclick = () => changeSheet(sel.i);
    $("sbSt").onclick = () => { pushUndo(); sa.st = nextSState(sa); save(); drawPlan(); toast(sa.st === "keep" ? "既存のまま（見積に入りません）" : sa.st === "waku" ? "既存の窓・窓枠だけ交換にしました" : sa.st === "ip" ? "インプラス（内窓）にしました" : sa.st === "fusuma" ? `襖 張替え（${sPanels(sa) * sa.n}枚）にしました` : sa.st === "shoji" ? `障子 張替え（${sPanels(sa) * sa.n}枚）にしました` : "新設にしました"); };
  }
  })();
}
function setLen(q, L){
  if (q.y1 === q.y2) q.x2 = q.x1 + L; else q.y2 = q.y1 + L;
  // CAD-135: 伸ばした端は、固定端から見て最初に当たる壁・間仕切りで止める
  // (従来は bbox までの movePart クランプだけで、途中の間仕切りを突き抜けた)。
  var horiz = q.y1 === q.y2, P = pts();
  var segs = P.map(function(a, i){ return [a, P[(i + 1) % P.length]]; })
    .concat((S.parts2D || []).filter(function(z){ return z !== q; }).map(function(z){ return [[z.x1, z.y1], [z.x2, z.y2]]; }));
  segs.forEach(function(sg){
    var a = sg[0], c = sg[1];
    if (horiz && Math.abs(a[0] - c[0]) < 1 && q.y1 >= Math.min(a[1], c[1]) - 1 && q.y1 <= Math.max(a[1], c[1]) + 1){
      if (q.x2 > q.x1 && a[0] > q.x1 && a[0] < q.x2) q.x2 = a[0];
      else if (q.x2 < q.x1 && a[0] < q.x1 && a[0] > q.x2) q.x2 = a[0];
    }
    if (!horiz && Math.abs(a[1] - c[1]) < 1 && q.x1 >= Math.min(a[0], c[0]) - 1 && q.x1 <= Math.max(a[0], c[0]) + 1){
      if (q.y2 > q.y1 && a[1] > q.y1 && a[1] < q.y2) q.y2 = a[1];
      else if (q.y2 < q.y1 && a[1] < q.y1 && a[1] > q.y2) q.y2 = a[1];
    }
  });
  movePart(q, 0, 0);
}

function delPart(i){ S.sashes = S.sashes.filter(sa => !(sa.host && sa.host.t === "p" && sa.host.i === i)).map(sa => { if (sa.host && sa.host.t === "p" && sa.host.i > i) sa.host.i--; return sa; }); S.parts2D.splice(i, 1); save(); }
$("listBtn").addEventListener("click", () => { drawToolsUI(); $("mbox").innerHTML = ""; $("mbox").appendChild($("drawnList")); $("drawnList").hidden = false; $("modal").hidden = false; const close = () => { $("modal").hidden = true; $("drawnList").hidden = true; $("stM").appendChild($("drawnList")); }; $("dlClose").onclick = close; $("drawnList").querySelectorAll("button").forEach(b => { if (b.id !== "dlClose"){ const f = b.onclick; b.onclick = () => { close(); f && f(); }; } }); });
/* CAD-216: ②間取りの ＋・－・全体 ボタンは廃止（拡大はピンチだけ）。ボタンの配線も撤去 */
$("slotM").addEventListener("scroll", () => {}, {passive: true});
