
/* ---------- CAD-80: コントローラーに「吊元」ボタン（ドア系を選んでいる時） ---------- */
(function(){
  /* 旧 drawSelBar ラッパー（別名 dsb2・後段で addHinge）は段階1で blk02 の統合 drawSelBar へ畳み込み済み（後段として取り込み）。
     addHinge はこの IIFE の局所関数（関数宣言で巻き上げられるため、この位置で参照できる）のため、統合側が HB 経由で呼べる様に登録だけ残す
     （registry の94種には含めない HB 内部専用の口）。 */
  HB.__dsbPost08 = addHinge;
  function addHinge(){
    const bar = document.getElementById("selBar"); if (!bar || bar.hidden || !sel || sel.t !== "o") return;
    const s = S.sashes[sel.i]; if (!s || typeOf(s) !== "door") return;
    const box = bar.querySelector(".sbL.o"); if (!box || box.querySelector("#sbHinge")) return;
    const b = document.createElement("button"); b.type = "button"; b.id = "sbHinge"; b.textContent = "吊元";
    box.appendChild(b);
    box.style.gridTemplateRows = "repeat(" + box.querySelectorAll("button").length + ",34px)";
    b.onclick = () => { pushUndo(); s.flip = (s.flip || 0) ^ 2; save(); drawPlan(); };
  }
})();
