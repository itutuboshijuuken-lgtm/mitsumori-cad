/* ===== CAD-1065（翔伍 12/09「壁の芯判定だと見積もりもかわるんじゃないか？ジャストカットが規格であるんだからきっちりしないと。カウンターとかは埋め込む可能性ある」）=====
   壁と壁の間に入る物は、見積も絵も「内々（壁の面から面）」で拾う。面＝芯から 柱/2＋ボード（CAD-954 の壁ごとの設定）。
   ・枕棚・中段・カウンター（置いた物）：幅が内々より長い時（古いデータ・芯々で入った物）は内々にして拾う。
   ・カウンターを「壁に埋め込む」（o.emb）時は、壁に届いている端ごとにボードの厚みだけ長く（柱の面まで）。
   ・ハンガーパイプ・可動棚・カウンター・カウンター棚（壁に付ける物）：交わる壁の面より先は数えない */
function uchiW1065(o){
  const sp = (typeof tkSpan830 === "function") ? tkSpan830(o) : null; if (!sp || !(o.w > 0)) return { w: o.w, span: 0, cut: 0, emb: 0 };
  const w = Math.min(o.w, sp.span), c = sp.ay ? o.y : o.x, lo = Math.max(c - w / 2, sp.lo), hi = Math.min(c + w / 2, sp.hi); let emb = 0;
  if (o.k === "counter" && o.emb){ const b = wnDef954().b; if (lo - sp.lo < 20) emb += b; if (sp.hi - hi < 20) emb += b; }
  return { w: Math.round(w + emb), span: sp.span, cut: o.w > sp.span + .5 ? o.w - sp.span : 0, emb: emb };
}
const INNER1065 = new Set(["pipe", "shelf", "counter", "cshelf"]);
function fxLen1065(f){
  const L0 = +(f && f.len) || 0; if (!f || !INNER1065.has(f.k) || !(L0 > 0)) return L0;
  try {
    const g = fxProj(), w = fxWall(g, f.w); if (!w) return L0;
    const u0 = +f.u || 0, u1 = u0 + L0, nx = -w.uy, ny = w.ux, P = g.p || [];
    let s = f.side === 1 || f.side === -1 ? f.side : 0;
    if (!s){ const m = [w.a[0] + w.ux * (u0 + u1) / 2 + nx * 200, w.a[1] + w.uy * (u0 + u1) / 2 + ny * 200]; let inside = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++){ const a = P[i], b = P[j]; if ((a[1] > m[1]) !== (b[1] > m[1]) && m[0] < (b[0] - a[0]) * (m[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside; } s = inside ? 1 : -1; }
    let lo = -Infinity, hi = Infinity; const um = (u0 + u1) / 2;
    walls954().forEach(x => {
      const dx = x.x2 - x.x1, dy = x.y2 - x.y1, L = Math.hypot(dx, dy) || 1; if (Math.abs(dx / L * w.ux + dy / L * w.uy) > .05) return;   /* 直角に交わる壁だけ */
      const d1 = ((x.x1 - w.a[0]) * nx + (x.y1 - w.a[1]) * ny), d2 = ((x.x2 - w.a[0]) * nx + (x.y2 - w.a[1]) * ny);
      if (Math.max(d1 * s, d2 * s) <= 1) return;   /* 物の側へ出ていない壁（反対側のT字）は関係ない */
      if (Math.min(d1 * s, d2 * s) > (w.th || 120)) return;   /* 線から離れている */
      const u = (x.x1 - w.a[0]) * w.ux + (x.y1 - w.a[1]) * w.uy, t = x.p / 2 + x.b; if (u < -1 || u > w.L + 1) return;
      if (u <= um){ if (u + t > lo) lo = u + t; } else if (u - t < hi) hi = u - t;
    });
    return Math.max(0, Math.min(u1, hi) - Math.max(u0, lo));
  } catch(e){ return L0; }
}
function shelfEnds1044(o, useCache){
  if (!o || (o.k !== "makura" && o.k !== "chudan")) return null;
  const t = (o.se === "sode" || o.se === "tare") ? o.se : "plate";
  /* 見積の計算（calc）の中では、階ごとの記録を入れ替えながら数えるため壁が合わないことがある → 図面・立体で見た時に覚えた端（o.seF）を使う */
  const inCalc = !!(window.__pf775 || window.__pure765);
  if ((inCalc || useCache) && Array.isArray(o.seF) && o.seFk === [o.x, o.y, o.w, o.dir].join("|")) return [o.seF[0] ? t : "", o.seF[1] ? t : ""];
  let sp = null; try { sp = tkSpan830(o); } catch(e){ sp = null; }
  const c = sp ? (sp.ay ? o.y : o.x) : 0, h = (o.w || 0) / 2, F = sp ? [c - h > sp.lo + 20 ? 1 : 0, c + h < sp.hi - 20 ? 1 : 0] : [0, 0];
  if (!inCalc && !useCache){ try { o.seF = F; o.seFk = [o.x, o.y, o.w, o.dir].join("|"); } catch(e){} }
  return [F[0] ? t : "", F[1] ? t : ""];
}
/* CAD-833：壁に沿って付ける物が、同じ壁のドア・掃き出し・開口（床からの開口）の前をふさがないか。枕棚は高い所なので窓の前もだめ。
   ふさぐ時は {name: "片開き（室内ドア）"} を返す。（翔伍の決まり：あり得ない置き方はできないようにし、理由を出す） */
function tkOpenHit830(o){
  if (!o || !TKALONG830.has(o.k)) return null;
  let r = null; try { r = window.MADO && MADO.read(); } catch(e){} if (!r || !r.ok) return null;
  const [hx, hy] = tkExt(o), x0 = o.x - hx, x1 = o.x + hx, y0 = o.y - hy, y1 = o.y + hy, high = o.k === "makura";
  const W = {}; (r.walls || []).forEach(w => { W[w.id] = w; });
  let hit = null;
  (r.things || []).forEach(t => {
    if (hit || t.list !== "sashes" || !t.drawn || t.state === "remove") return; const w = W[t.wall]; if (!w || !(t.w > 0)) return;
    const floorOpen = (t.sill || 0) < 600; if (!floorOpen && !high) return;   /* 窓（腰の高さから上）は、枕棚だけ */
    const th = (w.th || 120) / 2 + 40, hz = Math.abs(w.uy) < .01, vt = Math.abs(w.ux) < .01; if (!hz && !vt) return;
    const at = hz ? w.a[1] : w.a[0], lo = hz ? y0 : x0, hi = hz ? y1 : x1, d = (lo <= at && at <= hi) ? 0 : Math.min(Math.abs(lo - at), Math.abs(hi - at)); if (d > th) return;   /* この壁に付いている物か */
    const s0 = (hz ? (x0 - w.a[0]) * w.ux : (y0 - w.a[1]) * w.uy), s1 = (hz ? (x1 - w.a[0]) * w.ux : (y1 - w.a[1]) * w.uy), a0 = Math.min(s0, s1), a1 = Math.max(s0, s1);
    if (Math.min(a1, t.u + t.w) - Math.max(a0, t.u) > 20) hit = { name: (t.name || "") + "（" + (t.kind || "開口") + "）", kind: t.kind || "" };
  });
  return hit;
}
/* CAD-474（Opus）：置く物を壁に吸い付ける。箱（中心 cx,cy・半分の幅 hx,hy）の辺が、壁の面から SNAP 以内なら面にぴったり付ける。
   壁は外周と間仕切り（縦横の線）。面＝壁の芯から半分の厚み（外周75・間仕切り60）。他の物（skip 以外）の辺にも吸い付く。 */
function snapBox474(cx, cy, hx, hy, others){
  const SNAP = 150, walls = [];
  try { const p = pts(); for (let k = 0; k < p.length; k++){ const a = p[k], c = p[(k + 1) % p.length]; walls.push([a[0], a[1], c[0], c[1], 75]); } } catch(e){}
  (S.parts2D || []).forEach(q => { try { if (pState(q) === "remove") return; } catch(e){} walls.push([q.x1, q.y1, q.x2, q.y2, 60]); });
  let bx = null, by = null, dbx = SNAP + 1, dby = SNAP + 1;
  walls.forEach(w => {
    const hz = Math.abs(w[1] - w[3]) < 1, vt = Math.abs(w[0] - w[2]) < 1, t = w[4];
    if (hz){ const x0 = Math.min(w[0], w[2]), x1 = Math.max(w[0], w[2]); if (cx + hx <= x0 + 1 || cx - hx >= x1 - 1) return;
      [[w[1] + t + hy, Math.abs((cy - hy) - (w[1] + t))], [w[1] - t - hy, Math.abs((cy + hy) - (w[1] - t))]].forEach(c => { if (c[1] < dby){ dby = c[1]; by = c[0]; } }); }
    if (vt){ const y0 = Math.min(w[1], w[3]), y1 = Math.max(w[1], w[3]); if (cy + hy <= y0 + 1 || cy - hy >= y1 - 1) return;
      [[w[0] + t + hx, Math.abs((cx - hx) - (w[0] + t))], [w[0] - t - hx, Math.abs((cx + hx) - (w[0] - t))]].forEach(c => { if (c[1] < dbx){ dbx = c[1]; bx = c[0]; } }); }
  });
  (others || []).forEach(o => {   /* 他の物の辺：[cx,cy,hx,hy] */
    const ovy = cy + hy > o[1] - o[3] && cy - hy < o[1] + o[3], ovx = cx + hx > o[0] - o[2] && cx - hx < o[0] + o[2];
    if (ovy){ [[o[0] + o[2] + hx, Math.abs((cx - hx) - (o[0] + o[2]))], [o[0] - o[2] - hx, Math.abs((cx + hx) - (o[0] - o[2]))]].forEach(c => { if (c[1] < Math.min(dbx, 100)){ dbx = c[1]; bx = c[0]; } }); }
    if (ovx){ [[o[1] + o[3] + hy, Math.abs((cy - hy) - (o[1] + o[3]))], [o[1] - o[3] - hy, Math.abs((cy + hy) - (o[1] - o[3]))]].forEach(c => { if (c[1] < Math.min(dby, 100)){ dby = c[1]; by = c[0]; } }); }
  });
  return [dbx <= SNAP && bx !== null ? bx : cx, dby <= SNAP && by !== null ? by : cy];
}
HB.__snapBox474 = snapBox474;
function snapTenken474(o){ try { const [hx, hy] = tkExt(o), ox = o.x, oy = o.y, oth = (S.tenken || []).filter(x => x !== o).map(x => { const e = tkExt(x); return [x.x, x.y, e[0], e[1]]; }); const r = snapBox474(o.x, o.y, hx, hy, oth); o.x = r[0]; o.y = r[1]; if (HB.__g148 && !HB.__g148.rect(o)){ o.x = ox; o.y = oy; } } catch(e){} }
// キッチン・洗面化粧台：いちばん近い壁にくっつけて置く（壁側が背中）。幅は選ぶ
function addEquip(k){
  /* ===== 段階2・画面4前半：addEquip（旧連鎖 blk26 → 本体 を畳み込み） =====
     実行順は元の連鎖通り：blk26 ラッパーが本体の前に捕った件数 n0 → 本体 → blk26 後段（counter で増えた tenken へ初期値を入れて保存・再描画）。
     後段は全局（S・save・drawPlan）だけを使うため原文を取り込み、段の在否は blk26 の旧位置に立てる印 HB.__aeSeg26 で判定する（registry の95種には含めない HB 内部専用の印）。
     本体は明示の return が無く戻り値は undefined だが、元のラッパーが戻り値 r を捕って返していた形に合わせ、本体は無名関数で受けてその戻り値を返す（calc・drawIso と同じ作法）。本体が例外を投げれば後段は走らず伝播する点も元のまま。n0 は段がある時だけ本体の前に捕る。 */
  const n0 = HB.__aeSeg26 ? (S.tenken || []).length : 0;
  const r = (function(k){
  const c = HB.__putAt || viewCenterMM(), pol = pts(), w = k === "kitchen" ? 2550 : k === "counter" ? ctDef().w : (k === "makura" || k === "chudan") ? 1820 : k === "tearai" ? 450 : k === "geta" ? 910 : k === "senpan" ? 640 : k === "stair" ? 910 : 750, d = k === "tearai" ? 320 : k === "kitchen" ? 650 : k === "counter" ? ctDef().d : k === "makura" ? 450 : k === "chudan" ? 800 : k === "geta" ? 350 : k === "senpan" ? 640 : k === "stair" ? 2730 : 560, tw = 60;
  const wl = pol.map((a, i) => [a, pol[(i + 1) % pol.length]]), pl = (S.parts2D || []).filter(z => pState(z) !== "remove").map(z => [[z.x1, z.y1], [z.x2, z.y2]]), all = wl.concat(pl);
  let best = null;
  all.forEach(([a, e]) => { const v = Math.abs(a[0] - e[0]) < 1, h = Math.abs(a[1] - e[1]) < 1; if (!v && !h) return; const sd = segDist(c, a, e).d; if (!best || sd < best.sd) best = {sd, v, a, e}; });
  let o;
  if (!best) o = {k, w, d, dir: "n", x: Math.round(c[0] / 5) * 5, y: Math.round(c[1] / 5) * 5};
  else {
    const v = best.v, wp = v ? best.a[0] : best.a[1], lo = v ? Math.min(best.a[1], best.e[1]) : Math.min(best.a[0], best.e[0]), hi = v ? Math.max(best.a[1], best.e[1]) : Math.max(best.a[0], best.e[0]);
    let side = (v ? c[0] : c[1]) >= wp ? 1 : -1, al = v ? c[1] : c[0]; al = (hi - lo < w) ? (lo + hi) / 2 : Math.max(lo + w / 2, Math.min(hi - w / 2, al)); al = HB.__snap207 ? HB.__snap207.eq(k, al, v) : Math.round(al / 5) * 5;   /* CAD-207：壁に沿った位置の吸着 */
    const mkO = sd => { const dir = v ? (sd > 0 ? "w" : "e") : (sd > 0 ? "n" : "s"); return {k, w, d, dir, x: v ? wp + sd * (tw + d / 2) : al, y: v ? al : wp + sd * (tw + d / 2)}; };
    o = mkO(side); if (!inside([o.x, o.y], pol)) o = mkO(-side);
  }
  if (HB.__snap207 && !best){ const s207 = HB.__snap207.tk(k, c); o.x = s207[0]; o.y = s207[1]; }   /* CAD-207：壁が無い所では床置きと同じ吸着 */
  const chosen=chosenWaterDirection(k);
  if (chosen && chosen !== o.dir){ o.dir=chosen; o.x=c[0]; o.y=c[1]; moveTenken(o,0,0); }
  if (k === "makura") o.h = 1800; if (k === "chudan") o.h = 800;
  pushUndo(); S.tenken = S.tenken || []; if (HB.__putAt && HB.__put?.meetingQuick) o.meetingPending = true;
  S.tenken.push(o); sel = {t: "k", i: S.tenken.length - 1}; flashAt = Date.now(); save(); drawPlan();
  toast(`${TKN[k]}：壁にくっつけました`);
  })(k);
  if (HB.__aeSeg26){
    if (k === "counter" && (S.tenken || []).length > n0){ const o = S.tenken[S.tenken.length - 1]; o.sh = "I"; o.l2 = 1200; o.e = 1; o.use = "kitchen"; o.h = 850; save(); drawPlan(); }
  }
  return r;
}
function addTenken(k){
  /* ===== 段階1・周辺一本化：addTenken（旧連鎖 blk69 → blk36 → blk34 → 本体 を畳み込み） =====
     実行順は元の連鎖通り：blk69 前段（HB.__putAt の書き換え・外なら寄せる／遠ければ早期中断）→ 本体 → blk34 後段（近い壁へ付け替え）→ blk36 後段（向き指定の付け替え）→ blk69 後段（四隅が外ならずらす／取り除く）。
     本体は設備系（kitchen 等）で addEquip へ早期 return するが、元の連鎖ではその場合も全後段が走っていたため、本体は無名関数で受けて後段へ進む形にした（calc・drawIso と同じ作法）。本体が例外を投げれば後段は走らず伝播する点も元のまま。
     blk69 の前段・後段は IIFE 局所（inPt／nearIn154／rectIn／slideIn154）を使うため、実体は blk69 の旧位置に HB.__atPre69／HB.__atPost69 として登録だけ残す。書き換えのタイミングは元のまま「本体を呼ぶ直前」で、対の後段は「本体の後」。
     blk34 後段は早期 return を含むため実体を HB.__atPost34 として blk34 に登録。blk36 後段は全局だけのため直接取り込み、段の在否は印 HB.__atSeg36 で判定する。いずれも registry の94種には含めない HB 内部専用の口／印。 */
  if (HB.__atPre69 && !HB.__atPre69()) return;   /* 旧 blk69 前段：寄せられなければ配置自体を止める（戻り値なし） */
  const __atN0 = (typeof S !== "undefined" && S.tenken) ? S.tenken.length : 0;   /* 旧 blk69：後段の「増えたか」判定用に本体前の件数を捕る（前段の直後・元の位置通り） */
  const __atR = (function(k){
  if (k === "kitchen" || k === "senmen" || k === "counter" || k === "makura" || k === "chudan" || k === "tearai" || k === "geta" || k === "senpan" || k === "stair") return addEquip(k);
  pushUndo(); const c = HB.__putAt || viewCenterMM(), w = k === "wc" ? 400 : k === "bath" ? 1600 : k === "acout" ? 800 : k === "pillar" ? 105 : k === "floor" ? 600 : k === "yukashu" ? 600 : k === "yukaten" ? 410 : k === "dansa" ? 910 : 450, o = {k, w, x: Math.round(c[0] / 5) * 5, y: Math.round(c[1] / 5) * 5};
  if (HB.__snap207 && k !== "dansa"){ const s207 = HB.__snap207.tk(k, c); o.x = s207[0]; o.y = s207[1]; }   /* CAD-207：配置の吸着（段差はドア中心から決まるので対象外） */
  if (k === "wc" || k === "bath"){ o.d = k === "wc" ? 700 : 800; o.dir = chosenWaterDirection(k) || "n"; }
  if (k === "yukaten"){ o.d = 560; o.dir = "n"; }
  if (k === "acout"){ o.d = 250; o.dir = "n"; }   /* CAD-619: エアコンは実寸 800×250 の箱で置く */   /* CAD-273: 床下点検口は開口寸法 410×560 で置く（城東テクノ 450×600タイプの床開口） */
  if (k === "dansa"){ o.dir = "h"; const d = S.sashes.filter(sa => sa.drawn && sa.host && /室内ドア|クローゼット/.test(sa.cat)).map(sa => { const sg = hostSeg(sa.host); if (!sg) return null; const L = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]) || 1, u = [(sg[1][0] - sg[0][0]) / L, (sg[1][1] - sg[0][1]) / L], m = [sg[0][0] + u[0] * (sa.pos + sa.w / 2), sg[0][1] + u[1] * (sa.pos + sa.w / 2)]; return {m, w: sa.w, v: Math.abs(u[1]) > 0.5, d: Math.hypot(m[0] - c[0], m[1] - c[1])}; }).filter(Boolean).sort((a, b2) => a.d - b2.d)[0];
    if (d){ o.x = Math.round(d.m[0] / 5) * 5; o.y = Math.round(d.m[1] / 5) * 5; o.w = d.w; o.dir = d.v ? "v" : "h"; } }
  // 他の点検口と重ならないように少しずらす
  for (let n = 0; n < 8 && k !== "dansa" && (S.tenken || []).some(q => q.k === k && Math.abs(q.x - o.x) < (q.w + w) / 2 && Math.abs(q.y - o.y) < (q.w + w) / 2); n++) o.x += w + 100;
  moveTenken(o, 0, 0);
  S.tenken = S.tenken || []; if (HB.__putAt && HB.__put?.meetingQuick) o.meetingPending = true;
  S.tenken.push(o); sel = {t: "k", i: S.tenken.length - 1}; flashAt = Date.now(); save(); drawPlan();
  })(k);
  if (HB.__atPost34) HB.__atPost34(k, __atR);   /* 旧 blk34 後段 */
  if (HB.__atSeg36){
    try {
      const waterDir=chosenWaterDirection(k) || HB.__putDir;
      if ((k === "wc" || k === "bath") && waterDir){
        const o = (S.tenken || [])[S.tenken.length - 1];
        if (o && o.k === k){
          o.dir = waterDir;
          const R = roomsCalc(), i = Math.floor((o.x - R.b.x0) / R.st), j = Math.floor((o.y - R.b.y0) / R.st);
          if (i >= 0 && j >= 0 && i < R.NX && j < R.NY){
            const cid = R.comp[j * R.NX + i], rm = R.rooms.find(q => q.cid === cid);
            if (rm){
              let i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1; rm.cells.forEach(c => { const a = c % R.NX, b2 = (c - a) / R.NX; i0 = Math.min(i0, a); i1 = Math.max(i1, a); j0 = Math.min(j0, b2); j1 = Math.max(j1, b2); });
              const rc = {x0: R.b.x0 + i0 * R.st, y0: R.b.y0 + j0 * R.st, x1: R.b.x0 + (i1 + 1) * R.st, y1: R.b.y0 + (j1 + 1) * R.st};
              if ((rc.x1 - rc.x0) * (rc.y1 - rc.y0) <= 0.7 * areaMM()){
                const d = o.d || 700, gap = 5, cl = (v, a, b2) => Math.max(a, Math.min(b2, v));
                if (waterDir === "n"){ o.y = rc.y0 + gap + d / 2; o.x = cl(o.x, rc.x0 + o.w / 2, rc.x1 - o.w / 2); }
                else if (waterDir === "s"){ o.y = rc.y1 - gap - d / 2; o.x = cl(o.x, rc.x0 + o.w / 2, rc.x1 - o.w / 2); }
                else if (waterDir === "w"){ o.x = rc.x0 + gap + d / 2; o.y = cl(o.y, rc.y0 + o.w / 2, rc.y1 - o.w / 2); }
                else if (waterDir === "e"){ o.x = rc.x1 - gap - d / 2; o.y = cl(o.y, rc.y0 + o.w / 2, rc.y1 - o.w / 2); }
              }
            }
          }
          save(); drawPlan();
        }
      }
    } catch(e){}
  }
  if (HB.__atPost69) HB.__atPost69(__atN0);   /* 旧 blk69 後段 */
  return __atR;
}
/* ===== CAD-554：平面図の物の絵（キッチン・洗面・便器） =====
   洗面・便器は原本の512px WebPを設備の幅に合わせ、白い余白は nested svg の viewBox と
   輪郭 clip（CAD-586）で見せない。キッチンは真上から見た透過WebP（2026-11-23 ChatGPT納品・
   絵その物は無加工のまま base64 で埋め込み）を、設定された間口と奥行きに合わせて描く。
   手前側の取っ手で立つ側を示す。 */
const PLANIMG554 = {
  kitchen: { u: "data:image/webp;base64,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" },
  senmen: { u: "data:image/webp;base64,UklGRpQIAABXRUJQVlA4IIgIAADwSQCdASoAAQABPkkijUUipiMUeO1QYASEtLdHmU2gcvo/7QLHuYIz67n1yjTotT6RKLqZN+hJMUKNfTmpk36EkxQo1VcWqIYXrGn3dRk52jrQ7NomdscxsoOCXLKwM+TFlbsp4BmHP/Gn7Bw6YsDXshbWrPRJo19Ej/zWJF199z3FxRvl/iSP1Fdk/3TVTRK7eq3lTInVaa91qN/fOTz3DTQD5jGMaw4R3qxqGX3+QnT0ETqnfj65Ge/qfxF8umTXCHhAX44+F5ajRwivgLTeE7E7XWHtSVhjuaOvsyzDIL7uKEOcJ3zN9gfQo/0oeJq7YRMRvUNa7GTz1co/egEB2bbUFzepReF+QGamzlt8Zern7wzmdCh0srb1GTT6RYVoKHI8RIK019Ohr89zEm4qK18G60gSRMSI68BD8qqx1GpyfXMWhuxHs+bgYz6eLP0M5j2g2gze/EthZaZfmTHSo9qpW71001KPG3bNeynPfPkFOnYzjKms8NGPOWSCxXhMNEiLb7AfSVGKG5BNyJmsU+20chhiM324XX99Vu2vOtzHBPS+JY18BZlpEDO30xQA3kI8y0NZxk0s1ykSNAMRIDxIt9ERoo58l2cZEH5p12zmJAQzCYtO24S/Vnzd//AmcGb4kY4gRnY9hncg1sR+wuaCX79GTW74hnFQIiig757jtFDuliqTt8TztIoIo+Q+xm4YdiX5WyYEXkp7stUWupfS0aqPEkEnI3JJPkkNJ2oLxI/DVn9bJRAZaV+A5zf47ODlC0QjautGMH6Ijku/MqfRBJjeQ4AA/v0roAAAAAAABQVidvtjU9ydk9d8nejcz50mulazIEXqLYL2Ge0AWIBZOVofcGBOCL1FsMesJBj2NwOTSFGt/v/21+1q3B3/sA0XWcDEBtmKA7L8xpVemleY1sddIlPc8Y+ac59E/cNZWgIRkYFo1VkobTuRxRtH7ZciegCHJ5/E1nRhcOMHklDFXS4OpWGEftGVE6h/5Cufs2L7asouIMs3GzP1ljOZX+Lwh9ZaP9kcWxvsZoaMqvj0JP2kLpkiZurFQf4kOINyucCwaa34/zomvI9WRp0fVZKWuXCVAHN2VycqS9drvUy3UG45Nl/154QsHhAMzn1SGILxGJvLGz9/oU76gdHALHFSBeenS00x7WGKDwIG9/VeU8R2NvebLl/euj/gJ8SpickACRcSl6m5CArv2+xJ01A4Iy4JygH4ejh/cNGui2GOX33oqTCh3MjDYV+bF3AWcgUjGOM9hnC6nKAlz3+HRvtTCmaZTRWtSrE2fXx2LnUum3Ifv+xDx6dJj1b9ad8xIw9lOvys2+U+gPxgxlgMk/CnUIiIMNvBnM6cxfPtWK9h5h7zvUT0jzB++MIEfqi1ojh54HuuYuDynOiu+opTepthfrJXWCavmZ+IZlQLZq7QngsfnXpIevgWAcaTY169M087cQjyFX1Agz4R1Q6TqkHeyWFs+8eJtQpYanm0NoC5xCTSbC+Jto+VSjTY/2ftPWQolwgqBzku7TB8FbdGzRJ+CW1Bx090cmZbky9HE7sWrdd/ZlT3wtGIZNBQod3n36yP/afL0agKjZxfjnjdZ45Pizvle6YCU6/6YeX4/LhNUHx0NC6DSFd5s9nrkP63ihA4/RnMrrU+RcYX2hDJl9Po21rJM7NdWZwXPtUgwucEnSl7uJIy4K/I7Uddsti8zMESl7CgXYfXHI7VLOjxfMIPgDtiYJz4yQbGlqBny6BXH0KOiH0ZA+ZjkGWDctbyR5E/TwZh9dTNNPoUv+2j9/GF60H+flnKVxH/Ed3j4hZh/DOVaIEu6AbyvyselSQik+TGnk7P6/lWUQRYAgXCLCM6ev7p+lQE8LOz3jU5NSw+yn0nIlMVJLaPnIdnRSOfXf0uQbld+cPMftX56g5fxt9i+ipbCu7UEaTXakzFQ+jZvVwuPfalYIwJIcUU0ABxlMcEXcSG3vtrRGfcUcRxJH052vQ5Naiz+VWROgLhtTRbrualaZ0O2jLxqLjp166BtB8Chp70tajbsuJZfXPJK6daMt21KhpWs/FB6IYU3CzLl6S4yoV9zRqEzWKwaWuVYiVeZDEEhN1IZjlcRUsDeyiigNKwZRhluf4v+isIZyioKKfun1vYQOvlrGqPWvTTSfrDkpYPJvbFurhaK9px/q2mmoF30ymclWUhbGklv7ARm1j9cvkAQc33HCGdXlFenrYDZIph0QeHhBlbxogCoq5gL0gcwR1/nB84sG+0Qu8TH8US3Le0tZU7Ckl9YKCrWRfKS/wxT8ZQrJg4QXSGoEXR9E73XZOEzlsL2UW1gX5FJ4k5SafXzCvox2l3UGGQL1m7zw4SVQu8TrXLS7E4hGJel/xK+yGCejcV1+Nviq/wWwIt0tfPL9hkLycRYn15RjuQNT0peTWxoz0eLGivnSnMvcjgurtK4WqY/xn2lsuNNGaB7oBPO98SJnsJRMshANY5z9/oxKJVkmBFsp8vPc8pT4DkZmqrr6wIxfAkEnO0MnlvBhsmp2WqLRM/CiYu+Uj7Ldzv+3iWCMhz0NVzYkIkelMmnsN8xQyPKNYaN+7PogOZFTdlKsTYPozFkSzocAowmeiwAPj++lghk61q4K3EbcY4qslHcA3XM4Cy+69spsau63hXvUf7anOdmc4VPI/QHRcHvsRm9JWBr/0E85jsRxTfPmrVpbYOR2aRJQDPMDEu0Cx/x74SgasA/jBuRe5cys/hCl3eNxL3eYdyPycLE80NbWNnv51CdZ4F8RV3p3cDc5G/2YIpxDdciiYODJN6iZw2j4XaX57MkLDf7b8OfM2CH/00f5f9W9NbGqswEtzSoubAQ0bztFPnktToIXZEtgxuc0PVNEgZLmleY46viFpchgguO/Akac6gAAAAAAAAAAA=", bx: 19 / 1024, by: 150 / 1024, bw: 986 / 1024, bh: 809 / 1024, cp: [[1.0,0.0],[1.0,0.854],[0.989,0.891],[0.942,0.99],[0.056,0.99],[0.0,0.854],[0.0,0.0]] },
  wc: { u: "data:image/webp;base64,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", bx: 190 / 1024, by: 4 / 1024, bw: 643 / 1024, bh: 1019 / 1024, cp: [[0.879,0.0],[0.994,0.039],[1.0,0.049],[0.998,0.167],[0.962,0.246],[0.923,0.305],[0.911,0.334],[0.945,0.501],[0.952,0.57],[0.945,0.658],[0.909,0.766],[0.847,0.855],[0.751,0.933],[0.633,0.992],[0.366,0.992],[0.215,0.914],[0.145,0.855],[0.079,0.766],[0.056,0.717],[0.039,0.658],[0.037,0.56],[0.087,0.334],[0.081,0.314],[0.043,0.255],[0.004,0.177],[0.0,0.049],[0.004,0.039],[0.138,0.0]] }
};
/* ===== CAD-555：平面図の物の絵・第2弾（浴槽・手洗い・下駄箱） =====
   翔伍の指示（2026-11-22）の続き。絵は ChatGPT 作で翔伍が送り、じゅうちゃんが条件と照らして選んだ物。
   原本 PNG は hidden_files/materials/plan-images-round2/ に保管。絵その物は無加工で、
   「512px縮小＋WebP化」だけを行った（base64 で埋め込み）。描き方は CAD-554 と同じ：
   被写体の幅＝物の長さに合わせ、比は常に保つ。白い余白は nested svg の viewBox で見せないだけ。
   被写体範囲（1024px原画で実測）：浴槽＝排水口が右端、手洗い＝水栓が奥（上）・丸い前面が手前、
   下駄箱＝木目の天板で手前の縁に扉の境目の線。 */
const PLANIMG555 = {
  bath: { u: "data:image/webp;base64,UklGRqYDAABXRUJQVlA4IJoDAADQLACdASoAAQABPkkkjkWipCaipfXI+NAJCWlu1UHtAQj10X627GyztXuMQUDPHDodmUnjh0OzKTxw6HZlJ44dDsyk8cOh2ZSeOHPcME183skY8H/yTCRSEuyA3IzaOEDC0JBGTnd0wj9TXefCR2XUNxXY2IIbXU410lqZ/yHkQaU7ZEh/vuNyK2ZwDdKmiDQ7JGCZ/JYnTHzIZhBwJCQAq/VcAJo79m5xt+3tyOtCNX9a4UsT0n7+y3ESEujjYb/Q5McuGt3jy95OkOzPb2CBbu/OoEhGpLkMi0gvHOUFqyUN9KHanul80vrT8TtWGhRRwxvoui3MkscYmreS1tUpCffkh+bmp8Sa2C/Oky6qAtuRFDPkZ2I61ZFcUpP20gxFC1LozO5bh+q2mBl3oz+OaMLHC5Ii2kzn2DA6zC1XB0gLQfDF0cyM3JNEY7jaddxuRut8HcbiM/phAlJ44dDsyk8cOh2ZSeOHQ7MpPHAgAP7/noAAABCX99PIyU0UZ5O5sqvkhKpvhukN0itImMuyu/FWoBaEsUyH0Q9EIplQT8tG0yveyUkZAYXR2JCsNomxu815MoJNvd60vOkNemlY3AWed4IYWm9B0Jvozcpn+GFQA2aH2YxYSctGEJuz0/yGflvIhN3niLgKahwwNP/lp8Gu6iUd+dr5ob21u0DRDSXSjwfmMx6uHI2kME671fFIEUQ9rm+r6w8lZO/4XAfxD3T7s+LvYVArhu3eoXX8qUsXEfDEJjbNJTHYwLKG6kCif/HF22otIdmenIwt4OEXZVCetLxvrzwSmO8lOjsTbSyLxD/jI3taEU119bCZWgQL6zCVqKVPtQY/TtMhhVrJaAKWTDxiMIpiqXhdKMnYtp72kOplSPXeNnOfMcYhV424x3Fs1/AGEvXYQdO7Z29YmL5Ykn0l4E+lYv9Z8fJJsKQdR06XnFyPY4D5pbeFotqDJ5TxGmIJyMU0Ym2z1oUiUG5uKul74oCow6iQc2HVBmg3CAUvGlGe7NDGq5S1aVm7HojMRAHq1nt14cbTADZraAYTN4eTP0ucLv1bdEcD0DyucFI8cfG1iPGOP1q6Wi2HmgY+RXlatIrDR5r18mtjZNT6HblDu1YbNMLZxLTNPd3CU6/dty7t+4P+Vs0/7WF6pnPwWndpSHs+HvTfC1/xgtoRklVDM1pqe60rCI5WbDOjQHZWYlGFv39dc8rmhfLu5ygAAAAAAAAA", bx: 27 / 1024, by: 265 / 1024, bw: 971 / 1024, bh: 494 / 1024, cp: [[0.911,0.0],[1.0,0.081],[1.0,0.911],[0.989,0.992],[0.009,0.992],[0.0,0.931],[0.0,0.081],[0.088,0.0]] },
  tearai: { u: "data:image/webp;base64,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", bx: 31 / 1024, by: 53 / 1024, bw: 963 / 1024, bh: 918 / 1024, cp: [[0.993,0.011],[1.0,0.044],[1.0,0.654],[0.982,0.752],[0.935,0.839],[0.879,0.893],[0.806,0.937],[0.673,0.991],[0.334,0.991],[0.199,0.937],[0.124,0.893],[0.086,0.861],[0.059,0.828],[0.019,0.752],[0.0,0.654],[0.0,0.044],[0.005,0.011]] },
  geta: { u: "data:image/webp;base64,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", bx: 27 / 1024, by: 296 / 1024, bw: 970 / 1024, bh: 431 / 1024 }
};
/* 被写体の左上を (x, y) に、被写体の幅を wItem にして描く（高さは比から決まる） */
let __pcSeq586 = 0;
function planImg554(im, x, y, wItem){
  /* CAD-586：写真に焼き込まれた白い背景を、被写体の輪郭（im.cp＝原画を実測した相対座標）で
     切り取って見せない（翔伍の実機指摘 2026-11-23「トイレの周り白い」）。絵その物は無加工で、
     表示範囲だけを便器・浴槽などの形に沿わせる。cp が無い絵（下駄箱）は従来通り。 */
  if (im.cp){
    const id = "pc586_" + (++__pcSeq586), pts = im.cp.map(p => ((im.bx + p[0] * im.bw) * 512).toFixed(1) + "," + ((im.by + p[1] * im.bh) * 512).toFixed(1)).join(" ");
    return `<svg x="${x}" y="${y}" width="${wItem}" height="${wItem * im.bh / im.bw}" viewBox="${im.bx * 512} ${im.by * 512} ${im.bw * 512} ${im.bh * 512}"><defs><clipPath id="${id}"><polygon points="${pts}"/></clipPath></defs><image href="${im.u}" x="0" y="0" width="512" height="512" clip-path="url(#${id})"/></svg>`;
  }
  return `<svg x="${x}" y="${y}" width="${wItem}" height="${wItem * im.bh / im.bw}" viewBox="${im.bx * 512} ${im.by * 512} ${im.bw * 512} ${im.bh * 512}"><image href="${im.u}" x="0" y="0" width="512" height="512"/></svg>`;
}

const waterPlan = {
  senmen: {name:"洗面台", w:750, d:560, cue:"立つ側", side:["下","左","上","右"]},
  wc: {name:"トイレ", w:400, d:700, cue:"座る向き", side:["下","左","上","右"]},
  bath: {name:"浴槽", w:1600, d:800, cue:"排水口", side:["右","下","左","上"]},
  washer: {name:"洗濯機", w:640, d:640, cue:"操作・開く側", side:["下","左","上","右"]}
};
function waterTurn(o){
  return Math.max(0, ["n","e","s","w"].indexOf(o.dir));
}
function waterPlanArt(key, turn, cx, cy, w, d){
  const asset = {senmen:PLANIMG554.senmen, wc:PLANIMG554.wc, bath:PLANIMG555.bath}[key];
  let art;
  if (asset){
    const width = Math.min(w, d * asset.bw / asset.bh);
    const height = width * asset.bh / asset.bw;
    art = planImg554(asset,-width/2,-height/2,width);
  } else {
    art = `<svg x="${-w/2}" y="${-d/2}" width="${w}" height="${d}" viewBox="0 0 100 100" pointer-events="none">
      <rect x="2" y="2" width="96" height="96" rx="5" fill="#ede4d8" stroke="#a5835c" stroke-width="2.4"/>
      <path d="M3 83h94v10q0 4-4 4H7q-4 0-4-4z" fill="#dfcdb7"/>
      <path d="M14 89h15m43 0h12" stroke="#9b7754" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="89" cy="89" r="2" fill="#9b7754"/>
    </svg>`;
  }
  return `<g transform="translate(${cx} ${cy}) rotate(${90*turn})">${art}</g>`;
}
function waterOrientationSheet(key, turn, prepare, apply){
  const spec=waterPlan[key];
  const dimensions=key === "washer" || prepare || !sel || sel.t !== "k" ? spec : S.tenken[sel.i] || spec;
  const w=dimensions.w || spec.w, d=dimensions.d || spec.d;
  const fit=142/Math.max(w,d);
  $("mbox").innerHTML = `<h3>${spec.name}の向き</h3><section class="kitchenPreview">
    <div class="kitchenPreviewPaper"><svg viewBox="0 0 170 166" role="img" aria-label="${spec.name}の平面図"></svg><p aria-live="polite"></p></div>
    <button class="btn sub" type="button" id="waterRotate">90°回転</button></section>
    <div class="row" style="margin-top:12px">${prepare ? '<button class="btn sub" type="button" id="waterCancel">やめる</button>' : ''}
    <button class="btn pri" type="button" id="waterOk">${prepare ? "この向きで置く" : "閉じる"}</button></div>`;
  const svg=$("mbox").querySelector("svg"), label=$("mbox").querySelector("p");
  const update=()=>{
    svg.innerHTML=waterPlanArt(key,turn,85,83,w*fit,d*fit);
    label.textContent=`${spec.cue}は図の${spec.side[turn]}側`;
  };
  update();
  $("waterRotate").onclick=()=>{turn=(turn+1)%4; if(!prepare) apply(turn); update();};
  $("waterOk").onclick=()=>{$("modal").hidden=true; if(prepare) apply(turn);};
  if(prepare) $("waterCancel").onclick=()=>{$("modal").hidden=true;};
  $("modal").hidden=false;
}
function chosenWaterDirection(k){
  const choice=HB.__put?.waterOrientation;
  return HB.__putAt && choice?.key === k ? ["n","e","s","w"][choice.turn] : null;
}
/* CAD-578：2階以上の間取りに、下の階の階段を「下り」として読み取り専用で描く（見積・選択・保存には関係しない）。この階に自分の階段が無い時だけ */
function stairBelowSvg578(P){
  try {
    if (!Array.isArray(S.fl) || !(S.fi > 0) || (S.tenken || []).some(o => o && o.k === "stair")) return "";
    const sn = S.fl[S.fi - 1] && S.fl[S.fi - 1].snap; if (!sn) return "";
    return (sn.tenken || []).filter(o => o && o.k === "stair" && o.x != null).map(o => tenkenSvg(Object.assign({}, o), -1, P).replace(/ data-tk2="-1"/g, "").replace(/<g data-ub="1">[\s\S]*?<\/g>/g, "").replace(/階段（[^）]*）/g, "階段（下り）")).join("");   /* CAD-976：階段下の物入は描かない */
  } catch(e){ return ""; }
}
function tenkenSvg(o, i, P){
  /* 段階1統合：blk32 の分岐委譲（水まわり系は自前描画）を本体位置へ畳み込み済み。
     HB.__tenkenBranch32 が文字列を返せばそれが結果、null なら下の本体を走らせる。
     登録が無い読み込み途中は本体だけが走り、元の連鎖と一致する。 */
  if (HB.__tenkenBranch32){ const __b32 = HB.__tenkenBranch32(o, i, P); if (__b32 !== null) return __b32; }
  if (o.k === "counter") return counterSvg(o, i, P);
  if (o.k === "dansa"){ const [hx, hy] = tkExt(o), a = P([o.x - hx, o.y - hy]), b = P([o.x + hx, o.y + hy]), isSel = sel && sel.t === "k" && sel.i === i, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
    let g = `<g><rect x="${a[0]}" y="${a[1]}" width="${b[0] - a[0]}" height="${b[1] - a[1]}" fill="#FFF3E6" stroke="${isSel ? "#FF00C8" : "#C2571A"}" stroke-width="1.4"/>`;
    const n = 6; for (let j = 1; j < n; j++){ if (o.dir === "v"){ const y = a[1] + (b[1] - a[1]) * j / n; g += `<line x1="${a[0]}" y1="${y}" x2="${b[0]}" y2="${y + 4}" stroke="#C2571A" stroke-width=".8"/>`; } else { const x = a[0] + (b[0] - a[0]) * j / n; g += `<line x1="${x}" y1="${a[1]}" x2="${x + 4}" y2="${b[1]}" stroke="#C2571A" stroke-width=".8"/>`; } }
    g += `<text x="${o.dir === "v" ? cx : a[0] - 3}" y="${o.dir === "v" ? a[1] - 4 : cy + 3}" text-anchor="${o.dir === "v" ? "middle" : "end"}" class="halo" style="font-size:9px;font-weight:800;fill:#C2571A">段差</text></g>`;
    if (isSel && Date.now() - flashAt < 2500){ g += pulseAt([cx, cy]); flashClear(); }
    return g; }
  if (o.k === "makura" || o.k === "chudan"){
    const [hx, hy] = tkExt(o), a = P([o.x - hx, o.y - hy]), b = P([o.x + hx, o.y + hy]), x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]), W2 = Math.abs(b[0] - a[0]), H2 = Math.abs(b[1] - a[1]), isSel = sel && sel.t === "k" && sel.i === i, cx = x0 + W2 / 2, cy = y0 + H2 / 2, mk = o.k === "makura", col = mk ? "#8A6A3A" : "#6B4F1D", ins = W2 >= 70 && H2 >= 28;
    let g = `<g data-tk2="${i}"><rect x="${x0}" y="${y0}" width="${W2}" height="${H2}" fill="${mk ? "rgba(235,217,184,.22)" : "rgba(235,217,184,.5)"}" stroke="${isSel ? "#FF00C8" : col}" stroke-width="1.4" ${mk ? 'stroke-dasharray="7 4"' : ""}/>`;
    try { const se44 = shelfEnds1044(o) || [], ay44 = o.dir === "e" || o.dir === "w";   /* CAD-1044：壁の無い端の納め（エンド板＝太線、袖壁＝塗った壁、垂れ壁＝点線の壁） */
      se44.forEach((t, j) => { if (!t) return; const s0 = j ? 1 : -1, e0 = ay44 ? o.y + s0 * hy : o.x + s0 * hx, th = t === "plate" ? 20 : 120, e1 = e0 + s0 * (t === "plate" ? -th : th);
        const q0 = ay44 ? P([o.x - hx, Math.min(e0, e1)]) : P([Math.min(e0, e1), o.y - hy]), q1 = ay44 ? P([o.x + hx, Math.max(e0, e1)]) : P([Math.max(e0, e1), o.y + hy]);
        const rx = Math.min(q0[0], q1[0]), ry = Math.min(q0[1], q1[1]), rw = Math.max(1.6, Math.abs(q1[0] - q0[0])), rh = Math.max(1.6, Math.abs(q1[1] - q0[1]));
        g += t === "plate" ? `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="${col}"/>` : `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="${t === "sode" ? "#8A9099" : "none"}" stroke="#5B6673" stroke-width="1" ${t === "tare" ? 'stroke-dasharray="3 2"' : ""}/>`; }); } catch(e){}
    if (mk && (o.hp1118 === "shita" || o.hp1118 === "kabe")){ try {   /* CAD-1118：ハンガーパイプ（奥の壁から300・一点鎖線） */
      const DV = ({ n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] })[o.dir] || [0, -1], ay18 = o.dir === "e" || o.dir === "w", dep = ay18 ? 2 * hx : 2 * hy, off = Math.min(300, dep - 40);
      const pc = ay18 ? o.x + DV[0] * hx - DV[0] * off : o.y + DV[1] * hy - DV[1] * off, p0 = ay18 ? P([pc, o.y - hy + 20]) : P([o.x - hx + 20, pc]), p1 = ay18 ? P([pc, o.y + hy - 20]) : P([o.x + hx - 20, pc]);
      g += `<line x1="${p0[0]}" y1="${p0[1]}" x2="${p1[0]}" y2="${p1[1]}" stroke="#4B5563" stroke-width="1.2" stroke-dasharray="10 3 2 3"/>`; } catch(e){} }
    g += `<text x="${cx}" y="${ins ? cy - 1 : y0 + H2 + 11}" text-anchor="middle" class="halo" style="font-size:9px;font-weight:800;fill:${col}">${mk ? "枕棚" : "中段"}</text><text x="${cx}" y="${ins ? cy + 9 : y0 + H2 + 21}" text-anchor="middle" class="halo" style="font-size:8px;font-weight:700;fill:${col}">H${fmt(o.h || 0)}</text></g>`;
    if (isSel && Date.now() - flashAt < 2500){ g += pulseAt([cx, cy]); flashClear(); }
    return g;
  }
  if (o.k === "stair"){
    const [hx, hy] = tkExt(o), a = P([o.x - hx, o.y - hy]), b = P([o.x + hx, o.y + hy]), x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]), W2 = Math.abs(b[0] - a[0]), H2 = Math.abs(b[1] - a[1]), isSel = sel && sel.t === "k" && sel.i === i, cx = x0 + W2 / 2, cy = y0 + H2 / 2;
    const ew = o.dir === "e" || o.dir === "w", lw = ew ? H2 : W2, lh = ew ? W2 : H2, rot = {n: 0, e: 90, s: 180, w: 270}[o.dir || "n"] || 0, T = o.st || "s", C = "#5B6B7A";
    const ln = (x1, y1, x2, y2, w) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C}" stroke-width="${w || .9}"/>`, hw = lw / 2, hh = lh / 2;
    let L = "";
    const sx = lw / o.w, sy = lh / o.d, TD = 227.5;   /* 踏み面は、上りも下りも同じ227.5mmにそろえる */
    const arrow = (x, y, dx, dy) => { const a = Math.atan2(dy, dx), r = Math.max(5, Math.min(lw, lh) * .07); return `<path d="M${x + Math.cos(a + 2.6) * r} ${y + Math.sin(a + 2.6) * r} L${x} ${y} L${x + Math.cos(a - 2.6) * r} ${y + Math.sin(a - 2.6) * r}" fill="none" stroke="${C}" stroke-width="1.5"/>`; };
    if (T === "s"){
      const n = Math.max(4, Math.round(o.d / TD)); for (let k = 1; k < n; k++){ const y = lh * k / n; L += ln(0, y, lw, y); }
      L += ln(hw, lh * .94, hw, lh * .08, 1.5) + arrow(hw, lh * .08, 0, -1);
    } else if (T === "L"){   /* かね折れ（折返し）：踊り場は幅いっぱい・奥行910。上りも下りも同じ段数・同じ踏み面 */
      const ly = Math.min(lh * .5, 910 * sy), n = Math.max(3, Math.round((o.d - 910) / TD));
      L += ln(0, ly, lw, ly, 1.3) + ln(hw, ly, hw, lh, 1.3);
      for (let k = 1; k < n; k++){ const y = ly + (lh - ly) * k / n; L += ln(0, y, lw, y); }
      L += `<path d="M${lw * .75} ${lh * .94} L${lw * .75} ${ly * .5} L${lw * .25} ${ly * .5} L${lw * .25} ${lh * .9}" fill="none" stroke="${C}" stroke-width="1.5"/>` + arrow(lw * .25, lh * .9, 0, 1);
    } else {   /* 回り階段：右下から上り、角で90°曲がって左へ。角の三角は、3等分（30°ずつ）か2等分（45°ずつ） */
      const na = Math.max(3, Math.round((o.d / 2) / TD)), nw = T === "N" ? 2 : 3;
      L += ln(hw, hh, lw, hh, 1.3) + ln(hw, 0, hw, hh, 1.3) + ln(hw, hh, hw, lh, 1.3);
      for (let k = 1; k < na; k++){ const y = lh - hh * k / na; L += ln(hw, y, lw, y); }
      for (let k = 1; k < na; k++){ const x = hw - hw * k / na; L += ln(x, 0, x, hh); }
      for (let k = 1; k < nw; k++){ const th = Math.PI / 2 * k / nw, tn = Math.tan(th); const ex = tn <= 1 ? lw : hw + hh / tn, ey = tn <= 1 ? hh - hw * tn : 0; L += ln(hw, hh, ex, ey); }
      L += `<path d="M${lw * .75} ${lh * .94} L${lw * .75} ${hh * .85} Q${lw * .75} ${hh * .5} ${lw * .5} ${hh * .5} L${lw * .1} ${hh * .5}" fill="none" stroke="${C}" stroke-width="1.5"/>` + arrow(lw * .1, hh * .5, -1, 0);
    }
    let g = `<g data-tk2="${i}"><rect x="${x0}" y="${y0}" width="${W2}" height="${H2}" fill="#fff" stroke="${isSel ? "#FF00C8" : C}" stroke-width="1.6"/><g transform="translate(${cx} ${cy}) rotate(${rot}) translate(${-lw / 2} ${-lh / 2})">${L}</g>`;
    g += `<text x="${cx}" y="${y0 + H2 + 11}" text-anchor="middle" class="halo" style="font-size:9px;font-weight:800;fill:#3E4A57">階段（${STN[T]}）</text></g>`;
    if (isSel && Date.now() - flashAt < 2500){ g += pulseAt([cx, cy]); flashClear(); }
    return g;
  }
  if (o.k === "geta"){
    const [hx, hy] = tkExt(o), a = P([o.x - hx, o.y - hy]), b = P([o.x + hx, o.y + hy]), x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]), W2 = Math.abs(b[0] - a[0]), H2 = Math.abs(b[1] - a[1]), isSel = sel && sel.t === "k" && sel.i === i, cx = x0 + W2 / 2, cy = y0 + H2 / 2;
    const C = "#5B6B7A";
    /* CAD-273: 下駄箱は平面図の流儀で描く。箱の輪郭＋前面（壁と反対側）の内側に扉の面の線、
       両開きの扉は室内ドアと同じ「扉の線（開いた位置）＋開き弧（破線）」で表す。取っ手の丸は廃止。 */
    const F = {n: [0, 1], s: [0, -1], e: [-1, 0], w: [1, 0]}[o.dir || "n"];   /* 前面の向き（壁→部屋） */
    let c1, c2;   /* 前面の辺の両端 */
    if (o.dir === "s"){ c1 = [x0, y0]; c2 = [x0 + W2, y0]; }
    else if (o.dir === "e"){ c1 = [x0, y0]; c2 = [x0, y0 + H2]; }
    else if (o.dir === "w"){ c1 = [x0 + W2, y0]; c2 = [x0 + W2, y0 + H2]; }
    else { c1 = [x0, y0 + H2]; c2 = [x0 + W2, y0 + H2]; }
    const L = Math.hypot(c2[0] - c1[0], c2[1] - c1[1]), u = [(c2[0] - c1[0]) / L, (c2[1] - c1[1]) / L], dep = (o.dir === "e" || o.dir === "w") ? W2 : H2, ins = Math.max(1.5, dep * 0.16);
    /* CAD-313：扉は1枚600mmまで。枚数＝幅÷600の切り上げ、幅を均等に割る（両開きの組を並べ、端数は片開き）。保存データは変えず、描く時にこの割りで描く */
    const nd = Math.max(1, Math.ceil(o.w / 600)), rl = L / nd;
    const door = (H, s, rr) => { const uu = [u[0] * s, u[1] * s], ct = [H[0] + uu[0] * rr, H[1] + uu[1] * rr], ot = [H[0] + F[0] * rr, H[1] + F[1] * rr], sw = (F[0] * uu[1] - F[1] * uu[0]) > 0 ? 1 : 0; return `<line x1="${H[0]}" y1="${H[1]}" x2="${ot[0]}" y2="${ot[1]}" stroke="${C}" stroke-width="1.3"/><path d="M${ot[0]} ${ot[1]} A${rr} ${rr} 0 0 ${sw} ${ct[0]} ${ct[1]}" fill="none" stroke="${C}" stroke-width="0.9" stroke-dasharray="3 2"/>`; };
    let g = `<g data-tk2="${i}"><rect x="${x0}" y="${y0}" width="${W2}" height="${H2}" fill="#fff" stroke="${isSel ? "#FF00C8" : C}" stroke-width="1.6"/>`;
    /* CAD-555：形が「まっすぐ」の時だけ絵（木目の天板・手前の縁に扉の境目）で描く。
       二の字・コの字（CAD-545）は従来の線画のまま（else 側）。枠とラベルは従来通り。 */
    const st555 = o.gs !== "2" && o.gs !== "K";
    if (st555){
      const ew555 = o.dir === "e" || o.dir === "w", L555 = ew555 ? H2 : W2, D555 = ew555 ? W2 : H2, rot555 = {n: 0, e: 90, s: 180, w: 270}[o.dir || "n"] || 0;
      g += `<g transform="translate(${cx} ${cy}) rotate(${rot555})">${planImg554(PLANIMG555.geta, -L555 / 2, -D555 / 2, L555)}</g>`;
    } else {
    g += `<line x1="${c1[0] - F[0] * ins}" y1="${c1[1] - F[1] * ins}" x2="${c2[0] - F[0] * ins}" y2="${c2[1] - F[1] * ins}" stroke="${C}" stroke-width="0.9"/>`;
    for (let j = 0; j < nd; j++){ const pa = [c1[0] + u[0] * rl * j, c1[1] + u[1] * rl * j], pb = [c1[0] + u[0] * rl * (j + 1), c1[1] + u[1] * rl * (j + 1)]; g += j % 2 === 0 ? door(pa, 1, rl) : door(pb, -1, rl); }
    }
    /* ラベル：前面が下（dir=n）の時は開き弧が下へ出るので、重ならない様に箱の中へ出す */
    /* CAD-545：形（二の字・コの字）をラベルに出す。コの字は背の高い部分（見る人の左端・幅455まで）の境に線を引く */
    const gnm545 = "下駄箱" + (o.gs === "2" ? "（二の字）" : o.gs === "K" ? "（コの字）" : "");
    if (o.gs === "K"){ const tw545 = Math.min(455, o.w / 2), tp545 = L * tw545 / o.w, LF545 = [-F[1], F[0]], fx545 = (c1[0] + c2[0]) / 2 + LF545[0] * (L / 2 - tp545), fy545 = (c1[1] + c2[1]) / 2 + LF545[1] * (L / 2 - tp545); g += `<line x1="${fx545}" y1="${fy545}" x2="${fx545 - F[0] * dep}" y2="${fy545 - F[1] * dep}" stroke="${C}" stroke-width="1.3"/>`; }
    g += (o.dir || "n") === "n" ? `<text x="${cx}" y="${cy + 3}" text-anchor="middle" class="halo" style="font-size:9px;font-weight:800;fill:#3E4A57">${gnm545}</text></g>` : `<text x="${cx}" y="${cy + H2 / 2 + 11}" text-anchor="middle" class="halo" style="font-size:9px;font-weight:800;fill:#3E4A57">${gnm545}</text></g>`;
    if (isSel && Date.now() - flashAt < 2500){ g += pulseAt([cx, cy]); flashClear(); }
    return g;
  }
  if (o.k === "senpan"){
    const [hx, hy] = tkExt(o), a = P([o.x - hx, o.y - hy]), b = P([o.x + hx, o.y + hy]), x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]), W2 = Math.abs(b[0] - a[0]), H2 = Math.abs(b[1] - a[1]), isSel = sel && sel.t === "k" && sel.i === i, cx = x0 + W2 / 2, cy = y0 + H2 / 2;
    let g = `<g data-tk2="${i}"><rect x="${x0}" y="${y0}" width="${W2}" height="${H2}" fill="#fff" stroke="${isSel ? "#FF00C8" : "#5B6B7A"}" stroke-width="1.6"/>`;
    const rr = Math.min(W2, H2) * 0.16; g += `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="#CFE6F7" stroke="#5B6B7A" stroke-width="1.2"/><circle cx="${cx}" cy="${cy}" r="${rr * 0.45}" fill="#fff" stroke="#5B6B7A" stroke-width="1"/>`;
    g += `<text x="${cx}" y="${cy + H2 / 2 + 11}" text-anchor="middle" class="halo" style="font-size:9px;font-weight:800;fill:#3E4A57">洗濯機パン</text></g>`;
    if (isSel && Date.now() - flashAt < 2500){ g += pulseAt([cx, cy]); flashClear(); }
    return g;
  }
  if (o.k === "kitchen" || o.k === "senmen"){
    const [hx, hy] = tkExt(o), a = P([o.x - hx, o.y - hy]), b = P([o.x + hx, o.y + hy]), x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]), W2 = Math.abs(b[0] - a[0]), H2 = Math.abs(b[1] - a[1]), isSel = sel && sel.t === "k" && sel.i === i, cx = x0 + W2 / 2, cy = y0 + H2 / 2, nm = o.k === "kitchen" ? "キッチン" : "洗面";
    let g = `<g data-tk2="${i}"><rect x="${x0}" y="${y0}" width="${W2}" height="${H2}" fill="none" stroke="${isSel ? "#FF00C8" : "#5B6B7A"}" stroke-width="1.6"/>`;   /* CAD-586：白い下地はやめ、床を見せる（枠線は残す） */
    /* CAD-554：絵で描く。ローカル座標（上＝壁側・横＝長さ）に絵を置き、dir の回転 {n:0,e:90,s:180,w:270} で回す
       （CAD-542 の並びの決まりと一致：回すとシンク・コンロの寄る端が従来通り変わる）。
       キッチンの反転は scale で重ねる：lr（左右）＝シンクとコンロが入れ替わる（立つ側は不変）、
       fb（表裏）＝立つ側が反対になる（シンク・コンロの左右は不変）。枠（物の範囲）と名前は従来通り。
       キッチンの絵は真上から見た透過WebPを間口×奥行きに合わせて描く（2026-11-23 納品で差し替え）。 */
    const im554 = PLANIMG554[o.k], ew554 = o.dir === "e" || o.dir === "w", L554 = ew554 ? H2 : W2, D554 = ew554 ? W2 : H2, rot554 = {n: 0, e: 90, s: 180, w: 270}[o.dir || "n"] || 0, fx554 = o.k === "kitchen" && o.lr ? -1 : 1, fy554 = o.k === "kitchen" && o.fb ? -1 : 1;
    const art554 = o.k === "kitchen"
      ? `<image href="${im554.u}" x="${-L554 / 2}" y="${-D554 / 2}" width="${L554}" height="${D554}" preserveAspectRatio="none" pointer-events="none"/>`
      : planImg554(im554, -L554 / 2, -D554 / 2, L554);
    if (o.k === "senmen"){ g += waterPlanArt("senmen", waterTurn(o), cx, cy, L554, D554); }
    else { g += `<g transform="translate(${cx} ${cy}) rotate(${rot554}) scale(${fx554} ${fy554})">${art554}</g>`; }
    g += `<text x="${cx}" y="${cy + H2 / 2 + 11}" text-anchor="middle" class="halo" style="font-size:9px;font-weight:800;fill:#3E4A57">${nm}</text></g>`;
    if (isSel && Date.now() - flashAt < 2500){ g += pulseAt([cx, cy]); flashClear(); }
    return g;
  }
  if (o.k === "acout"){
    /* CAD-619：エアコンは丸い記号ではなく実寸の箱（800×250）で描く。dir が e/w の時は縦長 */
    const isSel = sel && sel.t === "k" && sel.i === i, c = P([o.x, o.y]);
    const W619 = o.w >= 400 ? o.w : 800, D619 = o.d || 250, vert619 = o.dir === "e" || o.dir === "w";
    const hx619 = (vert619 ? D619 : W619) / 2, hy619 = (vert619 ? W619 : D619) / 2;
    const a619 = P([o.x - hx619, o.y - hy619]), b619 = P([o.x + hx619, o.y + hy619]);
    const x0 = Math.min(a619[0], b619[0]), y0 = Math.min(a619[1], b619[1]), W2 = Math.abs(b619[0] - a619[0]), H2 = Math.abs(b619[1] - a619[1]);
    let lv619 = "";
    for (let li = 1; li <= 3; li++){
      if (vert619) lv619 += `<line x1="${x0 + W2 * li / 4}" y1="${y0 + 3}" x2="${x0 + W2 * li / 4}" y2="${y0 + H2 - 3}" stroke="#1F6FB5" stroke-width=".7" opacity=".55"/>`;
      else lv619 += `<line x1="${x0 + 3}" y1="${y0 + H2 * li / 4}" x2="${x0 + W2 - 3}" y2="${y0 + H2 * li / 4}" stroke="#1F6FB5" stroke-width=".7" opacity=".55"/>`;
    }
    let g = `<g data-tk2="${i}" data-sno="ac">${isSel ? `<rect x="${x0 - 4}" y="${y0 - 4}" width="${W2 + 8}" height="${H2 + 8}" fill="#FF00C8" fill-opacity=".08" stroke="#FF00C8" stroke-width="1.2" stroke-dasharray="4 3" pointer-events="none"/>` : ""}<rect x="${x0}" y="${y0}" width="${W2}" height="${H2}" fill="#fff" stroke="${isSel ? "#FF00C8" : "#1F6FB5"}" stroke-width="1.8"/>${lv619}<text x="${c[0]}" y="${c[1] + 3.5}" text-anchor="middle" style="font-size:9px;font-weight:900;fill:#1F6FB5">AC</text><text x="${c[0]}" y="${y0 + H2 + 10}" text-anchor="middle" class="halo" style="font-size:9px;font-weight:800;fill:#1F6FB5">天井コ</text></g>`;
    if (isSel && Date.now() - flashAt < 2500){ g += pulseAt(c); flashClear(); }
    return g;
  }
  if (o.k === "pillar"){
    const c = P([o.x, o.y]), isSel = sel && sel.t === "k" && sel.i === i, r = Math.max(5, Math.abs(P([o.x + o.w / 2, o.y])[0] - c[0]));
    let g = `<g data-tk2="${i}">${isSel ? `<circle class="selRingRev" cx="${c[0]}" cy="${c[1]}" r="${r + 7}" fill="#FF00C8" fill-opacity=".08" stroke="#FF00C8" stroke-width="1.2" stroke-dasharray="4 3" pointer-events="none"/>` : ""}<rect x="${c[0] - r}" y="${c[1] - r}" width="${2 * r}" height="${2 * r}" fill="#5B3A1A" stroke="${isSel ? "#FF00C8" : "#fff"}" stroke-width="1.5"/><text x="${c[0]}" y="${c[1] + r + 11}" text-anchor="middle" class="halo" style="font-size:10px;font-weight:800;fill:#5B3A1A">独立柱</text></g>`;
    if (isSel && Date.now() - flashAt < 2500){ g += pulseAt(c); flashClear(); }
    return g;
  }
  if (o.k === "yukaten"){
    const [hx, hy] = tkExt(o), a = P([o.x - hx, o.y - hy]), b = P([o.x + hx, o.y + hy]), x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]), W2 = Math.abs(b[0] - a[0]), H2 = Math.abs(b[1] - a[1]), isSel = sel && sel.t === "k" && sel.i === i, cx = x0 + W2 / 2, cy = y0 + H2 / 2, col = "#8A6E45", ix = Math.min(W2, H2) * 0.16;
    /* CAD-273: 床下点検口（開口410×560）。枠＋ふたの取っ手の丸。大きさは商品名の 450×600 ではなく実際の床開口の数字 */
    let g = `<g data-tk2="${i}"><rect x="${x0}" y="${y0}" width="${W2}" height="${H2}" fill="#F3EBDD" stroke="${isSel ? "#FF00C8" : col}" stroke-width="1.6"/><rect x="${x0 + ix}" y="${y0 + ix}" width="${W2 - 2 * ix}" height="${H2 - 2 * ix}" fill="none" stroke="${col}" stroke-width="1.1"/><circle cx="${cx}" cy="${cy}" r="${Math.max(2, Math.min(W2, H2) * 0.07)}" fill="none" stroke="${col}" stroke-width="1"/>`
      + `<text x="${cx}" y="${y0 + H2 + 11}" text-anchor="middle" class="halo" style="font-size:9px;font-weight:800;fill:${col}">床下点検口</text><text x="${cx}" y="${y0 + H2 + 21}" text-anchor="middle" class="halo" style="font-size:8px;font-weight:700;fill:${col}">開口410×560</text></g>`;
    if (isSel && Date.now() - flashAt < 2500){ g += pulseAt([cx, cy]); flashClear(); }
    return g;
  }
  if (o.k === "yukashu"){
    const a = P([o.x - o.w / 2, o.y - o.w / 2]), b = P([o.x + o.w / 2, o.y + o.w / 2]), w = b[0] - a[0], hh = b[1] - a[1], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, isSel = sel && sel.t === "k" && sel.i === i, ix = w * 0.18, iy = hh * 0.18;
    let g = `<g data-tk2="${i}"><rect x="${a[0]}" y="${a[1]}" width="${w}" height="${hh}" fill="#F3EBDD" stroke="${isSel ? "#FF00C8" : "#7A5A2E"}" stroke-width="1.6"/><rect x="${a[0] + ix}" y="${a[1] + iy}" width="${w - 2 * ix}" height="${hh - 2 * iy}" fill="none" stroke="#7A5A2E" stroke-width="1.1"/>`
      + `<text x="${cx}" y="${b[1] + 11}" text-anchor="middle" class="halo" style="font-size:9px;font-weight:800;fill:#7A5A2E">床下収納</text></g>`;
    if (isSel && Date.now() - flashAt < 2500){ g += pulseAt([cx, cy]); flashClear(); }
    return g;
  }
  const a = P([o.x - o.w / 2, o.y - o.w / 2]), b = P([o.x + o.w / 2, o.y + o.w / 2]), w = b[0] - a[0], hh = b[1] - a[1], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, isSel = sel && sel.t === "k" && sel.i === i;
  const fl = o.k === "floor", col = fl ? "#8A6E45" : "#4F6D8F";
  let g = `<g data-tk2="${i}"><rect x="${a[0]}" y="${a[1]}" width="${w}" height="${hh}" fill="${fl ? "#F3EBDD" : "#fff"}" stroke="${isSel ? "#FF00C8" : col}" stroke-width="1.6" ${fl ? "" : 'stroke-dasharray="4 3"'}/>`
    + `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col}" stroke-width="1"/><line x1="${b[0]}" y1="${a[1]}" x2="${a[0]}" y2="${b[1]}" stroke="${col}" stroke-width="1"/>`
    + `<text x="${cx}" y="${b[1] + 11}" text-anchor="middle" class="halo" style="font-size:9px;font-weight:800;fill:${col}">${fl ? "床下点検" : "天井点検"}</text></g>`;
  if (isSel && Date.now() - flashAt < 2500){ g += pulseAt([cx, cy]); flashClear(); }
  return g;
}
function drawSelBarK(bar){
  /* ===== 段階2・画面4前半：drawSelBarK（旧連鎖 blk32 → blk26 → 本体 を畳み込み） =====
     実行順は元の連鎖通り：blk26 の振り分け／後段（内側）→ 本体 → blk32 の後段（外側）。正確には呼び出し時は blk26 が o を本体より前に捕り、counter なら本体を飛ばして drawSelBarC(bar, o) を返し、そうでなければ本体の後に kitchen の #sbKS 差し替え（try/catch）を走らせ、最後に blk32 の後段（wc・bath の時のタイトル差し替えと #sbKS を隠す・try/catch）が常に走る。
     両段とも全局（S・sel・drawSelBarC・kitchenSheet・$・TKN・document）だけを使うため原文を取り込み、段の在否は各旧位置に立てる印 HB.__dskSeg26／HB.__dskSeg32 で判定する（registry の95種には含めない HB 内部専用の印）。
     振り分けで本体を飛ばした場合も blk32 の後段は走る（counter では無動作）ため、振り分けの結果は r に捕って後段の後に返す。本体は HOLD 時の早期 return を含むため無名関数で受け、その場合も後段が走る元の形を保つ。本体が例外を投げれば両後段とも走らず伝播する点も元のまま（各ラッパーの apply は try の外にあった）。o は段26がある時だけ本体の前に捕り、後段も同じ o を使う。 */
  const o = HB.__dskSeg26 ? (S.tenken && S.tenken[sel.i]) : undefined;
  let r;
  if (o && o.k === "counter"){
    r = drawSelBarC(bar, o);
  } else {
    r = (function(bar){
  const o = S.tenken[sel.i], title = o.k === "kitchen" ? `キッチン 幅${fmtD319(o.w)}（${(o.fb ? {n:"上",e:"右",s:"下",w:"左"} : {n:"下",e:"左",s:"上",w:"右"})[o.dir || "n"] || "下"}側に立つ）` : o.k === "dansa" ? `段差解消 ${fmtD319(o.w)}（${o.dir === "v" ? "縦" : "横"}）` : isShelf(o) ? `${TKN[o.k]} ${fmtD319(o.w)}×${fmtD319(o.d)}（高さ ${fmtD319(o.h || 0)}）` : o.k === "stair" ? `階段（${STN[o.st || "s"]}）${fmtD319(o.w)}×${fmtD319(o.d)}　向きは下のボタン` : o.k === "geta" ? `下駄箱 幅${fmtD319(o.w)}・${o.gs === "2" ? "二の字" : o.gs === "K" ? "コの字" : "まっすぐ"}（${({n: "上", e: "右", s: "下", w: "左"})[o.dir] || ""}側が壁）` : (o.k === "senmen" || o.k === "tearai" || o.k === "senpan") ? `${TKN[o.k]} 幅${fmtD319(o.w)}（${({n: "上", e: "右", s: "下", w: "左"})[o.dir] || ""}側が壁）` : (o.k === "acout" || o.k === "yukaten") ? TKN[o.k] : `${TKN[o.k]}（${o.w}角）`;
  const flipRow554 = o.k === "kitchen" ? `<div class="sbFlip554"><button id="sbFB" type="button" aria-pressed="${!!o.fb}" class="${o.fb ? "on" : ""}">表裏を返す<small>立つ側を反対に</small></button><button id="sbLR" type="button" aria-pressed="${!!o.lr}" class="${o.lr ? "on" : ""}">左右を返す<small>シンクとコンロを入替</small></button></div>` : "";
  if (HOLD.dir && bar.dataset.k === sel.t + sel.i && bar.firstElementChild){ const t = bar.querySelector(".r1 > span"); if (t) t.textContent = title; return; }
  bar.dataset.k = sel.t + sel.i;
  bar.innerHTML = `<div class="r1"><span>${title}</span><span class="r1b"><button id="sbOk" type="button" style="background:#2563B0;color:#fff;border-color:#2563B0;min-width:72px;min-height:36px;font-size:15px">OK</button><button id="sbDel" class="del" type="button">消す</button><button id="sbClose" type="button" aria-label="選択をやめる">✕</button></span></div>
    <div class="sbw${o.k === "stair" ? " stw272" : ""}">${o.k === "dansa"
      ? `<div class="sbL"><button id="sbStep" class="stp" type="button" style="grid-column:1/-1">${selStep}mm</button><button id="sbLen" type="button">長さ</button><button id="sbFit" type="button">壁まで</button></div>`
      : `<div class="sbL o"><button id="sbStep" class="stp" type="button">${selStep}mm</button><button id="sbKS" type="button">${isShelf(o) ? "寸法 ▸" : o.k === "stair" ? STN[o.st || "s"] + " ▸" : (o.k === "kitchen" || o.k === "senmen" || o.k === "tearai" || o.k === "geta" || o.k === "senpan") ? "幅 " + fmtD319(o.w) + " ▸" : o.k === "acout" ? "天井付け" : o.k === "yukaten" ? "開口410×560" : o.k === "pillar" ? o.w + "角 ▸" : o.w === 600 ? "600角 ▸" : "450角 ▸"}</button>${o.k === "pillar" || o.k === "yukashu" || o.k === "yukaten" ? "<span></span>" : o.k === "acout" ? `<button id="sbKK" type="button">向きを変える</button>` : o.k === "stair" ? `<button id="sbKH" type="button">階高 ${fmtD319(o.kh || kaidaka1208())}${o.kh ? "" : "（自動）"} ▸</button>` : isKS(o) ? (o.k === "geta" ? `<button id="sbGF" type="button">形 ${o.gs === "2" ? "二の字" : o.gs === "K" ? "コの字" : "まっすぐ"} ▸</button>` : "<span></span>") : `<button id="sbKK" type="button">${o.k === "floor" ? "天井に変える" : "床下に変える"}</button>`}</div>`}
    <div class="dpad"><button class="ar" data-ar="0,-1" type="button" aria-label="上へ" style="grid-area:1/2">▲</button><button class="ar" data-ar="-1,0" type="button" aria-label="左へ" style="grid-area:2/1">◀</button><button class="ar" data-ar="1,0" type="button" aria-label="右へ" style="grid-area:2/3">▶</button><button class="ar" data-ar="0,1" type="button" aria-label="下へ" style="grid-area:3/2">▼</button>${o.k === "dansa" ? `<button id="sbRotK" class="rot" type="button">⟳<small>90°</small></button>` : (isKS(o) || o.k === "yukaten") ? `<button id="sbKK" class="rot" type="button">⟳<small>向き</small></button>` : ""}</div>
    <div class="sbR">${o.k === "dansa" ? `<button id="sbDH" type="button">段差<small>${o.dh > 0 ? o.dh + "mm" : "高さ ▸"}</small></button>` : "<span></span>"}<button id="sbUndo" type="button">↶<small>戻す</small></button></div></div>${flipRow554}`;
  $("sbClose").onclick = () => { sel = null; drawPlan(); }; if ($("sbOk")) $("sbOk").onclick = () => { sel = null; HB.__put = null; HB.__sashAct = null; try { ltTool = null; } catch(er){} try { drawToolsUI(); } catch(er){} drawPlan(); toast("決定しました"); };
  $("sbUndo").onclick = () => $("undoBtn").click();
  $("sbDel").onclick = () => { pushUndo(); S.tenken.splice(sel.i, 1); sel = null; save(); drawPlan(); };
  if (o.k === "kitchen"){ const fbB554 = $("sbFB"), lrB554 = $("sbLR"); if (fbB554) fbB554.onclick = () => { pushUndo(); if (o.fb) delete o.fb; else o.fb = 1; save(); bar.dataset.k = ""; drawPlan(); }; if (lrB554) lrB554.onclick = () => { pushUndo(); if (o.lr) delete o.lr; else o.lr = 1; save(); bar.dataset.k = ""; drawPlan(); }; }   /* CAD-554：キッチンの反転（fb=表裏／lr=左右）。既定は無し＝従来通りで、既存データには項目自体が無い */
  $("sbStep").onclick = () => { selStep = selStep === 5 ? 10 : selStep === 10 ? 100 : selStep === 100 ? 222.5 : selStep === 222.5 ? 455 : 5; bar.dataset.k = ""; drawSelBar(); };
  if (o.k === "dansa"){
    // 間仕切りと同じ操作：長さ・壁まで・90°
    const asQ = () => o.dir === "v" ? {x1: o.x, x2: o.x, y1: o.y - o.w / 2, y2: o.y + o.w / 2} : {x1: o.x - o.w / 2, x2: o.x + o.w / 2, y1: o.y, y2: o.y};
    const setLenK = L => { L = Math.max(100, Math.round(L)); const a = o.dir === "v" ? o.y - o.w / 2 : o.x - o.w / 2; o.w = L; if (o.dir === "v") o.y = a + L / 2; else o.x = a + L / 2; moveTenken(o, 0, 0); };
    if ($("sbDH")) $("sbDH").onclick = () => openPad({title: "今の段差の高さ（工事の前・補助金の図面に出ます）", unit: "mm", value: o.dh || 30, extra: [10, 20, 30, 45, 60, 100, 150].map(v => ({label: v + "mm", fn: () => { closePad(); pushUndo(); o.dh = v; save(); bar.dataset.k = ""; drawPlan(); }})), done: v => { if (v > 0){ pushUndo(); o.dh = Math.round(v); save(); bar.dataset.k = ""; drawPlan(); } }});   /* CAD-1116 */
    $("sbLen").onclick = () => openPad({title: "段差解消の長さ", value: Math.round(o.w), extra: [780, 910, 1820, 2730, 3640].map(v => ({label: fmt(v), fn: () => { closePad(); pushUndo(); setLenK(v); save(); bar.dataset.k = ""; drawPlan(); }})), done: v => { if (v){ pushUndo(); setLenK(v); save(); bar.dataset.k = ""; drawPlan(); } }});
    $("sbFit").onclick = () => { pushUndo(); const q = asQ(), vt = o.dir === "v"; const a = extendTo(q, vt, -1), c = extendTo(q, vt, 1); o.w = Math.max(100, c - a); if (vt) o.y = (a + c) / 2; else o.x = (a + c) / 2; save(); bar.dataset.k = ""; drawPlan(); };
    $("sbRotK").onclick = () => { pushUndo(); o.dir = o.dir === "v" ? "h" : "v"; moveTenken(o, 0, 0); save(); bar.dataset.k = ""; drawPlan(); };
  }
  if ($("sbKS")) $("sbKS").onclick = () => { if (o.k === "yukaten"){ toast("床下点検口は開口410×560で固定です"); return; } if (o.k === "geta"){ openPad({title: "下駄箱の幅", value: Math.round(o.w), extra: [455, 910, 1365, 1820].map(v => ({label: fmt(v), fn: () => { closePad(); pushUndo(); o.w = v; moveTenken(o, 0, 0); save(); bar.dataset.k = ""; drawPlan(); }})), done: v => { if (v){ pushUndo(); o.w = Math.max(100, Math.round(v)); moveTenken(o, 0, 0); save(); bar.dataset.k = ""; drawPlan(); } }}); return; } if (o.k === "stair"){ pushUndo(); const T = ["s", "L", "M", "N"]; o.st = T[(T.indexOf(o.st || "s") + 1) % 4]; if (o.st === "s"){ o.w = 910; o.d = 2730; } else if (o.st === "L"){ o.w = 1820; o.d = 2730; } else { o.w = 1820; o.d = 1820; } moveTenken(o, 0, 0); save(); bar.dataset.k = ""; drawPlan(); return; } if (isShelf(o)){ shelfSheet(sel.i); return; } pushUndo(); if (o.k === "dansa"){ const ws = [780, 910, 1820]; o.w = ws[(ws.indexOf(o.w) + 1) % ws.length] || 910; } else if (o.k === "kitchen" || o.k === "senmen" || o.k === "tearai" || o.k === "senpan"){ const A = o.k === "kitchen" ? [1800, 2100, 2400, 2550, 2700, 3000] : o.k === "tearai" ? [350, 450, 600] : o.k === "senpan" ? [640, 750] : [600, 750, 900, 1200]; o.w = A[(A.indexOf(o.w) + 1) % A.length]; } else if (o.k === "acout"){ toast("天井付けです（位置は矢印で動かせます）"); return; } else if (o.k === "pillar"){ o.w = o.w === 105 ? 120 : o.w === 120 ? 150 : 105; } else o.w = o.w === 600 ? 450 : 600; moveTenken(o, 0, 0); save(); bar.dataset.k = ""; drawPlan(); };
  if ($("sbGF")) $("sbGF").onclick = () => { getaSheet(sel.i); };
  if ($("sbKH")) $("sbKH").onclick = () => { const aH = kaidaka1208();   /* CAD-1208：自動＝階の高さの正本 */ openPad({title: "階段の階高", sub: "段数の計算に使います（自動は天井高＋ふところ＋胴差＋床40 ＝ " + fmt(aH) + "。矩計図と同じ）", value: Math.round(o.kh || aH), extra: [{label: "自動に戻す", fn: () => { closePad(); if (o.kh){ pushUndo(); delete o.kh; save(); bar.dataset.k = ""; drawPlan(); } }}], done: v => { if (v){ pushUndo(); if (Math.round(v) === aH) delete o.kh; else o.kh = Math.round(v); save(); bar.dataset.k = ""; drawPlan(); } }}); };
  if ($("sbKK")) $("sbKK").onclick = () => { pushUndo(); if (o.k === "dansa") o.dir = o.dir === "v" ? "h" : "v"; else if (isKS(o) || o.k === "yukaten" || o.k === "acout") o.dir = ({n: "e", e: "s", s: "w", w: "n"})[o.dir] || "n"; else { o.k = o.k === "floor" ? "ceil" : "floor"; o.w = o.k === "floor" ? 600 : 450; } /* CAD-296：種類を変えたら大きさもその種類の標準（床下600角／天井450角）に合わせる */ moveTenken(o, 0, 0); save(); bar.dataset.k = ""; drawPlan(); };
  const nudge = (dir, first) => { if (first){ pushUndo(); HOLD.lock = false; } else if (HOLD.lock) return; const [ax, ay] = dir.split(",").map(Number); moveTenken(o, ...alignStopT(o, ax * selStep, ay * selStep)); save(); drawPlan(); };
  bar.querySelectorAll("[data-ar]").forEach(b => {
    if (b.dataset.ar === HOLD.dir) b.classList.add("on");
    b.addEventListener("pointerdown", e => { e.preventDefault(); holdStop(); HOLD.dir = b.dataset.ar; const k = sel.t + sel.i; nudge(HOLD.dir, true);
      const t0 = Date.now(); HOLD.t1 = setTimeout(() => { HOLD.t2 = setInterval(() => { if (!sel || sel.t + sel.i !== k || $("selBar").hidden || Date.now() - t0 > 6000) return holdStop(); nudge(HOLD.dir, false); }, 110); }, 400); });
    ["pointerup", "pointercancel", "touchend", "touchcancel"].forEach(ev => b.addEventListener(ev, holdStop));
  });
    })(bar);
    if (HB.__dskSeg26){
      try { if (o && o.k === "kitchen" && $("sbKS")) $("sbKS").onclick = () => kitchenSheet(sel.i); } catch(er){}
    }
  }
  if (HB.__dskSeg32){
    try {
      const o = sel && S.tenken && S.tenken[sel.i];
      if (o && (o.k === "wc" || o.k === "bath")){
        const t = bar.querySelector(".r1 > span"); if (t) t.textContent = TKN[o.k] + "（" + (({n: "上", e: "右", s: "下", w: "左"})[o.dir || "n"]) + "側が壁）";
        const b = document.getElementById("sbKS"); if (b) b.style.visibility = "hidden";
        if (o.k === "bath" && HB.__doorBtn205){ try { HB.__doorBtn205(o); } catch(e){} }   /* CAD-205：浴槽の選択バーから浴室の入口を設定 */
      }
    } catch(e){}
  }
  const water = sel && sel.t === "k" && S.tenken?.[sel.i];
  if (water && ["senmen","wc","bath"].includes(water.k)){
    const buttons=bar.querySelector(".r1 > span:last-child");
    if (buttons && !bar.querySelector("#waterDirection")){
      const control=document.createElement("button");
      control.id="waterDirection";
      control.type="button";
      control.textContent="向きを見る";
      control.onclick=()=>waterOrientationSheet(water.k,waterTurn(water),false,turn=>{
        pushUndo(); water.dir=["n","e","s","w"][turn];
        moveTenken(water,0,0); save(); drawPlan();
      });
      buttons.prepend(control);
    }
  }
  return r;
}
// 壁の面の上の1点 → 壁の端からの距離と高さ（指定した壁だけ）
function fxHitWall(sx, sy, wi){
  const g = fxProj(), w = fxWall(g, wi), P0 = g.PJ(w.a[0], w.a[1], 0);
  const dT = [g.PJ(w.a[0] + w.ux, w.a[1] + w.uy, 0)[0] - P0[0], g.PJ(w.a[0] + w.ux, w.a[1] + w.uy, 0)[1] - P0[1]];
  const dZ = [g.PJ(w.a[0], w.a[1], 1)[0] - P0[0], g.PJ(w.a[0], w.a[1], 1)[1] - P0[1]];
  const r0 = sx - P0[0], r1 = sy - P0[1], det = dT[0] * dZ[1] - dZ[0] * dT[1];
  if (Math.abs(det) < 1e-9) return null;
  return {u: (r0 * dZ[1] - dZ[0] * r1) / det, z: (dT[0] * r1 - dT[1] * r0) / det};
}
function fxPlaceArea(wi, u, z, len, hgt){
  /* ===== 段階3・CAD-189：fxPlaceArea（本線の包み直しを後段として畳み込み） =====
     実行順は本線の連鎖通り：本体 → 189 後段（増えた最後の fx が間仕切りで sd 無しなら、見えている側 partVisibleNormal から sd を決めて記録し save）。
     後段は全局（S・fxWall・fxProj・partVisibleNormal・save）だけを使うため原文 verbatim を取り込み、段の在否は blk84 で立てる印 HB.__fx189 で判定する（registry には含めない HB 内部専用の印）。
     本体は無名関数で受けて戻り値を返す（本体に早期 return があっても後段が走る元の包み形を保つ）。本体が例外を投げれば後段は走らず伝播する点も元のまま。n0 は段がある時だけ本体の前に捕る。 */
  const n0 = HB.__fx189 ? (S.fx || []).length : 0;
  const r = (function(wi, u, z, len, hgt){
  const snap = v => Math.round(v / 5) * 5, k = fxPending, L = fxWall(fxProj(), wi).L;
  const f = {k, w: wi, len: snap(Math.min(len, L)), hgt: snap(hgt), u: snap(u), z: snap(z)};
  fxClamp(f); pushUndo(); S.fx = S.fx || []; S.fx.push(f); save(); sel = {t: "fx", i: S.fx.length - 1}; toast(`${FK[k][0]} を作りました`); drawRoom();
  })(wi, u, z, len, hgt);
  if (HB.__fx189){
      try {
        if ((S.fx || []).length > n0){
          var f = S.fx[S.fx.length - 1];
          if (f && f.w >= 100 && !f.sd){ var w = fxWall(fxProj(), f.w), vn = partVisibleNormal(f.w - 100); f.sd = (vn[0] * -w.uy + vn[1] * w.ux) >= 0 ? 1 : -1; save(); }
        }
      } catch(e){}
  }
  return r;
}
(() => {
  const svg = $("iso"); if (!svg) return;
  // 板張り・タイル・ニッチは、壁の上をなぞると囲んだ形で作れる（タップなら標準の大きさ）
  let tr = null;
  const toSvg = e => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener("pointerdown", e => {
    if (!fxPending || !AREA.includes(fxPending)) return;
    const q = toSvg(e), hit = fxHit(q.x, q.y); if (!hit) return;
    tr = {id: e.pointerId, x0: e.clientX, y0: e.clientY, pts: [q], wi: hit.w, moved: false, line: null};
  });
  svg.addEventListener("pointermove", e => {
    if (!tr || e.pointerId !== tr.id) return;
    tr.pts.push(toSvg(e));
    if (!tr.moved && Math.hypot(e.clientX - tr.x0, e.clientY - tr.y0) > 12) tr.moved = true;
    if (tr.moved){
      if (!tr.line){ tr.line = document.createElementNS("http://www.w3.org/2000/svg", "polyline"); tr.line.setAttribute("fill", "rgba(232,116,44,.12)"); tr.line.setAttribute("stroke", "#E8742C"); tr.line.setAttribute("stroke-width", "3"); tr.line.setAttribute("stroke-dasharray", "8 5"); svg.appendChild(tr.line); }
      tr.line.setAttribute("points", tr.pts.map(p => p.x + "," + p.y).join(" "));
    }
  });
  const end = e => {
    if (!tr || e.pointerId !== tr.id) return;
    const t = tr; tr = null; if (t.line) t.line.remove();
    if (!t.moved) return;                       // タップは click 側で置く
    suppressClick = true;
    const g = fxProj(), L = fxWall(g, t.wi).L, us = [], zs = [];
    t.pts.forEach(q => { const h = fxHitWall(q.x, q.y, t.wi); if (h){ us.push(h.u); zs.push(h.z); } });
    if (us.length < 3){ toast("もう少し大きくなぞってください"); return; }
    const u0 = Math.max(0, Math.min(...us)), u1 = Math.min(L, Math.max(...us)), z0 = Math.max(0, Math.min(...zs)), z1 = Math.min(S.ch, Math.max(...zs));
    if (u1 - u0 < 100 || z1 - z0 < 100){ toast("もう少し大きくなぞってください"); return; }
    fxPlaceArea(t.wi, u0, z0, u1 - u0, z1 - z0);
  };
  svg.addEventListener("pointerup", end);
  svg.addEventListener("pointercancel", end);
  svg.addEventListener("click", e => {
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(svg.getScreenCTM().inverse());
    if (suppressClick){ suppressClick = false; return; }
    { const i = fxHitItem(q); if (i >= 0){ sel = {t: "fx", i}; drawRoom(); return; } }
    if (!fxPending){ sel = null; drawRoom(); return; }
    const hit = fxHit(q.x, q.y);
    if (!hit){ toast("壁の面をタップしてください"); return; }
    fxPlace(hit);
  });
  $("fxMenu").addEventListener("click", e => {
    const b = e.target.closest("[data-fk]"); if (!b) return;
    const k = b.dataset.fk;
    if (fxPending === k){ fxPending = null; fxUI(); return; }
    fxStartPlace(k);

  });
})();
let flashAt = 0;
// 知らせの輪は終わったら図から消す（拡大中のスクロールを軽く保つ）
let flashT = 0; const flashClear = () => { clearTimeout(flashT); flashT = setTimeout(() => { if (HB.__pageM && !HOLD.dir) drawPlan(); }, 2600); };
const pulseAt = c => `<g pointer-events="none">${[0, 0.45].map(d => `<circle cx="${c[0]}" cy="${c[1]}" r="10" fill="none" stroke="#00B0F0" stroke-width="3" opacity="0"><animate attributeName="r" values="8;34" dur="0.9s" begin="${d}s" repeatCount="2"/><animate attributeName="opacity" values="1;0" dur="0.9s" begin="${d}s" repeatCount="2"/></circle>`).join("")}</g>`;   /* CAD-551：選択直後のパルスの色をオレンジ（#E8742C）から水色へ。オレンジはフローリングと同化して見にくい（本人の決定 2026-11-22・選択表示の統一） */
// サッシの番号の印：図と「仕様」の欄を、同じ番号でつなぐ
function sashBadge(P, A, B, n, i){
  if (!HB.__pageM) return "";
  const c = P([(A[0] + B[0]) / 2 + n[0] * 330, (A[1] + B[1]) / 2 + n[1] * 330]), hi = HB.__sview === i;
  return `<g data-sno="${i}" pointer-events="none"><circle cx="${c[0]}" cy="${c[1]}" r="${hi ? 10 : 7.5}" fill="${hi ? "#FFD400" : "#fff"}" stroke="${hi ? "#B38600" : "#2563B0"}" stroke-width="${hi ? 1.5 : 1.1}"/><text x="${c[0]}" y="${c[1] + 4}" text-anchor="middle" style="font-size:${hi ? 12 : 10}px;font-weight:900;fill:${hi ? "#222" : "#2563B0"}">${i + 1}</text></g>`;
}
// 選んだ物が、壁・間仕切り・トイレなどの範囲の線に「そろっているか・すきまか・突き抜けか」を線と数字で見せる
// 置いた物は5mm単位にそろえる（3mmなど、矢印で直せないずれを作らない）。壁の座標に合っている間仕切りの端は動かさない
function snap5All(){
  try {
    (S.sashes || []).forEach(sa => {
      if (!sa || typeof sa.pos !== "number" || !sa.host) return;
      const seg = hostSeg(sa.host); if (!seg) return;
      const L = Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]), r = Math.round(sa.pos / 2.5) * 2.5;
      sa.pos = Math.max(0, (r + (sa.w || 0) > L + 0.5) ? Math.floor(sa.pos / 2.5) * 2.5 : r);
    });
    (S.tenken || []).forEach(o => { try { const [hx, hy] = tkExt(o); if (typeof o.x === "number") o.x = Math.round((o.x - hx) / 2.5) * 2.5 + hx; if (typeof o.y === "number") o.y = Math.round((o.y - hy) / 2.5) * 2.5 + hy; } catch(er){} });
    if (S.edges && S.parts2D){
      const p = pts(), xs = p.map(q => q[0]), ys = p.map(q => q[1]);
      const sn = (v, arr) => arr.some(c => Math.abs(c - v) < 1.3) ? v : Math.round(v / 2.5) * 2.5;
      S.parts2D.forEach(q => { q.x1 = sn(q.x1, xs); q.x2 = sn(q.x2, xs); q.y1 = sn(q.y1, ys); q.y2 = sn(q.y2, ys); });
    }
    if (S.edges){
      const p = pts(), xs = p.map(q => q[0]), ys = p.map(q => q[1]);
      const sn = (v, arr) => arr.some(c => Math.abs(c - v) < 1.3) ? v : Math.round(v / 2.5) * 2.5;
      // トイレ・浴室・土間などの範囲、畳：端を5mm単位に（1,592.5や2,047.5をなくす）
      (S.zones || []).concat(S.tatami || []).forEach(z => { if (!z) return; ["x0", "x1"].forEach(k => { if (typeof z[k] === "number") z[k] = sn(z[k], xs); }); ["y0", "y1"].forEach(k => { if (typeof z[k] === "number") z[k] = sn(z[k], ys); }); });
    }
  } catch(er){}
}
/* 旧 save／drawPlan ラッパーの IIFE は、段階1で両方とも統合済みのため畳んだ（save の snap5All 前段は統合 save へ、drawPlan の snap5All 前段は統合 drawPlan へ取り込み）。 */
// 矢印で動かす時：壁・間仕切り・トイレなどの線に、物の端がそろう位置で一度止まる（行きすぎない）。もう一度押すと先へ進む
function alignRefs(skip){
  const R = [], pol = pts();
  const addSeg = (a, c) => {
    if (Math.abs(a[0] - c[0]) < 1 && Math.abs(a[1] - c[1]) >= 1) R.push({v: 1, c: (a[0] + c[0]) / 2});
    else if (Math.abs(a[1] - c[1]) < 1 && Math.abs(a[0] - c[0]) >= 1) R.push({v: 0, c: (a[1] + c[1]) / 2});
  };
  pol.forEach((a, i) => addSeg(a, pol[(i + 1) % pol.length]));
  (S.parts2D || []).forEach(q => { if (q === skip || pState(q) === "remove") return; addSeg([q.x1, q.y1], [q.x2, q.y2]); });
  (S.tare || []).forEach(q => { addSeg([q.x1, q.y1], [q.x2, q.y2]); });
  (S.zones || []).forEach(z => { if (z.k === "hall" || !ZT[z.k]) return; addSeg([z.x0, z.y0], [z.x1, z.y0]); addSeg([z.x0, z.y1], [z.x1, z.y1]); addSeg([z.x0, z.y0], [z.x0, z.y1]); addSeg([z.x1, z.y0], [z.x1, z.y1]); });
  return R;
}
function alignStop(ob, dx, dy, skip){
  try {
    const R = alignRefs(skip); let sx = dx, sy = dy, hit = false;
    const pick = (d, isV, e0, e1) => { let best = null;
      R.forEach(r => { if (!!r.v !== isV) return; [e0, e1].forEach(e => { const s = r.c - e; if (Math.sign(s) === Math.sign(d) && Math.abs(s) > 0.6 && Math.abs(s) < Math.abs(d) - 0.1 && (best == null || Math.abs(s) < Math.abs(best))) best = s; }); });
      return best; };
    if (dx){ const b = pick(dx, true, ob.x0, ob.x1); if (b != null){ sx = b; hit = true; } }
    if (dy){ const b = pick(dy, false, ob.y0, ob.y1); if (b != null){ sy = b; hit = true; } }
    if (hit) HOLD.lock = true;
    return [sx, sy];
  } catch(er){ return [dx, dy]; }
}
function tkRoomRect(x, y){
  try { const rm = roomAt(x, y); if (!rm || !rm.cells) return null; const R = roomsCalc();
    let i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1;
    rm.cells.forEach(k => { const a = k % R.NX, b = (k - a) / R.NX; i0 = Math.min(i0, a); i1 = Math.max(i1, a); j0 = Math.min(j0, b); j1 = Math.max(j1, b); });
    const rc = {x0: R.b.x0 + i0 * R.st, y0: R.b.y0 + j0 * R.st, x1: R.b.x0 + (i1 + 1) * R.st, y1: R.b.y0 + (j1 + 1) * R.st};
    const xs = [], ys = [];
    (S.parts2D || []).forEach(q => { xs.push(q.x1, q.x2); ys.push(q.y1, q.y2); });
    try { pts().forEach(q => { xs.push(q[0]); ys.push(q[1]); }); } catch(er){}
    const sn = (v, arr) => { let best = v, bd = 250; arr.forEach(a => { const d = Math.abs(a - v); if (d < bd){ bd = d; best = a; } }); return best; };
    return {x0: sn(rc.x0, xs), y0: sn(rc.y0, ys), x1: sn(rc.x1, xs), y1: sn(rc.y1, ys)};
  } catch(er){ return null; }
}
function alignStopT(o, dx, dy){
  try { let ob; if (o.k === "counter"){ const ps = ctPoly(o), xs = ps.map(q => q[0]), ys = ps.map(q => q[1]); ob = {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)}; }
    else { const [hx, hy] = tkExt(o); ob = {x0: o.x - hx, x1: o.x + hx, y0: o.y - hy, y1: o.y + hy}; }
    let mv = alignStop(ob, dx, dy);
    const rc = tkRoomRect(o.x, o.y);
    if (rc){ const cx = (rc.x0 + rc.x1) / 2, cy = (rc.y0 + rc.y1) / 2;
      if (dx){ const s = cx - o.x; if (Math.sign(s) === Math.sign(dx) && Math.abs(s) > 0.6 && Math.abs(s) < Math.abs(dx) && Math.abs(s) < Math.abs(mv[0])){ mv = [s, mv[1]]; HOLD.lock = true; } }
      if (dy){ const s = cy - o.y; if (Math.sign(s) === Math.sign(dy) && Math.abs(s) > 0.6 && Math.abs(s) < Math.abs(dy) && Math.abs(s) < Math.abs(mv[1])){ mv = [mv[0], s]; HOLD.lock = true; } }
    }
    return mv; } catch(er){ return [dx, dy]; }
}
function alignStopP(q, dx, dy){ return alignStop({x0: Math.min(q.x1, q.x2), x1: Math.max(q.x1, q.x2), y0: Math.min(q.y1, q.y2), y1: Math.max(q.y1, q.y2)}, dx, dy, q); }
function alignStopS(sa, L, u, delta){
  try { const A = hostSeg(sa.host)[0], p0 = [A[0] + u[0] * sa.pos, A[1] + u[1] * sa.pos], p1 = [p0[0] + u[0] * sa.w, p0[1] + u[1] * sa.w];
    const [ax, ay] = alignStop({x0: Math.min(p0[0], p1[0]), x1: Math.max(p0[0], p1[0]), y0: Math.min(p0[1], p1[1]), y1: Math.max(p0[1], p1[1])}, u[0] * delta, u[1] * delta);
    return ax * u[0] + ay * u[1]; } catch(er){ return delta; }
}
// 枕棚・中段棚の寸法の画面（高さ・幅・奥行）
function shelfSheet(i){
  const o = S.tenken[i]; if (!o) return;
  const nm = TKN[o.k], mk = o.k === "makura", W = [910, 1365, 1820, 2730], D = mk ? [300, 450, 600] : [450, 600, 800, 900], HH = mk ? [1700, 1800, 1900, 2000] : [700, 750, 800, 850, 900];
  const grid = "display:grid;grid-template-columns:repeat(3,1fr);gap:6px";
  const chip = (g, v, cur, lab) => `<button type="button" class="btn sub" data-sh="${g}" data-v="${v}" aria-pressed="${cur === v}" style="min-height:42px;font-size:14px;padding:0 4px;${cur === v ? "background:var(--ai);color:#fff" : ""}">${lab || fmt(v)}</button>`;
  const render = () => {
    const set40 = !!(o.cat705 && o.cat705.grp === "収納部材");   /* CAD-1140：自分で作る／メーカーのセット品 */
    $("mbox").innerHTML = `<h3>${nm}の寸法</h3>
    <h3 style="font-size:14px;margin:8px 0 4px">作り方</h3><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px">${chip("mk", "self", set40 ? "set" : "self", "自分で作る")}${chip("mk", "set", set40 ? "set" : "self", set40 ? "セット品（選び直す）" : "メーカーのセット品")}</div>
    <p class="hint" style="margin:4px 0 0">${set40 ? esc(o.cat705.label) : "自分で作る＝集成材の棚板＋棚受け／セット品＝メーカーのカタログから（幅に合う物だけ出ます）"}</p>
    <h3 style="font-size:14px;margin:8px 0 4px">高さ（床から）</h3><div style="${grid}">${HH.map(v => chip("h", v, o.h)).join("")}${chip("h", "pad", 0, "数字で")}</div>
    <h3 style="font-size:14px;margin:8px 0 4px">幅（壁に沿って）</h3><div style="${grid}">${W.map(v => chip("w", v, o.w)).join("")}${chip("w", "pad", 0, "数字で")}</div>
    <h3 style="font-size:14px;margin:8px 0 4px">奥行</h3><div style="${grid}">${D.map(v => chip("d", v, o.d)).join("")}${chip("d", "pad", 0, "数字で")}</div>${mk ? `
    <h3 style="font-size:14px;margin:8px 0 4px">ハンガーパイプ</h3><div style="${grid}">${chip("hp", "none", o.hp1118 || "none", "付けない")}${chip("hp", "shita", o.hp1118 || "none", "棚の下")}${chip("hp", "kabe", o.hp1118 || "none", "壁付け")}</div>
    <p class="hint" style="margin:4px 0 0">棚の下＝棚板にブラケット／壁付け＝両端の壁にソケット（裏に下地合板）</p>` : ""}
    <div class="row" style="margin-top:12px"><button class="btn pri" id="shOk" type="button">閉じる</button></div>`;
    $("shOk").onclick = () => { $("modal").hidden = true; };
    $("mbox").querySelectorAll("[data-sh]").forEach(b => b.onclick = () => {
      const g = b.dataset.sh, v = b.dataset.v;
      if (g === "hp"){ pushUndo(); if (v === "none") delete o.hp1118; else o.hp1118 = v; save(); drawPlan(); render(); return; }   /* CAD-1118 */
      if (g === "mk"){   /* CAD-1140 */
        if (v === "self"){ if (o.cat705){ pushUndo(); delete o.cat705; save(); drawPlan(); } render(); }
        else if (window.CAT705 && CAT705.openEq) CAT705.openEq(o, o.k, sa => { const j = (S.tenken || []).indexOf(sa); if (j >= 0) shelfSheet(j); });
        return; }
      const apply = x => { pushUndo(); if (g === "h") o.h = x; else if (g === "w") o.w = x; else if (g === "d") ctShift(o, x); try { moveTenken(o, 0, 0); } catch(er){} save(); drawPlan(); render(); };
      if (v === "pad"){
        $("modal").hidden = true;
        openPad({title: {w: nm + "の幅", d: nm + "の奥行", h: nm + "の高さ"}[g], unit: "mm", value: g === "w" ? o.w : g === "d" ? o.d : (o.h || 0), done: x => { if (x) apply(Math.max(100, Math.round(x))); }});
        const tm = setInterval(() => { if ($("pad").hidden){ clearInterval(tm); $("modal").hidden = false; render(); } }, 150);
      } else apply(+v);
    });
  };
  $("modal").hidden = false; render();
}
// 枕棚・中段棚の見積：棚板（面積）と、棚受け桟（壁側と左右）
/* 旧 fxRows ラッパー（別名 fr2・棚の後段）は段階1で上の統合 fxRows へ畳み込み済み（後段1）。 */
function alignSvg(P, sc){
  if (!sel || !HB.__pageM || !S.edges) return "";
  try {
    const R = [], pol = pts();
    const addSeg = (a, c, tag, tare) => {
      if (Math.abs(a[0] - c[0]) < 1 && Math.abs(a[1] - c[1]) >= 1) R.push({v: 1, c: (a[0] + c[0]) / 2, a0: Math.min(a[1], c[1]), a1: Math.max(a[1], c[1]), tag, tare: tare ? 1 : 0});
      else if (Math.abs(a[1] - c[1]) < 1 && Math.abs(a[0] - c[0]) >= 1) R.push({v: 0, c: (a[1] + c[1]) / 2, a0: Math.min(a[0], c[0]), a1: Math.max(a[0], c[0]), tag, tare: tare ? 1 : 0});
    };
    pol.forEach((a, i) => addSeg(a, pol[(i + 1) % pol.length], "壁"));
    (S.parts2D || []).forEach((q, i) => { if (pState(q) === "remove" || (sel.t === "p" && sel.i === i)) return; addSeg([q.x1, q.y1], [q.x2, q.y2], "間仕切"); });
    (S.tare || []).forEach(q => { addSeg([q.x1, q.y1], [q.x2, q.y2], "垂れ壁", 1); });
    (S.zones || []).forEach(z => { if (z.k === "hall" || !ZT[z.k]) return; const n = ZT[z.k][0] + "の壁";
      addSeg([z.x0, z.y0], [z.x1, z.y0], n); addSeg([z.x0, z.y1], [z.x1, z.y1], n); addSeg([z.x0, z.y0], [z.x0, z.y1], n); addSeg([z.x1, z.y0], [z.x1, z.y1], n); });
    let ob = null, hostC = null, hostV = null, coreK = null;
    const bb = pp => { const xs = pp.map(q => q[0]), ys = pp.map(q => q[1]); return {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)}; };
    if (sel.t === "k"){ const o = S.tenken && S.tenken[sel.i]; if (!o) return "";
      if (o.k === "counter") ob = bb(ctPoly(o)); else { const [hx, hy] = tkExt(o); ob = {x0: o.x - hx, x1: o.x + hx, y0: o.y - hy, y1: o.y + hy}; }
      coreK = {o, rc: tkRoomRect(o.x, o.y)}; }
    else if (sel.t === "p"){ const q = S.parts2D && S.parts2D[sel.i]; if (!q) return ""; ob = bb([[q.x1, q.y1], [q.x2, q.y2]]); }
    else if (sel.t === "o"){ const sa = S.sashes && S.sashes[sel.i]; if (!sa || !sa.host) return ""; const seg = hostSeg(sa.host); if (!seg) return "";
      const L = Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]) || 1, u = [(seg[1][0] - seg[0][0]) / L, (seg[1][1] - seg[0][1]) / L];
      const A = [seg[0][0] + u[0] * (sa.pos || 0), seg[0][1] + u[1] * (sa.pos || 0)], B = [A[0] + u[0] * sa.w, A[1] + u[1] * sa.w];
      ob = bb([A, B]); if (Math.abs(seg[0][0] - seg[1][0]) < 1){ hostV = 1; hostC = seg[0][0]; } else { hostV = 0; hostC = seg[0][1]; } }
    else return "";
    const hits = [], thin = (a, b) => b - a <= 1;
    R.forEach(r => {
      if (hostC != null && r.v === hostV && Math.abs(r.c - hostC) < 2) return;
      const lo = r.v ? ob.x0 : ob.y0, hi = r.v ? ob.x1 : ob.y1, olo = r.v ? ob.y0 : ob.x0, ohi = r.v ? ob.y1 : ob.x1;
      const ov = Math.min(ohi, r.a1) - Math.max(olo, r.a0), facing = ov > 1 || (thin(olo, ohi) && ov >= -1);
      if (facing){
        if (r.c > lo + 3 && r.c < hi - 3){ if (!r.tare) hits.push({r, k: "pen", d: Math.min(r.c - lo, hi - r.c), s: Math.max(olo, r.a0), e: Math.min(ohi, r.a1)}); return; }
        const d = r.c >= hi - 3 ? r.c - hi : lo - r.c;
        if (d <= 1.5) hits.push({r, k: "ok", d: 0, s: Math.max(olo, r.a0), e: Math.min(ohi, r.a1)});
        else if (d <= 300) hits.push({r, k: "gap", d, s: Math.max(olo, r.a0), e: Math.min(ohi, r.a1)});
      } else {
        const d = Math.min(Math.abs(r.c - lo), Math.abs(r.c - hi));
        if (d <= 1.5) hits.push({r, k: "ext", ok: 1, d: 0, s: Math.min(olo, r.a0), e: Math.max(ohi, r.a1)});
        else if (d <= 60) hits.push({r, k: "ext", ok: 0, d, s: Math.min(olo, r.a0), e: Math.max(ohi, r.a1)});
      }
    });
    hits.sort((a, b) => (a.k === "pen" ? 0 : 1) - (b.k === "pen" ? 0 : 1) || a.d - b.d);
    const CG = "#1E9E5A", CO = "#1B7A43", CR = "#D32F2F", out = [], seen = {};
    const uniq = []; hits.forEach(h => { if (!uniq.some(u => u.r.v === h.r.v && Math.abs(u.r.c - h.r.c) < 1.5)) uniq.push(h); });
    /* CAD-329：ガイドの文字が図の右端で見切れない様に、幅を見積もって収まる位置・向きに直す（文字そのものは変えない） */
    const estW329 = t => { let w = 0; for (const ch of String(t)){ const c = ch.codePointAt(0); w += c > 0xFF ? 10 : (c >= 48 && c <= 57) ? 5.8 : ch === "." ? 3.2 : ch === " " ? 3.3 : 6.5; } return w * 0.72; };
    const fit329 = (x, anchor, t) => { const lim = (PV.W || 1e9) - 2, tw = estW329(t);
      if (anchor === "start"){ if (x + tw <= lim) return [x, "start"]; let nx = x - 8; if (nx - tw < 2) nx = 2 + tw; return [nx, "end"]; }
      let nx = x; if (nx + tw / 2 > lim) nx = lim - tw / 2; if (nx - tw / 2 < 2) nx = 2 + tw / 2; return [nx, "middle"]; };
    uniq.slice(0, 6).forEach(h => {
      const r = h.r, col = h.k === "pen" ? CR : (h.k === "ok" || (h.k === "ext" && h.ok)) ? CG : CO;
      const pt = (c, a) => P(r.v ? [c, a] : [a, c]);
      const p0 = pt(r.c, h.s), p1 = pt(r.c, h.e), mid = pt(r.c, h.k === "ext" ? (r.a0 + r.a1) / 2 : (h.s + h.e) / 2);
      out.push(`<line x1="${p0[0]}" y1="${p0[1]}" x2="${p1[0]}" y2="${p1[1]}" stroke="${col}" stroke-width="${h.k === "pen" ? 3 : 1.6}" ${h.k === "pen" ? "" : 'stroke-dasharray="6 3"'} stroke-opacity=".9" pointer-events="none"/>`);
      const f1 = v => { const q = Math.round(v * 2) / 2; return Number.isInteger(q) ? fmt(q) : fmt(q, 1); };
      const txt = h.k === "pen" ? `突き抜け ${f1(h.d)}` : h.k === "gap" ? `${r.tag === "間仕切" ? "間仕切り" : r.tag}から ${f1(h.d)}` : h.k === "ok" ? `✓ ${r.tag}にぴったり` : h.ok ? `✓ ${r.tag}の延長線にそろう` : `${r.tag}の延長線まで ${f1(h.d)}`;   /* CAD-252：「すきま」ではなく「壁から○○」と分かる形に */
      if (h.k === "gap"){ /* CAD-252：壁から物の端まで、垂直な両矢印の寸法線を引く */
        const lo2 = r.v ? ob.x0 : ob.y0, hi2 = r.v ? ob.x1 : ob.y1, m2 = (h.s + h.e) / 2, ec2 = r.c >= hi2 - 3 ? hi2 : lo2;
        const pA = pt(r.c, m2), pB = pt(ec2, m2), ddx = pB[0] - pA[0], ddy = pB[1] - pA[1], ln2 = Math.hypot(ddx, ddy);
        if (ln2 > 2){ const ux2 = ddx / ln2, uy2 = ddy / ln2, hs2 = Math.min(4.5, ln2 * 0.45), hw2 = hs2 * 0.38;
          const tri2 = (tip, sg2) => { const bx = tip[0] + sg2 * ux2 * hs2, by = tip[1] + sg2 * uy2 * hs2; return `<polygon points="${tip[0]},${tip[1]} ${bx - uy2 * hw2},${by + ux2 * hw2} ${bx + uy2 * hw2},${by - ux2 * hw2}" fill="${col}" pointer-events="none"/>`; };
          out.push(`<line x1="${pA[0]}" y1="${pA[1]}" x2="${pB[0]}" y2="${pB[1]}" stroke="${col}" stroke-width="1.6" pointer-events="none"/>` + tri2(pA, 1) + tri2(pB, -1)); }
      }
      const key = txt + Math.round(mid[0] / 6) + Math.round(mid[1] / 6); if (seen[key]) return; seen[key] = 1;
      const [lx329, la329] = fit329(mid[0] + (r.v ? 4 : 0), r.v ? "start" : "middle", txt);
      out.push(`<text x="${lx329}" y="${mid[1] + (r.v ? 0 : -4)}" text-anchor="${la329}"start" : "middle"}" class="halo" pointer-events="none" style="font-size:10px;font-weight:800;fill:${col}">${txt}</text>`);
    });
    if (coreK && coreK.rc){ const o = coreK.o, rc = coreK.rc, cx = (rc.x0 + rc.x1) / 2, cy = (rc.y0 + rc.y1) / 2;
      const f2 = v => { const q = Math.round(v * 2) / 2; return Number.isInteger(q) ? fmt(q) : fmt(q, 1); };
      const dcx = o.x - cx, dcy = o.y - cy;
      if (Math.abs(dcx) <= 60){ const ok = Math.abs(dcx) <= 1.5, col = ok ? CG : CO, p0 = P([cx, rc.y0]), p1 = P([cx, rc.y1]), pm = P([cx, rc.y0]);
        out.push(`<line x1="${p0[0]}" y1="${p0[1]}" x2="${p1[0]}" y2="${p1[1]}" stroke="${col}" stroke-width="1.6" stroke-dasharray="6 3" stroke-opacity=".9" pointer-events="none"/>`);
        const tx329a = ok ? "✓ 部屋の芯にぴったり" : "部屋の芯まで " + f2(Math.abs(dcx)); const [lx329a, la329a] = fit329(pm[0], "middle", tx329a);
        out.push(`<text x="${lx329a}" y="${pm[1] - 4}" text-anchor="${la329a}" class="halo" pointer-events="none" style="font-size:10px;font-weight:800;fill:${col}">${tx329a}</text>`); }
      if (Math.abs(dcy) <= 60){ const ok = Math.abs(dcy) <= 1.5, col = ok ? CG : CO, p0 = P([rc.x0, cy]), p1 = P([rc.x1, cy]), pm = P([rc.x0, cy]);
        out.push(`<line x1="${p0[0]}" y1="${p0[1]}" x2="${p1[0]}" y2="${p1[1]}" stroke="${col}" stroke-width="1.6" stroke-dasharray="6 3" stroke-opacity=".9" pointer-events="none"/>`);
        const tx329b = ok ? "✓ 部屋の芯にぴったり" : "部屋の芯まで " + f2(Math.abs(dcy)); const [lx329b, la329b] = fit329(pm[0] + 4, "start", tx329b);
        out.push(`<text x="${lx329b}" y="${pm[1]}" text-anchor="${la329b}" class="halo" pointer-events="none" style="font-size:10px;font-weight:800;fill:${col}">${tx329b}</text>`); }
    }
    return `<g pointer-events="none">${out.join("")}</g>`;
  } catch(er){ return ""; }
}
/* 段階2・画面4前半：planExtras の後段2段（旧 blk07 庇・旧 blk14 解体マーク）は、本体の末尾で元の実行順（本体 → blk07 → blk14）に足す形へ畳み込み済み。
   段の実体は各ブロックに登録として残す（blk07 は HB.__peStage07、blk14 は IIFE 局所 hgList を使うため HB.__peStage14）。登録が無い読み込み途中は本体だけが走り、元の連鎖の段階と一致する。段が例外を投げれば伝播する点も元のまま。 */
function planExtras(P, sc){
  let h = roomLabelsSvg(P, "tint");
  h += (S.tatami || []).map(r => tatSvg(r, P)).join("") + (S.zones || []).map(z => zoneSvg(z, P)).join("") + tareSvg(P) + enclPrevSvg(P) + (document.body.classList.contains("v432") ? "" : dimOverlay(P, sc)) + /* CAD-648：view432 が隠す外周チェーンは描かない（同上） */ (window.__hide369 ? "" : (S.tenken || []).map((o, i) => tenkenSvg(o, i, P)).join("") + stairBelowSvg578(P) + ltSvg(P, sc)) + selBlinkSvg(P) + alignSvg(P, sc);   /* CAD-369：物を隠すモードでは設備と照明を描かない */
  (S.parts2D || []).forEach((q, i) => {
    const a = P([q.x1, q.y1]), c = P([q.x2, q.y2]), m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], L = Math.hypot(q.x2 - q.x1, q.y2 - q.y1);
    const isSel = sel && sel.t === "p" && sel.i === i;
    /* CAD-385: 壁をふかすは、線の片側に 100mm ずらした細い平行線を足して厚みを見せる（選択時は本体と同じピンク） */
    const fk385 = partForm292(q) === "fuka" && pState(q) !== "remove" ? (() => { const dx = c[0] - a[0], dy = c[1] - a[1], pl = Math.hypot(dx, dy) || 1, off = 100 * sc, nx = -dy / pl * off, ny = dx / pl * off; return `<line x1="${a[0] + nx}" y1="${a[1] + ny}" x2="${c[0] + nx}" y2="${c[1] + ny}" stroke="${isSel ? "#FF00C8" : PST[pState(q)][1]}" stroke-width="1.2" vector-effect="non-scaling-stroke" pointer-events="none"/>`; })() : "";
    if (beamOn(q) && L > 1){
      const bb = bbox(), ux = (q.x2 - q.x1) / L, uy = (q.y2 - q.y1) / L, ex = Math.max(0, (beamLen(q) - L) / 2), cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), sp = beamSpan(q);
      const A2 = sp.al ? P(sp.vert ? [q.x1, sp.lo] : [sp.lo, q.y1]) : P([cl(q.x1 - ux * ex, bb.x0, bb.x1), cl(q.y1 - uy * ex, bb.y0, bb.y1)]), B2 = sp.al ? P(sp.vert ? [q.x1, sp.hi] : [sp.hi, q.y1]) : P([cl(q.x2 + ux * ex, bb.x0, bb.x1), cl(q.y2 + uy * ex, bb.y0, bb.y1)]);
      h += `<g style="pointer-events:none"><line x1="${A2[0]}" y1="${A2[1]}" x2="${B2[0]}" y2="${B2[1]}" stroke="#1B7A43" stroke-opacity=".5" stroke-width="6" stroke-linecap="butt"/><circle cx="${A2[0]}" cy="${A2[1]}" r="4" fill="#1B7A43"/><circle cx="${B2[0]}" cy="${B2[1]}" r="4" fill="#1B7A43"/></g>`;
    }
    /* CAD-305: 開放（撤去でない）は壁が無いので見える線を描かない。当たり判定の透明線・文字・選択の点滅は従来通り */
    /* CAD-550（本人の指示 2026-11-22「間仕切りが細すぎる。柱の四角のサイズにあわせて太くして」）：間仕切りは柱の四角（105角）と同じ太さで、図面の縮尺どおりの帯として描く。CAD-372 の画面基準の細線（2.5px・実測で約47mm相当）は廃止。状態の区別は色（既存/新設）と撤去の破線のまま。選択時は帯その物がピンクになる（従来の決まり通り）。当たり判定の透明線・寸法文字・ふかし線は従来通り */
    h += `<g data-pt="${i}" style="cursor:grab">${partForm292(q) === "open" && pState(q) !== "remove" ? (isSel ? `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#FF00C8" stroke-width="2.5" vector-effect="non-scaling-stroke"/>` : "") : `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="${isSel ? "#FF00C8" : PST[pState(q)][1]}" stroke-width="${Math.max(2.5, 105 * sc).toFixed(2)}" ${pState(q) === "remove" ? 'stroke-dasharray="7 5"' : ""}/>`}<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="transparent" stroke-width="18"/>${fk385}` +
      `<text x="${m[0] + 4}" y="${m[1] - 5}" class="halo zx252" style="font-size:11px;font-weight:700;fill:${PST[pState(q)][1]}">${fmtD319(L)}${pState(q) !== "keep" && !(S.mode === "zo" && typeof zoAttached === "function" && !zoAttached()) ? " " + PST[pState(q)][0] : ""}${beamOn(q) ? "・梁補強" + (q.beam == null ? "?" : "") + " " + fmtD319(beamLen(q)) + "×" + fmtD319(beamH(q)) : ""}${partForm292(q) === "koshi" ? "・腰壁 " + fmtD319(q.top || q.wfh || 900) : partForm292(q) === "tare" ? "・垂れ壁 " + fmtD319(q.wfh || 600) : partForm292(q) === "open" ? "・開放" : partForm292(q) === "fuka" ? "・ふかし" : ""}</text>${pState(q) === "remove" ? `<text x="${m[0]}" y="${m[1] + 6}" text-anchor="middle" style="font-size:16px;font-weight:900;fill:#C62828">×</text>` : ""}</g>`;
  });
  if (sel && sel.t === "p" && S.parts2D && S.parts2D[sel.i]){
    const q = S.parts2D[sel.i], a = P([q.x1, q.y1]), c = P([q.x2, q.y2]);
    // 選んだ物は線の後ろの薄い四角だけで示す（上には何も重ねない）
    if (Date.now() - flashAt < 2500){ h += pulseAt([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]); flashClear(); }
  }
  (window.__hide369 ? [] : S.sashes).forEach((sa, i) => {   /* CAD-369：物を隠すモードでは建具を描かない */
    if (!sa.drawn || !sa.host) return;
    const seg = hostSeg(sa.host); if (!seg) return;
    const [a, c] = seg, L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, u = [(c[0] - a[0]) / L, (c[1] - a[1]) / L];
    let n = [-u[1], u[0]];
    const pol = pts(), mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    if (sa.host.t === "e" && !inside([mid[0] + n[0] * 50, mid[1] + n[1] * 50], pol)) n = [-n[0], -n[1]];
    if (sa.flip & 1) n = [-n[0], -n[1]];
    const p0 = Math.max(0, Math.min(sa.pos || 0, L - sa.w)), w = Math.min(sa.w, L);
    const A = [a[0] + u[0] * p0, a[1] + u[1] * p0], B = [A[0] + u[0] * w, A[1] + u[1] * w];
    const ty = typeOf(sa), X = q => P(q).join(",");
    const k308 = kata308(sa), M308 = [A[0] + u[0] * w / 2, A[1] + u[1] * w / 2], OA308 = k308 && k308.pk ? M308 : A, OB308 = k308 && k308.pk ? B : M308, PKA308 = k308 && k308.pk ? A : M308;   /* CAD-308：片引きは開口の半分（OA308〜OB308）だけ壁を抜く。戸袋は PKA308 から半分 */
    let g = `<line x1="${P(k308 ? OA308 : A)[0]}" y1="${P(k308 ? OA308 : A)[1]}" x2="${P(k308 ? OB308 : B)[0]}" y2="${P(k308 ? OB308 : B)[1]}" stroke="${sel && sel.t === "o" && sel.i === i ? "#FF00C8" : "#fff"}" stroke-width="6"/>`;
    if (ty === "door"){
      // 扉1枚ぶん：蝶番の側から開いた扉の線と、開く軌跡の弧
      const leaf = (hinge, other, len) => { const tip = [hinge[0] + n[0] * len, hinge[1] + n[1] * len], r = len * sc, sweep = (n[0] * (other[1] - hinge[1]) - n[1] * (other[0] - hinge[0])) > 0 ? 1 : 0;
        const gp = f => [hinge[0] + n[0] * len * f, hinge[1] + n[1] * len * f];
        const gl = (sa.glass && sa.cat === "室内ドア") ? `<line x1="${P(gp(0.3))[0]}" y1="${P(gp(0.3))[1]}" x2="${P(gp(0.72))[0]}" y2="${P(gp(0.72))[1]}" stroke="#7FB8DC" stroke-width="4" stroke-linecap="round"/>` : "";   /* CAD-283：ガラス入りは扉の線に水色 */
        return `<line x1="${P(hinge)[0]}" y1="${P(hinge)[1]}" x2="${P(tip)[0]}" y2="${P(tip)[1]}" stroke="#3E4A57" stroke-width="2"/>${gl}<path d="M${X(tip)} A${r} ${r} 0 0 ${sweep} ${X(other)}" fill="none" stroke="#3E4A57" stroke-width="1.2" stroke-dasharray="3 2"/>`; };
      if (/親子/.test(sa.name || "")){
        // 親子ドア：両開きで、片方（子）が小さい。親は約7割・子は約3割。吊元反転で親と子が入れ替わる
        const fl = !!(sa.flip & 2), wp = Math.round(w * 0.7 / 5) * 5, HP = fl ? B : A, HC = fl ? A : B, sg = fl ? -1 : 1, M = [HP[0] + sg * u[0] * wp, HP[1] + sg * u[1] * wp];
        g += leaf(HP, M, wp) + leaf(HC, M, w - wp);
      } else {
        const hinge = sa.flip & 2 ? B : A, other = sa.flip & 2 ? A : B;
        g += leaf(hinge, other, w);
      }
    } else if (ty === "hiki" || ty === "chigai"){
      const o1 = 35, o2 = -35, half = ty === "chigai" ? w / 2 + 20 : w;
      if (ty === "hiki" && k308){
        /* CAD-308：片引きの型。戸袋あり＝開口の半分に閉じた扉（実線・長さ半分）、戸袋の半分は壁を抜かず壁の中に開けた扉を破線で描く。アウトセット＝扉は壁の面の外側（+110）を走る。真ん中は中方立の短線 */
        /* CAD-553：記号の読みやすさ（翔伍の指摘 2026-11-22、本物の図面の入口マークに寄せる）。①戸袋の中の扉（破線）は壁の中心（寄り0）に描き、「壁の中へ引き込む」事が分かる様にする（従来は閉じた扉と同じ寄り+35で、壁の脇に浮いて見えた）。②戸袋の遠い端にも中方立と同じ短線を入れ、戸袋の範囲を区切る。③開口の半分に、戸袋の側を指す矢印を足して「どっちへ走るか」を示す。線は全て #3E4A57 なので、選択時は CAD-552 の CSS で水色↔白の点滅にそのまま含まれる。表示だけの変更で、見積・保存・当たり判定は不変 */
        const tkA = [M308[0] - n[0] * 55, M308[1] - n[1] * 55], tkB = [M308[0] + n[0] * 55, M308[1] + n[1] * 55];
        g += `<line x1="${P(tkA)[0]}" y1="${P(tkA)[1]}" x2="${P(tkB)[0]}" y2="${P(tkB)[1]}" stroke="#3E4A57" stroke-width="2"/>`;
        const dirS553 = k308.pk ? -1 : 1;   /* 扉が走る向き（+1＝B側の戸袋へ、−1＝A側の戸袋へ） */
        const arrow553 = off => { const C = [OA308[0] + u[0] * (w / 4) + n[0] * off, OA308[1] + u[1] * (w / 4) + n[1] * off], T = [C[0] - u[0] * dirS553 * w * 0.13, C[1] - u[1] * dirS553 * w * 0.13], Hd = [C[0] + u[0] * dirS553 * w * 0.13, C[1] + u[1] * dirS553 * w * 0.13], w1 = [Hd[0] - u[0] * dirS553 * 110 + n[0] * 48, Hd[1] - u[1] * dirS553 * 110 + n[1] * 48], w2 = [Hd[0] - u[0] * dirS553 * 110 - n[0] * 48, Hd[1] - u[1] * dirS553 * 110 - n[1] * 48];
          return `<line x1="${P(T)[0]}" y1="${P(T)[1]}" x2="${P(Hd)[0]}" y2="${P(Hd)[1]}" stroke="#3E4A57" stroke-width="2"/><path d="M${X(w1)} L${X(Hd)} L${X(w2)}" fill="none" stroke="#3E4A57" stroke-width="2"/>`; };
        if (k308.out){
          const s1 = [A[0] + n[0] * 110, A[1] + n[1] * 110], e1 = [s1[0] + u[0] * w, s1[1] + u[1] * w];
          g += `<line x1="${P(s1)[0]}" y1="${P(s1)[1]}" x2="${P(e1)[0]}" y2="${P(e1)[1]}" stroke="#3E4A57" stroke-width="3"/>`;
          g += arrow553(80);   /* CAD-553：壁と扉の間に、壁の面を走る向きの矢印 */
          if (sa.glass && sa.cat === "室内ドア"){ const gm = (p1, p2) => { const q1 = [p1[0] + (p2[0] - p1[0]) * 0.22, p1[1] + (p2[1] - p1[1]) * 0.22], q2 = [p1[0] + (p2[0] - p1[0]) * 0.78, p1[1] + (p2[1] - p1[1]) * 0.78]; return `<line x1="${P(q1)[0]}" y1="${P(q1)[1]}" x2="${P(q2)[0]}" y2="${P(q2)[1]}" stroke="#7FB8DC" stroke-width="3.2" stroke-linecap="round"/>`; }; g += gm(s1, e1); }
        } else {
          const s1 = [OA308[0] + n[0] * o1, OA308[1] + n[1] * o1], e1 = [s1[0] + u[0] * (w / 2), s1[1] + u[1] * (w / 2)];
          const off611 = sa.tob581 === "both" ? 0 : 31, s2 = [PKA308[0] + n[0] * off611, PKA308[1] + n[1] * off611], e2 = [s2[0] + u[0] * (w / 2), s2[1] + u[1] * (w / 2)];   /* CAD-611：片側壁の戸袋の扉は、半分の帯の真ん中に描く */
          if (sa.tob581 === "both"){ const ch1 = [s2[0] - n[0] * 28, s2[1] - n[1] * 28], ch2 = [e2[0] - n[0] * 28, e2[1] - n[1] * 28], ch3 = [e2[0] + n[0] * 28, e2[1] + n[1] * 28], ch4 = [s2[0] + n[0] * 28, s2[1] + n[1] * 28];
            g += `<polygon points="${X(ch1)} ${X(ch2)} ${X(ch3)} ${X(ch4)}" fill="#fff"/>`; }   /* CAD-609：両側薄壁の戸袋は中を白く抜く */
          else { const sp1 = [PKA308[0], PKA308[1]], sp2 = [PKA308[0] + u[0] * (w / 2), PKA308[1] + u[1] * (w / 2)], sc1 = [sp1[0] + n[0] * 62, sp1[1] + n[1] * 62], sc2 = [sp2[0] + n[0] * 62, sp2[1] + n[1] * 62];
            g += `<polygon points="${X(sp1)} ${X(sp2)} ${X(sc2)} ${X(sc1)}" fill="#fff"/>`; }   /* CAD-611：片側壁の戸袋は、間仕切りの半分の太さの細い帯で描く（翔伍の実図面の形） */
          g += `<line x1="${P(s1)[0]}" y1="${P(s1)[1]}" x2="${P(e1)[0]}" y2="${P(e1)[1]}" stroke="#3E4A57" stroke-width="3"/>`;
          g += `<line x1="${P(s2)[0]}" y1="${P(s2)[1]}" x2="${P(e2)[0]}" y2="${P(e2)[1]}" stroke="#3E4A57" stroke-width="3" stroke-dasharray="4 3"/>`;
          if (sa.tob581 === "both"){ const t1 = [s2[0] + n[0] * 16, s2[1] + n[1] * 16], t2 = [e2[0] + n[0] * 16, e2[1] + n[1] * 16], t3 = [s2[0] - n[0] * 16, s2[1] - n[1] * 16], t4 = [e2[0] - n[0] * 16, e2[1] - n[1] * 16];
            g += `<line x1="${P(t1)[0]}" y1="${P(t1)[1]}" x2="${P(t2)[0]}" y2="${P(t2)[1]}" stroke="#3E4A57" stroke-width="2"/><line x1="${P(t3)[0]}" y1="${P(t3)[1]}" x2="${P(t4)[0]}" y2="${P(t4)[1]}" stroke="#3E4A57" stroke-width="2"/>`; }   /* CAD-581：両側薄壁の時は、戸袋の両側の薄壁の内面を2線で描く（壁の面から約36mm内側。中央の破線が戸） */
          const E553 = k308.pk ? A : B, eA = [E553[0] - n[0] * 55, E553[1] - n[1] * 55], eB = [E553[0] + n[0] * 55, E553[1] + n[1] * 55];   /* CAD-611：戸袋の両端の横線はやめ、CAD-553の短線に戻す */   /* CAD-553：戸袋の遠い端の短線 */
          g += `<line x1="${P(eA)[0]}" y1="${P(eA)[1]}" x2="${P(eB)[0]}" y2="${P(eB)[1]}" stroke="#3E4A57" stroke-width="2"/>`;
          g += arrow553(90);   /* CAD-553：扉の脇に、戸袋の側を指す矢印 */
          const cc611 = [OA308[0] + u[0] * (w / 4), OA308[1] + u[1] * (w / 4)], cA611 = [cc611[0] - n[0] * 350, cc611[1] - n[1] * 350], cB611 = [cc611[0] + n[0] * 350, cc611[1] + n[1] * 350];   /* CAD-611：有効開口のセンター */
          g += `<line x1="${P(cA611)[0]}" y1="${P(cA611)[1]}" x2="${P(cB611)[0]}" y2="${P(cB611)[1]}" stroke="#3E4A57" stroke-width="1.6"/><circle cx="${P(cA611)[0]}" cy="${P(cA611)[1]}" r="4.5" fill="#fff" stroke="#3E4A57" stroke-width="1.6"/><circle cx="${P(cB611)[0]}" cy="${P(cB611)[1]}" r="4.5" fill="#fff" stroke="#3E4A57" stroke-width="1.6"/>`;   /* CAD-611：開口センターの線は両端に丸ドット（翔伍の実図面の形） */
          if (sa.glass && sa.cat === "室内ドア"){ const gm = (p1, p2) => { const q1 = [p1[0] + (p2[0] - p1[0]) * 0.22, p1[1] + (p2[1] - p1[1]) * 0.22], q2 = [p1[0] + (p2[0] - p1[0]) * 0.78, p1[1] + (p2[1] - p1[1]) * 0.78]; return `<line x1="${P(q1)[0]}" y1="${P(q1)[1]}" x2="${P(q2)[0]}" y2="${P(q2)[1]}" stroke="#7FB8DC" stroke-width="3.2" stroke-linecap="round"/>`; }; g += gm(s1, e1); }
        }
      } else {
        const s1 = [A[0] + n[0] * o1, A[1] + n[1] * o1], e1 = [s1[0] + u[0] * half, s1[1] + u[1] * half];
        g += `<line x1="${P(s1)[0]}" y1="${P(s1)[1]}" x2="${P(e1)[0]}" y2="${P(e1)[1]}" stroke="#3E4A57" stroke-width="3"/>`;
        if (ty === "chigai"){ const s2 = [B[0] + n[0] * o2, B[1] + n[1] * o2], e2 = [s2[0] - u[0] * half, s2[1] - u[1] * half]; g += `<line x1="${P(s2)[0]}" y1="${P(s2)[1]}" x2="${P(e2)[0]}" y2="${P(e2)[1]}" stroke="#3E4A57" stroke-width="3"/>`; }
        if (sa.glass && sa.cat === "室内ドア"){ const gm = (p1, p2) => { const q1 = [p1[0] + (p2[0] - p1[0]) * 0.22, p1[1] + (p2[1] - p1[1]) * 0.22], q2 = [p1[0] + (p2[0] - p1[0]) * 0.78, p1[1] + (p2[1] - p1[1]) * 0.78]; return `<line x1="${P(q1)[0]}" y1="${P(q1)[1]}" x2="${P(q2)[0]}" y2="${P(q2)[1]}" stroke="#7FB8DC" stroke-width="3.2" stroke-linecap="round"/>`; }; g += gm(s1, e1); if (ty === "chigai"){ const s2 = [B[0] + n[0] * o2, B[1] + n[1] * o2], e2 = [s2[0] - u[0] * half, s2[1] - u[1] * half]; g += gm(s2, e2); } }   /* CAD-283：引戸のガラス */
      }
    } else if (ty === "closet"){
      const k = sa.w > 1200 ? 4 : 2, d = w / k; let path = `M${X(A)}`;
      for (let j = 1; j <= k; j++){ const base = [A[0] + u[0] * d * j, A[1] + u[1] * d * j], peak = [A[0] + u[0] * d * (j - 0.5) + n[0] * d * 0.5, A[1] + u[1] * d * (j - 0.5) + n[1] * d * 0.5]; path += ` L${X(peak)} L${X(base)}`; }
      g += `<path d="${path}" fill="none" stroke="#3E4A57" stroke-width="1.6"/>`;
    } else if (sa.cat === "開口"){   /* CAD-476：建具の無い開口（階段の上り口など）は窓の水色を描かない。壁を抜いて、両端に壁の小口の線だけ */
      [A, B].forEach(E => { const e1 = P([E[0] + n[0] * 60, E[1] + n[1] * 60]), e2 = P([E[0] - n[0] * 60, E[1] - n[1] * 60]); g += `<line x1="${e1[0]}" y1="${e1[1]}" x2="${e2[0]}" y2="${e2[1]}" stroke="#1E293B" stroke-width="2"/>`; });
    } else {
      { const q = [[A[0] + n[0] * 45, A[1] + n[1] * 45], [B[0] + n[0] * 45, B[1] + n[1] * 45], [B[0] - n[0] * 45, B[1] - n[1] * 45], [A[0] - n[0] * 45, A[1] - n[1] * 45]];
        g += `<polygon points="${q.map(X).join(" ")}" fill="#5EEAD4" stroke="#0F766E" stroke-width="1.5"/><line x1="${P(A)[0]}" y1="${P(A)[1]}" x2="${P(B)[0]}" y2="${P(B)[1]}" stroke="#0F766E" stroke-width="1"/>`; }
    }
    const cm = P([(A[0] + B[0]) / 2 + n[0] * 140, (A[1] + B[1]) / 2 + n[1] * 140]);
    if (sel && sel.t === "o" && sel.i === i){ const cc = P([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]); h += `<circle class="selRingRev" cx="${cc[0]}" cy="${cc[1]}" r="${Math.max(16, w * sc * 0.7)}" fill="#FF00C8" fill-opacity=".08" stroke="#FF00C8" stroke-width="1.2" stroke-dasharray="4 3" pointer-events="none"/>`; if (Date.now() - flashAt < 2500){ h += pulseAt(cc); flashClear(); } }   /* CAD-590：薄い丸の囲みを復活（初期〜CAD-372 の形。CAD-373 で廃止された破線の丸だけを戻し、太い重ね描きのハローは戻さない。stroke が #FF00C8 のため #plan 内では CAD-551 の上書きで水色↔白の点滅になる。物の線・太さ・当たり判定は無変更） */
    h += sashBadge(P, A, B, n, i);
    const stt = sState(sa);
    if (stt === "ip"){ const o = 110, s1 = [A[0] + n[0] * o, A[1] + n[1] * o], e1 = [B[0] + n[0] * o, B[1] + n[1] * o]; g += `<line x1="${P(s1)[0]}" y1="${P(s1)[1]}" x2="${P(e1)[0]}" y2="${P(e1)[1]}" stroke="#0F766E" stroke-width="2.5"/>`; }
    h += `<g data-op="${i}" style="cursor:grab"${stt === "keep" ? ' opacity=".5"' : ""}>${g}${(() => { const d = ty === "door" ? w : 260, m0 = 120; const q = [[A[0] - n[0] * m0, A[1] - n[1] * m0], [B[0] - n[0] * m0, B[1] - n[1] * m0], [B[0] + n[0] * d, B[1] + n[1] * d], [A[0] + n[0] * d, A[1] + n[1] * d]]; return `<polygon points="${q.map(X).join(" ")}" fill="transparent"/>`; })()}<rect x="${Math.min(P(A)[0], P(B)[0]) - 6}" y="${Math.min(P(A)[1], P(B)[1]) - 6}" width="${Math.abs(P(B)[0] - P(A)[0]) + 12}" height="${Math.abs(P(B)[1] - P(A)[1]) + 12}" fill="transparent"/><text x="${cm[0]}" y="${cm[1] + 4}" text-anchor="middle" class="halo" style="font-size:9px;font-weight:700;fill:${SST[stt][1]}">${sa.w}${stt === "keep" ? " 既存" : stt === "ip" ? " 内窓" : stt === "fusuma" ? " 襖張替" : stt === "shoji" ? " 障子張替" : ""}</text></g>`;
  });
  // パーティション：天井まで行かないことが分かるように、白い破線を上に重ねる
  (S.parts2D || []).forEach(q => { const f292 = partForm292(q); if ((f292 === "koshi" || f292 === "tare") && pState(q) !== "remove"){ const a = P([q.x1, q.y1]), c = P([q.x2, q.y2]); h += `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#fff" stroke-width="2" stroke-dasharray="${f292 === "tare" ? "2 4" : "12 7"}" vector-effect="non-scaling-stroke" pointer-events="none"/>`; } });   /* CAD-292：腰壁＝白破線、垂れ壁＝白の点線 */
  // 部屋の名前・面積は、いちばん上に描く（間仕切りや建具に隠れないように）
  h += roomLabelsSvg(P, "all");
  if (HB.__peStage07) h += HB.__peStage07(P, sc);
  if (HB.__peStage14) h += HB.__peStage14(P, sc);
  return h;
}
function planPt(e){ const svg = $("plan"), pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; }
const toMM = q => { const T = HB.__planT; return [(q[0] - T.ox) / T.s, (q[1] - T.oy) / T.s]; };
let tool = null, undoStack = [], redoStack = [];
const TOOLS = [["part", "間仕切り"], ["door", "片開き"], ["hiki", "片引き"], ["chigai", "引違い"], ["tsuri", "上吊り"], ["closet", "クローゼット"], ["win", "窓・玄関"]];   /* CAD-253：ボタン名の統一に合わせてラベルも新しい名前に */
const TOOL_HINT0 = "ボタンを押してから、図の上の置きたい所をタップします。置いたあとに大きさ・位置を直せます。";
const TOOL_HINT = {free: "図をなぞると種類を当てます（線＝間仕切り、弧＝ドア、ギザギザ＝クローゼット）。", part: "置きたい所を<b>タップ</b>。壁から壁まで間仕切りが入ります。あとで縦横・長さ・位置を直せます。", door: "ドアを付けたい<b>壁の上をタップ</b>。", hiki: "引戸を付けたい<b>壁の上をタップ</b>。", chigai: "引違い戸を付けたい<b>壁の上をタップ</b>。", tsuri: "吊り戸（上吊り・床にレールなし）を付けたい<b>壁の上をタップ</b>。", closet: "クローゼットを付けたい<b>壁の上をタップ</b>。", win: "窓を付けたい<b>壁の上をタップ</b>。", genS: "玄関（シングル）を付けたい<b>壁の上をタップ</b>。", genO: "玄関（親子）を付けたい<b>壁の上をタップ</b>。", genK: "玄関（片引き戸）を付けたい<b>壁の上をタップ</b>。", genH: "玄関（引き戸2枚建）を付けたい<b>壁の上をタップ</b>。", genD: "勝手口ドアを付けたい<b>壁の上をタップ</b>。"};
function undoSnap(){ return JSON.stringify({tr: S.tare || [], p: S.parts2D || [], s: S.sashes, t: S.tatami || [], k: S.tenken || [], f: S.fx || [], e: S.edges, h: S.house, nw: S.noWall == null ? -1 : S.noWall, wl: S.wallLines || [], l: S.lights || [], z: S.zones || [], x: (S.extras || []).filter(e => e.zid), rm: S.rm1039 || [], so: S.soto1091 ? {o: S.soto1091, x: (S.extras || []).filter(e => e.soto1091)} : 0, kn: S.kan1140 || [], of: (Array.isArray(S.fl) && S.fl.length > 1) ? S.fl.map((f, i) => (i !== (S.fi || 0) && f && f.snap) ? (f.snap.fx || []) : null) : 0}); }   /* CAD-1153：ほかの階の S.fx も（吹き抜けの壁に貼ると、もう片方の階にも貼るため。戻すで両方戻る） */   /* CAD-1091：so＝外の工事（立体で選んだ面と、その追加の工事の行） */
function pushUndo(){ undoStack.push(undoSnap()); redoStack.length = 0; if (undoStack.length > 100) undoStack.shift();   /* CAD-259：戻す・進めるは100回まで（本人の決定） */ }
let sel = null, selStep = 10;
