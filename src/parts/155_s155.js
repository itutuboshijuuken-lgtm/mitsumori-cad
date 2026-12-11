
/* ---------- CAD-250：窓と被る物を置いたら警告する（窓を消す／そのまま／やめる） ---------- */
/* 置いた物の四角と、窓（サッシのうち typeOf === "win"）の位置の重なりを調べる。
   窓の向きに沿った方向で「幅が重なっている」事と、壁と直交する方向の距離（150mmまで）を条件にする。 */
function winHit250(o){
  const [hx, hy] = tkExt(o), rx0 = o.x - hx, rx1 = o.x + hx, ry0 = o.y - hy, ry1 = o.y + hy, hits = [];
  const corners = [[rx0, ry0], [rx1, ry0], [rx1, ry1], [rx0, ry1]];
  (S.sashes || []).forEach((sa, i) => {
    if (!sa.drawn || !sa.host || typeOf(sa) !== "win") return;
    const seg = hostSeg(sa.host); if (!seg) return;
    const [a, c] = seg, L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, u = [(c[0] - a[0]) / L, (c[1] - a[1]) / L];
    const p0 = Math.max(0, Math.min(sa.pos || 0, L - sa.w)), w = Math.min(sa.w, L);
    const A = [a[0] + u[0] * p0, a[1] + u[1] * p0];
    const along = corners.map(p => (p[0] - A[0]) * u[0] + (p[1] - A[1]) * u[1]);
    const perp = corners.map(p => (p[0] - A[0]) * -u[1] + (p[1] - A[1]) * u[0]);
    const a0 = Math.min(...along), a1 = Math.max(...along), q0 = Math.min(...perp), q1 = Math.max(...perp);
    const perpGap = q1 < 0 ? -q1 : (q0 > 0 ? q0 : 0);
    if (a0 < w && a1 > 0 && perpGap <= 150) hits.push(i);
  });
  return hits;
}
function winWarn250(n0){
  try {
    if (document.getElementById("winWarn250")) return;
    const TARGET = ["kitchen", "senmen", "counter", "tearai", "geta", "senpan", "wc", "bath", "makura", "chudan"];
    const news = (S.tenken || []).slice(n0 || 0).filter(o => TARGET.includes(o.k));
    if (!news.length) return;
    const o = news[news.length - 1], hits = winHit250(o);
    if (!hits.length) return;
    const el = document.createElement("div"); el.id = "winWarn250";
    el.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#fff;border-top:3px solid #C62828;box-shadow:0 -6px 20px rgba(0,0,0,.25);padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px))";
    el.innerHTML = `<div style="font-size:17px;font-weight:800;margin-bottom:4px">窓と被っています</div><div style="font-size:13px;color:#555;margin-bottom:10px">${TKN[o.k] || "置いた物"}が、窓の位置と重なっています。どうしますか。</div><div style="display:flex;gap:8px"><button type="button" data-w style="flex:1.2;min-height:48px;border-radius:10px;border:0;background:#C62828;color:#fff;font-size:15px;font-weight:800">窓を消す</button><button type="button" data-k style="flex:1;min-height:48px;border-radius:10px;border:1.5px solid #6B7787;background:#fff;color:#223;font-size:15px;font-weight:700">そのまま</button><button type="button" data-c style="flex:1;min-height:48px;border-radius:10px;border:1.5px solid #6B7787;background:#fff;color:#223;font-size:15px;font-weight:700">やめる</button></div>`;
    document.body.appendChild(el);
    el.querySelector("[data-w]").onclick = () => { pushUndo(); [...hits].sort((a, b) => b - a).forEach(i => S.sashes.splice(i, 1)); el.remove(); save(); drawPlan(); toast("窓を消しました"); };
    el.querySelector("[data-k]").onclick = () => { el.remove(); };
    el.querySelector("[data-c]").onclick = () => { const ix = (S.tenken || []).indexOf(o); if (ix >= 0){ pushUndo(); S.tenken.splice(ix, 1); if (sel && sel.t === "k" && sel.i === ix) sel = null; } el.remove(); save(); drawPlan(); };
  } catch(e){ console.warn(e); }
}
