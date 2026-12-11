
/* CAD-641: 選んだ時に道具棚(oak556)が隠れて図面の枠(slotM)が一瞬伸び、
   その瞬間のレイアウトでブラウザが図面のスクロール位置を 0 に戻してしまう
   （図面が上にビクッと跳ぶ）。チェック等の見張りが後から触っても同じ事が起きる。
   棚や見張りの出し入れ自体は変えず、表示位置(PV)が変わっていないのに
   スクロールだけ 0 へ飛んだ時だけ、直前の位置へ戻す。本物の指が図面に
   触れている間と、PV（拡大・中心）が変わった時は一切触らない。 */
(function(){
  "use strict";
  var fingers = 0, good = null, running = false;
  function getCard(){ var pl = document.getElementById("plan"); return pl ? pl.parentNode : null; }
  document.addEventListener("pointerdown", function(e){
    if (e.pointerType === "touch" || e.pointerType === "pen") fingers++;
  }, true);
  ["pointerup", "pointercancel"].forEach(function(ev){
    document.addEventListener(ev, function(e){
      if ((e.pointerType === "touch" || e.pointerType === "pen") && fingers > 0) fingers--;
    }, true);
  });
  function fp(){ try { return (typeof PV !== "undefined") ? (PV.z + "|" + PV.cx + "|" + PV.cy) : ""; } catch(e){ return ""; } }
  function loop(){
    if (!running) return;
    try {
      if (!(window.HB && HB.__pageM)){ running = false; good = null; return; }
      if (fingers === 0){
        var c = getCard();
        if (c){
          var f = fp(), st = c.scrollTop, sl = c.scrollLeft;
          if (!good || good.f !== f){
            good = { f: f, st: st, sl: sl };
          } else if (st !== good.st || sl !== good.sl){
            if (st === 0 && good.st > 0 && good.st <= c.scrollHeight - c.clientHeight + 2) c.scrollTop = good.st;
            else if (st !== 0) good.st = st;
            if (sl === 0 && good.sl > 0 && good.sl <= c.scrollWidth - c.clientWidth + 2) c.scrollLeft = good.sl;
            else if (sl !== 0) good.sl = sl;
          }
        }
      }
    } catch(e){}
    requestAnimationFrame(loop);
  }
  var orig = window.drawPlan;
  if (typeof orig !== "function" || orig.__w641) return;
  var wrapped = function(){
    var r = orig.apply(this, arguments);
    try {
      if (window.HB && HB.__pageM && !running){ running = true; requestAnimationFrame(loop); }
    } catch(e){}
    return r;
  };
  wrapped.__w641 = true;
  window.drawPlan = wrapped;
})();
