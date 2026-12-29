// 床の試し：［床］がオンの間は、図面のどこを押しても床の事しか開かないかを見る（CAD-1229）。
// 使い方：node test/tame/yuka.mjs　（約60秒。きれいなら1行「床の試し：○ N／N」。だめな所だけ「×」で出る）
// いつ回す：図面を押した時の入口（452 の onUp・openRoom・openPart818）、下の列・床の並び（ur1092.js）を直した時。
// 見る事：①床オンで図面を細かく押して回る → 部屋（付ける・壁・天井）・窓・壁・置いた物の帯、数字の板、窓（モーダル）が開かない　②家のデータも変わらない
//         ③部屋を押すと「先に、下から床を選んでください」　④囲って作った床を押すと床の帯が出て、消えない　⑤床を持って部屋を押すと床が変わる・持っている床に印
//         ⑥床オフなら今まで通り部屋の帯（囲って作った床の上でも）　⑦帯が開いたまま床オン → 帯が閉じる　⑧ほかの所から窓の帯が開いたら床はオフ　⑨ほかの道具でも部屋の帯が出ない　⑩エラーなし
import { startServer, loadPlaywright, chromePath, openIe, boot, waitIdle, sleep, FONT_ENV } from "../lib/kiso.mjs";
import { ieList, ieRecord } from "../lib/ie.mjs";

const out = []; let n = 0;
const ok = (c, m) => { n++; if (!c) out.push("× " + m); };
const S0 = await startServer(), pw = loadPlaywright();
const browser = await pw.chromium.launch({ executablePath: chromePath(), env: FONT_ENV, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const h = await openIe(browser, S0.base, ieRecord(ieList().find(x => x.key === "kakunin")), { kakureta: false, seed: 777 }); h.phase = "開く"; await boot(h, S0.base); await waitIdle(h, 1000, 15000); await sleep(600);
  const page = h.page;
  await page.evaluate(async () => { if ((S.fi || 0) !== 0 && typeof flSwitch === "function") { flSwitch(0); await new Promise(r => setTimeout(r, 600)); } });
  const st = () => page.evaluate(() => { document.querySelectorAll(".toast,#fix1108").forEach(d => d.remove()); const m = document.getElementById("k3Msg"), pad = document.getElementById("pad"), r = document.getElementById("k3RoomBar");
    return { hoka: ["k3ThingBar", "k3SashBar", "k3PartBar"].filter(i => document.getElementById(i)).concat(r && /この部屋に付ける/.test(r.textContent) ? ["部屋の帯"] : [], pad && !pad.hidden ? ["数字の板"] : [], !document.getElementById("modal").hidden ? ["窓：" + document.getElementById("mbox").textContent.slice(0, 20)] : []),
      yuka: r && /床の一部分/.test(r.textContent) ? r.textContent.slice(0, 12) : "", msg: m && m.style.display === "block" ? m.textContent : "", on: FLON1100(), moto: (document.querySelector("#flstrip1100 button.on") || { getAttribute() { return ""; } }).getAttribute("data-fk1100") }; });
  const data = () => page.evaluate(() => JSON.stringify([S.fx, S.sashes, S.parts2D, S.edges, (S.tatami || []).map(o => [o.fk, o.x0, o.y0, o.x1, o.y1])]));
  const yuka = () => page.evaluate(() => JSON.stringify((S.tatami || []).map(o => [o.fk, o.x0, o.y0, o.x1, o.y1])));
  const osu = async p => { const q = await page.evaluate(([x, y]) => { ZUMEN.home(); const s = document.querySelector('#zumenRoot svg[aria-label="平面図"]'), a = s.createSVGPoint(); a.x = x; a.y = y; const b = a.matrixTransform(s.getScreenCTM()); const t = document.elementFromPoint(b.x, b.y); return s.contains(t) || (t && t.closest("#k2Ov,#k3Ov,#kakuLayer")) ? [b.x, b.y] : null; }, p); if (!q) return false; await page.touchscreen.tap(q[0], q[1]); return true; };   /* 図面の上だけ（帯・下の列の上は押さない）。続けて押すと拡大になるので、毎回 全体に戻す */
  const P = await page.evaluate(() => { const o = S.tatami.find(o => o.part && Math.abs(Math.abs(o.x1 - o.x0) - 2730) < 40), r = Object.values(roomsCalc().byCid).sort((a, b) => b.cells.length - a.cells.length)[0], X = pts().map(q => q[0]), Y = pts().map(q => q[1]);
    return { tatami: o && [o.x0 + (o.x1 - o.x0) * .2, o.y0 + (o.y1 - o.y0) * .3], ldk: [r.p[0] + 300, r.p[1] + 500], waku: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] }; });
  ok(!!P.tatami, "確認の家に、囲って作った畳が無い（試しの家が変わった）");
  /* ⑦ 帯が開いたまま床オン */
  await osu(P.ldk); await sleep(500); let s = await st(); ok(s.hoka.includes("部屋の帯"), "はじめ（床オフ）：部屋を押しても、部屋の帯が出ない");
  await page.click("#fl888Btn"); await sleep(600); s = await st(); ok(s.on && !s.hoka.length, "⑦ 帯が開いたまま［床］を押したのに、帯が残っている：" + s.hoka.join("・"));
  /* ①② 外壁の少し外から、図面を細かく押して回る */
  const d0 = await data(), warui = {}; const [x0, y0, x1, y1] = P.waku, NX = 9, NY = 13; let kazu = 0;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const p = [x0 - 700 + (x1 - x0 + 1400) * i / (NX - 1), y0 - 700 + (y1 - y0 + 1000) * j / (NY - 1)]; if (!(await osu(p))) continue; kazu++; await sleep(130); const q = await st(); q.hoka.concat(q.on ? [] : ["床オフになった"]).forEach(k => { warui[k] = (warui[k] || 0) + 1; }); if (!q.on) { await page.click("#fl888Btn"); await sleep(300); } }
  ok(!Object.keys(warui).length, "① 床オンで図面を押したら、床と関係ない物が開いた：" + Object.entries(warui).map(([k, v]) => k + " " + v + "か所").join("・"));
  ok(kazu > 60, "① 押せた所が少なすぎる（" + kazu + "か所。試しの前提）");
  ok(d0 === await data(), "② 床オンで（床を持たずに）押しただけで、家のデータが変わった");
  /* ③④ */
  await osu(P.ldk); await sleep(200); s = await st(); ok(/先に、下から床を選んで/.test(s.msg), "③ 床を持たずに部屋を押しても、次にする事が出ない：" + s.msg);
  await osu(P.tatami); await sleep(1300); s = await st(); ok(!!s.yuka && s.on, "④ 囲って作った床（畳）を押しても、床の帯が出ない・すぐ消える");
  /* ⑤ */
  const a = await yuka(); await page.click('#flstrip1100 [data-fk1100="floorFin"]'); await sleep(500); s = await st(); ok(s.moto === "floorFin", "⑤ 床を押したのに、持っている印が付かない");
  await osu(P.ldk); await sleep(800); ok(a !== await yuka(), "⑤ 床を持って部屋を押したのに、床が変わらない"); await page.click('#flstrip1100 [data-fk1100="floorFin"]'); await sleep(400);
  /* ⑥ */
  await page.click("#fl888Btn"); await sleep(500); await osu(P.tatami); await sleep(600); s = await st(); ok(!s.on && s.hoka.includes("部屋の帯") && !s.yuka, "⑥ 床オフで畳の部屋を押した時、部屋の帯でなく床の帯が出る（または何も出ない）");
  /* ⑧ */
  await page.click("#fl888Btn"); await sleep(500); await page.evaluate(() => KAKU3.sash(0)); await sleep(700); s = await st(); ok(!s.on && s.hoka.includes("k3SashBar"), "⑧ ほかの所から窓の帯を開いた時、床がオフにならない（両方出たまま）");
  await page.evaluate(() => KAKU3.sashClose());
  /* ⑨ */
  for (const [id, nm] of [["k2Wall", "壁"], ["k2Era", "消しゴム"], ["k2Grab", "つかむ"]]) { await page.click("#" + id); await sleep(400); await osu(P.ldk); await sleep(500); s = await st(); ok(!s.hoka.includes("部屋の帯") && !s.on, "⑨ ［" + nm + "］を持っているのに、部屋の帯（付ける・壁・天井）が出る・床もオンのまま"); await page.evaluate(() => { try { KAKU2.off(); } catch (e) {} }); await sleep(200); }
  ok(!(h.perr || []).length, "⑩ エラーで止まった：" + (h.perr || []).map(e => e.m).join(" / ").slice(0, 160));
  await h.close();
} catch (e) { ok(false, "試しの途中で止まった：" + String((e && e.message) || e).split("\n")[0].slice(0, 200)); }
finally { await browser.close(); await S0.close(); }
console.log(`床の試し：${out.length ? "×" : "○"} ${n - out.length}／${n}`);
out.forEach(x => console.log("  " + x));
