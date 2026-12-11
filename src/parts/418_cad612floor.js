(() => {
  const HB = window.HB || {};
  if (!HB.__ltSeg77 || HB.__ltSeg77.__w612) return;
  const orig = HB.__ltSeg77;
  function roomRectOf(mm){
    try { const rr = roomRectAt(mm[0], mm[1]); return (rr && !rr.bad) ? rr : null; } catch(e){ return null; }
  }
  function fillsRoom(r, rr){
    return Math.abs(r.x0-rr.x0)<200 && Math.abs(r.y0-rr.y0)<200 && Math.abs(r.x1-rr.x1)<200 && Math.abs(r.y1-rr.y1)<200;
  }
  function hitFloor(mm){
    const T = S.tatami || [];
    for (let i = T.length - 1; i >= 0; i--){
      const r = T[i];
      if (!r) continue;
      if (mm[0] < r.x0 || mm[0] > r.x1 || mm[1] < r.y0 || mm[1] > r.y1) continue;
      if (r.h || r.fk === 'flAge') return -1;
      return i;
    }
    return -1;
  }
  function finishKey(r){ return r.fk || r.st || ''; }
  function groupOf(i){
    const T = S.tatami || []; const r0 = T[i]; if (!r0) return [i];
    let cid = null;
    try { const c = roomAt((r0.x0 + r0.x1) / 2, (r0.y0 + r0.y1) / 2); cid = c ? c.cid : null; } catch(e){}
    const fk = finishKey(r0); const out = [];
    T.forEach((r, j) => {
      if (!r || r.h || r.fk === 'flAge' || finishKey(r) !== fk) return;
      let cj = null;
      try { const c = roomAt((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2); cj = c ? c.cid : null; } catch(e){}
      if (cj === cid) out.push(j);
    });
    return out.length ? out : [i];
  }
  HB.__ltSeg77 = function(mm){
    try {
      if (window.__flEdit612){
        const r = orig(mm);
        if (r){ window.__flEdit612 = false; HB.__floorTab = window.__flPrevTab612; }
        return r;
      }
      if ((HB.__floorArm || HB.__floorTab)) return orig(mm);
      if (HB.__pageM && HB.__step399() === 'all' && !(typeof enclMode !== 'undefined' && enclMode)
          && !HB.__put && !(typeof ltTool !== 'undefined' && ltTool)
          && !(typeof toolOpen !== 'undefined' && toolOpen)){
        const i = hitFloor(mm);
        if (i >= 0 && HB.__openRoomContext24){
          window.__flGrp612 = { i: i, mm: [mm[0], mm[1]], recs: groupOf(i) };
          HB.__openRoomContext24(mm);
          setTimeout(addGrpBtn, 250); setTimeout(addGrpBtn, 800);
          return true;
        }
      }
    } catch(e){}
    return orig(mm);
  };
  HB.__ltSeg77.__w612 = true;
  const bar = document.getElementById('roomBar176');
  function addGrpBtn(){
    try {
      if (!bar || bar.hidden || !window.__flGrp612) return;
      if (bar.querySelector('[data-flgrp612]')) return;
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:6px;margin-top:6px';
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.flgrp612 = '1'; b.textContent = '置いた範囲を直す';
      b.style.cssText = 'flex:1;min-height:42px;font-weight:700;border:1px solid var(--line);border-radius:8px;background:#fff';
      b.onclick = () => {
        const g = window.__flGrp612; window.__flGrp612 = null;
        if (HB.__closeRoom176) HB.__closeRoom176();
        if (!g) return;
        window.__flPrevTab612 = HB.__floorTab;
        window.__flEdit612 = true;
        HB.__floorTab = true;
        try { if (HB.__partDrawOff) HB.__partDrawOff(true); } catch(e){}
        const hint = document.querySelector('#oak556 .shelfHint');
        if (hint){ hint.textContent = 'もう一度その床をタップすると、置いた範囲を直せます'; hint.hidden = false; }
        clearTimeout(window.__flEditTimer612);
        window.__flEditTimer612 = setTimeout(() => { window.__flEdit612 = false; HB.__floorTab = window.__flPrevTab612; }, 20000);
      };
      row.append(b);
      bar.append(row);
    } catch(e){}
  }
  if (bar) new MutationObserver(addGrpBtn).observe(bar, { childList: true, attributes: true, attributeFilter: ['hidden'] });
  const DIRECT612 = { flComp: 1, floorFin: 1, flCF: 1, flMuku: 1, flMuku30: 1 };
  function stdDet612(fk){
    if (fk === 'flComp') return { mat: 'comp', paint: 'uv' };
    if (fk === 'flCF') return { cf: 'home' };
    if (fk === 'flMuku') return { t: 15, sp: 'nara', fin: 'none', color: 'clear' };
    if (fk === 'flMuku30') return { t: 30, sp: 'nara', fin: 'none', color: 'clear' };
    return null;
  }
  window.addEventListener('click', e => {
    let g = window.__flGrp612;
    if (!g || !g.recs || !g.recs.length){
      try {
        if (HB.__multi375 && HB.__multi375()) return;
        const bp = HB.__roomPt433 && HB.__roomPt433();
        if (!bp) return;
        const gi = hitFloor(bp);
        if (gi < 0) return;
        g = { recs: groupOf(gi) };
      } catch(err){ return; }
    }
    const b = e.target && e.target.closest ? e.target.closest('#floorPanel [data-flk]') : null;
    if (!b) return;
    const chip = b.dataset.flk;
    if (!DIRECT612[chip]) return;
    e.stopPropagation(); e.preventDefault();
    const fk = chip === 'flMuku30' ? 'flMuku' : chip;
    const det = stdDet612(chip);
    const T = S.tatami || [];
    try { if (typeof pushUndo === 'function') pushUndo(); } catch(err){}
    g.recs.forEach(j => { const r = T[j]; if (!r) return;
      r.fk = fk; r.st = 'fl:' + fk;
      if (det) r.det = JSON.parse(JSON.stringify(det)); else delete r.det;
      delete r.tk388; });
    try { save(); } catch(err){}
    try { drawPlan(); } catch(err){}
    try { toast('床を' + (b.textContent || '').trim() + 'にしました'); } catch(err){}
    try { if (HB.__floorOff384) HB.__floorOff384(); } catch(err){}
    window.__flGrp612 = null;
    try { if (HB.__closeRoom176) HB.__closeRoom176(); } catch(err){}
  }, true);
})();