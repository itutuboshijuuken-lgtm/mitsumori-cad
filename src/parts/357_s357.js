
/* ===== CAD-545：下駄箱の形（まっすぐ／二の字／コの字）と標準の高さ =====
   翔伍の指示（2026-11-22）：「下駄箱が高さが小さい。一般的な高さに合わせて。二の字・コの字の形のバリエーション増やして。見積もりもね」
   高さの根拠：下の箱 900mm＝LIXIL ラシッサS 玄関収納 ローカウンター型の規格 H08（898mm）。
   背の高い部分 2,140mm＝Panasonic ベリティス 玄関収納コンポリア 据置タイプの全プラン（トール／セパレート／コの字／ロの字）共通高さ。
   上の箱の下端 1,500mm はアプリの設計値（根拠のある規格値ではない）。
   形は o.gs に持つ（無し＝まっすぐ。保存済みの家の下駄箱は今まで通り読める）。
   描画は本体側：2D（ラベル＋コの字の境の線）・3D（geta専用分岐）・見積（正面面積÷0.9mの換算m）。 */
function getaSheet(i){
  const o = S.tenken[i]; if (!o) return;
  const IC = {
    I: '<svg viewBox="0 0 60 44" style="width:52px;height:38px;display:block;margin:0 auto"><rect x="6" y="19" width="48" height="21" fill="#DCE6F0" stroke="#5B6B7A" stroke-width="1.6"/></svg>',
    2: '<svg viewBox="0 0 60 44" style="width:52px;height:38px;display:block;margin:0 auto"><rect x="6" y="25" width="48" height="15" fill="#DCE6F0" stroke="#5B6B7A" stroke-width="1.6"/><rect x="6" y="4" width="48" height="11" fill="#DCE6F0" stroke="#5B6B7A" stroke-width="1.6"/></svg>',
    K: '<svg viewBox="0 0 60 44" style="width:52px;height:38px;display:block;margin:0 auto"><rect x="6" y="4" width="13" height="36" fill="#DCE6F0" stroke="#5B6B7A" stroke-width="1.6"/><rect x="19" y="25" width="35" height="15" fill="#DCE6F0" stroke="#5B6B7A" stroke-width="1.6"/><rect x="19" y="4" width="35" height="11" fill="#DCE6F0" stroke="#5B6B7A" stroke-width="1.6"/></svg>'
  };
  const NM = {I: "まっすぐ", 2: "二の字", K: "コの字"};
  const DS = {I: "高さ900の箱ひとつ", 2: "下の箱＋上の箱（間は開ける）", K: "片側が背の高い箱＋下と上"};
  const render = () => {
    const cur = o.gs === "2" ? "2" : o.gs === "K" ? "K" : "I";
    $("mbox").innerHTML = `<h3>下駄箱の形</h3>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${["I", "2", "K"].map(k => `<button type="button" class="btn sub" data-gs="${k}" style="min-height:88px;padding:6px 2px;${cur === k ? "background:var(--ai);color:#fff" : ""}">${IC[k]}<div style="font-size:14px;font-weight:800">${NM[k]}</div><div style="font-size:10px;line-height:1.3">${DS[k]}</div></button>`).join("")}</div>
    <p style="font-size:12px;color:#555;margin:10px 0 0">高さは標準寸法です。下の箱 900mm、背の高い部分 2,140mm。見積には形の分も入ります。</p>
    <div class="row" style="margin-top:12px"><button class="btn pri" id="gsOk" type="button">閉じる</button></div>`;
    $("gsOk").onclick = () => { $("modal").hidden = true; };
    $("mbox").querySelectorAll("[data-gs]").forEach(b => b.onclick = () => {
      pushUndo();
      if (b.dataset.gs === "I") delete o.gs; else o.gs = b.dataset.gs;
      save(); drawPlan();
      const bar = document.getElementById("selBar"); if (bar) bar.dataset.k = "";
      if (typeof drawSelBar === "function") drawSelBar();
      render();
    });
  };
  $("modal").hidden = false; render();
}
