
/* ---------- ①の寸法：入力中も図が見える／光を消す／「寸法を入れる」ボタン／中の物の表示切り替え ---------- */
(function(){
  // 数字パッドが閉じたら（×でも決定でも）、図の大きさと光を元に戻す
  const pad = document.getElementById("pad");
  const resetPlan = () => { if (HB.__padEdgeUI){ HB.__padEdgeUI = false; } const q = document.getElementById("plan"); if (q){ q.style.maxHeight = ""; q.style.margin = ""; } if (HB.__edgeSel != null){ HB.__edgeSel = null; try { drawPlan(); } catch(e){} } };
  if (pad) new MutationObserver(() => { if (pad.hidden) resetPlan(); }).observe(pad, {attributes: true, attributeFilter: ["hidden"]});
  /* 旧 go ラッパー（別名 g0）は段階1で blk02 の統合 go へ畳み込み済み（前段として取り込み）。 */
  /* 旧 drawPlan ラッパー（別名 dp）は段階1で blk02 の統合 drawPlan へ畳み込み済み（前段として取り込み）。 */
  const pl = document.getElementById("plan"), wrap = pl && pl.parentNode;
  if (!wrap) return;
  wrap.style.position = wrap.style.position || "relative";
  const b = document.createElement("button"); b.type = "button"; b.id = "dimShowBtn";
  b.style.cssText = "position:absolute;left:8px;top:8px;z-index:5;min-height:30px;padding:0 10px;border-radius:15px;border:1px solid #C9D2DC;background:rgba(255,255,255,.92);font-size:12px;font-weight:700;color:#2563B0";
  const paint = () => { b.textContent = HB.__dimShowAll ? "👁 中の物：見る" : "👁 中の物：隠す"; };
  paint(); b.onclick = () => { HB.__dimShowAll = !HB.__dimShowAll; paint(); drawPlan(); };
  wrap.appendChild(b);
  const row = document.createElement("div"); row.id = "dimNextRow"; row.style.cssText = "margin-top:8px;display:none";
  row.innerHTML = '<button type="button" id="dimNext" class="btn pri" style="width:100%;min-height:54px;font-size:17px"></button>';
  wrap.after(row);
  row.querySelector("button").onclick = () => { const i = S.edges ? S.edges.findIndex(x => !x.set && !x.auto) : -1; if (i >= 0) editEdge(i); };
  const upd = () => {
    const onM = !!HB.__pageM, u = S.edges ? S.edges.filter(x => !x.set && !x.auto).length : 0;
    b.style.display = onM ? "none" : ""; row.style.display = (!onM && S.edges && u > 0) ? "" : "none";
    if (u > 0) row.querySelector("button").textContent = "▶ 寸法を入れる（オレンジの辺 あと" + u + "か所）";
  };
  const ds = document.getElementById("dimStatus"); if (ds) new MutationObserver(upd).observe(ds, {childList: true});
  upd();
})();
