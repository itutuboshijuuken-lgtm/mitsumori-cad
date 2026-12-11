
/* ---------- CAD-26：練習では、置く場所も光らせて示す（固定の家：5,460×3,640・mm座標で正確に） ---------- */
(function(){
  "use strict";
  let mkEl = null;
  function spot(){
    const b = document.getElementById("nbBub"); if (!b || b.offsetParent === null && b.style.display === "none") return null;
    const t = b.textContent || "";
    if (!/光っている所/.test(t)) return null;
    if (/ドアも、壁をタップ/.test(t)) return {mx: 1820, my: 682, s: 46};
    if (/窓は、壁をタップ/.test(t)) return {mx: 3470, my: 0, s: 46};
    if (/玄関も、同じく/.test(t)) return {mx: 2730, my: 3640, s: 46};
    if (/ぐるっと囲って/.test(t)) return {mx: 910, my: 682, s: 72};
    if (/便器を置くと/.test(t)) return {mx: 910, my: 682, s: 46};
    return null;
  }
  function tick(){
    const sp = null; /* CAD-35: 旧マーカー停止（案内はフェーズのスポットに一本化） */
    const pl = document.getElementById("plan");
    if (!sp || !pl){ if (mkEl){ mkEl.remove(); mkEl = null; } return; }
    const r = pl.getBoundingClientRect(); if (!r.width){ if (mkEl){ mkEl.remove(); mkEl = null; } return; }
    let cl = null;
    try {
      const a = toMM([0, 0]), b2 = toMM([100, 0]), c = toMM([0, 100]);
      const pt = pl.createSVGPoint();
      pt.x = (sp.mx - a[0]) / (b2[0] - a[0]) * 100; pt.y = (sp.my - a[1]) / (c[1] - a[1]) * 100;
      cl = pt.matrixTransform(pl.getScreenCTM());
    } catch(e){}
    if (!cl){ if (mkEl){ mkEl.remove(); mkEl = null; } return; }
    if (!mkEl){
      mkEl = document.createElement("div"); mkEl.id = "nbSpot";
      mkEl.style.cssText = "position:fixed;z-index:99997;pointer-events:none;border:3px solid #FF6A00;border-radius:50%;background:rgba(255,170,0,.25);animation:nbPulse 1s ease-in-out infinite";
      document.body.appendChild(mkEl);
    }
    mkEl.style.width = sp.s + "px"; mkEl.style.height = sp.s + "px";
    mkEl.style.left = (cl.x - sp.s / 2) + "px";
    mkEl.style.top = (cl.y - sp.s / 2) + "px";
  }
  setInterval(tick, 300);
})();
