
/* CAD-119: 平面図モード（段階1・描き直し：帯は矩形で描き角は全部直角、印は帯に収まる四角、白黒のみ）
   完成図（⑥）の画面に「立体・室内図／平面図」の切り替えを足す。平面図は見る専用で、
   編集は従来の画面のまま。壁は二重線、寸法は区間＋合計の2段（下・右は区間のみ）、
   ドアは扉の線と円弧、窓は種類ごとの記号、部屋名＋帖数、北マーク（S.north）を描く。
   「柱・間柱を表示」では、見積（calc00）と同じ数え方で位置を出し、印の本数を見積と一致させる。 */
(function(){
  "use strict";
  const $id = id => document.getElementById(id);
  let pvStructOn = true;   /* CAD-271 B9: 柱・間柱は最初から薄く出す（切替ボタンは従来通り） */
  const pvIsOn = () => { const st = $id("st6"); return !!(st && st.classList.contains("pvOn")); };
  const pvMix = () => S.mabaKata === "mix";
  const r2 = v => Math.round(v * 100) / 100;
  const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

  /* ===== 柱・間柱の位置と本数（calc00 の数え方をそのまま写す） ===== */
  function pvFrame(){
    const b = bbox(), F6 = framePos();
    // CAD-209: 印は全モード共通で「見積で数えている柱・間柱」だけ（本人の決定 2026-11-13）。
    // どう拾っているかを目で確かめるための表示なので、数えていない物は出さない。
    // zo は従来通り全部。rf は新設間仕切りだけ（見積の partNewRows が数える分。既存の家の
    // 柱・間柱は見積に入らないので出さない）。pt は見積が柱・間柱を数えないので無し。
    // 切り分けは framePos が付けた k（f=外壁まわり／p=新設間仕切り）を使う。
    const cntK = q => q.op ? false : (S.mode === "zo" ? true : S.mode === "rf" ? q.k === "p" : false);   /* CAD-292: 開放の間仕切りの柱・間柱は数えていないので描かない */
    const posts = F6.posts.filter(cntK).map(q => ({x: q.x, y: q.y}));
    const studs = F6.studs.filter(cntK).map(q => ({x: q.x, y: q.y, thick: q.thick, ux: q.ux, uy: q.uy}));
    // CAD-161: 開口まわりの短い間柱も、間柱として同じ細長い長方形で描く（位置は下・上で同じ1か所）
    { const seenOp = new Set(); (F6.opStuds || []).forEach(q => { if (!cntK(q)) return; const kk = Math.round(q.x * 2) + "," + Math.round(q.y * 2); if (seenOp.has(kk)) return; seenOp.add(kk); studs.push({x: q.x, y: q.y, thick: q.thick, ux: q.ux, uy: q.uy}); }); }
    let intN = 0, two = false;
    try {
      if (S.mode === "zo"){
        const R = roof(); two = !!R.two;
        /* CAD-344：内部の柱は「支持ライン×間仕切り」の交点だけ（intPostList が正本）。
           以前の等分格子＋近くの交点へ寄せる方式は、交点が無い・遠い所で格子点の
           まま部屋の真ん中に柱が残った（本人の指摘）。 */
        const ipl = intPostList(); intN = ipl.n;
        ipl.list.forEach(p => posts.push({x: p.x, y: p.y, interior: true}));
      }
    } catch(e){}
    const zo = S.mode === "zo", rf = S.mode === "rf";
    return {posts, studs, cols: zo ? F6.frameN + F6.partPostN + intN : rf ? F6.partPostN : 0, frameCols: zo ? F6.frameN : 0, corners: S.edges.length, intN: zo ? intN : 0, studN: zo ? F6.studN : rf ? F6.partStudN : 0, thick: zo ? F6.thick : rf ? F6.partThick : 0, thin: zo ? F6.thin : rf ? F6.partThin : 0, partN: zo ? F6.partPostN : 0, partStudN: zo ? F6.partStudN : 0, partThick: zo ? F6.partThick : 0, partThin: zo ? F6.partThin : 0, opN: zo ? (F6.opDnN || 0) + (F6.opUpN || 0) : 0, opDn: zo ? F6.opDnN || 0 : 0, opUp: zo ? F6.opUpN || 0 : 0, opPos: zo ? F6.opPosN || 0 : 0, two: zo ? two : false, cnt: posts.length + studs.length};
  }

  /* ===== 寸法線 ===== */
  function pvDims(P, s, b, mL, mT){
    const p = pts(), C = "#111";
    const xL = mL, xR = mL + b.w * s, yT = mT, yB = mT + b.h * s;
    let g = "";
    const tick = (x, y) => `<line x1="${x - 3}" y1="${y + 3}" x2="${x + 3}" y2="${y - 3}" stroke="${C}" stroke-width="1"/>`;
    const sideSpans = (horiz, fixed) => {
      const set = new Set(), ivs = [];
      S.edges.forEach((e, i) => {
        const a = p[i], c = p[(i + 1) % p.length];
        const on = horiz ? (Math.abs(a[1] - fixed) < 0.5 && Math.abs(c[1] - fixed) < 0.5) : (Math.abs(a[0] - fixed) < 0.5 && Math.abs(c[0] - fixed) < 0.5);
        if (!on) return;
        const a1 = horiz ? a[0] : a[1], c1 = horiz ? c[0] : c[1];
        ivs.push([Math.min(a1, c1), Math.max(a1, c1)]);
        set.add(Math.round(a1 * 10) / 10); set.add(Math.round(c1 * 10) / 10);
        const L = Math.abs(c1 - a1); if (L < 1) return;
        /* CAD-410：寸法の区切りは、その辺に実際に立つ柱の位置（柱割り）。等分（例 1,668）ではなく見積・伏図と同じ柱 */
        let pf410 = null; try { pf410 = (framePos().posts || []).filter(q => q.k === "f"); } catch(e){}
        if (pf410 && pf410.length){ const lo = Math.min(a1, c1), hi = Math.max(a1, c1); pf410.forEach(q => { const along = horiz ? q.x : q.y, off = horiz ? q.y : q.x; if (Math.abs(off - fixed) < 1 && along > lo + 1 && along < hi - 1) set.add(Math.round(along * 10) / 10); }); }
        else { const seg = Math.ceil(L / S.colP - 1e-9), segL = L / seg, dir = Math.sign(c1 - a1) || 1; for (let s2 = 1; s2 < seg; s2++) set.add(Math.round((a1 + dir * segL * s2) * 10) / 10); }
      });
      let xs = [...set].sort((x, y) => x - y); const spans = [];
      /* CAD-410：450mmより近い区切りはまとめる（数字が重ならない様に）。辺の端は必ず残す */
      { const ends = new Set(); ivs.forEach(([u, v]) => { ends.add(Math.round(u * 10) / 10); ends.add(Math.round(v * 10) / 10); }); const kept = [];
        xs.forEach(v => { const last = kept[kept.length - 1]; if (last === undefined || v - last >= 450){ kept.push(v); return; } if (ends.has(v)){ if (!ends.has(last)) kept[kept.length - 1] = v; else kept.push(v); } }); xs = kept; }
      for (let i = 0; i + 1 < xs.length; i++){ const mid = (xs[i] + xs[i + 1]) / 2; if (ivs.some(([u, v]) => mid >= u - 0.5 && mid <= v + 0.5)) spans.push([xs[i], xs[i + 1]]); }
      return {xs, spans};
    };
    const hSide = (fixed, lineY, numDy, withTotal, totY) => {
      const {xs, spans} = sideSpans(true, fixed), top = fixed === b.y0;
      let h = "";
      const extY = (withTotal ? totY : lineY) + (top ? -5 : 5);
      xs.forEach(v => { const x = mL + (v - b.x0) * s; h += `<line x1="${x}" y1="${top ? yT - 4 : yB + 4}" x2="${x}" y2="${extY}" stroke="${C}" stroke-width="0.7"/>`; });
      spans.forEach(([v0, v1]) => {
        const xa = mL + (v0 - b.x0) * s, xb = mL + (v1 - b.x0) * s;
        h += `<line x1="${xa}" y1="${lineY}" x2="${xb}" y2="${lineY}" stroke="${C}" stroke-width="1"/>`;
        h += `<text x="${(xa + xb) / 2}" y="${lineY + numDy}" text-anchor="middle" style="font-size:9.5px;fill:#111">${fmtD319(v1 - v0)}</text>`;
      });
      xs.forEach(v => { h += tick(mL + (v - b.x0) * s, lineY); });
      if (withTotal) h += `<line x1="${xL}" y1="${totY}" x2="${xR}" y2="${totY}" stroke="${C}" stroke-width="1"/>` + tick(xL, totY) + tick(xR, totY) + `<text x="${(xL + xR) / 2}" y="${totY - 4}" text-anchor="middle" style="font-size:11px;font-weight:700;fill:#111">${fmtD319(b.w)}</text>`;
      return h;
    };
    const vSide = (fixed, lineX, withTotal, totX) => {
      const {xs, spans} = sideSpans(false, fixed), left = fixed === b.x0;
      let h = "";
      xs.forEach(v => { const y = mT + (v - b.y0) * s; h += `<line x1="${left ? xL - 4 : xR + 4}" y1="${y}" x2="${(withTotal ? totX : lineX) + (left ? -5 : 5)}" y2="${y}" stroke="${C}" stroke-width="0.7"/>`; });
      spans.forEach(([v0, v1]) => {
        const ya = mT + (v0 - b.y0) * s, yb = mT + (v1 - b.y0) * s, tx = left ? lineX - 4 : lineX + 13;
        h += `<line x1="${lineX}" y1="${ya}" x2="${lineX}" y2="${yb}" stroke="${C}" stroke-width="1"/>`;
        h += `<text transform="rotate(-90 ${tx} ${(ya + yb) / 2})" x="${tx}" y="${(ya + yb) / 2}" text-anchor="middle" style="font-size:9.5px;fill:#111">${fmtD319(v1 - v0)}</text>`;
      });
      xs.forEach(v => { h += tick(lineX, mT + (v - b.y0) * s); });
      if (withTotal) h += `<line x1="${totX}" y1="${yT}" x2="${totX}" y2="${yB}" stroke="${C}" stroke-width="1"/>` + tick(totX, yT) + tick(totX, yB) + `<text transform="rotate(-90 ${totX - 5} ${(yT + yB) / 2})" x="${totX - 5}" y="${(yT + yB) / 2}" text-anchor="middle" style="font-size:11px;font-weight:700;fill:#111">${fmtD319(b.h)}</text>`;
      return h;
    };
    g += hSide(b.y0, yT - 26, -4, true, yT - 50);
    g += hSide(b.y1, yB + 26, 12, false, 0);
    g += vSide(b.x0, xL - 26, true, xL - 50);
    g += vSide(b.x1, xR + 26, false, 0);
    /* 外形の極端な辺に乗らない辺（入隅など）は、その辺の外側に単独で寸法を出す */
    const onExtreme = i => { const a = p[i], c = p[(i + 1) % p.length];
      return [b.y0, b.y1].some(fy => Math.abs(a[1] - fy) < 0.5 && Math.abs(c[1] - fy) < 0.5) || [b.x0, b.x1].some(fx => Math.abs(a[0] - fx) < 0.5 && Math.abs(c[0] - fx) < 0.5); };
    const placed = [], singles = [];
    S.edges.forEach((e, i) => {
      if (onExtreme(i) || !(e.v >= 200)) return;
      const a = p[i], c = p[(i + 1) % p.length], mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
      const Lh = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      let nx = (c[1] - a[1]) / Lh, ny = -(c[0] - a[0]) / Lh;
      if (inside([mid[0] + nx * 10, mid[1] + ny * 10], p)){ nx = -nx; ny = -ny; }
      const off = 24 / s, offT = 40 / s;
      const A2 = P([a[0] + nx * off, a[1] + ny * off]), B2 = P([c[0] + nx * off, c[1] + ny * off]);
      const TP = P([mid[0] + nx * offT, mid[1] + ny * offT]);
      const horiz = Math.abs(c[1] - a[1]) < 0.5;
      g += `<line x1="${A2[0]}" y1="${A2[1]}" x2="${B2[0]}" y2="${B2[1]}" stroke="${C}" stroke-width="1"/>` + tick(A2[0], A2[1]) + tick(B2[0], B2[1]);
      /* 寸法線そのものも障害物として登録し、数字は後でまとめて置く */
      placed.push([(A2[0] + B2[0]) / 2, (A2[1] + B2[1]) / 2, Math.abs(B2[0] - A2[0]) || 2, Math.abs(B2[1] - A2[1]) || 2]);
      singles.push({e, TP, horiz, ny});
    });
    /* CAD-360：壁帯（外周・間仕切り、pvWalls が描く帯と同じ物差し）も障害物として
       登録する。入隅の寸法数字が、ずらし先で壁の上に乗ってしまう事があったため。
       数字そのもの・ずらしの仕組みは変えない。 */
    const bandO360 = Math.max(8, 165 * s), bandP360 = Math.max(6.5, 120 * s);
    const wallBox360 = (a, c, half) => { const A = P(a), C2 = P(c); placed.push([(A[0] + C2[0]) / 2, (A[1] + C2[1]) / 2, Math.abs(C2[0] - A[0]) + half * 2, Math.abs(C2[1] - A[1]) + half * 2]); };
    for (let i2 = 0; i2 < p.length; i2++){ if (i2 !== S.noWall) wallBox360(p[i2], p[(i2 + 1) % p.length], bandO360 / 2); }
    (S.parts2D || []).forEach(q => {
      if (pState(q) === "remove" || partForm292(q) === "open") return;
      const Lh = Math.hypot(q.x2 - q.x1, q.y2 - q.y1); if (Lh < 30) return;
      const ux = (q.x2 - q.x1) / Lh, uy = (q.y2 - q.y1) / Lh, ext = 40;
      wallBox360([q.x1 - ux * ext, q.y1 - uy * ext], [q.x2 + ux * ext, q.y2 + uy * ext], bandP360 / 2);
    });
    (S.wallLines || []).forEach(w => { if (Math.hypot(w.x2 - w.x1, w.y2 - w.y1) >= 30) wallBox360([w.x1, w.y1], [w.x2, w.y2], bandP360 / 2); });
    singles.forEach(({e, TP, horiz, ny}) => {
      /* 数字が他の寸法線・数字と重なる時は、辺に沿ってずらす */
      const tw = dimTxtW319(fmtD319(e.v)) * 5.8 + 6, bw = horiz ? tw : 12, bh = horiz ? 12 : tw;
      let tx = TP[0], ty = horiz ? TP[1] + (ny > 0 ? 11 : -4) : TP[1];
      for (let k = 0; k < 5; k++){
        const cx = tx, cy = horiz ? ty - 3.5 : ty;
        if (!placed.some(bx => Math.abs(bx[0] - cx) < (bx[2] + bw) / 2 + 2 && Math.abs(bx[1] - cy) < (bx[3] + bh) / 2 + 2)) break;
        const d = 15 * (Math.floor(k / 2) + 1) * (k % 2 ? -1 : 1);
        if (horiz) tx = TP[0] + d; else ty = TP[1] + d;
      }
      placed.push([tx, horiz ? ty - 3.5 : ty, bw, bh]);
      g += horiz ? `<text x="${tx}" y="${ty}" text-anchor="middle" style="font-size:9.5px;fill:#111">${fmtD319(e.v)}</text>`
                 : `<text transform="rotate(-90 ${tx} ${ty})" x="${tx}" y="${ty}" text-anchor="middle" style="font-size:9.5px;fill:#111">${fmtD319(e.v)}</text>`;
    });
    return g;
  }

  /* ===== 壁（二重線） ===== */
  function pvBandPts(P, a, c, half){
    const A = P(a), C = P(c), dx = C[0] - A[0], dy = C[1] - A[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * half, ny = dx / L * half;
    return `${r2(A[0] + nx)},${r2(A[1] + ny)} ${r2(C[0] + nx)},${r2(C[1] + ny)} ${r2(C[0] - nx)},${r2(C[1] - ny)} ${r2(A[0] - nx)},${r2(A[1] - ny)}`;
  }
  function pvWalls(P, bandO, bandP){
    const p = pts(), lwO = 1.7, lwP = 1.3;
    let black = "", white = "";
    const partSegs = [], fkSegs385 = [];   /* CAD-385: ふかし壁は帯の片側に 90mm 分の帯を足す */
    const v1115 = window.__rfv1115, red1115 = [];   /* CAD-1115：改修前＝今ある壁（撤去する壁も描く・新しい壁は描かない）／改修後＝新しい壁は朱、撤去する壁は朱の破線 */
    (S.parts2D || []).forEach(q => {
      const st1115 = pState(q);
      if (v1115 === "before"){ if (st1115 === "new" || st1115 === "remove") return; }
      else if (st1115 === "remove"){ if (v1115 === "after") red1115.push(["rm", q]); return; }
      if (v1115 === "after" && st1115 === "new") red1115.push(["nw", q]);
      if (partForm292(q) === "open") return;   /* CAD-292: 開放は完成図でも壁として描かない */
      const Lh = Math.hypot(q.x2 - q.x1, q.y2 - q.y1); if (Lh < 30) return;
      const ux = (q.x2 - q.x1) / Lh, uy = (q.y2 - q.y1) / Lh, ext = 40;
      partSegs.push([[q.x1 - ux * ext, q.y1 - uy * ext], [q.x2 + ux * ext, q.y2 + uy * ext]]);
      if (partForm292(q) === "fuka"){ const sh385 = 105; fkSegs385.push([[q.x1 - ux * ext - uy * sh385, q.y1 - uy * ext + ux * sh385], [q.x2 + ux * ext - uy * sh385, q.y2 + uy * ext + ux * sh385]]); }   /* CAD-385: 中心を法線方向へ 105mm（帯半分60＋増し分45）ずらした帯。現況側 bfWalls には足さない */
    });
    (S.wallLines || []).forEach(w => { if (Math.hypot(w.x2 - w.x1, w.y2 - w.y1) >= 30) partSegs.push([[w.x1, w.y1], [w.x2, w.y2]]); });
    partSegs.forEach(([a, c]) => { black += `<polygon points="${pvBandPts(P, a, c, bandP / 2)}" fill="#111"/>`; });
    fkSegs385.forEach(([a, c]) => { black += `<polygon points="${pvBandPts(P, a, c, bandP * 0.375)}" fill="#111"/>`; });   /* CAD-385 */
    for (let i = 0; i < p.length; i++){ if (i === S.noWall) continue; black += `<polygon points="${pvBandPts(P, p[i], p[(i + 1) % p.length], bandO / 2)}" fill="#111"/>`; }
    partSegs.forEach(([a, c]) => { white += `<polygon points="${pvBandPts(P, a, c, Math.max(0.6, bandP / 2 - lwP))}" fill="#fff"/>`; });
    fkSegs385.forEach(([a, c]) => { white += `<polygon points="${pvBandPts(P, a, c, Math.max(0.6, bandP * 0.375 - lwP))}" fill="#fff"/>`; });   /* CAD-385 */
    for (let i = 0; i < p.length; i++){ if (i === S.noWall) continue; white += `<polygon points="${pvBandPts(P, p[i], p[(i + 1) % p.length], Math.max(0.6, bandO / 2 - lwO))}" fill="#fff"/>`; }
    if (S.noWall >= 0 && p[S.noWall]){ const a = P(p[S.noWall]), c = P(p[(S.noWall + 1) % p.length]); white += `<line x1="${r2(a[0])}" y1="${r2(a[1])}" x2="${r2(c[0])}" y2="${r2(c[1])}" stroke="#111" stroke-width="1.1" stroke-dasharray="5 4"/>`; }
    let red = "";   /* CAD-1115：改修後の朱 */
    red1115.forEach(([k, q]) => { let a = [q.x1, q.y1], c = [q.x2, q.y2];
      if (k === "nw"){ const L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, ux = (c[0] - a[0]) / L * 40, uy = (c[1] - a[1]) / L * 40; a = [a[0] - ux, a[1] - uy]; c = [c[0] + ux, c[1] + uy]; }
      if (k === "nw") red += `<polygon points="${pvBandPts(P, a, c, bandP / 2)}" fill="#D32F2F" fill-opacity="0.9"/>`;
      else { red += `<polygon points="${pvBandPts(P, a, c, bandP / 2)}" fill="none" stroke="#D32F2F" stroke-width="0.9" stroke-dasharray="3 2"/>`; const A = P(a), C = P(c), M = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2]; red += `<path d="M${r2(M[0] - 3)} ${r2(M[1] - 3)} L${r2(M[0] + 3)} ${r2(M[1] + 3)} M${r2(M[0] + 3)} ${r2(M[1] - 3)} L${r2(M[0] - 3)} ${r2(M[1] + 3)}" stroke="#D32F2F" stroke-width="1"/>`; } });
    return black + white + red;
  }

  /* ===== 建具・窓の記号（planExtras と同じ吊元・向きの決め方） ===== */
  function pvSashes(P, s, bandO, bandP){
    let g = "";
    const p = pts();
    (S.sashes || []).forEach(sa => {
      if (!sa.drawn || !sa.host) return;
      if (window.__rfv1115 && !red1115ok(sa)) return;   /* CAD-1115：改修前は新しく付ける窓・ドア（新しい壁の物も）を描かない／改修後は撤去する壁の物を描かない */
      const seg = hostSeg(sa.host); if (!seg) return;
      const [a, c] = seg, L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      const u = [(c[0] - a[0]) / L, (c[1] - a[1]) / L];
      let n = [-u[1], u[0]];
      const mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
      if (sa.host.t === "e" && !inside([mid[0] + n[0] * 50, mid[1] + n[1] * 50], p)) n = [-n[0], -n[1]];
      if (sa.flip & 1) n = [-n[0], -n[1]];
      const p0 = Math.max(0, Math.min(sa.pos || 0, L - sa.w)), w = Math.min(sa.w, L);
      const A = [a[0] + u[0] * p0, a[1] + u[1] * p0], B = [A[0] + u[0] * w, A[1] + u[1] * w];
      const band = sa.host.t === "e" ? bandO : bandP;
      const PA = P(A), PB = P(B), np = [n[0], n[1]];
      const k308 = kata308(sa), M308 = [A[0] + u[0] * w / 2, A[1] + u[1] * w / 2], OA308 = k308 && k308.pk ? M308 : A, OB308 = k308 && k308.pk ? B : M308, PKA308 = k308 && k308.pk ? A : M308, PM308 = P(M308), PWA = P(k308 ? OA308 : A), PWB = P(k308 ? OB308 : B);   /* CAD-308：片引きは開口の半分（OA308〜OB308）だけ壁を抜く。戸袋は PKA308 から半分 */
      const off = (Pt, px) => [Pt[0] + np[0] * px, Pt[1] + np[1] * px];
      const half = band / 2 + 1.5;
      g += `<polygon points="${off(PWA, half).join(",")} ${off(PWB, half).join(",")} ${off(PWB, -half).join(",")} ${off(PWA, -half).join(",")}" fill="#fff"/>`;
      const jamb = Pt => `<line x1="${Pt[0] - np[0] * band / 2}" y1="${Pt[1] - np[1] * band / 2}" x2="${Pt[0] + np[0] * band / 2}" y2="${Pt[1] + np[1] * band / 2}" stroke="#111" stroke-width="1.3"/>`;
      const kind = kindOf(sa), ty = typeOf(sa);
      if (kind === "open"){ g += jamb(PA) + jamb(PB); return; }
      if (kind === "shut"){
        const o1 = off(PA, -band / 2), o2 = off(PB, -band / 2), o3 = off(PB, -band / 2 - 5), o4 = off(PA, -band / 2 - 5);
        g += `<polygon points="${o1.join(",")} ${o2.join(",")} ${o3.join(",")} ${o4.join(",")}" fill="#fff" stroke="#111" stroke-width="1.3"/>`;
        g += `<line x1="${off(PA, -band * 0.2)[0]}" y1="${off(PA, -band * 0.2)[1]}" x2="${off(PB, -band * 0.2)[0]}" y2="${off(PB, -band * 0.2)[1]}" stroke="#111" stroke-width="1.1"/>`;
        g += jamb(PA) + jamb(PB); return;
      }
      if (ty === "door"){
        const leaf = (hinge, other, len) => {
          const tip = [hinge[0] + n[0] * len, hinge[1] + n[1] * len];
          const PT = P(tip), PO = P(other), PH = P(hinge), r = len * s;
          const sweep = (n[0] * (other[1] - hinge[1]) - n[1] * (other[0] - hinge[0])) > 0 ? 1 : 0;
          const gp = f => [hinge[0] + n[0] * len * f, hinge[1] + n[1] * len * f], G1 = P(gp(0.3)), G2 = P(gp(0.72));
          const gl = (sa.glass && sa.cat === "室内ドア") ? `<line x1="${G1[0]}" y1="${G1[1]}" x2="${G2[0]}" y2="${G2[1]}" stroke="#7FB8DC" stroke-width="2.8" stroke-linecap="round"/>` : "";   /* CAD-283：ガラス入りは扉の線に水色 */
          return `<line x1="${PH[0]}" y1="${PH[1]}" x2="${PT[0]}" y2="${PT[1]}" stroke="#111" stroke-width="1.6"/>${gl}<path d="M${PT[0]} ${PT[1]} A${r} ${r} 0 0 ${sweep} ${PO[0]} ${PO[1]}" fill="none" stroke="#111" stroke-width="1"/>`;
        };
        if (/親子/.test(sa.name || "")){
          const fl = !!(sa.flip & 2), wp = Math.round(w * 0.7 / 5) * 5, HP = fl ? B : A, HC = fl ? A : B, sg = fl ? -1 : 1;
          const M = [HP[0] + sg * u[0] * wp, HP[1] + sg * u[1] * wp];
          g += leaf(HP, M, wp) + leaf(HC, M, w - wp);
        } else {
          const hinge = sa.flip & 2 ? B : A, other = sa.flip & 2 ? A : B;
          g += leaf(hinge, other, w);
        }
        return;
      }
      if (ty === "hiki" || ty === "chigai"){
        const ln = (from, o, len, back) => {
          const q1 = [from[0] + n[0] * o, from[1] + n[1] * o], q2 = [q1[0] + u[0] * len * (back ? -1 : 1), q1[1] + u[1] * len * (back ? -1 : 1)];
          const Q1 = P(q1), Q2 = P(q2);
          return `<line x1="${Q1[0]}" y1="${Q1[1]}" x2="${Q2[0]}" y2="${Q2[1]}" stroke="#111" stroke-width="1.8"/>`;
        };
        const lnD = (from, o, len, back) => {
          const q1 = [from[0] + n[0] * o, from[1] + n[1] * o], q2 = [q1[0] + u[0] * len * (back ? -1 : 1), q1[1] + u[1] * len * (back ? -1 : 1)];
          const Q1 = P(q1), Q2 = P(q2);
          return `<line x1="${Q1[0]}" y1="${Q1[1]}" x2="${Q2[0]}" y2="${Q2[1]}" stroke="#111" stroke-width="1.8" stroke-dasharray="4 3"/>`;
        };   /* CAD-308：戸袋の中の開けた扉（破線） */
        const gm = (from, o, len, back) => { const sg = back ? -1 : 1, q1 = [from[0] + n[0] * o + u[0] * len * sg * 0.22, from[1] + n[1] * o + u[1] * len * sg * 0.22], q2 = [from[0] + n[0] * o + u[0] * len * sg * 0.78, from[1] + n[1] * o + u[1] * len * sg * 0.78], Q1 = P(q1), Q2 = P(q2); return `<line x1="${Q1[0]}" y1="${Q1[1]}" x2="${Q2[0]}" y2="${Q2[1]}" stroke="#7FB8DC" stroke-width="2.6" stroke-linecap="round"/>`; };   /* CAD-283 の gm を分岐の先頭へ移した（中身は不変） */
        if (ty === "hiki" && k308){
          /* CAD-308：片引きの型。戸袋あり＝開口の半分に実線・戸袋の半分は壁の中に破線／アウトセット＝壁の面の外側を走る実線。中方立の短線（jamb）も足す */
          if (k308.out){ const oo = band / s / 2 + 35; g += ln(A, oo, w, false); if (sa.glass && sa.cat === "室内ドア") g += gm(A, oo, w, false); }
          else if (sa.tob581 === "both"){ g += ln(OA308, 35, w / 2, false) + ln(PKA308, 16, w / 2, false) + ln(PKA308, -16, w / 2, false) + lnD(PKA308, 0, w / 2, false); if (sa.glass && sa.cat === "室内ドア") g += gm(OA308, 35, w / 2, false); }   /* CAD-581：両側薄壁は薄壁2線＋中央の戸（破線） */
          else { g += ln(OA308, 35, w / 2, false) + lnD(PKA308, 35, w / 2, false); if (sa.glass && sa.cat === "室内ドア") g += gm(OA308, 35, w / 2, false); }
          g += jamb(PA) + jamb(PB) + jamb(PM308); return;
        }
        if (ty === "hiki") g += ln(A, 35, w, false);
        else g += ln(A, 35, w / 2 + 20, false) + ln(B, -35, w / 2 + 20, true);
        if (sa.glass && sa.cat === "室内ドア"){ if (ty === "hiki") g += gm(A, 35, w, false); else g += gm(A, 35, w / 2 + 20, false) + gm(B, -35, w / 2 + 20, true); }   /* CAD-283：引戸のガラス */
        g += jamb(PA) + jamb(PB); return;
      }
      if (ty === "closet"){
        const k = sa.w > 1200 ? 4 : 2, d = w / k;
        let path = `M${P(A).join(" ")}`;
        for (let j = 1; j <= k; j++){
          const base = [A[0] + u[0] * d * j, A[1] + u[1] * d * j];
          const peak = [A[0] + u[0] * d * (j - 0.5) + n[0] * d * 0.5, A[1] + u[1] * d * (j - 0.5) + n[1] * d * 0.5];
          path += ` L${P(peak).join(" ")} L${P(base).join(" ")}`;
        }
        g += `<path d="${path}" fill="none" stroke="#111" stroke-width="1.4"/>`;
        g += jamb(PA) + jamb(PB); return;
      }
      /* 窓：壁の中に3本線 */
      [-0.26, 0, 0.26].forEach(f => { const o = band * f; g += `<line x1="${PA[0] + np[0] * o}" y1="${PA[1] + np[1] * o}" x2="${PB[0] + np[0] * o}" y2="${PB[1] + np[1] * o}" stroke="#111" stroke-width="1.1"/>`; });
      g += jamb(PA) + jamb(PB);
    });
    return g;
  }

  /* ===== 部屋名＋帖数 ===== */
  /* ===== CAD-1115：リフォームの改修前・改修後（補助金の申請に出す「改修前・後の平面図」。工事する所は朱） ===== */
  function red1115ok(sa){
    const v = window.__rfv1115; if (!v) return true;
    let st = "new"; try { st = sState(sa); } catch(e){}
    const q = sa.host && sa.host.t !== "e" ? (S.parts2D || [])[sa.host.i] : null, ps = q ? pState(q) : "keep";
    if (v === "before") return st !== "new" && ps !== "new" && ps !== "remove";   /* 改修前は壁の状態を入れ替えて描く（pvRender）。remove＝本当は新しい壁 */
    return ps !== "remove";
  }
  function pvRed1115(P, s, bandO, bandP){
    const R = "#D32F2F", hl = 'paint-order="stroke" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"';
    let g = "";
    const p = pts(), TAG = {new: "新設", waku: "枠交換", ip: "内窓", fusuma: "襖張替", shoji: "障子張替"};
    (S.sashes || []).forEach(sa => {
      if (!sa.drawn || !sa.host || !red1115ok(sa)) return;
      let st = "new"; try { st = sState(sa); } catch(e){} if (st === "keep") return;
      const seg = hostSeg(sa.host); if (!seg) return;
      const [a, c] = seg, L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, u = [(c[0] - a[0]) / L, (c[1] - a[1]) / L];
      let n = [-u[1], u[0]]; const mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
      if (sa.host.t === "e" && inside([mid[0] + n[0] * 50, mid[1] + n[1] * 50], p)) n = [-n[0], -n[1]];   /* 外を向く法線（字は内側へ） */
      const p0 = Math.max(0, Math.min(sa.pos || 0, L - sa.w)), w = Math.min(sa.w, L);
      const A = P([a[0] + u[0] * p0, a[1] + u[1] * p0]), B = P([a[0] + u[0] * (p0 + w), a[1] + u[1] * (p0 + w)]);
      const hb = (sa.host.t === "e" ? bandO : bandP) / 2 + 2.2, o = (Pt, k) => [r2(Pt[0] + n[0] * k), r2(Pt[1] + n[1] * k)];
      g += `<polygon points="${o(A, hb).join(",")} ${o(B, hb).join(",")} ${o(B, -hb).join(",")} ${o(A, -hb).join(",")}" fill="none" stroke="${R}" stroke-width="1.1"/>`;
      const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], T = o(M, sa.host.t === "e" ? -(hb + 6.5) : hb + 6.5);
      g += `<text x="${T[0]}" y="${r2(T[1] + 2.2)}" text-anchor="middle" ${hl} style="font-size:6.5px;font-weight:700;fill:${R}">${TAG[st] || "工事"}</text>`;
    });
    (S.tenken || []).forEach(o => {   /* 置いた設備（便器・浴槽・キッチンなど）＝工事で付ける物 */
      if (!o || o.k === "acout" || typeof TKN === "undefined" || !TKN[o.k]) return;
      let hx = (o.w || 0) / 2, hy = (o.d || 0) / 2; try { const e = tkExt(o); hx = e[0]; hy = e[1]; } catch(e){}
      if (!(hx > 0 && hy > 0)) return;
      const A = P([o.x - hx, o.y - hy]), B = P([o.x + hx, o.y + hy]), x0 = Math.min(A[0], B[0]), y0 = Math.min(A[1], B[1]), W2 = Math.abs(B[0] - A[0]), H2 = Math.abs(B[1] - A[1]);
      const nm = String(TKN[o.k]).replace(/（.*$/, "") + (o.k === "dansa" ? (o.dh > 0 ? ` 段差${o.dh}mm` : " 段差＿＿mm") : "");   /* CAD-1116：段差の高さ（介護保険の申請で要る） */
      g += `<rect x="${r2(x0)}" y="${r2(y0)}" width="${r2(W2)}" height="${r2(H2)}" fill="${R}" fill-opacity="0.07" stroke="${R}" stroke-width="0.9"/>`;
      const big = W2 >= nm.length * 6.2 + 2 && H2 >= 9;
      g += `<text x="${r2(x0 + W2 / 2)}" y="${r2(big ? y0 + H2 / 2 + 2.2 : y0 + H2 + 7.5)}" text-anchor="middle" ${hl} style="font-size:6px;font-weight:700;fill:${R}">${esc(nm)}</text>`;
    });
    try {   /* CAD-1116：手すり（壁の物）＝部屋側に赤の二重線と「長さ・太さ・高さ」（介護保険の申請で要る） */
      const g0 = fxProj();
      (S.fx || []).forEach(f => {
        if (!f || f.k !== "rail" || typeof f.w !== "number") return;
        const w = fxWall(g0, f.w), n = [-w.uy, w.ux], u0 = +f.u || 0, len = +f.len || 0, vt = !!f.v;
        const mid = [w.a[0] + w.ux * (u0 + (vt ? 0 : len / 2)), w.a[1] + w.uy * (u0 + (vt ? 0 : len / 2))];
        const at = sg => [mid[0] + n[0] * sg * 150, mid[1] + n[1] * sg * 150];
        let sg = 1;
        if (f.w < 100) sg = inside(at(1), p) ? 1 : -1;
        else if (f.sd === 1 || f.sd === -1) sg = f.sd;
        else if (f.rm != null){ const r = roomAt(...at(1)); sg = r && r.cid === f.rm ? 1 : -1; }
        const d = (f.w < 100 ? 75 : 60) + 55, off = (q, k) => [q[0] + n[0] * sg * k, q[1] + n[1] * sg * k];
        const A = [w.a[0] + w.ux * u0, w.a[1] + w.uy * u0], B = vt ? [A[0] + w.ux * 120, A[1] + w.uy * 120] : [w.a[0] + w.ux * (u0 + len), w.a[1] + w.uy * (u0 + len)];
        [d, d + 45].forEach(k => { const a = P(off(A, k)), b = P(off(B, k)); g += `<line x1="${r2(a[0])}" y1="${r2(a[1])}" x2="${r2(b[0])}" y2="${r2(b[1])}" stroke="${R}" stroke-width="0.9"/>`; });
        const T = P(off(vt ? A : mid, d + 260)), z = Math.round(+f.z || 0);
        g += `<text x="${r2(T[0])}" y="${r2(T[1] + 2.2)}" text-anchor="middle" ${hl} style="font-size:6px;font-weight:700;fill:${R}">${vt ? "縦手すり" : "手すり"} L${fmt(Math.round(len))}・φ${+f.dia || 35}${z ? "・H" + fmt(z) : ""}</text>`;
      });
    } catch(e){}
    try {   /* 部屋ごとの工事（床・壁・天井・補修）を部屋名の下に朱書き */
      roomsCalc().rooms.forEach(r => {
        const e = (typeof roomFinOf === "function" ? roomFinOf(r) : null) || {};
        const has = k => (e[k] || S[{f: "rfFloor", w: "rfWall", c: "rfCeil"}[k]] || "none") !== "none";
        const ws = [has("f") && "床", has("w") && "壁", has("c") && "天井", e.wc && "補修"].filter(Boolean);
        if (!ws.length) return;
        const c = P(r.p);
        g += `<text x="${r2(c[0])}" y="${r2(c[1] + 26)}" text-anchor="middle" ${hl} style="font-size:7.5px;font-weight:700;fill:${R}">改修：${ws.join("・")}</text>`;
      });
    } catch(e){}
    return g;
  }
  function pvLegend1115(y){
    const R = "#D32F2F", t = (x, s) => `<text x="${x}" y="${y + 2.5}" style="font-size:7px;fill:#111">${s}</text>`;
    return `<g>` + `<rect x="14" y="${y - 3}" width="16" height="6" fill="${R}"/>` + t(34, "新しく作る壁") +
      `<rect x="98" y="${y - 3}" width="16" height="6" fill="none" stroke="${R}" stroke-width="0.9" stroke-dasharray="3 2"/>` + t(118, "撤去する壁") +
      `<rect x="174" y="${y - 3.5}" width="16" height="7" fill="none" stroke="${R}" stroke-width="1.1"/>` + t(194, "工事する建具・設備（朱＝工事する所）") + `</g>`;
  }

  function pvRooms(P){
    let g = "";
    try {
      roomsCalc().rooms.forEach(r => {
        const c = P(r.p);
        g += `<text x="${c[0]}" y="${c[1]}" text-anchor="middle" style="font-size:14px;font-weight:700;fill:#111">${esc(roomLbl(r))}</text>`;
        g += `<text x="${c[0]}" y="${c[1] + 15}" text-anchor="middle" style="font-size:10px;fill:#111">${fmt(jo958(r.area), 1)}帖</text>`;
      });
    } catch(e){}
    return g;
  }

  /* ===== 柱・間柱の印 ===== */
  function pvMarks(P, F, bandO, s){
    let g = "";
    const secA = (() => { try { return mabaSecP()[0] || 45; } catch(e){ return 45; } })();
    const secB = (() => { try { return mabaThinP()[0] || 30; } catch(e){ return 30; } })();
    F.studs.forEach(st => {
      // CAD-190: 間柱は実際の断面の形で細長く描く（105の辺が壁の厚み方向＝壁に直角、厚み 太=45/細=30 の辺が壁方向）。
      // CAD-146 の向きは90度逆で、ホゾの向きと勘違いしやすいという本人の指摘（2026-11-13）で回転させた
      const ux = st.ux == null ? 1 : st.ux, uy = st.uy == null ? 0 : st.uy, nx = -uy, ny = ux, hl = 52.5, ht = (st.thick ? secA : (pvMix() ? secB : secA)) / 2;
      const cs = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a2, b2]) => P([st.x + ux * ht * a2 + nx * hl * b2, st.y + uy * ht * a2 + ny * hl * b2]));
      g += `<polygon class="pvStud" data-thick="${st.thick ? 1 : 0}" points="${cs.map(c => r2(c[0]) + "," + r2(c[1])).join(" ")}" fill="#fff" stroke="#111" stroke-width="2.2"/>`;
    });
    F.posts.forEach(pt => {
      const c = P([pt.x, pt.y]), sz = pt.interior ? Math.max(3.2, 105 * s) : Math.max(3, bandO);
      g += `<rect class="pvPost" x="${r2(c[0] - sz / 2)}" y="${r2(c[1] - sz / 2)}" width="${r2(sz)}" height="${r2(sz)}" fill="#111" stroke="#111" stroke-width="1.6"/>`;
    });
    return g;
  }

  /* ===== 北マーク ===== */
  function pvNorth(W){
    const cx = W - 24, cy = 32, d = northDeg();
    return `<g transform="rotate(${d} ${cx} ${cy})"><circle cx="${cx}" cy="${cy}" r="13" fill="#fff" stroke="#111" stroke-width="1.2"/><polygon points="${cx},${cy - 8} ${cx - 4.5},${cy + 6} ${cx},${cy + 2.5} ${cx + 4.5},${cy + 6}" fill="#111"/><text x="${cx}" y="${cy - 18}" text-anchor="middle" style="font-size:11px;font-weight:700;fill:#111">N</text></g>`;
  }

  /* ===== 凡例 ===== */
  function pvLegend(F){
    const el = $id("pvLegend"), btn = $id("pvStruct"); if (!el) return;
    if (btn) btn.style.display = "";
    if (!pvStructOn || !F){ el.innerHTML = "「柱・間柱を表示」を押すと、見積で数えている柱・間柱の位置と本数が、そのまま図の上で確かめられます。"; return; }
    if (!F.cnt){ el.innerHTML = "見積で数えている柱・間柱はありません。"; return; }
    const sq = inner => `<svg width="13" height="13" viewBox="0 0 13 13" style="vertical-align:-2px">${inner}</svg>`;
    const postIc = sq(`<rect x="1" y="1" width="11" height="11" fill="#111"/>`);
    const studIc = sq(`<rect x="4.5" y="1" width="4" height="11" fill="#fff" stroke="#111" stroke-width="1.4"/>`);   // CAD-190: 描画の向きに合わせて縦長
    const thickIc = sq(`<rect x="3" y="1" width="7" height="11" fill="#fff" stroke="#111" stroke-width="1.4"/>`);   // CAD-190: 描画の向きに合わせて縦長
    let h = `${postIc} 柱 ${F.cols}か所`;
    if (F.intN) h += `（うち内部の柱 ${F.intN}本）`;
    if (F.partN) h += `（うち間仕切りの柱 ${F.partN}本）`;
    if (F.two) h += `（2階建て：通し柱 ${F.corners}本＋管柱 ${F.frameCols - F.corners}本×2階分）`;
    if (pvMix()) h += `　${thickIc} 間柱・太（910の位置）${F.thick}本　${studIc} 間柱・細（455の位置）${F.thin}本`;
    else h += `　${studIc} 間柱 ${F.studN}本`;
    if (F.two) h += pvMix() ? `（見積の間柱は2階分で 太${F.thick * 2}本・細${F.thin * 2}本）` : `（見積の間柱は2階分で ${F.studN * 2}本）`;
    if (F.partStudN) h += pvMix() ? `<br>間仕切りの間柱 太${F.partThick}本・細${F.partThin}本（柱 ${F.partN}本と合わせて見積に入っています）` : `<br>間仕切りの間柱 ${F.partStudN}本（柱 ${F.partN}本と合わせて見積に入っています）`;
    if (F.opN) h += `<br>開口まわりの短い間柱 ${F.opPos}か所・${F.opN}本（窓台の下 ${F.opDn}本・まぐさの上 ${F.opUp}本）${F.two ? `（見積は2階分で ${F.opN * 2}本）` : ""}`;
    h += `<br>印の位置と本数は、見積と同じ数え方です。`;
    el.innerHTML = h;
  }

  /* ===== 本体 ===== */
  function pvRender(){   /* CAD-1115：改修前の図は、撤去する壁＝今ある壁、新しい壁＝まだ無い壁として描く（部屋の形も工事前で出す） */
    const P0 = S.parts2D, bf = window.__rfv1115 === "before" && Array.isArray(P0);
    if (bf) S.parts2D = P0.map(q => { const st = pState(q); return st === "new" ? Object.assign({}, q, {state: "remove"}) : st === "remove" ? Object.assign({}, q, {state: "keep"}) : q; });
    try { pvRender0(); } finally { if (bf) S.parts2D = P0; }
  }
  function pvRender0(){
    const svg = $id("pvSvg"); if (!svg) return;
    if (!S.edges || !S.edges.length){ svg.innerHTML = ""; pvLegend(null); return; }
    const b = bbox(), W = 360, mL = 94, mT = 94, mR = 42, mB = 38;   /* CAD-345：上と左の余白は通り芯の符号（寸法の全長線より外）の分も含む（旧 68） */
    const s = Math.min((W - mL - mR) / b.w, (470 - mT - mB) / b.h);
    const H = Math.round(mT + b.h * s + mB) + (window.__rfv1115 === "after" ? 20 : 0);   /* CAD-1115：改修後は下に凡例の段 */
    const P = q => [mL + (q[0] - b.x0) * s, mT + (q[1] - b.y0) * s];
    const bandO = Math.max(8, 165 * s), bandP = Math.max(6.5, 120 * s);
    let g = gridChain409(P, b, mT - 79 + 10, mL - 79 + 10) + pvDims(P, s, b, mL, mT);   /* CAD-409 */
    sheetInfo409 = {title: (S.floors > 1 ? (S.fi + 1) + "階" : "") + (pvStructOn ? "軸組図（柱・間柱・筋交い）" : "平面図"), scale: "1/" + niceScale409(s) + "（A4）", s: s};
    g += gridSym345(P, b, mT - 79, mL - 79, 9);   /* CAD-345：通り芯の符号（上＝いろは、左＝数字）。寸法の全長線（50単位外）よりさらに外 */
    g += pvWalls(P, bandO, bandP);
    g += pvSashes(P, s, bandO, bandP);
    g += pvRooms(P);
    if (window.__rfv1115 === "after"){ g += pvRed1115(P, s, bandO, bandP); g += pvLegend1115(H - 8); }   /* CAD-1115 */
    const F = pvFrame();
    if (pvStructOn) g += '<g opacity="0.85">' + pvMarks(P, F, bandO, s) + "</g>" + braceSvg413(P, 1, s, bandO / 2 + 1);   /* CAD-413：軸組図に筋交いの三角 */   /* CAD-271 B9／CAD-409：軸組図として読めるよう濃く（柱は☒） */
    g += pvNorth(W);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = g;
    sheetFinish409(svg);
    pvLegend(F);
  }

  function pvSet(on){
    const st = $id("st6"); if (!st) return;
    pvInit();
    st.classList.toggle("pvOn", on);
    const seg = $id("pvSeg");
    if (seg) seg.querySelectorAll("[data-pv]").forEach(btn => btn.setAttribute("aria-pressed", String((btn.dataset.pv === "plan") === on)));
    if (on) pvRender();
  }

  function pvInit(){
    const iso = $id("iso");
    if (iso && iso.parentNode && !iso.parentNode.id) iso.parentNode.id = "pvIsoCard";
    const rl = $id("rotL");
    if (rl && rl.parentNode){
      if (!rl.parentNode.id) rl.parentNode.id = "pvRotRow";
      if (rl.parentNode.nextElementSibling && !rl.parentNode.nextElementSibling.id) rl.parentNode.nextElementSibling.id = "pvIsoHint";
    }
    const seg = $id("pvSeg");
    if (seg && !seg.__pv117){
      seg.__pv117 = true;
      seg.querySelectorAll("[data-pv]").forEach(btn => btn.addEventListener("click", () => pvSet(btn.dataset.pv === "plan")));
    }
    const sb = $id("pvStruct");
    if (sb && !sb.__pv117){
      sb.__pv117 = true;
      sb.addEventListener("click", () => { pvStructOn = !pvStructOn; sb.setAttribute("aria-pressed", String(pvStructOn)); pvRender(); });
    }
  }

  pvInit();
  /* 完成図が描き直されるたび、平面図モードなら平面図も今のデータで描き直す */
  /* 旧 drawIso ラッパー（別名 orig・後段で平面図モードなら pvRender）は段階1で blk02 の統合 drawIso へ
     畳み込み済み（後段として取り込み）。実体は IIFE 局所（pvIsOn・pvRender）を使うため、統合側が
     HB 経由で呼べる様に登録だけ残す（registry の94種には含めない HB 内部専用の口）。 */
  HB.__isoPost57 = function(){ try { if (pvIsOn()) pvRender(); } catch(e){} };
  HB.__pvRender410 = function(struct){ const sv = pvStructOn; pvStructOn = !!struct; try { pvRender(); } finally { pvStructOn = sv; } };   /* CAD-411：図面集から呼ぶ */
})();
