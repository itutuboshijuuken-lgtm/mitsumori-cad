// 網0　データ（じゅうちゃんのカタログ）（設計 §6 網0）：アプリの読み方に合っているか
import fs from "node:fs";
import path from "node:path";

const AMI = "データ";
const PRICE = /^(price|teika|packPrice|basePrice|定価)$/;
export function run(dataDir, K) {
  const C = path.join(dataDir, "catalog"); let I;
  try { I = JSON.parse(fs.readFileSync(path.join(C, "index.json"), "utf8")); } catch (e) { K.add(AMI, "tomeru", "data|index", "カタログの index.json が読めない：" + String(e.message).slice(0, 100)); return { n: 0 }; }
  if (!Array.isArray(I)) { K.add(AMI, "tomeru", "data|index2", "カタログの index.json が一覧の形でない"); return { n: 0 }; }
  const seenFile = new Set(); let n = 0;
  I.forEach((e, i) => {
    const nm = e && (e.file || `${i}番目`);
    if (!e || !e.file || !e.group || !e.maker) return K.add(AMI, "shiraseru", "idx|" + nm, `index.json の ${nm}：file・group・maker のどれかが無い`);
    if (seenFile.has(e.file)) K.add(AMI, "kiroku", "dup|" + e.file, `index.json に同じファイルが2回：${e.file}`); seenFile.add(e.file);
    let d; const fp = path.join(C, e.file);
    if (!fs.existsSync(fp)) return K.add(AMI, "shiraseru", "nai|" + e.file, `index.json にあるのにファイルが無い：${e.file}（アプリで選べない）`);
    try { d = JSON.parse(fs.readFileSync(fp, "utf8")); } catch (x) { return K.add(AMI, "shiraseru", "parse|" + e.file, `ファイルが読めない（JSON の形が壊れている）：${e.file}`); }
    n++;
    if (d && d.group && d.group !== e.group) K.add(AMI, "kiroku", "grp|" + e.file, `${e.file}：index.json の group（${e.group}）とファイルの group（${d.group}）が違う`);
    /* 値段：数でない・0・マイナス・同じ品番で値段が違う */
    const bad = [], hb = new Map();
    (function walk(o, p) {
      if (Array.isArray(o)) return o.forEach((x, j) => walk(x, p + "[" + j + "]"));
      if (!o || typeof o !== "object") return;
      for (const [k, v] of Object.entries(o)) {
        if (PRICE.test(k) && v !== null && v !== false) {
          if (typeof v === "string" && !/^\d[\d,]*$/.test(v.trim())) { if (!/オープン|open|問合|要見積/i.test(v)) bad.push(`${p}.${k}＝「${v.slice(0, 12)}」`); }
          else if (typeof v === "number" && (!isFinite(v) || (v < 0 && !/adds|opt|diff|sa|minus/i.test(p)))) bad.push(`${p}.${k}＝${v}`);   /* オプションの差額（adds）はマイナスでよい */
        }
        if (v && typeof v === "object") walk(v, p + "." + k);
      }
      /* 同じ品番でも、ガラス・色・オプションで値段が変わるので、品番の重なりは見ない */
    })(d, "");
    if (bad.length) K.add(AMI, "shiraseru", "price|" + e.file, `${e.file}：値段がおかしい所 ${bad.length}（例：${bad.slice(0, 2).join("／")}）`);
    if (!e.tags) K.add(AMI, "kiroku", "tags|" + e.file, `index.json の ${e.file} に tags（探しやすい入口の言葉）が無い`);
  });
  return { n };
}
