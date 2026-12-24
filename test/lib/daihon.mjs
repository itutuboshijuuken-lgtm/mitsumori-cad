// 台本 → 家の記録（設計 §6 網2(c)）。向きを変える時は、台本の方を変えて作り直す（保存した記録は回さない）
// 台本（世界の座標。x＝右・y＝下・mm）：
// { mode:"rf"|"zo", soto:[[x,y],…]（時計回り）, shikiri:[[x1,y1,x2,y2],…], mado:[{a:[x,y], b:[x,y], w, h, cat, name}],（外の辺の上。a→b の向きに置く）
//   tobira:[{p: 間仕切りの番号, t: 間仕切りの始めからの距離, w, h}], akari:[{k, x, y}], heya:[{x, y, name}], shiage:{rfCur, rfFloor, rfWall, rfCeil} }
export const MADO = { cat: "腰窓", name: "16511", w: 1690, h: 1170 };
export const TOBIRA = { cat: "室内ドア", name: "片開き", w: 778, h: 2033 };

const rot = (p, r) => { const [x, y] = p; return r === 90 ? [-y, x] : r === 180 ? [-x, -y] : r === 270 ? [y, -x] : [x, y]; };
/* 向き：{r:0|90|180|270, kagami:bool, hajime:角の番号, gyaku:bool} */
export function kiroku(d, muki = {}) {
  const r = muki.r || 0, mi = !!muki.kagami;
  const T0 = p => { let q = mi ? [-p[0], p[1]] : [p[0], p[1]]; return rot(q, r); };
  let P = d.soto.map(T0);
  if (mi) P = P.slice().reverse();           /* 鏡に映すと回り方が逆になるので、時計回りに戻す */
  if (muki.gyaku) P = P.slice().reverse();   /* わざと反時計回り（回り方の試し） */
  const n = P.length, s = ((muki.hajime || 0) % n + n) % n;
  P = P.slice(s).concat(P.slice(0, s));
  const o = P[0], T = p => { const q = T0(p); return [Math.round(q[0] - o[0]), Math.round(q[1] - o[1])]; };
  P = P.map(p => [Math.round(p[0] - o[0]), Math.round(p[1] - o[1])]);
  /* CAD-1211：斜めの辺（dx・dy の両方がある辺）は、アプリと同じ形（d:"A"・dx・dy・v＝長さ）で入れる */
  const edges = P.map((p, i) => { const q = P[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1]; return (dx && dy) ? { d: "A", dx, dy, v: Math.round(Math.hypot(dx, dy)), set: true, auto: false } : { d: dx > 0 ? "R" : dx < 0 ? "L" : dy > 0 ? "D" : "U", v: Math.abs(dx || dy), set: true, auto: false }; });
  const parts2D = (d.shikiri || []).map((s2, i) => { const a = T([s2[0], s2[1]]), b = T([s2[2], s2[3]]); return { x1: a[0], y1: a[1], x2: b[0], y2: b[1], isNew: true, id: "mmp" + i, nid: "p" + (i + 1) }; });
  const sashes = [];
  (d.mado || []).forEach((m, i) => {
    const a = T(m.a), b = T(m.b), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    let k = P.findIndex((p, j) => { const q = P[(j + 1) % n]; return (p[0] === q[0] && Math.abs(mx - p[0]) < 1 && my >= Math.min(p[1], q[1]) && my <= Math.max(p[1], q[1])) || (p[1] === q[1] && Math.abs(my - p[1]) < 1 && mx >= Math.min(p[0], q[0]) && mx <= Math.max(p[0], q[0])); });
    if (k < 0) k = P.findIndex((p, j) => { const q = P[(j + 1) % n], ex = q[0] - p[0], ey = q[1] - p[1], L2 = ex * ex + ey * ey; if (!ex || !ey || !L2) return false; const u = ((mx - p[0]) * ex + (my - p[1]) * ey) / L2; return u >= 0 && u <= 1 && Math.hypot(mx - p[0] - ex * u, my - p[1] - ey * u) < 2; });   /* CAD-1211：斜めの辺の上の窓 */
    if (k < 0) return;
    const p0 = P[k], len = edges[k].v, d0 = Math.min(Math.hypot(a[0] - p0[0], a[1] - p0[1]), Math.hypot(b[0] - p0[0], b[1] - p0[1]));
    sashes.push(Object.assign({}, MADO, { w: m.w || MADO.w, h: m.h || MADO.h, cat: m.cat || MADO.cat, name: m.name || MADO.name }, { wall: k, n: 1, price: 0, drawn: true, host: { t: "e", i: k }, pos: Math.max(0, Math.min(len - (m.w || MADO.w), Math.round(d0))), flip: 0, st: "new", nid: "s" + (i + 1), id: "mms" + i }));
  });
  (d.tobira || []).forEach((t, i) => {
    const pp = parts2D[t.p]; if (!pp) return; const L = Math.hypot(pp.x2 - pp.x1, pp.y2 - pp.y1), w = t.w || TOBIRA.w;
    /* 向きを変えると、間仕切りの始めと終わりは同じまま動くので、始めからの距離はそのまま */
    sashes.push(Object.assign({}, TOBIRA, { w, wall: -1, n: 1, price: 0, drawn: true, host: { t: "p", i: t.p }, pos: Math.max(0, Math.min(L - w, Math.round(t.t))), flip: 0, st: "new", nid: "s" + (50 + i), id: "mmd" + i }));
  });
  const lights = (d.akari || []).map((l, i) => { const p = T([l.x, l.y]); return { k: l.k || "down", x: p[0], y: p[1], act: "new", nid: "l" + (i + 1) }; });
  const roomNames = (d.heya || []).map(h => ({ p: T([h.x, h.y]), name: h.name }));
  /* 90°・270°回した時は、棟の向き（x⇄y）と北の向きも一緒に回す（回したのは家ごとなので） */
  const muki2 = d.mode === "zo" ? { ridge: (r === 90 || r === 270) ? "y" : "x", north: r === 180 ? 180 : 0, high: r === 180 ? "D" : r === 90 ? "R" : r === 270 ? "L" : "U" } : {};   /* CAD-1198：片流れの高い側も家と一緒に回す（前は回していなくて、180°の試しが「屋根の向きが逆の別の家」になっていた） */   /* 180°回した家は、北も180°回す（向きの符号に頼らない） */
  const rec = Object.assign({ mode: d.mode || "rf", schema: 1, edges, parts2D, sashes, lights, roomNames, fx: [], extras: [], tatami: [], tenken: [], zones: [], geya: [], wallLines: [], house: -1, genba: "見回りの台本の家" }, d.mode === "zo" ? Object.assign({ floors: 1 }, muki2) : { rfCur: "wood", rfFloor: "fin", rfWall: "cloth", rfCeil: "cloth", rfCeilCur: "board", rfFloorBaseT: 12, rfMawari: false }, d.shiage || {});
  return rec;
}
/* くじ（種から台本を作る。同じ種なら同じ家） */
export function kuji(seed) {
  let s = (seed >>> 0) || 1; const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const pick = a => a[Math.floor(rnd() * a.length)], M = 910;
  const W = M * (3 + Math.floor(rnd() * 6)), D = M * (3 + Math.floor(rnd() * 5));
  let soto = [[0, 0], [W, 0], [W, D], [0, D]];
  if (rnd() < 0.35 && W >= 4 * M && D >= 4 * M) { const cw = M * (1 + Math.floor(rnd() * 2)), ch = M * (1 + Math.floor(rnd() * 2)); soto = [[0, 0], [W - cw, 0], [W - cw, ch], [W, ch], [W, D], [0, D]]; }   /* L字（右上を欠く） */
  const shikiri = [], tobira = [], heya = [];
  const nx = W >= 4 * M ? Math.floor(rnd() * 3) : 0;
  const xs = []; for (let i = 0; i < nx; i++) { const x = M * (1 + Math.floor(rnd() * (W / M - 2))); if (!xs.includes(x) && x < W - M) xs.push(x); }
  xs.sort((a, b) => a - b).forEach(x => { const y0 = soto.length > 4 && x > soto[1][0] ? soto[2][1] : 0; shikiri.push([x, y0, x, D]); tobira.push({ p: shikiri.length - 1, t: Math.max(100, Math.min(D - y0 - 900, M * Math.floor(rnd() * ((D - y0) / M)) + 60)) }); });
  const bounds = [0].concat(xs, [W]); for (let i = 0; i + 1 < bounds.length; i++) heya.push({ x: (bounds[i] + bounds[i + 1]) / 2, y: D * 0.6, name: pick(["洋室", "LDK", "寝室", "和室", "子供部屋", "書斎"]) + (i + 1) });
  const mado = []; const nm = 1 + Math.floor(rnd() * 3);
  /* CAD-1198：同じ壁で窓どうしが重ならない様に（重なった窓は、あり得ない収まり。描く向きで柱の位置が変わって、偽の「見積が変わる」になっていた） */
  const kasanaru = (ax, lo) => mado.some(m => (ax === "x" ? m.a[1] === D && m.b[1] === D && Math.min(m.a[0], m.b[0]) < lo + 1690 + 300 && Math.max(m.a[0], m.b[0]) > lo - 300 : m.a[0] === 0 && m.b[0] === 0 && Math.min(m.a[1], m.b[1]) < lo + 1690 + 300 && Math.max(m.a[1], m.b[1]) > lo - 300));
  for (let i = 0; i < nm; i++) { const side = pick(["下", "左", "下"]); if (side === "下" && W >= 2 * M) { const x = M * Math.floor(rnd() * (W / M - 2)) + 200; if (!kasanaru("x", x)) mado.push({ a: [x, D], b: [x + 1690, D] }); } else if (D >= 2 * M) { const y = M * Math.floor(rnd() * (D / M - 2)) + 200; if (!kasanaru("y", y)) mado.push({ a: [0, y + 1690], b: [0, y] }); } }
  const akari = []; heya.forEach(h => { akari.push({ k: pick(["down", "ceil"]), x: Math.round(h.x), y: Math.round(h.y - 400) }); });
  const mode = rnd() < 0.7 ? "rf" : "zo";
  const shiage = mode === "rf" ? { rfCur: pick(["wood", "tatami"]), rfFloor: pick(["fin", "base", "joist"]), rfWall: pick(["cloth", "none"]), rfCeil: pick(["cloth", "board", "none"]) } : {};
  return { mode, soto, shikiri, mado, tobira, akari, heya, shiage, seed };
}
/* 1つずつ物を減らした台本（小さくする時に使う） */
export function herasu(d) {
  const out = [];
  ["akari", "mado", "tobira"].forEach(k => (d[k] || []).forEach((_, i) => out.push(Object.assign({}, d, { [k]: d[k].filter((x, j) => j !== i) }))));
  (d.shikiri || []).forEach((_, i) => out.push(Object.assign({}, d, { shikiri: d.shikiri.filter((x, j) => j !== i), tobira: (d.tobira || []).filter(t => t.p !== i).map(t => Object.assign({}, t, { p: t.p > i ? t.p - 1 : t.p })) })));
  return out;
}
