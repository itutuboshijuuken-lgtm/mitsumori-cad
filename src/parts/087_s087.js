
/* ================= CAD-139：間仕切りまわり（本人の実機指摘 2026-11-10） =================
   ・部屋の幅・奥行き：間仕切りを選んだ時、その間仕切りが辺になっている四角い部屋の
     「幅」「奥行」をコントローラーに出し、数字を入れると境界の間仕切りが動く。
   ・新築・増築モードでは、間仕切りコントローラーの「高さ…」「新設」を出さない
     （新築は全部が新設で、高さも選ぶ意味がないため。本人の指示）。
   L字の感度と垂れ壁のぴったりは、build139.py の側で本体関数を直接直している。 */
(function(){
  "use strict";

  // 選んだ間仕切りに接する四角い部屋と、動かせる寸法の一覧。
  // CAD-145: 片方向だけでなく、その部屋の「奥行」「横幅」の両方を出す。
  // 選んだ間仕切り自体が辺でなくても、部屋の辺の線上にある間仕切りを動かす
  // （applyRoomDim が線上の間仕切りを丸ごと動かすので、辺の指定だけで足りる）。
  function roomDimsFor(q){
    const out = [];
    try {
      if (!q || !S.edges) return out;
      const vert = Math.abs(q.x1 - q.x2) < 1, horiz = Math.abs(q.y1 - q.y2) < 1;
      if (!vert && !horiz) return out;
      const R = roomsCalc(); if (!R || !R.rooms.length) return out;
      const mx = (q.x1 + q.x2) / 2, my = (q.y1 + q.y2) / 2, seen = {};
      const probes = vert ? [[mx - 150, my], [mx + 150, my]] : [[mx, my - 150], [mx, my + 150]];
      const rooms = [];
      probes.forEach(([px, py]) => {
        const rr = roomRectAt(px, py);
        if (!rr || rr.bad || seen[rr.cid]) return;
        seen[rr.cid] = 1; rooms.push(rr);
      });
      const P = S.parts2D || [];
      // 辺の線 (isV: x=line の縦線 / それ以外: y=line の横線) の上にあって、
      // 部屋の範囲 [s0,s1] と重なる間仕切りの、最大の重なり長を返す
      const overlapOn = (isV, line, s0, s1) => {
        let best = 0;
        P.forEach(z => {
          if (pState(z) === "remove") return;
          if (isV){
            if (Math.abs(z.x1 - z.x2) >= 1 || Math.abs(z.x1 - line) >= 2) return;
            best = Math.max(best, Math.min(Math.max(z.y1, z.y2), s1) - Math.max(Math.min(z.y1, z.y2), s0));
          } else {
            if (Math.abs(z.y1 - z.y2) >= 1 || Math.abs(z.y1 - line) >= 2) return;
            best = Math.max(best, Math.min(Math.max(z.x1, z.x2), s1) - Math.max(Math.min(z.x1, z.x2), s0));
          }
        });
        return best;
      };
      rooms.forEach(rr => {
        const entries = [];
        // 横幅: x0 / x1 の辺。選んだ間仕切りがその辺なら最優先、次に重なりの大きい辺
        const candW = [["x0", rr.x0], ["x1", rr.x1]]
          .map(([side, line]) => ({side, line, ov: overlapOn(true, line, rr.y0, rr.y1)}))
          .filter(c => c.ov >= 100);
        if (candW.length){
          let pick = vert ? candW.find(c => Math.abs(c.line - q.x1) < 2) : null;
          if (!pick) pick = candW.slice().sort((a, b) => b.ov - a.ov)[0];
          entries.push({cid: rr.cid, dim: "w", side: pick.side, rect: rr, cur: Math.round(rr.x1 - rr.x0)});
        }
        // 奥行: y0 / y1 の辺。同上
        const candH = [["y0", rr.y0], ["y1", rr.y1]]
          .map(([side, line]) => ({side, line, ov: overlapOn(false, line, rr.x0, rr.x1)}))
          .filter(c => c.ov >= 100);
        if (candH.length){
          let pick = horiz ? candH.find(c => Math.abs(c.line - q.y1) < 2) : null;
          if (!pick) pick = candH.slice().sort((a, b) => b.ov - a.ov)[0];
          entries.push({cid: rr.cid, dim: "h", side: pick.side, rect: rr, cur: Math.round(rr.y1 - rr.y0)});
        }
        // 並びは「奥行 → 横幅」
        entries.sort((a, b) => (a.dim === "h" ? 0 : 1) - (b.dim === "h" ? 0 : 1));
        entries.forEach(en => out.push(en));
      });
    } catch(e){}
    return out;
  }

  // 部屋の幅・奥行きを v にする：辺の線を丸ごと動かす。線の上にある間仕切りは一緒に動き、
  // 線に突き当たる間仕切りの端は付いてくる。壁・他の間仕切り・突き抜ける間仕切りを
  // 越えない所で止める（setLen と同じ「最初のバリアで止める」作法）。最終位置を返す。
  function applyRoomDim(en, v){
    const rr = en.rect, b = bbox(), vert = en.dim === "w", P = S.parts2D || [];
    const linePos = en.side === "x0" ? rr.x0 : en.side === "x1" ? rr.x1 : en.side === "y0" ? rr.y0 : rr.y1;
    let target = en.side === "x0" ? rr.x1 - v : en.side === "x1" ? rr.x0 + v : en.side === "y0" ? rr.y1 - v : rr.y0 + v;
    target = gSnap(target, vert ? b.x0 : b.y0);
    const s0 = vert ? rr.y0 : rr.x0, s1 = vert ? rr.y1 : rr.x1;
    const isPar = q => vert ? Math.abs(q.x1 - q.x2) < 1 : Math.abs(q.y1 - q.y2) < 1;
    const isPerp = q => vert ? Math.abs(q.y1 - q.y2) < 1 : Math.abs(q.x1 - q.x2) < 1;
    const spanOf = q => vert ? [Math.min(q.y1, q.y2), Math.max(q.y1, q.y2)] : [Math.min(q.x1, q.x2), Math.max(q.x1, q.x2)];
    const aOf = q => vert ? [Math.min(q.x1, q.x2), Math.max(q.x1, q.x2)] : [Math.min(q.y1, q.y2), Math.max(q.y1, q.y2)];
    let lo = (vert ? b.x0 : b.y0) + 100, hi = (vert ? b.x1 : b.y1) - 100;
    const curDim = vert ? rr.x1 - rr.x0 : rr.y1 - rr.y0, minDim = Math.min(curDim, 300);
    if (en.side === "x0") hi = Math.min(hi, rr.x1 - minDim);
    if (en.side === "x1") lo = Math.max(lo, rr.x0 + minDim);
    if (en.side === "y0") hi = Math.min(hi, rr.y1 - minDim);
    if (en.side === "y1") lo = Math.max(lo, rr.y0 + minDim);
    const onLine = [];
    P.forEach(q => {
      if (isPar(q)){
        const zp = vert ? q.x1 : q.y1, zs = spanOf(q);
        if (Math.abs(zp - linePos) < 2){ if (zs[1] > s0 + 1 && zs[0] < s1 - 1 && pState(q) !== "remove") onLine.push(q); return; }
        if (zs[1] > s0 + 1 && zs[0] < s1 - 1){ if (zp < linePos) lo = Math.max(lo, zp + 100); else hi = Math.min(hi, zp - 100); }
      } else if (isPerp(q)){
        const at = vert ? q.y1 : q.x1;
        if (at < s0 - 2 || at > s1 + 2) return;
        const ae = aOf(q);
        if (ae[0] < linePos - 1 && ae[1] > linePos + 1){ lo = Math.max(lo, ae[0] + 50); hi = Math.min(hi, ae[1] - 50); }
        else if (Math.abs(ae[1] - linePos) < 2){ if (ae[0] > linePos) hi = Math.min(hi, ae[0] - 100); else lo = Math.max(lo, ae[0] + 100); }
        else if (Math.abs(ae[0] - linePos) < 2){ if (ae[1] > linePos) hi = Math.min(hi, ae[1] - 100); else lo = Math.max(lo, ae[1] + 100); }
      }
    });
    target = Math.max(lo, Math.min(hi, target));
    // CAD-148: 外形ポリゴンもバリアにする（L字の凹みの外へ線を押し出さない）
    try {
      const P148 = pts(), spA = Math.min(s0, ...onLine.map(q => spanOf(q)[0])), spB = Math.max(s1, ...onLine.map(q => spanOf(q)[1]));
      const okT148 = tp => { for (let i2 = 0; i2 <= 16; i2++){ const t2 = spA + (spB - spA) * i2 / 16, px = vert ? tp : t2, py = vert ? t2 : tp; if (inside([px, py], P148)) continue; let onB = false; for (let e2 = 0; e2 < P148.length; e2++){ const A2 = P148[e2], C2 = P148[(e2 + 1) % P148.length], dx2 = C2[0] - A2[0], dy2 = C2[1] - A2[1], L22 = dx2 * dx2 + dy2 * dy2; let tt = L22 ? ((px - A2[0]) * dx2 + (py - A2[1]) * dy2) / L22 : 0; tt = Math.max(0, Math.min(1, tt)); if (Math.hypot(px - (A2[0] + dx2 * tt), py - (A2[1] + dy2 * tt)) <= 2){ onB = true; break; } } if (!onB) return false; } return true; };
      if (!okT148(target)){ const ds148 = Math.sign(target - linePos) || 1; let tp148 = target; while (Math.abs(tp148 - linePos) > 1 && !okT148(tp148)) tp148 -= ds148 * 5; target = tp148; }
    } catch(e){}
    if (Math.abs(target - linePos) < 1 || !onLine.length) return linePos;
    let u0 = s0, u1 = s1;
    onLine.forEach(q => { const zs = spanOf(q); u0 = Math.min(u0, zs[0]); u1 = Math.max(u1, zs[1]); });
    pushUndo();
    onLine.forEach(q => { if (vert){ q.x1 = target; q.x2 = target; } else { q.y1 = target; q.y2 = target; } });
    P.forEach(q => {
      if (onLine.indexOf(q) >= 0 || !isPerp(q)) return;
      const at = vert ? q.y1 : q.x1;
      if (at < u0 - 2 || at > u1 + 2) return;
      if (vert){
        if (Math.abs(q.x1 - linePos) < 2) q.x1 = target;
        if (Math.abs(q.x2 - linePos) < 2) q.x2 = target;
      } else {
        if (Math.abs(q.y1 - linePos) < 2) q.y1 = target;
        if (Math.abs(q.y2 - linePos) < 2) q.y2 = target;
      }
    });
    return target;
  }

  /* CAD-176: 部屋タップの編集（CAD-176 ブロック）からも同じ仕組みを使う */
  HB.__roomDimsFor139 = roomDimsFor;
  HB.__applyRoomDim139 = applyRoomDim;

  /* 旧 drawSelBar ラッパー（別名 dsb139・後段で間仕切り選択時のバーを書き換える）は段階1で blk02 の統合 drawSelBar へ畳み込み済み（後段として取り込み）。
     後段は roomDimsFor・applyRoomDim（どちらもこの IIFE の局所）を使うため、後段の実体を HB へ登録だけ残す
     （registry の94種には含めない HB 内部専用の口）。元の後段の早期 return（戻り値 r の伝播）は、実質の戻り値が undefined のため素の return に置き換えた。 */
  HB.__dsbPost67 = function(){
    try {
      if (!sel || sel.t !== "p" || !S.parts2D || !S.parts2D[sel.i]) return;
      const bar = document.getElementById("selBar");
      if (!bar || bar.hidden) return;
      // 新築・増築：全部が新設なので「新設」と「高さ…」は出さない
      if (S.mode === "zo"){
        ["sbTop", "sbNew"].forEach(id => { const n = document.getElementById(id); if (n) n.remove(); });
      }
      // 部屋の幅・奥行き（この間仕切りが辺になっている四角い部屋があれば）
      const old = bar.querySelector(".rm139row"); if (old) old.remove();
      const q = S.parts2D[sel.i], dims = roomDimsFor(q);
      if (dims.length){
        const R = roomsCalc();
        const row = document.createElement("div");
        row.className = "rm139row";
        row.style.cssText = "display:flex;gap:6px;margin-top:6px";
        dims.forEach(en => {
          const rm = R.byCid[en.cid], nm = rm ? roomLbl(rm) : "部屋";
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "rm139btn";
          btn.dataset.cid = en.cid; btn.dataset.dim = en.dim;
          btn.textContent = "🚪" + nm + (en.dim === "w" ? "横幅 " : "奥行 ") + fmt(en.cur);
          btn.style.cssText = "flex:1;min-height:42px;font-size:14px;font-weight:700";
          btn.onclick = () => {
            openPad({title: nm + "の" + (en.dim === "w" ? "横幅" : "奥行"), unit: "mm", value: en.cur, done: v => {
              if (!v) return;
              const fin = applyRoomDim(en, Math.round(v));
              save(); drawPlan(); drawSelBar();
              const nd = en.side === "x0" ? en.rect.x1 - fin : en.side === "x1" ? fin - en.rect.x0 : en.side === "y0" ? en.rect.y1 - fin : fin - en.rect.y0;
              toast(nm + "の" + (en.dim === "w" ? "横幅" : "奥行") + "を " + fmt(Math.round(nd)) + " にしました");
            }});
          };
          row.appendChild(btn);
        });
        bar.appendChild(row);
      }
    } catch(e){}
  };
})();
