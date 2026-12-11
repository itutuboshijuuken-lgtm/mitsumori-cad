
(function(){
  function isCust(){ try { return !!(window.SHARE722 && SHARE722.role() === "cust"); } catch(e){ return false; } }
  function tick(){ try { var c = isCust(); document.body.classList.toggle("cust842", c); var b = document.getElementById("share842Btn"); if (b){ var t = c ? "送り返す（リンク）" : "お客さんに送る（リンク）"; if (b.textContent !== t) b.textContent = t; } } catch(e){} }
  setInterval(tick, 700); tick();
  /* 見積の画面には行かない（お客さん用は金額なし） */
  try { if (typeof go === "function" && !go.__c842){ var g0 = go; go = function(v){ if (isCust() && (v === 5 || v === "5")){ try { toast("お客さん用では金額は出しません"); } catch(e){} return; } return g0.apply(this, arguments); }; go.__c842 = true; } } catch(e){}
})();
