
/* ===== CAD-319：尺／mm 全体切替の配線 =====
   色切替（◐ 色）の横のボタン #unitBtn319 を押すたびに単位を切り替え、
   gosei-unit-v1 に保存する。切り替え後は drawPlan（寸法画面の札・一覧、
   間取り、置いた物一覧、選択バーを含む）を描き直し、完成図が見えて
   いれば drawIso も描き直す。長さ表示HUD は unit319() を毎回読むので
   そのまま連動する。データ（mm）は一切変えない。
   数字パッドは入力も大きな数字も mm のまま（入力は mm で受ける従来
   通り）。尺モードの時だけ、入力中の値の換算を padExpr の空きへ
   「＝ ○尺○寸」で添える。 */
(function(){ "use strict";
  function $(id){ return document.getElementById(id); }
  function label319(){ var b = $("unitBtn319"); if (b) b.textContent = unit319() === "shaku" ? "単位：尺" : "単位：mm"; }
  function refresh319(){
    try { if (typeof drawPlan === "function" && $("plan")) drawPlan(); } catch(e){}
    try { var s6 = $("st6"); if (s6 && !s6.hidden && typeof drawIso === "function") drawIso(); } catch(e){}
  }
  function wire319(){
    label319();
    var b = $("unitBtn319"); if (!b || b.__wired319) return; b.__wired319 = true;
    b.addEventListener("click", function(){
      try { localStorage.setItem("gosei-unit-v1", unit319() === "shaku" ? "mm" : "shaku"); } catch(e){}
      label319(); refresh319();
    });
  }
  wire319();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire319);
  /* 数字パッド：尺モードの時だけ、入力中の値の換算を添える */
  if (typeof padShow === "function"){
    var origPadShow319 = padShow;
    padShow = function(){
      origPadShow319();
      try {
        if (unit319() !== "shaku") return;
        var ex = $("padExpr"); if (!ex || ex.textContent) return;
        var v = (typeof evalExpr === "function" && typeof padStr !== "undefined") ? evalExpr(padStr) : NaN;
        if (padStr !== "" && isFinite(v)) ex.textContent = "＝ " + shakuFmt319(v);
      } catch(e){}
    };
  }
})();
