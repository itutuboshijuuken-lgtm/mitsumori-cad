// 基準の家：一覧・個人の情報を抜く（設計 §5）
import fs from "node:fs";
import path from "node:path";
import { TEST, readJ, readT } from "./kiso.mjs";

export const IE = path.join(TEST, "ie");
/* 一覧：[{name, file, kind, hayai}]。hayai＝速い見回りにも入れる */
export function ieList() { return readJ(path.join(IE, "一覧.json"), []); }
export function ieRecord(it) { return it.file ? readJ(path.join(IE, it.file), null) : null; }

/* 抜く物【決めた事。置き場が公開のため】：住所・地図・名前・電話・写真・メモ・会社・送った記録・画面の控え */
const NUKU = new Set(["share722", "est776", "co", "company", "kaisha", "photos", "ph1038", "memo", "memos", "mt1045", "sign", "customer", "kokyaku", "cloud", "upd"]);
/* 地図の場所は、公の場所（宇部市役所）に置き換える（敷地の形はそのまま動かす） */
const KOU = { lat: 33.95145, lon: 131.24679, ad: "山口県宇部市常盤町一丁目7番1号（見回り用の仮の場所）" };
export function kirei(rec, nokosu) {
  const keep = nokosu || new Set(readT(path.join(IE, "nokosu.txt")).split("\n").map(s => s.trim()).filter(s => s && !s.startsWith("#")));
  const out = {}, otoshita = [];
  for (const [k, v] of Object.entries(rec || {})) {
    if (NUKU.has(k)) { otoshita.push(k); continue; }
    if (keep.size && !keep.has(k)) { otoshita.push(k); continue; }
    out[k] = v;
  }
  if (out.genba != null) out.genba = "見回りの家";
  if (out.fukin && typeof out.fukin === "object") {
    const f = out.fukin, dla = KOU.lat - (+f.lat || KOU.lat), dlo = KOU.lon - (+f.lon || KOU.lon);
    out.fukin = Object.assign({}, f, { lat: KOU.lat, lon: KOU.lon, ad: KOU.ad, lot: Array.isArray(f.lot) ? f.lot.map(p => [+(p[0] + dla).toFixed(6), +(p[1] + dlo).toFixed(6)]) : f.lot });
  }
  if (out.pdf && typeof out.pdf === "object") out.pdf = Object.assign({}, out.pdf, { to: "" });
  if (out.haichi && typeof out.haichi === "object") { const h = Object.assign({}, out.haichi); ["ad", "addr", "chiban", "owner", "name", "tel"].forEach(k => { if (k in h) h[k] = ""; }); out.haichi = h; }
  /* 残っていないか最後に見る（電話・住所の形） */
  const s = JSON.stringify(out);
  const ayashii = [];
  if (/0[789]0-?\d{4}-?\d{4}/.test(s)) ayashii.push("電話番号の形");
  if (/[都道府県][^"]{0,12}[市区町村][^"]{0,20}(番地|丁目|\d+-\d+)/.test(s.replace(KOU.ad, ""))) ayashii.push("住所の形");
  if (/data:image\//.test(s)) ayashii.push("写真");
  return { kiroku: out, otoshita, ayashii };
}
