// 網6　大工の決まり・骨組みのつながり（CAD-1208 Fable 12/23。設計 §6 網6）
// 翔伍の決まり（小屋梁は1,820以内・母屋には束・柱は土台の上・ドアは部屋の中へ…）と、Opus の点検（12/23）の案を、網の目にした物。
// 見るのは見回りの口の MIMAWARI.kozo()（図面集・見積と同じ骨組み）と MIMAWARI.hone()（立体の骨組みの部材）。
// アプリの計算はなぞらない。「場所と長さ」だけを、かんたんな決まりで確かめる（作る側が間違えていても見つかる）。
const AMI = "大工の決まり", AMI2 = "骨組み";
const TOL = 60;          /* 同じ通り・同じ場所とみなすずれ（mm） */
const ZT = 12;           /* 高さが「当たっている」とみなすずれ（mm）。床の厚み 36 と 40 の差があるため */
const f0 = v => Math.round(v).toLocaleString("ja-JP");
const r0 = v => Math.round(v);

/* ---------- 形の道具 ---------- */
const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, u = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0; return Math.hypot(p[0] - a[0] - dx * u, p[1] - a[1] - dy * u); };
const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const edgeD = (P, p) => { let m = Infinity; for (let i = 0; i < P.length; i++) m = Math.min(m, segD(p, P[i], P[(i + 1) % P.length])); return m; };
const inOrOn = (P, p, tol = TOL) => inPoly(P, p[0], p[1]) || edgeD(P, p) <= tol;
const ax2 = (ax, c, a, b) => ax === "x" ? [[a, c], [b, c]] : [[c, a], [c, b]];   /* KOZO の線：ax＝"x" は横の線（y＝c）、"y" は縦の線（x＝c） */
const ptOn = (ax, c, t) => ax === "x" ? [t, c] : [c, t];
/* 2本の線の交わる所（a→b の上の距離 t と、c→d の上の割合 s）。平行なら null */
const cross = (a, b, c, d) => { const ux = b[0] - a[0], uy = b[1] - a[1], vx = d[0] - c[0], vy = d[1] - c[1], den = ux * vy - uy * vx; if (Math.abs(den) < 1e-6) return null; const t = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / den, s = ((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) / den, L = Math.hypot(ux, uy); return { t: t * L, s, L, p: [a[0] + ux * t, a[1] + uy * t] }; };
const where = p => `x${f0(p[0])}・y${f0(p[1])}`;
const lineNm = (a, b) => Math.abs(a[1] - b[1]) < 2 ? `y${f0(a[1])} の通り（x${f0(Math.min(a[0], b[0]))}〜${f0(Math.max(a[0], b[0]))}）` : Math.abs(a[0] - b[0]) < 2 ? `x${f0(a[0])} の通り（y${f0(Math.min(a[1], b[1]))}〜${f0(Math.max(a[1], b[1]))}）` : `${where(a)}〜${where(b)}`;

/* CAD-1211：斜めの外壁の上の胴差（build.linesD）。向きは A・B から（口の数字は 0.1 で丸めてある）。at(t)＝A からの長さ t の点 */
const dLines = B => ((B && B.linesD) || []).map(L => { const len = Math.hypot(L.B[0] - L.A[0], L.B[1] - L.A[1]) || 1, ux = (L.B[0] - L.A[0]) / len, uy = (L.B[1] - L.A[1]) / len; return { A: L.A, B: L.B, len, pcs: L.pcs || [], spans: L.spans || [], at: t => [L.A[0] + ux * t, L.A[1] + uy * t] }; });

/* CAD-1218：斜めの間仕切り（構造を持たせない壁）だけに乗っている柱か。fi＝階（0 から）。その柱は床（剛床）の上に立ち、梁も土台も求めない */
const dgpAt = (k, fi, p) => { const F = (k.fl || [])[fi]; if (!F) return false; let on = false, other = false; (F.runs || []).forEach(r => { if (r.op || segD(p, r.a, r.b) > 3) return; if (r.kind === "p" && Math.abs(r.a[0] - r.b[0]) > 1 && Math.abs(r.a[1] - r.b[1]) > 1) on = true; else other = true; }); return on && !other; };

/* ---------- ページの中で集める ---------- */
export async function atsume(h) {
  return h.page.evaluate(async () => {
    const o = { k: null, hn: null, err: "" };
    try { o.k = MIMAWARI.kozo(); } catch (e) { o.err = "kozo：" + String((e && e.message) || e).slice(0, 120); }
    try { if (o.k && o.k.zo) o.hn = await MIMAWARI.hone(); } catch (e) { o.err += " hone：" + String((e && e.message) || e).slice(0, 120); }
    return o;
  });
}

/* ---------- 階を切り替えて戻す（2階のある家）：骨組み・見積が変わらないか（CAD-1208） ----------
   この画面で階を切り替えた後だけ、家の骨組みの画面・階ごとの見積で、梁と柱の大きさが変わっていた（KOZO が「一時の差し替え」を取り違える）。開き直すと直るので、見つけにくい型。
   家を変える（切り替えると、開いた階の「古い形→新しい形」の直しが掛かる）ので、ほかの網が集め終わってから呼ぶ */
export async function oufuku(h) {
  return h.page.evaluate(async () => {
    const o = { err: "", hone: [], mitsu: [], sa: 0 };
    /* 屋根の種類を変える（③屋根の設定のボタンと同じ：S.roof だけ変える）→ 立体の屋根の面の数も変わるか。四角の新築だけ。終わったら元に戻す（CAD-1209） */
    try { const r0 = (S.mode === "zo" && window.ROOF973 && ROOF973.res) ? ROOF973.res() : null;
      if (r0 && r0.ok && (r0.P0 || r0.P || []).length === 4 && !S.riku412 && !S.iri446 && S.roof !== "mune") {
        const keepR = { roof: S.roof, r973: JSON.stringify(S.roof973 === undefined ? null : S.roof973) }; o.yane = {};
        try { for (const tp of ["kiri", "yose", "kata"]) { S.roof = tp; const r = ROOF973.res(); o.yane[tp] = r && r.ok && r.faces ? r.faces.length : -1; } }
        finally { S.roof = keepR.roof; const b = JSON.parse(keepR.r973); if (b === null) delete S.roof973; else S.roof973 = b; try { ROOF973.res(); } catch (e) {} }
      } } catch (e) { o.yaneErr = String((e && e.message) || e).slice(0, 100); }
    if (!(Array.isArray(S.fl) && S.fl.length > 1)) return o;
    try {
      const sigM = () => { const M = MIMAWARI.mitsumori(); return { mitsu: M.mitsu, rows: M.rows.filter(r => !r.chui).map(r => [r.koji, r.name, r.qty, r.spec].join("｜")) }; };
      const sigH = async () => { const x = await MIMAWARI.hone(); const L = []; x.fl.forEach((f, i) => (f.mem || []).forEach(m => L.push([i + 1 + "階", m.p, m.g, m.a ? m.a.map(Math.round).join("・") + "→" + m.b.map(Math.round).join("・") : Math.round(m.x != null ? m.x : (m.x0 + m.x1) / 2) + "・" + Math.round(m.y != null ? m.y : (m.y0 + m.y1) / 2), Math.round(m.z0) + "〜" + Math.round(m.z1)].join(" ")))); return L; };
      const M0 = sigM(), H0 = await sigH(), back = S.fi || 0, other = back === 0 ? 1 : 0, t0 = window.toast;
      window.toast = function(){};
      try { flSwitch(other); await new Promise(r => setTimeout(r, 300)); flSwitch(back); await new Promise(r => setTimeout(r, 300)); } finally { window.toast = t0; }
      const M1 = sigM(), H1 = await sigH();
      const h0 = new Set(H0), h1 = new Set(H1); o.hone = H0.filter(x => !h1.has(x)).map(x => "消えた " + x).concat(H1.filter(x => !h0.has(x)).map(x => "増えた " + x)); o.honeN = o.hone.length; o.hone = o.hone.slice(0, 3);
      o.ato = M1;   /* 戻した後の見積。開いてすぐの見積（網2が最初に集めた物）と、見方の側で比べる（途中の網が先に「直し」を掛けていても見つかる様に） */
    } catch (e) { o.err = String((e && e.message) || e).slice(0, 140); }
    return o;
  });
}
export function oufukuMikata(o, it, K, a) {
  if (!o) return; const f = it.key, ie = it.name;
  if (o.yane) { const want = { kata: 1, kiri: 2, yose: 4 }, bad = Object.keys(want).filter(tp => o.yane[tp] !== want[tp]);
    if (bad.length) K.add(AMI, "shiraseru", "Mk|yane|" + f, `屋根の種類を変えても、立体の屋根（小屋伏図・母屋・束のもと）の面の数が合わない：${bad.map(tp => ({ kata: "片流れ", kiri: "切妻", yose: "寄棟" })[tp] + " " + o.yane[tp] + "面（" + want[tp] + "面のはず）").join("・")}`, ie, "Mk|yane"); }
  if (o.yaneErr) K.add(AMI, "kiroku", "Mk|yaneErr|" + f, "屋根の種類を変える試しが動かない：" + o.yaneErr, ie);
  if (o.err) { K.add(AMI2, "kiroku", "Mk|err|" + f, "階を切り替えて戻す試しが動かない：" + o.err, ie); return; }
  if (o.honeN) K.add(AMI2, "shiraseru", "Mk|hone|" + f, `階を切り替えて戻すと、立体の骨組みが変わる：${o.honeN}本（例：${o.hone.join("／")}）`, ie, "Mk|hone");
  const M0 = a && a.M1; if (!M0 || M0.err || !o.ato) return;
  const rows0 = M0.rows.filter(r => !r.chui).map(r => [r.koji, r.name, r.qty, r.spec].join("｜")), r1 = new Set(o.ato.rows), kieta = rows0.filter(x => !r1.has(x)), sa = Math.round((o.ato.mitsu || 0) - (M0.mitsu || 0));
  if (kieta.length || Math.abs(sa) >= 1) K.add(AMI, "shiraseru", "Mk|mitsu|" + f, `階を切り替えて戻すと、開いてすぐの見積と変わる：${kieta.length}行・合計 ${sa >= 0 ? "+" : ""}${sa.toLocaleString("ja-JP")}円（例：${kieta.slice(0, 3).map(x => x.split("｜").slice(1, 4).join("｜").slice(0, 70)).join("／")}）`, ie, "Mk|mitsu");
}

/* ---------- 見方 ---------- */
/* a＝見積と注意（02_suuji の atsume）、d＝上の atsume。opt.kiroku＝全部「記録だけ」で出す（くじの家：新しい形の家で空振りが無いのを確かめるまで。設計 §2-5） */
export function mikata(d, a, it, K, opt) {
  if (!d || !d.k) { if (d && d.err) K.add(AMI, "kiroku", "D0|" + it.key, "骨組みが読めない：" + d.err, it.name); return; }
  const k = d.k, ie = it.name, f = it.key, out = [];
  const add = (ami, kyu, id, t, grp) => out.push({ ami, kyu, id, t, grp });
  try { doors(k, add); } catch (e) { add(AMI, "kiroku", "Dx|doors", "ドアの向きの網が動かない：" + String(e.message).slice(0, 80)); }
  if (k.zo) {
    for (const [nm, fn] of [["takasa", takasa], ["koya", koya], ["hashira", hashira], ["doaHashira", doaHashira], ["yuka", yuka], ["yukaNaname", yukaNaname], ["kiso", kiso], ["nagasa", nagasa], ["kizami", kizami], ["mitsu", mitsu], ["kamiZu", kamiZu], ["taiheki", taiheki]]) {
      try { fn(k, add, a); } catch (e) { add(AMI, "kiroku", "Dx|" + nm, `網の目（${nm}）が動かない：` + String(e.message).slice(0, 100)); }
    }
    if (d.hn && !d.hn.err) { try { tsunagari(k, d.hn, add); } catch (e) { add(AMI2, "kiroku", "Hx", "骨組みのつながりの網が動かない：" + String(e.message).slice(0, 100)); } }
    else if (d.hn && d.hn.err) add(AMI2, "kiroku", "Hx|err", "立体の骨組みが読めない：" + d.hn.err);
  }
  /* 同じ網の目で何か所も出た時は、1行にまとめる（例を2つ） */
  const G = new Map();
  out.forEach(o => { const g = G.get(o.id) || { o, n: 0, rei: [] }; g.n++; if (g.rei.length < 2) g.rei.push(o.t); G.set(o.id, g); });
  for (const [id, g] of G) K.add(g.o.ami, opt && opt.kiroku ? "kiroku" : g.o.kyu, id + "|" + f, g.n > 1 ? `${g.rei[0]}　ほか ${g.n - 1}か所（例：${g.rei[1]}）` : g.rei[0], ie, g.o.grp || "");
  return out;
}

/* ===== D23・D24　耐力壁の壁量（CAD-1216。斜めの家の④） =====
   D23：壁量（ある）は、耐力壁図の区間から数え直した量と同じ。縦横の壁は 長さ×倍率 をその向きに。斜めの壁は 長さ×倍率×cos²θ を横(X)、×sin²θ を縦(Y)に
        （前は、斜めの壁を近い方の向きに丸ごと数えていた）
   D24：四分割法の「端から1/4」の必要量は、その帯の中の床面積×係数（外形に斜めの辺がある階。四角い階は 幅×1/4×係数 と同じ値になる） */
function taiheki(k, add) {
  const bandA = (P, dirX, lo, hi) => { const ax = dirX ? 1 : 0, cut = (poly, sgn, c) => { const o = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = sgn * (a[ax] - c), db = sgn * (b[ax] - c); if (da >= 0) o.push(a); if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };
    const q = cut(cut(P, 1, lo), -1, hi); let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
  (k.fl || []).forEach(F => { const T = F && F.taiheki; if (!T || !(T.segs || []).length || !T.have) return;
    const kai = (k.fl || []).length > 1 ? F.f + "階の" : "", sum = { x: 0, y: 0 };
    T.segs.forEach(g => { if (!(g.bai > 0)) return; const dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1], L = Math.hypot(dx, dy); if (!(L > 1)) return;
      const dg = Math.abs(dx) > 1 && Math.abs(dy) > 1, fx = dg ? (dx / L) ** 2 : (Math.abs(dx) >= Math.abs(dy) ? 1 : 0), fy = dg ? (dy / L) ** 2 : 1 - fx;
      sum.x += L / 10 * g.bai * fx; sum.y += L / 10 * g.bai * fy; });
    [["x", "横の壁（X）"], ["y", "縦の壁（Y）"]].forEach(([d, nm]) => { const tol = Math.max(3, sum[d] * 0.004);
      if (Math.abs(sum[d] - T.have[d]) > tol) add(AMI, "shiraseru", "D23", `${kai}${nm}の壁量が、耐力壁図の区間から数えた量とちがう：計算 ${f0(T.have[d])}cm／区間から ${f0(sum[d])}cm（斜めの壁は 長さ×cos²θ）`, "D23"); });
    const P = F.soto || [], coef = T.rq && T.rq.coef, dgO = P.some((a, i) => { const b = P[(i + 1) % P.length]; return Math.abs(a[0] - b[0]) > 1 && Math.abs(a[1] - b[1]) > 1; });
    if (!(coef > 0) || P.length < 3) return;
    [["x", true, ["上", "下"]], ["y", false, ["左", "右"]]].forEach(([d, dirX, nm]) => { const Q = T.q && T.q[d]; if (!Q || !(Q.q4 > 0)) return;
      [[Q.lo, Q.lo + Q.q4], [Q.hi - Q.q4, Q.hi]].forEach((iv, si) => { const want = bandA(P, dirX, iv[0], iv[1]) / 1e6 * coef, got = dgO ? (si ? Q.req1 : Q.req0) : Q.sideReq;
        if (got == null) { add(AMI, "shiraseru", "D24", `${kai}四分割法：斜めの外壁がある階なのに、「${nm[si]}の1/4」の必要量が帯ごとに出ていない`, "D24"); return; }
        if (dgO && Math.abs(got - want) > Math.max(2, want * 0.01)) add(AMI, "shiraseru", "D24", `${kai}四分割法の「${nm[si]}の1/4」の必要量が、帯の中の床面積からの量とちがう：計算 ${f0(got)}cm／床面積から ${f0(want)}cm`, "D24"); }); });
  });
}

/* ===== D18　階の高さ（1FL〜2FL）が、使っている所どうしで同じか（Opus 12/23 の1） ===== */
function takasa(k, add) {
  const T = k.takasa; if (!T || !(T.sei > 0)) return;
  const sei = T.sei, bad = [];
  const cmp = (nm, v) => { if (v == null) return; if (Math.abs(v - sei) > 1.5) bad.push(`${nm} ${f0(v)}`); };
  cmp("立面図", T.ritsumen);
  if (T.fn != null) cmp("正本の関数", T.fn);
  if (Array.isArray(T.hone) && T.hone.length > 1) cmp("家の骨組みの画面", T.hone[1]);
  cmp("歩く立体", T.rittai); cmp("外の工事", T.soto);
  (k.fl[0].kaidan || []).forEach(s => { if (s.kh > 0 || !(s.n > 0)) return; cmp("階段の段数（" + s.n + "段）", s.n * s.riser); });
  const hand = (k.fl[0].kaidan || []).some(s => s.kh > 0);
  if (!hand) (T.kaidanZu || []).slice(0, 1).forEach(p => cmp("階段の図", p.H));
  if (T.toshi != null && k.roof && Math.abs(T.toshi - (k.roof.Lc + (k.set.dosa || 240) + k.roof.Lc2)) > 1.5) bad.push(`通し柱 ${f0(T.toshi)}`);
  if (bad.length) add(AMI, "shiraseru", "D18", `階の高さ（1階の床〜2階の床）が場所でちがう：矩計図・柱は ${f0(sei)} なのに、${bad.join("／")}`, "D18");
}

/* ===== 小屋組（翔伍 12/08・12/18、Opus 12/23 の3・4） ===== */
function koya(k, add, a) {
  const C = k.koya985, Y = k.yane; if (!C || !C.ok || !Y) return;
  const P = Y.P || (k.fl[k.fl.length - 1] || {}).soto || [];
  if (P.length < 3) return;
  const beams = (C.beams || []).concat(C.tobi || []), tori = C.tori || [], tobiSet = new Set(C.tobi || []);
  const ukeAt = p => beams.some(b => segD(p, b.a, b.b) <= TOL) || edgeD(P, p) <= TOL || tori.some(t => segD(p, t[0], t[1]) <= TOL);
  const moyaP = +C.moyaP || 910;
  /* D4 母屋・棟木が、家の中か壁の線の上にあるか（屋根の出の先に浮いていないか） */
  const soto = [];
  (C.mem || []).forEach(m => {
    const mid = [(m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2];
    /* 線の上の点を 455 ごとに見て、家の中・壁の上の点が1つも無ければ「外」 */
    const L = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]); let naka = 0, n = 0;
    for (let t = 0; t <= L; t += 455) { const p = [m.a[0] + (m.b[0] - m.a[0]) * t / L, m.a[1] + (m.b[1] - m.a[1]) * t / L]; n++; if (inOrOn(P, p)) naka++; }
    m._naka = naka > 0;
    if (!naka) { soto.push(m); add(AMI, "shiraseru", "D4", `${m.top ? "棟木" : "母屋"}が壁の外に浮いている：${lineNm(m.a, m.b)}（いちばん近い壁から ${f0(edgeD(P, mid))}。束も立たない）`, "D4"); }
  });
  /* D5 片流れの高い側の壁（水上）・棟の線の上に、垂木を受ける材（母屋・棟木）があるか。翔伍 12/18「矢切でも棟の母屋を忘れない」 */
  (Y.lines || []).forEach(l => {
    if (l.k !== "mizu" && l.k !== "mune") return;
    const a = [l.a[0], l.a[1]], b = [l.b[0], l.b[1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 300) return;
    let target = [a, b];
    if (l.k === "mizu") {   /* 水上の線は屋根の出の先。その下（内側）のいちばん近い平行な壁の線を探す */
      let best = null;
      for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], el = Math.hypot(q[0] - p[0], q[1] - p[1]); if (el < 300) continue;
        const cr = Math.abs((b[0] - a[0]) * (q[1] - p[1]) - (b[1] - a[1]) * (q[0] - p[0])) / (L * el); if (cr > 0.02) continue;
        const dd = segD([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], a, b); if (dd > 1500) continue;
        /* 線に沿った重なり */
        const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, s0 = (p[0] - a[0]) * ux + (p[1] - a[1]) * uy, s1 = (q[0] - a[0]) * ux + (q[1] - a[1]) * uy, ov = Math.min(L, Math.max(s0, s1)) - Math.max(0, Math.min(s0, s1));
        if (ov < 300) continue; if (!best || dd < best.dd) best = { dd, p, q }; }
      if (!best) return; target = [best.p, best.q];
    }
    const [p, q] = target, el = Math.hypot(q[0] - p[0], q[1] - p[1]); let cov = 0, n = 0;
    for (let t = 227.5; t < el; t += 455) { const pt = [p[0] + (q[0] - p[0]) * t / el, p[1] + (q[1] - p[1]) * t / el]; n++; if ((C.mem || []).some(m => segD(pt, m.a, m.b) <= TOL)) cov++; }
    if (n && cov < n * 0.8) add(AMI, "shiraseru", "D5", `${l.k === "mizu" ? "片流れの高い側の壁" : "棟"}の上に、垂木を受ける材（${l.k === "mizu" ? "母屋" : "棟木"}）が無い：${lineNm(p, q)}`, "D5");
  });
  /* D1・D2 母屋ごと：受け（小屋梁・飛び梁・壁）と受けの間が 1,820 以内か。小屋梁と交わる所ぜんぶに束があるか。束が1本も無い母屋は無いか */
  (C.mem || []).forEach(m => {
    if (m._naka === false) return;
    const L = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]); if (L < 300) return;
    const ux = (m.b[0] - m.a[0]) / L, uy = (m.b[1] - m.a[1]) / L, at = t => [m.a[0] + ux * t, m.a[1] + uy * t];
    /* 家の中にある区間 */
    const ts = [0, L]; for (let i = 0; i < P.length; i++) { const c = cross(m.a, m.b, P[i], P[(i + 1) % P.length]); if (c && c.t > 0 && c.t < L && c.s >= -1e-6 && c.s <= 1 + 1e-6) ts.push(c.t); }
    ts.sort((x, y) => x - y); const iv = [];
    for (let i = 0; i + 1 < ts.length; i++) { const mid = at((ts[i] + ts[i + 1]) / 2); if (ts[i + 1] - ts[i] > 1 && inOrOn(P, mid, 2)) { const last = iv[iv.length - 1]; if (last && ts[i] <= last[1] + 1) last[1] = ts[i + 1]; else iv.push([ts[i], ts[i + 1]]); } }
    const tk = (C.tsuka || []).filter(t => segD([t.x, t.y], m.a, m.b) <= 30).map(t => (t.x - m.a[0]) * ux + (t.y - m.a[1]) * uy).sort((x, y) => x - y);
    if (!tk.length && iv.length) add(AMI, "shiraseru", "D2n", `${m.top ? "棟木" : "母屋"}に束が1本も無い：${lineNm(m.a, m.b)}`, "D2n");
    iv.forEach(v => {
      if (v[1] - v[0] < 300) return;
      /* 受け：区間の両端（壁の上）＋小屋梁・飛び梁と交わる所 */
      const uk = [v[0], v[1]], bx = [];
      /* 束が要る所（bx）は「小屋梁」と交わる所だけ。飛び梁は、決まった束を受けるための短い梁なので、受け（uk）には数えるが「交わる所ぜんぶに束」は求めない
         （寄棟の総2階：母屋の通りに、棟木の束を受ける飛び梁の端が当たる所。束の間は 1,820 以内で足りている） */
      beams.forEach(b => { const c = cross(m.a, m.b, b.a, b.b); if (c && c.t > v[0] - 1 && c.t < v[1] + 1 && c.s > -0.02 && c.s < 1.02) { uk.push(c.t); if (!tobiSet.has(b)) bx.push(c.t); } });
      uk.sort((x, y) => x - y);
      for (let i = 0; i + 1 < uk.length; i++) if (uk[i + 1] - uk[i] > 1820 + 5) {
        /* 間に束があれば（飛び梁で受けている等）よい */
        const mids = tk.filter(t => t > uk[i] + 30 && t < uk[i + 1] - 30); let prev = uk[i], ok = true; mids.concat([uk[i + 1]]).forEach(t => { if (t - prev > 1820 + 5) ok = false; prev = t; });
        if (!ok) add(AMI, "shiraseru", "D1", `母屋の受けの間が 1,820 を超える（棟上げで母屋・束を組めない）：${lineNm(at(uk[i]), at(uk[i + 1]))}＝${f0(uk[i + 1] - uk[i])}`, "D1");
      }
      bx.forEach(t => { if (!tk.some(s => Math.abs(s - t) <= TOL)) add(AMI, "shiraseru", "D2", `母屋と小屋梁が交わる所に束が無い：${where(at(t))}`, "D2"); });
      /* 束と束の間 */
      const inb = tk.filter(t => t >= v[0] - 30 && t <= v[1] + 30);
      for (let i = 0; i + 1 < inb.length; i++) if (inb[i + 1] - inb[i] > 1820 + 5) add(AMI, "shiraseru", "D2w", `母屋の束と束の間が 1,820 を超える：${lineNm(at(inb[i]), at(inb[i + 1]))}＝${f0(inb[i + 1] - inb[i])}`, "D2w");
    });
  });
  /* D3 束の下に受け（小屋梁・飛び梁・壁の桁・屋根を受ける通り）があるか */
  (C.tsuka || []).forEach(t => { if (!ukeAt([t.x, t.y])) add(AMI, "shiraseru", "D3", `小屋束の下に受ける材が無い（浮いた束）：${where([t.x, t.y])}`, "D3"); });
  /* D6 母屋の間隔（水平）が 910 を超えない：同じ面で、となりの母屋まで */
  const byF = new Map(); (C.mem || []).forEach(m => { if (m._naka === false) return; const kk = m.top ? "top" : String(m.f); if (!byF.has(kk)) byF.set(kk, []); byF.get(kk).push(m); });
  (Y.faces || []).forEach((fc, fi) => {
    const L = (byF.get(String(fi)) || []).slice(), up = fc.nk ? [-fc.nk[0] / 1e6, -fc.nk[1] / 1e6] : [-fc.n[0], -fc.n[1]], vOf = m => up[0] * (m.a[0] + m.b[0]) / 2 + up[1] * (m.a[1] + m.b[1]) / 2;
    /* 棟木は、この面に近い方の端で測る（CAD-1214：短い棟木＝寄棟の妻側の面・斜めの面では、真ん中で測ると頂点より先になって、間隔を多く数えていた） */
    const vTop = m => Math.min(up[0] * m.a[0] + up[1] * m.a[1], up[0] * m.b[0] + up[1] * m.b[1]);
    const vs = L.map(vOf).concat((byF.get("top") || []).filter(m => { const mid = [(m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2]; return inOrOn(fc.poly.map(p => [p[0], p[1]]), mid, 400); }).map(vTop)).concat([fc.c]).sort((x, y) => x - y);
    for (let i = 0; i + 1 < vs.length; i++) if (vs[i + 1] - vs[i] > moyaP + 5) add(AMI, "shiraseru", "D6", `母屋の間隔（水平）が ${f0(moyaP)} を超える：${f0(vs[i + 1] - vs[i])}（軒の桁から ${f0(vs[i] - fc.c)} の所）`, "D6");
  });
  /* D15 束を立てない所（翔伍 12/24「B：束なしで母屋を梁に直接乗せる」。Opus 12/23 の4 の答え）：
     束が tmin（30）より短くなる所は束を立てず、母屋を梁・桁に直接乗せる（0 以下＝当たる分だけ母屋の下を欠く／0〜30＝飼い木）。
     D15s 決まりどおりか（短いのに束が立つ・長いのに立たない）／D15 その通りが見積の字と注意に出ているか／D15k 欠き込みが母屋のせいの 1/3 を超えるのに注意が無い */
  const tmin = C.tmin || 30, MS = C.MS || 105, withL = (C.tsuka || []).filter(t => typeof t.Lr === "number");
  const zure = withL.filter(t => (t.Lr < tmin - 0.01) !== !!t.jika || (!t.jika && !(t.L > 0)) || (t.jika && t.L > 0));
  if (zure.length) add(AMI, "shiraseru", "D15s", `束を立てる・立てないが決まり（${tmin}mm より短い束は立てない）と合わない：${zure.length}か所（${where([zure[0].x, zure[0].y])}・長さ ${f0(zure[0].Lr)}）`, "D15s");
  const jk = C.jika || [];
  if (jk.length) {
    const rows = ((a && a.M1 && !a.M1.err && a.M1.rows) || []).filter(r => !r.chui), mo = rows.find(r => /^母屋/.test(r.name)), chui = ((a && a.C) || []).map(x => x.t).join("\n") + "\n" + (k.checks || []).map(x => x.t).join("\n");
    const nai = []; if (a && a.M1 && !a.M1.err && !(mo && /束なし/.test(mo.spec))) nai.push("見積の母屋の行"); if (!/束を立てる高さがありません|小屋梁の天を桁の天より/.test(chui)) nai.push("見積の前のチェック");
    if (nai.length) add(AMI, "shiraseru", "D15", `束を立てない母屋の通り（母屋を梁に直接乗せる）が ${jk.length} 通りあるのに、${nai.join("・")}に出ていない`, "D15");
    const deep = jk.filter(q => q.kaki > Math.floor(MS / 3) + 0.5);
    if (deep.length && !/欠き込みが深すぎ/.test(chui)) add(AMI, "shiraseru", "D15k", `母屋の欠き込みが母屋のせいの 1/3 を超える（最大 ${f0(Math.max(...deep.map(q => q.kaki)))}mm）のに、注意が出ていない`, "D15k");
  }
  /* D15m 束が立たない母屋の納め方（CAD-1210。翔伍 12/24「選択できるようにして。おすすめを標準にして」）：選んだ納め方（osame）の決まりどおりか
     kake（標準）：深く当たる所（母屋のせいの 1/3 を超える）は、欠かずに梁の間に掛ける＝深い欠き込みが残らない。掛ける母屋は壁の芯で止める
     sage：小屋梁・飛び梁の上の束は「桁の天からの長さ＋下げた量」、壁の上の束はそのまま。下げる量＝梁の上で当たる分のいちばん深い所（5mm 単位に切り上げ）
     kaki：掛ける所は無い。どの納め方でも、掛ける所は見積の母屋の行と注意に出す */
  { const os = C.osame || "", lim = C.lim || Math.floor(MS / 3), TS = (C.tsuka || []).filter(t => typeof t.Lr === "number" && typeof t.L0 === "number"), sg = +C.sage || 0, bad = [];
    if (os && TS.length) {
      if (os !== "sage" && sg) bad.push(`納め方が「${os}」なのに小屋梁を ${f0(sg)} 下げている`);
      const zl = TS.filter(t => Math.abs(t.Lr - (t.L0 + (t.on === "wall" ? 0 : sg))) > 0.25);   /* 0.25：口が小数1けたに丸めて渡すので */ if (zl.length) bad.push(`束の長さが「桁の天からの長さ＋下げた量」と合わない ${zl.length}か所（${where([zl[0].x, zl[0].y])}）`);
      if (os === "sage") { const mx = Math.max(0, ...TS.filter(t => t.on !== "wall").map(t => -t.L0)); if (sg < mx - 0.1 || sg - mx >= 5 + 0.1 || (mx <= 0.4 && sg)) bad.push(`小屋梁を下げる量 ${f0(sg)} が、当たる分のいちばん深い所 ${f0(mx)} と合わない`); }
      const hung = TS.filter(t => t.kake), deepK = TS.filter(t => t.kaki > lim + 0.5);
      if (os === "kaki" && hung.length) bad.push(`納め方が「欠いて乗せる」なのに、掛ける所が ${hung.length}か所`);
      if (os !== "kaki" && deepK.length) bad.push(`納め方が「${os}」なのに、深い欠き込み（${f0(Math.max(...deepK.map(t => t.kaki)))}）が ${deepK.length}か所残っている`);
      const hz = hung.filter(t => !(t.jika && t.kx > lim + 0.4 && Math.abs(t.kx + t.Lr) < 0.25 && !t.top)); if (hz.length) bad.push(`掛ける所の深さが決まりと合わない ${hz.length}か所`);
      /* 掛ける母屋は、外形の外（ケラバの出）へ出ない：端が外形の中か、壁の線の上（寄棟の回る母屋は、隅で止まるので中） */
      const PY = (Y && Y.P) || [], inP = p => { let c = false; for (let i = 0, j = PY.length - 1; i < PY.length; j = i++) { const a = PY[i], b = PY[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }, naka = p => edgeD(PY, p) <= 2 || inP(p);
      (C.mem || []).forEach(m => { if (!m.kabe || m.top) return; if (PY.length >= 3 && !(naka(m.a) && naka(m.b))) bad.push(`掛ける母屋が、外形の外（ケラバの出）まで出ている：${lineNm(m.a, m.b)}`); });
      (C.mem || []).forEach(m => { if (!m.kake) return; const on = TS.filter(t => segD([t.x, t.y], m.a, m.b) < 30); if (on.some(t => !t.kake)) bad.push(`梁の間に掛ける母屋に、掛けない支えが混じっている：${lineNm(m.a, m.b)}`); });
      if (bad.length) add(AMI, "shiraseru", "D15m", `束が立たない母屋の納め方が、決まりと合わない：${bad.slice(0, 3).join("／")}`, "D15m");
      if (hung.length) { const rows = ((a && a.M1 && !a.M1.err && a.M1.rows) || []).filter(r => !r.chui), mo = rows.find(r => /^母屋/.test(r.name)), chui = ((a && a.C) || []).map(x => x.t).join("\n") + "\n" + (k.checks || []).map(x => x.t).join("\n");
        const nai = []; if (a && a.M1 && !a.M1.err && !(mo && /掛ける/.test(mo.spec))) nai.push("見積の母屋の行"); if (!/掛け/.test(chui)) nai.push("見積の前のチェック");
        if (nai.length) add(AMI, "shiraseru", "D15c", `母屋を梁・桁に掛ける所が ${hung.length}か所あるのに、${nai.join("・")}に出ていない`, "D15c"); } } }
  /* D22 見積の予備・矩計図が使う母屋の表（roof().ms）と、立体・見積の母屋（KOYA985）で、束の長さ（＝軒からの上がり − 母屋のせい）の並びが同じか（寄棟の入母屋は除く） */
  const msL = ((k.roof && k.roof.ms) || []).filter(m => !m.top).map(m => m.L), kL = (C.mem || []).filter(m => !m.top && typeof m.zs === "number" && k.yane && typeof k.yane.href === "number").map(m => m.zs - k.yane.href - MS);
  if (msL.length && kL.length && !(k.roof && k.roof.iri) && ((k.yane && k.yane.P) || []).length === 4) {   /* 四角の家だけ（L字などは、roof の表が外形を囲む四角で作ってある） */ const nai = msL.filter(v => !kL.some(w => Math.abs(w - v) <= 1.5)), ama = kL.filter(v => !msL.some(w => Math.abs(w - v) <= 1.5) && !((k.roof.ms || []).some(m => m.top && Math.abs(m.L - v) <= 1.5)));
    if (nai.length || ama.length) add(AMI, "shiraseru", "D22", `母屋の高さの並びが、矩計図・見積の予備（roof）と立体・見積（KOYA985）で違う：roof だけ ${nai.length}通り${nai.length ? "（束 " + f0(nai[0]) + "）" : ""}・KOYA985 だけ ${ama.length}通り${ama.length ? "（束 " + f0(ama[0]) + "）" : ""}`, "D22"); }
}

/* ===== 柱（翔伍 11/28「柱を大引に立てるのは…土台の上でないと」・施行令42条） ===== */
function hashira(k, add) {
  const Q = k.kiso, B = k.build; if (!Q || !Q.ok) return;
  const base = (Q.perim || []).concat(Q.rises || []).map(r => ax2(r.ax, r.c, r.a, r.b)).concat((Q.perimD || []).map(e => [e.A, e.B]));   /* CAD-1211：斜めの辺の立ち上がり */
  const onBase = p => base.some(s => segD(p, s[0], s[1]) <= 40);
  const dodai = (Q.dodai || []).map(r => ax2(r.ax, r.c, r.a, r.b)).concat((Q.dodaiD || []).map(d => [d.A, d.B])), obiki = (Q.obiki || []).map(r => ax2(r.ax, r.c, r.a, r.b));
  const light = new Set((Q.lightCols || []).map(c => r0(c.x) + "," + r0(c.y)));
  (Q.p1 || []).forEach(c => {
    const p = [c.x, c.y], isL = c.bear === false || light.has(r0(c.x) + "," + r0(c.y));
    if (dgpAt(k, 0, p)) return;   /* CAD-1218：斜めの間仕切りの柱は、床の上（土台・大引を求めない） */
    if (!isL) {
      /* D7 重さを受ける柱：基礎の立ち上がりの線の上。人通口の上ではない */
      if (!onBase(p)) add(AMI, "shiraseru", "D7", `重さを受ける1階の柱が、基礎の立ち上がりの上に無い：${where(p)}（柱は土台＋基礎の上。大引の上はだめ）`, "D7");
      (Q.jin || []).forEach(j => { const jp = ptOn(j.ax, j.c, j.t), along = j.ax === "x" ? Math.abs(p[0] - jp[0]) : Math.abs(p[1] - jp[1]), off = j.ax === "x" ? Math.abs(p[1] - jp[1]) : Math.abs(p[0] - jp[0]); if (off <= 40 && along < (j.w || 600) / 2 - 1) add(AMI, "shiraseru", "D7j", `人通口の真上に、重さを受ける柱がある：${where(p)}`, "D7j"); });
    } else if (!dodai.concat(obiki).some(s => segD(p, s[0], s[1]) <= 40)) add(AMI, "shiraseru", "D8", `1階の柱の下に、土台も大引も無い：${where(p)}`, "D8");
  });
  if (!B || !B.ok || !B.two) return;
  /* D9 2階の柱の下：1階の柱か、梁（胴差・床梁・小梁・戸袋の上の梁） */
  const segs = [];
  (B.lines || []).forEach(L => (L.pcs || []).forEach(pc => segs.push(ax2(L.ax, L.c, pc.a, pc.b))));
  (B.joists || []).forEach(j => segs.push(ax2(j.ax, j.c, j.a, j.b)));
  dLines(B).forEach(L => L.pcs.forEach(pc => segs.push([L.at(pc.a), L.at(pc.b)])));   /* CAD-1211：斜めの外壁の上の胴差 */
  (B.obeam || []).forEach(o => { if (o.ax != null && o.bx != null) segs.push([[o.ax, o.ay], [o.bx, o.by]]); });
  const kos = (B.ko || []).map(j => ax2(j.ax, j.c, j.a, j.b));   /* 小つなぎ（剛床の合板の受け 105角）：重さを受けない柱（ふかし壁など）だけ、ここに立ってよい */
  (B.p2 || []).forEach(c => { const p = [c.x, c.y];
    if (c.dgp && dgpAt(k, 1, p)) return;   /* CAD-1218：2階の斜めの間仕切りの柱は、床の上（下に梁を求めない） */
    if ((B.p1 || []).some(q => Math.hypot(q.x - c.x, q.y - c.y) <= 40)) return;
    if (segs.some(s => segD(p, s[0], s[1]) <= TOL)) return;
    if (!(c.N > 0.05) && kos.some(s => segD(p, s[0], s[1]) <= TOL)) return;
    add(AMI, "shiraseru", "D9", `2階の柱の真下に、1階の柱も梁も無い：${where(p)}${c.N > 0.05 ? "（重さ " + c.N + "kN を受ける柱）" : ""}`, "D9"); });
  /* D10 2階の壁の下に、梁か1階の壁があるか（455 ごとに見る） */
  const f2 = k.fl[1]; if (!f2) return;
  const w1 = (k.fl[0].runs || []).filter(r => r.wf !== "open" && !r.op).map(r => [r.a, r.b]);
  (f2.runs || []).forEach(r => { if (r.wf === "open" || r.wf === "fuka" || r.op) return;   /* ふかし壁（下地だけの壁）は、床の上に立てるので見ない */ const L = r.L; let ng = 0, at = null;
    for (let t = 227.5; t < L; t += 455) { const p = [r.a[0] + (r.b[0] - r.a[0]) * t / L, r.a[1] + (r.b[1] - r.a[1]) * t / L]; if (!segs.some(s => segD(p, s[0], s[1]) <= TOL) && !w1.some(s => segD(p, s[0], s[1]) <= TOL)) { ng++; at = at || p; } }
    if (ng) add(AMI, "shiraseru", "D10", `2階の壁の下に梁が無い所がある：${lineNm(r.a, r.b)} のうち ${where(at)} あたり（${ng}か所）`, "D10"); });
}

/* ===== 1階の床組（翔伍：大引@910・束@910・大引は4m以内） ===== */
/* D21 ドアのせいで、間仕切りの柱が 910 の通りから外れていない（CAD-1231。翔伍 12/29「ドアの横は間柱でやるって言ってる」「ドアは別に気にしないよ」）。
   柱は、ドアが無い時と同じに 910 の通りへ立てる（ドアの中に来る通りだけ抜ける）。ドアの脇は間柱（柱が 105 以内にあれば柱が兼ねる）。
   見方：間仕切り（たて・よこの壁。腰壁・垂れ壁・開放は見ない）の途中の柱で、通りから外れている物のうち、
   「すぐ横の通り（455 以内）が空いている」＝そこは開口の中でもなく、ほかの柱から 455 以上離れている、なら おかしい（そこへ立てられたのに、ずらして立てている）。
   壁の端・ほかの壁との取り合い・窓の脇（窓から 455 以内）・上の階の柱の真下（KOZO が足す柱）は見ない。アプリの埋め方（framePos）はなぞらない。
   見るのは、新築・増築（間仕切りの柱を 910 ごとに立てる家＝mode "zo"）の新しい間仕切り（nw）だけ：
   リフォームの新しい間仕切りは柱が 1,820 ごと（空いた 910 の通りが普通にある）、前からある壁はドアの脇が柱（455 の割り付け）＝どちらも決まりが違う */
function doaHashira(k, add) {
  if (k.mode && k.mode !== "zo") return;
  (k.fl || []).forEach((F, fi) => { if (!F || !(F.soto || []).length) return; const P = (k.set && k.set.modul === "1000") ? 1000 : 910, H = P / 2;
    const ox = Math.min(...F.soto.map(p => p[0])), oy = Math.min(...F.soto.map(p => p[1])), up = ((k.fl[fi + 1] || {}).posts || []), kai = (k.fl || []).length > 1 ? (F.f || fi + 1) + "階の" : "";
    (F.runs || []).forEach(r => { if (r.kind !== "p" || r.nw === 0 || r.op || /^(koshi|tare|open)$/.test(r.wf || "")) return;   /* ふかし壁（fuka）は、アプリが 910 ごとに柱を立てるので見る */ const hx = Math.abs(r.a[1] - r.b[1]) < 1, hy = Math.abs(r.a[0] - r.b[0]) < 1; if (!hx && !hy) return;
      const s0 = hx ? r.a[0] : r.a[1], sg = Math.sign(hx ? r.b[0] - r.a[0] : r.b[1] - r.a[1]) || 1, o0 = hx ? ox : oy, abs = t => s0 + sg * t, pt = t => (hx ? [abs(t), r.a[1]] : [r.a[0], abs(t)]);
      const offG = t => { const m = (((abs(t) - o0) % P) + P) % P; return Math.min(m, P - m); };
      const junc = []; (F.runs || []).forEach(q => { if (q === r) return; [q.a, q.b].forEach(e => { if (segD(e, r.a, r.b) <= 2) junc.push(sg * ((hx ? e[0] : e[1]) - s0)); });
        const qv = Math.abs(q.a[0] - q.b[0]) < 1, qh = Math.abs(q.a[1] - q.b[1]) < 1; if (!((hx && qv) || (hy && qh))) return;
        const c = hx ? q.a[0] : q.a[1], lo = Math.min(hx ? q.a[1] : q.a[0], hx ? q.b[1] : q.b[0]), hi = Math.max(hx ? q.a[1] : q.a[0], hx ? q.b[1] : q.b[0]), rc = hx ? r.a[1] : r.a[0]; if (rc >= lo - 2 && rc <= hi + 2) junc.push(sg * (c - s0)); });
      const win = (r.ops || []).filter((o, i) => /窓|掃|FIX/.test((r.cats || [])[i] || "")), inOp = t => (r.ops || []).some(o => t > o[0] + 1 && t < o[1] - 1), T = r.postT || [];
      T.forEach(t => { if (t < 2 || t > r.L - 2 || offG(t) <= 2) return; if (junc.some(j => Math.abs(j - t) <= 2)) return; if (win.some(o => t > o[0] - H - 5 && t < o[1] + H + 5)) return;
        const p = pt(t); if (up.some(u => Math.hypot(u.x - p[0], u.y - p[1]) <= 3)) return;
        const base = abs(t) - o0, gs = [Math.floor(base / P) * P, Math.ceil(base / P) * P].map(g => sg * (g + o0 - s0)).filter(g => g > 2 && g < r.L - 2 && Math.abs(g - t) <= H + 1);
        const aki = gs.find(g => !inOp(g) && !T.some(u => u !== t && Math.abs(u - g) < H - 1));
        if (aki !== undefined) add(AMI, "shiraseru", "D21", `${kai}間仕切りの柱が 910 の通りから外れている（すぐ横の通りが空いているのに、ずらして立てている）：${where(p)}`, "D21"); }); }); });
}

function yuka(k, add) {
  const Q = k.kiso; if (!Q || !Q.ok) return;
  const tsuka = (Q.tsuka || []).map(t => [t.x, t.y]);
  (Q.obiki || []).forEach(o => {
    const s = ax2(o.ax, o.c, o.a, o.b), L = o.b - o.a;
    if (L > 4000 + 1) add(AMI, "shiraseru", "D11L", `大引が 4m を超える：${lineNm(s[0], s[1])}＝${f0(L)}`, "D11L");
    /* 束：両端（土台・基礎の上）と束の間が 910 以内 */
    const ts = tsuka.filter(p => segD(p, s[0], s[1]) <= 40).map(p => o.ax === "x" ? p[0] : p[1]).concat([o.a, o.b]).sort((x, y) => x - y);
    for (let i = 0; i + 1 < ts.length; i++) if (ts[i + 1] - ts[i] > 910 + 5) add(AMI, "shiraseru", "D11t", `大引の束の間が 910 を超える：${lineNm(ptOn(o.ax, o.c, ts[i]), ptOn(o.ax, o.c, ts[i + 1]))}＝${f0(ts[i + 1] - ts[i])}`, "D11t");
  });
  /* D8u・D8v・D8w 柱の下の受け（CAD-1225。大引と大引の間に立つ間仕切りの柱の下に入れる、大引と同じ材）：
     両端が大引か土台に乗っている・上に柱が立っている・同じ所に小つなぎを重ねていない */
  { const noru = (Q.obiki || []).filter(o => !o.uke).map(o => ax2(o.ax, o.c, o.a, o.b)).concat((Q.dodai || []).map(r => ax2(r.ax, r.c, r.a, r.b)), (Q.dodaiD || []).map(d => [d.A, d.B]));
    (Q.obiki || []).filter(o => o.uke).forEach(o => { const s = ax2(o.ax, o.c, o.a, o.b);
      s.forEach(e => { if (!noru.some(m => segD(e, m[0], m[1]) <= 40)) add(AMI, "shiraseru", "D8u", `柱の下の受け（大引）の端が、大引にも土台にも乗っていない：${where(e)}`, "D8u"); });
      if (!(Q.p1 || []).some(c => segD([c.x, c.y], s[0], s[1]) <= 40 && Math.hypot(c.x - s[0][0], c.y - s[0][1]) > 60 && Math.hypot(c.x - s[1][0], c.y - s[1][1]) > 60)) add(AMI, "shiraseru", "D8v",   /* 端（大引と交わる所）の柱は、大引の上＝この受けの柱ではない */ `柱の下の受け（大引）の上に、柱が無い：${lineNm(s[0], s[1])}`, "D8v");
      if ((Q.ko || []).some(q => q.ax === o.ax && Math.abs(q.c - o.c) < 60 && q.a < o.b - 1 && q.b > o.a + 1)) add(AMI, "shiraseru", "D8w", `柱の下の受け（大引）と小つなぎが、同じ所に重なっている：${lineNm(s[0], s[1])}`, "D8w"); }); }
  /* 大引の間隔：床のますごと（大引と直交の向きに、ますの縁と大引を並べて 910 以内） */
  (Q.cells || []).forEach(c => {
    if (c.kind !== "floor" || !c.rect || c.cut) return;   /* 斜めの辺で切れたます（cut）は下の D11q で見る */
    const ins = (Q.obiki || []).filter(o => { if (o.uke) return false;   /* CAD-1225：柱の下の受け（大引と直角の短い材）は、大引の間隔に数えない */ const m = ptOn(o.ax, o.c, (o.a + o.b) / 2); return m[0] > c.x0 - 2 && m[0] < c.x1 + 2 && m[1] > c.y0 - 2 && m[1] < c.y1 + 2; });
    if (!ins.length) { if (Math.min(c.w, c.h) > 910 + 5) add(AMI, "shiraseru", "D11n", `床のますに大引が無い：${f0(c.w)}×${f0(c.h)}（x${f0(c.x0)}・y${f0(c.y0)} から）`, "D11n"); return; }
    const ax = ins[0].ax, lo = ax === "x" ? c.y0 : c.x0, hi = ax === "x" ? c.y1 : c.x1, cs = ins.filter(o => o.ax === ax).map(o => o.c).concat([lo, hi]).sort((x, y) => x - y);
    for (let i = 0; i + 1 < cs.length; i++) if (cs[i + 1] - cs[i] > 910 + 5) add(AMI, "shiraseru", "D11p", `大引の間隔が 910 を超える：${f0(cs[i + 1] - cs[i])}（ます x${f0(c.x0)}・y${f0(c.y0)}）`, "D11p");
  });
}

/* D11q 斜めの辺で切れた床のます（CAD-1211）：床のどこも、大引か土台（基礎の上）から 455 以内か。
   大引 910 間隔と同じ事を、ますの形に関係なく確かめる（227.5 ごとの点で見る） */
function yukaNaname(k, add) {
  const Q = k.kiso; if (!Q || !Q.ok || !Q.poly) return;
  const cutC = (Q.cells || []).filter(c => c.kind === "floor" && c.cut); if (!cutC.length) return;
  const sup = (Q.obiki || []).map(o => ax2(o.ax, o.c, o.a, o.b)).concat((Q.dodai || []).map(r => ax2(r.ax, r.c, r.a, r.b)), (Q.dodaiD || []).map(d => [d.A, d.B]));
  cutC.forEach(c => { let worst = null;
    for (let x = c.x0 + 113.75; x < c.x1; x += 227.5) for (let y = c.y0 + 113.75; y < c.y1; y += 227.5) { if (!inPoly(Q.poly, x, y)) continue; let dmin = Infinity; sup.forEach(s => { dmin = Math.min(dmin, segD([x, y], s[0], s[1])); }); if (dmin > 455 + TOL && (!worst || dmin > worst.d)) worst = { d: dmin, p: [x, y] }; }
    if (worst) add(AMI, "shiraseru", "D11q", `斜めの辺で切れた床のますに、大引・土台から 455 より遠い所がある：${where(worst.p)}（いちばん近い材から ${f0(worst.d)}）`, "D11q"); });
}

/* ===== 基礎・土台・アンカー・人通口・点検口 ===== */
function kiso(k, add, a) {
  const Q = k.kiso; if (!Q || !Q.ok) return;
  const cols = (Q.p1 || []).map(c => [c.x, c.y]), anc = (Q.anchors || []).concat(Q.anchorsD || []).map(c => [c.x, c.y]);
  /* CAD-1211：斜めの辺の土台（dodaiD）も同じ決まりで見る。位置は、辺の始まりの角からの長さ（縦横の土台と同じ形の記録に直す） */
  const DD = (Q.dodai || []).concat((Q.dodaiD || []).map(d => { const L = Math.hypot(d.B[0] - d.A[0], d.B[1] - d.A[1]); return { ax: "d", A: d.A, B: d.B, a: 0, b: L, js: d.js, ux: (d.B[0] - d.A[0]) / L, uy: (d.B[1] - d.A[1]) / L }; }));   /* 向きは A・B から（口の数字は 0.1 で丸めてある） */
  const ax2 = (ax, c, a2, b2, d) => ax === "d" ? [[d.A[0] + d.ux * a2, d.A[1] + d.uy * a2], [d.A[0] + d.ux * b2, d.A[1] + d.uy * b2]] : (ax === "x" ? [[a2, c], [b2, c]] : [[c, a2], [c, b2]]);
  const ptOn = (ax, c, t, d) => ax === "d" ? [d.A[0] + d.ux * t, d.A[1] + d.uy * t] : (ax === "x" ? [t, c] : [c, t]);
  DD.forEach(d => {
    const on = p => { const s = ax2(d.ax, d.c, d.a, d.b, d); return segD(p, s[0], s[1]) <= 3; }, tOf = p => d.ax === "d" ? (p[0] - d.A[0]) * d.ux + (p[1] - d.A[1]) * d.uy : d.ax === "x" ? p[0] : p[1];
    const ct = cols.filter(on).map(tOf), at = anc.filter(on).map(tOf).sort((x, y) => x - y);
    /* D12 継ぎ目は柱の真下を避ける（翔伍 12/08）。継ぎ目の近く（上木の端）にアンカー */
    (d.js || []).forEach(t => {
      const near = ct.filter(c => Math.abs(c - t) < 150);
      if (near.length) add(AMI, "shiraseru", "D12", `土台の継ぎ目が柱の真下に近い：${where(ptOn(d.ax, d.c, t, d))}（柱から ${f0(Math.abs(near[0] - t))}）`, "D12");
      if (!at.some(x => Math.abs(x - t) <= 400)) add(AMI, "shiraseru", "D12a", `土台の継ぎ目の近く（上木の端）にアンカーが無い：${where(ptOn(d.ax, d.c, t, d))}`, "D12a");
    });
    /* D13 アンカー：土台の端から 300 以内に1本、間は 2,700 以内 */
    const L = d.b - d.a; if (L < 600) return;
    if (!at.length) { add(AMI, "shiraseru", "D13n", `土台にアンカーが1本も無い：${lineNm(...ax2(d.ax, d.c, d.a, d.b, d))}`, "D13n"); return; }
    /* D13e（CAD-1226 で作り直し）：端から 300 以内に無い時は、「端と、いちばん端のアンカーの間に、置ける所が残っていないか」を見る。
       前は 300 を超えたら全部 記録していて、置けない所（角の柱のすぐ横・人通口が端のますにある）まで毎回出ていた（確認の家の3か所）。
       置けない所＝柱・直交の土台の芯から 150 未満／人通口の端から 100 未満／土台の端から 100 未満（アプリの決まりの数字。間柱は見ない）。
       置ける所が 150 以上続いていて、今のアンカーより 100 以上 端に近い（端から 1,500 まで）なら「もっと端に置けた」＝知らせる */
    { const cr = d.ax === "d" ? [] : DD.filter(q => q !== d && q.ax !== "d" && q.ax !== d.ax && q.c >= d.a - 2 && q.c <= d.b + 2 && d.c >= q.a - 2 && d.c <= q.b + 2).map(q => q.c);
      const jn = d.ax === "d" ? [] : (Q.jin || []).filter(j => j.ax === d.ax && Math.abs(j.c - d.c) <= 2).map(j => [j.t - (j.w || 600) / 2 - 100, j.t + (j.w || 600) / 2 + 100]);
      const ban = x => x < d.a + 100 || x > d.b - 100 || ct.some(c => Math.abs(c - x) < 150) || cr.some(c => Math.abs(c - x) < 150) || jn.some(v => x > v[0] && x < v[1]);
      [[d.a, 1, at[0]], [d.b, -1, at[at.length - 1]]].forEach(([e, sg, a1]) => { const gap = sg * (a1 - e); if (gap <= 300 + 5) return;
        const far = Math.min(gap - 100, 1500); let run = 0, hit = null;
        for (let u = 0; u <= far && hit === null; u += 5) { if (!ban(e + sg * u)) { run += 5; if (run >= 150) hit = u - run + 5; } else run = 0; }
        if (hit !== null) add(AMI, "shiraseru", "D13e", `土台の端のアンカーを、もっと端に置ける：${lineNm(...ax2(d.ax, d.c, d.a, d.b, d))}（今は端から ${f0(gap)}。端から ${f0(hit)} の所から置ける）`, "D13e"); }); }
    for (let i = 0; i + 1 < at.length; i++) if (at[i + 1] - at[i] > 2700 + 5) add(AMI, "shiraseru", "D13", `アンカーの間が 2.7m を超える：${lineNm(ptOn(d.ax, d.c, at[i], d), ptOn(d.ax, d.c, at[i + 1], d))}＝${f0(at[i + 1] - at[i])}`, "D13");
  });
  /* D14 人通口：耐力壁の下に開けない */
  (Q.jin || []).forEach(j => { const w = (j.w || 600) / 2;
    (Q.tw || []).forEach(t => { if (t.ax !== j.ax || Math.abs(t.c - j.c) > 3 || !t.kind || t.kind === "none") return; if (Math.min(t.b, j.t + w) - Math.max(t.a, j.t - w) > 5) add(AMI, "shiraseru", "D14", `耐力壁の下に人通口がある：${where(ptOn(j.ax, j.c, j.t))}`, "D14"); }); });
  /* D14e 人通口は、土台の端（立ち上がりの線の端＝T字・角の仕口）のアンカーを塞がない（CAD-1226）：
     端から 600 より近い人通口（＝端から200のアンカーの所まで塞ぐ）は、ほかに開けられる所が無い時だけ。
     「ほかに開けられる所」＝同じ区間（直交の土台と土台の間）の中で、両端から 600 以上・区間の端から 450 以上・どの柱からも 600 以上・耐力壁に掛からない所（アプリの決まりより きびしめに見る＝空振りしない） */
  (Q.jin || []).forEach(j => { const r = (Q.rises || []).find(q => q.ax === j.ax && Math.abs(q.c - j.c) <= 2 && j.t > q.a && j.t < q.b); if (!r) return;
    if (!(j.t < r.a + 600 - 1 || j.t > r.b - 600 + 1)) return;
    const cuts = [r.a, r.b].concat((Q.dodai || []).filter(q => q.ax !== r.ax && q.c > r.a + 1 && q.c < r.b - 1 && r.c >= q.a - 2 && r.c <= q.b + 2).map(q => q.c)).sort((x, y) => x - y);
    let sa = r.a, sb = r.b; cuts.forEach(c => { if (c <= j.t && c > sa) sa = c; if (c >= j.t && c < sb) sb = c; });
    const ps = (Q.p1 || []).filter(c => j.ax === "x" ? Math.abs(c.y - j.c) <= 2 : Math.abs(c.x - j.c) <= 2).map(c => j.ax === "x" ? c.x : c.y);
    const tw = (Q.tw || []).filter(t => t.ax === j.ax && Math.abs(t.c - j.c) <= 3 && t.kind && t.kind !== "none");
    let alt = null; for (let t = Math.max(sa + 450, r.a + 600); t <= Math.min(sb - 450, r.b - 600) && alt === null; t += 25) if (!ps.some(c => Math.abs(c - t) < 600) && !tw.some(w => w.b > t - 301 && w.a < t + 301)) alt = t;
    if (alt !== null) add(AMI, "shiraseru", "D14e", `人通口が土台の端のすぐ横にあって、端のアンカーを塞いでいる（ほかに開けられる所がある）：${where(ptOn(j.ax, j.c, j.t))}（例：${where(ptOn(j.ax, j.c, alt))}）`, "D14e"); });
  /* D14g 床下：点検口のあるますから、人通口で全部のますへ行けるか（行けないますは、アプリが注意を出しているか） */
  const cells = (Q.cells || []).filter(c => c.kind === "floor"), id = c => c.id;
  if (cells.length && Q.hatch && Q.hatch.cell != null) {
    const adj = new Map(); cells.forEach(c => adj.set(id(c), new Set()));
    (Q.jin || []).forEach(j => { if (adj.has(j.A) && adj.has(j.B)) { adj.get(j.A).add(j.B); adj.get(j.B).add(j.A); } });
    const seen = new Set([Q.hatch.cell]), st = [Q.hatch.cell]; while (st.length) { const c = st.pop(); (adj.get(c) || []).forEach(n => { if (!seen.has(n)) { seen.add(n); st.push(n); } }); }
    const ng = cells.filter(c => !seen.has(id(c)));
    const chui = ((a && a.C) || []).map(x => x.t).join("\n") + "\n" + (k.checks || []).map(x => x.t).join("\n");
    if (ng.length && !/人通口でつながらない/.test(chui)) add(AMI, "shiraseru", "D14g", `床下で、点検口から行けないますが ${ng.length} つあるのに、注意が出ていない`, "D14g");
  }
  /* D15r 床下点検口・床下収納庫が、基礎の立ち上がり（幅150・上に土台）の上に掛かっている時は、アプリが注意を出している（CAD-1227）。
     立ち上がりは壁の下だけでなく、アプリが足した線（ますを割る・柱の下・つなぎ）にもある＝平面図では見えないので、置けてしまう。
     掛かっているかは、口の四角（hatchTk）と立ち上がり・外まわりの線から、こちらで数える。逆（掛かっていないのに注意）も見る */
  { const chuiR = ((a && a.C) || []).map(x => x.t).join("\n") + "\n" + (k.checks || []).map(x => x.t).join("\n"), deta = /立ち上がり（土台）の上に掛かっています/.test(chuiR); let kakaru = null;
    (Q.hatchTk || []).forEach(o => { (Q.rises || []).concat(Q.perim || []).forEach(r => { const cc = r.ax === "x" ? o.y : o.x, tt = r.ax === "x" ? o.x : o.y, hc = r.ax === "x" ? o.hy : o.hx, ht = r.ax === "x" ? o.hx : o.hy; if (Math.abs(cc - r.c) < hc + 75 - 0.5 && tt + ht > r.a - 75 + 0.5 && tt - ht < r.b + 75 - 0.5) kakaru = kakaru || o; }); });
    if (kakaru && !deta) add(AMI, "shiraseru", "D15r", `床下点検口が基礎の立ち上がりの上に掛かっているのに、注意が出ていない：${where([kakaru.x, kakaru.y])}`, "D15r");
    if (!kakaru && deta && !(Q.perimD || []).length) add(AMI, "shiraseru", "D15r", "床下点検口が立ち上がりに掛かっていないのに、「掛かっています」の注意が出ている", "D15r"); }
  /* D15h 床下点検口は洗面所（あれば）。翔伍 11/28「大体洗面所」＝記録だけ */
  const senmen = (k.fl[0].heya || []).filter(r => /洗面|脱衣/.test(r.name) && r.poly);
  if (senmen.length && Q.hatch && Q.hatch.x != null && !senmen.some(r => inPoly(r.poly, Q.hatch.x, Q.hatch.y))) {
    const inn = (k.fl[0].heya || []).find(r => r.poly && inPoly(r.poly, Q.hatch.x, Q.hatch.y));
    add(AMI, "kiroku", "D15h", `床下点検口が洗面所でなく「${inn ? inn.name : "?"}」にある（翔伍：大体洗面所）`, "D15h");
  }
}

/* ===== D25・D16m　刻みの一覧・見積の2階の梁は、2階床伏図の材（KOZO.build の pcs）と同じ（CAD-1220） =====
   前は、刻みの一覧だけ 別に「通りを4mごと」に切っていて、下に柱も受けも無い所で継ぐ行（赤字）や、床伏図と違う長さ・せいの行が出ていた。
   見積は、4m材に入らない1スパンを「4m以下の材を継ぐ」にしていた（支えの無い所で継ぐ事になる）。
   D25：本数と長さ　D25s：せい（縦横の材）　D25r：赤字（継ぎ目の下に支えが無い）の行が無い　D25z：4m材に入らない1スパンは「6m」、6m も超えたら「6m超」
   D16m：4m材に入らない1スパンがある時だけ、見積に「1本物」の行がある。ほかの行に「4m以下の材を継ぐ」が出ない */
function kizami(k, add, a) {
  const B = k.build; if (!B || !B.ok || !B.two) return;
  const nmOf = p => p.role === "dosa" ? "胴差" : "2階床梁", lenOf = p => Math.round(p.len != null ? p.len : p.b - p.a), needOf = p => Math.round((p.len != null ? p.len : p.b - p.a) + (p.j ? 150 : 0) + (p.sk || 0));
  const oneOf = (L, p) => (L.spans || []).filter(g => g.a >= p.a - 1 && g.b <= p.b + 1).length <= 1;
  const P = [], PD = [];
  (B.lines || []).forEach(L => (L.pcs || []).forEach(p => P.push({ nm: nmOf(p), sec: "105×" + p.h, L: lenOf(p), need: needOf(p), one: oneOf(L, p), s: lineNm(...ax2(L.ax, L.c, p.a, p.b)) })));
  dLines(B).forEach(L => L.pcs.forEach(p => PD.push({ nm: "胴差", sec: "", L: lenOf(p), need: needOf(p), one: oneOf(L, p), s: lineNm(L.at(p.a), L.at(p.b)) })));
  const anyLong = P.concat(PD).some(p => p.one && p.need > 4000) || (B.joists || []).some(j => Math.round(j.len + (j.sk || 0)) > 4000);
  const Z = k.kizami;
  if (Z && Z.rows) {
    const rows = Z.rows.filter(r => /^(胴差|2階床梁)$/.test(r.nm)), used = new Set(), lone = [], sec = [], zai = [];
    P.concat(PD).forEach(p => { const i = rows.findIndex((r, j) => !used.has(j) && r.nm === p.nm && Math.abs(r.L - p.L) <= 1.5 && (!p.sec || r.sec === p.sec)), i2 = i >= 0 ? i : rows.findIndex((r, j) => !used.has(j) && r.nm === p.nm && Math.abs(r.L - p.L) <= 1.5);
      if (i2 < 0) { lone.push(`${p.nm} ${f0(p.L)}（${p.s}）`); return; } used.add(i2); const r = rows[i2];
      if (p.sec && r.sec !== p.sec) sec.push(`${p.nm} ${f0(p.L)}（${p.s}）：床伏図 ${p.sec}・一覧 ${r.sec}`);
      if (p.one && p.need > 4000) { const want = p.need > 6000 ? "6m超" : "6m"; if (r.stT !== want) zai.push(`${p.nm} ${f0(p.L)}（${p.s}）：材の欄が「${r.stT}」（「${want}」のはず）`); } });
    const amari = rows.filter((r, j) => !used.has(j)).map(r => `${r.ban} ${r.nm} ${f0(r.L)}`);
    if (lone.length || amari.length) add(AMI, "shiraseru", "D25", `刻みの一覧の2階の梁が、2階床伏図の材と合わない：床伏図だけ ${lone.length}本（${lone.slice(0, 2).join("・") || "なし"}）／一覧だけ ${amari.length}本（${amari.slice(0, 2).join("・") || "なし"}）`, "D25");
    if (sec.length) add(AMI, "shiraseru", "D25s", `刻みの一覧の2階の梁のせいが、2階床伏図の材と合わない：${sec[0]}（${sec.length}本）`, "D25s");
    if (zai.length) add(AMI, "shiraseru", "D25z", `刻みの一覧：4m材に入らない1スパンの${zai[0]}（${zai.length}本）`, "D25z");
    const red = rows.filter(r => r.warn); if (red.length) add(AMI, "shiraseru", "D25r", `刻みの一覧に、下に柱も受けも無い所で継ぐ2階の梁がある：${red[0].ban} ${red[0].nm} ${f0(red[0].L)}（${red.length}行）`, "D25r");
  }
  const M = a && a.M1;
  if (M && !M.err) { const R = M.rows.filter(r => !r.chui && /^(胴差|2階床梁)/.test(r.name)), has1 = R.some(r => /途中で継げないので1本物|6mを超えるので1本では掛けられません/.test(r.spec)), tsugu = R.find(r => /4m以下の材を継ぐ/.test(r.spec));
    if (R.length) {
      if (anyLong && !has1) add(AMI, "shiraseru", "D16m", "4m材に入らない2階の床梁（下に柱も壁も無い1スパン）があるのに、見積に「1本物」の行が無い（支えの無い所で継ぐ見積になっている）", "D16m");
      if (!anyLong && has1) add(AMI, "shiraseru", "D16m", "見積に2階の床梁の「1本物」の行があるのに、4m材に入らない材が無い", "D16m");
      if (tsugu) add(AMI, "shiraseru", "D16m", `見積の「${tsugu.name}」に「4m以下の材を継ぐ」が出ている（2階の梁は、支えの上で切った材を1本ずつ数えるはず）`, "D16m"); } }
}

/* ===== D16　4mを超える材（運べるのは4mまで。例外：途中で継げない小屋梁・2階の床梁の1本物・通し柱） ===== */
function nagasa(k, add) {
  const B = k.build, Q = k.kiso, Y = k.koya, over = (nm, L, s) => add(AMI, "shiraseru", "D16|" + nm, `4m を超える材：${nm} ${f0(L)}（${s}）`, "D16|" + nm);
  if (B && B.ok) {
    /* CAD-1220（翔伍 12/04・12/26）：2階の床梁・小梁も、小屋梁と同じ例外＝下に柱も壁も無い1スパン（途中で継げない）は、「1本物（6m材）」の注意が出ていれば 4m を超えてよい。
       6m も超える時は「6m材でも届きません」の注意（柱か壁を足す）が要る。途中に支えがある材（切れる材）が 4m を超えるのは、今まで通りだめ */
    const wB = (B.warn || []).map(w => w.t), has6 = wB.some(t => /2階の床の梁/.test(t) && /1本物（6m材）/.test(t)), hasOv = wB.some(t => /2階の床の梁/.test(t) && /6m材でも届きません/.test(t));
    /* 材の長さ＝芯々の長さ＋継ぐ側の継ぎしろ 150＋端を斜めに切る分（sk）。mm に丸めて、4000 まで＝4m材・6000 まで＝6m材（見積と同じ境目）。網は、アプリの印（long）を使わずに自分で数える */
    const long = (nm, len0, one, s) => { const len = Math.round(len0); if (len <= 4000) return; if (!one) { over(nm, len, s); return; }
      if (len > 6000) { if (!hasOv) add(AMI, "shiraseru", "D16|" + nm, `6m を超える${nm} ${f0(len)}（${s}）なのに、「6m材でも届きません」の注意が出ていない`, "D16|" + nm); }
      else if (!has6) add(AMI, "shiraseru", "D16|" + nm, `4m材に入らない${nm} ${f0(len)}（${s}）なのに、「1本物（6m材）で見ています」の注意が出ていない`, "D16|" + nm); };
    const needOf = p => (p.len != null ? p.len : p.b - p.a) + (p.j ? 150 : 0) + (p.sk || 0), oneOf = (L, p) => (L.spans || []).filter(g => g.a >= p.a - 1 && g.b <= p.b + 1).length <= 1;
    (B.lines || []).forEach(L => (L.pcs || []).forEach(p => long(p.role === "dosa" ? "胴差" : "2階床梁", needOf(p), oneOf(L, p), lineNm(...ax2(L.ax, L.c, p.a, p.b)))));
    dLines(B).forEach(L => L.pcs.forEach(p => long("胴差", needOf(p), oneOf(L, p), lineNm(L.at(p.a), L.at(p.b)))));   /* CAD-1211：斜めの胴差 */
    (B.joists || []).forEach(j => long("2階の小梁", j.len + (j.sk || 0), true, lineNm(...ax2(j.ax, j.c, j.a, j.b))));
  }
  if (Q && Q.ok) (Q.dodai || []).forEach(d => { const ts = [d.a].concat((d.js || []).slice().sort((x, y) => x - y), [d.b]); for (let i = 0; i + 1 < ts.length; i++) { const len = ts[i + 1] - ts[i] + (i > 0 ? 150 : 0); if (len > 4000 + 1) over("土台", len, lineNm(ptOn(d.ax, d.c, ts[i]), ptOn(d.ax, d.c, ts[i + 1]))); } });
  /* 桁・母屋：継ぎ目で分けた長さ */
  const top = k.fl[k.fl.length - 1];
  if (top && top.ketaJ) (top.runs || []).forEach((r, i) => { if (r.kind !== "e") return; const js = (top.ketaJ[i] || top.ketaJ[String(i)] || []).slice().sort((x, y) => x - y), ts = [-52.5].concat(js, [r.L + 52.5]); for (let j = 0; j + 1 < ts.length; j++) { const len = ts[j + 1] - ts[j] + (j > 0 ? 150 : 0); if (len > 4000 + 1) over("桁", len, lineNm(r.a, r.b)); } });
  const C = k.koya985; if (C && C.ok && C.mj) (C.mem || []).forEach((m, i) => { const L = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]), ts = [0].concat((C.mj[i] || []).slice().sort((x, y) => x - y), [L]); for (let j = 0; j + 1 < ts.length; j++) { const len = ts[j + 1] - ts[j] + (j > 0 ? 150 : 0); if (len > 4000 + 1) over(m.top ? "棟木" : "母屋", len, lineNm(m.a, m.b)); } });
  /* 小屋梁：1スパンが 3,700 を超えたら「1本物（6m材）」の注意が出ているか */
  if (Y && Y.ok) { const long = []; (Y.beams || []).forEach(b => (b.spans || []).forEach(s => { if (s.L > 3700 + 1) long.push(s.L); })); if (long.length && !(Y.warn || []).some(w => /1本物|6m|足りません/.test(w.t))) add(AMI, "shiraseru", "D16|小屋梁",   /* CAD-1220：「105×450でも足りません（壁か柱を足す）」が出ている時は、1本物の注意は出ない（空振りだった） */ `小屋梁の1スパンが ${f0(Math.max(...long))}（4m材に入らない）のに、1本物（6m材）の注意が出ていない`, "D16|小屋梁");
    /* CAD-1220：6m材にも入らない（5,700 を超える）のに「6m材で見ています」と出していないか */
    const mx = long.length ? Math.max(...long) : 0; if (mx > 5700 + 1 && !(Y.warn || []).some(w => w.lv >= 2 && /足りません|届きません/.test(w.t))) add(AMI, "shiraseru", "D16|小屋梁6", `小屋梁の1スパンが ${f0(mx)}（6m材にも入らない）のに、「届きません／足りません」の注意（柱か壁を足す）が出ていない`, "D16|小屋梁6"); }
}

/* ===== D19　見積の字の決まり（翔伍の標準） ===== */
function mitsu(k, add, a) {
  const M = a && a.M1; if (!M || M.err) return;
  const R = M.rows.filter(r => !r.chui), has = re => R.some(r => re.test(r.name)), rows = re => R.filter(r => re.test(r.name));
  /* 垂木の留めはタルキック。ひねり金物は使わない（翔伍 12/08） */
  if (has(/ひねり金物/)) add(AMI, "shiraseru", "D19h", "見積に「ひねり金物」がある（翔伍の決まり：垂木の留めはタルキック）", "D19h");
  if (has(/^垂木/) && !has(/タルキック/)) add(AMI, "shiraseru", "D19t", "垂木があるのに「タルキック」の行が無い", "D19t");
  /* 振れ止め・桁行筋交いは 15×90 の貫（翔伍 12/08） */
  rows(/振れ止め|桁行筋交い/).forEach(r => { if (!/15×90/.test(r.spec)) add(AMI, "shiraseru", "D19n", `${r.name}：15×90 の貫になっていない（${r.spec.slice(0, 30)}）`, "D19n"); });
  /* 土台・大引は 105角が基本（翔伍 12/16） */
  rows(/^(土台|大引)[ 　]/).forEach(r => { if (!/105角|105×105/.test(r.spec)) add(AMI, "kiroku", "D19d", `${r.name}：105角でない（${r.spec.slice(0, 30)}）`, "D19d"); });
  /* D22・D22s 新築・増築の見積の「新設間仕切り 柱・間柱」の本数＝図面の間仕切りの柱・間柱（階ごと）の合計（CAD-1231）。
     2階建ては、2階を1階にまとめた図（2階の間仕切りをドアなしで重ねた図）で数えていて、少なく出ていた（確認の家：柱 33本・本当は 39本／間柱 42本・本当は 48本）。
     腰壁・垂れ壁のある家は見ない（短い材は1本の定尺から2つ取るので、買う本数が立てる本数より少ない）。リフォームは、前からある壁の柱が混ざるので見ない */
  if (k.mode === "zo" && !(k.fl || []).some(F => ((F && F.runs) || []).some(r => r.kind === "p" && /^(koshi|tare)$/.test(r.wf || "")))) {
    /* 見積の本数＝買う本数（qty）＋ほかの材の余りでまかなう分（仕様の字の「余り材を◯か所に使用」）。壁の高さいっぱいの柱・間柱（2,500）は、定尺1本から1つ */
    const num = re => rows(re).reduce((n, r) => n + (parseInt(String(r.qty).replace(/,/g, ""), 10) || 0) + (+((String(r.spec || "").match(/余り材を(\d+)か所に使用/) || [])[1] || 0)), 0), cnt = key => (k.fl || []).reduce((n, F) => n + ((F && F[key]) || []).filter(p => p.k === "p").length, 0);
    const nP = cnt("posts"), nS = cnt("studs"), mP = num(/^新設間仕切り 柱/), mS = num(/^新設間仕切り 間柱/);
    if ((nP || mP) && nP !== mP) add(AMI, "shiraseru", "D22", `見積の「新設間仕切り 柱」${mP}本が、図面の間仕切りの柱（階ごとの合計）${nP}本と合わない`, "D22");
    if ((nS || mS) && nS !== mS) add(AMI, "shiraseru", "D22s", `見積の「新設間仕切り 間柱」${mS}本が、図面の間仕切りの間柱（階ごとの合計）${nS}本と合わない`, "D22s"); }
  /* 通し柱の長さ＝1階の柱＋胴差＋2階の柱 */
  if (k.takasa && k.takasa.toshi) rows(/^通し柱/).forEach(r => { const m = r.spec.match(/長さ([\d,]+)/); if (m && Math.abs(+m[1].replace(/,/g, "") - k.takasa.toshi) > 1.5) add(AMI, "shiraseru", "D19c", `通し柱の長さが高さの決まりと合わない：見積 ${m[1]}・決まり ${f0(k.takasa.toshi)}`, "D19c"); });
  /* 小屋束の本数：立体・小屋伏図（KOYA985）の束のうち、長さのある物と同じか（片流れ・切妻は見積が別の数え方なので見張る） */
  const C = k.koya985;
  if (C && C.ok) rows(/^小屋束/).forEach(r => { const m = r.spec.match(/・(\d+)本を/); if (!m) return; const n = +m[1], n985 = (C.tsuka || []).filter(t => t.L > 0).length; if (n985 && n !== n985) add(AMI, "kiroku", "D19k", `小屋束の本数が、見積 ${n}本・小屋伏図と立体 ${n985}本（長さのある束）でちがう`, "D19k"); });
  /* 内部の桁・小屋梁の受け：屋根を受ける通り（KOZO.koya）の大きさと同じ字か */
}

/* ===== D17　ドアの向き（翔伍：開き戸は部屋の中へ。廊下側は危ない。トイレ・狭い部屋は外開き。吊元は壁のある方） ===== */
const PASS = /廊下|ホール|階段|玄関|ポーチ|吹抜|吹き抜け|通路/, TOI = /トイレ|便所|WC|ＷＣ/;
function doors(k, add) {
  (k.fl || []).forEach(F => {
    if (!F) return;
    const rooms = (F.heya || []).filter(r => r.poly && r.poly.length >= 3), walls = (F.runs || []).filter(r => r.wf !== "open").map(r => [r.a, r.b]);
    const roomAt = p => { let best = null; rooms.forEach(r => { if (inPoly(r.poly, p[0], p[1]) && (!best || r.area < best.area)) best = r; }); return best; };
    (F.tobira || []).forEach(d => {
      if (d.cat !== "室内ドア" || /引|折れ|折戸|開口|ふすま|襖/.test(d.name) || /^(keep|remove)$/.test(d.st)) return;
      const L = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]); if (!(L > 0)) return;
      const ux = (d.b[0] - d.a[0]) / L, uy = (d.b[1] - d.a[1]) / L, nv = [-uy, ux], u0 = d.pos, u1 = d.pos + d.w, um = (u0 + u1) / 2, mid = [d.a[0] + ux * um, d.a[1] + uy * um];
      const rA = roomAt([mid[0] + nv[0] * 300, mid[1] + nv[1] * 300]), rB = roomAt([mid[0] - nv[0] * 300, mid[1] - nv[1] * 300]);
      if (!rA || !rB) return;   /* 外壁のドア・部屋の分からない所は見ない */
      const depth = (r, dir) => { let m = 0; r.poly.forEach(p => { const v = (p[0] - mid[0]) * dir[0] + (p[1] - mid[1]) * dir[1]; if (v > m) m = v; }); return m; };
      const cls = (r, dir) => TOI.test(r.name) ? "toi" : depth(r, dir) < d.w + 100 ? "semai" : PASS.test(r.name) ? "pass" : "heya";
      const cA = cls(rA, nv), cB = cls(rB, [-nv[0], -nv[1]]);
      /* 開く側の決まり：トイレ・狭い部屋へは開かない。部屋と廊下なら部屋へ。どちらも部屋・どちらも廊下は、決まり無し */
      const rank = { toi: -2, semai: -1, pass: 0, heya: 1 }, want = rank[cA] > rank[cB] ? 1 : rank[cB] > rank[cA] ? -1 : 0;
      const nIn = 1;   /* 間仕切り（室内ドア）だけ見るので、外形の中外は要らない */
      const sideOf = flip => nIn * ((flip & 1) ? -1 : 1);   /* ＋1＝nv の側（rA）へ開く */
      const nmSide = s => s > 0 ? rA.name : rB.name;
      const why = want ? ((want > 0 ? cB : cA) === "toi" ? "トイレは外開き" : (want > 0 ? cB : cA) === "semai" ? "狭い部屋は外開き" : "廊下・ホール・階段の側に開くと危ない") : "";
      /* 吊元の決まり：開く側で、扉の端から 300 以内に直交の壁がある方。両方にあれば、どちらでもよい */
      const hingeOk = (flip, side) => { const sn = [nv[0] * side, nv[1] * side]; let d0 = Infinity, d1 = Infinity;
        walls.forEach(([p, q]) => { const vx = q[0] - p[0], vy = q[1] - p[1], l = Math.hypot(vx, vy); if (!(l > 1) || Math.abs((vx * ux + vy * uy) / l) > 0.05) return;
          const da = (p[0] - d.a[0]) * sn[0] + (p[1] - d.a[1]) * sn[1], db = (q[0] - d.a[0]) * sn[0] + (q[1] - d.a[1]) * sn[1]; if (Math.max(da, db) < 100 || Math.min(da, db) > 150) return;
          const uc = (p[0] - d.a[0]) * ux + (p[1] - d.a[1]) * uy; if (uc <= u0 + 1) d0 = Math.min(d0, u0 - uc); if (uc >= u1 - 1) d1 = Math.min(d1, uc - u1); });
        const mine = (flip & 2) ? d1 : d0, other = (flip & 2) ? d0 : d1;
        return { ok: !(mine > 300 && other <= 300), mine, other }; };
      const loc = `${F.f}階「${rA.name}」と「${rB.name}」の間のドア`;
      /* アプリのおすすめ（今見ている階だけ）：決まりに合っているか */
      if (d.rec != null) {
        if (want && sideOf(d.rec) !== want) add(AMI, "shiraseru", "D17r", `ドアのおすすめの向きが決まりと逆：${loc} が「${nmSide(sideOf(d.rec))}」へ開く（${why}）`, "D17r");
        const hg = hingeOk(d.rec, sideOf(d.rec)); if (!hg.ok) add(AMI, "shiraseru", "D17h", `ドアのおすすめの吊元が、壁の無い方：${loc}（吊元の側の壁まで ${hg.mine === Infinity ? "なし" : f0(hg.mine)}・反対は ${f0(hg.other)}）`, "D17h");
      } else if (d.rec === null && want && !(cA === "heya" && cB === "heya")) {
        add(AMI, "kiroku", "D17x", `ドアのおすすめの向きが出ない：${loc}（決まりなら「${nmSide(want)}」へ開く）`, "D17x");
      }
      /* 今の向き（保存されている向き）：決まりと逆なら記録だけ（翔伍が自分で決めた向きかもしれないので） */
      if (want && sideOf(d.flip) !== want) add(AMI, "kiroku", "D17", `ドアが決まりと逆へ開いている：${loc} が「${nmSide(sideOf(d.flip))}」へ（${why}）`, "D17");
    });
  });
}

/* ===== 紙＝立体・見積（小屋伏図・母屋伏図の束・母屋・小屋梁の場所。CAD-1208 で見つけた「紙だけ別の数え方」の戻りを見張る） =====
   a.kami＝図面集の一覧（口の kami()。札 data-mm の付いた絵の場所 zu）。骨組みは KOYA985（立体・見積と同じ物） */
function kamiZu(k, add, a) {
  const C = k.koya985, L = (a && a.kami) || []; if (!C || !C.ok) return;
  const want = (C.tsuka || []).filter(t => t.L > 0).map(t => [t.x, t.y]);
  const memL = (C.mem || []).map(m => [m.a, m.b]), beamL = (C.beams || []).map(b => [b.a, b.b]);
  /* 線 s が、線の集まり Ls のどれかの「通り」の上にあるか（向きが同じ・ずれ 30 以内） */
  const onLine = (s, Ls) => Ls.some(l => { const dx = l[1][0] - l[0][0], dy = l[1][1] - l[0][1], n = Math.hypot(dx, dy) || 1, d = p => Math.abs((p[0] - l[0][0]) * dy - (p[1] - l[0][1]) * dx) / n; return d(s[0]) <= 30 && d(s[1]) <= 30; });
  L.forEach(sh => { const z = sh.zu; if (!z) return; const nm = `${sh.no} ${sh.name}`;
    if (z.tsuka.length || want.length) { const soto = z.tsuka.filter(p => !want.some(w => Math.hypot(w[0] - p[0], w[1] - p[1]) <= 30)), nai = want.filter(w => !z.tsuka.some(p => Math.hypot(w[0] - p[0], w[1] - p[1]) <= 30));
      if (soto.length || nai.length) add(AMI, "shiraseru", "D20t|" + sh.no, `${nm}の小屋束が、立体・見積の束とちがう：紙だけにある ${soto.length}本${soto.length ? "（" + where(soto[0]) + "）" : ""}・紙に無い ${nai.length}本${nai.length ? "（" + where(nai[0]) + "）" : ""}`, "D20t"); }
    const wantJ = (C.tsuka || []).filter(t => t.jika && !t.kake).map(t => [t.x, t.y]), zj = z.jika || [];
    /* D20k 母屋を梁・桁に掛ける所（大入れ蟻掛け）の黒い三角＝KOYA985 の掛ける所（CAD-1210） */
    { const wantK = (C.tsuka || []).filter(t => t.kake).map(t => [t.x, t.y]), zk = z.kake || [];
      if (zk.length || (wantK.length && z.tsuka.length)) { const soto = zk.filter(p => !wantK.some(w => Math.hypot(w[0] - p[0], w[1] - p[1]) <= 30)), nai = wantK.filter(w => !zk.some(p => Math.hypot(w[0] - p[0], w[1] - p[1]) <= 30));
        if (soto.length || nai.length) add(AMI, "shiraseru", "D20k|" + sh.no, `${nm}の「母屋を梁に掛ける所」の印が、立体・見積とちがう：紙だけ ${soto.length}か所・紙に無い ${nai.length}か所${nai.length ? "（" + where(nai[0]) + "）" : ""}`, "D20k"); } }
    if (zj.length || (wantJ.length && z.tsuka.length)) { const soto = zj.filter(p => !wantJ.some(w => Math.hypot(w[0] - p[0], w[1] - p[1]) <= 30)), nai = wantJ.filter(w => !zj.some(p => Math.hypot(w[0] - p[0], w[1] - p[1]) <= 30));
      if (soto.length || nai.length) add(AMI, "shiraseru", "D20j|" + sh.no, `${nm}の「母屋を梁に直接乗せる所」の印が、立体・見積とちがう：紙だけ ${soto.length}か所・紙に無い ${nai.length}か所${nai.length ? "（" + where(nai[0]) + "）" : ""}`, "D20j"); }
    if (z.moya.length) { const zs = z.moya.map(v => [[v[0], v[1]], [v[2], v[3]]]), bad = zs.filter(s => !onLine(s, memL)), nai = memL.filter(l => Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]) > 700 && !zs.some(s => onLine(s, [l])));
      if (bad.length || nai.length) add(AMI, "shiraseru", "D20m|" + sh.no, `${nm}の母屋・棟木が、立体・見積の母屋とちがう通りにある：紙だけの通り ${bad.length}本${bad.length ? "（" + lineNm(bad[0][0], bad[0][1]) + "）" : ""}・紙に無い通り ${nai.length}本${nai.length ? "（" + lineNm(nai[0][0], nai[0][1]) + "）" : ""}`, "D20m"); }
    if (z.hari.length) { const zs = z.hari.map(v => [[v[0], v[1]], [v[2], v[3]]]), bad = zs.filter(s => !onLine(s, beamL)), nai = beamL.filter(l => !zs.some(s => onLine(s, [l])));
      if (bad.length || nai.length) add(AMI, "shiraseru", "D20h|" + sh.no, `${nm}の小屋梁が、立体・見積の小屋梁とちがう通りにある：紙だけの通り ${bad.length}本${bad.length ? "（" + lineNm(bad[0][0], bad[0][1]) + "）" : ""}・紙に無い通り ${nai.length}スパン${nai.length ? "（" + lineNm(nai[0][0], nai[0][1]) + "）" : ""}`, "D20h"); }
  });
}

/* ===== 骨組みのつながり（立体の部材。Opus 12/23 の2・3・5・6） ===== */
function tsunagari(k, hn, add) {
  const fz = hn.fz || [0], nF = hn.fl.length, ch = k.set.ch || 2400;
  /* 階を積んだ高さにそろえる */
  const M = [];
  hn.fl.forEach((F, i) => { if (!F) return; (F.mem || []).forEach(m => { const o = Object.assign({ fi: i, Z0: m.z0 + (fz[i] || 0), Z1: m.z1 + (fz[i] || 0) }, m); M.push(o); }); });
  const yoko = M.filter(m => m.t === "beam" && /^(keta|hari|tobi|dodai|obiki|moya)$/.test(m.p));
  const hari = yoko.filter(m => /^(keta|hari|tobi)$/.test(m.p));
  const hasUp = i => hn.fl[i] && hn.fl[i].up;
  /* ---- H1 柱の頭：横の材の下端に当たっているか（階を積んだ形＝家の骨組みの画面） ---- */
  const hashira = M.filter(m => m.t === "post" && m.p === "hashira");
  hashira.forEach(c => {
    if (c.z1 < ch - 150 || c.z0 > 300) return;   /* 腰壁・垂れ壁の柱 */
    const p = [c.x, c.y];
    if (dgpAt(k, c.fi, p)) return;   /* CAD-1218：斜めの間仕切りの柱は、天井の上まで（上に梁を求めない） */
    /* 積んだ形：上に階のある階の「上の階の梁（ten）」は使わない（上の階の番で描く物が正）。いちばん上の階は hone の桁・頭つなぎ */
    const cand = hari.filter(b => (b.fi === c.fi ? b.g !== "ten" && b.g !== "yuka" : (b.fi === c.fi + 1 && b.g === "yuka")) && segD(p, b.a, b.b) <= TOL && b.Z1 > c.Z0 + 500);
    if (!cand.length) { add(AMI2, "shiraseru", "H1n", `柱の上に横の材（桁・梁）が無い：${c.fi + 1}階 ${where(p)}`, "H1n"); return; }
    const best = cand.reduce((x, y) => Math.abs(y.Z0 - c.Z1) < Math.abs(x.Z0 - c.Z1) ? y : x), gap = best.Z0 - c.Z1;
    if (gap > ZT) add(AMI2, "shiraseru", "H1", `柱が上の梁に届いていない（家の骨組みの画面）：${c.fi + 1}階 ${where(p)}・すき間 ${f0(gap)}（柱の天 ${f0(c.Z1)}・梁の下 ${f0(best.Z0)}・梁せい ${f0(best.Z1 - best.Z0)}）`, "H1");
    else if (gap < -ZT) add(AMI2, "shiraseru", "H1k", `柱が上の梁に食い込んでいる（家の骨組みの画面）：${c.fi + 1}階 ${where(p)}・重なり ${f0(-gap)}（梁せい ${f0(best.Z1 - best.Z0)}）`, "H1k");
    /* 歩く立体の見え方（上に階のある階：同じ階の ten の梁） */
    if (hasUp(c.fi)) {
      const cw = hari.filter(b => b.fi === c.fi && b.g === "ten" && segD(p, b.a, b.b) <= TOL);
      if (cw.length) { const bw = cw.reduce((x, y) => y.z0 < x.z0 ? y : x), gw = bw.z0 - c.z1;
        if (gw > ZT) add(AMI2, "shiraseru", "H1w", `柱が上の梁に届いていない（歩く立体）：${c.fi + 1}階 ${where(p)}・すき間 ${f0(gw)}（梁せい ${f0(bw.z1 - bw.z0)}）`, "H1w");
        else if (gw < -ZT) add(AMI2, "shiraseru", "H1wk", `柱が上の梁に食い込んでいる（歩く立体）：${c.fi + 1}階 ${where(p)}・重なり ${f0(-gw)}（梁せい ${f0(bw.z1 - bw.z0)}・梁の下 ${f0(bw.z0)}）`, "H1wk"); }
    }
  });
  /* H8 いちばん上の階：屋根の梁（小屋梁・飛び梁・屋根を受ける内部の桁）の下端が天井より下なら、アプリが注意を出しているか（CAD-1209。梁の天＝桁の天にそろえたので、せいの大きい梁は下へ出る） */
  { const ti = nF - 1, Ft = hn.fl[ti], chT = (k.fl && k.fl[ti] && +k.fl[ti].ch) || ch;
    if (Ft && !Ft.up) { const low = (Ft.mem || []).filter(m => m.t === "beam" && (m.g === "koya" || m.g === "hone") && /^(keta|hari|tobi)$/.test(m.p) && (m.z1 - m.z0) > 100 && m.z0 < chT - 1 && m.z1 > chT + 50);
      const chui = (k.checks || []).map(x => x.t).join("\n");
      if (low.length && !/天井の上に納まりません/.test(chui)) { const w = low.reduce((x, y) => y.z0 < x.z0 ? y : x); add(AMI2, "shiraseru", "H8", `屋根の梁が天井（${f0(chT)}）より下に出ているのに、注意が出ていない：${lineNm(w.a, w.b)}・梁の下 ${f0(w.z0)}・梁せい ${f0(w.z1 - w.z0)}（${low.length}本）`, "H8"); } } }
  /* 梁が天井より下に出ていないか（歩く立体：上の階の梁の下端が、天井高より下） */
  /* CAD-1220：「いちばん大きい梁が、1階の天井の上に納まりません」の注意が出ている家は、せいの大きい梁が天井より下へ出るのは わざと（屋根の梁の H8 と同じ見方。前は注意が出ていても知らせていた） */
  const chui1 = (k.checks || []).map(x => x.t).join("\n"), mFit = /1階の天井の上に納まりません：今の高さで入るのは せい ([\d,]+) まで/.exec(chui1), fit1 = mFit ? +mFit[1].replace(/,/g, "") : Infinity;   /* 注意が出ていれば、納まらない せい の梁だけ見逃す（納まるはずの梁が下に出ていたら、今まで通り知らせる） */
  hn.fl.forEach((F, i) => { if (!F || !F.up) return; const low = (F.mem || []).filter(m => m.t === "beam" && m.g === "ten" && /^(keta|hari)$/.test(m.p) && m.z0 < ch - 1 && !(m.z1 - m.z0 > fit1 + 0.5));
    if (low.length) { const w = low.reduce((x, y) => y.z0 < x.z0 ? y : x); add(AMI2, "shiraseru", "H1c", `上の階の梁が、天井（${f0(ch)}）より下に出ている（歩く立体）：${i + 1}階 ${lineNm(w.a, w.b)}・梁の下 ${f0(w.z0)}・梁せい ${f0(w.z1 - w.z0)}（${low.length}本）`, "H1c"); } });
  /* ---- H2 柱の足：土台・大引・梁の天に乗っているか ---- */
  hashira.forEach(c => { if (c.z0 > 300) return; const p = [c.x, c.y];
    if (dgpAt(k, c.fi, p)) return;   /* CAD-1218：斜めの間仕切りの柱は、床（剛床の合板）の上 */
    const under = yoko.filter(b => b.fi === c.fi && (b.g === "yuka" || b.g === "kiso") && segD(p, b.a, b.b) <= TOL);
    if (!under.length) { add(AMI2, "shiraseru", "H2n", `柱の下に横の材（土台・大引・梁）が無い：${c.fi + 1}階 ${where(p)}`, "H2n"); return; }
    const best = under.reduce((x, y) => Math.abs(y.z1 - c.z0) < Math.abs(x.z1 - c.z0) ? y : x), gap = c.z0 - best.z1;
    if (Math.abs(gap) > ZT) add(AMI2, "shiraseru", "H2", `柱の足が下の材に${gap > 0 ? "届いていない" : "食い込んでいる"}：${c.fi + 1}階 ${where(p)}・${f0(Math.abs(gap))}`, "H2"); });
  /* ---- H3 横の材（桁・梁・小屋梁）の端に受けがあるか。同じ通りで続く材の継ぎ目は、300 以内に受けがあるか ---- */
  const posts = M.filter(m => m.t === "post" && (m.p === "hashira"));
  const sup = (b, e, self) => {
    /* 柱の頭（同じ階・下の階） */
    if (posts.some(c => Math.hypot(c.x - e[0], c.y - e[1]) <= 90 && Math.abs(c.Z1 - b.Z0) <= ZT + 30 && (c.fi === b.fi || c.fi === b.fi - 1))) return "柱";
    /* 交わる・当たる別の横の材（向きがちがう物）で、高さが重なるか、下で受けている */
    for (const o of hari) { if (o === b || o === self) continue; if (o.fi !== b.fi && !(o.fi === b.fi - 1 && o.g === "hone") && !(o.fi === b.fi + 1 && b.g === "hone")) continue;
      if (b.g === "ten" !== (o.g === "ten")) continue;
      const dx1 = b.b[0] - b.a[0], dy1 = b.b[1] - b.a[1], dx2 = o.b[0] - o.a[0], dy2 = o.b[1] - o.a[1], cr = Math.abs(dx1 * dy2 - dy1 * dx2) / ((Math.hypot(dx1, dy1) * Math.hypot(dx2, dy2)) || 1);
      if (cr < 0.3) continue;   /* 同じ向き（続きの材）は別に見る */
      if (segD(e, o.a, o.b) > 90) continue;
      const ov = Math.min(b.Z1, o.Z1) - Math.max(b.Z0, o.Z0); if (ov >= 15 || Math.abs(o.Z1 - b.Z0) <= ZT) return "梁"; }
    return "";
  };
  const groups = [["2階の床の梁", b => b.g === "yuka" && b.fi > 0 && /^(keta|hari)$/.test(b.p)], ["小屋梁", b => b.g === "koya" && /^(hari|tobi)$/.test(b.p) && (b.z1 - b.z0) > 100 && (b.w || 0) >= 100]];
  groups.forEach(([nm, pick]) => {
    const L = hari.filter(pick);
    L.forEach(b => { const len = Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]); if (len < 400) return;
      [[b.a, b.b], [b.b, b.a]].forEach(([e, far]) => {
        if (sup(b, e)) return;
        /* 続きの材（同じ通り・同じ高さで、端どうしが当たる）＝継ぎ目：その材の側か、この材の側の 300 以内に受けがあるか */
        const ux = (far[0] - e[0]) / len, uy = (far[1] - e[1]) / len;
        const nx = L.find(o => o !== b && Math.abs(o.Z1 - b.Z1) <= ZT && (Math.hypot(o.a[0] - e[0], o.a[1] - e[1]) <= 5 || Math.hypot(o.b[0] - e[0], o.b[1] - e[1]) <= 5) && Math.abs((o.b[0] - o.a[0]) * uy - (o.b[1] - o.a[1]) * ux) / Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]) < 0.05);
        if (nx) { for (let t = 50; t <= 300; t += 50) { if (sup(b, [e[0] + ux * t, e[1] + uy * t]) || sup(nx, [e[0] - ux * t, e[1] - uy * t], b)) return; }
          add(AMI2, "shiraseru", "H3j|" + nm, `${nm}の継ぎ目の下に受け（柱・桁・梁）が無い：${where(e)}`, "H3j|" + nm); return; }
        add(AMI2, "shiraseru", "H3|" + nm, `${nm}の端に受け（柱・桁・梁）が無い：${where(e)}（${lineNm(b.a, b.b)}）`, "H3|" + nm);
      }); });
  });
  /* ---- H4 小屋束：足が梁・桁の天に乗っているか。頭が母屋の下に当たっているか ---- */
  const tsuka2 = M.filter(m => m.t === "box" && m.p === "tsuka2"), moya = yoko.filter(m => m.p === "moya");
  const koyaB = hari.filter(b => b.g === "koya" || b.g === "hone");
  tsuka2.forEach(t => { const p = [(t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2];
    const un = koyaB.filter(b => b.fi === t.fi && segD(p, b.a, b.b) <= TOL + 30).map(b => Math.abs(b.z1 - t.z0));
    if (!un.length || Math.min(...un) > ZT + 8) add(AMI2, "shiraseru", "H4f", `小屋束の足が、梁・桁の天に乗っていない：${where(p)}（${un.length ? "ずれ " + f0(Math.min(...un)) : "下に材なし"}）`, "H4f");
    const up = moya.filter(b => b.fi === t.fi && segD(p, b.a, b.b) <= TOL).map(b => Math.abs(b.z0 - t.z1));
    if (!up.length || Math.min(...up) > ZT + 8) add(AMI2, "shiraseru", "H4h", `小屋束の頭が、母屋の下に当たっていない：${where(p)}`, "H4h");
    if (t.z1 - t.z0 < 30) add(AMI2, "kiroku", "H4s", `小屋束が短すぎる：${where(p)}・${f0(t.z1 - t.z0)}`, "H4s"); });
  /* ---- H5 母屋と小屋梁が交わる所：束があるか、母屋が梁の天にじかに乗っているか（食い込み・浮きはだめ） ---- */
  const kb = hari.filter(b => b.g === "koya" && /^(hari|tobi)$/.test(b.p) && (b.w || 0) >= 100 && (b.z1 - b.z0) > 100); let kui = 0, uki = 0, rei = "", jz = 0, reiJ = "";
  moya.forEach(m => kb.forEach(b => { if (b.fi !== m.fi) return; const c = cross(m.a, m.b, b.a, b.b); if (!c || c.t < -10 || c.t > c.L + 10 || c.s < -0.01 || c.s > 1.01) return;   /* ±10：母屋は束の真上の継ぎ目で 6mm あけて描いてある。梁の真上が継ぎ目の所も見る */
    if (tsuka2.some(t => t.fi === m.fi && Math.abs((t.x0 + t.x1) / 2 - c.p[0]) <= TOL && Math.abs((t.y0 + t.y1) / 2 - c.p[1]) <= TOL)) return;
    const g = m.z0 - b.z1;
    /* 束なしで母屋を梁に直接乗せる所（KOYA985 の jika）：立体の重なり・すき間が、見積と同じ数字（Lr）なら正しい納まり */
    const tj = ((k.koya985 && k.koya985.tsuka) || []).find(t => t.jika && Math.hypot(t.x - c.p[0], t.y - c.p[1]) <= TOL);
    if (tj && typeof tj.Lr === "number") { if (Math.abs(g - tj.Lr) > ZT) { jz++; reiJ = reiJ || `${where(c.p)}：立体 ${f0(g)}・見積 ${f0(tj.Lr)}`; } return; }
    if (g < -ZT) { kui++; rei = rei || `${where(c.p)} で ${f0(-g)}`; } else if (g > ZT + 8 && b.p !== "tobi") { uki++; rei = rei || `${where(c.p)} で ${f0(g)} 浮き`; } }));   /* 浮き：飛び梁は決まった束だけを受けるので数えない（上の D2 と同じ） */
  if (jz) add(AMI2, "shiraseru", "H5j", `束なしで母屋を梁に乗せる所の高さ（欠き込み・すき間）が、立体と見積で違う：${jz}か所（${reiJ}）`, "H5j");
  if (kui) add(AMI2, "shiraseru", "H5k", `母屋が小屋梁に食い込んでいる（束も立たない）：${kui}か所（${rei}）`, "H5k");
  if (uki) add(AMI2, "shiraseru", "H5u", `母屋と小屋梁の間が空いているのに束が無い：${uki}か所（${rei}）`, "H5u");
  /* ---- H7 立体と図面・見積の大きさ：屋根を受ける通り（内部の桁）・2階の床の梁・小屋梁 ---- */
  const Y = k.koya, topI = nF - 1;
  if (Y && Y.ok) {
    const segsOf = l => (Y.two ? (l.cov || []) : []).map(v => Y.bax === "x" ? [[v[0], l.c], [v[1], l.c]] : [[l.c, v[0]], [l.c, v[1]]]);
    const P = (k.yane && k.yane.P) || [];
    (Y.lines || []).forEach(l => {
      let segs = segsOf(l);
      if (!Y.two && P.length) {   /* 平屋：通りは家の端から端まで */
        const a = Y.bax === "x" ? [Math.min(...P.map(p => p[0])), l.c] : [l.c, Math.min(...P.map(p => p[1]))], b = Y.bax === "x" ? [Math.max(...P.map(p => p[0])), l.c] : [l.c, Math.max(...P.map(p => p[1]))];
        const ts = [0], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let i = 0; i < P.length; i++) { const c = cross(a, b, P[i], P[(i + 1) % P.length]); if (c && c.s >= 0 && c.s <= 1 && c.t > 0 && c.t < L) ts.push(c.t); } ts.push(L); ts.sort((x, y) => x - y);
        segs = []; for (let i = 0; i + 1 < ts.length; i++) { const m = [a[0] + (b[0] - a[0]) * (ts[i] + ts[i + 1]) / 2 / L, a[1] + (b[1] - a[1]) * (ts[i] + ts[i + 1]) / 2 / L]; if (ts[i + 1] - ts[i] > 300 && inOrOn(P, m, 2)) segs.push([[a[0] + (b[0] - a[0]) * ts[i] / L, a[1] + (b[1] - a[1]) * ts[i] / L], [a[0] + (b[0] - a[0]) * ts[i + 1] / L, a[1] + (b[1] - a[1]) * ts[i + 1] / L]]); }
      }
      segs.forEach(sg => { const L = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]); let nashi = 0, hoso = 0, n = 0, hmin = 1e9;
        /* 設計の大きさ：この通りの uke（受け梁）のいちばん小さいせい。無ければ 105 より大きい事だけ見る */
        const uk = (Y.uke || []).filter(u => Math.abs(u.c - l.c) <= 3), want = uk.length ? Math.min(...uk.map(u => u.h)) : 0;
        for (let t = 227.5; t < L; t += 455) { const p = [sg[0][0] + (sg[1][0] - sg[0][0]) * t / L, sg[0][1] + (sg[1][1] - sg[0][1]) * t / L]; n++;
          const on = hari.filter(b => b.fi === topI && (b.g === "hone" || b.g === "koya") && segD(p, b.a, b.b) <= TOL && Math.abs((b.b[0] - b.a[0]) * (sg[1][1] - sg[0][1]) - (b.b[1] - b.a[1]) * (sg[1][0] - sg[0][0])) / (Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]) * L) < 0.05);
          if (!on.length) nashi++; else { const hh = Math.max(...on.map(b => b.z1 - b.z0)); hmin = Math.min(hmin, hh); if (want && hh < want - 1) hoso++; } }
        if (n && nashi > n * 0.2) add(AMI2, "shiraseru", "H7n", `屋根を受ける通り（小屋梁を受ける内部の桁）が、立体に無い：${lineNm(sg[0], sg[1])}（図面・見積にはある）`, "H7n");
        else if (hoso) add(AMI2, "shiraseru", "H7h", `小屋梁を受ける内部の桁の大きさが、立体と図面・見積でちがう：${lineNm(sg[0], sg[1])}・立体 105×${f0(hmin)}／図面・見積 105×${f0(want)}`, "H7h"); });
    });
    /* 小屋梁の大きさ */
    let ng = 0, rei2 = ""; (Y.beams || []).forEach(B => (B.spans || []).forEach(s => { const sg = Y.axis === "y" ? [[B.c, s.a], [B.c, s.b]] : [[s.a, B.c], [s.b, B.c]], mid = [(sg[0][0] + sg[1][0]) / 2, (sg[0][1] + sg[1][1]) / 2];
      const on = hari.filter(b => b.fi === topI && b.g === "koya" && segD(mid, b.a, b.b) <= TOL && (b.w || 0) >= 100); if (!on.length || !on.some(b => Math.abs((b.z1 - b.z0) - s.h) <= 1)) { ng++; rei2 = rei2 || `${lineNm(sg[0], sg[1])}（図面 105×${s.h}・立体 ${on.length ? "105×" + f0(on[0].z1 - on[0].z0) : "なし"}）`; } }));
    if (ng) add(AMI2, "shiraseru", "H7k", `小屋梁の大きさ・場所が、立体と図面・見積でちがう：${ng}スパン（${rei2}）`, "H7k");
  }
  const B = k.build;
  if (B && B.ok && nF > 1) { let ng = 0, rei3 = "";
    (B.lines || []).forEach(L => (L.pcs || []).forEach(p => { const sg = ax2(L.ax, L.c, p.a, p.b), mid = [(sg[0][0] + sg[1][0]) / 2, (sg[0][1] + sg[1][1]) / 2];
      const on = hari.filter(b => b.fi === 1 && b.g === "yuka" && segD(mid, b.a, b.b) <= TOL); if (!on.some(b => Math.abs((b.z1 - b.z0) - p.h) <= 1)) { ng++; rei3 = rei3 || `${lineNm(sg[0], sg[1])}（図面 105×${p.h}）`; } }));
    dLines(B).forEach(L => L.pcs.forEach(p => { const sg = [L.at(p.a), L.at(p.b)], mid = L.at((p.a + p.b) / 2);   /* CAD-1211：斜めの外壁の上の胴差 */
      const on = hari.filter(b => b.fi === 1 && b.g === "yuka" && segD(mid, b.a, b.b) <= TOL); if (!on.some(b => Math.abs((b.z1 - b.z0) - p.h) <= 1)) { ng++; rei3 = rei3 || `${lineNm(sg[0], sg[1])}（図面 105×${p.h}・斜めの胴差）`; } }));
    if (ng) add(AMI2, "shiraseru", "H7y", `2階の床の梁の大きさ・場所が、立体と図面・見積でちがう：${ng}本（${rei3}）`, "H7y"); }
}
