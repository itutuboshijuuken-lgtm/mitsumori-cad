
/* ---------- CAD-406（Opus）：壁量は2025年4月改正の基準（経過措置は2026/3/31で終了）。
   必要壁量 Lw＝Ai・C0・Σwi／(0.0196・Afi)（cm/㎡）。「軽い屋根・重い屋根」の係数（15・11・33・29）は廃止。
   荷重は国の早見表（在来軸組・太陽光なし・標準の階高）から逆算した床面積あたりの値（kN/㎡）：
     屋根 X：瓦（ふき土無）1.50／金属板（ガルバ）0.81、外壁 Y：サイディング・焼杉 1.08／塗り壁（モルタル等）1.53、床＋積載 F：1.20
   平屋＝10.204×(X＋0.5Y)、2階建の1階＝10.204×(X＋1.5Y＋F)。早見表と一致（瓦＋サイディング 平屋21・1階44、瓦＋モルタル 平屋23・1階51）。
   筋交い 45×105 の壁倍率は2（たすき掛けは4）、1本が受け持つ長さは910mm。余裕1.2倍。
   面材（構造用合板9mm・N50@150）の壁倍率は2.5。開口の無い所で、幅910以上の所だけ数える。足りない分は筋交いを足す。 ---------- */
function wallCoef406(fl){
  const R406 = roof(), two = R406.two; let X = (S.roofW === "light" ? 0.81 : S.roofW === "slate" ? 1.20 : 1.50) + (S.solar ? 0.20 : 0);   /* 太陽光パネルあり（S.solar）は屋根に0.20を足す */ let Y = S.gaiheki === "nuri" ? 1.53 : 1.08, F = 1.20;
  /* CAD-458（Opus）：省エネ基準の断熱材の重さ（2025年改正の算定式の D1 天井断熱材・D3 外壁断熱材）。2025年4月から新築は省エネ基準が義務なので、新築・増築は「あり」が初期値。
     値は表計算ツールの初期値の考え方（大阪府内建築行政連絡協議会の手計算支援ツール：屋根断熱 GW24K 400mm＝100N/㎡、外壁断熱 GW24K 170mm＋胴縁＝外壁1㎡あたり70N）。
     外壁は床1㎡あたりに直して 0.095kN/㎡（外壁の面積÷床面積 約1.35）。田村ビルズの実物（1階39・2階19cm/㎡）と合う */
  if (S.shoene458 !== false){ X += 0.10; Y += 0.095; }
  /* CAD-409.1：2階建の2階は Ai を掛ける（Ai＝1＋(1/√α−α)×2T/(1＋3T)、α＝2階の重さ÷全体、T＝0.03h）。早見表の2階（瓦26・金属18）と一致 */
  if (two && fl === 2){ const a = (X + 0.5 * Y) / (X + 1.5 * Y + F), h = Math.max(5, ((R406.Hk || 6000) + (R406.W || 0) / 2 * (+S.k || 4) / 10) / 1000), T = 0.03 * h, A2 = 1 + (1 / Math.sqrt(a) - a) * 2 * T / (1 + 3 * T);
    return Math.round(10.204 * A2 * (X + 0.5 * Y) * (S.softGround ? 1.5 : 1)); }
  return Math.round(10.204 * (two ? X + 1.5 * Y + F : X + 0.5 * Y) * (S.softGround ? 1.5 : 1));   /* 軟弱地盤の指定区域（S.softGround）は C0＝0.3 なので1.5倍 */
}
// 外まわりの面材の効く長さ（cm）：X方向の壁・Y方向の壁それぞれ。開口を除き、幅910以上の所だけ
function menzaiLen406(){
  const out = {x: 0, y: 0};
  try {
    const F = framePos();
    (F.runs || []).filter(r => r.kind === "e").forEach(r => {
      const ops = (r.ops || []).slice().sort((a, c) => a[0] - c[0]);
      let t = 0, solid = 0;
      ops.forEach(o => { const seg = o[0] - t; if (seg >= 910) solid += seg; t = Math.max(t, o[1]); });
      if (r.L - t >= 910) solid += r.L - t;
      if (Math.abs(r.ux) >= Math.abs(r.uy)) out.x += solid / 10; else out.y += solid / 10;
    });
  } catch(e){}
  return out;
}
/* CAD-406：風の力に対する必要壁量（令46条・一般の地域 50cm/㎡。S.windC で 50〜75）。見付面積は床から1.35mより上。
   x＝X方向の力を受ける壁（横に通る壁）、y＝Y方向。妻側・平側の面の形は屋根の形から。 */
function windReq406(fl){
  const out = {x: 0, y: 0};
  try {
    const R = roof(), t = (+S.k || 4) / 10, W = R.W, D = R.D, cw = +S.windC || 50;
    const hw = Math.max(0, (R.Hk || 0) - (R.two && fl === 2 ? (R.Hd || 0) : (+S.dfl || 0)) - 1350), rise = (S.roof === "kata" ? W : W / 2) * t;
    /* CAD-458：見付面積に屋根の出（ケラバ・軒の出）と屋根の厚み（垂木・野地・屋根材 約150）を入れる。軒先は桁より 軒の出×勾配 だけ下がる所まで見える。
       田村ビルズの実物の見付面積と比べて、2階は実物よりやや大きく（安全側）、1階の差は階高の読みの差 */
    const kA = R.kerA || 0, kB = R.kerB || 0, nk = +S.noki || 0, TH = 150, drop = nk * t;
    const rW = (R.iri ? (D - 2 * R.ia) + R.ia * R.ia / (W / 2) : S.roof === "yose" ? (D + Math.max(0, D - W)) / 2 : D) + (S.roof === "yose" ? 0 : kA + kB);
    const eave = (D * hw + rW * (rise + drop + TH)) / 1e6;   // 平側の面（幅D＋ケラバ）
    const gW = W + 2 * nk;
    const gable = (W * hw + (S.roof === "yose" ? gW * (drop + TH) + W * rise / 2 : gW * (rise + drop) / 2 + gW * TH)) / 1e6;   // 妻側の面（幅W＋軒の出）
    if (R.spanY){ out.y = eave * cw; out.x = gable * cw; } else { out.x = eave * cw; out.y = gable * cw; }
  } catch(e){}
  return out;
}
/* CAD-409：筋交い1本ずつの長さ（置いた壁の幅と柱の長さの斜辺）。手で本数を入れた時は910幅で */
function braceLens409(Lc, F){
  try {
    if (S.tr === "suji" && S.sujiN != null) return Array(S.sujiN * F).fill(Math.hypot(910, Lc));
    const one = (WS, h) => { const o = []; WS.segs.forEach(sg => { const n = sg.kind === "tasuki" ? 2 : (sg.kind === "kata" || sg.kind === "menzaiKata") ? 1 : 0; for (let i = 0; i < n; i++) o.push(Math.round(Math.hypot(sg.L, h))); }); return o; };
    let all = one(wallSegs406(1), Lc);
    if (F > 1){ const R = roof(); all = all.concat(one(wallSegs406(2), R.Lc2 || Lc)); }   /* CAD-409.1：2階は2階の必要壁量で別に置く */
    return all;
  } catch(e){ return []; }
}
function wallReq406(fl){
  const area = areaMM() / 1e6, coef = wallCoef406(fl), req = area * coef, wd = windReq406(fl);
  return {area, coef, req, wd, rx: Math.max(req, wd.x), ry: Math.max(req, wd.y)};
}
/* CAD-409（Opus）：耐力壁の正本。壁を柱と柱の間ごとに区切り、1区間ずつ「なし・片筋交い・たすき・面材」を持つ。
   面材のパターンは外まわりの開口の無い区間が面材（倍率2.5）。足りない分は筋交いを自動で置く。
   自動の置き方は四分割法（建設省告示1352号）：X方向・Y方向それぞれ、両端の1/4の帯の壁量充足率が1を超えるよう先に置き、残りを角に近い所から。
   使う人がタップで決めた区間は S.braces406[区間id]（"none"|"kata"|"tasuki"|"menzai"）。見積の筋交いの本数・N値・耐力壁図は全部ここから。 */
const WALLF406 = {none: 0, kata: 2.0, tasuki: 4.0, get menzai(){ return typeof mzBai1189 === "function" ? mzBai1189() : 2.5; }, get menzaiKata(){ return (typeof mzBai1189 === "function" ? mzBai1189() : 2.5) + 2.0; }};   /* CAD-1189：面材の倍率は選んだ面材（タイガーEXボード2.3・ハイパー2.7・合板2.5） */
/* CAD-416（Opus）：階ごとの間取り。別の階の間取り（S.fl[k].snap）があれば、その階のデータを一時的に差し替えて計算し、すぐ元に戻す。
   階が1つだけ・別の階の保管が無い時は今まで通り（総2階＝1階と同じ並び）。戻す時は元の S を丸ごと元の値に入れ直す。 */
function withFloor416(fl, fn){
  try {
    /* CAD-765（Fable）：見積の合算中は、控えてある「合算する前の階」に差し替えて数える（中から重ねて呼ばれても、その都度その階に差し替える） */
    const P765 = window.__pure765;
    if (P765){ const t765 = fl === 2 ? P765.b : P765.a;
      if (t765 && t765.edges && t765.edges.length){ const k765 = {}; FLOOR_KEYS.forEach(k => { k765[k] = S[k]; });
        FLOOR_KEYS.forEach(k => { if (t765[k] !== undefined) S[k] = t765[k]; else delete S[k]; }); if (!S.sashes) S.sashes = [];
        try { solve(); return fn(); }
        finally { FLOOR_KEYS.forEach(k => { if (k765[k] !== undefined) S[k] = k765[k]; else delete S[k]; }); try { solve(); } catch(e){} } } }
    if (!Array.isArray(S.fl) || S.fl.length < 2) return fn();
    const idx = fl === 2 ? 1 : 0; if (idx === S.fi) return fn();
    const tgt = S.fl[idx] && S.fl[idx].snap; if (!tgt || !tgt.edges || !tgt.edges.length) return fn();
    const keep = {}; FLOOR_KEYS.forEach(k => { keep[k] = S[k]; });
    FLOOR_KEYS.forEach(k => { if (tgt[k] !== undefined) S[k] = tgt[k]; else delete S[k]; });
    if (!S.sashes) S.sashes = [];
    const w769 = window.__wf769; if (!w769) window.__wf769 = {keep: keep};   /* CAD-769：差し替えている間の印（元の階の中身）。骨組みの正本 KOZO が見る */
    try { solve(); return fn(); }
    finally { FLOOR_KEYS.forEach(k => { if (keep[k] !== undefined) S[k] = keep[k]; else delete S[k]; }); if (!w769) window.__wf769 = null; try { solve(); } catch(e){} }
  } catch(e){ return fn(); }
}
/* その階の外形と間仕切り（図面用） */
function fl416(fl){ return withFloor416(fl === 2 ? 2 : 1, () => ({p: pts().map(q => q.slice()), parts: (S.parts2D || []).filter(q => { try { return pState(q) !== "remove"; } catch(e){ return true; } }).map(q => ({x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2}))})); }
/* CAD-453（Opus）：片筋交いの向き（柱頭＝筋交いの上が付く柱）。
   ① 外周の角の柱：1階は筋交いの下（柱脚）を角に、2階は上（柱頭）を角に（CAD-456 で実物の柱壁伏図に合わせて修正）。
   ② 同じ通りで続く筋交いは、向きを交互に。1階は上どうしを真ん中の柱で合わせる（Λ）、2階は下どうし（V）。
   ③ 離れて1本ずつある筋交いは、その方向（X・Y）で右上がり・左上がりの数がそろうように。
   ④ 2階の筋交いは、真下の1階の筋交いと「くの字」（1階の上の端と2階の下の端が同じ柱）。その柱の金物（N値）が小さくなる。
   N値は柱頭側＋0.5・柱脚側−0.5（45×90片筋交いの補正）で、この向きのまま計算される。本数・壁量は変わらない。 */
function braceHeads453(out, below){
  try {
    const isK = sg => sg.kind === "kata" || sg.kind === "menzaiKata";
    const ks = out.segs.filter(isK); if (!ks.length) return;
    const corner = out.corner || new Set(), fix = new Map();
    const same = (P, Q) => Math.abs(P.x - Q.x) < 2 && Math.abs(P.y - Q.y) < 2;
    if (below && below.segs) ks.forEach(sg => { const d = below.segs.find(q => isK(q) && q.head && ((same(q.A, sg.A) && same(q.B, sg.B)) || (same(q.A, sg.B) && same(q.B, sg.A))));
      if (d){ const hP = d.head === d.a ? d.A : d.B; fix.set(sg, !same(hP, sg.B)); } });   /* くの字：1階の柱頭の柱＝2階の柱脚 → 2階の柱頭は反対の端（true＝柱頭がb側） */
    /* 同じ通りで続く筋交いの鎖 */
    const chains = []; let cur = null;
    out.segs.forEach((sg, i) => { const prev = out.segs[i - 1];
      if (isK(sg) && cur && prev && prev.ri === sg.ri && isK(prev) && prev.b === sg.a) cur.push(sg);
      else if (isK(sg)){ cur = [sg]; chains.push(cur); } else cur = null; });
    const lean = sg => { const up = sg.dirX ? sg.B.x > sg.A.x : sg.B.y > sg.A.y; return up === !!sg.hb; };   // 方向ごとの「傾き」：数をそろえる用
    const fill = (ch, i0, v) => { for (let i = i0; i < ch.length; i++) ch[i].hb = (i - i0) % 2 ? !v : v; for (let i = i0 - 1; i >= 0; i--) ch[i].hb = (i0 - i) % 2 ? !v : v; };
    const free = [];
    chains.forEach(ch => {
      const fi = ch.findIndex(sg => fix.has(sg));
      if (fi >= 0){ fill(ch, fi, fix.get(ch[fi])); ch.forEach(sg => { if (fix.has(sg)) sg.hb = fix.get(sg); }); return; }
      const c0 = corner.has(ch[0].a), c1 = corner.has(ch[ch.length - 1].b);
      /* CAD-456：田村ビルズの性能表示 柱壁伏図（綾羅木本町1-2）で答え合わせ。1階は角に筋交いの下（柱脚）、隣どうしは上（柱頭）を真ん中の柱で合わせる（Λ）。
         2階は1階と「くの字」になるので、角に上・隣どうしは下を合わせる（V）。真ん中の柱は左右の補正が打ち消し合ってN値が小さい（図面でも「い」「ろ」） */
      const top = out.fl === 2;
      if (c0 && c1 && ch.length > 1){   /* 両端が角：両方の角をそろえる。数が合わない時は真ん中の1組だけ同じ向き */
        const h = Math.ceil(ch.length / 2); for (let i = 0; i < ch.length; i++) ch[i].hb = i < h ? (top ? i % 2 === 1 : i % 2 === 0) : (top ? (ch.length - 1 - i) % 2 === 0 : (ch.length - 1 - i) % 2 === 1); return; }
      if (c0){ fill(ch, 0, !top); return; }
      if (c1){ fill(ch, ch.length - 1, top); return; }
      free.push(ch);
    });
    /* 角に付かない鎖：方向ごとに傾きの数をそろえる（長い鎖から） */
    free.sort((a, c) => c.length - a.length).forEach(ch => {
      if (ch.length % 2 === 0){ fill(ch, 0, !(out.fl === 2)); return; }   /* 偶数本：1階はΛ（上を合わせる）、2階はV */
      const d = ch[0].dirX, done = ks.filter(sg => sg.dirX === d && sg.hb !== undefined && !ch.includes(sg)), nUp = done.filter(lean).length, nDn = done.length - nUp;
      fill(ch, 0, true); const upT = ch.filter(lean).length; fill(ch, 0, false); const upF = ch.filter(lean).length;
      const bT = Math.abs(nUp + upT - (nDn + ch.length - upT)), bF = Math.abs(nUp + upF - (nDn + ch.length - upF));
      fill(ch, 0, bT < bF); });
    ks.forEach(sg => { sg.head = sg.hb ? sg.b : sg.a; delete sg.hb; });
  } catch(e){ out.segs.forEach(sg => { if ((sg.kind === "kata" || sg.kind === "menzaiKata") && !sg.head) sg.head = sg.a; }); }
}
function wallSegs406(fl){
  fl = fl === 2 ? 2 : 1;
  if (fl === 2){ const o2 = !roof().two ? wallSegs406core(fl) : withFloor416(fl, () => wallSegs406core(fl)); try { if (o2.segs.length){ const o1 = withFloor416(1, () => wallSegs406core(1)); braceHeads453(o2, o1); } } catch(e){} return o2; }
  return withFloor416(fl, () => wallSegs406core(fl));
}
/* CAD-1216（翔伍 12/24「斜めの家の構造計算」④耐力壁）：斜めの壁の壁量と、斜めの外壁がある家の四分割法。
   ・斜めの区間（縦でも横でもない壁）は、長さ×cos²θ を X方向、長さ×sin²θ を Y方向の壁量に数える（θ＝X方向と壁のなす角。斜め壁の有効な長さ）。
     前は、近い方の向きに長さを丸ごと数えていた（27°の壁なら X に 100%・Y に 0%）。X は多すぎ、Y は数えていなかった
   ・四分割法の「端から1/4」の必要壁量は、その帯の中の本当の床面積×係数（外形に斜めの辺がある階だけ。前は 幅×1/4 の四角で、斜めに欠けた側を多く見ていた）
   ・N値（柱頭・柱脚の金物）は、壁の倍率そのまま（斜めでも、その壁の面の中では倍率どおりに効くとみる＝安全側）
   四角い家（斜めの壁が無い家）は、数が1つも変わらない */
function bandArea1216(P, dirX, lo, hi){   /* 外形 P を、dirX なら y が lo〜hi、ちがえば x が lo〜hi の帯で切った広さ（mm²） */
  const ax = dirX ? 1 : 0, cut = (poly, sgn, c) => { const o = []; for (let i = 0; i < poly.length; i++){ const a = poly[i], b = poly[(i + 1) % poly.length], da = sgn * (a[ax] - c), db = sgn * (b[ax] - c);
    if (da >= 0) o.push(a); if ((da > 0 && db < 0) || (da < 0 && db > 0)){ const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };
  const q = cut(cut(P, 1, lo), -1, hi); let s = 0; for (let i = 0; i < q.length; i++){ const a = q[i], b = q[(i + 1) % q.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2;
}
function wallSegs406core(fl){
  const out = {segs: [], posts: [], need: {x: 0, y: 0}, have: {x: 0, y: 0}, n: 0, nx: 0, ny: 0, unplaced: 0, q: {x: null, y: null}, rq: null, fl: fl === 2 ? 2 : 1};
  try {
    if (S.mode !== "zo" || !(S.tr === "suji" || S.tr === "menzai")) return out;
    if (fl === 2 && !roof().two) return out;
    const rq = wallReq406(out.fl); out.rq = rq;
    const F = framePos(), b = bbox(), K = p => Math.round(p.x * 2) + "," + Math.round(p.y * 2);
    /* CAD-1218：斜めの間仕切りは、構造を持たせない壁＝耐力壁に数えない（筋交い・面材を置かない） */
    const runs = (F.runs || []).filter(r => r.kind === "e" || (r.kind === "p" && !r.op && !(Math.abs(r.ax - r.bx) > 1 && Math.abs(r.ay - r.by) > 1)));
    const pm = new Map();
    (F.posts || []).filter(p => !(p.op && !p.k)).forEach(p => pm.set(K(p), {x: p.x, y: p.y}));   /* CAD-1080（Fable）：開放の間仕切り（壁なしの線）の途中の点は柱が立たない（op）。前は金物の計算（N値）に柱として入っていた */
    (intPostList().list || []).concat(intGirderH().prop || []).forEach(p => { if (!pm.has(K(p))) pm.set(K(p), {x: p.x, y: p.y}); });
    out.posts = Array.from(pm.entries());
    const corner = new Set(); runs.filter(r => r.kind === "e").forEach(r => { corner.add(K({x: r.ax, y: r.ay})); corner.add(K({x: r.bx, y: r.by})); });
    out.corner = corner;
    const cntK = {e: 0, p: 0}, ov = (out.fl === 2 ? S.braces406f2 : S.braces406) || {};   /* 2階は別に保存（S.braces406f2）。壁の並びは1階と同じとみる */
    runs.forEach((r, ri) => {
      const rid = r.kind + (cntK[r.kind]++);
      const u = [];
      out.posts.map(([k, p]) => { const t = (p.x - r.ax) * r.ux + (p.y - r.ay) * r.uy, d = Math.hypot(p.x - (r.ax + r.ux * t), p.y - (r.ay + r.uy * t)); return (t >= -1.5 && t <= r.L + 1.5 && d <= 1.5) ? {t: Math.max(0, Math.min(r.L, t)), k} : null; })
        .filter(Boolean).sort((a, c) => a.t - c.t).forEach(q => { if (!u.length || q.t - u[u.length - 1].t > 1) u.push(q); });
      if (!u.length || u[0].t > 1) u.unshift({t: 0, k: K({x: r.ax, y: r.ay})});
      if (u[u.length - 1].t < r.L - 1) u.push({t: r.L, k: K({x: r.bx, y: r.by})});
      const dirX = Math.abs(r.ux) >= Math.abs(r.uy), dg = Math.abs(r.ax - r.bx) > 1 && Math.abs(r.ay - r.by) > 1;   /* CAD-1216：dg＝斜めの壁 */
      for (let k = 0; k + 1 < u.length; k++){
        const t0 = u[k].t, t1 = u[k + 1].t, L = t1 - t0;
        const solid = L >= 600 && !(r.ops || []).some(o => o[0] < t1 - 1 && o[1] > t0 + 1);
        const A = {x: r.ax + r.ux * t0, y: r.ay + r.uy * t0}, B = {x: r.ax + r.ux * t1, y: r.ay + r.uy * t1};
        const sg = {id: rid + ":" + Math.round(t0) + "-" + Math.round(t1), ri, ext: r.kind === "e", dirX, a: u[k].k, b: u[k + 1].k, A, B, L, solid, kind: "none", user: false, end: k === 0 || k + 2 === u.length,
          c: dirX ? (A.y + B.y) / 2 : (A.x + B.x) / 2};
        if (dg){ sg.dg = true; sg.fx = r.ux * r.ux; sg.fy = r.uy * r.uy; }   /* CAD-1216：斜めの区間が X・Y に効く割合（cos²θ・sin²θ） */
        if (S.tr === "menzai" && sg.ext && solid) sg.kind = "menzai";
        sg.bok = solid && L >= 890;   /* CAD-454：筋交いは柱の間 910 以上の所だけ（455の所には入れない）。面材は 600 以上で可 */
        if (solid && ov[sg.id] && WALLF406[ov[sg.id]] !== undefined && (sg.bok || ov[sg.id] === "menzai" || ov[sg.id] === "none")){ sg.kind = ov[sg.id]; sg.user = true; }
        out.segs.push(sg);
      }
    });
    const F406 = sg => WALLF406[sg.kind] || 0, cm = sg => sg.L / 10 * F406(sg);
    const need = {x: rq.rx * 1.2, y: rq.ry * 1.2}; out.need = need;
    const P1216 = pts(), dgO1216 = P1216.some((a, i) => { const c = P1216[(i + 1) % P1216.length]; return Math.abs(a[0] - c[0]) > 1 && Math.abs(a[1] - c[1]) > 1; });   /* 外形に斜めの辺がある階 */
    const quarter = (dirX) => { const lo = dirX ? b.y0 : b.x0, hi = dirX ? b.y1 : b.x1, q4 = (hi - lo) / 4, wid = dirX ? b.w : b.h;
      const sideReq = wid * q4 / 1e6 * rq.coef; if (!dgO1216) return {lo, hi, q4, sideReq};
      const rA = bandArea1216(P1216, dirX, lo, lo + q4) / 1e6 * rq.coef, rB = bandArea1216(P1216, dirX, hi - q4, hi) / 1e6 * rq.coef;   /* CAD-1216：帯の中の本当の床面積から */
      return {lo, hi, q4, sideReq: Math.max(rA, rB), req: [rA, rB]}; };
    const sideOf = (sg, Q) => sg.c <= Q.lo + Q.q4 + 1 ? 0 : sg.c >= Q.hi - Q.q4 - 1 ? 1 : -1;
    const tas = S.suji === "tasuki", autoKind = tas ? "tasuki" : "kata", fins1216 = [];
    ["x", "y"].forEach(d => {
      const dirX = d === "x", Q = quarter(dirX), mine = out.segs.filter(sg => sg.dg ? (dirX ? sg.fx : sg.fy) > 0.03 : sg.dirX === dirX);
      /* CAD-1216：斜めの区間は、この向きに効く分だけ数える。帯の内か外かは、区間の真ん中で決める。帯ごとの必要量（斜めの外壁がある階は帯で別） */
      const cmd = sg => sg.dg ? cm(sg) * (dirX ? sg.fx : sg.fy) : cm(sg), cOf = sg => sg.dg ? (dirX ? (sg.A.y + sg.B.y) / 2 : (sg.A.x + sg.B.x) / 2) : sg.c;
      const sideOf = (sg, Q) => cOf(sg) <= Q.lo + Q.q4 + 1 ? 0 : cOf(sg) >= Q.hi - Q.q4 - 1 ? 1 : -1, rqS = si => Q.req ? Q.req[si] : Q.sideReq;
      const cand1216 = mine.filter(sg => !sg.dg || (dirX ? sg.fx : sg.fy) >= 0.25);   /* 筋交いを足す候補：斜めの壁は、この向きに 1/4 以上効く物だけ（効きの悪い向きのために、斜めの壁へ何本も入れない。たすきにする方が早い） */
      const have = () => mine.reduce((a, sg) => a + cmd(sg), 0);
      const sideHave = si => mine.filter(sg => sideOf(sg, Q) === si).reduce((a, sg) => a + cmd(sg), 0);
      const free = () => cand1216.filter(sg => sg.bok && !sg.user && (sg.kind === "none" || (sg.kind === "menzai" && false)));
      /* CAD-459：同じ通りでは2本1組（Λ・V）で置き、3本以上続けない。実物の柱壁伏図の置き方（角の2本・離れた所に2本）に近づける */
      const isB = sg => sg.kind !== "none" && sg.kind !== "menzai";
      const nbs = sg => mine.filter(o => o !== sg && o.ri === sg.ri && (o.a === sg.b || o.b === sg.a));
      const pairScore = sg => { const nb = nbs(sg).filter(isB); if (nb.length === 1 && nbs(nb[0]).filter(isB).length === 0) return 2; if (nb.length === 0) return 1; return 0; };
      const rank = arr => arr.sort((a, c) => ((a.dg ? 1 : 0) - (c.dg ? 1 : 0)) || (c.ext - a.ext) || (c.end - a.end) || (pairScore(c) - pairScore(a)) || (c.L - a.L));   /* CAD-1216：筋交いは縦横の壁から先に（斜めの壁は後） */
      const put = sg => { sg.kind = autoKind; sg.auto = true; };
      // 1) 両端の1/4の帯：充足率1を超えるまで
      /* CAD-765（Fable）：帯に空いた壁が無い時の手を足す。①片筋交い→たすき（今まで通り）②面材の上に筋交いを重ねる（倍率4.5）。
         今までは②を帯では使わず、面材しか無い帯（窓の多い面）で充足率が1に届かないまま図面になっていた（四分割法の不合格）。
         充足率は「1を超える」が決まりなので、ちょうど1の時ももう1か所置く。 */
      [0, 1].forEach(si => { let guard = 0; while (rqS(si) > 0 && sideHave(si) <= rqS(si) + 1e-6 && guard++ < 60){ const c2 = rank(free().filter(sg => sideOf(sg, Q) === si)); if (!c2.length){ const t2 = !tas && rank(cand1216.filter(sg => sg.bok && !sg.user && sg.kind === "kata" && sideOf(sg, Q) === si)); if (t2 && t2.length){ t2[0].kind = "tasuki"; t2[0].auto = true; continue; } const m765 = rank(cand1216.filter(sg => sg.bok && !sg.user && sg.kind === "menzai" && sideOf(sg, Q) === si)); if (m765.length){ m765[0].kind = "menzaiKata"; m765[0].auto = true; continue; } break; } put(c2[0]); } });
      // 2) 全体の必要量まで：充足率の低い側の帯→真ん中の順、角に近い所から
      let guard = 0;
      while (have() < need[d] && guard++ < 200){
        const r0 = sideHave(0) / Math.max(1, rqS(0)), r1 = sideHave(1) / Math.max(1, rqS(1)), pref = r0 <= r1 ? 0 : 1;
        let c2 = rank(free().filter(sg => sideOf(sg, Q) === pref)); if (!c2.length) c2 = rank(free());
        if (!c2.length){
          /* CAD-458：空いている壁が無い時は、片筋交いをたすき（倍率4.0）にする。足りない側の帯から（実物の柱壁伏図も、たすきで帯のバランスを取っている） */
          const t2 = !tas && rank(cand1216.filter(sg => sg.bok && !sg.user && sg.kind === "kata" && sideOf(sg, Q) === pref).concat(cand1216.filter(sg => sg.bok && !sg.user && sg.kind === "kata" && sideOf(sg, Q) !== pref)));
          if (t2 && t2.length){ t2[0].kind = "tasuki"; t2[0].auto = true; continue; }
          // 面材の上に筋交いを重ねる（倍率4.5）
          const m2 = rank(cand1216.filter(sg => sg.bok && !sg.user && sg.kind === "menzai"));
          if (!m2.length) break; m2[0].kind = "menzaiKata"; m2[0].auto = true; continue;
        }
        put(c2[0]);
      }
      const fin1216 = () => {
      out.have[d] = have();
      const def = Math.max(0, need[d] - out.have[d]); out.unplaced += Math.ceil(def / 182 - 1e-9);
      const h0 = sideHave(0), h1 = sideHave(1), r0 = h0 / Math.max(1e-9, rqS(0)), r1 = h1 / Math.max(1e-9, rqS(1));
      out.q[d] = {sideReq: Q.sideReq, h0, h1, r0, r1, ratio: Math.min(r0, r1) / Math.max(r0, r1, 1e-9), ok: (r0 > 1 && r1 > 1) || Math.min(r0, r1) / Math.max(r0, r1, 1e-9) >= 0.5, q4: Q.q4, lo: Q.lo, hi: Q.hi};
      if (Q.req){ out.q[d].req0 = Q.req[0]; out.q[d].req1 = Q.req[1]; }   /* CAD-1216：帯ごとの必要量（斜めの外壁がある階） */
      }; fin1216(); fins1216.push(fin1216);
    });
    /* CAD-1216：斜めの壁に置いた筋交いは X・Y の両方に効く。Y の番で斜めの壁に足した分が、先に数えた X の量に入っていなかった → 斜めの耐力壁がある時は、置き終わってから数え直す */
    if (out.segs.some(sg => sg.dg && sg.kind !== "none")){ out.unplaced = 0; fins1216.forEach(f => f()); }
    out.segs.forEach(sg => {
      const nb = sg.kind === "kata" || sg.kind === "menzaiKata" ? 1 : sg.kind === "tasuki" ? 2 : 0;
      out.n += nb; if (sg.dirX) out.nx += nb; else out.ny += nb;
    });
    braceHeads453(out, null);
    out.mx = out.segs.filter(sg => (sg.dg || sg.dirX) && (sg.kind === "menzai" || sg.kind === "menzaiKata")).reduce((a, sg) => a + sg.L / 10 * (sg.dg ? sg.fx : 1), 0);
    out.my = out.segs.filter(sg => (sg.dg || !sg.dirX) && (sg.kind === "menzai" || sg.kind === "menzaiKata")).reduce((a, sg) => a + sg.L / 10 * (sg.dg ? sg.fy : 1), 0);
    if (out.segs.some(sg => sg.dg && sg.kind !== "none")) out.dg1216 = true;   /* 斜めの耐力壁がある（図面の注記用） */
  } catch(e){ out.err = String(e); }
  return out;
}
function sujiWall(){
  const rq = wallReq406(), two = roof().two, WS = wallSegs406();
  const base = {area: rq.area, two, coef: rq.coef, req: rq.req, rx: rq.rx, ry: rq.ry, windX: rq.wd.x, windY: rq.wd.y, wind: rq.rx > rq.req + 0.5 || rq.ry > rq.req + 0.5,
    col120: two && S.roofW !== "light" && S.roofW !== "slate" && S.gaiheki === "nuri", q: WS.q, unplaced: WS.unplaced};
  if (WS.segs.length){
    const per1 = 182;
    return Object.assign(base, {n: WS.n, nx: WS.nx, ny: WS.ny, menzai: S.tr === "menzai", mx: WS.mx, my: WS.my, hx: WS.mx * WALLF406.menzai, hy: WS.my * WALLF406.menzai, haveX: WS.have.x, haveY: WS.have.y, have: Math.min(WS.have.x, WS.have.y)});
  }
  const nx = Math.ceil(rq.rx * 1.2 / 182 - 1e-9), ny = Math.ceil(rq.ry * 1.2 / 182 - 1e-9);
  let n = Math.max(4, nx + ny); if (S.suji === "tasuki" && n % 2) n++;
  return Object.assign(base, {n, nx, ny, have: n * 91});
}
/* CAD-408（Opus）：柱頭・柱脚の金物（平12建告1460号 N値計算）。
   平屋・2階：N＝A1×B1−L、2階建の1階：N＝A1×B1＋A2×B2−L。B＝出隅0.8・その他0.5。L＝平屋/2階 出隅0.4・その他0.6、2階建の1階 出隅1.0・その他1.6。
   A＝柱の左右の壁の倍率の差。片筋交いは柱頭側＋0.5・柱脚側−0.5の補正（たすきは補正なし）。
   壁の倍率：面材（外まわり・開口の無い所）2.5、筋交い 片2.0・たすき4.0。筋交いの位置は図面に無いので、外まわりの角に近い所から置いた仮の配置（安全側）。
   2階は1階と同じ壁の並び（総2階・直下）とみる。出隅は外周の角すべて（入隅も出隅として数える＝安全側）。 */
const NTYPES406 = [[0, "い", "かすがい", "kanaI"], [0.65, "ろ", "かど金物 CP・L", "kanaRo"], [1.0, "は", "山形プレート VP", "kanaHa"], [1.4, "に", "羽子板ボルト", "kanaNi"], [1.6, "ほ", "羽子板ボルト＋スクリュー釘", "kanaHo"], [1.8, "へ", "ホールダウン10kN", "kanaHe"], [2.8, "と", "ホールダウン15kN", "kanaTo"], [3.7, "ち", "ホールダウン20kN", "kanaChi"], [4.7, "り", "ホールダウン25kN", "kanaRi"], [5.6, "ぬ", "ホールダウン15kN×2", "kanaNu"]];
function nType406(N){ for (let i = 0; i < NTYPES406.length; i++) if (N <= NTYPES406[i][0] + 1e-9) return i; return -1; }
function nValue406(){
  const out = {cols: [], cnt: {}, over: 0, anchors: 0, unplaced: 0, two: false, n: 0};
  try {
    const WS = wallSegs406(1); if (!WS.segs.length) return out;
    const two = !!roof().two; out.two = two; out.unplaced = WS.unplaced;
    const WS2 = two ? wallSegs406(2) : null; if (WS2) out.unplaced += WS2.unplaced;
    const mapOf = W0 => { const m = new Map(); W0.segs.forEach(sg => [sg.a, sg.b].forEach(kk => { if (!m.has(kk)) m.set(kk, []); m.get(kk).push(sg); })); return m; };
    const onRunK = mapOf(WS), onRunK2 = WS2 ? mapOf(WS2) : null;
    const eff = (sg, k) => (WALLF406[sg.kind] || 0) + ((sg.kind === "kata" || sg.kind === "menzaiKata") && sg.head ? (k === sg.head ? 0.5 : -0.5) : 0);
    const Aof = (m, k) => { const byRun = {}; (m.get(k) || []).forEach(sg => { (byRun[sg.ri] = byRun[sg.ri] || []).push(sg); }); let A = 0;
      Object.values(byRun).forEach(arr => { const v = arr.map(sg => eff(sg, k)); const a1 = v.length >= 2 ? Math.abs(v[0] - v[1]) : Math.abs(v[0] || 0); if (a1 > A) A = a1; }); return A; };
    const has1 = new Set(WS.posts.map(q => q[0])), list = WS.posts.slice();
    if (WS2) WS2.posts.forEach(q => { if (!has1.has(q[0]) && (onRunK2.get(q[0]) || []).length) list.push(q); });   /* CAD-416：2階だけにある柱（1階に柱が無い）も2階の金物を出す */
    list.forEach(([k, p]) => {
      const in1 = has1.has(k), A = in1 ? Aof(onRunK, k) : 0, A2 = onRunK2 ? Aof(onRunK2, k) : 0;
      const cn = WS.corner.has(k), cn2 = WS2 ? WS2.corner.has(k) : cn, B = cn ? 0.8 : 0.5, B2 = two ? (cn2 ? 0.8 : 0.5) : B;
      const N1 = !in1 ? null : two ? A * B + A2 * B2 - (cn ? 1.0 : 1.6) : A * B - (cn ? 0.4 : 0.6);   /* CAD-409.1：A2は2階の配置から。CAD-416：B2は2階の出隅で */
      const N2 = two ? A2 * B2 - (cn2 ? 0.4 : 0.6) : null;
      const t1 = N1 === null ? null : nType406(N1), t2 = N2 === null ? null : nType406(N2);
      out.cols.push({x: p.x, y: p.y, A: +A.toFixed(2), corner: cn || cn2, N1: N1 === null ? null : +N1.toFixed(2), t1, N2: N2 === null ? null : +N2.toFixed(2), t2, only2: !in1});
      [[t1, 1], [t2, 2]].forEach(([t, fl]) => { if (t === null) return; if (t < 0){ out.over++; return; } const key = NTYPES406[t][3]; out.cnt[key] = (out.cnt[key] || 0) + 2; if (fl === 1 && t >= 5) out.anchors++; });
    });
    out.n = out.cols.length;
  } catch(e){ out.err = String(e); }
  return out;
}
/* CAD-413（Opus）：筋交いの記号（現場の図面の書き方）。黒い三角を壁の脇に置く。
   尖った方＝筋交いの下（柱脚側）、広い方（笠）＝筋交いの上（柱頭側）。三角を置いた側＝筋交いが入る面（CAD-415.1：外周は外壁側、間仕切りは決まった面）。
   たすきは ⋈。面材は外側に太線。P は図の座標へ変える関数、pxmm は図の1mmの大きさ。 */
function braceSvg413(P, fl, pxmm, offPx){
  let g = "";
  try {
    const WS = wallSegs406(fl || 1), pp = fl416(fl || 1).p, xs = pp.map(q => q[0]), ys = pp.map(q => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const off = offPx || Math.max(2.2, 90 * pxmm), wid = Math.max(2.6, 150 * pxmm);   /* 壁の帯の外に置く（平面図は帯が太いので offPx で外へ） */
    const at = (A0, B0, t) => [A0[0] + (B0[0] - A0[0]) * t, A0[1] + (B0[1] - A0[1]) * t];
    const pl = arr => `<polygon class="brTri413" points="${arr.map(q => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" ")}" fill="#111"/>`;
    /* CAD-415.1：三角は区間の真ん中あたり（両端の柱の記号に重ならない）。尖った方＝柱脚、広い方＝柱頭 */
    const tri = (foot, head, nx, ny) => { const F0 = P([foot.x, foot.y]), H0 = P([head.x, head.y]), F = at(F0, H0, 0.27), H = at(F0, H0, 0.8);
      return pl([[F[0] + nx * off, F[1] + ny * off], [H[0] + nx * off, H[1] + ny * off], [H[0] + nx * (off + wid), H[1] + ny * (off + wid)]]); };
    /* たすき＝⋈（両端が広く、真ん中で尖る） */
    const bow = (A0, B0, nx, ny) => { const a = at(A0, B0, 0.27), m = at(A0, B0, 0.535), c = at(A0, B0, 0.8), o1 = off, o2 = off + wid, om = off + wid / 2;
      return pl([[a[0] + nx * o1, a[1] + ny * o1], [m[0] + nx * om, m[1] + ny * om], [a[0] + nx * o2, a[1] + ny * o2]]) + pl([[c[0] + nx * o1, c[1] + ny * o1], [m[0] + nx * om, m[1] + ny * om], [c[0] + nx * o2, c[1] + ny * o2]]); };
    WS.segs.forEach(sg => {
      if (sg.kind === "none") return;
      const A = P([sg.A.x, sg.A.y]), B = P([sg.B.x, sg.B.y]), L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
      let nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L;   // 壁の片側（図の座標）
      const mid = {x: (sg.A.x + sg.B.x) / 2, y: (sg.A.y + sg.B.y) / 2};
      const Mp = P([mid.x, mid.y]), Cp = P([cx, cy]);
      if (sg.ext && ((Cp[0] - Mp[0]) * nx + (Cp[1] - Mp[1]) * ny) > 0){ nx = -nx; ny = -ny; }   // CAD-415.1：外周は外壁側（外）に置く
      const headA = sg.head ? sg.head === sg.a : true, head = headA ? sg.A : sg.B, foot = headA ? sg.B : sg.A;
      if (sg.kind === "menzai" || sg.kind === "menzaiKata"){ const o = -off * 0.8; g += `<line x1="${(A[0] + nx * o).toFixed(1)}" y1="${(A[1] + ny * o).toFixed(1)}" x2="${(B[0] + nx * o).toFixed(1)}" y2="${(B[1] + ny * o).toFixed(1)}" stroke="#111" stroke-width="${Math.max(1.4, 45 * pxmm).toFixed(1)}"/>`; }
      if (sg.kind === "kata" || sg.kind === "menzaiKata") g += tri(foot, head, nx, ny);
      if (sg.kind === "tasuki") g += bow(A, B, nx, ny);
    });
  } catch(e){}
  return `<g class="brace413">${g}</g>`;
}
/* CAD-413：屋根の面（軒の出・ケラバを含む平面の形）。垂木伏図・野地板割付図が使う。
   面ごとに {poly:[[x,y]..], run:"x"|"y"（流れの向き＝垂木の向き）, eave:流れの下端の座標} */
function roofPlanes413(){
  const R = roof(), b = bbox(), out = {planes: [], ridges: [], hips: [], t: R.t, n: Math.sqrt(1 + R.t * R.t)};
  if (S.roof === "yose" && R.iri){   /* CAD-446：入母屋。隅木は軒の角から妻の線まで、その上は切妻（棟は妻の線まで） */
    const n0 = +S.noki || 0, X0 = b.x0 - n0, X1 = b.x1 + n0, Y0 = b.y0 - n0, Y1 = b.y1 + n0, ah = R.ia + n0;
    if (R.spanY){ const m = (Y0 + Y1) / 2, xa = X0 + ah, xb = X1 - ah, ya = Y0 + ah, yb = Y1 - ah;
      out.planes.push({poly: [[X0, Y0], [X1, Y0], [xb, ya], [xb, m], [xa, m], [xa, ya]], run: "y", eave: Y0}, {poly: [[xa, yb], [xa, m], [xb, m], [xb, yb], [X1, Y1], [X0, Y1]], run: "y", eave: Y1}, {poly: [[X0, Y0], [xa, ya], [xa, yb], [X0, Y1]], run: "x", eave: X0}, {poly: [[X1, Y0], [X1, Y1], [xb, yb], [xb, ya]], run: "x", eave: X1});
      out.ridges.push([[xa, m], [xb, m]], [[xa, ya], [xa, yb]], [[xb, ya], [xb, yb]]); out.hips.push([[X0, Y0], [xa, ya]], [[X0, Y1], [xa, yb]], [[X1, Y0], [xb, ya]], [[X1, Y1], [xb, yb]]); }
    else { const m = (X0 + X1) / 2, ya = Y0 + ah, yb = Y1 - ah, xa = X0 + ah, xb = X1 - ah;
      out.planes.push({poly: [[X0, Y0], [xa, ya], [m, ya], [m, yb], [xa, yb], [X0, Y1]], run: "x", eave: X0}, {poly: [[X1, Y0], [X1, Y1], [xb, yb], [m, yb], [m, ya], [xb, ya]], run: "x", eave: X1}, {poly: [[X0, Y0], [X1, Y0], [xb, ya], [xa, ya]], run: "y", eave: Y0}, {poly: [[X0, Y1], [xa, yb], [xb, yb], [X1, Y1]], run: "y", eave: Y1});
      out.ridges.push([[m, ya], [m, yb]], [[xa, ya], [xb, ya]], [[xa, yb], [xb, yb]]); out.hips.push([[X0, Y0], [xa, ya]], [[X1, Y0], [xb, ya]], [[X0, Y1], [xa, yb]], [[X1, Y1], [xb, yb]]); }
    return out;
  }
  if (S.roof === "yose"){
    const n0 = +S.noki || 0, X0 = b.x0 - n0, X1 = b.x1 + n0, Y0 = b.y0 - n0, Y1 = b.y1 + n0, w = X1 - X0, h = Y1 - Y0;
    if (h <= w){ const hw = h / 2, ra = [X0 + hw, (Y0 + Y1) / 2], rb = [X1 - hw, (Y0 + Y1) / 2];
      out.planes.push({poly: [[X0, Y0], [X1, Y0], rb, ra], run: "y", eave: Y0}, {poly: [ra, rb, [X1, Y1], [X0, Y1]], run: "y", eave: Y1}, {poly: [[X0, Y0], ra, [X0, Y1]], run: "x", eave: X0}, {poly: [[X1, Y0], [X1, Y1], rb], run: "x", eave: X1});
      out.ridges.push([ra, rb]); out.hips.push([[X0, Y0], ra], [[X0, Y1], ra], [[X1, Y0], rb], [[X1, Y1], rb]); }
    else { const hw = w / 2, ra = [(X0 + X1) / 2, Y0 + hw], rb = [(X0 + X1) / 2, Y1 - hw];
      out.planes.push({poly: [[X0, Y0], ra, rb, [X0, Y1]], run: "x", eave: X0}, {poly: [ra, [X1, Y0], [X1, Y1], rb], run: "x", eave: X1}, {poly: [[X0, Y0], [X1, Y0], ra], run: "y", eave: Y0}, {poly: [[X0, Y1], rb, [X1, Y1]], run: "y", eave: Y1});
      out.ridges.push([ra, rb]); out.hips.push([[X0, Y0], ra], [[X1, Y0], ra], [[X0, Y1], rb], [[X1, Y1], rb]); }
    return out;
  }
  const sy = !!R.spanY, nA = R.nokiA || 0, nB = R.nokiB || 0, kA = R.kerA || 0, kB = R.kerB || 0;
  const s0 = (sy ? b.y0 : b.x0) - nA, s1 = (sy ? b.y1 : b.x1) + nB, d0 = (sy ? b.x0 : b.y0) - kA, d1 = (sy ? b.x1 : b.y1) + kB;
  const pt = (s, d) => sy ? [d, s] : [s, d], run = sy ? "y" : "x";
  if (S.roof === "kata"){ out.planes.push({poly: [pt(s0, d0), pt(s0, d1), pt(s1, d1), pt(s1, d0)], run, eave: s0}); return out; }
  const rc = (sy ? b.y0 : b.x0) + (R.mune ? R.mp : R.W / 2);
  out.planes.push({poly: [pt(s0, d0), pt(s0, d1), pt(rc, d1), pt(rc, d0)], run, eave: s0}, {poly: [pt(rc, d0), pt(rc, d1), pt(s1, d1), pt(s1, d0)], run, eave: s1});
  out.ridges.push([pt(rc, d0), pt(rc, d1)]);
  return out;
}
/* 凸な多角形と、軸に平行な線（axis:"x"＝x一定の縦線）の交わる区間 */
function clipLine413(poly, axis, c){
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < poly.length; i++){ const a = poly[i], d = poly[(i + 1) % poly.length], a1 = axis === "x" ? a[0] : a[1], d1 = axis === "x" ? d[0] : d[1], a2 = axis === "x" ? a[1] : a[0], d2 = axis === "x" ? d[1] : d[0];
    if (Math.abs(d1 - a1) < 1e-6){ if (Math.abs(a1 - c) < 0.5){ lo = Math.min(lo, a2, d2); hi = Math.max(hi, a2, d2); } continue; }
    const t = (c - a1) / (d1 - a1); if (t < -1e-9 || t > 1 + 1e-9) continue; const v = a2 + (d2 - a2) * t; lo = Math.min(lo, v); hi = Math.max(hi, v); }
  return hi > lo ? [lo, hi] : null;
}
/* CAD-409（Opus）：図面の作法（翔伍がいつも見ている現場の図面に合わせる）。伏図・耐力壁図・平面図・矩計図に共通。
   ・図面の枠と表題欄（図面名・縮尺・工事名・日付）　・通り芯は一点鎖線で図面を貫く　・線は細く、強弱は元の比のまま
   ・文字は細め・白い縁取りで線の上でも読める　・柱は ☒（管柱の記号） */
var sheetInfo409 = null, sheetMode410 = false, sheetArea410 = null, lastSheetInfo410 = null;
function niceScale409(sPerMm){ const v = (1 / Math.max(1e-9, sPerMm)) / 0.528, L = [20, 30, 50, 60, 100, 150, 200, 300, 500]; for (let i = 0; i < L.length; i++) if (L[i] >= v * 0.97) return L[i]; return 500; }
function gridChain409(P, b, topY, leftX){
  let g = '<g class="grid409" pointer-events="none">';
  try {
    const gl = gridLines345(b), c0 = P([b.x0, b.y0]), c1 = P([b.x1, b.y1]);
    gl.xs.forEach(x => { const X = P([x, b.y0])[0].toFixed(1); g += `<line x1="${X}" y1="${topY.toFixed(1)}" x2="${X}" y2="${(c1[1] + 10).toFixed(1)}"/>`; });
    gl.ys.forEach(y => { const Y = P([b.x0, y])[1].toFixed(1); g += `<line x1="${leftX.toFixed(1)}" y1="${Y}" x2="${(c1[0] + 10).toFixed(1)}" y2="${Y}"/>`; });
  } catch(e){}
  return g + "</g>";
}
(function(){ try { if (document.getElementById("css409")) return; const st = document.createElement("style"); st.id = "css409";
  st.textContent = ".grid409 line{stroke:#7f8ea8;stroke-width:.3;stroke-dasharray:9 2 1.4 2;fill:none}.sheet409 text{paint-order:normal!important;stroke:none!important}";
  document.head.appendChild(st); } catch(e){} })();
function sheetFinish409(svg){
  try {
    const info = sheetInfo409; sheetInfo409 = null;
    if (!svg || !info) return;
    lastSheetInfo410 = info;
    const vb = (svg.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number); if (vb.length < 4 || !(vb[2] > 0)) return;
    const W = vb[2]; let H0 = vb[3];
    try { const bb0 = svg.getBBox(); if (bb0 && bb0.height > 0 && bb0.y + bb0.height + 14 < H0) H0 = Math.ceil(bb0.y + bb0.height + 14); } catch(e){}   /* CAD-409.1：下の余白を詰める */
    /* CAD-411：図面集（A3）用。縮尺を決め（1/20〜1/300の標準）、紙の上の文字が2.5〜3.5mm、線が0.13〜0.5mmになる様に直す */
    let kSheet = 0;
    if (sheetMode410 && info.fit){ const A = sheetArea410 || {w: 380, h: 225}; kSheet = Math.min(A.w / W, A.h / H0, 1.0); info.k = kSheet; info.scale = "—";
      const ft = px => Math.max(1.8, Math.min(4.2, px * 0.3)) / kSheet; svg.querySelectorAll("text").forEach(t => { const st = t.getAttribute("style") || ""; t.setAttribute("style", st.replace(/font-size:\s*([\d.]+)px/, (m, v) => "font-size:" + ft(+v).toFixed(2) + "px")); }); }
    else if (sheetMode410 && info.s > 0){
      const A = sheetArea410 || {w: 380, h: 225}, k0 = Math.min(A.w / W, A.h / H0), d0 = 1 / (k0 * info.s), L = [10, 20, 30, 50, 100, 150, 200, 300, 500];
      let D = L[L.length - 1]; for (let i = 0; i < L.length; i++) if (L[i] >= d0 * 0.999){ D = L[i]; break; }
      kSheet = 1 / (D * info.s); info.D = D; info.k = kSheet; info.scale = "1/" + D;
      const ft = px => Math.max(1.8, Math.min(4.2, px * 0.3)) / kSheet;   /* 紙の上の文字の高さ（mm）→ 図の単位 */
      svg.querySelectorAll("text").forEach(t => { if (t.closest(".ch410")) return; const st = t.getAttribute("style") || ""; t.setAttribute("style", st.replace(/font-size:\s*([\d.]+)px/, (m, v) => "font-size:" + ft(+v).toFixed(2) + "px")); });
    }
    svg.querySelectorAll("[stroke-width]").forEach(el => { if (el.tagName === "text" || el.closest(".grid409")) return; const w = +el.getAttribute("stroke-width"); if (w > 0) el.setAttribute("stroke-width", kSheet ? Math.max(0.13, Math.min(0.5, w * 0.6 * 0.45)) / kSheet : Math.max(0.25, +(w * 0.6).toFixed(2))); });
    if (kSheet) svg.querySelectorAll(".grid409 line").forEach(l => l.setAttribute("style", `stroke-width:${(0.13 / kSheet).toFixed(2)}px;stroke-dasharray:${(6 / kSheet).toFixed(1)} ${(1.2 / kSheet).toFixed(1)} ${(0.6 / kSheet).toFixed(1)} ${(1.2 / kSheet).toFixed(1)}`));
    svg.querySelectorAll("text").forEach(t => {
      let st = t.getAttribute("style") || "";
      st = st.replace(/font-weight:\s*(700|800|900|bold)/g, "font-weight:500");
      if (!/paint-order/.test(st)) st += ";paint-order:stroke;stroke:#fff;stroke-width:" + (kSheet ? (0.5 / kSheet).toFixed(2) : "2.4") + "px;stroke-linejoin:round";
      t.setAttribute("style", st);
      if (/^(700|800|900|bold)$/.test(t.getAttribute("font-weight") || "")) t.setAttribute("font-weight", "500");
    });
    svg.querySelectorAll("text.fsDimSeg, text.fsDimTot").forEach(t => { const st = t.getAttribute("style") || ""; t.setAttribute("style", st.replace(/font-size:\s*([\d.]+)px/, (m, v) => "font-size:" + (+v * 0.8).toFixed(1) + "px")); });
    /* 文字は線の手前に（引き出し線や部材の線に文字が隠れない様に）。親が svg 直下の物だけ動かす */
    const placed410 = [];
    Array.from(svg.children).filter(el => el.tagName === "text").forEach(t => {
      svg.appendChild(t);
      /* CAD-409.1：矩計図は引き出しの文字どうしが重なったら上へずらす（寸法の文字とも重ねない） */
      try { if (info.title === "矩計図" && !t.getAttribute("transform")){ const isNum = /^[\d,.]+$/.test((t.textContent || "").trim()); let bb = t.getBBox(), k = 0;
        if (isNum) placed410.push(bb);
        else { const hit = q => placed410.some(o => q.x < o.x + o.width && q.x + q.width > o.x && q.y < o.y + o.height && q.y + q.height > o.y);
          while (hit(bb) && k++ < 12){ t.setAttribute("y", (+t.getAttribute("y") - 3).toFixed(1)); bb = t.getBBox(); } } } } catch(e){}   /* 寸法の数字と重なった文字だけ上へ */
      try { const bb = t.getBBox(); if (bb.width > 0 && bb.width < W * 0.8){ const r = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        r.setAttribute("x", (bb.x - 0.8).toFixed(1)); r.setAttribute("y", (bb.y - 0.4).toFixed(1)); r.setAttribute("width", (bb.width + 1.6).toFixed(1)); r.setAttribute("height", (bb.height + 0.8).toFixed(1)); r.setAttribute("fill", "#fff");
        if (t.getAttribute("transform")) r.setAttribute("transform", t.getAttribute("transform")); svg.insertBefore(r, t); } } catch(e){}
    });
    /* 寸法の数字はいつも一番手前（斜めの文字の白抜きに隠れない様に） */
    Array.from(svg.children).filter(el => el.tagName === "text" && /^[\d,.]+$/.test((el.textContent || "").trim())).forEach(t => { const r = t.previousElementSibling; if (r && r.tagName === "rect" && r.getAttribute("fill") === "#fff" && !r.getAttribute("class")) svg.appendChild(r); svg.appendChild(t); });
    svg.querySelectorAll("rect.fsHashira, rect.fsIntPost, rect.pvPost, rect.fsTsuka").forEach(r => {
      const x = +r.getAttribute("x"), y = +r.getAttribute("y"), w = +r.getAttribute("width"), h = +r.getAttribute("height");
      r.setAttribute("fill", "#fff"); r.setAttribute("stroke", "#111"); r.setAttribute("stroke-width", "0.6");
      r.insertAdjacentHTML("afterend", `<path d="M${x} ${y}L${x + w} ${y + h}M${x + w} ${y}L${x} ${y + h}" stroke="#111" stroke-width="0.45" fill="none" pointer-events="none"/>`);
    });
    if (sheetMode410){ svg.setAttribute("viewBox", `0 0 ${W} ${H0}`); return; }   /* 図面集では枠と表題欄は紙の側で描く */
    const tbH = 30, H = H0 + tbH + 6, y0 = H - tbH - 3, x0 = 3, x1 = W - 3;
    const d = new Date(), ds = `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
    const cols = [["図面名", info.title, 0.30, 10.5, 700], ["縮尺", info.scale || "—", 0.16, 9, 400], ["工事名", S.genba || "—", 0.34, 8, 400], ["日付", ds, 0.20, 8, 400]];
    let g = `<g class="sheet409" pointer-events="none"><rect x="1.5" y="1.5" width="${W - 3}" height="${H - 3}" fill="none" stroke="#111" stroke-width="0.9"/>`;
    g += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${tbH}" fill="#fff" stroke="#111" stroke-width="0.6"/>`;
    let cx = x0;
    cols.forEach((c, i) => {
      const cw = (x1 - x0) * c[2];
      if (i) g += `<line x1="${cx.toFixed(1)}" y1="${y0}" x2="${cx.toFixed(1)}" y2="${y0 + tbH}" stroke="#111" stroke-width="0.4"/>`;
      g += `<text x="${(cx + 3).toFixed(1)}" y="${y0 + 8}" style="font-size:5.5px;fill:#666">${c[0]}</text>`;
      const v = String(c[1]).length > 16 ? String(c[1]).slice(0, 15) + "…" : String(c[1]);
      g += `<text x="${(cx + cw / 2).toFixed(1)}" y="${y0 + 22}" text-anchor="middle" style="font-size:${c[3]}px;font-weight:${c[4]};fill:#111">${v.replace(/[<&]/g, "")}</text>`;
      cx += cw;
    });
    g += "</g>";
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.insertAdjacentHTML("beforeend", g);
  } catch(e){}
}
/* CAD-411（Opus）：図面集。A3横・右下に表題欄、承認欄（設計・確認・作成）、注記。図は正しい縮尺（1/20〜1/300の標準）で紙に載せる。
   印刷・PDF（ブラウザの印刷→PDFに保存）、図面ごとに画像保存・コピー。図の中身は画面の図面と同じ関数で描く（見積と同じ数）。 */
/* CAD-415（Opus）：図面集の追加7枚。立面図・天井伏図・仕上表・建具表・電気配線図・求積図・基礎断面詳細図。
   どれも見積と同じデータ（外形・窓・照明・コンセント・部屋・仕上げ・基礎の設定）から描く。#pvSvg に描いて sheetFinish409 を通す（図面集で正しい縮尺・表題欄になる）。 */
function esc415(v){ return String(v == null ? "" : v).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c])); }
function tx415(x, y, t, fs, anc, extra){ return `<text x="${(+x).toFixed(1)}" y="${(+y).toFixed(1)}" text-anchor="${anc || "middle"}" style="font-size:${fs || 9}px;fill:#111${extra || ""}">${esc415(t)}</text>`; }
function ln415(x1, y1, x2, y2, w, dash, col){ return `<line x1="${(+x1).toFixed(1)}" y1="${(+y1).toFixed(1)}" x2="${(+x2).toFixed(1)}" y2="${(+y2).toFixed(1)}" stroke="${col || "#111"}" stroke-width="${w || 0.8}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`; }
function table415(rows, cw, x0, y0, rh){
  rh = rh || 15; const wT = cw.reduce((a, b) => a + b, 0); let g = `<rect x="${x0}" y="${y0}" width="${wT}" height="${rh * rows.length}" fill="#fff" stroke="#111" stroke-width="1"/>`;
  rows.forEach((rw, i) => { const yy = y0 + rh * i; if (i) g += ln415(x0, yy, x0 + wT, yy, i === 1 ? 0.9 : 0.4); let xx = x0;
    rw.forEach((v, k) => { if (k && i === 0) g += ln415(xx, y0, xx, y0 + rh * rows.length, 0.4); g += tx415(xx + cw[k] / 2, yy + rh / 2 + 3, v, i ? 8 : 8.5, "middle", i ? "" : ";font-weight:700"); xx += cw[k]; }); });
  return g;
}
/* 平面の枠（平面図と同じ余白・縮尺の決め方） */
function planFrame415(){ const b = bbox(), W = 360, mL = 94, mT = 94, s = Math.min((W - mL - 42) / b.w, (470 - mT - 38) / b.h); return {b, W, mL, mT, s, H: Math.round(mT + b.h * s + 38), P: q => [mL + (q[0] - b.x0) * s, mT + (q[1] - b.y0) * s]}; }
function planBase415(F, wallW){
  const p = pts(); let g = gridChain409(F.P, F.b, F.mT - 79 + 10, F.mL - 79 + 10);
  try { g += gridSym345(F.P, F.b, F.mT - 79, F.mL - 79, 9); } catch(e){}
  for (let i = 0; i < p.length; i++){ const a = F.P(p[i]), c = F.P(p[(i + 1) % p.length]); g += ln415(a[0], a[1], c[0], c[1], wallW || 2.4); }
  (S.parts2D || []).forEach(q => { try { if (pState(q) === "remove") return; } catch(e){} const a = F.P([q.x1, q.y1]), c = F.P([q.x2, q.y2]); g += ln415(a[0], a[1], c[0], c[1], 1.2); });
  return g;
}
function NV416(fl, cnt){ try { nValue406().cols.forEach(c => { const t = fl === 2 ? c.t2 : c.t1; if (t === null || t === undefined || t < 0) return; cnt[t] = (cnt[t] || 0) + 1; }); } catch(e){} return cnt; }
function fxPos415(f){ try { const g = fxProj(), w = fxWall(g, f.w); return [w.a[0] + w.ux * (f.u || 0), w.a[1] + w.uy * (f.u || 0)]; } catch(e){ return null; } }
function lenTxt951(a){ const m = {}; (a || []).forEach(v => { const r = Math.round(v); m[r] = (m[r] || 0) + 1; }); return Object.keys(m).sort((x, y) => y - x).map(r => fmt(+r) + "×" + m[r]).join("／"); }
/* CAD-1076（Fable）：立面図の高さ（基礎高・軒高・FL・屋根のてっぺん）を1か所で出す。立面図（A-04）と、配置図（A-10）の「建物の高さ」が同じ数字を使う。
   式は、前から立面図の中にあった物をそのまま移した。変えたのは「最高高さ」の字だけ：4面とも同じ「本当のてっぺん」（zTopAll）を書く
   （前は面ごとに 50mm きざみで測っていて、同じ家で 6,413 と 6,414 のように面で数字がちがい、寄棟は棟を外して数mm低く出ていた） */
function elevGeo1076(){
  const R = roof(), b = bbox(), t = R.t, kiso = +S.kiso || 400, zW = kiso + 105 + R.Hk, zFL = kiso + 105 + (+S.dfl || 40), zFL2 = R.two ? kiso + 105 + (R.Hd || 0) + 40 : 0;
  const ov = {U: 0, D: 0, L: 0, R: 0}, n0 = +S.noki || 0;
  if (S.roof === "yose"){ ov.U = ov.D = ov.L = ov.R = n0; }
  else if (S.roof === "kata"){ const hi = R.high, lo = {U: "D", D: "U", L: "R", R: "L"}[hi]; ov[lo] = R.nokiA || 0; ov[hi] = R.nokiB || 0; const sd = R.spanY ? ["L", "R"] : ["U", "D"]; ov[sd[0]] = R.kerA || 0; ov[sd[1]] = R.kerB || 0; }
  else if (R.spanY){ ov.U = R.nokiA || 0; ov.D = R.nokiB || 0; ov.L = R.kerA || 0; ov.R = R.kerB || 0; } else { ov.L = R.nokiA || 0; ov.R = R.nokiB || 0; ov.U = R.kerA || 0; ov.D = R.kerB || 0; }
  const X0 = b.x0 - ov.L, X1 = b.x1 + ov.R, Y0 = b.y0 - ov.U, Y1 = b.y1 + ov.D;
  const zTop = (x, y) => {
    if (S.roof === "yose" && R.iri){ const dE = R.spanY ? Math.min(x - b.x0, b.x1 - x) : Math.min(y - b.y0, b.y1 - y), dL = R.spanY ? Math.min(y - b.y0, b.y1 - y) : Math.min(x - b.x0, b.x1 - x); return zW + (dE < R.ia ? Math.min(dE, dL) : dL) * t; }
    if (S.roof === "yose") return zW + Math.min(x - b.x0, b.x1 - x, y - b.y0, b.y1 - y) * t;
    if (S.roof === "kata"){ const h = R.high; return zW + (h === "U" ? b.y1 - y : h === "D" ? y - b.y0 : h === "L" ? b.x1 - x : x - b.x0) * t; }
    const sp = R.spanY ? y - b.y0 : x - b.x0; return zW + (R.mune ? (sp <= R.mp ? sp : R.W - sp) : Math.min(sp, R.W - sp)) * t;
  };
  let zMax = 0; for (let x = X0; x <= X1; x += 200) for (let y = Y0; y <= Y1; y += 200) zMax = Math.max(zMax, zTop(x, y));
  /* 本当のてっぺん（zTopAll）：屋根の折れ目（棟・壁の線・軒先）の上で測る。きざみで測ると棟を外して、面ごとに数mm〜1cm ちがう数字が出ていた。
     軒の高さ（zEaveHi）：壁の線の上でいちばん高い所。片流れは高い側の軒（建築確認での測り方）。切妻・寄棟は zW と同じ */
  const xs = [X0, X1, b.x0, b.x1, (b.x0 + b.x1) / 2], ys = [Y0, Y1, b.y0, b.y1, (b.y0 + b.y1) / 2];
  if (isFinite(R.mp)){ const o = R.spanY ? b.y0 : b.x0, a = R.spanY ? ys : xs; a.push(o + R.mp, o + R.mp + 0.01); }
  let zTopAll = zMax; xs.forEach(x => ys.forEach(y => { zTopAll = Math.max(zTopAll, zTop(x, y)); }));
  const zEaveHi = Math.max(zW, zTop(b.x0, b.y0), zTop(b.x1, b.y0), zTop(b.x0, b.y1), zTop(b.x1, b.y1));
  return {R, b, t, kiso, zW, zFL, zFL2, ov, X0, X1, Y0, Y1, zTop, zMax, zTopAll, zEaveHi};
}
function drw415(kind){
  const svg = document.getElementById("pvSvg"); if (!svg || !S.edges || !S.edges.length) return;
  let g = "", W = 360, H = 300, info = null;
  try {
  if (kind === "elev"){
    const {R, b, t, kiso, zW, zFL, zFL2, ov, X0, X1, Y0, Y1, zTop, zMax, zTopAll} = elevGeo1076();   /* CAD-1076：高さの式は elevGeo1076 へ */
    const eaveFace = f => S.roof === "yose" || (S.roof === "kata" ? ({N: "U", S: "D", E: "R", W: "L"}[f] === {U: "D", D: "U", L: "R", R: "L"}[R.high]) : (R.spanY ? (f === "N" || f === "S") : (f === "E" || f === "W")));
    const faces = [["S", "南立面図"], ["E", "東立面図"], ["N", "北立面図"], ["W", "西立面図"]];
    const wMax = Math.max(X1 - X0, Y1 - Y0), gap = 4200, sc = Math.min((780 - 190) / (2 * wMax + gap), (600) / (2 * (zMax + 900) + gap));
    W = 780; H = Math.round(2 * (zMax + 900) * sc + gap * sc + 70);
    faces.forEach(([f, nm], fi) => {
      const ox = 100 + (fi % 2) * (wMax + gap) * sc, oy = 20 + (Math.floor(fi / 2) + 1) * (zMax + 900) * sc + Math.floor(fi / 2) * gap * sc;   // oy＝GL
      const hz = f === "S" ? (x, y) => x - X0 : f === "N" ? (x, y) => X1 - x : f === "E" ? (x, y) => Y1 - y : (x, y) => y - Y0;
      const HL = (f === "S" || f === "N") ? X1 - X0 : Y1 - Y0, PX = h => ox + h * sc, PZ = z => oy - z * sc;
      const wa = f === "S" || f === "N" ? [hz(b.x0, 0), hz(b.x1, 0)].sort((a, c) => a - c) : [hz(0, b.y0), hz(0, b.y1)].sort((a, c) => a - c);
      const top = []; for (let h = 0; h <= HL + 1; h += 50){ let zm = -1e9; for (let d = (f === "S" || f === "N" ? Y0 : X0); d <= (f === "S" || f === "N" ? Y1 : X1) + 1; d += 100){
        const x = f === "S" ? X0 + h : f === "N" ? X1 - h : d, y = f === "E" ? Y1 - h : f === "W" ? Y0 + h : d; zm = Math.max(zm, zTop(x, y)); } top.push([h, zm]); }
      const ovF = {N: ov.U, S: ov.D, E: ov.R, W: ov.L}[f], zEave = zW - ovF * t - 30;   /* 軒先の高さ（壁の線から軒の出の分さがる） */
      // 基礎・壁
      g += `<rect x="${PX(wa[0])}" y="${PZ(kiso)}" width="${(wa[1] - wa[0]) * sc}" height="${kiso * sc}" fill="#e6e6e6" stroke="#111" stroke-width="0.8"/>`;
      if (eaveFace(f)) g += `<rect x="${PX(wa[0])}" y="${PZ(zW)}" width="${(wa[1] - wa[0]) * sc}" height="${(zW - kiso) * sc}" fill="#fff" stroke="#111" stroke-width="1.2"/>`;
      else { const wp = top.filter(q => q[0] >= wa[0] && q[0] <= wa[1]).map(q => [q[0], Math.max(zW, q[1] - 150)]); g += `<polygon points="${[[wa[0], kiso], ...wp, [wa[1], kiso]].map(q => PX(q[0]).toFixed(1) + "," + PZ(q[1]).toFixed(1)).join(" ")}" fill="#fff" stroke="#111" stroke-width="1.2"/>`; }
      // 屋根
      if (eaveFace(f)) g += `<polygon points="${[[0, zEave], ...top, [HL, zEave]].map(q => PX(q[0]).toFixed(1) + "," + PZ(q[1]).toFixed(1)).join(" ")}" fill="#bfc4ca" stroke="#111" stroke-width="1.2"/>`;
      else g += `<polyline points="${top.map(q => PX(q[0]).toFixed(1) + "," + PZ(q[1]).toFixed(1)).join(" ")}" fill="none" stroke="#111" stroke-width="${Math.max(1.6, 150 * sc).toFixed(1)}"/>`;
      /* CAD-446：入母屋の妻（三角の壁と破風）。妻側の面＝棟に直角の面 */
      if (R.iri && (R.spanY ? (f === "E" || f === "W") : (f === "N" || f === "S"))){ const mid = (wa[0] + wa[1]) / 2, hw = R.W / 2 - R.ia, zb = zW + R.ia * t, za = zW + R.W / 2 * t;
        g += `<polygon points="${PX(mid - hw).toFixed(1)},${PZ(zb).toFixed(1)} ${PX(mid).toFixed(1)},${PZ(za).toFixed(1)} ${PX(mid + hw).toFixed(1)},${PZ(zb).toFixed(1)}" fill="#fff" stroke="#111" stroke-width="1"/><polyline points="${PX(mid - hw - 300).toFixed(1)},${PZ(zb - 300 * t).toFixed(1)} ${PX(mid).toFixed(1)},${PZ(za + 60).toFixed(1)} ${PX(mid + hw + 300).toFixed(1)},${PZ(zb - 300 * t).toFixed(1)}" fill="none" stroke="#111" stroke-width="${Math.max(1.4, 120 * sc).toFixed(1)}"/>`; }
      // 棟違いの段差の壁と高窓（低い側から見える面）
      if (R.mune && eaveFace(f) && ((R.spanY && f === "N") || (!R.spanY && f === "W"))){ const zA = zW + R.mp * t, zB = zW + (R.W - R.mp) * t, MW = muneWin412();
        g += `<rect x="${PX(wa[0])}" y="${PZ(zB)}" width="${(wa[1] - wa[0]) * sc}" height="${(zB - zA) * sc}" fill="#fff" stroke="#111" stroke-width="1"/>`;
        if (MW.n){ const L = wa[1] - wa[0], gp = (L - MW.n * MW.w) / (MW.n + 1); for (let k = 0; k < MW.n; k++){ const h0 = wa[0] + gp + k * (MW.w + gp); g += `<rect x="${PX(h0)}" y="${PZ(zA + 120 + MW.h)}" width="${MW.w * sc}" height="${MW.h * sc}" fill="#dbe8f4" stroke="#111" stroke-width="0.8"/>`; } } }
      // 窓・ドア（外まわり）
      const pv = pts(); (S.sashes || []).forEach(sa => { if (!sa.drawn || !sa.host || sa.host.t !== "e") return; const e = S.edges[sa.host.i]; if (!e) return;
        const fe = {R: "N", L: "S", D: "E", U: "W"}[e.d]; if (fe !== f) return;
        const a = pv[sa.host.i], c = pv[(sa.host.i + 1) % pv.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, ux = (c[0] - a[0]) / L, uy = (c[1] - a[1]) / L;
        for (let k = 0; k < (sa.n || 1); k++){ const u0 = (+sa.pos || 0) + k * sa.w, p0 = [a[0] + ux * u0, a[1] + uy * u0], p1 = [a[0] + ux * (u0 + sa.w), a[1] + uy * (u0 + sa.w)];
          const h0 = hz(p0[0], p0[1]), h1 = hz(p1[0], p1[1]), base = (R.two && sa.fl === 2) ? zFL2 : zFL, door = /玄関|勝手口|掃き出し|テラス|ドア/.test((sa.cat || "") + (sa.name || ""));
          const zb = door ? base : base + 2000 - sa.h; g += `<rect x="${PX(Math.min(h0, h1)).toFixed(1)}" y="${PZ(zb + sa.h).toFixed(1)}" width="${(Math.abs(h1 - h0) * sc).toFixed(1)}" height="${(sa.h * sc).toFixed(1)}" fill="#eef4fa" stroke="#111" stroke-width="0.8"/>`;
          if (!door) g += ln415(PX((h0 + h1) / 2), PZ(zb + sa.h), PX((h0 + h1) / 2), PZ(zb), 0.5); } });
      // CAD-415.1：高さの寸法（現場の立面図の書き方：左に 基礎高・軒高・最高高さ、右に FL・階高）
      const zTopF = zTopAll;   /* CAD-1076：最高高さは4面とも同じ数字（前は面ごとに測って 1mm ちがう事があった） */
      g += ln415(ox - 50, oy, ox + HL * sc + 50, oy, 1.4);
      const vdim = (x, zs, labs, side) => { let o = ln415(x, PZ(zs[0]), x, PZ(zs[zs.length - 1]), 0.5);
        zs.forEach((z, i) => { o += ln415(x - 2.5, PZ(z) + 2.5, x + 2.5, PZ(z) - 2.5, 0.7) + ln415(side < 0 ? x : x - 6, PZ(z), side < 0 ? x + 6 : x, PZ(z), 0.3);
          if (i){ const d = Math.round(z - zs[i - 1]), ym = (PZ(z) + PZ(zs[i - 1])) / 2; if ((PZ(zs[i - 1]) - PZ(z)) > 9) o += `<text x="${(x - 2).toFixed(1)}" y="${ym.toFixed(1)}" transform="rotate(-90 ${(x - 2).toFixed(1)} ${ym.toFixed(1)})" text-anchor="middle" style="font-size:6px;fill:#111">${fmt(d)}</text>`; }
          if (labs[i]) o += tx415(x + side * 5, PZ(z) + 2.2, labs[i], 6, side < 0 ? "end" : "start"); });
        return o; };
      const xL = ox - 14, xL2 = ox - 40, xR = ox + HL * sc + 14;
      g += vdim(xL, [0, kiso, zW, zTopF], ["GL", "基礎高", R.two ? "2階軒高" : "軒高", ""], -1);
      g += vdim(xL2, [0, zTopF], ["", "最高高さ " + fmt(Math.round(zTopF))], -1);
      g += vdim(xR, R.two ? [0, zFL, zFL2, zW] : [0, zFL, zW], R.two ? ["GL", "1階FL", "2階FL", "軒高"] : ["GL", "1階FL", "軒高"], 1);
      // 勾配の印（妻側の面の屋根の上）
      if (!eaveFace(f) && S.roof !== "riku"){ const k0 = +S.k || 4, i0 = Math.floor(top.length * 0.25), q0 = top[i0], X = PX(q0[0]), Y = PZ(q0[1]) - 8;
        g += `<polyline points="${(X - 12).toFixed(1)},${Y.toFixed(1)} ${X.toFixed(1)},${Y.toFixed(1)} ${X.toFixed(1)},${(Y - 12 * k0 / 10).toFixed(1)}" fill="none" stroke="#111" stroke-width="0.5"/>` + tx415(X - 6, Y - 2, "10", 5.5) + tx415(X + 2, Y - 2, String(k0), 5.5, "start"); }
      const tw = 76, tcx = ox + HL * sc / 2;
      g += `<rect x="${(tcx - tw / 2).toFixed(1)}" y="${(oy + 14).toFixed(1)}" width="${tw}" height="15" fill="none" stroke="#111" stroke-width="0.8"/>` + tx415(tcx, oy + 25, nm.replace("立面図", "側 立面図"), 9, "middle", ";font-weight:700");
    });
    info = {title: "立面図", scale: "", s: sc};
  }
  else if (kind === "tenjo" || kind === "denki"){
    const F = planFrame415(); W = F.W; H = F.H + (kind === "denki" ? 120 : 60); g += planBase415(F);
    let rooms = []; try { rooms = roomsCalc().rooms || []; } catch(e){}
    const gb = esc415(gbCcur1186()), cl = S.cloth === false ? "" : "＋クロス";
    rooms.forEach(r => { const c = F.P(r.p); g += tx415(c[0], c[1] - 6, roomLbl(r), 9, "middle", ";font-weight:700");
      if (kind === "tenjo") g += tx415(c[0], c[1] + 5, "CH=" + fmt(+S.ch || 2400), 7) + tx415(c[0], c[1] + 14, (gbCcur1186()) + cl, 6); });
    const lights = S.lights || [];
    const sym416 = {
      light: (x, y, t) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="#fff" stroke="#111" stroke-width="0.9"/>` + tx415(x, y + 1.9, t || "CL", 4.6),   /* CAD-1110：ダウンライトは DL、レールは LR */
      outlet: (x, y) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="#fff" stroke="#111" stroke-width="0.8"/>` + ln415(x - 1, y - 2.2, x - 1, y + 2.2, 0.7) + ln415(x + 1, y - 2.2, x + 1, y + 2.2, 0.7) + tx415(x - 4.4, y + 1.8, "2", 4.6, "end"),
      switch: (x, y) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.3" fill="#111"/>`,
      alarm: (x, y) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.8" fill="#fff" stroke="#111" stroke-width="0.8"/>` + tx415(x, y + 1.9, "煙", 4.8),
      other: (x, y) => `<rect x="${(x - 2.6).toFixed(1)}" y="${(y - 2.6).toFixed(1)}" width="5.2" height="5.2" fill="#fff" stroke="#111" stroke-width="0.7"/>`,
      wire: (x, y) => `<path d="M${x - 8} ${y + 2} Q${x} ${y - 5} ${x + 8} ${y + 2}" fill="none" stroke="#111" stroke-width="0.7"/>`};
    const LT1110 = {down: "DL", rail: "LR"};
    lights.forEach(L0 => { const c = F.P([L0.x, L0.y]); g += sym416.light(c[0], c[1], LT1110[L0.k]); });
    const nCL = lights.filter(L0 => !LT1110[L0.k]).length, nDL = lights.filter(L0 => L0.k === "down").length, nLR = lights.filter(L0 => L0.k === "rail").length;
    const leg = [["light", "電灯（シーリングライト）", "天井付け", nCL]];
    if (nDL){ leg.push(["lightD", "ダウンライト", "天井埋込", nDL]); sym416.lightD = (x, y) => sym416.light(x, y, "DL"); }
    if (nLR){ leg.push(["lightR", "ライティングレール", "天井付け", nLR]); sym416.lightR = (x, y) => sym416.light(x, y, "LR"); }
    if (kind === "denki"){
      const fx = S.fx || [], sw = [], cnt = {outlet: 0, switch: 0, alarm: 0, other: 0};
      fx.forEach(f => { const q = fxPos415(f); if (!q) return; const c = F.P(q);
        const k = f.k === "outlet" || f.k === "switch" || f.k === "alarm" ? f.k : "other"; cnt[k]++; if (k === "switch") sw.push(c); g += sym416[k](c[0], c[1]); });
      /* CAD-1110：見積と同じ回路（EL1109）を描く。組めない時は今まで通り「スイッチから一番近い照明へ」 */
      const e9 = (window.EL1109 && EL1109.draw) ? EL1109.draw(F, window.__fl1110 != null ? window.__fl1110 : (S.fi || 0)) : null;
      if (e9) g += e9.g; else window.__e9 = null;
      // 配線：スイッチから一番近い照明へ（破線の弧）
      const lp = e9 ? [] : lights.map(L0 => F.P([L0.x, L0.y]));
      if (e9) window.__e9 = e9;
      sw.forEach(c => { if (!lp.length) return; let best = lp[0]; lp.forEach(q => { if (Math.hypot(q[0] - c[0], q[1] - c[1]) < Math.hypot(best[0] - c[0], best[1] - c[1])) best = q; });
        const mx = (c[0] + best[0]) / 2 - (best[1] - c[1]) * 0.25, my = (c[1] + best[1]) / 2 + (best[0] - c[0]) * 0.25; g += `<path d="M${c[0].toFixed(1)} ${c[1].toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${best[0].toFixed(1)} ${best[1].toFixed(1)}" fill="none" stroke="#111" stroke-width="0.6"/>`; });
      leg.push(["outlet", "コンセント（2口）", "FL+250", cnt.outlet], ["switch", "スイッチ（片切）", "FL+1,200", cnt.switch], ["alarm", "住宅用火災警報器", "電池式・天井", cnt.alarm], ["other", "その他の器具", "", cnt.other], ["wire", "配線（スイッチ→照明）", "", sw.length]);
    }
    /* CAD-415.1：凡例は記号の絵・名前・取付け高さ・数（現場の電灯コンセント図の書き方） */
    { const cw2 = [34, 132, 70, 34], x0 = 4, y0 = F.H + 4, rh = 15, rows = [["記号", "名前", "取付け高さ", "数"]].concat(leg.map(r => ["", r[1], r[2], String(r[3])]));
      g += table415(rows, cw2, x0, y0, rh); leg.forEach((r, i) => { g += sym416[r[0]](x0 + cw2[0] / 2, y0 + rh * (i + 1) + rh / 2); });
      if (kind === "denki" && window.__e9 && window.EL1109){ const t9 = EL1109.table(window.__e9, x0, y0 + rh * rows.length + 8); g += t9.g; H += t9.h + 6; window.__e9 = null; } }   /* CAD-1110：回路表 */
    info = {title: kind === "tenjo" ? "天井伏図" : "電灯コンセント図", scale: "", s: F.s};
    if (kind === "tenjo") g += tx415(4, F.H + 4 + 13 * leg.length + 26, `天井：${gbCcur1186()}${cl}・天井高 ${fmt(+S.ch || 2400)}（部屋ごとの高さが違う所は室内図による）`, 7, "start");
  }
  else if (kind === "tjShita" || kind === "tjBoard"){
    /* CAD-951（Opus）：天井下地伏図・天井ボード割付図。本数・枚数はカット寸法・見積と同じ式（HB.__pc390.tj）。
       線は柱面の内側（壁先行はボード厚も引く）。部屋の形で切り抜く。文字は表にまとめて図に重ねない */
    const F = planFrame415(); W = F.W; g += planBase415(F, 1.6);
    const TJ = (HB.__pc390 && HB.__pc390.tj) || null, shita = kind === "tjShita", rf = S.mode === "rf";
    let R = null, ms = []; try { R = roomsCalc(); ms = roomStats(+S.ch || 2400) || []; } catch(e){}
    const b = bbox(), st = (R && R.st) || 50, s = F.s;
    const L = (x1, y1, x2, y2, w, dash) => { const a = F.P([x1, y1]), c = F.P([x2, y2]); return ln415(a[0], a[1], c[0], c[1], w, dash); };
    const clip951 = r => {   /* 部屋のマス目を横の帯→縦にまとめた四角 */
      const rowsM = new Map(); r.cells.forEach(c => { const i = c % R.NX, j = (c - i) / R.NX; if (!rowsM.has(j)) rowsM.set(j, []); rowsM.get(j).push(i); });
      const out = []; let open = new Map(), prevJ = null;
      [...rowsM.keys()].sort((a, c) => a - c).forEach(j => { const is = rowsM.get(j).sort((a, c) => a - c), spans = []; let s0 = is[0], pp = is[0];
        for (let t = 1; t <= is.length; t++){ if (t < is.length && is[t] === pp + 1){ pp = is[t]; continue; } spans.push(s0 + "_" + pp); if (t < is.length) s0 = pp = is[t]; }
        const nx = new Map(); spans.forEach(k => { const o = prevJ === j - 1 ? open.get(k) : null; if (o){ o.j1 = j; nx.set(k, o); } else { const n = {k, j0: j, j1: j}; out.push(n); nx.set(k, n); } });
        open = nx; prevJ = j; });
      return out.map(o => { const [i0, i1] = o.k.split("_").map(Number), a = F.P([b.x0 + i0 * st, b.y0 + o.j0 * st]), c = F.P([b.x0 + (i1 + 1) * st, b.y0 + (o.j1 + 1) * st]);
        return `<rect x="${a[0].toFixed(1)}" y="${a[1].toFixed(1)}" width="${(c[0] - a[0]).toFixed(1)}" height="${(c[1] - a[1]).toFixed(1)}"/>`; }).join("");
    };
    const rows = shita ? [["室名", "野縁の向き", "縁", "野縁 @303", "野縁受け @910", "吊木"]] : [["室名", "張り方", "枚数", "内訳（幅×長さ×枚）"]];
    const warn = [], labels = [];
    if (TJ && R) ms.forEach((m, k) => {
      const cb = coreBB951(m), rm = {lbl: roomLbl(m.r), w: Math.round(cb.w), h: Math.round(cb.h), cc: m.c || "", sd954: sides954(cb)};   /* rooms390 と同じ（cc＝天井の仕上げ・sd954＝壁の中） */
      if (shita && rf && rm.cc !== "frame") return;
      if (!shita && rf && ["board", "frame", "base"].indexOf(rm.cc) < 0) return;
      const nj = TJ.room(rm); if (!nj) return;
      const X0 = cb.x0 + (nj.cl != null ? nj.cl : nj.cut / 2), Y0 = cb.y0 + (nj.ct != null ? nj.ct : nj.cut / 2), X1 = X0 + nj.wf, Y1 = Y0 + nj.hf, T = 45;
      const horizLong = nj.wf >= nj.hf, nojiX = nj.kata === "tante" ? !horizLong : horizLong;   /* 野縁が横（x）に伸びるか */
      const notRect = m.r.cells.length * st * st < 0.97 * m.bb.w * m.bb.h;
      const pA = F.P([X0, Y0]), pB = F.P([X1, Y1]);   /* 部屋の形と柱面の内側の両方で切り抜く（天井先行で張り出す端の列が壁の外に出ないように） */
      let q = `<clipPath id="tj951c${k}">${clip951(m.r)}</clipPath><clipPath id="tj951i${k}"><rect x="${(pA[0] - 0.4).toFixed(1)}" y="${(pA[1] - 0.4).toFixed(1)}" width="${(pB[0] - pA[0] + 0.8).toFixed(1)}" height="${(pB[1] - pA[1] + 0.8).toFixed(1)}"/></clipPath><g clip-path="url(#tj951c${k})"><g clip-path="url(#tj951i${k})">`;
      q += L(X0, Y0, X1, Y0, 0.6) + L(X1, Y0, X1, Y1, 0.6) + L(X1, Y1, X0, Y1, 0.6) + L(X0, Y1, X0, Y0, 0.6);   /* 柱面（下地の外） */
      if (shita){
        q += L(X0 + T, Y0 + T, X1 - T, Y0 + T, 0.45) + L(X1 - T, Y0 + T, X1 - T, Y1 - T, 0.45) + L(X1 - T, Y1 - T, X0 + T, Y1 - T, 0.45) + L(X0 + T, Y1 - T, X0 + T, Y0 + T, 0.45);   /* 縁の内側 */
        const sp0 = nojiX ? Y0 : X0, ln0 = nojiX ? X0 : Y0, span = nojiX ? nj.hf : nj.wf, len = nojiX ? nj.wf : nj.hf;
        const seg = (u, a0, a1, w, dash) => nojiX ? L(a0, u, a1, u, w, dash) : L(u, a0, u, a1, w, dash);   /* u＝間隔の方向の位置、a0〜a1＝伸びる方向 */
        const nN = nj.noji ? nj.noji.n : 0, nU = nj.uke ? nj.uke.n : 0, nTu = Math.max(0, Math.ceil(span / 910) - 1);
        for (let i = 1; i <= nN; i++) q += seg(sp0 + i * 303, ln0 + T, ln0 + len - T, 0.3);   /* 野縁 */
        for (let i = 1; i <= nU; i++){ const v = ln0 + i * 910;   /* 野縁受け（上にあるので破線）＝野縁と直角 */
          q += nojiX ? L(v, Y0 + T, v, Y1 - T, 0.5, "5,2.5") : L(X0 + T, v, X1 - T, v, 0.5, "5,2.5");
          if (nj.tsuri) for (let j = 1; j <= nTu; j++){ const u = sp0 + j * 910, c = F.P(nojiX ? [v, u] : [u, v]);   /* 吊木：黒い四角 */
            q += `<rect x="${(c[0] - 1.6).toFixed(1)}" y="${(c[1] - 1.6).toFixed(1)}" width="3.2" height="3.2" fill="#111"/>`; } }
        rows.push([rm.lbl, (nojiX ? "横" : "縦") + (nj.auto ? "（自動）" : "（手で選択）"), lenTxt951(nj.fuchi), nj.noji ? fmt(nj.noji.len) + "×" + nj.noji.n : "—", nj.uke ? fmt(nj.uke.len) + "×" + nj.uke.n : "—", nj.tsuri ? fmt(nj.tsuri.len) + "×" + nj.tsuri.n : "—"]);
      } else {
        const bo = TJ.board(rm.w, rm.h, nj.kata, rm.sd954); if (!bo){ q += "</g></g>"; g += q; return; }
        let u = 0;   /* 計算（ceilBoard390）の並びをそのまま描く：列＝野縁の方向へ並べ、ボードの長手は野縁と直角 */
        bo.layout.forEach(([sw, sg]) => { let a = 0; sg.forEach(sl => {
          const cutP = sw < 900 || sl < 1820, r0 = bo.alongX ? [X0 + a, Y0 + u, sl, sw] : [X0 + u, Y0 + a, sw, sl], p0 = F.P([r0[0], r0[1]]);
          q += `<rect x="${p0[0].toFixed(1)}" y="${p0[1].toFixed(1)}" width="${(r0[2] * s).toFixed(1)}" height="${(r0[3] * s).toFixed(1)}" fill="${cutP ? "#e4e4e4" : "#fff"}" stroke="#111" stroke-width="0.4"/>`;
          a += sl; }); u += sw; });
        rows.push([rm.lbl, (bo.wallFirst ? "壁先行" : "天井先行") + "・長手" + (bo.alongX ? "横" : "縦"), bo.tot + "枚", bo.order.map(kk => kk + "×" + bo.pieces[kk]).join("／")]);
      }
      q += "</g></g>"; g += q;
      if (notRect) warn.push(`${rm.lbl}：四角でない部屋。数は外まわりの四角で拾っています`);
      labels.push([rm.lbl, m.r.p]);
    });
    /* 室名：線の上に白い下地を敷いて読めるように（文字は小さく、線と重ねない） */
    labels.forEach(([t, pt]) => { const c = F.P(pt), w = Math.max(14, t.length * 8 + 6); g += `<rect x="${(c[0] - w / 2).toFixed(1)}" y="${(c[1] - 7).toFixed(1)}" width="${w}" height="11" fill="#fff"/>` + tx415(c[0], c[1] + 2, t, 8, "middle", ";font-weight:700"); });
    const cw = shita ? [40, 56, 96, 56, 62, 42] : [40, 76, 30, 206], rh = 14, y0 = F.H + 6;
    if (rows.length === 1) rows.push(shita ? ["（天井下地の部屋がありません）", "", "", "", "", ""] : ["（天井ボードの部屋がありません）", "", "", ""]);
    g += table415(rows, cw, 4, y0, rh);
    let yN = y0 + rh * rows.length + 12;
    const legend = shita ? [`凡例：細線＝野縁 @303／破線＝野縁受け @910／■＝吊木（${fmt(+S.tsuriLen || 250)}）`, `外の線＝柱面${S.ceilOrder === "wall" ? "−壁ボード厚（壁先行）" : "（天井先行）"}・内の線＝縁 45`] : ["凡例：910×1,820。グレー＝切り物", (S.bdLay952 === "mamono" ? "真物スタート（い・1の通り芯から真物）" : "芯割り（通り芯で割り、両端が同じ寸法）") + "。ボードは野縁と直角、長手は1列おきに910ずらし"];
    legend.forEach(t => { g += tx415(4, yN, t, 7, "start"); yN += 11; });
    warn.forEach(t => { g += tx415(4, yN, "※" + t, 7, "start", ";fill:#b00"); yN += 11; });
    H = yN + 6;
    info = {title: shita ? "天井下地伏図" : "天井ボード割付図", scale: "", s: F.s};
  }
  else if (kind === "shiage" && S.mode === "rf"){   /* CAD-1113：リフォームの仕上表＝部屋ごとに「何をどうするか」（工事なしは「そのまま」）。色・品は選んだ物 */
    let rooms = []; try { rooms = roomsCalc().rooms || []; } catch(e){}
    const lab = (k, v) => { try { const o = RF_OPT[k].find(q => q[0] === v); return o ? o[1] : ""; } catch(e){ return ""; } };
    const pick = (r, part) => { try { const o = window.WCAT828 && WCAT828.recAt ? WCAT828.recAt(r.cid) : null, it = o && o[part]; return it ? (it.k1106 ? it.colName : ((it.maker ? it.maker + " " : "") + (it.name || ""))) : ""; } catch(e){ return ""; } };
    const cut = (t, n) => { t = String(t || ""); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
    const rows = [["室名", "床", "壁", "天井", "補修（壁の中）"]];
    rooms.forEach(r => { const e = roomFinOf(r) || {};
      const f = e.f || S.rfFloor || "none", w = e.w || S.rfWall || "none", c = e.c || S.rfCeil || "none";
      const fl = f === "none" ? "そのまま" : lab("f", f) + (e.t ? "・" + lab("t", e.t) : "");
      const wm = e.wm || S.rfWallMat || "cloth", cm = e.cm || S.rfCeilMat || "cloth", pw = pick(r, "w"), pc = pick(r, "c");
      const wl = w === "none" ? "そのまま" : lab("w", w) + (wm !== "cloth" ? "・" + lab("wm", wm) : "") + (pw ? "（" + pw + "）" : "");
      const cl = c === "none" ? "そのまま" : lab("c", c) + (cm !== "cloth" ? "・" + lab("cm", cm) : "") + (pc ? "（" + pc + "）" : "");
      let hs = ""; try { if (e.wc && window.WC1034){ const P = WC1034.planW(e.wc); hs = [P.nk ? "根継ぎ" + P.nk : "", P.kae ? "柱" + P.kae : "", P.dodai ? "土台" : ""].filter(Boolean).join("・"); } } catch(x){}
      rows.push([cut(roomLbl(r), 7), cut(fl, 14), cut(wl, 20), cut(cl, 18), cut(hs || "—", 12)]); });
    if (rows.length === 1) rows.push(["（部屋がありません）", "", "", "", ""]);
    const cw = [62, 120, 168, 152, 104]; W = cw.reduce((a, c) => a + c, 0) + 8; g += table415(rows, cw, 4, 6, 16); H = 6 + 16 * rows.length + 24;
    g += tx415(4, H - 8, "工事なしの所は「そのまま」。色・品は［壁］［天井］［床］で選んだ物。補修の継手は K-02。", 7, "start");
    info = {title: "仕上表", fit: true};
  }
  else if (kind === "shiage"){
    let rooms = []; try { rooms = roomsCalc().rooms || []; } catch(e){}
    const recs = (S.tatami || []).concat(S.zones || []), nmOf = k => { try { const w = WORK.find(r => r[0] === k); return w ? w[1].replace(/（仮）/g, "").replace(/^床\s*/, "") : ""; } catch(e){ return ""; } };
    const rows = [["室名", "床", "幅木", "壁", "廻り縁", "天井", "天井高"]];
    rooms.forEach(r => { const rec = recs.find(q => r.p[0] >= Math.min(q.x0, q.x1) && r.p[0] <= Math.max(q.x0, q.x1) && r.p[1] >= Math.min(q.y0, q.y1) && r.p[1] <= Math.max(q.y0, q.y1));
      const fl = rec ? (nmOf(rec.fk) || (rec.st || "").replace(/^fl:/, "")) : (S.floor === "doma" ? "土間コンクリート" : "フローリング");
      rows.push([roomLbl(r), fl, /畳|土間/.test(fl) ? "畳寄せ" : "幅木", (S.gbW || "石膏ボード12.5") + (S.cloth === false ? "" : "＋クロス"), "廻り縁", (gbCcur1186()) + (S.cloth === false ? "" : "＋クロス"), fmt(+S.ch || 2400)]); });
    if (rows.length === 1) rows.push(["（部屋がありません）", "", "", "", "", "", ""]);
    const cw = [70, 110, 50, 120, 50, 120, 46]; W = cw.reduce((a, b) => a + b, 0) + 8; H = rows.length * 16 + 40;
    g += table415(rows, cw, 4, 6, 16) + tx415(4, rows.length * 16 + 22, "仕上げは仕様の設定による。部屋ごとの床は間取りで指定した物。", 7, "start");
    info = {title: "仕上表", fit: true};
  }
  else if (kind === "tategu"){
    const grp = {}; (S.sashes || []).forEach(sa => { if (!sa.drawn) return; if (S.mode === "rf"){ try { if (/^(keep|remove)$/.test(typeof sState === "function" ? sState(sa) : (sa.st || ""))) return; } catch(e){} }   /* CAD-1113：リフォームは今のまま・撤去の窓を表に入れない */ const ext = sa.host && sa.host.t === "e", door = /玄関|勝手口|ドア|引戸|引き戸|開き/.test((sa.cat || "") + (sa.name || "")), pre = ext ? (door ? "AD" : "AW") : "WD";
      const key = [pre, sa.cat, sa.name, sa.w, sa.h].join("|"); grp[key] = grp[key] || {pre, cat: sa.cat || "", name: sa.name || "", w: sa.w, h: sa.h, n: 0, ext}; grp[key].n += sa.n || 1; });
    const list = Object.values(grp).sort((a, c) => a.pre.localeCompare(c.pre) || c.w - a.w), no = {};
    const rows = [["符号", "種類", "品名・形", "幅×高さ（枠外）", "数量", "場所"]];
    list.forEach(q => { no[q.pre] = (no[q.pre] || 0) + 1; rows.push([q.pre + "-" + no[q.pre], q.cat, q.name, fmt(q.w) + "×" + fmt(q.h), q.n + "か所", q.ext ? "外まわり" : "間仕切り"]); });
    if (rows.length === 1) rows.push(["", "（建具がありません）", "", "", "", ""]);
    const cw = [46, 80, 110, 110, 50, 70]; W = cw.reduce((a, b) => a + b, 0) + 8; H = rows.length * 16 + 40;
    g += table415(rows, cw, 4, 6, 16) + tx415(4, rows.length * 16 + 22, "AW＝外部の窓、AD＝外部のドア、WD＝内部の建具。寸法は枠外（メーカーの品番の寸法）。", 7, "start");
    info = {title: "建具表", fit: true};
  }
  else if (kind === "osamari"){
    /* CAD-415.1（Opus）：建具納まり図。内部の建具（WD）の種類ごとに 横断面図・縦断面図・正面図と部材の表。寸法は標準の目安（枠30・扉厚36・アンダーカット10）。 */
    const grp = {}; (S.sashes || []).forEach(sa => { if (!sa.drawn) return; const ext = sa.host && sa.host.t === "e"; if (ext) return; const key = [sa.cat, sa.name, sa.w, sa.h].join("|"); grp[key] = grp[key] || {cat: sa.cat || "室内ドア", name: sa.name || "片開き", w: +sa.w || 778, h: +sa.h || 2033, n: 0}; grp[key].n += sa.n || 1; });
    let list = Object.values(grp).sort((a, c) => c.w - a.w).slice(0, 2); const std = !list.length; if (std) list = [{cat: "室内ドア", name: "片開き（標準例）", w: 778, h: 2033, n: 0}];
    const sc = 0.105, T = 130, J = 30, U = 10; W = 790; H = 120;
    const hd = (x0, x1, y, t0) => ln415(x0, y, x1, y, 0.5) + ln415(x0 - 2, y + 2, x0 + 2, y - 2, 0.7) + ln415(x1 - 2, y + 2, x1 + 2, y - 2, 0.7) + tx415((x0 + x1) / 2, y - 2, t0, 6.2);
    const vd = (x, y0, y1, t0) => { const ym = (y0 + y1) / 2; return ln415(x, y0, x, y1, 0.5) + ln415(x - 2, y0 + 2, x + 2, y0 - 2, 0.7) + ln415(x - 2, y1 + 2, x + 2, y1 - 2, 0.7) + `<text x="${(x - 2).toFixed(1)}" y="${ym.toFixed(1)}" transform="rotate(-90 ${(x - 2).toFixed(1)} ${ym.toFixed(1)})" text-anchor="middle" style="font-size:6.2px;fill:#111">${esc415(t0)}</text>`; };
    const rc = (x, y, w, h, fill, sw, dash) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill || "none"}" stroke="#111" stroke-width="${sw || 0.7}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
    g += `<defs><pattern id="ht416" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="3" stroke="#555" stroke-width="0.5"/></pattern></defs>`;
    list.forEach((d, i) => {
      const slide = /引/.test(d.name + d.cat), inW = d.w - 2 * J, inH = d.h - J, DW = slide ? inW / 2 + 15 : inW - 6, DH = inH - U - 3, eff = slide ? inW - DW - 15 : DW - 36 - 10;
      const cx = 10 + i * 395, X = v => cx + 70 + v * sc;
      g += rc(cx, 4, 92, 15, "#fff", 0.8) + tx415(cx + 46, 15, "WD-" + (i + 1) + "　" + d.name, 8, "middle", ";font-weight:700");
      // 横断面図
      const y0 = 40, Y = v => y0 + v * sc;
      g += tx415(cx, 32, "横断面図", 7.5, "start", ";font-weight:700");
      [[-300, 0], [d.w, d.w + 300]].forEach(([a, b2], k) => { g += ln415(X(a), Y(0), X(b2), Y(0), 0.7) + ln415(X(a), Y(12.5), X(b2), Y(12.5), 0.5) + ln415(X(a), Y(T - 12.5), X(b2), Y(T - 12.5), 0.5) + ln415(X(a), Y(T), X(b2), Y(T), 0.7);
        const sx = k ? d.w : -105; g += rc(X(sx), Y(12.5), 105 * sc, 105 * sc, "#fff", 0.6) + ln415(X(sx), Y(12.5), X(sx + 105), Y(117.5), 0.4) + ln415(X(sx + 105), Y(12.5), X(sx), Y(117.5), 0.4); });
      g += rc(X(0), Y(-3), J * sc, (T + 6) * sc, "url(#ht416)", 0.7) + rc(X(d.w - J), Y(-3), J * sc, (T + 6) * sc, "url(#ht416)", 0.7);
      if (slide){ g += rc(X(J), Y(T / 2 - 15), DW * sc, 30 * sc, "#fff", 0.8) + rc(X(J + inW - DW), Y(T / 2 + 18), DW * sc, 30 * sc, "none", 0.5, "3 2") + tx415(X(J + inW - DW / 2), Y(T / 2 + 18) + 12, "開いた位置", 5.5); }
      else { g += rc(X(J + 3), Y(T - 36 - 4), DW * sc, 36 * sc, "#fff", 0.8); const hx = X(J + 3), hy = Y(T - 4); g += `<path d="M${(hx + DW * sc).toFixed(1)} ${hy.toFixed(1)} A${(DW * sc).toFixed(1)} ${(DW * sc).toFixed(1)} 0 0 1 ${hx.toFixed(1)} ${(hy + DW * sc).toFixed(1)}" fill="none" stroke="#111" stroke-width="0.4" stroke-dasharray="3 2"/>` + ln415(hx, hy, hx, hy + DW * sc, 0.5); }
      const yd = Y(T) + (slide ? 18 : DW * sc + 12);
      g += hd(X(0), X(J), yd, "30") + hd(X(J), X(d.w - J), yd, "枠内W=" + fmt(inW)) + hd(X(d.w - J), X(d.w), yd, "30") + hd(X(0), X(d.w), yd + 14, "枠外W=" + fmt(d.w)) + hd(X(J + (slide ? inW - eff : 3 + 36 + 10)), X(J + (slide ? inW : 3 + DW)), Y(-3) - 8, "有効開口W≒" + fmt(Math.round(eff)));
      g += vd(X(d.w + 330), Y(0), Y(T), String(T));
      // 正面図
      const z0 = yd + 60 + d.h * sc, Z = v => z0 - v * sc, ex = cx + 40, EX = v => ex + v * sc; H = Math.max(H, Math.round(z0 + 40));
      g += tx415(cx, yd + 34, "正面図", 7.5, "start", ";font-weight:700");
      g += rc(EX(0), Z(d.h), d.w * sc, d.h * sc, "#fff", 0.8) + rc(EX(J), Z(inH), inW * sc, inH * sc, "none", 0.5) + rc(EX(slide ? J : J + 3), Z(U + DH), DW * sc, DH * sc, "#fafafa", 0.8) + ln415(EX(-150), Z(0), EX(d.w + 150), Z(0), 1);
      g += `<circle cx="${EX(slide ? J + 50 : J + 3 + DW - 60).toFixed(1)}" cy="${Z(950).toFixed(1)}" r="1.6" fill="#111"/>`;
      g += hd(EX(slide ? J : J + 3), EX((slide ? J : J + 3) + DW), Z(0) + 12, "DW=" + fmt(Math.round(DW))) + vd(EX(-60), Z(U), Z(U + DH), "DH=" + fmt(Math.round(DH)));
      // 縦断面図
      const vx = ex + d.w * sc + 50, VX = v => vx + v * sc;
      g += tx415(vx - 10, yd + 34, "縦断面図", 7.5, "start", ";font-weight:700");
      g += ln415(VX(0), Z(d.h + 250), VX(0), Z(d.h), 0.6) + ln415(VX(T), Z(d.h + 250), VX(T), Z(d.h), 0.6) + rc(VX(-3), Z(d.h), (T + 6) * sc, J * sc, "url(#ht416)", 0.7) + rc(VX(slide ? T / 2 - 15 : T - 40), Z(U + DH), (slide ? 30 : 36) * sc, DH * sc, "#fff", 0.8) + ln415(VX(-100), Z(0), VX(T + 100), Z(0), 1);
      const dx = VX(T + 70); g += vd(dx, Z(0), Z(U), String(U)) + vd(dx, Z(U), Z(U + DH), "DH=" + fmt(Math.round(DH))) + vd(dx + 14, Z(0), Z(inH), "枠内H=" + fmt(inH)) + vd(dx + 28, Z(0), Z(d.h), "枠外H=" + fmt(d.h));
      // 部材の表
      const rows = [["No.", "部材", "高さ", "巾", "厚さ", "数量"], ["1", "扉（" + (slide ? "引戸" : "開き戸") + "）", fmt(Math.round(DH)), fmt(Math.round(DW)), slide ? "30" : "36", d.n || 1], ["2", slide ? "引手・レール" : "レバーハンドル・丁番3枚", "", "", "", d.n || 1], ["3", "枠（固定枠）", fmt(d.h), fmt(d.w), String(T + 6), d.n || 1]];
      g += table415(rows, [22, 120, 42, 42, 36, 32], vx + 150 * sc + 90, yd + 40, 13);
    });
    g += tx415(10, H - 8, (std ? "建具がまだ置かれていないので標準の例。" : "") + "寸法はメーカー・品番で変わる目安。枠（見切り・レール）の長さは現場カット。", 7, "start");
    info = {title: "建具納まり図", scale: "", s: sc};
  }
  else if (kind === "kyuseki"){
    const F = planFrame415(); W = F.W; const p = pts(), xs = Array.from(new Set(p.map(q => Math.round(q[0])))).sort((a, c) => a - c);
    const cut = x => { const ys = []; for (let i = 0; i < p.length; i++){ const a = p[i], c = p[(i + 1) % p.length]; if ((a[0] <= x && c[0] > x) || (c[0] <= x && a[0] > x)) ys.push(a[1] + (x - a[0]) * (c[1] - a[1]) / (c[0] - a[0])); } ys.sort((a, c) => a - c); const iv = []; for (let j = 0; j + 1 < ys.length; j += 2) iv.push([ys[j], ys[j + 1]]); return iv; };
    const rects = []; for (let i = 0; i + 1 < xs.length; i++){ const iv = cut((xs[i] + xs[i + 1]) / 2); iv.forEach(v => { const prev = rects.find(r => r.x1 === xs[i] && Math.abs(r.y0 - v[0]) < 1 && Math.abs(r.y1 - v[1]) < 1); if (prev) prev.x1 = xs[i + 1]; else rects.push({x0: xs[i], x1: xs[i + 1], y0: v[0], y1: v[1]}); }); }
    g += planBase415(F, 1.6);
    const circ = "①②③④⑤⑥⑦⑧⑨⑩"; let tot = 0; const rows = [["記号", "計算式（m）", "面積（㎡）"]];
    rects.forEach((r, k) => { const a = F.P([r.x0, r.y0]), c = F.P([r.x1, r.y1]); g += `<rect x="${a[0].toFixed(1)}" y="${a[1].toFixed(1)}" width="${(c[0] - a[0]).toFixed(1)}" height="${(c[1] - a[1]).toFixed(1)}" fill="none" stroke="#c00" stroke-width="0.6" stroke-dasharray="4 2"/>` + tx415((a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + 4, circ[k] || String(k + 1), 12, "middle", ";fill:#c00");
      const w = (r.x1 - r.x0) / 1000, h = (r.y1 - r.y0) / 1000, ar = Math.floor(w * h * 10000) / 10000; tot += ar; rows.push([circ[k] || String(k + 1), w.toFixed(3) + " × " + h.toFixed(3), ar.toFixed(4)]); });
    const R = roof(), f1 = Math.floor(tot * 100) / 100;
    rows.push(["", "1階 床面積", f1.toFixed(2)]); if (R.two) rows.push(["", "2階 床面積（総2階）", f1.toFixed(2)]);
    rows.push(["", "延べ床面積", (R.two ? f1 * 2 : f1).toFixed(2)], ["", "建築面積（軒の出1m以下は含まない）", f1.toFixed(2)]);
    g += table415(rows, [40, 210, 100], 4, F.H + 4, 13); H = F.H + 4 + rows.length * 13 + 20;
    info = {title: "求積図", scale: "", s: F.s};
  }
  else if (kind === "hashira"){
    /* CAD-415.1（Opus）：柱壁伏図（性能表示の書き方）。通り X0〜・Y0〜（Y0が下）。柱の□に接合部の記号（告示1460号）、○は通し柱。
       筋交いは三角（尖った方＝柱脚、広い方＝柱頭、外周は外壁側）、たすきは⋈。 */
    const R = roof(), two = !!R.two, b = bbox(), NV = nValue406(), gl = gridLines345(b), fls = two ? [1, 2] : [1];
    const pw = 330, s0 = Math.min((pw - 70) / b.w, 300 / b.h), ph = b.h * s0;
    W = fls.length * pw + 20; H = Math.round(ph + 150);
    fls.forEach((fl, fi) => {
      const ox = 10 + fi * pw + 44, oy = 30, P = q => [ox + (q[0] - b.x0) * s0, oy + (q[1] - b.y0) * s0];
      gl.xs.forEach((x, i) => { const X = P([x, 0])[0]; g += ln415(X, oy - 14, X, oy + ph + 14, 0.5) + tx415(X, oy + ph + 26, "X" + i, 8.5); });
      const ys = gl.ys.slice().reverse();
      ys.forEach((y, j) => { const Y = P([0, y])[1]; g += ln415(ox - 14, Y, ox + b.w * s0 + 14, Y, 0.5) + tx415(ox - 18, Y + 3, "Y" + j, 8.5, "end"); });
      const O = fl416(fl), p = O.p; for (let i = 0; i < p.length; i++){ const a = P(p[i]), c = P(p[(i + 1) % p.length]); g += ln415(a[0], a[1], c[0], c[1], 1); }
      O.parts.forEach(q => { const a = P([q.x1, q.y1]), c = P([q.x2, q.y2]); g += ln415(a[0], a[1], c[0], c[1], 0.8); });
      g += braceSvg413(P, fl, s0, 2.6);
      NV.cols.forEach(c => { const t = fl === 2 ? c.t2 : c.t1; if (t === null || t === undefined) return; const q = P([c.x, c.y]), h = 4.4;
        if (two && c.corner) g += `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="7" fill="#fff" stroke="#111" stroke-width="0.8"/>`;
        g += `<rect x="${(q[0] - h).toFixed(1)}" y="${(q[1] - h).toFixed(1)}" width="${h * 2}" height="${h * 2}" fill="#fff" stroke="#111" stroke-width="0.7"/>`;
        g += tx415(q[0], q[1] + 2.6, t < 0 ? "要" : NTYPES406[t][1], 7, "middle", t < 0 ? ";fill:#c00" : ""); });
      const tl = (two ? fl + "階" : "") + "柱壁伏図", cx = ox + b.w * s0 / 2, ty = oy + ph + 46;
      g += `<rect x="${(cx - 60).toFixed(1)}" y="${ty - 11}" width="120" height="16" fill="none" stroke="#111" stroke-width="0.8"/>` + tx415(cx, ty + 1, tl, 9.5, "middle", ";font-weight:700");
    });
    // 凡例
    const lx = 14, ly = H - 62, tr = (x, y) => `<polygon points="${x},${y} ${x + 16},${y - 2.5} ${x + 16},${y + 2.5}" fill="#111"/>`;
    const bw = (x, y) => `<polygon points="${x},${y - 3} ${x + 8},${y} ${x},${y + 3}" fill="#111"/><polygon points="${x + 16},${y - 3} ${x + 8},${y} ${x + 16},${y + 3}" fill="#111"/>`;
    g += `<rect x="${lx}" y="${ly}" width="${W - 28}" height="52" rx="4" fill="#fff" stroke="#111" stroke-width="0.7"/>`;
    g += tx415(lx + 8, ly + 14, "筋交い凡例", 8, "start", ";font-weight:700") + tx415(lx + 8, ly + 30, "柱脚", 7.5, "start") + tr(lx + 28, ly + 27.5) + tx415(lx + 48, ly + 30, "柱頭", 7.5, "start");
    g += tr(lx + 90, ly + 13) + tx415(lx + 112, ly + 16, "W3 片筋かい 45×90（倍率2.0）", 7.5, "start") + bw(lx + 90, ly + 29) + tx415(lx + 112, ly + 32, "W4 たすき 45×90（倍率4.0）", 7.5, "start");
    g += tx415(lx + 8, ly + 46, "三角を置いた側が筋交いの入る面（外周の壁は外壁側）。太線は面材。", 7, "start");
    g += tx415(lx + 260, ly + 16, "□の記号＝柱頭・柱脚の接合部（告示1460号・N値計算）", 7.5, "start") + tx415(lx + 260, ly + 32, two ? "○＝通し柱。2階建の1階の柱は2階の壁も見込む。" : "記号の内容は壁量計算表の接合部凡例。", 7.5, "start");
    { const o2 = NV.cols.filter(c => c.only2).length; if (two && o2) g += tx415(lx + 260, ly + 46, "注意：2階の柱 " + o2 + "本の真下に柱・壁がない（梁で受ける・柱を足すなど要確認）", 7.5, "start", ";fill:#c00"); }
    info = {title: "柱壁伏図", scale: "", s: s0};
  }
  else if (kind === "hekiryo"){
    /* CAD-415.1（Opus）：壁量計算表（必要壁量・存在壁量・判定・四分割法・接合部凡例）。見積・柱壁伏図と同じ数から */
    const R = roof(), two = !!R.two, fls = two ? [2, 1] : [1], cw = +S.windC || 50, f2 = v => (+v).toFixed(2), f3 = v => (+v).toFixed(3);
    const D = {}; fls.forEach(fl => { D[fl] = {rq: wallReq406(fl), WS: wallSegs406(fl)}; });
    const lab = (x, y, t) => tx415(x, y, t, 9.5, "start", ";font-weight:700");
    let yL = 14, yR = 14; const xL = 6, xR = 372;
    g += lab(xL, yL, "必要壁量算定表（床面積・地震力）　単位 m"); yL += 5;
    const r1 = [["階", "方向", "床面積（㎡）", "単位面積当たり（m/㎡）", "必要壁量（m）"]];
    fls.forEach(fl => { const q = D[fl].rq; ["X", "Y"].forEach(d => r1.push([d === "X" ? fl : "", d, f2(q.area), f3(q.coef / 100), f3(q.req / 100)])); });
    g += table415(r1, [26, 30, 80, 120, 90], xL, yL, 13); yL += r1.length * 13 + 18;
    g += lab(xL, yL, "必要壁量算定表（見付面積・風圧力）"); yL += 5;
    const r2 = [["階", "方向", "見付面積（㎡）", "乗ずる数値（m/㎡）", "必要壁量（m）"]];
    fls.forEach(fl => { const w = D[fl].rq.wd; ["x", "y"].forEach(d => r2.push([d === "x" ? fl : "", d.toUpperCase(), f2(w[d] / cw), f3(cw / 100), f3(w[d] / 100)])); });
    g += table415(r2, [26, 30, 80, 120, 90], xL, yL, 13); yL += r2.length * 13 + 18;
    g += lab(xL, yL, "耐力壁存在壁量算定表"); yL += 5;
    const KN = {kata: ["W3", "片筋かい", 2.0], tasuki: ["W4", "たすき", 4.0], menzai: ["M", "面材", WALLF406.menzai], menzaiKata: ["M+W3", "面材＋筋かい", WALLF406.menzaiKata]};
    const r3 = [["階", "方向", "記号", "倍率", "長さ（m）", "箇所", "壁量（m）", "合計（m）"]]; let dg1216 = false;
    fls.forEach(fl => { ["x", "y"].forEach(d => { const grp = {};
      /* CAD-1216：斜めの壁は、その向きに効く長さ（長さ×cos²θ）で、両方の向きの表に出す（記号に「斜」） */
      D[fl].WS.segs.filter(sg => KN[sg.kind] && (sg.dg ? (d === "x" ? sg.fx : sg.fy) > 0.03 : sg.dirX === (d === "x"))).forEach(sg => { const Le = sg.dg ? sg.L * (d === "x" ? sg.fx : sg.fy) : Math.round(sg.L), k = sg.kind + "|" + Math.round(Le) + (sg.dg ? "|斜" : ""); grp[k] = grp[k] || {kind: sg.kind, L: Le, n: 0, dg: !!sg.dg}; grp[k].n++; if (sg.dg) dg1216 = true; });
      const arr = Object.values(grp).sort((a, c) => (KN[a.kind][2] - KN[c.kind][2]) || (a.L - c.L)); let tot = 0; arr.forEach(e => tot += KN[e.kind][2] * e.L / 1000 * e.n);
      if (!arr.length) r3.push([d === "x" ? fl : "", d.toUpperCase(), "—", "", "", "", "", "0.000"]);
      arr.forEach((e, i) => r3.push([d === "x" && !i ? fl : "", i ? "" : d.toUpperCase(), KN[e.kind][0] + (e.dg ? " 斜" : ""), f2(KN[e.kind][2]), f3(e.L / 1000), e.n, f3(KN[e.kind][2] * e.L / 1000 * e.n), i ? "" : f3(tot)])); }); });
    g += table415(r3, [24, 28, 46, 40, 60, 34, 66, 66], xL, yL, 13); yL += r3.length * 13 + 10;
    if (dg1216){ g += tx415(xL, yL, "記号に「斜」の付く行＝斜めの壁。長さは、実の長さ×cos²θ（その向きに効く分。θ＝その向きと壁のなす角）。", 7, "start"); yL += 12; }
    // 右の列
    g += lab(xR, yR, "壁量判定表（2025年改正の基準）　単位 m"); yR += 5;
    const r4 = [["階", "方向", "存在壁量", "必要（地震）", "必要（風）", "判定", "壁余裕度"]];
    fls.forEach(fl => { const q = D[fl].rq, WS = D[fl].WS; ["x", "y"].forEach(d => { const have = WS.have[d] / 100, need = Math.max(q.req, q.wd[d]) / 100, ok = have >= need - 0.005;
      r4.push([d === "x" ? fl : "", d.toUpperCase(), f3(have), f3(q.req / 100), f3(q.wd[d] / 100), ok ? "≧ OK" : "NG", f2(have / Math.max(1e-9, need))]); }); });
    g += table415(r4, [24, 28, 58, 56, 56, 38, 50], xR, yR, 13); yR += r4.length * 13 + 8;
    g += tx415(xR, yR, "アプリは必要壁量の1.2倍を目標に筋交いを置く（壁余裕度1.2以上）。", 7, "start"); yR += 16;
    g += lab(xR, yR, "四分割法（側端部の壁量充足率・壁率比）"); yR += 5;
    const r5 = [["階", "方向", "側端部", "必要（m）", "存在（m）", "充足率", "壁率比", "判定"]];
    fls.forEach(fl => { const WS = D[fl].WS; ["x", "y"].forEach(d => { const Q = WS.q[d]; if (!Q) return; const nm = d === "x" ? ["上", "下"] : ["左", "右"];
      [0, 1].forEach(si => r5.push([d === "x" && !si ? fl : "", si ? "" : d.toUpperCase(), nm[si], f3((Q.req0 != null ? (si ? Q.req1 : Q.req0) : Q.sideReq) / 100), f3((si ? Q.h1 : Q.h0) / 100), f2(si ? Q.r1 : Q.r0), si ? "" : f2(Q.ratio), si ? "" : (Q.ok ? "OK" : "NG")])); }); });
    g += table415(r5, [22, 26, 34, 48, 48, 40, 40, 34], xR, yR, 13); yR += r5.length * 13 + 8;
    g += tx415(xR, yR, "判定：両側の充足率がともに1を超えれば合格（壁率比は問わない）。それ以外は壁率比0.5以上で合格（平12建告1352号）。", 7, "start"); yR += 16;   /* CAD-765 */
    g += lab(xR, yR, "接合部凡例（告示1460号）"); yR += 5;
    const cnt = {}; fls.forEach(fl => NV416(fl, cnt));
    const r6 = [["記号", "仕様（又は同等以上）", "N値", "柱の数"]];
    NTYPES406.forEach((t, i) => r6.push(["(" + t[1] + ")", t[2], i ? "≦" + f2(t[0]) : "≦0.00", (cnt[i] || 0) ? cnt[i] + "本" : ""]));
    g += table415(r6, [40, 160, 56, 44], xR, yR, 12.5); yR += r6.length * 12.5 + 6;
    W = 720; H = Math.round(Math.max(yL, yR) + 8);
    info = {title: "壁量計算表", fit: true};
  }
  else if (kind === "kakou"){   /* CAD-1016：刻みの一覧（手刻み）。中身は別ファイル kakou.js */
    const r1016 = (() => { try { return window.KAKOU ? KAKOU.sheet({ln: ln415, tx: tx415, table: table415}) : null; } catch(e){ return null; } })();
    if (r1016){ g += r1016.g; W = r1016.W; H = r1016.H; info = r1016.info; } else { g = tx415(180, 120, "加工図を読み込み中です。少し待ってから開き直してください", 8); info = {title: "刻みの一覧（手刻み）", fit: true}; }
  }
  else if (typeof kind === "string" && kind.indexOf("kd1199:") === 0){   /* CAD-1199：階段の加工図（回り階段の柱の欠き・回りの段板）。中身は別ファイル kaidan.js */
    const r1199 = (() => { try { return window.KAIDAN ? KAIDAN.sheet(kind) : null; } catch(e){ return null; } })();
    if (r1199){ g += r1199.g; W = r1199.W; H = r1199.H; info = r1199.info; } else { g = tx415(180, 120, "階段の加工図を読み込み中です。少し待ってから開き直してください", 8); info = {title: "階段の加工図", fit: true}; }
  }
  else if (kind === "hosyu"){   /* CAD-1113：リフォームの補修の継手（根継ぎ・土台差し替え）。中身は rk1113.js */
    const r1113 = (() => { try { return window.RK1113 ? RK1113.sheet({ln: ln415, tx: tx415, table: table415, frame: planFrame415, base: planBase415}) : null; } catch(e){ return null; } })();
    if (r1113){ g += r1113.g; W = r1113.W; H = r1113.H; info = r1113.info; } else { g = tx415(180, 120, "補修の継手はありません", 8); info = {title: "補修の継手", fit: true}; }
  }
  else if (kind === "ancT"){   /* CAD-907（Fable） */
    const r907 = (() => { try { return (window.KOZO && KOZO.ancSheet) ? KOZO.ancSheet({ln: ln415, tx: tx415, table: table415}) : null; } catch(e){ return null; } })();
    if (r907){ g += r907.g; W = r907.W; H = r907.H; info = r907.info; } else { g = tx415(180, 120, "この家では、アンカーボルトの表を作れません", 8); info = {title: "アンカーボルト位置表", fit: true}; }
  }
  else if (kind === "kisoD"){
    const r901 = (() => { try { return (window.KOZO && KOZO.kisoDan) ? KOZO.kisoDan({ln: ln415, tx: tx415, table: table415}) : null; } catch(e){ return null; } })();   /* CAD-901（Fable）：外まわり・内部・人通口の補強・仕様表 */
      if (r901){ g += r901.g; W = r901.W; H = r901.H; info = r901.info; } else {
      const sc = 0.32, nuno = S.kisoType === "nuno", kiso = +S.kiso || 400; W = 400; H = 380; const ox = 130, oy = 190, X = x => ox + x * sc, Z = z => oy - z * sc;
    const box = (x0, z0, x1, z1, fill, sw) => `<rect x="${X(x0).toFixed(1)}" y="${Z(z1).toFixed(1)}" width="${((x1 - x0) * sc).toFixed(1)}" height="${((z1 - z0) * sc).toFixed(1)}" fill="${fill || "#fff"}" stroke="#111" stroke-width="${sw || 1}"/>`;
    const lead = (x, z, tx2, t0) => { const a = [X(x), Z(z)], b2 = [X(tx2), Z(z)]; return `<circle cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="1.4" fill="#111"/>` + ln415(a[0], a[1], b2[0], b2[1], 0.5) + tx415(b2[0] + (tx2 > x ? 3 : -3), b2[1] + 3, t0, 7, tx2 > x ? "start" : "end"); };
    const dim = (z0, z1, x, t0) => ln415(X(x), Z(z0), X(x), Z(z1), 0.5) + ln415(X(x) - 3, Z(z0) + 3, X(x) + 3, Z(z0) - 3, 0.6) + ln415(X(x) - 3, Z(z1) + 3, X(x) + 3, Z(z1) - 3, 0.6) + `<text x="${(X(x) - 4).toFixed(1)}" y="${((Z(z0) + Z(z1)) / 2).toFixed(1)}" transform="rotate(-90 ${(X(x) - 4).toFixed(1)} ${((Z(z0) + Z(z1)) / 2).toFixed(1)})" text-anchor="middle" style="font-size:7px;fill:#111">${t0}</text>`;
    g += `<defs><pattern id="hc415" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="#999" stroke-width="0.6"/></pattern><pattern id="gr415" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="0.9" fill="#999"/><circle cx="5" cy="5" r="0.7" fill="#999"/></pattern></defs>`;
    if (!nuno){
      const sB = -120, sT = 30, bB = -270;
      g += box(-150, bB - 150, 300, bB - 50, "url(#gr415)", 0.4) + box(-100, bB - 50, 250, bB, "#ddd", 0.4) + box(250, sB - 150, 1000, sB - 50, "url(#gr415)", 0.4) + box(150, sB - 50, 1000, sB, "#ddd", 0.4);   /* 砕石 t100・捨てコン t50（梁の下と底盤の下） */
      g += box(0, bB, 150, sT, "url(#hc415)") + box(150, sB, 1000, sT, "url(#hc415)") + box(0, sT, 150, kiso, "url(#hc415)");
      g += ln415(X(150), Z(sB - 2), X(1000), Z(sB - 2), 1, "", "#06c");
      [[60, kiso - 50], [60, bB + 60]].forEach(q => g += `<circle cx="${X(q[0])}" cy="${Z(q[1])}" r="2.2" fill="#111"/>`);
      g += ln415(X(75), Z(kiso - 40), X(75), Z(bB + 50), 0.8, "4 2");
      for (let x = 250; x < 1000; x += 200) g += `<circle cx="${X(x)}" cy="${Z(sB + 60)}" r="1.6" fill="#111"/>`;
      g += ln415(X(75), Z(kiso + 100), X(75), Z(kiso - 250), 1.4) + box(-10, kiso + 20, 160, kiso + 125, "#f4ead9", 0.8) + box(0, kiso, 150, kiso + 20, "#bbb", 0.5);
      g += lead(75, kiso + 70, 380, "土台 105×105（基礎パッキン t20）") + lead(75, kiso - 200, 380, "アンカーボルト M12 L=400（埋込み250）@2,700以内") + lead(60, kiso - 50, -260, "主筋 D13（上端）") + lead(75, 150, -260, "縦筋 D10 @200") + lead(60, bB + 60, -260, "主筋 D13（下端）")
        + lead(450, sB + 60, 700, "底盤 " + (() => { try { const q775 = KOZO.kiso(); return (q775 && q775.ok && q775.slab) ? q775.slab.txt : "t150 D13 @200（シングル）"; } catch(e){ return "t150 D13 @200（シングル）"; } })()) + lead(600, sB - 2, 700, "防湿シート t0.15") + lead(600, bB - 100, 700, "捨てコンクリート t50・砕石 t100");
      g += dim(0, kiso, -60, "GL+" + kiso) + dim(bB, 0, -60, "根入れ" + (-bB)) + dim(sB, sT, 1110, (() => { try { const q775 = KOZO.kiso(); return String((q775 && q775.ok && q775.slab) ? q775.slab.t : 150); } catch(e){ return "150"; } })()) + ln415(X(-200), Z(0), X(1050), Z(0), 1.2) + tx415(X(-205), Z(0) + 3, "GL", 7, "end") + tx415(X(75), Z(kiso + 150), "150", 7);
      info = {title: "基礎断面詳細図（ベタ基礎）", scale: "", s: sc};
    } else {
      const fB = -390, fT = -240;
      g += box(-250, fB - 150, 400, fB - 50, "url(#gr415)", 0.4) + box(-200, fB - 50, 350, fB, "#ddd", 0.4) + box(-150, fB, 300, fT, "url(#hc415)") + box(0, fT, 150, kiso, "url(#hc415)") + box(150, 0, 1000, 60, "#e8e8e8", 0.6);
      g += ln415(X(150), Z(-2), X(1000), Z(-2), 1, "", "#06c");
      [[60, kiso - 50], [60, fT + 40]].forEach(q => g += `<circle cx="${X(q[0])}" cy="${Z(q[1])}" r="2.2" fill="#111"/>`);
      g += ln415(X(75), Z(kiso - 40), X(75), Z(fB + 50), 0.8, "4 2") + ln415(X(-120), Z(fB + 60), X(270), Z(fB + 60), 0.8, "4 2");
      g += ln415(X(75), Z(kiso + 100), X(75), Z(kiso - 250), 1.4) + box(-10, kiso + 20, 160, kiso + 125, "#f4ead9", 0.8) + box(0, kiso, 150, kiso + 20, "#bbb", 0.5);
      g += lead(75, kiso + 70, 380, "土台 105×105（基礎パッキン t20）") + lead(75, kiso - 200, 380, "アンカーボルト M12 L=400（埋込み250）") + lead(60, kiso - 50, -260, "主筋 D13（上端）") + lead(75, 100, -260, "縦筋 D10 @300") + lead(60, fT + 40, -260, "主筋 D13（下端）")
        + lead(200, fB + 60, 520, "フーチング 450×150 ベース筋 D10 @300") + lead(600, 30, 700, "防湿コンクリート t60・防湿シート") + lead(300, fB - 100, 520, "捨てコンクリート t50・砕石 t100");
      g += dim(0, kiso, -200, "GL+" + kiso) + dim(fB, 0, -200, "根入れ" + (-fB)) + ln415(X(-300), Z(0), X(1050), Z(0), 1.2) + tx415(X(-305), Z(0) + 3, "GL", 7, "end");
      info = {title: "基礎断面詳細図（布基礎）", scale: "", s: sc};
    }
    g += tx415(4, H - 6, "標準の目安。配筋・寸法・根入れは構造計算・設計者の確認・地盤調査の結果で決める。", 7, "start"); }
  }
  } catch(e){ g = tx415(180, 120, "この図面は描けませんでした：" + e, 8); info = {title: "図面", fit: true}; }
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = g; sheetInfo409 = info; sheetFinish409(svg);
}
HB.__drw415 = drw415;
function dzCapture411(fn){
  const real = document.getElementById("pvSvg"); if (!real) return null;
  const lg = document.getElementById("pvLegend"), lgT = lg ? lg.textContent : null;
  const tmp = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  tmp.style.cssText = "position:fixed;left:-20000px;top:0;width:360px;visibility:hidden";
  real.id = "pvSvgReal411"; tmp.id = "pvSvg"; document.body.appendChild(tmp);
  sheetMode410 = true; sheetArea410 = {w: 386, h: 228}; lastSheetInfo410 = null; let out = null;
  try { fn(); if (tmp.innerHTML && lastSheetInfo410 && lastSheetInfo410.k) out = {html: tmp.innerHTML, vb: (tmp.getAttribute("viewBox") || "").split(/[\s,]+/).map(Number), info: lastSheetInfo410}; }
  catch(e){ out = null; }
  finally { sheetMode410 = false; tmp.remove(); real.id = "pvSvg"; if (lg && lgT !== null) lg.textContent = lgT; }
  return out;
}
function dzSheet411(no, name, cap, note){
  const esc = v => String(v == null ? "" : v).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
  const d = new Date(), ds = `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
  let g = `<svg xmlns="http://www.w3.org/2000/svg" class="dzSvg" viewBox="0 0 420 297" width="420mm" height="297mm" style="background:#fff;font-family:'Hiragino Sans','Noto Sans JP','Yu Gothic',sans-serif">`;
  g += `<rect x="0" y="0" width="420" height="297" fill="#fff"/><rect x="20" y="10" width="390" height="277" fill="none" stroke="#111" stroke-width="0.5"/>`;
  if (cap){ const k = cap.info.k, w = cap.vb[2] * k, h = cap.vb[3] * k, x = 22 + (386 - w) / 2, y = 12 + (228 - h) / 2;
    g += `<svg x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" viewBox="${cap.vb.join(" ")}" overflow="visible">${cap.html}</svg>`; }
  else g += `<text x="215" y="130" text-anchor="middle" style="font-size:6px;fill:#999">この図面は、まだ描けません</text>`;
  // 注記
  g += `<rect x="22" y="246" width="180" height="39" fill="none" stroke="#111" stroke-width="0.25"/><text x="24" y="250.5" style="font-size:2.6px;fill:#111">注記</text>`;
  (note || []).forEach((t, i) => { g += `<text x="24" y="${255.5 + i * 4.2}" style="font-size:2.6px;fill:#111">${esc(t)}</text>`; });
  // 承認欄
  [["設計", 204], ["確認", 219], ["作成", 234]].forEach(([n, x]) => { g += `<rect x="${x}" y="246" width="15" height="39" fill="none" stroke="#111" stroke-width="0.25"/><line x1="${x}" y1="252" x2="${x + 15}" y2="252" stroke="#111" stroke-width="0.2"/><text x="${x + 7.5}" y="250.3" text-anchor="middle" style="font-size:2.6px;fill:#111">${n}</text>`; });
  // 表題欄
  const tx = 250, tw = 158, ty = 246;
  g += `<rect x="${tx}" y="${ty}" width="${tw}" height="39" fill="none" stroke="#111" stroke-width="0.5"/>`;
  [255.75, 265.5, 275.25].forEach(y => { g += `<line x1="${tx}" y1="${y}" x2="${tx + tw}" y2="${y}" stroke="#111" stroke-width="0.2"/>`; });
  [[tx + 22, ty, 285], [tx + 100, 255.75, 285], [tx + 120, 255.75, 285]].forEach(([x, y1, y2]) => { g += `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="#111" stroke-width="0.2"/>`; });
  const lab = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" style="font-size:2.6px;fill:#444">${t}</text>`;
  const val = (x, y, t, fs, b) => `<text x="${x}" y="${y}" text-anchor="middle" style="font-size:${fs}px;fill:#111${b ? ";font-weight:700" : ""}">${esc(t)}</text>`;
  g += lab(tx + 11, ty + 6, "工事名") + val(tx + 90, ty + 6.4, S.genba || "", 3.4);
  g += lab(tx + 11, 262, "図面名") + val(tx + 61, 262.4, name, 4.6, true) + lab(tx + 110, 262, "図面番号") + val(tx + 139, 262.4, no, 4.2, true);
  g += lab(tx + 11, 271.7, "縮尺") + val(tx + 61, 272, cap ? (cap.info.scale === "—" ? "なし（表）" : cap.info.scale + "（A3）") : "—", 3.4) + lab(tx + 110, 271.7, "日付") + val(tx + 139, 272, ds, 3.2);
  g += lab(tx + 11, 281.5, "作成") + val(tx + 61, 281.8, "見積即答CAD", 3.2) + lab(tx + 110, 281.5, "用紙") + val(tx + 139, 281.8, "A3 横", 3.2);
  return g + "</svg>";
}
/* CAD-477：図面集のアプリ内表示は、図面だけを大きく見せる（A3シート全体だと図面が小さい）。
   外側SVGの viewBox を図面の内容の範囲へ切り取るだけ。印刷・PDF・画像保存は従来どおりA3シート全体。 */
function dzCrop477(box, on){
  if (!box) return;
  box.querySelectorAll(".dzSheet svg.dzSvg").forEach(function(sv){
    if (!on){ sv.setAttribute("viewBox", "0 0 420 297"); return; }
    var inner = sv.querySelector(":scope > svg"); if (!inner) return;
    var bb; try { bb = inner.getBBox(); } catch(e){ return; }
    if (!bb || !isFinite(bb.x) || !(bb.width > 1) || !(bb.height > 1)) return;
    var vb = (inner.getAttribute("viewBox") || "").split(/[\s,]+/).map(Number);
    var iw = parseFloat(inner.getAttribute("width")), ih = parseFloat(inner.getAttribute("height")), ix = parseFloat(inner.getAttribute("x")), iy = parseFloat(inner.getAttribute("y"));
    if (vb.length < 4 || !(iw > 0) || !(ih > 0) || !(vb[2] > 0) || !(vb[3] > 0)) return;
    var s = Math.min(iw / vb[2], ih / vb[3]);
    var ox = ix + (iw - vb[2] * s) / 2, oy = iy + (ih - vb[3] * s) / 2;
    var x0 = ox + (bb.x - vb[0]) * s, y0 = oy + (bb.y - vb[1]) * s, x1 = ox + (bb.x + bb.width - vb[0]) * s, y1 = oy + (bb.y + bb.height - vb[1]) * s;
    var px = (x1 - x0) * 0.03 + 2, py = (y1 - y0) * 0.03 + 2;
    x0 = Math.max(0, x0 - px); y0 = Math.max(0, y0 - py); x1 = Math.min(420, x1 + px); y1 = Math.min(297, y1 + py);
    if (x1 - x0 < 40 || y1 - y0 < 40) return;
    sv.setAttribute("viewBox", x0.toFixed(1) + " " + y0.toFixed(1) + " " + (x1 - x0).toFixed(1) + " " + (y1 - y0).toFixed(1));
  });
}
function dzOpen411(){
  try { if (window.__kakou1016 && (!window.KAKOU || !window.KAIDAN)) window.__kakou1016(); } catch(e){}   /* CAD-1208：加工図（K-01・階段の図）がまだ読めていなければ読み直す（開いてすぐ・電波の悪い時に、紙が黙って抜けたままにならない様に） */
  try {
    if (S.mode !== "zo" && S.mode !== "rf") return;   /* CAD-1110：リフォームも開く（平面図と電灯コンセント図だけ） */
  } catch(e){}
  try { if (window.EL1109 && EL1109.plan) EL1109.plan(); } catch(e){}   /* CAD-1110：回路は先に1回組む（階を入れ替えて描く図面も同じ番号になる） */
  const R = roof(), two = !!R.two, HBx = window.HB || HB;
  const stN = ["構造部材の位置・本数・金物は、見積即答CADの計算（壁量計算・四分割法・N値計算・スパンの目安）による。", "構造計算・設計者の確認により変わることがある。単位はmm。寸法は通り芯（柱の芯）。"];
  /* CAD-1216：斜めの耐力壁がある家は、耐力壁図・壁量計算表に数え方を書く */
  const dgN1216 = (() => { try { return [1, 2].some(fl => (fl === 1 || two) && wallSegs406(fl).dg1216) ? ["斜めの壁の壁量は、長さ×cos²θ を横の壁(X)に、長さ×sin²θ を縦の壁(Y)に数える（θ＝横の向きと壁のなす角）。四分割法の必要壁量は、端から1/4の中の床面積から。"] : []; } catch(e){ return []; } })();
  try { const nn897 = (window.KOZO && KOZO.nanameNote) ? KOZO.nanameNote() : ""; if (nn897) stN.push(nn897); } catch(e){}   /* CAD-897：斜めの家は、構造の図面に「あてにならない」と書く */
  /* CAD-1071（Fable 12/11 の報告「2階建ての図面集に、平面図が今見ている階しか出ない」）：階ごとに間取りがある家は、階で変わる図面を「1階〜」「2階〜」の2枚にする（別の階は withFloor416 で一時的に入れ替えて描く） */
  const fl2_1071 = (() => { try { return Array.isArray(S.fl) && S.fl.length >= 2 && S.fl.some((f, i) => i !== (S.fi || 0) && f && f.snap && f.snap.edges && f.snap.edges.length); } catch(e){ return false; } })();
  const pf1071 = (row) => { if (!row || !fl2_1071) return [row]; const [no, name, fn, note] = row; return [[no, "1階" + name, () => withFloor416(1, fn), note], [no + "_2F", "2階" + name, () => withFloor416(2, fn), note]]; };
  const L = [
    (() => { try { return !!(window.FUKIN906 && FUKIN906.on()); } catch(e){ return false; } })() && ["A-00", "付近見取図", () => FUKIN906.draw(), FUKIN906.notes()],   /* CAD-906（Fable）：国土地理院の地図に計画地の印 */
    (() => { try { return !!(window.HAICHI909 && HAICHI909.on()); } catch(e){ return false; } })() && ["A-10", "配置図", () => HAICHI909.draw(), HAICHI909.notes()],   /* CAD-909（Fable）：敷地・建物の位置・道路・区域と面積 */
    ...pf1071(["A-01", "平面図", () => HBx.__pvRender410(false), ["寸法は柱の芯。単位はmm。", "建具・設備の位置は計画の目安。"]]),
    ...pf1071(["A-02", "軸組図（柱・間柱・筋交い）", () => HBx.__pvRender410(true), ["柱・間柱の位置と本数は見積と同じ。☒は柱。", "▶筋交い：尖った方が下（柱脚）、広い方が上（柱頭）、置いた側が入る面（外周は外壁側）。たすきは⋈。太線は面材。"]]),
    ["S-01", "基礎伏図", () => HBx.__fsRender410("kiso"), stN.slice(1).concat([S.kisoType === "nuno" ? "基礎は布基礎（床下は防湿コンクリート）。" : "基礎はベタ基礎。立ち上がり幅150。"], (() => { try { return KOZO.kisoNotes(); } catch(e){ return []; } })())],   /* CAD-775 */
    (() => { try { return !!(window.KOZO && KOZO.haikinNotes && S.kisoNew && KOZO.kiso().ok); } catch(e){ return false; } })() && ["S-15", "基礎配筋図", () => { window.__hk906 = 1; try { HBx.__fsRender410("kiso"); } finally { window.__hk906 = 0; } }, (() => { try { return KOZO.haikinNotes(); } catch(e){ return []; } })()],   /* CAD-906（Fable）：底盤の鉄筋・立ち上がりの種類・人通口の補強 */
    /* CAD-1075（Fable・翔伍 12/05・12/11「別の表にはしない。基礎伏図に直接書く」）：S-16 アンカーボルト位置表は出さない。アンカー・ホールダウン・人通口の寸法は S-01 基礎伏図に書いてある */
    ["S-02", two ? "1階床伏図" : "床伏図", () => HBx.__fsRender410("yuka"), stN],
    two && window.KOZO && ["S-14", "2階床伏図", () => HBx.__fsRender410("yuka2"), stN.slice(1).concat((() => { try { return KOZO.notes(); } catch(e){ return []; } })())],   /* CAD-769（Fable） */
    ["S-03", "小屋伏図", () => HBx.__fsRender410("koya"), stN.concat(["□は柱か壁を入れる所（提案）。"])],
    ["S-08", "母屋伏図", () => HBx.__fsRender410("moya"), stN],
    ["S-09", "垂木伏図", () => HBx.__fsRender410("taru"), ["垂木 45×60、間隔は仕様の設定による。軒の出・ケラバを含む屋根の形。", "点線は外壁の線。単位はmm。"]],
    ["S-10", "野地板割付図", () => HBx.__fsRender410("noji"), ["構造用合板12mm（910×1820）を軒先から張る。段ごとに910ずらす。", "線は合板の継ぎ目。枚数の見積は見積の行（ロス5%込み）による。"]],
    ["S-04", two ? "1階耐力壁図" : "耐力壁図", () => HBx.__fsRender410("taiku"), stN.concat(["赤い点線は四分割法の1/4の線。必要壁量は2025年改正の基準（余裕1.2倍）。", "▶筋交い：尖った方が下、広い方が上、置いた側が入る面（外周は外壁側）。たすきは⋈。灰色・太線は面材。"], dgN1216)],
    two && ["S-05", "2階耐力壁図", () => HBx.__fsRender410("taiku2"), stN.concat(dgN1216)],
    ["S-06", two ? "1階金物図" : "金物図", () => HBx.__fsRender410("kana"), stN.concat(["柱頭・柱脚の金物は告示1460号（N値計算）。記号の無い柱は (い) かすがい。"])],
    two && ["S-07", "2階金物図", () => HBx.__fsRender410("kana2"), stN],
    ["S-12", "柱壁伏図", () => drw415("hashira"), ["□の記号は柱頭・柱脚の接合部（告示1460号・N値計算）。記号の仕様は S-13 壁量計算表の接合部凡例。", "筋交い：尖った方が柱脚、広い方が柱頭。外周の壁は外壁側に置く。たすきは⋈。"]],
    ["S-13", "壁量計算表", () => drw415("hekiryo"), ["必要壁量は2025年改正の基準（令46条・告示）。見付面積は床から1.35mより上。", "存在壁量・四分割法・接合部は柱壁伏図と同じ配置による。構造計算・設計者の確認で変わることがある。"].concat(dgN1216)],
    (() => { try { return !!window.KAKOU; } catch(e){ return false; } })() && ["K-01", "刻みの一覧（手刻み）", () => drw415("kakou"), (() => { try { return KAKOU.notes(); } catch(e){ return []; } })()],   /* CAD-1016：手刻みの加工図（別ファイル kakou.js） */
    ...(() => { try { return window.KAIDAN ? KAIDAN.list().map(q => [q.no, q.name, () => drw415(q.kind), q.notes]) : []; } catch(e){ return []; } })(),   /* CAD-1199：階段の加工図（別ファイル kaidan.js）。回り階段がある時だけ */
    ["A-04", "立面図", () => drw415("elev"), ["外形と屋根の形・窓とドアの位置は見積と同じ。窓の上端は床から2,000の目安。", "L字など凹凸のある家は外形の四角で描いている。単位はmm。"]],
    ...pf1071(["A-05", "天井伏図", () => drw415("tenjo"), ["照明の位置は間取りで置いた所。CH＝天井高。"]]),
    ...pf1071(["A-11", "天井下地伏図", () => drw415("tjShita"), ["縁・野縁・野縁受け・吊木の本数と長さは、カット寸法・見積と同じ計算。", "部屋の寸法は柱の芯々。線は柱面（壁先行は壁ボード厚も引く）の内側。"]]),
    ...pf1071(["A-12", "天井ボード割付図", () => drw415("tjBoard"), ["枚数はカット寸法の「ボード（部屋ごと）」と同じ計算。", "天井先行は端の列を切らずに張り出す数で拾っています。"]]),
    ...pf1071(["A-06", "仕上表", () => drw415("shiage"), ["仕上げは仕様の設定と、間取りで部屋ごとに指定した床による。"]]),
    ...pf1071(["A-07", "建具表", () => drw415("tategu"), ["窓・ドアは間取りで置いた物。寸法は枠外。数量は見積と同じ。"]]),
    ...pf1071(["E-01", "電灯コンセント図", () => drw415("denki"), ["照明・コンセント・スイッチは室内図・間取りで置いた所。配線は見積と同じ回路の組み方（分電盤から一番近い物へ順に送る）の目安。", "回路・分電盤・電線の太さは電気工事の業者の設計による。"]]),
    ["A-09", "建具納まり図", () => drw415("osamari"), ["内部の建具（WD）の種類ごと（2種類まで）。枠30・扉厚36・アンダーカット10の目安。", "実際の寸法は採用するメーカーの納まり図による。単位はmm。"]],
    ...pf1071(["A-08", "求積図", () => drw415("kyuseki"), ["外形を長方形に分けて計算。面積は小数点以下4位を切り捨て、合計は2位を切り捨て。"]]),
    ["S-11", "基礎断面詳細図", () => drw415("kisoD"), ((() => { try { return (window.KOZO && KOZO.kisoDanNotes && KOZO.kisoDanNotes()) || null; } catch(e){ return null; } })() || ["標準の目安。配筋・寸法・根入れは構造計算・設計者の確認・地盤調査で決める。", "コンクリート 設計基準強度21N/㎟以上・鉄筋SD295。かぶり厚さ：立ち上がり40以上・底盤60以上。継手・定着は40d以上。", "ベタ基礎は地盤の長期許容応力度20kN/㎡以上の時（平12建告1347号）。地盤調査の結果で確かめる。"])],   /* CAD-775 */
    ["A-03", "矩計図", () => HBx.__knRender410(), ["部材の寸法・間隔・高さは仕様の設定による。", "窓・建具と基礎の配筋は描いていない。単位はmm。"]]
  ].filter(Boolean);
  if (S.mode === "rf"){   /* CAD-1110／1113：リフォームは、リフォームで使う図面だけ */
    /* CAD-1115（翔伍 12/14「既存と工事の図面は別でかける？」「補助金提出用にできてる？」）：平面図を「改修前（今の家）」と「改修後（工事・朱書き）」の2枚に分ける */
    const v1115 = (v, fn) => () => { window.__rfv1115 = v; try { return fn(); } finally { window.__rfv1115 = null; } };
    for (let i = L.length - 1; i >= 0; i--){ if (!/^A-01(_2F)?$/.test(L[i][0])) continue; const [no, name, fn] = L[i], fl = name.replace(/平面図$/, "");
      L.splice(i, 1, [no.replace("A-01", "A-01a"), fl + "改修前平面図（今の家）", v1115("before", fn), ["今の家（工事の前）。撤去する壁も描いている。", "寸法は柱の芯。単位はmm。"]],
        [no.replace("A-01", "A-01b"), fl + "改修後平面図（工事）", v1115("after", fn), ["朱（赤）＝工事する所。部屋名の下に工事する部位。手すりは 長さL・太さφ・高さH（床から）、段差解消は今の段差の高さ。", "寸法は柱の芯。単位はmm。建具・設備の位置は計画の目安。"]]); }
    try { if (window.RK1113 && RK1113.on()) L.splice(1, 0, ["K-02", "補修の継手（根継ぎ・土台差し替え）", () => drw415("hosyu"), ["番号は図の○と同じ。継手の形は大工の決まり。", "土台と基礎の緊結は見積書にも書く。"]]); } catch(e){}
    /* その現場の工事で要る図面だけ：天井の工事がある→天井伏図・ボード割付（下地からなら天井下地伏図）、建具を替える→建具表、電気を足す→電灯コンセント図 */
    const nd = {tj: false, tjS: false, tg: false, el: false, lt: false};
    try { (roomsCalc().rooms || []).forEach(r => { const e = roomFinOf(r) || {}, c = e.c || S.rfCeil || "none", cs = e.cl && e.cl.sel; if (c === "board" || c === "frame" || /^(board|noen|uke|tsuri)$/.test(cs || "")) nd.tj = true; if (c === "frame" || /^(noen|uke|tsuri)$/.test(cs || "")) nd.tjS = true; }); } catch(e){}
    try { nd.tg = (S.sashes || []).some(sa => sa.drawn && !/^(keep|remove)$/.test(typeof sState === "function" ? sState(sa) : (sa.st || ""))); } catch(e){}
    try { nd.lt = (S.lights || []).some(l => (l.act || "new") !== "keep"); } catch(e){}
    try { nd.el = !!(window.EL1109 && EL1109.plan()); } catch(e){}
    const keep = new RegExp("^(A-01|K-02|K-0[3-9]|K-[1-9][0-9]|A-06" + (nd.lt || nd.tj ? "|A-05" : "") + (nd.tjS ? "|A-11" : "") + (nd.tj ? "|A-12" : "") + (nd.tg ? "|A-07" : "") + (nd.el ? "|E-01" : "") + ")");
    if (!window.__dzAll1113) for (let i = L.length - 1; i >= 0; i--) if (!keep.test(L[i][0])) L.splice(i, 1); }
  let box = document.getElementById("dz411");
  if (!box){ box = document.createElement("div"); box.id = "dz411"; document.body.appendChild(box);
    const st = document.createElement("style"); st.textContent = `#dz411{position:fixed;inset:0;z-index:2147483646;isolation:isolate;background:#d9dde3;overflow:auto;-webkit-overflow-scrolling:touch}
#dz411 .dzBar{position:sticky;top:0;z-index:2;display:flex;gap:8px;align-items:center;padding:10px;background:#1f2a37;color:#fff}
#dz411 .dzBar b{flex:1;font-size:16px}#dz411 button{font-size:14px;padding:8px 12px;border-radius:8px;border:0;background:#fff;color:#111}
#dz411 .dzSheet{margin:12px auto;width:calc(100% - 24px);max-width:1100px;box-shadow:0 2px 10px rgba(0,0,0,.25);background:#fff}#dz411 .dzSheet svg.dzSvg{display:block;width:100%;height:auto}
#dz411 .dzAct{display:flex;gap:8px;justify-content:flex-end;max-width:1100px;margin:0 auto;padding:0 12px}#dz411 .dzAct .dzActName{margin-right:auto;align-self:center;font-size:17px;font-weight:900;color:#10243a;letter-spacing:.02em}   /* CAD-477：保存ボタンの列に図面名（本人の訂正 2026-11-21） */
@media print{body.dzPrint411>*:not(#dz411){display:none!important}#dz411{position:static!important;background:#fff!important;overflow:visible!important}
#dz411 .dzBar,#dz411 .dzAct{display:none!important}#dz411 .dzSheet{margin:0!important;box-shadow:none!important;max-width:none!important;width:420mm!important;break-after:page;page-break-after:always}
#dz411 .dzSheet svg.dzSvg{width:420mm!important;height:297mm!important}@page{size:A3 landscape;margin:0}}`; document.head.appendChild(st); }
  let h = `<div class="dzBar"><b>図面集（A3横・${L.length}枚）<span style="display:block;font-size:12px;font-weight:600;opacity:.8">図面をタップすると大きく見られます</span></b><button type="button" id="dzPrint411">印刷・PDF</button><button type="button" id="dzClose411">閉じる</button></div>`;
  L.forEach(([no, name, fn, note], i) => { const cap = dzCapture411(fn); h += `<div class="dzSheet" data-i="${i}">${dzSheet411(no, name, cap, note)}</div><div class="dzAct"><span class="dzActName">${no} ${name}</span><button type="button" data-png411="${i}">画像で保存</button><button type="button" data-copy411="${i}">コピー</button></div>`; });
  box.innerHTML = h; box.style.display = "block"; document.body.classList.add("dzPrint411");
  try { if (window.FUKIN906) FUKIN906.bar(box); } catch(e){}   /* CAD-906（Fable） */
  try { if (window.KAKOU) KAKOU.bar(box); } catch(e){}
  try { if (window.KAIDAN) KAIDAN.bar(box); } catch(e){}   /* CAD-1199：階段の図に［階段の納めを選ぶ］［1段ずつ大きく見る］ */   /* CAD-1016：K-01 に［継手・仕口を選ぶ］ */
  dzCrop477(box, true);   /* CAD-477：アプリ内は図面だけを大きく */
  if (!window.__dzPr477){ window.__dzPr477 = true; window.addEventListener("beforeprint", function(){ try { dzCrop477(document.getElementById("dz411"), false); } catch(e){} }); window.addEventListener("afterprint", function(){ try { var b2 = document.getElementById("dz411"); if (b2 && b2.style.display !== "none") dzCrop477(b2, true); } catch(e){} }); }
  box.querySelector("#dzClose411").onclick = () => { box.style.display = "none"; document.body.classList.remove("dzPrint411"); };
  box.querySelector("#dzPrint411").onclick = () => { try { window.print(); } catch(e){} };
  const toPng = (i, cb) => { const sv = box.querySelector(`.dzSheet[data-i="${i}"] svg.dzSvg`); if (!sv) return; const c2 = sv.cloneNode(true); c2.setAttribute("viewBox", "0 0 420 297"); c2.setAttribute("width", "2520"); c2.setAttribute("height", "1782");   /* CAD-477：画面表示は図面だけに切り取っているため、画像保存はA3シート全体に戻す */
    const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(c2)), im = new Image();
    im.onload = () => { const cv = document.createElement("canvas"); cv.width = 2520; cv.height = 1782; const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0); cv.toBlob(b => cb(b, L[i]), "image/png"); };
    im.src = url; };
  const dl = (b, it) => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `${it[0]}_${it[1]}.png`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
  box.querySelectorAll("[data-png411]").forEach(b => b.onclick = () => toPng(+b.dataset.png411, dl));
  box.querySelectorAll("[data-copy411]").forEach(b => b.onclick = () => toPng(+b.dataset.copy411, (bl, it) => {
    try { navigator.clipboard.write([new ClipboardItem({"image/png": bl})]).then(() => { b.textContent = "コピーしました"; setTimeout(() => b.textContent = "コピー", 1500); }).catch(() => dl(bl, it)); } catch(e){ dl(bl, it); } }));
}
setInterval(() => { try {
  const seg = document.getElementById("pvSeg"); if (!seg || document.getElementById("dzBtn411")) return;
  const b = document.createElement("button"); b.type = "button"; b.id = "dzBtn411"; b.textContent = "図面集"; b.title = "図面をまとめて印刷・PDF";
  b.addEventListener("click", e => { e.stopPropagation(); dzOpen411(); }); seg.appendChild(b);
  const z = document.getElementById("dzBtn411"); if (z) z.style.display = (S.mode === "zo" || S.mode === "rf") ? "" : "none";   /* CAD-1110 */
} catch(e){} }, 700);
/* 旧 sujiAuto ラッパー（別名 sa0・フォールバック型）は段階1で blk02 の統合 sujiAuto へ畳み込み済み（冒頭で sujiWall() を試し、例外時のみ旧方式へ）。相方の sujiWall はこのブロックの全局関数のまま残してある。 */
/* calc の旧ラッパー（別名 c0）は段階1で blk02 の統合 calc へ移設済み（後段：筋交い（壁量）の行）。ここでは除去のみ。 */
