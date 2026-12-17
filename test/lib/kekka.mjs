// 結果：見つけた物を、日本語の1枚に（設計 §8）
import fs from "node:fs";
import path from "node:path";
import { TEST, OUT, readT, readJ } from "./kiso.mjs";

export const KYU = { tomeru: "止める級", shiraseru: "知らせる", kiroku: "記録だけ" };
const ORDER = { tomeru: 0, shiraseru: 1, kiroku: 2 };
/* 見つけた物：{ami, kyu, key, t, ie?} */
export class Kekka {
  constructor() { this.L = []; this.meta = {}; this.memo = []; }
  add(ami, kyu, key, t, ie, grp) { this.L.push({ ami, kyu, key, t: String(t).slice(0, 400), ie: ie || "", grp: grp || "" }); }
  note(t) { this.memo.push(t); }
}
/* 見逃し帳：鍵｜理由｜日付（理由の無い行は無効） */
export function minogashi() {
  const L = [];
  readT(path.join(TEST, "minogashi.txt")).split("\n").forEach(s => { s = s.trim(); if (!s || s.startsWith("#")) return; const [k, r, d] = s.split("｜"); if (k && r && r.trim()) L.push({ k: k.trim(), r: r.trim(), d: (d || "").trim() }); });
  return L;
}
/* 借金帳：前からある不具合（見回りを作る前からあった物）。1行＝鍵｜メモ。直したら行を消す */
export function shakkinCho() {
  const L = [];
  readT(path.join(TEST, "kijun", "shakkin.txt")).split("\n").forEach(s => { s = s.trim(); if (!s || s.startsWith("#")) return; const [k, r] = s.split("｜"); if (k) L.push({ k: k.trim(), r: (r || "").trim() }); });
  return L;
}
const hit = (L, key) => L.some(m => key === m.k || (m.k.endsWith("*") && key.startsWith(m.k.slice(0, -1))));
export function hoka(K) {
  const mi = minogashi(), sk = shakkinCho(), out = [], hide = [], shakkin = [];
  for (const f of K.L) { if (hit(mi, f.key)) hide.push(f); else if (hit(sk, f.key)) shakkin.push(f); else out.push(f); }
  out.sort((a, b) => ORDER[a.kyu] - ORDER[b.kyu]);
  return { out, hide, shakkin };
}
/* 前の回の結果と比べて「新しい／続いている（何日目）／直った」 */
export function tsuika(out, prev) {
  const P = new Map(((prev && prev.L) || []).map(f => [f.key, f]));
  const now = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });
  out.forEach(f => { const p = P.get(f.key); f.hajime = p ? (p.hajime || now) : now; f.atarashii = !p; });
  const naotta = [...P.values()].filter(p => !out.some(f => f.key === p.key) && p.kyu !== "kiroku");
  return naotta;
}
export function kaku(K, meta) {
  fs.mkdirSync(OUT, { recursive: true });
  const prev = readJ(path.join(OUT, "kekka.json"), null);
  const { out: out0, hide, shakkin } = hoka(K);
  /* 同じ元（grp）の物は1行にまとめる：「…（ほか N軒）」 */
  const out = [], G = new Map();
  out0.forEach(f => { if (!f.grp) return out.push(f); const g = G.get(f.grp); if (!g) { const c = Object.assign({}, f, { ies: [f.ie] }); G.set(f.grp, c); out.push(c); } else if (!g.ies.includes(f.ie)) g.ies.push(f.ie); });
  out.forEach(f => { if (f.ies && f.ies.length > 1) { f.t = f.t + `（${f.ies.length}軒：${f.ies.slice(0, 3).join("・")}${f.ies.length > 3 ? "ほか" : ""}）`; f.ie = ""; f.key = "grp|" + f.grp; } });
  meta.shakkinFu = shakkin.length;
  const naotta = tsuika(out, prev);
  const n = { tomeru: 0, shiraseru: 0, kiroku: 0 }; out.forEach(f => n[f.kyu]++);
  const head = `見回り ${meta.hi}（${meta.ban}・${meta.shurui}・${meta.byo}秒）　${KYU.tomeru} ${n.tomeru}／${KYU.shiraseru} ${n.shiraseru}／${KYU.kiroku} ${n.kiroku}`;
  const line2 = `借金：隠れたエラー ${meta.shakkin}か所` + (meta.shakkinMae != null ? `（前の回 ${meta.shakkinMae}）` : "") + `・前からある不具合 ${shakkin.length}件` + (meta.shukei ? `　この7日：${meta.shukei}` : "");
  let md = head + "\n" + line2 + "\n";
  if (out.length || naotta.length) {
    md += "\n";
    out.filter(f => f.kyu !== "kiroku").forEach((f, i) => { md += `${i + 1}.【${f.ami}】${f.kyu === "tomeru" ? "［止める級］" : ""}${f.ie ? f.ie + "：" : ""}${f.t}${f.atarashii ? "（新しい）" : `（${f.hajime} から）`}\n`; });
    if (naotta.length) md += `\n直った：` + naotta.slice(0, 8).map(f => `【${f.ami}】${(f.ie ? f.ie + "：" : "") + f.t.slice(0, 50)}`).join("／") + "\n";
    const kr = out.filter(f => f.kyu === "kiroku");
    if (kr.length) { md += `\n記録だけ（${kr.length}）\n`; kr.slice(0, 30).forEach(f => { md += `- 【${f.ami}】${f.ie ? f.ie + "：" : ""}${f.t}\n`; }); }
  }
  if (shakkin.length) { md += `\n借金（前からある不具合・直したら test/kijun/shakkin.txt から消す）\n`; shakkin.forEach(f => { md += `- 【${f.ami}】${f.ie ? f.ie + "：" : ""}${f.t.slice(0, 160)}\n`; }); }
  if (hide.length) md += `\n見逃し帳で出さなかった物：${hide.length}\n`;
  if (K.memo.length) md += "\n" + K.memo.map(s => "- " + s).join("\n") + "\n";
  fs.writeFileSync(path.join(OUT, "kekka.md"), md);
  fs.writeFileSync(path.join(OUT, "kekka.json"), JSON.stringify({ meta, n, L: out, naotta: naotta.map(f => f.key) }, null, 1));
  return { md, n, out, head };
}
