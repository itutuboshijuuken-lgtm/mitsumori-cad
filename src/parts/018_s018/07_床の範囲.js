/* ===== CAD-187 B＋A（段階2・手順0で統合。診断 diag187-floor-strip.md）=====
   ゾーン種別表 ZT に無い種類（k）のゾーンは、描画（zoneSvg）では何も描かれない。
   その「描かれない物」が床の記録を切らない様にするための2点（187 では末尾ブロックの
   ラッパーだった物を、段階1で一本化した本体へ畳み込んだ）：
    B. fixAssign の間だけ種別不明ゾーンを S.zones から退避し、終わったら戻す。
       種別表にあるゾーンの優先・囲み優先（床-5）は無変更。
    A. cleanZones187：種別不明ゾーンのうち、見積の付随物（extras）に zid で
       結ばれていない物だけを除去する。呼び出しは loadProject の末尾（印つき）と
       起動直後（blk84 の末尾）。種別表にあるゾーンには一切触らない。 */
function zoneUnk187(z){ return !!z && !ZT[z.k]; }
function cleanZones187(){
  try {
    if (typeof S === "undefined" || !S || !Array.isArray(S.zones)) return 0;
    var ex = S.extras || [];
    var n0 = S.zones.length;
    S.zones = S.zones.filter(function(z){
      if (!zoneUnk187(z)) return true;
      var hasEx = ex.some(function(e){ return e && e.zid && z.id && e.zid === z.id; });
      return hasEx;
    });
    return n0 - S.zones.length;
  } catch(e){ return 0; }
}
HB.__cleanZones187 = cleanZones187;
/* ===== CAD-593（仮）：床の範囲を「壁で区切り、同室・同仕上げは1つにまとめる」 =====
   翔伍の実機指摘（2026-11-24）：「床、こんな事になるわけないのになってしまう」
   「こんな小分けにされてるのもおかしい」。床の範囲（S.tatami の四角）は、囲みが
   壁を越えたり、床を決めた後に間仕切りを足す・動かすと、壁をまたいだまま残った。
   逆に、重なりの引き算で細かく割れた同室・同仕上げの範囲は、辺がそろわないため
   mergeAssign では二度と1つに戻らなかった。
   直しは fixAssign（割り当ての整え役）と drawPlan の前段（間仕切りの追加・移動・
   削除は全て save→drawPlan で確定する）で、毎回同じ整え方をする事：
   (1) 間仕切り（撤去を除く）の線で床の範囲を割る。ギロチン分割で面積は変えない。
       壁の端が範囲の途中で止まる時は、端を回り込める側はそのまま残す。
       斜めの壁は mergeAssign の wallOn と同じく対象外。
   (2) 同じ部屋の中で、仕上げ（fk・st・za・h・fin・det・tk388）が同じで
       つながっている範囲は、四角の和集合を取り直して大きな四角に組み直す
       （小分けの解消）。部屋が違う・間に壁やゾーンがある範囲はまとめない。
       印（rm・ec）は混ざっていてもまとめるが、まとめた範囲の印は保護の
       強い方へそろえる（囲んだ範囲の保護 CAD-170/343 のため。見切りの境界＝
       出入口・開口や仕上げの切り替わりは、部屋と仕上げの組が違うので残る）。
   見積は範囲の面積の合計で数えるため、(1)(2)とも前後で金額は変わらない。 */
function splitFloorsAtWalls587(){
  if (!S || !Array.isArray(S.tatami) || !S.tatami.length) return false;
  const walls = (S.parts2D || []).filter(q => q && pState(q) !== "remove" && Math.hypot(q.x2 - q.x1, q.y2 - q.y1) >= 100);
  if (!walls.length) return false;
  let changed = false;
  let arr = S.tatami.slice();
  walls.forEach(q => {
    const vert = Math.abs(q.x1 - q.x2) < 1, horiz = Math.abs(q.y1 - q.y2) < 1;
    if (!vert && !horiz) return;
    const wc = vert ? q.x1 : q.y1;
    const wlo = vert ? Math.min(q.y1, q.y2) : Math.min(q.x1, q.x2);
    const whi = vert ? Math.max(q.y1, q.y2) : Math.max(q.x1, q.x2);
    const out = [];
    arr.forEach(r => {
      if (!r || !(r.x1 > r.x0) || !(r.y1 > r.y0)){ out.push(r); return; }
      const lo = vert ? r.x0 : r.y0, hi = vert ? r.x1 : r.y1;
      const plo = vert ? r.y0 : r.x0, phi = vert ? r.y1 : r.x1;
      if (!(wc > lo && wc < hi)){ out.push(r); return; }
      const sy0 = Math.max(plo, wlo), sy1 = Math.min(phi, whi);
      if (!(sy1 > sy0)){ out.push(r); return; }
      changed = true;
      const mk = (a0, a1, b0, b1) => vert ? cpRec141(r, {x0: a0, x1: a1, y0: b0, y1: b1}) : cpRec141(r, {x0: b0, x1: b1, y0: a0, y1: a1});
      const pieces = [mk(lo, wc, plo, phi), mk(wc, hi, sy0, sy1)];
      if (sy0 > plo) pieces.push(mk(wc, hi, plo, sy0));
      if (sy1 < phi) pieces.push(mk(wc, hi, sy1, phi));
      pieces.forEach((p, k) => { if (k > 0 && p.id) p.id = zid(); out.push(p); });
    });
    arr = out;
  });
  if (changed) S.tatami = arr;
  return changed;
}
function mergeFloorsInRoom587(){
  if (!S || !Array.isArray(S.tatami) || S.tatami.length < 2) return false;
  let R = null;
  try { R = roomsCalc(); } catch(e){ return false; }
  if (!R || !R.rooms || !R.rooms.length) return false;
  /* 印（rm・ec）はグループ分けには使わない（混ざっていても1つにまとめるのが
     本人の指示）。代わりに、まとめた範囲の印は保護が強い方へそろえる：
     ec（囲んだ範囲）はどれか1つでもあれば引き継ぎ、rm（部屋タップで
     置き換えてよい範囲）は全部が rm の時だけ残す（CAD-170/343 の保護を守る） */
  const keyOf = r => JSON.stringify([r.fk || "", r.st || "new", r.za ? 1 : 0, r.h || 0, r.fin || "", r.det || null, r.tk388 || ""]);
  /* レコードが1つの部屋だけに入っているか（内側の格子で見る。
     複数の部屋にまたがる物は組み直しの対象外にして、そのまま残す。
     端の1mmの点は壁際・外周際のブロックセルに当たって部屋が取れないため、
     端から60mm内側の格子で見る） */
  const roomOf = r => {
    let cid = null, seen = 0;
    for (let y = r.y0 + 60; y < r.y1; y += 100){
      for (let x = r.x0 + 60; x < r.x1; x += 100){
        const rm = roomAt(x, y); if (!rm) continue;
        seen++;
        if (cid === null) cid = rm.cid; else if (rm.cid !== cid) return null;
      }
    }
    return seen ? cid : null;
  };
  const groups = new Map();
  S.tatami.forEach((r, i) => {
    if (!r || !(r.x1 > r.x0) || !(r.y1 > r.y0)) return;
    /* 床の作り直し（2026-11-24）：囲んで決めた記録（ec）は合体の対象から外す。
       本人の確定仕様「囲んだ範囲は守る」に従い、囲んだ部分は同仕上げでも独立に残す
       （従来は ec が混ざると全体へ合体し、囲んだ記録と rm の印が消えていた）。 */
    if (r.ec) return;
    const cid = roomOf(r); if (cid === null) return;
    const k = cid + "|" + keyOf(r);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(i);
  });
  let changed = false;
  const drop = new Set(), add = [];
  const touch587 = (a, b) => {
    const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    return (ox >= -1 && oy > 1) || (oy >= -1 && ox > 1);
  };
  groups.forEach(idxs => {
    if (idxs.length < 2) return;
    /* つながっている物同士で集まりに分ける（離れた範囲は別の範囲のまま） */
    const pool = idxs.map(i => ({i, r: S.tatami[i]})), clusters = [];
    while (pool.length){
      const cl = [pool.shift()];
      let grew = true;
      while (grew){
        grew = false;
        for (let i = pool.length - 1; i >= 0; i--){
          if (cl.some(c => touch587(c.r, pool[i].r))){ cl.push(pool[i]); pool.splice(i, 1); grew = true; }
        }
      }
      clusters.push(cl);
    }
    clusters.forEach(cl => {
      if (cl.length < 2) return;
      const conn = cl.map(c => c.r);
    /* 和集合を、四角の辺だけの格子で取り直す（面積は厳密に同じ）。
       ただし壁の線の所では四角をまたがない（壁の端を回り込む形でも、
       組み直した四角が壁を越えない様に、壁のある帯・境目でランを切る） */
    const xs = [...new Set(conn.flatMap(r => [r.x0, r.x1]))].sort((a, b) => a - b);
    const ys = [...new Set(conn.flatMap(r => [r.y0, r.y1]))].sort((a, b) => a - b);
    const cov = (x0, y0, x1, y1) => conn.some(r => r.x0 <= x0 + 0.01 && r.x1 >= x1 - 0.01 && r.y0 <= y0 + 0.01 && r.y1 >= y1 - 0.01);
    const walls587 = (S.parts2D || []).filter(q => q && pState(q) !== "remove");
    const vBreak587 = (x, y0, y1) => walls587.some(q => Math.abs(q.x1 - q.x2) < 1 && Math.abs(q.x1 - x) < 1 && Math.max(Math.min(q.y1, q.y2), y0) < Math.min(Math.max(q.y1, q.y2), y1) - 1);
    const hBreak587 = (y, x0, x1) => walls587.some(q => Math.abs(q.y1 - q.y2) < 1 && Math.abs(q.y1 - y) < 1 && Math.max(Math.min(q.x1, q.x2), x0) < Math.min(Math.max(q.x1, q.x2), x1) - 1);
    const rowMap = {};
    for (let j = 0; j < ys.length - 1; j++){
      const runs = []; let s = -1;
      for (let i = 0; i < xs.length - 1; i++){
        const brk = i > 0 && vBreak587(xs[i], ys[j], ys[j + 1]);
        if (cov(xs[i], ys[j], xs[i + 1], ys[j + 1]) && !brk){ if (s < 0) s = i; }
        else { if (s >= 0){ runs.push([s, i - 1]); s = -1; } if (cov(xs[i], ys[j], xs[i + 1], ys[j + 1])) s = i; }
      }
      if (s >= 0) runs.push([s, xs.length - 2]);
      rowMap[j] = runs;
    }
    const cellRects = [], openR = {};
    Object.keys(rowMap).sort((a, b) => a - b).forEach(bj => {
      const j = +bj, seenK = {};
      rowMap[bj].forEach(([a, b2]) => {
        const key = a + "|" + b2; seenK[key] = 1;
        if (openR[key] && openR[key].j1 === j - 1 && !hBreak587(ys[j], xs[a], xs[b2 + 1])) openR[key].j1 = j;
        else { if (openR[key]) cellRects.push(openR[key]); openR[key] = {i0: a, i1: b2, j0: j, j1: j}; }
      });
      Object.keys(openR).forEach(key => { if (!seenK[key]){ cellRects.push(openR[key]); delete openR[key]; } });
    });
    Object.keys(openR).forEach(key => cellRects.push(openR[key]));
    const newRects = cellRects.map(c => ({x0: xs[c.i0], y0: ys[c.j0], x1: xs[c.i1 + 1], y1: ys[c.j1 + 1]}));
    /* 組み直しても形が変わらない組は、レコードを触らない（印や素性を守る） */
    const sigOf = list => list.map(r => [r.x0, r.y0, r.x1, r.y1].join(",")).sort().join(";");
    if (sigOf(newRects) === sigOf(conn)) return;
    changed = true;
    cl.forEach(c => drop.add(c.i));
    const anyEc587 = conn.some(r => r.ec), allRm587 = conn.every(r => r.rm);
    newRects.forEach((nr, k) => {
      const p = cpRec141(conn[0], nr);
      if (k > 0 && p.id) p.id = zid();
      if (anyEc587) p.ec = 1; else delete p.ec;
      if (allRm587) p.rm = 1; else delete p.rm;
      add.push(p);
    });
    });
  });
  if (changed){
    S.tatami = S.tatami.filter((r, i) => !drop.has(i)).concat(add);
  }
  return changed;
}
/* ===== CAD-1077（翔伍 12/11）：床の範囲のふちが壁の面（壁の厚みの中〜面から150）で止まっている時は、壁の芯まで届かせる =====
   立体の［床］で壁の面から面まで置くと、壁の芯から面までの細い帯に、選び替える前の古い床が残っていた。
   ふだんは壁に隠れて見えないが、ドアの所（壁の無い所）にだけ古い床が見え、見積にもその帯の面積が古い床で出ていた
   （綾羅木 12/08 の1階：和室のまわりの無垢板 0.46㎡、ホールの品番なしヘリンボーン 0.16㎡）。
   (1) 張る床（フローリング・CF・フロアタイル・畳など）の範囲は、近くの壁の芯まで広げ、広げた所にあった別の床を引く（あとに置いた物が勝つ）。
       見積の床はもともと壁の芯で数えている（部屋の床・延床）ので、それにそろう。畳は芯で 2730×1820＝ちょうど3帖になる。
   (2) 土間・小上がり・置き床（高さのある範囲）は動かさない（基礎・框の拾いは CAD-1075 で面まで描いた土間に合わせてある）。
       そのふちと壁の芯の間に残った古い床は、となりの今の床（その帯につながっている張る床）にそろえる。立体では土間の高さで隠れる（CAD-897）。
   「近く」＝壁の芯から 厚みの半分＋150 まで（CAD-897 と同じ。幅150より細い床は実際には無い）。その線の8割以上に壁がある時だけ。
   浴室・トイレ・土間のゾーンと、土間・小上がりの範囲にかかる向きには広げない。
   これで床の変わり目は壁の芯＝開き戸・引違い・折れ戸の扉の真下になる（翔伍「見切を扉が走る真下に持っていくのが1番キレイな収まり」）。 */
function snapFloorsToWalls1077(){
  if (!S || !Array.isArray(S.tatami) || !S.tatami.length) return false;
  const W = [];   /* [縦の線か, 芯, 端0, 端1, 届かせる離れ] */
  const addW = (x1, y1, x2, y2, half) => {
    if (Math.abs(x1 - x2) < 1 && Math.abs(y2 - y1) >= 100) W.push([1, x1, Math.min(y1, y2), Math.max(y1, y2), half + 150]);
    else if (Math.abs(y1 - y2) < 1 && Math.abs(x2 - x1) >= 100) W.push([0, y1, Math.min(x1, x2), Math.max(x1, x2), half + 150]);
  };
  (S.parts2D || []).forEach(q => { if (q && !q.fl2 && [q.x1, q.y1, q.x2, q.y2].every(Number.isFinite) && !(typeof pState === "function" && pState(q) === "remove")) addW(q.x1, q.y1, q.x2, q.y2, 60); });
  try { const P = pts(); if (P && P.length >= 3) P.forEach((p, i) => { const n = P[(i + 1) % P.length]; addW(p[0], p[1], n[0], n[1], 75); }); } catch(e){}
  if (!W.length) return false;
  const cover = (vt, c, a0, a1) => {   /* 線 c の上で、[a0, a1] のうち壁のある長さ */
    const sg = W.filter(w => w[0] === vt && Math.abs(w[1] - c) <= 1).map(w => [Math.max(a0, w[2]), Math.min(a1, w[3])]).filter(s => s[1] > s[0]).sort((p, q) => p[0] - q[0]);
    let L = 0, e = a0; sg.forEach(s => { const s0 = Math.max(s[0], e); if (s[1] > s0){ L += s[1] - s0; e = s[1]; } }); return L;
  };
  const target = (vt, v, dir, a0, a1) => {   /* ふち v から外へ（dir）一番近い壁の芯。無ければ null */
    let best = null, bd = Infinity;
    W.forEach(w => { if (w[0] !== vt) return; const d = (w[1] - v) * dir; if (d < .5 || d > w[4] || d >= bd) return; if (cover(vt, w[1], a0, a1) >= (a1 - a0) * .8){ best = w[1]; bd = d; } });
    return best;
  };
  const prot = r => r.fk === "flDoma" || r.fk === "flAge" || r.fk === "flOki" || !!r.h || !!r.za;
  const ok = r => r && r.x1 > r.x0 && r.y1 > r.y0;
  const hit = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 1 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 1;
  const ONE = ["mk", "mkLen", "cut781"];   /* 1つの範囲に1回だけ数える物（見切り・角の加工）は、いちばん大きい切れに残す */
  const cutRec = (r, b, keepIn) => {   /* r から四角 b を引いた残り（keepIn＝重なった所も別の切れで返す。印 mg1077） */
    if (!ok(r) || !hit(r, b)) return [r];
    const ix0 = Math.max(r.x0, b.x0), ix1 = Math.min(r.x1, b.x1), iy0 = Math.max(r.y0, b.y0), iy1 = Math.min(r.y1, b.y1), o = [];
    if (iy0 > r.y0 + .5) o.push({x0: r.x0, y0: r.y0, x1: r.x1, y1: iy0});
    if (iy1 < r.y1 - .5) o.push({x0: r.x0, y0: iy1, x1: r.x1, y1: r.y1});
    if (ix0 > r.x0 + .5) o.push({x0: r.x0, y0: iy0, x1: ix0, y1: iy1});
    if (ix1 < r.x1 - .5) o.push({x0: ix1, y0: iy0, x1: r.x1, y1: iy1});
    if (keepIn) o.push({x0: ix0, y0: iy0, x1: ix1, y1: iy1, mg1077: 1});
    if (!o.length) return [];
    let big = 0; o.forEach((p, k) => { if ((p.x1 - p.x0) * (p.y1 - p.y0) > (o[big].x1 - o[big].x0) * (o[big].y1 - o[big].y0)) big = k; });
    return o.map((p, k) => { const q = cpRec141(r, p); if (k > 0){ if (q.id) q.id = zid(); delete q.nid; } if (k !== big) ONE.forEach(f => { delete q[f]; }); delete q._a; return q; });
  };
  const Z = (S.zones || []).filter(z => { try { return typeof zoneCutQ198 === "function" && zoneCutQ198(z) && ok(z); } catch(e){ return false; } });
  let arr = S.tatami.slice(), ch = false;
  /* (1) 張る床・畳を壁の芯まで */
  S.tatami.slice().forEach(r => {
    if (!ok(r) || prot(r) || arr.indexOf(r) < 0) return;
    const n = {x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1}, B = Z.concat(arr.filter(o => o !== r && ok(o) && prot(o)));
    const tryEdge = (key, vt, dir, a0, a1) => { const t = target(vt, r[key], dir, a0, a1); if (t === null) return; const s = {x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1}; s[key] = t; if (B.some(z => hit(z, s) && !hit(z, r))) return; n[key] = t; };
    tryEdge("x0", 1, -1, r.y0, r.y1); tryEdge("x1", 1, 1, r.y0, r.y1); tryEdge("y0", 0, -1, r.x0, r.x1); tryEdge("y1", 0, 1, r.x0, r.x1);
    if (n.x0 === r.x0 && n.x1 === r.x1 && n.y0 === r.y0 && n.y1 === r.y1) return;
    if (B.some(z => hit(z, n) && !hit(z, r))) return;   /* 角の所で浴室・土間にかかる時は広げない */
    Object.assign(r, n); delete r._a; ch = true;
    arr = arr.flatMap(o => o === r ? [o] : cutRec(o, n));
  });
  /* (2) 土間・小上がりのふちと壁の芯の間に残った古い床を、となりの今の床にそろえる */
  let mg = false;
  arr.filter(p => ok(p) && prot(p)).forEach(p => {
    [[1, "x0", -1, p.y0, p.y1], [1, "x1", 1, p.y0, p.y1], [0, "y0", -1, p.x0, p.x1], [0, "y1", 1, p.x0, p.x1]].forEach(e => {
      const t = target(e[0], p[e[1]], e[2], e[3], e[4]); if (t === null) return;
      const v = p[e[1]], m = e[0] ? {x0: Math.min(v, t), x1: Math.max(v, t), y0: e[3], y1: e[4]} : {x0: e[3], x1: e[4], y0: Math.min(v, t), y1: Math.max(v, t)};
      arr = arr.flatMap(o => { if (o === p || prot(o) || o.mg1077 || !hit(o, m)) return [o]; mg = true; if (o.x0 >= m.x0 - .5 && o.x1 <= m.x1 + .5 && o.y0 >= m.y0 - .5 && o.y1 <= m.y1 + .5){ o.mg1077 = 1; return [o]; } return cutRec(o, m, true); });
    });
  });
  if (mg){
    const SPEC = ["fk", "st", "tk388", "pat888", "det", "fin"], key = r => JSON.stringify(SPEC.map(f => r[f] === undefined ? null : r[f]));
    const touch = (a, b) => { const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); return (Math.abs(ox) <= 1 && oy > 1) ? oy : (Math.abs(oy) <= 1 && ox > 1) ? ox : 0; };
    for (let it = 0; it < 6; it++){
      let moved = false;
      arr.forEach(q => {
        if (!q.mg1077) return;
        let best = null, bl = 0;
        arr.forEach(o => { if (o === q || !ok(o) || prot(o) || !o.fk || o.fk === "tatami" || (o.mg1077 && !o.sp1077)) return; const l = touch(q, o); if (l > bl){ bl = l; best = o; } });
        if (!best) return;
        if (key(q) !== key(best)){ SPEC.forEach(f => { if (best[f] === undefined) delete q[f]; else q[f] = f === "det" ? JSON.parse(JSON.stringify(best[f])) : best[f]; }); ch = true; }
        q.sp1077 = 1; moved = true;
      });
      arr.forEach(q => { if (q.sp1077){ delete q.mg1077; delete q.sp1077; } });
      if (!moved) break;
    }
    arr.forEach(q => { delete q.mg1077; delete q.sp1077; });
  }
  if (ch || mg) S.tatami = arr.filter(r => !ok(r) || (r.x1 - r.x0 >= 1 && r.y1 - r.y0 >= 1));
  return ch;
}
HB.__snapFloors1077 = snapFloorsToWalls1077;
/* ===== CAD-1111（翔伍 12/14「凡例にヘリンボーンが出るということはどこかに使われてる。ありえない収まりか、2重になってる」「そこそこ大きくてもちゃんとせんと。デタラメにつくるな」） =====
   見えていない床（図面では見えないのに、見積・凡例・立体には入っている床）を、アプリが自分で見つけて直す。
   綾羅木の1階で実際にあった物：階段の下のヘリンボーン 3.3㎡（LDKをトンで張り替えても、囲んで置いた床として守られて残り、階段の絵に隠れていた）、
   玄関の土間のまわり・壁の中の幅60〜75の古いヘリンボーン（約0.5㎡）。
   図面を描くたび（床を置いた時も fixAssign→ここ）に、全部の階を見る（今の階は S、ほかの階は S.fl[i].snap。階段と床の四角だけで決めるので、壁や部屋は読まない）。
   (1) 重なり：あとに置いた物が勝つ（fixAssign と同じ決まり）。下に隠れた分を外す。
   (2) 階段の下：段の下は階段の絵で隠れて見えない。床は置けない（外す）。階段下を物入・トイレにした階段（o.ub）と、撤去する階段の下は残す。
       2階より上は、下の階の階段の上＝階段の穴。床は置けない（外す）。
   (3) 細い切れ（幅150未満）：実際には無い床（壁の中・土間のふちに残った古い床）。となりの張る床（いちばん長く接している物）にそろえる。
       となりに張る床が無ければ外す。土間・小上がり・置き床（高さのある範囲）は触らない。
   外した・そろえた所は、画面の上に理由と一緒に短く出す。外した所の見積は、今まで通り「標準の床」で数える。 */
function stairRects1108(tenken, kind, all){   /* kind＝"under"（この階の階段の下）／"hole"（下の階の階段＝穴）。all＝階段下を使う階段も入れる（凡例の見え方用） */
  return (Array.isArray(tenken) ? tenken : []).filter(o => o && o.k === "stair" && Number.isFinite(o.x) && Number.isFinite(o.y) && o.state !== "remove" && (all || kind === "hole" || !o.ub))
    .map(o => { const e = tkExt(o); return {x0: o.x - e[0], y0: o.y - e[1], x1: o.x + e[0], y1: o.y + e[1], t: kind}; })
    .filter(r => r.x1 - r.x0 > 1 && r.y1 - r.y0 > 1);
}
function floorData1108(i){
  if (!Array.isArray(S.fl) || !S.fl.length) return i === 0 ? S : null;
  if (i === (S.fi || 0)) return S;
  const f = S.fl[i]; return f && f.snap ? f.snap : null;
}
function hideRects1108(i, all){   /* その階で、床が図面で見えない所 */
  const me = floorData1108(i), dn = i > 0 ? floorData1108(i - 1) : null;
  return stairRects1108(me && me.tenken, "under", all).concat(dn ? stairRects1108(dn.tenken, "hole", all) : []);
}
window.HIDE1108 = function(i, all){ try { return hideRects1108(Number.isFinite(i) ? i : (S.fi || 0), !!all).map(r => ({x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, t: r.t})); } catch(e){ return []; } };
function cleanFloors1108(list, hides, rep){
  const ok = r => r && Number.isFinite(r.x0) && Number.isFinite(r.y0) && Number.isFinite(r.x1) && Number.isFinite(r.y1) && r.x1 > r.x0 && r.y1 > r.y0;
  const prot = r => r.fk === "flDoma" || r.fk === "flAge" || r.fk === "flOki" || !!r.h || !!r.za;
  const A = r => (r.x1 - r.x0) * (r.y1 - r.y0) / 1e6;
  const hit = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > .5 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > .5;
  const fkOf = r => r.fk || "tatami";
  const ONE = ["mk", "mkLen", "cut781"];   /* 1つの範囲に1回だけ数える物（見切り・角の加工）は、いちばん大きい切れに残す */
  const cut = (r, b) => {   /* r から四角 b を引いた残り（細い切れも捨てずに返す。細い切れは (3) でとなりにそろえる） */
    if (!hit(r, b)) return [r];
    const ix0 = Math.max(r.x0, b.x0), ix1 = Math.min(r.x1, b.x1), iy0 = Math.max(r.y0, b.y0), iy1 = Math.min(r.y1, b.y1), o = [];
    if (iy0 > r.y0 + .5) o.push({x0: r.x0, y0: r.y0, x1: r.x1, y1: iy0});
    if (iy1 < r.y1 - .5) o.push({x0: r.x0, y0: iy1, x1: r.x1, y1: r.y1});
    if (ix0 > r.x0 + .5) o.push({x0: r.x0, y0: iy0, x1: ix0, y1: iy1});
    if (ix1 < r.x1 - .5) o.push({x0: ix1, y0: iy0, x1: r.x1, y1: iy1});
    if (!o.length) return [];
    let big = 0; o.forEach((p, k) => { if (A(p) > A(o[big])) big = k; });
    return o.map((p, k) => { const q = cpRec141(r, p); if (k > 0){ if (q.id) q.id = zid(); delete q.nid; } if (k !== big) ONE.forEach(f => { delete q[f]; }); delete q._a; return q; });
  };
  const add = (why, fk, a) => { if (a > 1e-6) rep.push({why: why, fk: fk, a: a}); };
  /* (1) 重なり：うしろ（あとに置いた物）から見て、先に置いた物の隠れた分を外す */
  let res = [];
  const win = [];
  for (let i = list.length - 1; i >= 0; i--){
    const r = list[i]; if (!ok(r)){ res.unshift(r); continue; }
    let ps = [r];
    win.forEach(w => { ps = ps.flatMap(p => cut(p, w)); });
    add("over", fkOf(r), A(r) - ps.reduce((s, p) => s + A(p), 0));
    ps.forEach(p => win.push(p)); res = ps.concat(res);
  }
  /* (2) 階段の下・階段の穴 */
  (hides || []).forEach(h => {
    res = res.flatMap(r => { if (!ok(r) || prot(r) || !hit(r, h)) return [r]; const ps = cut(r, h); add(h.t, fkOf(r), A(r) - ps.reduce((s, p) => s + A(p), 0)); return ps; });
  });
  /* (3) 細い切れ（幅150未満）を、となりの張る床にそろえる（となりがそろった細い切れでもよい。角の小さい切れまで順につながる） */
  const thin = r => ok(r) && !prot(r) && Math.min(r.x1 - r.x0, r.y1 - r.y0) < 150;
  const host = r => ok(r) && !prot(r) && !!r.fk && r.fk !== "tatami" && !thin(r);
  const touch = (a, b) => { const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); return (Math.abs(ox) <= 1 && oy > 1) ? oy : (Math.abs(oy) <= 1 && ox > 1) ? ox : 0; };
  const FIN = ["fk", "st", "tk388", "pat888", "det", "fin"], MARK = ["rm", "ec"];
  const sig = (r, F) => JSON.stringify(F.map(f => r[f] === undefined ? null : r[f]));
  let pend = res.filter(thin);
  const done = new Set();
  for (let it = 0; it < 12 && pend.length; it++){
    const can = res.filter(o => host(o) || done.has(o)), next = [], now = [];
    pend.forEach(q => {
      let best = null, bl = 0;
      can.forEach(o => { if (o === q) return; const l = touch(q, o); if (l > bl){ bl = l; best = o; } });
      if (!best){ next.push(q); return; }
      if (sig(q, FIN) !== sig(best, FIN)) add("thin", fkOf(q), A(q));
      FIN.concat(MARK).forEach(f => { if (best[f] === undefined) delete q[f]; else q[f] = f === "det" ? JSON.parse(JSON.stringify(best[f])) : best[f]; });
      now.push(q);
    });
    now.forEach(q => done.add(q));
    if (!now.length) break;
    pend = next;
  }
  if (pend.length){ pend.forEach(q => add("thinX", fkOf(q), A(q))); res = res.filter(r => pend.indexOf(r) < 0); }
  return res;
}
function hiddenFloors1108(){
  const rep = [];
  if (typeof S === "undefined" || !S) return rep;
  const n = Array.isArray(S.fl) && S.fl.length ? S.fl.length : 1;
  for (let i = 0; i < n; i++){
    const D = floorData1108(i); if (!D || !Array.isArray(D.tatami) || !D.tatami.length) continue;
    const before = JSON.stringify(D.tatami), r1 = [];
    const res = cleanFloors1108(D.tatami, hideRects1108(i, false), r1);   /* 触らなかった記録は同じ物のまま（開いている画面の記録を切らない） */
    if (JSON.stringify(res) === before) continue;
    D.tatami = res; rep.changed = true;
    r1.forEach(x => { x.fi = i; rep.push(x); });
  }
  return rep;
}
HB.__hidden1108 = hiddenFloors1108;
/* ===== CAD-1112（翔伍 12/14「（階段の下に床は）貼りません。でも床合板はあるよ」「2階もなおさないと」） =====
   見積の「標準の床」（延床から、床の範囲・浴室・土間を引いた残り）を、階ごとに正しく数える。
   (a) 階段の下（階段下を物入・トイレにした階段・撤去する階段は除く）と、2階の階段の穴は、仕上げの床を数えない。床合板は今まで通り数える（階段の下は張る・穴は張らない）。
   (b) 外周が同じ2階建（2階を1階にまとめて数える計算＝__pure765）でも、2階で選んだ床の範囲（張る床・畳・座上げ）を見積に入れ、標準の床からその分を引く。
       前は2階の床の範囲を読んでいなかったので、2階は全部「標準の床」で数えていた（綾羅木：2階の部屋をヘリンボーンにしても見積が変わらなかった）。
       2階の浴室・土間も、2階の床の範囲と重ねて引く（前は1階の床の範囲と重ねて引いていたので、2階の浴室の足元が標準の床に残ることがあった）。
   階ごとの見積（12_見積の階ごとの回し）では __fl1111＝{i, below}（その階の番号と、下の階のデータ）が入る。 */
const area1111 = rs => (rs || []).reduce((a, r) => a + (r && r.x1 > r.x0 && r.y1 > r.y0 ? (r.x1 - r.x0) * (r.y1 - r.y0) : 0), 0) / 1e6;
const sub1111 = (a, r) => { const ix0 = Math.max(a.x0, r.x0), ix1 = Math.min(a.x1, r.x1), iy0 = Math.max(a.y0, r.y0), iy1 = Math.min(a.y1, r.y1); if (ix0 >= ix1 || iy0 >= iy1) return [a]; const o = [];
  if (iy0 > a.y0) o.push({x0: a.x0, y0: a.y0, x1: a.x1, y1: iy0}); if (iy1 < a.y1) o.push({x0: a.x0, y0: iy1, x1: a.x1, y1: a.y1});
  if (ix0 > a.x0) o.push({x0: a.x0, y0: iy0, x1: ix0, y1: iy1}); if (ix1 < a.x1) o.push({x0: ix1, y0: iy0, x1: a.x1, y1: iy1}); return o; };
const union1111 = rs => { let ps = []; (rs || []).forEach(h => { if (!(h && h.x1 > h.x0 && h.y1 > h.y0)) return; let q = [{x0: h.x0, y0: h.y0, x1: h.x1, y1: h.y1}]; ps.forEach(o => { q = q.flatMap(x => sub1111(x, o)); }); ps = ps.concat(q); }); return ps; };
const minus1111 = (ps, rs) => { (rs || []).forEach(r => { if (r && r.x1 > r.x0 && r.y1 > r.y0) ps = ps.flatMap(x => sub1111(x, r)); }); return ps; };
const cutZones1111 = zs => (zs || []).filter(z => zoneCutQ198(z) && z.x1 - z.x0 >= 100 && z.y1 - z.y0 >= 100);
function zoneCutOf1111(zones, recs){   /* zoneFinCut と同じ（浴室・土間の足元−床の範囲と重なる所）を、渡した階のデータで */
  return area1111(minus1111(union1111(cutZones1111(zones)), recs));
}
function hideCut1111(hides, recs, zones){   /* 階段の下・穴のうち、床の範囲にも浴室・土間にも入っていない所（そこは標準の床に入っている） */
  return area1111(minus1111(minus1111(union1111(hides), recs), cutZones1111(zones)));
}
function hideFin1111(bb){   /* 今読み込まれている階の、階段の下＋穴（bb＝部屋の外形の四角で切る時） */
  try {
    const F = window.__fl1111, below = F ? F.below : null;
    let hs = stairRects1108(S.tenken, "under", false).concat(below ? stairRects1108(below.tenken, "hole", false) : []);
    if (bb) hs = hs.map(h => ({x0: Math.max(h.x0, bb.x0), y0: Math.max(h.y0, bb.y0), x1: Math.min(h.x1, bb.x1), y1: Math.min(h.y1, bb.y1)})).filter(h => h.x1 > h.x0 && h.y1 > h.y0);
    return hs.length ? hideCut1111(hs, S.tatami, S.zones) : 0;
  } catch(e){ return 0; }
}
function finCut1111(){   /* 標準の床（延床）から引く量の合計：床の範囲＋浴室・土間＋階段の下・穴 */
  const Q = window.__pure765;
  if (Q && Q.a && Q.b){
    try {
      const st = Q.a.tenken;
      return area1111(Q.a.tatami) + zoneCutOf1111(Q.a.zones, Q.a.tatami) + hideCut1111(stairRects1108(st, "under", false), Q.a.tatami, Q.a.zones)
           + upCut1111();
    } catch(e){ console.warn("CAD-1112 finCut", e); }
  }
  return tatArea() + zoneFinCut() + hideFin1111();
}
function upCut1111(){   /* 外周が同じ2階建の2階の分：2階の床の範囲＋2階の浴室・土間＋階段の穴 */
  const Q = window.__pure765; if (!Q || !Q.a || !Q.b) return 0;
  try { return area1111(Q.b.tatami) + zoneCutOf1111(Q.b.zones, Q.b.tatami) + hideCut1111(stairRects1108(Q.a.tenken, "hole", false), Q.b.tatami, Q.b.zones); } catch(e){ return 0; }
}
function withUp1111(fn){   /* 外周が同じ2階建の時、床の行（張る床・畳の枚数）を数える間だけ、2階の床の範囲も足して数える（面積・枚数を足すだけで、形は使わない） */
  const Q = window.__pure765, up = Q && Q.b && Array.isArray(Q.b.tatami) ? Q.b.tatami.filter(r => r && r.x1 > r.x0 && r.y1 > r.y0) : [];
  if (!up.length) return fn();
  const sv = S.tatami; S.tatami = (sv || []).concat(up);
  try { return fn(); } finally { S.tatami = sv; }
}
/* ===== CAD-1120（翔伍 12/15「ドアの下のフローリングどうなってる？見切りあるか無いかわかりにくいし、なんでそこだけ色が明るい？2重で見積もりしてないか？」） =====
   ドアごとに見切りが入るかを決める（立体の帯と見積の見切り材を同じにする）：
   ・両側の床が違う（種類・品番）→ 見切り
   ・同じ床でも、床見切り「あり」で板の向きが部屋ごとに変わる所 → 見切り（向きが同じ＝収納とその部屋 などは通す）
   ・床見切り「なし」で同じ床 → フローリングを通す（見切りなし）
   ・どちらかが畳 → 敷居・畳寄せの決まり（ここでは数えない）
   床の面積は前から両側の床の範囲を壁の芯で突き合わせて数えていて、二重ではない（立体のドアの下の床は絵だけ）。 */
function dirAt1120(x, y){   /* その点の板の向き（V/H）。床見切り「なし」は家じゅう同じ */
  try { const J = window.__judge582 && window.__judge582(); if (!J) return null; if (J.mode582 === "nashi") return "U"; const ri = J.roomIdxAt(x, y); return ri >= 0 && J.infos[ri] ? (J.infos[ri].vert ? "V" : "H") : null; } catch(e){ return null; }
}
function floorAt1120(x, y){   /* その点の床：{k, p}（種類・品番）。範囲が無い所は標準の床 */
  const rs = S.tatami || [];
  for (let i = rs.length - 1; i >= 0; i--){ const r = rs[i]; if (r && x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1) return {k: r.fk || "tatami", p: r.tk388 || ""}; }
  return {k: S.flType === "flSheet" ? "flComp" : (S.flType || "floorFin"), p: S.tk388 || ""};
}
function doorMikiri1120(bb){   /* 今の階の建具（間仕切りに付く・床まで）ごとに {x, y, w, need, why} */
  const out = [];
  (S.sashes || []).forEach(s => {
    if (!s || s.fl2 || s.fl === 2 || !s.host || s.host.t !== "p" || !/室内ドア|クローゼット|開口|襖|障子/.test(String(s.cat || "") + String(s.name || ""))) return;
    if (typeof sState === "function"){ try { if (sState(s) === "remove") return; } catch(e){} }
    const q = (S.parts2D || [])[s.host.i]; if (!q) return;
    const L = Math.hypot(q.x2 - q.x1, q.y2 - q.y1); if (!(L > 1)) return;
    const ux = (q.x2 - q.x1) / L, uy = (q.y2 - q.y1) / L, w = +s.w || 0, o0 = Math.max(0, Math.min(+s.pos || 0, Math.max(0, L - w))), m = o0 + w / 2;
    const x = q.x1 + ux * m, y = q.y1 + uy * m;
    if (bb && !(x > bb.x0 - 150 && x < bb.x1 + 150 && y > bb.y0 - 150 && y < bb.y1 + 150)) return;
    const g = 100, ax = x - uy * g, ay = y + ux * g, bx = x + uy * g, by = y - ux * g, A = floorAt1120(ax, ay), B = floorAt1120(bx, by);
    if (A.k === "tatami" || B.k === "tatami") return;
    let need = false, why = "";
    if (A.k !== B.k || A.p !== B.p){ need = true; why = "床が違う"; }
    else { const da = dirAt1120(ax, ay), db = dirAt1120(bx, by); if (da && db && da !== db){ need = true; why = "板の向きが変わる"; } }
    /* CAD-1125（翔伍 12/15「見切りも触って有る無し変えれる様に」「見切りか敷居有りにするかも」）：ドアごとに 自動／なし／見切り／敷居 を選べる。S.dsl1124[建具のid]＝{m, z（選んだ商品）} */
    /* CAD-1126：敷居は、ドアのセットに敷居が入っている物だけ（敷居だけ別に買って付けることはしない）。セットに入っている時は、自動＝敷居 */
    const inc = !!(s.cat705 && s.cat705.shikii === true);
    if (inc){ need = false; why = "敷居（ドアのセットに入っている）"; }
    const ov = (S.dsl1124 || {})[s.id] || null, autoNeed = need, autoWhy = why; let shikii = inc && !ov;
    if (ov && ov.m === "none"){ need = false; why = "なし（選んだ）"; }
    else if (ov && ov.m === "mikiri"){ need = true; why = "見切り（選んだ）"; }
    else if (ov && ov.m === "shikii" && inc){ need = false; shikii = true; why = "敷居（ドアのセットに入っている）"; }
    out.push({x, y, ux, uy, w: w * (s.n || 1), need, why, id: s.id, m: ov ? ov.m : "", z: ov && ov.z ? ov.z : null, shikii, inc, autoNeed, autoWhy});
  });
  return out;
}
function doorMikiriAll1120(bb){   /* 見積用：外周が同じ2階建（2階を1階にまとめて数える）の時は、1階・2階それぞれのデータに入れ替えて数える（まとめた壁だと部屋の分かれ方が変わるため） */
  const Q = window.__pure765;
  if (bb || !Q || !Q.a || !Q.b) return doorMikiri1120(bb);
  const one = D => { const sv = {t: S.tatami, p: S.parts2D, z: S.zones, s: S.sashes, n: S.roomNames}; S.tatami = D.tatami || []; S.parts2D = D.parts2D || []; S.zones = D.zones || []; S.sashes = D.sashes || []; S.roomNames = D.roomNames || [];   /* 部屋の名前も（収納は属する部屋の板の向き） */
    try { return doorMikiri1120(); } catch(e){ return []; } finally { S.tatami = sv.t; S.parts2D = sv.p; S.zones = sv.z; S.sashes = sv.s; S.roomNames = sv.n; } };
  return one(Q.a).concat(one(Q.b));
}
window.doorMikiri1120 = doorMikiri1120; window.dirAt1120 = dirAt1120;
/* CAD-1129（翔伍 12/15「巾木さわってからもできるといいな。その際はその部屋だけになるように」）：部屋ごとの巾木 S.hb1128["階:r部屋id"]＝{m:"none"|"on", z（選んだ商品）}。
   見積用に、決めてある部屋の巾木の長さ（まわり内々 − 出入口 − 巾木を回さない畳の所）を返す。外周が同じ2階建は1階・2階のデータに入れ替えて数える */
function hbRooms1128(){
  const H = S.hb1128 || {}; if (!Object.keys(H).length) return [];
  const one = fi => { try { return roomStats(S.ch).map(m => { const k = fi + ":r" + m.cid, o = H[k]; if (!o) return null;
      const nh = (typeof noHaba1116 === "function" && m.bb) ? noHaba1116(m.bb) : 0, L = Math.max(0, (m.per || 0) - (typeof uchiDed958 === "function" ? uchiDed958(m) : 0) - (m.cut || 0) - nh);
      return {k, fi, cid: m.cid, name: (typeof roomLbl === "function" ? roomLbl(m.r) : "") || "", L, o}; }).filter(Boolean); } catch(e){ console.warn("CAD-1129", e); return []; } };
  const Q = window.__pure765;
  if (Q && Q.a && Q.b){
    const sw = (D, fi) => { const sv = {t: S.tatami, p: S.parts2D, z: S.zones, s: S.sashes, n: S.roomNames}; S.tatami = D.tatami || []; S.parts2D = D.parts2D || []; S.zones = D.zones || []; S.sashes = D.sashes || []; S.roomNames = D.roomNames || [];
      try { return one(fi); } finally { S.tatami = sv.t; S.parts2D = sv.p; S.zones = sv.z; S.sashes = sv.s; S.roomNames = sv.n; } };
    return sw(Q.a, 0).concat(sw(Q.b, 1));
  }
  return one(window.__fl1111 ? window.__fl1111.i : (S.fi || 0));
}
window.hbRooms1128 = hbRooms1128;
/* CAD-1130（翔伍 12/15「巾木アクセントクロスの面だけとかも変えたりするから一面づつもできるように」）：面ごとの巾木 S.hb1128["階:f壁id:面(1/-1)"]＝{m, z, room, name, L}。
   L＝その面の巾木の長さ（決めた時に 壁の長さ − 両端の壁 − 床までの出入口 で控える。見積はこの長さを使う） */
function faceLen1130(wallId){
  try { const R = MADO.read(), w = (R.walls || []).find(q => q.id === wallId); if (!w) return 0;
    const op = (R.things || []).filter(t => t.list === "sashes" && t.wall === wallId && /室内ドア|クローゼット|玄関|勝手口|掃き出し|開口|襖|障子|折れ戸/.test(String(t.kind || "") + String(t.name || ""))).reduce((a, t) => a + (+t.w || 0) * (+t.n || 1), 0);
    return Math.max(0, (w.len || 0) - 105 - op); } catch(e){ return 0; }
}
function hbFaces1130(){
  const H = S.hb1128 || {}; let ids = null;
  try { ids = new Set((MADO.read().walls || []).map(w => w.id)); } catch(e){ ids = null; }
  return Object.keys(H).map(k => { const m = k.match(/^(\d+):f(.+):(-?1)$/); if (!m) return null; const o = H[k], fi = +m[1];
    if (ids && fi === (S.fi || 0) && !ids.has(m[2])) return null;   /* 今の階で、もう無い壁は数えない */
    return {k, fi, wall: m[2], side: +m[3], room: o.room || "", name: o.name || "", L: +o.L || 0, o}; }).filter(Boolean);
}
window.faceLen1130 = faceLen1130; window.hbFaces1130 = hbFaces1130;
function noHaba1116(bb){   /* CAD-1117（翔伍 12/15「畳寄せの上に巾木回すかもえらべるように。綾羅木は回さない」）：巾木を回さない畳の壁ぎわの長さ（mm）。巾木の見積から引く。外周が同じ2階建は2階の畳も足す */
  if (!HB.__tatEdges1116) return 0;
  let m = 0;
  try { m += HB.__tatEdges1116(bb).nohb; } catch(e){ console.warn("CAD-1116 nohb", e); }
  const Q = window.__pure765;
  if (!bb && Q && Q.b && (Q.b.tatami || []).length){
    const sv = {t: S.tatami, p: S.parts2D, z: S.zones, s: S.sashes};
    S.tatami = Q.b.tatami; S.parts2D = Q.b.parts2D || []; S.zones = Q.b.zones || []; S.sashes = Q.b.sashes || [];
    try { m += HB.__tatEdges1116().nohb; } catch(e){ console.warn("CAD-1116 nohb2", e); }
    finally { S.tatami = sv.t; S.parts2D = sv.p; S.zones = sv.z; S.sashes = sv.s; }
  }
  return m * 1000;
}
function upTrim1111(work){   /* 外周が同じ2階建の2階の畳框・畳寄せ・座上げ：2階の壁・ゾーンで部屋を見て数える（行の名前の頭に「2階」） */
  const Q = window.__pure765; if (!Q || !Q.b || !(Q.b.tatami || []).length || !HB.__trimRows) return;
  const sv = {t: S.tatami, p: S.parts2D, z: S.zones, s: S.sashes};
  S.tatami = Q.b.tatami; S.parts2D = Q.b.parts2D || []; S.zones = Q.b.zones || []; S.sashes = Q.b.sashes || [];   /* CAD-1114：2階の建具（敷居の所）も2階の物で見る */
  try { HB.__trimRows(function(){ const a = Array.prototype.slice.call(arguments); a[1] = "2階 " + a[1]; return work.apply(null, a); }); }
  catch(e){ console.warn("CAD-1112 upTrim", e); }
  finally { S.tatami = sv.t; S.parts2D = sv.p; S.zones = sv.z; S.sashes = sv.s; }
}function tell1108(rep){   /* 直した所を、画面の上に理由と一緒に出す（押すか12秒で消える） */
  try {
    if (!rep || !rep.length || typeof document === "undefined") return;
    const NM = { flComp: "フローリング", flSheet: "フローリング", floorFin: "フロアタイル", flCF: "クッションフロア", flMuku: "無垢板15ミリ", flMuku30: "無垢板30ミリ", flHerring: "ヘリンボーン", flCarpet: "タイルカーペット", flDoma: "土間", tatami: "畳" };   /* 開いた直後は FLPAT789 がまだ無い */
    const nm = k => { try { return (window.FLPAT789 && FLPAT789.names && FLPAT789.names[k]) || NM[k] || "床"; } catch(e){ return NM[k] || "床"; } };
    const fa = a => a >= .095 ? a.toFixed(1) + "㎡" : "0.1㎡未満";
    const multi = Array.isArray(S.fl) && S.fl.length > 1;
    const TX = { over: "ほかの床の下に重なって隠れていた床（{L}）を外しました",
      under: "階段の下の床（{L}）を外しました。階段の下は階段の絵で隠れて見えないので、床は置けません（階段下を物入・トイレにした階段は置けます）",
      hole: "階段の穴の上の床（{L}）を外しました。下の階の階段の上は穴なので、床は置けません",
      thin: "壁の中や土間のふちに残っていた細い切れ（{L}）を、となりの床にそろえました",
      thinX: "どこにもつながっていない細い切れ（{L}）を外しました" };
    const ORD = ["under", "hole", "over", "thin", "thinX"], g = {}, keys = [];
    /* 同じ階・同じ理由は、開いている間に1回だけ出す（LDK をトンで張るたびに「階段の下」が出ると、うるさいため。外すのは毎回する） */
    const SEEN = tell1108.seen || (tell1108.seen = {});
    rep.forEach(x => { if (!(x.a > 1e-4)) return; const k = (multi ? x.fi : 0) + "|" + x.why; if (SEEN[k] && !g[k]) return; if (!g[k]){ g[k] = {fi: x.fi, why: x.why, by: {}}; keys.push(k); } g[k].by[x.fk] = (g[k].by[x.fk] || 0) + x.a; });
    if (!keys.length) return;
    keys.forEach(k => { SEEN[k] = 1; });
    keys.sort((a, b) => (g[a].fi - g[b].fi) || (ORD.indexOf(g[a].why) - ORD.indexOf(g[b].why)));
    let d = document.getElementById("fix1108"); if (d) d.remove();
    d = document.createElement("div"); d.id = "fix1108"; d.setAttribute("role", "status");
    d.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 64px);z-index:2147483000;width:min(92vw,440px);box-sizing:border-box;background:#fff;border:1px solid #D5D9DF;border-radius:12px;box-shadow:0 6px 24px rgba(15,23,42,.18);padding:10px 12px;font:13px/1.55 system-ui,-apple-system,sans-serif;color:#1F2937";
    const t = document.createElement("div"); t.style.cssText = "font-weight:700;margin-bottom:4px"; t.textContent = "見えていない床を直しました"; d.appendChild(t);
    keys.forEach(k => { const e = g[k], L = Object.keys(e.by).map(f => nm(f) + " " + fa(e.by[f])).join("・"), p = document.createElement("div");
      p.style.cssText = "margin:3px 0"; p.textContent = (multi ? ((S.fl[e.fi] && S.fl[e.fi].name) || (e.fi + 1) + "階") + "：" : "") + TX[e.why].replace("{L}", L); d.appendChild(p); });
    const s2 = document.createElement("div"); s2.style.cssText = "margin-top:4px;color:#6B7280;font-size:12px"; s2.textContent = "見積・凡例・立体も同じに直っています（押すと閉じます）"; d.appendChild(s2);
    d.addEventListener("click", () => d.remove());
    document.body.appendChild(d);
    setTimeout(() => { try { d.remove(); } catch(e){} }, 12000);
  } catch(e){ console.warn("CAD-1108 tell", e); }
}
function tidyFloors587(){
  let ch = false;
  try { if (splitFloorsAtWalls587()) ch = true; } catch(e){ console.warn("CAD-593 split", e); }
  try { if (snapFloorsToWalls1077()) ch = true; } catch(e){ console.warn("CAD-1077 snap", e); }
  try { const rp = hiddenFloors1108(); if (rp.changed) ch = true; if (rp.length) tell1108(rp); } catch(e){ console.warn("CAD-1108", e); }   /* CAD-1108：見えていない床 */
  try { if (mergeFloorsInRoom587()) ch = true; } catch(e){ console.warn("CAD-593 merge", e); }
  try { const n19 = fxFixAll1119(); if (n19){ ch = true; toast(`スイッチ・コンセントが${n19}か所、柱・間柱にかかっていたので横に寄せました`); } } catch(e){ console.warn("CAD-1119", e); }   /* CAD-1119 */
  return ch;
}
// 畳・土間・水回り・収納が、外周の外に出たり、重なったりしないように整える（あとに置いた物が優先）
function fixAssign(){
  /* --- CAD-187 B：種別不明ゾーンの退避（本体は下の try の中身が原文のまま） --- */
  var unk187 = null;
  try {
    if (typeof S !== "undefined" && S && Array.isArray(S.zones)){
      unk187 = S.zones.filter(zoneUnk187);
      if (unk187.length) S.zones = S.zones.filter(function(z){ return !zoneUnk187(z); });
      else unk187 = null;
    }
  } catch(e){ unk187 = null; }
  try {
  if (!S.edges) return;
  S.tatami = S.tatami || []; S.zones = S.zones || [];
  const clip = arr => arr.flatMap(a => { const ps = clipRectToPoly(a); ps.forEach((q, k) => { if (k > 0 && q.id) q.id = zid(); }); return ps; });
  S.tatami = clip(S.tatami); S.zones = clip(S.zones);
  const seq = S.tatami.map(a => ({k: "t", a})).concat(S.zones.map(a => ({k: "z", a})));
  const win = [], outT = [], outZ = [];
  for (let i = seq.length - 1; i >= 0; i--){
    let pieces = [seq[i].a];
    win.forEach(w => { pieces = pieces.flatMap(p => rectSub(p, w)); });
    pieces.forEach((p, k) => { if (k > 0 && p.id) p.id = zid(); win.push(p); (seq[i].k === "t" ? outT : outZ).unshift(p); });
  }
  S.tatami = outT; S.zones = outZ;
  tidyFloors587();   /* CAD-593（仮）：床の範囲を壁で区切り、同室・同仕上げの小分けを1つにまとめる */
  mergeAssign(S.zones, (a, b) => a.k === b.k);
  // CAD-141: 合体は st だけでなく fk・det・za・h・fin まで全部同じ時だけ。st だけで
  // 見ていた頃は、隣り合う「CF住宅用」と「CF土足OK」が合体して片方の det が消えた
  // （検査1110 指摘7）。
  mergeAssign(S.tatami, (a, b) => (a.st || "new") === (b.st || "new") && (a.fk || "") === (b.fk || "") && !!a.za === !!b.za && (a.h || 0) === (b.h || 0) && (a.fin || "") === (b.fin || "") && JSON.stringify(a.det || null) === JSON.stringify(b.det || null) && !!a.ec === !!b.ec);   /* 床の作り直し（2026-11-24）：囲んだ記録（ec）と通常の記録を辺の合体でも混ぜない（「囲んだ範囲は守る」） */
  } finally { if (unk187) S.zones = (S.zones || []).concat(unk187); }
}
// 同じ種類で、辺がぴったりつながる四角（間に壁が無いもの）を1つにまとめる
function mergeAssign(arr, same){
  const wallOn = (vert, c, lo, hi) => (S.parts2D || []).some(q => pState(q) !== "remove" && (vert ? (Math.abs(q.x1 - q.x2) < 1 && Math.abs(q.x1 - c) < 1 && Math.min(q.y1, q.y2) < hi - 1 && Math.max(q.y1, q.y2) > lo + 1) : (Math.abs(q.y1 - q.y2) < 1 && Math.abs(q.y1 - c) < 1 && Math.min(q.x1, q.x2) < hi - 1 && Math.max(q.x1, q.x2) > lo + 1)));
  let changed = true;
  while (changed){
    changed = false;
    outer: for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++){
      const a = arr[i], b = arr[j]; if (!same(a, b)) continue;
      let m = null;
      if (a.y0 === b.y0 && a.y1 === b.y1 && (a.x1 === b.x0 || b.x1 === a.x0)){ const x = a.x1 === b.x0 ? a.x1 : a.x0; if (!wallOn(true, x, a.y0, a.y1)) m = {x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: a.y0, y1: a.y1}; }
      else if (a.x0 === b.x0 && a.x1 === b.x1 && (a.y1 === b.y0 || b.y1 === a.y0)){ const y = a.y1 === b.y0 ? a.y1 : a.y0; if (!wallOn(false, y, a.x0, a.x1)) m = {x0: a.x0, x1: a.x1, y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1)}; }
      if (m){ Object.assign(a, m); arr.splice(j, 1); changed = true; break outer; }
    }
  }
}
function placeAssign(type, rr, st, id){
  cutAssign(rr);
  if (type === "tatami") S.tatami.push(Object.assign({}, rr, {st: st || "new"}));
  else S.zones.push(Object.assign({id: id || zid(), k: type}, rr));
}
function enclFinish(msg){ thinParts142(); fixAssign(); syncZoneExtras(); save(); encl = {r: null}; if (enclMode) enclReset(); drawEnclBar(); drawPlan(); toast(msg + "　↶で戻す"); }   /* 床の作り直し（2026-11-24）：決定したら囲みモードも終わる（従来は encl だけ空になり、モードと「×」だけの帯が残っていた） */
// 置いてある畳・土間・水回り・収納を、囲んだ時と同じ画面で直す
function enclStartEdit(kind, i){
  /* ===== 段階1・周辺一本化：enclStartEdit（旧連鎖 blk81 → blk50 → 本体 を畳み込み） =====
     実行順は元の連鎖通り：前段ガード（blk81）→ 本体 → 後段（blk50）。全段とも戻り値は実質 undefined で一致する。
     前段ガードの実体は blk81 の IIFE 局所（isFloorRec181・routeFloorTap181）を使うため、旧ラッパー位置に
     HB.__eseGuard81 として登録だけ残す（床レコードなら流し直して true、外れ・例外は false。registry の94種には
     含めない HB 内部専用の口）。本体は早期 return を持つが、元の連鎖では本体が早期 return しても blk50 後段は
     走っていたため、本体の文面を無名関数として置き、後段が必ずその後に来る形にした。本体が例外を投げれば
     後段は走らず伝播する。後段は全局しか使わないため原文をそのまま取り込み、blk50 の旧位置に立てる印
     HB.__eseSeg50 がある時だけ実行する（読み込み途中の段階の再現）。 */
  if (HB.__eseGuard81 && HB.__eseGuard81(kind, i)) return;   /* 旧 blk81 前段ガード：床レコードは汎用編集へ渡さず流し直す */
  (function(){
  const a = kind === "t" ? S.tatami[i] : S.zones[i]; if (!a) return;
  encl = {r: {x0: a.x0, y0: a.y0, x1: a.x1, y1: a.y1, ax0: false, ax1: false, ay0: false, ay1: false}, edit: {kind, i, type: kind === "t" ? "tatami" : a.k, st: a.st || "new"}};
  drawEnclBar(); drawPlan();
  })();
  if (HB.__eseSeg50){ try { if (kind === "t" && typeof encl !== "undefined" && encl && encl.edit) encl.edit.st = "new"; } catch(e){} }   /* 旧 blk50 後段：床の範囲では状態を引き継がない */
}
/* CAD-212: 囲み編集でゾーン・床レコードを小さく（または消去）した時、空いた分を
   「切り取られていた隣の床レコード」へ戻す。fixAssign は後勝ちで床レコードを切り取る
   だけで、切り取った相手が縮んでも戻す処理が無かったため、空いた分が標準の床
   （初期設定の仕上げ）に落ちて、図面では白い帯・見積では別の床になっていた。
   戻す先は、空いた四角と辺を共有し、合わせると1つの四角になり、間に壁が無い
   床レコードだけ（壁の向こうの床には戻さない）。戻した切れ端は fixAssign の
   mergeAssign が本体と合体させる。隣が「残りの床」だけの所は、見積が元々
   延床から引いて数えているので何もしない。 */
function restoreFloorVacated212(oldR, newR){
  if (!oldR) return;
  let vac = newR ? rectSub({x0: oldR.x0, y0: oldR.y0, x1: oldR.x1, y1: oldR.y1}, newR) : [{x0: oldR.x0, y0: oldR.y0, x1: oldR.x1, y1: oldR.y1}];
  vac = vac.map(q => ({x0: q.x0, y0: q.y0, x1: q.x1, y1: q.y1})).filter(q => q.x1 - q.x0 >= 100 && q.y1 - q.y0 >= 100);
  if (!vac.length) return;
  const wallOn = (vert, c, lo, hi) => (S.parts2D || []).some(q => pState(q) !== "remove" && (vert ? (Math.abs(q.x1 - q.x2) < 1 && Math.abs(q.x1 - c) < 1 && Math.min(q.y1, q.y2) < hi - 1 && Math.max(q.y1, q.y2) > lo + 1) : (Math.abs(q.y1 - q.y2) < 1 && Math.abs(q.y1 - c) < 1 && Math.min(q.x1, q.x2) < hi - 1 && Math.max(q.x1, q.x2) > lo + 1)));
  vac.forEach(p => {
    let best = null, bestLen = 0;
    (S.tatami || []).forEach(r => {
      if (!r || r.x1 - r.x0 < 100 || r.y1 - r.y0 < 100) return;
      if (newR && r.x0 === newR.x0 && r.y0 === newR.y0 && r.x1 === newR.x1 && r.y1 === newR.y1) return;   /* 直した本人には戻さない */
      let len = 0, vert = null, c = 0;
      if (r.x0 === p.x0 && r.x1 === p.x1 && (r.y1 === p.y0 || r.y0 === p.y1)){ len = p.x1 - p.x0; vert = false; c = (r.y1 === p.y0) ? p.y0 : p.y1; }
      else if (r.y0 === p.y0 && r.y1 === p.y1 && (r.x1 === p.x0 || r.x0 === p.x1)){ len = p.y1 - p.y0; vert = true; c = (r.x1 === p.x0) ? p.x0 : p.x1; }
      if (!len || len <= bestLen) return;
      if (wallOn(vert, c, vert ? p.y0 : p.x0, vert ? p.y1 : p.x1)) return;
      best = r; bestLen = len;
    });
    if (best) S.tatami.push(cpRec141(best, {x0: p.x0, y0: p.y0, x1: p.x1, y1: p.y1}));
  });
}
function enclApply(type){
  if (!encl || !encl.r) return;
  /* CAD-519：先に床を選んで囲んだ囲み（flPre519）で、先に選んだ内容の保留が
     消えている時は、間仕切りを作らず止める（保留が生きていれば CAD-138 の
     横取りが先に床を適用するため、ここには来ない）。 */
  if (type === "room" && encl.flPre519 && !(typeof HB !== "undefined" && HB.__pendOk173 && HB.__pendOk173())){ toast("床を選んでください"); return; }
  const r = encl.r, rr = {x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1}, w = rr.x1 - rr.x0, h = rr.y1 - rr.y0, ed = encl.edit, sz = `${f5(w)}×${f5(h)}`;
if (encl.edit && encl.edit.kind === "room"){ enclRoomApply(type); return; }
  if (ed){
    pushUndo();
    const arr = ed.kind === "t" ? S.tatami : S.zones, old = arr.splice(ed.i, 1)[0];
    if (type === "del"){ if (old) restoreFloorVacated212(old, null); enclFinish("消去"); return; }
    placeAssign(type, rr, ed.st, ed.kind === "z" && old && old.k === type ? old.id : null);
    if (old) restoreFloorVacated212(old, rr);   /* CAD-212: 小さくして空いた分を、隣の床レコードへ戻す */
    if (ed.kind === "z" && old && old.k === type && type === "ub" && old.door){ const nz205 = S.zones[S.zones.length - 1]; if (nz205 && nz205.id === old.id) nz205.door = old.door; }   /* CAD-205：浴室の入口は寸法の直しでも引き継ぐ */
    enclFinish(`${type === "tatami" ? "畳" : ZT[type][0]} ${sz}`); return;
  }
  let msg = "", nameAfter = null;
  if (type === "erase"){
    const res = eraseRect(rr, () => cutAssign(rr));
    if (typeof res === "string"){ toast(res); return; }
    msg = `外周 ${sz} 消去${res.dropped ? `（建具${res.dropped}個外し）` : ""}`;
  } else if (type === "room"){
    const add = roomWalls(rr, enclNew);
    if (!add.length){ toast("もう壁で囲まれています"); return; }
    pushUndo(); S.parts2D = S.parts2D || []; const rid = "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4); add.forEach(q => { q.rid = rid; S.parts2D.push(q); }); (S.roomRecs = S.roomRecs || []).push({rid, x0: rr.x0, y0: rr.y0, x1: rr.x1, y1: rr.y1});
    msg = `仕切${add.length}本 ${sz}（${enclNew ? "新設" : "既存"}）`;
  } else if (type === "cut"){
    pushUndo(); cutAssign(rr); msg = `配置消去 ${sz}`;
  } else if (type === "tatami"){
    pushUndo(); placeAssign("tatami", rr); msg = `畳 ${fmt(tatCount(rr), 1)}帖`;
  } else if (ZT[type]){
    pushUndo(); placeAssign(type, rr); msg = `${ZT[type][0]} ${sz}`;
  }
  enclFinish(msg);
  if (type === "ub" && HB.__doorOpen205){ try { HB.__doorOpen205((S.zones || []).findIndex(z => z && z.k === "ub" && !z.fid && z.x0 === rr.x0 && z.y0 === rr.y0 && z.x1 === rr.x1 && z.y1 === rr.y1), true); } catch(e){} }   /* CAD-205：UB配置の直後に入口を置く流れへ案内 */
}
/* ---------- コントローラーが2つ出たら、いま触っているほうだけ出す ---------- */
function ctlArbitrate(){
  const sb = $("selBar"), eb = $("enclBar"); if (!sb || !eb) return;
  const A = HB.__ctl = HB.__ctl || {sk: "", ek: "", last: ""};
  const sk = sel ? JSON.stringify([sel.t, sel.i]) : "", ek = (typeof encl !== "undefined" && encl && encl.r) ? JSON.stringify(encl) : "";
  if (sk && sk !== A.sk) A.last = "sel";
  if (ek && ek !== A.ek) A.last = "encl";
  A.sk = sk; A.ek = ek;
  if (sk && !ek) A.last = "sel"; if (ek && !sk) A.last = "encl";
  if (sk && ek){ sb.hidden = A.last !== "sel"; eb.hidden = A.last === "sel" || !enclMode; }
  else if (sk && !eb.hidden) eb.hidden = true;   // 何かを選んでいる間は、「なぞって範囲を決める」の案内の欄は隠す
}
/* ===== CAD-507（Opus）：床の「囲んで一部だけ」を、部屋作りの囲みから切り離す =====
   本人の実機動画（2026-11-21）：小さく囲むと床でなく間仕切りができる／後から選ぶと部屋全体に貼られる／
   部屋を囲むと「もう壁で囲まれています」。原因は、床の囲みが部屋作りの囲みと同じ決定（enclApply("room") → 間仕切り）を
   共用していたこと（じゅうちゃんの診断）。床の囲みは入口で印（HB.__flEncl507）を付け、範囲はなぞった形そのまま、
   決定は囲みのパネルの中で床の種類を押した時に、その範囲へ床を貼るだけにする（間仕切りは作らない）。 */
function drawFlEnclBar507(bar){
  const r = encl.r, b = bbox();
  const FL507 = [["flComp", "フローリング"], ["floorFin", "フロアタイル"], ["flCF", "クッションフロア"], ["flMuku", "無垢板15"], ["flMuku30", "無垢板30"], ["flHerring", "ヘリンボーン"], ["flCarpet", "タイルカーペット"], ["flDoma", "土間"], ["flAge", "座上げ"], ["tatami", "畳"]];
  bar.innerHTML = `<div class="r1"><span>床にする範囲</span><span style="display:flex;gap:4px"><button id="ecStep" type="button">縮み${ENC_STEP}mm</button><button id="ecX" type="button">やめる</button></span></div>
    <div style="font-size:12.5px;font-weight:800;color:#1F4E8C;margin:4px 2px 4px">この範囲の床を選ぶ（押すと決まります。横に送れます）</div>
    <div class="fl507">${FL507.map(([k, n]) => `<button data-fl507="${k}" type="button">${n}</button>`).join("")}</div>
    <div class="ecd" style="margin-top:6px">${[["w", "幅", r.x1 - r.x0], ["h", "奥行", r.y1 - r.y0], ["x", "左から", r.x0 - b.x0], ["y", "上から", r.y0 - b.y0]].map(([k, n, v]) => `<button data-ed="${k}" type="button"><small>${n}</small><b>${f5(v)}</b></button>`).join("")}</div>`;
  $("ecX").onclick = enclOff;
  $("ecStep").onclick = () => { ENC_STEP = ENC_STEPS[(ENC_STEPS.indexOf(ENC_STEP) + 1) % ENC_STEPS.length]; try { localStorage.setItem("yubi-encstep", String(ENC_STEP)); } catch(x){} drawEnclBar(); };
  bar.querySelectorAll("[data-ed]").forEach(bt => bt.onclick = () => {
    const k = bt.dataset.ed, cur = k === "w" ? r.x1 - r.x0 : k === "h" ? r.y1 - r.y0 : k === "x" ? r.x0 - b.x0 : r.y0 - b.y0;
    openPad({title: {w: "幅", h: "奥行", x: "左から", y: "上から"}[k], value: cur > 0 ? cur : "", extra: k === "x" || k === "y" ? [{label: "0（壁ぎわ）", fn: () => { closePad(); enclEdit(k, 0); drawEnclBar(); drawPlan(); }}] : [], done: v => { if (v != null) enclEdit(k, v); drawEnclBar(); drawPlan(); }});
  });
  bar.querySelectorAll("[data-fl507]").forEach(bt => bt.onclick = () => {
    const fk = bt.dataset.fl507, nm = bt.textContent, rc = {x0: Math.min(r.x0, r.x1), y0: Math.min(r.y0, r.y1), x1: Math.max(r.x0, r.x1), y1: Math.max(r.y0, r.y1)};
    if (rc.x1 - rc.x0 < 100 || rc.y1 - rc.y0 < 100){ toast("範囲が小さすぎます"); return; }
    pushUndo();
    try { (HB.__pushFloor || function(){})(rc, fk); } catch(e){ console.warn("CAD-507", e); }
    try { fixAssign(); } catch(e){}
    save(); enclOff();
    toast(`囲んだ範囲（${fmt(Math.round(rc.x1 - rc.x0))}×${fmt(Math.round(rc.y1 - rc.y0))}）を${nm}にしました　↶で戻す`);
  });
}
function drawEnclBar0(){
  const bar = $("enclBar"); if (!bar) return;
  if (!enclMode){ bar.hidden = true; return; }
  bar.hidden = false;
  if (HB.__flEncl507 && (!encl || !encl.r)){   /* CAD-507：床の囲みの案内 */
    bar.innerHTML = `<div class="r1"><span style="line-height:1.4"><b>👆 床を変えたい所を、指でなぞって囲む</b></span><span style="display:flex;gap:4px"><button id="ecX" type="button">やめる</button></span></div>`;
    $("ecX").onclick = enclOff; return;
  }
  if (HB.__flEncl507 && encl && encl.fl507 && encl.r && !encl.edit){ drawFlEnclBar507(bar); return; }
  if (!encl || !encl.r){
    const hasRoom = ((S.roomRecs || []).length || (S.parts2D || []).length || (S.zones || []).length) > 0;
    const gOff = HB.__guideOff && HB.__guideOff();
    bar.innerHTML = `<div class="r1"><span style="line-height:1.4"><b>👆 指でなぞる</b>${gOff ? "" : `<br><small style="font-weight:400">${hasRoom ? "部屋を直す時は、できた部屋をタップ。もう一部屋作る時は、またぐるっとなぞります。次に進む時は「終了」を押して、「建具」「窓・玄関」から置けます" : "作りたい所を、指でぐるっと囲んでください。囲んだ所が部屋になります"}</small>`}</span><button id="ecX" type="button">終了</button></div>`;
    $("ecX").onclick = enclOff; return;
  }
  const r = encl.r, b = bbox(), ed = encl.edit;
  const nm = ed ? (ed.kind === "t" ? "畳" : ed.kind === "room" ? "部屋" : ZT[ed.type][0]) : "";
  /* CAD-211: 種類チップ（畳・土間・収納・廊下・階段・部屋）は廃止（本人の決定 2026-11-13）。
     種類と床仕様は、なぞる前に道具側で選んだ内容でそのまま決まる形にし、このパネルは
     大きさ・位置を直すだけにする。新規なぞりの「消す操作」（外周消・配置消）だけは
     専用ボタンの行として残す（編集時は従来通り #ecDel が担う）。 */
  const delRow = ed ? "" : `<div class="ect"><button id="ecErase" type="button" style="color:#C62828">外周消</button><button id="ecCut" type="button" style="color:#C62828">配置消</button></div>`;
  const side = ed ? (ed.kind === "t" ? `<button id="ecSt" type="button">畳:${TST[ed.st || "new"][0]}</button>` : "") : `<button id="ecNew" type="button">壁:${enclNew ? "新設" : "既存"}</button>`;
  const doorBtn205 = ed && ed.kind === "z" && ed.type === "ub" ? `<button id="ecDoor" type="button">${HB.__doorLabel205 ? HB.__doorLabel205(ed.i) : "入口"}</button>` : "";   /* CAD-205：浴室の入口の設定へ */
  bar.innerHTML = `<div class="r1"><span>${ed ? nm : "なぞった範囲"}</span><span style="display:flex;gap:4px">${side}${doorBtn205}<button id="ecStep" type="button">縮み${ENC_STEP}mm</button>${ed ? `<button id="ecOk" class="ok" type="button">OK</button><button id="ecDel" class="del" type="button">消す</button>` : `<button id="ecOkN" class="ok" type="button">OK</button>`}<button id="ecX" type="button">${ed ? "戻る" : "終了"}</button></span></div>
    <div class="ecd">${[["w", "幅", r.x1 - r.x0], ["h", "奥行", r.y1 - r.y0], ["x", "左から", r.x0 - b.x0], ["y", "上から", r.y0 - b.y0]].map(([k, n, v]) => `<button data-ed="${k}" type="button"><small>${n}</small><b>${f5(v)}</b></button>`).join("")}</div>
    ${(() => { const ov = enclOverlaps(); return ov.length ? `<div style="color:#C62828;font-size:12.5px;font-weight:800;margin:4px 2px 0">${ov.join("・")}に被っています（決定すると、${ov.join("・")}がその分小さくなります）</div>` : ""; })()}<div class="ecd" style="margin-top:6px">${[["l", "←"], ["u", "↑"], ["d", "↓"], ["r", "→"]].map(([k, a]) => `<button data-ex="${k}" type="button"><small>${enclExLabel(k)}</small><b>${a}</b></button>`).join("")}</div>
${enclNoWorkRow()}${delRow}
`;
  $("ecX").onclick = ed ? () => { encl = {r: null}; drawEnclBar(); drawPlan(); } : enclOff;
  if ($("ecDoor")) $("ecDoor").onclick = () => { const zi205 = ed.i; encl = {r: null}; if (HB.__doorOpen205) HB.__doorOpen205(zi205, false, true); };   /* CAD-205 */
  if ($("ecOk")) $("ecOk").onclick = () => enclApply(ed.type);
  if ($("ecDel")) $("ecDel").onclick = () => enclApply("del");
  if ($("ecNew")) $("ecNew").onclick = () => { enclNew = !enclNew; drawEnclBar(); };
if ($("ecNo")) $("ecNo").onclick = () => roomNoWorkToggle(encl.edit.cid);
$("ecStep").onclick = () => { ENC_STEP = ENC_STEPS[(ENC_STEPS.indexOf(ENC_STEP) + 1) % ENC_STEPS.length]; try { localStorage.setItem("yubi-encstep", String(ENC_STEP)); } catch(x){} drawEnclBar(); };
  if ($("ecSt")) $("ecSt").onclick = () => { const o = ["new", "omote", "keep"]; ed.st = o[(o.indexOf(ed.st || "new") + 1) % 3]; drawEnclBar(); };
  bar.querySelectorAll("[data-ed]").forEach(bt => bt.onclick = () => {
    const k = bt.dataset.ed, cur = k === "w" ? r.x1 - r.x0 : k === "h" ? r.y1 - r.y0 : k === "x" ? r.x0 - b.x0 : r.y0 - b.y0;
    openPad({title: {w: "幅", h: "奥行", x: "左から", y: "上から"}[k], value: cur > 0 ? cur : "", extra: k === "x" || k === "y" ? [{label: "0（壁ぎわ）", fn: () => { closePad(); enclEdit(k, 0); drawEnclBar(); drawPlan(); }}] : [], done: v => { if (v != null) enclEdit(k, v); drawEnclBar(); drawPlan(); }});
  });
  if ($("ecErase")) $("ecErase").onclick = () => enclApply("erase");
  if ($("ecCut")) $("ecCut").onclick = () => enclApply("cut");
if ($("ecOkN")) $("ecOkN").onclick = () => { enclApply(encl.pick || "room"); };
bar.querySelectorAll("[data-ex]").forEach(bt => bt.onclick = () => enclExtend(bt.dataset.ex));
}
function zoneSheet(i){
  const z = S.zones[i]; if (!z) return;
  const t = ZT[z.k], ar = (z.x1 - z.x0) * (z.y1 - z.y0) / 1e6;
  $("mbox").innerHTML = `<h3>${t[0]}　${f5(z.x1 - z.x0)}×${f5(z.y1 - z.y0)}（${fmt(ar, 2)}㎡）</h3>
    <p class="hint" style="margin-top:0">${t[3] ? `見積：${EXT[t[3]].n}` : "見積なし"}</p>
    <div class="seg">${Object.keys(ZT).map(k => `<button type="button" data-zk="${k}" aria-pressed="${z.k === k}">${ZT[k][0]}</button>`).join("")}</div>
    <div class="row"><button class="btn sub" id="zsDel" type="button" style="color:var(--ng)">これを消す</button><button class="btn pri" id="zsOk" type="button">OK</button></div>`;
  $("modal").hidden = false;
  $("mbox").querySelectorAll("[data-zk]").forEach(b => b.onclick = () => { pushUndo(); z.k = b.dataset.zk; syncZoneExtras(); save(); drawPlan(); zoneSheet(i); });
  $("zsOk").onclick = () => { $("modal").hidden = true; };
  $("zsDel").onclick = () => { pushUndo(); S.zones.splice(i, 1); syncZoneExtras(); save(); $("modal").hidden = true; drawPlan(); };
}
function drawEnclRow(){
  const el = $("toolCh4"); if (!el) return;
  el.innerHTML = `<button type="button" disabled style="color:var(--sub);background:transparent;border:0;font-size:11px">範囲</button><button type="button" id="enBtn" aria-pressed="${enclMode}" style="grid-column:span 3">範囲を決めて部屋を作る・消す</button>`;
  $("enBtn").onclick = () => {
    if (enclMode){ enclOff(); return; }
    enclMode = true; encl = {r: null}; tatMode = false; eraMode = false; ltTool = null; sel = null; enclNew = S.mode === "zo";
    document.body.classList.remove("tatmode", "eramode"); document.body.classList.add("enclmode");
    drawToolsUI(); drawPlan();
  };
  drawEnclBar();
}
(() => {
  const slot = $("slotM"); if (!slot) return;
  slot.addEventListener("pointerdown", e => {
    if (!enclMode || !HB.__pageM || (e.target.closest && e.target.closest("button"))) return;
    e.preventDefault(); e.stopPropagation();
    try { slot.setPointerCapture(e.pointerId); } catch(er){}
    /* 床の作り直し（2026-11-24）：flInk158 と同じく、開始時に変換を落ち着かせて
       写し（T0）を取り、ストロークの間は写しだけで mm 化する（診断 D-1 の発生源対策）。 */
    try { if (typeof drawPlan === "function") drawPlan(); } catch(er){}
    const T0e = HB.__planT ? {s: HB.__planT.s, ox: HB.__planT.ox, oy: HB.__planT.oy} : null;
    const p = planPt(e); enclInk = {id: e.pointerId, sv: [p], mm: [T0e ? [(p[0] - T0e.ox) / T0e.s, (p[1] - T0e.oy) / T0e.s] : toMM(p)], T0: T0e};
    const pl = document.createElementNS("http://www.w3.org/2000/svg", "polyline"); pl.id = "enclInk";
    pl.setAttribute("fill", "rgba(37,99,176,.10)"); pl.setAttribute("stroke", "#2563B0"); pl.setAttribute("stroke-width", "8"); pl.setAttribute("stroke-opacity", ".45"); pl.setAttribute("stroke-linecap", "round"); pl.setAttribute("stroke-linejoin", "round");
    $("plan").appendChild(pl); enclInk.el = pl;
  }, true);
  slot.addEventListener("pointermove", e => {
    if (!enclInk || e.pointerId !== enclInk.id) return; e.preventDefault(); e.stopPropagation();
    const p = planPt(e), l = enclInk.sv[enclInk.sv.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 2) return;
    enclInk.sv.push(p); enclInk.mm.push(enclInk.T0 ? [(p[0] - enclInk.T0.ox) / enclInk.T0.s, (p[1] - enclInk.T0.oy) / enclInk.T0.s] : toMM(p)); enclInk.el.setAttribute("points", enclInk.sv.map(q => q.join(",")).join(" "));
  }, true);
  const end = e => {
    if (!enclInk || e.pointerId !== enclInk.id) return; e.stopPropagation();
    const mm = enclInk.mm; enclInk.el.remove(); enclInk = null;
    if (mm.length < 6){ // 短いタップ：置いてある畳・土間などを直す
      const q = mm[0], zi = (S.zones || []).findIndex(z => q[0] > z.x0 && q[0] < z.x1 && q[1] > z.y0 && q[1] < z.y1);
      if (zi >= 0){ enclStartEdit("z", zi); return; }
      const ti = (S.tatami || []).findIndex(r => q[0] > r.x0 && q[0] < r.x1 && q[1] > r.y0 && q[1] < r.y1);
      if (ti >= 0){ enclStartEdit("t", ti); return; }
if (HB.__flEncl507){ toast("床を変えたい所を、指でなぞって囲んでください"); return; }   /* CAD-507：床の囲みでは部屋の編集（壁）に入らない */
const rr0 = roomRectAt(q[0], q[1]);
if (rr0){ if (rr0.bad){ toast("「部屋」で四角くなぞると直せます"); return; } enclStartRoom(rr0); return; }
      if (!(typeof encl !== "undefined" && encl && encl.r)) toast("範囲を指でなぞってください"); return; /* CAD-84: 範囲が決まっている時は言わない */
    }
    /* CAD-507：床の囲みは、なぞった形そのまま（floorRectFromStroke）を範囲にする。壁への吸い付き（消しゴム用の eraFromStroke）は使わない */
    if (HB.__flEncl507){ const fr = floorRectFromStroke(mm); if (!fr){ toast("もう少し大きくなぞってください"); return; }
      encl = {r: {x0: fr.x0, y0: fr.y0, x1: fr.x1, y1: fr.y1, ax0: false, ax1: false, ay0: false, ay1: false}, pick: "floor507", raw: fr, fl507: true}; drawEnclBar(); drawPlan(); return; }
    const r = eraFromStroke(mm); if (!r){ toast("もう少し大きくなぞってください"); return; }
    encl = {r, pick: "room", raw: floorRectFromStroke(mm)}; drawEnclBar(); drawPlan();
  };
  slot.addEventListener("pointerup", end, true); slot.addEventListener("pointercancel", end, true);
})();
// 数字パッドの共通ボタン（227.5・455・910・1820・2730・3640）
function padStdBuild(cfg){
  /* ===== 段階2・画面1（起動まわり）：padStdBuild（旧連鎖 blk12 → 本体 を畳み込み） =====
     本体は無名関数として置く（早期 return でも後段が走る元の形を保つため。
     本体が投げれば後段は走らず伝播する）。後段（旧 blk12）は #padStd の下に
     使い方のヒントを出す段で、使うのは DOM だけのため統合側へ取り込んだ。
     blk12 評価前は段が無かった元の段階を、印 HB.__padStdSeg12 で再現する。 */
  (function(){
  const el = $("padStd"); if (!el) return; el.innerHTML = "";
  if (cfg.std === false || (cfg.unit && cfg.unit !== "mm")) return;
  [[227.5, "227.5"], [455, "455"], [910, "910"], [1820, "1,820"], [2730, "2,730"], [3640, "3,640"]].forEach(([v, n]) => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = n;
    b.onclick = () => { if (padFresh){ padStr = ""; padFresh = false; padQLast = null; } if (padQLast !== null && padStr === padQLast && padStr !== ""){ padStr = /^[0-9.]+$/.test(padStr) ? String(Math.round((parseFloat(padStr) + v) * 10) / 10) : padStr + "+" + v; padQLast = padStr; padShow(); return; } const m = padStr.match(/^(.*[+\-])?[0-9.]*$/); padStr = (m && m[1] ? m[1] : "") + String(v); padQLast = padStr; padShow(); };
    el.appendChild(b);
  });
  })();
  /* --- 後段（旧 blk12）：ヒント文の表示 --- */
  if (HB.__padStdSeg12){
    const el = document.getElementById("padStd"); if (el){
      let h = document.getElementById("padStdHint");
      if (!h){ h = document.createElement("div"); h.id = "padStdHint"; h.style.cssText = "font-size:12.5px;line-height:1.45;color:#5B6775;background:#FFF8DC;border:1px solid #F0D27A;border-radius:8px;padding:4px 8px;margin:0 0 6px"; el.parentNode.insertBefore(h, el); }
      h.innerHTML = "👆 上の数字は、<b>押すたびに足されます</b>（例：1,820を2回 → 3,640）。まちがえたら ⌫ で消す。<b>＋ −</b> で計算もできます";
      h.style.display = el.children.length ? "" : "none";
    }
  }
}

