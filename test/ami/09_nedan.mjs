// 網2(c)　壁・天井・床の商品の値段（CAD-1212。12/24 の点検で見つけた型を見張る）
//  E12 見積の「壁・天井・アクセントの商品（材料）」が0円　E13 面に選べるのに㎡の値段が無い品　E14 「坪」の値段を1ケースの面積で割っている床
//  E15 2階の間仕切りに付けた物が新築の見積に入らない　E16 壁・天井の商品が階をまたいで付く　G11 見積の右の目次が下のボタンに重なる・上に寄る
//  E17 階段の部品：どのメーカー・シリーズ・色でも値段が出る・蹴込板が上がり切りの数だけある　E18 窓枠：どの形・色でも値段が出る・幅の数字がこわれていない（CAD-1213）
const AMI = "数字";
/* ページの中で集める。家を少し変えて試すので、集め終わってから呼ぶ（最後に元に戻す） */
export async function atsume(h, kuwashiku) {
  return h.page.evaluate(async kuwashiku => {
    const o = {}, q = async (k, f) => { try { o[k] = await f(); } catch (e) { o[k + "Err"] = String(e && e.message || e).slice(0, 120); } };
    /* E15・E16：2階建ての新築（2階を1階にまとめて数える家） */
    await q("nikai", () => {
      if (S.mode !== "zo" || !Array.isArray(S.fl) || S.fl.length !== 2) return null;
      const X = S.fi === 1 ? S : S.fl[1] && S.fl[1].snap; if (!X || !X.parts2D) return null;
      const j = X.parts2D.findIndex(p => pState(p) !== "remove" && Math.hypot(p.x2 - p.x1, p.y2 - p.y1) > 900); if (j < 0) return null;
      const kazu = () => MIMAWARI.mitsumori().rows.filter(r => /^スイッチ/.test(r.name) && /増設/.test(r.name)).reduce((a, r) => a + (+((String(r.spec).match(/([\d.]+)か所/) || [])[1]) || 0), 0);
      const mae = X.fx, n0 = kazu(); X.fx = (mae || []).concat([{ k: "switch", w: 100 + j, sd: 1, u: 300, z: 1200, nid: "mmw1212" }]);
      try { return { mae: n0, ato: kazu() }; } finally { if (mae === undefined) delete X.fx; else X.fx = mae; }
    });
    /* E17：階段の蹴込板の数＝上がり切りの数（段数）。形ごとに */
    await q("keko", () => { if (typeof stNeed1213 !== "function") return null; const L = []; [{ sf: "s" }, { sf: "d", tn: 3, d: 3000 }, { sf: "u", tn: 2, d: 3000 }, { sf: "b", tn: 3, t2: 3, d: 3400 }, { sf: "k", tn: 1, d: 2500, w: 2500 }, ...(S.tenken || []).filter(t => t && t.k === "stair")].forEach(t => { const b = stNeed1213(t, 2800), n = b.need.filter(x => x.a === "keko").reduce((a, x) => a + x.n, 0); if (n !== b.N) L.push((t.sf || t.st || "直") + "：" + b.N + "段なのに蹴込板 " + n + "枚"); }); return L; });
    await q("kaiwake", () => FLOOR_KEYS.indexOf("wcat827") >= 0);
    if (!kuwashiku) return o;
    await q("erabu", async () => { const L = []; for (const g of ["クロス", "羽目板", "腰壁パネル", "内装タイル", "エコカラット", "天井材"]) { const R = await WCAT828.rows(g), Z = R.filter(t => !(t.price > 0)); L.push([g, R.length, Z.length, Z.slice(0, 2).map(t => t.maker + " " + (t.name || t.hb))]); } return L; });
    await q("kaidan", () => { const T = KS1213._t, ix = T.IX(), nb = T.needNow(), L = []; let n = 0, mk = Object.keys(ix); mk.forEach(m => Object.keys(ix[m].S).forEach(s => { const Q = ix[m].S[s]; if (!Q.dan) return; [...new Set(Q.dan.map(r => r.col))].forEach(c => { n++; const r = T.cost({ mk: m, ser: s, col: c }, nb.need, window.stKari1213), ng = !r || !(r.sum > 30000) || !(r.sum < 2000000) || r.det.length !== nb.need.length; if (ng) L.push(ix[m].maker + " " + s + " " + c + "（" + (r ? r.sum : "計算できない") + "）"); }); })); return { mk: mk.length, n, L }; });
    await q("mado", () => { const T = KS1213._t, M = T.MW(), P = { T: [1210, 1210], Y: [1690, 1690] }, L = []; let n = 0; Object.keys(M).forEach(m => Object.keys(M[m].F).forEach(f => { const F = M[m].F[f], W = T.widths(F); if (W[0] < 35 || W[W.length - 1] > 300) L.push(M[m].maker + " " + f + "：幅 " + W[0] + "〜" + W[W.length - 1]); const D = T.bestW(F); T.colsM(F, D).forEach(c => { n++; const r = T.madoCost({ mk: m, f, D, col: c }, P); if (!r || !(r.sum > 2000)) L.push(M[m].maker + " " + f + " " + D + " " + c + "（" + (r ? r.sum : "計算できない") + "）"); }); })); return { mk: Object.keys(M).length, n, L }; });
    await q("tsubo", async () => { const I = await (await fetch(CAT705_BASE + "index.json")).json(), L = []; let n = 0;
      for (const e of I.filter(e => e.group === "フローリング")) { const d = await (await fetch(CAT705_BASE + e.file)).json();
        (d.base || []).filter(r => r && r.unit === "坪" && +r.teika > 0 && r.hinban && !(r.perUnit === "㎡" && +r.perPrice > 0)).forEach(r => { const id = "c991-" + String(e.maker).toLowerCase() + "-" + String(r.hinban).replace(/[^\w\-]/g, ""), t = TEIKA388.find(x => x.id === id); if (!t) return; n++; if (Math.abs(t.price - r.teika / 3.3) > 2) L.push((r.name || r.hinban) + " " + t.price + "円/㎡（正しくは " + Math.round(r.teika / 3.3) + "円/㎡）"); }); }
      return { n, L }; });
    await q("mokuji", async () => { const out = []; for (const kai of [1, 2]) { EST721.open(); await new Promise(r => setTimeout(r, 500)); const ix = document.getElementById("e7idx"); if (ix && ix.children.length) { const bar = ix.parentNode.lastElementChild.getBoundingClientRect(), K = [...ix.children].map(c => c.getBoundingClientRect()), top = Math.min(...K.map(k => k.top)), bot = Math.max(...K.map(k => k.bottom)), box = ix.getBoundingClientRect(); out.push({ kai, kasanari: bot > bar.top + 1, yore: Math.abs((top - box.top) - (box.bottom - bot)) > 12 }); } EST721.close(); } return out; });
    return o;
  }, !!kuwashiku);
}
export function mikata(d, a, it, K) {
  const ie = it.name, f = it.key, R = a && a.M1 && a.M1.rows || [];
  R.filter(r => /^(アクセント|壁|天井|壁の一部|壁（この面）)[ 　].+（材料）$/.test(r.name) && !(r.genka > 0)).forEach(r => K.add(AMI, "shiraseru", "E12|" + f + "|" + r.name, `壁・天井の商品が0円：${r.name}（${String(r.spec).slice(0, 60)}）`, ie));
  if (!d) return;
  if (d.nikai && d.nikai.ato !== d.nikai.mae + 1) K.add(AMI, "shiraseru", "E15|" + f, `2階の間仕切りに付けたスイッチが、新築の見積に入らない（${d.nikai.mae}か所 → 1つ足しても ${d.nikai.ato}か所）`, ie);
  if (d.kaiwake === false) K.add(AMI, "shiraseru", "E16", "壁・天井の商品（S.wcat827）が階ごとに分かれていない＝1階で選んだ品が2階の部屋にも付く", ie);
  (d.keko || []).forEach(x => K.add(AMI, "shiraseru", "E17k|" + f + "|" + x.slice(0, 20), "階段の蹴込板の枚数が、段数と合わない：" + x, ie));
  [["kaidan", "E17", "階段の部品", 7], ["mado", "E18", "窓枠", 6]].forEach(([k, id, nm, mk]) => { const x = d[k]; if (!x) return; if (x.mk < mk) K.add(AMI, "shiraseru", id + "m", `${nm}を選べるメーカーが減った（${x.mk}社。前は${mk}社）`, ie); if (x.L.length) K.add(AMI, "shiraseru", id, `${nm}で値段の出ない品・大きさのこわれた品 ${x.L.length}件／${x.n}件（例：${x.L.slice(0, 2).join("／")}）`, ie); });
  (d.erabu || []).forEach(([g, n, z, rei]) => { if (z) K.add(AMI, "shiraseru", "E13|" + g, `壁・天井に選べるのに㎡の値段が無い品（選ぶと0円）：${g} ${z}品／${n}品（例：${rei.join("／")}）`, ie); else if (!n) K.add(AMI, "shiraseru", "E13n|" + g, `壁・天井で選べる品が1つも無い：${g}`, ie); });
  if (d.tsubo && d.tsubo.L.length) K.add(AMI, "shiraseru", "E14", `「坪」の値段を3.3㎡で割っていない床 ${d.tsubo.L.length}品（例：${d.tsubo.L.slice(0, 2).join("／")}）`, ie);
  (d.mokuji || []).forEach(m => { if (m.kasanari) K.add("画面", "shiraseru", "G11|" + f, `見積の右の目次が、下のボタンに重なっている（${m.kai}回目に開いた時）`, ie); if (m.yore) K.add("画面", "kiroku", "G11y|" + f, `見積の右の目次が真ん中に無い（${m.kai}回目に開いた時）`, ie); });
  Object.keys(d).filter(k => /Err$/.test(k)).forEach(k => K.add(AMI, "kiroku", "E12err|" + k, `値段の網の「${k.replace("Err", "")}」が動かなかった：${d[k]}`, ie));
}
