
/* ---------- 間取り：物を選んでいる間は、いらない物を閉じて図面を大きく ---------- */
(function(){
  setInterval(() => {
    const b = document.getElementById("selBar");
    const on = typeof step !== "undefined" && step === "M" && b && !b.hidden;
    if (document.body.classList.contains("mSel") !== !!on){ document.body.classList.toggle("mSel", !!on); try { if (typeof window.__pinchBusy374 === "function" && window.__pinchBusy374()){ if (typeof window.__dpDefer374 === "function") window.__dpDefer374(); } else if (!(window.__dpAt338 && Date.now() - window.__dpAt338 < 250)) drawPlan(); } catch(e){} }   /* CAD-374：ピンチ中なら描き直しを遅らせる */
  }, 150);
})();
