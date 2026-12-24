// 網2(d)　図面の写真から作る（CAD-1215。12/24 に今のOpusで本物の図面を読ませて試した時の型を見張る）
//  Y1 読んだ寸法のまま窓が入る（455の升目に200mmも動かさない）　Y2 窓の呼び名が大きさと合う（16507 など）　Y3 腰壁・設備・シャッターが入る・便器の背が壁
//  見本の図面のデータ＝test/ie/yomitori.json（名前・住所なしの6坪の店舗）
import fs from "node:fs";
import path from "node:path";
import { openIe, boot, sleep, ROOT } from "../lib/kiso.mjs";
import * as IE from "../lib/ie.mjs";
const AMI = "図面の読み取り";
export async function hitotsu(br, base, K) {
  const h = await openIe(br, base, IE.ieRecord(IE.ieList().find(x => x.key === "kara-shin")), { kakureta: false });
  try {
    await boot(h, base); await sleep(800);
    const J = fs.readFileSync(path.join(ROOT, "test/ie/yomitori.json"), "utf8");
    const R = await h.page.evaluate(async J => {
      const T = window.IMP439t; if (!T) return { err: "取り込みの口が無い" };
      const D = T.parse(J), c = T.check(D); T.apply(D); await new Promise(z => setTimeout(z, 2600));
      const P = T.prompt(), W = S.sashes.map(s => { const p = sashPt201(s); return { cat: s.cat, name: s.name, w: s.w, h: s.h, x: p && Math.round(p[0]), y: p && Math.round(p[1]), acc: s.acc || null }; });
      return { bad: c.bad, W, koshi: S.parts2D.filter(q => q.wf === "koshi").length, ten: (S.tenken || []).map(t => [t.k, Math.round(t.x), Math.round(t.y), t.dir, t.w]), kotoba: ["dims", "low_walls", "equipment", "16509"].filter(k => P.indexOf(k) < 0) };
    }, J);
    const no = (id, t) => K.add(AMI, "shiraseru", id, t, "");
    if (R.err || !R.W) { no("Y0", "図面の読み取りの見本が入らない：" + (R.err || "")); return; }
    if (R.bad.length) no("Y0b", "見本の図面なのに「入れられない」と出る：" + R.bad.join("／"));
    const mado = R.W.filter(w => w.cat === "腰窓"), hazu = [[2275, 0, "16507"], [1618, 3640, "16509"], [5460, 1003, "03607"]];
    hazu.forEach(([x, y, nm]) => { const w = mado.slice().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0], d = w ? Math.round(Math.hypot(w.x - x, w.y - y)) : 9999; if (d > 12) no("Y1", `図面の寸法どおりに窓が入らない（${nm}：${d}mm ずれる）`); else if (w.name !== nm) no("Y2", `窓の呼び名が大きさと合わない（${w.w}×${w.h} なのに「${w.name}」。正しくは「${nm}」）`); });
    if (!mado.some(w => w.acc && w.acc.amado)) no("Y3s", "図面のシャッターが入らない");
    if (R.koshi !== 2) no("Y3k", `図面の腰壁が入らない（2本のはずが ${R.koshi}本）`);
    const wc = R.ten.find(t => t[0] === "wc"), kt = R.ten.find(t => t[0] === "kitchen");
    if (!wc || wc[3] !== "n") no("Y3w", "図面の便器が入らない・背（タンク）が壁を向いていない：" + JSON.stringify(wc || null)); if (!kt || kt[4] !== 1650) no("Y3t", "図面のキッチンが入らない・間口がちがう：" + JSON.stringify(kt || null)); if (!R.ten.some(t => t[0] === "tearai")) no("Y3h", "図面の手洗い器が入らない");
    if (R.kotoba.length) no("Y4", "図面を読ませる頼み文から、決まりが消えた：" + R.kotoba.join("・"));
    h.perr.forEach(e => no("Yerr|" + e.m.slice(0, 40), "図面を入れる時にエラー：" + e.m));
  } catch (e) { K.add(AMI, "kiroku", "Yugoku", "図面の読み取りの網が動かなかった：" + String(e && e.message || e).slice(0, 120), ""); }
  finally { await h.close(); }
}
