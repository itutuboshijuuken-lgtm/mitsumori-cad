/* ---------- CAD-146 柱・間柱の配置エンジン（見積と平面図で共用） ----------
   実物10件の型＋本人の決まり（harness/study138-柱間柱・図面の決まり）:
   ・柱は壁の端・交点・取り合いに立つ（910通りの交点全部ではない）。開口（窓・建具）の中には置かず、両脇に置く。
   ・間仕切りの端・交点にも柱が立つ。柱と柱の間が柱の間隔を超える所は910通りの位置で埋める（等分はしない）。
   ・間柱は柱の芯から455ピッチ。910の位置（ボードの継目）は45×105、間の455は30×105（この数え方の名前は「柱間30厚間柱」）。柱がある所は柱が継目の役。
   ・間仕切りの柱は見積の管柱の本数に入れる（本人の決定 2026-11-10）。
   ・910/455 はモジュール MOD（227.5）の倍数から導く（将来の1000モジュール対応のため直書きしない）。
   ・袖壁（wallLines）は実物の型が未確認のため対象外。 */
function framePos(){
  const Z = {posts: [], studs: [], runs: [], frameN: 0, partPostN: 0, studN: 0, thick: 0, thin: 0, partStudN: 0, partThick: 0, partThin: 0, partPostLens: [], partThickLens: [], partThinLens: [], opStuds: [], opDnN: 0, opUpN: 0, opPosN: 0, jambN: 0, ukeFull: 0, ukeShorts: [], ukePts: []};
  try {
    if (!S.edges || !S.edges.length) return Z;
    const M1 = (typeof MOD !== "undefined" && MOD) ? MOD : 227.5, M2 = M1 * 2, M4 = M1 * 4;
    const colP = +S.colP || 1820, pv = pts(), runs = [];
    /* CAD-455（Opus）：外周の柱は910ごと（尺モジュール。メーター＝1000）。内側の間仕切りは今まで通り1820ごと。
       理由：法律は柱の間隔を決めていないが、外周は ①筋交い・面材の耐力壁が全部910の柱の間で組める ②サッシ・外壁の下地・胴縁の受けがそろう
       ③2階の柱や床梁を受けやすい、ので現場では910が普通（S.colPe で1820に戻せる＝本数を減らして安くする時）。 */
    const colPe = +S.colPe || (S.modul === "1000" ? 1000 : 910);
    /* CAD-458：内側の間仕切りも910ごと（実物の柱壁伏図でも、内側の壁は910ごとの所が多い。筋交いを910の柱の間に入れられ、2階の柱・床梁も受けやすい）。S.colPi で1820に戻せる */
    const colPi = +S.colPi || (S.modul === "1000" ? 1000 : 910);
    const addRun = (a, c, kind, isNew) => {
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (!(L > 1)) return null;
      const r = {ax: a[0], ay: a[1], bx: c[0], by: c[1], L, ux: (c[0] - a[0]) / L, uy: (c[1] - a[1]) / L, kind, isNew: !!isNew, ops: [], opsD: [], junc: new Set(), postT: new Set(), jambs: []};
      runs.push(r); return r;
    };
    const byKey = {};
    S.edges.forEach((e, i) => { if (i === S.noWall) return; const r = addRun(pv[i], pv[(i + 1) % pv.length], "e", false); if (r) byKey["e" + i] = r; });
    /* CAD-988（翔伍 12/08 綾羅木1-2の2階「間柱間隔おかしい」）：外壁の線の上にそっくり重なって描かれた間仕切りは、外壁そのもの＝別の壁として数えない。
       前は重なった間仕切りの端に柱が立ち、その間仕切りの間柱も外壁に並んで、柱のすぐ横に間柱が来ていた。そこに付いた建具は外壁に付け替える */
    const onExt987 = (a, c) => { for (const e of runs){ if (e.kind !== "e") continue; const tA = (a[0] - e.ax) * e.ux + (a[1] - e.ay) * e.uy, tB = (c[0] - e.ax) * e.ux + (c[1] - e.ay) * e.uy, dA = Math.abs((a[0] - e.ax) * e.uy - (a[1] - e.ay) * e.ux), dB = Math.abs((c[0] - e.ax) * e.uy - (c[1] - e.ay) * e.ux);
        if (dA <= 1.5 && dB <= 1.5 && Math.min(tA, tB) >= -1.5 && Math.max(tA, tB) <= e.L + 1.5) return {e, t0: tA, dir: tB >= tA ? 1 : -1}; } return null; };
    const alias987 = {};
    (S.parts2D || []).forEach((q, j) => { const st = pState(q); if (st === "remove") return; const ov = onExt987([q.x1, q.y1], [q.x2, q.y2]); if (ov){ alias987[j] = ov; return; } const r = addRun([q.x1, q.y1], [q.x2, q.y2], "p", st === "new"); if (r){ byKey["p" + j] = r; r.q = q; } });
    if (!runs.length) return Z;
    // 開口: サッシのホスト先のランに pos〜pos+w（pvSashes と同じクランプ）
    (S.sashes || []).forEach((sa, si987) => {
      if (!sa.drawn || !sa.host) return;
      const al = sa.host.t === "p" ? alias987[sa.host.i] : null, r = al ? al.e : byKey[(sa.host.t === "p" ? "p" : "e") + sa.host.i]; if (!r) return;
      const w = +sa.w || 0; if (!(w > 1) || w >= r.L + 1) return;
      const o0 = al ? Math.max(0, Math.min(al.dir > 0 ? al.t0 + (+sa.pos || 0) : al.t0 - (+sa.pos || 0) - w, Math.max(0, r.L - w))) : Math.max(0, Math.min(+sa.pos || 0, Math.max(0, r.L - w)));   /* CAD-988：重なった間仕切りの建具は外壁の上で同じ場所に */
      r.ops.push([o0, Math.min(r.L, o0 + w)]);
      r.opsD.push({h: +sa.h || 0, cat: sa.cat || "", sill: MS966(sa), si: si987, g987: !!sa.g987});   /* CAD-987：si＝S.sashes の番号、g987＝この窓は柱を455の割り付けのまま（227.5にずらさない） */   // CAD-161: 短い間柱の長さの根拠（サッシの高さ・種類）
    });
    try { (S.zones || []).forEach(z => { if (!z || z.k !== "ub" || !z.door) return;   /* CAD-775（Fable） */
        const x0 = Math.min(z.x0, z.x1), x1 = Math.max(z.x0, z.x1), y0 = Math.min(z.y0, z.y1), y1 = Math.max(z.y0, z.y1), d = z.door, hz = d.side === 0 || d.side === 2, len = hz ? x1 - x0 : y1 - y0;
        const w = Math.min(d.w > 0 ? d.w : (d.type === "hiraki" ? 700 : 800), Math.max(300, len)), pos = Math.max(w / 2, Math.min(len - w / 2, d.pos == null ? len / 2 : d.pos));
        const A = hz ? [x0 + pos - w / 2, d.side === 0 ? y0 : y1] : [d.side === 3 ? x0 : x1, y0 + pos - w / 2], B = hz ? [A[0] + w, A[1]] : [A[0], A[1] + w];
        runs.forEach(r => { if (r.kind !== "p") return; const tA = (A[0] - r.ax) * r.ux + (A[1] - r.ay) * r.uy, tB = (B[0] - r.ax) * r.ux + (B[1] - r.ay) * r.uy, dA = Math.abs((A[0] - r.ax) * r.uy - (A[1] - r.ay) * r.ux), dB = Math.abs((B[0] - r.ax) * r.uy - (B[1] - r.ay) * r.ux);
          if (dA > 60 || dB > 60) return; const o0 = Math.max(0, Math.min(tA, tB)), o1 = Math.min(r.L, Math.max(tA, tB)); if (o1 - o0 < 300) return;
          if (r.ops.some(o => o0 < o[1] - 1 && o1 > o[0] + 1)) return;
          r.ops.push([o0, o1]); r.opsD.push({h: 2000, cat: "開口", ub: true}); }); }); } catch(e){}
    const inOp = (r, t) => r.ops.some(o => t > o[0] + 1 && t < o[1] - 1);
    const bb454 = bbox();
    /* CAD-454：ランの上の位置 f から、dir（−1＝手前・＋1＝先）の方向で一番近い「455の割り付け」の位置（外形の左上の角から455ごと）。ランの外に出る時は null */
    const snapT454 = (r, f, dir) => { if (Math.abs(r.ux) > 0.99 || Math.abs(r.uy) > 0.99){ const hx = Math.abs(r.ux) > 0.99, s0 = hx ? r.ax : r.ay, sg = hx ? Math.sign(r.ux) : Math.sign(r.uy), o0 = hx ? bb454.x0 : bb454.y0;
        const c = s0 + sg * f, k = (c - o0) / M2, kk = (sg * dir > 0) ? Math.ceil(k - 1e-6) : Math.floor(k + 1e-6), t = sg * (o0 + kk * M2 - s0); return (t >= -0.5 && t <= r.L + 0.5) ? Math.max(0, Math.min(r.L, t)) : null; }
      /* CAD-785：斜めの壁は、壁の始まりの柱から455ごとの割り付け（間柱の並びと同じ） */
      const k = f / M2, kk = dir > 0 ? Math.ceil(k - 1e-6) : Math.floor(k + 1e-6), t = kk * M2; return (t >= -0.5 && t <= r.L + 0.5) ? Math.max(0, Math.min(r.L, t)) : null; };
    /* CAD-1010（翔伍 12/08「まくずれしすぎ。これじゃボードも外の金物も打ちにくい」「壁の端の半端455にも柱」）：柱の埋め・間柱の割り付けを、壁の始まりからでなく
       家の通り芯（外形の左上の角から 455・910 ごと）で数える。前は壁の始まりの角から数えていたので、長さが910で割り切れない壁（7,735 など）で
       反対の角からの柱が455おきに混ざり、間柱は窓の柱から数え直して182で消され、半分に割った319おきになっていた。斜めの壁は今まで通り壁の始まりから */
    const ph454 = (r, P) => { const hx = Math.abs(r.ux) > 0.99, hy = Math.abs(r.uy) > 0.99; if (!hx && !hy) return 0; const s0 = hx ? r.ax : r.ay, sg = hx ? Math.sign(r.ux) : Math.sign(r.uy), o0 = hx ? bb454.x0 : bb454.y0; return ((sg * (o0 - s0)) % P + P) % P; };
    const on910 = (r, t) => { const p = ph454(r, M4), d = ((t - p) % M4 + M4) % M4; return d < 1 || d > M4 - 1; };
    /* CAD-1211（翔伍 12/24「斜めの家の構造計算」→ 骨組みの考えに「それでよい」）：新築・増築の斜めの外壁の柱は、角と、通り芯が斜めの壁に当たる所。
       通り芯＝外形の左上の角から 910 ごと。たて・よこの通りのうち、壁に多く当たる方が先（柱の間は 910〜1,287）。もう片方の通りは、柱から 455 以上離れた所だけ足す。
       窓などで間が 1,820 を超える所は、等分で足す。前は壁の始まりから 910 ごとで、通り芯の上の梁・大引・小屋梁の端が柱に乗らなかった */
    const dg1211 = r => r.kind === "e" && S.mode === "zo" && !S.__no1211 && Math.abs(r.ux) <= 0.99 && Math.abs(r.uy) <= 0.99;
    const grid1211 = r => { const o = [], priX = Math.abs(r.ux) >= Math.abs(r.uy);
      [true, false].forEach(isX => { const u = isX ? r.ux : r.uy, s0 = isX ? r.ax : r.ay, o0 = isX ? bb454.x0 : bb454.y0; if (Math.abs(u) < 1e-6) return; const c0 = Math.min(s0, s0 + u * r.L), c1 = Math.max(s0, s0 + u * r.L);
        for (let k = Math.ceil((c0 - o0) / M4 - 1e-6); o0 + k * M4 <= c1 + 1e-6; k++){ const t = (o0 + k * M4 - s0) / u; if (t > 0.5 && t < r.L - 0.5) o.push({t, pri: isX === priX}); } });
      return o; };
    const fill1211 = (r, a, b, ts) => { const G = grid1211(r).filter(g => g.t > a + M2 - 0.5 && g.t < b - M2 + 0.5 && !inOp(r, g.t)).sort((p, q) => p.t - q.t), got = [], far = t => got.every(v => Math.abs(v - t) >= M2 - 0.5);
      G.forEach(g => { if (g.pri && far(g.t)) got.push(g.t); }); G.forEach(g => { if (!g.pri && far(g.t)) got.push(g.t); });
      const all = [a, ...got, b].sort((p, q) => p - q);
      for (let i = 0; i + 1 < all.length; i++){ const gap = all[i + 1] - all[i]; if (gap > 1820.5){ const n = Math.ceil(gap / 1820 - 1e-9); for (let k = 1; k < n; k++){ const t = all[i] + gap * k / n; if (!inOp(r, t)) got.push(t); } } }
      got.forEach(t => ts.add(t)); };
    /* CAD-1217：斜めの外壁の窓・ドアの両脇の柱。描いた向き（壁の始まりの角）に頼らない決め方にする。
       前は「壁の始まりから455ごと」で、同じ家でも描く向き・鏡で柱の位置が25mmほど変わり、窓の横の埋め材の数まで変わった（見回りの「向きを変えても同じ」の台本の家が見つけた）。
       ① 開口の外側 455 以内に、通り芯が当たる所・角・取り合いがあれば、そこの柱が窓の柱を兼ねる（CAD-988 と同じ考え。梁の端が乗る柱を残す）
       ② 無ければ、サッシのすぐ脇（サッシの端から 60＝柱の面 52.5＋すき間 7.5） */
    const winPost1217 = (r, o, base) => {
      const lo = Math.max(0, o[0] - 60), hi = Math.min(r.L, o[1] + 60), C = grid1211(r).map(g => g.t).concat(base).filter(t => t < 0.5 || t > r.L - 0.5 || !inOp(r, t));
      const near = (edge, dir) => { let best = null; C.forEach(t => { const d = dir < 0 ? edge - t : t - edge; if (d >= -0.5 && d < M2 - 0.5 && (best === null || d < best[1])) best = [t, d]; }); return best ? best[0] : edge; };
      return [near(lo, -1), near(hi, 1)]; };
    /* CAD-985（翔伍 12/08「なんで1820以上とばしてあるん？サッシ1820の内内でピッタリはいるやろ」・11/21「柱が窓に合わせて動く」）：
       窓の両脇の柱は、サッシ＋両側の柱の面とすき間（52.5＋7.5）が納まる、いちばん狭い柱の間（455の倍数）にする。
       455の割り付けでその間に納まる時はそのまま。窓が割り付けからずれていて広くなる時だけ、半端（227.5）の位置に立てて狭い方に納める（窓の真ん中に近い方）。
       前は割り付けの外側の柱を取っていたので、割り付けからずれた1690の窓が 2,275 の柱の間になっていた */
    const bay985 = (r, o) => { const hx = Math.abs(r.ux) > 0.99, hy = Math.abs(r.uy) > 0.99; if (!hx && !hy) return null;
      const s0 = hx ? r.ax : r.ay, sg = hx ? Math.sign(r.ux) : Math.sign(r.uy), o0 = hx ? bb454.x0 : bb454.y0, w0 = s0 + sg * o[0], w1 = s0 + sg * o[1];
      const lo = Math.min(w0, w1) - 60, hi = Math.max(w0, w1) + 60, bay = Math.max(2 * M2, Math.ceil((hi - lo) / M2 - 1e-6) * M2);
      let best = [o0 + Math.floor((lo - o0) / M2 + 1e-6) * M2, o0 + Math.ceil((hi - o0) / M2 - 1e-6) * M2];
      if (best[1] - best[0] > bay + 1){ let cd = null; for (let q = o0 + Math.ceil((hi - bay - o0) / M1 - 1e-6) * M1; q <= lo + 1e-6; q += M1){ const sc = Math.abs(q + bay / 2 - (lo + hi) / 2); if (!cd || sc < cd[2]) cd = [q, q + bay, sc]; }
        /* CAD-988（綾羅木1-2：1690の窓が227.5の割り付けから12〜17mmずれていて、1,820に入らず2,275のままだった）：
           227.5の上で納まらない時は、納まる範囲（柱の面＋すき間7.5を守る）の中で、227.5の割り付けにいちばん近い所へ柱を寄せる（数mmずらす） */
        if (!cd && hi - bay <= lo + 1e-6){ const g = o0 + Math.round((lo - o0) / M1) * M1, q = Math.round(Math.max(hi - bay, Math.min(lo, g)) * 2) / 2; cd = [q, q + bay]; }
        if (cd) best = [cd[0], cd[1]]; }
      const tA = sg * (best[0] - s0), tB = sg * (best[1] - s0), t0 = Math.min(tA, tB), t1 = Math.max(tA, tB);
      return (t0 >= -0.5 && t1 <= r.L + 0.5) ? [Math.max(0, t0), Math.min(r.L, t1)] : null; };
    // 交点・取り合い（他のランの端点が触れる所＋交差）
    for (let i = 0; i < runs.length; i++) for (let j = i + 1; j < runs.length; j++){
      const r = runs[i], q = runs[j];
      const touch = (R, Q) => {
        [[Q.ax, Q.ay], [Q.bx, Q.by]].forEach(E => {
          const t = (E[0] - R.ax) * R.ux + (E[1] - R.ay) * R.uy;
          if (t < -1 || t > R.L + 1) return;
          if (Math.hypot(E[0] - (R.ax + R.ux * t), E[1] - (R.ay + R.uy * t)) <= 1.5) R.junc.add(Math.max(0, Math.min(R.L, t)));
        });
      };
      touch(r, q); touch(q, r);
      const d = r.ux * q.uy - r.uy * q.ux;
      if (Math.abs(d) > 1e-9){
        const dx = q.ax - r.ax, dy = q.ay - r.ay;
        const t = (dx * q.uy - dy * q.ux) / d, u = (dx * r.uy - dy * r.ux) / d;
        if (t > 1 && t < r.L - 1 && u > 1 && u < q.L - 1){ r.junc.add(t); q.junc.add(u); }
      }
    }
    runs.forEach(r => {
      const ts = new Set([0, r.L]);
      r.junc.forEach(t => ts.add(t));
      const base = [...ts];
      // CAD-199: 新設間仕切りのドア・建具なし開口・クローゼット開口の両脇は柱ではなく間柱にする（本人の決定）。基礎柱から105mm以内は従来通り柱が兼ねる
      r.ops.forEach((o, oi) => { const dc = r.opsD[oi] ? r.opsD[oi].cat : ""; const jambOp = r.kind === "p" && r.isNew && (dc === "室内ドア" || dc === "開口" || dc === "クローゼット"); const BY985 = (/窓|掃|FIX/.test(dc) && !/玄関|勝手口|ドア/.test(dc) && !(r.opsD[oi] && r.opsD[oi].g987) && !S.__no987) ? bay985(r, o) : null;
        /* CAD-987：柱を227.5にずらした窓を控える（筋交いが取れなくなった時に、どの窓か・455に戻すとどうなるかを出すため） */
        const WP1217 = dg1211(r) ? winPost1217(r, o, base) : null;   /* CAD-1217：斜めの外壁 */
        if (BY985){ const gA987 = snapT454(r, o[0], -1), gB987 = snapT454(r, o[1], 1); if (gA987 !== null && gB987 !== null && (Math.abs(BY985[0] - gA987) > 1 || Math.abs(BY985[1] - gB987) > 1)) (Z.sh987 = Z.sh987 || []).push({si: r.opsD[oi] ? r.opsD[oi].si : -1, kind: r.kind, hx: Math.abs(r.ux) > 0.99, bay: [BY985[0], BY985[1]], grid: [gA987, gB987], pa: [r.ax + r.ux * BY985[0], r.ay + r.uy * BY985[0]], pb: [r.ax + r.ux * BY985[1], r.ay + r.uy * BY985[1]]}); } [o[0], o[1]].forEach((f, side) => { if (base.some(t => Math.abs(t - f) <= 105)) return; if (jambOp){ r.jambs.push(f); return; }
        /* CAD-454（Opus）：窓・ドアの脇の柱は、455の割り付け（外形の角から）の上に立てる。開口の外側の一番近い割り付けへ（サッシは柱の間に納め、すき間は窓まぐさ・窓台・間柱で受ける）。
           割り付けから外れた所に柱を立てると、455より狭い柱の間ができて筋交いが入らず、構造図としても不自然になる */
        const gT = WP1217 ? WP1217[side] : BY985 ? BY985[side] : snapT454(r, f, side ? 1 : -1);
        if (BY985 && gT !== null && base.some(t => side ? (t >= gT - 0.5 && t - gT < M2 - 0.5) : (t <= gT + 0.5 && gT - t < M2 - 0.5))) return;   /* CAD-988：窓の柱の外側455以内に取り合いの柱がある時は、その柱が窓の柱を兼ねる（455より狭い柱の間を作らない） */
        if (gT !== null && !base.some(t => Math.abs(t - gT) <= 105) && !inOp(r, gT)) ts.add(gT); else if (gT === null) ts.add(f);
        const win487 = /窓|掃|FIX/.test(dc) && !/玄関|勝手口|ドア/.test(dc);
        /* CAD-487（本人の決定 2026-11-21「それが正規のやり方」）：窓は柱と柱の間に収める。柱は窓の外側の一番近い455の割り付けに立て（455か910かは窓の位置で決まる）、
           まぐさ・窓台は柱に欠き込んで掛けるので、窓の脇の受け（窓柱）は立てない。窓の所の間柱は窓台・まぐさの位置で切って納める（短い間柱は従来通り）。
           ドア・玄関・勝手口・開口の枠の脇は従来通り */
        if (!win487 && gT !== null && Math.abs(gT - f) > 50) (r.jambs454 = r.jambs454 || []).push(f); }); });
      [...ts].forEach(t => { if (t > 0 && t < r.L && inOp(r, t)) ts.delete(t); });
      /* CAD-1231（翔伍 12/29「ドアの横は間柱でやるって言ってる」「ドアは別に気にしないよ」）：ドアがあっても、柱は 910 の通りのまま。
         前（CAD-199）は、ドアの脇の間柱（jamb）も「柱と柱の間」の区切りにしていた。そのせいで、ドアの間柱のすぐ先の 910 の通りは
         「柱から 455 より近い」と見られて、柱を 455 先（か手前）へずらして立て直していた（ドアが無ければ 910・1,820・2,730 なのに、ドアを付けると 1,365・1,820・2,730）。
         ずれた柱は、大引と大引の間に落ちる・ボードの継ぎ目（910）から外れる。
         直し：柱は、ドアが無い時と同じに 910 の通りへ立てる（区切りは柱だけ）。ドアの中に来る通りには立てない（ドアの先へ立て直さない＝脇は間柱）。
         立てた柱から 105 以内のドアの脇の間柱は、柱が兼ねる（壁の端・取り合いの柱と同じ決まり。下の jambs の片づけ）。斜めの壁は今まで通り */
      const jmbOp1231 = r.ops.filter((o, oi) => { const dc = r.opsD[oi] ? r.opsD[oi].cat : ""; return r.kind === "p" && r.isNew && (dc === "室内ドア" || dc === "開口" || dc === "クローゼット"); });
      const inJ1231 = t => jmbOp1231.some(o => t > o[0] + 1 && t < o[1] - 1);
      const arr = (dg1211(r) ? [...new Set([...ts, ...r.jambs])] : [...ts]).sort((a, b) => a - b);   // CAD-199: 斜めの壁だけ、今まで通り jamb の位置も区切り
      for (let i = 0; i + 1 < arr.length; i++){
        if (r.kind === "p" && r.q && typeof partForm292 === "function" && /^(koshi|tare)$/.test(partForm292(r.q))) break;   /* CAD-1017（翔伍 12/08「柱が3本続いてるし」）：腰壁・垂れ壁は重さを受けないので、910ごとの柱で埋めない（両端・取り合いの柱と455の間柱だけ） */
        let a = arr[i]; const b = arr[i + 1]; let guard = 0;
        if (dg1211(r)){ fill1211(r, a, b, ts); continue; }   /* CAD-1211：斜めの外壁は、通り芯が当たる所 */
        const cp = r.kind === "e" ? colPe : (S.mode === "zo" ? colPi : colP);
        while (b - a > cp + 0.5 && guard++ < 60){
          const ph4 = ph454(r, M4); let cand = ph4 + Math.floor((a + cp - ph4) / M4 + 1e-9) * M4;   /* CAD-1010：通り芯の910の上 */
          if (cand <= a + 0.5) cand = a + cp;
          if (cand >= b - 0.5) break;
          if (inJ1231(cand)){ a = cand; continue; }   /* CAD-1231：ドア（脇が間柱の開口）の中に来る通り＝柱は立てない。通りの数え方だけ先へ進める */
          { const ok985 = c => c - a >= M2 - 0.5 && b - c >= M2 - 0.5 && c - a <= cp + 0.5 && !inOp(r, c); if (!ok985(cand)){ const alt = [cand - M2, cand + M2, cand - M1, cand + M1].find(ok985); if (alt !== undefined) cand = alt; else if (b - a <= cp + M1 + 0.5) break; else if (cand - a < M2 - 0.5) cand += M4; else if (b - cand < M2 - 0.5) break; } }   /* CAD-1010：910を少し超えるだけの間（窓の柱が半端に立った所）は、通り芯の柱を窓の柱の10mm横に立てない   /* CAD-985：窓の柱が半端（227.5）に立った時も、455より狭い柱の間を作らない（筋交いが入らない） */
          if (inOp(r, cand)){
            const op = r.ops.find(o => cand > o[0] + 1 && cand < o[1] - 1);
            cand = op[1]; { const g454 = snapT454(r, op[1], 1); if (g454 !== null && !inOp(r, g454)) cand = g454; }   /* CAD-454：開口の先も割り付けの上に */
            if (cand <= a + 0.5 || cand >= b - 0.5) break;
            if (b - cand < M2 - 0.5) break;   /* CAD-988：開口の先に、もう窓の柱が立っている（10mm横に2本立っていた） */
          }
          ts.add(cand); a = cand;
        }
      }
      if (r.jambs.length && !dg1211(r)) r.jambs = r.jambs.filter(j => ![...ts].some(t => Math.abs(t - j) <= 105));   /* CAD-1231：立てた柱から 105 以内のドアの脇は、柱が兼ねる（間柱を重ねない） */
      r.postT = ts;
      /* CAD-987（翔伍 12/07）：ボードの継ぎ目は窓の近くから910で数える＝窓の先の柱を、間柱の割り付けの起点にする */
      r.anc987 = []; r.ops.forEach((o, oi) => { const dc = r.opsD[oi] ? r.opsD[oi].cat : ""; if (!(/窓|掃|FIX/.test(dc) && !/玄関|勝手口|ドア/.test(dc))) return; let f = null; ts.forEach(t => { if (t >= o[1] - 1 && t < r.L - 1 && (f === null || t < f)) f = t; }); if (f !== null && f > 1) r.anc987.push(f); });
    });
    /* CAD-769（Fable）：骨組みの正本（KOZO）が決めた「1階に足す柱」（2階の柱の真下・梁の交わる所の下で、1階が壁の所）を、その壁の柱に入れる。
       1階の壁の並びの時だけ返ってくる（2階の並びには何も足さない）。開口の中と、柱から105以内は足さない。 */
    try { const ex769 = (window.KOZO && KOZO.extraFor) ? KOZO.extraFor(runs) : null;
      if (ex769 && ex769.length) runs.forEach(r => { ex769.forEach(e => { const t = (e.x - r.ax) * r.ux + (e.y - r.ay) * r.uy; if (t < -1.5 || t > r.L + 1.5 || Math.hypot(e.x - (r.ax + r.ux * t), e.y - (r.ay + r.uy * t)) > 1.5) return;
        const tt = Math.max(0, Math.min(r.L, t)); if (inOp(r, tt) || [...r.postT].some(v => Math.abs(v - tt) <= 105)) return; r.postT.add(tt); }); }); } catch(e){}
    const key = (x, y) => Math.round(x * 2) + "," + Math.round(y * 2);
    const onRun = (r, x, y) => { const t = (x - r.ax) * r.ux + (y - r.ay) * r.uy; return t >= -1.5 && t <= r.L + 1.5 && Math.hypot(x - (r.ax + r.ux * t), y - (r.ay + r.uy * t)) <= 1.5; };
    const postMap = new Map(), studMap = new Map();
    runs.forEach(r => {
      r.postT.forEach(t => {
        const x = r.ax + r.ux * t, y = r.ay + r.uy * t, k = key(x, y);
        if (!postMap.has(k)) postMap.set(k, {x, y});
      });
    });
    /* CAD-481：間柱の割り付けの作り直し（本人の指示 2026-11-21 14:27「そらを修正するんじゃなくて、
       そうならない様な修正しろよ」）。CAD-480 は「全部置いてから、近すぎる物を後で消す」対症療法
       だったので、そのまとめ処理は外し、生成の順番自体を変える。壁ごとに
       ①柱（postT）→ ②開口の端とその脇の間柱（CAD-199 の jamb・CAD-454 の窓柱）→
       ③入隅の受けと枠脇の間柱（CAD-222）→ ④開口の上下の短い間柱（CAD-161）→
       ⑤残りの区間へ 455 ピッチの間柱、の順に決める。
       ②では、柱と間柱の兼ねルール（CAD-154：柱から半ピッチ＝M1 以内は柱が兼ねる）と同じ発想を、
       窓柱と開口端の間柱にも生成時点で適用する：開口の端の近くに柱があれば柱が兼ね、その間柱は
       最初から立てない（CAD-199 の従来判定は「取り合いの柱だけ・105mm」だったが、埋めの柱を
       含む柱全体・半ピッチに広げる。柱と窓柱の間に出来ていた 5〜95mm の巾木受けもこれで消える）。
       ③④⑤では、先に決まった固定点との面間が 150mm 未満になる位置には間柱を置かない。
       開口の両脇どうし（両方とも開口の受け）は今まで通り両方残す。
       ※CAD-486（2026-11-21）で訂正：上の「②では兼ねを適用する」は間違いだった（本人の指摘
       「そんな場所は実物に無い」）。開口端の間柱（窓柱・まぐさ受け・枠脇）は柱が近くても必ず
       端に立てる（479 の形）。兼ねルールが効くのは⑤のピッチ間柱だけ（CAD-154 N3c の従来通り）。
       柱と窓柱の間に出来る短い巾木受けは、実物でもその間に打つ分なので、そのまま出す。 */
    let secW481 = 45; try { secW481 = mabaSecP()[0] || 45; } catch(e){}
    const mix481 = S.mabaKata === "mix", wOf481 = th => mix481 ? (th ? secW481 : 30) : secW481;
    const fixed481 = [];   // {x, y, w} 先に決まった固定点（開口端・枠脇・開口上下の間柱）
    const fixOnRun481 = r => {   // その壁に乗る固定点を、ランの上の位置に投影した物
      const o = [];
      fixed481.forEach(P => { const tt = (P.x - r.ax) * r.ux + (P.y - r.ay) * r.uy; if (tt >= -1.5 && tt <= r.L + 1.5 && Math.hypot(P.x - (r.ax + r.ux * tt), P.y - (r.ay + r.uy * tt)) <= 1.5) o.push({t: tt, w: P.w}); });
      return o;
    };
    /* CAD-994（翔伍 12/08「梁を大きくするだけではダメなことなのか？」→ その決まりで）：柱が別の壁の開口の中に来る時。
       ・片引き戸の戸袋の中（扉が走る所）：柱は立てない。当たる壁（T字の壁）の端は、扉の外に間柱（45）を1本（交点から75＝相手の壁の面＋間柱の半分）。
         上の梁は開口のとなりの柱から柱まで飛ばし、乗る重さから大きさを計算（2階＝KOZO の obeam。1階＝2階の床梁の線がそのまま飛ぶ）→ hang994
       ・それ以外の開口（扉が通る所・窓）：柱はそのまま、あり得ない収まりとして warn994（見積の前のチェック） */
    const hang994 = [], warn994 = [];
    try {
      const posOn994 = (r, x, y) => { const t = (x - r.ax) * r.ux + (y - r.ay) * r.uy; return (t >= -1.5 && t <= r.L + 1.5 && Math.hypot(x - (r.ax + r.ux * t), y - (r.ay + r.uy * t)) <= 1.5) ? t : null; };
      [...postMap.entries()].forEach(([pk, P]) => {
        runs.forEach(r => {
          if (!postMap.has(pk)) return; const t = posOn994(r, P.x, P.y); if (t === null) return;
          const oi = r.ops.findIndex(o => t > o[0] + 1 && t < o[1] - 1); if (oi < 0) return;
          const o = r.ops[oi], d = r.opsD[oi] || {}, sa = (S.sashes || [])[d.si], k = (typeof kata308 === "function") ? kata308(sa) : null, hf = (o[0] + o[1]) / 2;
          const pkt = (k && !k.out) ? (k.pk ? [o[0], hf] : [hf, o[1]]) : null;
          const others = runs.filter(j => j !== r && posOn994(j, P.x, P.y) !== null), ends = others.every(j => { const tj = posOn994(j, P.x, P.y); return tj <= 1.5 || tj >= j.L - 1.5; });
          if (!(pkt && t > pkt[0] + 1 && t < pkt[1] - 1 && others.length && ends)){ warn994.push({x: P.x, y: P.y, cat: d.cat || "", w: Math.round(o[1] - o[0]), kind: r.kind}); return; }
          postMap.delete(pk); runs.forEach(j => { const tj = posOn994(j, P.x, P.y); if (tj === null) return; [...j.postT].forEach(v => { if (Math.abs(v - tj) <= 1.5) j.postT.delete(v); }); });
          others.forEach(j => { const tj = posOn994(j, P.x, P.y), ts = tj <= 1.5 ? 75 : j.L - 75; if (!(j.L > 200)) return; const x = j.ax + j.ux * ts, y = j.ay + j.uy * ts; studMap.set(key(x, y), {x, y, thick: true, ux: j.ux, uy: j.uy, e994: 1}); fixed481.push({x, y, w: wOf481(true)}); });
          let tA = -Infinity, tB = Infinity; r.postT.forEach(v => { if (v < t && v > tA) tA = v; if (v > t && v < tB) tB = v; }); if (!isFinite(tA)) tA = 0; if (!isFinite(tB)) tB = r.L;
          hang994.push({x: P.x, y: P.y, ax: r.ax + r.ux * tA, ay: r.ay + r.uy * tA, bx: r.ax + r.ux * tB, by: r.ay + r.uy * tB, at: t - tA, len: tB - tA, kind: r.kind, cat: d.cat || ""});
        });
      });
    } catch(e){}
    Z.hang994 = hang994; Z.warn994 = warn994;
    // CAD-481 ②：開口の端とその脇の間柱（CAD-199 の jamb・CAD-454 の窓柱）を、ピッチ間柱より先に決める。
    // CAD-486（本人の指摘 2026-11-21「窓の端から柱が110〜170mm離れた受け、そんな場所は実物に無い」で訂正）：
    // 開口端の間柱には柱の兼ねルールを適用しない。実物の建て方では窓・開口の端には必ず窓柱／
    // まぐさ受けが端ちょうどに立つので、柱が近くても必ず立てる（481 は兼ねを適用してしまい、
    // 綾羅木だけで15開口・26端の窓柱が消えていた。479 の形に戻す）。柱と同位置なら柱を優先。
    // 決まった物は固定点として控え、後に配る間柱が近づかない様にする（太い間柱＝45×105 として数えるのは従来通り）。
    runs.forEach(r => {
      (r.jambs || []).concat(r.jambs454 || []).forEach(t => {
        const x = r.ax + r.ux * t, y = r.ay + r.uy * t, kk = key(x, y);
        if (postMap.has(kk)) return;
        Z.jambN++;
        const ex = studMap.get(kk);
        if (ex) ex.thick = true;
        else studMap.set(kk, {x, y, thick: true, ux: r.ux, uy: r.uy});
        fixed481.push({x, y, w: wOf481(true)});
      });
    });
    /* CAD-222: 入隅のボード受け（本人の確定仕様 2026-11-08/09、実装リスト item 29）。
       ボードの端ごとに受け1本（張り伸ばさない前提）。受け材は 36×45。
       ・家の角＝2本/か所 ・T字（間仕切りが外壁の途中にぶつかる所）＝4本/か所
       ・間仕切り同士の取り合い＝1本/か所
       ・外壁の入り口枠（玄関・勝手口・室内ドア）：枠が柱に付く面は短い受け（まぐさ上から桁まで）。
         枠が取り合いの柱から少し（15〜105mm）離れる場合は、その面はフル1本にして、
         枠の真横（柱側）に まぐさ〜床 の間柱1本を足す（変形ケース）。
         角の柱に近い枠（家の端から105mm以内）は、角の受けで足りるので足さない。 */
    {
      const pk2 = (x, y) => Math.round(x * 2) + "," + Math.round(y * 2);
      const eruns = runs.filter(r => r.kind === "e"), pruns2 = runs.filter(r => r.kind === "p" && partForm292(r.q) !== "open");   /* CAD-292: 開放の間仕切りにはボードが無いので受けも数えない */
      const onSeg2 = (r, x, y) => { const t = (x - r.ax) * r.ux + (y - r.ay) * r.uy, px = r.ax + r.ux * t, py = r.ay + r.uy * t; return {t, d: Math.hypot(x - px, y - py)}; };
      for (let i = 0; i < pv.length; i++){
        const pe = (i - 1 + pv.length) % pv.length;
        if (S.noWall && (S.noWall[pe] || S.noWall[i])) continue;
        if (!S.edges[pe] || !S.edges[i] || S.edges[pe].d === S.edges[i].d) continue;
        Z.ukeFull += 2; Z.ukePts.push({x: pv[i][0], y: pv[i][1], k: "corner"});
      }
      const tSet = new Set();
      pruns2.forEach(pr => [[pr.ax, pr.ay], [pr.bx, pr.by]].forEach(E => {
        eruns.forEach(er => { const q = onSeg2(er, E[0], E[1]); if (q.d <= 1.5 && q.t > 1 && q.t < er.L - 1){ const kk = pk2(E[0], E[1]); if (!tSet.has(kk)){ tSet.add(kk); Z.ukeFull += 4; Z.ukePts.push({x: E[0], y: E[1], k: "T"}); } } });
      }));
      const ppSet = new Set();
      const ppAdd = (x, y) => { if (eruns.some(er => onSeg2(er, x, y).d <= 1.5)) return; const kk = pk2(x, y); if (ppSet.has(kk) || tSet.has(kk)) return; ppSet.add(kk); Z.ukeFull += 1; Z.ukePts.push({x, y, k: "pp"}); };
      for (let i = 0; i < pruns2.length; i++) for (let j = i + 1; j < pruns2.length; j++){
        const A = pruns2[i], B = pruns2[j];
        [[A.ax, A.ay], [A.bx, A.by]].forEach(E => { const q = onSeg2(B, E[0], E[1]); if (q.d <= 1.5 && q.t >= -1 && q.t <= B.L + 1) ppAdd(E[0], E[1]); });
        [[B.ax, B.ay], [B.bx, B.by]].forEach(E => { const q = onSeg2(A, E[0], E[1]); if (q.d <= 1.5 && q.t >= -1 && q.t <= A.L + 1) ppAdd(E[0], E[1]); });
        const den = A.ux * B.uy - A.uy * B.ux;
        if (Math.abs(den) > 1e-9){ const t = ((B.ax - A.ax) * B.uy - (B.ay - A.ay) * B.ux) / den, u = ((B.ax - A.ax) * A.uy - (B.ay - A.ay) * A.ux) / den; if (t > 1 && t < A.L - 1 && u > 1 && u < B.L - 1) ppAdd(A.ax + A.ux * t, A.ay + A.uy * t); }
      }
      eruns.forEach(r => {
        const base = [0, r.L].concat([...r.junc]);
        (r.ops || []).forEach((o, oi) => {
          const d = r.opsD[oi]; if (!d || !["玄関", "勝手口", "室内ドア"].includes(d.cat)) return;
          [o[0], o[1]].forEach(tj => {
            let bb = null, bd = Infinity; base.forEach(b => { const dd = Math.abs(tj - b); if (dd < bd){ bd = dd; bb = b; } });
            const isEnd = (bb === 0 || bb === r.L);
            const x = r.ax + r.ux * tj, y = r.ay + r.uy * tj;
            if (isEnd && bd <= 105) return;
            if (bd <= 15){ Z.ukeShorts.push(d.h); Z.ukePts.push({x, y, k: "short"}); return; }
            if (bd <= 105){
              Z.ukeFull += 1; Z.ukePts.push({x, y, k: "full-off"});
              Z.opStuds.push({x, y, thick: true, k: "f", seg: "side", len: d.h, sill: 0, h: d.h, ux: r.ux, uy: r.uy});
              fixed481.push({x, y, w: wOf481(true)});   /* CAD-481：枠脇の間柱も固定点（後に配る間柱が近づかない様に） */
              return;
            }
            Z.ukeShorts.push(d.h); Z.ukePts.push({x, y, k: "short"});
          });
        });
      });
    }
    // CAD-161: 開口まわり（まぐさ・窓台）の短い間柱（本人の承認 2026-11-10「満点です」。CAD-154 では数えていなかった）
    // 対象は外壁の開口だけ。位置は今の間柱と同じ並び（ラン始点の柱芯から 455 ピッチ＝k*M2）で、開口の幅の中に入る位置。
    // 柱の半ピッチ以内は柱がその位置の役をするので数えない（CAD-154 N3c と同じ扱い）。
    // 下＝窓台の下（土台天〜窓台：長さは 窓台高さ＋dfl）、上＝まぐさの上（サッシ上端〜桁・胴差の下：長さは ch＋fuko−窓台高さ−h）。
    // 窓台高さはアプリ全体の約束事（立面図・立体図と同じ：ドア・掃き出しは 0、それ以外は 2030−h）。
    // ※まぐさ自体の成（高さ）はアプリが持っていないので、上はサッシ上端から測る（柱・間柱を通しで Lc で拾う今の流儀と同じ）。
    {
      const sillOf = (cat, h) => (/玄関|勝手口|室内ドア|クローゼット/.test(cat) || /掃き出し/.test(cat)) ? 0 : Math.max(0, 2030 - h);
      const dfl1 = +S.dfl || 40, ch1 = +S.ch || 2400, fuko1 = +S.fuko || 100;
      const seen = new Set();
      runs.forEach(r => {
        if (r.kind !== "e") return;
        r.ops.forEach((o, oi) => {
          const d = r.opsD[oi]; if (!d || !(d.h > 0)) return;
          const sill = d.sill != null ? d.sill : sillOf(d.cat, d.h), upLen = ch1 + fuko1 - sill - d.h;
          const ph2o = ph454(r, M2);
          for (let t = ph2o > 1 ? ph2o : ph2o + M2, k = 1; t < r.L - 1; t += M2){   /* CAD-1010：通り芯の455の上（910の上が太い方） */
            k = on910(r, t) ? 2 : 1;
            if (!(t > o[0] + 1 && t < o[1] - 1)) continue;
            let nearPost = false;
            r.postT.forEach(pt2 => { if (Math.abs(pt2 - t) < M1 - 1) nearPost = true; });
            if (nearPost) continue;
            // CAD-481：先に決まった固定点（開口端・枠脇の間柱）と面間150mm未満になる位置には置かない
            let nearFix481 = false;
            for (let fi = 0; fi < fixed481.length; fi++){ const P = fixed481[fi], tt = (P.x - r.ax) * r.ux + (P.y - r.ay) * r.uy; if (tt < -1.5 || tt > r.L + 1.5) continue; if (Math.hypot(P.x - (r.ax + r.ux * tt), P.y - (r.ay + r.uy * tt)) > 1.5) continue; if (Math.abs(tt - t) - P.w / 2 - wOf481(k % 2 === 0) / 2 < 150){ nearFix481 = true; break; } }
            if (nearFix481) continue;
            const x = r.ax + r.ux * t, y = r.ay + r.uy * t, kk = key(x, y);
            if (seen.has(kk)) continue; seen.add(kk); Z.opPosN++;
            const thick = k % 2 === 0;
            if (sill > 0){ Z.opStuds.push({x, y, thick, k: "f", seg: "dn", len: dfl1 + sill, sill, h: d.h, ux: r.ux, uy: r.uy}); Z.opDnN++; }
            if (upLen > 0){ Z.opStuds.push({x, y, thick, k: "f", seg: "up", len: upLen, sill, h: d.h, ux: r.ux, uy: r.uy}); Z.opUpN++; }
            if (sill > 0 || upLen > 0) fixed481.push({x, y, w: wOf481(thick)});   /* CAD-481：決まった短い間柱も固定点にする */
          }
          // CAD-995（翔伍 12/08「まぐさの間柱がない」）：455の点が窓の端・柱に近くて全部はじかれると、まぐさ・窓台が柱から柱まで
          // 何も受けずに飛んでいた。まぐさ・窓台を受ける物（窓の両脇の柱・決まった間柱）の芯々が455を超える所は、等分して短い間柱を足す。
          if (sill > 0 || upLen > 0){
            const PT994 = [...(r.postT || [])].sort((p, q) => p - q); let a994 = 0, c994 = r.L;
            PT994.forEach(t => { if (t <= o[0] + 1) a994 = t; });
            for (let i = PT994.length - 1; i >= 0; i--) if (PT994[i] >= o[1] - 1) c994 = PT994[i];
            const sup = [a994, c994];
            fixOnRun481(r).forEach(P => { if (P.t > a994 + 1 && P.t < c994 - 1) sup.push(P.t); });
            sup.sort((p, q) => p - q);
            for (let i = 0; i + 1 < sup.length; i++){
              const g = sup[i + 1] - sup[i]; if (g <= M2 + 5) continue;
              const nP = Math.ceil((g - 5) / M2);
              for (let j = 1; j < nP; j++){
                const t = sup[i] + g * j / nP, x = r.ax + r.ux * t, y = r.ay + r.uy * t, kk = key(x, y);
                if (seen.has(kk)) continue; seen.add(kk); Z.opPosN++;
                if (sill > 0){ Z.opStuds.push({x, y, thick: false, k: "f", seg: "dn", len: dfl1 + sill, sill, h: d.h, ux: r.ux, uy: r.uy}); Z.opDnN++; }
                if (upLen > 0){ Z.opStuds.push({x, y, thick: false, k: "f", seg: "up", len: upLen, sill, h: d.h, ux: r.ux, uy: r.uy}); Z.opUpN++; }
                fixed481.push({x, y, w: wOf481(false)});
              }
            }
          }
        });
      });
    }
    runs.forEach(r => {
      const fx481 = fixOnRun481(r);   /* CAD-481：この壁に乗る固定点（投影） */
      /* CAD-987（翔伍 12/07「ボードのジョイントは455の所に来ることがよくある。ジョイント部の間柱は30ではなく45にし、その次からは910ピッチに戻れるように」）：
         間柱は、壁の始まりと「窓の先の柱」（ボードを張り始める所）から455ごと。ボードの継ぎ目＝そこから910ごとの間柱を太い方（45）にする。
         窓の柱が455の割り付けの半分（227.5）にずれた時も、窓の先からボードの継ぎ目に間柱が来る */
      const tl987 = []; { const ph2 = ph454(r, M2); for (let t = ph2 > 1 ? ph2 : ph2 + M2; t < r.L - 1; t += M2) tl987.push([t, on910(r, t) ? 2 : 1]); }   /* CAD-1010：間柱は通り芯から455ごと・910の上（ボードの継ぎ目）が太い方。窓の柱からの数え直し（CAD-987）はやめた＝まくずれの元 */
      for (const [t, k] of tl987){
        const x = r.ax + r.ux * t, y = r.ay + r.uy * t, kk = key(x, y);
        if (postMap.has(kk)) continue;
        // CAD-154 (N3b): 開口の中の間柱は数えない（柱と同じ扱い。実測で練習の家 12 本あった）
        if (inOp(r, t)) continue;
        // CAD-154 (N3c): 本人の決まり「柱芯から455ピッチ」。柱の半ピッチ以内に来る間柱は
        // 柱がその位置（継目）の役をするので数えない（開口脇の柱から 45〜165mm に立つ二重数えの解消）
        let nearPost154 = false;
        r.postT.forEach(pt2 => { if (Math.abs(pt2 - t) < M1 - 1) nearPost154 = true; });
        if (nearPost154) continue;
        // CAD-481：固定点（開口端・枠脇・開口上下の間柱）と面間150mm未満になる位置には配らない
        let nearFix481 = false;
        for (let fi = 0; fi < fx481.length; fi++){ if (Math.abs(fx481[fi].t - t) - fx481[fi].w / 2 - wOf481(k % 2 === 0) / 2 < 150){ nearFix481 = true; break; } }
        if (nearFix481) continue;
        const ex = studMap.get(kk);
        if (ex){ if (k % 2 === 0) ex.thick = true; }
        else studMap.set(kk, {x, y, thick: k % 2 === 0, ux: r.ux, uy: r.uy});
      }
      /* CAD-992（翔伍 12/08「間柱抜けてない？」）：柱・間柱の間が455を超えて空いた所に間柱を足す。
         窓の柱を227.5ずらすと、窓の柱から455の間柱が隣の柱に近すぎる（215など）として上で消され、670前後の何も無い所ができていた。
         開口の中・開放の間仕切りには足さない。ボードの継ぎ目（壁の始まり・窓の先から910ごと）が中に来る時はそこに太い方、残りは455以下に等分 */
      if (!(r.kind === "p" && r.q && typeof partForm292 === "function" && partForm292(r.q) === "open")){
        const onR992 = (x, y) => { const t = (x - r.ax) * r.ux + (y - r.ay) * r.uy; return (t >= -1.5 && t <= r.L + 1.5 && Math.hypot(x - (r.ax + r.ux * t), y - (r.ay + r.uy * t)) <= 1.5) ? t : null; };
        const ms = [0, r.L]; r.postT.forEach(t => ms.push(t)); postMap.forEach(P => { const t = onR992(P.x, P.y); if (t !== null) ms.push(t); });
        studMap.forEach(P => { const t = onR992(P.x, P.y); if (t !== null) ms.push(t); }); fx481.forEach(f => ms.push(f.t)); r.ops.forEach(o => { ms.push(o[0]); ms.push(o[1]); });
        ms.sort((p, q) => p - q);
        const add992 = (t, thick) => { const x = r.ax + r.ux * t, y = r.ay + r.uy * t, kk = key(x, y); if (postMap.has(kk)) return; const ex = studMap.get(kk); if (ex){ if (thick) ex.thick = true; } else studMap.set(kk, {x, y, thick, ux: r.ux, uy: r.uy, f992: 1}); };
        for (let i = 0; i + 1 < ms.length; i++){
          const a = Math.max(0, ms[i]), b = Math.min(r.L, ms[i + 1]); if (b - a <= 500 || inOp(r, (a + b) / 2)) continue;
          const pc = [a]; tl987.forEach(([t, k]) => { if (k % 2 === 0 && t - a >= M1 - 1 && b - t >= M1 - 1) pc.push(t); }); pc.push(b);
          for (let j = 1; j + 1 < pc.length; j++) add992(pc[j], true);
          for (let j = 0; j + 1 < pc.length; j++){ const g = pc[j + 1] - pc[j]; if (g <= 500) continue; const n = Math.ceil(g / M2 - 1e-6); for (let m = 1; m < n; m++) add992(pc[j] + g * m / n, false); }
        }
      }
    });
    const chF292 = +S.ch || 2400;
    const cls = (x, y) => {   /* CAD-292: 開放の間仕切りは柱・間柱を数えない。柱・間柱の長さは形（壁のある高さ）に合わせる */
      const prs = runs.filter(r => r.kind === "p" && r.isNew && onRun(r, x, y));
      const live = prs.filter(r => partForm292(r.q) !== "open");
      return {f: runs.some(r => r.kind === "e" && onRun(r, x, y)), p: live.length > 0, hq: live.length ? Math.max.apply(null, live.map(r => partHq292(r.q, chF292))) : chF292, op: prs.length > 0 && !live.length};
    };
    postMap.forEach(P0 => {
      const c = cls(P0.x, P0.y);
      Z.posts.push({x: P0.x, y: P0.y, k: c.f ? "f" : (c.p ? "p" : ""), op: (!c.f && c.op) ? 1 : 0});
      if (c.f) Z.frameN++; else if (c.p){ Z.partPostN++; Z.partPostLens.push(c.hq + 100); }
    });
    studMap.forEach(S0 => {
      const c = cls(S0.x, S0.y);
      S0.k = c.f ? "f" : (c.p ? "p" : "");
      S0.op = (!c.f && c.op) ? 1 : 0;
      Z.studs.push(S0);
      if (c.f){ Z.studN++; if (S0.thick) Z.thick++; else Z.thin++; }
      else if (c.p){ Z.partStudN++; if (S0.thick){ Z.partThick++; Z.partThickLens.push(c.hq + 100); } else { Z.partThin++; Z.partThinLens.push(c.hq + 100); } }
    });
    Z.runs = runs.map(r => ({ax: r.ax, ay: r.ay, bx: r.bx, by: r.by, L: r.L, ux: r.ux, uy: r.uy, kind: r.kind, isNew: r.isNew ? 1 : 0, ops: r.ops, opsD: r.opsD, postT: [...(r.postT || [])], op: (r.kind === "p" && r.q && typeof partForm292 === "function" && partForm292(r.q) === "open") ? 1 : 0, wf: (r.kind === "p" && r.q && typeof partForm292 === "function") ? partForm292(r.q) : "full", hq: (r.kind === "p" && r.q && typeof partHq292 === "function") ? partHq292(r.q, +S.ch || 2400) : 0}));   /* CAD-999：壁の形（full・koshi・tare・open・fuka）と高さ（骨組みの重さの流れで使う） */  /* CAD-344：開口区間と開放形の印も控える（内部の柱の交点判定に使う） */
    return Z;
  } catch(e){ Z.err = true; try { HB.__frameErr154 = true; } catch(_){} return Z; }
}
function calc00(){
  const PT = S.mode === "pt" || !!(S.soto1091 && S.soto1091.only && (S.extras || []).some(e => e && e.soto1091));   /* CAD-1091：「外の工事だけ」の現場（立体の［外の工事］で選ぶ）は、追加の工事だけの見積（部分工事と同じ）。外の工事を1つも選んでいない間は、今まで通りの見積（知らないうちに見積が空にならないように） */
  const R = PT ? {b: {w: 0, h: 0}} : roof(), {W, D, n, Lc, Lc2, Hd, two, Hk, ms, kerA, kerB, nokiA, nokiB, t} = R, kata = S.roof === "kata", yose = S.roof === "yose";
  const F = two ? 2 : 1;
  const lens = PT ? [] : S.edges.map(e => e.v), per = lens.reduce((a, b) => a + b, 0);
  const lensD = PT ? [] : lens.filter((v, i) => i !== S.house);
  const DODAI390 = 105;   /* CAD-390：土台の幅（土台の行と同じ105角）。大引の長さ＝芯々−土台幅＋大入れ両端30（翔伍の決定 2026-11-19） */   // CAD-232: 土台用（母屋側の辺は土台を拾わない。本人の決定 2026-11-14）
  const GY = (!PT && S.mode === "zo" && two) ? (S.geya || []).map(g => geyaDim(g, R)) : [];
  const gyA = GY.reduce((x, g) => x + g.L * g.d, 0) / 1e6;
  const area = PT ? 0 : areaMM() / 1e6, tsubo = area * 0.3025, nobe = area * F + gyA, nobeT = nobe * 0.3025, wood = S.floor !== "doma" && S.floor !== "oki";   /* CAD-183: 床の種別は図面の記録から拾う。S.floor は全面土間・土間+置き床で作った旧物件の互換のためだけに残す */
  const rows = [];
  const grp = name => rows.push({grp: name});
  const gomi = {}; GCAT.forEach(([k]) => gomi[k] = {m3: 0, kg: 0});
  const addG = (k, m3, kg) => { gomi[k].m3 += m3; gomi[k].kg += kg; };
  const addS = (kind, a) => addG(GOMI[kind][2], a * GOMI[kind][0], a * GOMI[kind][1]);
  const ap = (p, x) => ({cost: p ? p.p * x : null, miss: !p, avg: p && p.avg, conv: p && p.conv});
  const POOL = {};   // 余り材（樹種・断面ごと）
  window.__J406 = 0;   /* CAD-406：4mを超えて継ぐ横架材（桁・胴差・梁）の継手の数 */
  /* CAD-1220：途中で継げない長い1スパン（needs＝継ぎしろ込みの長さ）を見積へ。6m 以内は1本物（6m材）。6m を超える物は、1本では掛けられない事を字に書く（数は 4m材を継ぐ数のまま。注意が出ている）
     小屋梁・2階の小屋梁の受け・2階の床梁で同じ */
  const long1220 = (key, name, h, needs, spec) => { if (!needs.length) return; const ok = needs.filter(n => n <= 6000), ng = needs.filter(n => n > 6000);
    window.__long897 = 1; try {
      if (ok.length) lum(key, name, 105, h, ok, spec + "・途中で継げないので1本物（4mを超える材。運ぶ手配が要る）", true);
      if (ng.length) lum(key, name, 105, h, ng, spec + "・6mを超えるので1本では掛けられません（途中に柱か壁が要ります。数は4m材を継ぐ数）", true);
    } finally { window.__long897 = 0; } };
  const jtA = (arr, add) => S.precut ? arr.slice() : arr.map(n => n + add);   // CAD-121: 継ぎの見込み（1か所150mm）は材木単価の方法だけ。プレカットは長さ通り
  function lum(key, name, a, b, needs, spec, inPrecut){
    if (!needs.length) return;
    if (window.__capCut368 && name !== "小屋束") window.__capCut368.push({key, name, sp: S.sp[key] || "スギ", a, b, needs: needs.slice(), spec});   /* CAD-368：カット寸法画面の材料取り（窓口が開いている時だけ・計算は無変更）。小屋束は3m材の本数が渡るので集計場所で別に取る */
    // CAD-121: プレカットは「加工費のみ」。材木はどちらの方法でも材木単価で拾う（0円化しない）。
    // プレカット方法の工場材（inPrecut）は長さ通りの1本で発注する（4m制限・継ぎ見込みなし、余り材も使わない）
    const sp = S.sp[key] || "スギ", PC = !!(S.precut && inPrecut), L897 = !!window.__long897, jt = !PC && name !== "通し柱" && !L897 && needs.some(n => n > 4000) ? "（4m以下の材を継ぐ）" : ""; let m, upool = 0;
    if (jt && (key === "keta" || key === "hari" || key === "yukabari")) needs.forEach(n => { if (n > 4000) window.__J406 += Math.ceil(n / 3850 - 1e-9) - 1; });   /* CAD-406：継ぎ目は柱の上から150持ち出した所。1片≦4m（継ぎ目150込み） */
    if (PC){ m = {}; needs.forEach(n => { const L = Math.round(n); m[L] = (m[L] || 0) + 1; }); }
    else if (name !== "通し柱" && !L897){ const pk = sp + "|" + a + "|" + b, pr = packStock(needs, POOL[pk] = POOL[pk] || []); m = pr.m; upool = pr.up; }
    else m = stocks(needs, true);
    let cost = 0, avg = false, conv = false;
    Object.keys(m).forEach(L => { const p = lumberPrice(sp, a, b, +L); cost += p.p * m[L]; if (p.avg) avg = true; if (p.conv) conv = true; });
    rows.push({name: `${name} ${sp}`, spec: `${spec}・${Object.keys(m).length ? stockTxt(m) : "買い足しなし"}${PC ? "（プレカット・長さ通り）" : jt}${upool ? `・余り材を${upool}か所に使用` : ""}`, qty: `${Object.values(m).reduce((x, y) => x + y, 0)}本`, cost, avg, conv, fix: {kind: "lumber", sp, a, b, len: +Object.keys(m)[0] || 4000, name}});
  }
  function sheet(cat, tk, name, w, l, cnt, spec){
    if (cnt <= 0) return;
    rows.push({name, spec, qty: `${cnt}枚`, ...ap(sheetPrice(cat, tk, w, l), cnt), fix: {kind: "sheet", cat, t: tk, w, len: l, name}});
  }
  /* CAD-1191：透湿防水シート（商品×掛率）・通気胴縁（厚みを選ぶ）・手間を分けて拾う。材工の値段を自分で入れている時は今まで通り1行（二重にしない） */
  function sheetDob1191(a, nm){
    if (!(a > 0)) return;
    if (!workP("sheet").avg){ work("sheet", nm, a, "㎡"); return; }
    const t = TS1191[tsKey1191()]; let R = 65; try { R = +tkRatePct379("旭・デュポン", "透湿防水シート") || 65; } catch(e){}
    const up = Math.round(t[1] * R / 100), n = Math.ceil(a * 1.1 / 50), T = dobT1191(), sfx = nm.replace("透湿防水シート・胴縁", "");
    rows.push({name: `透湿防水シート${sfx}（${t[0]}）`, spec: `${fmt(a, 1)}㎡（重ね1割増し）÷1本50㎡ ＝ ${n}本 × ${fmt(up)}円（設計価格${fmt(t[1])}円×掛率${R}%）`, qty: `${n}本`, cost: up * n, avg: true, q: n});
    lum("tenjo", `通気胴縁${sfx}`, T, 45, Array(Math.ceil(a / 0.455 / 3.9 * 1.1)).fill(4000), `${T}×45・455間隔（通気層${T}mm）`, false);
    work("sheetWk1191", `透湿防水シート張り・胴縁打ち（手間）${sfx}`, a, "㎡");
  }
  const TSUBO200 = new Set(["flComp", "flCompO", "floorFin", "flHerring", "flMuku", "flMuku12", "flMuku30", "flCF", "flCFD", "flCFS", "flCFP", "flCFC", "flCarpet", "flOki", "flOkiS", "flOkiSS", "flOkiK", "flOkiD", "yakisugi"]);   // CAD-200: 坪で注文する材料（床の仕上げ材と焼杉）のキー
  function work(key, name, qty, unit, spec){
  if (key === "flSheet") key = "flComp";
    const w = workP(key);
    let spc = spec || `${fmt(qty, 1)}${unit} × ${fmt(w.p)}円`;
    // CAD-200: 坪で注文する材料は、数量の㎡の横に坪も出す（本人の指示 2026-11-13。例「19.9㎡（6.0坪）」）。表示だけの変更で金額は不変。spec に数量表記が無い行（袖壁など）は末尾に足す
    if (unit === "㎡" && qty > 0 && TSUBO200.has(key)){
      const mq = `${fmt(qty, 1)}㎡`, tp = `（${(qty / 3.305785).toFixed(1)}坪）`, ix = spc.indexOf(mq);
      spc = ix >= 0 ? spc.slice(0, ix + mq.length) + tp + spc.slice(ix + mq.length) : spc + ` ${mq}${tp}`;
    }
    rows.push({name, spec: spc, qty: "", cost: w.p * qty, avg: w.avg, miss: !w.p, fix: {kind: "work", key}, q: qty});
  }
  function stairRows(){
    const st = (S.tenken || []).filter(o => o.k === "stair"); if (!st.length) return;
    const nm = {s: ["kaidan", "階段（直階段）"], L: ["kaidanL", "階段（かね折れ）"], M: ["kaidanM", "階段（回り階段）"], D: ["kaidanM", "階段（下回り）"], U: ["kaidanM", "階段（上回り）"], B: ["kaidanM", "階段（上下回り）"]};   /* CAD-299：新形（下回り・上回り・上下回り）は回り系の単価 kaidanM に寄せ、行名だけ形の名前にする */
    const autoH = kaidaka1208();   /* CAD-1208 */
    const by = {};
    st.forEach(o => { const t = o.sf ? (({s: "s", k: o.tn === 1 ? "L" : "M", d: "D", u: "U", b: "B"})[o.sf] || "s") : ((o.st || "s") === "N" ? "M" : (o.st || "s")), H = o.kh || autoH, nn = stN741(o, H), kk = t + "|" + H + "|" + nn; if (!by[kk]) by[kk] = {t, H, n: nn, c: 0, os: []}; by[kk].c++; by[kk].os.push(o); });   /* CAD-389：積み上げ用に階段そのものも集める */   /* CAD-299：集計の型は形（sf）と段数（tn）から決める。sf の無い旧データは従来通り（N は M に寄せる）。かね折れ1段だけ L（踊り場の手すり +910 が従来通り残る） */
    Object.keys(by).forEach(kk => { const g = by[kk], n = g.n, R = g.H / n, railL = Math.round(((n - 1) * Math.hypot(227.5, R) + (g.t === "L" ? 910 : 0)) / 100) / 10;   /* CAD-268：手すりの長さは、段先を結ぶ斜めの実長（かね折れは踊り場の分を足す）。片側1本 */
      /* CAD-389：部品定価の積み上げ（材料）＋取付手間（別行）。階段の単価を自分で入れている時（仮でない時）は割り直さず従来の1行のまま */
      if (typeof stairRows389 === "function" && workP(nm[g.t][0]).avg) stairRows389(rows, g, nm[g.t][1], n, railL);
      else work(nm[g.t][0], nm[g.t][1], g.c, "か所", `${g.c}か所 × ${fmt(workP(nm[g.t][0]).p)}円（階高 約${fmt(g.H)} ÷ ${n}段 ＝ 蹴上げ 約${fmt(Math.round(g.H / n))} ／ 手すり 片側 約${railL}m）`);
      if (S.stairRailSep === true && !(S.extras || []).some(x => x && x.k === "kaidan" && x.rail > 0)){ const railN378 = Math.ceil(railL * 1000 / 910) + 1;   /* CAD-378：受け金具は流れごとに910mmピッチ・両端入り（翔伍の決定 2026-11-18）。手すりは片側1本＝1か所1流れ */
        work("kdBar35", "手すり丸棒35", Math.round(railL * g.c * 10) / 10, "m", `${g.c}か所 × 約${railL}m（段先を結ぶ斜めの実長${g.t === "L" ? "＋踊り場" : ""}）`);
        work("kdBracket", "手すり受け金具", railN378 * g.c, "個", `${g.c}か所 × ${railN378}個（910mmピッチ・両端入り）`); } });
    try { ksm1151Rows(st); } catch(e){ console.warn("CAD-1151", e); }
  }
  /* CAD-1151：階段の吹き抜けの胴見切り（S.ksm1151 が「あり」の時だけ）。長さは立体で決めた時の吹き抜けの壁のまわり（S.ksm1151.L）。
     無い時は階段の箱のまわり（上り切る辺を除く）を目安に。カタログの商品は定尺・定価×掛率（材料）＋取付手間（巾木と同じ単価）。カタログが読めない時は回り縁と同じ材工の単価 */
  function ksm1151Rows(st){
    const o = S.ksm1151; if (!o || o.m !== "on" || !st.length) return;
    let Lmm = +o.L > 0 ? +o.L : 0, why = "吹き抜けの壁のまわり";
    if (!(Lmm > 0)){ Lmm = st.reduce((a, q) => a + (+q.w || 910) + 2 * (+q.d || 2730), 0); why = "吹き抜けのまわり（階段の大きさから目安）"; }
    const Lm = Lmm / 1000, Z = window.ZOU935, au = (!o.z && Z && Z.autoDou1151) ? Z.autoDou1151() : null, key = (o.z && o.z.key) || (au && au.key) || "", z0 = key && Z && Z.byKey ? Z.byKey("doumikiri", key) : null, z = z0 && !o.z ? Object.assign({}, z0, {kari: "・色はおまかせ（木の色）"}) : z0;
    if (z && z.fam && z.fam.length){ const L = Lm * 1.1; zouMat936(z, L * 1000, "胴見切り（材料・階段の吹き抜け）", `${why} ${fmt(Lm, 1)}m ＋10%余裕 ＝ ${fmt(L, 1)}m`, 99999); work("habakiWork", "胴見切り 取付手間（巾木と同じ単価）", Lm, "m", `${fmt(Lm, 1)}m × ${fmt(workP("habakiWork").p)}円`); return; }
    work("mawari", "胴見切り（材工・回り縁と同じ単価）", Lm, "m", `${why} ${fmt(Lm, 1)}m × ${fmt(workP("mawari").p)}円`);
  }
  function tenkenRows(){
    stairRows();
    const cat47 = o => !!(o.cat705 && +o.cat705.teika > 0 && typeof tkRowObj379 === "function");   /* CAD-1147：商品を選んだ点検口・床下収納・洗濯機パンは「商品＋取付」 */
    [["floor", "床下点検口", "tenkenWork"], ["yukaten", "床下点検口", "tenkenWork"], ["yukashu", "床下収納庫", "yukaShunoWork"], ["senpan", "洗濯機パン", "wSensouWork"]].forEach(([k, nm, wk]) => {
      const C = (S.tenken || []).filter(o => o.k === k && cat47(o)); if (!C.length) return;
      C.forEach(o => rows.push(tkRowObj379(`${nm} ${o.cat705.label}`, Object.assign({}, cat705Tk(o), {grp: o.cat705.grp}), 1)));
      work(wk, ({tenkenWork: "床下点検口 取付（開口・補強）", yukaShunoWork: "床下収納庫 取付（開口・補強）", wSensouWork: "洗濯機パン 取付・水栓"})[wk] + "（商品を選んだ分）", C.length, "か所"); });
    const f = (S.tenken || []).filter(o => o.k === "floor" && !cat47(o)).length, c = (S.tenken || []).filter(o => o.k === "ceil").length;
    if (f) work("tenkenF", "床下点検口", f, "か所"); if (c) work("tenkenC", "天井点検口", c, "か所");
    const ac = (S.tenken || []).filter(o => o.k === "acout").length; if (ac) work(...(window.el1109k ? el1109k("acOutlet", "エアコン用コンセント（天井付け）") : ["acOutlet", "エアコン用コンセント（天井付け）"]), ac, "か所");   /* CAD-1109 */
    const dn = (S.tenken || []).filter(o => o.k === "dansa").length; if (dn) work("shikiiTear", "敷居撤去・段差調整", dn, "か所");
    const sp = (S.tenken || []).filter(o => o.k === "senpan" && !cat47(o)).length;
    // CAD-224: 仕様側（設備工事の sentaku）にも洗濯機パンがある時は exRows 側で1行に寄せるので、ここでは図面分だけの時だけ出す（二重取り防止）
    const sqPan = (S.extras || []).reduce((a, e) => a + (e && e.k === "setsubi" ? (+e.sentaku || 0) : 0), 0);
    if (sp && !sqPan) work("wSensou", "洗濯機パン・水栓 取付", sp, "か所");
    const ys = (S.tenken || []).filter(o => o.k === "yukashu" && !cat47(o)).length; if (ys) work("yukaShuno", "床下収納庫", ys, "か所");
    const yk = (S.tenken || []).filter(o => o.k === "yukaten" && !cat47(o)).length; if (yk) work("yukaten", "床下点検口（開口410×560）", yk, "か所", "城東テクノ 450×600タイプの床開口寸法（410×560）で拾う");   /* CAD-273 */
  }
  function tatamiRows(){
    const by = {new: 0, omote: 0}; (S.tatami || []).forEach(r => { const st = r.st || "new"; if (by[st] != null) by[st] += tatCount(r); });
    const tn958 = S.tatami958 ? `（${tatSize958()[0]}）` : "";   /* CAD-958：選んだ畳の大きさ1枚で数える */
    if (by.new) work("tatamiNew", "畳 新調" + tn958, by.new, "帖");
    if (by.omote) work("tatamiOmote", "畳 表替え" + tn958, by.omote, "帖");
  }
  function tenjo(a, pre, w, h, kataO, sd){
    if (a <= 0) return;
    if (S.ceilFrame === "lgs"){ work("lgsCeil", `${pre}天井 LGS下地（軽鉄・材工）`, a, "㎡", `${fmt(a, 1)}㎡ × ${fmt(workP("lgsCeil").p)}円`); return; }
    const sec = tjA840();
    if (w > 0 && h > 0){
      /* CAD-240 天井下地（翔伍さん確認済み・2026-11-14）
         部屋寸法＝柱の芯芯。柱面＝芯芯−柱(105)。壁先行はさらに壁ボード厚×2を引く。
         縁：ぐるり一周・45平使い。野縁受けと同じ向きの2辺は通し、野縁と同じ向きの2辺は両端を45ずつ引いて突き付け。
         野縁：@303、縁の内側から内側（−90）、端は縁が受けるので本数に入れない。
         野縁受け：@910、同じく−90。吊木：野縁受けの上に@910（縁には付けない）、1か所250mm。 */
      const wall = S.ceilOrder === "wall", cc954 = ceilCut954(sd, wall);   /* CAD-954：4辺それぞれの壁の中（カット寸法と同じ） */
      const cut = cc954.w, wf = w - cc954.w, hf = h - cc954.h, T = tjB840(), TL = +S.tsuriLen || 250;
      const kata = kataO === "tante" || kataO === "chote" ? kataO : (S.ceilKata === "chote" ? "chote" : "tante");
      const sh = Math.min(wf, hf), lo = Math.max(wf, hf);
      const nLen = kata === "tante" ? sh : lo, nSpan = kata === "tante" ? lo : sh;
      const nN = Math.max(0, Math.ceil(nSpan / 303) - 1), nU = Math.max(0, Math.ceil(nLen / 910) - 1);
      const lN = nLen - 2 * T, lU = nSpan - 2 * T, nT = nU * Math.max(0, Math.ceil(nSpan / 910) - 1);
      const cutT954 = Math.abs(cc954.w - cc954.h) < .5 ? fmt(cut) : `${fmt(cc954.w)}／${fmt(cc954.h)}`, od = wall ? `壁先行（柱面＝芯芯−${cutT954}）` : `天井先行（柱面＝芯芯−${cutT954}）`;
      lum("tenjo", `${pre}天井 縁`, sec, T, [nSpan, nSpan, lN, lN], `${sec}×${T}平使い・ぐるり一周 ${fmt(nSpan)}×2＋${fmt(lN)}×2・${od}`, false);
      if (nN > 0) lum("tenjo", `${pre}天井 野縁`, sec, T, Array(nN).fill(lN), `${sec}×${T}・@303・${nN}本×${fmt(lN)}mm・${kata === "tante" ? "短手" : "長手"}に流す`, false);
      if (nU > 0) lum("tenjo", `${pre}天井 野縁受け`, sec, T, Array(nU).fill(lU), `${sec}×${T}・@910・${nU}本×${fmt(lU)}mm`, false);
      if (nT > 0) lum("tenjo", `${pre}天井 吊木`, sec, T, Array(nT).fill(TL), `${sec}×${T}・野縁受けの上@910・${nT}本×${fmt(TL)}mm`, false);
      return;
    }
    const hl = Math.max(300, S.fuko + 150), nH = Math.ceil(a / 0.8281);
    {
      const lN = a / 0.303, lU = a / 0.91, per4 = Math.max(1, Math.floor(4000 / 250));
      lum("tenjo", `${pre}天井 野縁`, sec, tjB840(), Array(Math.ceil(lN / 3.9)).fill(4000), `${sec}×${tjB840()}・野縁@303 ${fmt(lN, 1)}m（寸法が取れない部屋は面積から概算）`, false);
      lum("tenjo", `${pre}天井 野縁受け`, sec, tjB840(), Array(Math.ceil(lU / 3.9)).fill(4000), `${sec}×${tjB840()}・野縁受け@910 ${fmt(lU, 1)}m`, false);
      lum("tenjo", `${pre}天井 吊木`, sec, tjB840(), Array(Math.ceil(nH / per4)).fill(4000), `${sec}×${tjB840()}・吊木${nH}本（長さ250）`, false);
    }
  }
  function sash(){
    S.sashes.forEach(s => { const r = sashRow(s, two); if (r) rows.push(r); const el248 = s.cat === "玄関" && s.elock ? ELOCK248.find(x => x[0] === s.elock) : null; if (el248 && sState(s) === "new"){ const w = workP(el248[2]); rows.push({name: `電子錠 ${el248[1]}`, spec: `玄関 ${s.name} に取付`, qty: `${s.n}台`, cost: w.p * s.n, avg: w.avg, fix: {kind: "work", key: el248[2]}}); } if (s.cat === "室内ドア" && s.glass && sState(s) === "new"){ const wg = workP("doorGlass"); rows.push({name: "ドア ガラス入り差額", spec: `室内 ${s.name} ${s.w}×${s.h}`, qty: `${s.n}枚`, cost: wg.p * s.n, avg: wg.avg, fix: {kind: "work", key: "doorGlass"}}); }   /* CAD-283：ガラス入り差額（1枚ごと） */ tobRows581(s).forEach(x => rows.push(x));   /* CAD-581：両側薄壁の戸袋の行（選んだ時だけ） */ wakuRows(s, two).forEach(x => rows.push(x)); });   /* CAD-248：電子錠を選んだ時だけ行を出す */ const wm206 = wakuMatRow206(); if (wm206) rows.push(wm206); tfrRows().forEach(x => rows.push(x)); tareRows().forEach(x => rows.push(x)); pillarRows().forEach(x => rows.push(x));
    winAcc694(work);   /* CAD-694 */
  }
  const FTN = {flComp: "フローリング", flSheet: "フローリング", floorFin: "フロアタイル", flHerring: "ヘリンボーン", flCarpet: "タイルカーペット", flMuku: "無垢板15mm", flMuku30: "無垢板30mm", flCF: "CF", flDoma: "土間", flOki: "置き床", flAge: "小上がり"};
  /* CAD-1162：部屋で選んだ商品が、その部屋の床の種類と合う時だけ使う（種類を後で替えた時に、前の種類の商品の値段にしない） */
  function tkOk1162(tk, ft){ if (!tk || typeof tkEntry388 !== "function") return null; const e = tkEntry388(tk), t = ft || S.flType || "floorFin"; return e && (e.fk === t || (e.fk === "flComp" && (t === "flSheet" || t === "flHerring"))) ? tk : null; }
  function floorFin(a, pre, ft, tkid388){
    const ty = ft || S.flType || "floorFin";
    const nm275 = (ty === "flComp" || ty === "flSheet") && S.flColor === "light" ? "フローリング張り（明るい）" : (ty === "flComp" || ty === "flSheet") && S.flColor === "dark" ? "フローリング張り（濃い）" : null;
    const baseNm388 = nm275 ? `${pre}${nm275}` : `${pre}床 ${FTN[ty] || "フロアタイル"}`;
    /* CAD-388：床の行を「材料」と「張り手間」に分ける。対象は flComp・flSheet・
       flMuku・flMuku30・flCF。材料分＝初期値−手間の初期値（WORK の初期値同士で
       計算するので、手間の単価だけ変えても材料分は動かない）。
       床の単価を自分で入れている人（workP が仮でない）は割り直さず従来の1行。
       定価（tkid388＝範囲の選択、無ければ S.tk388＝全体の選択）を選んでいる
       間は、材料は定価×掛率が優先し、手間行はそのまま付く。 */
    const LAB388 = {flComp: "flCompL", flSheet: "flCompL", flMuku: "flMukuL", flMuku30: "flMukuL", flCF: "flCFL", floorFin: "floorFinL", flHerring: "flHerringL", flCarpet: "flCarpetL"};
    const labKey388 = LAB388[ty];
    if (labKey388){
      const matKey388 = ty === "flSheet" ? "flComp" : ty;
      let tk388 = null;
      if (tkid388 && typeof tkEntry388 === "function") tk388 = tkEntry388(tkid388);
      if (!tk388 && S.tk959 && typeof tkEntry388 === "function"){ const k959 = ty === "flSheet" ? "flComp" : ty; if (S.tk959[k959]) tk388 = tkEntry388(S.tk959[k959]); }   /* CAD-961：仕様の「この家で使う床」で選んだ商品 */
      if (!tk388 && labKey388 === "flCompL" && S.tk388 && typeof tkEntry388 === "function") tk388 = tkEntry388(S.tk388);
      const mw388 = workP(matKey388);
      if (tk388 || (mw388.avg && ty !== "floorFin")){   /* CAD-793：フロアタイルはカタログを選んだ時だけ分ける（選んでいない家の見積は今のまま） */
        const labW388 = workP(labKey388);
        const matU388 = tk388 ? tkUnit379(tk388) : (WORK.find(x => x[0] === matKey388)[4] - WORK.find(x => x[0] === labKey388)[4]);
        const tb388 = `（${(a / 3.305785).toFixed(1)}坪）`;
        rows.push({name: tk388 ? `${baseNm388}（材料：${tk388.name}）` : `${baseNm388}（材料）`, spec: tk388 ? `${fmt(a, 1)}㎡${tb388} ＋5%＝${fmt(a * 1.05, 1)}㎡ × ${fmt(matU388)}円（定価${fmt(tk388.price)}円/㎡ × 掛率${fmt(tkRatePct379(tk388.maker), 1)}%・${tk388.maker}）` : `${fmt(a, 1)}㎡${tb388} ＋5%＝${fmt(a * 1.05, 1)}㎡ × ${fmt(matU388)}円`, qty: "", cost: a * matU388 * 1.05, avg: !tk388, miss: !matU388, fix: tk388 ? {kind: "teika379", maker: tk388.maker} : {kind: "work", key: matKey388}, q: a});
        rows.push({name: `${baseNm388}（張り手間）`, spec: `${fmt(a, 1)}㎡${tb388} ＋5%＝${fmt(a * 1.05, 1)}㎡ × ${fmt(labW388.p)}円`, qty: "", cost: a * labW388.p * 1.05, avg: labW388.avg, miss: !labW388.p, fix: {kind: "work", key: labKey388}, q: a});
        return;
      }
    }
    work(ty, baseNm388, a, "㎡", `${fmt(a, 1)}㎡ ＋5%＝${fmt(a * 1.05, 1)}㎡ × ${fmt(workP(ty).p)}円`); rows[rows.length - 1].cost *= 1.05;
  }
  const atFloor = s => /室内ドア|クローゼット|玄関|勝手口|掃き出し/.test(s.cat) || (s.cat === "開口" && s.h >= 2000);
  let pm755 = false;   /* CAD-755：床の一部分の見切り材は1回だけ数える */
  /* CAD-936：巾木・見切りの色合わせに使う床（全体の床 S.tk388、無ければ部屋ごとの床で一番多い物） */
  function zouFloor936(){
    if (typeof tkEntry388 !== "function") return null;
    let e = S.tk388 ? tkEntry388(S.tk388) : null;
    if (!e){ const c = {}; (S.tatami || []).forEach(r => { if (r && r.tk388 && tkEntry388(r.tk388)) c[r.tk388] = (c[r.tk388] || 0) + 1; }); let b = null; Object.keys(c).forEach(k => { if (!b || c[k] > c[b]) b = k; }); e = b ? tkEntry388(b) : null; }
    return e;
  }
  function zouPick936(kind){
    if (!window.ZOU935) return null;
    if (!ZOU935.ready && !window.__zouAsk1197 && ZOU935.load){ window.__zouAsk1197 = 1; try { ZOU935.load(); } catch(e){} }   /* CAD-1197：見積を開いたのに造作材がまだ（開いて1.5秒の待ち）なら、すぐ読む（読めたら見積を描き直す＝483 の redraw） */ const e = zouFloor936(), mk = e ? mk926(e.maker) : "noda";   /* CAD-939：床なし・データの無いメーカーはノダ（じゅうちゃんのノダの造作材 12/07） */
    let z = ZOU935.pick(kind, mk, e);
    if (!(z && z.fam.length) && mk !== "noda"){ z = ZOU935.pick(kind, "noda", e); if (z && z.fam.length) z.kari = `・床（${e.maker}）の${kind === "habaki" ? "巾木" : "見切り"}のデータがまだ無いのでノダ` + z.kari; }
    return z && z.fam.length ? z : null;
  }
  /* 材料の行：定尺（want 以上で一番短い物、無ければ一番長い物）で本数 → 梱に丸めて、定価×掛率 */
  /* CAD-1127（翔伍 12/15「回り縁も種類増やさないとね」）：回り縁をカタログの商品から選んだ時は、材料（定尺・定価×掛率）＋取付手間。選んでいない時は今まで通り「回り縁（材工）」 */
  function maw1127(Lm, why){ const c = S.zou936 && S.zou936.mawaribuchi, z = c && c.key && window.ZOU935 && ZOU935.byKey ? ZOU935.byKey("mawaribuchi", c.key) : null;
      if (z && z.fam && z.fam.length){ const L = Lm * 1.1; zouMat936(z, L * 1000, "回り縁（材料）", `${why} ${fmt(Lm, 1)}m ＋10%余裕 ＝ ${fmt(L, 1)}m`, 99999); work("mawariWork", "回り縁 取付手間", Lm, "m", `${fmt(Lm, 1)}m × ${fmt(workP("mawariWork").p)}円`); return; }
      work("mawari", "回り縁", Lm, "m", `${why} ${fmt(Lm, 1)}m × ${fmt(workP("mawari").p)}円`); }
  function zouMat936(z, totalMm, nm, why, want){
    const F = z.fam, o = F.find(x => x.L >= want) || F[F.length - 1], t = o.t, n = Math.max(1, Math.ceil(totalMm / o.L)), pk = t.pack || 1, packs = Math.ceil(n / pk), rate = tkRatePct379(t.maker, "造作材"), u = Math.round(t.packPrice * rate / 100);
    rows.push({name: `${nm} ${t.maker} ${z.label}`, spec: `${why} → ${t.hb} ${fmt(o.L)}×${n}本${pk > 1 ? `（${pk}本入り梱×${packs}${packs * pk - n > 0 ? `・ケースで買うので${packs * pk - n}本余る` : ""}）` : ""}・定価${fmt(t.packPrice)}円${pk > 1 ? "/梱" : "/本"}×掛率${fmt(rate, 1)}%${z.kari}`, qty: "", cost: u * packs, avg: false, fix: {kind: "teika379", maker: t.maker}, q: n});
    return n;
  }
  /* CAD-1151：2階の床の高さで吹き抜けを回る所には巾木を付けない（立体も付けない。胴見切り「あり」の時は胴見切りで納める）。その長さ（mm）。
     外周が同じ2階建（1つの計算）は1階の階段、階ごとの計算は2階の時に下の階の階段から。長さは立体で測った物（S.ksm1151.L）、無ければ階段の大きさから目安 */
  function ksmHoleMm1151(){
    const Q = window.__pure765, F = window.__fl1111, src = (Q && Q.a && Q.b) ? S : (F && F.i > 0 && F.below) ? F.below : null; if (!src) return 0;
    const st = (src.tenken || []).filter(q => q && q.k === "stair"); if (!st.length) return 0;
    const o = S.ksm1151; if (o && +o.L > 0) return +o.L;
    return st.reduce((a, q) => a + (+q.w || 910) + 2 * (+q.d || 2730), 0);
  }
  function habakiMikiri(perTotal, nFloors, o, nh1116){   /* CAD-1116：nh1116＝巾木を回さない畳の壁ぎわ（mm）。まわりから引く */
    if (!pm755){ pm755 = true; const ex = (S.tatami || []).filter(t => t && t.part && t.mk && t.mkLen > 0).reduce((a, t) => a + t.mkLen, 0); if (ex > 0){ const n = Math.max(1, Math.ceil(ex / 1800 * 1.1)); const zp936 = zouPick936("mikiri"); if (zp936){ zouMat936(zp936, n * 1800, "見切り材（材料・床の一部分のまわり）", `仕切りの無い所 ${fmt(ex / 1000, 1)}m ÷ 1.8m ＋10%余裕 ＝ ${n}本分`, 1800); work("mikiriWork", "見切り材 取付手間（床の一部分のまわり）", n, "本", `${n}本（1.8m換算） × ${fmt(workP("mikiriWork").p)}円`); } else { work("mikiri", "見切り材（材料・床の一部分のまわり）", n, "本", `仕切りの無い所 ${fmt(ex / 1000, 1)}m ÷ 1.8m ＋10%余裕 ＝ ${n}本 × ${fmt(workP("mikiri").p)}円`); work("mikiriWork", "見切り材 取付手間（床の一部分のまわり）", n, "本", `${n}本 × ${fmt(workP("mikiriWork").p)}円`); } } }
    const cut = o ? o.cut : S.sashes.filter(atFloor).reduce((a, s) => a + s.w * s.n, 0);
    const nh = nh1116 > 0 ? nh1116 : 0, nhT = nh > 0 ? ` − 畳寄せの所（巾木なし） ${fmt(nh / 1000, 1)}m` : "";
    /* CAD-1129／1130：部屋ごと・面ごとに決めた巾木は、家じゅうの巾木から外す。同じ商品は1つの行にまとめてから、ケース（梱）で買う本数にする（翔伍 12/15「巾木はケース買いしかできないから1本でもケース買いの値段に」） */
    let hr1128 = []; try { hr1128 = hbRooms1128(); } catch(e){ hr1128 = []; }
    let hf1130 = []; try { hf1130 = hbFaces1130(); } catch(e){ hf1130 = []; }
    hf1130.forEach(f => { const r = hr1128.find(q => q.k === f.fi + ":" + f.room); if (r) r.L = Math.max(0, r.L - f.L); });   /* 部屋ごとに決めた部屋の中の1面は、面の方で数える（2重にしない） */
    const all1130 = hr1128.map(r => Object.assign({}, r, {what: r.name || "部屋"})).concat(hf1130.map(f => Object.assign({}, f, {what: (f.name || "部屋") + "の1面"})));
    const rOff = all1130.reduce((a, r) => a + r.L, 0), rNo = all1130.filter(r => r.o.m === "none");
    const rOffT = rOff > 0 ? ` − 部屋・面ごとに決めた所 ${fmt(rOff / 1000, 1)}m` : "";
    let kh1151 = 0; if (!o){ try { kh1151 = ksmHoleMm1151(); } catch(e){ kh1151 = 0; } }
    const khT = kh1151 > 0 ? ` − 2階の吹き抜けのまわり（巾木なし） ${fmt(kh1151 / 1000, 1)}m` : "";
    const hl = Math.max(0, perTotal - cut - nh - rOff - kh1151) / 1000 * 1.15;
    if (rNo.length) rows.push({name: "幅木なしの所", spec: rNo.map(r => r.what).join("・") + "（巾木を回さない）", qty: "", cost: 0});
    const zh936 = zouPick936("habaki");   /* CAD-936：巾木もカタログの品番の定価×掛率（材料）＋取付手間 */
    const G1130 = {}, add1130 = (z, mm, why) => { if (!(mm > 0)) return; const k = z ? z.label : "_"; const g = G1130[k] = G1130[k] || {z, mm: 0, why: []}; g.mm += mm; g.why.push(why); };
    add1130(zh936, hl * 1000, `まわり${HB.__uchi958 ? "（内々）" : ""} ${fmt(perTotal / 1000, 1)}m − 出入口 ${fmt(cut / 1000, 1)}m${nhT}${rOffT}${khT} ＋15%余裕 ＝ ${fmt(hl, 1)}m`);
    all1130.forEach(r => { if (r.o.m !== "on") return; const z = r.o.z && r.o.z.key && window.ZOU935 && ZOU935.byKey ? ZOU935.byKey("habaki", r.o.z.key) : null, L = r.L / 1000 * 1.15; add1130(z || zh936, L * 1000, `${r.what} ${fmt(r.L / 1000, 1)}m ＋15% ＝ ${fmt(L, 1)}m`); });
    const nG1130 = Object.keys(G1130).length;
    Object.keys(G1130).forEach(k => { const g = G1130[k], L = g.mm / 1000, sub = nG1130 > 1 && g.z ? `（${String(g.z.label).split("（")[0]}）` : "";
      if (g.z){ zouMat936(g.z, g.mm, "幅木（材料）", g.why.join(" ＋ "), 99999); work("habakiWork", "幅木 取付手間" + sub, L, "m", `${fmt(L, 1)}m × ${fmt(workP("habakiWork").p)}円`); }
      else { work("habaki", "幅木（材料）", L, "m", `${g.why.join(" ＋ ")} × ${fmt(workP("habaki").p)}円`); work("habakiWork", "幅木 取付手間", L, "m", `${fmt(L, 1)}m × ${fmt(workP("habakiWork").p)}円`); } });
    const doors = o ? o.doors : S.sashes.filter(s => /室内ドア|クローゼット|玄関|勝手口/.test(s.cat)).reduce((a, s) => a + s.w * s.n, 0);
    /* CAD-1120：見切りはドアごとに決めた所（床が違う・板の向きが変わる）の幅で数える。前は建具の幅の合計＋階ごとに1.82m を ×1.5 した大まかな本数だった */
    let dmk = null; try { dmk = doorMikiriAll1120(o && o.bb); } catch(e){ dmk = null; }
    /* CAD-1125：ドアごとに商品を選んだ見切り・敷居は、商品ごとに別の行。選んでいない見切りは今まで通り家じゅうの見切りで数える */
    const zg1124 = {};   /* 敷居はドアのセットの値段に入っているので、ここでは数えない（翔伍 12/15「敷居だけ別にっていうのはできない」） */
    if (dmk && window.ZOU935) dmk.forEach(d => { if (d.need && d.z && d.z.key && ZOU935.byKey("mikiri", d.z.key)){ const g = zg1124[d.z.key] = zg1124[d.z.key] || {z: ZOU935.byKey("mikiri", d.z.key), w: 0, n: 0}; g.w += d.w; g.n++; d.done1124 = 1; } });
    Object.keys(zg1124).forEach(k => { const g = zg1124[k], n = Math.max(1, Math.ceil(g.w / 1800 * 1.1)); zouMat936(g.z, n * 1800, "見切り材（材料）", `ドアの下（ドアごとに選んだ見切り）${g.n}か所 ${fmt(g.w / 1000, 1)}m ${n}本分（1.8m換算・余裕込み）`, 1800); work("mikiriWork", "見切り材 取付手間（選んだ見切り）", n, "本", `${n}本（1.8m換算） × ${fmt(workP("mikiriWork").p)}円`); });
    const mkW = dmk ? dmk.filter(d => d.need && !d.done1124).reduce((a, d) => a + d.w, 0) : 0;
    const mk = dmk ? (mkW > 0 ? Math.max(1, Math.ceil(mkW / 1800 * 1.1)) : 0) : (o ? Math.max(1, Math.ceil((doors + 1820 * nFloors * 0.5) / 1800 * 1.5)) : Math.max(3, Math.ceil((doors + 1820 * nFloors) / 1800 * 1.5)));
    const mkT1120 = dmk ? `ドアの下（床が違う・板の向きが変わる所）${fmt(mkW / 1000, 1)}m` : "出入口・床の切り替え用";
    if (mk > 0)
    { const tkm388 = (typeof tkEntry388A === "function") ? tkEntry388A(S.tkMikiri388) : null;   /* CAD-388：見切り材の定価を選んでいる間は定価×掛率（行の数え方は従来どおり） */
      const zm936 = (S.zou936 && S.zou936.mikiri) || !tkm388 ? zouPick936("mikiri") : null;   /* CAD-936：選んだ見切り（無ければ床に合わせて自動） */
      if (zm936){ zouMat936(zm936, mk * 1800, "見切り材（材料）", `${mkT1120} ${mk}本分（1.8m換算・余裕込み）`, 1800); work("mikiriWork", "見切り材 取付手間", mk, "本", `${mk}本（1.8m換算） × ${fmt(workP("mikiriWork").p)}円`); }
      else if (tkm388){ const um388 = tkUnit379(tkm388); work("mikiriWork", "見切り材 取付手間", mk, "本", `${mk}本 × ${fmt(workP("mikiriWork").p)}円`); rows.push({name: `見切り材（材料：${tkm388.maker} ${tkm388.name}）`, spec: `${mkT1120} ${mk}本（余裕込み）× ${fmt(um388)}円（定価${fmt(tkm388.price)}円 × 掛率${fmt(tkRatePct379(tkm388.maker), 1)}%・${tkm388.maker}）`, qty: "", cost: um388 * mk, avg: false, fix: {kind: "teika379", maker: tkm388.maker}, q: mk}); }
      else { work("mikiri", "見切り材（材料）", mk, "本", `${mkT1120} ${mk}本（余裕込み）× ${fmt(workP("mikiri").p)}円`); work("mikiriWork", "見切り材 取付手間", mk, "本", `${mk}本 × ${fmt(workP("mikiriWork").p)}円`); } }
  }
  HB.__okA1124 = {lum, sheet, rows, work, workP, simplePrice, ap, fmt};   /* CAD-1124：置き床の組み方（src/ok1124.js）が見積の行を作る時の道具。座上げ（086）もこれを使う */
  function okiRows(a, perim, ok1124, dim1124, fk1130){
    if (ok1124 && window.OK1124){ OK1124.rows(ok1124, {a, per: perim, w: dim1124 ? dim1124[0] : 0, h: dim1124 ? dim1124[1] : 0, fh: +ok1124.h || 0, fk: fk1130 || S.flType || "floorFin"}, HB.__okA1124); return; }   /* CAD-1130：fh・fk＝床の高さと仕上げ（合う型の束） */   /* CAD-1124：組み方を決めた置き床。決めていない今までの記録は下の今までの計算 */
    const nA = Math.ceil(a * 7 * 1.1), nB = Math.ceil(a / 1.092 * 1.05);
    work("okiAshi", "置き床 支持脚", nA, "本", `${nA}本（1㎡7本＋10%） × ${fmt(workP("okiAshi").p)}円`);
    work("okiBan", "置き床 床板 PB20", nB, "枚", `${nB}枚（600×1820・5%増し） × ${fmt(workP("okiBan").p)}円`);
    lum("tenjo", "置き床 際根太", 36, 45, Array(Math.ceil(perim / 3900)).fill(4000), `36×45・壁ぎわ ${fmt(perim / 1000, 1)}m`, false);
    sheet("構造用合板", 12, "置き床 捨て貼り合板 12mm", 910, 1820, Math.ceil(a / 1.6562 * 1.05), `床 ${fmt(a, 1)}㎡`);
  }
  function dan(key, name, a){ if (S[key] && a > 0){ const pr266 = danPrice266(key); rows.push({name: danName266(key, name), spec: `${fmt(a, 1)}㎡ ＋5%＝${fmt(a * 1.05, 1)}㎡ × ${fmt(pr266.p)}円`, qty: "", cost: pr266.p * a * 1.05, avg: pr266.avg, miss: !pr266.p, fix: {kind: "work", key}, q: a * 1.05}); } }   /* CAD-266: 厚さ・材料で単価と行名が変わる */
  function crew(name, nin){ const np = workP("ninku"); rows.push({name, spec: `${fmt(nin.n, 1)}人工 × ${fmt(np.p)}円`, qty: "", cost: nin.n * np.p, avg: nin.avg || np.avg, fix: {kind: "work", key: nin.key}}); }
  function domaRows(L, W, dt, e, pre){
    const dc = domaCalc(L, W, dt, e);
    if (dc.sk) work("saiseki", `${pre}砕石 50mm`, dc.sk, "立米");
    if (dc.mN) work("mesh", `${pre}ワイヤーメッシュ`, dc.mN, "枚");
    if (dc.te){
      work("cement", `${pre}セメント 25kg`, dc.cB, "袋", `${dc.cB}袋（${fmt(dc.cKg)}kg） × ${fmt(workP("cement").p)}円`);
      work("sand", `${pre}砂`, dc.sM, "立米", `${fmt(dc.sM, 2)}立米（約${fmt(dc.sKg)}kg・20kg袋${dc.sB}袋） × ${fmt(workP("sand").p)}円`);
      work("jari", `${pre}砂利`, dc.gM, "立米", `${fmt(dc.gM, 2)}立米（約${fmt(dc.gKg)}kg・20kg袋${dc.gB}袋） × ${fmt(workP("jari").p)}円`);
    } else {
      const q = Math.max(dc.v, 0.5);
      work("namakon", `${pre}生コン`, q, "立米", `${fmt(dc.v, 2)}立米${dc.v < 0.5 ? "→最低0.5立米" : ""} × ${fmt(workP("namakon").p)}円`);
      if (dc.v < 1.2) work("kuuzumi", `${pre}生コン 空積加算（要確認）`, 1, "回");
    }
    work("domaUchi", `${pre}土間打ち手間`, dc.a, "㎡");
  }
  function gomiRows(){
    const t = GCAT.reduce((x, [k]) => x + gomi[k].m3, 0); if (t <= 0) return;
    grp("解体廃材の処分");
    GCAT.forEach(([k, nm, key]) => { const g = gomi[k]; if (g.m3 > 0) work(key, nm, g.m3, "立米", `約${fmt(g.m3, 2)}立米・約${fmt(Math.round(g.kg))}kg × ${fmt(workP(key).p)}円/立米`); });
  }
  function bisouRow(a){
    kcut781(); kdiag784(); kam900(); genHaba925(); bond924();
    if (S.bisou === false || !(a > 0)) return;
    const w = workP("bisou"), m = workP("bisouMin"), c = Math.max(w.p * a, m.p);
    rows.push({name: "完了清掃（美装）", spec: `${fmt(a, 1)}㎡ × ${fmt(w.p)}円${w.p * a < m.p ? `（最低${fmt(m.p)}円）` : ""}`, qty: "", cost: c, avg: w.avg, fix: {kind: "work", key: "bisou"}, q: 1});
  }
  /* CAD-784：外形に斜めの辺がある新築・増築は、直角でない角の数だけ納まりの手間（土台・桁・垂木の斜め加工と、外壁の角の役物） */
  function kdiag784(){ if (S.mode === "rf" || !S.edges) return; const E = S.edges, n = E.length; let k = 0; for (let i = 0; i < n; i++){ if (E[i].d === "A" || E[(i - 1 + n) % n].d === "A") k++; } if (k) work("diagCorner", "大工手間 斜めの角の納まり（土台・桁・外壁の斜め加工）", k, "か所", `直角でない角 ${k}か所 × ${fmt(workP("diagCorner").p)}円（土台・桁・垂木を角度に合わせて加工、外壁の角の役物）`); }
  /* CAD-900（翔伍 12/04「框も長さひろっているメーター数で見積もりして、カットすることも考えて最低限の本数。長さ組み合わせて」）
     上り框を土間のふちの長さで拾う。框が付くのは、土間のふちのうち、となりが土間でない家の中の床の所（壁ぎわ＝壁の面から150以内は付けない：立体 CAD-897 と同じ線）。
     材は定尺（今はノダ FA12R の 1,950・2,950。4m以内）から、切って組み合わせて本数が一番少なくなる取り方（大きい順に詰めて、最後に1本ずつ一番短い定尺に替える）。
     1か所が定尺より長い時は継ぐ（継ぎ目1か所150を見込む＝翔伍の決まり）。切り代は1本につき20。
     部品で［永大 リフォーム框］を手で数えている時は、二重にならないよう自動では入れない */
  /* CAD-926（翔伍 12/07「見積もりは大体フロアの色に合わせるので、選ばれたフロアメーカーに大体合わせます」）
     框・玄関巾木のメーカー＝玄関の床（土間の框の側にとなり合う床の範囲 r.tk388、無ければ全体の S.tk388）で選んだメーカー（翔伍 12/07「一番多いフロアじゃなくて、玄関に貼られたフロアに合わせて」）。
     そのメーカーの定価データ（TEIKA388A）がまだ無い時はノダで仮に出し、行に書く */
  function mk926(m){ m = String(m || "").toLowerCase(); return /大建|daiken/.test(m) ? "daiken" : /ノダ|noda/.test(m) ? "noda" : /朝日|asahi/.test(m) ? "asahi" : /panasonic|パナソニック/.test(m) ? "panasonic" : /永大|eidai/.test(m) ? "eidai" : /ウッドワン|woodone/.test(m) ? "woodone" : /lixil|リクシル/.test(m) ? "lixil" : /woodtec|ウッドテック/.test(m) ? "asahi" : m; }   /* 関数にして先に呼べるように */
  function flMaker926(){   /* 玄関の床（土間の框の側にとなり合う床）で選んだ定価のメーカー。無ければ全体の床（S.tk388） */
    const kind = r => r.fk || (String(r.st || "").indexOf("fl:") === 0 ? String(r.st).slice(3) : "tatami");
    const box = r => ({x0: Math.min(r.x0, r.x1), y0: Math.min(r.y0, r.y1), x1: Math.max(r.x0, r.x1), y1: Math.max(r.y0, r.y1), r});
    const T = (S.tatami || []).filter(r => r && [r.x0, r.y0, r.x1, r.y1].every(isFinite)), dm = T.filter(r => kind(r) === "flDoma").map(box);
    const fl = T.filter(r => kind(r) !== "flDoma" && r.tk388 && typeof tkEntry388 === "function" && tkEntry388(r.tk388)).map(box);
    const inB = (b, x, y) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1, a = {}, ids = {};   /* CAD-935：ids＝玄関の床の商品ごとの数（框・玄関巾木の色合わせ） */
    dm.forEach(d => [[d.x0, d.y0, d.x1, d.y0, 0, -1], [d.x0, d.y1, d.x1, d.y1, 0, 1], [d.x0, d.y0, d.x0, d.y1, -1, 0], [d.x1, d.y0, d.x1, d.y1, 1, 0]].forEach(([ax, ay, bx, by, nx, ny]) => {
      const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / 100));
      for (let i = 0; i < n; i++){ const f = (i + .5) / n, x = ax + (bx - ax) * f + nx * 300, y = ay + (by - ay) * f + ny * 300;
        if (dm.some(o => inB(o, x, y))) continue; const h = fl.filter(o => inB(o, x, y)).pop(); if (!h) continue; const m = tkEntry388(h.r.tk388).maker; a[m] = (a[m] || 0) + 1; ids[h.r.tk388] = (ids[h.r.tk388] || 0) + 1; }
    }));
    let best = null; Object.keys(a).forEach(k => { if (!best || a[k] > a[best]) best = k; });
    if (!best && S.tk388 && typeof tkEntry388 === "function"){ const e = tkEntry388(S.tk388); if (e && e.maker) best = e.maker; }
    flEnt926 = null; let bi = null; Object.keys(ids).forEach(k => { const e = tkEntry388(k); if (e && e.maker === best && (!bi || ids[k] > ids[bi])) bi = k; });
    flEnt926 = bi ? tkEntry388(bi) : (S.tk388 && typeof tkEntry388 === "function" ? tkEntry388(S.tk388) : null);
    return best;
  }
  var flEnt926 = null;   /* CAD-935：var＝呼ばれる行（kam900）より後ろに書いてあっても使えるように。玄関の床で一番多い商品（色の名前を框・玄関巾木の色合わせに使う） */
  function famPick926(test, zk){   /* test(t)＝その種類か。zk＝造作材の種類（kamachi／genkanHaba）。床のメーカーの物が無ければノダ */
    const fm = flMaker926(), want = fm ? mk926(fm) : "noda";
    if (zk === "genkanHaba" && window.ZOU935 && S.zou936 && S.zou936.kamachi && S.zou936.kamachi.key && !S.zou936.genkanHaba){ const z = ZOU935.pick(zk, S.zou936.kamachi.key.split("|")[0], null); if (z && z.fam.length) return z; }   /* CAD-936：框を選んだ時は、玄関巾木も框のメーカー・色にそろえる */
    if (zk && window.ZOU935){   /* CAD-935：じゅうちゃんの造作材データ（メーカーの品番の定価）。CAD-939：ノダもデータから・データの無いメーカーはノダのデータ */
      let z = ZOU935.pick(zk, want, fm ? flEnt926 : null);
      if (!(z && z.fam.length) && want !== "noda"){ z = ZOU935.pick(zk, "noda", flEnt926); if (z && z.fam.length) z.kari = `・玄関の床（${fm}）の${zk === "kamachi" ? "上り框" : "玄関巾木"}のデータがまだ無いのでノダ` + z.kari; }
      if (z && z.fam.length) return z; }
    let L = TEIKA388A.filter(t => test(t) && mk926(t.maker) === want), kari = "";
    if (!L.length){ L = TEIKA388A.filter(t => test(t) && mk926(t.maker) === "noda"); if (fm && want !== "noda") kari = window.ZOU935 && !ZOU935.ready ? `（玄関の床は${fm}。造作材のカタログを読み込み中なのでノダで仮）` : `（玄関の床は${fm}。${fm}の定価データがまだ無いのでノダで仮）`; }
    return {fam: L.map(t => ({t, L: +((t.name.match(/（([\d,]+)×/) || [])[1] || "0").replace(/,/g, "")})).filter(o => o.L > 0 && o.L <= 4000).sort((x, y) => x.L - y.L), kari};
  }
  /* CAD-925（翔伍 12/07）：玄関巾木を土間の壁ぎわの長さで拾う。框（kam900）が付かない側＝壁の面から150以内のふち。
     玄関ドアなど床まである開口（窓台150以下）の所は抜く。材はノダ 付け框 FHS（150×30。框と同じノダ）の定尺から、框と同じく切って組み合わせて一番少ない本数 */
  function genHaba925(){
    if (!window.MADO) return; let R; try { R = MADO.read(); } catch(e){ return; } if (!R || !R.ok) return;
    const dm = (R.things || []).filter(t => t && t.list === "tatami" && t.kind === "flDoma" && t.state !== "remove" && [t.x0, t.y0, t.x1, t.y1].every(isFinite)).map(t => ({x0: Math.min(t.x0, t.x1), y0: Math.min(t.y0, t.y1), x1: Math.max(t.x0, t.x1), y1: Math.max(t.y0, t.y1)}));
    if (!dm.length) return;
    const W = (R.walls || []).filter(w => w && w.state !== "remove" && w.form !== "open" && w.form !== "tare" && Array.isArray(w.a) && Array.isArray(w.b));
    const op = {}; (R.things || []).forEach(t => { if (t && t.list === "sashes" && t.wall && t.state !== "remove" && isFinite(t.u) && t.w > 0 && !((+t.sill || 0) > 150)) (op[t.wall] = op[t.wall] || []).push([t.u, t.u + t.w]); });
    const near = (x, y, ex, ey) => { let best = null; W.forEach(w => { const vx = w.b[0] - w.a[0], vy = w.b[1] - w.a[1], L = Math.hypot(vx, vy) || 1; if (Math.abs(vx * ex + vy * ey) / (L * (Math.hypot(ex, ey) || 1)) < .9) return; const u = ((x - w.a[0]) * vx + (y - w.a[1]) * vy) / L, uc = Math.max(0, Math.min(L, u)), d = Math.hypot(x - w.a[0] - vx * uc / L, y - w.a[1] - vy * uc / L); if (d <= (w.th || 120) / 2 + 150 && (!best || d < best.d)) best = {w, u, d}; }); return best; };
    const inDoma = (x, y) => dm.some(d => x > d.x0 + 1 && x < d.x1 - 1 && y > d.y0 + 1 && y < d.y1 - 1);
    const STEP = 20, runs = [];
    dm.forEach(d => {
      [[d.x0, d.y0, d.x1, d.y0, 0, -1], [d.x0, d.y1, d.x1, d.y1, 0, 1], [d.x0, d.y0, d.x0, d.y1, -1, 0], [d.x1, d.y0, d.x1, d.y1, 1, 0]].forEach(([ax, ay, bx, by, nx, ny]) => {
        const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / STEP)); let on = 0;
        const flush = () => { if (on * (L / n) >= 100) runs.push(Math.round(on * (L / n))); on = 0; };
        for (let i = 0; i < n; i++){ const f = (i + .5) / n, x = ax + (bx - ax) * f, y = ay + (by - ay) * f, h = near(x, y, bx - ax, by - ay);   /* ふちと平行な壁だけ（框の端が壁に近い所を玄関巾木と数えない） */
          if (h && !inDoma(x + nx * 40, y + ny * 40) && !(op[h.w.id] || []).some(([a, b]) => h.u > a && h.u < b)) on++; else flush(); }
        flush();
      });
    });
    if (!runs.length) return;
    const pk = famPick926(t => /玄関巾木/.test(t.name) || (/付け框/.test(t.name) && /×150×30/.test(t.name)), "genkanHaba"), fam = pk.fam;
    if (!fam.length) return;
    const MAX = fam[fam.length - 1].L, CUT = 20, JOINT = 150, pieces = [];
    runs.forEach(L => { if (L + CUT <= MAX){ pieces.push(L + CUT); return; } let k = 2; while ((L + JOINT * (k - 1)) / k + CUT > MAX) k++; for (let i = 0; i < k; i++) pieces.push(Math.ceil((L + JOINT * (k - 1)) / k) + CUT); });
    pieces.sort((a, b) => b - a);
    const bins = [];
    pieces.forEach(p => { let best = null; bins.forEach(b => { const r = MAX - b.used - p; if (r >= 0 && (!best || r < MAX - best.used - p)) best = b; }); if (!best){ best = {used: 0, cut: []}; bins.push(best); } best.used += p; best.cut.push(p); });
    bins.forEach(b => { b.st = fam.find(o => o.L >= b.used) || fam[fam.length - 1]; });
    const cnt = {}; bins.forEach(b => { cnt[b.st.L] = (cnt[b.st.L] || 0) + 1; });
    const m = runs.reduce((a, b) => a + b, 0) / 1000;
    let cost = 0; const parts = Object.keys(cnt).sort((a, b) => b - a).map(L => { const o = fam.find(x => x.L === +L), u = tkUnit379(o.t); cost += u * cnt[L]; return `${o.t.hb ? o.t.hb + " " : ""}${fmt(+L)}×${cnt[L]}本`; });
    const t0 = fam[0].t;
    try { window.__gh925 = {runs: runs.slice(), bins: bins.map(b => ({st: b.st.L, cut: b.cut.slice()}))}; } catch(e){}
    rows.push({name: `玄関巾木 ${t0.maker} ${pk.label || t0.name.replace(/-\d+（/, "（").replace(/（[\d,]+×/, "（")}`, spec: `土間の壁ぎわ ${fmt(m, 2)}m（${runs.length}か所・玄関ドアの所は抜く）→ ${parts.join("・")}（切って組み合わせて一番少ない本数・継ぎ目150・切り代20）・定価×掛率${fmt(tkRatePct379(t0.maker), 1)}%${pk.kari}`, qty: "", cost: cost, avg: false, fix: {kind: "teika379", maker: t0.maker}, q: bins.length});
    work("genHabaWork", "玄関巾木 取付手間", Math.round(m * 100) / 100, "m", `${fmt(m, 2)}m × ${fmt(workP("genHabaWork").p)}円`);
  }
  /* CAD-924（翔伍 12/07）：土間（框・玄関巾木）がある時は、接着用のウレタンボンドを1本入れる */
  function bond924(){
    let has = (S.extras || []).some(e => e && e.k === "parts" && e.key === "pKamachi" && e.q > 0);
    if (!has && window.MADO){ try { const R = MADO.read(); has = !!(R && R.ok && (R.things || []).some(t => t && t.list === "tatami" && t.kind === "flDoma" && t.state !== "remove")); } catch(e){} }
    if (has) work("urethaneBond", "ウレタンボンド（框・玄関巾木の接着）", 1, "本", `1本 × ${fmt(workP("urethaneBond").p)}円（コニシ KU928C-X 760ml など）`);
  }
  function kam900(){
    if (!window.MADO) return; let R; try { R = MADO.read(); } catch(e){ return; } if (!R || !R.ok) return;
    if ((S.extras || []).some(e => e && e.k === "parts" && e.key === "pKamachi" && e.q > 0)) return;
    const dm = (R.things || []).filter(t => t && t.list === "tatami" && t.kind === "flDoma" && t.state !== "remove" && [t.x0, t.y0, t.x1, t.y1].every(isFinite)).map(t => ({x0: Math.min(t.x0, t.x1), y0: Math.min(t.y0, t.y1), x1: Math.max(t.x0, t.x1), y1: Math.max(t.y0, t.y1)})).filter(d => d.x1 - d.x0 > 50 && d.y1 - d.y0 > 50);
    if (!dm.length) return;
    const W = (R.walls || []).filter(w => w && w.state !== "remove" && w.form !== "open" && w.form !== "tare" && Array.isArray(w.a) && Array.isArray(w.b));
    const sd = (x, y, w) => { const vx = w.b[0] - w.a[0], vy = w.b[1] - w.a[1], L2 = vx * vx + vy * vy || 1; let t = ((x - w.a[0]) * vx + (y - w.a[1]) * vy) / L2; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - w.a[0] - t * vx, y - w.a[1] - t * vy); };
    const byWall = (x, y, ex, ey) => W.some(w => { const vx = w.b[0] - w.a[0], vy = w.b[1] - w.a[1]; if (Math.abs(vx * ex + vy * ey) / ((Math.hypot(vx, vy) || 1) * (Math.hypot(ex, ey) || 1)) < .9) return false; return sd(x, y, w) <= (w.th || 120) / 2 + 150; });   /* CAD-925：ふちと平行な壁だけ（前は框の端が壁から210以内の所も「壁ぎわ」として框を数えていなかった） */
    const OL = Array.isArray(R.outline) && R.outline.length > 2 ? R.outline : null;
    const inHouse = (x, y) => { if (!OL) return true; let c = false; for (let i = 0, j = OL.length - 1; i < OL.length; j = i++){ const a = OL[i], d = OL[j]; if (((a[1] > y) !== (d[1] > y)) && (x < (d[0] - a[0]) * (y - a[1]) / ((d[1] - a[1]) || 1e-9) + a[0])) c = !c; } return c; };
    const inDoma = (x, y) => dm.some(d => x > d.x0 + 1 && x < d.x1 - 1 && y > d.y0 + 1 && y < d.y1 - 1);
    const STEP = 20, runs = [];
    dm.forEach(d => {
      [[d.x0, d.y0, d.x1, d.y0, 0, -1], [d.x0, d.y1, d.x1, d.y1, 0, 1], [d.x0, d.y0, d.x0, d.y1, -1, 0], [d.x1, d.y0, d.x1, d.y1, 1, 0]].forEach(([ax, ay, bx, by, nx, ny]) => {
        const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / STEP)); let on = 0;
        const flush = () => { if (on * (L / n) >= 100) runs.push(Math.round(on * (L / n))); on = 0; };
        for (let i = 0; i < n; i++){ const f = (i + .5) / n, x = ax + (bx - ax) * f, y = ay + (by - ay) * f, ox = x + nx * 40, oy = y + ny * 40;
          if (inHouse(ox, oy) && !inDoma(ox, oy) && !byWall(x, y, bx - ax, by - ay)) on++; else flush(); }
        flush();
      });
    });
    if (!runs.length) return;
    const pk = famPick926(t => t.kind === "kamachi" && /上り框/.test(t.name) && (mk926(t.maker) !== "noda" || (/FA12R/.test(t.name) && /138×80/.test(t.name))), "kamachi"), fam = pk.fam;   /* CAD-926：床のメーカーに合わせる（ノダは今まで通り FA12R 138×80） */
    if (!fam.length) return;
    const MAX = fam[fam.length - 1].L, CUT = 20, JOINT = 150, pieces = [];
    runs.forEach(L => { if (L + CUT <= MAX){ pieces.push(L + CUT); return; } let k = 2; while ((L + JOINT * (k - 1)) / k + CUT > MAX) k++; for (let i = 0; i < k; i++) pieces.push(Math.ceil((L + JOINT * (k - 1)) / k) + CUT); });
    pieces.sort((a, b) => b - a);
    const bins = [];   /* 大きい順に、残りが一番少なくなる材へ詰める。入らなければ一番長い定尺を1本足す */
    pieces.forEach(p => { let best = null; bins.forEach(b => { const r = MAX - b.used - p; if (r >= 0 && (!best || r < MAX - best.used - p)) best = b; }); if (!best){ best = {used: 0, cut: []}; bins.push(best); } best.used += p; best.cut.push(p); });
    bins.forEach(b => { b.st = fam.find(o => o.L >= b.used) || fam[fam.length - 1]; });
    const cnt = {}; bins.forEach(b => { cnt[b.st.L] = (cnt[b.st.L] || 0) + 1; });
    const total = runs.reduce((a, b) => a + b, 0), m = total / 1000;
    let cost = 0; const parts = Object.keys(cnt).sort((a, b) => b - a).map(L => { const o = fam.find(x => x.L === +L), u = tkUnit379(o.t); cost += u * cnt[L]; return `${o.t.hb ? o.t.hb + " " : ""}${fmt(+L)}×${cnt[L]}本`; });
    const t0 = fam[0].t, nb = bins.length;
    try { window.__kam900 = {runs: runs.slice(), bins: bins.map(b => ({st: b.st.L, cut: b.cut.slice()}))}; } catch(e){}
    rows.push({name: `上り框 ${t0.maker} ${pk.label || t0.name.replace(/^上り框\s*/, "").replace(/-\d+（/, "（").replace(/（[\d,]+×/, "（")}`, spec: `土間のふち ${fmt(m, 2)}m（${runs.length}か所）→ ${parts.join("・")}（切って組み合わせて一番少ない本数・継ぎ目150・切り代20）・定価×掛率${fmt(tkRatePct379(t0.maker), 1)}%${pk.kari}`, qty: "", cost: cost, avg: false, fix: {kind: "teika379", maker: t0.maker}, q: nb});
    work("kamachiWork", "上り框 取付手間", Math.round(m * 100) / 100, "m", `${fmt(m, 2)}m × ${fmt(workP("kamachiWork").p)}円`);
  }
  /* CAD-781：土間の角を斜め（隅切り）にした数＝上り框の斜め加工の数 */
  function kcut781(){   /* CAD-782：土間＝上り框、ほかの床の一部分＝見切り。角ごとに 斜め／R */
    const cv = x => (window.KCUT781 ? KCUT781.cv(x) : (+x > 0 ? {t: "c", v: +x} : null)), n = {kc: 0, kr: 0, mc: 0, mr: 0};
    (S.tatami || []).forEach(o => { if (!o || !o.cut781 || typeof o.cut781 !== "object") return; const dm = o.fk === "flDoma"; Object.keys(o.cut781).forEach(k => { const c = cv(o.cut781[k]); if (!c) return; n[(dm ? "k" : "m") + (c.t === "r" ? "r" : "c")]++; }); });
    const R = [["kc", "kamachiCut", "上り框 斜め加工手間（土間の角を隅切り）", "框を斜めに留めて納める加工"], ["kr", "kamachiR", "上り框 R加工手間（土間の角をR）", "現場加工（既製品なし）"], ["mc", "mikiriCut", "見切り 斜め加工手間（床の一部分の角）", "見切りを斜めに留める"], ["mr", "mikiriR", "見切り R加工手間（床の一部分の角）", "見切りをRに曲げる・R見切り"]];
    R.forEach(([q, key, nm, why]) => { if (n[q]) work(key, nm, n[q], "か所", `${n[q]}か所 × ${fmt(workP(key).p)}円（${why}）`); });
  }
  function partInfo(ch){
    const P2 = S.parts2D || []; let len = 0, newLen = 0;
    let remLen = 0;
    let hA = 0, nA = 0;
    let lenEff = 0, newLenEff = 0, lenFloor = 0;   /* CAD-292: 形に合わせた実効長さ（高さ割合）と、床に届く形の長さ（幅木・見切り用） */
    let fA = 0, nfA = 0, lenFuka = 0; const fukaLens = [];   /* CAD-385: 壁をふかす（片面分）の面積・長さと、下地の間柱の長さ（455間隔・天井高+100） */
    P2.forEach(q => { const L = Math.hypot(q.x2 - q.x1, q.y2 - q.y1), st = pState(q), hq = partHq292(q, ch), f292 = ch > 0 ? hq / ch : 0, fm292 = partForm292(q); if (st === "remove"){ remLen += L; return; } len += L; hA += L * hq; lenEff += L * f292; if (fm292 !== "tare" && fm292 !== "open") lenFloor += L; if (fm292 === "fuka"){ fA += L * hq; lenFuka += L; if (st === "new") nfA += L * hq; const nn = Math.floor(L / 455) + 1; for (let k = 0; k < nn; k++) fukaLens.push(ch + 100); } if (st === "new"){ newLen += L; nA += L * hq; newLenEff += L * f292; } });
    const opP = S.sashes.filter(sa => sa.host && sa.host.t === "p").reduce((a, sa) => a + opW308(sa) * sa.h * (sa.n || 1), 0) / 1e6;   /* CAD-308：片引き（戸袋あり）は開口の半分だけ引く */
    const isFk385 = sa => { if (!sa.host || sa.host.t !== "p") return false; const q = P2[sa.host.i]; return !!q && partForm292(q) === "fuka" && pState(q) !== "remove"; };   /* CAD-385: ふかし面の開口は片面分だけ引く */
    const opFuka = S.sashes.filter(sa => isFk385(sa)).reduce((a, sa) => a + opW308(sa) * sa.h * (sa.n || 1), 0) / 1e6;
    const opFukaN = S.sashes.filter(sa => isFk385(sa) && pState(P2[sa.host.i]) === "new").reduce((a, sa) => a + opW308(sa) * sa.h * (sa.n || 1), 0) / 1e6;
    /* CAD-592：階段が間仕切りをまたぐ時、重なった長さ×壁の高さを開口（建具）と同じ物差しで壁面積から引く（二重取り防止）。
       長さ系（下地・手間）は開口でも引かない現行の物差しに合わせ、面積だけを引く */
    const stR585 = (S.tenken || []).filter(o => o && o.k === "stair" && o.x != null).map(o => { const e = tkExt(o); return {x0: o.x - e[0], x1: o.x + e[0], y0: o.y - e[1], y1: o.y + e[1]}; });
    let stOp585 = 0, stOpFuka585 = 0;
    if (stR585.length) P2.forEach(q => { if (pState(q) === "remove") return; const hq = partHq292(q, ch); let ov = 0;
      stR585.forEach(r => { if (Math.abs(q.x1 - q.x2) < 1){ const c = q.x1; if (c > r.x0 && c < r.x1) ov += Math.max(0, Math.min(Math.max(q.y1, q.y2), r.y1) - Math.max(Math.min(q.y1, q.y2), r.y0)); }
        else if (Math.abs(q.y1 - q.y2) < 1){ const c2 = q.y1; if (c2 > r.y0 && c2 < r.y1) ov += Math.max(0, Math.min(Math.max(q.x1, q.x2), r.x1) - Math.max(Math.min(q.x1, q.x2), r.x0)); } });
      if (ov > 0){ stOp585 += ov * hq; if (partForm292(q) === "fuka") stOpFuka585 += ov * hq; } });
    const fukaArea = Math.max(0, fA / 1e6 - opFuka - stOpFuka585 / 1e6), fukaNewArea = Math.max(0, nfA / 1e6 - opFukaN);
    return {len, newLen, remLen, lenEff, newLenEff, lenFloor, lenFuka, fukaLens, fukaArea, stOp: stOp585 / 1e6, area: Math.max(0, hA / 1e6 * 2 - opP * 2 - stOp585 / 1e6 * 2) + fukaArea, newArea: nA / 1e6 * 2 + fukaNewArea};
  }
  function partNewRows(ch){
    const pi = partInfo(ch);
    if (pi.remLen > 0){
      const Lm = pi.remLen / 1000, a2 = Lm * ch / 1000 * 2;
      work("partTear", "間仕切り撤去", Lm, "m", `${fmt(Lm, 2)}m × ${fmt(workP("partTear").p)}円`);
      work("partPatch", "撤去跡の床・天井・壁の補修", Lm, "m", `${fmt(Lm, 2)}m × ${fmt(workP("partPatch").p)}円`);
      addS("wall", a2); addG("wood", Lm * 0.05, Lm * 8);
      const bq = (S.parts2D || []).filter(beamOn);
      if (bq.length){ let tot = 0;
        bq.forEach(q => { const L = beamLen(q), W = beamW(q), H = beamH(q); tot += L; lum("hari", `梁補強 梁${q.beam == null ? "（要確認）" : ""}`, W, H, [L], `${W}×${H}・長さ ${fmt(L)}（壁 ${fmt(beamWall(q))} 撤去・次の柱まで）`, false); });
        work("hariHokyo", "梁補強 取付手間", tot / 1000, "m", `${bq.length}か所 ${fmt(tot / 1000, 2)}m × ${fmt(workP("hariHokyo").p)}円`);
        work("kariuke", "仮受け（ジャッキ・束）", bq.length, "か所"); }
    }
    if (!(pi.newLen > 0) && !(pi.lenFuka > 0)) return;   /* CAD-385: ふかしだけの時も下地を拾う */
    const L = pi.newLen;
    /* CAD-1231：2階建ての新築（2階を1階にまとめて数えている間＝__pure765）は、間仕切りの柱・間柱を、階ごとに数えて足す。
       前は「まとめた図」（1階の間仕切りの上に、2階の間仕切りをドアなしで重ねた図）で数えていた＝1階と2階で同じ場所の柱・間柱は1本になる・2階のドアの所にも柱と間柱が立つ、で本数が合わなかった
       （確認の家：柱 33本→39本・間柱 42本→48本。広間のある2階建て：柱 7本→10本・間柱 13本→22本。少ない方へ外れていた）。壁の長さ（pi.newLen）は前から2階分が入っている */
    { const F6 = (() => { const F1 = framePos(); if (!window.__pure765) return F1;
        try { const A = withFloor416(1, framePos), B = withFloor416(2, framePos); if (!A || !B || !isFinite(A.partPostN) || !isFinite(B.partPostN)) return F1;
          const sum = k => (+A[k] || 0) + (+B[k] || 0), cat = k => (A[k] || []).concat(B[k] || []);
          return {partPostN: sum("partPostN"), partThick: sum("partThick"), partThin: sum("partThin"), jambN: sum("jambN"), partPostLens: cat("partPostLens"), partThickLens: cat("partThickLens"), partThinLens: cat("partThinLens")}; } catch(e){ return F1; } })(),
        nP = F6.partPostN, nTh = F6.partThick, nTn = F6.partThin, nAll = nTh + nTn; const [ta, tb] = mabaSecP(), [na, nb] = mabaThinP();
      const lens292 = (arr, n) => (arr && arr.length === n) ? arr : Array(n).fill(ch + 100);   /* CAD-292: 柱・間柱の長さは形（壁のある高さ）に合わせる */
      if (nP > 0) lum("hashira", "新設間仕切り 柱", 105, 105, lens292(F6.partPostLens, nP), `105角・壁の端と交点・壁 ${fmt(L / 1000, 2)}m`, false);
      if (S.mabaKata === "mix" && nTn > 0 && nTh > 0){ lum("mabashira", "新設間仕切り 間柱", ta, tb, lens292(F6.partThickLens, nTh), `${ta}×${tb}・910の位置（継目）${F6.jambN ? "と開口の両脇" : ""}・壁 ${fmt(L / 1000, 2)}m`, false); lum("mabashira", "新設間仕切り 間柱", na, nb, lens292(F6.partThinLens, nTn), `${na}×${nb}・455の位置・壁 ${fmt(L / 1000, 2)}m`, false); }
      else if (nAll > 0) lum("mabashira", "新設間仕切り 間柱", ta, tb, lens292((F6.partThickLens || []).concat(F6.partThinLens || []), nAll), `${ta}×${tb}・455間隔・壁 ${fmt(L / 1000, 2)}m`, false); }
    if (pi.fukaLens && pi.fukaLens.length){ const [fa385, fb385] = mabaSecP(); lum("mabashira", "ふかし壁 間柱", fa385, fb385, pi.fukaLens, `${fa385}×${fb385}・455間隔・片面の下地・壁 ${fmt(pi.lenFuka / 1000, 2)}m`, false); lum("suji", "ふかし壁 上下枠", 45, 105, Array(Math.ceil(pi.lenFuka * 2 / 3900)).fill(4000), "45×105", false); }   /* CAD-385: ふかしの下地は間仕切りと同じ物差し */
    lum("suji", "新設間仕切り 上下枠", 45, 105, Array(Math.ceil(pi.newLenEff * 2 / 3900)).fill(4000), "45×105", false);   /* CAD-292: 上下枠は高さ割合 */
    const w = workP("ninku"), nin = Math.ceil((pi.newLenEff + (pi.lenFuka || 0)) / 1000 * 0.4 * 2) / 2;   /* CAD-385: ふかしの下地の手間も同じ物差し（1mあたり0.4人工）に含める */   /* CAD-292: 大工手間も高さ割合 */
    if (nin > 0 && S.mode !== "zo") rows.push({name:   /* CAD-391：新築・増築の間仕切り・ふかし壁の手間は「大工手間（基本）」に含める（材料の行は従来どおり）。RF は従来どおり */ pi.newLen > 0 ? "大工手間（新設間仕切り）" : "大工手間（ふかし壁）", spec: `${fmt(nin, 1)}人工 × ${fmt(w.p)}円（1mあたり0.4人工で計算）`, qty: "", cost: nin * w.p, avg: true, fix: {kind: "work", key: "ninku"}});   /* CAD-248：新築は坪あたりの大工の人工に間仕切りを含むので出さない（二重計算の解消。増築・リフォームは従来どおり） */
  }
  function exRows(){
    S.extras.forEach(normEx);
    if (S.extras.length) grp("追加の工事");
    // CAD-224: 洗濯機パンは図面側（tenkenRows）と二重にならないよう、この exRows で1行に寄せる。数量は図面の数と仕様の数の多い方（仕様側の効く分＝多い方−図面分）
    const panPlan = (S.tenken || []).filter(o => o.k === "senpan" && !(o.cat705 && +o.cat705.teika > 0)).length;   /* CAD-1147：商品を選んだパンは別の行 */
    const panSpec = S.extras.reduce((a, e) => a + (e && e.k === "setsubi" ? (+e.sentaku || 0) : 0), 0);
    let panDone = false;
    const tear = (key, name, a, kind) => { work(key, name, a, "㎡"); addS(kind || "gaiheki", a); };
    const ashL = [];
    const ash = e => { if (e.ashiba) ashL.push({n: EXT[e.k].n.replace(/（.*）/, ""), a: ashibaOf(e), h: +(e.H || e.h || e.th || 3)}); };
    S.extras.forEach(e => {
      if (e.k === "gaiheki" || e.k === "tosou"){
        const a = Math.max(0, e.w * e.h - (e.minus || 0));
        if (e.k === "gaiheki"){
          if (e.kaitai) tear("kaitaiG", "外壁 撤去", a, "gaiheki");
          if (e.sheet) sheetDob1191(a, "透湿防水シート・胴縁");   /* CAD-1191 */
          if (e.mizu) work("mizukiri", "外壁 水切り", e.w, "m", `張り替える面の下端 ${fmt(e.w, 1)}m × ${fmt(workP("mizukiri").p)}円`);
          if (e.type === "siding"){ work("siding", "外壁 サイディング", a, "㎡"); work("yakumono", "外壁 コーナー役物", a, "㎡"); work("caulk", "外壁 コーキング（目地）", a, "㎡"); }
          else if (e.type === "yakisugi"){ work("yakisugi", "外壁 焼杉", a, "㎡"); work("yakumono", "外壁 役物", a, "㎡"); }
          else work("nuri", "外壁 塗り壁", a, "㎡");
          if (e.minus > 0){ const cm = Math.sqrt(e.minus) * 4 * 1.1; work("caulkM", "窓まわり コーキング", cm, "m", `引いた窓まわり ${fmt(cm, 1)}m（目安） × ${fmt(workP("caulkM").p)}円`); }
        } else {
          const rt975 = !!(window.RW974 && RW974.tosoOn());   /* CAD-975：屋根の画面で塗装を選んでいる時は、屋根の分はそちらで数える（二重にしない） */
          if (e.senjo) work("senjo", "高圧洗浄", e.w * e.h + (rt975 ? 0 : (e.yA || 0)), "㎡");
          if (e.yojo) work("tYojo", "塗装 養生・消耗品", 1, "式");
          if (a > 0 || !(e.nA > 0 || e.fM > 0 || e.yA > 0)) work("tosou", "外壁 塗装", a, "㎡");   /* CAD-1091：破風だけ・軒天だけの塗装の時は、0㎡の行を出さない */
          if (e.nA > 0) work("tNoki", "塗装 軒天", e.nA, "㎡");
          if (e.fM > 0) work("tFutai", "塗装 破風・鼻隠し・雨樋", e.fM, "m");
          if (e.yA > 0 && !rt975) work("tYane", "塗装 屋根", e.yA, "㎡");
        }
        ash(e);
      } else if (e.k === "yane" && e.r973){   /* CAD-974：屋根の画面の［② 工事の選び方］で決めた工事（計算は RW974.plan の1か所） */
        if (window.RW974 && RW974.rows(e, {work, sheet, lum, rows, addG})) ash(e);
      } else if (e.k === "yane"){
        if (e.kaitai) tear("kaitaiR", "屋根 撤去", e.a, "roof");
        if (e.noji) sheet("構造用合板", 12, "野地合板 12mm（増し張り）", 910, 1820, Math.ceil(e.a / 1.6562 * 1.05), `屋根 ${fmt(e.a, 1)}㎡`);
        work("roofFin", "屋根", e.a, "㎡");
        if (e.yaku){ const m = 4 * Math.sqrt(e.a); work("roofYaku", "屋根 役物（棟・ケラバ・水切り）", m, "m", `まわり ${fmt(m, 1)}m（目安） × ${fmt(workP("roofYaku").p)}円`); }
        ash(e);
      } else if (e.k === "nokiten"){
        const a = e.len * e.d;
        if (e.kaitai) tear("kaitaiG", "軒天 撤去", a, "nokiten");
        work("nokiten", "軒天", a, "㎡", `${fmt(e.len, 1)}m × ${fmt(e.d, 2)}m ＝ ${fmt(a, 1)}㎡ × ${fmt(workP("nokiten").p)}円`);
        ash(e);
      } else if (e.k === "toi"){
        if (e.kaitai){ const m = e.len + e.tn * e.th; work("toiKaitai", "雨樋 撤去", m, "m"); addG("pla", m * 0.01, m * 1); }
        work("toi", "雨樋 軒樋", e.len, "m"); if (e.tn > 0) work("tatedoi", "雨樋 竪樋", e.tn * e.th, "m", `${e.tn}本 × ${fmt(e.th, 1)}m × ${fmt(workP("tatedoi").p)}円`);
        ash(e);
      } else if (e.k === "dodai"){
        const L = e.len;
        lum("dodai", "差し替え 土台", 105, 105, Array(Math.ceil((L * 1000 + 300) / 3900)).fill(4000), `105角・${fmt(L, 2)}m＋継手`, false);
        work("boufu", "防腐・防蟻処理", L, "m");
        work("kariuke", "仮受け（ジャッキ・束）", Math.ceil(L / 1.82), "か所");
        if (e.method === "anchor"){ const n2 = Math.ceil(L / 0.91) + 1; work("anchor", "緊結 ケミカルアンカー", n2, "本", `${n2}本（910間隔） × ${fmt(workP("anchor").p)}円`); }
        else work("mashiuchi", "緊結 基礎増し打ち", L, "m");
        if (e.fukkyu) work("fukkyu", "周辺の床・壁 解体復旧", Math.ceil(L / 1.82), "か所");
        const w = workP("dodaiNk"); crew("大工手間（土台差し替え）", {n: Math.ceil(L * w.p * 2) / 2, avg: w.avg, key: "dodaiNk"});
      } else if (e.k === "hashira" && e.nk){   /* CAD-1034：根継ぎ（金輪継ぎ／台持ち継ぎ）。継ぐ高さ＋継手の分の105角 */
        const jh = +e.jh || 600, Lj = jh + (e.joint === "daimochi" ? 450 : 300), kd = e.joint === "daimochi" ? "netsugiD" : "netsugiK", jn = e.joint === "daimochi" ? "台持ち継ぎ" : "金輪継ぎ";
        lum("hashira", "根継ぎ 柱（" + jn + "）", 105, 105, Array(e.n).fill(Lj), `105角・継ぐ高さ ${fmt(jh)}＋継手 ${fmt(Lj - jh)}＝${fmt(Lj)}mm`, false);
        work("kanamono", "柱の金物（柱脚・根継ぎ）", e.n, "本"); work("kariuke", "仮受け（ジャッキ・束）", e.n, "か所"); work("boufu", "防腐・防蟻処理", e.n * 0.5, "m", `${e.n}本 × 0.5m`);
        if (e.fukkyu) work("fukkyu", "周辺の床・壁 解体復旧", e.n, "か所");
        const w = workP(kd); crew(`大工手間（根継ぎ・${jn}）`, {n: e.n * w.p, avg: w.avg, key: kd});
      } else if (e.k === "hashira"){
        lum("hashira", "差し替え 柱", 105, 105, Array(e.n).fill(3000), "105角", false);
        work("kanamono", "柱の金物", e.n, "本"); work("kariuke", "仮受け（ジャッキ・束）", e.n, "か所");
        if (e.fukkyu) work("fukkyu", "周辺の床・壁 解体復旧", e.n, "か所");
        const w = workP("hashiraNk"); crew("大工手間（柱差し替え）", {n: e.n * w.p, avg: w.avg, key: "hashiraNk"});
      } else if (e.k === "caulk"){ if (e.len > 0) work("caulkM", "コーキング打ち替え", e.len, "m"); if (e.mashi > 0) work("caulkMashi", "コーキング 増し打ち", e.mashi, "m"); ash(e);   /* CAD-1161：増し打ち */
      } else if (e.k === "kabeCover"){   /* CAD-1161：外壁の重ね張り（今の外壁の上に、金属サイディングを張る。撤去なし） */
        const a = Math.max(0, e.w * e.h - (e.minus || 0));
        work("kabeCover", "外壁 重ね張り（カバー工法）", a, "㎡");
        if (e.minus > 0){ const cm = Math.sqrt(e.minus) * 4 * 1.1; work("caulkM", "窓まわり コーキング", cm, "m", `引いた窓まわり ${fmt(cm, 1)}m（目安） × ${fmt(workP("caulkM").p)}円`); }
        ash(e);
      } else if (e.k === "futai1156"){   /* CAD-1161：破風・鼻隠しの板金巻き・取り替え、雨樋の補修 */
        if (e.maki > 0) work("hafuMaki", "破風・鼻隠し 板金巻き", e.maki, "m");
        if (e.kae > 0) work("hafuKae", "破風・鼻隠し 取り替え", e.kae, "m");
        if (e.toiFix > 0) work("toiFix", "雨樋 補修（金具・継ぎ手）", e.toiFix, "か所");
        ash(e); }
      else if (e.k === "ashi"){ ash(e); }
      else if (e.k === "furo"){
        const fa = e.L * e.W;
        if (e.type === "ub"){ work("ubKaitai", "ユニットバス解体", 1, "か所"); addG("pla", 1.2, 200); }
        else {
          const wa = 2 * (e.L + e.W) * e.wh, ha = wa + (e.ft > 0 ? fa : 0);
          if (ha > 0) work("hatsuri", "タイル・モルタル はつり", ha, "㎡", `壁 ${fmt(wa, 1)}㎡${e.ft > 0 ? ` ＋ 床 ${fmt(fa, 1)}㎡（${fmt(e.ft)}mm）` : ""} × ${fmt(workP("hatsuri").p)}円`);
          const solid = wa * 0.04 + (e.ft > 0 ? fa * e.ft / 1000 : 0);
          addG("con", solid * 1.5, solid * 2300);
        }
        if (e.dig > 0){ const v = fa * e.dig / 1000; work("kussaku", "掘削（手掘り）", v, "立米", `${fmt(fa, 2)}㎡ × ${fmt(e.dig)}mm ＝ ${fmt(v, 2)}立米 × ${fmt(workP("kussaku").p)}円`); addG("zan", v * 1.3, v * 1800); }
        if (e.doma) domaRows(e.L, e.W, e.dt, e, "風呂 ");
      }
      else if (e.k === "doma") domaRows(e.L, e.W, e.dt, e, "");
      else if (e.k === "porch"){
        const A = (e.w || 0) * (e.d || 0), finA = A + (e.rise || 0) / 1000 * (e.w || 0);
        const FNM = {mortar: "モルタル金ゴテ", brush: "刷毛引き", araidashi: "洗い出し", tile: "タイル張り", stone: "石張り", sanwado: "三和土", ptile: "Pタイル", stamp: "スタンプ", color: "カラー", tousui: "透水性"};
        const FKY = {araidashi: "domaArai", tile: "domaTile", stone: "domaStone", sanwado: "domaSan", ptile: "domaPT", stamp: "domaStamp", color: "domaColor", tousui: "domaTou"};
        if (A > 0) work("domaCon", "玄関ポーチ コンクリート", A, "㎡", `全体 幅${fmt(e.w, 2)}m × 奥行き${fmt(e.d, 2)}m ＝ ${fmt(A, 2)}㎡ × ${fmt(workP("domaCon").p)}円`);
        if (finA > 0) work(FKY[e.fin] || "domaFin", `玄関ポーチ 仕上げ（${FNM[e.fin] || "モルタル金ゴテ"}）`, finA, "㎡", `天端と階段（踏み面${fmt(e.tread)}mm × ${fmt(e.dan)}段・蹴上 約${e.dan > 0 ? Math.round(e.rise / e.dan) : 0}mm）＝ ${fmt(finA, 2)}㎡ × ${fmt(workP(FKY[e.fin] || "domaFin").p)}円`);
      }
      else if (e.k === "parts"){ const w = WORK.find(x => x[0] === e.key); const tkp388 = (e.tk388 && typeof tkEntry388A === "function") ? tkEntry388A(e.tk388) : null;   /* CAD-388：框の定価を選んでいる間は定価×掛率 */
        if (tkp388 && e.q > 0){ const up388 = tkUnit379(tkp388); rows.push({name: tkp388.name, spec: `${e.q}本 × ${fmt(up388)}円（定価${fmt(tkp388.price)}円 × 掛率${fmt(tkRatePct379(tkp388.maker), 1)}%・${tkp388.maker}）`, qty: "", cost: up388 * e.q, avg: false, fix: {kind: "teika379", maker: tkp388.maker}, q: e.q}); }
        else if (w && e.q > 0) work(e.key, w[1], e.q, w[2].replace("円/", "")); }
      else if (e.k === "repair"){
        [["fl", "rpFloor"], ["tg", "rpTategu"], ["cr", "rpCross"], ["am", "rpAmido"], ["sh", "rpShoji"], ["na", "rpNari"], ["te", "rpTeguruma"], ["ck", "rpCaulk"]].forEach(([f, k]) => { if (e[f] > 0){ const w = WORK.find(x => x[0] === k); work(k, w[1].replace("リペア ", ""), e[f], w[2].replace("円/", "")); } });
      }
      else if (e.k === "clean"){
        if (e.a > 0) work("hcFloor", "クリーニング 床・部屋", e.a, "㎡"); if (e.kit > 0) work("hcKitchen", "クリーニング キッチン", e.kit, "か所"); if (e.bath > 0) work("hcBath", "クリーニング 浴室", e.bath, "か所");
        if (e.toi > 0) work("hcToilet", "クリーニング トイレ", e.toi, "か所"); if (e.sen > 0) work("hcSenmen", "クリーニング 洗面所", e.sen, "か所"); if (e.ac > 0) work("hcAircon", "クリーニング エアコン", e.ac, "台"); if (e.win > 0) work("hcWindow", "クリーニング 窓・サッシ", e.win, "か所");
      }
      else if (e.k === "wayo"){
        if (e.tt > 0){ work("tatamiTear", "畳 撤去", e.tt, "枚"); addG("wood", 0.12 * e.tt, 20 * e.tt); }
        if (e.sk > 0) work("shikiiTear", "敷居撤去・段差調整", e.sk, "か所");
        if (e.a > 0){
          const nl = e.a / 0.303 * 1.1;
          lum("tenjo", "床上げ 根太", 36, 45, Array(Math.ceil(nl / 3.9)).fill(4000), `36×45・303間隔・床上げ${fmt(e.up)}mm`, false);
          sheet("構造用合板", 12, "床 下地合板 12mm", 910, 1820, Math.ceil(e.a / 1.6562 * 1.05), `${fmt(e.a, 1)}㎡`);
          floorFin(e.a, "和室 ");
        }
        if (e.wa > 0){
          lum("tenjo", "大壁 胴縁", 30, 45, Array(Math.ceil(e.wa / 0.455 / 3.9 * 1.1)).fill(4000), "30×45・柱の上に横に打つ・455間隔", false);   /* CAD-1187（翔伍 12/16「真壁を大壁にする時、基本は横に打つ」） */
          sheet("石膏ボード", 12.5, "大壁 石膏ボード 12.5", 910, 1820, Math.ceil(e.wa / 1.6562 * 1.05), `${fmt(e.wa, 1)}㎡`);
          work("clothNew", "大壁 クロス", e.wa, "㎡");
        }
        if (e.ca > 0){ sheet("石膏ボード", 9.5, "天井上張り 石膏ボード 9.5", 910, 1820, Math.ceil(e.ca / 1.6562 * 1.05), `${fmt(e.ca, 1)}㎡`); work("clothNew", "天井 クロス", e.ca, "㎡"); }
        if (e.os > 0) work("oshiire", "押入→クローゼット 造作", e.os, "か所");
        const nin = e.a * 0.25 + e.wa * 0.1 + e.ca * 0.08 + e.sk * 0.3;
        if (nin > 0){ const w = workP("ninku"); rows.push({name: "大工手間（和室→洋室）", spec: `${fmt(Math.ceil(nin * 2) / 2, 1)}人工 × ${fmt(w.p)}円（床0.25・壁0.1・天井0.08人工/㎡で計算）`, qty: "", cost: Math.ceil(nin * 2) / 2 * w.p, avg: true, fix: {kind: "work", key: "ninku"}}); }
      }
      else if (e.k === "tearai"){
        const n2 = Math.max(1, Math.round(e.n)); { const tk379 = cat705Tk(e) || (e.tk379 ? tkEntry379(e.tk379) : null); if (tk379) rows.push(tkRowObj379("手洗い器 " + tk379.name, tk379, n2)); else work("tearaiHon", "手洗い器（壁付）", n2, "台"); } work("tearaiWork", "手洗い器 取付・給排水", n2, "台");   /* CAD-379 */
      }
      else if (e.k === "senmen"){
        const n2 = Math.max(1, Math.round(e.n));
        { const tk379 = cat705Tk(e) || (e.tk379 ? tkEntry379(e.tk379) : null); if (tk379) rows.push(tkRowObj379("洗面化粧台 " + tk379.name, tk379, n2)); else if (e.size === "600") work("sHon600", "洗面化粧台 W600", n2, "台"); else work("sHon", "洗面化粧台 W750", n2, "台"); }   /* CAD-379 */ if (e.tear){ work("sTear", "洗面化粧台 既存撤去", n2, "台"); addG("pla", 0.4 * n2, 30 * n2); }
        work("sWork", "洗面化粧台 取付・給排水", n2, "台"); if (e.cf) work("cfShiki", "洗面所 床CF張替え", n2, "式");
      }
      else if (e.k === "uchimado"){
        if (e.s > 0) work("umS", "内窓 小", e.s, "か所"); if (e.m > 0) work("umM", "内窓 中（腰窓）", e.m, "か所"); if (e.l > 0) work("umL", "内窓 大（掃き出し）", e.l, "か所");
        const n2 = (e.s || 0) + (e.m || 0) + (e.l || 0); if (n2 > 0) work("umWork", "内窓 取付手間", n2, "か所");
      }
      else if (e.k === "bousui"){
        const a = e.a + e.r * 0.25;
        if (e.type === "frp"){ work("bTearF", "既存防水 撤去・下地調整", a, "㎡"); addG("pla", a * 0.01, a * 3); work("bFrp", "FRP防水（床＋立ち上がり25cm）", a, "㎡"); }
        else work("bTop", "トップコート塗り替え（床＋立ち上がり25cm）", a, "㎡");
        if (e.drain) work("bDrain", "ドレン改修", 1, "か所");
      }
      else if (e.k === "deck"){
        const key = {hard: "deckHard", jinko: "deckJinko", hinoki: "deckHinoki"}[e.type];
        work(key, "ウッドデッキ（材工）", e.a, "㎡"); rows[rows.length - 1].fix.key = key; rows[rows.length - 1].q = e.a;
        rows.push({name: "", spec: "", qty: "", cost: 0, fix: {kind: "work", key: "deckW"}, q: e.a, hide: true});
        if (e.rail > 0) work("deckRail", "デッキ 手すり", e.rail, "m"); if (e.step > 0) work("deckStep", "デッキ 階段", e.step, "か所");
        if (e.naname > 0) work("deckCutN", "デッキ 斜めカット（手間・端材）", e.naname, "m", `斜めに切る辺 ${fmt(e.naname, 1)}m × ${fmt(workP("deckCutN").p)}円/m（1枚ずつ斜めに切る手間と、切り落としの端材）`);   /* CAD-782 */
        if (e.rr > 0) work("deckCutR", "デッキ Rカット（手間・端材）", e.rr, "m", `Rの辺 ${fmt(e.rr, 1)}m × ${fmt(workP("deckCutR").p)}円/m（型を取ってRに切る手間と、端材）`);
      }
      else if (e.k === "fence"){
        const key = e.type === "alu" ? "fenceAlu" : "fenceHinoki", r = e.h / 1.2, w = workP(key);
        rows.push({name: e.type === "alu" ? "アルミフェンス（材工）" : "ヒノキの柵（材工）", spec: `${fmt(e.len, 1)}m × 高さ${fmt(e.h, 2)}m（1.2m基準×${fmt(r, 2)}） × ${fmt(w.p)}円/m`, qty: "", cost: w.p * r * e.len, avg: w.avg, fix: {kind: "work", key}, q: e.len});
        rows.push({name: "", spec: "", qty: "", cost: 0, fix: {kind: "work", key: "fenceW"}, q: e.len, hide: true});
      }
      else if (e.k === "shikkui"){
        if (e.yojo) work("sYojo", "漆喰 養生", 1, "式");
        if (e.gbTear){ work("kaitai", "既存ボード解体", e.a, "㎡"); addS("wall", e.a); sheet("ラスボード", 9.5, "ラスボード 9.5mm", 910, 1820, Math.ceil(e.a / 1.6562 * 1.05), `${fmt(e.a, 1)}㎡`); }
        work("sDown", "漆喰 下塗り（石膏プラスター）", e.a, "㎡"); work("sUp", "漆喰 上塗り", e.a, "㎡");
      }
      else if (e.k === "denki"){
        if (e.kae > 0) work("eKae", "コンセント・スイッチ取替", e.kae, "か所");
        if (e.hik > 0) work("eHik", "天井引掛シーリング取替", e.hik, "か所");
        if (e.zou > 0) work("tConsent", "コンセント増設", e.zou, "か所");
        if (e.iso > 0) work("eIsetsu", "コンセント移設", e.iso, "か所");
        if (e.light > 0) work("eLight", "照明取付", e.light, "か所");
        if (e.panel) work("ePanel", "分電盤取替", 1, "式");
        if (e.tekkyo) work("eTekkyo", "電気 撤去工事", 1, "式");
      }
      else if (e.k === "setsubi"){
        if (e.suisen > 0) work("wSuisen", "水栓（蛇口）取替", e.suisen, "か所");
        if (e.kyusui > 0) work("wKyusui", "給水・給湯管 引き直し", e.kyusui, "m");
        if (e.haisui > 0) work("wHaisui", "排水管 引き直し", e.haisui, "m");
        if (e.kyuto > 0){ const tk855 = cat705Tk(e); if (tk855){ rows.push(tkRowObj379("給湯器 " + tk855.name, tk855, e.kyuto)); work("wKyutoKoji", "ガス給湯器 取替工事（撤去・取付・接続）", e.kyuto, "台"); } else work("wKyuto", "ガス給湯器 取替", e.kyuto, "台"); }   /* CAD-855：カタログで選んだら本体＋工事に分ける */
        if (e.kanki > 0){ const c46 = e.kanki705; if (c46 && +c46.teika > 0){ rows.push(tkRowObj379("換気扇 " + c46.label, {id: "cat705", price: c46.teika, maker: c46.maker, name: c46.label, from: false, net1141: c46.net1141 ? 1 : 0, grp: c46.grp}, e.kanki)); work("wKankiWork", "換気扇 取替工事（商品を選んだ分）", e.kanki, "台"); } else work("wKanki", "換気扇 取替", e.kanki, "台"); }   /* CAD-1146 */
        if (!panDone){ panDone = true; if (panSpec > 0) work("wSensou", "洗濯機パン・水栓 取付", Math.max(panPlan, panSpec), "か所"); }   // CAD-224: 図面分と寄せて1行（数量は図面と仕様の多い方）
        if (e.ana > 0) work("wAna", "配管の穴あけ・貫通", e.ana, "か所");
      }
      else if (e.k === "kaidan"){
        const dn = Math.max(0, Math.round(e.dan));
        if (e.type === "kake") work("kdKake", "階段 架け替え・新設", 1, "か所");
        else if (e.type === "ue" && dn) work("kdUe", "階段 踏板・蹴込み 上張り", dn, "段");
        if (e.non && dn && e.type !== "kake") work("kdNon", "階段 滑り止め", dn, "段");
        if (e.rail > 0) work("kdRail", "階段 手すり", e.rail, "m");
      }
      else if (e.k === "eco"){
        const n2 = Math.max(1, Math.round(e.n));
        ["ecoTank", "ecoHP", "ecoLeg", "ecoRemo"].forEach(k => { const w = WORK.find(x => x[0] === k); work(k, w[1], n2, "台"); });
        if (e.tear){ work("ecoTear", "給湯器 既存撤去", n2, "台"); addG("pla", 0.8 * n2, 60 * n2); }
        if (e.base) work("ecoBase", "エコキュート 据置台", n2, "台");
        work("ecoWork", "エコキュート 据付・配管", n2, "台");
        if (e.denki) work("eEco", "エコキュート 配線", n2, "式");
        if (e.hosho) work("ecoHosho", "エコキュート 10年保証", n2, "台");   /* CAD-877 */
      }
      else if (e.k === "glassFilm"){ work("gFilm", "ガラスフィルム 材料", e.a, "㎡"); work("gFilmW", "ガラスフィルム 施工費", 1, "式"); }   /* CAD-877 */
      else if (e.k === "kitchen"){
        const n2 = Math.max(1, Math.round(e.n)), r = e.w / 2550, pre = e.auto ? "キッチン（図から） " : "キッチン ";
        { const tk379 = e.tk379 ? tkEntry379(e.tk379) : null, c848 = cat705Tk(e);   /* CAD-379：定価は間口2550プランの価格なので、間口比は従来どおり掛ける（CAD-848：カタログの品はその大きさの定価なので掛けない） */
        if (c848) rows.push(tkRowObj379(`${pre}本体（${c848.name}）`, c848, n2));
        else if (tk379){ const u379 = tkUnit379(tk379); rows.push({name: `${pre}本体（${tk379.name}）`, spec: `${n2}台 × ${fmt(Math.round(u379 * r))}円（定価${fmt(tk379.price)}円${tk379.from ? "〜" : ""} × 掛率${fmt(tkRatePct379(tk379.maker), 1)}%・${tk379.maker}${r !== 1 ? `・間口2550の${fmt(r * 100)}%` : ""}）`, qty: "", cost: u379 * r * n2, avg: false, fix: {kind: "teika379", maker: tk379.maker}, q: n2}); }
        else { const hp = workP("kHon"); rows.push({name: `${pre}本体（${e.kf === "island" ? "アイランド・商品をまだ選んでいないためI型の標準で計算" : e.kf === "peni" ? "対面・商品をまだ選んでいないためI型の標準で計算" : "I型"}・間口${fmt(e.w)}）`, spec: `${n2}台 × ${fmt(Math.round(hp.p * r))}円${r !== 1 ? `（2550の${fmt(r * 100)}%）` : ""}`, qty: "", cost: hp.p * r * n2, avg: hp.avg, fix: {kind: "work", key: "kHon"}}); } }
        if (e.tear){ work("kTear", pre + "既存撤去", n2, "台"); addG("wood", 1.0 * n2, 90 * n2); addG("pla", 0.5 * n2, 30 * n2); }
        work("kWork", pre + "施工費", n2, "台"); work("kHaiso", pre + "配送費", n2, "台"); work("kGencho", pre + "現調費", n2, "台");
        if (e.setsubi) work("kSetsubi", pre + "給排水・ガス接続", n2, "台");
        if (e.duct) work("kDuct", "レンジフード ダクト接続", n2, "か所");
        if (e.kbase) work("kBase", "吊戸・パネル用 壁下地補強", n2, "か所");
        if (e.panel && !(S.fx || []).some(f => f && f.k === "kpanel")){ const pa = e.w / 1000 * 0.9 * n2 * 1.1;   /* CAD-1132：壁に貼ったキッチンパネルがある時は、そちらで数える（2重にしない） */ const pk = S.kPanelG === "high" ? "kPanelH" : S.kPanelG === "mid" ? "kPanelM" : "kPanel"; work(pk, "キッチンパネル（壁）", pa, "㎡", `間口${fmt(e.w)}×高さ900＋10% ＝ ${fmt(pa, 1)}㎡ × ${fmt(workP(pk).p)}円・グレード${S.kPanelG === "high" ? "高級" : S.kPanelG === "mid" ? "中級" : "標準"}`); }
        if (e.ih) work("kIH", "IH用 200V専用回路", n2, "か所");
        if (e.dish) work("kDish", pre + "食洗機（ビルトイン）", n2, "台");
        if (e.floor){ const fa = e.w / 1000 * 1.8 * n2; floorFin(fa, "キッチン "); }
      }
      else if (e.k === "ub"){
        const n2 = Math.max(1, Math.round(e.n)), pre = (e.auto || e.zid) ? "ユニットバス（図から） " : "ユニットバス ";
        const ubMk201 = e.maker === "toto" ? "TOTO サザナ" : e.maker === "lixil" ? "LIXIL リデア" : e.maker === "takara" ? "タカラ グランスパ" : "標準グレード";
        { const tk379 = e.tk379 ? tkEntry379(e.tk379) : null; if (e.cat705 && e.cat705.teika > 0 && typeof tkRowObj379 === "function") rows.push(tkRowObj379(pre + e.cat705.label, {price: e.cat705.teika, maker: e.cat705.maker, name: e.cat705.label}, n2)); else if (tk379) rows.push(tkRowObj379(pre + tk379.name, tk379, n2)); else work("uHon" + e.size, `${pre}${e.size}（${ubMk201}）`, n2, "台"); }   /* CAD-379 */
        if (e.from === "ub" && e.tear){ work("ubKaitai", pre + "既存解体", n2, "台"); addG("pla", 1.2 * n2, 200 * n2); }
        work("uKumi", pre + "組立", n2, "台");
        if (e.setsubi) work("uSetsubi", pre + "給排水・給湯接続", n2, "台");
        if (e.denki) work("uDenki", pre + "電気（換気扇・照明）", n2, "台");
        if (e.waku){ work("uWaku", "浴室入口まわり補修", n2, "か所");
          const dz205 = e.zid ? (S.zones || []).find(z => z.id === e.zid) : null, dt205 = dz205 && dz205.door ? (dz205.door.type || "") : "";
          if (dt205 === "hiki") work("pYokuWakuHiki", "浴室樹脂枠（入口枠・引き戸）", n2, "個");
          else if (dt205 === "hiraki") work("pYokuWakuHiraki", "浴室樹脂枠（入口枠・開き戸）", n2, "個");
          else work("pYokuWaku", "浴室樹脂枠（入口枠）", n2, "個"); }   // CAD-201/205: 入口枠は樹脂枠の行だけ（二重取りなし）。CAD-205 で入口の種類によりセット単価キーを分ける（未設定・折れ戸は従来通り）
        if (e.dan) work("uDan", pre + "保温・断熱グレードアップ", n2, "台");
        // CAD-201: メーカー別オプション（そのメーカーに実在する物だけ。裏取り: audit-bath-maker-options-2026-11-13）
        if (e.maker === "toto"){
          if (e.kan === "1") work("uToKan1", pre + "三乾王（1室換気）", n2, "台");
          else if (e.kan === "2") work("uToKan2", pre + "三乾王（2室換気）", n2, "台");
          else if (e.kan === "3") work("uToKan3", pre + "三乾王（3室換気）", n2, "台");
          if (e.osoji) work("uToOsoji", pre + "おそうじ浴槽", n2, "台");
          if (e.wipe) work("uToWipe", pre + "床ワイパー洗浄", n2, "台");
          if (e.light) work("uToLight", pre + "ダウンライト（LED）", n2, "台");
          if (e.bar) work("uToBar", pre + "手すり（インテリア・バー）", n2, "台");
        } else if (e.maker === "lixil"){
          if (e.kan === "std") work("uLiKan", pre + "換気乾燥暖房機", n2, "台");
          else if (e.kan === "pla") work("uLiKanP", pre + "プラズマクラスター換気乾燥暖房機", n2, "台");
          if (e.jet) work("uLiJet", pre + "アクアジェット", n2, "台");
          if (e.osoji) work("uLiOsoji", pre + "おそうじ浴槽", n2, "台");
          if (e.pack) work("uLiPack", pre + "サポートパック（手すり）", n2, "台");
        } else if (e.maker === "takara"){
          if (e.tub !== "frp"){
            if (e.onsen === "kata") work("uTaKata", pre + "肩包み湯", n2, "台");
            else if (e.onsen === "jet") work("uTaJet", pre + "ヘルシージェット", n2, "台");
            else if (e.onsen === "uru") work("uTaUru", pre + "うるぽか湯", n2, "台");
            else if (e.onsen === "wash") work("uTaWash", pre + "オートウォッシュ", n2, "台");
          }
          if (e.kan === "100") work("uTaKan1", pre + "浴室暖房乾燥機（100V）", n2, "台");
          else if (e.kan === "200") work("uTaKan2", pre + "浴室暖房乾燥機（200V）", n2, "台");
          if (e.mir === "lux") work("uTaMirL", pre + "ラグジュアリーミラー", n2, "台");
          else if (e.mir === "wide") work("uTaMirW", pre + "ワイドクリアミラー", n2, "台");
          if (e.grip) work("uTaGrip", pre + "浴槽ハンドグリップ", n2, "台");
          if (e.floorheat) work("uTaFloor", pre + "ガス温水式床暖房", n2, "台");
        } else if (e.kan === "gen"){ work("uKan", pre + "浴室換気暖房乾燥機", n2, "台"); }   /* CAD-221: メーカー未選択時の一般分 */
      }
      else if (e.k === "hisashi"){
        const n2 = Math.max(1, Math.round(e.n)), a = e.w * e.d * n2;
        if (e.kaitai){ work("hTear", "既存庇 撤去", n2, "か所"); addG("gareki", 0.15 * n2, 15 * n2); }
        if (e.type === "alu"){ work("hAlu", "アルミ庇（既製品）", e.w * n2, "m", `幅${fmt(e.w, 2)}m × ${n2}か所 × ${fmt(workP("hAlu").p)}円/m`); work("hAluWork", "アルミ庇 取付手間", n2, "か所"); }
        else {
          lum("taruki", "庇 垂木", 45, 45, Array(Math.ceil(e.w / 0.455 + 1) * n2).fill(Math.ceil((e.d * 1000 + 200) / 100) * 100), `45×45・455間隔`, false);
          lum("hafu", "庇 鼻隠し・破風", 24, 180, Array(n2).fill(e.w * 1000 + 2 * e.d * 1000 + 200), "24×180", false);
          sheet("構造用合板", 12, "庇 野地合板 12mm", 910, 1820, Math.ceil(a * 1.2 / 1.6562), `${fmt(a, 2)}㎡`);
          work("hBankin", "庇 板金仕上げ", a * 1.3, "㎡", `${fmt(a, 2)}㎡（水切り・立ち上がり込み×1.3） × ${fmt(workP("hBankin").p)}円`);
          const w0 = workP("ninku"); rows.push({name: "大工手間（木製庇）", spec: `${fmt(0.5 * n2, 1)}人工 × ${fmt(w0.p)}円`, qty: "", cost: 0.5 * n2 * w0.p, avg: true, fix: {kind: "work", key: "ninku"}});
        }
        work("caulkM", "庇まわり コーキング", (e.w + 2 * e.d) * n2, "m");
        ash(e);
      }
      else if (e.k === "toilet"){
        const n2 = Math.max(1, Math.round(e.n)), pre = (e.auto || e.zid) ? "トイレ（図から） " : "トイレ ";
        { const tk379 = cat705Tk(e) || (e.tk379 ? tkEntry379(e.tk379) : null);   /* CAD-379：種類（定価）を選んだら本体行は定価×掛率の1行にする（CAD-848：カタログの品が先） */
        if (tk379) rows.push(tkRowObj379(pre + tk379.name, tk379, n2));
        else if (e.type === "qr"){ work("tQR", pre + "ピュアレストQR（便器＋タンク）", n2, "台"); if (e.tearai) work("tTearai", pre + "手洗い付きタンク 差額", n2, "台"); work("tSB", pre + "ウォシュレットSB", n2, "台"); }
        else if (e.type === "ittai") work(e.remodel ? "tIttaiR" : "tIttai", pre + (e.remodel ? "一体型 GGA3（リモデル）" : "一体型 GGA3"), n2, "台");
        else work("tTankless", pre + "タンクレス", n2, "台"); }
        if (!e.nw) work("tTear", pre + "既存撤去", n2, "台"); work("tParts", pre + "部材（止水栓・フレキ・フランジ等）", n2, "台"); work("tWork", pre + (e.nw ? "取付手間" : "取替手間"), n2, "台");
        if (e.remodel && e.type !== "ittai") work("tRemodel", pre + "リモデル排水", n2, "台");
        if (!e.nw){ addG("toki", 0.15 * n2, 35 * n2); addG("pla", 0.1 * n2, 10 * n2); }
        const wd = 0.91, ln = e.fa / wd, wallA2 = Math.max(0, 2 * (wd + ln) * 2.4 - 0.78 * 2.03);
        if (e.cf){ work("cfShiki", pre + "床CF張替え", n2, "式"); addG("pla", 0.02 * e.fa * n2, 3 * e.fa * n2); }
        if (e.cross) work("cloth", pre + "壁・天井クロス張替え", (wallA2 + e.fa) * n2, "㎡", `壁 ${fmt(wallA2, 1)}㎡＋天井 ${fmt(e.fa, 1)}㎡（約0.91m幅で計算）× ${n2}か所 × ${fmt(workP("cloth").p)}円`);
        if (e.acc) work("tAcc", "紙巻器・タオル掛け 交換", n2, "か所");
        if (e.tesuri) work("tTesuri", "手すり 取付", n2, "か所");
        if (e.consent) work("tConsent", "コンセント新設（電気工事）", n2, "か所");
      }
      else if (e.k === "shinchiku" && S.mode === "zo"){ /* CAD-163: 新築の費用は新築・増築の時だけ数える（モードを切り替えても pt/rf に漏らさない） */
        if (e.jiban > 0) work("jibanSurvey", "地盤調査（スウェーデン式サウンディング）", e.jiban, "回");
        if (e.jbk > 0) work("jibanKairyo", "地盤改良（表層改良）", e.jbk, "㎡");
        if (e.kakunin > 0){   /* CAD-714：1行を2行に。①役所の手数料（宇部市の表・令和7年4月から。延べ床と階数で自動）②図面づくり・手続き（設計士さんへ） */
          const two714 = F > 1 || (Array.isArray(S.fl) && S.fl.length > 1) || S.floors === 2, A714 = Math.max(nobe || 0, (area || 0) * (two714 ? 2 : 1));
          const T714 = [[30, 10000, 13000, 17000], [100, 17000, 17000, 24000], [200, 28000, 24000, 37000], [300, 35000, 32000, 38000], [1000, 71000, 50000, 54000]];
          const r714 = T714.find(t => A714 <= t[0]) || T714[T714.length - 1], sho714 = (two714 || A714 > 200) ? (A714 < 200 ? 10000 : 11000) : 0;   /* 新2号（2階建て・200㎡超）は省エネの審査の加算 */
          const fee714 = (r714[1] + r714[2] + r714[3] + sho714) * e.kakunin;
          rows.push({name: "確認申請・中間検査・完了検査の手数料（市へ払う実費）", spec: `延べ${fmt(A714, 1)}㎡・${two714 ? "2階建て" : "平屋"}：確認 ${fmt(r714[1])}＋中間 ${fmt(r714[2])}＋完了 ${fmt(r714[3])}${sho714 ? "＋省エネ審査 " + fmt(sho714) : ""}（宇部市の手数料表・令和7年4月から）${e.kakunin > 1 ? " × " + e.kakunin + "件" : ""}`, qty: "", cost: fee714, avg: false, miss: false});
          work(two714 ? "kakuninShinsei" : "kakuninShinsei1", two714 ? "確認申請の図面づくり・手続き（設計士さんへ）" : "確認申請の図面づくり・手続き（設計士さんへ・平屋）", e.kakunin, "件");
        }
        if (e.kasetsu > 0) work("kasetsuAll", S.kisoNew ? "仮設工事（電気・水道・仮囲い。トイレは別の行）" : "仮設工事（電気・水道・トイレ・仮囲い）", e.kasetsu, "式");   /* CAD-690：基礎を新しく打つ時は仮設トイレを別の行で出しているので、名前からトイレを外す（二重に見えない） */
        if (e.hikomi > 0) work("hikomi", "水道・排水の引込工事", e.hikomi, "式");
        /* CAD-478：新築の付帯で、今まで無かった物（電気の引込・長期優良の申請・耐震等級3・省令準耐火の上乗せ） */
        if (e.denkiHik > 0) work("denkiHik478", "電気の引込（引込柱・幹線・分電盤まで）", e.denkiHik, "式");
        if (e.chouki > 0) work("chouki478", "長期優良住宅の申請（技術審査・認定）", e.chouki, "件");
        if (e.tq3 > 0) work("tq3_478", "耐震等級3の上乗せ（構造計算・金物の追加）", e.tq3, "式");
        if (e.junT > 0){ const nb = S.floors === 2 ? 2 : 1, ea = areaMM() / 1e6 * nb; work("junT478", "省令準耐火の上乗せ（石膏ボード増し・ファイヤーストップ）", ea, "㎡", `延床 約${fmt(ea, 1)}㎡ × ${fmt(workP("junT478").p)}円`); }
        { const A1 = (() => { const pp2 = pts(); let a = 0; pp2.forEach((q, i) => { const r = pp2[(i + 1) % pp2.length]; a += q[0] * r[1] - r[0] * q[1]; }); return Math.abs(a) / 2 / 1e6; })(), ba = e.boui > 0 ? e.boui : A1; if (ba > 0) work("bouiBouyou", "防蟻・防腐処理（床下・土台まわり）", ba, "㎡"); }
        /* CAD-690：足りなかった新築の費用（瑕疵保険・浄化槽・地鎮祭・照明器具）。地鎮祭は入れない初期、上棟は大工の坪単価に含む */
        if (e.kashi > 0) work("kashiHoken", "瑕疵保険（住宅瑕疵担保責任保険・現場検査込み）", e.kashi, "件");
        if (e.jousou > 0) work("jousouSet", "浄化槽（5〜7人槽・本体と設置）", e.jousou, "基");
        if (e.jichin > 0) work("jichinsai", "地鎮祭（神主さんへの初穂料・お供え）", e.jichin, "回");
        if (e.ltFix > 0){ const nL = (S.lights || []).filter(l => l.k === "ceil" && (l.act || "new") === "new").length; if (nL) work("ltCeilFix", "シーリングライト器具（LED）", nL, "台"); }
        if (e.v24 === "first") work("v24First", "24時間換気（第1種・熱交換型）", 1, "式");
        else if (e.v24 === "third") work("v24Third", "24時間換気（第3種）", 1, "式");
      }
      else if (e.k === "gaiko"){
        const da = (e.dt > 0 && e.dy > 0) ? e.dt * e.dy : (e.doma || 0);
        if (da > 0) work("gaikoDoma", "外構 土間コンクリート", da, "㎡", (e.dt > 0 && e.dy > 0) ? `縦${fmt(e.dt, 1)}m×横${fmt(e.dy, 1)}m ＝ ${fmt(da, 1)}㎡` : `${fmt(da, 1)}㎡`);
        if (e.fence > 0){ const fh = e.fh || 1.2; work("gaikoFence", "外構 フェンス", e.fence * fh / 1.2, "m", `長さ${fmt(e.fence, 1)}m・高さ${fmt(fh, 1)}m（1.2m基準の単価で換算）`); }
        if (e.car > 0) work("gaikoCar", "外構 カーポート（材工）", e.car, "台");
        if (e.mon > 0) work("gaikoMon", "外構 門まわり（門柱・ポスト・表札）", e.mon, "式");
      }
      else if (e.k === "balcony"){ if (e.a > 0) work("balcFloor695", "バルコニー 床組・FRP防水", e.a, "㎡"); if (e.rail > 0) work("balcRail695", "バルコニー 手すり", e.rail, "m"); }   /* CAD-695 */
      else if (e.k === "loft"){ if (e.a > 0) work("loftFloor695", "ロフト 床組・床仕上げ", e.a, "㎡"); if (e.n > 0) work("loftLadder695", "ロフト はしご", Math.round(e.n), "台"); }
      else if (e.k === "slope"){ if (e.len > 0){ work("slope695", "スロープ", e.len, "m"); if (e.rail > 0) work("slopeRail695", "スロープ 手すり", e.len, "m"); } }
      else if (e.k === "battery"){ if (e.n > 0) work("battery695", "家庭用蓄電池（本体・設置・配線）", Math.round(e.n), "台"); }
      else if (e.k === "aircon"){ const n2 = Math.max(1, Math.round(e.n)); work("eAircon", "エアコン本体（標準取付込み）", n2, "台"); if (e.tear) work("eAirconTear", "エアコン 既存撤去", n2, "台"); }
      else if (e.k === "hood"){ const n2 = Math.max(1, Math.round(e.n)); work("kHood", "レンジフード本体 取替", n2, "台"); }
      else if (e.k === "washlet"){ const n2 = Math.max(1, Math.round(e.n)); work("tWash", "ウォシュレット 取替（便座だけ）", n2, "台"); }
      else if (e.k === "free") rows.push({name: e.name || "自由項目", spec: `${fmt(e.q, 2)}${e.unit || "式"} × ${fmt(e.p)}円`, qty: "", cost: e.q * e.p, miss: !e.p});
    });
    if (ashL.length){
      const names = [...new Set(ashL.map(x => x.n))].join("・");
      if (S.mode === "zo" && !PT) rows.push({name: `足場（${names}）`, spec: "増築の足場に含む", qty: "", cost: 0, note: "増築の足場に含む"});   /* CAD-1091：外の工事だけの現場は、家の足場が無いので、ここで足場を数える */
      else { let a = Math.max(...ashL.map(x => x.a)); const hM = Math.max(...ashL.map(x => x.h)), wk = S.ashK === "waku", key = wk ? "ashibaW" : "ashiba", pro = !!S.ashPro;
        let Hs = hM + 1, spec0 = `${fmt(a, 1)}㎡${ashL.length > 1 ? "（一番大きい分で共通）" : ""}`;
        if (pro){ if (S.ashA > 0){ a = +S.ashA; spec0 = `面積を手で入力 ${fmt(a, 1)}㎡`; } if (S.ashH > 0){ Hs = S.ashH / 1000; } else Hs = hM + (S.ashUp == null ? 1000 : S.ashUp) / 1000; const ad = Math.max(0, +S.ashAdd || 0); if (ad){ a += ad; spec0 += `＋追加${fmt(ad, 1)}㎡ ＝ ${fmt(a, 1)}㎡`; } rows.push({grp: "足場工事", ash: true}); }
        work(key, `足場（${names}${ashL.length > 1 ? " まとめて1回" : ""}）${wk ? "（枠組）" : ""}`, a, "㎡", `${spec0} × ${fmt(workP(key).p)}円`);
        try { if (window.ASH230) window.ASH230(rows, work, a, 0, 0, false, {A: a, L: a / Hs, H: Hs, Hmax: Hs}); } catch(e){} }
    }
    gomiRows();
  }
  if (PT){
    exRows();
    rows.push({name: "処分費", spec: "まとめて", qty: "", cost: S.shobun || 0, fix: {kind: "shobun"}});
    try { if (window.ASH230F) window.ASH230F(rows); } catch(e){}
    const genka = rows.reduce((x, r) => x + (r.cost || 0), 0);
    return {R, rows, genka, mitsu: genka / (1 - S.margin / 100), area: 0, tsubo: 0, nobe: 0, nobeT: 0, wallA: 0, roofA: 0, pt: true, gomi};
  }
  if (RF()){
    const ch = S.ch, PI = partInfo(ch), rmMode = hasRoomFin();
    // 仕上げの単位（scope）：部屋ごとに分けない時は家全体で1つ、分ける時は部屋ごとに1つ
    const scopes = [];
    // CAD-198: rf の二重取り3件。付随物（トイレ・洗面）側で払う床・クロスと重なる分を、標準側から引く量として先に数える。
    // 床（ecu）: 手動トイレの fa（家全体スコープのみ）と、洗面台の部屋の標準仕上げぶん（記録で払う部屋は除く）。
    //   ゾーンのトイレの足元は zoneFinCut／roomStats の zcut 側で引く。
    // クロス（ccW/ccC）: cross が付いたトイレごとに重なる壁・天井ぶん。ゾーンは実在の面だけ（toiletWallOverlap198）、手動は想定式。
    const wallA2of198 = fa => { const wd = 0.91, ln = (fa || 0) / wd; return Math.max(0, 2 * (wd + ln) * 2.4 - 0.78 * 2.03); };
    const cuts198 = {houseFloor: 0, houseW: 0, houseC: 0, roomFloor: {}, roomW: {}, roomC: {}};
    try {
      (S.extras || []).forEach(normEx);
      const toilets198 = (S.extras || []).filter(e => e && e.k === "toilet");
      toilets198.forEach(e => {
        const n2 = Math.max(1, Math.round(e.n || 1)), z = e.zid ? (S.zones || []).find(q => q.id === e.zid) : null;
        if (e.cf && !z) cuts198.houseFloor += (e.fa || 0) * n2;
        if (e.cross){
          if (z){ cuts198.houseW += toiletWallOverlap198(z, ch) * n2; cuts198.houseC += Math.min(e.fa || 0, (z.x1 - z.x0) * (z.y1 - z.y0) / 1e6) * n2; }
          else { cuts198.houseW += wallA2of198(e.fa) * n2; cuts198.houseC += (e.fa || 0) * n2; }
        }
      });
      const msAll198 = roomStats(ch);
      const senRooms198 = new Set();
      (S.extras || []).filter(e => e && e.k === "senmen" && e.cf && e.tx != null).forEach(e => {
        const r = roomAt(e.tx, e.ty); if (!r || senRooms198.has(r.cid)) return; senRooms198.add(r.cid);
        const m = msAll198.find(q => q.cid === r.cid); if (!m) return;
        if (m.tat >= m.area * 0.999) return;   // 床が記録で払われている部屋（cf の既定は mkE 側で付けない形にしてある）
        const amt = Math.max(0, m.area - m.tat - (m.zcut || 0));
        cuts198.houseFloor += amt; cuts198.roomFloor[r.cid] = amt;
      });
      if (rmMode) toilets198.forEach(e => {
        if (!e.cross || !e.zid) return;
        const z = (S.zones || []).find(q => q.id === e.zid); if (!z) return;
        const cx = (z.x0 + z.x1) / 2, cy = (z.y0 + z.y1) / 2;
        let m = msAll198.find(q => cx >= q.bb.x0 && cx <= q.bb.x1 && cy >= q.bb.y0 && cy <= q.bb.y1);
        if (!m){ let bo = 0; msAll198.forEach(q => { const ov = Math.max(0, Math.min(z.x1, q.bb.x1) - Math.max(z.x0, q.bb.x0)) * Math.max(0, Math.min(z.y1, q.bb.y1) - Math.max(z.y0, q.bb.y0)); if (ov > bo){ bo = ov; m = q; } }); }
        if (!m) return;
        cuts198.roomW[m.cid] = (cuts198.roomW[m.cid] || 0) + wallA2of198(e.fa);
        cuts198.roomC[m.cid] = (cuts198.roomC[m.cid] || 0) + (e.fa || 0);
      });
    } catch (e198) { /* 引く量が取れない時は従来どおり引かない */ }
    if (!rmMode){
      const fw0 = S.rfWall, wallN0 = Math.max(0, Math.max(0, per * ch / 1e6 - openArea()) + (fw0 === "none" ? 0 : PI.area) + wallDelta1088(ch));   /* CAD-1088：座上げの部屋の分 */
      scopes.push({label: null, area, wallN: wallN0, ff: S.rfFloor, fw: fw0, fc: S.rfCeil, wm: S.rfWallMat, cm: S.rfCeilMat, ccur: S.rfCeilCur || "board", maw: !!S.rfMawari, tat: tatArea(), zcut: zoneFinCut(), hid: hideFin1111(), nhb: noHaba1116(), ecu: cuts198.houseFloor, ccW: cuts198.houseW, ccC: cuts198.houseC, perOki: per, perHab: (() => { const b958 = per + PI.lenFloor * 2 + (PI.lenFuka || 0); let d958 = 0; try { d958 = roomStats(ch).reduce((a, m) => a + uchiDed958(m), 0); } catch(e){} return Math.max(b958 * 0.5, b958 - d958); })(), uchi958: (() => { try { return roomStats(ch).some(m => uchiDed958(m) > 0); } catch(e){ return false; } })(),   /* CAD-385: ふかし面の足元・天井際も1面分 */ dim: [R.b.w, R.b.h], sd954: (typeof sides954 === "function" && R.b && R.b.x0 != null) ? sides954(R.b) : null, hab: null, jr: () => joistRuns(R.b.w >= R.b.h)});
    } else {
      roomStats(ch).forEach(m => {
        const poly = [[m.bb.x0, m.bb.y0], [m.bb.x1, m.bb.y0], [m.bb.x1, m.bb.y1], [m.bb.x0, m.bb.y1]];
        scopes.push({label: `${roomLbl(m.r)}　${fmt(m.area, 1)}㎡`, cid: m.cid, area: m.area, ca: m.ca, wallN: m.wall, ff: m.f, rp: (m.rr && (m.f !== "none" || (m.rr.yk && Object.keys(m.rr.yk).some(k => m.rr.yk[k]))) && window.RR959) ? RR959.plan(m.rr, m.area) : null,   /* CAD-959：3Dで選んだ床。CAD-965：床は工事なしでも床下だけ選んだ部屋は入れる */ fw: m.w, fc: m.c, wc: m.wc, cl: m.cl, ft: m.ft, tk: m.tk, wm: m.wm || S.rfWallMat, cm: m.cm || S.rfCeilMat, ccur: m.cc || S.rfCeilCur || "board", maw: m.mw ? m.mw === "yes" : !!S.rfMawari, tat: m.tat, zcut: m.zcut || 0, hid: hideFin1111(m.bb), nhb: noHaba1116(m.bb), ecu: cuts198.roomFloor[m.cid] || 0, ccW: cuts198.roomW[m.cid] || 0, ccC: cuts198.roomC[m.cid] || 0, perOki: m.per, perHab: Math.max(0, m.per - uchiDed958(m)), uchi958: uchiDed958(m) > 0, dim: (q => [q.w, q.h])(coreBB951(m)), sd954: sides954(coreBB951(m)), lbl951: roomLbl(m.r), hab: {cut: m.cut, doors: m.doors, bb: m.bb}, jr: () => joistRuns(m.bb.w >= m.bb.h, poly, m.bb)});
        { const rq1033 = (m.rr && m.rr.rect && m.f !== "none" && window.RR959 && RR959.rectA) ? RR959.rectA(m.r, m.rr.rect) : null;   /* CAD-1033：床は一部だけ（四角）。床の量はその広さ・天井と壁は部屋ぜんぶのまま */
          if (rq1033){ const sc9 = scopes[scopes.length - 1]; sc9.ca = m.ca || m.area; sc9.area = rq1033.a; sc9.rp = RR959.plan(m.rr, rq1033.a); sc9.tat = 0; sc9.zcut = 0; sc9.ecu = 0; sc9.perOki = 2 * (rq1033.w + rq1033.h);   /* CAD-1124：ほかの部屋と同じ mm にそろえる（/1000 で m になっていて、置き床の壁際の材が1本しか出なかった） */ sc9.dim = [rq1033.w, rq1033.h]; sc9.jr = () => joistRuns(rq1033.w >= rq1033.h, rq1033.poly, rq1033.bb); sc9.label += `（床は一部 ${fmt(rq1033.a, 1)}㎡）`; } }
      });
    }
    const wc831 = (typeof wcCuts831 === "function") ? wcCuts831(ch) : { cutW: {}, cutC: {}, tw: 0, tc: 0, items: [] };   /* CAD-831 */
    const wallN = scopes.reduce((x, sc) => x + sc.wallN, 0);
    const car = scopes.some(sc => (sc.rp && sc.rp.car) || sc.ff === "base" || sc.ff === "frame" || sc.ff === "joist" || sc.ff === "strip" || sc.ff === "tat" || sc.ff === "new" || sc.ff === "oki" || sc.fw === "board" || sc.fw === "base" || sc.fc === "board" || sc.fc === "frame" || sc.fc === "base" || (sc.fc === "fin" && CPANEL959[sc.cm]));
    const scMaterials = sc => {
      const {area: a0, fw, fc} = sc, ff = sc.rp && !sc.rp.legacy ? "" : sc.ff;   /* CAD-959：3Dで選んだ床は RR959.mat で拾う */
      /* CAD-241 床の根太（翔伍さん確認済み・2026-11-14）
         部屋寸法＝芯芯。柱面＝芯芯−柱(105)。リフォームは土台に差し込めないので根太の長さは部屋の内内（柱面）。
         大引は4mで収まる向きに@910で通す（標準は長手。S.obikiDir="short"で短手）。根太は大引と直交・@303（和室で断熱材が455用なら S.joistP=455）。
         根太は加工しないので長さは気にしない。根太の端は「受け」45×105（土台に打つ）の上に載る。受けは大引と同じ向きの壁際2本（S.joistUke===false で無し）。
         材は標準45×45（S.joistSec="60" で45×60）。 */
      const joistFrame = (sc2, js, label) => {
        const PIL = +S.pil || 105, P = S.joistP === 455 ? 455 : 303, dim = sc2.dim;
        if (!(dim && dim[0] > 0 && dim[1] > 0)){
          const nn = Math.ceil(sc2.area / (P / 1000) / 4 * 1.05);
          lum("taruki", label, 45, js, Array(nn).fill(4000), `45×${js}・@${P}・床 ${fmt(sc2.area, 1)}㎡（寸法が取れない部屋は面積から概算）`, false);
          return;
        }
        const wf = dim[0] - PIL, hf = dim[1] - PIL, lo = Math.max(wf, hf), sh = Math.min(wf, hf);
        let along = S.obikiDir === "short" ? sh : lo, across = S.obikiDir === "short" ? lo : sh;
        if (along > 4000 && across <= 4000){ const t = along; along = across; across = t; }
        const n = Math.max(0, Math.ceil(along / P) - 1);
        if (n > 0) lum("taruki", label, 45, js, Array(n).fill(across), `45×${js}・@${P}・${n}本×${fmt(across)}mm（受けの上に載る・大引と直交）`, false);
        if (S.joistUke !== false) lum("mabashira", "床 根太受け", 45, 105, [along, along], `45×105・土台に打つ・${fmt(along)}mm×2（大引と同じ向きの壁際）`, false);
      };
      if (sc.rp && window.RR959) RR959.mat(sc, {lum, sheet, rows, ap, simplePrice, joistFrame, work, fmt});
      if (sc.wc && window.WC1034) WC1034.mat(sc, {lum, work, fmt});   /* CAD-1034：壁を間柱からやり直す時の間柱 */
      if (ff === "frame" || ff === "new"){
        const JR = sc.jr();
        lum("obiki", "大引", 105, 105, JR.raw.map(L => L - (+S.pil || 105) + 30), "105角・910間隔", false);   /* CAD-1186（翔伍 12/16）：大引は105角が基本 */   /* CAD-390：柱面間＋大入れ両端30（相手は柱・柱幅は S.pil） */
        { const p = simplePrice("鋼製束"); rows.push({name: "鋼製束", spec: "910間隔", qty: `${JR.posts}本`, ...ap(p, JR.posts), fix: {kind: "simple", cat: "鋼製束", name: "鋼製束"}}); }
        sheet("構造用合板", 28, "床合板 28mm", 910, 1820, Math.ceil(a0 / 1.6562 * 1.05), `床 ${fmt(a0, 1)}㎡`);
      }
      if (ff === "oki") okiRows(a0, sc.perOki, (sc.rp && sc.rp.ok) || (sc.label == null ? S.ok1124 : null) || null, sc.dim && sc.dim[0] > 0 ? [sc.dim[0] - (+S.pil || 105), sc.dim[1] - (+S.pil || 105)] : null, sc.rp ? (sc.rp.fa === "tatami" ? "tatami" : sc.rp.ft) : "");   /* CAD-1124・1130 */
      if (ff === "base") sheet("構造用合板", S.rfFloorBaseT || 12, `床 下地合板 ${S.rfFloorBaseT || 12}mm（上張り）`, 910, 1820, Math.ceil(a0 / 1.6562 * 1.05), `床 ${fmt(a0, 1)}㎡`);

if (ff === "joist"){ const js = jsB840(); joistFrame(sc, js, "床根太"); sheet("構造用合板", 12, "床 下地合板 12mm（根太の上）", 910, 1820, Math.ceil(a0 / 1.6562 * 1.05), `床 ${fmt(a0, 1)}㎡`); }
if (ff === "strip") sheet("構造用合板", 12, "床 下地合板 12mm（はがして張替え）", 910, 1820, Math.ceil(a0 / 1.6562 * 1.05), `床 ${fmt(a0, 1)}㎡`);

if (ff === "tat"){ joistFrame(sc, 45, "床 高さ合わせ 根太（畳との厚み差）"); sheet("構造用合板", 12, "床 下地合板 12mm（畳から床へ）", 910, 1820, Math.ceil(a0 / 1.6562 * 1.05), `床 ${fmt(a0, 1)}㎡`); }
      if (fc === "frame") tenjo(sc.ca || a0, "", sc.dim ? sc.dim[0] : 0, sc.dim ? sc.dim[1] : 0, sc.dim ? tjKata951(sc.lbl951, sc.dim[0], sc.dim[1], sc.sd954) : null, sc.sd954);
      const [wc, wt] = gbParse(S.gbW), [cc, ct] = gbParse(S.gbC), gs = 1820;   /* CAD-1186（翔伍 12/16「リフォームは壁を基本6尺」）：リフォームの壁は3×6を継いで貼る（枚数は面積から） */
      if (fw === "board" || fw === "base") sheet(wc, wt, `壁 ${S.gbW}（3×6）`, 910, gs, Math.ceil(sc.wallN / 1.6562 * 1.05), `壁 ${fmt(sc.wallN, 1)}㎡（窓・ドアを引いた）`);
      if (sc.cm === "lami" && fc !== "none") sheet("ラミテン", S.lamiT || 5.5, `天井 ラミテン ${S.lamiT || 5.5}mm（3×6）`, 910, 1820, Math.ceil((sc.ca || a0) / 1.6562 * 1.05), `天井 ${fmt(sc.ca || a0, 1)}㎡`);
      if ((fc === "board" || fc === "frame" || fc === "base") && !(CPANEL959[sc.cm] && fc !== "base")) sheet(cc, ct, `天井 ${S.gbC}（3×6）`, 910, 1820, Math.ceil((sc.ca || a0) / 1.6562 * 1.05), `天井 ${fmt(sc.ca || a0, 1)}㎡`);
    };
    const scDan = (sc0, hdr) => {
      const sc = sc0.rp && !sc0.rp.legacy ? Object.assign({}, sc0, {ff: sc0.rp.dan ? "frame" : ""}) : sc0;   /* CAD-959 */
      const w1034 = !S.danW && sc.fw === "board" && window.WC1034 && WC1034.danOn(sc0);   /* CAD-1034：部屋の壁で「断熱から」を選んだ時（家ぜんぶの壁断熱がオフでも、その部屋は入れる） */
      if (!((S.danF && (sc.ff === "frame" || sc.ff === "new" || sc.ff === "oki")) || (S.danW && sc.fw === "board") || (S.danC && (sc.fc === "board" || sc.fc === "frame")) || w1034)) return;
      if (hdr) grp("断熱材");
      if (sc.ff === "frame" || sc.ff === "new" || sc.ff === "oki") dan("danF", "断熱 床", sc.area);
      if (sc.fw === "board") dan("danW", "断熱 壁", sc.wallN);
      if (w1034 && sc.wallN > 0){ const pr34 = danPrice266("danW"), a34 = sc.wallN; rows.push({name: danName266("danW", "断熱 壁") + "（入れ替え）", spec: `${fmt(a34, 1)}㎡ ＋5%＝${fmt(a34 * 1.05, 1)}㎡ × ${fmt(pr34.p)}円`, qty: "", cost: pr34.p * a34 * 1.05, avg: pr34.avg, miss: !pr34.p, fix: {kind: "work", key: "danW"}, q: a34 * 1.05}); }
      if (sc.fc === "board" || sc.fc === "frame") dan("danC", "断熱 天井", sc.ca || sc.area);
    };
    const scDemo = sc => {
      const rp9 = sc.rp && !sc.rp.legacy ? sc.rp : null;   /* CAD-959：3Dで選んだ床は、はがす所だけ解体 */
      const flA = rp9 ? rp9.demoA * sc.area : (sc.ff === "frame" || sc.ff === "joist" || sc.ff === "strip" || (sc.ff === "oki" && !(sc.rp && sc.rp.now === "doma"))) ? sc.area : 0,   /* CAD-1124：土間の上に置き床を作る時は、はがす床が無い（解体に入れない） */ fl = flA > 0, wl = sc.fw === "board", cl = sc.fc === "board" || sc.fc === "frame";
      const demo = flA + (wl ? sc.wallN : 0) + (cl ? (sc.ca || sc.area) : 0);   /* CAD-1033：天井は部屋ぜんぶ（床が一部だけの時も） */
      if (demo > 0){ work("kaitai", "解体", demo, "㎡", `${fmt(demo, 1)}㎡（${[fl ? "床" : "", wl ? "壁" : "", cl ? "天井" : ""].filter(Boolean).join("・")}）`); if (fl) addS("floor", flA); if (wl) addS("wall", sc.wallN); if (cl){ const ca9 = sc.ca || sc.area; if (sc.ccur === "lami") addG("wood", ca9 * 0.04, ca9 * 10); else addS("ceil", ca9); } }
      if (rp9 ? rp9.tatTear : sc.ff === "tat"){ const nT = Math.ceil(jo958(sc.area)); work("tatamiTear", "畳 撤去・処分", nT, "枚", `${fmt(sc.area, 1)}㎡ ÷ ${fmt(sc.area / jo958(sc.area), 2)}㎡ ＝ ${nT}枚`); }
    };
    const scFloorFin = sc => { const fa = Math.max(0, sc.area - sc.tat - (sc.zcut || 0) - (sc.ecu || 0) - (sc.hid || 0));   /* CAD-1112：階段の下・2階の穴は仕上げを数えない（hid） */
      if (sc.rp && sc.rp.finKind === "tatami"){ const n9 = Math.ceil(jo958(sc.area)); if (n9 > 0) work("tatamiNew", "畳 新調" + (S.tatami958 ? `（${tatSize958()[0]}）` : ""), n9, "帖", `${fmt(sc.area, 1)}㎡ → ${n9}帖`); return; }   /* CAD-959：あとの床が畳 */
      if (sc.rp && !sc.rp.finNew) return;   /* CAD-959：部材の取り替えだけ・工事なし */
      if (sc.ff === "oki" && sc.rp && sc.rp.ok && sc.rp.ok.nf) return;   /* CAD-1124：置き床で「仕上げは張らない（板のまま）」 */
      if (sc.ff !== "none" && fa > 0.05) floorFin(fa, "", sc.ft, tkOk1162(sc.tk, sc.ft)); };   /* CAD-1162：リフォームの部屋で選んだ商品（床の1画面）は、その商品の定価で */   // CAD-192: 土間・浴室ゾーンの足元は仕上げから引く（zo と同じ考え）。CAD-198: 付随物側で払う床（ecu）も引く
    const scHabaki = sc => { if ((sc.rp ? (sc.rp.finNew && sc.rp.finKind !== "tatami") : sc.ff !== "none") || sc.fw !== "none"){ HB.__uchi958 = !!sc.uchi958; habakiMikiri(sc.perHab, 1, sc.hab, sc.nhb || 0); HB.__uchi958 = false; } };
    const scMawari = sc => { if (sc.maw && sc.fc !== "none") maw1127(sc.perHab / 1000, `天井のまわり${sc.uchi958 ? "（内々）" : ""}`); };
    const scCloth = sc => {
const WM221 = {paint: ["wallPaint", "壁 塗装"], diato: ["wallDiato", "壁 珪藻土（塗り）"], shikkui: ["wallShikkui", "壁 漆喰（塗り）"], juraku: ["wallJuraku", "壁 聚楽（塗り）"], seni: ["wallSeni", "壁 繊維壁（砂壁）"], ita: ["wallIta", "壁 板張り（羽目板）"], kesho: ["wallKesho", "壁 化粧合板"]};   /* CAD-221: 左官3種を壁の仕上げ材に追加（工事区分は従来の壁仕上げと同じ） */
const wm = WM221[sc.wm] ? sc.wm : "", cm = sc.cm === "paint" ? "paint" : CPANEL959[sc.cm] ? sc.cm : "";
const wCut = sc.cid != null ? (wc831.cutW[sc.cid] || 0) : wc831.tw, cCut = sc.cid != null ? (wc831.cutC[sc.cid] || 0) : wc831.tc;   /* CAD-831：カタログで選んだ壁・天井は、ここ（クロス・塗装・左官）から引く */
const wA = sc.fw !== "none" ? Math.max(0, sc.wallN - wCut) : 0, cA = sc.fc !== "none" ? Math.max(0, (sc.ca || sc.area) - cCut) : 0;
if (wm && wA > 0){ work(WM221[wm][0], WM221[wm][1], wA, "㎡"); if ((wm === "diato" || wm === "shikkui" || wm === "juraku") && S.rfSakanBase !== false) work("wallShitaji", "壁 左官 下地調整", wA, "㎡"); }   /* CAD-221: 左官は下地調整（ボード下地前提）を付け外しできる */
if (cm === "paint" && cA > 0) work("ceilPaint", "天井 塗装", cA, "㎡");
if (CM959[cm] && cA > 0) work(CM959[cm][0], CM959[cm][1], cA, "㎡");   /* CAD-959 */
const cl = (wm ? 0 : wA) + (cm ? 0 : cA);
let clNew = ((sc.fw === "board" || sc.fw === "base" || sc.fw === "fin") && !wm ? Math.max(0, sc.wallN - wCut) : 0) + ((sc.fc === "board" || sc.fc === "frame" || sc.fc === "base" || sc.fc === "fin") && !cm ? Math.max(0, (sc.ca || sc.area) - cCut) : 0), clOld = Math.max(0, cl - clNew);
// CAD-198: トイレの「壁・天井クロス張替え」と重なる分を、こちらのクロスから引く（張替え側から先に引く）
const cut198 = Math.min((wm ? 0 : (sc.ccW || 0)) + (cm ? 0 : (sc.ccC || 0)), cl);
if (cut198 > 0){ const fo198 = Math.min(clOld, cut198); clOld -= fo198; clNew = Math.max(0, clNew - (cut198 - fo198)); }
      if (clNew > 0) work("clothNew", "クロス 新規（新しいボード）", clNew, "㎡");
      if (clOld > 0) work("cloth", "クロス 張替え（剥がし込み）", clOld, "㎡");
      wcRows831(wc831, rows, workP, sc.cid != null ? sc.cid : null);   /* CAD-831：この部屋（全体の時は全部）のカタログの壁・天井 */
    };
    if (!rmMode){
      const sc = scopes[0];
      grp("材料"); scMaterials(sc); scDan(sc, true);
      grp("工事"); scDemo(sc); scFloorFin(sc);
      if (HB.__floorRows) HB.__floorRows(floorFin); if (HB.__trimRows) HB.__trimRows(work); tatamiRows(); tenkenRows(); HB.__sheetFx = sheet; HB.__rows1074 = rows; HB.__workP1074 = workP; fxRows(work, sheet);
      scHabaki(sc);
      partNewRows(ch);
      scMawari(sc);
      scCloth(sc);
    } else {
      scopes.forEach(sc => {
        const i0 = rows.length; grp(sc.label);
        scMaterials(sc); scDan(sc, false); scDemo(sc); scFloorFin(sc); scHabaki(sc); scMawari(sc); scCloth(sc);
        if (rows.length === i0 + 1) rows.pop();
      });
      grp("共通（部屋ごとに分けない工事）");
      if (HB.__floorRows) HB.__floorRows(floorFin); if (HB.__trimRows) HB.__trimRows(work); tatamiRows(); tenkenRows(); HB.__sheetFx = sheet; HB.__rows1074 = rows; HB.__workP1074 = workP; fxRows(work, sheet);
      partNewRows(ch);
    }
    sash();
    if (car || S.ninkuN){
      // 工事の中身ごとに手間を積み上げる（ユーザーが坪あたりの人工を入れていれば、そちらを使う）
      const wR = workP("ninkuR"), pm = {};
      const addP = (n, v) => { if (v > 0) pm[n] = (pm[n] || 0) + v; };
      scopes.forEach(sc => {
        if (sc.rp && !sc.rp.legacy) sc.rp.nin.forEach(x => addP(x[0], x[1])); else if (sc.ff === "frame") addP("床組", sc.area * 0.12); else if (sc.ff === "oki") addP("置き床", (window.OK1124 && sc.rp && sc.rp.ok) ? OK1124.nin(sc.rp.ok, sc.area) : sc.area * 0.07);   /* CAD-1124：組み方ごとの「1日で組める広さ」 */ else if (sc.ff === "base") addP("床上張り", sc.area * 0.04); else if (sc.ff === "joist") addP("床組（根太）", sc.area * 0.06); else if (sc.ff === "strip") addP("床下地合板", sc.area * 0.03); else if (sc.ff === "tat") addP("床下地合板", sc.area * 0.03); else if (sc.ff === "new") addP("床組", sc.area * 0.12);
        if (sc.fw === "board" || sc.fw === "base") addP("壁ボード", sc.wallN * 0.05);
        if (sc.fc === "frame" && S.ceilFrame !== "lgs") addP("天井下地から", (sc.ca || sc.area) * 0.10); else if (sc.fc === "board" || sc.fc === "base" || (sc.fc === "fin" && CPANEL959[sc.cm])) addP("天井ボード", (sc.ca || sc.area) * 0.06);
      });
      const parts = Object.keys(pm).map(k => [k, pm[k]]);
      parts.push(["段取り・枠まわり", 0.5]);
      const byScope = Math.max(1, Math.ceil(parts.reduce((a, x) => a + x[1], 0) * 2) / 2);
      const nk = S.ninkuN ? {n: S.ninkuN, avg: false, how: ""} : !wR.avg ? {n: Math.max(1, Math.ceil(tsubo * wR.p * 2) / 2), avg: false, how: `（坪${fmt(wR.p, 1)}人工で計算）`} : {n: byScope, avg: true, how: `（${parts.map(x => `${x[0]}${fmt(x[1], 1)}`).join("・")}）`};
      const np1 = workP("ninku");
      rows.push({name: "大工手間", spec: `${fmt(nk.n, 1)}人工 × ${fmt(np1.p)}円${nk.how}`, qty: "", cost: nk.n * np1.p, avg: nk.avg, fix: {kind: "ninku"}});
    }
    exRows();
    bisouRow(area);
    rows.push({name: "処分費（ほか）", spec: "まとめて", qty: "", cost: S.shobun || 0, fix: {kind: "shobun"}});
    if (HB.__wlRows) HB.__wlRows({grp, work});
    try { if (window.ASH230F) window.ASH230F(rows); } catch(e){}
    const genka = rows.reduce((x, r) => x + (r.cost || 0), 0);
    return {R, rows, genka, mitsu: genka / (1 - S.margin / 100), area, tsubo, nobe: area, nobeT: tsubo, wallA: wallN, roofA: 0, Lc, Hk, kata, two: false, rf: true, gomi};
  }
  // 柱・間柱（階ごと）
  const corners = S.edges.length; const F6 = framePos(); let colsEach = F6.frameN, studsPer = F6.studN, studThick = F6.thick, studThin = F6.thin;
  // CAD-161: 開口まわりの短い間柱の長さ（階ごとに出し直す。2階の床の立ち上がりは Lc2 と同じ 40）
  /* CAD-998（翔伍 12/08「2階の窓のまぐさ上の短い間柱の見積の長さが、1階の天井高・ふところで出ている」）：
     2階は2階の窓（2階の framePos）を、2階の天井高 ch2・ふところ fuko2 で（立体 kt980 の zb と同じ：ふところは最低40） */
  const F62x998 = (two && Array.isArray(S.fl) && S.fl.length > 1) ? (() => { try { return withFloor416(2, () => framePos()); } catch(e){ return F6; } })() : F6;
  const fk998 = f => f === 2 ? (S.fuko2 != null ? +S.fuko2 : (+S.fuko || 100)) : (+S.fuko || 100);
  const opLens161 = f => {
    const th = [], tn = [];
    ((f === 2 ? F62x998 : F6).opStuds || []).forEach(p => {
      const L = p.seg === "side" ? p.len : p.seg === "dn" ? (f === 2 ? 40 : (+S.dfl || 40)) + p.sill : (f === 2 ? (+S.ch2 || 2400) : (+S.ch || 2400)) + Math.max(fk998(f), 40) - p.sill - p.h;   /* CAD-222: seg "side"＝枠の真横の間柱（まぐさ〜床、長さは p.len のまま） */
      if (L > 0) (p.thick ? th : tn).push(Math.round(L));
    });
    return {th, tn};
  };
  const op1161 = opLens161(1), op2161 = opLens161(2);
  const opNote161 = (op1161.th.length + op1161.tn.length + op2161.th.length + op2161.tn.length) ? "・開口の上下含む" : "";

  // 小屋
  const beams = (typeof koyaPos985 === "function") ? koyaPos985(D, S.hariP).length : Math.max(0, Math.ceil(D / S.hariP - 1e-9) - 1), rowsB = beams + 2;   /* CAD-985：910の格子に1,820以内ごと（小屋伏図・立体と同じ本数） */
  const tsuka = {}, moyaNeeds = [];
  const K985 = (() => { try { const k = window.KOYA985 ? KOYA985.calc() : null; return k && k.ok ? k : null; } catch(e){ return null; } })();
  let ridgeLen = 0;
  if (yose){
    ms.forEach(m => {
      if (m.top) return;
      const x = Math.min(m.x, W - m.x), lenL = D - 2 * x + 2 * 0, lenS = W - 2 * x;
      if (m.x > W / 2) return;                         // 片側で両側ぶん数える
      const upI = R.iri && x >= R.ia, LgI = D - 2 * R.ia + 600;   /* CAD-446：入母屋の上（切妻の所）は、母屋が妻の外まで通る（妻の外へ300ずつ）。短い辺の母屋は無い */
      (upI ? [LgI, LgI] : [lenL, lenL, lenS, lenS]).forEach(L => { if (L > 300){ moyaNeeds.push(L + 200); const c = Math.ceil(L / S.hariP) + 1; if (m.L > 0){ const k = Math.round(m.L); tsuka[k] = (tsuka[k] || 0) + c; } } });
    });
    ridgeLen = R.iri ? D - 2 * R.ia + 600 : Math.max(0, D - W);
    const top = ms.find(m => m.top);
    if (ridgeLen > 0){ moyaNeeds.push(ridgeLen + 400); if (top.L > 0){ const k = Math.round(top.L); tsuka[k] = (tsuka[k] || 0) + Math.ceil(ridgeLen / S.hariP) + 1; } }
    else if (top.L > 0){ const k = Math.round(top.L); tsuka[k] = (tsuka[k] || 0) + 1; }
    /* CAD-985：寄棟の小屋束は、母屋・棟木と小屋梁・飛び梁の交わる所を1本ずつ（小屋伏図・立体と同じ。角の束を辺ごとに2回数えない）。入母屋は今まで通り */
    if (K985 && !R.iri){ Object.keys(tsuka).forEach(k => delete tsuka[k]); K985.tsuka.forEach(t => { const L = KOYA985.lenOf(R, t); if (L > 0){ const k = Math.round(L); tsuka[k] = (tsuka[k] || 0) + 1; } }); }
  } else {
    /* CAD-1208：切妻・片流れの小屋束も、母屋と小屋梁の交わる所を1本ずつ（小屋伏図・立体と同じ KOYA985）。四角でない家（L字など）で、家の外の分まで数えていた */
    if (K985) K985.tsuka.forEach(t => { const L = KOYA985.lenOf(R, t); if (L > 0){ const k = Math.round(L); tsuka[k] = (tsuka[k] || 0) + 1; } });
    else ms.forEach(m => { if (m.L >= 30){ const k = Math.round(m.L); tsuka[k] = (tsuka[k] || 0) + rowsB; } });   /* CAD-1209：30 より短い束は立てない（母屋を梁に直接乗せる） */
    const moyaLen = D + kerA + kerB; ms.forEach(() => moyaNeeds.push(moyaLen));
  }
  const runs = kata ? [W + nokiA + nokiB] : R.mune ? [R.mp + nokiA, W - R.mp + nokiB] : [W / 2 + nokiA, W / 2 + nokiB];
  const planA = yose ? (W + 2 * S.noki) * (D + 2 * S.noki) : (D + kerA + kerB) * runs.reduce((a, b) => a + b, 0);
  const r973z = (() => { try { const q = window.ROOF973 && ROOF973.live && ROOF973.live(); return q && q.ok ? q : null; } catch(e){ return null; } })();   /* CAD-974：屋根の画面①で作った形があれば、その面積（勾配の伸び込み） */
  const roofA = r973z ? r973z.tot.area : planA * n / 1e6;
  let taruNeeds;
  if (yose){ const total = roofA * 1e6 / S.taruP; taruNeeds = Array(Math.ceil(total / 3800)).fill(4000); }
  else { const taruN = Math.floor((D + kerA + kerB) / S.taruP) + 1; taruNeeds = runs.flatMap(r => Array(taruN).fill(r * n)); }
  const hafu = [];
  if (!yose) runs.forEach(r => { if (kerA > 0) hafu.push(r * n); if (kerB > 0) hafu.push(r * n); });
  if (R.iri) for (let i = 0; i < 4; i++) hafu.push((W / 2 - R.ia + 300) * n);   /* CAD-446：入母屋の妻の破風（両妻×左右） */
  if (!yose && !PT){ // CAD-113: 欠け側の妻の破風（項目23）
    const P = pts(), B = bbox();
    for (let i = 0; i < S.edges.length; i++){ const e = S.edges[i], a = P[i], c = P[(i + 1) % P.length];
      if (!R.spanY && (e.d === "R" || e.d === "L")){ const my = (a[1] + c[1]) / 2; if (my > B.y0 + 1 && my < B.y1 - 1) hafu.push(e.v * n); }
      else if (R.spanY && (e.d === "D" || e.d === "U")){ const mx = (a[0] + c[0]) / 2; if (mx > B.x0 + 1 && mx < B.x1 - 1) hafu.push(e.v * n); }
      else if (e.d === "A") hafu.push(e.v * n);   /* CAD-784：斜めの辺は屋根の端も斜めになるので、本当の長さで破風板を見込む（足りないより余る方） */
    }
  }
  const eaveLen = yose ? 2 * (W + D + 4 * S.noki) : kata ? (D + kerA + kerB) * ((nokiA > 0) + (nokiB > 0)) : (D + kerA + kerB) * ((nokiA > 0) + (nokiB > 0));
  const hanakakushi = []; for (let L = eaveLen; L > 0; L -= 3800) hanakakushi.push(Math.min(L, 3800) + 100);
  if (kata && S.parapet && eaveLen < D) hanakakushi.push(D + 100); // パラペットの下側（開けた辺）にも鼻隠し
  const b = R.b, sh = Math.min(b.w, b.h), lg = Math.max(b.w, b.h), JR2 = joistRuns(obikiAlongX264(b)), obiki = JR2.n, tsukaF = JR2.posts;
  /* CAD-264: 床の工法（翔伍の決定 2026-11-15）。剛床＝大引＋小つなぎの田の字（どちらも105角・芯々910ピッチ）、床合板24mm、鋼製束は格子の交点。
     根太工法＝大引は一方向だけ、根太は大引と直交に土台の外面まで（線分＋105）、根太受けは新築・増築では拾わない。 */
  const FKO264 = S.floorKoho === "neda" ? "neda" : "goushou", banT264 = FKO264 === "neda" ? 12 : (String(S.plyG) === "28" ? 28 : 24);   /* CAD-987：根太の上の床合板は12（翔伍 12/07「根太の上は12」。新築の根太工法も同じ） */   /* CAD-985：剛床の合板は24が標準、28も選べる（翔伍 12/08） */
  const KOS985 = String(S.koSec || "105"), KOA985 = KOS985 === "90" ? 90 : KOS985 === "45x60" ? 45 : 105, KOB985 = KOS985 === "90" ? 90 : KOS985 === "45x60" ? 60 : 105, KOT985 = KOS985 === "45x60" ? "45×60（60の面を上・天は大引とそろえる）" : KOA985 + "角";   /* CAD-985：小つなぎ 105角が標準・90角・45×60 */
  let koNeeds264 = [], gridPosts264 = JR2.posts, gridPostsEx264 = 0; const nedaNeeds264 = [];
  if (wood && FKO264 === "goushou"){
    const alongX264 = obikiAlongX264(b), A264 = gridLines264(alongX264, 910), B264 = gridLines264(!alongX264, 910);
    gridPosts264 = 0;
    const EX264 = kisoEx264(A264, B264, alongX264);
    B264.lines.forEach(L264 => L264.segs.forEach(sg => {
      const cuts = A264.pos.filter(p => p > sg[0] + 1 && p < sg[1] - 1);
      const pp = [sg[0], ...cuts, sg[1]];
      for (let i = 0; i + 1 < pp.length; i++){ const len = pp[i + 1] - pp[i] - 105; if (len > 100) koNeeds264.push(Math.round(len)); }
      { const onK = cuts.filter(p => kisoOn264(EX264, p, L264.c)).length; gridPosts264 += cuts.length - onK; gridPostsEx264 += onK; }
    }));
  }
  if (wood && FKO264 === "neda"){
    const B264 = gridLines264(!obikiAlongX264(b), S.joistP === 455 ? 455 : 303);
    B264.lines.forEach(L264 => L264.segs.forEach(sg => nedaNeeds264.push(Math.round(sg[1] - sg[0] + 105))));
  }
  /* CAD-775（Fable）：基礎・土台・大引・束は、骨組みの正本（KOZO）が「壁の下の基礎」と「基礎で囲まれた1ます」から決めた物で数える。
     大引は1ますごとに土台から土台まで（4m以内・継がない向き）。浴室と土間には入れない。決められない家（斜めの壁など）は今まで通り */
  const KF775 = (() => { try { return (window.KOZO && KOZO.floorLumber) ? KOZO.floorLumber() : null; } catch(e){ return null; } })();
  if (KF775 && wood){ koNeeds264 = FKO264 === "goushou" ? KF775.ko : []; gridPosts264 = KF775.tsuka; gridPostsEx264 = 0; nedaNeeds264.length = 0; if (FKO264 === "neda") KF775.neda.forEach(v => nedaNeeds264.push(v)); }
  let wallLen = 0; S.edges.forEach((e, i) => { if (i !== S.house && i !== S.noWall) wallLen += e.v; });
  let wallA = wallLen * (Hk + 105) / 1e6, gableA = 0;
  if (isRect() && !yose){ const gable = kata ? W * W * t / 2 : R.mune ? (R.mp * R.mp + (W - R.mp) * (W - R.mp)) * t / 2 : W * (W / 2 * t) / 2; [kerA, kerB].forEach(k => { if (k > 0){ wallA += gable / 1e6; gableA += gable / 1e6; } }); }
  if (R.iri){ const gI = (W - 2 * R.ia) * (W / 2 - R.ia) * t / 1e6; wallA += gI; gableA += gI; }   /* CAD-446：入母屋の妻の三角の壁（両側） */
  if (R.mune){ wallA += R.step * D / 1e6; const MW412 = muneWin412(); if (MW412.n) wallA -= MW412.n * MW412.w * MW412.h / 1e6; }   /* CAD-412：高窓の分は外壁から引く */
  let paraEffH = 0;
  if (kata && S.parapet){ paraEffH = Math.max(S.paraH || 1350, Math.round(R.topRise) + 300); wallA += (D + 2 * W) * paraEffH / 1e6; }
  GY.forEach(g => { wallA += (2 * g.d * g.H1 + g.d * g.d * g.t2) / 1e6; });
  const opA = openArea();
  let wallNet = Math.max(0, wallA - opA), gaiSfx = "";
  if (S.gaiMode === "pick"){
    const h1 = two ? Hd + 105 : Hk + 105, h2 = two ? Hk - Hd : 0;
    let a = 0, o = 0, n = 0, tot = 0;
    S.edges.forEach((e, i) => { if (i === S.house) return;
      [1, 2].forEach(f => { if (f === 2 && !two) return; tot++; if (S.gaiFace && S.gaiFace[i + "-" + f] === false) return; n++; a += e.v * (f === 1 ? h1 : h2) / 1e6;
        o += S.sashes.filter(q => q.wall === i && (q.fl || 1) === f).reduce((x, q) => x + opW308(q) * q.h * q.n, 0) / 1e6;   /* CAD-308：片引き（戸袋あり）は開口の半分だけ引く */ }); });
    if (S.gaiGable) a += gableA;
    wallNet = Math.max(0, a - o); gaiSfx = `（${n}/${tot}面）`;
  }
  const opF = f => S.sashes.filter(s => (s.fl || 1) === f).reduce((a, s) => a + opW308(s) * s.h * s.n, 0) / 1e6;   /* CAD-308：片引き（戸袋あり）は開口の半分だけ引く */
  const perI = S.noWall >= 0 && S.edges[S.noWall] ? per - S.edges[S.noWall].v : per;   // CAD-121: 開放辺の内側に壁はないので内壁ボード・断熱の周長から除く
  const PI1 = partInfo(S.ch);
  /* CAD-1009：合算中（1階に2階の間仕切りを足した状態）でも、間仕切りの壁の面積は階ごとに分ける（前は2階の間仕切りも1階の天井高で1階の壁に入っていた）。
     2階の間仕切りは印 fl2（mergeUpperFloor）。2階の分は2階の天井高・2階の窓（ドアの穴）で数える。合計はほぼ同じ（天井高が同じなら同じ） */
  const PS1009 = (two && (S.parts2D || []).some(q => q && q.fl2)) ? (() => { const allP = S.parts2D, allS = S.sashes; try { S.parts2D = allP.filter(q => !q.fl2); const a1 = partInfo(S.ch).area; S.parts2D = allP.filter(q => q.fl2); S.sashes = (allS || []).filter(sa => sa.fl === 2); const a2 = partInfo(S.ch2).area; return {a1, a2}; } catch(e){ return null; } finally { S.parts2D = allP; S.sashes = allS; } })() : null;
  const d1088 = f => { try { const bc = f === 2 ? (+S.ch2 || +S.ch || 2400) : (+S.ch || 2400); return two ? withFloor416(f, () => wallDelta1088(bc)) : wallDelta1088(bc); } catch(e){ return 0; } };   /* CAD-1088：部屋ごとの天井の高さ・座上げの分だけ、内壁の面積を増減 */
  const inner1 = Math.max(0, Math.max(0, perI * S.ch / 1e6 - opF(1)) + (PS1009 ? PS1009.a1 : PI1.area) + d1088(1)), inner2 = two ? Math.max(0, Math.max(0, perI * S.ch2 / 1e6 - opF(2)) + (PS1009 ? PS1009.a2 : 0) + d1088(2)) : 0;
  const topGL = Hk + R.topRise + 60 * n + 105 + S.kiso;
  let ashibaA = (wallLen + 2000) * (topGL + 1000) / 1e6, ashG = {L: wallLen, runs: 0, hh: topGL, full: true};
  if (S.gaiMode === "pick"){   // 選んだ面だけに足場を組む：長さは選んだ面＋端の分、高さは2階を張るなら全体・1階だけなら1階分
    const nE = S.edges.length, on = (i, f) => i !== S.house && !(S.gaiFace && S.gaiFace[i + "-" + f] === false), sel = i => on(i, 1) || (two && on(i, 2));
    let L = 0, runs = 0, any2 = false; S.edges.forEach((e, i) => { if (!sel(i)) return; L += e.v; if (!sel((i + nE - 1) % nE)) runs++; if (two && on(i, 2)) any2 = true; });
    const hh = two && !any2 ? Hd + 105 + S.kiso : topGL;
    ashibaA = L > 0 ? (L + 2000 * Math.max(1, runs)) * (hh + 1000) / 1e6 : 0; ashG = {L, runs, hh, full: false};
  }
  const sujiN = (S.tr === "suji" && S.sujiN != null) ? S.sujiN * F : (() => { try { const w1 = wallSegs406(1); if (w1.segs.length) return w1.n + (F > 1 ? wallSegs406(2).n : 0); } catch(e){} return sujiAuto() * F; })(), sujiL = Math.hypot(910, Lc);   /* CAD-409.1：1階と2階を別々に */

  grp("木材");
  { const dp987 = KF775 && KF775.dodaiPcs987 && KF775.dodaiPcs987.length ? KF775.dodaiPcs987 : null;   /* CAD-987：土台の長さは基礎伏図・立体と同じ継ぎ目（柱の真下を避ける）から */
    lum("dodai", "土台", 105, 105, dp987 || jtA(KF775 ? lensD.concat(KF775.dodaiInt) : lensD, 150), ((KF775 && KF775.dodaiInt.length) ? "105角・外まわりと内部の基礎の上" : "105角") + (dp987 && dp987.nj ? `・継手${dp987.nj}か所（柱の真下を避け、柱の芯から350）` : ""), true); }
  if (wood) lum("obiki", "大引", 105, 105, KF775 ? KF775.obiki : JR2.raw.map(L => L - DODAI390 + 30), KF775 ? "105角・910間隔・土台から土台まで（継がない）" + (KF775.obikiUke ? `・間仕切りの柱の下の受け${KF775.obikiUke}本（大引と大引の間）` : "") : "105角・910間隔", true);   /* CAD-390：土台の内面間＋大入れ両端30。従来の芯々＋100では土台の内側に入らなかった */
  if (wood && FKO264 === "goushou" && koNeeds264.length) lum("obiki", "小つなぎ", KOA985, KOB985, koNeeds264, KOT985 + "・大引と大引の間・910ピッチ", false);
  if (wood && FKO264 === "neda" && nedaNeeds264.length) lum("taruki", "床根太", 45, jsB840(), nedaNeeds264, `45×${jsB840()}・@${S.joistP === 455 ? 455 : 303}・土台の外面まで`, false);
  if (two){
    lum("hashira", "通し柱", 105, 105, Array(corners).fill(Lc + S.dosa + Lc2 + 120), `105角・長さ${fmt(Lc + S.dosa + Lc2)}`, true);
    lum("hashira", "1階 管柱", 105, 105, Array(colsEach - corners).fill(Lc + 120), `105角・長さ${fmt(Lc)}`, true);
    /* CAD-458：2階の間取りがある時は、2階の柱は2階の配置から数える（今までは1階と同じ本数） */
    const F62 = F62x998;   /* CAD-998：上で1回だけ出した2階の配置。CAD-1006：2階の間柱の本数も2階の配置から（前は1階の本数のまま） */
    lum("hashira", "2階 管柱", 105, 105, Array(Math.max(0, (F62.frameN || colsEach) - corners)).fill(Lc2 + 120), `105角・長さ${fmt(Lc2)}`, true);
    if (S.mabaKata === "mix" && (studThin > 0 || op1161.tn.length + op2161.tn.length > 0)){ const [ta, tb] = mabaSecP(), [na, nb] = mabaThinP(); lum("mabashira", "間柱", ta, tb, Array(studThick).fill(Lc).concat(Array(F62.thick != null ? F62.thick : studThick).fill(Lc2), op1161.th, op2161.th), `${ta}×${tb}・910の位置（継目）・1〜2階${op1161.th.length + op2161.th.length ? "・開口の上下含む" : ""}`, false); lum("mabashira", "間柱", na, nb, Array(studThin).fill(Lc).concat(Array(F62.thin != null ? F62.thin : studThin).fill(Lc2), op1161.tn, op2161.tn), `${na}×${nb}・455の位置・1〜2階${op1161.tn.length + op2161.tn.length ? "・開口の上下含む" : ""}`, false); }
    else { const [ta, tb] = mabaSecP(); lum("mabashira", "間柱", ta, tb, Array(studsPer).fill(Lc).concat(Array(F62.studN != null ? F62.studN : studsPer).fill(Lc2), op1161.th, op1161.tn, op2161.th, op2161.tn), `${ta}×${tb}・455間隔・1〜2階${opNote161}`, false); }
    try {   /* CAD-1020（翔伍 12/08「見積もりピッタリだと赤くらうから余分としてとっておこう」）：間仕切りのドア・開口の上の短い間柱（立体 CAD-1018 と同じ位置）を余分として拾う */
      const L1020 = [], bb1020 = bbox();
      [1].concat(two ? [2] : []).forEach(fl => { const Fx = withFloor416(fl, framePos) || {}, chx = fl === 2 ? (+S.ch2 || +S.ch || 2400) : (+S.ch || 2400);
        (Fx.runs || []).forEach(r => { if (r.kind !== "p" || r.op) return; const hx = Math.abs(r.ux) > 0.99, hy = Math.abs(r.uy) > 0.99; let ph = 0;
          if (hx || hy){ const s0 = hx ? r.ax : r.ay, sg = hx ? Math.sign(r.ux) : Math.sign(r.uy), o0 = hx ? bb1020.x0 : bb1020.y0; ph = ((sg * (o0 - s0)) % 455 + 455) % 455; }
          (r.ops || []).forEach((o, i) => { const d = (r.opsD || [])[i] || {}, hh = +d.h || 2000, sill = d.sill != null ? +d.sill : (/玄関|勝手口|室内ドア|クローゼット|掃き出し/.test(d.cat || "") ? 0 : Math.max(0, 2030 - hh)), len = chx + 80 - (sill + hh + 45);
            if (len <= 120) return; for (let t = ph; t < r.L; t += 455){ if (t <= o[0] + 50 || t >= o[1] - 50) continue; L1020.push(Math.round(len)); } }); }); });
      if (L1020.length){ const [ta, tb] = mabaSecP(); lum("mabashira", "間柱（ドア・開口の上の短い物・余分）", ta, tb, L1020, `${ta}×${tb}・${L1020.length}本（${fmt(Math.min.apply(null, L1020))}〜${fmt(Math.max.apply(null, L1020))}）・間仕切りの開口の上`, false); }
    } catch(e){}
  } else {
    lum("hashira", "柱", 105, 105, Array(colsEach).fill(Lc + 120), `105角・長さ${fmt(Lc)}`, true);
    if (S.mabaKata === "mix" && (studThin > 0 || op1161.tn.length > 0)){ const [ta, tb] = mabaSecP(), [na, nb] = mabaThinP(); lum("mabashira", "間柱", ta, tb, Array(studThick).fill(Lc).concat(op1161.th), `${ta}×${tb}・910の位置（継目）${op1161.th.length ? "・開口の上下含む" : ""}`, false); lum("mabashira", "間柱", na, nb, Array(studThin).fill(Lc).concat(op1161.tn), `${na}×${nb}・455の位置${op1161.tn.length ? "・開口の上下含む" : ""}`, false); }
    else { const [ta, tb] = mabaSecP(); lum("mabashira", "間柱", ta, tb, Array(studsPer).fill(Lc).concat(op1161.th, op1161.tn), `${ta}×${tb}・455間隔${opNote161}`, false); }
  }
  /* CAD-769（Fable）：胴差・2階の床梁は、骨組みの正本（KOZO）が壁から組んで、乗る重さから1本ずつ計算した大きさと本数で数える。組めない時は今まで通り */
  const KZ769 = (() => { try { return (two && window.KOZO && KOZO.lumber) ? KOZO.lumber() : null; } catch(e){ return null; } })();
  { const IL406 = intLines406(); if (IL406.sup.length){ const G402 = intGirderH(), ipn = intPostList().n + G402.prop.length, nF = two ? 2 : 1;   /* CAD-406：線は intLines406（壁に寄せた線）。柱は交点＋「柱か壁」の提案分。2階建ては2階の柱を1階の柱の真上に同数 */
    const lens406 = []; IL406.sup.forEach(l => (l.cov897 || (typeof lineSegs === "function" ? lineSegs(l.axis, l.c) : [[0, D]])).forEach(q => lens406.push(Math.round(q[1] - q[0]))));   /* CAD-897 */
    if (ipn > 0) lum("hashira", "内部の柱", 105, 105, Array(ipn).fill(Lc + 120).concat(two ? Array(ipn).fill(Lc2 + 120) : []), `105角・間仕切りとの交点${G402.prop.length ? `＋柱か壁の提案${G402.prop.length}か所` : ""}（${IL406.rows}列${two ? "・1階と2階の真上" : ""}）`, true);
    if (!(two && KZ769)) lum("keta", two ? "内部の桁（2階床梁の受け・柱の上）" : "内部の桁（柱の上）", 105, G402.h, jtA(lens406, 300), `105×${fmt(G402.h)}・${IL406.rows}列${IL406.sup.some(l => l.wall) ? "・間仕切りの上" : ""}${G402.h > (+S.hari || 180) ? "（柱の間が長いので梁せいを大きく）" : ""}`, true);
    const zR = zoInt(W, D, yose, two); const UR1003 = (() => { try { return (two && window.KOZO && KOZO.koyaUkeRows) ? KOZO.koyaUkeRows() : null; } catch(e){ return null; } })();   /* CAD-1004：2階の受けの桁は、乗る小屋梁の重さから1本ずつ計算した大きさで */
    if (UR1003) UR1003.forEach(u => { if (u.lens.length) lum("keta", "内部の桁（2階 小屋梁の受け）", 105, u.h, jtA(u.lens, 300), u.spec, true);
      long1220("keta", "内部の桁（2階 小屋梁の受け）", u.h, jtA(u.long, 300), u.spec); });
    else if (two && zR.rowsR > 0) lum("keta", "内部の桁（2階 小屋梁の受け）", 105, Math.max(+S.hari || 180, G402.h), jtA(lens406.slice(0, Math.min(lens406.length, zR.rowsR * Math.max(1, Math.round(lens406.length / IL406.rows)))), 300), `105×${fmt(Math.max(+S.hari || 180, G402.h))}・2階の柱の上`, true);
    if (ipn > 0 && !(S.tr === "suji" || S.tr === "menzai")) work("kanamono", "内部の柱の金物", ipn * nF, "本"); } }   /* CAD-408：金物は N値計算の行（nValue406）にまとめる
  /* CAD-222: 入隅のボード受け（36×45 スギ）。本人の確定仕様（2026-11-08/09）。
     余り材は専用プールで拾う（lum の共有プール POOL を使うと、ほかの行の本数が動いてしまうため）。 */
  { const ukF = F6.ukeFull || 0, ukS = F6.ukeShorts || [];
    if (ukF > 0 || ukS.length){
      const needs = [];
      for (let i = 0; i < ukF; i++){ needs.push(Lc); if (two) needs.push(Lc2); }
      ukS.forEach(h => { needs.push(Math.max(0, (+S.ch || 2400) + (+S.fuko || 100) - h)); if (two) needs.push(Math.max(0, (+S.ch2 || 2400) + (S.fuko2 != null ? +S.fuko2 : (+S.fuko || 100)) - h)); });   /* CAD-998：2階は fuko2 */
      if (window.__capCut368) window.__capCut368.push({key: "uke", name: "入隅 ボード受け", sp: "スギ", a: 36, b: 45, needs: needs.slice(), spec: ""});   /* CAD-368：カット寸法画面の材料取り */
      const pk = packStock(needs, []); let cost = null, miss = false, avg = false, conv = false;
      Object.keys(pk.m).forEach(L => { const pr = lumberPrice("スギ", 36, 45, +L); if (!pr) miss = true; else { cost = (cost || 0) + pr.p * pk.m[L]; avg = avg || !!pr.avg; conv = conv || !!pr.conv; } });
      const nStk = Object.values(pk.m).reduce((a, b) => a + b, 0);
      rows.push({name: "入隅 ボード受け スギ", spec: `36×45・フル${ukF}本${ukS.length ? `＋短い物${ukS.length}本（まぐさ上）` : ""}${two ? "・1〜2階分" : ""}・${stockTxt(pk.m)}`, qty: `${nStk}本`, cost, avg, conv, miss, fix: {kind: "lumber", sp: "スギ", a: 36, b: 45, len: +Object.keys(pk.m).sort((a, b) => b - a)[0] || 3000, name: "入隅 ボード受け"}});
    }
  }
  const bl409 = braceLens409(Lc, F), blTxt409 = bl409.length ? Array.from(new Set(bl409)).sort((a, c) => a - c).map(v => fmt(v)).join("・") : fmt(sujiL);
  if (S.tr === "menzai" && sujiN > 0){ lum("suji", "筋交い（面材の不足分）", 45, 105, bl409.length ? bl409 : Array(sujiN).fill(sujiL), `45×105・長さ${blTxt409}・面材だけでは壁量が足りない分（耐力壁図の位置）`, false); work("sujiKana", "筋交い金物（上下）", sujiN, "本"); }
  { const NV = nValue406(); if (NV.n > 0){ NTYPES406.forEach(t => { const c = NV.cnt[t[3]]; if (c) work(t[3], `柱頭・柱脚の金物 (${t[1]}) ${t[2]}・N値≦${t[0]}`, c, "個"); }); if (NV.anchors) work("hdAnchor", "ホールダウン用アンカーボルト M16（1階の柱脚）", NV.anchors, "本"); } }   /* CAD-408 */
  if (S.tr === "suji"){ lum("suji", "筋交い", 45, 105, bl409.length ? bl409 : Array(sujiN).fill(sujiL), `45×105・${S.suji === "tasuki" ? "たすき" : "片"}・長さ${blTxt409}（耐力壁図の位置）`, false); work("sujiKana", "筋交い金物（上下）", sujiN, "本"); }
  if (two && KZ769){
    KZ769.rows.forEach(g => { lum(g.key, g.name, g.a || 105, g.h, S.precut ? g.lens : g.lensJ, g.spec, g.name !== "2階床 小つなぎ");   /* CAD-992：小つなぎは太さ g.a（1階の小つなぎと同じくプレカットに入れない） */
      long1220(g.key, g.name, g.h, (S.precut ? g.longP : g.long) || [], g.spec); });   /* CAD-1220：4m材に入らない1スパン（下に柱も壁も無い。途中で継げない）は、1本物で */
    if (!S.precut) window.__J406 += KZ769.joints;   /* 継ぎ目の数（柱の上で継ぐ所）。短冊金物・継手加工の数に使う */
    if (KZ769.kana > 0) work("hariUke769", "梁受け金物（梁が梁に掛かる力が大きい所）", KZ769.kana, "個");
    if ((KZ769.hab1001 || 0) + (KZ769.habK1001 || 0) > 0) work("kanaNi", "2階床の羽子板ボルト（2階の壁が乗る床梁 " + (KZ769.hab1001 / 2) + "本・階段の穴に面した小つなぎ " + (KZ769.habK1001 / 2) + "本の両端）", KZ769.hab1001 + KZ769.habK1001, "個");   /* CAD-1001：単価は柱頭柱脚の羽子板ボルトと同じ（kanaNi） */
  } else if (two){
    lum("keta", "胴差", 105, S.dosa, jtA(lens, 300), `105×${fmt(S.dosa)}`, true);
    lum("yukabari", "2階床梁", 105, S.dosa, jtA(joistRuns(true).raw, 300), `105×${fmt(S.dosa)}・910間隔`, true);
  }
  { let kp987 = null; try { if (window.TSUGI987){ const F987 = (two && Array.isArray(S.fl) && S.fl.length > 1) ? withFloor416(2, () => framePos()) : framePos(), J987 = TSUGI987.keta(F987), er = (F987.runs || []).filter(r => r.kind === "e");
      if (er.length && Math.abs(er.reduce((a, r) => a + r.L, 0) - lens.reduce((a, v) => a + v, 0)) < 2){ kp987 = []; kp987.nj = 0; (F987.runs || []).forEach((r, ri) => { if (r.kind !== "e") return; const js = J987[ri] || []; kp987.nj += js.length; TSUGI987.pcs(0, r.L, js, "keta", !!S.precut).forEach(v => kp987.push(v)); }); } } } catch(e){ kp987 = null; }
    /* CAD-987：桁は柱の真上で継ぐ（となりの材と継ぎ目をそろえない）。小屋伏図・立体と同じ継ぎ目から */
    lum("keta", "桁", 105, S.keta, kp987 || jtA(lens, 300), `105×${fmt(S.keta)}` + (kp987 && kp987.nj ? `・継手${kp987.nj}か所（柱の真上・となりの材とずらす）` : ""), true); }
  /* CAD-490（Opus・本人の決定 2026-11-21「105×45の間柱で作る」）：窓台・まぐさを見積に入れる（今まで材が行に無かった）。
     まぐさ＝開口1か所に1本、窓台＝窓だけ（掃き出し・ドア・開口は無し）。長さは開口の両側の柱から柱まで（柱に欠き込んで掛けるため。間仕切りは枠脇の間柱から間柱まで＝開口幅＋90）。
     もう一つ：窓が広くて柱を抜いた所は、上の横架材の柱の間が長くなる。外周で柱の間が1820を超える所は、横架材の高さをスパンの1/11（2階建の1階＝胴差は2階の壁と床を受けるので1/10）以上にし、
     今の太さとの差額を「太くする分」として足す（理由：柱の間が長いほど曲げが大きく、たわみを抑えるのに高さが要る。翔伍さんの覚え方のスパン1/10〜1/12の中）。目安で、正式は構造計算。 */
  if (S.mode === "zo"){ try {
    const lin490 = [], sill490 = [], up490 = [], fill490 = {s45: [], s30: [], blk: [], p12: 0, p9: 0, n: 0, big: 0};
    const scan490 = (FZ, fl) => (FZ.runs || []).forEach(r => {
      const P = [...(r.postT || [])].sort((x, y) => x - y);
      (r.ops || []).forEach((o, oi) => {
        const cat = ((r.opsD || [])[oi] || {}).cat || "";
        let a0 = null, c0 = null; P.forEach(t => { if (t <= o[0] + 1) a0 = t; if (c0 === null && t >= o[1] - 1) c0 = t; });
        const span = (r.kind === "e" && a0 !== null && c0 !== null) ? c0 - a0 : (o[1] - o[0]) + 90;
        /* CAD-494（本人のやり方 2026-11-21）：窓の横のすき間（窓台とまぐさの間）。片側＝柱の面から窓まで−クリアランス7.5（両側で15）。
           9未満＝何も入れない（ビスが下地に効く）／9〜30＝合板12か9を割いて入れる／30〜135＝間柱（30・45）を3本までの組み合わせで埋める（断熱を詰めるより早い）／
           135超＝サッシの横に間柱を1本立て、柱との間に上下2本、間柱を水平に切って入れる（横の間柱を釘で横打ちするため）。残りのすき間は断熱材。長さ＝サッシの高さ＋10 */
        if (r.kind === "e" && a0 !== null && c0 !== null && /窓|掃|FIX/.test(cat) && !/玄関|勝手口|ドア/.test(cat)){
          const H = (((r.opsD || [])[oi] || {}).h || 1100) + 10;
          [o[0] - a0 - 52.5 - 7.5, c0 - 52.5 - o[1] - 7.5].forEach(g => {
            if (!(g >= 9)) return;
            if (g > 135){ fill490.s45.push(H); fill490.blk.push(Math.round(g - 45), Math.round(g - 45)); fill490.big++; return; }
            let best = [0, 0, 0];   // [合計, 45の本数, 30の本数]
            for (let n45 = 0; n45 <= 3; n45++) for (let n30 = 0; n45 + n30 <= 3; n30++){ const t = n45 * 45 + n30 * 30; if (t <= g + 0.5 && t > best[0]) best = [t, n45, n30]; }
            for (let k = 0; k < best[1]; k++) fill490.s45.push(H);
            for (let k = 0; k < best[2]; k++) fill490.s30.push(H);
            const rest = g - best[0];
            if (rest >= 12) fill490.p12 += H; else if (rest >= 9) fill490.p9 += H;
            fill490.n++;
          });
        }
        lin490.push(Math.round(span)); if (/窓|FIX/.test(cat) && !/掃/.test(cat) && !/玄関|勝手口|ドア/.test(cat)) sill490.push(Math.round(span));
        if (r.kind === "e" && a0 !== null && c0 !== null && span > 1821){
          const lower = two && fl === 1, base = lower ? +S.dosa : +S.keta, hN = Math.max(base, Math.ceil(span / (lower ? 10 : 11) / 30) * 30);
          if (hN > base && !(lower && KZ769)) up490.push({span: Math.round(span), base, h: hN, nm: lower ? "胴差" : "桁", fl});   /* CAD-769：胴差は KOZO が計算済み */
        }
      });
    });
    scan490(framePos(), 1);
    if (two && Array.isArray(S.fl) && S.fl.length > 1){ try { scan490(withFloor416(2, () => framePos()), 2); } catch(e){} }
    if (lin490.length) lum("mabashira", "まぐさ", 105, 45, lin490, `105×45（間柱と同じ）・${lin490.length}か所・開口の両側の柱から柱まで`, false);
    if (sill490.length) lum("mabashira", "窓台", 105, 45, sill490, `105×45（間柱と同じ）・${sill490.length}か所・窓だけ（掃き出し・ドアは無し）`, false);
    if (fill490.s45.length) lum("mabashira", "窓の横の埋め材（間柱）", 45, 105, fill490.s45, `45×105・窓台とまぐさの間・サッシの高さ＋10${fill490.big ? `・すき間が135を超える所${fill490.big}か所はサッシの横に1本立てる` : ""}`, false);
    if (fill490.s30.length) lum("mabashira", "窓の横の埋め材（間柱30）", 30, 105, fill490.s30, "30×105・窓台とまぐさの間（片側のすき間を3本までの組み合わせで埋める）", false);
    if (fill490.blk.length) lum("mabashira", "窓の横の水平の受け（間柱を切って）", 45, 105, fill490.blk, `45×105・${fill490.blk.length}本・サッシの横の間柱と柱の間に上下2本（横打ちの受け）・残りは断熱材`, false);
    [[12, fill490.p12], [9, fill490.p9]].forEach(([tk, len]) => { if (len > 0) sheet("構造用合板", tk, `窓の横の埋め材 合板${tk}mm（割いて使う）`, 910, 1820, Math.ceil(len / (1820 * 8)), `すき間9〜30の所・105幅に割いて 計${fmt(Math.round(len))}mm（1枚から8本）`); });
    if (up490.length){
      const spK = S.sp.keta || "スギ"; let cost = 0, miss = false;
      up490.forEach(u => { const L = Math.min(6000, Math.ceil((u.span + 300) / 1000) * 1000), pN = lumberPrice(spK, 105, u.h, L), pB = lumberPrice(spK, 105, u.base, L); if (!pN || !pB) miss = true; else cost += Math.max(0, pN.p - pB.p); });
      const txt = up490.map(u => `${u.fl === 2 ? "2階" : two ? "1階" : ""}${u.nm} 柱の間${fmt(u.span)}→105×${fmt(u.h)}`).join("・");
      rows.push({name: `窓の上の横架材を太くする分 ${spK}`, spec: `${txt}（柱の間が1820を超える所。スパン÷${two ? "10〜11" : "11"}の目安・今の太さとの差額）`, qty: `${up490.length}か所`, cost: miss ? null : cost, miss});
    }
  } catch(e){ window.__err490 = String(e); } }
  { const KY897 = (() => { try { return (window.KOZO && KOZO.koyaRows) ? KOZO.koyaRows() : null; } catch(e){ return null; } })();   /* CAD-897（Fable）：小屋梁は、屋根を受ける通りの間を1スパンとして、屋根の重さと材料から計算した大きさで */
    if (KY897) KY897.forEach(r => { if (r.lens.length) lum("hari", "小屋梁", 105, r.h, jtA(r.lens, 300), r.spec, true);
      long1220("hari", "小屋梁", r.h, jtA(r.long || [], 300), r.spec); });
    else lum("hari", "小屋梁", 105, S.hari, jtA(Array(beams).fill(W), 300), `105×${fmt(S.hari)}・スパン${fmt(W)}`, true);
    /* CAD-985：飛び梁（下に小屋梁の無い小屋束を受ける。寄棟の隅など）。小屋伏図・立体と同じ KOYA985 */
    if (K985 && K985.tobi.length){ const byH = {}; K985.tobi.forEach(t => (byH[t.h] = byH[t.h] || []).push(Math.round(t.L))); Object.keys(byH).forEach(h => lum("hari", "飛び梁", 105, +h, jtA(byH[h], 300), `105×${fmt(+h)}・${byH[h].length}本・小屋梁と直交（桁から小屋梁まで）・下に梁の無い小屋束を受ける`, true)); } }
  /* CAD-110: 小屋の間柱・小屋筋交い・棟違いの段差（項目18・19・24）
     本人のルール（2026-11-07、承認済み図の形）：壁面では455ピッチに部材が立ち、
     母屋の位置は束、それ以外は間柱。間柱の長さはその位置の屋根の高さ。
     妻面は両端とも同じ。片流れの棟側は910ピッチに間柱（長さは棟までの高さ）。
     棟違いの段差の壁は、910ピッチに束（両端含む）・455に間柱、長さは段差。 */
  if (!yose && !PT && !(kata && S.parapet)){
    const prof = [[0, 0]]; ms.forEach(m => prof.push([m.x, Math.max(0, m.rise)])); prof.push([W, kata ? R.topRise : 0]); prof.sort((a, c) => a[0] - c[0]);
    const riseAt = x => { for (let i = 0; i + 1 < prof.length; i++){ const [x0, y0] = prof[i], [x1, y1] = prof[i + 1]; if (x1 > x0 && x >= x0 && x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return 0; };
    const [kta, ktb] = mabaThinP();
    const kStud = [], kPost = [];
    // 妻面（両端）：455ピッチ、母屋位置は束（集計済み）なので間柱だけ足す
    for (let x = 455; x < W - 1; x += 455){ if (ms.some(m => Math.abs(m.x - x) < 30)) continue; const h = riseAt(x); if (h >= 50){ kStud.push(Math.round(h)); kStud.push(Math.round(h)); } }
    // 片流れの棟側：910ピッチに間柱
    if (kata){ const nR = Math.max(0, Math.ceil(D / 910 - 1e-9) - 1); for (let i = 0; i < nR; i++) kStud.push(Math.round(R.topRise)); }
    // 入隅（桁に乗らない辺）：輪郭の内側にある辺を拾う
    /* CAD-1198：屋根の高さを見る場所（u）は、軒（低い側）からの距離で。前は図面の x をそのまま使っていたので、
       棟が横向きの屋根（垂木が上下に掛かる）・描き始めの角が左上でない家・鏡に映して描いた家で、間柱と束の長さが変わっていた。
       455 の位置は、軒に近い端から数える（描いた向きに頼らない） */
    { const P = pts(), B = bbox(), sY = !!R.spanY, hi = kata ? R.high : "";
      const uOf = (x, y) => sY ? (hi === "U" ? B.y1 - y : y - B.y0) : (hi === "L" ? B.x1 - x : x - B.x0), eave = u => kata ? u : Math.min(u, W - u);
      for (let i = 0; i < S.edges.length; i++){ const e = S.edges[i], a = P[i], c = P[(i + 1) % P.length], mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2;
        const onB = Math.abs(mx - B.x0) < 1 || Math.abs(mx - B.x1) < 1 || Math.abs(my - B.y0) < 1 || Math.abs(my - B.y1) < 1;
        if (onB || e.v < 400) continue;
        const ua = uOf(a[0], a[1]), uc = uOf(c[0], c[1]), A0 = eave(ua) <= eave(uc) + 0.5 ? a : c, A1 = A0 === a ? c : a, uAt = s => uOf(A0[0] + (A1[0] - A0[0]) * s / e.v, A0[1] + (A1[1] - A0[1]) * s / e.v);
        if (e.d === "A"){ for (let s = 455; s < e.v - 1; s += 455){ const h = riseAt(uAt(s)); if (h >= 50) kStud.push(Math.round(h)); } }   /* CAD-784：斜めの辺は、辺に沿って455ごとに、その場所の屋根の高さで */
        else if (Math.abs(ua - uc) > 1){ for (let s = 455; s < e.v - 1; s += 455){ const gu = uAt(s); const mp2 = ms.find(m => Math.abs(m.x - gu) < 30); if (mp2 && mp2.L > 0) kPost.push(Math.round(mp2.L)); else { const h = riseAt(gu); if (h >= 50) kStud.push(Math.round(h)); } } }   /* 垂木と同じ向きの辺：場所ごとに高さが変わる。母屋の所は束 */
        else { const h = riseAt(ua); if (h >= 50){ for (let s = 455; s < e.v - 1; s += 455){ if (s % 910 === 0 && h - S.moya > 0) kPost.push(Math.round(h - S.moya)); else kStud.push(Math.round(h)); } } }   /* 棟と平行の辺：どこも同じ高さ。910ごとに束 */
      } }
    if (kStud.length) lum("mabashira", "小屋 間柱", kta, ktb, kStud, `${kta}×${ktb}・${kStud.length}本・妻面は455の位置（長さは屋根の高さ）${kata ? "・棟側は910ピッチ" : ""}・入隅まわり含む`, false);
    if (kPost.length) lum("tsuka", "小屋 束（入隅）", S.tsuka, S.tsuka, kPost.map(v => v + 100), `${fmt(S.tsuka)}角・${kPost.length}本・桁に乗らない辺`, true);
  }
  if (!yose && !PT){
    /* CAD-987：雲筋交い（90×30）は、振れ止め・桁行筋交い（貫15×90）に替えた（下の「母屋・棟木」の後。寄棟にも） */
    // 棟違い：段差の壁の束・間柱と、垂木の受け材45×90
    if (R.mune){ const [kta, ktb] = mabaThinP(); const nSeg = Math.max(1, Math.ceil(D / 910 - 1e-9));
      lum("tsuka", "棟違い 段差の壁 束", S.tsuka, S.tsuka, Array(nSeg + 1).fill(Math.round(R.step) + 100), `${fmt(S.tsuka)}角・${nSeg + 1}本・910ピッチ（両端含む）・長さは段差${fmt(Math.round(R.step))}`, true);
      lum("mabashira", "棟違い 段差の壁 間柱", kta, ktb, Array(nSeg).fill(Math.round(R.step)), `${kta}×${ktb}・${nSeg}本・455の位置・長さは段差${fmt(Math.round(R.step))}`, false);
      const cb = comboStock(D);
      if (cb) lum("keta", "棟違い 垂木の受け材", 45, 90, [...Array(cb.a).fill(4000), ...Array(cb.b).fill(3000)], `45×90・段差の壁の長さ分${fmt(D)}・発注 ${cb.a ? "4m×" + cb.a + "本" : ""}${cb.a && cb.b ? "＋" : ""}${cb.b ? "3m×" + cb.b + "本" : ""}（余り${fmt(cb.w)}mm・他に使い道が無い材なので余らせない組合せ）`, false);
    }
  }
  const tsNeeds = []; Object.keys(tsuka).forEach(k => { for (let i = 0; i < tsuka[k]; i++) tsNeeds.push(+k + 100); });
  if (window.__capCut368){ const kn368 = []; Object.keys(tsuka).forEach(k => { for (let i = 0; i < tsuka[k]; i++) kn368.push(+k); }); if (kn368.length) window.__capCut368.push({key: "tsuka", name: "小屋束", sp: S.sp.tsuka || "スギ", a: S.tsuka, b: S.tsuka, needs: kn368, spec: ""}); }   /* CAD-368：小屋束は1本ごとの正寸（tsuka の集計）で取る */
  lum("tsuka", "小屋束", S.tsuka, S.tsuka, cutTsuka(tsNeeds), `${fmt(S.tsuka)}角・${tsNeeds.length}本を3m材から・長さ ${Object.keys(tsuka).map(k => fmt(+k)).join("/")}`, true);
  { let mp987 = null; try { const KC987 = (!PT && window.KOYA985 && window.TSUGI987) ? KOYA985.calc() : null; if (KC987 && KC987.ok && KC987.mem.length){ const J987 = TSUGI987.moya(KC987); mp987 = []; mp987.nj = 0;
      KC987.mem.forEach((m, i) => { const L = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]), js = J987[i] || [];
        if (js.kake){ TSUGI987.pcs(0, L, js, "moyaK", true).forEach(v => mp987.push(v)); return; }   /* CAD-1210：梁の間に掛ける母屋は、梁ごとに切った長さ（継手ではないので、重なりの見込み・継手の数に入れない） */
        mp987.nj += js.length; TSUGI987.pcs(0, L, js, "moya", !!S.precut).forEach(v => mp987.push(v)); }); } } catch(e){ mp987 = null; }
    /* CAD-987：母屋・棟木は束の真上で継ぐ（となりの母屋と継ぎ目をそろえない）。小屋伏図・立体と同じ並び（KOYA985）と継ぎ目から */
    /* CAD-1209（翔伍 12/24「B：束なしで母屋を梁に直接乗せる」）：束の立たない母屋の通りを、見積の字に出す（欠き込みのいちばん深い所） */
    /* CAD-1210（翔伍 12/24「選択できるようにして」）：納め方（KOYA985 の osame）ごとの字。掛ける通り・小屋梁を下げた量も出す */
    let jk1209 = ""; try { const KCj = (!PT && window.KOYA985) ? KOYA985.calc() : null, J = KCj && KCj.ok ? (KCj.jika || []) : [];
      if (KCj && KCj.ok && KCj.sage > 0){ const nw = (KCj.kakeP || []).length; jk1209 = `・小屋梁の天を桁の天より${fmt(KCj.sage)}mm下げて、母屋を梁の上にじかに乗せる` + (J.length ? `（束なし${J.length}通り）` : "") + (nw ? `・壁の所${nw}か所は母屋を桁に掛ける（大入れ蟻掛け）` : ""); }
      else if (J.length){ const kk = Math.max(...J.map(q => q.kaki || 0)), nk = J.filter(q => q.kake).length;
        jk1209 = `・軒に近い${J.length}通りは束なし（母屋を小屋梁に直接乗せる` + (kk >= 1 ? `：母屋の下の欠き込み 最大${fmt(Math.round(kk))}mm` : "") + (nk ? `。深く当たる${nk}通りは、欠かずに梁の間に掛ける＝大入れ蟻掛け` : "") + "）"; } } catch(e){ jk1209 = ""; }
    lum("moya", "母屋・棟木", S.moya, S.moya, mp987 && mp987.length ? mp987 : moyaNeeds, `${fmt(S.moya)}角` + (mp987 && mp987.nj ? `・継手${mp987.nj}か所（束の真上・となりの母屋とずらす）` : "") + jk1209, true); }
  /* CAD-987（翔伍 12/08）：小屋束の振れ止めと桁行筋交い（束から束へ）は、どちらも 15×90 の貫。寄棟にも入れる（前は切妻・片流れに雲筋交い 90×30 だけ）。立体・小屋伏図と同じ KOYA985.brace */
  if (!PT){ try { const KC987 = window.KOYA985 ? KOYA985.calc() : null; if (KC987 && KC987.ok){ const BR = KOYA985.brace(KC987, t => KOYA985.lenOf(R, t));
      if (BR.fure.length) lum("keta", "小屋束の振れ止め（貫）", 15, 90, BR.fure.map(f => f.L), `15×90・${BR.fure.length}か所・小屋梁の上の束を梁間の向きに水平につなぐ（束の高さ300以上）`, false);
      if (BR.suji.length) lum("keta", "桁行筋交い（貫）", 15, 90, BR.suji.map(f => f.L), `15×90・${BR.suji.length}本・母屋・棟木の通りの束から束へ斜め（束の高さ400以上）`, false); } } catch(e){} }
  /* CAD-987（翔伍 12/08）：垂木の留めはひねり金物を使わず、タルキック。垂木が桁・母屋・棟木と交わる所に1本ずつ */
  if (!PT){ try { const KC987 = window.KOYA985 ? KOYA985.calc() : null, tp987 = +S.taruP || 455; let nTk = 0;
      if (KC987 && KC987.ok) KC987.mem.forEach(m => { nTk += Math.floor(Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]) / tp987) + 1; });
      else nTk += ms.length * (Math.floor((D + kerA + kerB) / tp987) + 1);
      nTk += yose ? Math.ceil(2 * (W + D) / tp987) : (kata ? 1 : 2) * (Math.floor(D / tp987) + 1);
      if (nTk > 0) work("tarukick", "タルキック（垂木の留め）", nTk, "本"); } catch(e){} }
  if (yose){ const hr446 = (R.iri ? R.ia : W / 2) + S.noki; lum("sumigi", "隅木", 105, 150, Array(4).fill(hr446 * Math.sqrt(2 + t * t) + 200), `105×150・長さ${fmt(hr446 * Math.sqrt(2 + t * t))}（√${fmt(2 + t * t, 4)}）${R.iri ? "・入母屋（妻まで）" : ""}`, true); }
  lum("taruki", "垂木", 45, 60, taruNeeds, `45×60・${fmt(S.taruP)}間隔${yose ? "・配付垂木込み" : ""}`, false);
  lum("hafu", "破風板", 24, 180, hafu, "24×180", false);
  lum("hafu", "鼻隠し", 24, 180, hanakakushi, `24×180・軒 ${fmt(eaveLen / 1000, 1)}m`, false);
  tenjo(area, two ? "1階 " : "", W, D); if (two) tenjo(area, "2階 ", W, D);

  grp("合板・ボード・金物");
  { const zA897 = (KF775 && KF775.zoneA > 0) ? Math.min(area, KF775.zoneA) : 0, a897 = area - zA897;   /* CAD-897：浴室・土間（床組なし）には床合板を張らない */
    if (wood) sheet("構造用合板", banT264, `1階 床合板 ${banT264}mm`, 910, 1820, Math.ceil(a897 / 1.6562 * 1.05), `床 ${fmt(a897, 1)}㎡${zA897 > 0 ? `（浴室・土間 ${fmt(zA897, 1)}㎡を除く）` : ""}`); }
  if (two){ /* CAD-993：2階は剛床（立体と同じ合板 24・28。1階が根太工法でも2階は剛床）。階段の穴（KOZO の holes）は張らない */
    const pg993 = String(S.plyG) === "28" ? 28 : 24; let hA993 = 0; try { const K993 = (window.KOZO && KOZO.build) ? KOZO.build() : null; if (K993 && K993.ok) (K993.holes || []).forEach(h => { hA993 += Math.max(0, h[2] - h[0]) * Math.max(0, h[3] - h[1]) / 1e6; }); } catch(e){}
    const a993 = Math.max(0, area - hA993);
    sheet("構造用合板", pg993, `2階 床合板 ${pg993}mm`, 910, 1820, Math.ceil(a993 / 1.6562 * 1.05), `床 ${fmt(a993, 1)}㎡${hA993 > 0 ? `（階段の穴 ${fmt(hA993, 1)}㎡を除く）` : ""}`); }
  if (wood){ const p = simplePrice("鋼製束"); rows.push({name: "鋼製束", spec: "910間隔" + (gridPostsEx264 ? `（内部の基礎の上${gridPostsEx264}本は除く）` : ""), qty: `${gridPosts264}本`, ...ap(p, gridPosts264), fix: {kind: "simple", cat: "鋼製束", name: "鋼製束"}}); }
  if (kata && S.parapet && !PT){
    const effH = paraEffH || Math.max(S.paraH || 1350, Math.round(R.topRise) + 300), len3 = D + 2 * W;
    const inA = Math.max(0, (D * (effH - R.topRise) + 2 * W * (effH - R.topRise / 2)) / 1e6);
    if (inA > 0) sheet("構造用合板", 9, "パラペット 内側の面材 9mm", 910, 1820, Math.ceil(inA / 1.6562 * 1.05), `屋根の面から天端まで ${fmt(inA, 1)}㎡・3方`);
    const cb = comboStock(D);
    if (cb) lum("keta", "パラペット 垂木の受け材", 45, 90, [...Array(cb.a).fill(4000), ...Array(cb.b).fill(3000)], `45×90・上側の壁の長さ分${fmt(D)}・発注 ${cb.a ? "4m×" + cb.a + "本" : ""}${cb.a && cb.b ? "＋" : ""}${cb.b ? "3m×" + cb.b + "本" : ""}（余り${fmt(cb.w)}mm）`, false);
    work("paraVent", "パラペット 通気金物（笠木側）", len3 / 1000, "m", `3方 ${fmt(len3 / 1000, 1)}m`);
    work("kasagi", "笠木（板金・材料＋工事）", len3 / 1000, "m", `3方 ${fmt(len3 / 1000, 1)}m`);
    work("ventIn", "屋根の通気金物（軒・入口）", D / 1000, "m", `下側（開けた辺） ${fmt(D / 1000, 1)}m`);
    lum("keta", "通気の受け材 2×4", 38, 89, [D], `38×89・下側の長さ分${fmt(D)}`, false);
  }
  /* CAD-987：筋交いの家で、壁を押して面材（構造用合板）にした所の合板。今までは値段に入っていなかった（窓の柱を227.5にずらした時の「面材にする」手の値段にも使う） */
  if (S.tr === "suji" && S.mode === "zo" && !PT){ try { (two ? [1, 2] : [1]).forEach(fl => { const W = wallSegs406(fl), mz = (W.segs || []).filter(sg => sg.user && (sg.kind === "menzai" || sg.kind === "menzaiKata")); if (!mz.length) return;
      const MZ = mz1189(), h = two ? (fl === 1 ? 105 + Lc + S.dosa : Lc2 + S.keta) : 105 + Hk, sl = MZ.len || (h > 2730 ? 3030 : 2730), cnt = mz.reduce((a, sg) => a + Math.ceil(sg.L / 910 - 1e-6), 0);
      sheet(MZ.cat, MZ.t, `${two ? fl + "階 " : ""}耐力面材 ${MZ.n}（面材にした壁）`, 910, sl, cnt, `筋交いの家で、面材にした壁 ${mz.length}か所・3×${sl === 3030 ? 10 : 9}`); }); } catch(e){} }
  if (S.tr === "menzai"){
    const hs = two ? [105 + Lc + S.dosa, Lc2 + S.keta] : [105 + Hk];
    let nails = 0;
    const perW = S.noWall >= 0 && S.edges[S.noWall] ? per - S.edges[S.noWall].v : per;
    const MZ = mz1189();   /* CAD-1189：選んだ面材（基本＝タイガーEXボード 9.5mm・910×3030） */
    hs.forEach((h, i) => {
      const sl = MZ.len || (h > 2730 ? 3030 : 2730), cnt = Math.ceil(perW / 910);
      sheet(MZ.cat, MZ.t, `${two ? (i + 1) + "階 " : ""}耐力面材 ${MZ.n}（3×${sl === 3030 ? 10 : 9}・倍率${MZ.bai}）`, 910, sl, cnt, `外まわり ${fmt(perW / 1000, 1)}m${perW !== per ? "（壁のない辺を除く）" : ""}`);
      nails += cnt * (3 * (Math.ceil(sl / 150) + 1) + 2 * (Math.ceil(910 / 150) - 1));
    });
    if (kata && S.parapet && paraEffH > 0){ const cntP = Math.ceil((D + 2 * W) / 910); sheet(MZ.cat, MZ.t, `パラペット 耐力面材 ${MZ.n}`, 910, paraEffH, cntP, `桁から天端まで・3方 ${fmt((D + 2 * W) / 1000, 1)}m`); nails += cntP * (3 * (Math.ceil(paraEffH / 150) + 1) + 2 * (Math.ceil(910 / 150) - 1)); }
    const np = (() => { const it = PR.items.find(x => x.cat === "釘" && /N50/.test(x.name || "")); return it ? {p: unitP(it), it, avg: !!it.kari} : simplePrice("釘"); })(),   /* CAD-882：合板の釘はN50の箱で */ per1 = np && !np.avg && np.it.qty > 1 ? np.it.qty : 0, boxes = per1 ? Math.ceil(nails / per1) : 0;
    rows.push({name: "釘 N50", spec: `150間隔`, qty: `${fmt(nails)}本${boxes ? `（${boxes}箱）` : ""}`, cost: np ? (per1 ? boxes * np.it.price : np.p * nails) : null, miss: !np, avg: np && np.avg, fix: {kind: "simple", cat: "釘", name: "釘 N50"}});
  }
  sheet("構造用合板", 12, "野地合板 12mm", 910, 1820, Math.ceil(roofA / 1.6562 * 1.05), `屋根 ${fmt(roofA, 1)}㎡`);
  const [wc, wt] = gbParse(S.gbW), [cc, ct] = gbParse(S.gbC);
  [[1, S.ch, inner1], [2, S.ch2, inner2]].forEach(([f, ch, inner]) => {
    if (f === 2 && !two) return;
    const gC1186 = gbCf1186(f), [cc, ct] = gbParse(gC1186);   /* CAD-1186：1階の天井は強化（基本） */
    /* CAD-998（翔伍 12/08）：壁のボードは床から「桁（1階は胴差）の下＋30」まで届くいちばん短い定尺（BD998）。6尺で継がない。
       枚数＝壁を910の幅で割った列の数（1列に1枚。上の余りは使わない）＝天井高までの壁の面積÷（0.91×天井高） */
    const B998 = window.BD998, gs = B998 ? B998.len(f, ch) : (ch <= 2420 ? 2420 : 2730), nd998 = B998 ? Math.round(B998.need(f, ch)) : gs, sh998 = B998 ? B998.short(f, ch) : 0, pre = two ? f + "階 " : "";
    const col998 = Math.ceil(inner / (0.91 * Math.max(1, +ch || 2400) / 1000) * 1.05);
    sheet(wc, wt, `${pre}壁 ${S.gbW}（${B998 ? B998.nm(gs) : "3×" + (gs === 2420 ? 8 : 9)}）`, 910, gs, col998, `壁 ${fmt(inner, 1)}㎡（窓を引いた）・床から${B998 ? B998.what(f) : "桁"}の下＋30＝${fmt(nd998)}まで1枚${sh998 ? `（${fmt(gs)}では${fmt(sh998)}足りない）` : ""}`);
    if (sh998 > 0){ const per998 = Math.max(1, Math.floor(1820 / (sh998 + 5))); sheet(wc, wt, `${pre}壁 ${S.gbW}（3×6・上の継ぎ足し）`, 910, 1820, Math.ceil(col998 / per998), `${fmt(sh998)}の切れ端を1枚から${per998}本`); }
    if (S.rfCeilMat === "lami") sheet("ラミテン", S.lamiT || 5.5, `${pre}天井 ラミテン ${S.lamiT || 5.5}mm（3×6）`, 910, 1820, Math.ceil(area / 1.6562 * 1.05), `天井 ${fmt(area, 1)}㎡（石膏ボード・クロスの代わり）`);   /* CAD-837：新築でもラミテン */
    else if (!CM959[S.rfCeilMat]) sheet(cc, ct, `${pre}天井 ${gC1186}（3×6）`, 910, 1820, Math.ceil(area / 1.6562 * 1.05), `天井 ${fmt(area, 1)}㎡`);   /* CAD-959：板張り・目透し・ジプトーンは石膏ボード無し */
  });

  GY.forEach(g => {
    grp(`下屋（${g.nm}側・出幅${fmt(g.d)}）`);
    lum("dodai", "下屋 土台", 105, 105, jtA([g.L, g.d, g.d], 150), "105角", true);
    lum("hashira", "下屋 柱", 105, 105, Array(Math.ceil(g.L / S.colP) + 1).fill(Lc + 120), `105角・長さ${fmt(Lc)}`, true);
    lum("keta", "下屋 桁", 105, S.keta, jtA([g.L], 300), `105×${fmt(S.keta)}`, true);
    lum("keta", "垂木掛け", 45, 105, [g.L + 100], "45×105", false);
    const tn = Math.floor((g.L + 2 * S.keraba) / S.taruP) + 1, tl = (g.d + S.noki) * g.n2;
    lum("taruki", "下屋 垂木", 45, 60, Array(tn).fill(tl + 150), `45×60・長さ${fmt(tl)}・勾配${fmt(g.k, 1)}寸`, false);
    const ra = (g.L + 2 * S.keraba) * (g.d + S.noki) * g.n2 / 1e6;
    sheet("構造用合板", 12, "下屋 野地合板 12mm", 910, 1820, Math.ceil(ra / 1.6562 * 1.05), `屋根 ${fmt(ra, 1)}㎡`);
    if (wood) sheet("構造用合板", banT264, `下屋 床合板 ${banT264}mm`, 910, 1820, Math.ceil(g.L * g.d / 1e6 / 1.6562 * 1.05), `床 ${fmt(g.L * g.d / 1e6, 1)}㎡`);
    const [wc2, wt2] = gbParse(S.gbW), [cc2, ct2] = gbParse(gbCf1186(1)), iw = (g.L + 2 * g.d) * S.ch / 1e6;
    const gs998 = window.BD998 ? BD998.len(1, S.ch) : (S.ch <= 2420 ? 2420 : 2730);   /* CAD-998：下屋の壁も床から桁の下＋30まで1枚（枚数は910の列の数） */
    sheet(wc2, wt2, `下屋 壁 ${S.gbW}（${window.BD998 ? BD998.nm(gs998) : ""}）`, 910, gs998, Math.ceil(iw / (0.91 * Math.max(1, +S.ch || 2400) / 1000) * 1.05), `壁 ${fmt(iw, 1)}㎡`);
    sheet(cc2, ct2, `下屋 天井 ${gbCf1186(1)}`, 910, 1820, Math.ceil(g.L * g.d / 1e6 / 1.6562 * 1.05), `天井 ${fmt(g.L * g.d / 1e6, 1)}㎡`);
    work(roofKey(), roofLbl("下屋 屋根"), ra, "㎡");
    work("roofYaku", "下屋 雨押え（2階壁との取り合い）", g.L / 1000, "m");
    work("nokiten", "下屋 軒天", (g.L * S.noki + 2 * g.d * S.keraba) / 1e6, "㎡");
    work("toi", "下屋 軒樋", g.L / 1000 * 1.05, "m"); work("tatedoi", "下屋 竪樋", (S.kiso + 105 + g.H1) / 1000 + 0.3, "m");
    if (S.kisoNew){ const w1 = workP("kisoBase"), w2 = workP("kisoRise"), a2 = g.L * g.d / 1e6, pr = (g.L + 2 * g.d) / 1000; rows.push({name: "下屋 基礎（ベタ基礎）", spec: `ベース ${fmt(a2, 1)}㎡ ＋ 立上り ${fmt(pr, 1)}m`, qty: "", cost: w1.p * a2 + w2.p * pr, avg: w1.avg || w2.avg, fix: {kind: "work", key: "kisoBase"}}); }
  });
  /* CAD-477：2階のはね出し（1階より外に出た所）。calc が2階建の計算で回す時だけ window.__oh477 が入っている */
  try { const O = window.__oh477; if (O && O.A > 0){
    grp("2階のはね出し（1階より外に出た所）");
    const Am = O.A / 1e6, Lb = O.beams.reduce((t, q) => t + q.L, 0);
    O.beams.forEach(q => { const len = Math.ceil((q.L + 210) / 100) * 100;
      if (q.side) return;
      if (q.cant){   /* CAD-485：柱なし。床梁を外へ跳ね出して先端の桁を受ける。跳ね出し梁は910ごと、中への引き込みは出幅の2倍以上 */
        const n = Math.ceil(q.L / 910) + 1, cl = Math.ceil((q.d * 3) / 100) * 100;
        lum("yukabari", "跳ね出し梁（床梁を外へ出す）", 105, Math.max(+S.dosa || 240, 240), Array(n).fill(cl), `${n}本・910ごと・出幅${fmt(q.d)}＋中へ引き込み${fmt(q.d * 2)}以上（出幅の2倍）`);
        lum("yukabari", "はね出しの先端の桁", 105, q.h, [len], `105×${q.h}・長さ${fmt(q.L)}・跳ね出し梁の先で2階の外壁を受ける`);
        return; }
      lum("yukabari", "はね出しの受け梁", 105, q.h, [len], `105×${q.h}・飛ぶ長さ${fmt(q.L)}（梁せいの目安は長さの1/10〜1/12）・2階の外壁を受ける${len > 4000 ? "。途中で継げない梁なので6m材（運べなければ真ん中に柱）" : ""}`); });
    if (S.ohCant477 === "cant" && O.beams.some(q => !q.cant && q.d !== null && q.d > 910)) rows.push({name: "※出幅が910を超える所は、柱なしにできないので柱で受けています", spec: "", qty: "", cost: 0, note: true});
    if (O.posts.length){ lum("hashira", "はね出しを受ける柱（ポーチ柱など）", 105, 105, Array(O.posts.length).fill(3000), `${O.posts.length}本・梁の端の下（2階の重さが集まる）`);
      work("kanaTo", "はね出しの柱 ホールダウン（柱頭・柱脚）", O.posts.length * 2, "個"); }
    sheet("構造用合板", banT264, `はね出し 2階床合板 ${banT264}mm`, 910, 1820, Math.ceil(Am / 1.6562 * 1.05), `床 ${fmt(Am, 2)}㎡`);
    work("nokiten", "はね出しの下 軒天", Am, "㎡", `${fmt(Am, 2)}㎡ × ${fmt(workP("nokiten").p)}円（2階の床の下が外になる所）`);
    work("danF", "はね出しの床 断熱（下が外）", Am, "㎡");
    if (Lb > 0) work("mizukiri", "はね出しの先 水切り・見切り", Lb / 1000, "m");
    if (O.per2 > O.per1 + 1){ const gk = ({nuri: "nuri", yakisugi: "yakisugi"})[S.gaiheki] || "siding", wa = (O.per2 - O.per1) / 1000 * ((+S.ch2 || 2400) + 600) / 1000; work(gk, "外壁（2階が外に出た分）", wa, "㎡"); }
    if (O.roofA > 0){ let k = 4; try { k = +roof().k || 4; } catch(e){} work(roofKey(), "屋根（2階が出た分）", O.roofA / 1e6 * Math.hypot(1, k / 10), "㎡"); }
  } } catch(e){ console.error("oh477", e); }
  if (S.danF || S.danW || S.danC){
    grp("断熱材");
    if (wood) dan("danF", "断熱 床", area);
    if (wood && S.danF && area > 0){ const npin264 = Math.ceil(area / 0.8281 - 1e-9) * 4, pp264 = simplePrice("断熱受けピン"); rows.push({name: "断熱受けピン（オメガピン）", spec: "910×910のマスに4本", qty: `${npin264}本`, ...ap(pp264, npin264), fix: {kind: "simple", cat: "断熱受けピン", name: "断熱受けピン（オメガピン）"}}); }   /* CAD-264: 床の断熱がある時は受けピンも拾う（翔伍の決定） */
    dan("danW", "断熱 壁", inner1 + inner2);
    dan("danC", "断熱 天井", area);
  }
  grp("工事");
  if (S.precut){ const w = workP("precut"), wm = workP("precutMin"), raw = w.p * nobeT; rows.push({name: "プレカット加工費", spec: raw < wm.p ? `最低額 ${fmt(wm.p)}円（${fmt(w.p)}円/坪 × ${fmt(nobeT, 2)}坪 ＝ ${fmt(Math.round(raw))}円のため）` : `${fmt(w.p)}円/坪 × ${fmt(nobeT, 2)}坪`, qty: `${fmt(nobeT, 2)}坪`, cost: Math.max(raw, wm.p), avg: w.avg || wm.avg, fix: {kind: "work", key: "precut"}}); }
  else if (S.mode !== "zo") { const wk = workP("kizami"), wn = workP("ninku"), kRate248 = wk.avg && nobeT <= 15 ? 2 : wk.p, nk = kRate248 * nobeT;   /* CAD-391：新築・増築の刻みは「大工手間（基本）」に含める（行を出さない） */ rows.push({name: "刻み人工", spec: `${fmt(nk, 1)}人工 × ${fmt(wn.p)}円（${fmt(kRate248, 1)}人工/坪 × ${fmt(nobeT, 2)}坪${kRate248 !== wk.p ? "・15坪以下は2.0人工/坪" : ""}）`, qty: "", cost: nk * wn.p, avg: wk.avg || wn.avg, fix: {kind: "work", key: "kizami"}}); }   /* CAD-248：仮単価の時だけ15坪以下を2.0人工/坪にする（自分の単価を入れていればそちら優先） */
  if (S.precut){ const wh = workP("precutHagara"); if (wh.p > 0) rows.push({name: "プレカット 羽柄・合板の加工費", spec: `${fmt(wh.p)}円/坪 × ${fmt(nobeT, 2)}坪（垂木・間柱・筋交い・床／野地合板の加工）`, qty: `${fmt(nobeT, 2)}坪`, cost: wh.p * nobeT, avg: wh.avg, fix: {kind: "work", key: "precutHagara"}}); }   /* CAD-877 */
  if (S.precut){ const wu = workP("precutUnpan"); rows.push({name: "プレカット運搬費", spec: `工場からの配達 ${fmt(wu.p)}円`, qty: "1式", cost: wu.p, avg: wu.avg, fix: {kind: "work", key: "precutUnpan"}}); }   // CAD-122: 運搬費は交通費・移動とは別の行（プレカット方法だけ）
  if (S.noWall >= 0 && S.edges[S.noWall]){ const tw = workP("toriai"), tl = S.edges[S.noWall].v / 1000; rows.push({name: "既存との取り合い", spec: `既存外壁撤去・雨仕舞い ${fmt(tl, 1)}m × ${fmt(tw.p)}円`, qty: `${fmt(tl, 1)}m`, cost: tw.p * tl, avg: tw.avg, fix: {kind: "work", key: "toriai"}}); }
  /* CAD-491（Opus）：増築の既存とのつなぎ方。一体＝今の「既存との取り合い」に、既存の壁の開口の梁補強と既存基礎との緊結（差し筋）を足す。
     別棟＝つなぐ辺にも壁・柱・基礎を立て（calc の外側で S.noWall を外して計算）、取り合いの代わりにエキスパンションジョイント（壁の高さ＋屋根の分）。
     理由：一体にすると既存も新しい基準で見られる場合があり、別棟（構造的に縁を切る）にするかは確認申請で設計士さんが決める所。どちらでも見積が出るようにする。値段は仮。 */
  if (S.mode === "zo"){ try {
    const jE = S.join490 === "betsu" ? S.__nw490 : S.noWall, jL = (jE >= 0 && S.edges[jE]) ? S.edges[jE].v : 0;
    if (jL > 0 && S.join490 === "betsu"){ const wj = workP("expJ490"), Lm = (jL + (Hk || 2720) + 600) / 1000; rows.push({name: "エキスパンションジョイント（別棟でつなぐ）", spec: `つなぐ辺${fmt(jL)}＋壁の高さ${fmt(Hk || 2720)}＋屋根600 ＝ ${fmt(Lm, 1)}m × ${fmt(wj.p)}円（既存と隙間を取り、カバー金物で雨仕舞い）`, qty: `${fmt(Lm, 1)}m`, cost: wj.p * Lm, avg: wj.avg, fix: {kind: "work", key: "expJ490"}}); }
    if (jL > 0 && S.join490 !== "betsu"){
      const nSp = Math.ceil(jL / 3640 - 1e-9), spanB = jL / nSp, hB = Math.max(150, Math.ceil(spanB / 11 / 30) * 30);   /* 3640を超える開口は途中に柱を立てて割る */
      lum("keta", "既存の壁の開口の梁補強", 105, hB, jtA([jL], 300), `105×${fmt(hB)}・開口${fmt(jL)}${nSp > 1 ? `（途中に柱${nSp - 1}本・柱の間${fmt(Math.round(spanB))}）` : ""}・スパン÷11の目安。既存の柱・梁の状態を見て決める`, false);
      if (S.house >= 0 && S.edges[S.house]){ const wa = workP("anc490"), nA = Math.ceil(S.edges[S.house].v / 300) + 1; rows.push({name: "既存基礎との緊結（差し筋）", spec: `ケミカルアンカー D13 @300 ${nA}本 × ${fmt(wa.p)}円（既存の基礎に穴をあけて差し筋。基礎の増し打ちでつなぐ方法もあり、契約前に両方説明）`, qty: `${nA}本`, cost: wa.p * nA, avg: wa.avg, fix: {kind: "work", key: "anc490"}}); }
    }
  } catch(e){} }
  if (window.__J406 > 0){ const nj = window.__J406; work("tanzaku", "短冊金物（継手の上）", nj, "枚"); }   /* CAD-427：継手加工の行は出さない（翔伍の決定 2026-11-20：手刻みでも刻みは大工手間（基本）に含まれる形のため、加工費を別に取ると二重取りになる。短冊金物は今までどおり残す） */
  if (S.kisoNew){
    const w1 = workP("kisoBase"), w2 = workP("kisoRise"), k = S.kiso / 400;
    const perK = (S.house >= 0 && S.edges[S.house] && S.join490 !== "betsu") ? per - S.edges[S.house].v : per;   /* CAD-491：別棟は母屋側にも自分の基礎を立てる */   // CAD-232: 母屋側の辺は基礎の立ち上がりを拾わない（ベタ基礎・内部の基礎は今までどおり。本人の決定 2026-11-14）
    if (S.kisoType === "nuno"){ const wN = workP("kisoNuno"), wB = workP("kisoBoshitsu"); rows.push({name: `基礎（布基礎・立ち上がり${fmt(S.kiso)}）`, spec: `外周 ${fmt(perK / 1000, 1)}m×${fmt(wN.p)} ＋ 床下の防湿コンクリート ${fmt(area, 1)}㎡×${fmt(wB.p)}${KF775 && KF775.anchors ? `・アンカーボルトM12 ${KF775.anchors}本 込み` : ""}`, qty: "", cost: wN.p * perK / 1000 + wB.p * area, avg: wN.avg || wB.avg, fix: {kind: "work", key: "kisoNuno"}}); } else
    rows.push({name: `基礎（ベタ基礎・立ち上がり${fmt(S.kiso)}）`, spec: `ベース ${fmt(area, 1)}㎡×${fmt(w1.p)} ＋ 立上り ${fmt(perK / 1000, 1)}m×${fmt(w2.p)}${S.kiso !== 400 && w2.avg ? `×${fmt(k, 2)}` : ""}${KF775 && KF775.anchors ? `・アンカーボルトM12 ${KF775.anchors}本 込み` : ""}`, qty: "", cost: w1.p * area + w2.p * (w2.avg ? k : 1) * perK / 1000, avg: w1.avg || w2.avg, fix: {kind: "work", key: w1.avg ? "kisoBase" : "kisoRise"}});
    { const KJ905 = (() => { try { return (window.KOZO && KOZO.kisoJin) ? KOZO.kisoJin() : null; } catch(e){ return null; } })();   /* CAD-905（Fable）：人通口の補強。今までは何か所あっても金額が同じだった */
        if (KJ905 && KJ905.nB > 0) work("kisoJinB", "基礎 人通口の補強（地中梁）", KJ905.nB, "か所", `${KJ905.nB}か所 × ${fmt(workP("kisoJinB").p)}円（耐力壁・重さを受ける柱の通りを切る所。下を掘り下げて梁を続ける：主筋 上下各2-D13・あばら筋 D10@150）`);
        if (KJ905 && KJ905.nA > 0) work("kisoJinA", "基礎 人通口の補強（補強筋）", KJ905.nA, "か所", `${KJ905.nA}か所 × ${fmt(workP("kisoJinA").p)}円（横筋 2-D13・両わきの縦筋 D13・斜め D10）`); }
      { const KQ901 = (() => { try { return (S.kisoType !== "nuno" && window.KOZO && KOZO.kisoQty) ? KOZO.kisoQty(area) : null; } catch(e){ return null; } })();   /* CAD-901（Fable）：底盤の鉄筋・厚みが、標準（t150・D13@200）より多い分。ますが広いと鉄筋が増えるのに、金額が同じだった */
        if (KQ901){ const wb901 = workP("kisoBarKg"), wc901 = workP("kisoConM3"), c901 = KQ901.dKg * wb901.p + KQ901.dM3 * wc901.p; if (c901 > 0) rows.push({name: "基礎 底盤の鉄筋・厚みの増し", spec: `底盤 ${String(KQ901.slab).replace(/(^|[^A-Za-z])t(\d+)/g, "$1厚$2")}（${KQ901.row}）。標準の 厚150・D13@200 より多い分：鉄筋 ${fmt(KQ901.dKg)}kg × ${fmt(wb901.p)}円${KQ901.dM3 ? ` ＋ コンクリート ${fmt(KQ901.dM3, 1)}㎥ × ${fmt(wc901.p)}円` : ""}`, qty: "", cost: c901, avg: wb901.avg || wc901.avg, fix: {kind: "work", key: "kisoBarKg"}}); } }
      { const mo410 = Math.max(1, Math.ceil(area * (two ? 2 : 1) / 3.3058 / 12));   /* CAD-410：仮設トイレの月数＝延床12坪で1か月の目安（新築・増築だけ） */
      work("kasetsuToilet", `仮設トイレ（${mo410}か月）`, mo410, "月"); work("kasetsuToiletSet", "仮設トイレ 設置・撤去", 1, "回"); }
    { const w3 = workP("kisoPump"); rows.push({name: "基礎 生コン・ポンプ最低料金", spec: `少量の割増 ${fmt(w3.p)}円`, qty: "1式", cost: w3.p, avg: w3.avg, fix: {kind: "work", key: "kisoPump"}}); }   /* CAD-248：生コン・ポンプの最低料金（新設） */
    if (KF775){ if (KF775.riseM > 0){ const wN7 = workP("kisoNuno"), nuno7 = S.kisoType === "nuno";   /* CAD-775：内部の基礎は KOZO の線（耐力壁の下・重い柱の下・浴室と土間のふち・1ますを割る線） */
      rows.push({name: "内部の基礎（立ち上がり）", spec: KF775.riseSpec + (nuno7 ? "・布基礎" : ""), qty: `${fmt(KF775.riseM, 1)}m`, cost: (nuno7 ? wN7.p : w2.p) * KF775.riseM, avg: nuno7 ? wN7.avg : w2.avg, fix: {kind: "work", key: nuno7 ? "kisoNuno" : "kisoRise"}}); } } else
    { const IL406 = intLines406(); if (IL406.kiso.length){ const L2 = IL406.kisoM, nS = IL406.kiso.filter(l => l.sup).length, nK = IL406.kiso.length - nS, wN = workP("kisoNuno"), nuno = S.kisoType === "nuno";   /* CAD-406：基礎伏図と同じ線（intLines406）。桁の下＋区画（20㎡・5460）を割る線。輪郭で切った長さ */
      rows.push({name: "内部の基礎（立ち上がり）", spec: `${nS ? `内部の桁の下${nS}本` : ""}${nS && nK ? "＋" : ""}${nK ? `区画を割る${nK}本（1区画20㎡・長い辺5.46m以内）` : ""} 計${fmt(L2, 1)}m${nuno ? "・布基礎" : ""}`, qty: `${fmt(L2, 1)}m`, cost: (nuno ? wN.p : w2.p) * L2, avg: nuno ? wN.avg : w2.avg, fix: {kind: "work", key: nuno ? "kisoNuno" : "kisoRise"}}); } }
  }
  if (wood){ const fb1112 = Math.max(0, nobe - finCut1111()); if (fb1112 > 0.05) floorFin(fb1112, two ? "1・2階 " : ""); }   // CAD-192: 土間・浴室ゾーンの足元は残りの床から引く。CAD-1112：階段の下・2階の穴も引き、外周が同じ2階建は2階の床の範囲も引く（finCut1111）
  else { work("domaCon", "土間コンクリート", area, "㎡"); if (S.floor === "oki"){ okiRows(area, per); floorFin(Math.max(0, area - tatArea()), "1階 "); } else work("domaFin", "土間仕上げ", area, "㎡"); if (two) floorFin(Math.max(0, area - upCut1111()), "2階 "); }   /* CAD-1112：2階は2階の床の範囲・浴室・穴を引く */
  withUp1111(() => { if (HB.__floorRows) HB.__floorRows(floorFin); }); if (HB.__trimRows) HB.__trimRows(work); upTrim1111(work); withUp1111(() => tatamiRows()); tenkenRows(); HB.__sheetFx = sheet; HB.__rows1074 = rows; HB.__workP1074 = workP; fxRows(work, sheet);   /* CAD-1112：外周が同じ2階建は2階の床の範囲も数える */
  { const b958 = (per * (S.floor === "doma" ? F - 1 : F) || 0) + PI1.lenFloor * 2; let d958 = 0; if (S.floor !== "doma"){ try { d958 = roomStats(S.ch).reduce((a, m) => a + uchiDed958(m), 0); } catch(e){} }   /* CAD-958：分かる部屋の分だけ内々に */
    HB.__uchi958 = d958 > 0; habakiMikiri(Math.max(b958 * 0.5, b958 - d958), F, undefined, noHaba1116()); HB.__uchi958 = false; }   /* CAD-292: 幅木・見切りは床に届く形だけ */
  partNewRows(S.ch);
  if (S.gaiheki !== "nuri") sheetDob1191(wallNet, "透湿防水シート・胴縁" + gaiSfx);   /* CAD-1191：シート・胴縁・手間を分けて */
  { const gaiTate = S.gaiheki !== "nuri" && (S.gaiDir || (S.gaiheki === "yakisugi" ? "tate" : "yoko")) === "tate", on = (i, f) => !(S.gaiMode === "pick" && S.gaiFace && S.gaiFace[i + "-" + f] === false);
    let dL = 0, mL = 0;
    S.edges.forEach((e, i) => { if (i === S.house) return; if (on(i, 1)) dL += e.v; if (two && S.gaiheki !== "nuri" && (S.gaiMid === "yes" || (S.gaiMid !== "no" && gaiTate)) && on(i, 2)) mL += e.v; });
    const wL = S.sashes.filter(q => sState(q) === "new" && !/室内ドア|クローゼット|玄関|勝手口|シャッター|開口/.test(q.cat) && on(q.wall, q.fl || 1)).reduce((x, q) => x + q.w * q.n, 0), tot = (dL + mL + wL) / 1000;
    if (tot > 0) work("mizukiri", "外壁 水切り" + gaiSfx, tot, "m", `土台 ${fmt(dL / 1000, 1)}m${mL > 0 ? ` ＋ 中間 ${fmt(mL / 1000, 1)}m` : ""} ＋ 窓上 ${fmt(wL / 1000, 1)}m ＝ ${fmt(tot, 1)}m × ${fmt(workP("mizukiri").p)}円`); }
  if (S.gaiheki === "siding" && (S.sidMat === "16" || S.sidMat === "14") && wallNet > 0){
    /* CAD-689：材料を拾う。板は 455×3030（1.38㎡）・ロス1割。出隅は外まわりの出角の数×（壁の高さ÷455）本（面を選ぶ時は役物の㎡のまま）。
       金具は1袋で約10㎡、防水両面テープは窓・ドアのまわり20mで1巻、ジョイナーは板6枚に1本（どれも目安） */
    const k16 = S.sidMat === "16", pk = k16 ? "pSiding16" : "pSiding14", nB = Math.ceil(wallNet * 1.1 / (0.455 * 3.03));
    work(pk, (k16 ? "サイディング材 16mm（455×3030）" : "サイディング材 14mm スタッコ調（455×3030）") + gaiSfx, nB, "枚", `${fmt(wallNet, 1)}㎡ × 1.1 ÷ 1.38㎡ ＝ ${nB}枚 × ${fmt(workP(pk).p)}円`);
    work("sidingWork", "外壁 サイディング張り手間" + gaiSfx, wallNet, "㎡");
    if (S.gaiMode !== "pick"){
      let nC = 0; try { const PP = pts(), n = PP.length; let ar = 0; for (let i = 0; i < n; i++){ const a = PP[i], b = PP[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; }
        for (let i = 0; i < n; i++){ if (S.house >= 0 && (i === S.house || i === (S.house + 1) % n)) continue; const a = PP[(i + n - 1) % n], b = PP[i], c = PP[(i + 1) % n], cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (cr * ar > 0) nC++; } } catch(e){ nC = 4; }
      const per = Math.ceil((Hk + 105) / 455), nD = nC * per;
      if (nD > 0) work("pDeSumi16", "同質出隅（455×80×80）", nD, "本", `出角 ${nC}か所 × ${per}本（高さ ${fmt(Hk + 105)}mm ÷ 455）＝ ${nD}本 × ${fmt(workP("pDeSumi16").p)}円`);
    } else work("yakumono", "外壁 コーナー役物", wallNet, "㎡");
    const nK = Math.ceil(wallNet / 10); work("pKanagu", "サイディング 本体金具", nK, "袋", `${fmt(wallNet, 1)}㎡ ÷ 約10㎡ ＝ ${nK}袋 × ${fmt(workP("pKanagu").p)}円（目安）`);
    const opL = S.sashes.filter(q => sState(q) === "new" && !/室内ドア|クローゼット|開口/.test(q.cat)).reduce((x, q) => x + 2 * (q.w + q.h) * (q.n || 1), 0) / 1000, nT = Math.max(1, Math.ceil(opL / 20));
    work("pBousuiTape", "防水両面テープ 50mm×20m", nT, "巻", `窓・ドアのまわり ${fmt(opL, 1)}m ÷ 20m ＝ ${nT}巻 × ${fmt(workP("pBousuiTape").p)}円（目安）`);
    const nJ = Math.ceil(nB / 6); work("pJoiner", "目地ジョイナー 3030", nJ, "本", `板 ${nB}枚 ÷ 6 ＝ ${nJ}本 × ${fmt(workP("pJoiner").p)}円（目安）`);
    work("caulk", "外壁 コーキング（目地）", wallNet, "㎡");
  }
  else if (S.gaiheki === "siding"){ work("siding", "外壁 サイディング" + gaiSfx, wallNet, "㎡"); work("yakumono", "外壁 コーナー役物", wallNet, "㎡"); work("caulk", "外壁 コーキング（目地）", wallNet, "㎡"); }
  else if (S.gaiheki === "metal"){ work("metalSiding", "外壁 金属サイディング" + gaiSfx, wallNet, "㎡"); work("yakumono", "外壁 コーナー役物", wallNet, "㎡"); }   /* CAD-410：金属は目地のコーキングが少ないので役物まで */
  else if (S.gaiheki === "yakisugi"){ work("yakisugi", "外壁 焼杉" + gaiSfx, wallNet, "㎡"); work("yakumono", "外壁 役物", wallNet, "㎡"); }
  else work("nuri", "外壁 塗り壁" + gaiSfx, wallNet, "㎡");
  work(roofKey(), roofLbl("屋根"), roofA, "㎡");
  if (r973z && window.RW974) RW974.zoYaku(r973z, {work});   /* CAD-974：ガルバの時は板金の役物（棟・隅棟・谷・ケラバ・軒先・壁際・水上）を①の形の長さで */
  /* CAD-410：小屋裏の換気（切妻・片流れ＝棟換気、寄棟＝軒裏換気）と火打梁（外周の角1か所に1本） */
  try { const pp410 = pts(), dg1211 = (a, b) => Math.abs(a[0] - b[0]) > 1 && Math.abs(a[1] - b[1]) > 1;
    /* CAD-1211：火打梁は直角の角だけ（斜めの外壁の角には入れない。小屋伏図・立体の TSUGI987.hiuchi と同じ） */
    const nC = pp410.length - pp410.filter((q, i) => dg1211(pp410[(i - 1 + pp410.length) % pp410.length], q) || dg1211(q, pp410[(i + 1) % pp410.length])).length;
    if (S.roof === "yose"){ const per410 = pp410.reduce((a, q, i) => a + Math.hypot(pp410[(i + 1) % pp410.length][0] - q[0], pp410[(i + 1) % pp410.length][1] - q[1]), 0) / 1000; work("nokiKanki", "小屋裏換気（軒裏換気）", per410, "m"); }
    else work("munaKanki", S.roof === "kata" ? "小屋裏換気（片流れの水上 換気部材）" : "小屋裏換気（棟換気）", D / 1000, "m");
    if (nC > 0){ lum("hari", "火打梁", 90, 90, Array(nC).fill(750), `90×90・外周の${nC < pp410.length ? "直角の" : ""}角${nC}か所（小屋${two ? "・2階床は剛床" : ""}）`, true); work("hiuchiKana", "火打金物", nC, "本"); }
  } catch(e){}
  if (R.mune && !r973z) work("roofYaku", "棟違い 雨押え・段差の役物", (D + kerA + kerB) / 1000, "m");
  if (R.iri && !r973z) work("roofYaku", "入母屋 妻の下の水切り・雨押え", 2 * (W - 2 * R.ia) / 1000, "m");
  { const MW412 = muneWin412(); if (MW412.n){ work("takamado", `高窓 FIX窓 ${fmt(MW412.w)}×${fmt(MW412.h)}（棟違いの段差）`, MW412.n, "か所"); work("takamadoWaku", "高窓まわり（窓台・まぐさ・防水テープ・水切り）", MW412.n, "か所"); } }
  { const kerL = hafu.reduce((x, y) => x + y, 0), na = (eaveLen * S.noki + kerL * S.keraba) / 1e6;
    if (na > 0) work("nokiten", "軒天", na, "㎡", `軒 ${fmt(eaveLen / 1000, 1)}m×${fmt(S.noki / 1000, 2)}m${kerL ? ` ＋ ケラバ ${fmt(kerL / 1000, 1)}m×${fmt(S.keraba / 1000, 2)}m` : ""} ＝ ${fmt(na, 1)}㎡ × ${fmt(workP("nokiten").p)}円`); }
  if (eaveLen > 0){
    const tl = eaveLen / 1000 * 1.05, tn = Math.max(1, Math.ceil(eaveLen / 1000 / 8)), th = (S.kiso + 105 + Hk) / 1000 + 0.3;
    work("toi", "雨樋 軒樋", tl, "m", `軒 ${fmt(eaveLen / 1000, 1)}m＋5% ＝ ${fmt(tl, 1)}m × ${fmt(workP("toi").p)}円`);
    work("tatedoi", "雨樋 竪樋", tn * th, "m", `${tn}本 × ${fmt(th, 1)}m × ${fmt(workP("tatedoi").p)}円`);
  }
  { const ext = S.sashes.filter(s => sState(s) === "new" && !/室内ドア|クローゼット|開口/.test(s.cat) && (S.gaiMode !== "pick" || !(S.gaiFace && S.gaiFace[s.wall + "-" + (s.fl || 1)] === false))), cm = ext.reduce((x, s) => x + 2 * (s.w + s.h) * s.n, 0) / 1000 * 1.1;
    if (cm > 0) work("caulkM", "サッシまわり コーキング", cm, "m", `${ext.reduce((x, s) => x + s.n, 0)}か所のまわり＋10% ＝ ${fmt(cm, 1)}m × ${fmt(workP("caulkM").p)}円`); }
  if (S.cloth){   /* CAD-258: 新築も内装と同じ仕上げ材（クロス/塗装/左官）を選べる。選んだ仕上げの分だけクロスから引く（二重に数えない） */
    const WZ = {paint: ["wallPaint", "壁 塗装"], diato: ["wallDiato", "壁 珪藻土（塗り）"], shikkui: ["wallShikkui", "壁 漆喰（塗り）"], juraku: ["wallJuraku", "壁 聚楽（塗り）"], seni: ["wallSeni", "壁 繊維壁（砂壁）"], ita: ["wallIta", "壁 板張り（羽目板）"], kesho: ["wallKesho", "壁 化粧合板"]},
          wm = WZ[S.rfWallMat] ? S.rfWallMat : "", cm = S.rfCeilMat === "paint" ? "paint" : CPANEL959[S.rfCeilMat] ? S.rfCeilMat : "", wc831 = wcCutsIe1212(S.ch), wA = Math.max(0, inner1 + inner2 - wc831.tw), cA = Math.max(0, nobe - wc831.tc);   /* CAD-831：カタログで選んだ壁・天井の分は、ここから引く */
    if (wm && wA > 0){ work(WZ[wm][0], WZ[wm][1], wA, "㎡"); if ((wm === "diato" || wm === "shikkui" || wm === "juraku") && S.rfSakanBase !== false) work("wallShitaji", "壁 左官 下地調整", wA, "㎡"); }   /* CAD-959：下地調整は左官3つだけ */
    if (cm === "paint" && cA > 0) work("ceilPaint", "天井 塗装", cA, "㎡");
    if (CM959[cm] && cA > 0) work(CM959[cm][0], CM959[cm][1], cA, "㎡");   /* ラミテンは仕上げ済みなので塗装もクロスも無し */
    { const cq = (wm ? 0 : wA) + (cm ? 0 : cA); if (cq > 0) work("clothNew", "クロス（壁＋天井）", cq, "㎡"); }
    wcRows831(wc831, rows, workP, null);   /* CAD-831 */
    if (S.rfMawari){ try { const ms837 = roomStats(S.ch).filter(m => !/UB|浴室|ユニットバス|風呂/.test(roomLbl(m.r) || "")), L837 = ms837.reduce((a, m) => a + Math.max(0, (m.per || 0) - uchiDed958(m)), 0) / 1000;   /* CAD-958：内々 */   /* CAD-837：新築の回り縁（部屋ごとのまわりの長さ。ユニットバスは除く） */
      if (L837 > 0) maw1127(L837, `天井のまわり（内々・${ms837.length}部屋）`); } catch(e){} }
  }
  let ashPro = null; try { if (S.ashPro && window.ASH230P) ashPro = window.ASH230P(ashG, {Hk, R, kata, topGL, D, gableA: (ashG.full || S.gaiGable) ? gableA : 0}); } catch(e){}
  try { (window.KK1012 && KK1012.rows ? KK1012.rows() : []).forEach(r => work(r.key, r.name, r.qty, r.unit, r.spec)); } catch(e){}   /* CAD-1013：腰壁の笠木・カウンター・端の納め */
  if (ashPro){ ashibaA = ashPro.A; rows.push({grp: "足場工事", ash: true}); }
  work(S.ashK === "waku" ? "ashibaW" : "ashiba", "足場" + (S.ashK === "waku" ? "（枠組）" : "（くさび式）") + gaiSfx, ashibaA, "㎡", ashPro ? `${ashPro.spec} × ${fmt(workP(S.ashK === "waku" ? "ashibaW" : "ashiba").p)}円` : undefined);
  try { if (window.ASH230) window.ASH230(rows, work, ashibaA, wallLen, topGL, two, ashPro); } catch(e){}
  if (two && !(S.tenken || []).some(o => o.k === "stair")){ if (typeof stairAuto389 === "function" && workP("kaidan").avg) rows.push(...stairAuto389(kaidaka1208())); else work("kaidan", "階段", 1, "か所"); }   /* CAD-389：自動の階段も直階段として積み上げ＋手間（単価を自分で入れている時は従来の1行） */
  S.sashes.forEach(s => { const r = sashRow(s, two); if (r) rows.push(r); const el248 = s.cat === "玄関" && s.elock ? ELOCK248.find(x => x[0] === s.elock) : null; if (el248 && sState(s) === "new"){ const w = workP(el248[2]); rows.push({name: `電子錠 ${el248[1]}`, spec: `玄関 ${s.name} に取付`, qty: `${s.n}台`, cost: w.p * s.n, avg: w.avg, fix: {kind: "work", key: el248[2]}}); } if (s.cat === "室内ドア" && s.glass && sState(s) === "new"){ const wg = workP("doorGlass"); rows.push({name: "ドア ガラス入り差額", spec: `室内 ${s.name} ${s.w}×${s.h}`, qty: `${s.n}枚`, cost: wg.p * s.n, avg: wg.avg, fix: {kind: "work", key: "doorGlass"}}); }   /* CAD-283：ガラス入り差額（1枚ごと） */ tobRows581(s).forEach(x => rows.push(x));   /* CAD-581：両側薄壁の戸袋の行（選んだ時だけ） */ wakuRows(s, two).forEach(x => rows.push(x)); });   /* CAD-248：電子錠を選んだ時だけ行を出す */ const wm206 = wakuMatRow206(); if (wm206) rows.push(wm206); tfrRows().forEach(x => rows.push(x)); tareRows().forEach(x => rows.push(x)); pillarRows().forEach(x => rows.push(x));
  winAcc694(work);   /* CAD-694 */
  /* CAD-391：従来の大工手間（人工の積み上げ）の計算は廃止。下の行で「大工手間（基本）」に置き換えた */   /* CAD-248：刻み・間仕切りの扱いを明示 */
  rows.push(...daikuBaseRows391(nobeT));   /* CAD-391：大工手間（基本）＝基本坪単価×延床（ハウスメーカー方式・翔伍の決定 2026-11-19） */
  if (S.mode === "zo" && S.tr === "menzai") work("mensaiTe", "面材の手間", nobeT, "坪");   /* CAD-427：耐力面材を使う家だけ（翔伍の決定 2026-11-20：延床×3,500円/坪。面材＋筋交いの家も S.tr === "menzai" なので出す） */
  exRows();
  bisouRow(nobe);
  rows.push({name: "処分費", spec: "まとめて", qty: "", cost: S.shobun || 0, fix: {kind: "shobun"}});

  if (HB.__wlRows) HB.__wlRows({grp, work});
    try { if (window.ASH230F) window.ASH230F(rows); } catch(e){}
  const genka = rows.reduce((a, r) => a + (r.cost || 0), 0);
  const mitsu = genka / (1 - S.margin / 100);
  return {R, rows, genka, mitsu, area, tsubo, nobe, nobeT, wallA: wallNet, roofA, Lc, Hk, kata, two, gomi};
}
function comboStock(need){ let best = null; for (let a = 0; a <= Math.ceil(need / 4000); a++) for (let b = 0; b <= Math.ceil(need / 3000); b++){ const tot = 4000 * a + 3000 * b; if (tot < need) continue; const w = tot - need; if (!best || w < best.w || (w === best.w && (a + b) < (best.a + best.b)) || (w === best.w && (a + b) === (best.a + best.b) && a > best.a)) best = {a, b, w}; } return best; }
function cutTsuka(needs){ const bins = []; needs.slice().sort((a, b) => b - a).forEach(n => { const i = bins.findIndex(r => r >= n); if (i >= 0) bins[i] -= n; else bins.push(3000 - n); }); return Array(bins.length).fill(3000); }
function mabaSecP(){ return (S.mabaSec || "45x105").split("x").map(Number); }
function mabaThinP(){ return [30, mabaSecP()[1]]; }
/* CAD-840：材の太さを自分のボタンで変えられるように（野縁 a×b・根太 45×b）。今までの値（36・30／"45"・"60"）はそのまま同じ */
/* CAD-1186（翔伍 12/16「1階の天井は強化ボード。平屋の時も強化ボード」）：新築・増築の1階の天井のボードは S.gbC1（基本＝強化石膏ボード 12.5）。
   2階建の2階の天井とリフォームは今まで通り S.gbC。f＝階（1・2） */
function gbCf1186(f){ if (S.mode === "zo" && (+f || 1) === 1) return S.gbC1 || "強化石膏ボード 12.5"; return S.gbC || "石膏ボード 9.5"; }
function gbCcur1186(){ return gbCf1186((S.fi || 0) > 0 ? 2 : 1); }
function tjA840(){ const v = +S.tenjoSec; return v >= 15 && v <= 120 ? v : 36; }   /* CAD-1188（翔伍 12/16「やっぱ基本36×45にしよう」）：野縁の基本は36×45 */
function tjB840(){ const v = +S.tenjoSecB; return v >= 15 && v <= 120 ? v : 45; }
function jsB840(){ const v = +S.joistSec; return v >= 30 && v <= 150 ? v : 45; }
function gbParse(s){ if (/ケイカル板/.test(s)){ const m = s.match(/([\d.]+)/); return ["ケイカル板", m ? +m[1] : 6]; } if (/シージングボード/.test(s)){ const m = s.match(/([\d.]+)/); return ["シージングボード", m ? +m[1] : 9.5]; } if (/ラワン合板/.test(s)){ const m = s.match(/([\d.]+)/); return ["ラワン合板", m ? +m[1] : 5.5]; } if (/Mクロス/.test(s)){ const m = s.match(/([\d.]+)/); return ["Mクロス", m ? +m[1] : 9.5]; } const m = s.match(/(強化)?石膏ボード\s*([\d.]+)/); return [m && m[1] ? "強化石膏ボード" : "石膏ボード", m ? +m[2] : 12.5]; }
let lastText = "", custText = "";
/* CAD-427：建て方の目安の設定。初期値＝3坪に1人・面材は2割増し（翔伍の決定 2026-11-20）。
   人による・家の凝り方によるので仕様の画面で変えられる形に（翔伍の追加指示 2026-11-20）。
   保存は新しいキー gosei-meyasu-v1。既存の保存キーは触らない */
function meyasu427Cfg(){ try { const v = JSON.parse(localStorage.getItem("gosei-meyasu-v1") || "null"); if (v && +v.per > 0) return {per: +v.per, up: Math.max(0, +v.up || 0)}; } catch(e){} return {per: 3, up: 2}; }
function meyasu427Txt(x){ return String(Math.round(x * 100) / 100); }
function editMeetingNote25(item){
  if(!item) return;
  const box=$("mbox"), modal=$("modal");
  box.innerHTML='<h3><label for="note25">打ち合わせメモ</label></h3><textarea id="note25" rows="3" maxlength="400"></textarea><div class="row"><button class="btn sub" type="button">キャンセル</button><button class="btn pri" type="button">保存</button></div>';
  const field=box.querySelector("textarea"), [cancel,commit]=box.querySelectorAll("button");
  field.value=item.meetingNote || "";
  modal.hidden=false;field.focus();
  cancel.onclick=()=>{modal.hidden=true;};
  commit.onclick=()=>{
    const value=field.value.trim();
    if(value!==(item.meetingNote || "")){
      pushUndo();
      if(value){item.meetingNote=value; item.meetingPending=true;}
      else delete item.meetingNote;
      save();
    }
    modal.hidden=true;drawPlan();
  };
}
function queuePlanControls25(){
  if(HB.__controlFrame25) return;
  HB.__controlFrame25=requestAnimationFrame(()=>{HB.__controlFrame25=0;renderPlanControls25();});
}
function renderPlanControls25(){
  let panel=$("planControls25");
  if(panel) panel.hidden=true;
  document.body.classList.remove("nearCandidates25");
  if(!HB.__pageM || HB.__nbtut || !sel || $("selBar")?.hidden || !$("modal")?.hidden || typeof dragging!=="undefined" && dragging?.moved) return;
  const {t,i}=sel;
  const cs=HB.__cands || [];
  const overlap=cs.some(c=>c.t===t && c.i===i) ? cs.filter(c=>candLabel(c)) : [];
  const sa=t==="o" && S.sashes[i], swing=sa?.host && typeOf(sa)==="door";
  if(overlap.length<2 && !swing) return;
  let at=sel.tapMM || HB.__tap25;
  if(swing){
    const seg=hostSeg(sa.host);
    if(!seg) return;
    const [a,b]=seg, len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(!len) return;
    const u=b.map((v,k)=>(v-a[k])/len), n=[-u[1],u[0]];
    let sign=sa.flip&1 ? -1 : 1;
    if(sa.host.t==="e" && !inside(a.map((v,k)=>(v+b[k])/2+n[k]*50),pts())) sign=-sign;
    at=a.map((v,k)=>v+u[k]*(sa.pos+sa.w/2)+n[k]*sa.w*.7*sign);
  }
  if(!at || !HB.__planT || HB.__same502Arm && HB.__put) return;
  const svg=$("plan"), rect=svg.getBoundingClientRect(), matrix=svg.getScreenCTM();
  if(!matrix || !rect.width) return;
  const trans=HB.__planT, p=svg.createSVGPoint();p.x=trans.ox+at[0]*trans.s;p.y=trans.oy+at[1]*trans.s;
  const anchor=p.matrixTransform(matrix), clip=$("planWrap").getBoundingClientRect();
  const top=Math.max(0,rect.top,clip.top),bottom=Math.min(innerHeight,rect.bottom,clip.bottom);
  if(anchor.y<top || anchor.y>bottom || anchor.x<0 || anchor.x>innerWidth || bottom-top<50) return;
  if(!panel){panel=document.createElement("div");panel.id="planControls25";panel.setAttribute("role","group");panel.setAttribute("aria-label","図面上の操作");document.body.appendChild(panel);}
  const key=JSON.stringify([S.fi,t,i,swing,overlap.map(c=>[c.t,c.i,candLabel(c)])]);
  if(panel.dataset.key!==key){
    panel.dataset.key=key;panel.replaceChildren();
    const add=(label,act,on)=>{const b=document.createElement("button");b.type="button";b.textContent=label;if(on!=null)b.setAttribute("aria-pressed",String(on));b.onclick=act;panel.append(b);};
    if(overlap.length>1) for(const c of overlap) add(candLabel(c),()=>{sel={t:c.t,i:c.i,tapMM:HB.__tap25};flashAt=Date.now();drawPlan();},c.t===t && c.i===i);
    if(swing) add("開き反転",()=>{if(sel?.t==="o" && sel.i===i) $("sbFlip")?.click();});
  }
  panel.hidden=false;
  document.body.classList.toggle("nearCandidates25",overlap.length>1);
  panel.style.left=Math.max(4,Math.min(innerWidth-panel.offsetWidth-4,anchor.x-panel.offsetWidth/2))+"px";
  panel.style.top=(function(){var ph=panel.offsetHeight;if(bottom-top<ph+24)return Math.max(top,Math.min(bottom-ph,anchor.y-ph-7));return (anchor.y>(top+bottom)/2?top+6:bottom-ph-6);})()+"px";  /* CAD-628: 選んだ物から一番遠い側へ（磁石の反発） */
}

function meetingItems(state){
  const currentFloor = state.fi || 0;
  const floors = state.fl?.length ? state.fl : [{name:"1階"}];
  return floors.flatMap((floor, index) => {
    const drawing = index === currentFloor ? state : floor.snap;
    return [["o", drawing?.sashes], ["k", drawing?.tenken], ["p",drawing?.parts2D], ["e",drawing?.edges], ["lt",drawing?.lights]].flatMap(([type, objects]) =>
      (objects || []).flatMap((item, position) => item.meetingPending === true
        ? [{floor:index, floorName:floor.name, type, position, item}]
        : []));
  });
}
function renderMeetingSummary(items){
  if (!items.length) return "";
  return `<details class="meetingReview"><summary>次の打ち合わせで決める項目 <strong>${items.length}件</strong></summary>
    <p>詳細未確定の項目を含む概算です。仕様を決めたら、図面で項目を開いて「詳細を確定」を押してください。</p>
    <div>${items.map(({floor,floorName,type,position,item}) => {
      const name = type==="e" ? "外壁" : type==="p" ? "間仕切り" : type==="lt" ? (LTN[item.k] || "照明") : type === "o" ? item.name || item.cat : TKN[item.k] || item.k;
      const location = type === "o" ? `　図面の${position+1}番` : "";
      return `<button type="button" data-meeting-floor="${floor}" data-meeting-type="${type}" data-meeting-item="${position}"><b>${esc(floorName)}　${esc(name)}${location}${item.meetingNote ? `<span class="note25">${esc(item.meetingNote)}</span>` : ""}</b><small>図面で確認 ›</small></button>`;
    }).join("")}</div></details>`;
}
function bindMeetingSummary(){
  $("estTop").querySelector(".meetingReview")?.addEventListener("click", event => {
    const button=event.target.closest("[data-meeting-item]");
    if (!button) return;
    const {meetingFloor,meetingType,meetingItem}=button.dataset;
    go("M");
    if (+meetingFloor !== (S.fi || 0)) flSwitch(+meetingFloor);
    HB.__cands=[]; HB.__tap25=null;
    if(meetingType==="e"){
      const seg=hostSeg({t:"e",i:+meetingItem});
      if(seg) showPlaceActions(seg[0].map((v,k)=>(v+seg[1][k])/2),{t:"e",i:+meetingItem});
      return;
    }
    sel={t:meetingType,i:+meetingItem};
    flashAt=Date.now();
    drawPlan();
  });
}
function renderMeetingSelection(){
  const bar=$("selBar");
  if (!bar || bar.hidden) return;
  const item=sel?.t === "o" ? S.sashes[sel.i] : sel?.t === "k" ? S.tenken?.[sel.i] : sel?.t==="p" ? S.parts2D?.[sel.i] : sel?.t==="lt" ? S.lights?.[sel.i] : null;
  const old=bar.querySelector(".meetingStatus");
  const header=bar.querySelector(".r1");
  if (!item || !header){ old?.remove(); return; }
  const row=old || document.createElement("div");
  row.className="meetingStatus";
  const pending=item.meetingPending === true;
  row.innerHTML=pending ? '<span>詳細未確定</span><button type="button">詳細を確定</button>' : '<button type="button">次の打ち合わせに回す</button>';
  row.querySelector("button").onclick=()=>{
    pushUndo();
    if(pending) delete item.meetingPending;
    else item.meetingPending=true;
    save(); drawSelBar();
  };
  const note=document.createElement("button");note.type="button";note.textContent=item.meetingNote ? "メモを編集" : "メモを残す";
  note.dataset.cad606Note="1"; note.setAttribute("aria-label",note.textContent); note.title=note.textContent;
  note.innerHTML='<svg viewBox="0 0 32 32" width="25" height="25" aria-hidden="true"><rect x="4" y="3" width="19" height="25" rx="2" fill="#f4e8ce" stroke="#70563a" stroke-width="1.6"/><path d="M8 9h11M8 14h11M8 19h7" stroke="#9b8060" stroke-width="1.5"/><path d="M15 24l2-6L27 8l4 4-10 10z" fill="#b58b50" stroke="#634b30" stroke-width="1.4"/><path d="M15 24l2-6 4 4z" fill="#e7d4ad" stroke="#634b30"/></svg>';
  note.onclick=()=>editMeetingNote25(item);row.append(note);
  if(!old) header.after(row);
}

function drawEst(){
  $("estimateItems557").hidden = true;
  $("estimateNotes557").hidden = true;
  $("genba").value = S.genba || ""; $("startD").value = S.startD || ""; $("addr").value = S.addr || "";
  drawKotsu();
  if (S.mode !== "pt" && (unknown() || dimErr.length)){ $("mat").innerHTML = ""; $("estTop").innerHTML = ""; $("areaBox4").innerHTML = ""; $("matWarn").innerHTML = `<div class="warn">先に②で寸法を入れてください。</div>`; return; }
  HB.__frameErr154 = false;
  const C = calc(), missN = C.rows.filter(r => r.miss).length, avgN = C.rows.filter(r => r.avg && !r.note).length;
  if (HB.__frameErr154) C.frameErr154 = true;
  const tax = Math.round(C.mitsu * 0.1);
  const pending = meetingItems(S);
  $("estTop").innerHTML = `<span>${pending.length ? "概算見積（税込）" : "見積金額（税込）"}</span><strong>${fmt(Math.round(C.mitsu) + tax)}<small>円</small></strong>
    <dl class="estimateBreakdown">
      <div><dt>見積（税抜）</dt><dd>${fmt(Math.round(C.mitsu))}<small>円</small></dd></div>
      <div><dt>原価</dt><dd>${fmt(Math.round(C.genkaReal))}<small>円</small></dd></div>
      <div><dt>利益</dt><dd>${fmt(Math.round(C.mitsu - C.genkaReal))}<small>円</small></dd></div>
    </dl><p class="estimateNote">「仮」の単価は全国の目安です。</p>${renderMeetingSummary(pending)}`;
  bindMeetingSummary();
  const SK = [0, 3, 5, 8, 10];
  $("skCh").innerHTML = SK.map(v => `<button data-v="${v}" aria-pressed="${S.shokei.mode === "pct" && S.shokei.v === v}" type="button">${v ? v + "%" : "なし"}</button>`).join("") + `<button data-v="fix" aria-pressed="${S.shokei.mode === "fix"}" type="button">${S.shokei.mode === "fix" ? fmt(S.shokei.v) + "円" : "1式で入れる"}</button>`;
  $("skCh").querySelectorAll("button").forEach(b => b.onclick = () => { if (b.dataset.v === "fix") openPad({title: "諸経費（1式）", unit: "円", value: S.shokei.mode === "fix" ? S.shokei.v : "", done: v => { S.shokei = {mode: "fix", v: v || 0}; save(); drawEst(); }}); else { S.shokei = {mode: "pct", v: +b.dataset.v}; save(); drawEst(); } });
  { const o = C.ouen;
    $("ouenBox").innerHTML = `<button class="set" id="ouenBtn" type="button"><span>応援大工の人工<small>大工手間 合計 ${fmt(o.T, 1)}人工のうち／1日 ${fmt(o.wO)}円</small></span><b>${fmt(S.ouenN || 0, 1)}人工</b></button>` +
      (o.H > 0 ? `<div class="card" style="margin-top:6px;font-size:13px;background:#F1F8EC;border-color:#CFE5C0">自分 ${fmt(o.T - o.H, 1)}人工 ＋ 応援 ${fmt(o.H, 1)}人工。お客様の金額はそのままで、原価が <b>${fmt(Math.round(o.diff))}円</b> 下がり、そのぶん利益が増えます（1人工あたり ${fmt(o.wN - o.wO)}円）。</div>` : "");
    $("ouenBtn").onclick = () => openPad({title: "応援大工の人工", sub: `大工手間は合計 ${fmt(o.T, 1)}人工。1日 ${fmt(o.wO)}円（単価表で変更）`, unit: "人工", value: S.ouenN || "", done: v => { S.ouenN = Math.min(v || 0, o.T); save(); drawEst(); }});
  }
  drawHojo(C); drawKoutei(C); drawTeian(C);
  $("aisatsuCh").innerHTML = [[0, "粗品なし"], [3, "3軒"], [5, "5軒"], [10, "10軒"]].map(([v, n]) => `<button data-v="${v}" aria-pressed="${(S.aisatsu || 0) === v}" type="button">${n}</button>`).join("");
  $("aisatsuCh").querySelectorAll("button").forEach(b => b.onclick = () => { S.aisatsu = +b.dataset.v; save(); drawEst(); });
  const ME = [10, 15, 20, 25, 30];
  $("mgEqCh").innerHTML = ME.map(v => `<button data-v="${v}" aria-pressed="${(S.marginEq ?? 15) === v}" type="button">${v}%</button>`).join("") + `<button data-v="o" type="button">${ME.includes(S.marginEq ?? 15) ? "ほか" : fmt(S.marginEq, 1) + "%"}</button>`;
  $("mgEqCh").querySelectorAll("button").forEach(b => b.onclick = () => { if (b.dataset.v === "o") openPad({title: "利益率（設備機器・外注）", unit: "%", value: S.marginEq, done: v => { if (v != null && v < 90){ S.marginEq = v; save(); drawEst(); } }}); else { S.marginEq = +b.dataset.v; save(); drawEst(); } });
  const MG = [20, 25, 30, 35, 40];
  $("mgCh").innerHTML = MG.map(v => `<button data-v="${v}" aria-pressed="${S.margin === v}" type="button">${v}%</button>`).join("") + `<button data-v="o" type="button">${MG.includes(S.margin) ? "ほか" : fmt(S.margin, 1) + "%"}</button>`;
  $("mgCh").querySelectorAll("button").forEach(b => b.onclick = () => { if (b.dataset.v === "o") openPad({title: "利益率", unit: "%", value: S.margin, done: v => { if (v && v < 90){ S.margin = v; save(); drawEst(); } }}); else { S.margin = +b.dataset.v; save(); drawEst(); } });
  $("areaBox4").innerHTML = C.pt ? "" : `<div><span>${C.two ? "延床" : "床"}</span><b>${fmt(C.nobeT, 2)}<small>坪</small></b></div><div><span>外壁（窓を引く）</span><b>${fmt(C.wallA, 1)}<small>㎡</small></b></div><div><span>屋根</span><b>${fmt(C.roofA, 1)}<small>㎡</small></b></div>`;
  const gm = C.gomi || {}, gL = GCAT.filter(([k]) => gm[k] && gm[k].m3 > 0), gT = gL.reduce((x, [k]) => x + gm[k].m3, 0), gK = gL.reduce((x, [k]) => x + gm[k].kg, 0);
  const gomiBox = gT > 0 ? `<div class="card" style="margin-top:10px;font-size:14px"><b>🗑 解体廃材の目安：約${fmt(gT, 1)}立米・約${fmt(Math.round(gK))}kg</b>${gL.map(([k, nm]) => `<div>・${nm} ${fmt(gm[k].m3, 2)}立米／${fmt(Math.round(gm[k].kg))}kg</div>`).join("")}<div style="color:var(--sub);font-size:12px;margin-top:4px">軽トラ（約1立米・350kg）なら約${Math.max(Math.ceil(gT), Math.ceil(gK / 350))}杯、2tダンプ（約2立米・2t）なら約${Math.max(Math.ceil(gT / 2), Math.ceil(gK / 2000))}台</div></div>` : "";
  $("matWarn").innerHTML = (C.rows.some(r => r && r.mu391) ? `<div class="warn"><b>大工手間（基本）の坪単価が未入力です。</b>単価表で自分の坪単価を入れてください。<button type="button" id="muGo391" style="margin-left:8px">単価表を開く</button></div>` : "") + (C.frameErr154 ? `<div class="warn"><b>柱・間柱を数えられなかったので、その分が見積に入っていません。</b>図面を確かめてから、もう一度見積を開いてください。</div>` : "") + gomiBox + (avgN ? `<div class="warn"><b>「仮」の行（${avgN}か所）は、単価表にないので全国の目安の単価で入れています。</b>タップすると自分の単価に直せます。</div>` : "") + (missN ? `<div class="warn">単価が出せない所が ${missN} か所あります。</div>` : "") + (isRect() || S.mode !== "zo" ? "" : `<div class="warn">L字などは、屋根・小屋組・大引を外まわりの四角で出した目安です。</div>`);
  const mg391 = $("muGo391"); if (mg391) mg391.onclick = () => go("P");   /* CAD-391：未入力の誘導ボタン */
  let sub = 0, html = `<tr><th>項目</th><th style="text-align:right">原価</th></tr>`;
  const subRow = () => { const r = sub ? `<tr class="sum"><td>小計</td><td class="cost">${fmt(Math.round(sub))}</td></tr>` : ""; sub = 0; return r; };
  const TR0 = TRADES[HB.__trade];
  const rowOrder = () => { const all = C.rows.map((r, i) => [r, i]); if (!TR0) return all; const el = all.filter(([r]) => !r.grp && !r.hide && TR0.re.test(r.name || "")); if (!el.length) return all; const ss = el.reduce((a, [r]) => a + (r.cost || 0), 0); return [[{grp: `${TR0.i} ${TR0.n}の工事　原価 ${fmt(Math.round(ss))}円`}, -1]].concat(el, [[{grp: "■ そのほかの工事"}, -1]], all.filter(x => !el.includes(x))); };
  const d249 = (() => {   /* CAD-249：手刻み／プレカットの差額（表示だけ・合計には入れない。式は calc00 の行と同一） */
    if (S.mode === "zo") return null;   /* CAD-391：新築・増築では刻み人工の行が無くなった（基本に含まれる）ため、差額の出しようがない */
    if (!C.rows.some(r => r.name === "刻み人工" || r.name === "プレカット加工費")) return null;
    const wk = workP("kizami"), wn = workP("ninku"), kRate = wk.avg && C.nobeT <= 15 ? 2 : wk.p, kizami = kRate * C.nobeT * wn.p;
    const wp = workP("precut"), wm = workP("precutMin"), wu = workP("precutUnpan"), precut = Math.max(wp.p * C.nobeT, wm.p) + wu.p + workP("precutHagara").p * C.nobeT;   /* CAD-877：羽柄・合板の加工費も */
    const d = S.precut ? kizami - precut : precut - kizami, man = Math.round(Math.abs(d) / 10000), sgn = d < 0 ? "\u2212" : "+";
    return S.precut ? `いまプレカット。手刻みにすると ${sgn}約${man}万円` : `いま手刻み。プレカットにすると ${sgn}約${man}万円`;
  })();
  const meyasuCfg427 = meyasu427Cfg();   /* CAD-427：建て方の目安の設定（仕様の画面で変更可） */
  const meyasu427 = (() => {   /* CAD-427：建て方の目安（表示だけ・金額には入れない。翔伍の決定 2026-11-20：延床○坪に1人、面材の家は○割増し、端数は切り上げ） */
    if (S.mode !== "zo" || C.pt || !(C.nobeT > 0)) return 0;
    return Math.ceil(C.nobeT / meyasuCfg427.per * (S.tr === "menzai" ? 1 + meyasuCfg427.up / 10 : 1) - 1e-9);
  })();
  const ord249 = rowOrder();
  let anch249 = -1; ord249.forEach(([r], j) => { if (r.name === "刻み人工" || r.name === "プレカット運搬費") anch249 = j; });
  if (anch249 < 0) ord249.forEach(([r], j) => { if (r.name === "プレカット加工費") anch249 = j; });
  ord249.forEach(([r, i], j249) => {
    if (r.hide) return;
    if (r.grp){ html += subRow() + `<tr class="grp"><td colspan="2">${r.grp}</td></tr>`; return; }
    sub += r.cost || 0;
    html += `<tr class="tap" data-row="${i}"><td>${esc(r.name)}${r.qty ? `　<b>${esc(r.qty)}</b>` : ""}<small>${esc(r.spec)}${r.note ? "・" + r.note : ""}${r.conv ? "・長さで換算" : ""}</small></td><td class="cost ${r.miss ? "miss" : ""}">${r.note ? "—" : r.miss ? "単価なし" : fmt(Math.round(r.cost))}${r.avg && !r.note ? `<span class="kari">仮</span>` : ""}</td></tr>`;
    if (d249 && j249 === anch249) html += `<tr class="diff249"><td colspan="2" style="font-size:13px;background:rgba(128,128,128,.13);color:inherit">${d249}</td></tr>`;   /* CAD-249：差額表示（表示だけ） */
    if (meyasu427 && r.name === "大工手間（基本）") html += `<tr class="meyasu427"><td colspan="2" style="font-size:13px;background:rgba(128,128,128,.13);color:inherit">建て方の目安 <b>${meyasu427}人</b>（延床 ${fmt(C.nobeT, 1)}坪・${meyasu427Txt(meyasuCfg427.per)}坪に1人${S.tr === "menzai" ? `・面材ありで${meyasu427Txt(meyasuCfg427.up)}割増し` : ""}）</td></tr>`;   /* CAD-427：建て方の目安（表示だけ） */
  });
  html += subRow() + `<tr class="sum"><td>原価合計</td><td class="cost">${fmt(Math.round(C.genka))}</td></tr><tr class="sum"><td>見積（税抜）利益率 ${fmt(S.margin, 1)}%・${fmt(S.marginEq ?? 15, 1)}%</td><td class="cost">${fmt(Math.round(C.mitsu))}</td></tr>`;
  $("mat").innerHTML = html;
  organizeEstimate557(C.rows);
  $("estimateItems557").hidden = false;
  $("estimateNotes557").hidden = false;
  const name = S.genba || "増築工事";
  lastText = `【${name}】内訳（原価）\n${C.two ? "2階建 延床" : "床"} ${fmt(C.nobeT, 2)}坪／天井高 ${fmt(S.ch)}${C.two ? "・" + fmt(S.ch2) : ""}／${(S.riku412 && S.roof === "kata") ? "陸屋根（勾配5/100・パラペット）" : {kata: "片流れ", kiri: "切妻", yose: (S.iri446 ? "入母屋" : "寄棟"), mune: "切妻（棟違い・招き）"}[S.roof]} ${fmt(S.k, 1)}寸\n柱 ${fmt(C.Lc)}／桁天 ${fmt(C.Hk)}\n\n` + C.rows.filter(r => !r.hide).map(r => r.grp ? `■${r.grp}` : `・${r.name} ${r.qty}（${r.spec}）… ${r.note ? r.note : r.miss ? "単価なし" : fmt(Math.round(r.cost)) + "円" + (r.avg ? "（仮・平均単価）" : "")}`).join("\n") + `${C.ouen && C.ouen.H > 0 ? `\n応援大工 ${fmt(C.ouen.H, 1)}人工（1日${fmt(C.ouen.wO)}円）… 原価 −${fmt(Math.round(C.ouen.diff))}円` : ""}\n\n原価合計 ${fmt(Math.round(C.genkaReal))}円\n利益率 大工・材料${fmt(S.margin, 1)}%／設備・外注${fmt(S.marginEq ?? 15, 1)}%\n見積（税抜）${fmt(Math.round(C.mitsu))}円`;
  custText = `${name} お見積り（概算）\n\n工事内容：増築${C.two ? "（2階建）" : ""} 延床 約${fmt(C.nobeT, 1)}坪（${fmt(C.nobe, 1)}㎡）\n天井高 ${fmt(S.ch)}mm／屋根 ${(S.riku412 && S.roof === "kata") ? "陸屋根（勾配5/100・パラペット）" : {kata: "片流れ", kiri: "切妻", yose: (S.iri446 ? "入母屋" : "寄棟"), mune: "切妻（棟違い・招き）"}[S.roof]}／外壁 ${{siding: "サイディング", yakisugi: "焼杉", nuri: "塗り壁"}[S.gaiheki]}${S.sashes.some(s => sState(s) !== "keep") ? `\nサッシ ${S.sashes.filter(s => sState(s) !== "keep").reduce((a, s) => a + s.n, 0)}か所` : ""}\n\n概算金額 ${fmt(Math.round(C.mitsu))}円（税抜）\n消費税 ${fmt(tax)}円\n合計 ${fmt(Math.round(C.mitsu) + tax)}円（税込）${HB.__kouteiDays ? `\n工期の目安：約${HB.__kouteiDays}日` : ""}\n\n※概算のため、現地調査後に正式なお見積りをお出しします。\n（会社名）`;
  if (C.rf){
    const FL = {none: "", fin: "床 重ね張り", base: "床 下地合板＋仕上げ", frame: "床 床組から改修", joist: "床 根太からやり替え", strip: "床 はがして張替え", tat: "床 畳から床へ", new: "床 土間に床を新設", oki: "床 置き床"}[S.rfFloor], WL = {none: "", cloth: "壁 クロス張替え", board: "壁 ボード張替え"}[S.rfWall], CL = {none: "", cloth: "天井 クロス張替え", board: "天井 ボード張替え", frame: "天井 下地から改修"}[S.rfCeil];
    const nm = S.genba || "内装リフォーム工事", what = [FL, WL, CL].filter(Boolean).join("・");
    lastText = `【${nm}】内訳（原価）\n部屋 ${fmt(C.tsubo, 2)}坪（${fmt(C.area, 1)}㎡）／天井高 ${fmt(S.ch)}\n${what}\n\n` + lastText.split("\n\n").slice(1).join("\n\n");
    custText = `${nm} お見積り（概算）\n\n工事内容：内装改修 約${fmt(C.tsubo, 1)}坪（${fmt(C.area, 1)}㎡）\n${what}${S.sashes.some(s => sState(s) !== "keep") ? `\n建具・窓 ${S.sashes.filter(s => sState(s) !== "keep").reduce((a, s) => a + s.n, 0)}か所${S.sashes.some(s => sState(s) === "ip") ? `（うちインプラス ${S.sashes.filter(s => sState(s) === "ip").reduce((a, s) => a + s.n, 0)}か所）` : ""}` : ""}\n\n概算金額 ${fmt(Math.round(C.mitsu))}円（税抜）\n消費税 ${fmt(tax)}円\n合計 ${fmt(Math.round(C.mitsu) + tax)}円（税込）\n\n※概算のため、現地調査後に正式なお見積りをお出しします。\n（会社名）`;
  }
  if (C.pt){
    const nm = S.genba || "工事", names = S.extras.map(e => e.k === "free" ? (e.name || "自由項目") : EXT[e.k].n.replace(/（.*）/, "")).join("・");
    lastText = `【${nm}】内訳（原価）\n${names}\n\n` + lastText.split("\n\n").slice(1).join("\n\n");
    custText = `${nm} お見積り（概算）\n\n工事内容：${names || "—"}\n\n概算金額 ${fmt(Math.round(C.mitsu))}円（税抜）\n消費税 ${fmt(tax)}円\n合計 ${fmt(Math.round(C.mitsu) + tax)}円（税込）\n\n※概算のため、現地調査後に正式なお見積りをお出しします。\n（会社名）`;
  }
  const dd = S.extras.filter(e => e.k === "dodai");
  if (dd.length){
    const m = dd[0].method === "mashi" ? "基礎増し打ち" : "ケミカルアンカー";
    const ex = `\n\n【土台と基礎の緊結方法について】\n今回は「${m}」でお見積りしています。\n・ケミカルアンカー：今の基礎に穴をあけ、薬剤で固めるボルトで土台と基礎をつなぎます。工期が短く、費用もおさえられます。\n・基礎増し打ち：今の基礎の横に新しくコンクリートを打ち足し、アンカーボルトで土台を固定します。基礎の補強にもなりますが、費用と日数がかかります。\nご契約前に、どちらにするかご相談させてください。`;
    custText = custText.replace(/\n+（会社名）$/, ex + "\n\n（会社名）");
    lastText += `\n（土台の緊結：${m}）`;
  }
}

function organizeEstimate557(estimateRows){
  const table = $("mat");
  const opened = HB.__openEstimate557 ||= new Set();
  let section;
  const duplicateCount = new Map();
  const names = new Set();

  const finish = () => {
    if (!section || !section.rows.length) return;
    const {header, rows} = section;
    const name = header.cells[0].textContent;
    const index = (duplicateCount.get(name) || 0) + 1;
    duplicateCount.set(name, index);
    const key = S.mode + ":" + name + ":" + index;
    const notice = /^(ご注意|■ \d+階)/.test(name);
    const subtotal = rows.find(r => r.classList.contains("sum"));
    const button = document.createElement("button");
    button.type = "button";
    button.className = "estimateToggle557";
    const title = document.createElement("span");
    title.textContent = name.replace(/　原価 [\d,]+円$/, "");
    const price = document.createElement("span");
    if (!notice) price.textContent = (subtotal ? subtotal.cells[1].textContent : "0") + "円";
    button.append(title, price);
    header.cells[0].replaceChildren(button);
    const update = (expanded) => {
      button.setAttribute("aria-expanded", String(expanded));
      rows.forEach(row => { row.hidden = !expanded; });
    };
    button.onclick = () => {
      const expand = button.getAttribute("aria-expanded") === "false";
      if (notice) {
        if (expand) opened.delete(key); else opened.add(key);
      } else {
        if (expand) opened.add(key); else opened.delete(key);
      }
      update(expand);
    };
    update(notice ? !opened.has(key) : opened.has(key));
    names.add(key);
  };

  for (const row of Array.from(table.rows)){
    if (row.classList.contains("grp")){
      finish();
      section = {header:row, rows:[]};
    } else if (row.classList.contains("sum") && row.cells[0].textContent !== "小計"){
      finish();
      section = null;
    } else if (section) section.rows.push(row);

    if (!row.hasAttribute("data-row")) continue;
    const item = estimateRows[Number(row.dataset.row)];
    row.onclick = () => fixRow(item);
    // Link only when the wording identifies a specific specification tab.
    const floor = /^(フローリング張り|床 (フローリング|フロアタイル|無垢板|CF|土間|置き床|小上がり))/.test(item.name);
    const wall = /^壁 (塗装|珪藻土|漆喰|聚楽)/.test(item.name);
    const ceiling = /^天井 塗装/.test(item.name);
    if (S.mode !== "pt" && (floor || wall || ceiling)){
      const tab = floor ? "床" : wall ? "壁" : "天井";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "estimateSpec557";
      edit.textContent = tab + "の仕様を確認";
      edit.onclick = (event) => {
        event.stopPropagation();
        go(4);
        HB.__selectSpecTab557?.(tab);
        window.scrollTo(0, 0);
      };
      row.cells[0].append(edit);
    }
  }
  finish();
  for (const key of opened){
    if (key.startsWith(S.mode + ":") && !names.has(key)) opened.delete(key);
  }
}
function fixRow(r){
  if (!r || !r.fix) return;
  const f = r.fix;
  if (f.kind === "daikuBase391"){ openPad({title: "大工手間 基本坪単価", sub: PR.work.daikuTsubo ? "原価の単価（空のまま決定で初期値に戻ります）" : `初期値 ${fmt(workP("daikuTsubo").p)}円/坪（棟上げ込み）で計算しています。自分の単価に変えられます`, unit: "円/坪", value: workP("daikuTsubo").p || "", done: v => { PR.work.daikuTsubo = v || 0; saveP(); drawEst(); }}); }
  else if (f.kind === "work"){ if (window.TE1004 && TE1004.has(f.key) && TE1004.ask(f.key, drawEst)) return; const w = WORK.find(x => x[0] === f.key); openPad({title: w[1], sub: PR.work[f.key] ? "原価の単価" : `今は平均 ${fmt(w[4])}（仮）`, unit: w[2], value: PR.work[f.key] || "", done: v => { PR.work[f.key] = v || 0; if (PR.d1004) delete PR.d1004[f.key]; saveP(); drawEst(); }}); }
  else if (f.kind === "teika379"){ const mk = f.maker; openPad({title: `${mk} の掛率`, sub: KAKE379.by[mk] ? "メーカー別の掛率です（空のまま決定で、全体の掛率に戻ります）" : `今は全体の掛率 ${fmt(KAKE379.all, 1)}% を使っています`, unit: "%", value: KAKE379.by[mk] || "", done: v => { if (v == null || !(v > 0)) delete KAKE379.by[mk]; else KAKE379.by[mk] = v; saveKake379(); drawEst(); }}); }
  else if (f.kind === "wcat1212") wcErabi1212(f);   /* CAD-1212：値段の無い壁・天井の商品は、選び直す */
  else if (f.kind === "ninku") openPad({title: "大工の人工（この現場）", sub: `空のまま決定で、坪${fmt(workP("ninkuT").p, 1)}人工の自動に戻ります`, unit: "人工", value: S.ninkuN || "", done: v => { S.ninkuN = v || null; save(); drawEst(); }});
  else if (f.kind === "kotsu"){ const K = S.kotsu = S.kotsu || {}; openPad({title: "現場までの距離（片道）", unit: "km", value: K.km || "", done: v => { K.km = v || 0; save(); drawEst(); }}); }
  else if (f.kind === "shokei") openPad({title: "諸経費（1式）", unit: "円", value: S.shokei.mode === "fix" ? S.shokei.v : "", done: v => { S.shokei = {mode: "fix", v: v || 0}; save(); drawEst(); }});
  else if (f.kind === "shobun") openPad({title: "処分費", unit: "円", value: S.shobun || "", done: v => { S.shobun = v || 0; save(); drawEst(); }});
  else if (f.kind === "sash") go(4);
  else if (r.miss || r.avg) editItem(-1, f.kind === "lumber" ? {name: `${f.sp} ${f.a === f.b ? f.a + "角" : f.a + "×" + f.b} ${f.len / 1000}m`, cat: "木材", sp: f.sp, t: f.a, w: f.b, len: f.len, unit: "本", qty: 1, price: ""}
    : f.kind === "sheet" ? {name: `${f.cat} ${f.t}mm ${f.w}×${f.len}`, cat: f.cat, sp: "", t: f.t, w: f.w, len: f.len, unit: "枚", qty: 1, price: ""}
    : {name: f.name, cat: f.cat, sp: "", t: 0, w: 0, len: 0, unit: f.cat === "釘" ? "箱" : "本", qty: f.cat === "釘" ? 0 : 1, price: ""}, drawEst);
  else go("P");
}
$("genba").addEventListener("input", () => { S.genba = $("genba").value; save(); });
$("genba").addEventListener("change", drawEst);
function sendSheet(title, text){ text = coFill(text);
  $("mbox").innerHTML = `<h3>${esc(title)}</h3>
    <textarea id="sendTx" readonly style="width:100%;height:240px;font:inherit;font-size:14px;border:2px solid var(--line);border-radius:10px;padding:8px;color:var(--ink);background:#fff">${esc(text)}</textarea>
    <div class="row"><button class="btn" id="sendCopy" type="button">コピー</button><a class="btn pri" id="sendLine" href="https://line.me/R/share?text=${encodeURIComponent(text)}" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:center;text-decoration:none;background:#06C755;border-color:#06C755">LINEで送る</a></div>
    <div class="row"><button class="btn sub" id="sendClose" type="button">閉じる</button></div>`;
  $("modal").hidden = false;
  $("sendClose").onclick = () => { $("modal").hidden = true; };
  $("sendCopy").onclick = async () => {
    const ta = $("sendTx");
    try { await navigator.clipboard.writeText(text); toast("コピーしました"); return; } catch(e){}
    try { ta.removeAttribute("readonly"); ta.focus(); ta.select(); ta.setSelectionRange(0, text.length); const ok = document.execCommand("copy"); ta.setAttribute("readonly", ""); toast(ok ? "コピーしました" : "文字を長押ししてコピーしてください"); } catch(e){ toast("文字を長押ししてコピーしてください"); }
  };
}
$("copyBtn").addEventListener("click", () => sendSheet("原価内訳（社内用）", lastText));
