
/* ---------- CAD-9：なぞっている間は、案内の再描画を止める ---------- */
(function(){
  document.addEventListener("pointerdown", e => {
    const t = e.target;
    if (t && t.closest && t.closest("#draw, #plan")) HB.__inkActive = true;
  }, true);
  const off = () => { HB.__inkActive = false; };
  window.addEventListener("pointerup", off, true);
  window.addEventListener("pointercancel", off, true);
  window.addEventListener("blur", off);
})();
