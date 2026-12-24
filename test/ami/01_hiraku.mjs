// 網1　開くか・隠れたエラー（設計 §6 網1）
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, readT } from "../lib/kiso.mjs";
import { KIJUN } from "../lib/kijun.mjs";

const AMI = "開くか";
/* 置き場の点検（ブラウザなし） */
export function okiba(K) {
  try {
    const out = execFileSync("python3", ["tools/build.py", "--check"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    if (!/変わらない/.test(out)) K.add(AMI, "tomeru", "okiba|build", "index.html と部材がずれています（tools/build.py を回していない・index.html を直接直した）：" + out.trim().split("\n").slice(-2).join(" "));
  } catch (e) { K.add(AMI, "tomeru", "okiba|build", "tools/build.py --check が止まりました：" + String(e.stdout || e.message).trim().split("\n").slice(-2).join(" ")); }
  const v1 = (readT(path.join(ROOT, "version.json")).match(/"v"\s*:\s*"([^"]+)"/) || [])[1];
  const v2 = (readT(path.join(ROOT, "src/parts/515_upd855.js")).match(/var V = "([^"]+)"/) || [])[1];
  if (!v1 || v1 !== v2) K.add(AMI, "tomeru", "okiba|ban", `版の番号がそろっていません（version.json ${v1}・515_upd855.js ${v2}）：開いている人のアプリが新しい版に切り替わりません`);
  return v1 || "?";
}
/* 1軒ごと：画面まで届いたエラー・console.error・外への通信 */
export function ie(h, it, K, sotoOk) {
  const P = new Map(); h.perr.forEach(e => P.set(e.m, e));
  P.forEach(e => K.add(AMI, "tomeru", "perr|" + e.m.replace(/\d+/g, "#").slice(0, 100), `エラーで止まった（${e.phase}）：${e.m}`, it.name));
  const C = new Map(); h.cerr.forEach(e => C.set(e.m.replace(/\d+/g, "#").slice(0, 100), e));
  C.forEach((e, k) => K.add(AMI, "kiroku", "cerr|" + k, `console.error（${e.phase}）：${e.m.slice(0, 140)}`, it.name));
  [...h.soto].filter(x => x && !sotoOk.has(x)).forEach(x => K.add(AMI, "shiraseru", "soto|" + x, x === "raw.githubusercontent.com" ? "置き場（raw.githubusercontent.com）から直に読んでいる所がある：置き場を非公開にすると読めなくなる。読み先は window.DATA1212・CAT705_BASE（src/parts/001_base861.js）を使う" : `知らない先へ通信しようとした：${x}`, it.name));
}
/* 全部の家の隠れたエラー（まとめて） → 新しい物は知らせる。控えにある物は借金 */
export function kakureta(all, K, opt) {
  const kf = path.join(KIJUN, "kakureta.txt");
  const base = new Set(readT(kf).split("\n").map(s => s.trim()).filter(s => s && !s.startsWith("#")));
  /* 見逃し帳の「kakureta|鍵」は、借金にも新しいにも数えない（外の道具がわざと投げている物など） */
  /* 1行＝kakureta|部材｜関数｜エラー文｜理由｜日付（鍵の中にも｜があるので、前の3つが鍵） */
  const mi = new Set(readT(path.join(path.dirname(KIJUN), "minogashi.txt")).split("\n").filter(s => s.startsWith("kakureta|")).map(s => s.slice(9).split("｜")).filter(p => p.length >= 4 && p[3].trim()).map(p => p.slice(0, 3).join("｜").trim()));
  for (const k of [...all.keys()]) if (mi.has(k)) all.delete(k);
  let shakkin = 0;
  for (const [key, o] of all) {
    if (base.has(key)) shakkin++;
    else K.add(AMI, opt.atarashiiKyu || "shiraseru", "kakureta|" + key, `新しい隠れたエラー：${key}（${[...o.ie].slice(0, 3).join("・")}${o.ie.size > 3 ? "ほか" : ""}で${o.n}回・${[...o.phases].join("/")}）`);
    if (o.max > 1000) K.add(AMI, "shiraseru", "omoi|" + key, `同じ所で1軒に${o.max}回エラーを投げている＝重さの元：${key}`);
  }
  const naotta = [...base].filter(k => !all.has(k));
  return { shakkin, naotta, base };
}
export function kakuretaKaku(all, head) {
  fs.mkdirSync(KIJUN, { recursive: true });
  const L = [...all.keys()].sort();
  fs.writeFileSync(path.join(KIJUN, "kakureta.txt"), "# 隠れたエラーの控え（借金）：部材｜関数｜エラー文。増やさない・少しずつ減らす。" + (head ? " " + head : "") + "\n" + L.join("\n") + "\n");
  return L.length;
}
