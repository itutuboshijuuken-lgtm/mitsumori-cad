
/* ===== CAD-735（Opus）：片引き戸の戸袋の形を、新しい画面の帯から選ぶ。
   記録：sa.tob581 なし＝片側だけ薄い壁（標準・扉はいつも見えて走る）／"both"＝両側薄壁（扉が壁の中に入る・引込み）。
   flip の 2＝戸袋がどちらの端か／flip の 1＝扉が走る面。アウトセット（frame:"outset"）は戸袋なし ===== */
(function(){
  if (window.KATA734) return;
  function ok(sa){ try { return !!(sa && typeof kata308 === "function" && kata308(sa)); } catch(e){ return false; } }
  function toggle(sa){
    if (sa.tob581 === "both"){ delete sa.tob581; delete sa.tobM581; delete sa.tobK581; return "片側だけ薄い壁にしました（扉はいつも見えて走ります。反対側の薄い壁の面にはスイッチ・コンセントを付けられます）"; }
    sa.tob581 = "both"; return "両側薄壁（扉が壁の中に入る形）にしました。戸袋の壁は下地が薄くなるので、どちらの面にもスイッチ・コンセントは付けられません";
  }
  window.KATA734 = { v: 1, ok: ok, toggle: toggle };
})();
