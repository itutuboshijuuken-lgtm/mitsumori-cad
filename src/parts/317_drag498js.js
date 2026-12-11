
/* ===== CAD-498：物を指で動かしている間も、床（フローリング・畳・タイル）・ドア・窓の見た目を消さない =====
   本人の動画「物を動かす時にフローリングがきえる」。前は動かしている間、速さのために床の素材の貼り付けを全部止めていて、
   平らな色や線だけの床になっていた。重いのは文字の重なり直し（CAD-262/267/271）だけなので、それだけを止め、
   床・畳・タイル・ドア・窓の見た目は動かしている間もそのまま貼る。指を離した後の描き直しも同じ見た目なので、ちらつかない。 */
(function(){ "use strict";
  var prev = window.tidyPlanLabels; if (typeof prev !== "function") return;
  window.tidyPlanLabels = function(){
    var dg = (typeof dragging !== "undefined") ? dragging : null;
    if (!(dg && dg.moved)) return prev.apply(this, arguments);
    window.__lite498 = true; dg.moved = false;
    try { return prev.apply(this, arguments); }
    finally { dg.moved = true; window.__lite498 = false; }
  };
  /* CAD-498 その2：コントローラーの矢印を押すたびに図面がチカチカする（本人の動画）。
     描き直しの直後の装飾の連鎖は、前の装飾が作る模様（畳の写真など）を後ろの装飾が待つ順番になっていて、
     1回目では畳・文字の縮小が付かず、200〜400ms後の見回りで付いていた（その間が「チカチカ」）。
     描き直しと同じ流れの中でもう1回だけ連鎖をかけ、画面に出る前にそろえる（2回目は付いている物は飛ばすので軽い）。 */
  var od = window.drawPlan;
  if (typeof od === "function" && !od.__f498){
    var w = function(){
      var r = od.apply(this, arguments);
      try { if (typeof HB !== "undefined" && HB.__pageM && typeof window.tidyPlanLabels === "function" && !(typeof dragging !== "undefined" && dragging && dragging.moved)) window.tidyPlanLabels(); } catch(e){}
      return r;
    };
    w.__f498 = true; window.drawPlan = w;
  }
})();
