#!/usr/bin/env node
// 見回り（CAD-1193 Opus 12/18。設計 test/見回りの設計.md）
// 使い方：
//   node test/mimawari.mjs                    速い見回り（公開の前）。きれいなら1行
//   node test/mimawari.mjs --all              全部の網
//   node test/mimawari.mjs --kijun "理由"     控えを作り直す（出た文をコミットの「見積の差：」に）
//   node test/mimawari.mjs --ie <ファイル>    その家だけ（［おかしい］の報告もこれで）
//   node test/mimawari.mjs --ie-ireru <ファイル> <名前> [種類]   家を基準の家に入れる（個人の情報を抜く）
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { ROOT, TEST, OUT, readJ, readT, git, loadPlaywright, chromePath, startServer, scriptMap, openIe, boot, dataSha, FONT_ENV } from "./lib/kiso.mjs";
import { ieList, ieRecord, kirei, IE } from "./lib/ie.mjs";
import { Kekka, kaku } from "./lib/kekka.mjs";
import * as A1 from "./ami/01_hiraku.mjs";
import * as A2 from "./ami/02_suuji.mjs";
import * as A3 from "./ami/03_kami.mjs";
import * as A0 from "./ami/00_data.mjs";
import * as A2b from "./ami/02b_kimari.mjs";
import * as A4 from "./ami/04_rittai.mjs";
import * as A5 from "./ami/05_kata.mjs";
import * as A6 from "./ami/06_gamen.mjs";
import * as A7 from "./ami/07_e.mjs";
import * as A8 from "./ami/08_daiku.mjs";
import * as A9 from "./ami/09_nedan.mjs";
import * as A10 from "./ami/10_yomitori.mjs";
import { dataDir } from "./lib/kiso.mjs";

const argv = process.argv.slice(2);
const has = k => argv.includes(k);
const val = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const CI = !!process.env.CI || has("--ci");
const t0 = Date.now();

/* ---------- 家を入れる ---------- */
if (has("--ie-ireru")) {
  const [, file, name, kind] = argv.slice(argv.indexOf("--ie-ireru"));
  let rec = readJ(file, null);
  if (rec && rec.kiroku) rec = rec.kiroku;   /* ［おかしい］の報告ファイル */
  if (!rec || typeof rec !== "object") { console.log("家の記録が読めません：" + file); process.exit(2); }
  const { kiroku, otoshita, ayashii } = kirei(rec);
  const key = (name || "ie").replace(/[^\w-]/g, "") || ("ie" + Date.now().toString(36));
  const L = ieList(), k2 = L.some(x => x.key === key) ? key + Date.now().toString(36).slice(-3) : key;
  fs.writeFileSync(path.join(IE, k2 + ".json"), JSON.stringify(kiroku));
  L.push({ key: k2, name: name || k2, file: k2 + ".json", kind: kind || "", hayai: false });
  fs.writeFileSync(path.join(IE, "一覧.json"), JSON.stringify(L, null, 1) + "\n");
  console.log(`入れた：${k2}（抜いた項目 ${otoshita.join("・") || "なし"}）` + (ayashii.length ? `　⚠ まだ残っているかも：${ayashii.join("・")}（手で確かめる）` : ""));
  process.exit(0);
}

/* ---------- 見回り ---------- */
const ALL = has("--all"), KIJUN = has("--kijun"), RIYU = val("--kijun") || "";
let houses = ieList();
const only = val("--ie");
if (only) {
  if (fs.existsSync(only)) { let r = readJ(only, {}); if (r.kiroku) r = r.kiroku; houses = [{ key: "_tsuika", name: path.basename(only), rec: r, hayai: true }]; }
  else houses = houses.filter(x => x.key === only || x.name === only);
} else if (!ALL && !KIJUN) houses = houses.filter(x => x.hayai !== false);

/* 直した部材に関係する網（test/kankei.json）。--all・--kijun は全部 */
const kankei = readJ(path.join(TEST, "kankei.json"), {});
const changed = (process.env.MIMAWARI_DIFF != null ? process.env.MIMAWARI_DIFF : git("diff", "--name-only", "origin/main") + "\n" + git("diff", "--name-only", "HEAD~1", "HEAD")).split(/\s+/).filter(Boolean);
const AMI_ON = new Set((val("--ami") || "").split(",").filter(Boolean));
if (ALL || KIJUN) ["kami", "rittai", "gamen"].forEach(a => AMI_ON.add(a));
else for (const [re, nets] of Object.entries(kankei)) { if (re.startsWith("_")) continue; const R = new RegExp(re); if (changed.some(f => /^src\//.test(f) && R.test(f))) nets.forEach(n => AMI_ON.add(n)); }
const K = new Kekka();
const ban = A1.okiba(K);
const dataN = A0.run(dataDir(), K).n;
const sha = dataSha();
const sotoOk = new Set(readT(path.join(TEST, "soto.txt")).split("\n").map(s => s.trim()).filter(s => s && !s.startsWith("#")));
const html = readT(path.join(ROOT, "index.html"));
const map = scriptMap(html);
const S = await startServer(ROOT);
const pw = loadPlaywright();
const browser = await pw.chromium.launch({ executablePath: chromePath(), env: FONT_ENV, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const allKak = new Map(), kijunBun = [], jikan = [], rittaiMemo = [], botan = new Set(), NOKOSHITA = [];
const PREV = readJ(path.join(OUT, "kekka.json"), {}), PM = PREV.meta || {}, ENV = { kasanari: Object.assign({}, PM.kasanari || {}), zumen: Object.assign({}, PM.zumen || {}), ryo: Object.assign({}, PM.ryo || {}) };
const ROBOT = val("--robot-ie") ? val("--robot-ie").split(",") : ALL ? ["kakunin", "mihon-rf", "rf-2heya"] : ["kakunin"];

/* もう1回り（WebKit＝iPhone に近いブラウザ・配る形＝縮めた完成品）：見積・紙の一覧が控えと同じか、エラーで止まらないか */
async function hitoieKarui(it, P) {
  const rec = it.rec || it.kiroku || ieRecord(it), ie = it.name + "（" + P.label + "）";
  let h;
  try { h = await openIe(P.browser, P.base, rec, { kakureta: false, seed: 777 }); }
  catch (e) { K.add(P.label, "kiroku", "open" + P.label + "|" + it.key, `${P.label}で開けない：${String(e.message).split("\n")[0].slice(0, 120)}`, ie); return; }
  try {
    h.phase = "開く"; await boot(h, P.base);
    const a = await A2.atsume(h, P.base); const L = await A3.atsume(h, {});
    const it2 = Object.assign({}, it, { name: ie });
    h.perr.forEach(e => K.add(P.label, "tomeru", "perr" + P.label + "|" + e.m.replace(/\d+/g, "#").slice(0, 80), `エラーで止まった（${e.phase}）：${e.m}`, ie));
    A2.kimari(a, it2, K); A2.kijun(a, it2, K, sha); A3.mikata(L, it2, K);
  } catch (e) { K.add(P.label, "tomeru", "ochita" + P.label + "|" + it.key, `見回りの途中で止まった（${h.phase}）：${String(e.message).split("\n")[0].slice(0, 160)}`, ie); }
  finally { await h.close().catch(() => {}); }
}
async function hitoie(it) {
  const rec = it.rec || it.kiroku || ieRecord(it);
  const h = await openIe(browser, S.base, rec, { map, seed: 777 });
  const ts = Date.now();
  try {
    h.phase = "開く";
    await boot(h, S.base);
    const Z = /^kara/.test(it.key) ? null : await A6.zumen(h).catch(() => null);
    const a = await A2.atsume(h, S.base);
    const mono = await A2b.atsume(h);
    const DK = /^kara/.test(it.key) ? null : await A8.atsume(h).catch(() => null);   /* 網6：大工の決まり・骨組みのつながり（CAD-1208） */
    const L = await A3.atsume(h, { kuwashiku: AMI_ON.has("kami") });
    const R4 = AMI_ON.has("rittai") && !/^kara/.test(it.key) ? await A4.atsume(h) : null;
    const OF = DK ? await A8.oufuku(h).catch(() => null) : null;   /* 階を切り替えて戻す（家を変えるので、集め終わってから） */
    const ND = /^kara/.test(it.key) ? null : await A9.atsume(h, it.key === "kakunin").catch(e => ({ ugokuErr: String(e.message).slice(0, 100) }));   /* 網2(c)：壁・天井・床の商品の値段（CAD-1212） */
    h.phase = "おわり";
    A1.ie(h, it, K, sotoOk);
    A2.kimari(a, it, K);
    A2b.mikata(a, mono, it, K);
    A9.mikata(ND, a, it, K);
    if (DK) A8.mikata(DK, Object.assign({}, a, { kami: A3.listOf(L) }), it, K);   /* kami＝図面集の一覧（D20：紙の小屋伏図＝立体・見積） */
    if (OF) A8.oufukuMikata(OF, it, K, a);
    A3.mikata(L, it, K, { ci: CI, prev: PM.kasanari && PM.kasanari[it.key] });
    if (AMI_ON.has("kami")) ENV.kasanari[it.key] = A3.kazuOf(L);
    if (KIJUN) { const b1 = A2.kijunKaku(a, it, sha, RIYU), b2 = A3.kijunKaku(L, it); [b1, b2].filter(Boolean).forEach(b => kijunBun.push(b)); if (R4) A4.kijunKaku(R4, it); }
    else { A2.kijun(a, it, K, sha); if (R4) A4.mikata(R4, it, K, { ci: CI, prev: PM.ryo && PM.ryo[it.key] }); }
    if (R4 && R4.ryo) ENV.ryo[it.key] = R4.ryo;
    if (Z) { if (KIJUN) A6.kijunKaku(it, Z); else A6.zumenMikata(it, Z, K, { ci: CI, prev: PM.zumen ? PM.zumen[it.key] : null }); ENV.zumen[it.key] = Z.n + "｜" + Z.ji + "｜" + A6.ZUMEN_SHIRUSHI; }
    if (AMI_ON.has("gamen") && !KIJUN && ROBOT.includes(it.key)) { const rb = await A6.robot(h, it, K, (ALL || val("--robot")) ? { maxKai: +(val("--robot") || 150), made: Date.now() + (+(val("--robot-fun") || 4)) * 60000, botan, fukasa: +(val("--fukasa") || 3) } : { maxKai: 30, made: Date.now() + 90000, botan }); rittaiMemo.push(`${it.name}：ロボットが ${rb.kai}回押した（画面 ${rb.gamen}）`); }
    if (R4 && !R4.err) rittaiMemo.push(`${it.name}：部屋 ${R4.heya.length}・透け ${R4.more.length}本・抜け ${R4.nuke.length}・二重 ${R4.niju.length}`);
  } catch (e) {
    K.add("開くか", "tomeru", "ochita|" + it.key + "|" + String(e.message).split("\n")[0].replace(/\d+/g, "#").slice(0, 80), `見回りの途中で止まった（${h.phase}）：${String(e.message).split("\n")[0].slice(0, 160)}`, it.name);
  } finally {
    for (const [k, o] of h.kakureta) { const g = allKak.get(k) || { n: 0, max: 0, ie: new Set(), phases: new Set() }; g.n += o.n; g.max = Math.max(g.max, o.n); g.ie.add(it.name); o.phases.forEach(p => g.phases.add(p)); allKak.set(k, g); }
    jikan.push(`${it.name} ${Math.round((Date.now() - ts) / 1000)}秒`);
    await h.close();
  }
}
/* 2軒ずつ並べて回す */
const q = houses.slice(); const workers = [];
for (let w = 0; w < Math.min(+(val("--heiretsu") || 2), q.length); w++) workers.push((async () => { while (q.length) await hitoie(q.shift()); })());
await Promise.all(workers);
/* 台本の家：向きを変えても同じ・戻す進める（速い＝決まった台本1つ×鏡、全部＝2つ×4つの向き＋途中の家＋くじ） */
if (!only && !has("--kata-nashi")) {
  const tk = Date.now(), kataMemo = [];
  const jobs = [];
  if (ALL) { A5.KIMATTA.forEach(it => jobs.push(() => A5.hitotsu(browser, S.base, map, K, allKak, it, A5.MUKI, { undo: true, daiku: true }))); A5.KIMATTA.forEach(it => jobs.push(() => A5.tochu(browser, S.base, map, K, allKak, it))); }
  else { jobs.push(() => A5.hitotsu(browser, S.base, map, K, allKak, A5.KIMATTA[0], [A5.MUKI[2]], { undo: true }));
    jobs.push(() => A5.hitotsu(browser, S.base, map, K, allKak, A5.KIMATTA[1], [A5.MUKI[2]], { daiku: true }));
    jobs.push(() => A5.hitotsu(browser, S.base, map, K, allKak, A5.KIMATTA[2], [], { daiku: true }));
    jobs.push(() => A5.hitotsu(browser, S.base, map, K, allKak, A5.KIMATTA[3], [A5.MUKI[2]], { daiku: true })); }   /* CAD-1217：斜めの外壁の新築も、鏡に映して同じ見積か・大工の決まり */   /* CAD-1208：箱の新築にも大工の決まりの網（向きの試しは無し＝開くのは1回） */   /* CAD-1198：新築も、鏡に映して同じ見積かを毎回見る（L字の新築） */
  jobs.push(() => A10.hitotsu(browser, S.base, K));   /* 網2(d)：図面の写真から作る（CAD-1215） */
  if (CI) { const md = A5.modosu(git); if (md.length) kataMemo.push(`前の回から持ち越した「だめな台本」${md.length}つを見張る（${md.join("・")}）`); }   /* CAD-1224 */
  NOKOSHITA.push(...A5.nokoshita());
  NOKOSHITA.forEach(it => jobs.push(async () => { it.r = await A5.hitotsu(browser, S.base, map, K, allKak, it, it.muki.length ? it.muki : [A5.MUKI[2]], it.daiku ? { daiku: true } : {}); }));   /* CAD-1225：台本に "daiku": true があれば、大工の決まりの網（網6）も掛ける */
  const q2 = jobs.slice(); await Promise.all([0, 1].map(async () => { while (q2.length) await q2.shift()(); }));
  if (ALL) { const seed0 = Math.floor(Date.now() / 86400000) * 1000, made = Date.now() + (+(val("--kuji-fun") || 8)) * 60000;
    const kz = [0, 1].map(w => A5.kuji(browser, S.base, map, K, allKak, { kazu: 200, seed0: seed0 + w * 500, made }));
    const rr = await Promise.all(kz); kataMemo.push(`くじの家 ${rr.reduce((a2, r) => a2 + r.n, 0)}軒（種 ${seed0}〜）・だめ ${rr.reduce((a2, r) => a2 + r.dame, 0)}`); }
  jikan.push(`台本の家 ${Math.round((Date.now() - tk) / 1000)}秒`);
  kataMemo.forEach(t => K.note(t));
  if (CI) { try { A5.mochikosu(git, OUT, NOKOSHITA, K); } catch (e) { K.note("だめな台本を持ち越せなかった（" + String(e.message).slice(0, 80) + "）"); } }   /* CAD-1224 */
}
/* 毎晩：前後の絵のアルバム（確認の家の紙と立体。変わった絵だけ「前｜後」） */
if ((ALL || has("--e")) && !KIJUN && !only) {
  const te = Date.now();
  try {
    if (fs.existsSync(A7.E)) { fs.rmSync(A7.MAE, { recursive: true, force: true }); fs.renameSync(A7.E, A7.MAE); fs.rmSync(path.join(A7.MAE, "kawari"), { recursive: true, force: true }); }
    const it = ieList().find(x => x.key === "kakunin"); const names = await A7.toru(browser, S.base, ieRecord(it));
    const kw = await A7.kuraberu(browser, names);
    if (kw.length) K.add("絵", "kiroku", "e|" + kw.map(x => x.f).join(","), `前の晩から変わった絵 ${kw.length}枚：${kw.slice(0, 8).map(x => x.f.replace(/\.jpg$/, "") + `（${x.pct}%）`).join("・")}${kw.length > 8 ? "ほか" : ""}（枝 mimawari の e/kawari に「前｜今」の絵）`);
    else K.note(`絵：${names.length}枚 撮った。前の晩から変わった絵は無い`);
  } catch (e) { K.add("絵", "kiroku", "e|err", "絵が撮れない：" + String(e.message).split("\n")[0].slice(0, 120)); }
  jikan.push(`絵 ${Math.round((Date.now() - te) / 1000)}秒`);
}
await browser.close(); await S.close();
/* 毎晩：WebKit と 配る形 */
if ((ALL || has("--webkit")) && !KIJUN && !only) {
  const tw = Date.now(); let wb = null;
  try { wb = await pw.webkit.launch({ headless: true, env: FONT_ENV }); } catch (e) { K.note("WebKit が使えない（" + String(e.message).split("\n")[0].slice(0, 80) + "）"); }
  if (wb) { const S2 = await startServer(ROOT); const H = ieList().filter(x => x.hayai !== false && !/^kara/.test(x.key)); for (const it of H) await hitoieKarui(it, { browser: wb, base: S2.base, label: "WebKit" }); await wb.close(); await S2.close(); jikan.push(`WebKit ${Math.round((Date.now() - tw) / 1000)}秒`); }
}
if ((ALL || has("--haifu")) && !KIJUN && !only) {
  const th = Date.now(), site = path.join(OUT, "_site");
  try {
    fs.rmSync(site, { recursive: true, force: true });
    execFileSync("node", ["tools/protect.mjs", ".", site], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], timeout: 300000 });
    const b3 = await pw.chromium.launch({ executablePath: chromePath(), env: FONT_ENV, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    const S3 = await startServer(site); const H = ieList().filter(x => x.hayai !== false && !/^kara/.test(x.key));
    for (const it of H) await hitoieKarui(it, { browser: b3, base: S3.base, label: "配る形" });
    await b3.close(); await S3.close(); jikan.push(`配る形 ${Math.round((Date.now() - th) / 1000)}秒`);
  } catch (e) { K.add("配る形", "shiraseru", "haifu|build", "配る形（縮めた完成品）が作れない・開けない：" + String(e.stderr || e.message).trim().split("\n").slice(-1)[0].slice(0, 160)); }
}

let kk;
if (KIJUN) {
  const n = A1.kakuretaKaku(allKak, RIYU);
  kk = A1.kakureta(allKak, K, {});
  const msg = (kijunBun.length ? "見積の差：" + kijunBun.join("　") : "見積の差：なし") + `（控えを作り直した：${RIYU || "理由なし"}・隠れたエラー ${n}か所）`;
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, "kijun.txt"), msg + "\n");
  fs.appendFileSync(path.join(TEST, "kijun", "rireki.txt"), `${new Date().toISOString().slice(0, 16)}｜${ban}｜${RIYU || "理由なし"}｜${kijunBun.join("　") || "差なし"}\n`);
  console.log(msg);
} else kk = A1.kakureta(allKak, K, {});
/* この7日の集計（バグの帳面） */
const log = git("log", "--since=7.days", "--format=%B%x00", "origin/main");
const commits = log.split("\0").filter(s => s.trim());
const gata = commits.filter(c => /型[:：]/.test(c)).length, ami = commits.filter(c => /網[:：](?!\s*なし)/.test(c)).length, modori = commits.filter(c => /(またなって|前直した|直したのに|前も直して|また出て)/.test(c)).length;
const prev = readJ(path.join(OUT, "kekka.json"), null);
const meta = { kasanari: ENV.kasanari, zumen: ENV.zumen, ryo: ENV.ryo, ami: [...AMI_ON].join(","), hi: new Date().toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }), ban, data: sha, shurui: KIJUN ? "控え" : ALL ? "全部" : only ? "1軒" : "速い", byo: Math.round((Date.now() - t0) / 1000), ie: houses.map(x => x.name), jikan, shakkin: kk.shakkin, shakkinMae: prev && prev.meta ? prev.meta.shakkin : null, shukei: `翔伍が見つけた ${gata}件／網に足した ${ami}件／同じバグの戻り ${modori}件`, naottaKakureta: kk.naotta.length };
if (kk.naotta.length) K.note(`隠れたエラーが ${kk.naotta.length}か所 消えた（直った）：控えから外すには --kijun`);
if (rittaiMemo.length && (ALL || KIJUN || has("--kuwashiku"))) K.note("立体・画面：" + rittaiMemo.join("／"));
if (botan.size) A6.botanKaku(botan);
const R = kaku(K, meta);
const show = R.out.filter(f => f.kyu !== "kiroku");
if (!show.length) console.log(`見回り きれい（${houses.length}軒・${meta.byo}秒・借金 ${kk.shakkin}）`);
else {
  console.log(R.head);
  show.slice(0, 10).forEach((f, i) => console.log(`${i + 1}.【${f.ami}】${f.kyu === "tomeru" ? "［止める級］" : ""}${f.ie ? f.ie + "：" : ""}${f.t.slice(0, 200)}`));
  if (show.length > 10) console.log(`ほか ${show.length - 10}件（くわしくは test/out/kekka.md）`);
}
process.exit(CI ? 0 : (R.n.tomeru ? 1 : 0));
