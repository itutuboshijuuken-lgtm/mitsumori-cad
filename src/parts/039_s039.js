
/* ---------- 業者表示（電気・クロス）：工事がある部屋のボタンを点滅させる ---------- */
(function(){
  const st = document.createElement("style");
  st.textContent = "@keyframes trB{0%,100%{background:#FFD400;color:#222}50%{background:#FFF3B0;color:#222}} .trBlink{animation:trB .9s ease-in-out infinite!important;border-color:#E0A800!important;font-weight:900!important}";
  document.head.appendChild(st);
  const EL = ["outlet", "switch", "alarm", "sconce", "indirect"], CR = ["accent", "niche"];
  function workRooms(tr){
    const set = new Set(), R = roomsCalc(), add = r => { if (r && r.cid != null) set.add(r.cid); };
    if (tr === "elec") (S.lights || []).forEach(l => add(roomAt(l.x, l.y)));
    if (tr === "cross") R.rooms.forEach(r => { const c = crossOf(r); if (c.wall || c.ceil) add(r); });
    const ks = tr === "elec" ? EL : tr === "cross" ? CR : [];
    if (ks.length && (S.fx || []).some(f => ks.includes(f.k))){
      const g = fxProj();
      (S.fx || []).forEach(f => { if (!ks.includes(f.k)) return;
        try { const w = fxWall(g, f.w), u = f.u || 0, x = w.a[0] + w.ux * u, y = w.a[1] + w.uy * u, nx = -w.uy, ny = w.ux;
          add(roomAt(x + nx * 250, y + ny * 250)); add(roomAt(x - nx * 250, y - ny * 250)); } catch(e){} });
    }
    return set;
  }
  function mark(){
    try {
      const bs = document.querySelectorAll("[data-rm]"); if (!bs.length) return;
      const tr = HB.__trade; let set = null;
      if (tr && bs[0].offsetParent !== null) set = workRooms(tr);
      bs.forEach(b => { const on = !!set && b.dataset.rm !== "all" && set.has(+b.dataset.rm) && b.getAttribute("aria-pressed") !== "true"; b.classList.toggle("trBlink", on); });
    } catch(e){}
  }
  window.trMark = mark;
  document.addEventListener("click", () => { setTimeout(mark, 50); setTimeout(mark, 400); }, true);
  setInterval(mark, 800);
})();
