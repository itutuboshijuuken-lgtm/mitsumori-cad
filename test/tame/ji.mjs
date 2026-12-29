// 字の試し：平面図の小さい字（アクセント・照明・点検口・床の一部分・部屋名など）が、どの階でも重ならないかを見る（CAD-1230）。
// 使い方：node test/tame/ji.mjs　（約70秒。きれいなら1行「字の試し：○ N／N」。だめな所だけ「×」で出る）
// いつ回す：453（記号と名前・place1230）、449（部屋名・広さの置き方）を直した時。速い見回りの G3b は開いた階だけ。これは全部の階。
// 見る事：①字どうしが重ならない（白抜きの字も）　②点検口・部屋の名前が消えていない（確認の家の1階）　③「アクセント」の字が、面の数より多くない　④描き直しが遅くない　⑤エラーなし
import { startServer, loadPlaywright, chromePath, openIe, boot, waitIdle, sleep, FONT_ENV } from "../lib/kiso.mjs";
import { ieList, ieRecord } from "../lib/ie.mjs";
import { zumen } from "../ami/06_gamen.mjs";

const out = []; let n = 0;
const ok = (c, m) => { n++; if (!c) out.push("× " + m); };
const S0 = await startServer(), pw = loadPlaywright();
const browser = await pw.chromium.launch({ executablePath: chromePath(), env: FONT_ENV, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  for (const it of ieList().filter(x => ["kakunin", "kakunin-rf", "hiroma-2f", "naname-2f", "mihon-rf", "rf-2heya", "rf-washitsu"].includes(x.key))) {
    const h = await openIe(browser, S0.base, ieRecord(it), { kakureta: false, seed: 777 }); h.phase = "開く"; await boot(h, S0.base); await waitIdle(h, 1000, 15000); await sleep(400); const p = h.page;
    try {
      const kai = await p.evaluate(() => Math.max(1, (S.fl || []).length));
      for (let f = 0; f < kai; f++) {
        await p.evaluate(async f => { if ((S.fi || 0) !== f) flSwitch(f); await new Promise(r => setTimeout(r, 900)); }, f);
        const z = await zumen(h); ok(z.k === 0, `① ${it.name} ${f + 1}階：字が重なっている（${z.k}か所。例：${z.krei.join("／")}）`);
        if (it.key === "kakunin" && f === 0) {
          const r = await p.evaluate(() => { const T = [...document.querySelectorAll('#zumenRoot svg[aria-label="平面図"] text')].map(t => t.textContent), men = MADO.read().things.filter(t => t.list === "fx" && t.kind === "accent").length; let ms = 1e9; for (let i = 0; i < 5; i++) { const t0 = performance.now(); ZUMEN.redraw(); ms = Math.min(ms, performance.now() - t0); }
            return { nai: ["床下点検口", "天井点検口", "トイレ", "UB", "洗面脱衣室", "和室（3帖）", "ホール", "畳", "土間", "CF", "壁掛TV"].filter(s => !T.includes(s)), acc: T.filter(s => s === "アクセント").length, men, ms: Math.round(ms) }; });
          ok(!r.nai.length, "② 確認の家の1階で、名前が消えている：" + r.nai.join("・"));
          ok(r.acc > 0 && r.acc <= r.men, "③ 「アクセント」の数が、アクセントの面の数より多い：" + r.acc + "／" + r.men);
          ok(r.ms < 400, "④ 図面の描き直しが遅い（" + r.ms + "ミリ秒）");
          if (process.argv.includes("--jikan")) console.log("  描き直し " + r.ms + "ミリ秒");
        }
      }
      ok(!(h.perr || []).length, `⑤ ${it.name}：エラーで止まった：` + (h.perr || []).map(e => e.m).join(" / ").slice(0, 160));
    } finally { await h.close(); }
  }
} catch (e) { ok(false, "試しの途中で止まった：" + String((e && e.message) || e).split("\n")[0].slice(0, 200)); }
finally { await browser.close(); await S0.close(); }
console.log(`字の試し：${out.length ? "×" : "○"} ${n - out.length}／${n}`);
out.forEach(x => console.log("  " + x));
