
/* ===== CAD-338：なぞり終えの描き直しを1回にまとめるための印 =====
   drawPlan が走るたびに時刻を window.__dpAt338 へ記録する。
   drawSelBar0 の setTimeout(0) 予約分と mSel 見張りタイマー分は、直前
   （250ms以内）に drawPlan が走っていたら自分の描き直しだけを省く
   （選択バーの表示・mSel の追随そのものは従来通り）。印が無い場合は
   従来通り描くので、読み込み直後の動きは変わらない。 */
(function(){
  "use strict";
  if (window.__dpWrap338) return;
  window.__dpWrap338 = true;
  if (typeof window.drawPlan === "function"){
    var _dp338 = window.drawPlan;
    window.drawPlan = function(){ window.__dpAt338 = Date.now(); return _dp338.apply(this, arguments); };
  }
})();
