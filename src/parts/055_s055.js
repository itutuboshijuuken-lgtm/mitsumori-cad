
/* ---------- CAD-7：初回は新築だけ／チュートリアル中は点滅した所だけ触れる ---------- */
(function(){
  const DONEK = "gosei-nbtut-done-v2";
  const tutCompleted = () => { try { return !!localStorage.getItem(DONEK); } catch(e){ return false; } };
  HB.__nbTutCompleted = tutCompleted;
  document.addEventListener("click", e => {
    if (window.TUT_AUTO_START === false) return; /* CAD-126：自動開始を止めている間は、モードのロックも掛けない */
    if (tutCompleted()) return;
    const t = e.target;
    if (!t || !t.closest) return;
    const m = t.closest("[data-mode]");
    if (m && m.dataset.mode !== "zo"){
      e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      try { toast("最初は新築で覚えます。チュートリアルを終えると選べます"); } catch(err){}
      return;
    }
    if (t.closest("#introBtn") || t.closest("#sampleBtn")){
      e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      try { toast("最初は新築で覚えます。チュートリアルを終えると選べます"); } catch(err){}
    }
  }, true);
  let lastToast = 0;
  function lockOn(){ return HB.__nbtut === 1 && !tutCompleted(); }
  function allowed(t){
    if (!t) return false;
    const el = t.nodeType === 1 ? t : t.parentElement;
    if (!el || !el.closest) return false;
    if (el.closest("#nbBub") || el.closest("#nbEnd") || el.closest("#nbQuit") || el.closest("#nbSkip") || el.closest("#modal") || el.closest("#shoruiWrap") || el.closest("#selBar")) return true;
    const tg = HB.__nbTutTarget;
    const tgInPad = !!(tg && tg.closest && tg.closest("#pad"));
    if (!tgInPad && el.closest("#pad")) return true;
    if (tg){
      if (el === tg || tg.contains(el) || el.contains(tg)) return true;
      if (tg.dataset && tg.dataset.edge != null){ const de = el.closest && el.closest("[data-edge]"); if (de && de.dataset.edge === tg.dataset.edge) return true; }
      if (tg.id === "elevBox" && el.closest("#iso")) return true;
      if (tg.id === "iso" && el.closest("#elevBox")) return true;
    }
    return false;
  }
  ["pointerdown", "click"].forEach(ev => document.addEventListener(ev, e => {
    if (!lockOn()) return;
    if (allowed(e.target)) return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    const now = Date.now();
    if (now - lastToast > 3000){ lastToast = now; try { const bb = document.querySelector("#nbBub b"); const sy = bb ? String(bb.textContent || "").replace("👆", "").trim() : ""; toast(sy ? "いまは「" + sy + "」の途中です。光っている所だけ、押せます" : "光っている所だけ、押せます"); } catch(err){} }
  }, true));
})();
