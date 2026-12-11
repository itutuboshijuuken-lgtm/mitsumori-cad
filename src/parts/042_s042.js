
/* ---------- 勾配天井（部屋ごと）：天井の面積は斜めの分だけ増え、壁の面積は平均の高さで出る ---------- */
function slopeFactor(sl, bb){
  if (!sl || !bb) return 1;
  const span = (sl.hs === "u" || sl.hs === "d") ? bb.h : bb.w; if (!(span > 0)) return 1;
  const d = Math.abs((sl.hi || 0) - (sl.lo || 0)); return Math.sqrt(1 + (d / span) * (d / span));
}
(function(){
  /* 旧 roomStats ラッパー（別名 rs・後段で勾配の面積補正 cf／ca を付ける）と旧 roomChOf ラッパー（別名 rc・前段で勾配天井の平均高を返す）は段階2で blk02 の統合 roomStats／roomChOf へ畳み込み済み（後段・前段とも原文 verbatim を統合側へ移設）。
     両ラッパーは同じこの IIFE にあり評価タイミングが同じため、印は HB.__rsSeg24 を共用する。
     このブロックが読み込まれた事を統合側が判別できるよう、印だけを残す（HB 内部専用の印。registry の95種には含めない）。
     slopeFactor・slopeHtml・slopeBind はこのブロックのトップレベル関数のまま残置・無変更。 */
  HB.__rsSeg24 = true;
})();
function slopeHtml(g, r){
  const sl = g.sl, on = c => c ? "background:var(--ai);color:#fff" : "", bt = "min-height:42px;font-size:14px;padding:0 4px;";
  let h = `<h3 style="font-size:14px;margin:10px 0 2px">天井の形</h3><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px"><button type="button" class="btn sub" data-slf="0" aria-pressed="${!sl}" style="${bt}${on(!sl)}">平ら</button><button type="button" class="btn sub" data-slf="1" aria-pressed="${!!sl}" style="${bt}${on(!!sl)}">勾配天井</button></div>`;
  if (sl){
    const D = [["u", "上"], ["r", "右"], ["d", "下"], ["l", "左"]];
    h += `<p class="hint" style="margin:4px 0">低い側と高い側の高さを入れます。壁と天井の面積に入ります（壁は平均の高さ）。</p><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px"><button type="button" class="btn sub" data-slh="lo" style="${bt}">低い側 ${fmt(sl.lo)}</button><button type="button" class="btn sub" data-slh="hi" style="${bt}">高い側 ${fmt(sl.hi)}</button></div><p class="hint" style="margin:6px 0 2px">高い側は、図のどっち？</p><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">${D.map(([v, n]) => `<button type="button" class="btn sub" data-sld="${v}" aria-pressed="${sl.hs === v}" style="${bt}${on(sl.hs === v)}">${n}</button>`).join("")}</div>`;
  }
  return h;
}
function slopeBind(g, r, set, paint){
  const q = s => document.querySelectorAll("#mbox " + s);
  q("[data-slf]").forEach(b => b.onclick = () => { if (b.dataset.slf === "0") set("sl", null); else if (!g.sl) set("sl", {lo: S.ch || 2400, hi: (S.ch || 2400) + 600, hs: "u"}); });
  q("[data-sld]").forEach(b => b.onclick = () => set("sl", Object.assign({}, g.sl, {hs: b.dataset.sld})));
  q("[data-slh]").forEach(b => b.onclick = () => {
    const k = b.dataset.slh; $("modal").hidden = true;
    openPad({title: `${roomLbl(r)}　${k === "lo" ? "低い側" : "高い側"}の天井高`, sub: "床から天井まで", unit: "mm", value: g.sl[k] || "", done: x => { if (x) set("sl", Object.assign({}, g.sl, {[k]: Math.max(1800, Math.min(9000, x))})); }});
    const tm = setInterval(() => { if ($("pad").hidden){ clearInterval(tm); $("modal").hidden = false; paint(); } }, 150);
  });
}
