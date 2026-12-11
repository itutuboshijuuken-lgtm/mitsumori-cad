/* ---------- ⑥ 完成図 ---------- */
/* ---------- 3D（内装図）に書き込む：手すり・コンセント 等 ---------- */
let fxPending = null;
const FK = {outlet: ["コンセント", "pt"], switch: ["スイッチ", "pt"], rail: ["手すり", "seg"], under: ["下地補強", "area"], rod: ["カーテンレール", "seg"], accent: ["アクセントクロス", "wall"], alarm: ["火災警報器", "pt"], hanger: ["室内物干し", "pt"], board: ["板張り", "area"], tile: ["タイル仕上げ", "area"], niche: ["ニッチ", "area"], sconce: ["壁付け照明", "pt"], indirect: ["間接照明", "seg"], curtbox: ["カーテンボックス", "area"], shikkui: ["漆喰", "area"], waist: ["腰壁", "area"], counter: ["カウンター", "area"], cshelf: ["カウンター棚", "area"], demo: ["壁の一部を剥がす（細かく）", "area"]};
const AREA = ["demo", "under", "board", "tile", "niche", "curtbox", "shikkui", "waist", "counter", "cshelf"];
const FKDEF = {demo: {len: 99999, z: 0, hgt: 99999}, rail: {len: 900, z: 800}, under: {len: 455, z: 900, hgt: 300}, rod: {len: 1820, z: 2000}, board: {len: 1820, z: 0, hgt: 900}, tile: {len: 1200, z: 900, hgt: 900}, niche: {len: 600, z: 1200, hgt: 400}, indirect: {len: 1820, z: 2300}, curtbox: {len: 1820, z: 2050, hgt: 150}, shikkui: {len: 1820, z: 0, hgt: 2100}, waist: {len: 1820, z: 0, hgt: 900}, counter: {len: 1820, z: 0, hgt: 900}, cshelf: {len: 910, z: 1500, hgt: 200}};
const FKPRE = {demo: {w: [910, 1820, 2730], h: [900, 1200, 2000]}, under: {w: [300, 455, 910, 1820], h: [300, 450, 600]}, board: {w: [910, 1820, 2730], h: [600, 900, 1200, 2000]}, tile: {w: [300, 600, 910, 1200], h: [600, 900, 1200]}, niche: {w: [300, 450, 600], h: [300, 400, 600]}, curtbox: {w: [910, 1820, 2730, 3640], h: [120, 150, 200]}, shikkui: {w: [910, 1820, 2730], h: [900, 1200, 2100]}, waist: {w: [910, 1820, 2730], h: [600, 900, 1200]}, counter: {w: [910, 1820, 2730, 3640], h: [850, 900, 1000]}, cshelf: {w: [455, 910, 1820], h: [150, 200, 300]}};
// 部屋ごとの天井高（吹き抜けなど）。部屋を選んだ室内図だけで、その部屋の高さを使う
function roomChOf(r){
  /* ===== 段階2・画面7：roomChOf（旧連鎖 blk24 → 本体 を畳み込み） =====
     実行順は元の連鎖通り：blk24 前段（勾配天井なら低い側・高い側の平均を丸めて返し、本体を飛ばす）→ 本体。
     前段は全局 roomFinOf だけを使うため原文 verbatim を冒頭へ取り込み、段の在否は blk24 の旧位置に立てる印 HB.__rsSeg24 で判定する（roomStats の後段と共用。両ラッパーは同じ blk24 の IIFE にあり評価タイミングが同じため。registry の95種には含めない HB 内部専用の印）。
     前段の return は統合関数全体から抜ける形（元のラッパーが本体を呼ばずに返していた形と一致）。本体の文面は無変更。本体・前段とも this は使わない。 */
  if (HB.__rsSeg24){
    try { const e = r && roomFinOf(r); if (e && e.sl && e.sl.lo > 0 && e.sl.hi > 0) return Math.round((e.sl.lo + e.sl.hi) / 2); } catch(er){}
  }
  try { const e = r && roomFinOf(r); return e && e.ch > 0 ? e.ch : 0; } catch(er){ return 0; }
}
function chEff(){ try { if (S.mode === "rf" && S.roomView !== "iso"){ const r = selRoom(); const c = r ? roomChOf(r) : 0; if (c) return c; } } catch(er){} return S.ch; }
function fxProj(){
  const p = pts(), b = bbox(), cxm = (b.x0 + b.x1) / 2, cym = (b.y0 + b.y1) / 2, rot = ((S.rot % 4) + 4) % 4;
  const W2 = (x, y) => { let X = x - cxm, Y = y - cym; for (let i = 0; i < rot; i++){ const t = X; X = -Y; Y = t; } return [X, -Y]; };
  const PJ = (x, y, z) => { const [X, Yb] = W2(x, y); return [X + Yb * 0.5, -z - Yb * 0.32]; };
  return {p, PJ, W2, H: chEff()};
}
// 手前の壁（描かれない壁）かどうか。drawRoom と同じ判定
function fxBacks(g){
  const p = g.p, out = [];
  for (let i = 0; i < p.length; i++){
    const a = p[i], c = p[(i + 1) % p.length];
    let nx = c[1] - a[1], ny = -(c[0] - a[0]); const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], l = Math.hypot(nx, ny); nx /= l; ny /= l;
    if (inside([m[0] + nx * 10, m[1] + ny * 10], p)){ nx = -nx; ny = -ny; }
    const [wx, wyb] = g.W2(m[0] + nx, m[1] + ny), [mx, myb] = g.W2(m[0], m[1]);
    const ox = wx - mx, oyb = wyb - myb;
    out.push(oyb > 0.1 || ox < -0.1);
  }
  // 間仕切り：見える側の面（ビューアーの方を向いている面）
  (S.parts2D || []).forEach((q, i) => {
    if (pState(q) === "remove") return;
    const a = [q.x1, q.y1], c = [q.x2, q.y2], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    const nx = -(c[1] - a[1]) / L, ny = (c[0] - a[0]) / L;
    const [mx, myb] = g.W2(m[0], m[1]), [mx0] = [mx];
    // 部屋の壁と同じ見る向き（左右と奥行きの両方）で、ビューアーに向いている面を選ぶ
    [[nx, ny], [-nx, -ny]].forEach(([ux2, uy2]) => { const [wx, wyb] = g.W2(m[0] + ux2 * 10, m[1] + uy2 * 10), ox = wx - mx0, oyb = wyb - myb; if (-0.5 * ox + oyb < -0.05) out[100 + i] = true; });
  });
  // 選んだ部屋の壁だけ（他の部屋の壁は描かない・触れない）
  // 部屋を選んだときは、その部屋の壁（手前の壁も）を描く。ほかの部屋の壁は描かない
  if (selRoom()){ g.p.forEach((_, i) => { out[i] = roomWallOK(i); }); for (const k in out){ if (k >= 100 && out[k] && !roomWallOK(+k)) out[k] = false; } }
  return out;
}
// 壁のキー：0以上は部屋の壁、100+番号は間仕切り（パーティション）
/* CAD-829：アクセントの長さ。部屋の印（rm）があれば、その部屋に面している区間だけ（50mmごとに壁の両側160mmの点で調べる） */
function accLen829(w, f){
  if (!w || f.rm == null || typeof roomAt !== "function") return w ? w.L : 0;
  let n = 0, tot = 0; const st = 50, nx = -w.uy, ny = w.ux;
  for (let u = st / 2; u < w.L; u += st){ tot++; const x = w.a[0] + w.ux * u, y = w.a[1] + w.uy * u; for (const sg of [1, -1]){ const q = roomAt(x + nx * sg * 160, y + ny * sg * 160); if (q && q.cid === f.rm){ n++; break; } } }
  return n ? Math.min(w.L, n * st) : w.L;
}
function fxWall(g, i){
  if (i >= 100){ const q = S.parts2D[i - 100], a = [q.x1, q.y1], c = [q.x2, q.y2], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return {a, L, H: partHq292(q, chEff()), ux: (c[0] - a[0]) / L, uy: (c[1] - a[1]) / L, tp: partForm292(q) === "tare" ? 1 : 0}; }   /* CAD-292: 高さは形に合わせる（垂れ壁は天井側） */
  const a = g.p[i], c = g.p[(i + 1) % g.p.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return {a, L, H: g.H, ux: (c[0] - a[0]) / L, uy: (c[1] - a[1]) / L};
}
// 画面の点 → 壁の面の (壁の端からの距離, 高さ)。描かれている壁だけ
function fxHit(sx, sy){
  const g = fxProj(), backs = fxBacks(g); let best = null;
  const keys = [...g.p.map((_, i) => i), ...(S.parts2D || []).map((q, i) => 100 + i)];
  for (const i of keys){
    if (!backs[i]) continue;
    const w = fxWall(g, i), P0 = g.PJ(w.a[0], w.a[1], 0);
    const dT = [g.PJ(w.a[0] + w.ux, w.a[1] + w.uy, 0)[0] - P0[0], g.PJ(w.a[0] + w.ux, w.a[1] + w.uy, 0)[1] - P0[1]];
    const dZ = [g.PJ(w.a[0], w.a[1], 1)[0] - P0[0], g.PJ(w.a[0], w.a[1], 1)[1] - P0[1]];
    const r0 = sx - P0[0], r1 = sy - P0[1], det = dT[0] * dZ[1] - dZ[0] * dT[1];
    if (Math.abs(det) < 1e-9) continue;
    const t = (r0 * dZ[1] - dZ[0] * r1) / det, z = (dT[0] * r1 - dT[1] * r0) / det;
    if (t < -20 || t > w.L + 20 || z < -20 || z > w.H + 20) continue;
    const [mx, myb] = g.W2((w.a[0] + w.ux * w.L / 2), (w.a[1] + w.uy * w.L / 2)), d = myb - mx * 0.3;
    if (!best || d < best.d){ let sd = 0; if (i >= 100){ const vn = partVisibleNormal(i - 100); sd = (vn[0] * -w.uy + vn[1] * w.ux) >= 0 ? 1 : -1; } best = {w: i, u: Math.max(0, Math.min(w.L, t)), z: Math.max(w.tp ? Math.max(0, chEff() - w.H) : 0, Math.min(w.tp ? chEff() : w.H, z)), d, sd};   /* CAD-292: 垂れ壁は天井側に吸着 */ }
  }
  return best;
}
// 画面の1pxが図の中で何単位か（文字や線を画面で同じ大きさに見せるため）
function fxU(g){
  if (g.U) return g.U;
  const xs = g.p.map(q => g.PJ(q[0], q[1], 0)[0]), mn = Math.min(...xs), mx = Math.max(...xs);
  return Math.max(1, (mx - mn) / 320);
}
// アクセントクロスの種類（白の壁に対して選ぶ）
const ACC = {dark: ["ダーク系", "#4A4640", "#4A4640"], gray: ["グレー系", "#A7ADB4", "#A7ADB4"], tile: ["タイル調", "url(#fxTile)", "#EAE5DB"], pattern: ["柄物", "url(#fxDot)", "#F4EEE2"], wood: ["木目調", "url(#fxWood)", "#D7B88A"]};
try { Object.defineProperty(ACC, "cat", { value: ["カタログの品", "#C9B79C", "#C9B79C"], enumerable: false }); } catch(e){}   /* CAD-832：カタログから選んだアクセント（色は f.cat.hex）。選ぶ一覧には出さない */
try { [["sky", "空色", "#BFD7EA"], ["green", "くすみグリーン", "#A9B8A0"], ["pink", "ピンクベージュ", "#E3CFC4"], ["navy", "ネイビー", "#3E4F66"]].forEach(a => Object.defineProperty(ACC, a[0], { value: [a[1], a[2], a[2]], enumerable: false })); } catch(e){}   /* CAD-930：カタログに無い色は選ぶ一覧に出さない（CAD-929 の間に貼った物が壊れないよう、名前だけ残す） */
window.ACCMK929 = {dark: "accD", gray: "accent", tile: "accT", pattern: "accP", wood: "accW", sky: "accS", green: "accG", pink: "accK", navy: "accN"};   /* CAD-929：アクセントクロスの色 → 立体の材料の名前 */
const accOf = (i, sd) => { const f = (S.fx || []).find(q => q.k === "accent" && q.w === i && (!sd || !q.sd || q.sd === sd)); return f ? (f.pat || "gray") : null; };
function fxDefs(g){
  const U = fxU(g), W = 40 * U;
  return `<defs>
    <pattern id="fxTile" patternUnits="userSpaceOnUse" width="${W}" height="${W}"><rect width="${W}" height="${W}" fill="#EAE5DB"/><path d="M0 0H${W}M0 0V${W}" stroke="#B5AB99" stroke-width="${U * 1.2}" fill="none"/></pattern>
    <pattern id="fxWood" patternUnits="userSpaceOnUse" width="${W * 1.5}" height="${W}"><rect width="${W * 1.5}" height="${W}" fill="#D7B88A"/><path d="M0 ${W * 0.2} Q${W * 0.4} ${W * 0.1} ${W * 0.75} ${W * 0.2} T${W * 1.5} ${W * 0.2} M0 ${W * 0.6} Q${W * 0.4} ${W * 0.5} ${W * 0.75} ${W * 0.6} T${W * 1.5} ${W * 0.6}" stroke="#A9783F" stroke-width="${U * 1.6}" fill="none"/></pattern>
    <pattern id="fxPlank" patternUnits="userSpaceOnUse" width="${W * 0.8}" height="${W * 2}"><rect width="${W * 0.8}" height="${W * 2}" fill="#E2C89C"/><path d="M0 0V${W * 2}" stroke="#A9783F" stroke-width="${U * 1.4}" fill="none"/></pattern>
    <pattern id="fxShikkui" patternUnits="userSpaceOnUse" width="${W}" height="${W}"><rect width="${W}" height="${W}" fill="#ECE6D8"/><circle cx="${W * 0.3}" cy="${W * 0.4}" r="${U * 1.6}" fill="#D6CCB8"/><circle cx="${W * 0.8}" cy="${W * 0.8}" r="${U * 1.2}" fill="#D6CCB8"/></pattern>
    <pattern id="fxDot" patternUnits="userSpaceOnUse" width="${W}" height="${W}"><rect width="${W}" height="${W}" fill="#F4EEE2"/><circle cx="${W / 2}" cy="${W / 2}" r="${U * 5}" fill="#B49A6C"/></pattern>
  </defs>`;
}
/* ---------- 方位（東西南北）---------- */
// S.north：平面図の上（画面の上）が何度の方位か。0 なら上＝北
const northDeg = () => ((S.north || 0) % 360 + 360) % 360;
// 方位の名前：ベクトル（平面図の座標）→ 北・東・南・西
function compassWord(n){
  const ang = Math.atan2(n[0], -n[1]) * 180 / Math.PI;           // 平面図の上から時計回り
  const bearing = ((ang - northDeg()) % 360 + 360) % 360;
  return ["北", "東", "南", "西"][Math.round(bearing / 90) % 4];
}
// 位置の名前：ベクトル（平面図の座標）→ 上側・右側・下側・左側
// CAD-88：壁や面の名前は「図面の位置」で決める。北（S.north）はコンパスだけが持ち、
// 北を回しても壁の名前は変わらない（現場で北が分からないまま描くための決め）
function posWord(n){
  const ang = Math.atan2(n[0], -n[1]) * 180 / Math.PI;           // 平面図の上から時計回り
  return ["上側", "右側", "下側", "左側"][Math.round(((ang % 360) + 360) % 360 / 90) % 4];
}
// 部屋の壁の外向きの向き（平面図の座標・単位ベクトル）
function edgeOutNormal(i){
  const p = pts(), a = p[i], c = p[(i + 1) % p.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
  let nx = (c[1] - a[1]) / L, ny = -(c[0] - a[0]) / L; const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
  if (inside([m[0] + nx * 10, m[1] + ny * 10], p)){ nx = -nx; ny = -ny; }
  return [nx, ny];
}
// 間仕切りの、見えている側の向き（外向きでなくても、見る側の面）
function partVisibleNormal(i){
  const q = S.parts2D[i], a = [q.x1, q.y1], c = [q.x2, q.y2], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
  const nx = -(c[1] - a[1]) / L, ny = (c[0] - a[0]) / L, g = fxProj(), m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
  const [mx, myb] = g.W2(m[0], m[1]);
  let best = [nx, ny], bs = Infinity;
  [[nx, ny], [-nx, -ny]].forEach(([ux2, uy2]) => { const [wx, wyb] = g.W2(m[0] + ux2 * 10, m[1] + uy2 * 10), sc2 = -0.5 * (wx - mx) + (wyb - myb); if (sc2 < bs){ bs = sc2; best = [ux2, uy2]; } });
  return best;
}
// 壁のキー → 「上側の壁」「右側の間仕切り」などの名前（図面の位置で決める）
function wallName(key){
  if (key >= 100){ const n = partVisibleNormal(key - 100); return `${posWord(n)}の間仕切り`; }
  return `${posWord(edgeOutNormal(key))}の壁`;
}
// コンパス（方位盤）。deg：北が画面の上から時計回りに何度の位置か
// コンパス（十字）。slots：上・右・下・左に置く文字（北・東・南・西）
function compassSvg(slots, mini){
  const [up, right, down, left] = slots;
  const col = t => t === "北" ? "#C62828" : "#5B6673";
  const fs = t => t === "北" ? (mini ? 26 : 17) : (mini ? 15 : 14);
  const T = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" style="font-size:${fs(t)}px;font-weight:900;fill:${col(t)}">${t}</text>`;
  return `<svg viewBox="-50 -50 100 100" width="100%" height="100%" aria-label="方位">
    <circle r="46" fill="#fff" stroke="#9AA3AE" stroke-width="${mini ? 3 : 2}"/>
    <path d="M0 -40V40M-40 0H40" stroke="#5B6673" stroke-width="${mini ? 4 : 3}" stroke-linecap="round"/>
    ${T(0, -28 + 6, up)}${T(30, 5, right)}${T(0, 28 + 6, down)}${T(-30, 5, left)}
  </svg>`;
}
// 平面図：北の向きから、上・右・下・左に来る文字を決める
function compassSlotsPlan(){
  const slots = [];
  ["北", "東", "南", "西"].forEach((t, c) => { const s2 = Math.round((((northDeg() + 90 * c) % 360) + 360) % 360 / 90) % 4; slots[s2] = t; });
  return slots;
}
// 3D：画面に映った4方位のうち、一番上・下・左・右にあるものを割り当てる
function compassSlotsScreen(){
  const g = fxProj(), P0 = g.PJ(0, 0, 0), dirs = [];
  ["北", "東", "南", "西"].forEach((t, c) => { const a = (northDeg() + 90 * c) * Math.PI / 180, P1 = g.PJ(Math.sin(a) * 500, -Math.cos(a) * 500, 0); dirs.push({t, dx: P1[0] - P0[0], dy: P1[1] - P0[1]}); });
  const slots = [], rest = dirs.slice();
  const upD = rest.reduce((a, b) => b.dy < a.dy ? b : a); slots[0] = upD.t; rest.splice(rest.indexOf(upD), 1);
  const dnD = rest.reduce((a, b) => b.dy > a.dy ? b : a); slots[2] = dnD.t; rest.splice(rest.indexOf(dnD), 1);
  const lf = rest.reduce((a, b) => b.dx < a.dx ? b : a); slots[3] = lf.t; rest.splice(rest.indexOf(lf), 1);
  slots[1] = rest[0].t;
  return slots;
}
// 平面図の上に出す小さいコンパス（画面の上の中央）
function drawPlanCompass(){
  /* CAD-87：コンパスは図面に重ねない。間取りでは図面の上のバー中央、寸法では上のボタン行の中に、小さく置く（北がはっきり読める字の大きさで） */
  const onM = typeof step !== "undefined" && step === "M";
  const host = onM ? $("planBarCmp") : $("zRow");
  let el = $("planCmp");
  if (!host){ if (el) el.style.display = "none"; return; }
  if (!el){ el = document.createElement("div"); el.id = "planCmp"; }
  if (el.parentNode !== host){
    if (onM) host.appendChild(el);
    else host.insertBefore(el, host.children[1] || null);
  }
  el.style.cssText = "display:block;width:36px;height:36px;flex:0 0 auto;cursor:pointer";
  el.innerHTML = compassSvg(compassSlotsPlan(), true);
  /* CAD-88：コンパスをタップすると北が90°回る（図面は回らない）。既存の「北を90°回す」と同じ動き。
     実機の指は押す間にずれて click が消えることがある（CAD-85の知見）ため pointerdown で発火し、
     直後の click は時刻ガードで抑える。リスナは要素に1回だけ付ける（drawPlan のたびに増やさない） */
  el.title = "北を90°回す";
  if (!el.__c88tap){
    el.__c88tap = 1;
    const fire = () => { const now = Date.now(); if (now - (el.__c88at || 0) < 900) return; el.__c88at = now; if (HB.__nbtut) return; S.north = (northDeg() + 90) % 360; save(); drawCompass(); drawPlan(); if (step === 6) drawRoom(); };
    el.addEventListener("pointerdown", fire);
    el.addEventListener("click", fire);
  }
}
// 室内図の右上に常に出すコンパス（今どの方角を向いているか）
function drawIsoCompass(){
  const card = $("iso") && $("iso").parentNode; if (!card || !S.edges) return;
  card.style.position = "relative";
  let el = $("isoCmp"); if (!el){ el = document.createElement("div"); el.id = "isoCmp"; el.style.cssText = "position:absolute;top:6px;right:6px;width:46px;height:46px;pointer-events:none;z-index:3"; card.appendChild(el); }
  const g = fxProj(), d = northDeg() * Math.PI / 180, v = [Math.sin(d) * 500, -Math.cos(d) * 500];
  const P0 = g.PJ(0, 0, 0), P1 = g.PJ(v[0], v[1], 0), ang = Math.atan2(P1[0] - P0[0], -(P1[1] - P0[1])) * 180 / Math.PI;
  el.innerHTML = compassSvg(compassSlotsScreen());
}
// 外側の余白に出す壁の名前（壁の向こう側に置く）
function outLabelSvg(x, y, text, col){
  const U = fxU(fxProj()), fs = 9 * U, hw = [...text].length * fs * 0.62;
  return `<text x="${x}" y="${y}" text-anchor="middle" class="halo" style="font-size:${fs}px;font-weight:900;fill:${col || "#5A4A2A"}">${text}</text><polygon points="${x - hw},${y - fs} ${x + hw},${y + fs * 0.3}" fill="none" stroke="none"/>`;
}
function drawCompass(){
  const box = $("compassBox"); if (!box) return;
  const d = northDeg();
  drawPlanCompass(); drawIsoCompass();
  box.innerHTML = `<div class="card" style="display:flex;align-items:center;gap:14px;padding:10px">
    <div style="width:110px;height:110px;flex:none">${compassSvg(compassSlotsPlan())}</div>
    <div style="flex:1;min-width:0"><b>方位（北）</b><div class="hint" style="margin:4px 0 8px">北は、平面図の${["上", "右", "下", "左"][Math.round(d / 90) % 4]}の方向です。壁の名前は、図面の位置（上側・下側・左側・右側）で決まります。</div>
      <button class="btn" id="northTurn" type="button" style="min-height:44px;width:100%">北を90°回す</button></div></div>`;
  $("northTurn").onclick = () => { S.north = (northDeg() + 90) % 360; save(); drawCompass(); drawPlan(); if (step === 6) drawRoom(); };
}
/* ---------- 部屋（間仕切りで区切られた範囲）---------- */
const RM_STEP = 50, RM_LET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/* ---------- UB・WC・廊下の範囲を、独立した部屋として扱う ---------- */
const ZK_NAME = {hall: "廊下", stair: "階段室", ub: "浴室", toilet: "トイレ"};
const FT_LABEL = {flComp: "フローリング", flSheet: "フローリング", floorFin: "フロアタイル", flHerring: "ヘリンボーン", flCarpet: "タイルカーペット", flMuku: "無垢板15mm", flMuku30: "無垢板30mm", flCF: "CF"};
// UB・WCの範囲の外周のうち、壁がまだ無い所を「見えない壁」として返す（部屋を分けるためだけに使う）
function zoneWallSegs(){
  const zs = (S.zones || []).filter(z => z.k === "ub" || z.k === "toilet"); if (!zs.length) return [];
  const P = pts(), N = P.length, parts = (S.parts2D || []).filter(q => pState(q) !== "remove");
  const covered = (x, y) => {
    for (let i = 0; i < N; i++){ const a = P[i], c = P[(i + 1) % N];
      if (Math.abs(a[0] - c[0]) < 1){ if (Math.abs(x - a[0]) < 2 && y >= Math.min(a[1], c[1]) - 1 && y <= Math.max(a[1], c[1]) + 1) return true; }
      else if (Math.abs(a[1] - c[1]) < 1){ if (Math.abs(y - a[1]) < 2 && x >= Math.min(a[0], c[0]) - 1 && x <= Math.max(a[0], c[0]) + 1) return true; } }
    return parts.some(q => Math.abs(q.x1 - q.x2) < 1 ? (Math.abs(x - q.x1) < 2 && y >= Math.min(q.y1, q.y2) - 1 && y <= Math.max(q.y1, q.y2) + 1) : Math.abs(q.y1 - q.y2) < 1 ? (Math.abs(y - q.y1) < 2 && x >= Math.min(q.x1, q.x2) - 1 && x <= Math.max(q.x1, q.x2) + 1) : false);
  };
  const out = [];
  zs.forEach(z => [[z.x0, z.y0, z.x1, z.y0, true], [z.x0, z.y1, z.x1, z.y1, true], [z.x0, z.y0, z.x0, z.y1, false], [z.x1, z.y0, z.x1, z.y1, false]].forEach(([x1, y1, x2, y2, hz]) => {
    const len = hz ? x2 - x1 : y2 - y1, n = Math.max(1, Math.round(len / 100)); let cur = null;
    const push = c => { const a = hz ? x1 + (x2 - x1) * c[0] : y1 + (y2 - y1) * c[0], b = hz ? x1 + (x2 - x1) * c[1] : y1 + (y2 - y1) * c[1]; out.push(hz ? {x1: a, y1, x2: b, y2: y1, synth: true} : {x1, y1: a, x2: x1, y2: b, synth: true}); };
    for (let k = 0; k < n; k++){ const t0 = k / n, t1 = (k + 1) / n, mx = hz ? x1 + (x2 - x1) * (t0 + t1) / 2 : x1, my = hz ? y1 : y1 + (y2 - y1) * (t0 + t1) / 2;
      if (!covered(mx, my)){ if (!cur) cur = [t0, t1]; else cur[1] = t1; } else if (cur){ push(cur); cur = null; } }
    if (cur) push(cur);
  }));
  return out;
}
// 部屋の6割以上が、廊下・UB・WCの範囲に入っていれば、その種類を返す
function zoneKindCells(cells, NX, b, st){
  const zs = (S.zones || []).filter(z => ZK_NAME[z.k]); if (!zs.length || !cells.length) return null;
  const hit = {}; let tot = 0;
  cells.forEach(c => { tot++; const i = c % NX, j = (c - i) / NX, x = b.x0 + (i + 0.5) * st, y = b.y0 + (j + 0.5) * st; const z = zs.find(q => x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1); if (z) hit[z.k] = (hit[z.k] || 0) + 1; });
  let best = null, bn = 0; Object.keys(hit).forEach(k => { if (hit[k] > bn){ bn = hit[k]; best = k; } });
  return tot && bn / tot >= 0.6 ? best : null;
}
function roomZoneKind(r){
  if (!r) return null; const zs = (S.zones || []).filter(z => ZK_NAME[z.k]); if (!zs.length) return null;
  const R = roomsCalc(), key = JSON.stringify(zs.map(z => [z.k, z.x0, z.y0, z.x1, z.y1]));
  if (!R._zk || R._zk.key !== key) R._zk = {key, v: {}};
  if (!(r.cid in R._zk.v)) R._zk.v[r.cid] = zoneKindCells(r.cells, R.NX, R.b, R.st);
  return R._zk.v[r.cid];
}
// 工事なしの部屋に、赤いバッテンを引く
function roomHatch(r, R, P){
  let i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1; r.cells.forEach(k => { const i = k % R.NX, j = (k - i) / R.NX; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); });
  const a = P([R.b.x0 + i0 * R.st, R.b.y0 + j0 * R.st]), z = P([R.b.x0 + (i1 + 1) * R.st, R.b.y0 + (j1 + 1) * R.st]), m = 8;
  const x0 = Math.min(a[0], z[0]) + m, x1 = Math.max(a[0], z[0]) - m, y0 = Math.min(a[1], z[1]) + m, y1 = Math.max(a[1], z[1]) - m;
  return `<g pointer-events="none" stroke="#D32F2F" stroke-width="3.5" stroke-linecap="round" stroke-opacity=".75"><line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"/><line x1="${x1}" y1="${y0}" x2="${x0}" y2="${y1}"/></g>`;
}
// 四角ではない部屋（壁でつながっている「余り」）に、うすい色をつける
function roomNonRect(r, R){
  let i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1; r.cells.forEach(k => { const i = k % R.NX, j = (k - i) / R.NX; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); });
  return r.cells.length !== (i1 - i0 + 1) * (j1 - j0 + 1);
}
function roomTint(r, R, P){
  const rows = new Map(); r.cells.forEach(k => { const i = k % R.NX, j = (k - i) / R.NX; if (!rows.has(j)) rows.set(j, []); rows.get(j).push(i); });
  let s = "";
  rows.forEach((is, j) => {
    is.sort((a, b) => a - b); let a0 = is[0], prev = is[0];
    const flush = (i0, i1) => { const p0 = P([R.b.x0 + i0 * R.st, R.b.y0 + j * R.st]), p1 = P([R.b.x0 + (i1 + 1) * R.st, R.b.y0 + (j + 1) * R.st]); s += `<rect x="${Math.min(p0[0], p1[0])}" y="${Math.min(p0[1], p1[1])}" width="${Math.abs(p1[0] - p0[0])}" height="${Math.abs(p1[1] - p0[1]) + 0.6}" fill="#F2B84B" fill-opacity=".14" shape-rendering="crispEdges" pointer-events="none"/>`; };
    for (let t = 1; t < is.length; t++){ if (is[t] !== prev + 1){ flush(a0, prev); a0 = is[t]; } prev = is[t]; }
    flush(a0, prev);
  });
  return s;
}
// 狭い部屋は、名前を1文字にする（広い部屋は、そのまま）
const ROOM_ABBR = {"トイレ": "便", "浴室": "浴", "玄関": "玄", "廊下": "廊", "階段室": "階", "洗面所": "洗", "脱衣室": "脱", "洗面脱衣室": "洗", "キッチン": "台", "リビング": "居", "ダイニング": "食", "和室": "和", "洋室": "洋", "納戸": "納", "寝室": "寝", "押入れ": "押", "クローゼット": "衣", "書斎": "書", "ホール": "ホ", "ユーティリティ": "ユ", "縁側": "縁", "子供部屋": "子"};
function roomShort(r, R, P){
  /* CAD-250：1文字の略称（洗・Cなど）は意味が通じないので使わない。名前が無い部屋は空白。
     クローゼットだけは、名前が収まらない時に「CL」と出す。 */
  const full = roomDispNm366(r); if (!full) return r.label === "CL" ? "CL" : "";   /* CAD-366：予想の名前も図面に出す */   /* CAD-258：収納ゾーンの部屋（ラベルCL）は平面図でも CL と出す */
  if (full !== "クローゼット") return full;
  let i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1; r.cells.forEach(k => { const i = k % R.NX, j = (k - i) / R.NX; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); });
  const a = P([R.b.x0 + i0 * R.st, R.b.y0 + j0 * R.st]), b = P([R.b.x0 + (i1 + 1) * R.st, R.b.y0 + (j1 + 1) * R.st]);
  return full.length * 21 + 6 > Math.abs(b[0] - a[0]) ? "CL" : full;
}
function roomsCalc(){
  const p = pts(), b = bbox(), st = RM_STEP;
  const segs = (S.parts2D || []).filter(q => pState(q) !== "remove" && Math.hypot(q.x2 - q.x1, q.y2 - q.y1) >= 100).concat(zoneWallSegs().filter(q => Math.hypot(q.x2 - q.x1, q.y2 - q.y1) >= 100));
  const key = JSON.stringify([p, segs.map(q => [q.x1, q.y1, q.x2, q.y2])]);
  if (roomsCalc.k === key) return roomsCalc.v;
  const NX = Math.max(1, Math.ceil((b.x1 - b.x0) / st)), NY = Math.max(1, Math.ceil((b.y1 - b.y0) / st));
  const cx = i => b.x0 + (i + 0.5) * st, cy = j => b.y0 + (j + 0.5) * st;
  const ins = new Uint8Array(NX * NY), blk = new Uint8Array(NX * NY);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) if (inside([cx(i), cy(j)], p)) ins[j * NX + i] = 1;
  segs.forEach(q => {
    /* CAD-348：間仕切りが壁まで少し届いていない（端のすき間 300mm 以内）時は、届いているものとして部屋を分ける。
       なぞった端が壁の手前で止まると部屋がつながり、部屋の名前・面積がずれるため。判定（blk）だけの延長で、線そのものは変えない */
    const Lq348 = Math.hypot(q.x2 - q.x1, q.y2 - q.y1) || 1, ux348 = (q.x2 - q.x1) / Lq348, uy348 = (q.y2 - q.y1) / Lq348, EXT348 = 300;
    const ax1 = q.x1 - ux348 * EXT348, ay1 = q.y1 - uy348 * EXT348, ax2 = q.x2 + ux348 * EXT348, ay2 = q.y2 + uy348 * EXT348;
    const x0 = Math.min(ax1, ax2) - 60, x1 = Math.max(ax1, ax2) + 60, y0 = Math.min(ay1, ay2) - 60, y1 = Math.max(ay1, ay2) + 60;
    const vx = ax2 - ax1, vy = ay2 - ay1, L2 = vx * vx + vy * vy || 1;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++){
      const X = cx(i), Y = cy(j); if (X < x0 || X > x1 || Y < y0 || Y > y1) continue;
      let t = ((X - ax1) * vx + (Y - ay1) * vy) / L2; t = Math.max(0, Math.min(1, t));
      if (Math.hypot(X - ax1 - t * vx, Y - ay1 - t * vy) < 60) blk[j * NX + i] = 1;
    }
  });
  // 撤去する壁のまわりは、部屋の文字を置かない（文字が撤去の線に重ならないように）
  const soft = new Uint8Array(NX * NY);
  (S.parts2D || []).filter(q => pState(q) === "remove").forEach(q => { const vx = q.x2 - q.x1, vy = q.y2 - q.y1, L2 = vx * vx + vy * vy || 1;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++){ const X = cx(i), Y = cy(j); let t = ((X - q.x1) * vx + (Y - q.y1) * vy) / L2; t = Math.max(0, Math.min(1, t)); if (Math.hypot(X - q.x1 - t * vx, Y - q.y1 - t * vy) < 350) soft[j * NX + i] = 1; } });
  const comp = new Int32Array(NX * NY).fill(-1), found = [];
  for (let k = 0; k < NX * NY; k++){
    if (!ins[k] || blk[k] || comp[k] >= 0) continue;
    const cells = [], stack = [k]; comp[k] = found.length;
    while (stack.length){
      const c = stack.pop(); cells.push(c); const ci = c % NX, cj = (c - ci) / NX;
      [[ci + 1, cj], [ci - 1, cj], [ci, cj + 1], [ci, cj - 1]].forEach(([a, bb]) => { if (a < 0 || bb < 0 || a >= NX || bb >= NY) return; const n2 = bb * NX + a; if (ins[n2] && !blk[n2] && comp[n2] < 0){ comp[n2] = found.length; stack.push(n2); } });
    }
    found.push(cells);
  }
  const rooms = found.map((cells, cid) => {
    let sx = 0, sy = 0; cells.forEach(c => { sx += cx(c % NX); sy += cy((c - c % NX) / NX); });
    const mx = sx / cells.length, my = sy / cells.length;
    // 文字は「壁から一番離れた所」に置く（L字や、壁を撤去してつながった部屋でも、壁の上に乗らないように）
    const dist = new Map(), q2 = [];
    cells.forEach(c => { const ci = c % NX, cj = (c - ci) / NX; const edge = [[ci + 1, cj], [ci - 1, cj], [ci, cj + 1], [ci, cj - 1]].some(([a, bb]) => a < 0 || bb < 0 || a >= NX || bb >= NY || comp[bb * NX + a] !== cid) || soft[c]; if (edge){ dist.set(c, 0); q2.push(c); } });
    for (let h = 0; h < q2.length; h++){ const c = q2[h], ci = c % NX, cj = (c - ci) / NX, d0 = dist.get(c);
      [[ci + 1, cj], [ci - 1, cj], [ci, cj + 1], [ci, cj - 1]].forEach(([a, bb]) => { if (a < 0 || bb < 0 || a >= NX || bb >= NY) return; const n2 = bb * NX + a; if (comp[n2] === cid && !dist.has(n2)){ dist.set(n2, d0 + 1); q2.push(n2); } }); }
    let best = cells[0], bd = -Infinity; cells.forEach(c => { const sc = Math.min(dist.get(c) || 0, 12) * st - 0.3 * Math.hypot(cx(c % NX) - mx, cy((c - c % NX) / NX) - my); if (sc > bd){ bd = sc; best = c; } });
    return {cid, cells, cxm: mx, cym: my, area: cells.length * st * st / 1e6, p: [cx(best % NX), cy((best - best % NX) / NX)]};
  }).sort((a, c) => Math.floor(a.cym / 1500) - Math.floor(c.cym / 1500) || a.cxm - c.cxm);
  const clFrac258 = r => { const zs = (S.zones || []).filter(z => z.k === "closet"); if (!zs.length || !r.cells.length) return 0; let hit = 0; r.cells.forEach(c => { const i = c % NX, j = (c - i) / NX, x = b.x0 + (i + 0.5) * st, y = b.y0 + (j + 0.5) * st; if (zs.some(z => x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1)) hit++; }); return hit / r.cells.length; };
  let ln = 0; rooms.forEach(r => { const zk = zoneKindCells(r.cells, NX, b, st); if (zk){ r.label = ZK_NAME[zk]; return; } if (clFrac258(r) >= 0.6){ r.label = "CL"; return; }   /* CAD-258：収納の部屋は「C」でなく「CL」 */
    const n = ln++; r.label = n < 26 ? RM_LET[n] : RM_LET[Math.floor(n / 26) - 1] + RM_LET[n % 26]; });
  const res = {NX, NY, st, b, comp, rooms, byCid: {}};
  rooms.forEach(r => { res.byCid[r.cid] = r; });
  roomsCalc.k = key; roomsCalc.v = res; return res;
}
function roomAt(x, y){
  const R = roomsCalc(), i = Math.floor((x - R.b.x0) / R.st), j = Math.floor((y - R.b.y0) / R.st);
  if (i < 0 || j < 0 || i >= R.NX || j >= R.NY) return null;
  const c = R.comp[j * R.NX + i]; return c >= 0 ? R.byCid[c] : null;
}
function selRoom(){ return S.roomPt ? roomAt(S.roomPt[0], S.roomPt[1]) : null; }
/* ---------- 部屋の名前（囲んで部屋にしたあと決める。名前は「部屋の中の1点」に結びつけて覚える） ---------- */
function roomNm(r){
if (!r) return null;
const R = roomsCalc();
if (Array.isArray(S.roomNames)) for (const e of S.roomNames){
const i = Math.floor((e.p[0] - R.b.x0) / R.st), j = Math.floor((e.p[1] - R.b.y0) / R.st);
if (i < 0 || j < 0 || i >= R.NX || j >= R.NY) continue;
if (R.comp[j * R.NX + i] === r.cid && e.name) return e.name;
}
// 廊下・UB・WCの範囲に6割以上重なる部屋は、自動で「廊下」「浴室」「トイレ」という名前にする
const zk = roomZoneKind(r); if (zk) return ZK_NAME[zk];
// CAD-250：置いた物からも自動で名前を付ける（浴槽→浴室・便器→トイレ・洗面台→洗面所）
const FN250 = {bath: "浴室", wc: "トイレ", senmen: "洗面所"};
for (const k250 of ["bath", "wc", "senmen"]){
if ((S.tenken || []).some(o => { if (o.k !== k250) return false; const i = Math.floor((o.x - R.b.x0) / R.st), j = Math.floor((o.y - R.b.y0) / R.st); return i >= 0 && j >= 0 && i < R.NX && j < R.NY && R.comp[j * R.NX + i] === r.cid; })) return FN250[k250];
}
return null;
}
function roomLbl(r){ return roomDispNm366(r) || r.label; }   /* CAD-366：題名・ボタンの名前も予想つきの表示名で出す */
/* ---------- CAD-366：全部の部屋に予想の名前を出す ----------
   翔伍の指摘（2026-11-18・実機動画）：シートでは「Dの部屋」と出るのに、図面には
   名前が出ていない部屋がある（大きな部屋が㎡だけ）。置いた物から名前が付く部屋
   （トイレ・浴室・洗面所）だけ図面に出ていた。
   ・表示名＝自分で決めた名前（S.roomNames）→自動（ゾーン・置いた物）→予想、の順。
     自分で決めた名前は予想で上書きしない。
   ・roomNm 自体は変えない（板の向き・材質など、名前で振る舞いが変わる既存の
     判定を守るため）。予想は表示だけに使い、見積の計算には使わない。 */
var nmCache366 = {};
function roomUserNm366(r){
  if (!r) return null;
  const R = roomsCalc();
  if (Array.isArray(S.roomNames)) for (const e of S.roomNames){
    const i = Math.floor((e.p[0] - R.b.x0) / R.st), j = Math.floor((e.p[1] - R.b.y0) / R.st);
    if (i < 0 || j < 0 || i >= R.NX || j >= R.NY) continue;
    if (R.comp[j * R.NX + i] === r.cid && e.name) return e.name;
  }
  return null;
}
function roomGuessMap366(skipUser){
  const R = roomsCalc();
  const sig = (skipUser ? "T|" : "F|") + (roomsCalc.k || "") + JSON.stringify([
    (skipUser ? [] : (S.roomNames || []).map(e => [e.p, e.name])),
    (S.zones || []).map(z => [z.k, z.x0, z.y0, z.x1, z.y1]),
    (S.tenken || []).map(o => [o.k, o.x, o.y, o.use || ""]),
    (S.tatami || []).map(t => [t.x0, t.y0, t.x1, t.y1, t.fk || "", t.za ? 1 : 0])]);
  if (nmCache366[sig]) return nmCache366[sig];
  const map = {};
  const inRoom = (x, y) => { const i = Math.floor((x - R.b.x0) / R.st), j = Math.floor((y - R.b.y0) / R.st); return (i < 0 || j < 0 || i >= R.NX || j >= R.NY) ? -1 : R.comp[j * R.NX + i]; };
  const bbOf = r => { let i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1; r.cells.forEach(c => { const i = c % R.NX, j = (c - i) / R.NX; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; }); return {x0: R.b.x0 + i0 * R.st, y0: R.b.y0 + j0 * R.st, x1: R.b.x0 + (i1 + 1) * R.st, y1: R.b.y0 + (j1 + 1) * R.st}; };
  const zoneFrac = (r, k) => { const zs = (S.zones || []).filter(z => z.k === k); if (!zs.length || !r.cells.length) return 0; let hit = 0; r.cells.forEach(c => { const i = c % R.NX, j = (c - i) / R.NX, x = R.b.x0 + (i + 0.5) * R.st, y = R.b.y0 + (j + 0.5) * R.st; if (zs.some(z => x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1)) hit++; }); return hit / r.cells.length; };
  /* 1. 決まっている名前：自分で決めた名前・ゾーン・置いた物・収納 */
  R.rooms.forEach(r => {
    let nm = skipUser ? null : roomUserNm366(r);
    if (!nm){ const zk = roomZoneKind(r); if (zk) nm = ZK_NAME[zk]; }
    if (!nm){ const FN = {bath: "浴室", wc: "トイレ", senmen: "洗面所", senpan: "洗面所", tearai: "洗面所", geta: "玄関"};
      for (const k of Object.keys(FN)) if ((S.tenken || []).some(o => o.k === k && inRoom(o.x, o.y) === r.cid)){ nm = FN[k]; break; } }
    if (!nm && r.label === "CL") nm = "クローゼット";
    if (nm) map[r.cid] = {nm, fixed: true};
  });
  /* 2. キッチンのある部屋：一番大きい部屋なら LDK、別なら キッチン */
  const hasK = r => (S.tenken || []).some(o => (o.k === "kitchen" || (o.k === "counter" && o.use === "kitchen")) && inRoom(o.x, o.y) === r.cid);
  const maxArea = R.rooms.reduce((a, r) => Math.max(a, r.area), 0);
  R.rooms.forEach(r => { if (!map[r.cid] && hasK(r)) map[r.cid] = {nm: r.area >= maxArea - 0.01 ? "LDK" : "キッチン", fixed: true}; });
  /* 3. 畳の部屋は和室・土間の部屋は玄関・小さい階段の部屋は階段室 */
  R.rooms.forEach(r => { if (map[r.cid]) return;
    const bb = bbOf(r); let ta = 0;
    (S.tatami || []).forEach(t => { if (t.za || (t.fk && t.fk !== "tatami")) return; const ix = Math.min(bb.x1, t.x1) - Math.max(bb.x0, t.x0), iy = Math.min(bb.y1, t.y1) - Math.max(bb.y0, t.y0); if (ix > 0 && iy > 0) ta += ix * iy; });
    if (r.area > 0 && ta / (r.area * 1e6) >= 0.6){ map[r.cid] = {nm: "和室", fixed: true}; return; }
    if (zoneFrac(r, "doma") >= 0.6){ map[r.cid] = {nm: "玄関", fixed: true}; return; }
    if (r.area <= 8 && (S.tenken || []).some(o => o.k === "stair" && inRoom(o.x, o.y) === r.cid)){ map[r.cid] = {nm: "階段室", fixed: true}; }
  });
  /* 4. 残り：細長い小さい部屋は廊下、大きい順に リビング→寝室→子供部屋→洋室 */
  const rest = R.rooms.filter(r => !map[r.cid]);
  rest.forEach(r => { const bb = bbOf(r), mn = Math.min(bb.x1 - bb.x0, bb.y1 - bb.y0); if (mn <= 1200 && r.area <= 6) map[r.cid] = {nm: "廊下", fixed: false}; });
  const rank = rest.filter(r => !map[r.cid]).sort((a, b) => b.area - a.area || a.cid - b.cid);
  const SEQ366 = ["リビング", "寝室", "子供部屋"];
  rank.forEach((r, i) => { map[r.cid] = {nm: i < SEQ366.length ? SEQ366[i] : "洋室", fixed: false}; });
  /* 5. 重なったら予想の方に番号を付ける（決まった名前は変えない） */
  const used = {};
  R.rooms.forEach(r => { const m = map[r.cid]; if (m && m.fixed) used[m.nm] = (used[m.nm] || 0) + 1; });
  R.rooms.forEach(r => { const m = map[r.cid]; if (!m || m.fixed) return;
    if (used[m.nm]){ let n = 2; while (used[m.nm + n]) n++; m.nm = m.nm + n; }
    used[m.nm] = (used[m.nm] || 0) + 1; });
  nmCache366 = {}; nmCache366[sig] = map;
  return map;
}
function roomGuess366(r){ if (!r) return null; const m = roomGuessMap366(false)[r.cid]; return m ? m.nm : null; }
/* 表示用の名前（間取り・完成図・シートの題名で使う） */
function roomDispNm366(r){ if (!r) return null; const m = roomGuessMap366(false)[r.cid]; return (m && m.nm) || roomNm(r) || null; }
/* 予想だけ（自分で決めた名前を除いた予想）。名前を変えるシートで「予想：」と出す用 */
function roomPredict366(r){ if (!r) return null; const m = roomGuessMap366(true)[r.cid]; return m ? m.nm : null; }
// 囲んだ四角の中で、一番広く入っている部屋
function roomInRect(rr){
  const cnt = new Map();
  for (let k = 1; k <= 5; k++) for (let m = 1; m <= 5; m++){
    const r = roomAt(rr.x0 + (rr.x1 - rr.x0) * k / 6, rr.y0 + (rr.y1 - rr.y0) * m / 6);
    if (r) cnt.set(r.cid, (cnt.get(r.cid) || 0) + 1);
  }
  let best = null, bn = 0; cnt.forEach((n, cid) => { if (n > bn){ bn = n; best = cid; } });
  return best == null ? null : roomsCalc().byCid[best];
}
const RM_NAMES = ["洋室", "和室", "LDK", "リビング", "ダイニング", "キッチン", "寝室", "子供部屋", "玄関", "廊下", "階段室", "洗面所", "脱衣室", "洗面脱衣室", "押入れ", "クローゼット", "納戸", "書斎", "ホール", "ユーティリティ", "縁側"];
function roomNameSheet(r){
  if (!r) return;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const others = roomsCalc().rooms.filter(o => o.cid !== r.cid).map(o => roomDispNm366(o)).filter(Boolean);   /* CAD-366：重なり判定は表示名で */
  const un366 = roomUserNm366(r), pr366 = roomPredict366(r), dn366 = roomDispNm366(r) || r.label;
  const uniq = base => { const re = new RegExp("^" + base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\d*$"); const n = others.filter(x => re.test(x)).length; return n ? base + (n + 1) : base; };
  const setName = nm => {
    const R = roomsCalc();
    S.roomNames = (S.roomNames || []).filter(e => { const i = Math.floor((e.p[0] - R.b.x0) / R.st), j = Math.floor((e.p[1] - R.b.y0) / R.st); return !(i >= 0 && j >= 0 && i < R.NX && j < R.NY && R.comp[j * R.NX + i] === r.cid); });
    if (nm) S.roomNames.push({p: r.p.slice(), name: nm});
    save(); $("modal").hidden = true; drawPlan(); if (typeof drawRoom === "function") drawRoom();
    if (nm) toast(`${nm}（${fmt(r.area, 1)}㎡）`);
  };
  $("mbox").innerHTML = `<h3>部屋の名前　${esc(dn366)}（${fmt(r.area, 1)}㎡）</h3>
    <p class="hint" style="margin:2px 0 4px;font-size:14px">予想：<b style="color:var(--ai);font-size:15px">${esc(pr366 || "なし")}</b>${un366 ? `　今は自分で決めた名前「${esc(un366)}」になっています` : "　この名前でよければ、そのまま閉じて大丈夫です"}</p>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0;max-height:46vh;overflow:auto">${RM_NAMES.map(n => `<button type="button" class="btn sub" data-rn="${n}" style="min-height:44px;font-size:15px">${n}</button>`).join("")}</div>
    <input id="rnIn" type="text" value="${esc(un366 || "")}" placeholder="自分で入力（例：母の部屋）" style="width:100%;box-sizing:border-box;min-height:44px;font-size:16px;border:2px solid var(--line);border-radius:10px;padding:0 10px;margin-bottom:8px">
    <div class="row">${un366 ? `<button class="btn sub" id="rnAuto" type="button">予想に戻す</button>` : ""}<button class="btn sub" id="rnLater" type="button">あとで</button><button class="btn pri" id="rnOk" type="button">OK</button></div>`;
  $("modal").hidden = false;
  $("mbox").querySelectorAll("[data-rn]").forEach(b => b.onclick = () => setName(uniq(b.dataset.rn)));
  $("rnOk").onclick = () => setName($("rnIn").value.trim());
  $("rnLater").onclick = () => { $("modal").hidden = true; };
  if ($("rnAuto")) $("rnAuto").onclick = () => setName("");   /* CAD-366：自分で決めた名前を消して予想に戻す */
}
/* ---------- 部屋ごとの仕上げ（床・壁・天井）。「全体と同じ」の項目は、全体の設定を使う ---------- */
const CPANEL959 = {lami: 1, ita: 1, kesho: 1, gyp: 1};   /* CAD-959：張る材で仕上げる天井（石膏ボード・クロスの代わり） */
const CM959 = {ita: ["ceilIta", "天井 板張り（杉・桧）"], kesho: ["ceilKesho", "天井 目透し天井（化粧合板）"], gyp: ["ceilGyp", "天井 化粧石膏ボード（ジプトーン）"]};
const RF_OPT = {
  f: [["", "全体と同じ"], ["none", "工事なし"], ["fin", "増し貼り"], ["base", "増し貼り（下地）"], ["frame", "床組から"], ["joist", "根太から"], ["strip", "はがして張替え"], ["tat", "畳から床へ"], ["new", "土間に床新設"], ["oki", "置き床"]],
  w: [["", "全体と同じ"], ["none", "工事なし"], ["cloth", "クロス張替え"], ["fin", "増し貼り"], ["base", "増し貼り（下地）"], ["board", "ボード張替え"]],
  c: [["", "全体と同じ"], ["none", "工事なし"], ["cloth", "クロス張替え"], ["fin", "増し貼り"], ["base", "増し貼り（下地）"], ["board", "ボード張替え"], ["frame", "下地から"]],
t: [["", "全体と同じ"], ["flComp", "フローリング"], ["floorFin", "フロアタイル"], ["flCF", "CF"], ["flMuku", "無垢板15mm"], ["flMuku30", "無垢板30mm"], ["flHerring", "ヘリンボーン"], ["flCarpet", "タイルカーペット"]],
cur: [["", "全体と同じ"], ["wood", "フローリング"], ["tatami", "畳"], ["cf", "CF・タイル"], ["dobuki", "土間"]],
wm: [["", "全体と同じ"], ["cloth", "クロス"], ["paint", "塗装"], ["diato", "珪藻土"], ["shikkui", "漆喰"], ["juraku", "聚楽"], ["seni", "繊維壁（砂壁）"], ["ita", "板張り（羽目板）"], ["kesho", "化粧合板"]],
cm: [["", "全体と同じ"], ["cloth", "クロス"], ["paint", "塗装"], ["lami", "ラミテン"], ["ita", "板張り（杉・桧）"], ["kesho", "目透し天井"], ["gyp", "ジプトーン"]],
cc: [["", "全体と同じ"], ["board", "ボード・クロス"], ["lami", "ラミテン"]],
mw: [["", "全体と同じ"], ["no", "回さない"], ["yes", "回す"]]
};
function roomFinOf(r){
  if (!r) return null; const R = roomsCalc();
  if (Array.isArray(S.roomFin)) for (const e of S.roomFin){
    const i = Math.floor((e.p[0] - R.b.x0) / R.st), j = Math.floor((e.p[1] - R.b.y0) / R.st);
    if (i < 0 || j < 0 || i >= R.NX || j >= R.NY) continue;
    if (R.comp[j * R.NX + i] === r.cid && (e.f || e.w || e.c || e.t || e.cur || e.wm || e.cm || e.cc || e.mw || e.manual || e.ch || e.sl || e.rr || e.wc || e.cl)) return e;
  }
  return roomZoneKind(r) === "ub" ? {f: "none", w: "none", c: "none", auto: true} : null;
}
// 内装リフォームで、1つでも部屋ごとの仕上げを決めているか（決めていなければ、今までどおり家全体で計算）
function hasRoomFin(){
  if (S.mode !== "rf" || !S.edges) return false;
  try { return roomsCalc().rooms.some(r => !!roomFinOf(r)); } catch(e){ return false; }
}
// 部屋ごとの面積・まわりの長さ・開口・畳の面積など（合計が家全体と合うように、割合をそろえる）
/* CAD-951（Opus）：部屋の芯々。roomStats の bb は 50mm のマス目で、間仕切りのまわり（60mm）を部屋に入れないため、
   間仕切りに接する辺が 40〜80mm 短く出る（3640 → 3600）。外側の一番近い壁の芯（160mm 以内・部屋の範囲にかかる壁）に合わせる */
function coreBB951(m){
  const bb = m.bb, V = [], H = [];
  const add = (x1, y1, x2, y2) => { if (Math.abs(x1 - x2) < 1) V.push([x1, Math.min(y1, y2), Math.max(y1, y2)]); else if (Math.abs(y1 - y2) < 1) H.push([y1, Math.min(x1, x2), Math.max(x1, x2)]); };
  try { const p = pts(); for (let i = 0; i < p.length; i++){ const a = p[i], c = p[(i + 1) % p.length]; add(a[0], a[1], c[0], c[1]); } } catch(e){}
  (S.parts2D || []).forEach(q => { try { if (pState(q) === "remove") return; } catch(e){} add(q.x1, q.y1, q.x2, q.y2); });
  try { zoneWallSegs().forEach(q => add(q.x1, q.y1, q.x2, q.y2)); } catch(e){}
  const pick = (v, L, a0, a1, dir) => { let best = v, d = 161; L.forEach(w => { if (w[2] < a0 + 50 || w[1] > a1 - 50) return; const e = dir * (w[0] - v); if (e >= -55 && e < d){   /* マス目は外形を最大50はみ出す */ d = e; best = w[0]; } }); return best; };
  const x0 = pick(bb.x0, V, bb.y0, bb.y1, -1), x1 = pick(bb.x1, V, bb.y0, bb.y1, 1), y0 = pick(bb.y0, H, bb.x0, bb.x1, -1), y1 = pick(bb.y1, H, bb.x0, bb.x1, 1);
  return {x0, x1, y0, y1, w: x1 - x0, h: y1 - y0};
}
/* CAD-951：見積の天井下地も、カット寸法と同じ部屋ごとの向き（自動＝材料が少ない方／手で選んだ向き）にする */
function tjKata951(lbl, w, h, sd){ try { const r = HB.__pc390 && HB.__pc390.tj && HB.__pc390.tj.room({lbl: lbl || "", w: Math.round(w), h: Math.round(h), sd954: sd || null}); return r ? r.kata : null; } catch(e){ return null; } }   /* CAD-954：sd＝部屋の4辺の壁の中 */
