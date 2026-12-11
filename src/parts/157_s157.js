
/* ===== CAD-252：表示まわりの直し（小さい文字は拡大時だけ出す／壁に吸い付く所の予告） ===== */
(function(){ "use strict";
  /* 全体表示（1.5倍未満）では .zx252 の文字（間仕切りラベル・ドアの弧と重なる寸法）を隠し、拡大したら出す */
  try { var lastZ374 = null, zChAt374 = 0, tidySide374 = null, lastSide374 = null, sideRun374 = 0; setInterval(() => { try { const sv = document.getElementById("plan"); if (!sv || typeof PV === "undefined") return; sv.classList.toggle("zlo252", !(PV.z >= 1.5)); /* CAD-374：tidy は境を越えた瞬間ではなく、z が 350ms 変わらず落ち着いた時にだけ、拡大側・縮小側とも 1 回だけかける。往復で連発させず、戻った時の並びも全体表示に直る */ const now374 = Date.now(); if (lastZ374 === null || Math.abs(PV.z - lastZ374) > 0.002){ lastZ374 = PV.z; zChAt374 = now374; } const side374 = PV.z >= 1.5; if (side374 === lastSide374) sideRun374++; else { lastSide374 = side374; sideRun374 = 1; } if (tidySide374 === null) tidySide374 = side374; else if (side374 !== tidySide374 && sideRun374 >= 2 && now374 - zChAt374 >= 350 && !(typeof window.__pinchBusy374 === "function" && window.__pinchBusy374())){ tidySide374 = side374; if (typeof tidyPlanLabels === "function") tidyPlanLabels(); } } catch(e){} }, 100); } catch(e){}
  /* ---- 壁に吸い付く所の予告：構えている間だけ、指の位置で「付く予定の壁」を太線で光らせる。
         予告の計算は配置の実物（nearestHost／25px判定／空きが無い時の fallback／addEquip の壁選び）を
         そのまま複製した読み取り専用。配置そのものの動きは従来どおり。 ---- */
  let last = null, lastAt = 0;
  const onPt = e => { try { const sv = document.getElementById("plan"); if (!sv || !HB.__pageM){ last = null; return; } const r = sv.getBoundingClientRect(); if (e.clientX < r.left - 4 || e.clientX > r.right + 4 || e.clientY < r.top - 4 || e.clientY > r.bottom + 4){ last = null; return; } last = toMM(planPt(e)); lastAt = Date.now(); } catch(err){} };
  document.addEventListener("pointerdown", onPt, true);
  document.addEventListener("pointermove", onPt, true);
  const clearPv = () => { const el = document.getElementById("pv252"); if (el) el.remove(); };
  document.addEventListener("pointerup", () => setTimeout(clearPv, 60), true);
  document.addEventListener("pointercancel", () => setTimeout(clearPv, 60), true);
  const armedBtn = (qs, label) => { const bs = [...document.querySelectorAll(qs)]; return bs.find(b => b.textContent.trim() === label) || bs.find(b => { const t = b.textContent.trim(); return !!t && !!label && label.indexOf(t + " ") === 0; }) || null; };
  function predict(){
    try {
      const put = HB.__put; if (!put || ltTool || toolOpen !== put.g || !HB.__pageM || !last) return null;
      if (put.g === "door" || put.g === "win" || put.g === "gen"){
        let ty = null; const b = armedBtn("#toolCh [data-tool]", put.label);
        if (b) ty = b.dataset.tool; else if (HB.__pickSash) ty = "winK";
        if (!ty || typeof TYPE_CATS === "undefined" || !TYPE_CATS[ty]) return null;
        const ORD = ["腰窓", "小窓", "掃き出し", "FIX"];
        const x = (HB.__pickSash && TYPE_CATS[ty](HB.__pickSash)) ? HB.__pickSash : SASH.filter(q => TYPE_CATS[ty](q)).sort((a, b2) => ty === "win" ? ORD.indexOf(a.cat) - ORD.indexOf(b.cat) : 0)[0];
        if (!x) return null;
        let nh = nearestHost(last); if (!nh) return null;
        if (hgRemHost(nh.h)) return null;
        const px = wallTapPx175(last, nh.h, nh.t); if (px != null && px > 25) return null;
        const spot = r => { const p0 = Math.max(0, Math.min(r.L - x.w, HB.__snap207 ? HB.__snap207.sash(x.cat, r.t * r.L - x.w / 2) : Math.round((r.t * r.L - x.w / 2) / 5) * 5)); const same = S.sashes.filter(o => o.drawn && o.host && o.host.t === r.h.t && o.host.i === r.h.i); const free = v => v >= 0 && v <= r.L - x.w && same.every(o => v + x.w <= o.pos || v >= o.pos + o.w); if (free(p0)) return p0; const cs = same.flatMap(o => [o.pos + o.w + 50, o.pos - x.w - 50]).map(v => Math.round(v / 5) * 5).filter(free).sort((a, b2) => Math.abs(a - p0) - Math.abs(b2 - p0)); return cs.length ? cs[0] : null; };
        if (spot(nh) == null){ const p = pts(), hs = p.map((a, i) => (S.edges[i] && S.edges[i].hg && S.edges[i].hgD === "rem") ? null : ({h: {t: "e", i}, ...segDist(last, a, p[(i + 1) % p.length])})).filter(Boolean).concat((S.parts2D || []).map((q, i) => (pState(q) === "remove" || (q.hg && q.hgD === "rem")) ? null : ({h: {t: "p", i}, ...segDist(last, [q.x1, q.y1], [q.x2, q.y2])})).filter(Boolean)).filter(r => r.L >= x.w).sort((a, b2) => a.d - b2.d); for (const r of hs){ if (spot(r) != null){ nh = r; break; } } }
        return hostSeg(nh.h);
      }
      if (put.g === "etc" || put.g === "mizu"){
        const b = armedBtn("#toolCh2 [data-tk]", put.label); if (!b) return null;
        const k = b.dataset.tk;
        if (["kitchen", "senmen", "counter", "makura", "chudan", "tearai", "geta", "senpan", "stair"].indexOf(k) < 0) return null;
        const pol = pts(), wl = pol.map((a, i) => [a, pol[(i + 1) % pol.length]]), pl = (S.parts2D || []).filter(z => pState(z) !== "remove").map(z => [[z.x1, z.y1], [z.x2, z.y2]]), all = wl.concat(pl);
        let best = null;
        all.forEach(pair => { const a = pair[0], e2 = pair[1]; const v = Math.abs(a[0] - e2[0]) < 1, hh = Math.abs(a[1] - e2[1]) < 1; if (!v && !hh) return; const sd = segDist(last, a, e2).d; if (!best || sd < best.sd) best = {sd, a, e: e2}; });
        return best ? [best.a, best.e] : null;
      }
      return null;
    } catch(e){ return null; }
  }
  setInterval(() => {
    try {
      const sv = document.getElementById("plan"); if (!sv) return;
      if (!HB.__put || !last || Date.now() - lastAt > 4000){ clearPv(); return; }
      const seg = predict(); if (!seg){ clearPv(); return; }
      const T = HB.__planT; if (!T){ clearPv(); return; }
      const A = [seg[0][0] * T.s + T.ox, seg[0][1] * T.s + T.oy], B = [seg[1][0] * T.s + T.ox, seg[1][1] * T.s + T.oy];
      let el = document.getElementById("pv252");
      if (!el){ el = document.createElementNS("http://www.w3.org/2000/svg", "line"); el.id = "pv252"; el.setAttribute("pointer-events", "none"); }
      el.setAttribute("x1", A[0]); el.setAttribute("y1", A[1]); el.setAttribute("x2", B[0]); el.setAttribute("y2", B[1]);
      el.setAttribute("stroke", "#E8742C"); el.setAttribute("stroke-width", "5"); el.setAttribute("stroke-opacity", ".55"); el.setAttribute("stroke-linecap", "butt");
      sv.appendChild(el);
    } catch(e){}
  }, 120);
})();
