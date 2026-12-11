
/* ---------- 便器・浴槽は、置いた部屋のいちばん近い壁に、背中をつけて置く（部屋の名前や寸法と重ならないように） ---------- */
(function(){
  /* 旧 addTenken ラッパー（別名 _add・近い壁への付け替え後段）は段階1で blk02 の統合 addTenken へ畳み込み済み。
     後段は早期 return（対象外なら即戻る）を含むため、実体はそのまま HB 内部専用の口として登録だけ残す（registry の94種には含めない）。 */
  HB.__atPost34 = function(k, r){
    try {
      if (k !== "wc" && k !== "bath" && k !== "acout") return r;   /* CAD-621: エアコンも置いた時に部屋のいちばん近い壁へ背を付けて吸い付かせる（便器・浴槽と同じ仕組み） */
      const o = S.tenken[S.tenken.length - 1]; if (!o || o.k !== k) return r;
      if (k === "acout"){
        /* CAD-621：エアコンは部屋の区切りでなく実際の壁（外周＋間仕切り）へ吸い付かせる。
           部屋が開口でつながっている家では roomsCalc の部屋が合体して吸着できないため、壁の線その物を見る */
        const P0 = [o.x, o.y], segs = [];
        const pp = pts();
        for (let q = 0; q < pp.length; q++){ const A = pp[q], B = pp[(q + 1) % pp.length]; if (A && B && (A[0] !== B[0] || A[1] !== B[1])) segs.push([A[0], A[1], B[0], B[1]]); }
        (S.parts2D || []).forEach(q => { if (q && (q.x1 !== q.x2 || q.y1 !== q.y2)) segs.push([q.x1, q.y1, q.x2, q.y2]); });
        let best = null;
        for (const sg of segs){
          const vx = sg[2] - sg[0], vy = sg[3] - sg[1], L2 = vx * vx + vy * vy; if (!L2) continue;
          let t = ((P0[0] - sg[0]) * vx + (P0[1] - sg[1]) * vy) / L2; t = Math.max(0, Math.min(1, t));
          const px = sg[0] + vx * t, py = sg[1] + vy * t, dist = Math.hypot(P0[0] - px, P0[1] - py);
          if (!best || dist < best.dist) best = { dist, t, px, py, vx, vy, L: Math.sqrt(L2), sg };
        }
        if (best){   /* 距離の上限は付けない：エアコンは必ずどこかの壁に付く物なので、置いたら一番近い壁へ吸い付かせる */
          const half = (o.d || 250) / 2 + 5, along = (o.w || 800) / 2;
          let t = best.t;
          if (best.L >= along * 2) t = Math.max(along / best.L, Math.min(1 - along / best.L, t));
          let nx = -best.vy / best.L, ny = best.vx / best.L;
          const cx0 = best.sg[0] + best.vx * t, cy0 = best.sg[1] + best.vy * t;
          if ((P0[0] - cx0) * nx + (P0[1] - cy0) * ny < 0){ nx = -nx; ny = -ny; }
          o.x = Math.round((cx0 + nx * half) / 5) * 5;
          o.y = Math.round((cy0 + ny * half) / 5) * 5;
          if (Math.abs(best.vx) >= Math.abs(best.vy)) o.dir = ny > 0 ? "n" : "s";
          else o.dir = nx > 0 ? "w" : "e";
          save(); drawPlan();
        }
        return r;
      }
      const R = roomsCalc(), i = Math.floor((o.x - R.b.x0) / R.st), j = Math.floor((o.y - R.b.y0) / R.st);
      if (i < 0 || j < 0 || i >= R.NX || j >= R.NY) return r;
      const cid = R.comp[j * R.NX + i], rm = R.rooms.find(q => q.cid === cid); if (!rm) return r;
      let i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1; rm.cells.forEach(c => { const a = c % R.NX, b = (c - a) / R.NX; i0 = Math.min(i0, a); i1 = Math.max(i1, a); j0 = Math.min(j0, b); j1 = Math.max(j1, b); });
      const rc = {x0: R.b.x0 + i0 * R.st, y0: R.b.y0 + j0 * R.st, x1: R.b.x0 + (i1 + 1) * R.st, y1: R.b.y0 + (j1 + 1) * R.st};
      if ((rc.x1 - rc.x0) * (rc.y1 - rc.y0) > 0.7 * areaMM()) return r;   // 部屋になっていない時は、そのまま
      const dn = o.y - rc.y0, ds = rc.y1 - o.y, dw = o.x - rc.x0, de = rc.x1 - o.x, m = Math.min(dn, ds, dw, de), d = o.d || 700, gap = 5;
      const cl = (v, a, b) => Math.max(a, Math.min(b, v));
      if (m === dn){ o.dir = "n"; o.y = rc.y0 + gap + d / 2; o.x = cl(o.x, rc.x0 + o.w / 2, rc.x1 - o.w / 2); }
      else if (m === ds){ o.dir = "s"; o.y = rc.y1 - gap - d / 2; o.x = cl(o.x, rc.x0 + o.w / 2, rc.x1 - o.w / 2); }
      else if (m === dw){ o.dir = "w"; o.x = rc.x0 + gap + d / 2; o.y = cl(o.y, rc.y0 + o.w / 2, rc.y1 - o.w / 2); }
      else { o.dir = "e"; o.x = rc.x1 - gap - d / 2; o.y = cl(o.y, rc.y0 + o.w / 2, rc.y1 - o.w / 2); }
      o.x = Math.round(o.x / 5) * 5; o.y = Math.round(o.y / 5) * 5;
      save(); drawPlan();
    } catch(e){ console.warn(e); }
    return r;
  };
})();
