
/* ---------- 解体（旧・既存壁剥がし）：平面図で壁と深さを選ぶ（外壁の内側・間仕切り）＋仕様の質問 ---------- */
(function(){
  HB.__hgMode = false;
  // CAD-152: 「壁を剥がす」を「解体」に作り替え、深さを3段にした（本人の決定 2026-11-10）。
  //  fin=仕上げ材のみ解体（旧「壁を剥がす」の拾い相当・標準）/ sub=下地から解体 / rem=撤去（壁そのもの）
  //  深さは壁ごとに hgD で持つ。旧データの読み替え： hgD が無い記録は fin として扱う。
  //  旧「壁を剥がす」の拾い（剥がし解体・処分＋ボード張替え＋仕様の質問の行）は fin の拾いと
  //  定義が一致するので、読み替えても見積は1行も変わらない。
  HB.__hgDepth = HB.__hgDepth || "fin";
  const HG_D152 = [["fin", "仕上げ材のみ解体", "仕上げ材のみ"], ["sub", "下地から解体", "下地から"], ["rem", "撤去", "撤去"]];
  const hgDName = d => (HG_D152.find(x => x[0] === d) || HG_D152[0])[1];
  const hgDShort = d => (HG_D152.find(x => x[0] === d) || HG_D152[0])[2];
  const hgDepthOf = o => (o && (o.hgD === "sub" || o.hgD === "rem")) ? o.hgD : "fin";
  const setHgD = (o, d) => { if (d === "fin") delete o.hgD; else o.hgD = d; };
  const parts = () => S.parts2D || [];
  function hgList(){
    const out = [], p = typeof pts === "function" && S.edges ? pts() : [];
    (S.edges || []).forEach((e, i) => { if (e.hg && p[i]){ const a = p[i], b = p[(i + 1) % p.length]; out.push({t: "e", i, a, b, n: 1, d: hgDepthOf(e)}); } });
    parts().forEach((q, i) => { if (q.hg && pState(q) !== "remove") out.push({t: "p", i, a: [q.x1, q.y1], b: [q.x2, q.y2], n: q.hg === 2 ? 2 : 1, d: hgDepthOf(q)}); });
    return out;
  }
  // 深さごとの集計（a=面積㎡・n=面数・plen=間仕切りの長さm：撤去跡の補修用）
  window.hgAreaD = function(){
    const H = S.ch || 2400, D = {fin: {a: 0, n: 0, plen: 0}, sub: {a: 0, n: 0, plen: 0}, rem: {a: 0, n: 0, plen: 0}};
    hgList().forEach(w => {
      const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
      const op = (S.sashes || []).filter(sa => sa.host && sa.host.t === w.t && sa.host.i === w.i).reduce((x, sa) => x + opW308(sa) * sa.h * (sa.n || 1), 0);   /* CAD-308：片引き（戸袋あり）は開口の半分だけ引く */
      const g = D[w.d]; g.a += Math.max(0, (L * H - op) * w.n) / 1e6; g.n += w.n; if (w.t === "p") g.plen += L / 1000;
    });
    return D;
  };
  window.hgArea = function(){
    const H = S.ch || 2400; let a = 0, n = 0;
    hgList().forEach(w => {
      const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
      const op = (S.sashes || []).filter(sa => sa.host && sa.host.t === w.t && sa.host.i === w.i).reduce((x, sa) => x + opW308(sa) * sa.h * (sa.n || 1), 0);   /* CAD-308：片引き（戸袋あり）は開口の半分だけ引く */
      a += Math.max(0, (L * H - op) * w.n) / 1e6; n += w.n;
    });
    return {a, n};
  };
  // 図に描く（解体マークの段：段階2で blk02 の統合 planExtras へ畳み込み済み。hgList はこの IIFE の局所関数のため、段の実体は登録だけを旧位置に残す。HB 内部専用の口で、registry の95種には含めない。統合側では本体→blk07段の後にこの段の文字列が足される）
  HB.__peStage14 = function(P, sc){
    let h = "";
    hgList().forEach(w => {
      const a = P(w.a), b = P(w.b), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      h += `<g pointer-events="none"><line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#E07B00" stroke-width="9" stroke-opacity=".45" stroke-linecap="round"/><line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#E07B00" stroke-width="3" stroke-dasharray="4 4"/>` +
        `<text x="${mx}" y="${my - 8}" text-anchor="middle" class="halo" style="font-size:11px;font-weight:900;fill:#B35F00">${w.d === "rem" ? "撤去" : w.d === "sub" ? "解体・下地から" : "解体"}${w.n === 2 ? "（両面）" : ""}</text></g>`;
    });
    return h;
  };
  // ボタン（CAD-152：チップ列 #partCh の中に置く。旧 #hgRow の横いっぱい1行独占は廃止）
  let hgBr = null; // 枝分かれの状態 {stage:-1|0, depth}
  /* 旧 drawToolsUI ラッパー（別名 dt・後段で解体ボタンを足す）は段階1で blk02 の統合 drawToolsUI へ畳み込み済み（内側 drawToolsUICore の後段として取り込み）。
     後段の実体はこの IIFE の局所関数（paintBtn・renderHgBr・hgBtnTap152）を使うため、統合側が HB 経由で呼べる様に登録だけ残す
     （registry の94種には含めない HB 内部専用の口）。登録の位置は元のラッパーと同じで、このブロック末尾の読み込み時 drawToolsUI() 呼び出しより前。 */
  HB.__dtPost14 = function(){
    const pc = document.getElementById("partCh"); if (!pc) return;
    let b = document.getElementById("hgBtn");
    if (!b){ b = document.createElement("button"); b.className = "p"; b.id = "hgBtn"; b.type = "button";
      b.style.cssText = "color:#B35F00;font-weight:800;min-height:38px";
      b.onclick = () => hgBtnTap152(); }
    if (b.parentNode !== pc) pc.appendChild(b);
    paintBtn();
    let br = document.getElementById("hgBranch");
    if (!br){ br = document.createElement("div"); br.id = "hgBranch"; br.style.cssText = "order:1;background:#fff;border:none;box-shadow:none;padding:2px"; pc.after(br); }
    renderHgBr();
  };
  function paintBtn(){ const b = document.getElementById("hgBtn"); if (b){ b.textContent = HB.__hgMode ? `🧱 解体：選び中（${hgDShort(HB.__hgDepth)}）` : "🧱 解体"; b.setAttribute("aria-pressed", String(!!HB.__hgMode)); } }
  /* CAD-384: 解体の構えを外から落とす入口（置く構え等と重なった時に使う） */
  HB.__hgOff384 = function(){ if (!HB.__hgMode) return; HB.__hgMode = false; paintBtn(); hgChip(); };
  // 枝分かれ（床仕様と同じ「✓ 決定／さらにこだわる」の型）：押す→標準（仕上げ材のみ解体）で
  // 決めるか、さらにこだわるで深さ（仕上げ材のみ／下地から／撤去）を選んでから決める
  function hgBtnTap152(){
    if (HB.__hgMode){ HB.__hgMode = false; paintBtn(); hgChip(); return; }
    hgBr = hgBr ? null : {stage: -1, depth: HB.__hgDepth || "fin"};
    renderHgBr();
  }
  function renderHgBr(){
    const br = document.getElementById("hgBranch"); if (!br) return;
    const pc = document.getElementById("partCh");
    if (!hgBr || !pc || pc.hidden || step !== "M"){ br.innerHTML = ""; br.style.display = "none"; return; }
    const D = hgBr.depth;
    let h = `<div style="font-weight:700;font-size:14px">🧱 解体 <small style="font-weight:400;color:#555">深さ：${hgDName(D)}</small></div>`;
    if (hgBr.stage < 0){
      h += `<p class="hint" style="margin:6px 0 4px">標準（仕上げ材のみ解体）でよければ「OK」。深さを選びたい時は「さらにこだわる」。</p>
        <div style="display:flex;gap:6px;margin-top:8px">
        <button type="button" data-hgdec="1" class="btn pri" style="flex:1">OK（標準で選ぶ）</button>
        <button type="button" data-hgmore="1" class="btn" style="flex:1">さらにこだわる</button>
        <button type="button" data-hgcan="1" class="btn sub" style="flex:0 0 auto">×</button></div>`;
    } else {
      h += `<p class="hint" style="margin:6px 0 4px">解体の深さは？（深さで見積の拾いが変わります）</p>
        <div style="display:flex;flex-wrap:wrap;gap:6px">${HG_D152.map(([v, n]) => `<button type="button" data-hgd="${v}" aria-pressed="${D === v}" style="flex:1 1 30%;min-height:44px">${n}${v === "rem" ? "（壁そのもの）" : ""}</button>`).join("")}</div>
        <div style="display:flex;gap:6px;margin-top:8px">
        <button type="button" data-hgback="1" class="btn sub" style="flex:0 0 auto">← もどる</button>
        <button type="button" data-hgdec="1" class="btn pri" style="flex:1">OK（この深さで選ぶ）</button>
        <button type="button" data-hgcan="1" class="btn sub" style="flex:0 0 auto">×</button></div>`;
    }
    br.innerHTML = h; br.style.display = "block";
    br.querySelectorAll("[data-hgd]").forEach(x => x.onclick = () => { hgBr.depth = x.dataset.hgd; renderHgBr(); });
    const bm = br.querySelector("[data-hgmore]"); if (bm) bm.onclick = () => { hgBr.stage = 0; renderHgBr(); };
    const bb = br.querySelector("[data-hgback]"); if (bb) bb.onclick = () => { hgBr.stage = -1; renderHgBr(); };
    const bc = br.querySelector("[data-hgcan]"); if (bc) bc.onclick = () => { hgBr = null; renderHgBr(); };
    const bd = br.querySelector("[data-hgdec]"); if (bd) bd.onclick = () => {
      HB.__hgDepth = hgBr.depth; hgBr = null; renderHgBr();
      if (HB.__delMode && HB.__delSet) HB.__delSet(false);   /* CAD-384: 消す道具と重ねない */
      if (HB.__floorOff384) HB.__floorOff384(false);   /* CAD-384: 床の構えと重ねない */
      HB.__hgMode = true; paintBtn(); hgChip();
      toast(`解体（${hgDName(HB.__hgDepth)}）：壁をタップ`);
    };
  }
  function hgChip(){
    let c = document.getElementById("hgChip");
    if (!HB.__hgMode || step !== "M"){ if (c) c.remove(); return; }
    if (!c){ c = document.createElement("button"); c.id = "hgChip"; c.type = "button"; c.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:84px;z-index:9000;min-height:40px;padding:0 16px;border-radius:20px;border:2px solid #E07B00;background:#FFF3E0;color:#7A4100;font-size:14px;font-weight:800;box-shadow:0 3px 12px rgba(0,0,0,.25)"; document.body.appendChild(c); c.onclick = () => { HB.__hgMode = false; paintBtn(); hgChip(); }; }
    const h = hgArea(); c.textContent = `いま：解体・${hgDShort(HB.__hgDepth)}（${h.n}面）　やめる ✕`;
  }
  // 壁をタップ
  const slot = document.getElementById("slotM");
  if (slot) slot.addEventListener("pointerdown", e => {
    if (!HB.__hgMode || !HB.__pageM || (e.target.closest && e.target.closest("button"))) return;
    e.preventDefault(); e.stopPropagation();
    const q = toMM(planPt(e)), T = HB.__planT, tol = 28 / (T && T.s ? T.s : 0.05);
    let best = null; const p = pts();
    p.forEach((a, i) => { const r = segDist(q, a, p[(i + 1) % p.length]); if (r.d < tol && (!best || r.d < best.d)) best = {t: "e", i, d: r.d}; });
    parts().forEach((z, i) => { if (pState(z) === "remove") return; const r = segDist(q, [z.x1, z.y1], [z.x2, z.y2]); if (r.d < tol && (!best || r.d < best.d)) best = {t: "p", i, d: r.d}; });
    if (!best){ toast("壁の線の近くをタップしてください"); return; }
    // CAD-152: zo では解体は母屋側の壁（母屋側の辺・既存の間仕切り）だけ。新しく作った壁には使えない
    if (S.mode === "zo"){
      if (best.t === "e" && best.i !== S.house){ toast("解体は母屋側の壁だけです"); return; }
      if (best.t === "p" && pState(parts()[best.i]) !== "keep"){ toast("解体は母屋側の壁だけです"); return; }
    }
    try { pushUndo(); } catch(er){}
    const D = HB.__hgDepth || "fin", DN = hgDName(D);
    if (best.t === "e"){ const ed = S.edges[best.i];
      if (!ed.hg){ ed.hg = true; setHgD(ed, D); toast(`この壁を解体します（${DN}）`); }
      else if (hgDepthOf(ed) !== D){ setHgD(ed, D); toast(`深さを変えました（${DN}）`); }
      else { delete ed.hg; delete ed.hgD; toast("解体をやめました"); } }
    else { const z = parts()[best.i];
      if (!z.hg){ z.hg = 1; setHgD(z, D); toast(`${DN}：間仕切りを片面解体`); }
      else if (hgDepthOf(z) !== D){ setHgD(z, D); toast(`深さを変えました（${DN}）`); }
      else { z.hg = z.hg === 1 ? 2 : 0; if (!z.hg){ delete z.hg; delete z.hgD; toast("解体をやめました"); } else toast(z.hg === 2 ? "両面解体します（もう一度でやめる）" : "片面解体します"); } }
    save(); drawPlan(); hgChip();
  }, true);
  setInterval(() => { if (HB.__hgMode && step !== "M"){ HB.__hgMode = false; paintBtn(); } hgChip(); const pc = document.getElementById("partCh"); if (hgBr && (!pc || pc.hidden || step !== "M")){ hgBr = null; renderHgBr(); } }, 300);
  // 仕様：3つの質問
  function specCard(){
    const st = document.getElementById("st4"); if (!st) return;
    let c = document.getElementById("hgSpec"); const h = hgArea();
    if (!h.n){ if (c) c.remove(); return; }
    const D152 = window.hgAreaD(); const key = [h.n, h.a.toFixed(2), D152.fin.a.toFixed(2), D152.sub.a.toFixed(2), D152.rem.a.toFixed(2), S.hgDan, S.hgShita, S.hgAri].join("|");
    if (!c){ c = document.createElement("div"); c.id = "hgSpec"; c.className = "card"; c.style.cssText = "border:2px solid #E07B00;margin:8px 0"; const ms = st.querySelector(".modeSeg"); if (ms) ms.after(c); else st.prepend(c); }
    if (c.dataset.k === key) return; c.dataset.k = key;
    const seg = (k, opts) => `<div class="seg" style="margin-top:4px">${opts.map(([v, n]) => `<button type="button" data-hk="${k}" data-hv="${v}" aria-pressed="${(S[k] || opts[0][0]) === v}">${n}</button>`).join("")}</div>`;
    const dl152 = [["fin", "仕上げ材のみ"], ["sub", "下地から"], ["rem", "撤去"]].filter(([k]) => D152[k].n > 0).map(([k, n]) => `${n} ${D152[k].n}面・約${fmt(D152[k].a, 1)}㎡`).join("／");
    c.innerHTML = `<h2 style="margin:0 0 4px">🧱 解体（${h.n}面・約${fmt(h.a, 1)}㎡）</h2><p class="hint" style="margin:0 0 6px">壁と深さは「間取り」→「描く・選ぶ」→「解体」で選びます。${dl152}</p>
      ${D152.fin.n + D152.sub.n > 0 ? `<b>解体した所に断熱材を入れる？</b>${seg("hgDan", [["in", "入れる"], ["out", "入れない"]])}` : ""}
      ${D152.fin.n > 0 ? `<b style="display:block;margin-top:8px">下地・間柱・柱の交換（仕上げ材のみの面）</b>${seg("hgShita", [["no", "なし"], ["yes", "あり（予備で見る）"]])}<p class="hint" style="margin:2px 0 0">「下地から解体」の面は、下地の交換を初めから含みます。</p>` : ""}
      ${D152.fin.n + D152.sub.n > 0 ? `<b style="display:block;margin-top:8px">白蟻の被害</b>${seg("hgAri", [["no", "なさそう"], ["maybe", "ありそう（防蟻・補修を見る）"]])}` : ""}`;
    c.querySelectorAll("[data-hk]").forEach(b => b.onclick = () => { S[b.dataset.hk] = b.dataset.hv; save(); c.dataset.k = ""; specCard(); });
  }
  setInterval(() => { try { if (step === 4) specCard(); } catch(e){} }, 400);
  // 見積の行
  /* 旧 fxRows ラッパー（別名 fr・解体の後段）は段階1で blk02 の統合 fxRows へ畳み込み済み（後段2として取り込み）。
     後段は全局（window.hgAreaD 等）だけを使うため実体は統合側へ移し、ここには段の在否の印だけを残す（registry の94種には含めない HB 内部専用の印）。
     なお旧ラッパーが引数 sheet を落としていた点は、統合側の冒頭で再現している。 */
  HB.__fxSeg14 = true;
  // 室内図の「壁の一部を剥がす」：同じ面に重ねない（あとから置いた方を残す）
  /* 旧 save ラッパー（別名 sv・前段で S.fx の demo 重複除去）は段階1で blk02 の統合 save へ畳み込み済み（前段として取り込み）。上の見出しが指す重複除去は、統合 save の前段で行う。 */
  try { drawToolsUI(); } catch(e){}
})();
