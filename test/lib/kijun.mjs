// 控え（前と同じか）：読む・書く・違いを文にする（設計 §6 網2(a)）
import fs from "node:fs";
import path from "node:path";
import { TEST, readT } from "./kiso.mjs";

export const KIJUN = path.join(TEST, "kijun");
const f = (ie, kind) => path.join(KIJUN, `${ie}.${kind}.txt`);
export const yomuAll = (ie, kind) => { const t = readT(f(ie, kind), null); return t == null ? null : t.split("\n").filter(Boolean); };
export const yomu = (ie, kind) => { const t = readT(f(ie, kind), null); return t == null ? null : t.split("\n").filter(s => s && !s.startsWith("#")); };
export function kaku(ie, kind, lines, head) {
  fs.mkdirSync(KIJUN, { recursive: true });
  fs.writeFileSync(f(ie, kind), (head ? "# " + head + "\n" : "") + lines.join("\n") + "\n");
}
const yen = v => (Math.round(+v || 0)).toLocaleString("ja-JP");

/* 見積の行 → 控えの行 */
export const mitsuLines = M => M.rows.map(r => (r.chui ? "注｜" : "") + [r.koji, r.name, r.chui ? "" : r.spec, r.qty].join("｜"));
export const kinLines = (M, sha) => ["#data " + sha, "合計｜" + Math.round(M.genka) + "｜" + Math.round(M.mitsu)].concat(M.rows.filter(r => !r.chui).map(r => [r.koji, r.name, Math.round(+r.genka || 0)].join("｜")));
export const chuiLines = C => C.map(o => o.lv + "｜" + o.t.replace(/\d+(\.\d+)?/g, "#"));
export const kamiLines = K => K.map(s => [s.no, s.name, s.ok ? "○" : "×"].join("｜"));
export const kamiKazu = K => K.map(s => [s.no, s.sen, s.ji].join("｜"));

/* 行どうしを、工事｜名前で突き合わせる（同じ名前が何行もある時は出た順） */
function tsukiawase(A, B, keyOf) {
  const used = new Set(), pairs = [], kieta = [];
  A.forEach(a => { const k = keyOf(a); const j = B.findIndex((b, i) => !used.has(i) && keyOf(b) === k); if (j < 0) kieta.push(a); else { used.add(j); pairs.push([a, B[j]]); } });
  const fueta = B.filter((b, i) => !used.has(i));
  return { pairs, kieta, fueta };
}
/* 見積の数量の違い（控えの行・今の行） → {kawari:[文], n} */
export function mitsuSa(old, now) {
  const sp = s => { const p = s.split("｜"); const chui = p[0] === "注"; if (chui) p.shift(); return { chui, koji: p[0], name: p[1], spec: p[2] || "", qty: p[3] || "", s }; };
  const A = old.map(sp).filter(r => !r.chui), B = now.map(sp).filter(r => !r.chui);
  const { pairs, kieta, fueta } = tsukiawase(A, B, r => r.koji + "｜" + r.name);
  const out = [];
  pairs.forEach(([a, b]) => { if (a.qty !== b.qty) out.push(`${b.name} ${a.qty || "（なし）"}→${b.qty || "（なし）"}`); else if (a.spec !== b.spec) out.push(`${b.name} の仕様の字（${a.spec.slice(0, 24)}→${b.spec.slice(0, 24)}）`); });
  kieta.forEach(a => out.push(`${a.name}${a.qty ? " " + a.qty : ""} の行が消えた`));
  fueta.forEach(b => out.push(`${b.name}${b.qty ? " " + b.qty : ""} の行が増えた`));
  const nc = (L, c) => L.filter(r => r.chui).length;
  return { kawari: out, chuiSa: old.map(sp).filter(r => r.chui).length !== now.map(sp).filter(r => r.chui).length };
}
/* 金額の違い */
export function kinSa(old, now) {
  const sha0 = (old.find(s => s.startsWith("#data ")) || "").slice(6), body = L => L.filter(s => !s.startsWith("#"));
  const A = body(old), B = body(now);
  const g = L => { const t = (L.find(s => s.startsWith("合計｜")) || "合計｜0｜0").split("｜"); return { genka: +t[1], mitsu: +t[2] }; };
  const ga = g(A), gb = g(B);
  const rows = L => L.filter(s => !s.startsWith("合計｜")).map(s => { const p = s.split("｜"); return { koji: p[0], name: p[1], c: +p[2] }; });
  const { pairs, kieta, fueta } = tsukiawase(rows(A), rows(B), r => r.koji + "｜" + r.name);
  const ugoita = pairs.filter(([a, b]) => Math.abs(a.c - b.c) >= 1).map(([a, b]) => `${b.name} ${yen(b.c - a.c)}円`);
  return { sha0, genkaSa: gb.genka - ga.genka, mitsuSa: gb.mitsu - ga.mitsu, ugoita, kieta: kieta.length, fueta: fueta.length, gokei: `合計 ${gb.mitsu - ga.mitsu >= 0 ? "+" : ""}${yen(gb.mitsu - ga.mitsu)}円（税抜の売値）` };
}
/* 同じ鍵の集まりどうし（注意の一覧・紙の一覧など）：増えた・減った */
export function shugo(old, now) {
  const cnt = L => { const m = new Map(); L.forEach(s => m.set(s, (m.get(s) || 0) + 1)); return m; };
  const A = cnt(old), B = cnt(now), fueta = [], hetta = [];
  B.forEach((n, k) => { const d = n - (A.get(k) || 0); for (let i = 0; i < d; i++) fueta.push(k); });
  A.forEach((n, k) => { const d = n - (B.get(k) || 0); for (let i = 0; i < d; i++) hetta.push(k); });
  return { fueta, hetta };
}
export { yen };
