// 網3　紙（図面集）（設計 §6 網3）
import * as KJ from "../lib/kijun.mjs";

const AMI = "紙";
/* 紙の中を測る（ページの中で動く。図面集を開いたまま） */
function hakaru() {
  const WAKU = { x0: 19, y0: 9, x1: 411, y1: 288 };
  const box = document.getElementById("dz411"); if (!box) return [];
  const names = box.querySelectorAll(".dzActName"), out = [];
  const pt = (M, x, y) => ({ x: M.a * x + M.c * y + M.e, y: M.b * x + M.d * y + M.f });
  const axes = P => P.map((p, i) => { const q = P[(i + 1) % P.length]; return { x: -(q.y - p.y), y: q.x - p.x }; });
  const proj = (P, a) => { let lo = Infinity, hi = -Infinity; P.forEach(p => { const v = p.x * a.x + p.y * a.y; if (v < lo) lo = v; if (v > hi) hi = v; }); return [lo, hi]; };
  const kasanaru = (A, B) => { for (const a of axes(A).concat(axes(B))) { const [a0, a1] = proj(A, a), [b0, b1] = proj(B, a); if (a1 <= b0 || b1 <= a0) return false; } return true; };
  const segRect = (p, q, P) => {
    const inside = r => { let s = 0; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; const c = (b.x - a.x) * (r.y - a.y) - (b.y - a.y) * (r.x - a.x); if (c === 0) continue; if (s === 0) s = Math.sign(c); else if (Math.sign(c) !== s) return false; } return true; };
    if (inside(p) || inside(q)) return true;
    const cr = (a, b, c, d) => { const d1 = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x), d2 = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x), d3 = (d.x - c.x) * (a.y - c.y) - (d.y - c.y) * (a.x - c.x), d4 = (d.x - c.x) * (b.y - c.y) - (d.y - c.y) * (b.x - c.x); return d1 * d2 < 0 && d3 * d4 < 0; };
    for (let i = 0; i < 4; i++) if (cr(p, q, P[i], P[(i + 1) % 4])) return true; return false;
  };
  box.querySelectorAll(".dzSheet").forEach((sh, si) => {
    const root = sh.querySelector("svg.dzSvg"); const t = names[si] ? names[si].textContent : "", m = t.match(/^(\S+)\s+(.*)$/);
    const o = { no: m ? m[1] : t, name: m ? m[2] : "", kasanari: 0, rei: [], soto: 0, soteRei: [], chiisai: 0, minH: 99, shiro: 0 };
    if (!root) { out.push(o); return; }
    const R = root.getScreenCTM(); if (!R) { out.push(o); return; } const Ri = R.inverse();
    const T = [];
    root.querySelectorAll("text").forEach(el => {
      const s = (el.textContent || "").trim(); if (!s) return;
      const cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) return;
      let bb; try { bb = el.getBBox(); } catch (e) { return; } if (!bb.width || !bb.height) return;
      const sc = el.getScreenCTM(); if (!sc) return; const M = Ri.multiply(sc);
      /* ゆとり：横 4%・縦 30%（字の上下の空き） */
      const x0 = bb.x + bb.width * 0.02, x1 = bb.x + bb.width * 0.98, y0 = bb.y + bb.height * 0.15, y1 = bb.y + bb.height * 0.85;
      const P = [pt(M, x0, y0), pt(M, x1, y0), pt(M, x1, y1), pt(M, x0, y1)];
      const a0 = pt(M, bb.x, bb.y), a1 = pt(M, bb.x, bb.y + bb.height), hgt = Math.hypot(a1.x - a0.x, a1.y - a0.y);
      const strokeW = parseFloat(cs.strokeWidth) || 0;
      const halo = /255, 255, 255/.test(cs.stroke || "") && strokeW > 0 && /255, 255, 255/.test(cs.fill || "");
      T.push({ s, P, c: { x: (P[0].x + P[2].x) / 2, y: (P[0].y + P[2].y) / 2 }, hgt, halo, minx: Math.min(...P.map(p => p.x)), maxx: Math.max(...P.map(p => p.x)), miny: Math.min(...P.map(p => p.y)), maxy: Math.max(...P.map(p => p.y)) });
    });
    T.sort((a, b) => a.minx - b.minx);
    for (let i = 0; i < T.length; i++) {
      const a = T[i];
      if (a.hgt > 0) { o.minH = Math.min(o.minH, a.hgt); if (a.hgt < 1.5) o.chiisai++; }
      if (a.minx < WAKU.x0 || a.maxx > WAKU.x1 || a.miny < WAKU.y0 || a.maxy > WAKU.y1) { o.soto++; if (o.soteRei.length < 3) o.soteRei.push(a.s.slice(0, 16)); }
      if (a.halo) continue;
      for (let j = i + 1; j < T.length && T[j].minx < a.maxx; j++) {
        const b = T[j]; if (b.halo || b.miny >= a.maxy || a.miny >= b.maxy) continue;
        if (a.s === b.s && Math.hypot(a.c.x - b.c.x, a.c.y - b.c.y) < 0.4) continue;   /* 縁取りの重ね（同じ字を同じ所に2回） */
        if (kasanaru(a.P, b.P)) { o.kasanari++; if (o.rei.length < 3) o.rei.push(a.s.slice(0, 14) + "｜" + b.s.slice(0, 14)); if (window.__mmMark) window.__mmMark.push([si, a.P, b.P]); }
      }
    }
    /* K5（記録だけ）：字の後ろの白い四角が、太い線・点線（壁・境界）を消していないか */
    const L = [];
    root.querySelectorAll("line").forEach(el => { const cs = getComputedStyle(el); const sw = parseFloat(cs.strokeWidth) || 0; const st = cs.stroke || ""; if (st === "none" || /255, 255, 255/.test(st)) return; if (!(sw >= 0.35 || (cs.strokeDasharray && cs.strokeDasharray !== "none"))) return; const sc = el.getScreenCTM(); if (!sc) return; const M = Ri.multiply(sc); L.push([pt(M, el.x1.baseVal.value, el.y1.baseVal.value), pt(M, el.x2.baseVal.value, el.y2.baseVal.value)]); });
    const TC = T.map(t => t.c);
    root.querySelectorAll("rect").forEach(el => { const cs = getComputedStyle(el); if (!/^rgb\(255, 255, 255\)$/.test(cs.fill || "")) return; const w = el.width.baseVal.value, h = el.height.baseVal.value; if (!w || !h) return; const sc = el.getScreenCTM(); if (!sc) return; const M = Ri.multiply(sc); const x = el.x.baseVal.value, y = el.y.baseVal.value; const P = [pt(M, x, y), pt(M, x + w, y), pt(M, x + w, y + h), pt(M, x, y + h)]; const W = Math.hypot(P[1].x - P[0].x, P[1].y - P[0].y), H = Math.hypot(P[3].x - P[0].x, P[3].y - P[0].y); if (W > 60 || H > 20) return;
      const xs = P.map(p => p.x), ys = P.map(p => p.y), bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
      if (!TC.some(c => c.x > bx0 && c.x < bx1 && c.y > by0 && c.y < by1)) return;   /* 字の後ろに敷いた白い四角だけ */
      if (L.some(([p, q]) => segRect(p, q, P))) o.shiro++; });
    if (o.minH === 99) o.minH = 0; o.minH = Math.round(o.minH * 10) / 10;
    out.push(o);
  });
  return out;
}
export async function atsume(h, opt = {}) {
  h.phase = "図面集";
  return h.page.evaluate(([kuwashiku, fn]) => {
    let L;
    try { L = MIMAWARI.kami({ keep: true }); } catch (e) { try { MIMAWARI.kamiClose(); } catch (e2) {} return { err: String((e && e.message) || e).slice(0, 160) }; }
    let herr = "";
    if (kuwashiku) { try { const H = (0, eval)("(" + fn + ")")(); L.forEach(s => { const x = H.find(q => q.no === s.no); if (x) s.k = x; }); } catch (e) { herr = String(e).slice(0, 120); } }
    MIMAWARI.kamiClose();
    return herr ? { L, herr } : L;
  }, [!!opt.kuwashiku, hakaru.toString()]);
}
export function mikata(L0, it, K, opt = {}) {
  const ie = it.name, f = it.key;
  if (L0.err) { K.add(AMI, "shiraseru", "kamierr|" + f + "|" + L0.err.replace(/\d+/g, "#").slice(0, 80), `図面集が開かない（エラー：${L0.err}）`, ie); return; }
  const L = Array.isArray(L0) ? L0 : L0.L;
  if (L0.herr) K.add(AMI, "kiroku", "hakaru|" + f, "紙の中を測れなかった：" + L0.herr, ie);
  /* K2 まだ描けません（何も描いていない家は、全部「まだ描けません」が正しい） */
  if (L.length && L.every(s => !s.ok)) return;
  L.filter(s => !s.ok).forEach(s => K.add(AMI, "shiraseru", "K2|" + f + "|" + s.no, `${s.no} ${s.name} が「まだ描けません」`, ie));
  /* K1 紙の一覧 */
  const old = KJ.yomu(f, "kami");
  if (old) {
    const s = KJ.shugo(old.map(x => x.split("｜").slice(0, 2).join("｜")), KJ.kamiLines(L).map(x => x.split("｜").slice(0, 2).join("｜")));
    s.hetta.forEach(t => K.add(AMI, "tomeru", "K1|" + f + "|" + t, `図面集から紙が消えた：${t.replace("｜", " ")}`, ie));
    s.fueta.forEach(t => K.add(AMI, "kiroku", "K1+|" + f + "|" + t, `図面集に紙が増えた：${t.replace("｜", " ")}`, ie));
  }
  /* K6 線・字の数（±30%） */
  const kz = KJ.yomu(f, "kamikazu");
  if (kz) {
    const P = new Map(kz.map(x => { const p = x.split("｜"); return [p[0], { sen: +p[1], ji: +p[2] }]; }));
    L.forEach(s => { const p = P.get(s.no); if (!p || !s.ok) return;
      const hen = (a, b) => b > 20 && Math.abs(a - b) / b > 0.3;
      if (hen(s.sen, p.sen) || hen(s.ji, p.ji)) K.add(AMI, "kiroku", "K6|" + f + "|" + s.no, `${s.no} ${s.name} の線・字の数が大きく変わった（線 ${p.sen}→${s.sen}・字 ${p.ji}→${s.ji}）`, ie); });
  }
  /* K3 字の重なり・K4 枠の外・小さい字・K5 白い四角（控えより増えたら） */
  /* GitHub では、GitHub の前の回の数と比べる（手元と GitHub で、ブラウザの版の違いで字の位置が少しずれるため） */
  const kk = opt.ci ? (opt.prev ? Object.entries(opt.prev).map(([no, v]) => [no, v[0], v[1], v[2], v[3]].join("｜")) : null) : KJ.yomu(f, "kasanari");
  if (kk && L.some(s => s.k)) {
    const P = new Map(kk.map(x => { const p = x.split("｜"); return [p[0], { kasanari: +p[1], soto: +p[2], chiisai: +p[3], shiro: +(p[4] || 0) }]; }));
    const k3 = [];
    L.forEach(s => { if (!s.k) return; const p = P.get(s.no) || { kasanari: 0, soto: 0, chiisai: 0, shiro: 0 }, k = s.k;
      if (k.kasanari > p.kasanari) k3.push({ s, p, k });
      if (k.soto > p.soto) K.add(AMI, "shiraseru", "K4|" + f + "|" + s.no, `${s.no} ${s.name}：枠の外にはみ出た字が増えた（${p.soto}→${k.soto}。例：${k.soteRei.join("／")}）`, ie);
      if (k.chiisai > p.chiisai) K.add(AMI, "kiroku", "K4s|" + f + "|" + s.no, `${s.no} ${s.name}：印刷で読みにくい小さい字（1.5mm 未満）が増えた（${p.chiisai}→${k.chiisai}）`, ie);
      if (k.shiro > p.shiro) K.add(AMI, "kiroku", "K5|" + f + "|" + s.no, `${s.no} ${s.name}：字の後ろの白い四角が、壁・境界の線に掛かっている所が増えた（${p.shiro}→${k.shiro}）`, ie);
    });
    /* 字の重なりは1軒1行に（同じ元なら家もまとめる） */
    if (k3.length) {
      const rei = k3[0].k.rei[0] || "", fu = k3.reduce((a, x) => a + x.k.kasanari - x.p.kasanari, 0);
      K.add(AMI, "shiraseru", "K3|" + f + "|" + k3.map(x => x.s.no).join(","), `字の重なりが増えた（${fu}か所）：${k3.slice(0, 3).map(x => x.s.no + " " + x.s.name).join("・")}${k3.length > 3 ? `ほか${k3.length - 3}枚` : ""}。例：${k3[0].k.rei.join("／")}`, ie, "K3|" + rei.replace(/\d+/g, "#"));
    }
  }
}
export const kazuOf = L0 => { const o = {}; listOf(L0).forEach(s => { if (s.k) o[s.no] = [s.k.kasanari, s.k.soto, s.k.chiisai, s.k.shiro]; }); return o; };
export const listOf = L0 => (L0 && !L0.err) ? (Array.isArray(L0) ? L0 : L0.L) : [];
export function kijunKaku(L0, it) {
  if (L0.err) { KJ.kaku(it.key, "kami", [], it.name + "\n#エラー " + L0.err); KJ.kaku(it.key, "kamikazu", []); KJ.kaku(it.key, "kasanari", []); return ""; }
  const L = listOf(L0), old = KJ.yomu(it.key, "kami");
  KJ.kaku(it.key, "kami", KJ.kamiLines(L), it.name);
  KJ.kaku(it.key, "kamikazu", KJ.kamiKazu(L));
  if (L.some(s => s.k)) KJ.kaku(it.key, "kasanari", L.filter(s => s.k).map(s => [s.no, s.k.kasanari, s.k.soto, s.k.chiisai, s.k.shiro].join("｜")), "紙｜字の重なり｜枠の外｜小さい字｜白い四角（借金：増やさない・減らす）");
  if (!old) return "";
  const s = KJ.shugo(old, KJ.kamiLines(L));
  return s.hetta.length || s.fueta.length ? `${it.name}の図面集：` + [...s.hetta.map(t => "消えた " + t.split("｜")[0]), ...s.fueta.map(t => "増えた " + t.split("｜")[0])].join("／") : "";
}
