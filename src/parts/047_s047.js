
/* ---------- 屋根の仕様（瓦／軽い）と、梁間を飛ばせない時の「内部の柱・桁・基礎」 ---------- */
function roofKey(){ return S.mode !== "zo" || S.roofW === "light" ? "roofFin" : S.roofW === "slate" ? "roofSlate" : "roofKawara"; }
function roofLbl(n){ return S.mode === "zo" ? n + "（" + roofNm410() + "）" : n; }
/* CAD-410：屋根の重さは3種類（瓦・スレート・ガルバ）。呼び方・荷重はここだけで決める */
function roofNm410(){ return S.roofW === "light" ? "ガルバ" : S.roofW === "slate" ? "スレート" : "瓦"; }
/* CAD-412：棟違いの段差の高窓。S.muneWin＝{n: 数, w: 幅}。高さは段差から自動（段差−枠と雨押えの分250、最大600、200未満は付けられない） */
function muneWin412(){
  try { const R = roof(); if (!R.mune) return {n: 0}; const mw = S.muneWin || {}, n = Math.max(0, Math.min(6, +mw.n || 0)), w = +mw.w || 1690;
    const h = Math.min(600, Math.floor((R.step - 250) / 10) * 10); if (!n || h < 200) return {n: 0, tooLow: n > 0, h, w};
    const fit = Math.max(0, Math.floor(R.D / (w + 455))); return {n: Math.min(n, Math.max(1, fit)), w, h, cut: n > fit}; } catch(e){ return {n: 0}; }
}
function roofQ410(){ return S.roofW === "light" ? 0.9 : S.roofW === "slate" ? 1.1 : 1.5; }
/* CAD-406（Opus）：梁の材料と、たわみの決まり。
   たわみは平12建告1459号（変形増大係数2を掛けて L/250 以下）に合わせる（以前は L/200 で甘かった）。
   材料は米松（無等級：E=10000・長期fb=1.1/3×28.2=10.3）が標準。S.hariMat==="glu" で集成材（E105-F300：E=10500・fb=11.0）。 */
function beamMat406(){ return S.hariMat === "glu" ? {E: 10500, fb: 11.0, nm: "集成材"} : {E: 10000, fb: 10.3, nm: "米松"}; }
const DEFL406 = 250;
// 小屋梁（梁幅105）の、飛ばせる梁間の目安：曲げとたわみ(L/250・変形増大係数2)。上限×0.8（仕口の欠き込み分の余裕）、455mm単位
function beamLimit(h){
  const MT = beamMat406(), hh = h || +S.hari || 180, b = 105, E = MT.E, fb = MT.fb, q = roofQ410(), w = q * (+S.hariP || 1820) / 1000;
  const Z = b * hh * hh / 6, I = b * hh * hh * hh / 12, Lb = Math.sqrt(8 * fb * Z / w), Ld = Math.cbrt(384 * E * I / (5 * 2 * w * DEFL406));
  return Math.max(910, Math.floor((Math.min(Lb, Ld) * 0.8 + 45) / 455) * 455);
}
function beamNeeded(span){ for (let h = 150; h <= 390; h += 30) if (beamLimit(h) >= span) return h; return null; }
/* CAD-406：荷重 q(kN/㎡)・受け持ち幅 trib(mm) の梁(幅105・せいh)が飛ばせる長さ（曲げ・たわみL/250・変形増大2・×0.8・455単位） */
function spanLim406(h, q, trib){
  const MT = beamMat406(), b = 105, w = q * trib / 1000, Z = b * h * h / 6, I = b * h * h * h / 12;
  const Lb = Math.sqrt(8 * MT.fb * Z / w), Ld = Math.cbrt(384 * MT.E * I / (5 * 2 * w * DEFL406));
  return Math.max(910, Math.floor((Math.min(Lb, Ld) * 0.8 + 45) / 455) * 455);
}
const FLOORQ406 = 2.4;   // 2階の床：床0.6＋1階天井0.2＋積載1.3（大梁・柱・基礎用）＋間仕切り0.3（kN/㎡）
/* 内部の桁の列数。CAD-406：寄棟も切妻と同じ（桁行の真ん中の小屋梁は同じ掛け方）。2階建ては2階床梁（105×胴差せい・910間隔）の荷重でも見て、多い方 */
function zoInt(W, D, yose, two){
  try {
    if (S.mode !== "zo" || !(W > 0) || !(D > 0)) return {n: 0, rows: 0};
    const limR = beamLimit(), rowsR = Math.max(0, Math.ceil(W / limR - 1e-9) - 1);
    let rows = rowsR, lim = limR, rowsF = 0, limF = 0;
    if (two){ limF = spanLim406(+S.dosa || 240, FLOORQ406, 910); rowsF = Math.max(0, Math.ceil(W / limF - 1e-9) - 1); if (rowsF > rows){ rows = rowsF; lim = limF; } }
    const per = Math.max(0, Math.ceil(D / (+S.colP || 1820) - 1e-9) - 1);
    return {n: rows * per, rows: per > 0 ? rows : 0, per, lim, W, D, rowsR, rowsF, limR, limF, two: !!two};
  } catch(e){ return {n: 0, rows: 0}; }
}
/* CAD-406 段階2：内部の線の正本。見積（内部の桁・柱・基礎・鋼製束）と3つの伏図は全部ここから取る。
   1) 内部の桁の線（sup）：梁間を等分→910通り→端から455以上（従来通り）。そこから±910以内に間仕切り（長さ1365以上）があれば、その壁の上に寄せる。
      壁の中に桁・柱・基礎が入るので、部屋の真ん中に独立柱が出ない。
   2) 内部の基礎（kiso）：桁の線の下すべて＋、基礎で囲まれた1区画が20㎡または長い辺5460を超える間は、いちばん広い所を半分に割る線を足す
      （その線も±910以内の間仕切りに寄せる。無ければ910通り）。ベタ基礎の床版の目安。布基礎も同じ線（大引・間仕切りの下）。
   3) 長さは輪郭で切って（lineSegs）測る。見積のメーター数＝基礎伏図の線。 */
const KISO_AMAX406 = 20e6, KISO_SMAX406 = 5460;
function intLines406(){
  const out = {sup: [], kiso: [], rows: 0, kisoM: 0};
  try {
    if (S.mode !== "zo") return out;
    const R = roof(), b = bbox(); if (!(b.w > 0 && b.h > 0)) return out;
    const zi = zoInt(R.W, R.D, S.roof === "yose", R.two);
    const F = framePos(), M1 = (typeof MOD !== "undefined" && MOD) ? MOD : 227.5, M2 = M1 * 2, M4 = M1 * 4;
    const pr = (F.runs || []).filter(r => r.kind === "p" && (!r.wf || r.wf === "full") && r.L >= 1365 &&   /* CAD-999：腰壁・垂れ壁・開放・ふかし壁の上に桁は通せない */ (r.ops || []).reduce((a, o) => a + (o[1] - o[0]), 0) < r.L * 0.6);
    const lo = ax => ax === "y" ? b.y0 : b.x0, hi = ax => ax === "y" ? b.y1 : b.x1;
    const snap = (ax, ideal, a, c, taken) => {
      let best = null;
      pr.forEach(r => {
        if (ax === "y" ? Math.abs(r.uy) > 0.02 : Math.abs(r.ux) > 0.02) return;
        const v = ax === "y" ? r.ay : r.ax;
        if (v <= a + 455 || v >= c - 455 || Math.abs(v - ideal) > 910) return;
        if (taken.some(t => Math.abs(t - v) < 910)) return;
        if (best === null || Math.abs(v - ideal) < Math.abs(best - ideal)) best = v;
      });
      return best;
    };
    const spanY = !!R.spanY, ax = spanY ? "y" : "x", org = lo(ax), span = spanY ? b.h : b.w;
    /* 910通り→455通り→等分の順に試し、線と線（壁と線）の間が飛ばせる長さ（zi.lim）を超えない置き方を取る */
    const place = (grid, useWall) => {
      const res = [], tk = [];
      for (let i2 = 1; i2 <= (zi.rows || 0); i2++){
        let lc = org + span * i2 / (zi.rows + 1);
        if (grid && span > grid * 2) lc = Math.max(org + M2, Math.min(org + span - M2, org + Math.round((lc - org) / grid) * grid));
        const v = useWall ? snap(ax, lc, org, org + span, tk) : null, c = v !== null ? v : lc;
        tk.push(c); res.push({axis: ax, c, wall: v !== null});
      }
      const p = [org].concat(res.map(l => l.c).sort((u, w) => u - w), [org + span]);
      let g = 0; for (let k = 0; k + 1 < p.length; k++) g = Math.max(g, p[k + 1] - p[k]);
      return {res, ok: !(zi.lim > 0) || g <= zi.lim + 1};
    };
    let pick = null;
    [[M4, true], [M2, true], [M4, false], [M2, false], [0, false]].some(o => { const t2 = place(o[0], o[1]); if (t2.ok){ pick = t2.res; return true; } if (!pick) pick = t2.res; return false; });
    out.sup = pick || [];
    out.rows = out.sup.length;
    if (S.kisoNew !== false){
      const cs = {x: [], y: []}; out.sup.forEach(l => cs[l.axis].push(l.c));
      const add = [];
      const big = a2 => { const p = [lo(a2)].concat(cs[a2].slice().sort((u, v) => u - v), [hi(a2)]); let g = {d: 0, a: p[0], c: p[1]}; for (let k = 0; k + 1 < p.length; k++) if (p[k + 1] - p[k] > g.d) g = {d: p[k + 1] - p[k], a: p[k], c: p[k + 1]}; return g; };
      for (let it = 0; it < 16; it++){
        const gx = big("x"), gy = big("y");
        if (gx.d * gy.d <= KISO_AMAX406 && gx.d <= KISO_SMAX406 && gy.d <= KISO_SMAX406) break;
        const a2 = gx.d >= gy.d ? "x" : "y", g = a2 === "x" ? gx : gy;
        let mid = lo(a2) + Math.round((g.a + g.d / 2 - lo(a2)) / 910) * 910;
        if (mid - g.a < 910 || g.c - mid < 910) mid = g.a + g.d / 2;
        const v = snap(a2, mid, g.a, g.c, cs[a2]), c = v !== null ? v : mid;
        cs[a2].push(c); add.push({axis: a2, c, wall: v !== null});
      }
      out.kiso = out.sup.map(l => ({axis: l.axis, c: l.c, wall: l.wall, sup: true})).concat(add);
      let m = 0;
      out.kiso.forEach(l => { const sg = typeof lineSegs === "function" ? lineSegs(l.axis, l.c) : [[l.axis === "y" ? b.x0 : b.y0, l.axis === "y" ? b.x1 : b.y1]]; l.segs = sg; sg.forEach(q => m += q[1] - q[0]); });
      out.kisoM = m / 1000;
    }
  } catch(e){}
  return out;
}
/* CAD-400案：鋼製束は、内部の基礎（内部の桁の通りの下）に大引が乗るので、その線の上には要らない。
   基礎の線の決め方は intPostList と同じ（等分→910通りに寄せ→端から455以上）。位置は構造計算の前の目安。
   最寄りの格子線（剛床の大引・小つなぎ）に寄せて、その線上の交点を束から除く（見積と床伏図でそろえる）。 */
function kisoEx264(A, B, alongX){
  const ex = {A: [], B: []};
  try {
    if (S.mode !== "zo") return ex;
    intLines406().kiso.forEach(l => {   /* CAD-406：内部の基礎の線（桁の下＋区画を割る線）すべて。線の上の束は除く */
      const useA = (l.axis === "y") === !!alongX, arr = useA ? A.pos : B.pos, dst = useA ? ex.A : ex.B;
      let best = null;
      arr.forEach(v => { if (Math.abs(v - l.c) <= 455 && (best === null || Math.abs(v - l.c) < Math.abs(best - l.c))) best = v; });
      if (best !== null && !dst.includes(best)) dst.push(best);
    });
  } catch(e){}
  return ex;
}
function kisoOn264(ex, p, c){ return ex.A.some(v => Math.abs(v - p) < 1) || ex.B.some(v => Math.abs(v - c) < 1); }
/* CAD-344：内部の柱の位置と本数の正本。支持ライン（内部の桁の通り）と
   間仕切りの交点だけに立てる（決まり：内部の柱は梁の交点・壁の上にだけ。
   部屋の真ん中の等分格子には立てない）。
   - ラインの位置の決め方は従来通り（等分→910通りに寄せ→端から455以上）。
   - 交点が framePos の柱と重なる所は、同じ柱なので数えない。
   - 開口の中・開放形の間仕切りとの交点・外周の上には立てない。
   完成図の表示（pvFrame）と見積（内部の柱・金物・ご注意行）はここでそろえる。 */
function intPostList(){
  try {
    if (S.mode !== "zo") return {list: [], n: 0};
    const IL = intLines406(); if (!IL.sup.length) return {list: [], n: 0};
    const b = bbox(), F = framePos();
    const wallK = new Set((F.posts || []).map(p => Math.round(p.x * 2) + "," + Math.round(p.y * 2)));
    const pruns = (F.runs || []).filter(r => r.kind === "p" && !r.op);
    const out = [], seen = new Set();
    IL.sup.forEach(Ln => {
      const spanY = Ln.axis === "y", lc = Ln.c;
      pruns.forEach(r => {
        const den = spanY ? r.uy : r.ux;
        if (Math.abs(den) < 1e-9) return;
        const t = spanY ? (lc - r.ay) / r.uy : (lc - r.ax) / r.ux;
        if (t < -1e-9 || t > r.L + 1e-9) return;
        const px = r.ax + r.ux * t, py = r.ay + r.uy * t;
        if (px <= b.x0 + 1 || px >= b.x1 - 1 || py <= b.y0 + 1 || py >= b.y1 - 1) return;
        if ((r.ops || []).some(o => t > o[0] + 1 && t < o[1] - 1)) return;
        const kk = Math.round(px * 2) + "," + Math.round(py * 2);
        if (wallK.has(kk) || seen.has(kk)) return;
        seen.add(kk);
        out.push({x: px, y: py});
      });
    });
    /* CAD-406：使う人が「ここに柱」と決めた所（S.userPosts406＝[{x,y}]。□をタップして決める）。線の上にある物だけ数える */
    (S.userPosts406 || []).forEach(u => {
      if (!IL.sup.some(Ln => Math.abs((Ln.axis === "y" ? u.y : u.x) - Ln.c) < 2)) return;
      const kk = Math.round(u.x * 2) + "," + Math.round(u.y * 2);
      if (wallK.has(kk) || seen.has(kk)) return;
      seen.add(kk); out.push({x: u.x, y: u.y, user: true});
    });
    out.sort((a, c) => a.x - c.x || a.y - c.y);
    return {list: out, n: out.length};
  } catch(e){ return {list: [], n: 0}; }
}
/* CAD-402：内部の桁（柱の上）の梁せい。小屋梁の目安（beamLimit）は小屋梁1本分の荷重だが、内部の桁は両側の小屋梁を受けるので
   荷重の幅（受け持ち幅＝梁間÷(列数+1)）で計算し直す。柱と柱の間（柱が無ければ壁から壁まで）が飛ばせない時は、柱を足さず
   （部屋の真ん中に独立柱が出るため）梁せいを大きくする。390でも足りない・4m材を超える時は、足りないことを見積に出す（目安）。 */
function girderLimit402(h, trib, qq){
  const MT = beamMat406(), b = 105, E = MT.E, fb = MT.fb, q = qq || roofQ410(), w = q * Math.max(910, trib) / 1000;
  const Z = b * h * h / 6, I = b * h * h * h / 12, Lb = Math.sqrt(8 * fb * Z / w), Ld = Math.cbrt(384 * E * I / (5 * 2 * w * DEFL406));
  return Math.max(910, Math.floor((Math.min(Lb, Ld) * 0.8 + 45) / 455) * 455);
}
/* CAD-406：柱が足りない時（Q2）。部屋の真ん中に自動で柱は立てない。順番：線を壁に寄せる（intLines406）→梁せいを上げる→
   それでも飛ばせない区間は、真ん中（910通り）に「柱か壁を入れる所」の印（prop）を出し、見積にはその柱を先に入れておく（足りないより余る方）。 */
function intGirderH(){
  const out = {h: +S.hari || 180, gap: 0, need: null, over: false, long4: false, msg: "", warn: "", prop: []};
  try {
    if (S.mode !== "zo") return out;
    const R = roof(), IL = intLines406(); if (!IL.sup.length) return out;
    const b = bbox(), F = framePos();
    const pl = intPostList().list || [];
    const trib = R.W / (IL.rows + 1), q = R.two ? FLOORQ406 : 0;
    const cap = Math.min(4000, girderLimit402(390, trib, q));
    let gap = 0;
    IL.sup.forEach(Ln => {
      const spanY = Ln.axis === "y", lc = Ln.c, a0 = spanY ? b.x0 : b.y0, a1 = spanY ? b.x1 : b.y1;
      const onL = p => Math.abs((spanY ? p.y : p.x) - lc) < 2;
      let xs = pl.filter(onL).concat((F.posts || []).filter(onL)).map(p => spanY ? p.x : p.y).concat([a0, a1]);
      for (let it = 0; it < 12; it++){
        xs = Array.from(new Set(xs.map(v => Math.round(v)))).sort((p, q2) => p - q2);
        let k0 = -1, g0 = 0; for (let k = 0; k + 1 < xs.length; k++) if (xs[k + 1] - xs[k] > g0){ g0 = xs[k + 1] - xs[k]; k0 = k; }
        if (g0 <= cap) break;
        let m = a0 + Math.round(((xs[k0] + xs[k0 + 1]) / 2 - a0) / 910) * 910;
        if (m - xs[k0] < 455 || xs[k0 + 1] - m < 455) m = (xs[k0] + xs[k0 + 1]) / 2;
        xs.push(m); out.prop.push(spanY ? {x: m, y: lc} : {x: lc, y: m});
      }
      for (let k = 0; k + 1 < xs.length; k++) gap = Math.max(gap, xs[k + 1] - xs[k]);
    });
    let need = null; for (let h = 150; h <= 390; h += 30) if (girderLimit402(h, trib, q) >= gap){ need = h; break; }
    out.gap = Math.round(gap); out.need = need;
    out.long4 = gap > 4000;
    out.over = need === null || out.long4;
    if (!out.over && need > out.h) out.h = need;
    if (!out.over && need > (+S.hari || 180)) out.msg = `。内部の桁は柱と柱の間が最大${fmt(out.gap)}mmなので105×${need}にしています`;
    if (out.prop.length) out.warn = `内部の桁を受ける柱が足りないので、図の□の${out.prop.length}か所に「柱か壁」を入れる前提で見積しています（収納や壁の位置に動かせます）`;
  } catch(e){}
  return out;
}
/* calc の旧ラッパー（別名 c0）は段階1で blk02 の統合 calc へ移設済み（後段：内部の柱・基礎の行）。この IIFE はラッパーだけだったため除去のみ。相方の roofKey/roofLbl/beamLimit/beamNeeded/zoInt はこのブロックに残る。 */
