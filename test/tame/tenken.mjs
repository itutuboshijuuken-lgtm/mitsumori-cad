// 点検口の試し：床下点検口・床下収納庫が、基礎の立ち上がり（土台）の上に掛かった時に、アプリが知らせるかを見る（CAD-1227）。
// 使い方：node test/tame/tenken.mjs　（約25秒。きれいなら1行「点検口の試し：○ N／N」。だめな所だけ「×」で出る）
// いつ回す：床下点検口・床下収納庫の置き方、基礎の立ち上がりの線（KOZO.kiso の rises）、チェックの一覧を直した時。
// 見る事：①アプリが足した立ち上がり（ますを割る線＝上に壁が無く、平面図では見えない）の真上へ動かす → その場の白い箱＋チェックの赤
//         ②同じ所のまま保存しても、くり返さない　③線から 380 離す（立ち上がりの面の外）→ 消える　④370（5mm 掛かる）→ 出る
//         ⑤はじめから掛かっている家を開く → 開いた時にも出る　⑥エラーなし
// 家は、基準の家「確認の家」（1階に床下点検口が1つ・ますを割る線が1本ある）。
import { startServer, loadPlaywright, chromePath, openIe, boot, waitIdle, sleep, FONT_ENV } from "../lib/kiso.mjs";
import { ieList, ieRecord } from "../lib/ie.mjs";

const out = []; let n = 0;
const ok = (c, m) => { n++; if (!c) out.push("× " + m); };
const S0 = await startServer(), pw = loadPlaywright();
const browser = await pw.chromium.launch({ executablePath: chromePath(), env: FONT_ENV, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const HATCH = /^(floor|yukaten|yukashu)$/.source;
const hiraku = async rec => { const h = await openIe(browser, S0.base, rec, { kakureta: false, seed: 777 }); h.phase = "開く"; await boot(h, S0.base); await waitIdle(h, 1000, 15000); await sleep(500); return h; };
const miru = page => page.evaluate(() => { const Q = KOZO.kiso(); return { on: (Q.hatchOn || []).length, chk: MIMAWARI.chui().filter(c => /立ち上がり（土台）の上に掛かっています/.test(c.t || "")).map(c => c.lv), aka: (HB.__check434 ? HB.__check434() : []).filter(o => o.lv > 1 && /掛かっています/.test(o.t)).length, hako: (document.getElementById("hatch1227") || {}).textContent || "", rises: Q.rises.map(r => [r.ax, r.c, r.a, r.b, (r.why || []).join("・")]) }; });
const kesu = page => page.evaluate(() => document.querySelectorAll(".toast,#hatch1227").forEach(d => d.remove()));
try {
  /* ---- 動かす ---- */
  { const h = await hiraku(ieRecord(ieList().find(x => x.key === "kakunin"))), page = h.page;
    try {
      await page.evaluate(async () => { if ((S.fi || 0) !== 0 && typeof flSwitch === "function") { flSwitch(0); await new Promise(r => setTimeout(r, 500)); } }); await sleep(800); await kesu(page);
      const ugokasu = async (x, y) => { const r = await page.evaluate(([x, y, re]) => { const o = (S.tenken || []).find(o => new RegExp(re).test(o.k)); if (!o) return null; const b0 = { x: o.x, y: o.y }; pushUndo(); moveTenken(o, x - o.x, y - o.y); save(); drawPlan(); return { b0, now: { x: o.x, y: o.y } }; }, [x, y, HATCH]); await sleep(900); return r; };
      const a = await miru(page);
      ok(a.on === 0 && a.chk.length === 0 && !a.hako, "はじめ（確認の家）：点検口は立ち上がりに掛かっていないのに、注意が出ている：" + JSON.stringify([a.on, a.chk, a.hako.slice(0, 30)]));
      const sp = a.rises.find(r => r[4] === "ますを割る" && r[3] - r[2] > 1500);
      ok(!!sp, "確認の家に「ますを割る」の立ち上がり（上に壁が無い線）が無い（試しの家が変わった）");
      if (sp) {
        const mid = (sp[2] + sp[3]) / 2, at = d => (sp[0] === "x" ? [mid, sp[1] + d] : [sp[1] + d, mid]);
        const m1 = await ugokasu(...at(0)), b = await miru(page);
        ok(!!m1 && Math.abs((sp[0] === "x" ? m1.now.y : m1.now.x) - sp[1]) < 3, "点検口を、ますを割る線の真上へ動かせない（試しの前提）");
        ok(/立ち上がり（土台）の上に掛かっています/.test(b.hako) && /動かしてください/.test(b.hako), "① 立ち上がりの真上へ動かしたのに、その場の白い箱（理由と直し方）が出ない：" + b.hako.slice(0, 40));
        ok(b.chk.length === 1 && b.chk[0] === 2 && b.aka === 1, "① 立ち上がりの真上なのに、チェックの一覧に赤（✕）で出ない：" + JSON.stringify([b.chk, b.aka]));
        await kesu(page); await page.evaluate(() => save()); await sleep(900);
        const c = await miru(page); ok(!c.hako && c.on === 1, "② 同じ所のまま保存したら、白い箱がくり返し出た");
        await ugokasu(...at(380)); const e = await miru(page);
        ok(e.on === 0 && e.chk.length === 0 && !e.hako, "③ 線から 380 離した（立ち上がりの面の外）のに、まだ注意が出ている：" + JSON.stringify([e.on, e.chk]));
        await ugokasu(...at(370)); const f = await miru(page);
        ok(f.on === 1 && /掛かっています/.test(f.hako), "④ 線から 370（立ち上がりに 5mm 掛かる）なのに、注意が出ない");
        await kesu(page); if (m1) await ugokasu(m1.b0.x, m1.b0.y); const d = await miru(page);
        ok(d.on === 0 && d.chk.length === 0 && !d.hako, "元の所へ戻したのに、注意が消えない：" + JSON.stringify([d.on, d.chk]));
      }
      ok(!(h.perr || []).length, "⑥ エラーで止まった：" + (h.perr || []).map(e => e.m).join(" / ").slice(0, 160));
    } finally { await h.close(); } }
  /* ---- はじめから掛かっている家を開く ---- */
  { const rec = ieRecord(ieList().find(x => x.key === "kakunin")); let moved = 0;
    const h0 = await hiraku(ieRecord(ieList().find(x => x.key === "kakunin"))); let sp = null; try { sp = (await miru(h0.page)).rises.find(r => r[4] === "ますを割る" && r[3] - r[2] > 1500); } finally { await h0.close(); }
    if (sp) { const mid = (sp[2] + sp[3]) / 2, px = sp[0] === "x" ? mid : sp[1], py = sp[0] === "x" ? sp[1] : mid;
      const fix = o => { if (o && Array.isArray(o.tenken)) o.tenken.forEach(t => { if (new RegExp(HATCH).test(t.k)) { t.x = px; t.y = py; moved++; } }); };
      fix(rec); (rec.fl || []).forEach(f => { fix(f); fix(f && f.snap); });
      const h = await hiraku(rec); try { await sleep(900); const r = await miru(h.page);
        ok(moved > 0 && r.on >= 1 && r.chk.includes(2), "⑤ はじめから立ち上がりの上にある家を開いたのに、チェックに赤で出ない：" + JSON.stringify([moved, r.on, r.chk]));
        ok(/掛かっています/.test(r.hako), "⑤ はじめから立ち上がりの上にある家を開いたのに、白い箱が出ない");
        ok(!(h.perr || []).length, "⑥ エラーで止まった（開く）：" + (h.perr || []).map(e => e.m).join(" / ").slice(0, 160));
      } finally { await h.close(); } } }
} catch (e) { ok(false, "試しの途中で止まった：" + String((e && e.message) || e).split("\n")[0].slice(0, 200)); }
finally { await browser.close(); await S0.close(); }
console.log(`点検口の試し：${out.length ? "×" : "○"} ${n - out.length}／${n}`);
out.forEach(x => console.log("  " + x));
process.exit(out.length ? 1 : 0);
