
/* ---------- CAD-308: コントローラーに「戸袋の向き」ボタン（片引き戸を選んでいる時） ---------- */
(function(){
  /* 旧 drawSelBar ラッパーの後段と同じ作法：統合側が HB 経由で呼ぶ登録だけ置く（実体 addTobukuro308 はこの IIFE の局所関数）。
     吊元ボタン（blk08・dsbPost08）と同じ位置（.sbL.o）・同じ操作感。ボタンには戸袋の位置の小さい絵を出し、
     左／右の文字では選ばせない（メーカーで左右の呼び方が食い違うため。study-katabiki-2026-11-16.md）。 */
  HB.__dsbPost308 = addTobukuro308;
  function pic308(pk){
    /* 小さい絵（模式図）：上の太線＝壁、下の線＝扉。戸袋の半分は灰色の地＋破線の扉、開口の半分は実線の扉。
       pk=true（flip ビット2）で戸袋は右半分（B 側）。絵の左右はサッシの A→B の向きに対応する */
    const op = pk ? [2, 19] : [20, 37], pb = pk ? [20, 37] : [2, 19];
    return `<svg width="40" height="15" viewBox="0 0 40 15" aria-hidden="true"><rect x="${pb[0]}" y="1" width="17" height="13" fill="#C9D2DC"/><line x1="2" y1="5" x2="38" y2="5" stroke="#3E4A57" stroke-width="2.4"/><line x1="${op[0] + 1}" y1="10.5" x2="${op[1] - 1}" y2="10.5" stroke="#3E4A57" stroke-width="2"/><line x1="${pb[0] + 1}" y1="10.5" x2="${pb[1] - 1}" y2="10.5" stroke="#3E4A57" stroke-width="2" stroke-dasharray="3 2"/></svg>`;
  }
  function addTobukuro308(){
    const bar = document.getElementById("selBar"); if (!bar || bar.hidden || !sel || sel.t !== "o") return;
    const s = S.sashes[sel.i]; if (!s) return;
    const k = kata308(s); if (!k || k.out) return;   /* 対象は戸袋ありの片引きだけ（アウトセットには戸袋が無い） */
    const box = bar.querySelector(".sbL.o"); if (!box || box.querySelector("#sbTob308")) return;
    const b = document.createElement("button"); b.type = "button"; b.id = "sbTob308";
    b.innerHTML = `<span style="display:inline-flex;align-items:center;gap:5px">${pic308(k.pk)}<span>戸袋</span></span>`;
    box.appendChild(b);
    box.style.gridTemplateRows = "repeat(" + box.querySelectorAll("button").length + ",34px)";
    b.onclick = () => { pushUndo(); s.flip = (s.flip || 0) ^ 2; save(); drawPlan(); };
  }
})();
