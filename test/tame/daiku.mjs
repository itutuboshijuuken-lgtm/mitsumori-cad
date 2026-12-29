// 網の試し：わざと壊したデータに、網6（大工の決まり・骨組み）を当てて、狙った網の目が捕まえるかを見る（設計 §0「どの段も確かめは同じ3つ」の①）。
// 使い方：node test/tame/daiku.mjs　（約50秒。きれいなら1行「網の試し：捕まえた N／N」）
// いつ回す：test/ami/08_daiku.mjs か、見回りの口の kozo()・hone()（src/mimawari.js）を直した時。
// やり方：確認の家と「台本：箱の新築」を開いて骨組みを読み、その写しを1か所ずつ壊して（束を消す・柱を短くする…）網に当てる。アプリは壊さない。
import { startServer, loadPlaywright, chromePath, openIe, boot, FONT_ENV } from "../lib/kiso.mjs";
import { ieList, ieRecord } from "../lib/ie.mjs";
import * as D from "../lib/daihon.mjs";
import * as A5 from "../ami/05_kata.mjs";
import * as A8 from "../ami/08_daiku.mjs";

const S = await startServer();
const pw = loadPlaywright();
const browser = await pw.chromium.launch({ executablePath: chromePath(), env: FONT_ENV, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const IE = { kakunin: ieRecord(ieList().find(x => x.key === "kakunin")), "dh-hako": D.kiroku(A5.KIMATTA.find(x => /箱の新築/.test(x.name)).d, {}),
  /* CAD-1210：束が立たない母屋の納め方（標準＝梁の間に掛ける）。ほかの2つ（小屋梁を下げる・欠いて乗せる）は、確認の家の記録に納め方だけ足して開く */
  "kakunin-sage": Object.assign(ieRecord(ieList().find(x => x.key === "kakunin")), { moyaOsame: "sage" }), "kakunin-kaki": Object.assign(ieRecord(ieList().find(x => x.key === "kakunin")), { moyaOsame: "kaki" }),
  /* CAD-1217：斜めの外壁の家（基準の家 naname-2f）。斜めの土台・胴差・壁量の網の目を試す */
  naname: ieRecord(ieList().find(x => x.key === "naname-2f")),
  /* CAD-1220：広間のある2階建て（基準の家 hiroma-2f）。下に柱も壁も無い 4,550 の床梁・小屋梁（1本物＝6m材）の網の目を試す */
  hiroma: ieRecord(ieList().find(x => x.key === "hiroma-2f")),
  /* CAD-1225：大引と大引の間に立つ間仕切りの柱（下に受けの大引を1本入れる家）。
     CAD-1231 から、ドアのある間仕切りの柱は 910 の通り＝大引の上に立つので、受けが出るのは「通りから外れた壁の端・取り合いの柱」だけ。台本 test/ie/daihon/hashira-uke.json（長さ 1,365 の袖壁の端の柱） */
  "dh-uke": D.kiroku(A5.nokoshita().find(x => x.file === "hashira-uke.json").d, {}),
  /* CAD-1231：ドアのある間仕切り（ドア 100〜878）。柱は 0・910・1,820・2,730・3,640。台本 test/ie/daihon/kuji-20814001.json */
  "dh-doa": D.kiroku(A5.nokoshita().find(x => x.file === "kuji-20814001.json").d, {}) };
const SRC = {};
try {
  for (const key of Object.keys(IE)) {
    const h = await openIe(browser, S.base, IE[key], { kakureta: false, seed: 777 });
    try {
      await boot(h, S.base);
      const d = await A8.atsume(h);
      const a = await h.page.evaluate(() => { let M1 = null, C = [], kami = []; try { M1 = MIMAWARI.mitsumori(); } catch (e) { M1 = { err: String(e.message) }; } try { C = MIMAWARI.chui(); } catch (e) {} try { kami = MIMAWARI.kami(); } catch (e) {} return { M1, C, kami }; });
      if (!a.kami.some(s => s.zu && s.zu.tsuka.length)) throw new Error(key + "：小屋伏図の札（data-mm）が読めない");
      if (!d || !d.k || !d.hn || d.hn.err) throw new Error(key + "：骨組みが読めない " + ((d && (d.err || (d.hn && d.hn.err))) || ""));
      SRC[key] = JSON.stringify({ k: d.k, h: d.hn, a });
    } finally { await h.close(); }
  }
} finally { await browser.close(); await S.close(); }

const load = h => JSON.parse(SRC[h]);
const run = d => { const L = []; const K = { add: (ami, kyu, key, t) => L.push({ kyu, key: key.split("|").slice(0, -1).join("|"), t }) }; A8.mikata({ k: d.k, hn: d.h }, d.a || null, { key: "x", name: "x" }, K); return L; };
const base = {}; for (const h of Object.keys(SRC)) base[h] = new Set(run(load(h)).map(x => x.key));
const near = (a, b, t = 3) => Math.abs(a - b) <= t;
/* [名前, 家, 狙う鍵（頭が合えばよい）, 壊し方] */
const T = [
  ["D18 階の高さ（歩く立体だけ古い 2,850）", "kakunin", "D18", d => { d.k.takasa.rittai = 2850; }],
  ["D18 階段の図だけ 2,640", "kakunin", "D18", d => { d.k.takasa.kaidanZu.forEach(z => { z.H = 2640; }); }],
  ["D4 母屋を壁の外へ", "dh-hako", "D4", d => { const m = d.k.koya985.mem.find(m => !m.top) , K = d.k.koya985; const hor = near(m.a[1], m.b[1]); const P = d.k.yane.P; if (hor) { const y = Math.min(...P.map(p => p[1])) - 300; K.tsuka.forEach(t => { if (near(t.y, m.a[1])) t.y = y; }); m.a[1] = m.b[1] = y; } else { const x = Math.min(...P.map(p => p[0])) - 300; K.tsuka.forEach(t => { if (near(t.x, m.a[0])) t.x = x; }); m.a[0] = m.b[0] = x; } }],
  ["D5 高い側の壁の上の受け材を消す", "kakunin", "D5", d => { const K = d.k.koya985; const hi = K.mem.reduce((x, y) => (y.zs > x.zs ? y : x)); K.mem = K.mem.filter(m => m !== hi); K.tsuka = K.tsuka.filter(t => !(Math.abs(t.zs - hi.zs) < 0.5)); }],
  ["D2n 母屋1本の束を全部消す", "dh-hako", "D2n", d => { const K = d.k.koya985, m = K.mem[2]; K.tsuka = K.tsuka.filter(t => t.k !== m.k || !!t.top !== !!m.top); }],
  ["D2 交わる所の束を1本消す", "dh-hako", "D2", d => { const K = d.k.koya985; const i = K.tsuka.findIndex(t => t.on === "beam"); if (i < 0) throw new Error("beam の束なし"); K.tsuka.splice(i, 1); }],
  ["D1 小屋梁を1本消す（受けの間が広がる）", "dh-hako", "D1", d => { const K = d.k.koya985; const cs = [...new Set(K.beams.map(b => b.c))].sort((a, b) => a - b); const c = cs[Math.floor(cs.length / 2)]; K.beams = K.beams.filter(b => b.c !== c); const hor = near(K.mem[0].a[1], K.mem[0].b[1]); K.tsuka = K.tsuka.filter(t => !near(hor ? t.x : t.y, c)); }],
  ["D3 束を梁の無い所へ動かす", "dh-hako", "D3", d => { const K = d.k.koya985, hor = near(K.mem[0].a[1], K.mem[0].b[1]); const t = K.tsuka.find(t => t.on === "beam"); if (hor) t.x += 455; else t.y += 455; }],
  ["D6 母屋を1通り消す（間隔 1,820）", "dh-hako", "D6", d => { const K = d.k.koya985, m = K.mem[2]; K.mem = K.mem.filter(x => x !== m); K.tsuka = K.tsuka.filter(t => t.k !== m.k || !!t.top !== !!m.top); }],
  ["D15 束なしの通りを、見積の字から消す", "kakunin", "D15", d => { let n = 0; d.a.M1.rows.forEach(r => { if (/^母屋/.test(r.name) && /束なし/.test(r.spec)) { r.spec = r.spec.replace(/・軒に近い.*?）/, ""); n++; } }); if (!n) throw new Error("束なしの字なし"); }],
  ["D15k 欠き込みが深いのに、注意を消す", "kakunin-kaki", "D15k", d => { const f = c => !/欠き込みが深すぎ/.test(c.t); const n = d.a.C.length + (d.k.checks || []).length; d.a.C = d.a.C.filter(f); d.k.checks = (d.k.checks || []).filter(f); if (d.a.C.length + d.k.checks.length === n) throw new Error("注意なし"); }],
  ["D15m 掛ける所を「欠く」に変える（深い欠き込みが残る）", "kakunin", "D15m", d => { const t = d.k.koya985.tsuka.find(t => t.kake); if (!t) throw new Error("掛ける所なし"); t.kaki = t.kx; t.kake = false; t.kx = 0; }],
  ["D15m 小屋梁を下げたのに、束の長さに入っていない", "kakunin-sage", "D15m", d => { const C = d.k.koya985; if (!(C.sage > 0)) throw new Error("下げていない"); const t = C.tsuka.find(t => t.on !== "wall" && !t.top); t.Lr -= C.sage; }],
  ["D15m 小屋梁を下げる量が足りない", "kakunin-sage", "D15m", d => { const C = d.k.koya985; if (!(C.sage > 0)) throw new Error("下げていない"); C.tsuka.forEach(t => { if (t.on !== "wall") t.Lr -= 40; }); C.sage -= 40; }],
  ["D15m 「欠いて乗せる」なのに、掛ける所がある", "kakunin-kaki", "D15m", d => { const t = d.k.koya985.tsuka.find(t => t.kaki > 40); if (!t) throw new Error("深い欠き込みなし"); t.kake = true; t.kx = t.kaki; t.kaki = 0; }],
  ["D15m 掛ける母屋を、ケラバの出まで伸ばす", "kakunin", "D15m", d => { const m = d.k.koya985.mem.find(m => m.kabe); if (!m) throw new Error("掛ける母屋なし"); const dx = m.b[0] - m.a[0], dy = m.b[1] - m.a[1], L = Math.hypot(dx, dy); m.b = [m.b[0] + dx / L * 300, m.b[1] + dy / L * 300]; }],
  ["D15c 掛ける所を、見積の字から消す", "kakunin", "D15c", d => { let n = 0; d.a.M1.rows.forEach(r => { if (/^母屋/.test(r.name) && /掛ける/.test(r.spec)) { r.spec = r.spec.replace(/。深く当たる.*?蟻掛け/, ""); n++; } }); if (!n) throw new Error("掛けるの字なし"); }],
  ["D20k 紙の「掛ける所」の三角を消す", "kakunin", "D20k", d => { const sh = d.a.kami.find(s => s.zu && s.zu.kake && s.zu.kake.length); if (!sh) throw new Error("三角なし"); sh.zu.kake = []; }],
  ["H4f 小屋梁を下げたのに、立体の梁が桁の天のまま", "kakunin-sage", "H4f", d => { const C = d.k.koya985; if (!(C.sage > 0)) throw new Error("下げていない"); const F = d.h.fl[d.h.fl.length - 1]; let n = 0; F.mem.forEach(m => { if (m.t === "beam" && m.g === "koya" && /^(hari|tobi)$/.test(m.p) && m.z1 - m.z0 > 100) { m.z0 += C.sage; m.z1 += C.sage; n++; } }); if (!n) throw new Error("小屋梁なし"); }],
  ["H8 小屋梁を下げて天井に当たるのに、注意を消す", "kakunin-sage", "H8", d => { const f = c => !/天井の上に納まりません/.test(c.t); const n = (d.k.checks || []).length; d.k.checks = (d.k.checks || []).filter(f); if (d.k.checks.length === n) throw new Error("注意なし"); }],
  ["D15s 短い束（束にならない）を、束が立つ事に", "kakunin", "D15s", d => { const t = d.k.koya985.tsuka.find(t => t.jika); if (!t) throw new Error("束なしの所なし"); t.jika = false; }],
  ["D22 矩計図の母屋の高さを 50 ずらす", "dh-hako", "D22", d => { d.k.roof.ms.forEach(m => { if (!m.top) m.L += 50; }); }],
  ["D20j 紙の「束なし」の印を消す", "kakunin", "D20j", d => { const sh = d.a.kami.find(s => s.zu && s.zu.jika && s.zu.jika.length); if (!sh) throw new Error("印なし"); sh.zu.jika = []; }],
  ["H5j 束なしで乗せる母屋を、立体で 40 持ち上げる", "kakunin", "H5j", d => { const F = d.h.fl[d.h.fl.length - 1], t = d.k.koya985.tsuka.find(t => t.jika && t.on === "beam"); if (!t) throw new Error("梁の上の束なしなし"); let n = 0; F.mem.forEach(m => { if (m.p === "moya" && (Math.abs(m.a[1] - t.y) < 5 && Math.abs(m.b[1] - t.y) < 5 || Math.abs(m.a[0] - t.x) < 5 && Math.abs(m.b[0] - t.x) < 5)) { m.z0 += 40; m.z1 += 40; n++; } }); if (!n) throw new Error("母屋なし"); }],
  ["H8 梁が天井より下なのに、注意を消す", "dh-hako", "H8", d => { const f = c => !/天井の上に納まりません/.test(c.t); const n = (d.k.checks || []).length; d.k.checks = (d.k.checks || []).filter(f); if (d.k.checks.length === n) throw new Error("注意なし"); }],
  ["D7 重い柱の下の立ち上がりを消す", "kakunin", "D7", d => { const Q = d.k.kiso; const on = (p, r) => r.ax === "x" ? near(p.y, r.c, 40) && p.x >= r.a - 40 && p.x <= r.b + 40 : near(p.x, r.c, 40) && p.y >= r.a - 40 && p.y <= r.b + 40; const c = Q.p1.find(p => p.bear && !Q.perim.some(r => on(p, r)) && Q.rises.some(r => on(p, r))); if (!c) throw new Error("内の重い柱なし"); Q.rises = Q.rises.filter(r => !on(c, r)); }],
  ["D7j 重い柱の真下に人通口", "kakunin", "D7j", d => { const Q = d.k.kiso; const j = Q.jin[0]; const p = Q.p1.find(p => p.bear && (j.ax === "x" ? near(p.y, j.c) : near(p.x, j.c))); if (!p) throw new Error("同じ通りの重い柱なし"); j.t = j.ax === "x" ? p.x : p.y; }],
  ["D8 軽い柱の下の大引を消す", "kakunin", "D8", d => { const Q = d.k.kiso; const c = Q.lightCols[0]; Q.obiki = Q.obiki.filter(o => !(o.ax === "y" ? near(o.c, c.x, 40) && c.y >= o.a - 40 && c.y <= o.b + 40 : near(o.c, c.y, 40) && c.x >= o.a - 40 && c.x <= o.b + 40)); }],
  ["D8 柱の下の受け（大引）を消す", "dh-uke", "D8", d => { const Q = d.k.kiso, n = Q.obiki.length; Q.obiki = Q.obiki.filter(o => !o.uke); if (Q.obiki.length === n) throw new Error("受けなし"); }],
  ["H2n 柱の下の受けを、立体から消す", "dh-uke", "H2n", d => { const u = d.k.kiso.obiki.find(o => o.uke); if (!u) throw new Error("受けなし"); const F = d.h.fl[0], n = F.mem.length, on = p => (u.ax === "y" ? near(p[0], u.c, 40) && p[1] >= u.a - 40 && p[1] <= u.b + 40 : near(p[1], u.c, 40) && p[0] >= u.a - 40 && p[0] <= u.b + 40); F.mem = F.mem.filter(m => !(m.t === "beam" && m.p === "obiki" && on(m.a) && on(m.b))); if (F.mem.length === n) throw new Error("立体に受けなし"); }],
  ["D8u 柱の下の受けの端を、大引から 300 離す", "dh-uke", "D8u", d => { const u = d.k.kiso.obiki.find(o => o.uke); if (!u) throw new Error("受けなし"); u.a += 300; u.len -= 300; }],
  ["D8v 受けの上の柱を消す", "dh-uke", "D8v", d => { const Q = d.k.kiso, u = Q.obiki.find(o => o.uke); if (!u) throw new Error("受けなし"); const on = c => (u.ax === "y" ? near(c.x, u.c, 40) && c.y > u.a + 60 && c.y < u.b - 60 : near(c.y, u.c, 40) && c.x > u.a + 60 && c.x < u.b - 60); const n = Q.p1.length; Q.p1 = Q.p1.filter(c => !on(c)); Q.lightCols = Q.lightCols.filter(c => !on(c)); if (Q.p1.length === n) throw new Error("上の柱なし"); }],
  ["D8w 受けと同じ所に小つなぎを重ねる", "dh-uke", "D8w", d => { const Q = d.k.kiso, u = Q.obiki.find(o => o.uke); if (!u) throw new Error("受けなし"); Q.ko.push({ ax: u.ax, c: u.c, a: u.a, b: u.b, len: u.len }); }],
  ["D21 ドアの先の柱を、910 の通りから 455 ずらす（前のアプリの立て方）", "dh-doa", "D21", d => { const r = d.k.fl[0].runs.find(r => r.kind === "p" && (r.ops || []).length); if (!r) throw new Error("ドアのある間仕切りなし"); const i = r.postT.findIndex(t => near(t, 910)); if (i < 0) throw new Error("910 の柱なし"); r.postT[i] = 1365; }],
  ["D21 ドアの手前の柱を、455 手前へずらす", "dh-doa", "D21", d => { const r = d.k.fl[0].runs.find(r => r.kind === "p" && (r.ops || []).length); if (!r) throw new Error("ドアのある間仕切りなし"); const i = r.postT.findIndex(t => near(t, 2730)); if (i < 0) throw new Error("2,730 の柱なし"); r.postT[i] = 2275; }],
  ["D22 見積の間仕切りの柱を、6本 少なくする（2階を1階にまとめた図で数えた時の本数）", "kakunin", "D22", d => { const r = d.a.M1.rows.find(r => /^新設間仕切り 柱/.test(r.name)); if (!r) throw new Error("新設間仕切り 柱 の行なし"); r.qty = (parseInt(r.qty, 10) - 6) + "本"; }],
  ["D22s 見積の間仕切りの間柱を、6本 少なくする", "kakunin", "D22s", d => { const r = d.a.M1.rows.find(r => /^新設間仕切り 間柱/.test(r.name)); if (!r) throw new Error("新設間仕切り 間柱 の行なし"); r.qty = (parseInt(r.qty, 10) - 6) + "本"; }],
  ["D9 2階の柱を何も無い所へ", "kakunin", "D9", d => { const B = d.k.build; const c = B.p2.find(c => c.N > 0.5 && c.x > 500 && c.y > 500); c.x += 300; c.y += 300; }],
  ["D10 2階の壁の下の梁を消す", "kakunin", "D10", d => { const B = d.k.build; const w = B.w2.find(w => !w.ext && w.b - w.a > 1500); if (!w) throw new Error("内の壁なし"); B.lines = B.lines.filter(l => !(l.ax === w.ax && near(l.c, w.c))); }],
  ["D11L 大引を 4.5m に", "kakunin", "D11L", d => { const o = d.k.kiso.obiki[0]; o.b = o.a + 4550; o.len = 4550; }],
  ["D11t 大引の束を1本消す", "kakunin", "D11t", d => { const Q = d.k.kiso, o = Q.obiki.find(o => o.len >= 2700); const i = Q.tsuka.findIndex(t => o.ax === "y" ? near(t.x, o.c) && t.y > o.a + 500 && t.y < o.b - 500 : near(t.y, o.c) && t.x > o.a + 500 && t.x < o.b - 500); if (i < 0) throw new Error("束なし"); Q.tsuka.splice(i, 1); }],
  ["D11n 大引を全部消す", "kakunin", "D11", d => { d.k.kiso.obiki = []; }],
  ["D12 土台の継ぎ目を柱の真下へ", "kakunin", "D12", d => { const Q = d.k.kiso, dd = Q.dodai.find(x => x.js && x.js.length); const p = Q.p1.find(p => dd.ax === "x" ? near(p.y, dd.c) && p.x > dd.a + 300 && p.x < dd.b - 300 : near(p.x, dd.c) && p.y > dd.a + 300 && p.y < dd.b - 300); dd.js[0] = dd.ax === "x" ? p.x : p.y; }],
  ["D12a 継ぎ目の近くのアンカーを消す", "kakunin", "D12a", d => { const Q = d.k.kiso, dd = Q.dodai.find(x => x.js && x.js.length), t = dd.js[0]; Q.anchors = Q.anchors.filter(a => !((dd.ax === "x" ? near(a.y, dd.c) : near(a.x, dd.c)) && Math.abs((dd.ax === "x" ? a.x : a.y) - t) <= 450)); }],
  ["D13n 土台1本のアンカーを全部消す", "kakunin", "D13n", d => { const Q = d.k.kiso, dd = Q.dodai[0]; Q.anchors = Q.anchors.filter(a => !(dd.ax === "x" ? near(a.y, dd.c) : near(a.x, dd.c))); }],
  ["D13 アンカーを間引く（間が 2.7m 超）", "kakunin", "D13", d => { const Q = d.k.kiso, dd = Q.dodai[0]; const on = Q.anchors.filter(a => dd.ax === "x" ? near(a.y, dd.c) : near(a.x, dd.c)).sort((p, q) => (dd.ax === "x" ? p.x - q.x : p.y - q.y)); const del = new Set(on.slice(1, -1)); Q.anchors = Q.anchors.filter(a => !del.has(a)); }],
  ["D13e 土台の端のアンカーを消す（置ける所があるのに）", "kakunin", "D13e", d => { const Q = d.k.kiso; let hit = null; Q.dodai.forEach(dd => { if (hit) return; const on = Q.anchors.filter(a => dd.ax === "x" ? near(a.y, dd.c) && a.x >= dd.a - 3 && a.x <= dd.b + 3 : near(a.x, dd.c) && a.y >= dd.a - 3 && a.y <= dd.b + 3).sort((p, q) => (dd.ax === "x" ? p.x - q.x : p.y - q.y)), t = a => (dd.ax === "x" ? a.x : a.y); if (on.length >= 2 && t(on[0]) - dd.a <= 300 && t(on[1]) - t(on[0]) >= 900 && !Q.jin.some(j => j.ax === dd.ax && near(j.c, dd.c) && j.t < dd.a + 1500)) hit = on[0]; }); if (!hit) throw new Error("端のアンカーなし"); Q.anchors = Q.anchors.filter(a => a !== hit); }],
  ["D14e 人通口を、土台の端のすぐ横へ（ほかに開けられる所がある）", "kakunin", "D14e", d => { const Q = d.k.kiso; let hit = null; Q.jin.forEach(j => { if (hit) return; const r = Q.rises.find(q => q.ax === j.ax && near(q.c, j.c) && j.t > q.a && j.t < q.b); if (!r || r.b - r.a < 1800 || j.t < r.a + 600 || j.t > r.b - 600) return; const cut = Q.dodai.some(q => q.ax !== r.ax && q.c > r.a + 1 && q.c < r.b - 1 && r.c >= q.a - 2 && r.c <= q.b + 2 && q.c < j.t); if (cut) return; const ps = Q.p1.filter(c => (j.ax === "x" ? near(c.y, j.c) : near(c.x, j.c))).map(c => (j.ax === "x" ? c.x : c.y)); if (ps.some(c => c > r.a + 100 && c < j.t + 700)) return; hit = [j, r]; }); if (!hit) throw new Error("動かせる人通口なし"); hit[0].t = hit[1].a + 455; }],
  ["D15r 床下点検口を、立ち上がりの真上へ（注意は出ていないまま）", "kakunin", "D15r", d => { const Q = d.k.kiso, o = (Q.hatchTk || [])[0], r = Q.rises.find(r => r.b - r.a > 1500); if (!o || !r) throw new Error("点検口か立ち上がりなし"); const m = (r.a + r.b) / 2; if (r.ax === "x") { o.x = m; o.y = r.c; } else { o.x = r.c; o.y = m; } }],
  ["D15r 掛かっていないのに、「掛かっています」の注意", "kakunin", "D15r", d => { d.k.checks = (d.k.checks || []).concat([{ lv: 2, t: "床下点検口が、基礎の立ち上がり（土台）の上に掛かっています：土台は切れないので、ここには付きません。" }]); }],
  ["D14 耐力壁の下に人通口", "kakunin", "D14", d => { const Q = d.k.kiso, t = Q.tw.find(t => t.kind && t.kind !== "none" && t.b - t.a >= 900), j = Q.jin[0]; j.ax = t.ax; j.c = t.c; j.t = (t.a + t.b) / 2; }],
  ["D14g 人通口を全部消して注意も消す", "kakunin", "D14g", d => { d.k.kiso.jin = []; d.a.C = d.a.C.filter(c => !/人通口でつながらない/.test(c.t)); d.k.checks = (d.k.checks || []).filter(c => !/人通口でつながらない/.test(c.t)); }],
  ["D16 2階の床の梁を 4.5m の1本に", "kakunin", "D16", d => { const l = d.k.build.lines[0]; l.pcs[0].b = l.pcs[0].a + 4550; l.pcs[0].len = 4550; }],
  ["D19h 見積にひねり金物", "kakunin", "D19h", d => { d.a.M1.rows.push({ koji: "木工事", name: "ひねり金物", spec: "", qty: "20個", genka: 0, uri: 0 }); }],
  ["D19t タルキックの行を消す", "kakunin", "D19t", d => { d.a.M1.rows = d.a.M1.rows.filter(r => !/タルキック/.test(r.name)); }],
  ["D19n 振れ止めを 30×105 に", "dh-hako", "D19n", d => { let n = 0; d.a.M1.rows.forEach(r => { if (/振れ止め/.test(r.name)) { r.spec = r.spec.replace("15×90", "30×105"); n++; } }); if (!n) throw new Error("振れ止めの行なし"); }],
  ["D19c 通し柱の長さの字を変える", "kakunin", "D19c", d => { let n = 0; d.a.M1.rows.forEach(r => { if (/^通し柱/.test(r.name)) { r.spec = r.spec.replace(/長さ[\d,]+/, "長さ5,180"); n++; } }); if (!n) throw new Error("通し柱の行なし"); }],
  ["D17 ドアを決まりと逆へ（今の向き）", "kakunin", "D17", d => { let n = 0; d.k.fl.forEach(F => (F.tobira || []).forEach(t => { if (/開き/.test(t.name || "")) { t.flip = (t.flip || 0) ^ 1; n++; } })); if (!n) throw new Error("開き戸なし"); }],
  ["D17r おすすめの向きを逆へ", "kakunin", "D17r", d => { let n = 0; d.k.fl.forEach(F => (F.tobira || []).forEach(t => { if (/開き/.test(t.name || "") && t.rec != null) { t.rec = t.rec ^ 1; n++; } })); if (!n) throw new Error("rec のある開き戸なし"); }],
  ["D20t 紙の束を1本、家の外へ", "dh-hako", "D20t", d => { const z = d.a.kami.find(s => s.zu && s.zu.tsuka.length).zu; z.tsuka[0] = [z.tsuka[0][0] + 910, z.tsuka[0][1] - 2000]; }],
  ["D20m 紙の母屋を 455 ずらす（軒の逆から数えた形）", "kakunin", "D20m", d => { const z = d.a.kami.find(s => s.zu && s.zu.moya.length).zu; const hz = z.moya[0][1] === z.moya[0][3]; z.moya.forEach(v => { if (hz) { v[1] += 455; v[3] += 455; } else { v[0] += 455; v[2] += 455; } }); }],
  ["D20h 紙の小屋梁を 910 ずらす（逆の端から数えた形）", "dh-hako", "D20h", d => { const z = d.a.kami.find(s => s.zu && s.zu.hari.length).zu; const vt = z.hari[0][0] === z.hari[0][2]; z.hari.forEach(v => { if (vt) { v[0] += 910; v[2] += 910; } else { v[1] += 910; v[3] += 910; } }); }],
  ["H1 柱を 200 短く", "kakunin", "H1", d => { const c = d.h.fl[0].mem.find(m => m.t === "post" && m.p === "hashira" && m.z1 > 2300); c.z1 -= 200; }],
  ["H1k 柱を 100 長く", "kakunin", "H1k", d => { const c = d.h.fl[1].mem.find(m => m.t === "post" && m.p === "hashira" && m.z1 > 2300); c.z1 += 100; }],
  ["H2 柱の足を 60 浮かす", "kakunin", "H2", d => { const c = d.h.fl[0].mem.find(m => m.t === "post" && m.p === "hashira" && m.z1 > 2300); c.z0 += 60; }],
  ["H3 梁の端の柱を消す", "dh-hako", "H3", d => { const F = d.h.fl[0]; const b = F.mem.find(m => m.t === "beam" && m.p === "hari"); if (!b) throw new Error("梁なし"); F.mem = F.mem.filter(m => !((m.t === "post") && Math.hypot(m.x - b.a[0], m.y - b.a[1]) < 60) && !(m.t === "beam" && m !== b && /keta|hari/.test(m.p) && (Math.hypot(m.a[0] - b.a[0], m.a[1] - b.a[1]) < 60 || Math.hypot(m.b[0] - b.a[0], m.b[1] - b.a[1]) < 60 || (near(m.a[1], m.b[1]) && near(m.a[1], b.a[1], 60) && Math.min(m.a[0], m.b[0]) < b.a[0] && Math.max(m.a[0], m.b[0]) > b.a[0]) || (near(m.a[0], m.b[0]) && near(m.a[0], b.a[0], 60) && Math.min(m.a[1], m.b[1]) < b.a[1] && Math.max(m.a[1], m.b[1]) > b.a[1])))); }],
  ["H4f 小屋束の足を 50 浮かす", "dh-hako", "H4f", d => { const F = d.h.fl[d.h.fl.length - 1]; const t = F.mem.find(m => m.p === "tsuka2" && m.z1 - m.z0 > 150); t.z0 += 50; }],
  ["H4h 小屋束の頭を 50 下げる", "dh-hako", "H4h", d => { const F = d.h.fl[d.h.fl.length - 1]; const t = F.mem.find(m => m.p === "tsuka2" && m.z1 - m.z0 > 150); t.z1 -= 50; }],
  ["H5u 束を立体から消す（母屋と梁の間が空いたまま）", "dh-hako", "H5u", d => { const F = d.h.fl[d.h.fl.length - 1]; const t = F.mem.find(m => m.p === "tsuka2" && m.z1 - m.z0 > 150 && F.mem.some(b => b.p === "hari" && b.g === "koya" && Math.abs((b.a[0] + b.b[0]) / 2 - (m.x0 + m.x1) / 2) < 60 && Math.abs(b.a[0] - b.b[0]) < 2)); if (!t) throw new Error("梁の上の束なし"); F.mem = F.mem.filter(m => m !== t); }],
  ["H7n 屋根を受ける内部の桁を立体から消す", "dh-hako", "H7n", d => { const Y = d.k.koya, F = d.h.fl[d.h.fl.length - 1]; const l = Y.lines[0]; const before = F.mem.length; F.mem = F.mem.filter(m => !(m.t === "beam" && /keta|hari/.test(m.p) && (Y.bax === "x" ? near(m.a[1], l.c) && near(m.b[1], l.c) : near(m.a[0], l.c) && near(m.b[0], l.c)) && !(m.a[0] <= 1 && m.b[0] <= 1))); if (F.mem.length === before) throw new Error("消す桁なし c=" + l.c + " bax=" + Y.bax); }],
  ["H7h 内部の桁を 105 に細く", "kakunin", "H7h", d => { const Y = d.k.koya, F = d.h.fl[d.h.fl.length - 1]; let n = 0; (Y.uke || []).forEach(u => F.mem.forEach(m => { if (m.t === "beam" && /keta|hari/.test(m.p) && (m.g === "hone" || m.g === "koya") && (Y.bax === "x" ? near(m.a[1], u.c) && near(m.b[1], u.c) : near(m.a[0], u.c) && near(m.b[0], u.c)) && m.z1 - m.z0 > 106) { m.z1 = m.z0 + 105; n++; } })); if (!n) throw new Error("太い内部の桁なし"); }],
  ["H7k 小屋梁を 105 に細く", "kakunin", "H7k", d => { const F = d.h.fl[d.h.fl.length - 1]; let n = 0; F.mem.forEach(m => { if (m.t === "beam" && m.p === "hari" && m.g === "koya" && m.z1 - m.z0 > 106) { m.z0 = m.z1 - 105; n++; } }); if (!n) throw new Error("小屋梁なし"); }],
  /* ---- 斜めの外壁（CAD-1211〜1217） ---- */
  ["D23 斜めの壁の筋交いを、近い向きに丸ごと数える（前の数え方）", "naname", "D23", d => { const T = d.k.fl[0].taiheki, g = T.segs.find(g => Math.abs(g.b[0] - g.a[0]) > 2 && Math.abs(g.b[1] - g.a[1]) > 2 && g.solid && g.L >= 890); if (!g) throw new Error("斜めの壁の区間なし");
    const dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1], L = Math.hypot(dx, dy), was = g.bai || 0, fx = (dx / L) ** 2; T.have.x -= L / 10 * was * fx; T.have.y -= L / 10 * was * (1 - fx); g.kind = "kata"; g.bai = 2; if (Math.abs(dx) >= Math.abs(dy)) T.have.x += L / 10 * 2; else T.have.y += L / 10 * 2; }],
  ["D24 四分割の必要量を 幅×1/4 の四角に戻す", "naname", "D24", d => { const F = d.k.fl[0], T = F.taiheki, q = T.q.x, xs = F.soto.map(p => p[0]); q.req0 = q.req1 = (Math.max(...xs) - Math.min(...xs)) * q.q4 / 1e6 * T.rq.coef; }],
  ["D24 帯ごとの必要量を消す", "naname", "D24", d => { const q = d.k.fl[0].taiheki.q.y; delete q.req0; delete q.req1; }],
  ["D11q 斜めの土台に当たる大引を消す", "naname", "D11q", d => { const Q = d.k.kiso, n = Q.obiki.length; Q.obiki = Q.obiki.filter(o => !(o.sk > 0)); if (Q.obiki.length === n) throw new Error("斜めに切る大引なし"); }],
  ["D13 斜めの土台のアンカーを間引く（間が 2.7m 超）", "naname", "D13", d => { const Q = d.k.kiso, dd = Q.dodaiD.reduce((x, y) => (y.L > x.L ? y : x)); const on = Q.anchorsD.filter(a => a.di === dd.di).sort((p, q) => p.t - q.t); if (on.length < 3) throw new Error("アンカーが少ない"); const del = new Set(on.slice(1, -1)); Q.anchorsD = Q.anchorsD.filter(a => !del.has(a)); }],
  ["D13n 斜めの土台のアンカーを全部消す", "naname", "D13n", d => { const Q = d.k.kiso, dd = Q.dodaiD[0]; Q.anchorsD = Q.anchorsD.filter(a => a.di !== dd.di); }],
  ["D7 斜めの外壁の立ち上がりを消す", "naname", "D7", d => { const Q = d.k.kiso; if (!(Q.perimD || []).length) throw new Error("斜めの立ち上がりなし"); Q.perimD = []; }],
  ["D16 斜めの胴差を 4.5m の1本に", "naname", "D16", d => { const l = (d.k.build.linesD || [])[0]; if (!l) throw new Error("斜めの胴差なし"); l.pcs[0].b = l.pcs[0].a + 4550; l.pcs[0].len = 4550; }],
  /* ---- 4m材に入らない1スパンの梁（1本物＝6m材）と、刻みの一覧（CAD-1220） ---- */
  ["D16 4m材に入らない床梁なのに、「1本物（6m材）」の注意を消す", "hiroma", "D16", d => { const B = d.k.build, n = B.warn.length; B.warn = B.warn.filter(w => !/1本物（6m材）/.test(w.t)); if (B.warn.length === n) throw new Error("注意なし"); }],
  ["D16 床梁の1スパンを 6.4m に（「届きません」の注意が無い）", "hiroma", "D16", d => { let hit = null; d.k.build.lines.forEach(l => l.pcs.forEach(p => { if (!hit && p.len > 4000) hit = [l, p]; })); if (!hit) throw new Error("長い床梁なし"); const [l, p] = hit, sp = l.spans.find(g => g.a >= p.a - 1 && g.b <= p.b + 1); p.b = p.a + 6370; p.len = 6370; if (sp) sp.b = p.b; }],
  ["D16 小屋梁の1スパンを 6.4m に（「届きません」の注意が無い）", "hiroma", "D16|小屋梁6", d => { const s = d.k.koya.beams[0].spans[0]; s.L = 6370; s.b = s.a + 6370; }],
  ["D25 刻みの一覧の床梁を1本消す", "hiroma", "D25", d => { const Z = d.k.kizami, i = Z.rows.findIndex(r => r.nm === "2階床梁"); if (i < 0) throw new Error("床梁の行なし"); Z.rows.splice(i, 1); }],
  ["D25 刻みの一覧の胴差を、4mごとに切り直す（前の切り方）", "kakunin", "D25", d => { const r = d.k.kizami.rows.find(r => r.nm === "胴差" && r.L > 2000); if (!r) throw new Error("胴差の行なし"); r.L -= 910; d.k.kizami.rows.push(Object.assign({}, r, { L: 910 })); }],
  ["D25s 刻みの一覧の床梁のせいを変える", "hiroma", "D25s", d => { const r = d.k.kizami.rows.find(r => r.nm === "2階床梁"); if (!r) throw new Error("床梁の行なし"); r.sec = "105×480"; }],
  ["D25r 刻みの一覧の梁を、赤字（支えの無い所で継ぐ）に", "hiroma", "D25r", d => { const r = d.k.kizami.rows.find(r => r.nm === "2階床梁"); if (!r) throw new Error("床梁の行なし"); r.warn = 1; }],
  ["D25z 長い床梁の材の欄を 4m に", "hiroma", "D25z", d => { const r = d.k.kizami.rows.find(r => /^(胴差|2階床梁)$/.test(r.nm) && r.stT === "6m"); if (!r) throw new Error("6m の行なし"); r.stT = "4m"; r.st = 4000; }],
  ["D16m 見積の床梁の「1本物」の行を消す", "hiroma", "D16m", d => { const n = d.a.M1.rows.length; d.a.M1.rows = d.a.M1.rows.filter(r => !(/^(胴差|2階床梁)/.test(r.name) && /1本物/.test(r.spec))); if (d.a.M1.rows.length === n) throw new Error("1本物の行なし"); }],
  ["D16m 見積の床梁に「4m以下の材を継ぐ」", "kakunin", "D16m", d => { const r = d.a.M1.rows.find(r => /^2階床梁/.test(r.name)); if (!r) throw new Error("床梁の行なし"); r.spec += "（4m以下の材を継ぐ）"; }],
  ["H1c 納まるはずの細い梁を、天井より下へ（注意が出ている家）", "hiroma", "H1c", d => { const m = d.h.fl[0].mem.find(m => m.t === "beam" && m.g === "ten" && /^(keta|hari)$/.test(m.p) && m.z1 - m.z0 <= 150); if (!m) throw new Error("細い梁なし"); m.z0 -= 400; m.z1 -= 400; }],
  ["H1c 2階の床の梁を、天井より下へ", "kakunin", "H1c", d => { const m = d.h.fl[0].mem.find(m => m.t === "beam" && m.g === "ten" && /^(keta|hari)$/.test(m.p)); if (!m) throw new Error("梁なし"); m.z0 -= 400; m.z1 -= 400; }],
  ["H7y 2階の床の梁を 105 に細く", "kakunin", "H7y", d => { let n = 0; d.h.fl.forEach(F => F.mem.forEach(m => { if (m.t === "beam" && m.p === "hari" && (m.g === "ten" || m.g === "yuka") && m.z1 - m.z0 > 200) { m.z0 = m.z1 - 105; n++; } })); if (!n) throw new Error("太い床梁なし"); }],
];
let ok = 0; const ng = [];
for (const [nm, h, want, fn] of T) {
  const d = load(h); let err = "";
  try { fn(d); } catch (e) { err = String(e.message); }
  const L = err ? [] : run(d), neu = L.filter(x => !base[h].has(x.key));
  const hit = neu.find(x => x.key.startsWith(want));
  if (hit) ok++; else ng.push(`${nm}${err ? "（壊せない：" + err + "）" : ""} → 新しく出た網の目：${neu.map(x => x.key).join("・") || "なし"}`);
}
console.log(`網の試し：捕まえた ${ok}／${T.length}` + (ng.length ? "　もれ ↓" : "（わざと壊した所を、全部の網の目が捕まえた）"));
ng.slice(0, 10).forEach(x => console.log("  × " + x));
process.exit(ng.length ? 1 : 0);
