// 網5　画面（設計 §6 網5）：見えているボタンを押して回るロボット・画面の決まり・図面の字の重なり
import fs from "node:fs";
import path from "node:path";
import { OUT, sleep } from "../lib/kiso.mjs";
import * as KJ from "../lib/kijun.mjs";

const AMI = "画面";
/* 押さない物（消す・外へ送る・お金・写真・マイク…） */
const OSANAI = /おかしい|消す|削除|消去|クラウド|ログイン|サインイン|共有|送る|LINE|印刷|PDF|ダウンロード|書き出|読み込|写真|カメラ|マイク|声で|購入|課金|料金|プラン|新しい現場|newBtn|描き直|やり直|リセット|初期化|全部消|ゴミ|捨て|AI|share|photo|mic|save|保存して|ログアウト|現場一覧|close.*app|tutAgain|練習|はじめから/i;
/* ページの中で：今の画面の様子（押せる物・決まりの点検） */
function kansatsu() {
  const vw = innerWidth, vh = innerHeight, out = { b: [], g2: [], g9: [], g6: [], g5: [], g7: 0 };
  const lab = e => ((e.innerText || "").trim() || e.getAttribute("aria-label") || e.title || (e.querySelector("img") && e.querySelector("img").alt) || e.id || "").replace(/\s+/g, " ").trim().slice(0, 24);
  const els = [...document.querySelectorAll("button,[role=button],a[href],.btn,[onclick],input[type=button],summary")];
  const seenPar = new Map();
  els.forEach(e => {
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.right <= 0 || r.top >= vh || r.left >= vw) return;
    const cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity < 0.05 || e.disabled) return;
    const cx = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(vh - 1, Math.max(0, r.top + r.height / 2)), hit = document.elementFromPoint(cx, cy);
    if (!hit || !(hit === e || e.contains(hit) || hit.contains(e))) return;   /* 上に何か被っていて押せない */
    const L = lab(e);
    out.b.push({ L, id: e.id || "", x: Math.round(cx), y: Math.round(cy), w: Math.round(r.width), h: Math.round(r.height) });
    if (e.scrollWidth > e.clientWidth + 2 && cs.overflow !== "visible" && (e.innerText || "").trim()) out.g5.push(L);
    const kaiten = (() => { let q = e.parentElement; while (q && q !== document.body) { const c = getComputedStyle(q); if (/(auto|scroll)/.test(c.overflowY + c.overflowX) && (q.scrollHeight > q.clientHeight + 2 || q.scrollWidth > q.clientWidth + 2)) return true; q = q.parentElement; } return false; })();
    if ((r.right > vw + 1 || r.bottom > vh + 1) && !kaiten) out.g5.push(L + "（画面の外にはみ出し）");   /* 指で動かせる一覧の中は、はみ出してよい */
    if (r.width < 40 && r.height < 40) out.g7++;
    const par = e.parentElement; if (par && L) { const k = par; const m = seenPar.get(k) || new Map(); m.set(L, (m.get(L) || 0) + 1); seenPar.set(k, m); }
  });
  seenPar.forEach(m => m.forEach((n, L) => { if (n > 1 && L.length > 1) out.g6.push(L + "×" + n); }));
  /* 見えている字：undefined・NaN・アプリの中の名前 */
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t, nn = 0;
  while ((t = tw.nextNode()) && nn < 4000) { nn++; const s = t.nodeValue; if (!s || !s.trim()) continue; const p = t.parentElement; if (!p || p.closest("script,style,svg title")) continue; const r = p.getBoundingClientRect(); if (r.width < 1 || r.bottom <= 0 || r.top >= vh) continue; const cs = getComputedStyle(p); if (cs.visibility === "hidden" || cs.display === "none") continue;
    const m = s.match(/\bundefined\b|\bNaN\b|\[object [A-Za-z]+\]|\bnull\b/); if (m) out.g2.push(s.trim().slice(0, 40));
    const w = (s.match(/(?<![A-Za-z0-9@#_-])[a-z]+[A-Z][a-zA-Z0-9]*(?![A-Za-z0-9-])|(?<![A-Za-z0-9@#_.-])[a-z]{2,}\d{2,}[a-z]*(?![A-Za-z0-9.-])/g) || []); if (w.length) out.g9.push(w[0] + "（" + s.trim().slice(0, 24) + "）"); }
  out.sig = out.b.map(x => x.L || x.id).sort().join("|").slice(0, 3000);
  return out;
}
/* 図面（画面の svg）の字の重なり（画面の上の座標で） */
function zumenKasanari() {
  const pt = (M, x, y) => ({ x: M.a * x + M.c * y + M.e, y: M.b * x + M.d * y + M.f });
  const axes = P => P.map((p, i) => { const q = P[(i + 1) % P.length]; return { x: -(q.y - p.y), y: q.x - p.x }; });
  const proj = (P, a) => { let lo = Infinity, hi = -Infinity; P.forEach(p => { const v = p.x * a.x + p.y * a.y; lo = Math.min(lo, v); hi = Math.max(hi, v); }); return [lo, hi]; };
  const kas = (A, B) => { for (const a of axes(A).concat(axes(B))) { const [a0, a1] = proj(A, a), [b0, b1] = proj(B, a); if (a1 <= b0 || b1 <= a0) return false; } return true; };
  const T = [];
  /* CAD-1228：図面の画面（#zumenRoot）が開いている時は、その中の字だけ数える。前は、下に隠れている前の平面図（#plan・#planCmp）の字も一緒に数えていて、
     見えていない寸法の字と、上の画面の表の字が「重なった」事になっていた（例：容積率｜3,640）。隠れた層の位置は読み込みの速さで変わるので、
     同じ家・同じアプリでも、機械が遅いと数が変わった（GitHub の回で 1→2。CPU を 6倍おそくすると手元でも同じ。12/29） */
  const root = (window.ZUMEN && ZUMEN.isOpen && ZUMEN.isOpen() && document.getElementById("zumenRoot")) || document;
  root.querySelectorAll("svg text").forEach(el => { const s = (el.textContent || "").trim(); if (!s) return; const cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity < 0.05) return; const r0 = el.getBoundingClientRect(); if (r0.width < 1 || r0.bottom < 0 || r0.top > innerHeight) return;
    let bb; try { bb = el.getBBox(); } catch (e) { return; } const M = el.getScreenCTM(); if (!M) return;
    const P = [pt(M, bb.x + bb.width * .02, bb.y + bb.height * .15), pt(M, bb.x + bb.width * .98, bb.y + bb.height * .15), pt(M, bb.x + bb.width * .98, bb.y + bb.height * .85), pt(M, bb.x + bb.width * .02, bb.y + bb.height * .85)];
    const halo = /255, 255, 255/.test(cs.stroke || "") && (parseFloat(cs.strokeWidth) || 0) > 0;
    T.push({ s, P, halo, c: { x: (P[0].x + P[2].x) / 2, y: (P[0].y + P[2].y) / 2 }, minx: Math.min(...P.map(p => p.x)), maxx: Math.max(...P.map(p => p.x)), miny: Math.min(...P.map(p => p.y)), maxy: Math.max(...P.map(p => p.y)) }); });
  /* CAD-1230（G3b）：平面図の svg の中の字どうし。上の数え方は「まわりを白く抜いた字」を外している（わざと線の上に書く字）ので、
     「アクセント」「CL」「天井点検口」などの小さい字が重なっていても見えなかった（翔伍が見つけた 12/29）。ここは白抜きの字も全部数える。いつも 0 */
  const sv = root.querySelector('svg[aria-label="平面図"]'), H = []; let k = 0; const krei = [];
  if (sv) sv.querySelectorAll("text").forEach(el => { const s = (el.textContent || "").trim(); if (!s) return; for (let p = el; p && p !== sv; p = p.parentNode) { const c = getComputedStyle(p); if (c.display === "none" || c.visibility === "hidden" || +c.opacity < 0.05) return; }
    const b = el.getBBox(), M = el.getScreenCTM(); if (!M) return; const Q = [[b.x, b.y + b.height * .17], [b.x + b.width, b.y + b.height * .17], [b.x + b.width, b.y + b.height * .83], [b.x, b.y + b.height * .83]].map(([x, y]) => pt(M, x, y)); H.push({ s, P: Q }); });
  for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) if (kas(H[i].P, H[j].P)) { k++; if (krei.length < 4) krei.push(H[i].s.slice(0, 12) + "｜" + H[j].s.slice(0, 12)); }
  T.sort((a, b) => a.minx - b.minx); let n = 0; const rei = [];
  for (let i = 0; i < T.length; i++) { const a = T[i]; if (a.halo) continue; for (let j = i + 1; j < T.length && T[j].minx < a.maxx; j++) { const b = T[j]; if (b.halo || b.miny >= a.maxy || a.miny >= b.maxy) continue; if (a.s === b.s && Math.hypot(a.c.x - b.c.x, a.c.y - b.c.y) < 2) continue; if (kas(a.P, b.P)) { n++; if (rei.length < 3) rei.push(a.s.slice(0, 12) + "｜" + b.s.slice(0, 12)); } } }
  return { n, rei, ji: T.length, k, krei };
}
const kansatsuS = kansatsu.toString(), zumenS = zumenKasanari.toString();
const look = p => p.evaluate(fn => (0, eval)("(" + fn + ")")(), kansatsuS);
async function shizuka(p) { await sleep(250); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))).catch(() => {}); await sleep(150); }

/* CAD-1209：開いた直後の図面の大きさは、読み込みの速さで少し変わる（図面を置く場所の高さが決まる前に「全体を入れる」を計算する事がある＝同じ家でも重なりが 1 になったり 2 になったりした）。
   数える前に［全体を見る］の形にそろえて描き直す＝何回数えても同じ数になる（5軒×3回で確かめた）。前の晩の数と比べる時は、そろえて数えた数（印「全体」）どうしだけ比べる */
export const ZUMEN_SHIRUSHI = "全体・表の画面";   /* CAD-1228：数え方を変えたら印も変える（前の晩の、前の数え方の数とは比べない） */
export async function zumen(h) {
  await h.page.evaluate(() => { try { if (window.ZUMEN && ZUMEN.isOpen && ZUMEN.isOpen()) { ZUMEN.home(); ZUMEN.redraw(); } } catch (e) {} }).catch(() => {});
  await shizuka(h.page);
  return h.page.evaluate(fn => (0, eval)("(" + fn + ")")(), zumenS);
}
/* ロボット：見えているボタンを押して回る（深さ3まで）。押すたびに画面の決まりを見る。元に戻すのは開き直し */
export async function robot(h, it, K, opt = {}) {
  const { maxKai = 150, made = Date.now() + 4 * 60000, botan = new Set(), fukasa = 3 } = opt;
  const p = h.page, ie = it.name, visited = new Set(), queue = [[]];
  let kai = 0; const e0 = { perr: h.perr.length, kak: h.nKakureta };
  const reset = async () => { await p.reload({ waitUntil: "load" }); await p.waitForFunction(() => window.MIMAWARI && typeof calc === "function", null, { timeout: 60000 }); await sleep(1800); };
  const tap = async b => { try { await p.touchscreen.tap(b.x, b.y); } catch (e) { await p.mouse.click(b.x, b.y).catch(() => {}); } await shizuka(p); };
  const zuTe = async () => { const L = await p.evaluate(() => { const g = MIMAWARI.gamen; if (!g) return []; return g.heya().map(r => Object.assign({ k: "部屋" }, r)).concat(g.kabe().map(r => Object.assign({ k: "壁" }, r))).map(r => { const xy = g.xy(r.p[0], r.p[1]); return xy ? { L: r.k + "：" + r.name, x: Math.round(xy[0]), y: Math.round(xy[1]), w: 1, h: 1, id: "" } : null; }).filter(r => r && r.x > 0 && r.y > 60 && r.x < innerWidth && r.y < innerHeight - 90); }).catch(() => []); return L; };
  const replay = async path0 => { for (const L of path0) { const o = await look(p); let b = o.b.find(x => (x.L || x.id) === L); if (!b && /^(部屋|壁)：/.test(L)) b = (await zuTe()).find(x => x.L === L); if (!b) return false; await tap(b); } return true; };
  const mitsuCheck = async where => {
    const e = await p.evaluate(() => { try { const M = MIMAWARI.mitsumori(); const bad = M.rows.filter(r => /NaN|undefined|\[object|Infinity/.test(r.name + r.spec + r.qty) || !isFinite(+r.genka) || +r.genka < 0).slice(0, 2).map(r => (r.name || "（名前なし）") + "：" + String(r.qty) + " " + Math.round(+r.genka)); return { n: M.rows.length, bad, mitsu: M.mitsu, ok: isFinite(+M.mitsu) }; } catch (x) { return { err: String((x && x.message) || x).slice(0, 120) }; } }).catch(() => null);
    if (!e) return;
    if (e.err) K.add(AMI, "shiraseru", "G0|" + e.err.replace(/\d+/g, "#").slice(0, 60), `押したら見積が数えられなくなった（${where}）：${e.err}`, ie, "G0|" + e.err.replace(/\d+/g, "#").slice(0, 60));
    else if (e.bad.length || !e.ok) K.add(AMI, "shiraseru", "G0b|" + (e.bad[0] || "合計").replace(/[\d.-]+/g, "#").slice(0, 50), `押したら見積におかしな値（${where}）：${e.bad.join("／") || "合計が数でない"}`, ie, "G0b|" + (e.bad[0] || "合計").replace(/[\d.-]+/g, "#").slice(0, 50));
  };
  const check = async (o, where) => {
    o.g2.forEach(s => K.add(AMI, "shiraseru", "G2|" + s.replace(/\d+/g, "#").slice(0, 30), `画面に「undefined・NaN・null」が出た（${where}）：${s}`, ie, "G2|" + s.replace(/\d+/g, "#").slice(0, 30)));
    o.g9.forEach(s => K.add(AMI, "kiroku", "G9|" + s.split("（")[0], `画面にアプリの中の名前が出た（${where}）：${s}`, ie, "G9|" + s.split("（")[0]));
    o.g6.forEach(s => K.add(AMI, "kiroku", "G6|" + s.replace(/\d+/g, "#"), `同じ所に同じ字のボタンが2つ以上（${where}）：${s}`, ie, "G6|" + s));
    o.g5.forEach(s => K.add(AMI, "kiroku", "G5|" + s.replace(/\d+/g, "#"), `ボタンの字が切れている・画面の外（${where}）：${s}`, ie, "G5|" + s));
    if (h.perr.length > e0.perr) { h.perr.slice(e0.perr).forEach(e => K.add(AMI, "shiraseru", "G1|" + e.m.replace(/\d+/g, "#").slice(0, 60), `押したらエラーで止まった（${where}）：${e.m}`, ie, "G1|" + e.m.replace(/\d+/g, "#").slice(0, 60))); e0.perr = h.perr.length; }
  };
  while (queue.length && kai < maxKai && Date.now() < made) {
    const path0 = queue.shift();
    await reset(); if (!(await replay(path0))) continue;
    const o = await look(p); if (visited.has(o.sig) && path0.length) continue; visited.add(o.sig);
    const where0 = path0.length ? path0.join(" → ") : "最初の画面";
    o.b.forEach(b => botan.add([where0.slice(0, 60), b.L || "（字なし）", b.id, b.w + "×" + b.h].join("\t")));
    await check(o, where0);
    const cand = o.b.filter(b => !OSANAI.test((b.L || "") + " " + b.id)).concat(path0.length === 0 ? await zuTe() : []);
    for (const b of cand) {
      if (kai >= maxKai || Date.now() >= made) break;
      const key = path0.concat([b.L || b.id]).join(" → ");
      if (visited.has("押した:" + key)) continue; visited.add("押した:" + key);
      kai++;
      const before = o.sig; h.phase = "画面：" + key.slice(0, 40);
      await tap(b);
      const o2 = await look(p);
      await check(o2, key);
      if (opt.mitsu !== false) await mitsuCheck(key);
      if (o2.sig !== before && path0.length < fukasa - 1) queue.push(path0.concat([b.L || b.id]));
      if (o2.sig !== before) { await reset(); if (!(await replay(path0))) break; }
    }
  }
  return { kai, gamen: visited.size };
}
export function kijunKaku(it, z) { KJ.kaku(it.key, "gamen", ["zumen｜" + z.n + "｜" + z.ji], it.name + "：最初の画面の図面の字の重なり（借金：増やさない）"); }
export function zumenMikata(it, z, K, opt = {}) {
  if (z.k > 0) K.add(AMI, "shiraseru", "G3b|" + it.key, `図面の小さい字（白抜きの字も）が重なっている（${z.k}か所。例：${z.krei.join("／")}）`, it.name);
  if (opt.ci && opt.prev != null && !String(opt.prev).endsWith("｜" + ZUMEN_SHIRUSHI)) return;   /* 前の晩の数が、そろえる前の数え方（ぶれる）なら比べない */
  const old = opt.ci ? (opt.prev != null ? ["zumen｜" + opt.prev] : null) : KJ.yomu(it.key, "gamen"); if (!old) return;
  const p = (old.find(s => s.startsWith("zumen｜")) || "zumen｜0").split("｜");
  if (z.n > +p[1]) K.add(AMI, "shiraseru", "G3|" + it.key, `最初の画面の図面で、字の重なりが増えた（${p[1]}→${z.n}か所。例：${z.rei.join("／")}）`, it.name);
}
export function botanKaku(botan) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, "botan.tsv"), "画面\t字\tid\t大きさ\n" + [...botan].sort().join("\n") + "\n"); }
