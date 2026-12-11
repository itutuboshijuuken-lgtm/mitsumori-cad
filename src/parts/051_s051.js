
/* ---------- 浴室を作った時、となりの小さい部屋に「洗面脱衣室になりますか？」と聞く ---------- */
(function(){
  const _sync = window.syncFixtures;
  const bboxOf = (R, r) => { let i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1; r.cells.forEach(k => { const a = k % R.NX, b = (k - a) / R.NX; i0 = Math.min(i0, a); i1 = Math.max(i1, a); j0 = Math.min(j0, b); j1 = Math.max(j1, b); }); return {x0: R.b.x0 + i0 * R.st, y0: R.b.y0 + j0 * R.st, x1: R.b.x0 + (i1 + 1) * R.st, y1: R.b.y0 + (j1 + 1) * R.st}; };
  const key = r => Math.round(r.p[0] / 100) + "_" + Math.round(r.p[1] / 100);
  function findNeighbor(z){
    const R = roomsCalc(), area = areaMM(), res = [];
    R.rooms.forEach(r => {
      const b = bboxOf(R, r), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
      if (cx > z.x0 && cx < z.x1 && cy > z.y0 && cy < z.y1) return;          // 浴室そのもの
      const a = (b.x1 - b.x0) * (b.y1 - b.y0);
      if (a > 0.7 * area || a > 10e6 || a < 0.8e6) return;                   // 家全体・大きい部屋・小さすぎる所は聞かない
      const gx = Math.max(z.x0 - b.x1, b.x0 - z.x1), gy = Math.max(z.y0 - b.y1, b.y0 - z.y1);
      const ox = Math.min(z.x1, b.x1) - Math.max(z.x0, b.x0), oy = Math.min(z.y1, b.y1) - Math.max(z.y0, b.y0);
      if (!((gx <= 250 && oy > 400) || (gy <= 250 && ox > 400))) return;      // となりあっている
      if (roomZoneKind(r)) return;                                           // もうトイレ・浴室など
      if ((S.roomNames || []).some(e => { const i = Math.floor((e.p[0] - R.b.x0) / R.st), j = Math.floor((e.p[1] - R.b.y0) / R.st); return i >= 0 && j >= 0 && i < R.NX && j < R.NY && R.comp[j * R.NX + i] === r.cid && e.name; })) return;   // 名前がある
      if ((S.askedRooms || []).includes(key(r))) return;
      res.push({r, a, dir: (() => { const dx = (b.x0 + b.x1) / 2 - (z.x0 + z.x1) / 2, dy = (b.y0 + b.y1) / 2 - (z.y0 + z.y1) / 2; return Math.abs(dy) >= Math.abs(dx) ? (dy > 0 ? "下" : "上") : (dx > 0 ? "右" : "左"); })()});
    });
    res.sort((x, y) => x.a - y.a); return res[0] || null;
  }
  function ask(n){
    if (document.getElementById("senmenAsk")) return;
    const r = n.r, R = roomsCalc(), m2 = Math.round(n.a / 1e5) / 10;
    const o = document.createElement("div"); o.id = "senmenAsk";
    o.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:99998;background:#fff;border-top:3px solid #2563B0;box-shadow:0 -6px 20px rgba(0,0,0,.25);padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px))";
    o.innerHTML = `<div style="font-size:17px;font-weight:800;margin-bottom:4px">ここは「洗面脱衣室」になりますか？</div><div style="font-size:13px;color:#555;margin-bottom:10px">浴室の${n.dir}となりの小さい部屋です（約${m2}㎡）。</div><div style="display:flex;gap:8px"><button type="button" data-y style="flex:1.3;min-height:48px;border-radius:10px;border:0;background:#2563B0;color:#fff;font-size:16px;font-weight:800">はい</button><button type="button" data-n style="flex:1;min-height:48px;border-radius:10px;border:1.5px solid #6B7787;background:#fff;color:#223;font-size:15px;font-weight:700">いいえ</button></div><div style="font-size:12px;color:#777;margin-top:6px">「いいえ」の時は、名前なしのままです。あとから名前は付けられます。</div>`;
    document.body.appendChild(o);
    const done = nm => {
      S.askedRooms = (S.askedRooms || []).concat([key(r)]);
      if (nm){ const R2 = roomsCalc(); S.roomNames = (S.roomNames || []).filter(e => { const i = Math.floor((e.p[0] - R2.b.x0) / R2.st), j = Math.floor((e.p[1] - R2.b.y0) / R2.st); return !(i >= 0 && j >= 0 && i < R2.NX && j < R2.NY && R2.comp[j * R2.NX + i] === r.cid); }); S.roomNames.push({p: r.p.slice(), name: nm}); }
      o.remove(); save(); drawPlan(); if (nm) toast("洗面脱衣室にしました");
    };
    o.querySelector("[data-y]").onclick = () => done("洗面脱衣室");
    o.querySelector("[data-n]").onclick = () => done(null);
  }
  window.syncFixtures = function(){
    const before = new Set((S.zones || []).filter(z => z.fid).map(z => z.fid));
    const ch = _sync.apply(this, arguments);
    if (ch){
      const nz = (S.zones || []).find(z => z.fid && z.k === "ub" && !before.has(z.fid));
      if (nz) setTimeout(() => { try { const n = findNeighbor(nz); if (n){ /* CAD-271 B6: 部屋名の確認（はい/いいえ）は出さない。部屋名は後で仕様で決める形に統一 */ } } catch(e){ console.warn(e); } }, 250);
    }
    return ch;
  };
})();
