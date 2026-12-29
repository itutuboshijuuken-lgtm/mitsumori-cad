// 網2(c)　向きを変えても同じ・戻す進める・作り物の家・途中の家（設計 §6 網2(c)・E5）
import fs from "node:fs";
import path from "node:path";
import { TEST, openIe, boot, waitIdle, sleep } from "../lib/kiso.mjs";
import * as D from "../lib/daihon.mjs";
import * as A8 from "./08_daiku.mjs";

const AMI = "向き";
/* 決まった台本：内装リフォーム2部屋と、L字の新築、箱の新築（CAD-1198：桁の継ぎ目・人通口・配線の向きを見張る） */
export const KIMATTA = [
  { name: "台本：2部屋のリフォーム", d: { mode: "rf", soto: [[0, 0], [7280, 0], [7280, 3640], [0, 3640]], shikiri: [[4550, 0, 4550, 3640]], mado: [{ a: [910, 3640], b: [2600, 3640] }, { a: [0, 2730], b: [0, 1040] }], tobira: [{ p: 0, t: 2600 }], akari: [{ k: "down", x: 1500, y: 1200 }, { k: "ceil", x: 5900, y: 1820 }], heya: [{ x: 2200, y: 1820, name: "LDK" }, { x: 5900, y: 1820, name: "寝室" }] } },
  { name: "台本：L字の新築", d: { mode: "zo", soto: [[0, 0], [5460, 0], [5460, 1820], [8190, 1820], [8190, 6370], [0, 6370]], shikiri: [[3640, 0, 3640, 6370], [3640, 3640, 8190, 3640]], mado: [{ a: [910, 6370], b: [2600, 6370] }, { a: [8190, 2730], b: [8190, 4420] }], tobira: [{ p: 0, t: 4500 }, { p: 1, t: 1500 }], akari: [{ k: "down", x: 1800, y: 3000 }], heya: [{ x: 1800, y: 3000, name: "LDK" }, { x: 5900, y: 2700, name: "洋室" }, { x: 5900, y: 5000, name: "寝室" }] } },
  { name: "台本：箱の新築", d: { mode: "zo", soto: [[0, 0], [7280, 0], [7280, 5460], [0, 5460]], shikiri: [[3640, 0, 3640, 5460]], mado: [{ a: [910, 5460], b: [2600, 5460] }], tobira: [{ p: 0, t: 2000 }], akari: [{ k: "down", x: 1800, y: 2700 }], heya: [{ x: 1800, y: 2700, name: "LDK" }, { x: 5400, y: 2700, name: "洋室" }] } },
  /* CAD-1218：右上の角に、斜めの間仕切り（構造を持たせない壁）も1本。 */
  /* CAD-1217：斜めの外壁がある新築（27°の壁に窓・45°の隅切り）。斜めの壁の柱・窓の脇の柱・土台・屋根は、描く向き・鏡で変わりやすい（壁の始まりから数える決まりが残っていると、ここで見積が変わる） */
  { name: "台本：斜めの新築", d: { mode: "zo", soto: [[1820, 0], [7280, 0], [7280, 3640], [3640, 5460], [0, 5460], [0, 1820]], shikiri: [[3640, 0, 3640, 5460], [3640, 2730, 7280, 2730], [6370, 0, 7280, 1365]], mado: [{ a: [6400, 4080], b: [4888, 4836] }, { a: [4500, 0], b: [6190, 0] }, { a: [0, 2795], b: [0, 4485] }, { a: [1000, 5460], b: [2690, 5460] }], tobira: [{ p: 0, t: 1200 }, { p: 1, t: 600 }], akari: [{ k: "down", x: 1800, y: 3000 }], heya: [{ x: 1800, y: 3000, name: "LDK" }, { x: 5400, y: 1300, name: "洋室" }, { x: 5000, y: 3300, name: "寝室" }, { x: 7000, y: 350, name: "物入" }] } }
];
const MUKI = [{ n: "描き始めの角を変える", m: { hajime: 2 } }, { n: "反時計回りに描く", m: { gyaku: true } }, { n: "鏡に映す", m: { kagami: true } }, { n: "180°回す", m: { r: 180 } }, { n: "上下を鏡に映す", m: { kagami: true, r: 180 } }];
/* 向きで変わってよい字（左右・方角・吊元）を消して比べる */
const nrm = s => String(s).replace(/(右|左|上|下)側|(北|南|東|西)(側|向き)?|右吊元|左吊元|[右左]開き|（[RL]）/g, "◇");
const sig = M => M.err ? ["ERR " + M.err] : M.rows.filter(r => !r.chui).map(r => [nrm(r.koji), nrm(r.name), r.qty, Math.round(+r.genka || 0)].join("｜")).sort();
const sa = (A, B) => { const a = sig(A), b = sig(B), ma = new Map(), out = []; a.forEach(x => ma.set(x, (ma.get(x) || 0) + 1)); b.forEach(x => { if (ma.get(x)) ma.set(x, ma.get(x) - 1); else out.push("増 " + x.split("｜").slice(1, 3).join(" ")); }); ma.forEach((n, x) => { for (let i = 0; i < n; i++) out.push("減 " + x.split("｜").slice(1, 3).join(" ")); }); return out; };
async function mitsu(h) {
  const tm = () => h.page.evaluate(() => { try { return MIMAWARI.mitsumori(); } catch (e) { return { err: String((e && e.message) || e).slice(0, 120), rows: [] }; } });
  let prev = await tm();
  for (let i = 0; i < 5; i++) { await waitIdle(h, 1000, 15000); await sleep(300); const cur = await tm(); if (JSON.stringify(sig(cur)) === JSON.stringify(sig(prev))) return cur; prev = cur; }
  return prev;
}
async function hiraku(br, base, rec, map, all) { const h = await openIe(br, base, rec, { map, seed: 777 }); h.phase = "開く"; await boot(h, base); return h; }
const kakuretaYose = (h, all, name) => { for (const [k, o] of h.kakureta) { const g = all.get(k) || { n: 0, max: 0, ie: new Set(), phases: new Set() }; g.n += o.n; g.max = Math.max(g.max, o.n); g.ie.add(name); o.phases.forEach(p => g.phases.add(p)); all.set(k, g); } };

/* 1つの台本：元の家と、向きを変えた家を比べる。undo＝戻す・進めるも試す */
export async function hitotsu(br, base, map, K, allKak, item, muki, opt = {}) {
  const rec0 = D.kiroku(item.d, {}), name = item.name;
  const h0 = await hiraku(br, base, rec0, map);
  let M0, bad = [];
  try {
    h0.phase = "見積"; M0 = await mitsu(h0);
    if (M0.err) { bad.push("見積が数えられない：" + M0.err); K.add(AMI, "shiraseru", "kata|err|" + M0.err.replace(/\d+/g, "#").slice(0, 50), `${name}：見積が数えられない（${M0.err}）`, "", "kataerr|" + M0.err.replace(/\d+/g, "#").slice(0, 50)); }
    h0.perr.forEach(e => K.add(AMI, "shiraseru", "kata|perr|" + e.m.replace(/\d+/g, "#").slice(0, 60), `${name}：エラーで止まった（${e.phase}）：${e.m}`, "", "kataperr|" + e.m.replace(/\d+/g, "#").slice(0, 60)));
    /* CAD-1208：大工の決まり・骨組みのつながり（新築の台本の家・くじの家） */
    if (opt.daiku && !M0.err && item.d.mode === "zo") { try { h0.phase = "大工の決まり"; const dk = await A8.atsume(h0), C = await h0.page.evaluate(() => { try { return MIMAWARI.chui(); } catch (e) { return []; } }); A8.mikata(dk, { M1: M0, C }, { key: "dh:" + name, name }, K, { kiroku: !!opt.daikuKiroku }); } catch (e) { K.add("大工の決まり", "kiroku", "Dx|" + name, `${name}：大工の決まりの網が動かない（${String(e.message).slice(0, 80)}）`, ""); } }
    /* E5 戻す・進める（明かりを1つ足して） */
    if (opt.undo && !M0.err) {
      h0.phase = "戻す";
      const p0 = rec0.roomNames[0] ? rec0.roomNames[0].p : [1000, 1000];
      await h0.page.evaluate(([x, y]) => MIMAWARI.akariTasu(x, y), [p0[0] + 300, p0[1] + 300]);
      const M1 = await mitsu(h0);
      const d1 = sa(M0, M1);
      if (!d1.length) K.add(AMI, "kiroku", "E5|tasu|" + name, `${name}：明かりを1つ足しても見積が変わらない`, "");
      else { const ng = d1.filter(x => !/照明|ダウンライト|シーリング|器具|配線|電線|回路|スイッチ|諸経費|分電盤|通線|電気/.test(x)); if (ng.length) K.add(AMI, "shiraseru", "M6|" + name + "|" + ng[0].replace(/\d+/g, "#").slice(0, 40), `${name}：明かりを1つ足したら、関係ない行まで変わった：${ng.slice(0, 3).join("／")}`, "", "M6|" + ng[0].replace(/[\d.]+/g, "#").slice(0, 40)); }
      const u = await h0.page.evaluate(() => MIMAWARI.modosu());
      const M2 = await mitsu(h0);
      if (!u) K.add(AMI, "kiroku", "E5|nobtn|" + name, `${name}：［戻す］のボタンが押せない（見つからない）`, "");
      else if (sa(M0, M2).length) K.add(AMI, "shiraseru", "E5|undo|" + name, `${name}：戻しても元の見積に戻らない：${sa(M0, M2).slice(0, 3).join("／")}`, "", "E5undo");
      else { const r2 = await h0.page.evaluate(() => MIMAWARI.susumeru()); const M3 = await mitsu(h0); if (r2 && sa(M1, M3).length) K.add(AMI, "shiraseru", "E5|redo|" + name, `${name}：戻して進めると、足した後の見積にならない：${sa(M1, M3).slice(0, 3).join("／")}`, "", "E5redo"); }
    }
  } finally { kakuretaYose(h0, allKak, name); await h0.close(); }
  if (!M0 || M0.err) return { bad: bad.length };
  for (const mk of muki) {
    const h = await hiraku(br, base, D.kiroku(item.d, mk.m), map);
    try {
      h.phase = "見積"; const M = await mitsu(h); const d = sa(M0, M);
      if (d.length) K.add(AMI, "shiraseru", "M" + (item.d.mode === "zo" ? "zo" : "rf") + "|" + mk.n + "|" + name, `${name}：${mk.n}と見積が変わる：${d.slice(0, 4).join("／")}${d.length > 4 ? `ほか${d.length - 4}` : ""}`, "", "M|" + mk.n + "|" + d[0].replace(/[\d.,]+/g, "#").slice(0, 40));
      h.perr.forEach(e => K.add(AMI, "shiraseru", "kata|perr|" + e.m.replace(/\d+/g, "#").slice(0, 60), `${name}（${mk.n}）：エラーで止まった：${e.m}`, "", "kataperr|" + e.m.replace(/\d+/g, "#").slice(0, 60)));
      if (d.length) bad.push(mk.n);   /* CAD-1198：新築も、向きで見積が変わったら「だめ」（前は借金 Mzo にしていた。直したので、内装と同じに扱う） */
    } finally { kakuretaYose(h, allKak, name + "（" + mk.n + "）"); await h.close(); }
  }
  return { bad: bad.length, M0 };
}
/* 途中の家：台本を1手ずつ（外形だけ → 間仕切り → 窓とドア → 全部）。落ちないか・見積が数えられるか */
export async function tochu(br, base, map, K, allKak, item) {
  const d = item.d, steps = [["外形だけ", { soto: d.soto }], ["間仕切りまで", { soto: d.soto, shikiri: d.shikiri }], ["窓とドアまで", { soto: d.soto, shikiri: d.shikiri, mado: d.mado, tobira: d.tobira }]];
  for (const [n, part] of steps) {
    const h = await hiraku(br, base, D.kiroku(Object.assign({ mode: d.mode, heya: d.heya, shiage: d.shiage }, part), {}), map);
    try { h.phase = "見積"; const M = await mitsu(h); if (M.err) K.add(AMI, "shiraseru", "tochu|" + n + "|" + M.err.replace(/\d+/g, "#").slice(0, 50), `${item.name}を${n}描いた所で、見積が数えられない（${M.err}）`, "", "tochu|" + M.err.replace(/\d+/g, "#").slice(0, 50));
      h.perr.forEach(e => K.add(AMI, "shiraseru", "tochu|perr|" + e.m.replace(/\d+/g, "#").slice(0, 60), `${item.name}を${n}描いた所で、エラーで止まった：${e.m}`, "", "tochuperr|" + e.m.replace(/\d+/g, "#").slice(0, 60)));
    } finally { kakuretaYose(h, allKak, item.name + "（" + n + "）"); await h.close(); }
  }
}
/* 作り物の家：くじで台本を作る。だめな家は小さくして ie/ に残す */
export async function kuji(br, base, map, K, allKak, { kazu, seed0, made }) {
  let n = 0, dame = 0;
  for (let i = 0; i < kazu && Date.now() < made; i++) {
    const seed = seed0 + i, d = D.kuji(seed), item = { name: `くじの家 #${seed}`, d };
    const K1 = { L: [], add(...a) { this.L.push(a); K.add(...a); }, note: t => K.note(t) };
    const muki = [MUKI[seed % MUKI.length]];
    const r = await hitotsu(br, base, map, K1, allKak, item, muki, { daiku: true, daikuKiroku: true });   /* くじの家の大工の決まりは「記録だけ」から */
    n++;
    if (r.bad) { dame++; await chiisaku(br, base, map, item, muki, K); }
  }
  return { n, dame };
}
async function chiisaku(br, base, map, item, muki, K) {
  let d = item.d;
  for (let round = 0; round < 6; round++) {
    let better = null;
    for (const c of D.herasu(d)) { const K2 = { L: [], add(...a) { this.L.push(a); }, note() {} }; const r = await hitotsu(br, base, map, K2, new Map(), { name: item.name, d: c }, muki, {}); if (r.bad) { better = c; break; } }
    if (!better) break; d = better;
  }
  const f = path.join(TEST, "ie", "daihon", `kuji-${item.d.seed}.json`);
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify({ name: item.name + "（小さくした）", d, muki: muki.map(m => m.n) }, null, 1));
  K.note(`${item.name} でだめが出たので、小さくして test/ie/daihon/kuji-${item.d.seed}.json に残した（GitHub の回の分は、枝 mimawari の daihon/ に持ち越して、直るまで毎回見張る。直す時は、その台本を test/ie/daihon/ に入れてコミットする）`);
}
export function nokoshita() {
  const dir = path.join(TEST, "ie", "daihon"); if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith(".json")).map(f => { try { const j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); return { file: f, name: j.name, d: j.d, muki: MUKI.filter(m => (j.muki || []).includes(m.n)), daiku: !!j.daiku }; } catch (e) { return null; } }).filter(Boolean);
}
/* CAD-1224：GitHub の回（毎晩・公開の後）で見つけた「だめな台本」は、その回の作業場に書かれるだけで、置き場（main）には残らなかった
   ＝「次からずっと見張る」になっておらず、次の晩には くじの種が変わって、知らせが消えていた（12/27 のくじの家 #20813028。12/28 の結果には出ていない）。
   ・modosu：前の回が枝 mimawari の daihon/ に持ち越した台本を、test/ie/daihon/ に戻す（置き場にある物は上書きしない）
   ・mochikosu：置き場に無い台本のうち、今回も だめ だった物（と、今回 新しく見つけた物）を out/daihon/ に置く → 枝 mimawari に乗って、次の回へ。
     直っていた物は持ち越さない（直した人が台本をコミットしていれば、置き場の物としてずっと見張る） */
export function modosu(git) {
  const dir = path.join(TEST, "ie", "daihon"), got = [];
  const ls = git("ls-tree", "--name-only", "origin/mimawari", "daihon/"); if (!ls) return got;
  ls.split("\n").map(s => s.trim()).filter(s => /^daihon\/[\w.-]+\.json$/.test(s)).forEach(f => {
    const to = path.join(dir, path.basename(f)); if (fs.existsSync(to)) return;
    const body = git("show", "origin/mimawari:" + f); try { JSON.parse(body); } catch (e) { return; }
    fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(to, body + "\n"); got.push(path.basename(f));
  });
  return got;
}
export function mochikosu(git, OUT, items, K) {
  const dir = path.join(TEST, "ie", "daihon"); if (!fs.existsSync(dir)) return [];
  const aru = new Set(git("ls-files", "test/ie/daihon").split("\n").map(s => path.basename(s.trim())).filter(Boolean)), out = [];
  fs.readdirSync(dir).filter(f => f.endsWith(".json") && !aru.has(f)).forEach(f => {
    const it = (items || []).find(x => x.file === f);
    if (it && it.r && !it.r.bad) { K.note(`${it.name}：直っていたので、持ち越しをやめた（ずっと見張るなら、枝 mimawari の前の回の daihon/${f} を test/ie/daihon/ に入れてコミットする）`); return; }
    fs.mkdirSync(path.join(OUT, "daihon"), { recursive: true }); fs.copyFileSync(path.join(dir, f), path.join(OUT, "daihon", f)); out.push(f);
  });
  if (out.length) K.note(`置き場に無い「だめな台本」${out.length}つを、枝 mimawari の daihon/ に持ち越した（${out.join("・")}）：直るまで毎回見張る`);
  return out;
}
export { MUKI };
