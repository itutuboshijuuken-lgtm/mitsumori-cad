// 網2(b)　数字の決まり E6〜E11（設計 §6 網2(b)）：控えが無くても間違いを見つける
import fs from "node:fs";
import path from "node:path";
import { TEST, readT } from "../lib/kiso.mjs";

const AMI = "数字";
const num = s => +String(s).replace(/,/g, "");
/* ページの中で集める（家の中身） */
export async function atsume(h) { return h.page.evaluate(() => { try { return MIMAWARI.mono(); } catch (e) { return { err: String(e).slice(0, 120) }; } }); }

export function mikata(a, mono, it, K) {
  const M = a.M1, ie = it.name, f = it.key;
  if (!M || M.err) return;
  const R = M.rows.filter(r => !r.chui);
  /* E6 4mを超える木材（例外：通し柱の6m・途中で継げない小屋梁の6m・CAD-1220 から 途中で継げない2階の床梁・胴差の6m＝行の字に「途中で継げないので1本物」がある時だけ） */
  R.filter(r => /木材/.test(r.koji)).forEach(r => {
    const L = [...r.spec.matchAll(/(\d+(?:\.\d+)?)m×(\d+)/g)].map(m => +m[1]).filter(x => x > 4);
    const ippon = /^(2階床梁|胴差)/.test(r.name) && /途中で継げないので1本物/.test(r.spec);
    if (L.length && !/通し柱|小屋梁/.test(r.name) && !ippon) K.add(AMI, "shiraseru", "E6|" + f + "|" + r.name, `4mを超える木材（${L.join("・")}m）：${r.name}（翔伍の決まり：運ぶのは4mまで。例外は通し柱と、途中で継げない小屋梁・2階の床梁の6m）`, ie);
  });
  /* E9 カタログの品の値段＝定価×掛率 */
  R.forEach(r => {
    const s = r.spec.replace(/\s+/g, "");
    /* 新しい書き方（CAD-1197）：「11.5㎡ ＋5%＝12.1㎡ × 5,962円（定価10,840円/㎡ × 掛率55%」 */
    const m0 = s.match(/＝([\d,]+(?:\.\d+)?)㎡×([\d,]+)円（定価([\d,]+)円(?:\/[^×）]{0,6})?×掛率(\d+(?:\.\d+)?)%/);
    if (m0) { const q0 = num(m0[1]), u0 = num(m0[2]), t0 = num(m0[3]), r0 = +m0[4];
      if (Math.abs(t0 * r0 / 100 - u0) > 1.01) K.add(AMI, "shiraseru", "E9t|" + f + "|" + r.name, `単価が定価×掛率と合わない：${r.name}（定価${m0[3]}円×${r0}%＝${Math.round(t0 * r0 / 100).toLocaleString("ja-JP")}円なのに ${m0[2]}円）`, ie);
      else if (Math.abs(q0 * u0 - r.genka) > Math.max(2, r.genka * 0.012)) K.add(AMI, "kiroku", "E9q|" + f + "|" + r.name, `金額が数量×単価と合わない：${r.name}（${m0[1]}㎡×${m0[2]}円＝${Math.round(q0 * u0).toLocaleString("ja-JP")}円・行は ${Math.round(r.genka).toLocaleString("ja-JP")}円）`, ie);
      return; }
    const m1 = s.match(/([\d,]+(?:\.\d+)?)(㎡|m|本|枚|個|か所|台|箱|ケース|セット)?[^×]{0,14}×([\d,]+)円（定価([\d,]+)円(?:\/[^×）]{0,6})?×掛率(\d+(?:\.\d+)?)%/);
    if (m1) {
      const teika = num(m1[4]), rate = +m1[5], tanka = num(m1[3]), qty = num(m1[1]);
      if (Math.abs(teika * rate / 100 - tanka) > 1.01) K.add(AMI, "shiraseru", "E9t|" + f + "|" + r.name, `単価が定価×掛率と合わない：${r.name}（定価${m1[4]}円×${rate}%＝${Math.round(teika * rate / 100).toLocaleString("ja-JP")}円なのに ${m1[3]}円）`, ie);
      else if (qty > 0 && Math.abs(qty * tanka - r.genka) > Math.max(2, r.genka * 0.02)) K.add(AMI, "kiroku", "E9q|" + f + "|" + r.name, `金額が数量×単価と合わない：${r.name}（${m1[1]}×${m1[3]}円＝${Math.round(qty * tanka).toLocaleString("ja-JP")}円・行は ${Math.round(r.genka).toLocaleString("ja-JP")}円）`, ie);
    }
    const m2 = s.match(/×(\d+)本・定価([\d,]+)円\/本×掛率(\d+(?:\.\d+)?)%/);
    if (m2 && !/梱|ケース/.test(s)) { const n = +m2[1], u = num(m2[2]) * +m2[3] / 100; if (Math.abs(n * u - r.genka) > Math.max(n + 1, r.genka * 0.02)) K.add(AMI, "kiroku", "E9n|" + f + "|" + r.name, `金額が 本数×定価×掛率 と合わない：${r.name}（${n}本×${Math.round(u)}円・行は ${Math.round(r.genka)}円）`, ie); }
  });
  /* E10 見積の字：アプリの中の名前（英小文字の言葉）が出ていない・人工の小さい小数 */
  R.forEach(r => {
    const t = (r.name + " " + r.spec).replace(/https?:\S+/g, "");
    /* 中の名前らしい物だけ：途中に大文字（flComp）・字と数字の混ざり（fl991）・アプリの中の決まった言葉（wood・cloth…）。商品名の小文字（ieria など）は除く */
    const NAKA = /^(wood|tatami|cloth|frame|board|none|siding|light|kata|menzai|joist|base|fin|new|keep|remove|kiri|yose|sconce|down|ceil|outlet|accent|undefined|null|object|true|false)$/;
    const w = (t.match(/(?<![A-Za-z0-9@#-])[a-z][a-zA-Z0-9]{2,}(?![A-Za-z0-9-])/g) || []).filter(x => /[a-z][A-Z]/.test(x) || /^[a-z]+\d+[a-z]*$/.test(x) || NAKA.test(x));
    if (w.length) K.add(AMI, "shiraseru", "E10e|" + f + "|" + r.name + "|" + w[0], `見積の字にアプリの中の名前が出ている：${r.name}（「${w.slice(0, 3).join("」「")}」）`, ie);
    const n = t.match(/(0\.0\d+)人工/); if (n) K.add(AMI, "kiroku", "E10n|" + f + "|" + r.name, `見積の字に想像しにくい人工の小数（${n[1]}人工）：${r.name}`, ie);
  });
  /* E8 図面の物の数＝見積の数（記録だけから） */
  if (mono && !mono.err) {
    const kazu = re => R.filter(r => re.test(r.name)).reduce((s2, r) => s2 + (num((String(r.qty).match(/[\d.]+/) || [0])[0]) || 0), 0);
    const rf = mono.mode === "rf", tsukuru = o => !rf || !/^(keep|remove)$/.test(o.st || o.act || "new");
    const nd = mono.tategu.filter(o => /室内ドア/.test(o.cat) && tsukuru(o)).length, ed = R.filter(r => /^室内 ?ドア|引戸|引き戸|片開き|親子ドア|折れ戸/.test(r.name) && !/玄関|勝手口|取付手間|見切り|クローゼット|収納|窓枠/.test(r.name)).reduce((s2, r) => s2 + (num((String(r.qty).match(/[\d.]+/) || [0])[0]) || (+r.genka > 0 ? 1 : 0)), 0);   /* カタログの商品の行（数量の欄が空）は1台 */
    if (nd !== ed) K.add(AMI, "kiroku", "E8d|" + f, `図面の室内ドア ${nd}か所・見積の室内ドア ${ed}台（図面にあるのに見積に無い／見積にあるのに図面に無い）`, ie);
  }
  /* E11 翔伍の正解（ie/<家>.seikai.txt：名前の一部｜数量｜ゆるし%｜仕様に入っているはずの字（無くてもよい）） */
  readT(path.join(TEST, "ie", f + ".seikai.txt")).split("\n").forEach(line => {
    line = line.trim(); if (!line || line.startsWith("#")) return;
    const [nm, q, yu, ji] = line.split("｜"); const want = num(q), tol = +(yu || 10);
    const rows = R.filter(r => r.name.includes(nm.trim()));
    if (!rows.length) return K.add(AMI, "shiraseru", "E11x|" + f + "|" + nm, `翔伍の正解「${nm}」の行が見積に無い`, ie);
    const got = rows.reduce((s2, r) => s2 + (num((String(r.qty).match(/[\d.]+/) || [0])[0]) || 0), 0);
    if (Math.abs(got - want) > want * tol / 100) K.add(AMI, "shiraseru", "E11|" + f + "|" + nm, `翔伍の正解と違う：${nm} 正解 ${q}・見積 ${got}（ゆるし${tol}%）`, ie);
    /* CAD-1208：4つ目＝仕様に入っているはずの字（本数×長さ など。空白は無視） */
    const sp = t => String(t).replace(/\s+/g, "");
    if (ji && ji.trim() && !rows.some(r => sp(r.spec).includes(sp(ji)))) K.add(AMI, "shiraseru", "E11s|" + f + "|" + nm, `翔伍の正解と違う：${nm} の仕様に「${ji.trim()}」が無い（今：${rows[0].spec.slice(0, 60)}）`, ie);
  });
}
