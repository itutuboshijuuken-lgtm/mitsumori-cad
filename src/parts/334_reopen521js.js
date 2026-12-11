
/* CAD-521（作り直しT2）：物を選ぶと一覧は閉じる（従来通り）。もう一度置く時は
   丸ボタンで今の手順を押すと一覧が開き直す。手順を切り替えた時は従来通り
   （setStep399 本体）に任せ、今の手順と同じ手順が押された時だけ、
   閉じた印（body.ux-sheet-off）を外して一覧を出し直す。
   チュートリアル中は触らない。 */
(function () {
  "use strict";
  try {
    var orig = window.HB && HB.__setStep399;
    if (typeof orig !== "function" || orig.__wrap521) return;
    var w = function (ns) {
      var cur = null;
      try { cur = (typeof HB.__step399 === "function") ? HB.__step399() : null; } catch (e) {}
      var r = orig.apply(this, arguments);
      try {
        if (ns && ns === cur && (ns === "ds" || ns === "put")
            && !document.body.classList.contains("nbtutRun")) {
          document.body.classList.remove("ux-sheet-off");
        }
      } catch (e) {}
      return r;
    };
    w.__wrap521 = 1;
    HB.__setStep399 = w;
  } catch (e) {}
})();
