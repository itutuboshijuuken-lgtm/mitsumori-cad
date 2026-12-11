
/* CAD-644：文字の並べ直し（tidyPlanLabels）は、タップのたびに何度も
   フルで走って画面を止めていた（実測：1タップで遅い実行が3回・合計約2秒）。
   並べ直しは「最後の描き直しが終わってから1回」で足りるので、
   呼び出しをまとめる：最後の呼び出しから250ms後に1回だけ実行する
   （待ち続けても900msで必ず1回は実行する）。 */
(function(){
  "use strict";
  var orig = window.tidyPlanLabels;
  if (typeof orig !== "function" || orig.__w644) return;
  var timer = 0, firstAt = 0;
  function run(){ timer = 0; firstAt = 0; try { orig(); } catch(e){} }
  var wrapped = function(){
    var now = performance.now();
    if (!firstAt) firstAt = now;
    if (timer) clearTimeout(timer);
    var wait = Math.min(250, Math.max(0, firstAt + 900 - now));
    timer = setTimeout(run, wait === 250 ? 250 : Math.max(30, wait));
    return undefined;
  };
  wrapped.__w644 = true;
  window.tidyPlanLabels = wrapped;
})();
