
/* ===== CAD-253：「置く」中の帯（全画面で手順タブが見えない間の案内）と、仕様「床の見切り」の結線 ===== */
(function(){ "use strict";
  /* ---- 置く帯：全画面（fsDraw）で物を構えている間だけ、上に細い帯を出す。
         帯の「終了」は選択バーの sbOk（終了）と同じ解除（構え・選択・照明の構えを落として再描画）。 ---- */
  let band = null;
  const syncBand = () => {
    try {
      if (!band){
        band = document.createElement("div"); band.id = "putBand253";
        band.innerHTML = `<span class="pbLbl253"></span><button type="button">終了</button>`;
        band.querySelector("button").onclick = () => {
          try { sel = null; } catch(e){}
          HB.__put = null; HB.__sashAct = null; HB.__ltAct = null;
          try { ltTool = null; } catch(e){}
          try { toolOpen = null; } catch(e){}   /* CAD-272: 「終了」でシートも閉じる。toolOpen が残っていると、ux-sheet-off が外れた途端に前のカテゴリのシートが開き直してしまった */
          try { window.grp136 = null; } catch(e){}   /* CAD-272: 置く側の状態も落とす（残すと「置く」タブがトグルの閉じる側に倒れ、次に置く時に2度押しになった） */
          try { drawToolsUI(); } catch(e){}
          try { drawPlan(); } catch(e){}
          try { toast("終了しました"); } catch(e){}
          syncBand();
        };
        document.body.appendChild(band);
      }
      const modal = document.getElementById("modal");
      const on = !!(HB.__pageM && document.body.classList.contains("fsDraw") && (HB.__put || (typeof ltTool !== "undefined" && ltTool)) && !document.body.classList.contains("nbtutRun") && !(modal && !modal.hidden));
      band.classList.toggle("on253", on);
      if (on) band.querySelector(".pbLbl253").textContent = "置くモード中：" + (HB.__put ? HB.__put.label : (typeof LTN !== "undefined" && ltTool ? LTN[ltTool] : ""));
    } catch(e){}
  };
  setInterval(syncBand, 250);
  /* ---- 床の見切り（記録と表示だけ。見積の計算には一切使わない） ---- */
  document.addEventListener("click", e => {
    try { const b = e.target && e.target.closest ? e.target.closest("[data-mk253]") : null; if (!b) return; S.mikiri253 = b.dataset.mk253; save(); syncMk(); } catch(err){}
  }, true);
  const syncMk = () => {
    try {
      const seg = document.getElementById("mikiriSeg253"); if (!seg || typeof S === "undefined" || !S) return;
      const v = S.mikiri253 === "nashi" ? "nashi" : "ari";
      seg.querySelectorAll("[data-mk253]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mk253 === v)));
    } catch(e){}
  };
  setInterval(syncMk, 600);
})();
