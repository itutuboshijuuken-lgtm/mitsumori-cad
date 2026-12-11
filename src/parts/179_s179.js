
(function(){ "use strict";
  /* 対象は #st4 の中の、data-dan ボタンを持つ .sprow（断熱材の床・壁・天井）だけ。
     元の2ボタンは残して隠し、スイッチは「もう一方のボタン」を click() するだけ。
     状態表示は元ボタンの aria-pressed（本体 drawSpec が付ける）を写す。未設定の間は S の値で代用。 */
  function danRows(){
    return [].slice.call(document.querySelectorAll("#st4 .sprow")).filter(function(r){ return !!r.querySelector("[data-dan]"); });
  }
  function stateOf(onBtn){
    var ap = onBtn.getAttribute("aria-pressed");
    if (ap !== null) return ap === "true";
    try { return !!S[onBtn.dataset.dan]; } catch(e){ return false; }
  }
  function sync(){
    try {
      danRows().forEach(function(r){
        var seg = r.querySelector(".seg"); if (!seg) return;
        var bs = seg.querySelectorAll("[data-dan]"); if (bs.length !== 2) return;
        var onBtn = null, offBtn = null;
        bs.forEach(function(b){ if (b.dataset.v === "1") onBtn = b; else offBtn = b; });
        if (!onBtn || !offBtn) return;
        var sw = r.querySelector(":scope > .sw257");
        if (!sw) {
          sw = document.createElement("button"); sw.type = "button"; sw.className = "sw257";
          sw.innerHTML = '<span class="swT257"></span>';
          sw.addEventListener("click", function(){ (stateOf(onBtn) ? offBtn : onBtn).click(); });
          seg.parentNode.insertBefore(sw, seg.nextSibling);
        }
        seg.classList.add("hidSw257");
        var on = stateOf(onBtn);
        sw.setAttribute("aria-pressed", String(on));
        var t = sw.querySelector(".swT257"), tx912 = on ? "入れる" : "なし"; if (t && t.textContent !== tx912) t.textContent = tx912;   /* CAD-912（Fable）：同じ字を書き直さない。中身を書き換えるたびに、画面ぜんたいの見た目の計算し直し（CSS の :has のため）が起きて、立体・図面がカクついていた */
        /* 灰色で押せない行（rfHideNA が行ごと pointer-events:none にした時）はスイッチも押せなくする */
        sw.disabled = (r.style.pointerEvents === "none");
      });
    } catch(e){}
  }
  setInterval(sync, 400); sync();
})();
