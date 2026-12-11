
/* ---------- 便器・浴槽のアイコン：置いた部屋が、自動で「トイレ」「浴室」になる ---------- */
(function(){
  const KMAP = {wc: "toilet", bath: "ub"}, COL = {wc: "#2F6B5F", bath: "#1F5F8B", tearai: "#2F6B5F"};
  /* 旧 tenkenSvg ラッパー（別名 _ts・分岐委譲）は段階1で blk02 の統合 tenkenSvg へ畳み込み済み。
     自前描画の実体は IIFE 局所（KMAP・COL）を使うため、統合側が HB 経由で呼べる様に登録だけ残す
     （対象外の種類は null を返して統合側の本体へ委ねる。registry の94種には含めない HB 内部専用の口）。 */
  HB.__tenkenBranch32 = function(o, i, P){
    if (!KMAP[o.k] && o.k !== "tearai") return null;
    const c = P([o.x, o.y]), s = (P([1000, 0])[0] - P([0, 0])[0]) / 1000, lw = o.w * s, ld = (o.d || 700) * s, col = COL[o.k];
    const ang = {n: 0, e: 90, s: 180, w: 270}[o.dir || "n"] || 0, isSel = sel && sel.t === "k" && sel.i === i;
    const x0 = c[0] - lw / 2, y0 = c[1] - ld / 2;
    let g = `<g data-tk2="${i}" transform="rotate(${ang} ${c[0]} ${c[1]})">`;
    if (isSel && o.k === "wc") g += `<rect x="${x0}" y="${y0}" width="${lw}" height="${ld}" fill="none" stroke="#FF00C8" stroke-width="2.5" pointer-events="none"/>`;   /* CAD-373：便器は枠が無い形なので、物の範囲その物にピンクの枠を出す（外へは広げない）。手洗い・浴槽は外枠その物をピンクにする */
    if (o.k === "wc"){
      /* CAD-554：便器も絵（タンクが奥＝壁側）で描く。グループの rotate（dir）がそのまま効く。
         当たり判定の透明 rect と、選択時の枠（CAD-373）は従来通り残す。 */
      g += `<rect x="${x0}" y="${y0}" width="${lw}" height="${ld}" fill="#fff" fill-opacity="0.01"/>`
        + waterPlanArt("wc",0,c[0],c[1],lw,ld);
    } else if (o.k === "tearai"){
      /* CAD-555：手洗いも絵（水栓が奥＝壁側、丸い前面が手前）で描く。グループの rotate（dir）がそのまま効く。
         外枠（選択時の色・当たり判定）は従来通り残す。 */
      g += `<rect x="${x0}" y="${y0}" width="${lw}" height="${ld}" rx="3" fill="none" stroke="${isSel ? "#FF00C8" : col}" stroke-width="1.6"/>`   /* CAD-586：白い下地はやめ、床を見せる（枠線は残す） */
        + planImg554(PLANIMG555.tearai, x0, y0, lw);
    } else {
      /* CAD-555：浴槽も絵（排水口が右端＝従来の線画と同じ側）で描く。外枠は従来通り残す。 */
      g += `<rect x="${x0}" y="${y0}" width="${lw}" height="${ld}" rx="4" fill="none" stroke="${isSel ? "#FF00C8" : col}" stroke-width="1.8"/>`   /* CAD-586：白い下地はやめ、床を見せる（枠線は残す） */
        + waterPlanArt("bath",0,c[0],c[1],lw,ld);
    }
    g += `</g>`;
    if (isSel && Date.now() - flashAt < 2500){ g += pulseAt(c); flashClear(); }
    return g;
  };
  // 置いた場所の「部屋」（仕切りで囲まれた所）を探す。家全体の時は、まだ部屋ではない
  function roomRectAt(o){
    const R = roomsCalc(), i = Math.floor((o.x - R.b.x0) / R.st), j = Math.floor((o.y - R.b.y0) / R.st);
    if (i < 0 || j < 0 || i >= R.NX || j >= R.NY) return null;
    const cid = R.comp[j * R.NX + i], r = R.rooms.find(q => q.cid === cid); if (!r) return null;
    let i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1;
    r.cells.forEach(k => { const a = k % R.NX, b = (k - a) / R.NX; i0 = Math.min(i0, a); i1 = Math.max(i1, a); j0 = Math.min(j0, b); j1 = Math.max(j1, b); });
    const rc = {x0: R.b.x0 + i0 * R.st, y0: R.b.y0 + j0 * R.st, x1: R.b.x0 + (i1 + 1) * R.st, y1: R.b.y0 + (j1 + 1) * R.st};
    if ((rc.x1 - rc.x0) * (rc.y1 - rc.y0) > 0.7 * areaMM()) return null;
    return rc;
  }
  // 壁の線にそろえる（部屋の升目は壁の厚み分だけ小さいので、いちばん近い壁の線まで広げる）
  function snapRect(rc){
    const xs = [], ys = [];
    (S.parts2D || []).filter(q => pState(q) !== "remove").forEach(q => { xs.push(q.x1, q.x2); ys.push(q.y1, q.y2); });
    pts().forEach(q => { xs.push(q[0]); ys.push(q[1]); });
    const sn = (v, arr) => { let best = v, bd = 250; arr.forEach(a => { const d = Math.abs(a - v); if (d < bd){ bd = d; best = a; } }); return best; };
    return {x0: sn(rc.x0, xs), y0: sn(rc.y0, ys), x1: sn(rc.x1, xs), y1: sn(rc.y1, ys)};
  }
  let lastSig = "";
  window.syncFixtures = function(){
    if (!S.edges || !Array.isArray(S.tenken)) return false;
    const icons = S.tenken.filter(o => o.k === "bath");   /* CAD-30：便器は部屋にしない（浴槽だけ自動で部屋にする） */
    if (!icons.length && !(S.zones || []).some(z => z.fid)) { lastSig = ""; return false; }
    icons.forEach(o => { if (!o.fid) o.fid = "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4); });
    const sig = JSON.stringify([icons.map(o => [o.fid, o.k, o.x, o.y]), (S.parts2D || []).map(q => [q.x1, q.y1, q.x2, q.y2, pState(q)]), S.edges, (S.zones || []).filter(z => !z.fid).length]);
    if (sig === lastSig) return false;
    S.zones = S.zones || [];
    // 自分で作った枠をいったん外して、部屋を数え直す（枠が部屋を小さくしないように）
    const mine = S.zones.filter(z => z.fid); S.zones = S.zones.filter(z => !z.fid);
    const want = {};
    // 便器のトイレ範囲（CAD-29）：専用の小さい部屋なら部屋全体。それ以外（オープンな部屋・広い部屋・
    // 風呂などと一緒の部屋）は、部屋名を変えず、便器の周りだけ（背中の壁から910mm・幅1,820mm）をトイレにする。
    function wcZoneRect(o, rc){
      const area = rc ? (rc.x1 - rc.x0) * (rc.y1 - rc.y0) : Infinity;
      const shared = rc ? icons.some(q => q !== o && q.x > rc.x0 && q.x < rc.x1 && q.y > rc.y0 && q.y < rc.y1) : false;
      if (rc && area <= 3.5e6 && !shared) return Object.assign({k: "toilet"}, snapRect(rc));
      const W = 1820, D = 910, d = o.d || 700, g = 5, dir = o.dir || "n";
      let x0, y0, x1, y1;
      if (dir === "s"){ y1 = o.y + d / 2 + g; y0 = y1 - D; x0 = o.x - W / 2; x1 = o.x + W / 2; }
      else if (dir === "w"){ x0 = o.x - d / 2 - g; x1 = x0 + D; y0 = o.y - W / 2; y1 = o.y + W / 2; }
      else if (dir === "e"){ x1 = o.x + d / 2 + g; x0 = x1 - D; y0 = o.y - W / 2; y1 = o.y + W / 2; }
      else { y0 = o.y - d / 2 - g; y1 = y0 + D; x0 = o.x - W / 2; x1 = o.x + W / 2; }
      let B = rc; if (!B){ try { B = bbox(); } catch(e){ B = null; } }
      if (B){
        if (x1 - x0 >= B.x1 - B.x0){ x0 = B.x0; x1 = B.x1; } else if (x0 < B.x0){ x1 += B.x0 - x0; x0 = B.x0; } else if (x1 > B.x1){ x0 -= x1 - B.x1; x1 = B.x1; }
        if (y1 - y0 >= B.y1 - B.y0){ y0 = B.y0; y1 = B.y1; } else if (y0 < B.y0){ y1 += B.y0 - y0; y0 = B.y0; } else if (y1 > B.y1){ y0 -= y1 - B.y1; y1 = B.y1; }
      }
      if (x1 - x0 < 300 || y1 - y0 < 300) return rc ? Object.assign({k: "toilet"}, snapRect(rc)) : null;
      return {k: "toilet", rng: 1, x0: Math.round(x0), y0: Math.round(y0), x1: Math.round(x1), y1: Math.round(y1)};
    }
    icons.forEach(o => { const rc = roomRectAt(o); if (o.k === "wc"){ const zr = wcZoneRect(o, rc); if (zr) want[o.fid] = zr; } else if (rc) want[o.fid] = Object.assign({k: KMAP[o.k]}, snapRect(rc)); });
    // 部屋が見つからない時でも、今ある自分の枠は消さない（置いた便器でトイレが消える不具合の直し）
    mine.forEach(z => { if (!want[z.fid] && icons.some(o => o.fid === z.fid)) want[z.fid] = {k: z.k, x0: z.x0, y0: z.y0, x1: z.x1, y1: z.y1}; });
    const same = mine.length === Object.keys(want).length && mine.every(z => want[z.fid] && want[z.fid].k === z.k && want[z.fid].x0 === z.x0 && want[z.fid].y0 === z.y0 && want[z.fid].x1 === z.x1 && want[z.fid].y1 === z.y1);
    if (same){ S.zones = S.zones.concat(mine); lastSig = sig; return false; }
    Object.keys(want).sort((a, b) => (want[a].rng ? 1 : 0) - (want[b].rng ? 1 : 0)).forEach(fid => {
      const w = want[fid];
      placeAssign(w.k, {x0: w.x0, y0: w.y0, x1: w.x1, y1: w.y1});
      const nz = S.zones[S.zones.length - 1]; if (nz) nz.fid = fid;
    });
    fixAssign(); syncZoneExtras(); save();
    lastSig = JSON.stringify([icons.map(o => [o.fid, o.k, o.x, o.y]), (S.parts2D || []).map(q => [q.x1, q.y1, q.x2, q.y2, pState(q)]), S.edges, (S.zones || []).filter(z => !z.fid).length]);
    return true;
  };
  /* 旧 drawPlan ラッパー（別名 _dp）は段階1で blk02 の統合 drawPlan へ畳み込み済み（前段として取り込み。
     syncFixtures は window 全局のため、統合側からそのまま呼ぶ）。 */
})();

/* 旧 drawSelBarK ラッパー（別名 _sb・外側：wc・bath の時の後段のみ）は段階2で blk02 の統合 drawSelBarK へ畳み込み済み（後段の原文は統合側へ移設）。
   このブロックが読み込まれた事を統合側が判別できるよう、印だけを残す（HB 内部専用の印。registry の95種には含めない）。 */
HB.__dskSeg32 = true;
