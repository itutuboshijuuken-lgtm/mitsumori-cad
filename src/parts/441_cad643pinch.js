
/* CAD-643：拡大・縮小は「引き伸ばし」でやる（翔伍の決定 2026-11-25 朝）。
   ピンチの最中は図面を描き直さず、ブラウザの引き伸ばし（pz320 の transform）に任せる。
   その間、文字の並べ直し（tidyPlanLabels）も止めて、指を離してから1回だけやる。
   タップの時は今まで通り（ピンチの時だけの決め）。 */
(function(){
  "use strict";
  var orig = window.tidyPlanLabels;
  if (typeof orig !== "function" || orig.__w643) return;
  var pending = false, timer = 0;
  function pinching(){ try { return !!(window.HB && HB.__pinch153State && HB.__pinch153State().mode === "pinch"); } catch(e){ return false; } }
  function later(){
    if (timer) return;
    timer = setInterval(function(){
      if (!pinching()){ clearInterval(timer); timer = 0; if (pending){ pending = false; try { orig(); } catch(e){} } }
    }, 120);
  }
  var wrapped = function(){
    if (pinching()){ pending = true; later(); return; }
    return orig.apply(this, arguments);
  };
  wrapped.__w643 = true;
  window.tidyPlanLabels = wrapped;
})();
