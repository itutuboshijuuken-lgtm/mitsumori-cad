// 網2　数字（設計 §6 網2）：控えと比べる＋どの家でも成り立つ決まり
import * as KJ from "../lib/kijun.mjs";
import { waitIdle, jumbi } from "../lib/kiso.mjs";

const AMI = "数字";
/* ページの中で集める（E3：2回数えて同じ・数える前後で家の記録が変わらない） */
export async function atsume(h, base) {
  const p = h.page;
  h.phase = "見積";
  const tm = () => p.evaluate(() => { try { return MIMAWARI.mitsumori(); } catch (e) { return { err: String((e && e.message) || e).slice(0, 160), rows: [] }; } });
  /* 1回目の見積で読み込むカタログがあるので、届くのを待ってから数え直す（1回目と違えば「後から変わる」） */
  /* 落ち着くまで数え直す（同じ答えが2回続くまで。最大6回） */
  const antei = async () => { const first = await tm(); let prev = first; for (let i = 0; i < 6; i++) { await waitIdle(h, 1500, 20000); await new Promise(r => setTimeout(r, 400)); const cur = await tm(); if (same(prev, cur)) return { first, stable: cur, n: i + 1 }; prev = cur; } return { first, stable: prev, n: 7 }; };
  const st = await antei(), M0 = st.first;
  const a = await p.evaluate(() => { const tm = () => { try { return MIMAWARI.mitsumori(); } catch (e) { return { err: String((e && e.message) || e).slice(0, 160), rows: [] }; } };
    const k0 = JSON.stringify(MIMAWARI.kiroku()); const M1 = tm(); const k1 = JSON.stringify(MIMAWARI.kiroku()); const M2 = tm(); return { M1, M2, kiroku: k0 === k1, k0len: k0.length }; });
  a.M0 = M0;
  h.phase = "注意";
  a.C = await p.evaluate(() => { try { return MIMAWARI.chui(); } catch (e) { return [{ lv: 9, t: "（チェックが動かない：" + String((e && e.message) || e).slice(0, 100) + "）" }]; } });
  /* E4：保存して開き直しても同じ見積 */
  h.phase = "開き直す";
  await p.evaluate(() => MIMAWARI.hozon());
  await p.reload({ waitUntil: "load" });
  await p.waitForFunction(() => window.MIMAWARI && typeof calc === "function", null, { timeout: 60000 });
  await jumbi(h);
  h.phase = "見積";
  a.M3 = (await antei()).stable;
  return a;
}
const same = (A, B) => !!A && !!B && !A.err === !B.err && _same(A, B);
const _same = (A, B) => JSON.stringify(A.rows.map(r => [r.koji, r.name, r.qty, r.genka])) === JSON.stringify(B.rows.map(r => [r.koji, r.name, r.qty, r.genka])) && Math.abs(A.mitsu - B.mitsu) < 1;
function ichigyo(A, B) { const L = KJ.mitsuSa(KJ.mitsuLines(A), KJ.mitsuLines(B)).kawari; return L.slice(0, 4).join("／") + (L.length > 4 ? `ほか${L.length - 4}` : ""); }

const errKey = m => String(m).replace(/\d+/g, "#").slice(0, 90);
export function kimari(a, it, K) {
  const M = a.M1, ie = it.name;
  if (M.err) { K.add(AMI, "shiraseru", "calc|" + it.key + "|" + errKey(M.err), `見積が数えられない（エラー：${M.err}）`, ie); return; }
  if (a.C.some(o => o.lv === 9)) K.add(AMI, "shiraseru", "chuierr|" + it.key, "見積の前のチェックが動かない" + a.C[0].t, ie);
  /* E1 おかしな値 */
  const bad = [];
  M.rows.forEach(r => {
    const t = [r.name, r.spec, r.qty].join(" ");
    if (/NaN|undefined|null|\[object|Infinity/.test(t) || !isFinite(+r.genka)) bad.push(`${r.name || "（名前なし）"}：${t.match(/NaN|undefined|null|\[object|Infinity/) ? t.match(/NaN|undefined|null|\[object|Infinity/)[0] : "金額が数でない"}`);
    else if (!r.name && !r.chui) bad.push("名前の無い行（" + r.koji + "）");
    else if (+r.genka < 0) bad.push(`${r.name}：金額がマイナス（${r.genka}）`);
    else if (/^0(\.0+)?\s*[^\d.]*$/.test(String(r.qty).trim()) && +r.genka > 0) bad.push(`${r.name}：数量0なのに金額 ${Math.round(r.genka)}円`);
  });
  [...new Set(bad)].forEach(b => K.add(AMI, "shiraseru", "E1|" + ie + "|" + b.replace(/\d+/g, "#"), "見積におかしな値：" + b, ie));
  if (a.M2.err || a.M3.err) K.add(AMI, "shiraseru", "calc2|" + it.key, "1回目は数えられた見積が、2回目・開き直した後に数えられない：" + (a.M2.err || a.M3.err), ie);
  if (!a.M0.err && !same(a.M0, a.M1)) K.add(AMI, "kiroku", "ato|" + it.key, "開いてすぐの見積と、カタログが届いた後の見積が違う：" + ichigyo(a.M0, a.M1), ie);
  /* E2 合計＝行の足し算 */
  const sg = M.rows.reduce((s, r) => s + (+r.genka || 0), 0), su = M.rows.reduce((s, r) => s + (+r.uri || 0), 0);
  if (Math.abs(sg - M.genka) >= 1) K.add(AMI, "shiraseru", "E2|" + ie + "|genka", `原価の合計 ${KJ.yen(M.genka)}円 が、行の足し算 ${KJ.yen(sg)}円 と合わない`, ie);
  if (Math.abs(su - M.mitsu) >= 1) K.add(AMI, "shiraseru", "E2|" + ie + "|mitsu", `売値の合計 ${KJ.yen(M.mitsu)}円 が、行の足し算 ${KJ.yen(su)}円 と合わない`, ie);
  /* E3 2回数えて同じ・家の記録が変わらない */
  if (!same(a.M1, a.M2)) K.add(AMI, "shiraseru", "E3|" + ie + "|nikai", "2回数えると見積が変わる：" + ichigyo(a.M1, a.M2), ie);
  if (!a.kiroku) K.add(AMI, "kiroku", "E3|" + ie + "|kiroku", "見積を数えると、家の記録（保存される中身）が変わる", ie);
  /* E4 保存して開き直しても同じ */
  if (!same(a.M1, a.M3)) K.add(AMI, "shiraseru", "E4|" + ie, "保存して開き直すと見積が変わる：" + ichigyo(a.M1, a.M3), ie);
}

/* 控えと比べる */
export function kijun(a, it, K, sha) {
  const ie = it.name, f = it.key;
  const old = KJ.yomu(f, "mitsumori");
  if (!old) { K.add(AMI, "kiroku", "kijun|" + f + "|nai", "見積の控えがまだ無い（--kijun で作る）", ie); return { sa: [] }; }
  const oldErr = (KJ.yomuAll(f, "mitsumori") || []).find(s => s.startsWith("#エラー "));
  if (a.M1.err) { if (!oldErr) K.add(AMI, "tomeru", "calcnew|" + f, `見積が数えられなくなった（前は数えられた）：${a.M1.err}`, ie); return { sa: [] }; }
  if (oldErr) { K.note(`${ie}：前は数えられなかった見積が、数えられるようになった（控えを --kijun で作り直す）`); return { sa: [] }; }
  const now = KJ.mitsuLines(a.M1);
  const d = KJ.mitsuSa(old, now);
  const kin = KJ.kinSa(KJ.yomu(f, "kingaku") || [], KJ.kinLines(a.M1, sha));
  const sa = [];
  if (d.kawari.length) {
    sa.push(...d.kawari);
    K.add(AMI, "shiraseru", "suuji|" + f + "|" + d.kawari.slice(0, 3).join("／").replace(/\d+(\.\d+)?/g, "#"), d.kawari.slice(0, 6).join("／") + (d.kawari.length > 6 ? `ほか${d.kawari.length - 6}` : "") + "、" + kin.gokei + "（控えの更新なし）", ie);
  } else if (Math.abs(kin.mitsuSa) >= 1) {
    if (kin.sha0 && kin.sha0 !== sha) K.add(AMI, "kiroku", "nedan|" + f, `数量は同じで値段だけ動いた（data 枝 ${kin.sha0}→${sha}）：${kin.ugoita.slice(0, 3).join("／")}、${kin.gokei}`, ie);
    else K.add(AMI, "shiraseru", "kingaku|" + f + "|" + kin.ugoita.slice(0, 2).join("／").replace(/[\d,]+円/g, "#"), `数量もカタログも同じなのに金額が動いた：${kin.ugoita.slice(0, 4).join("／")}、${kin.gokei}`, ie);
  }
  if (d.chuiSa) K.add(AMI, "kiroku", "chuigyo|" + f, "見積の中の注意の行の数が変わった", ie);
  /* 注意の一覧（lv2 が増えたら知らせる） */
  const c0 = KJ.yomu(f, "chui");
  if (c0) {
    const s = KJ.shugo(c0, KJ.chuiLines(a.C));
    s.fueta.forEach(t => K.add(AMI, t.startsWith("2｜") ? "shiraseru" : "kiroku", "chui|" + f + "|" + t, "見積の前のチェックに増えた：" + t.slice(2), ie));
    s.hetta.forEach(t => K.add(AMI, "kiroku", "chuih|" + f + "|" + t, "見積の前のチェックから消えた：" + t.slice(2), ie));
  }
  return { sa, kin };
}
export function kijunKaku(a, it, sha, riyu) {
  const f = it.key, head = `${it.name}・${riyu || ""}`;
  const old = KJ.yomu(f, "mitsumori"), oldK = KJ.yomu(f, "kingaku");
  if (a.M1.err) { KJ.kaku(f, "mitsumori", [], head + "\n#エラー " + a.M1.err); KJ.kaku(f, "kingaku", []); KJ.kaku(f, "chui", KJ.chuiLines(a.C)); return `${it.name}：見積が数えられない（${a.M1.err}）まま控えにした`; }
  KJ.kaku(f, "mitsumori", KJ.mitsuLines(a.M1), head);
  KJ.kaku(f, "kingaku", KJ.kinLines(a.M1, sha));
  KJ.kaku(f, "chui", KJ.chuiLines(a.C));
  if (!old) return `${it.name}：控えを新しく作った（${a.M1.rows.length}行・売値 ${KJ.yen(a.M1.mitsu)}円）`;
  const d = KJ.mitsuSa(old, KJ.mitsuLines(a.M1)), k = KJ.kinSa(oldK || [], KJ.kinLines(a.M1, sha));
  if (!d.kawari.length && Math.abs(k.mitsuSa) < 1) return "";
  return `${it.name}：` + (d.kawari.length ? d.kawari.slice(0, 8).join("／") + (d.kawari.length > 8 ? `ほか${d.kawari.length - 8}` : "") + "／" : "") + k.gokei;
}
