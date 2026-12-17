// 網3　紙（図面集）（設計 §6 網3）
import * as KJ from "../lib/kijun.mjs";

const AMI = "紙";
export async function atsume(h) {
  h.phase = "図面集";
  return h.page.evaluate(() => { try { return MIMAWARI.kami(); } catch (e) { try { MIMAWARI.kamiClose(); } catch (e2) {} return { err: String((e && e.message) || e).slice(0, 160) }; } });
}
export function mikata(L, it, K) {
  const ie = it.name, f = it.key;
  if (L.err) { K.add(AMI, "shiraseru", "kamierr|" + f + "|" + L.err.replace(/\d+/g, "#").slice(0, 80), `図面集が開かない（エラー：${L.err}）`, ie); return; }
  /* K2 まだ描けません */
  L.filter(s => !s.ok).forEach(s => K.add(AMI, "shiraseru", "K2|" + f + "|" + s.no, `${s.no} ${s.name} が「まだ描けません」`, ie));
  /* K1 紙の一覧 */
  const old = KJ.yomu(f, "kami");
  if (old) {
    const s = KJ.shugo(old.map(x => x.split("｜").slice(0, 2).join("｜")), KJ.kamiLines(L).map(x => x.split("｜").slice(0, 2).join("｜")));
    s.hetta.forEach(t => K.add(AMI, "tomeru", "K1|" + f + "|" + t, `図面集から紙が消えた：${t.replace("｜", " ")}`, ie));
    s.fueta.forEach(t => K.add(AMI, "kiroku", "K1+|" + f + "|" + t, `図面集に紙が増えた：${t.replace("｜", " ")}`, ie));
  }
  /* K6 線・字の数（±30%） */
  const kz = KJ.yomu(f, "kamikazu");
  if (kz) {
    const P = new Map(kz.map(x => { const p = x.split("｜"); return [p[0], { sen: +p[1], ji: +p[2] }]; }));
    L.forEach(s => { const p = P.get(s.no); if (!p || !s.ok) return;
      const hen = (a, b) => b > 20 && Math.abs(a - b) / b > 0.3;
      if (hen(s.sen, p.sen) || hen(s.ji, p.ji)) K.add(AMI, "kiroku", "K6|" + f + "|" + s.no, `${s.no} ${s.name} の線・字の数が大きく変わった（線 ${p.sen}→${s.sen}・字 ${p.ji}→${s.ji}）`, ie); });
  }
}
export function kijunKaku(L, it) {
  if (L.err) { KJ.kaku(it.key, "kami", [], it.name + "\n#エラー " + L.err); KJ.kaku(it.key, "kamikazu", []); return ""; }
  const old = KJ.yomu(it.key, "kami");
  KJ.kaku(it.key, "kami", KJ.kamiLines(L), it.name);
  KJ.kaku(it.key, "kamikazu", KJ.kamiKazu(L));
  if (!old) return "";
  const s = KJ.shugo(old, KJ.kamiLines(L));
  return s.hetta.length || s.fueta.length ? `${it.name}の図面集：` + [...s.hetta.map(t => "消えた " + t.split("｜")[0]), ...s.fueta.map(t => "増えた " + t.split("｜")[0])].join("／") : "";
}
