/* ===== CAD-954（Opus）：壁の中（柱の幅・壁ボードの厚み）を壁ごとに持つ。内々の計算は全部ここを通す（二重計算をなくす）=====
   翔伍 12/07：内々＝芯々−柱−壁ボード厚×2（施工順に関係なく引く）。厚みが違う壁だけ、壁を押して［壁の中］で選ぶ。解体した時にその場で設定できるように。
   持ち方：外形の辺 S.edges[k].wn954・間仕切り S.parts2D[i].wn954 ＝ {p: 柱, b: ボード（0＝真壁）}。無い壁は家じゅう S.wn954、それも無ければ仕様（S.pil・S.gbW）。
   壁の面＝芯から 柱/2＋ボード。天井の下地は 天井先行＝柱/2、壁先行＝柱/2＋ボード。 */
function wnDef954(){ const h = S.wn954 || {}; let b = 12.5; try { b = gbParse(S.gbW)[1] || 12.5; } catch(e){} return {p: +h.p > 0 ? +h.p : (+S.pil || 105), b: h.b != null && +h.b >= 0 ? +h.b : b}; }
function wnOf954(o){ const d = wnDef954(), w = o && o.wn954; return {p: w && +w.p > 0 ? +w.p : d.p, b: w && w.b != null && +w.b >= 0 ? +w.b : d.b, own: !!w}; }
/* 内々に効く壁（外形の辺・普通の間仕切り。撤去・垂れ壁・腰壁は数えない）と、その壁の中 */
/* 1本の壁が2つ以上の部屋にまたがる時は、部屋の分だけ o.wn954r＝[{a, z, p, b}]（縦の壁は y、横の壁は x の範囲）で持ち、その範囲で壁を分けて返す */
function split954(w){
  const R = w.o && Array.isArray(w.o.wn954r) ? w.o.wn954r : null; if (!R || !R.length) return [w];
  const vt = Math.abs(w.x1 - w.x2) < 1, hz = Math.abs(w.y1 - w.y2) < 1; if (!vt && !hz) return [w];
  const a0 = vt ? Math.min(w.y1, w.y2) : Math.min(w.x1, w.x2), a1 = vt ? Math.max(w.y1, w.y2) : Math.max(w.x1, w.x2), c = [a0, a1], out = [];
  R.forEach(r => { [r.a, r.z].forEach(v => { if (v > a0 + .5 && v < a1 - .5) c.push(v); }); });
  c.sort((x, y) => x - y);
  for (let k = 0; k < c.length - 1; k++){ const s0 = c[k], s1 = c[k + 1]; if (s1 - s0 < 1) continue; const m = (s0 + s1) / 2, r = R.find(q => m > q.a && m < q.z);
    const sg = Object.assign({}, w, vt ? {y1: s0, y2: s1} : {x1: s0, x2: s1}); if (r){ sg.p = r.p; sg.b = r.b; sg.own = true; } out.push(sg); }
  return out.length ? out : [w];
}
function walls954(){
  const out = [], add = w => split954(w).forEach(x => out.push(x)); let P = []; try { P = pts(); } catch(e){}
  for (let k = 0; k < P.length; k++){ const a = P[k], c = P[(k + 1) % P.length]; add(Object.assign({t: "e", i: k, o: (S.edges || [])[k], x1: a[0], y1: a[1], x2: c[0], y2: c[1]}, wnOf954((S.edges || [])[k]))); }
  (S.parts2D || []).forEach((q, i) => { try { if (pState(q) === "remove") return; if (typeof partForm292 === "function" && partForm292(q) !== "full") return; } catch(e){} add(Object.assign({t: "p", i: i, o: q, x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2}, wnOf954(q))); });
  return out;
}
/* 線 at（縦の壁なら x、横の壁なら y）の上で、lo〜hi にかかる壁の中。無ければ家じゅうの設定 */
function wallOn954(vert, at, lo, hi, W){
  let best = null, ov = 50; (W || walls954()).forEach(w => {
    const v = Math.abs(w.x1 - w.x2) < 1, h = Math.abs(w.y1 - w.y2) < 1; if (vert ? !v : !h) return;
    if (Math.abs((vert ? w.x1 : w.y1) - at) > 1) return;
    const a0 = vert ? Math.min(w.y1, w.y2) : Math.min(w.x1, w.x2), a1 = vert ? Math.max(w.y1, w.y2) : Math.max(w.x1, w.x2), o = Math.min(a1, hi) - Math.max(a0, lo);
    if (o > ov){ ov = o; best = w; } });
  return best ? {p: best.p, b: best.b, own: best.own} : Object.assign(wnDef954(), {own: false});
}
/* 部屋の4辺（芯々の四角 cb）の壁の中 {l, r, t, b} */
function sides954(cb){ if (!cb) return null; const W = walls954(); return {l: wallOn954(true, cb.x0, cb.y0, cb.y1, W), r: wallOn954(true, cb.x1, cb.y0, cb.y1, W), t: wallOn954(false, cb.y0, cb.x0, cb.x1, W), b: wallOn954(false, cb.y1, cb.x0, cb.x1, W)}; }
/* 天井の下地の端（芯から柱面まで。壁先行はボード厚も）。sd が無ければ家じゅうの設定 */
function ceilCut954(sd, wallFirst){ const d = wnDef954(), f = q => (q || d).p / 2 + (wallFirst ? (q || d).b : 0), o = sd || {}; const r = {l: f(o.l), r: f(o.r), t: f(o.t), b: f(o.b)}; r.w = r.l + r.r; r.h = r.t + r.b; return r; }
/* 内々（壁の面から面）。cb＝芯々の四角 */
function uchi954(cb, sd){ sd = sd || sides954(cb); const f = q => q.p / 2 + q.b; return {w: cb.w - f(sd.l) - f(sd.r), h: cb.h - f(sd.t) - f(sd.b), sd: sd}; }
/* CAD-958（2-1）：巾木・回り縁を内々で拾う。部屋の芯々のまわりと内々のまわりの差（壁の中 CAD-954 の 柱/2＋ボード で縮む分）。
   角の数に関係なく、四角に縮めた差（芯々の四角 − 内々の四角）がそのまま部屋のまわりの差になる。取れない部屋は0（今のまま） */
function uchiDed958(m){ try { const cb = coreBB951(m), u = uchi954(cb), d = 2 * (cb.w + cb.h) - 2 * (u.w + u.h); return d > 0 && d < 3000 ? d : 0; } catch(e){ return 0; } }
/* CAD-1088（翔伍 12/12「天井高部屋ごとに違う時の設定しようがない」「座上げされてる部屋は自動で計算してあげてよ」）：
   座上げ（小上がり flAge・置き床 flOki）が部屋の床の8割以上を覆っている時、その高さ（FL+○○）を返す。部屋の中の床から天井までは、その分だけ低い。
   天井そのものの高さ（roomChOf・立体）は変えない（天井は家の床から測った高さのまま。床だけ上がる） */
function roomRaise1088(r){
  try {
    if (!r || !r.cells || !r.cells.length) return 0;
    const T = (S.tatami || []).filter(t => t && (t.kind === "flAge" || t.kind === "flOki")); if (!T.length) return 0;
    const R = roomsCalc(), st = R.st; let best = 0, bh = 0;
    T.forEach(t => { const rw = (t.raw && typeof t.raw === "object") ? t.raw : {}, dt = rw.det || {}, h = +(rw.h != null ? rw.h : dt.h) || (t.kind === "flAge" ? 300 : 100);
      const x0 = Math.min(t.x0, t.x1), x1 = Math.max(t.x0, t.x1), y0 = Math.min(t.y0, t.y1), y1 = Math.max(t.y0, t.y1); let n = 0;
      r.cells.forEach(c => { const x = R.b.x0 + ((c % R.NX) + 0.5) * st, y = R.b.y0 + (Math.floor(c / R.NX) + 0.5) * st; if (x > x0 && x < x1 && y > y0 && y < y1) n++; });
      if (n > best){ best = n; bh = h; } });
    return best >= r.cells.length * 0.8 && bh > 0 && bh < 1500 ? Math.round(bh) : 0;
  } catch(e){ return 0; }
}
/* CAD-1088：部屋ごとの高さ（決めた高さ・座上げ）で、壁の面積がどれだけ増減するか（㎡）。家全体の天井高 base で数えた見積に足す */
function wallDelta1088(base){
  try { return roomStats(base).reduce((a, m) => a + m.per * (Math.max(0, (roomChOf(m.r) || base) - (m.raise || 0)) - base) / 1e6, 0); } catch(e){ return 0; }
}
function roomStats(ch){
  /* ===== 段階2・画面7：roomStats（旧連鎖 blk24 → 本体 を畳み込み） =====
     実行順は元の連鎖通り：本体 → blk24 後段（戻り配列の各要素へ勾配の面積補正 cf と補正後の面積 ca を入れる）。
     後段は全局 roomFinOf と blk24 のトップレベル関数 slopeFactor（全局）だけを使うため原文 verbatim を取り込み、段の在否は blk24 の旧位置に立てる印 HB.__rsSeg24 で判定する（roomChOf の前段と共用。registry の95種には含めない HB 内部専用の印）。
     本体は戻り値 ms を返すため無名関数で受けて捕捉し、後段を施してから返す（元のラッパーが apply の戻りへ後段を施していた形と一致し、本体に早期 return があっても後段が走る）。本体が例外を投げれば後段は走らず伝播する点も元のまま。本体の文面は無変更。 */
  const ms = (function(ch){
  const R = roomsCalc(), st = R.st, polyA = areaMM() / 1e6, per0 = S.edges.reduce((a, e) => a + e.v, 0);
  const partLen = (S.parts2D || []).filter(q => pState(q) !== "remove").concat(zoneWallSegs()).reduce((a, q) => a + Math.hypot(q.x2 - q.x1, q.y2 - q.y1), 0);
  const ms = R.rooms.map(r => {
    let pr = 0; const xs = [], ys = [];
    r.cells.forEach(c => {
      const ci = c % R.NX, cj = (c - ci) / R.NX; xs.push(ci); ys.push(cj);
      [[ci + 1, cj], [ci - 1, cj], [ci, cj + 1], [ci, cj - 1]].forEach(([a, b]) => { if (a < 0 || b < 0 || a >= R.NX || b >= R.NY || R.comp[b * R.NX + a] !== r.cid) pr += st; });
    });
    const x0 = R.b.x0 + Math.min(...xs) * st, x1 = R.b.x0 + (Math.max(...xs) + 1) * st, y0 = R.b.y0 + Math.min(...ys) * st, y1 = R.b.y0 + (Math.max(...ys) + 1) * st;
    const e = roomFinOf(r) || {};
    return {r, cid: r.cid, area: r.area, per: pr, bb: {x0, x1, y0, y1, w: x1 - x0, h: y1 - y0}, f: e.f || S.rfFloor, rr: e.rr || null, wc: e.wc || null, cl: e.cl || null, w: e.w || S.rfWall, c: e.c || S.rfCeil, ft: e.t || "", tk: e.tk388 || "" /* CAD-1162：床の1画面で選んだ商品 */, wm: e.wm || "", cm: e.cm || "", cc: e.cc || "", mw: e.mw || "", open: 0, cut: 0, doors: 0, tat: 0, zcut: 0, wall: 0};
  });
  const sa = ms.reduce((a, m) => a + m.area, 0), sp = ms.reduce((a, m) => a + m.per, 0);
  const ka = sa > 0 ? polyA / sa : 1, kp = sp > 0 ? (per0 + 2 * partLen) / sp : 1;
  ms.forEach(m => { m.area *= ka; m.per *= kp; });
  const by = {}; ms.forEach(m => { by[m.cid] = m; });
  const atF = /室内ドア|クローゼット|玄関|勝手口|掃き出し/, dr = /室内ドア|クローゼット|玄関|勝手口/;
  let loose = 0;
  (S.sashes || []).forEach(sa2 => {
    const A = sa2.w * sa2.h * (sa2.n || 1) / 1e6, W = sa2.w * (sa2.n || 1);
    let key = -1;
    if (sa2.host) key = sa2.host.t === "p" ? 100 + sa2.host.i : sa2.host.i; else if (typeof sa2.wall === "number" && sa2.wall >= 0) key = sa2.wall;
    const ids = key >= 0 ? [...wallRoomIds(key)].filter(id => by[id]) : [];
    if (!ids.length){ loose += A; return; }
    ids.forEach(id => { by[id].open += A; if (atF.test(sa2.cat)) by[id].cut += W; if (dr.test(sa2.cat)) by[id].doors += W; });
  });
  if (loose > 0){ const sp2 = ms.reduce((a, m) => a + m.per, 0) || 1; ms.forEach(m => { m.open += loose * m.per / sp2; }); }
  (S.tatami || []).forEach(t => {
    ms.forEach(m => {
      let n = 0;
      m.r.cells.forEach(c => { const x = R.b.x0 + ((c % R.NX) + 0.5) * st, y = R.b.y0 + (Math.floor(c / R.NX) + 0.5) * st; if (x > t.x0 && x < t.x1 && y > t.y0 && y < t.y1) n++; });
      m.tat += n * st * st / 1e6 * ka;
    });
  });
  // CAD-192: 土間・浴室ゾーンの足元のうち床の記録と重なっていない部分を、部屋ごとに数える（畳と同じセル方式）
  // CAD-198: rf で床CF張替えが付いたトイレゾーンも同じ対象（zoneCutQ198）
  const dzs192 = (S.zones || []).filter(z => zoneCutQ198(z));
  if (dzs192.length) ms.forEach(m => {
    let n = 0;
    m.r.cells.forEach(c => { const x = R.b.x0 + ((c % R.NX) + 0.5) * st, y = R.b.y0 + (Math.floor(c / R.NX) + 0.5) * st;
      if (dzs192.some(z => x > z.x0 && x < z.x1 && y > z.y0 && y < z.y1) && !(S.tatami || []).some(t => x > t.x0 && x < t.x1 && y > t.y0 && y < t.y1)) n++; });
    m.zcut = n * st * st / 1e6 * ka;
  });
  ms.forEach(m => { m.raise = roomRaise1088(m.r); m.wall = Math.max(0, m.per * Math.max(0, (roomChOf(m.r) || ch) - m.raise) / 1e6 - m.open);   /* CAD-1088：座上げの部屋は、その分だけ壁が低い */ m.tat = Math.min(m.tat, m.area); m.zcut = Math.min(m.zcut || 0, Math.max(0, m.area - m.tat)); });
  return ms;
  })(ch);
  if (HB.__rsSeg24){
    ms.forEach(m => { const e = roomFinOf(m.r) || {}; m.cf = slopeFactor(e.sl, m.bb); m.ca = m.area * m.cf; });
  }
  return ms;
}
/* ---------- 仕様の画面：部屋ごとの設定の一覧 ---------- */
function drawRfRec(){
  const rec = {tatami: "tat", dobuki: "new", cf: "strip", wood: "fin"}[S.rfCur || "wood"];
  document.querySelectorAll("#rfFloor [data-rff]").forEach(b => { if (!b.dataset.l) b.dataset.l = b.textContent; b.textContent = b.dataset.l + (b.dataset.rff === rec ? "　★おすすめ" : ""); });
}
/* ---------- 仕様の画面：部屋の位置の小さな図（その部屋だけ青） ---------- */
function roomThumb(r, R){
  const P = pts(), b = bbox(), W = b.x1 - b.x0, H = b.y1 - b.y0; if (!(W > 0 && H > 0)) return "";
  const k = 64 / Math.max(W, H), w = Math.max(24, Math.round(W * k)), h = Math.max(24, Math.round(H * k));
  const rows = new Map(); r.cells.forEach(c => { const i = c % R.NX, j = (c - i) / R.NX; if (!rows.has(j)) rows.set(j, []); rows.get(j).push(i); });
  let rect = "";
  rows.forEach((is, j) => { is.sort((a, c2) => a - c2); let a0 = is[0], pv = is[0]; const fl = (i0, i1) => { rect += `<rect x="${R.b.x0 + i0 * R.st}" y="${R.b.y0 + j * R.st}" width="${(i1 - i0 + 1) * R.st}" height="${R.st + 1}"/>`; }; for (let t = 1; t < is.length; t++){ if (is[t] !== pv + 1){ fl(a0, pv); a0 = is[t]; } pv = is[t]; } fl(a0, pv); });
  const walls = (S.parts2D || []).filter(q => pState(q) !== "remove").map(q => `<line x1="${q.x1}" y1="${q.y1}" x2="${q.x2}" y2="${q.y2}" vector-effect="non-scaling-stroke"/>`).join("");
  return `<svg viewBox="${b.x0} ${b.y0} ${W} ${H}" width="${w}" height="${h}" style="flex:none;margin-right:10px" aria-hidden="true"><polygon points="${P.map(q => q.join(",")).join(" ")}" fill="#F3F5F8" stroke="#8A96A3" stroke-width="1.5" vector-effect="non-scaling-stroke"/><g fill="#2563B0" fill-opacity=".85">${rect}</g><g stroke="#8A96A3" stroke-width="1" fill="none">${walls}</g></svg>`;
}
function drawRfRooms(){
  const box = $("rfRooms"); if (!box) return;
  const escR = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  let R = null; try { R = RF() && S.edges ? roomsCalc() : null; } catch(e){ R = null; }
  if (!R || R.rooms.length < 2){ box.innerHTML = ""; if ($("rfRoomsHint")) $("rfRoomsHint").textContent = "間仕切りで部屋を分けると、部屋ごとに床・壁・天井を変えられます。"; return; }
  if ($("rfRoomsHint")) $("rfRoomsHint").textContent = "青い文字は、その部屋だけ全体と違う設定です。タップして直せます。";
  const lab = (k, v) => ((RF_OPT[k].find(o => o[0] === v) || [0, "—"])[1]).replace("（仕上げのみ）", "");
  const hi = (txt, on) => on ? `<span style="color:var(--ai);font-weight:800">${txt}</span>` : txt;
  box.innerHTML = R.rooms.map(r => {
    const e = roomFinOf(r) || {}, f = e.f || S.rfFloor, w = e.w || S.rfWall, c = e.c || S.rfCeil, t = e.t || S.flType || "floorFin", off = f === "none" && w === "none" && c === "none";
    const fl = e.rr && f !== "none" && window.RR959 ? "床 " + RR959.short(e) : f === "none" ? "床 工事なし" : `床 ${lab("f", f)}・${FT_LABEL[t] || ""}`;   /* CAD-959 */
    const wcs = window.WC1034 && (e.wc || e.cl) ? WC1034.short(e) : "";   /* CAD-1034 */
    return `<button class="set" type="button" data-rr="${r.cid}"><span style="display:flex;align-items:center;min-width:0">${roomThumb(r, R)}<span>${escR(roomLbl(r))}　${fmt(r.area, 1)}㎡<small>${hi(fl, !!(e.f || e.t))}${wcs ? "\u3000" + hi(wcs, true) : ""}　${hi("壁 " + ((w !== "none" && (e.wm || S.rfWallMat) && (e.wm || S.rfWallMat) !== "cloth") ? lab("wm", e.wm || S.rfWallMat) + (w === "board" ? "・ボード張替え" : "") : lab("w", w)), !!(e.w || e.wm))}　${hi("天井 " + ((c !== "none" && (e.cm || S.rfCeilMat) && (e.cm || S.rfCeilMat) !== "cloth") ? lab("cm", e.cm || S.rfCeilMat) + (c === "board" ? "・ボード張替え" : c === "frame" ? "・下地から" : "") : lab("c", c)), !!(e.c || e.cm))}${e.sl ? "\u3000" + hi("勾配天井 " + fmt(e.sl.lo) + "〜" + fmt(e.sl.hi), true) : e.ch ? "　" + hi("天井高 " + fmt(e.ch), true) : ""}</small></span></span><b style="color:${off ? "#C62828" : "var(--ai)"}">${off ? "工事なし" : "直す"}</b></button>`;
  }).join("");
  box.querySelectorAll("[data-rr]").forEach(b => b.onclick = () => { const r = roomsCalc().byCid[b.dataset.rr]; if (r) roomFinSheet(r); });
}
function roomFinSheet(r){
  if (!r) return;
  const get = () => roomFinOf(r) || {};
  const set = (k, v) => setM({[k]: v});
  const setM = (o, noPaint) => {   /* CAD-959：いくつかまとめて決める（3Dの床） */
    const R = roomsCalc();
    const at = e => { const i = Math.floor((e.p[0] - R.b.x0) / R.st), j = Math.floor((e.p[1] - R.b.y0) / R.st); return i >= 0 && j >= 0 && i < R.NX && j < R.NY && R.comp[j * R.NX + i] === r.cid; };
    const cur = Object.assign({}, get()); delete cur.p;
    Object.keys(o).forEach(k => { const v = o[k]; if (v) cur[k] = v; else delete cur[k]; });
    S.roomFin = (S.roomFin || []).filter(e => !at(e));
    if (cur.f || cur.w || cur.c || cur.t || cur.cur || cur.wm || cur.cm || cur.cc || cur.mw || cur.manual || cur.ch || cur.sl || cur.rr || cur.wc || cur.cl) S.roomFin.push(Object.assign({p: r.p.slice()}, cur));   // CAD-142: mw・manual も保存条件に足す（読側 roomFinOf と一致。検査1110 指摘8a）
    save(); drawPlan(); if (typeof drawRoom === "function") drawRoom(); if (typeof drawSpec === "function") try { drawSpec(); } catch(e){}
    if (!noPaint) paint();
  };
  const paint = () => {
    const g = get(), glob = {cur: S.rfCur || "wood", f: S.rfFloor, w: S.rfWall, c: S.rfCeil, cc: S.rfCeilCur || "board", t: S.flType || "floorFin", wm: S.rfWallMat || "cloth", cm: S.rfCeilMat || "cloth"};
    const nm = k => (RF_OPT[k].find(o => o[0] === glob[k]) || [0, ""])[1];
    const row = (k, title) => `<h3 style="font-size:14px;margin:10px 0 4px">${title}</h3><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${RF_OPT[k].map(([v, n]) => `<button type="button" class="btn sub" data-fk="${k}" data-fv="${v}" aria-pressed="${(g[k] || "") === v}" style="min-height:42px;font-size:14px;padding:0 4px;${(g[k] || "") === v ? "background:var(--ai);color:#fff" : ""}">${n}${v === "" ? `<br><small style="font-weight:600">（${nm(k)}）</small>` : ""}</button>`).join("")}</div>`;
    $("mbox").innerHTML = `<h3>${roomLbl(r)}の仕上げ　${fmt(r.area, 1)}㎡</h3><div class="row" style="margin:6px 0 4px"><button class="btn sub" id="rfNone" type="button" style="width:100%;min-height:46px;color:#C62828;border-color:#C62828">${g.f === "none" && g.w === "none" && g.c === "none" ? "工事ありに戻す" : "✕ この部屋は工事なし（図に赤いバッテン）"}</button></div><h3 style="font-size:14px;margin:10px 0 0">床</h3><div id="rr959h"></div>${(() => { const fk = window.RR959 && g.rr ? RR959.plan(g.rr, r.area) : null; return fk && (!fk.finNew || fk.finKind === "tatami") ? "" : row("t", "床の仕上げ材（種類）"); })()}${(() => { const std = !g.ch, on = c => c ? "background:var(--ai);color:#fff" : "", chip = (v, n) => `<button type="button" class="btn sub" data-chv="${v}" aria-pressed="${(g.ch || 0) === v}" style="min-height:42px;font-size:14px;padding:0 4px;${on((g.ch || 0) === v)}">${n}</button>`; return `<h3 style="font-size:14px;margin:10px 0 2px">天井の高さ（吹き抜けなど）</h3><p class="hint" style="margin:0 0 4px">吹き抜けの部屋だけ高くすると、この部屋の室内図とクロスの面積だけが変わります。</p><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px"><button type="button" class="btn sub" data-chv="0" aria-pressed="${std}" style="min-height:42px;font-size:14px;padding:0 4px;${on(std)}">全体と同じ<br><small style="font-weight:600">（${fmt(S.ch)}）</small></button>${chip(3600, "3,600")}${chip(4200, "4,200")}${chip(4800, "4,800")}${chip(5400, "5,400")}<button type="button" class="btn sub" data-chv="pad" aria-pressed="${g.ch && ![3600, 4200, 4800, 5400].includes(g.ch) ? "true" : "false"}" style="min-height:42px;font-size:14px;padding:0 4px;${on(g.ch && ![3600, 4200, 4800, 5400].includes(g.ch))}">${g.ch && ![3600, 4200, 4800, 5400].includes(g.ch) ? fmt(g.ch) : "ほか…"}</button></div>`; })()}${slopeHtml(g, r)}<h3 style="font-size:14px;margin:12px 0 0">壁・天井の中（押して選ぶ）</h3><div id="wc1034h"></div>${row("w", "壁")}${row("wm", "壁の仕上げ材")}${["diato", "shikkui", "juraku"].includes(g.wm || glob.wm) ? `<p class="hint" style="margin:2px 0 0">左官仕上げ（漆喰・珪藻土・聚楽）の単価は、ボード下地に塗る前提です。下地調整は「仕様」で付け外しできます。</p>` : ""}${row("c", "天井")}${row("cc", "今の天井")}${row("cm", "天井の仕上げ材")}${row("mw", "回り縁は新規に回しますか")}<h3 style="font-size:14px;margin:12px 0 4px">床の高さ（傾き）</h3><div id="lv1042h"></div><h3 style="font-size:14px;margin:12px 0 4px">写真・解体メモ</h3><div id="ph1038h"></div>${(() => { const os = roomsCalc().rooms.filter(o => o.cid !== r.cid); return os.length ? `<h3 style="font-size:14px;margin:10px 0 4px">他の部屋と同じにする</h3><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">${os.map(o => `<button type="button" class="btn sub" data-cp="${o.cid}" style="min-height:40px;font-size:13px;padding:0 2px">${roomLbl(o)}</button>`).join("")}</div>` : ""; })()}${window.WCAT828 ? WCAT828.row(r) : ""}<div class="row" style="margin-top:12px"><button class="btn pri" id="rfOk" type="button">閉じる</button></div>`;
    if (window.RR959) try { RR959.mount($("rr959h"), r, get, (rr, P) => { const g0 = get(), t0 = g0.t || "", f0 = g0.f || "", k0 = !!(window.RR959 && g0.rr && (RR959.plan(g0.rr, r.area).finNew && RR959.plan(g0.rr, r.area).finKind !== "tatami"));
      setM({rr: rr, f: P.f, cur: RR959.NOW2CUR[rr.now], t: rr.ft || ""}, true);
      if (t0 !== (rr.ft || "") || (f0 === "none") !== (P.f === "none") || k0 !== !!(P.finNew && P.finKind !== "tatami")) paint(); }); } catch(e9){ console.warn("RR959", e9); }   /* CAD-959：3Dで選ぶ床 */
    if (window.WC1034) try { WC1034.mount($("wc1034h"), r, get, setM, paint); } catch(e34){ console.warn("WC1034", e34); }   /* CAD-1034：壁・天井も押して選ぶ */
    if (window.KS1042) try { KS1042.lvMount($("lv1042h"), r); } catch(e42){}   /* CAD-1041：床の高さ（傾き） */
    if (window.PH1038) try { PH1038.mount($("ph1038h"), r); } catch(e38){ console.warn("PH1038", e38); }   /* CAD-1037：写真を図面に貼る・解体メモ */
    $("mbox").querySelectorAll("[data-fk]").forEach(b => b.onclick = () => set(b.dataset.fk, b.dataset.fv));
    $("mbox").querySelectorAll("[data-wc828]").forEach(b => b.onclick = () => WCAT828.pick(r, b.dataset.wc828, null, () => { $("modal").hidden = false; paint(); }));   /* CAD-828：壁・天井の商品（カタログ）。選び終わったらこの画面に戻る */
    $("mbox").querySelectorAll("[data-chv]").forEach(b => b.onclick = () => { const v = b.dataset.chv; if (v === "pad"){ $("modal").hidden = true; openPad({title: `${roomLbl(r)}の天井高`, sub: "吹き抜けなどの高さ（床から天井まで）", unit: "mm", value: g.ch || "", done: x => { if (x) set("ch", Math.max(1800, Math.min(9000, x))); }}); const tm = setInterval(() => { if ($("pad").hidden){ clearInterval(tm); $("modal").hidden = false; paint(); } }, 150); } else set("ch", +v || ""); });
    try { slopeBind(g, r, set, paint); } catch(er){}
    $("rfOk").onclick = () => { $("modal").hidden = true; };
const copyFrom = o => {
const R = roomsCalc(), src = Object.assign({}, roomFinOf(o) || {}); ["p", "auto", "manual", "ch", "sl"].forEach(k => delete src[k]); { const oc = (roomFinOf(r) || {}).ch; if (oc) src.ch = oc; const os = (roomFinOf(r) || {}).sl; if (os) src.sl = os; }
const at = e => { const i = Math.floor((e.p[0] - R.b.x0) / R.st), j = Math.floor((e.p[1] - R.b.y0) / R.st); return i >= 0 && j >= 0 && i < R.NX && j < R.NY && R.comp[j * R.NX + i] === r.cid; };
S.roomFin = (S.roomFin || []).filter(e => !at(e));
if (src.f || src.w || src.c || src.t || src.cur || src.wm || src.cm || src.cc || src.mw || src.ch || src.sl || src.rr || src.wc || src.cl) S.roomFin.push(Object.assign({p: r.p.slice()}, src));   // CAD-142: コピーでも cc・mw を落とさない else if (roomZoneKind(r) === "ub") S.roomFin.push({p: r.p.slice(), manual: true});
save(); drawPlan(); if (typeof drawRoom === "function") drawRoom(); if (typeof drawSpec === "function") try { drawSpec(); } catch(e){}
toast(`${roomLbl(o)}と同じにしました`); paint();
};
$("mbox").querySelectorAll("[data-cp]").forEach(b => b.onclick = () => { const o = roomsCalc().byCid[b.dataset.cp]; if (o) copyFrom(o); });

$("rfNone").onclick = () => { const off = g.f === "none" && g.w === "none" && g.c === "none"; ["f", "w", "c"].forEach(k => set(k, off ? "" : "none")); };
  };
  $("modal").hidden = false; paint();
}
function wallRoomIds(key){
  const ids = new Set(), p = pts(); let a, c;
  if (key >= 100){ const q = S.parts2D[key - 100]; if (!q) return ids; a = [q.x1, q.y1]; c = [q.x2, q.y2]; }
  else { a = p[key]; c = p[(key + 1) % p.length]; }
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], nx = -(c[1] - a[1]) / L, ny = (c[0] - a[0]) / L;
  // 壁の数か所、両側から少し離れた点で部屋を判定する（壁のすぐ際は仕切りに近いので避ける）
  const cnt = {};
  [0.1, 0.3, 0.5, 0.7, 0.9].forEach(t => [1, -1].forEach(sg => { const px0 = a[0] + (c[0] - a[0]) * t, py0 = a[1] + (c[1] - a[1]) * t; const r = roomAt(px0 + nx * sg * 150, py0 + ny * sg * 150); if (r) cnt[r.cid] = (cnt[r.cid] || 0) + 1; }));
  // 少ししか触れていない部屋（角をかすめただけ）は除く
  const mx2 = Math.max(0, ...Object.values(cnt));
  Object.keys(cnt).forEach(k => { if (cnt[k] >= 2 && cnt[k] >= 0.4 * mx2) ids.add(+k); });
  if (!ids.size) Object.keys(cnt).forEach(k => ids.add(+k));
  return ids;
}
function roomWallOK(key){ const sr = selRoom(); return !sr || wallRoomIds(key).has(sr.cid); }
function drawRoomBar(){
  const bar = $("roomBar"); if (!bar) return;
  const R = roomsCalc(), sr = selRoom();
  if (R.rooms.length < 2 && !sr){ bar.innerHTML = `<span class="hint" style="padding:4px 2px">部屋：1つ（間仕切りで区切ると部屋が分かれます）</span>`; return; }
  bar.innerHTML = `<button type="button" data-rm="all" aria-pressed="${!sr}">全部</button>` + R.rooms.map(r => `<button type="button" data-rm="${r.cid}" aria-pressed="${!!sr && sr.cid === r.cid}">${roomLbl(r)}　${fmt(r.area, 1)}㎡</button>`).join("");
  if (sr) bar.insertAdjacentHTML("beforeend", `<button type="button" data-nm="1" style="margin-left:auto">名前</button>${S.mode === "rf" ? `<button type="button" data-rf="1">仕上げ</button><button type="button" data-chh="1" style="${roomChOf(sr) ? "background:var(--ai);color:#fff;" : ""}">↕ 天井の高さ${roomChOf(sr) ? "（" + fmt(roomChOf(sr)) + "）" : ""}</button>` : ""}<button type="button" data-view="1">${elevOn() ? "立体で見る" : "4面で見る"}</button>${elevOn() ? "" : `<button type="button" data-fm="1">手前の壁：${S.frontMode === "hide" ? "消す" : "薄く"}</button>`}`);
  { let cn = document.getElementById("chNote"); const need = sr && !elevOn() && roomChOf(sr);
    if (need){ if (!cn){ cn = document.createElement("p"); cn.id = "chNote"; cn.className = "hint"; cn.style.cssText = "margin:4px 2px;background:#FFF8DC;border:1px solid #F0D27A;border-radius:8px;padding:6px 8px"; bar.after(cn); } cn.textContent = "立体の図は、全体の高さのままです。吹き抜けの高さは「4面で見る」で確認できます。"; }
    else if (cn) cn.remove(); }
  bar.querySelectorAll("[data-nm]").forEach(b => b.onclick = () => roomNameSheet(sr));
  bar.querySelectorAll("[data-rf]").forEach(b => b.onclick = () => roomFinSheet(sr));
  bar.querySelectorAll("[data-chh]").forEach(b => b.onclick = () => roomFinSheet(sr));
  bar.querySelectorAll("[data-view]").forEach(b => b.onclick = () => { S.roomView = elevOn() ? "iso" : "elev"; save(); drawRoom(); });
  bar.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { S.roomPt = b.dataset.rm === "all" ? null : R.byCid[+b.dataset.rm].p; save(); drawRoom(); });
  bar.querySelectorAll("[data-fm]").forEach(b => b.onclick = () => { S.frontMode = S.frontMode === "hide" ? "fade" : "hide"; save(); drawRoom(); });
}
function compassRoseSvg(P, sc){
  const b = bbox(), o = P([b.x0 - 900, b.y0 - 900]), d = northDeg() * Math.PI / 180, L = 520 * sc;
  const tip = [o[0] + Math.sin(d) * L, o[1] - Math.cos(d) * L], tail = [o[0] - Math.sin(d) * L * 0.6, o[1] + Math.cos(d) * L * 0.6];
  const fs = Math.max(12, 14 * sc * 3);
  return `<g pointer-events="none"><circle cx="${o[0]}" cy="${o[1]}" r="${L * 1.25}" fill="#fff" fill-opacity=".85" stroke="#C9D1DC" stroke-width="2"/>
    <line x1="${tail[0]}" y1="${tail[1]}" x2="${tip[0]}" y2="${tip[1]}" stroke="#1F2833" stroke-width="${Math.max(3, 40 * sc)}" stroke-linecap="round"/>
    <text x="${o[0] + Math.sin(d) * L * 1.5}" y="${o[1] - Math.cos(d) * L * 1.5 + fs / 3}" text-anchor="middle" style="font-size:${fs}px;font-weight:900;fill:#C62828">N</text></g>`;
}
/* ---------- 部屋の4面（その部屋の中から見た面を並べる）---------- */
// 4面表示がオンか（部屋を選んでいて、立体表示にしていない時）
const elevOn = () => !!selRoom() && S.roomView !== "iso";
// 部屋の中から見た4面（上・右・下・左＝図面の位置）。部屋の形から4辺を出し、その辺に重なる壁の部分だけを切り出す
function roomFaces(){
  /* ===== 段階1・周辺一本化：roomFaces（旧連鎖 blk75差し替え → 本体 を畳み込み） =====
     実行順は元の連鎖通り：本体 → 後段（blk75：部屋に接するのに既存の面に含まれない壁の区間を末尾に足す）。
     本体は早期 return（部屋なしで []）と末尾 return を持つため、本体の文面を1行も変えず無名関数として置き、
     戻り値を let faces で受けて後段へ渡す（calc・drawIso と同じ形）。後段の実体（extraFaces165）は blk75 の
     IIFE 局所関数のため、旧差し替え位置に HB.__roomFacesPost75 として登録だけ残してある（registry の94種には
     含めない HB 内部専用の口）。登録が無い間（blk75 評価前）の呼び出しでは後段が無かった元の姿と一致する。
     本体が例外を投げれば後段は走らずそのまま伝播する点も元の差し替え（apply は try の外）と同じ。 */
  let faces = (function(){
  const sr = selRoom(); if (!sr) return [];
  const R = roomsCalc(), xs = sr.cells.map(k => k % R.NX), ys = sr.cells.map(k => (k - k % R.NX) / R.NX);
  let X0 = R.b.x0 + Math.min(...xs) * R.st, X1 = R.b.x0 + (Math.max(...xs) + 1) * R.st, Y0 = R.b.y0 + Math.min(...ys) * R.st, Y1 = R.b.y0 + (Math.max(...ys) + 1) * R.st;
  const p = pts(), walls = [];
  p.forEach((a, i) => walls.push({k: i, a, c: p[(i + 1) % p.length]}));
  (S.parts2D || []).forEach((q, i) => { if (pState(q) !== "remove") walls.push({k: 100 + i, a: [q.x1, q.y1], c: [q.x2, q.y2]}); });
  const horiz = walls.filter(w => Math.abs(w.a[1] - w.c[1]) < 1).map(w => ({k: w.k, at: w.a[1], s0: Math.min(w.a[0], w.c[0]), s1: Math.max(w.a[0], w.c[0])}));
  const vert = walls.filter(w => Math.abs(w.a[0] - w.c[0]) < 1).map(w => ({k: w.k, at: w.a[0], s0: Math.min(w.a[1], w.c[1]), s1: Math.max(w.a[1], w.c[1])}));
  // 部屋の端を、すぐ外側にある壁の線に合わせる（間仕切りの厚みの分だけ部屋が小さく出るため）
  const snap = (list, v, lo, hi, out) => { let best = null; list.forEach(w => { if (Math.min(w.s1, hi) - Math.max(w.s0, lo) < 100) return; const d = (w.at - v) * out; if (d < -40 || d > 180) return; if (!best || Math.abs(w.at - v) < Math.abs(best.at - v)) best = w; }); return best ? best.at : v; };
  const nY0 = snap(horiz, Y0, X0, X1, -1), nY1 = snap(horiz, Y1, X0, X1, 1), nX0 = snap(vert, X0, Y0, Y1, -1), nX1 = snap(vert, X1, Y0, Y1, 1);
  X0 = nX0; X1 = nX1; Y0 = nY0; Y1 = nY1;
  const g = fxProj();
  const sides = [{n: [0, -1], list: horiz, at: Y0, lo: X0, hi: X1}, {n: [1, 0], list: vert, at: X1, lo: Y0, hi: Y1}, {n: [0, 1], list: horiz, at: Y1, lo: X0, hi: X1}, {n: [-1, 0], list: vert, at: X0, lo: Y0, hi: Y1}];
  const faces = sides.map(sd => {
    const r = [-sd.n[1], sd.n[0]], hz = sd.n[1] !== 0;        // r：壁に向かって立った時の右の向き
    const pr = q => q[0] * r[0] + q[1] * r[1];
    const e0 = hz ? [sd.lo, sd.at] : [sd.at, sd.lo], e1 = hz ? [sd.hi, sd.at] : [sd.at, sd.hi];
    const o = pr(e0) <= pr(e1) ? e0 : e1, po = pr(o);
    const pieces = sd.list.filter(w => Math.abs(w.at - sd.at) < 1 && Math.min(w.s1, sd.hi) - Math.max(w.s0, sd.lo) > 50).map(w => {
      const a0 = Math.max(w.s0, sd.lo), a1 = Math.min(w.s1, sd.hi), P0 = hz ? [a0, sd.at] : [sd.at, a0], P1 = hz ? [a1, sd.at] : [sd.at, a1];
      const x0 = pr(P0) - po, x1 = pr(P1) - po, fw = fxWall(g, w.k);
      // 間仕切りは、この部屋側の面（＋1／−1）。壁の向き（右へ進むか）も覚える
      const side = w.k >= 100 ? ((-sd.n[0] * -fw.uy + -sd.n[1] * fw.ux) >= 0 ? 1 : -1) : 0;
      return {k: w.k, x0: Math.min(x0, x1), x1: Math.max(x0, x1), H: fw.H, tp: fw.tp || 0, side, sgn: (fw.ux * r[0] + fw.uy * r[1]) >= 0 ? 1 : -1};
    });
    return {n: sd.n, r, o, len: sd.hi - sd.lo, name: posWord(sd.n), pieces};
  });
  const ord = ["上側", "右側", "下側", "左側"];
  return faces.sort((a, b) => ord.indexOf(a.name) - ord.indexOf(b.name));
  })();
  if (HB.__roomFacesPost75) faces = HB.__roomFacesPost75(faces);   /* 旧 blk75 後段 */
  if (HB.__roomFacesTrim189){ try { faces = HB.__roomFacesTrim189(faces); } catch(e){} }   /* CAD-189 後段：面のピースを部屋に接している区間だけに切り取る（実体は blk75 の IIFE 局所 trimFaces189 を HB 経由で登録。本線の包み直し＝本体の戻りへ try/catch で適用し結果を返す形を再現し、blk75 後段より後に走る） */
  return faces;
}
