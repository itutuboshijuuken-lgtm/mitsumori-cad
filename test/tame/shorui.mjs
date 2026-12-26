// 書類の試し：見積帳（mitsumoricho.html）の領収書・見積書・請求書が、決まり通りに動くかを見る（CAD-1219〜）。
// 使い方：node test/tame/shorui.mjs　（約30秒。きれいなら1行「書類の試し：○ N／N」。だめな所だけ「×」で出る）
// いつ回す：mitsumoricho.html（見積帳）を直した時。直したら python3 tools/shorui.py → python3 tools/build.py も忘れない。
// 見る事：①CADの中の書類（027）が見積帳と同じ　②新しい領収書（金額を1つ・内税・何も入れずに戻ったら残らない）
//         ③屋号・登録番号・印鑑が1回入れたら紙に自動で出る　④前の形（明細つき）の領収書・請求書の金額が変わらない　⑤請求書から領収書
//         ⑥伍星住建のロゴ・印鑑は、屋号が伍星住建の時だけ自動　⑦白いシンプル（色は1つ・空の書類は残さない・設定のタブ）
//         ⑧見積書・請求書の1枚の画面（明細の板・合計・値引き・触っていない数字は変えない・請求書→入金）　⑨送る（LINEは画像・PDFは別のボタン）
// ここの名前・住所は試し用の作り物（本物のお客さん・屋号を、試験に書かない）。
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { execFileSync } from "node:child_process";
import { ROOT, loadPlaywright, chromePath, FONT_ENV } from "../lib/kiso.mjs";

const out = []; let n = 0;
const ok = (c, m) => { n++; if (!c) out.push("× " + m); };
try { execFileSync("python3", [path.join(ROOT, "tools", "shorui.py"), "--check"], { stdio: "pipe" }); ok(true, ""); }
catch (e) { ok(false, "CADの中の書類（027_shoruiSrc.txt）が、見積帳と合っていない → python3 tools/shorui.py → python3 tools/build.py"); }

const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname)); fs.readFile(f, (e, b) => { if (e || !f.startsWith(ROOT)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }); r.end(b); }); });
await new Promise(z => srv.listen(0, "127.0.0.1", z));
const BASE = `http://127.0.0.1:${srv.address().port}/mitsumoricho.html`;
const pw = loadPlaywright();
const browser = await pw.chromium.launch({ executablePath: chromePath(), env: FONT_ENV, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
async function open(ls, init) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, isMobile: true, hasTouch: true, locale: "ja-JP" });
  await ctx.route(/cdnjs|fonts\.g/, r => r.abort());
  const page = await ctx.newPage(); const errs = [];
  page.on("pageerror", e => errs.push(e.message));
  if (ls) await page.addInitScript(o => { for (const k in o) if (localStorage.getItem(k) === null) localStorage.setItem(k, o[k]); }, ls);
  if (init) await page.addInitScript(init);
  await page.goto(BASE, { waitUntil: "load" }); await page.waitForTimeout(500);
  return { ctx, page, errs, ev: f => page.evaluate(f), w: ms => page.waitForTimeout(ms) };
}
try {
  /* ---- 初めての人 ---- */
  let h = await open();
  await h.page.click('#tabbar [data-go="new"]'); await h.w(200); await h.page.click('#newSheet [data-make="receipt"]'); await h.w(400);
  ok(await h.page.isVisible("#rcPanel") && await h.page.isVisible("#rcIssAdd") && !(await h.page.isVisible("#tabbar")), "つくる → 領収書で、新しい画面と［＋ 屋号・印鑑を入れる］が出る");
  const b0 = await h.ev(() => ({ n: docs.length, last: profile.lastNo }));
  await h.page.fill("#rcClient", "山田 太郎"); await h.page.fill("#rcAmt", "1100000"); await h.w(150);
  ok(await h.ev(() => { const k = calc(doc); return doc.amt === "1100000" && doc.lines.length === 0 && k.total === 1100000 && k.sub === 1000000 && k.tax === 100000; }), "金額 1,100,000（税込）→ 税抜 1,000,000・消費税 100,000");
  await h.page.fill("#rcAmt", "1000"); await h.w(100);
  ok(await h.ev(() => { const k = calc(doc); return k.total === 1000 && k.sub === 910 && k.tax === 90; }), "1,000円 → 税抜 910・消費税 90（入れた額と合計がずれない）");
  await h.page.fill("#rcAmt", "1100000");
  await h.page.click("#rcIssAdd"); await h.w(200);
  await h.page.fill("#riName", "試し建築"); await h.page.fill("#riReg", "1234567890123"); await h.page.click("#riOk"); await h.w(500);
  ok(await h.ev(() => profile.name === "試し建築" && profile.regno === "T1234567890123" && !!profile.seal && profile.sealKind === "square" && !!sealImg) && !(await h.page.isVisible("#rcIssAdd")), "屋号を入れると、角印が自動でできて、登録番号に T が付く");
  await h.page.click("#rcBack"); await h.w(300);
  ok(await h.ev(() => $("rcPanel").hidden && $("homePanel").classList.contains("open") && !$("tabbar").hidden && docs.filter(d => d.type === "receipt").length === 1 && customers.some(c => c.name === "山田 太郎")), "戻る → ホーム。領収書は1枚残って、宛名が顧客に入る");
  const b1 = await h.ev(() => ({ n: docs.length, last: profile.lastNo }));
  await h.page.click('#tabbar [data-go="new"]'); await h.w(200); await h.page.click('#newSheet [data-make="receipt"]'); await h.w(300);
  await h.page.click("#rcBack"); await h.w(300);
  const b2 = await h.ev(() => ({ n: docs.length, last: profile.lastNo }));
  ok(b1.n === b0.n && b2.n === b1.n && b2.last === b1.last, "何も入れずに戻った領収書は残らない（番号も使わない）");
  await h.page.reload(); await h.w(500);
  ok(await h.ev(() => { const d = docs.find(x => x.type === "receipt"); return !!d && calc(d).total === 1100000 && profile.name === "試し建築"; }), "開き直しても、金額と屋号が残っている");
  ok(!h.errs.length, "エラーが出ない（初めての人）：" + h.errs.join(" / ").slice(0, 200));
  await h.ctx.close();

  /* ---- 前のデータ（明細つきの領収書・請求書） ---- */
  const now = Date.now();
  const D = o => Object.assign({ date: "2026-12-20", due: "", title: "", client: "", honor: "様", clientAddr: "", lines: [], note: "", memo: "", draft: false, showName: true, tadashi: "", method: "振込", stamp: false, updated: now }, o);
  const docs0 = [
    D({ id: "inv1", type: "invoice", no: "2026-010", title: "試しの家 大工工事", client: "試し商店", honor: "御中", lines: [{ name: "大工工事一式", spec: "", qty: "1", unit: "式", price: "1000000", tax: "10" }], updated: now - 1 }),
    D({ id: "rc_old", type: "receipt", no: "2026-008", client: "試し一郎", tadashi: "大工手間代として", method: "現金", done: true, lines: [{ name: "大工手間代", qty: "1", unit: "式", price: "20000", tax: "10" }], updated: now - 2 }),
    D({ id: "rc_mix", type: "receipt", no: "2026-007", client: "試し二郎", tadashi: "お品代として", method: "現金", done: true, lines: [{ name: "材料", qty: "1", unit: "式", price: "10000", tax: "10" }, { name: "お茶", qty: "10", unit: "本", price: "100", tax: "8" }], updated: now - 3 }),
  ];
  h = await open({ "shorui-docs-v1": JSON.stringify(docs0), "shorui-current-v1": JSON.stringify("inv1"), "shorui-profile-v1": JSON.stringify({ name: "試し建築", lastNo: "2026-010" }) });
  ok(await h.ev(() => calc(docs.find(d => d.id === "rc_old")).total === 22000 && calc(docs.find(d => d.id === "rc_mix")).total === 12080 && calc(docs.find(d => d.id === "inv1")).total === 1100000), "前の書類の金額は変わらない（22,000／12,080／1,100,000）");
  ok(await h.ev(() => !!profile.seal && profile.sealKind === "square"), "屋号だけ入っていた人：開いた時に角印が自動でできる");
  await h.page.click('#tabbar [data-go="jobs"]'); await h.w(200); await h.page.click('#lsTabs [data-tab="done"]'); await h.w(200);
  await h.page.click('#docList .card[data-id="rc_old"]'); await h.w(400);
  ok(await h.page.isVisible("#rcPanel") && await h.page.inputValue("#rcAmt") === "22,000" && await h.ev(() => $("rcAmt").readOnly && !$("rcLinesNote").hidden), "前の形の領収書は、新しい画面で金額が明細から出る（22,000）");
  await h.page.click("#rcToSimple"); await h.w(200);
  ok(await h.ev(() => doc.amt === "22000" && doc.lines.length === 0 && calc(doc).total === 22000 && !$("rcAmt").readOnly), "［金額を自分で入れる］→ 同じ金額のまま、直せる形になる");
  await h.page.click("#rcBack"); await h.w(300);
  ok(await h.ev(() => $("listPanel").classList.contains("open") && $("rcPanel").hidden), "一覧から開いた時は、戻ると一覧に戻る");
  await h.page.click('#lsTabs [data-tab="open"]'); await h.w(200); await h.page.click('#docList .card[data-id="inv1"]'); await h.w(400);
  ok(await h.ev(() => $("rcPanel").hidden && doc.id === "inv1") && await h.page.isVisible("#edPanel"), "請求書は、見積書・請求書の1枚の画面で開く（領収書の画面ではない）");
  await h.ev(() => $("toReceipt").click()); await h.w(400);
  ok(await h.ev(() => doc.type === "receipt" && doc.amt === "1100000" && calc(doc).total === 1100000 && doc.tadashi === "試しの家 大工工事代として" && doc.client === "試し商店" && doc.honor === "御中" && !$("rcPanel").hidden && docs.find(d => d.id === "inv1").done === true), "請求書から領収書：金額・宛名・但し書きが入って、新しい画面になる");
  ok(!h.errs.length, "エラーが出ない（前のデータ）：" + h.errs.join(" / ").slice(0, 200));
  await h.ctx.close();

  /* ---- 白いシンプル（CAD-1222）：色は1つ・中身の無い書類は残さない・設定は4つのタブ ---- */
  h = await open({ "shorui-profile-v1": JSON.stringify({ theme: "ink" }) });
  ok(await h.ev(() => !document.body.classList.contains("theme-ink") && getComputedStyle(document.body).backgroundColor === "rgb(245, 246, 248)" && getComputedStyle(document.querySelector("#homePanel .top")).backgroundColor === "rgb(255, 255, 255)"), "前に黒×金を選んでいた人も、白いシンプルで開く");
  ok(await h.ev(() => document.querySelectorAll("#homeMain .hmBig").length === 3 && !document.querySelector("#homeMain .card")), "初めての人のホーム：つくる3つ（空の書類の札は出ない）");
  const n0 = await h.ev(() => doc.no);
  await h.page.click('#homeMain .hmBig[data-make="estimate"]'); await h.w(300);
  ok(await h.ev(() => docs.length === 1 && doc.type === "estimate") && await h.ev(() => doc.no) === n0, "最初の書類を作ると、開いた時の空の書類は片づく（番号は 001 から）");
  await h.page.fill("#edClient", "試し太郎"); await h.page.click("#edBack"); await h.w(300); await h.page.click('#tabbar [data-go="jobs"]'); await h.w(300);
  ok(await h.ev(() => document.querySelectorAll("#docList .card").length === 1 && $("lsTitle").textContent === "書類"), "書類の一覧に、中身のある書類だけ出る");
  await h.page.click('#tabbar [data-go="set"]'); await h.w(300);
  const vis = () => h.ev(() => [...document.querySelectorAll("#setPanel main > section")].filter(s => s.offsetParent !== null).map(s => (s.querySelector("h2").firstChild.nodeValue || "").trim()).join("・"));
  ok(await vis() === "自分の情報・ロゴと印鑑・振込先・書類番号", "設定［自分］：" + await vis());
  await h.page.click('#stTabs [data-st="data"]'); ok(await vis() === "クラウド保存（自動）・バックアップ（書き出し）・前のアプリから引っ越し", "設定［データ］：" + await vis());
  await h.page.click('#tabbar [data-go="tanka"]'); await h.w(300);
  ok(await h.ev(() => $("teibanEd").offsetParent !== null), "単価のタブに、単価の表が出る");
  ok(!h.errs.length, "エラーが出ない（白いシンプル）：" + h.errs.join(" / ").slice(0, 200));
  await h.ctx.close();

  /* ---- 見積書・請求書の1枚の画面（CAD-1223）と、送る（LINEは画像・PDFは別のボタン） ----
     「送り先を選ぶ画面」（navigator.share）の代わりを入れて、押したその場で何が渡るかを見る。
     iPhoneの送り先を選ぶ画面は、アプリから出したPDFだとLINEを並べない（画像なら並ぶ）ので、［LINEで送る］は必ず画像 */
  h = await open({ "shorui-profile-v1": JSON.stringify({ name: "試し建築" }) }, () => {
    window.__shared = []; window.__inClick = false;
    document.addEventListener("click", () => { window.__inClick = true; setTimeout(() => { window.__inClick = false; }, 0); }, true);
    navigator.canShare = d => !!(d && d.files && d.files.length);
    navigator.share = async d => { window.__shared.push({ inClick: window.__inClick, files: (d.files || []).map(f => ({ name: f.name, type: f.type })) }); };
  });
  const last = () => h.ev(() => window.__shared[window.__shared.length - 1] || null);
  await h.page.click('#homeMain .hmBig[data-make="estimate"]'); await h.w(400);
  ok(await h.page.isVisible("#edPanel") && await h.ev(() => $("rcPanel").hidden && $("tabbar").hidden && $("edDateLbl").textContent === "見積日"), "ホーム［見積書］→ 1枚の画面（宛名・工事名・日付・明細・合計）");
  await h.page.fill("#edClient", "試し太郎"); await h.page.fill("#edTitleIn", "試しの工事");
  await h.page.click("#edAddLine"); await h.w(250);
  await h.page.fill("#elName", "床の張り替え"); await h.page.fill("#elQty", "12.5"); await h.page.click('#elUnits [data-u="㎡"]'); await h.page.type("#elPrice", "6500"); await h.page.click("#elMore"); await h.w(250);
  await h.page.fill("#elName", "廃材の処分"); await h.page.type("#elPrice", "15000"); await h.page.click('#elTax [data-r="8"]'); await h.page.click("#elOk"); await h.w(250);
  ok(await h.ev(() => doc.lines.length === 2 && doc.lines[0].qty === "12.5" && doc.lines[0].unit === "㎡" && doc.lines[0].price === "6,500" && doc.lines[1].tax === "8" && calc(doc).total === 105575 && $("edTotal").textContent === "105,575円" && $("edHdSum").textContent === "合計 105,575円" && document.querySelectorAll("#edLines .edLine").length === 2), "明細の板で2行（12.5㎡×6,500・8%の行）→ 合計 105,575円が紺の箱と上の列に出る");
  await h.page.click("#edAddLine"); await h.w(250); await h.page.fill("#elName", "お値引き"); await h.page.type("#elPrice", "5575"); await h.page.check("#elMinus"); await h.page.click("#elOk"); await h.w(250);
  ok(await h.ev(() => doc.lines[2].qty === "-1" && doc.lines[2].price === "5,575" && calc(doc).total === 99442), "値引きの行：数量 −1 で持って、合計から引かれる（99,442円）");
  await h.ev(() => { doc.lines[0].price = "6500.4"; doc.lines[0].qty = "12.50"; fill(); }); await h.w(150);
  await h.page.click('#edLines .edLine[data-i="0"]'); await h.w(250); await h.page.fill("#elSpec", "フローリング"); await h.page.click("#elOk"); await h.w(250);
  ok(await h.ev(() => doc.lines[0].price === "6500.4" && doc.lines[0].qty === "12.50" && doc.lines[0].spec === "フローリング"), "仕様だけ直した行は、数量・単価の文字を1字も変えない");
  await h.ev(() => { doc.lines[0].price = "6,500"; doc.lines[0].qty = "12.5"; doc.lines.splice(2, 1); fill(); }); await h.w(150);
  await h.page.click("#edView"); await h.w(700);
  ok(await h.ev(() => $("previewPanel").classList.contains("open") && document.querySelectorAll("#pages .page").length === 1 && [...document.querySelectorAll("#previewPanel main > button")].map(b => b.id).slice(0, 2).join() === "lineBtn,pdfBtn" && $("lineBtn").offsetParent !== null && /^LINEで送る/.test($("lineBtn").textContent) && /^PDFで送る・印刷する/.test($("pdfBtn").textContent)), "できあがり：上が［LINEで送る］、次が［PDFで送る・印刷する］（ここの試しはPDFの部品を読まないので、並びだけ見る）");
  await h.page.click("#lineBtn"); await h.w(300);
  let sh = await last();
  ok(!!sh && sh.inClick && sh.files.length === 1 && sh.files[0].type === "image/png" && /^見積書_試し太郎様_.+\.png$/.test(sh.files[0].name), "見積書の［LINEで送る］は、押したその場で画像を渡す（PDFではない）：" + JSON.stringify(sh && sh.files));
  await h.page.click("#pvBack"); await h.w(250);
  await h.ev(() => $("edNext").click()); await h.w(400);
  ok(await h.ev(() => doc.type === "invoice" && doc.lines.length === 2 && $("edTitle").textContent === "請求書" && $("edDueLbl").textContent === "振込期限" && !$("edBankAdd").hidden && /入金待ち　105,575円/.test($("edPayTxt").textContent)) && await h.page.isVisible("#edPanel"), "見積書 → 請求書（明細が入っている・振込先を入れる所・入金待ち 105,575円）");
  await h.ev(() => $("edPaid").click()); await h.w(400);
  ok(await h.ev(() => doc.payDate === today() && num(doc.payAmt) === 105575 && $("edPaid").textContent === "取り消す"), "［入金された］→ 今日の日付で全額の入金になる");
  await h.page.click("#edBack"); await h.w(300);
  await h.page.click('#homeMain .hmBig[data-make="receipt"]'); await h.w(400);
  await h.page.fill("#rcClient", "試し太郎"); await h.page.fill("#rcAmt", "20000"); await h.w(150);
  ok(await h.ev(() => $("rcLine").textContent === "LINEで送る"), "領収書：いちばん大きいボタンは［LINEで送る］");
  await h.page.click("#rcLine"); await h.w(300); sh = await last();
  ok(!!sh && sh.inClick && sh.files.length === 1 && sh.files[0].type === "image/png" && /^領収書_試し太郎様_.+\.png$/.test(sh.files[0].name), "領収書の［LINEで送る］は、押したその場で画像を渡す（PDFではない）：" + JSON.stringify(sh && sh.files));
  await h.page.click("#rcOther"); await h.w(250);
  ok(await h.ev(() => { const b = [...document.querySelectorAll("#rcPanel .rcOv .rcItem b")].map(x => x.textContent); return b[0] === "PDFで送る・印刷する" && !b.includes("画像で送る"); }), "領収書の［ほか］のいちばん上に「PDFで送る・印刷する」");
  ok(!h.errs.length, "エラーが出ない（見積書・請求書・送る）：" + h.errs.join(" / ").slice(0, 200));
  await h.ctx.close();

  /* ---- 伍星住建（アプリを作った屋号）のロゴ・印鑑は、屋号が伍星住建の時だけ自動で入る（CAD-1221） ---- */
  h = await open({ "shorui-profile-v1": JSON.stringify({ name: "伍星住建" }) });
  ok(await h.ev(() => profile.logo === LOGO && profile.seal === SEAL && profile.sealKind === "own" && profile.showLogo && profile.showSeal), "屋号が伍星住建：開いただけで、アプリに入っているロゴ・印鑑が入る");
  await h.ctx.close();
  h = await open({ "shorui-profile-v1": JSON.stringify({ name: "試し建築" }) });
  ok(await h.ev(() => !profile.logo && profile.seal !== SEAL && profile.sealKind === "square"), "ほかの屋号：伍星住建のロゴ・印鑑は入らない（屋号から作った角印だけ）");
  await h.page.click('#tabbar [data-go="new"]'); await h.w(200); await h.page.click('#newSheet [data-make="receipt"]'); await h.w(300);
  ok(await h.page.isVisible("#rcIssEdit"), "屋号が入っている時は、紙の右下に［屋号・印鑑を直す］が出る");
  await h.ctx.close();
} catch (e) { ok(false, "試しの途中で止まった：" + String(e.message).split("\n")[0].slice(0, 200)); }
finally { await browser.close(); srv.close(); }
console.log(out.length ? out.join("\n") + `\n書類の試し：× ${out.length}／${n}` : `書類の試し：○ ${n}／${n}`);
process.exit(out.length ? 1 : 0);
