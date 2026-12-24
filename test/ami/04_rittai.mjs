// 網4　立体（設計 §6 網4）：雨漏り（外から中が透ける）・床と天井の抜け・二重（チカチカの元）・描く量
import * as KJ from "../lib/kijun.mjs";

const AMI = "立体";
/* ページの中で動く。立体を開いて、部屋ごとに立って、外にも出て、線を飛ばす */
async function sokutei() {
  const K = 0.001, sleep = ms => new Promise(z => setTimeout(z, ms));
  const o = { heya: [], more: [], nuke: [], niju: [], ryo: {}, err: "" };
  const r = await RITTAI.open({}); if (!r || !r.ok) return { err: "立体が開かない：" + JSON.stringify(r).slice(0, 80) };
  for (let i = 0; i < 80 && !RITTAI.ptGet(); i++) await sleep(250);
  const G0 = RITTAI.ptGet(); if (!G0 || !window.THREE) return { err: "立体の中が読めない" };
  const T = window.THREE;
  /* 見えている板だけ（隠した物・透明・タップ用の板は外す） */
  /* glass＝ガラスなど半透明の板も入れる（外から中が見えるかは、窓ガラス越しは「見えてよい」ので止める側に入れる） */
  const ita = glass => { const L = []; RITTAI.ptGet().scene.traverse(x => { if (!x.isMesh || x.name === "sky") return; let p = x; while (p) { if (!p.visible) return; p = p.parent; } const ms = Array.isArray(x.material) ? x.material : [x.material]; if (ms.every(m => !m || m.visible === false || m.colorWrite === false || (m.transparent && m.opacity < (glass ? 0.05 : 0.15)))) return; L.push(x); }); return L; };
  const rc = new T.Raycaster(); rc.firstHitOnly = false;
  const ray = (L, from, dir, far) => { rc.set(from, dir.clone().normalize()); rc.near = 0; rc.far = far; return rc.intersectObjects(L, false); };
  const nm = x => (x.name || (x.parent && x.parent.name) || x.geometry && x.geometry.type || "板").slice(0, 24);
  const nij = (hits, where) => {   /* 同じ所に2枚：0.5mm 以内に、ちがう不透明の板が2枚（ずらしの設定なし） */
    for (let i = 0; i + 1 < hits.length && i < 3; i++) { const a = hits[i], b = hits[i + 1]; if (b.distance - a.distance > 0.0001) break;   /* 0.1mm 以内＝本当に同じ面（壁の端の1mmのめり込みは見えないので数えない） */ if (a.object === b.object) continue;
      const ma = Array.isArray(a.object.material) ? a.object.material[0] : a.object.material, mb = Array.isArray(b.object.material) ? b.object.material[0] : b.object.material;
      if (!ma || !mb || ma.transparent || mb.transparent || ma.depthWrite === false || mb.depthWrite === false || ma.polygonOffset || mb.polygonOffset) continue;
      return where + "（" + nm(a.object) + "／" + nm(b.object) + "）"; }
    return "";
  };
  const draw = () => { const G = RITTAI.ptGet(); G.R.render(G.scene, G.cam); return { c: G.R.info.render.calls, t: G.R.info.render.triangles }; };
  /* 階ごと：中に立つ。床・天井の抜け、二重、描く量 */
  const nF = Array.isArray(S.fl) && S.fl.length > 1 ? S.fl.length : 1, pts1 = [];
  for (let f = 0; f < nF; f++) {
    if (nF > 1) { RITTAI.floor(f); await sleep(500); }
    for (const [ri, rm] of RITTAI.rooms().entries()) {
      const s = RITTAI.stand(rm.id); if (!s) continue; await sleep(120); const me = RITTAI.me(); if (!me) continue;
      const L = ita(false);   /* 立った後に数える（部屋に入ると作り直す板がある） */
      const P = new T.Vector3(me.x * K, me.h * K, me.y * K), nmR = (nF > 1 ? (f + 1) + "階 " : "") + rm.name;
      o.heya.push(nmR);
      if (f === 0) pts1.push({ n: nmR, P: P.clone() });
      if (ri === 0) o.ryo[(f + 1) + "階の中"] = draw();
      const dn = ray(L, P, new T.Vector3(0, -1, 0), 3), up = ray(L, P, new T.Vector3(0, 1, 0), 4);
      if (!dn.length) o.nuke.push(nmR + "：床が見えない（立った所の真下に何も無い・裏向きの板）");
      if (!up.length) o.nuke.push(nmR + "：天井が見えない（立った所の真上に何も無い・裏向きの板）");
      const a = nij(dn, nmR + " の床"), b = nij(up, nmR + " の天井"); if (a) o.niju.push(a); if (b) o.niju.push(b);
      for (let k = 0; k < 8; k++) { const d = new T.Vector3(Math.cos(k * Math.PI / 4), 0, Math.sin(k * Math.PI / 4)); const w = nij(ray(L, P, d, 12), nmR + " の壁"); if (w) o.niju.push(w); }
    }
  }
  if (nF > 1) { RITTAI.floor(0); await sleep(500); }
  /* 外に出る：外から部屋の中の点が見えたら「透けている」 */
  const ok = RITTAI.out({}); await sleep(900);
  const G = RITTAI.ptGet();
  if (ok && G && G.out) {
    o.ryo["外"] = draw();
    const L = ita(true), FAR = 40;
    const dirs = []; [20, 45, 70].forEach(el => { for (let k = 0; k < 8; k++) { const e = el * Math.PI / 180, a = k * Math.PI / 4; dirs.push(new T.Vector3(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a))); } }); dirs.push(new T.Vector3(0, 1, 0));
    pts1.forEach(p => {
      [p.P, p.P.clone().add(new T.Vector3(0, 0.75, 0))].forEach((Q, qi) => {
        const D = qi === 0 ? dirs : Array.from({ length: 16 }, (_, k) => new T.Vector3(Math.cos(k * Math.PI / 8), 0, Math.sin(k * Math.PI / 8)));
        D.forEach(d => { const from = Q.clone().add(d.clone().multiplyScalar(FAR)); const hit = ray(L, from, d.clone().negate(), FAR - 0.05);
          if (!hit.length) { const deg = Math.round(Math.atan2(d.z, d.x) * 180 / Math.PI), el = Math.round(Math.asin(d.y) * 180 / Math.PI); o.more.push(p.n + "：外から中が見える（" + (qi ? "天井近くの高さ・横から" : "上から") + "・向き" + deg + "°・高さの角" + el + "°）"); } });
      });
    });
  } else o.err = "外に出られない";
  /* R6 窓枠（CAD-1213）：選んだ窓枠の色が窓に出る／クロス巻きにすると窓枠の材が消える（窓の記録の項目が、立体の部品へ渡る途中で落ちていないか） */
  try {
    const W = window.KS1213 ? (S.sashes || []).filter(s => KS1213.isMado(s)) : [];
    if (W.length) {
      const z0 = S.zou936, c0 = W.map(s => s.waku1135), iro = () => { let n = 0; RITTAI.ptGet().scene.traverse(x => { (Array.isArray(x.material) ? x.material : [x.material]).forEach(m => { if (m && /^wframe:hx/.test(m.name || "")) n++; }); }); return n; };
      try { S.zou936 = Object.assign({}, z0, { madowaku: null }); W.forEach(s => { delete s.waku1135; }); RITTAI.sync(); const n0 = iro();
        S.zou936.madowaku = { mk: "x", f: "窓枠（ノンケーシング）", D: 90, col: "ウォールナット" }; RITTAI.sync(); const n1 = iro(); W.forEach(s => { s.waku1135 = "cloth"; }); RITTAI.sync(); const n2 = iro();
        o.waku = { iro: n1 > n0, cloth: n2 === n0 }; }
      finally { if (z0 === undefined) delete S.zou936; else S.zou936 = z0; W.forEach((s, i) => { if (c0[i] === undefined) delete s.waku1135; else s.waku1135 = c0[i]; }); RITTAI.sync(); }
    }
  } catch (e) { o.wakuErr = String(e && e.message || e).slice(0, 120); }
  try { RITTAI.close ? RITTAI.close() : null; } catch (e) {}
  return o;
}
export async function atsume(h) {
  h.phase = "立体";
  return h.page.evaluate(async fn => { try { return await (0, eval)("(" + fn + ")")(); } catch (e) { return { err: String((e && e.message) || e).slice(0, 160) }; } }, sokutei.toString());
}
const yose = L => { const m = new Map(); L.forEach(s => { const k = s.replace(/（向き.*$/, "").replace(/（真ん中から.*$/, ""); m.set(k, (m.get(k) || 0) + 1); }); return [...m].map(([k, n]) => n > 1 ? `${k}（${n}本）` : k); };
export function mikata(R, it, K, opt = {}) {
  const ie = it.name, f = it.key;
  if (R.err && !R.heya) { K.add(AMI, "shiraseru", "r3err|" + f + "|" + R.err.replace(/\d+/g, "#").slice(0, 60), "立体が見られない：" + R.err, ie); return; }
  if (R.err) K.add(AMI, "kiroku", "r3err|" + f + "|" + R.err.slice(0, 40), "立体：" + R.err, ie);
  if (R.waku && !R.waku.iro) K.add(AMI, "shiraseru", "R6a|" + f, "カタログで選んだ窓枠の色が、立体の窓に出ない", ie);
  if (R.waku && !R.waku.cloth) K.add(AMI, "shiraseru", "R6b|" + f, "窓をクロス巻きにしても、立体では窓枠が付いたまま", ie);
  if (R.wakuErr) K.add(AMI, "kiroku", "R6err|" + f, "窓枠の試しが動かなかった：" + R.wakuErr, ie);
  const old = KJ.yomu(f, "rittai");
  const now = { more: yose(R.more), nuke: yose(R.nuke), niju: [...new Set(R.niju)] };
  const O = { more: [], nuke: [], niju: [], ryo: {} };
  (old || []).forEach(s => { const [k, ...v] = s.split("｜"); if (k === "ryo") { const [w, c, t] = v; O.ryo[w] = { c: +c, t: +t }; } else if (O[k]) O[k].push(v.join("｜")); });
  const fu = (k, msg, kyu) => now[k].filter(x => !O[k].includes(x)).forEach(x => K.add(AMI, kyu, "R" + k + "|" + f + "|" + x.replace(/\d+/g, "#").slice(0, 60), msg + x, ie, "R" + k + "|" + x.replace(/^.*?：/, "")));
  if (old) {
    fu("more", "雨漏り（外から中が透ける）：", "shiraseru");
    fu("nuke", "抜け：", "shiraseru");
    fu("niju", "同じ所に板が2枚（チカチカの元）：", "kiroku");
    const RY = opt.ci ? (opt.prev || {}) : O.ryo;   /* GitHub では GitHub の前の回と比べる */
    Object.entries(R.ryo || {}).forEach(([w, v]) => { const p = RY[w]; if (p && p.c > 20 && (v.c > p.c * 1.3 || v.t > p.t * 1.3)) K.add(AMI, "shiraseru", "R5|" + f + "|" + w, `描く量が3割以上増えた（${w}：描く回数 ${p.c}→${v.c}・三角 ${p.t}→${v.t}）＝重くなる前ぶれ`, ie); });
  }
  return now;
}
export function kijunKaku(R, it) {
  if (R.err && !R.heya) { KJ.kaku(it.key, "rittai", [], it.name + "\n#エラー " + R.err); return ""; }
  const now = { more: yose(R.more), nuke: yose(R.nuke), niju: [...new Set(R.niju)] };
  const L = [].concat(now.more.map(x => "more｜" + x), now.nuke.map(x => "nuke｜" + x), now.niju.map(x => "niju｜" + x), Object.entries(R.ryo || {}).map(([w, v]) => ["ryo", w, v.c, v.t].join("｜")));
  KJ.kaku(it.key, "rittai", L, it.name + "：雨漏り・抜け・二重は借金（増やさない）。ryo＝描く回数｜三角の数");
  return "";
}
