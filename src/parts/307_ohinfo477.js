
/* CAD-477（Opus）：2階のはね出しの形を調べる。1階の外形（a）と2階の外形（b）から
   ・出た所の面積 A（2階の中で1階の外の所）
   ・下に1階の壁が無い2階の外壁（＝梁で受ける所）beams：[{a,b,L,h}]
   ・梁の端が1階の壁にも外形にも乗らない所の柱 posts
   を返す。1階が2階の中に全部入っていない時（下屋など）は null（今まで通りの計算）。 */
function ohInfo477(a, b){
  try {
    const P1 = HB.__polySnap477(a), P2 = HB.__polySnap477(b); if (!P1 || !P2 || P1.length < 4 || P2.length < 4) return null;
    const inP = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++){ const p = P[i], q = P[j]; if (((p[1] > y) !== (q[1] > y)) && (x < (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) + p[0])) c = !c; } return c; };
    const X = [...new Set(P1.concat(P2).map(q => q[0]))].sort((u, v) => u - v), Y = [...new Set(P1.concat(P2).map(q => q[1]))].sort((u, v) => u - v);
    let A = 0;
    for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < X.length - 1; i++){ const cx = (X[i] + X[i + 1]) / 2, cy = (Y[j] + Y[j + 1]) / 2, i1 = inP(P1, cx, cy), i2 = inP(P2, cx, cy);
      if (i1 && !i2) return null;                       /* 1階が2階の外に出ている（下屋）→ 今まで通り */
      if (i2 && !i1) A += (X[i + 1] - X[i]) * (Y[j + 1] - Y[j]); }
    if (A < 1) return null;
    const segs = P => P.map((p, i) => [p, P[(i + 1) % P.length]]);
    const onSeg = (pt, s0, s1) => { const [x, y] = pt; if (Math.abs(s0[0] - s1[0]) < 1) return Math.abs(x - s0[0]) < 1 && y >= Math.min(s0[1], s1[1]) - 1 && y <= Math.max(s0[1], s1[1]) + 1; return Math.abs(y - s0[1]) < 1 && x >= Math.min(s0[0], s1[0]) - 1 && x <= Math.max(s0[0], s1[0]) + 1; };
    const W1 = (a.parts2D || []).filter(q => { try { return pState(q) !== "remove"; } catch(e){ return true; } }).map(q => [[q.x1, q.y1], [q.x2, q.y2]]);
    const sup = pt => segs(P1).some(s => onSeg(pt, s[0], s[1])) || W1.some(s => onSeg(pt, s[0], s[1]));
    const onOutline1 = pt => segs(P1).some(s => onSeg(pt, s[0], s[1]));
    const beams = [];
    segs(P2).forEach(([p, q]) => {
      const hz = Math.abs(p[1] - q[1]) < 1, cuts = (hz ? X : Y).filter(v => v > Math.min(hz ? p[0] : p[1], hz ? q[0] : q[1]) && v < Math.max(hz ? p[0] : p[1], hz ? q[0] : q[1]));
      const ks = [hz ? p[0] : p[1]].concat(cuts.sort((u, v) => (hz ? (q[0] > p[0]) : (q[1] > p[1])) ? u - v : v - u)).concat([hz ? q[0] : q[1]]);
      let run = null;
      for (let k = 0; k < ks.length - 1; k++){ const m = (ks[k] + ks[k + 1]) / 2, mp = hz ? [m, p[1]] : [p[0], m], free = !sup(mp);
        const A0 = hz ? [ks[k], p[1]] : [p[0], ks[k]], B0 = hz ? [ks[k + 1], p[1]] : [p[0], ks[k + 1]];
        if (free){ if (run) run.b = B0; else run = {a: A0, b: B0}; } else if (run){ beams.push(run); run = null; } }
      if (run) beams.push(run);
    });
    const STD = [180, 210, 240, 270, 300, 330, 360, 390, 420, 450];
    beams.forEach(q => { q.L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]); const need = Math.max(+S.dosa || 240, q.L > 1820 ? q.L / 11 : 0); q.h = STD.find(v => v >= need - 0.5) || 450;
      /* CAD-485：出幅（梁の線から1階の外形まで、直角の向きに測る） */
      const hz = Math.abs(q.a[1] - q.b[1]) < 1, m = [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2]; let d = Infinity;
      segs(P1).forEach(([s0, s1]) => { const ph = Math.abs(s0[1] - s1[1]) < 1; if (ph !== hz) return; if (hz){ if (m[0] < Math.min(s0[0], s1[0]) - 1 || m[0] > Math.max(s0[0], s1[0]) + 1) return; d = Math.min(d, Math.abs(s0[1] - m[1])); } else { if (m[1] < Math.min(s0[1], s1[1]) - 1 || m[1] > Math.max(s0[1], s1[1]) + 1) return; d = Math.min(d, Math.abs(s0[0] - m[0])); } });
      q.d = isFinite(d) ? d : null;
      /* 柱なし（跳ね出し梁）を選んでいて、出幅910まで：先端の桁は胴差の大きさ、柱は立てない */
      q.cant = S.ohCant477 === "cant" && q.d !== null && q.d > 0 && q.d <= 910 + 1;
      if (q.cant) q.h = Math.max(+S.dosa || 240, 180); });
    /* はね出しの横の短い壁（910まで）は、端の跳ね出し梁の上に乗るので、梁も柱も要らない */
    const eqP = (u, v) => Math.abs(u[0] - v[0]) < 1 && Math.abs(u[1] - v[1]) < 1, cantEnd = pt => beams.some(o => o.cant && (eqP(o.a, pt) || eqP(o.b, pt)));
    beams.forEach(q => { if (q.cant || S.ohCant477 !== "cant" || q.L > 910 + 1) return; if ([q.a, q.b].every(pt => sup(pt) || cantEnd(pt)) && [q.a, q.b].some(cantEnd)){ q.cant = true; q.side = true; } });
    const pk = [];
    beams.forEach(q => { if (q.cant) return; [q.a, q.b].forEach(pt => { if (!sup(pt) && !beams.some(o => o.cant && ((Math.abs(o.a[0] - pt[0]) < 1 && Math.abs(o.a[1] - pt[1]) < 1) || (Math.abs(o.b[0] - pt[0]) < 1 && Math.abs(o.b[1] - pt[1]) < 1))) && !pk.some(o => Math.abs(o[0] - pt[0]) < 1 && Math.abs(o[1] - pt[1]) < 1)) pk.push(pt); }); });
    const per = P => segs(P).reduce((t, s) => t + Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]), 0);
    const bb = P => { const xs = P.map(q => q[0]), ys = P.map(q => q[1]); return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)); };
    return {A, beams: beams.filter(q => q.L >= 1), posts: pk, per1: per(P1), per2: per(P2), roofA: Math.max(0, bb(P2) - bb(P1)), P1, P2};
  } catch(e){ return null; }
}
