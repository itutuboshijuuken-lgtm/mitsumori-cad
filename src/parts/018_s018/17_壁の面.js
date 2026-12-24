/* ================= CAD-189：壁の面は部屋ごとに独立 =================
本人の報告（2026-11-12）: 室内図でカウンターなどをある部屋の面に置くと、
裏側（隣）の部屋の面にも影響する。正しい形は「面は部屋ごとに独立」。
実態（probe189/189b で実測）:
 ・間仕切りの通常配置（側つき）は従来から正しく分かれていた。
 ・外壁は部屋の持ち分が無く、大きい部屋の面が小さい部屋の区間まで含むため、
   小さい部屋の区間に置いた物が大きい部屋の面に出て、触れてしまった。
 ・立体でなぞって置く物は間仕切りの側を持たず、両側の面に出た。
 ・立体図の選択は側を見ず、反対側の物まで選べた。
直し: 面のピースを「その部屋に実際に接している区間」だけに切り取り、
 面に出す物・触れる物をその区間で絞る。なぞり置きにも側を記録する。
 アクセントクロスは位置を持たないため、置いた部屋を記録して面で絞る
 （記録の無い既存分は従来通り壁単位）。見積・保存キーは無変更。 */
function accOf189(k, sd){
  try {
    var sr = (typeof selRoom === "function") ? selRoom() : null;
    var R = roomsCalc();
    var f = (S.fx || []).find(function(q){ return q.k === "accent" && q.w === k && (!sd || !q.sd || q.sd === sd) && (!q.rm || (sr && q.rm === sr.cid) || !(R && R.byCid && R.byCid[q.rm])); });
    return f ? (f.pat || "gray") : null;
  } catch(e){ return accOf(k, sd); }
}
function fxSvgFace189(gF, backs, F){
  var hide = null;
  try {
    hide = new Set();
    var g = fxProj();
    var pr = function(q){ return q[0] * F.r[0] + q[1] * F.r[1]; }, po = pr(F.o);
    (S.fx || []).forEach(function(f, idx){
      if (f.k === "accent") return;
      var pcs = F.pieces.filter(function(pc){ return pc.k === f.w; });
      if (!pcs.length) return;
      var w = fxWall(g, f.w);
      var X = function(u){ return pr([w.a[0] + w.ux * u, w.a[1] + w.uy * u]) - po; };
      var a = X(f.u), b = X(f.u + (f.len || 0)), lo = Math.min(a, b), hi = Math.max(a, b);
      var vis = pcs.some(function(pc){ return hi >= pc.x0 - 60 && lo <= pc.x1 + 60; });
      if (!vis) hide.add(idx);
    });
  } catch(e){ hide = null; }
  window.__fxHide189 = hide;
  try { return fxSvg(gF, backs); } finally { window.__fxHide189 = null; }
}
// 1面を、部屋の中から見た図（展開図）にする
function faceSvg(F, fi){
  const Hc = chEff(), L = F.len, U = Math.max(1, L / 230), pr = q => q[0] * F.r[0] + q[1] * F.r[1], po = pr(F.o);
  const gF = {p: pts(), H: Hc, U, PJ: (x, y, z) => [pr([x, y]) - po, Hc - z], sides: {}, noAccLabel: true};
  /* CAD-547：この部屋が土間（玄関）の時は、室内ドアの下に段差を描く。段差の高さは仕様の既存の設定「土台の上から床（FL）まで」S.dfl（既定40mm）＝3Dの土間段差と同じ値 */
  let step547 = 0;
  try {
    const sr547 = selRoom();
    if (sr547){
      let isD547 = false;
      try { isD547 = !!(HB.__effFk282 && HB.__effFk282(sr547) === "flDoma"); } catch (e) {}
      if (!isD547 && (S.zones || []).some(z => z.k === "doma")){
        const RC547 = roomsCalc(), area547 = sr547.cells.length * RC547.st * RC547.st; let ov547 = 0;
        (S.zones || []).filter(z => z.k === "doma").forEach(z => { const zx0 = Math.min(z.x0, z.x1), zx1 = Math.max(z.x0, z.x1), zy0 = Math.min(z.y0, z.y1), zy1 = Math.max(z.y0, z.y1); sr547.cells.forEach(k => { const i = k % RC547.NX, j = (k - i) / RC547.NX, cx0 = RC547.b.x0 + i * RC547.st, cy0 = RC547.b.y0 + j * RC547.st; ov547 += Math.max(0, Math.min(cx0 + RC547.st, zx1) - Math.max(cx0, zx0)) * Math.max(0, Math.min(cy0 + RC547.st, zy1) - Math.max(cy0, zy0)); }); });
        isD547 = area547 > 0 && ov547 >= area547 * .5;
      }
      if (isD547) step547 = Math.max(0, +(S.dfl ?? 40));
    }
  } catch (e) {}
  /* CAD-548：土間の部屋では、段の上端に框、壁の足元に巾木を描く（表示のみ・見積は変えない）。
     框の帯の高さ＝アプリ内の定価データにある付け框（ノダ FHS-10/11：長さ×120/150×厚さ30）の30mm。
     巾木の帯の高さ＝アプリが土間・和室用に使う巾木受け 30×105 の105mm（仕上げ巾木その物の高さ設定はアプリ内に無いため、土間で使う受けの寸法に合わせた）。 */
  const KAM548 = 30, HAB548 = 105;
  const backs = [];
  F.pieces.forEach(pc => { backs[pc.k] = true; if (pc.k >= 100) gF.sides[pc.k] = pc.side; });
  let h = `<rect x="0" y="0" width="${L}" height="${Hc}" fill="#EEF0F3" stroke="#B9C0C9" stroke-width="${U * 1.2}" stroke-dasharray="${U * 6} ${U * 4}"/>`;
  F.pieces.forEach(pc => {
    const ac = accOf189(pc.k, pc.side), fill = ac ? ACC[ac][1] : (HB.__trade === "cross" && crossWallOn() ? "#FFF3B0" : "#F7F4EE");
    if (pc.H > 0) h += `<rect x="${pc.x0}" y="${pc.tp ? 0 : Hc - pc.H}" width="${pc.x1 - pc.x0}" height="${pc.H}" fill="${fill}" stroke="#7C7266" stroke-width="${U * 1.5}"/>`;   /* CAD-292: 垂れ壁は天井側に描く。開放（高さ0）は壁面なし */
    if (ac) h += `<text x="${(pc.x0 + pc.x1) / 2}" y="${Hc - pc.H + U * 16}" text-anchor="middle" class="halo" style="font-size:${U * 8}px;font-weight:900;fill:#5A4A2A">アクセント ${ACC[ac][0]}</text>`;
  });
  // 窓・ドア（平面図で置いた位置のとおり）
  const g = fxProj();
  F.pieces.forEach(pc => {
    const w = fxWall(g, pc.k), at = u => pr([w.a[0] + w.ux * u, w.a[1] + w.uy * u]) - po;
    const on = (S.sashes || []).filter(sa => sa.drawn && sa.host && ((pc.k < 100 && sa.host.t === "e" && sa.host.i === pc.k) || (pc.k >= 100 && sa.host.t === "p" && sa.host.i === pc.k - 100)));
    const even = pc.k < 100 ? (S.sashes || []).filter(sa => !(sa.drawn && sa.host) && sa.wall === pc.k).flatMap(sa => Array(sa.n || 1).fill(sa)) : [];
    const list = on.map(sa => ({sa, u0: Math.max(0, Math.min(sa.pos || 0, w.L - sa.w))}));
    { const uR = [(pc.x0 + po - pr(w.a)) * pc.sgn, (pc.x1 + po - pr(w.a)) * pc.sgn], uLo = Math.min(uR[0], uR[1]), uHi = Math.max(uR[0], uR[1]); for (let li = list.length - 1; li >= 0; li--){ const it9 = list[li]; if (it9.u0 + it9.sa.w < uLo - 1 || it9.u0 > uHi + 1) list.splice(li, 1); } }   // CAD-189: この面の区間に無い窓・ドアは出さない
    if (even.length){ const tw = even.reduce((x, sa) => x + sa.w, 0), gap = Math.max(0, (w.L - tw) / (even.length + 1)); let u = gap; even.forEach(sa => { list.push({sa, u0: Math.min(u, w.L - sa.w)}); u += sa.w + gap; }); }
    /* CAD-548：巾木（土間の部屋だけ）。壁の足元に帯を描く。土間の面・床の面まで届く建具（玄関ドア・室内ドア・掃き出し等）の所は空ける */
    if (step547 > 0 && pc.H > 0 && !pc.tp){
      const cuts548 = [];
      list.forEach(({sa, u0}) => {
        const dr548 = /玄関|勝手口|室内ドア|クローゼット/.test(sa.cat), sl548 = MS966(sa) != null ? MS966(sa) : (dr548 || /掃き出し/.test(sa.cat) ? 0 : 2030 - sa.h), st548 = /室内ドア|クローゼット/.test(sa.cat) ? step547 : 0;
        if (sl548 + st548 <= step547){ const a = at(u0), b = at(u0 + sa.w); cuts548.push([Math.min(a, b), Math.max(a, b)]); }
      });
      let segs548 = [[pc.x0, pc.x1]];
      cuts548.forEach(([c0, c1]) => { const nx = []; segs548.forEach(([s0, s1]) => { if (c1 <= s0 || c0 >= s1){ nx.push([s0, s1]); return; } if (c0 > s0) nx.push([s0, c0]); if (c1 < s1) nx.push([c1, s1]); }); segs548 = nx; });
      segs548.forEach(([s0, s1]) => { if (s1 - s0 > 1) h += `<rect x="${s0}" y="${Hc - HAB548}" width="${s1 - s0}" height="${HAB548}" fill="#D9C7A7" stroke="#7C7266" stroke-width="${U * 1.5}"/>`; });
    }
    list.forEach(({sa, u0}) => {
      const door = /玄関|勝手口|室内ドア|クローゼット/.test(sa.cat), sill = MS966(sa) != null ? MS966(sa) : (door || /掃き出し/.test(sa.cat) ? 0 : 2030 - sa.h);
      const xa = at(u0), xb = at(u0 + sa.w);
      /* CAD-547：土間の部屋では、室内ドア・クローゼットは床（FL）の高さにあり、下に段差の面が出る */
      const st547 = (step547 > 0 && /室内ドア|クローゼット/.test(sa.cat)) ? step547 : 0;
      if (st547){
        /* CAD-548：段の上端は框（ドアと同じ木の色の帯）。段が框より高い時は、框の下に段の面が残る */
        const kh548 = Math.min(st547, KAM548);
        if (st547 > kh548) h += `<rect x="${Math.min(xa, xb)}" y="${Hc - st547 + kh548}" width="${Math.abs(xb - xa)}" height="${st547 - kh548}" fill="#8A6D4A" stroke="#3E4A57" stroke-width="${U * 1.5}"/>`;
        h += `<rect x="${Math.min(xa, xb)}" y="${Hc - st547}" width="${Math.abs(xb - xa)}" height="${kh548}" fill="#C9A36B" stroke="#3E4A57" stroke-width="${U * 1.5}"/>`;
      }
      h += `<rect x="${Math.min(xa, xb)}" y="${Hc - sill - st547 - sa.h}" width="${Math.abs(xb - xa)}" height="${sa.h}" fill="${door ? "#C9A36B" : "#A9C8E6"}" stroke="#3E4A57" stroke-width="${U * 1.5}"/>`;
    });
  });
  /* CAD-1172（翔伍 12/16「立面図でも置く時とかマス目が出た方がわかりやすそう」→455のマス）：置く・選んで動かす間だけ、柱・間柱の位置の縦線と、床から455ごとの横線を薄く出す（物より後ろ） */
  try { if (fxPending || (sel && sel.t === "fx" && S.fx[sel.i])){ let g72 = "";
    (F.pieces || []).forEach(pc => { const wl = fxWall(gF, pc.k); if (!wl) return; const xs = []; let ps = []; try { ps = fxPostsOn1119(pc.k); } catch(e){}
      if (ps.length) ps.forEach(q => xs.push(pr([wl.a[0] + wl.ux * q.t, wl.a[1] + wl.uy * q.t]) - po));
      else { const WL = Math.hypot((wl.b ? wl.b[0] : wl.a[0] + wl.ux * (wl.L || 0)) - wl.a[0], (wl.b ? wl.b[1] : wl.a[1] + wl.uy * (wl.L || 0)) - wl.a[1]) || wl.L || 0; for (let t = 0; t <= WL + 1; t += 455) xs.push(pr([wl.a[0] + wl.ux * t, wl.a[1] + wl.uy * t]) - po); }
      xs.forEach(x => { if (x >= pc.x0 - 1 && x <= pc.x1 + 1) g72 += `<path d="M ${x} 0 V ${Hc}"/>`; });
      for (let z = 455; z < Hc; z += 455) g72 += `<path d="M ${pc.x0} ${Hc - z} H ${pc.x1}"/>`; });
    if (g72) h += `<g data-grid1172="1" stroke="#7FA6D3" stroke-width="${U * .8}" stroke-dasharray="${U * 4} ${U * 3}" fill="none" opacity=".75">${g72}</g>`; } } catch(e){}
  h += fxSvgFace189(gF, backs, F);
  const selected = sel && sel.t==="fx" && S.fx[sel.i];
  if(selected && selected.k!=="accent"){
    const piece=F.pieces.find(p=>p.k===selected.w && !(selected.w>=100 && selected.sd && p.side && selected.sd!==p.side));
    if(piece){
      const wall=fxWall(gF,selected.w), x=pr([wall.a[0]+wall.ux*selected.u,wall.a[1]+wall.uy*selected.u])-po;
      if(x>=piece.x0-1 && x<=piece.x1+1){
        const dx=Math.max(10*U,Math.min(L-10*U,x+(x>L/2?-12:12)*U)),y=Hc-selected.z,ty=Math.max(12*U,Math.min(Hc-5*U,(Hc+y)/2));
        h+=`<g data-editheight556="1" fill="#245d90"><path d="M ${dx} ${Hc} V ${y} M ${dx-3*U} ${y} h ${6*U} M ${dx-3*U} ${Hc-2*U} h ${6*U}" stroke="#245d90" stroke-width="${U}" fill="none"/><text x="${dx}" y="${ty}" text-anchor="${dx>L/2?'end':'start'}" font-size="${10*U}" style="paint-order:stroke;stroke:white;stroke-width:${2*U}">${fmt(selected.z)} mm</text></g>`;
      }
    }
  }
  // 模様のidを図ごとに分ける（同じページに図が何枚もあるため）
  h = h.replace(/(id="|url\(#)(fx(?:Tile|Wood|Dot|Plank|Shikkui))/g, `$1$2_${fi}`);
  // 面の外（隣の部屋の分）は切り取る
  return `<svg viewBox="0 0 ${L} ${Hc}" data-fi="${fi}" preserveAspectRatio="xMidYMid meet" style="display:block;width:100%;height:auto;max-height:260px;cursor:crosshair;background:#fff;border-radius:8px;touch-action:manipulation"><defs><clipPath id="fcClip${fi}"><rect x="0" y="0" width="${L}" height="${Hc}"/></clipPath></defs><g clip-path="url(#fcClip${fi})">${h}</g></svg>`;
}
let elevFaces = [];
function drawElev(){
  const box = $("elevBox"), card = $("iso") && $("iso").parentNode; if (!box || !card) return;
  const on = elevOn();
  box.style.display = on ? "grid" : "none"; card.hidden = on;
  const rr = $("rotL") && $("rotL").parentNode; if (rr) rr.hidden = on;
  if (!on){ box.innerHTML = ""; elevFaces = []; return; }
  elevFaces = roomFaces();
  box.innerHTML = elevFaces.map((F, fi) => `<div class="card" style="padding:8px;margin:0"><div style="display:flex;align-items:baseline;gap:8px;margin-bottom:6px"><b style="font-size:17px">${F.name}</b><span style="font-weight:800;color:#C2571A;font-size:14px">${roomLbl(selRoom())}の壁</span><span class="hint" style="margin:0">幅 ${fmt(F.len)}${F.pieces.some(pc => pc.k >= 100) ? "・間仕切り" : ""}${F.pieces.length ? "" : "・壁なし"}</span></div>${faceSvg(F, fi)}</div>`).join("") + `<div class="hint" style="margin:2px 2px 0">コ＝コンセント　SW＝スイッチ</div>`;
}
// 展開図の上の点 → どの壁の、どこか
function faceWallAt(F, x, z){
  const pc = F.pieces.find(p => x >= p.x0 - 20 && x <= p.x1 + 20 && z <= p.H + 20); if (!pc) return null;
  const w = fxWall(fxProj(), pc.k), P = [F.o[0] + F.r[0] * x, F.o[1] + F.r[1] * x];
  const u = (P[0] - w.a[0]) * w.ux + (P[1] - w.a[1]) * w.uy;
  return {w: pc.k, u: Math.max(0, Math.min(w.L, u)), z: Math.max(0, Math.min(pc.H, z)), sd: pc.side};
}
// 展開図の上で、置いてある物を探す（mm で近さを見る）
function faceHitItem(F, x, z){
  const pr = q => q[0] * F.r[0] + q[1] * F.r[1], po = pr(F.o), g = fxProj(); let best = -1, bd = Infinity;
  (S.fx || []).forEach((f, i) => {
    if (f.k === "accent") return;
    const pc = F.pieces.find(p => p.k === f.w); if (!pc) return;
    if (f.w >= 100 && f.sd && pc.side && f.sd !== pc.side) return;
    const w = fxWall(g, f.w), X = u => pr([w.a[0] + w.ux * u, w.a[1] + w.uy * u]) - po;
    { const xa = X(f.u), xb = X(f.u + (f.len || 0)); if (Math.max(xa, xb) < pc.x0 - 30 || Math.min(xa, xb) > pc.x1 + 30) return; }   // CAD-189: この面の区間の外の物は触れない
    let d;
    if (FK[f.k][1] === "pt"){ d = Math.hypot(x - X(f.u), z - f.z); if (d > 200) return; }
    else if (FK[f.k][1] === "seg"){
      if (f.v){ const dz = z < f.z ? f.z - z : z > f.z + f.len ? z - f.z - f.len : 0; d = Math.hypot(x - X(f.u), dz); }
      else { const a = X(f.u), b = X(f.u + f.len), lo = Math.min(a, b), hi = Math.max(a, b), dx = x < lo ? lo - x : x > hi ? x - hi : 0; d = Math.hypot(dx, z - f.z); }
      if (d > 160) return;
    } else {
      const a = X(f.u), b = X(f.u + f.len), lo = Math.min(a, b), hi = Math.max(a, b);
      if (x < lo - 60 || x > hi + 60 || z < f.z - 60 || z > f.z + f.hgt + 60) return; d = 50;
    }
    if (d < bd){ bd = d; best = i; }
  });
  return best;
}
// 部屋の名前・面積：置いた物（カウンター・キッチンなど）と重ならない場所へ少しずらす
function rlAvoid(c, P, wide){
  const boxes = [];
  (S.tenken || []).forEach(q => { try {
    if (q.k === "counter"){ const ps = ctPoly(q).map(v => P(v)), xs = ps.map(v => v[0]), ys = ps.map(v => v[1]); boxes.push([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]); }
    else { const [hx, hy] = tkExt(q), a = P([q.x - hx, q.y - hy]), b = P([q.x + hx, q.y + hy]); boxes.push([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]); }
  } catch(e){} });
  const hw = wide ? 52 : 22, ht = wide ? 40 : 18, hit = p => boxes.some(b => p[0] + hw > b[0] && p[0] - hw < b[2] && p[1] - ht < b[3] && p[1] + 38 > b[1]);
  if (!hit(c)) return c;
  for (const d of [[0, -30], [0, 30], [-40, 0], [40, 0], [0, -55], [0, 55], [-60, 0], [60, 0]]){ const p = [c[0] + d[0], c[1] + d[1]]; if (!hit(p)) return p; }
  return c;
}
function roomLabelsSvg(P, top){
  const R = roomsCalc(), sr = selRoom(); let h = ""; R._hd = 0;
  R.rooms.forEach(r => {
if (top === "tint"){ if (!roomZoneKind(r) && S.parts2D && S.parts2D.length && R.rooms.length > 1 && roomNonRect(r, R)) h += roomTint(r, R, P); return; }
    const c = rlAvoid(P(r.p), P, !!sr && sr.cid === r.cid), on = !!sr && sr.cid === r.cid;
    /* CAD-258：部屋の名前・面積は部屋の枠の中に収める（入らなければ名前を小さくし、位置を枠内へ寄せる） */
    const nm258 = roomShort(r, R, P);
    let cx258 = c[0], cy258 = c[1], fs258 = 20, ax258 = c[0];
    if (R && r.cells && r.cells.length){
      let i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1;
      r.cells.forEach(k => { const ii = k % R.NX, jj = (k - ii) / R.NX; if (ii < i0) i0 = ii; if (ii > i1) i1 = ii; if (jj < j0) j0 = jj; if (jj > j1) j1 = jj; });
      const pa = P([R.b.x0 + i0 * R.st, R.b.y0 + j0 * R.st]), pb = P([R.b.x0 + (i1 + 1) * R.st, R.b.y0 + (j1 + 1) * R.st]);
      const rx0 = Math.min(pa[0], pb[0]) + 2, rx1 = Math.max(pa[0], pb[0]) - 2, ry0 = Math.min(pa[1], pb[1]) + 2, ry1 = Math.max(pa[1], pb[1]) - 2;
      const clampC258 = (ctr, w) => (rx1 - rx0 >= w) ? Math.max(rx0 + w / 2, Math.min(rx1 - w / 2, ctr)) : (rx0 + rx1) / 2;
      if (nm258){ const wAt = f => [...nm258].length * f * 0.98 + 4; if (wAt(fs258) > rx1 - rx0) fs258 = Math.max(11, Math.floor(fs258 * (rx1 - rx0) / wAt(fs258))); cx258 = clampC258(c[0], wAt(fs258)); }
      ax258 = clampC258(c[0], (String(fmt(r.area, 1)) + "㎡").length * 11 * 0.62 + 4);
      const yMin258 = ry0 + fs258 * 0.8, yMax258 = ry1 - 19;
      cy258 = yMax258 >= yMin258 ? Math.max(yMin258, Math.min(yMax258, c[1])) : (ry0 + ry1) / 2 - 3;
    }
    { const f1 = roomFinOf(r); /* CAD-197: UB の部屋に見積用に自動で付く仕上げなし（auto）は、図に「工事なし」のバッテンを描かない。手で切り替えた工事なしだけ描く */ if (f1 && !f1.auto && f1.f === "none" && f1.w === "none" && f1.c === "none") h += roomHatch(r, R, P) + `<text x="${cx258}" y="${cy258 + 32}" text-anchor="middle" class="halo" style="font-size:11px;font-weight:800;fill:#C62828;pointer-events:none">工事なし</text>`; }
{ const f2 = roomFinOf(r); if (f2 && f2.t && f2.f !== "none" && !(f2.f === "none" && f2.w === "none" && f2.c === "none")) h += `<text x="${cx258}" y="${cy258 + 32}" text-anchor="middle" class="halo" style="font-size:11px;font-weight:800;fill:#2F6B5F;pointer-events:none">床 ${FT_LABEL[f2.t] || ""}</text>`; }
h += `<text x="${cx258}" y="${cy258}" text-anchor="middle" class="halo" style="font-size:${fs258}px;font-weight:900;fill:${on ? "#C2571A" : "#2563B0"};pointer-events:none">${nm258}</text><text x="${ax258}" y="${cy258 + 16}" text-anchor="middle" class="halo" style="font-size:11px;font-weight:700;fill:#5B6673;pointer-events:none">${fmt(r.area, 1)}㎡</text>`;
  });
  return h;
}
const FKCOL = {demo: "#C62828", outlet: "#1F2833", switch: "#5A4A2A", alarm: "#C2571A", hanger: "#2F6B4F", rail: "#1F2833", under: "#7A5C2E", rod: "#3E4A57", accent: "#A88B62", board: "#7A5226", tile: "#5E5A50", niche: "#4A4640", sconce: "#8A6A12", indirect: "#B07A12", curtbox: "#5A554D", shikkui: "#8C8270", waist: "#8F7F62", counter: "#6E5A3E", cshelf: "#7A6442"};
function fxSvg(g, backs){
  const pp = a => a.map(v => v.join(",")).join(" "), U = fxU(g), px = v => v * U, out = [], labs = [];
  const LB = (x, y, t, an, fs) => { const tw = [...t].length * fs * U * 0.95, x0 = an === "middle" ? x - tw / 2 : an === "start" ? x : x - tw; labs.push(`<polygon points="${x0},${y - fs * U} ${x0 + tw},${y + fs * U * 0.3}" fill="none" stroke="none"/>`); };
  out.push(fxDefs(g));
  const ELFX = ({elec: ["outlet", "switch", "alarm", "sconce", "indirect"], cross: ["accent", "niche"]})[HB.__trade] || [];
  const fxCen = f => { const w = fxWall(g, f.w), P = (u, z) => g.PJ(w.a[0] + w.ux * u, w.a[1] + w.uy * u, z), ty = FK[f.k][1]; return ty === "pt" ? P(f.u, f.z) : ty === "seg" ? (f.v ? P(f.u, f.z + f.len / 2) : P(f.u + f.len / 2, f.z)) : AREA.includes(f.k) ? P(f.u + f.len / 2, f.z + f.hgt / 2) : null; };
  (S.fx || []).forEach((f, idx) => { const st0 = out.length; fxOne(f, idx); if (HB.__trade && out.length > st0){ const seg = out.splice(st0); if (ELFX.includes(f.k)){ const c = fxCen(f); if (c) out.push(`<circle class="selBlink" cx="${c[0]}" cy="${c[1]}" r="${px(22)}" fill="#FFD400" fill-opacity=".22" stroke="#E0A800" stroke-width="${px(1.6)}" stroke-dasharray="${px(5)} ${px(4)}"/>`); out.push(...seg); } else out.push(`<g opacity=".3">${seg.join("")}</g>`); } });
  function fxOne(f, idx){
    if (!backs[f.w]) return;
    if (g.sides && f.w >= 100 && f.sd && g.sides[f.w] && f.sd !== g.sides[f.w]) return;   // 間仕切りの反対側の面に付けた物は出さない
    if (window.__fxHide189 && window.__fxHide189.has(idx)) return;   // CAD-189: その面の部屋の区間に無い物は出さない
    if (g.noAccLabel && f.k === "accent") return;
    const w = fxWall(g, f.w), P = (u, z) => g.PJ(w.a[0] + w.ux * u, w.a[1] + w.uy * u, z), col = FKCOL[f.k], isSel = !!sel && sel.t === "fx" && sel.i === idx;
    const A0 = P(f.u, f.z), A1 = P(f.u + 100, f.z), up = Math.max(1e-6, Math.hypot(A1[0] - A0[0], A1[1] - A0[1]) / 100);
    const sel8 = (pts2) => isSel ? `<polygon points="${pp(pts2)}" fill="none" stroke="#FF00C8" stroke-width="${px(3)}" pointer-events="none"/>` : "";   /* CAD-373：破線の外枠はやめ、物の輪郭その物をピンクに（静止） */
    if (FK[f.k][1] === "pt"){
      const c = P(f.u, f.z);
      if (f.k === "alarm"){
        const r = 55 * up;
        out.push(`<circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="#fff" stroke="${col}" stroke-width="${px(3)}"/>`);
        out.push(`<text x="${c[0]}" y="${c[1] + 25 * up}" text-anchor="middle" style="font-size:${70 * up}px;font-weight:900;fill:${col}">警</text>`);
        if (isSel) out.push(`<circle class="selRingRev" cx="${c[0]}" cy="${c[1]}" r="${r + px(6)}" fill="none" stroke="#FF00C8" stroke-width="${px(4)}" stroke-dasharray="${px(10)} ${px(6)}" pointer-events="none"/>`);   /* CAD-590：薄い破線の丸を復活（初期〜CAD-372 の形。CAD-373 で物の大きさに縮められた物） */
      } else {
        const hw = {outlet: 35, switch: 35, hanger: 50, sconce: 75}[f.k] || 50, hh = {outlet: 60, switch: 60, hanger: 50, sconce: 75}[f.k] || 50, q = [P(f.u - hw, f.z - hh), P(f.u + hw, f.z - hh), P(f.u + hw, f.z + hh), P(f.u - hw, f.z + hh)];
        out.push(`<polygon points="${pp(q)}" fill="#fff" stroke="${col}" stroke-width="${px(3)}"/>`);
        if (f.k === "outlet"){
          [[-22, -8], [8, 22]].forEach(([a, b]) => { const sl = [P(f.u + a, f.z - 30), P(f.u + b, f.z - 30), P(f.u + b, f.z + 30), P(f.u + a, f.z + 30)]; out.push(`<polygon points="${pp(sl)}" fill="${col}"/>`); });
        } else {
          const ch = {switch: "S", hanger: "干", sconce: "照", paper: "紙", tvwall: "TV", spot: "ス", pendant: "ペ", tv: "テ", lan: "L", usb: "U", sensor: "感", dimmer: "調", coat: "コ", doorphone: "ド", panel: "盤"}[f.k] || "", fs = f.k === "switch" ? 85 : f.k === "hanger" ? 70 : 100;
          out.push(`<text x="${c[0]}" y="${c[1] + fs * up * 0.36}" text-anchor="middle" style="font-size:${fs * up}px;font-weight:900;fill:${col}">${ch}</text>`);
        }
        { const lab = f.k === "outlet" ? "コ" : f.k === "switch" ? "SW" : ""; if (lab){ const lp = P(f.u + hw + 45, f.z); out.push(`<text x="${lp[0]}" y="${lp[1] + px(3)}" text-anchor="start" class="halo" style="font-size:${px(9)}px;font-weight:900;fill:${col}">${lab}</text>`); } }
        out.push(sel8(q));   /* CAD-373：45mm 広げた枠はやめ、物その物の輪郭にする */
      }
    } else if (AREA.includes(f.k)){
      const q = [P(f.u, f.z), P(f.u + f.len, f.z), P(f.u + f.len, f.z + f.hgt), P(f.u, f.z + f.hgt)];
      const a = P(f.u, f.z), b = P(f.u + f.len, f.z + f.hgt), tp = P(f.u + f.len / 2, f.z + f.hgt + 90), lt = `${FK[f.k][0]} ${fmt(f.len)}×${fmt(f.hgt)}`;
      if (f.k === "kuri"){
        /* CAD-222: くりぬき＝壁を貫通した穴。枠＋中を暗く塗って「抜けている」見た目にする */
        const ins = 45, qi = [P(f.u + ins, f.z + ins), P(f.u + f.len - ins, f.z + ins), P(f.u + f.len - ins, f.z + f.hgt - ins), P(f.u + ins, f.z + f.hgt - ins)];
        out.push(`<polygon points="${pp(q)}" fill="#6B5636" stroke="${col}" stroke-width="${px(3)}"/>`);
        out.push(`<polygon points="${pp(qi)}" fill="#171310" stroke="${col}" stroke-width="${px(1.5)}"/>`);
      } else if (f.k === "niche"){
        const ins = 45, qi = [P(f.u + ins, f.z + ins), P(f.u + f.len - ins, f.z + ins), P(f.u + f.len - ins, f.z + f.hgt - ins), P(f.u + ins, f.z + f.hgt - ins)];
        out.push(`<polygon points="${pp(q)}" fill="#EFEBE4" stroke="${col}" stroke-width="${px(3)}"/>`);
        out.push(`<polygon points="${pp(qi)}" fill="#8F8A80" stroke="${col}" stroke-width="${px(1.5)}"/>`);
        if (f.nb === "waku"){ const qs = [P(f.u + ins - 15, f.z + ins - 10), P(f.u + f.len - ins + 15, f.z + ins - 10), P(f.u + f.len - ins + 15, f.z + ins + 18), P(f.u + ins - 15, f.z + ins + 18)]; out.push(`<polygon points="${pp(qs)}" fill="#C9A877" stroke="#8A6A3A" stroke-width="${px(1.2)}"/>`); }
      } else if (f.k === "board" || f.k === "tile" || f.k === "shikkui" || f.k === "demo"){
        const fl = {board: "url(#fxPlank)", tile: "url(#fxTile)", shikkui: "url(#fxShikkui)", demo: "rgba(198,40,40,.28)"}[f.k];
        out.push(`<polygon points="${pp(q)}" fill="${fl}" stroke="${col}" stroke-width="${px(2)}"/>`);
      } else if (["waist", "counter", "cshelf"].includes(f.k)){
        const FILL = {waist: "#E6DDCB", counter: "#C9B48A", cshelf: "#B9A27A"}[f.k];
        out.push(`<polygon points="${pp(q)}" fill="${FILL}" stroke="${col}" stroke-width="${px(2.5)}"/>`);
      } else if (f.k === "curtbox"){
        out.push(`<polygon points="${pp(q)}" fill="#B3ADA2" stroke="${col}" stroke-width="${px(2.5)}"/>`);
      } else {
        out.push(`<polygon points="${pp(q)}" fill="#F3E7CF" stroke="${col}" stroke-width="${px(2)}"/>`);
        out.push(`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col}" stroke-width="${px(1.5)}"/>`);
      }
      LB(tp[0], tp[1], lt, "middle", 8);
      out.push(`<text x="${tp[0]}" y="${tp[1]}" text-anchor="middle" class="halo" style="font-size:${px(8)}px;font-weight:900;fill:${col}">${lt}</text>`);
      out.push(sel8(q.map(v => [v[0], v[1]])));
    } else if (FK[f.k][1] === "seg"){
      const a = f.v ? P(f.u, f.z) : P(f.u, f.z), b = f.v ? P(f.u, f.z + f.len) : P(f.u + f.len, f.z);
      const m = f.v ? P(f.u + 130, f.z + f.len / 2) : P(f.u + f.len / 2, f.z + 130), lt = `${FK[f.k][0]} ${fmt(f.len)}`;
      out.push(`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${isSel ? "#FF00C8" : col}" stroke-width="${px(f.k === "rail" ? 4 : f.k === "indirect" ? 6 : 3)}" stroke-linecap="round"${f.k === "indirect" ? ` stroke-dasharray="${px(14)} ${px(7)}"` : ""}/>`);
      out.push(`<circle cx="${a[0]}" cy="${a[1]}" r="${px(3.5)}" fill="${col}"/><circle cx="${b[0]}" cy="${b[1]}" r="${px(3.5)}" fill="${col}"/>`);
      LB(m[0], m[1], lt, f.v ? "start" : "middle", 8);
      out.push(`<text x="${m[0]}" y="${m[1]}" text-anchor="${f.v ? "start" : "middle"}" class="halo" style="font-size:${px(8)}px;font-weight:800;fill:${col}">${lt}</text>`);
    } else {
      const m = P(w.L / 2, w.H * 0.92);
      const lt = `アクセント ${ACC[f.pat || "gray"][0]}`; LB(m[0], m[1], lt, "middle", 8);
      out.push(`<text x="${m[0]}" y="${m[1]}" text-anchor="middle" class="halo" style="font-size:${px(8)}px;font-weight:900;fill:#5A4A2A">${lt}</text>`);
    }
  }
  return out.join("") + labs.join("");
}
// 4面の立面図をタップしたとき：その壁の、その場所に置く
document.addEventListener("click", e => {
  const svg = e.target.closest && e.target.closest("#elevBox svg[data-fi]"); if (!svg) return;
  const F = elevFaces[+svg.dataset.fi]; if (!F) return;
  const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(svg.getScreenCTM().inverse());
  const x = q.x, z = chEff() - q.y;
  { const i0 = faceHitItem(F, x, z); if (i0 >= 0){ sel = {t: "fx", i: i0}; drawRoom(); return; } }
  if (fxPending){
    const hit = faceWallAt(F, x, z);
    if (!hit){ toast("壁の上をタップしてください"); return; }
    fxPlace(hit); return;
  }
  const i = faceHitItem(F, x, z);
  sel = i >= 0 ? {t: "fx", i} : null; drawRoom();
});
// 3Dで付けた物をタップで選ぶ（近い物。無ければ -1）
function fxHitItem(q){
  const g = fxProj(), B = fxBacks(g), U = fxU(g); let best = -1, bd = Infinity;
  const segD = (p, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1; let t = ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / L2; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy); };
  (S.fx || []).forEach((f, i) => {
    if (!B[f.w]) return; const w = fxWall(g, f.w); if (f.w >= 100 && f.sd){ const vn9 = partVisibleNormal(f.w - 100); if (((vn9[0] * -w.uy + vn9[1] * w.ux) >= 0 ? 1 : -1) !== f.sd) return; } const P = (u, z) => g.PJ(w.a[0] + w.ux * u, w.a[1] + w.uy * u, z);   // CAD-189: 反対側の面の物は選ばない
    const A0 = P(f.u, f.z), A1 = P(f.u + 100, f.z), up = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]) / 100 || 0.01;
    let d, thr;
    if (FK[f.k][1] === "pt"){ const c = P(f.u, f.z); d = Math.hypot(q.x - c[0], q.y - c[1]); thr = 150 * up; }
    else if (FK[f.k][1] === "seg"){ const a = P(f.u, f.z), b = f.v ? P(f.u, f.z + f.len) : P(f.u + f.len, f.z); d = segD([q.x, q.y], a, b); thr = 30 * U; }
    else if (AREA.includes(f.k)){ const c = P(f.u + f.len / 2, f.z + f.hgt / 2); d = Math.hypot(q.x - c[0], q.y - c[1]); thr = Math.max(30 * U, Math.hypot(f.len, f.hgt) * up * 0.5); }
    else return;
    if (d < thr && d < bd){ bd = d; best = i; }
  });
  return best;
}
function fxUI(){
  if (!$("fxMenu")) return;
  $("fxMenu").innerHTML = Object.keys(FK).map(k => `<button type="button" data-fk="${k}" aria-pressed="${fxPending === k}">${FK[k][0]}</button>`).join("");
  $("fxHint").textContent = elevOn()
    ? (fxPending ? `「${FK[fxPending][0]}」を置く場所を、上の壁の図でタップしてください（もう一度押すとやめます）` : "項目を選んでから壁の図をタップすると置けます。置いた物をタップすると、下のパネルで動かせます。")
    : (fxPending ? `「${FK[fxPending][0]}」を置く壁の面を、3Dでタップしてください（もう一度押すとやめます）` : "項目を選んでから、3Dの壁の面をタップすると置けます。");
  const list = S.fx || [];
  $("fxList").innerHTML = list.length ? list.map((f, i) => {
    const kind = FK[f.k][1];
    const info = AREA.includes(f.k) ? `幅 ${fmt(f.len)}・高さ ${fmt(f.hgt)}・下端 ${fmt(f.z)}mm` : kind === "pt" ? `高さ ${fmt(f.z)}mm` : kind === "seg" ? `長さ ${fmt(f.len)}mm・高さ ${fmt(f.z)}mm` : `壁1面・${ACC[f.pat || "gray"][0]}`;
    const bt = 'class="btn" type="button" style="min-height:38px;padding:0 8px;font-size:14px"';
    const btns = AREA.includes(f.k) ? `<button ${bt} data-fw="${i}">幅</button><button ${bt} data-fh="${i}">高さ</button><button ${bt} data-fz="${i}">位置</button>`
      : kind === "pt" ? `<button ${bt} data-fz="${i}">高さ</button>`
      : kind === "seg" ? `<button ${bt} data-fl="${i}">長さ</button><button ${bt} data-fz="${i}">高さ</button>`
      : f.k === "accent" ? `<button ${bt} data-fp="${i}">柄</button>` : "";
    return `<div class="sprow"><div>${FK[f.k][0]}<small>${info}</small></div><div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">${btns}<button class="btn sub" data-fd="${i}" type="button" style="min-height:38px;padding:0 10px;font-size:14px;color:var(--ng)">消す</button></div></div>`;
  }).join("") : `<div class="hint">まだ書き込みはありません</div>`;
  const setF = (i, key, v, L) => { pushUndo(); const f = S.fx[i]; f[key] = v; if (L && f.len != null){ f.len = Math.min(L, f.len); f.u = Math.max(0, Math.min(L - f.len, f.u)); } save(); drawRoom(); };
  const wl = i => fxWall(fxProj(), S.fx[i].w).L;
  $("fxList").querySelectorAll("[data-fz]").forEach(b => b.onclick = () => { const i = +b.dataset.fz, f = S.fx[i]; openPad({title: `${FK[f.k][0]} の${f.k === "under" ? "位置（下端）" : "高さ"}`, unit: "mm", value: f.z, done: v => { if (v) setF(i, "z", v); }}); });
  $("fxList").querySelectorAll("[data-fl]").forEach(b => b.onclick = () => { const i = +b.dataset.fl, f = S.fx[i], L = wl(i); openPad({title: `${FK[f.k][0]} の長さ`, unit: "mm", value: f.len, done: v => { if (v) setF(i, "len", Math.max(100, v), L); }}); });
  $("fxList").querySelectorAll("[data-fw]").forEach(b => b.onclick = () => { const i = +b.dataset.fw, f = S.fx[i], L = wl(i); openPad({title: "下地の幅（壁に沿う長さ）", unit: "mm", value: f.len, extra: [300, 455, 910, 1820].map(v => ({label: fmt(v), fn: () => { closePad(); setF(i, "len", Math.min(v, L), L); }})), done: v => { if (v) setF(i, "len", Math.min(Math.max(100, v), L), L); }}); });
  $("fxList").querySelectorAll("[data-fh]").forEach(b => b.onclick = () => { const i = +b.dataset.fh, f = S.fx[i]; openPad({title: "下地の高さ", unit: "mm", value: f.hgt, extra: [300, 450, 600].map(v => ({label: fmt(v), fn: () => { closePad(); setF(i, "hgt", v); }})), done: v => { if (v) setF(i, "hgt", Math.max(100, v)); }}); });
  $("fxList").querySelectorAll("[data-fp]").forEach(b => b.onclick = () => { const i = +b.dataset.fp; fxPickAccent(S.fx[i].pat || "gray", pat => { pushUndo(); S.fx[i].pat = pat; save(); drawRoom(); }); });
  $("fxList").querySelectorAll("[data-fd]").forEach(b => b.onclick = () => { pushUndo(); S.fx.splice(+b.dataset.fd, 1); save(); drawRoom(); });
}
// アクセントクロスの種類を選ぶ（置く前・後どちらでも）
function fxPickAccent(cur, cb){
  $("mbox").innerHTML = `<h3>アクセントクロス</h3><p class="hint" style="margin-top:0">壁1面を選んだ柄にします。ほかの壁は白のクロスのままです。</p>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${Object.keys(ACC).map(k => `<button type="button" data-acc="${k}" aria-pressed="${cur === k}" style="min-height:52px;border:1.5px solid ${cur === k ? "var(--ai)" : "var(--line)"};border-radius:8px;background:#fff;font-weight:800;display:flex;align-items:center;gap:8px;justify-content:flex-start;padding:0 10px"><span style="width:26px;height:26px;border-radius:5px;flex:none;background:${ACC[k][2]};border:1px solid #CFC6B4"></span>${ACC[k][0]}</button>`).join("")}</div>
    <div class="row"><button class="btn sub" id="accCan" type="button">×</button></div>`;
  $("modal").hidden = false;
  $("mbox").querySelectorAll("[data-acc]").forEach(b => b.onclick = () => { $("modal").hidden = true; cb(b.dataset.acc); });
  $("accCan").onclick = () => { $("modal").hidden = true; };
}
// 置く前の大きさ選び（間取りの長さ・大きさと同じ選び方）
let fxPendSz = null, suppressClick = false;
function fxStartPlace(k){
  if (HB.__fxStartPre23 && HB.__fxStartPre23(k)) return;
  fxPendSz = Object.assign({k}, FKDEF[k] || {});
  const askH = () => openPad({title: `${FK[k][0]}の高さ（置く前に選べます）`, unit: "mm", value: fxPendSz.hgt, extra: FKPRE[k].h.map(v => ({label: fmt(v), fn: () => { closePad(); fxPendSz.hgt = v; fxPending = k; fxUI(); }})), done: v => { if (v){ fxPendSz.hgt = Math.max(100, v); fxPending = k; fxUI(); } }});
  if (k === "rail" || k === "rod"){
    openPad({title: `${FK[k][0]} の長さ（置く前に選べます）`, unit: "mm", value: fxPendSz.len, extra: [600, 900, 1200, 1820, 2730].map(v => ({label: fmt(v), fn: () => { closePad(); fxPendSz.len = v; fxPending = k; fxUI(); }})), done: v => { if (v){ fxPendSz.len = Math.max(100, v); fxPending = k; fxUI(); } }});
  } else if (k === "board"){
    fxPendSz = null; fxPending = k; fxUI(); toast("板張り：貼る壁の面をタップ");
  } else if (AREA.includes(k)){
    openPad({title: `${FK[k][0]}の幅（置く前に選べます）`, unit: "mm", value: fxPendSz.len, extra: FKPRE[k].w.map(v => ({label: fmt(v), fn: () => { closePad(); fxPendSz.len = v; askH(); }})), done: v => { if (v){ fxPendSz.len = Math.max(100, v); askH(); } }});
  } else if (k === "accent"){
    fxPickAccent("", pat => { fxPendSz = {k: "accent", pat}; fxPending = "accent"; fxUI(); toast(`アクセント（${ACC[pat][0]}）：壁の面をタップ`); });
  } else { fxPending = k; fxUI(); }
}
// 置いた物がはみ出さないように範囲に収める
/* ===== CAD-1119（翔伍 12/15「この収まりはだめだろ。ちゃんと柱を避けさせないと。柱削いでスイッチつけないでしょ」） =====
   スイッチ・コンセント・壁付け照明（ボックスに入れる物）は、柱・間柱にかからない所にしか付けない。
   ボックスの幅60（中心から30）＋すき間5で、柱（壁ごとの wn954.p、無ければ S.pil・105）・間柱（45で見る）の面から外す。
   置く・動かす（十字・立体の指）たびに fxClamp で寄せる：柱の真ん中を越えるまでは手前の面に止まり、越えたら向こうの面へ（わざと越えた時だけ越える）。
   もう置いてある物も、図面を描くたびに見て（tidyFloors587→fxFixAll1119）、かかっていたら寄せて知らせる。 */
const FXBOX1119 = new Set(["switch", "outlet", "sconce"]);
let fxPostC1119 = null, fxTellT1119 = 0;
function fxPostsOn1119(wi){   /* その壁の柱・間柱：壁の始まりからの距離 t・半分の幅 h */
  const key = JSON.stringify([S.edges, S.parts2D, S.colP, S.colPe, S.colPi, S.pil, S.modul, S.noWall]);
  if (!fxPostC1119 || fxPostC1119.k !== key){ let Z = null; try { Z = framePos(); } catch(e){ Z = null; } fxPostC1119 = {k: key, posts: (Z && Z.posts) || [], studs: (Z && Z.studs) || []}; }
  let W = null; try { W = fxWall(fxProj(), wi); } catch(e){ W = null; } if (!W || !(W.L > 0)) return [];
  const wn = wi >= 100 ? ((S.parts2D || [])[wi - 100] || {}).wn954 : ((S.edges || [])[wi] || {}).wn954;
  const ph = ((wn && +wn.p) || +S.pil || 105) / 2, out = [];
  const add = (arr, h, nm) => arr.forEach(p => { if (!p) return; const dx = p.x - W.a[0], dy = p.y - W.a[1], t = dx * W.ux + dy * W.uy, n = Math.abs(dx * W.uy - dy * W.ux); if (n < 40 && t > -h && t < W.L + h) out.push({t, h, nm}); });
  add(fxPostC1119.posts, ph, "柱"); add(fxPostC1119.studs, 22.5, "間柱");
  return out;
}
function fxAvoid1119(f){   /* かかっていたら f.u を寄せる。{moved, nm}。寄せる所が無い時は {blocked} */
  if (!f || !FXBOX1119.has(f.k) || !Number.isFinite(+f.u)) return null;
  const ps = fxPostsOn1119(f.w); if (!ps.length) return null;
  const BH = 35, u = +f.u, hit = ps.filter(p => Math.abs(u - p.t) < p.h + BH); if (!hit.length) return null;
  let L = 0; try { L = fxWall(fxProj(), f.w).L; } catch(e){ return null; }
  const free = v => v >= BH && v <= L - BH && !ps.some(p => Math.abs(v - p.t) < p.h + BH - .5);
  const cand = []; hit.forEach(p => { cand.push(p.t - p.h - BH, p.t + p.h + BH); });
  const ok = cand.filter(free).sort((a, b) => Math.abs(a - u) - Math.abs(b - u));
  const nm = hit.some(p => p.nm === "柱") ? "柱" : "間柱";
  if (!ok.length) return {moved: false, blocked: true, nm};
  f.u = Math.round(ok[0]); return {moved: true, nm};
}
window.fxAvoid1119 = fxAvoid1119;
function fxTell1119(a){ if (!a || !(a.moved || a.blocked)) return; const t = Date.now(); if (t - fxTellT1119 < 2500) return; fxTellT1119 = t;
  try { toast(a.blocked ? `${a.nm}があって、この壁には付けられません（${a.nm}を削いでは付けません）` : `${a.nm}があるので、${a.nm}の横に寄せました（${a.nm}を削いでは付けません）`); } catch(e){} }
window.fxTell1119 = fxTell1119;
function fxFixAll1119(){   /* もう置いてある物：柱・間柱にかかっていたら寄せる。寄せた数 */
  let n = 0; (S.fx || []).forEach(f => { const a = fxAvoid1119(f); if (a && a.moved) n++; }); return n;
}
function fxClamp(f){
  const W0 = fxWall(fxProj(), f.w), L = W0.L, H = Math.min(chEff(), W0.H || chEff());
  if (FK[f.k][1] === "pt"){ f.u = Math.max(0, Math.min(L, f.u)); f.z = Math.max(0, Math.min(H, f.z)); fxTell1119(fxAvoid1119(f)); return; }
  if (AREA.includes(f.k)){ f.len = Math.max(100, Math.min(L, f.len)); f.hgt = Math.max(100, Math.min(H, f.hgt)); f.u = Math.max(0, Math.min(L - f.len, f.u)); f.z = Math.max(0, Math.min(H - f.hgt, f.z)); return; }
  if (f.v){ f.len = Math.max(100, Math.min(H, f.len)); f.u = Math.max(0, Math.min(L, f.u)); f.z = Math.max(0, Math.min(H - f.len, f.z)); }
  else { f.len = Math.max(100, Math.min(L, f.len)); f.u = Math.max(0, Math.min(L - f.len, f.u)); f.z = Math.max(0, Math.min(H, f.z)); }
}
// 十字キー：▲▼は高さ、◀▶は壁に沿って動かす
function fxNudge(dir, first){
  const f = S.fx && S.fx[sel && sel.i]; if (!f) return; if (first) pushUndo();
  const [ax, ay] = dir.split(",").map(Number);
  let sg = 1;
  if (elevOn()){ elevFaces.forEach(F => F.pieces.forEach(pc => { if (pc.k === f.w && (!f.sd || !pc.side || f.sd === pc.side)) sg = pc.sgn; })); }
  f.u += ax * selStep * sg; f.z += -ay * selStep; fxClamp(f); save(); drawRoom();
}
const FXB = {dir: null, t1: 0, t2: 0};
function fxBarStop(){ clearTimeout(FXB.t1); clearInterval(FXB.t2); FXB.dir = null; document.querySelectorAll("#fxBar .ar.on").forEach(b => b.classList.remove("on")); }
function drawFxBar(){
  const bar = $("fxBar"); if (!bar) return;
  const f = sel && sel.t === "fx" && S.fx && S.fx[sel.i];
  if (!f){ bar.hidden = true; fxBarStop(); return; }
  bar.hidden = false;
  const key = "fx" + sel.i, kind = FK[f.k][1], isUnder = AREA.includes(f.k), isSeg = kind === "seg";
  const info = isUnder ? `${fmt(f.len)}×${fmt(f.hgt)}` : isSeg ? `${fmt(f.len)}${f.v ? "（縦）" : ""}` : `高さ ${fmt(f.z)}`;
  const title = `${FK[f.k][0]} ${info}`;
  if (FXB.dir && bar.dataset.k === key && bar.firstElementChild){ const t = bar.querySelector(".r1 > span"); if (t) t.textContent = title; return; }
  bar.dataset.k = key;
  const rot = isUnder ? `<button id="fxRot" class="rot" type="button">⟳<small>90°</small></button>`
    : isSeg ? `<button id="fxRot" class="rot" type="button">⟳<small>向き</small></button>`
    : `<button class="rot" type="button" style="opacity:.35" disabled>⟳<small>—</small></button>`;
  const mid = isUnder ? `<button id="fxLen" type="button">幅 ${fmt(f.len)}</button><button id="fxHgt" type="button">高さ ${fmt(f.hgt)}</button><button id="fxZ" type="button" style="grid-column:1/-1">位置 ${fmt(f.z)}</button>${f.k === "niche" ? `<button id="fxNb" type="button" style="grid-column:1/-1">下面：${f.nb === "waku" ? "窓枠" : "クロス巻き"}</button>` : ""}`
    : isSeg ? `<button id="fxLen" type="button">長さ</button><button id="fxFit" type="button">壁まで</button><button id="fxZ" type="button" style="grid-column:1/-1">高さ ${fmt(f.z)}</button>`
    : `<button id="fxZ" type="button" style="grid-column:1/-1">高さ ${fmt(f.z)}</button>`;
  bar.innerHTML = `<div class="r1"><span>${title}</span><span class="r1b"><button id="fxOk" type="button" style="background:#2563B0;color:#fff;border-color:#2563B0;min-width:72px;min-height:36px;font-size:15px">OK</button><button id="fxDel" class="del" type="button">消す</button><button id="fxClose" type="button" aria-label="選択をやめる">✕</button></span></div>
    <div class="sbw"><div class="sbL${kind === "pt" ? " o" : ""}"><button id="fxStep" class="stp" type="button" style="grid-column:1/-1">${selStep}mm</button>${mid}</div>
    <div class="dpad"><button class="ar" data-ar="0,-1" type="button" aria-label="上へ" style="grid-area:1/2">▲</button><button class="ar" data-ar="-1,0" type="button" aria-label="左へ" style="grid-area:2/1">◀</button><button class="ar" data-ar="1,0" type="button" aria-label="右へ" style="grid-area:2/3">▶</button><button class="ar" data-ar="0,1" type="button" aria-label="下へ" style="grid-area:3/2">▼</button>${rot}</div>
    <div class="sbR"><span></span><button id="fxUndo" type="button">↶<small>戻す</small></button></div></div>`;
  const redraw = () => { bar.dataset.k = ""; drawRoom(); };
  $("fxClose").onclick = () => { sel = null; drawRoom(); };
  $("fxOk").onclick = () => { sel = null; fxPending = null; try { fxUI(); } catch(er){} drawRoom(); toast("決定しました"); };
  if ($("fxNb")) $("fxNb").onclick = () => pickOne("ニッチの下面の仕上げ", [["cross", "クロス巻き"], ["waku", "窓枠"]], v => { pushUndo(); f.nb = v; save(); redraw(); toast(`ニッチの下面：${v === "waku" ? "窓枠" : "クロス巻き"}`); });
  $("fxUndo").onclick = () => $("undoBtn").click();
  $("fxDel").onclick = () => { pushUndo(); S.fx.splice(sel.i, 1); sel = null; save(); drawRoom(); };
  $("fxStep").onclick = () => { selStep = selStep === 5 ? 10 : selStep === 10 ? 100 : selStep === 100 ? 222.5 : selStep === 222.5 ? 455 : 5; redraw(); };
  $("fxZ").onclick = () => openPad({title: isUnder ? `${FK[f.k][0]}の位置（下端）` : "高さ（床から）", unit: "mm", value: f.z, done: v => { if (v){ pushUndo(); f.z = v; fxClamp(f); save(); redraw(); } }});
  if ($("fxLen")) $("fxLen").onclick = () => { const pres = isUnder ? FKPRE[f.k].w : [600, 900, 1200, 1820, 2730]; openPad({title: isUnder ? "下地の幅" : `${FK[f.k][0]} の長さ`, unit: "mm", value: f.len, extra: pres.map(v => ({label: fmt(v), fn: () => { closePad(); pushUndo(); f.len = v; fxClamp(f); save(); redraw(); }})), done: v => { if (v){ pushUndo(); f.len = Math.max(100, v); fxClamp(f); save(); redraw(); } }}); };
  if ($("fxHgt")) $("fxHgt").onclick = () => openPad({title: `${FK[f.k][0]}の高さ`, unit: "mm", value: f.hgt, extra: FKPRE[f.k].h.map(v => ({label: fmt(v), fn: () => { closePad(); pushUndo(); f.hgt = v; fxClamp(f); save(); redraw(); }})), done: v => { if (v){ pushUndo(); f.hgt = Math.max(100, v); fxClamp(f); save(); redraw(); } }});
  if ($("fxFit")) $("fxFit").onclick = () => { pushUndo(); const L = fxWall(fxProj(), f.w).L; if (f.v) f.z = 0; else f.u = 0; f.len = f.v ? chEff() : L; fxClamp(f); save(); redraw(); };
  if ($("fxRot")) $("fxRot").onclick = () => { pushUndo(); if (isUnder){ const t = f.len; f.len = f.hgt; f.hgt = t; } else f.v = !f.v; fxClamp(f); save(); redraw(); };
  bar.querySelectorAll("[data-ar]").forEach(b => {
    if (b.dataset.ar === FXB.dir) b.classList.add("on");
    b.addEventListener("pointerdown", e => { e.preventDefault(); fxBarStop(); FXB.dir = b.dataset.ar; const k2 = sel && sel.i; fxNudge(FXB.dir, true);
      const t0 = Date.now(); FXB.t1 = setTimeout(() => { FXB.t2 = setInterval(() => { if (!sel || sel.i !== k2 || Date.now() - t0 > 6000) return fxBarStop(); fxNudge(FXB.dir, false); }, 110); }, 400); });
    ["pointerup", "pointercancel", "touchend", "touchcancel"].forEach(ev => b.addEventListener(ev, fxBarStop));
  });
}
function fxPlace(hit){
  const k23 = HB.__fxSeg23 ? fxPending : null, n23 = HB.__fxSeg23 ? (S.fx || []).length : 0;
  const n0 = HB.__fx189 ? (S.fx || []).length : 0;   /* CAD-189 後段用：本体前の件数（段がある時だけ捕る。本線の実行順は 本体→blk23段→189段） */
  const r = (function(hit){
  const k = fxPending, g = fxProj(), L = fxWall(g, hit.w).L, snap = v => Math.round(v / 5) * 5;
  // 大きさは置く前に選んだ値（なければ初期値）
  const f = {k, w: hit.w};
  if (hit.w >= 100 && hit.sd) f.sd = hit.sd;     // 間仕切りは、どちら側の面に付けたか
  if (FK[k][1] === "pt"){ f.u = snap(hit.u); f.z = k === "alarm" ? chEff() - 150 : k === "hanger" ? chEff() - 300 : k === "outlet" ? 300 : k === "switch" ? 1200 : snap(hit.z); }
  else if (k === "board" && !(fxPendSz && fxPendSz.k === k)){ const Hw = Math.min(chEff(), fxWall(g, hit.w).H || chEff()); f.len = L; f.u = 0; f.z = 0; f.hgt = Hw; }
  else if (FK[k][1] === "seg" || AREA.includes(k)){ const d = Object.assign({}, FKDEF[k], fxPendSz && fxPendSz.k === k ? fxPendSz : {}), len = Math.min(d.len, L); f.len = len; f.u = snap(Math.max(0, Math.min(L - len, hit.u - len / 2))); f.z = d.z; if (d.hgt) f.hgt = k === "demo" ? S.ch : d.hgt; }
  else { if ((S.fx || []).some(o => o.k === "accent" && o.w === hit.w && (!o.sd || !hit.sd || o.sd === hit.sd))){ toast("この壁はもう アクセントクロス です"); return; } f.pat = fxPendSz && fxPendSz.k === "accent" ? fxPendSz.pat : "gray"; }
  if (AREA.includes(k) || FK[k][1] === "seg" || FK[k][1] === "pt"){ try { fxClamp(f); } catch(er){} }   /* CAD-1119：点の物（スイッチなど）も柱・間柱を避ける */
  pushUndo(); S.fx = S.fx || []; S.fx.push(f); save(); toast(`${FK[k][0]} を置きました`); sel = {t: "fx", i: S.fx.length - 1}; drawRoom();
  })(hit);
  if (HB.__fxSeg23) HB.__fxSeg23(k23, n23);
  if (HB.__fx189){   /* CAD-189 後段（blk23段より後）：増えた最後の fx がアクセントで rm 無しなら、置いた部屋 selRoom().cid を記録し save（原文 verbatim） */
      try {
        if ((S.fx || []).length > n0){
          var f = S.fx[S.fx.length - 1];
          if (f && f.k === "accent" && !f.rm){ var sr = selRoom(); if (sr){ f.rm = sr.cid; save(); } }
        }
      } catch(e){}
  }
  return r;
}
// 天井の照明（平面図で置く）：ダウンライト・シーリングライト。新設・撤去・交換を選ぶ
let ltTool = null;
const LTN = {down: "DL", ceil: "CL", rail: "レール"}, LTA = {new: "新設", remove: "撤去", swap: "交換"};
const LTCOL = {new: "#1F2833", remove: "#C62828", swap: "#E8742C"};
function ltSvg(P, sc){
  return (S.lights || []).map((l, i) => {
    const c = P([l.x, l.y]), r = l.k === "down" ? Math.max(5, 75 * sc) : Math.max(7, 200 * sc), col = LTCOL[l.act || "new"], sw = Math.max(1, 8 * sc);
    const isSel = sel && sel.t === "lt" && sel.i === i;
    if (l.k === "rail"){
      /* CAD-622：ライティングレールは実寸のバーで描く（長さ l.len・向き l.dir、無い記録は 1500・横） */
      const len = (l.len || 1500) * sc, hw = len / 2, horiz = l.dir !== "v";
      const x1 = horiz ? c[0] - hw : c[0], x2 = horiz ? c[0] + hw : c[0], y1 = horiz ? c[1] : c[1] - hw, y2 = horiz ? c[1] : c[1] + hw;
      let h = `<g data-lt2="${i}">`;
      if (isSel) h += `<rect x="${Math.min(x1, x2) - 7}" y="${Math.min(y1, y2) - 7}" width="${Math.abs(x2 - x1) + 14}" height="${Math.abs(y2 - y1) + 14}" fill="#FF00C8" fill-opacity=".07" stroke="#FF00C8" stroke-width="1.2" stroke-dasharray="4 3" pointer-events="none"/>`;
      h += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${isSel ? "#FF00C8" : col}" stroke-width="${Math.max(3, 30 * sc)}" stroke-linecap="round" opacity=".92"/>`;
      for (const f of [-0.32, 0, 0.32]){ const sx = c[0] + (horiz ? f * len : 0), sy = c[1] + (horiz ? 0 : f * len); h += `<circle cx="${sx}" cy="${sy}" r="${Math.max(2.5, 60 * sc)}" fill="#fff" stroke="${col}" stroke-width="1.5"/>`; }
      if (l.act === "remove") h += `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#C62828" stroke-width="${sw}"/>`;
      h += `<text x="${c[0]}" y="${horiz ? c[1] + 16 : c[1] + hw + 11}" text-anchor="middle" class="halo" style="font-size:8px;font-weight:800;fill:${col}">レール</text></g>`;
      return h;
    }
    let h = `<g data-lt2="${i}">${isSel ? `<circle class="selRingRev" cx="${c[0]}" cy="${c[1]}" r="${r + Math.max(sw * 2, 6)}" fill="#FF00C8" fill-opacity=".08" stroke="#FF00C8" stroke-width="1.2" stroke-dasharray="4 3" pointer-events="none"/>` : ""}<g data-sno="lt348"><circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="#fff" stroke="${isSel ? "#FF00C8" : col}" stroke-width="${sw}"${l.act === "remove" ? ' stroke-dasharray="' + sw * 2 + " " + sw + '"' : ""}/>`;
    if (l.k === "down") h += `<circle cx="${c[0]}" cy="${c[1]}" r="${r * 0.3}" fill="${col}"/>`;
    else h += `<path d="M${c[0] - r * 0.7} ${c[1]}H${c[0] + r * 0.7}M${c[0]} ${c[1] - r * 0.7}V${c[1] + r * 0.7}" stroke="${col}" stroke-width="${sw}"/>`;
    if (l.act === "remove") h += `<path d="M${c[0] - r * 0.6} ${c[1] - r * 0.6}L${c[0] + r * 0.6} ${c[1] + r * 0.6}M${c[0] + r * 0.6} ${c[1] - r * 0.6}L${c[0] - r * 0.6} ${c[1] + r * 0.6}" stroke="#C62828" stroke-width="${sw}"/>`;
    h += `</g><text x="${c[0]}" y="${c[1] + r + 8}" text-anchor="middle" class="halo" style="font-size:8px;font-weight:800;fill:${col}">${l.k === "down" ? "DL" : "CL"}</text>`;   /* CAD-348：記号の丸（data-sno 内）は tidy342 の障害物。文字は外に残して従来どおり避け合う */
    return h + "</g>";
  }).join("");
}
// 確認ダイアログ（スマホのアプリ内では confirm() が出ないことがあるので、画面の中に出す）
function askOK(msg, okText, onOK, onCancel){
  let ov = document.getElementById("askOv");
  if (!ov){ ov = document.createElement("div"); ov.id = "askOv"; ov.style.cssText = "position:fixed;inset:0;z-index:200;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:20px"; document.body.appendChild(ov); }
  ov.innerHTML = `<div style="background:#fff;border-radius:14px;padding:18px 16px;max-width:360px;width:100%;box-shadow:0 10px 30px rgba(0,0,0,.25)"><p style="margin:0 0 14px;font-size:16px;font-weight:700;line-height:1.5;color:#18202A;white-space:pre-line">${esc(msg)}</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button type="button" id="askNo" style="min-height:48px;border:1.5px solid #D5DCE6;background:#fff;border-radius:10px;font:inherit;font-weight:800;color:#5B6673">×</button><button type="button" id="askYes" style="min-height:48px;border:0;background:#C62828;color:#fff;border-radius:10px;font:inherit;font-weight:900">${esc(okText || "OK")}</button></div></div>`;
  ov.hidden = false; ov.style.display = "flex";
  const close = () => { ov.style.display = "none"; };
  ov.querySelector("#askNo").onclick = () => { close(); onCancel && onCancel(); };
  ov.querySelector("#askYes").onclick = () => { close(); onOK && onOK(); };
}
function pickOne(title, opts, cb){
  $("mbox").innerHTML = `<h3>${title}</h3><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${opts.map(([v, t, c]) => `<button type="button" data-po="${v}" style="min-height:52px;border:1.5px solid var(--line);border-radius:8px;background:#fff;font-weight:800;color:${c || "var(--ai)"}">${t}</button>`).join("")}</div><div class="row"><button class="btn sub" id="poCan" type="button">×</button></div>`;
  $("modal").hidden = false;
  $("mbox").querySelectorAll("[data-po]").forEach(b => b.onclick = () => { $("modal").hidden = true; cb(b.dataset.po); });
  $("poCan").onclick = () => { $("modal").hidden = true; };
}
function ltNear(mm){ let best = -1, bd = 260; (S.lights || []).forEach((l, i) => { let d; if (l.k === "rail"){ const len = l.len || 1500, horiz = l.dir !== "v"; const u = horiz ? mm[0] - l.x : mm[1] - l.y, v = horiz ? mm[1] - l.y : mm[0] - l.x, cu = Math.max(-len / 2, Math.min(len / 2, u)); d = Math.hypot(u - cu, v); } else d = Math.hypot(l.x - mm[0], l.y - mm[1]); if (d < bd){ bd = d; best = i; } }); return best; }
// CAD-147: 新築・増築では「撤去」「交換」を出さない（本人のルール 2026-11-10。新築に既存物はない）
const ltOpts147 = erase => { const o = [["new", "新設"]]; if (S.mode !== "zo") o.push(["remove", "撤去", "#C62828"], ["swap", "交換", "#B5571A"]); if (erase) o.push(["erase", "消す", "#C62828"]); return o; };
/* CAD-217：タップ点に一番近い建具（ドア・窓・玄関）の番号を返す。pickCands の建具の
   判定と同じ物差し（26px 相当・ドアは中心も見る）。構え中は pickCands が [] を返すため、
   配置の流れ専用にここで測る。当たらなければ -1。 */
function sashHit217(pt){
  try {
    const r = $("plan").getBoundingClientRect(), mmPx = (HB.__pageM ? PV.W : PV.W / PV.z) / r.width / HB.__planT.s, rad = 26 * mmPx;
    let best = -1, bd = Infinity;
    (S.sashes || []).forEach((sa, i) => {
      if (!sa.drawn || !sa.host) return; const seg = hostSeg(sa.host); if (!seg) return;
      const L = Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]) || 1, u = [(seg[1][0] - seg[0][0]) / L, (seg[1][1] - seg[0][1]) / L];
      const A = [seg[0][0] + u[0] * sa.pos, seg[0][1] + u[1] * sa.pos], B = [A[0] + u[0] * sa.w, A[1] + u[1] * sa.w];
      /* CAD-271 B5: 選択に回すのは建具その物の上のタップだけ（壁方向は本体の前後80mm・
         壁線から140mm以内）。従来は一番近い建具から26px以内なら壁線の横でも選択に化け、
         壁線ちょうどをタップしても次の窓が置けなかった。ドアの開き円弧の上の選択は、
         構えていない時の pickCands が従来通り受ける。 */
      const vx271 = pt[0] - A[0], vy271 = pt[1] - A[1], al271 = vx271 * u[0] + vy271 * u[1], pp271 = Math.abs(vx271 * -u[1] + vy271 * u[0]);
      if (al271 >= -80 && al271 <= sa.w + 80 && pp271 <= 140){ const d = Math.max(0, -al271, al271 - sa.w) + pp271; if (d < bd){ bd = d; best = i; } }
    });
    return best;
  } catch(e){ return -1; }
}
function ltPlanClick(mm){
  /* 段階1で一本化（旧連鎖：blk77（段1）→ blk69（段2）→ blk50（段3）→ blk22（段4）→ blk06（段5）→ 本体。
     戻り値の合成規則：段は元の実行順に並び、当たった段が true（＝タップを消費した）を返した時点で終わる短絡 OR。
     当たらなければ次の段へ進み、false を返し得るのは最後の本体だけ。例外も元の連鎖通り
     （段1・段2の判定は各段の try が飲んで次の段へ進む。段3〜段5と本体の例外はそのまま伝播する）。
     IIFE 局所を使う段（77・69・50）は実体を各ブロックに HB 内部専用の段として登録し、登録が有る時だけ呼ぶ
     （読み込み途中の段階も元の連鎖と一致させる。registry の94種には含めない）。
     局所を使わない段（22・06）は本文をここへ verbatim で取り込み、印（HB.__ltSeg22／HB.__ltSeg06）が有る時だけ実行する。 */
  /* 段1（旧 blk77・囲み編集の入口(a)：実タップ記録と一致した時だけ） */
  if (HB.__ltSeg77 && HB.__ltSeg77(mm)) return true;
  /* 段2（旧 blk69・照明を置く構えで家の外のタップは飲む） */
  if (HB.__ltSeg69 && HB.__ltSeg69(mm)) return true;
  /* 段3（旧 blk50・床チップ構え中の部屋タップ：部屋全体をその床にする） */
  if (HB.__ltSeg50 && HB.__ltSeg50(mm)) return true;
  /* 段4（旧 blk22・置いてある照明の選択。本文 verbatim） */
  if (HB.__ltSeg22 && !window.__hide369){   /* CAD-369：物を隠している間は照明を選ばない */
    const i = ltNear(mm);
    if (i >= 0){ sel = {t: "lt", i}; drawPlan(); return true; }
  }
  /* 段5a（CAD-217・ドアと窓を照明と同じ流れに）：建具・窓・玄関の道具を構えている間、
     既にある建具をタップしたら、その建具を選ぶ（照明の段4と同じ考え方。置いた物を
     タップし直せば、そのまま調整できる）。建具以外の場所のタップは段5の配置へ進む。 */
  if (HB.__put && !ltTool && toolOpen === HB.__put.g && (HB.__put.g === "door" || HB.__put.g === "win" || HB.__put.g === "gen")){
    const hit217 = sashHit217(mm);
    if (hit217 >= 0){ sel = {t: "o", i: hit217}; drawPlan(); return true; }
  }
  /* 段5（旧 blk06・置く物の配置。本文 verbatim。ただし CAD-217 でドア・窓・玄関だけ変更：
     置いた直後の建具が選択中でも、別の場所のタップで次の1つが置けるよう !sel の条件を外し
     （建具の上のタップは段5aが先に受ける）、置けた時は選択を消さずコントローラーを出したままにする） */
  if (HB.__ltSeg06){
    /* CAD-247：浴槽を置いた直後は浴槽が選択されたままになる。その状態でも続けて置けるよう、浴槽が選択中の時も配置を受ける */
    const bathSel247 = !!(sel && sel.t === "k" && S.tenken && S.tenken[sel.i] && (S.tenken[sel.i].k === "bath" || S.tenken[sel.i].k === "wc"));   /* CAD-271 B8: 便器も選択が残ったまま次を受けられるように */
    const doorMode247 = !!(HB.__doorState205 && HB.__doorState205());   /* CAD-247：入口の設定中は配置しない */
    const grabSel477 = !!(sel && HB.__grab476 && HB.__grab476 === sel.t + sel.i);   /* CAD-477：置いた直後の物が選択中の印 */
    if (HB.__put && !doorMode247 && (!sel || bathSel247 || grabSel477 || (sel.t === "o" && (HB.__put.g === "door" || HB.__put.g === "win" || HB.__put.g === "gen"))) && !ltTool && toolOpen === HB.__put.g){
      /* CAD-477：置いた直後の物その物をタップした時は、置き直しも回転（壁吸着のやり直し）もしない。ドラッグは pointerdown 側が担当 */
      if (grabSel477 && sel.t === "k"){ const o477 = S.tenken && S.tenken[sel.i]; if (o477){ try { const ex477 = tkExt(o477); if (Math.max(0, Math.abs(mm[0] - o477.x) - ex477[0], Math.abs(mm[1] - o477.y) - ex477[1]) <= 60) return true; } catch(er){} } }
      HB.__putAt = mm;
      const g217 = HB.__put.g, n217 = (S.sashes || []).length, nTk247 = (S.tenken || []).length;
      try { HB.__put.fn(); } catch(e){} finally { HB.__putAt = null; }
      /* CAD-247：浴槽を置いたら選択を消さず、選択バー（入口ボタン付き）を出す。入口の案内も出す */
      const bath247 = (S.tenken || []).length > nTk247 && sel && sel.t === "k" && S.tenken[sel.i] && S.tenken[sel.i].k === "bath" ? S.tenken[sel.i] : null;
      const wc271 = (S.tenken || []).length > nTk247 && sel && sel.t === "k" && S.tenken[sel.i] && S.tenken[sel.i].k === "wc" ? S.tenken[sel.i] : null;   /* CAD-271 B8: 便器も置いた直後は選択を残し、選択バーの「⟳向き」をすぐ出せるようにする */
      const newTk477 = (S.tenken || []).length > nTk247 && sel && sel.t === "k" && sel.i === (S.tenken || []).length - 1;   /* CAD-477：水まわり・設備は置いた直後の選択を残す（全種類で流れを統一） */
      if (newTk477) HB.__grab476 = "k" + sel.i;
      if ((g217 === "door" || g217 === "win" || g217 === "gen") && (S.sashes || []).length > n217 && sel && sel.t === "o") HB.__grab476 = "o" + sel.i;   /* CAD-477：建具・窓も置いた直後に即つかめる印を付ける */
      if (!bath247 && !wc271 && !newTk477 && !((g217 === "door" || g217 === "win" || g217 === "gen") && (S.sashes || []).length > n217 && sel && sel.t === "o")) sel = null;
      drawPlan();
      if (bath247){
        const z247 = (S.zones || []).find(q => q && q.fid && bath247.fid && q.fid === bath247.fid && q.k === "ub");
        if (z247){ HB.__doorBlink247 = bath247.fid; try { drawSelBar(); } catch(e){} toast("浴槽を置きました：入口は下のボタンから"); }
        else toast("入口は間仕切りで浴室を囲むと設定できます");
      }
      if (typeof winWarn250 === "function") winWarn250(nTk247);   /* CAD-250：窓と被る物を置いたら警告（窓を消す／そのまま／やめる） */
      return true;
    }
  }
  /* 本体（旧 blk02・照明を置く／置いてある照明の状態変更。本文 verbatim） */
  if (ltTool && ltNear(mm) < 0){
    let x = Math.round(mm[0] / 5) * 5, y = Math.round(mm[1] / 5) * 5;
    if (HB.__snap207){ const s207 = HB.__snap207.lt(ltTool, mm); x = s207[0]; y = s207[1]; }   /* CAD-207：配置の吸着（並び＞227.5ピッチ＞5mm） */
    const put = act => { if (S.mode === "zo" && act !== "new") act = "new"; pushUndo(); S.lights = S.lights || []; S.lights.push(ltTool === "rail" ? {k: ltTool, x, y, act, len: 1500, dir: "h"} : {k: ltTool, x, y, act}); sel = {t: "lt", i: S.lights.length - 1}; HB.__grab476 = "lt" + sel.i; save();   /* CAD-477：照明も置いた直後は選択＋つかめる状態にし、ドラッグ→コントローラーの流れへ統一 */ drawPlan(); toast(`${LTN[ltTool]}（${LTA[act]}）を置きました`); };
    if (HB.__ltAct && HB.__ltAct.k === ltTool){ put(HB.__ltAct.act); return true; }
    if (S.mode === "zo"){ put("new"); return true; } // CAD-164: 新築・増築では状態を聞かない（新設しかない。本人の指示 2026-11-11「DL・CL押したらもう置いたらいい」）
    pickOne(`${LTN[ltTool]}：どうしますか`, ltOpts147(false), act => { HB.__ltAct = {k: ltTool, act}; put(act); drawToolsUI(); });
    return true;
  }
  const i = ltNear(mm); if (i < 0 || window.__hide369) return false;   /* CAD-369：物を隠している間は照明の状態変更を出さない */
  const l = S.lights[i];
  pickOne(`${LTN[l.k]}（今は${LTA[l.act || "new"]}）`, ltOpts147(true), v => {
    pushUndo(); if (v === "erase") S.lights.splice(i, 1); else l.act = v; save(); drawPlan();
  });
  return true;
}
function fxRows(work, sheet){
  /* ===== 段階1・周辺一本化：fxRows（旧連鎖 blk26 → blk14 → blk02内IIFE → 本体 を畳み込み） =====
     実行順は元の連鎖通り：本体 → 棚（旧 blk02内）→ 解体（旧 blk14）→ カウンター（旧 blk26）。戻り値は全段とも無し（work への副作用のみ）。
     旧 blk14 のラッパーは引数 sheet を落として前を呼んでいた（fr(work)）ため、その段が載った後は本体へ sheet を渡さない形を再現する。
     本体は sheet が無ければ HB.__sheetFx へ落ちるため、呼び出し側が事前に HB.__sheetFx = sheet と置く3か所では結果は従来通り。
     段の在否は各ブロックの旧位置に残した印（HB.__fxSeg14／HB.__fxSeg26）で判定し、読み込み途中の段階も元の連鎖と一致させる。 */
  if (HB.__fxSeg14) sheet = undefined;   /* 旧 blk14：sheet 落とし */
  const F = S.fx || [], cnt = k => F.filter(f => f.k === k).length;
  const areaM = k => F.filter(f => f.k === k).reduce((a, f) => a + f.len * f.hgt / 1e6, 0);
  const sumLen = k => F.filter(f => f.k === k).reduce((a, f) => a + fxLen1065(f), 0) / 1000;   /* CAD-1065：壁と壁の間の物は内々まで */
  const cat1074 = f => !!(f.cat705 && f.cat705.teika > 0 && (f.k === "outlet" || f.k === "switch"));   /* CAD-1074：カタログの商品を選んだ物は、材工の行に入れず下で分ける（二重に数えない） */
  const cntN = k => F.filter(f => f.k === k && !cat1074(f)).length;
  if (cntN("outlet")) work(...(window.el1109k ? el1109k("tConsent", "コンセント増設") : ["tConsent", "コンセント増設"]), cntN("outlet"), "か所");   /* CAD-1109：配線は別の行（取付だけ） */   /* CAD-1005：同じ物の2行（電気工事・材工）を1行に */
  if (cntN("switch")) work(...(window.el1109k ? el1109k("fxSwitch", "スイッチ増設") : ["fxSwitch", "スイッチ増設"]), cntN("switch"), "か所");
  { const G = {}; F.filter(cat1074).forEach(f => { const c = f.cat705, key = f.k + "|" + c.label + "|" + c.teika; (G[key] = G[key] || {f: f, n: 0}).n++; });
    Object.keys(G).forEach(key => { const g = G[key], tk = cat705Tk(g.f); if (tk && typeof tkRowObj379 === "function" && HB.__rows1074) HB.__rows1074.push(tkRowObj379((g.f.k === "outlet" ? "コンセント " : "スイッチ ") + tk.name, tk, g.n)); });
    /* 配線・取付の手間＝今の単価表の材工の値段（tConsent・fxSwitch）から、標準の器具の目安（300円）を引いた値段。単価表を直せば、こちらも一緒に変わる */
    const R = HB.__rows1074, WP = HB.__workP1074, STD = 300;   /* 標準の器具（コスモワイド21の本体＋枠＋プレート 定価約700円×掛率）の目安 */
    [["outlet", "tConsent", "コンセント増設"], ["switch", "fxSwitch", "スイッチ増設"]].forEach(([k, key, nm]) => {
      const n = F.filter(f => cat1074(f) && f.k === k).length; if (!n || !R || typeof WP !== "function") return;
      if (window.el1109k) key = el1109k(key, nm)[0];   /* CAD-1109：取付だけの値段から器具の分を引く（配線は別の行） */
      const w = WP(key), u = Math.max(0, (w.p || 0) - STD);
      R.push({name: nm + " 配線・取付（器具は商品の行）", spec: `${n}か所 × ${fmt(u)}円（材工 ${fmt(w.p)}円 − 標準の器具の目安 ${fmt(STD)}円）`, qty: "", cost: u * n, avg: w.avg, miss: !w.p, fix: {kind: "work", key}, q: n});
    }); }
  if (cnt("rail")) work("fxRail", "手すり（下地込み）", cnt("rail"), "本");   // CAD-232: 下地込みの表記（単価は下地込みの材工。本人の決まり 2026-11-12、表記直し 2026-11-14）
  if (cnt("under")){ const sheetF = sheet || HB.__sheetFx; if (sheetF && (S.underMat === "mc95" || S.underMat === "mc125")){ const mt = S.underMat === "mc95" ? 9.5 : 12.5, ua = areaM("under"); sheetF("Mクロス", mt, `壁の下地補強 Mクロス ${mt}mm`, 910, 1820, Math.max(1, Math.ceil(ua / 1.6562 * 1.05)), `${cnt("under")}か所・${fmt(ua, 1)}㎡`); work("fxUnderW", "壁の下地補強（Mクロス取付）", cnt("under"), "か所"); } else work("fxUnder", "壁の下地補強", cnt("under"), "か所"); }
  if (areaM("demo") > 0){ const da = areaM("demo"), n = cnt("demo"); const sp = `${n}面（${fmt(da, 1)}㎡）`;
    work("kaitai", "壁の一部を剥がす 解体（室内図）", da, "㎡", sp);
    work("fxDemoBd", "壁ボード張替え（一部を剥がした所）", da, "㎡", sp);
    if (S.danW) work("danW", "断熱 壁（一部を剥がした所）", da * 1.05, "㎡", `${fmt(da, 1)}㎡ ＋5%`); }
  { const hs = (S.sashes || []).filter(s => s.hisashi > 0 && s.host && s.host.t === "e"); if (hs.length) work("fxHisashi", "庇（アルミ・材工）", hs.reduce((a, s) => a + (s.n || 1), 0), "か所", hs.map(s => `${fmt(s.w + 200)}×出${s.hisashi}`).join("、")); }
  if (areaM("board")) work("fxBoard", "板張り", areaM("board"), "㎡");
  if (areaM("tile")) work("fxTile", "タイル仕上げ", areaM("tile"), "㎡");
  if (cnt("niche")){ const nw = F.filter(f => f.k === "niche" && f.nb === "waku").length, nc = cnt("niche") - nw; work("fxNiche", `ニッチ（下面${nc ? " クロス巻き" + nc : ""}${nw ? " 窓枠" + nw : ""}）`, cnt("niche"), "か所"); if (nw) work("fxNicheWaku", "ニッチ 下面 窓枠（加算）", nw, "か所"); }
  if (cnt("sconce")) work(...(window.el1109k ? el1109k("fxSconce", "壁付け照明") : ["fxSconce", "壁付け照明"]), cnt("sconce"), "か所");
  if (sumLen("indirect")) work("fxIndirect", "間接照明", sumLen("indirect"), "m");
  if (sumLen("curtbox")) work("fxCurtBox", "カーテンボックス", sumLen("curtbox"), "m");
  if (areaM("shikkui")) work("fxShikkui", "漆喰", areaM("shikkui"), "㎡");
  if (areaM("waist")) work("fxWaist", "腰壁", areaM("waist"), "㎡");
  /* CAD-1132：キッチンパネル。板（3×8、縦張りと横張りで枚数の少ない方）で割り付け。小口が出る端は見切り。継ぎ目はジョイナーかコーキング（貼った物ごと） */
  { const KP = F.filter(f => f.k === "kpanel" && f.len > 0 && f.hgt > 0); if (KP.length){
      /* CAD-1134（翔伍 12/15「キッチンパネル手間は1枚5000円。コーキング、見切り取り付け込み」「キッチンパネルと見切りの材料費は別」「見切り材料はメーターいくらではなく、一本いくらが何本必要かの計算に」）：
         材料＝板の枚数×1枚の値段／見切り・ジョイナー＝定尺（2,730）を切って組み合わせた本数×1本の値段。手間＝板の枚数×1枚の手間（コーキング・見切りの取付込み） */
      const ch = +(S.ch || 2400), PW = 910, PL = 2420, STK = 2730; let sheets = 0, area = 0, ckL = 0; const txt = [], mkL = [], dsL = [], jtL = [];
      /* CAD-1136：端が壁の角（入隅）か、出隅（壁の端・袖壁の先）か、壁の途中で止まる小口かを見分ける。入隅＝コーキング、出隅＝出隅の見切り、小口＝見切り */
      let P0 = []; try { P0 = pts(); } catch(e){ P0 = []; }
      const SEG = P0.map((p, i) => [p, P0[(i + 1) % P0.length]]).concat((S.parts2D || []).map(q => [[q.x1, q.y1], [q.x2, q.y2]]));
      const geo = f => { if (f.w >= 100){ const q = S.parts2D[f.w - 100]; if (!q) return null; const L = Math.hypot(q.x2 - q.x1, q.y2 - q.y1) || 1; return {a: [q.x1, q.y1], L, ux: (q.x2 - q.x1) / L, uy: (q.y2 - q.y1) / L}; }
        const a = P0[f.w], b = P0[(f.w + 1) % P0.length]; if (!a || !b) return null; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return {a, L, ux: (b[0] - a[0]) / L, uy: (b[1] - a[1]) / L}; };
      const sideOf = (f, w) => { if (f.w >= 100) return f.sd === -1 ? -1 : 1; try { const u = (+f.u || 0) + (+f.len || 0) / 2, x = w.a[0] + w.ux * u, y = w.a[1] + w.uy * u, q = roomAt(x - w.uy * 160, y + w.ux * 160); return q ? 1 : -1; } catch(e){ return 1; } };
      const endKind = (f, w, sd, u) => { const ex = w.a[0] + w.ux * u, ey = w.a[1] + w.uy * u, nx = -w.uy * sd, ny = w.ux * sd; let irizumi = false, other = false;
        SEG.forEach(g => { const [a, b] = g, dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((ex - a[0]) * dx + (ey - a[1]) * dy) / L2)), px = a[0] + dx * t, py = a[1] + dy * t;
          if (Math.hypot(px - ex, py - ey) > 90) return; const par = Math.abs((dx * w.ux + dy * w.uy) / Math.sqrt(L2)) > .95; if (par) return; other = true;
          [a, b].forEach(e => { if ((e[0] - ex) * nx + (e[1] - ey) * ny > 100) irizumi = true; }); });
        return irizumi ? "iri" : (u <= 60 || u >= w.L - 60) ? "de" : other ? "de" : "koguchi"; };
      KP.forEach(f => { const W = +f.len, H = +f.hgt, w = geo(f);
        const v = Math.ceil(W / PW) * Math.ceil(H / PL), hz = Math.ceil(W / PL) * Math.ceil(H / PW), vert = v <= hz, n = Math.min(v, hz);
        const cols = vert ? Math.ceil(W / PW) : Math.ceil(W / PL), rws = vert ? Math.ceil(H / PL) : Math.ceil(H / PW);
        const sd = w ? sideOf(f, w) : 1, kL = w ? endKind(f, w, sd, +f.u || 0) : "koguchi", kR = w ? endKind(f, w, sd, (+f.u || 0) + W) : "koguchi";
        const bot = (f.z >= 780 && f.z <= 950) || f.z <= 5, top = f.z + H >= ch - 20 || Math.abs(f.z + H - Math.min(1500, ch - 900)) <= 30;   /* 上：天井か吊戸棚の下 */
        [kL, kR].forEach(k => { if (k === "iri") ckL += H; else if (k === "de") dsL.push(H); else mkL.push(H); });
        if (bot) ckL += W; else mkL.push(W); if (top) ckL += W; else mkL.push(W);
        if (f.kpj !== "caulk"){ for (let i = 1; i < cols; i++) jtL.push(H); for (let j = 1; j < rws; j++) jtL.push(W); } else ckL += (cols - 1) * H + (rws - 1) * W;
        sheets += n; area += W * H / 1e6; txt.push(`${fmt(W)}×${fmt(H)}（${vert ? "縦張り" : "横張り"}${n}枚・左${{iri: "入隅", de: "出隅", koguchi: "小口"}[kL]}・右${{iri: "入隅", de: "出隅", koguchi: "小口"}[kR]}）`); });
      const pack = L => { const it = []; L.forEach(x => { let r = x; while (r > STK){ it.push(STK); r -= STK; } if (r > 0) it.push(r); }); it.sort((p, q) => q - p); const bins = []; it.forEach(x => { const k = bins.findIndex(b => b + x + 20 <= STK); if (k >= 0) bins[k] += x + 20; else bins.push(x); }); return bins.length; };
      const sumM = L => fmt(L.reduce((a, x) => a + x, 0) / 1000, 1);
      work("kpSheet", "キッチンパネル（材料・3×8）", sheets, "枚", `${txt.join("・")} → 3×8（910×2420）${sheets}枚（貼る面積 ${fmt(area, 1)}㎡）× ${fmt(workP("kpSheet").p)}円`);
      const nm = pack(mkL), nd = pack(dsL), nj = pack(jtL);
      if (nm) work("kpMikiriPc", "キッチンパネル 見切り（材料・小口）", nm, "本", `壁の途中で止まる端 ${sumM(mkL)}m → 定尺${fmt(STK)}を切って組み合わせて${nm}本（切り代20） × ${fmt(workP("kpMikiriPc").p)}円`);
      if (nd) work("kpDesumiPc", "キッチンパネル 出隅の見切り（材料）", nd, "本", `出隅（壁の端・袖壁の先） ${sumM(dsL)}m → 定尺${fmt(STK)}で${nd}本 × ${fmt(workP("kpDesumiPc").p)}円`);
      if (nj) work("kpJointPc", "キッチンパネル ジョイナー（材料）", nj, "本", `板の継ぎ目 ${sumM(jtL)}m → 定尺${fmt(STK)}で${nj}本 × ${fmt(workP("kpJointPc").p)}円`);
      /* CAD-1136（翔伍 12/15「コーキング、ボンド、両面テープもだそう。キッチンパネル用とわかるように」）：コーキングは1本で10m、ボンドは板2枚で1本、両面テープは板3枚で1巻 */
      const nSeal = Math.max(1, Math.ceil(ckL / 10000)), nBond = Math.max(1, Math.ceil(sheets / 2)), nTape = Math.max(1, Math.ceil(sheets / 3));
      work("kpSeal", "キッチンパネル用 コーキング（変成シリコン）", nSeal, "本", `入隅・カウンター・天井（吊戸）との取り合い${jtL.length ? "" : "・継ぎ目"} ${fmt(ckL / 1000, 1)}m ÷ 1本10m ＝ ${nSeal}本 × ${fmt(workP("kpSeal").p)}円`);
      work("kpBond", "キッチンパネル用 ボンド", nBond, "本", `板${sheets}枚 ÷ 1本で2枚 ＝ ${nBond}本 × ${fmt(workP("kpBond").p)}円`);
      work("kpTape", "キッチンパネル用 両面テープ", nTape, "巻", `板${sheets}枚 ÷ 1巻で3枚 ＝ ${nTape}巻 × ${fmt(workP("kpTape").p)}円`);
      work("kpWork", "キッチンパネル 張り手間（コーキング・見切りの取付込み）", sheets, "枚", `${sheets}枚 × ${fmt(workP("kpWork").p)}円`);
  } }
  if (sumLen("counter")) work("fxCounter", "カウンター", sumLen("counter"), "m");
  if (sumLen("cshelf")) work("fxCShelf", "カウンター棚", sumLen("cshelf"), "m");
  const LN = {down: ["ダウンライト", "lt-down"], ceil: ["シーリングライト", "lt-ceil"], rail: ["ライティングレール", "lt-rail"]};
  (S.lights || []).forEach(l => {});
  const ltC46 = l => l.k !== "rail" && (l.act || "new") !== "remove" && l.cat705 && +l.cat705.teika > 0 && typeof tkRowObj379 === "function" && HB.__rows1074 && typeof cat705Tk === "function";   /* CAD-1146：商品を選んだ照明 */
  (S.lights || []).filter(ltC46).forEach(l => HB.__rows1074.push(tkRowObj379(`${l.k === "down" ? "ダウンライト" : "シーリングライト"} ${l.cat705.label}`, Object.assign({}, cat705Tk(l), {grp: l.cat705.grp}), 1)));
  { const nDL = (S.lights || []).filter(l => ltC46(l) && l.k === "down").length; if (nDL) work("ltDownSetW", "ダウンライト 取付（器具は商品の行）", nDL, "か所"); }
  ["down", "ceil", "rail"].forEach(k => ["new", "swap", "remove"].forEach(a => { const n = (S.lights || []).filter(l => l.k === k && (l.act || "new") === a && !(k === "down" && ltC46(l))).length;   /* CAD-1146：商品を選んだダウンライトは上の2行（シーリングは取付の値段が器具別なので、そのまま数える） */ if (n){ const key = {"down-new": "ltDownNew", "down-swap": "ltDownSwap", "down-remove": "ltDownDel", "ceil-new": "ltCeilNew", "ceil-swap": "ltCeilSwap", "ceil-remove": "ltCeilDel", "rail-new": "ltRailNew", "rail-swap": "ltRailSwap", "rail-remove": "ltRailDel"}[k + "-" + a]; work(...(window.el1109k ? el1109k(key, `${LTN[k]} ${LTA[a]}`) : [key, `${LTN[k]} ${LTA[a]}`]), n, "か所"); } }));   /* CAD-1109：新設は取付だけ（配線は別の行） */
  if (sumLen("rod")) work("fxRod", "カーテンレール", sumLen("rod"), "m");
  if (cnt("alarm")) work("fxAlarm", "住宅用火災警報器", cnt("alarm"), "か所");
  if (cnt("hanger")) work("fxHanger", "室内物干し", cnt("hanger"), "か所");
  const byP = {}, acc1212 = () => { const g = fxProj(); (S.fx || []).filter(f => f.k === "accent" && f.pat !== "cat").forEach(f => { const p = f.pat || "gray", w = fxWall(g, f.w); byP[p] = (byP[p] || 0) + accLen829(w, f) * w.H / 1e6; }); };   /* CAD-829：部屋の印がある物は、その部屋に面した長さだけ */
  if (window.__pure765 && __pure765.a && __pure765.b) [1, 2].forEach(n => withFloor416(n, acc1212)); else acc1212();   /* CAD-1212：2階を1階にまとめて数えている間は、階ごとの本当の部屋で（柄物 22.3㎡ が 6.4㎡ になっていた） */
  Object.keys(byP).forEach(p => work("fxAcc_" + p, `アクセントクロス（${ACC[p][0]}）差額`, byP[p], "㎡"));
  /* --- 後段1（旧 blk02内IIFE）：枕棚・中段棚の棚板・棚受け桟。本体と同じブロックの物を使うため直接取り込み --- */
  (S.tenken || []).filter(isShelf).forEach(o => {
    const u65 = uchiW1065(o), W65 = u65.w, nm = TKN[o.k], note = `${fmt(W65)}×${fmt(o.d)}・高さ${fmt(o.h || 0)}${u65.span ? "（内々" + (u65.cut ? "・芯々" + fmt(o.w) + "から直した" : "") + "）" : ""}`;   /* CAD-1065：内々で拾う */
    const c40 = (o.cat705 && o.cat705.grp === "収納部材" && +o.cat705.teika > 0 && typeof tkRowObj379 === "function" && HB.__rows1074) ? o.cat705 : null;   /* CAD-1140：メーカーのセット品を選んだ棚（定価×掛率＋取付手間）。選んでいない棚は今まで通り「自分で作る」 */
    if (c40){
      const bad40 = c40.mod1140 > 0 && W65 > c40.mod1140 - 100;   /* 選んだ後で棚の幅が広がって、セットの間口では足りない */
      HB.__rows1074.push(tkRowObj379(`${nm} セット品 ${c40.label}${bad40 ? "（⚠ 棚の幅が広がって足りません。選び直してください）" : ""}`, Object.assign({}, cat705Tk(o), {grp: c40.grp}), 1));
      work("shSetWork", `${nm} セット品 取付手間（カット・組立・取付）`, 1, "か所", note);
    } else {
      work("shTop", `${nm} 棚板（集成材・取付）`, W65 * o.d / 1e6, "㎡", note);
      work("shRail", `${nm} 棚受け桟（壁側・左右）`, (W65 + 2 * o.d) / 1000, "m", note);
    }
    if (o.k === "makura" && (o.hp1118 === "shita" || o.hp1118 === "kabe") && !(c40 && c40.pipe1140)){   /* CAD-1140：パイプ入りのセット品の時は、パイプを別に数えない（二重にしない） */   /* CAD-1118：ハンガーパイプ（付け方で金物と下地が変わる） */
      const nMid = W65 > 900 ? Math.ceil(W65 / 900) - 1 : 0, ends = shelfEnds1044(o) || [], wallEnds = [0, 1].filter(j => !ends[j]).length;
      const hn = `${fmt(W65)}（内々）・${o.hp1118 === "shita" ? "棚の下に付ける" : "壁に付ける"}`;
      work("hgPipe", `${nm} ハンガーパイプ（φ25 ステンレス）`, W65 / 1000, "m", hn);
      if (o.hp1118 === "shita") work("hgBrEnd", `${nm} ハンガーパイプ 端部ブラケット（棚板に留める）`, 2, "個", hn);
      else {
        work("hgSocket", `${nm} ハンガーパイプ 壁付けソケット`, 2, "個", hn);
        if (wallEnds) work("hgBase", `${nm} ハンガーパイプ ソケットの下地（合板t12・間柱に留める）`, wallEnds, "か所", `${hn}・壁の無い端はエンド板に直に留める`);
      }
      if (nMid) work("hgBrMid", `${nm} ハンガーパイプ 中間ブラケット（棚の下・900ごと）`, nMid, "個", hn);
      work("hgWork", `${nm} ハンガーパイプ 取付手間`, 1, "か所", hn);
    }
    { const se = (shelfEnds1044(o) || []).filter(Boolean), n44 = se.length, t44 = se[0];   /* CAD-1044：壁の無い端（両端なら2） */
      if (n44 && t44 === "plate") work("shEnd", `${nm} エンド板（壁付け・壁の無い端）`, n44, "枚", note); else if (n44 && t44 === "sode") work("shSode", `${nm} 端の袖壁（造作・床から天井）`, n44, "か所", note); else if (n44 && t44 === "tare") work("shTare", `${nm} 端の垂れ壁（造作・天井から棚の下まで）`, n44, "か所", note); }
  });
  /* CAD-202: 下駄箱（平面図に置いた物。幅で拾う） */
  { const G47 = (S.tenken || []).filter(o => o.k === "geta" && o.cat705 && +o.cat705.teika > 0 && typeof tkRowObj379 === "function" && HB.__rows1074);   /* CAD-1147：商品を選んだ玄関収納は「商品＋取付」 */
    G47.forEach(o => HB.__rows1074.push(tkRowObj379(`玄関収納 ${o.cat705.label}`, Object.assign({}, cat705Tk(o), {grp: o.cat705.grp}), 1))); if (G47.length) work("getaWork", "玄関収納 取付（商品を選んだ分）", G47.length, "台"); }
  (S.tenken || []).filter(o => o.k === "geta" && !(o.cat705 && +o.cat705.teika > 0 && typeof tkRowObj379 === "function" && HB.__rows1074)).forEach(o => {
    /* CAD-545：形も拾う。単価（円/m）は今まで通り「高さ900の箱1m分」の値で、形の分は正面の箱の面積÷0.9m の換算mで数量に反映する（まっすぐは今までと完全に同じ） */
    if (o.gs === "2" || o.gs === "K"){
      const tw545 = o.gs === "K" ? Math.min(455, o.w / 2) : 0;
      const area545 = o.gs === "2" ? o.w * (900 + 640) : tw545 * 2140 + (o.w - tw545) * (900 + 640);
      const q545 = area545 / 900 / 1000;
      work("getabako", "下駄箱", q545, "m", `幅${fmt(o.w)}×奥行${fmt(o.d)}・${o.gs === "2" ? "二の字（下900＋上640）" : "コの字（片側2140＋下900＋上640）"} 換算${fmt(q545, 2)}m・${fmt(workP("getabako").p)}円/m`);
    } else {
      work("getabako", "下駄箱", o.w / 1000, "m", `幅${fmt(o.w)}×奥行${fmt(o.d)}・${fmt(workP("getabako").p)}円/m`);
    }
  });
  /* --- 後段2（旧 blk14）：解体（深さ別）の行。window.hgAreaD 等は全局のため直接取り込み --- */
  if (HB.__fxSeg14){
    // CAD-152: 深さごとに拾いを分ける。fin は旧「壁を剥がす」と同じ行（読み替えで見積は不変）。
    //  sub は下地の交換を初めから含む。rem は壁がなくなるので張替え・断熱は付けず、
    //  間仕切りだけ撤去跡の補修（partPatch・長さ）を付ける（既存の間仕切り撤去の拾い方に合わせた）。
    const D = window.hgAreaD();
    const F = D.fin; if (F.n && F.a > 0){ const sp = `${F.n}面（${fmt(F.a, 1)}㎡）`;
      work("kaitai", "既存壁 剥がし（解体・処分）", F.a, "㎡", sp);
      work("fxDemoBd", "壁ボード張替え（剥がした面）", F.a, "㎡", sp);
      if ((S.hgDan || "in") === "in") work("danW", "断熱 壁（剥がした面）", F.a * 1.05, "㎡", `${fmt(F.a, 1)}㎡ ＋5%`);
      if (S.hgShita === "yes") work("hgShita", "下地・間柱・柱の交換（剥がした面）", F.a, "㎡", sp);
      if (S.hgAri === "maybe") work("hgAri", "白蟻 防蟻処理・被害部の補修（予備）", F.a, "㎡", sp); }
    const U = D.sub; if (U.n && U.a > 0){ const sp = `${U.n}面（${fmt(U.a, 1)}㎡）`;
      work("kaitai", "既存壁 下地から解体（解体・処分）", U.a, "㎡", sp);
      work("hgShita", "下地・間柱・柱の交換（下地から解体の面）", U.a, "㎡", sp);
      work("fxDemoBd", "壁ボード張替え（下地から解体の面）", U.a, "㎡", sp);
      if ((S.hgDan || "in") === "in") work("danW", "断熱 壁（下地から解体の面）", U.a * 1.05, "㎡", `${fmt(U.a, 1)}㎡ ＋5%`);
      if (S.hgAri === "maybe") work("hgAri", "白蟻 防蟻処理・被害部の補修（予備）", U.a, "㎡", sp); }
    const R = D.rem; if (R.n && R.a > 0){ const sp = `${R.n}面（${fmt(R.a, 1)}㎡）`;
      work("kaitai", "既存壁 撤去（解体・処分）", R.a, "㎡", sp);
      if (R.plen > 0) work("partPatch", "撤去跡の床・天井・壁の補修", R.plen, "m", `${fmt(R.plen, 2)}m × ${fmt(workP("partPatch").p)}円`); }
  }
  /* --- 後段3（旧 blk26）：カウンターの行。ctLen／ctArea／ctFreeEnds は blk26 の全局関数のため直接取り込み --- */
  if (HB.__fxSeg26){
    const cs = (S.tenken || []).filter(o => o.k === "counter");
    cs.forEach(o0 => {
      const u65 = uchiW1065(o0), o = Object.assign({}, o0, { w: u65.w });   /* CAD-1065：内々で拾う。埋め込みは柱の面まで */
      const use = o.use === "wall" ? "wall" : "kitchen", len = ctLen(o) / 1000, nm = `${fmt(o.w)}×${fmt(o.d)}${o.sh === "L" ? "・L字（脚" + fmt(o.l2 || 1200) + "）" : ""}${u65.emb ? "・壁に埋め込み" : (u65.span ? "・内々" : "")}`;
      work("ctTop", `カウンター天板（${use === "wall" ? "壁付け" : "キッチン"}）`, ctArea(o), "㎡", nm);
      work("ctRail", "カウンター 受け桟（壁側）", len, "m", `壁側の下地・受け桟 ${fmt(len, 1)}m`);
      if (use === "kitchen"){
        const hh = Math.max(100, (o.h || 850) - 30), a = len * hh / 1000;
        work("fxWaist", "腰壁（カウンター下の前面）", a, "㎡", `長さ${fmt(len, 1)}m × 高さ${fmt(hh)}（天板厚30を引く）`);
      } else {
        const d = o.d, free = ctFreeEnds(o);
        if (d <= 300){ const n = Math.ceil(len / 0.9) + 1; work("ctBracket", "カウンター ブラケット（@900）", n, "か所", `奥行${fmt(d)}（300以下はブラケットで受ける）`); }
        else {
          if (free > 0) work("ctSode", "カウンター 袖受け（壁に当たらない端）", free, "か所", `奥行${fmt(d)}（300超は、端に袖板か受け材）`);
          const span = d > 450 ? 1.2 : 1.8, legs = Math.max(0, Math.ceil(len / span) - 1);
          if (legs > 0) work("ctLeg", "カウンター サポート脚（中間）", legs, "本", `奥行${fmt(d)}：${fmt(span * 1000)}mmごとに支える`);
        }
      }
    });
  }
}
function drawRoom(){
  const p = pts(), b = bbox(), cxm = (b.x0 + b.x1) / 2, cym = (b.y0 + b.y1) / 2, rot = ((S.rot % 4) + 4) % 4, H = S.ch;
  function W2(x, y){ let X = x - cxm, Y = y - cym; for (let i = 0; i < rot; i++){ const t = X; X = -Y; Y = t; } return [X, -Y]; }
  const PJ = (x, y, z) => { const [X, Yb] = W2(x, y); return [X + Yb * 0.5, -z - Yb * 0.32]; };
  const pp = a => a.map(v => v.join(",")).join(" ");
  const fl = {none: "#E9DFCC", fin: "#D9B98A", base: "#D9B98A", frame: "#D9B98A", joist: "#D9B98A", strip: "#D9B98A", tat: "#D9B98A", new: "#D9B98A"}[S.rfFloor];
  let h = `<polygon points="${pp(p.map(q => PJ(q[0], q[1], 0)))}" fill="${fl}" stroke="#A88B62" stroke-width="20"/>`;
  const polys = [];
  for (let i = 0; i < p.length; i++){
    const a = p[i], c = p[(i + 1) % p.length], e = S.edges[i];
    let nx = c[1] - a[1], ny = -(c[0] - a[0]); const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], l = Math.hypot(nx, ny); nx /= l; ny /= l;
    if (inside([m[0] + nx * 10, m[1] + ny * 10], p)){ nx = -nx; ny = -ny; }
    const [wx, wyb] = W2(m[0] + nx, m[1] + ny), [mx, myb] = W2(m[0], m[1]);
    const ox = wx - mx, oyb = wyb - myb;
    const back = oyb > 0.1 || ox < -0.1;
    const q = [PJ(a[0], a[1], 0), PJ(c[0], c[1], 0), PJ(c[0], c[1], H), PJ(a[0], a[1], H)];
    const srW = selRoom();
    if (!back && !(srW && roomWallOK(i))){ polys.push({d: -1e9, svg: `<line x1="${q[0][0]}" y1="${q[0][1]}" x2="${q[1][0]}" y2="${q[1][1]}" stroke="#7C7266" stroke-width="40"/>`}); continue; }
    if (!roomWallOK(i)) continue;
    let win = "";
    const ss = S.sashes.filter(s => s.wall === i).flatMap(s => Array(s.n).fill(s)), tw = ss.reduce((x, s) => x + s.w, 0), L = e.v, gap = Math.max(0, (L - tw) / (ss.length + 1));
    let u = gap;
    ss.forEach(s => {
      const door = /玄関|勝手口|室内ドア|クローゼット/.test(s.cat), sill = MS966(s) != null ? MS966(s) : (door || /掃き出し/.test(s.cat) ? 0 : 2030 - s.h), u0 = Math.min(u, L - s.w), u1 = u0 + s.w;
      const P1 = t => [a[0] + (c[0] - a[0]) * t / L, a[1] + (c[1] - a[1]) * t / L], q0 = P1(u0), q1 = P1(u1);
      win += `<polygon points="${pp([PJ(q0[0], q0[1], sill), PJ(q1[0], q1[1], sill), PJ(q1[0], q1[1], sill + s.h), PJ(q0[0], q0[1], sill + s.h)])}" fill="${door ? "#C9A36B" : "#A9C8E6"}" stroke="#3E4A57" stroke-width="35"/>`;
      u = u1 + gap;
    });
    const accP = accOf(i);
    const wallFill = accP ? ACC[accP][1] : (HB.__trade === "cross" && (() => { const o = edgeOutNormal(i); return crossWallAtPt((a[0] + c[0]) / 2 - o[0] * 300, (a[1] + c[1]) / 2 - o[1] * 300); })()) ? "#FFF3B0" : S.rfWall === "none" ? "#EEE9E0" : "#F7F4EE";
    const on = edgeOutNormal(i), tm = [(a[0] + c[0]) / 2 + on[0] * 900, (a[1] + c[1]) / 2 + on[1] * 900], tl = PJ(tm[0], tm[1], H * 0.5);
    const wlab = outLabelSvg(tl[0], tl[1], compassWord(on));
    polys.push({k: i, d: myb - mx * 0.3, svg: `<polygon points="${pp(q)}" fill="${wallFill}" stroke="#7C7266" stroke-width="25"/>${win}${wlab}`});
  }
  // 間仕切り（パーティション）も壁として描く
  (S.parts2D || []).forEach((q, i) => {
    if (pState(q) === "remove" || !fxBacks(fxProj())[100 + i]) return;
    const g2 = fxProj(), w2 = fxWall(g2, 100 + i), a = w2.a, c = [a[0] + w2.ux * w2.L, a[1] + w2.uy * w2.L], H2 = w2.H;
    const qq = [PJ(a[0], a[1], 0), PJ(c[0], c[1], 0), PJ(c[0], c[1], H2), PJ(a[0], a[1], H2)];
    const [mx, myb] = W2((a[0] + c[0]) / 2, (a[1] + c[1]) / 2), vnA = partVisibleNormal(i), accP = accOf(100 + i, (vnA[0] * -w2.uy + vnA[1] * w2.ux) >= 0 ? 1 : -1);
    // この間仕切りに付いている建具（ドア・引戸・窓など）
    const P1 = t => [a[0] + w2.ux * t, a[1] + w2.uy * t];
    const ds = (S.sashes || []).filter(sa => sa.drawn && sa.host && sa.host.t === "p" && sa.host.i === i);
    const dwin = ds.map(sa => {
      const door = /玄関|勝手口|室内ドア|クローゼット/.test(sa.cat), sill = MS966(sa) != null ? MS966(sa) : (door || /掃き出し/.test(sa.cat) ? 0 : 2030 - sa.h);
      const u0 = Math.max(0, Math.min(sa.pos || 0, w2.L - sa.w)), u1 = u0 + sa.w, q0 = P1(u0), q1 = P1(u1);
      return `<polygon points="${pp([PJ(q0[0], q0[1], sill), PJ(q1[0], q1[1], sill), PJ(q1[0], q1[1], sill + sa.h), PJ(q0[0], q0[1], sill + sa.h)])}" fill="${door ? "#C9A36B" : "#A9C8E6"}" stroke="#3E4A57" stroke-width="35"/>`;
    }).join("");
    const pvn = partVisibleNormal(i), plab0 = PJ((a[0] + c[0]) / 2 + pvn[0] * 900, (a[1] + c[1]) / 2 + pvn[1] * 900, H2 * 0.5);
    polys.push({k: 100 + i, d: myb - mx * 0.3, svg: `<polygon points="${pp(qq)}" fill="${accP ? ACC[accP][1] : (HB.__trade === "cross" && crossWallAtPt((a[0] + c[0]) / 2 + pvn[0] * 300, (a[1] + c[1]) / 2 + pvn[1] * 300)) ? "#FFF3B0" : "#F7F4EE"}" stroke="#7C7266" stroke-width="25"/>${dwin}`});
  });
  // 部屋を選んでいるとき：その部屋の中心より手前にある壁は、薄くするか消す（見たい壁を隠さないため）
  { const sr2 = selRoom(); if (sr2){
    const [rmx, rmyb] = W2(sr2.p[0], sr2.p[1]), dc = rmyb - rmx * 0.3, keep = [];
    // 手前にある壁、または別の部屋とも面している壁（間仕切りの向こうの部屋の壁）は薄く／消す
    // 外壁（家の壁）は薄くしない。間仕切りだけ、手前にあるもの・別の部屋と面しているものを薄くする
    polys.forEach(x => { const isPart = x.k != null && x.k >= 100; const front = isPart && x.d > -1e8 && x.d < dc - 5, shared = isPart && wallRoomIds(x.k).size > 1; if (front || shared){ if (S.frontMode === "hide") return; x.svg = `<g opacity="0.22">${x.svg}</g>`; } keep.push(x); });
    polys.length = 0; keep.forEach(x => polys.push(x));
  } }
  polys.sort((x, y) => y.d - x.d);
  h += polys.map(x => x.svg).join("");
  { const g = fxProj(); g.sides = {}; (S.parts2D || []).forEach((q, i) => { if (pState(q) === "remove") return; const w = fxWall(g, 100 + i), vn = partVisibleNormal(i); g.sides[100 + i] = (vn[0] * -w.uy + vn[1] * w.ux) >= 0 ? 1 : -1; });
    h += fxSvg(g, fxBacks(g)); fxUI(); drawFxBar(); drawRoomBar(); drawIsoCompass(); drawElev(); }
  // 部屋の名前は、壁や建具の上（いちばん手前）に描く。奥の部屋の名前も隠れない
  { const RR = roomsCalc(), srr = selRoom(), U0 = fxU(fxProj()), nDeg = compassSlotsScreen().indexOf("北") * 90; RR.rooms.forEach(r => { const c0 = PJ(r.p[0], r.p[1], 0), on0 = srr && srr.cid === r.cid; h += `<text transform="rotate(${nDeg} ${c0[0]} ${c0[1]})" x="${c0[0]}" y="${c0[1]}" text-anchor="middle" class="halo" style="font-size:${(on0 ? 17 : 13) * U0}px;font-weight:900;fill:${on0 ? "#C2571A" : "#5B3A1A"};pointer-events:none">${roomLbl(r)}</text>`; }); }
  const all = []; const re = /points="([^"]+)"/g; let mm; while ((mm = re.exec(h))) mm[1].split(" ").forEach(s2 => { const [x, y] = s2.split(",").map(Number); if (isFinite(x)) all.push([x, y]); });
  const xs = all.map(q => q[0]), ys = all.map(q => q[1]), minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys), pad = (maxX - minX) * 0.05;
  $("iso").setAttribute("viewBox", `${minX - pad} ${minY - pad} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2}`);
  $("iso").innerHTML = h;
  /* 段階1統合：後段を元の巻き戻し順に呼ぶ。blk50（fixFlow）→ blk74（sync162）→ blk79（文脈フラグ立て直し）。
     blk79 の文面は旧 wRoom179 の後段そのまま。HB.__seg179 は blk79 の段が載った印で、
     drawIso 側の前段（フラグを落とす）と対になる。登録が無い段は飛ばし、読み込み途中の段階も一致させる。 */
  try { if (HB.__fixFlow) HB.__fixFlow(); } catch(err){}
  try { if (HB.__sync162) HB.__sync162(); } catch(e){}
  if (HB.__seg179){ try { HB.__isoRoom179 = (typeof S !== "undefined" && S.roomView === "iso" && typeof selRoom === "function" && !!selRoom()); } catch(e){} }
}

function geyaIso(R, PJ, W2, polys, planes, th){
  if (!(S.mode === "zo" && R.two && S.geya && S.geya.length)) return;
  const b = R.b, zG = S.kiso + 105 + R.Lc + S.keta, z0 = S.kiso;
  S.geya.forEach(g0 => {
    const G = geyaDim(g0, R), d = G.d, L = G.L, t2 = G.t2;
    let rect;   // [x0,y0,x1,y1] と 母屋側の辺
    if (G.side === "D") rect = [b.x0, b.y1, b.x0 + L, b.y1 + d]; else if (G.side === "U") rect = [b.x0, b.y0 - d, b.x0 + L, b.y0];
    else if (G.side === "R") rect = [b.x1, b.y0, b.x1 + d, b.y0 + L]; else rect = [b.x0 - d, b.y0, b.x0, b.y0 + L];
    const [x0, y0, x1, y1] = rect;
    const out = q => { const s2 = G.side === "D" ? q[1] - b.y1 : G.side === "U" ? b.y0 - q[1] : G.side === "R" ? q[0] - b.x1 : b.x0 - q[0]; return Math.max(0, Math.min(d, s2)); };
    const zr = q => zG + (d - out(q)) * t2;
    const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    for (let i = 0; i < 4; i++){
      const a = corners[i], c = corners[(i + 1) % 4], m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
      const attached = (G.side === "D" && Math.abs(m[1] - b.y1) < 1) || (G.side === "U" && Math.abs(m[1] - b.y0) < 1) || (G.side === "R" && Math.abs(m[0] - b.x1) < 1) || (G.side === "L" && Math.abs(m[0] - b.x0) < 1);
      if (attached) continue;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let nx = m[0] - cx, ny = m[1] - cy; if (Math.abs(nx) > Math.abs(ny)) ny = 0; else nx = 0;
      const [wx, wyb] = W2(m[0] + Math.sign(nx), m[1] + Math.sign(ny)), [mx, myb] = W2(m[0], m[1]);
      if (!(wyb - myb < -0.1 || wx - mx > 0.1)) continue;
      const wall = [PJ(a[0], a[1], z0), PJ(a[0], a[1], zr(a)), PJ(c[0], c[1], zr(c)), PJ(c[0], c[1], z0)];
      const fnd = [PJ(a[0], a[1], 0), PJ(c[0], c[1], 0), PJ(c[0], c[1], z0), PJ(a[0], a[1], z0)];
      polys.push({depth: myb - mx * 0.3 - 0.5, svg: `<polygon points="${fnd.map(v => v.join(",")).join(" ")}" fill="#C9CED4" stroke="#8A96A3" stroke-width="20"/><polygon points="${wall.map(v => v.join(",")).join(" ")}" fill="#ECE6DA" stroke="#7C7266" stroke-width="25"/>`});
    }
    polys.sort((q, r) => r.depth - q.depth);
    // 屋根（片流れ）
    const off = 60 * G.n2 + th, nk = S.noki, kb = S.keraba;
    let pl;
    const zAt = (o) => zG + (d - o) * t2 + off;
    if (G.side === "D") pl = [[x0 - kb, y0, zAt(0)], [x1 + kb, y0, zAt(0)], [x1 + kb, y1 + nk, zAt(d + nk)], [x0 - kb, y1 + nk, zAt(d + nk)]];
    else if (G.side === "U") pl = [[x0 - kb, y0 - nk, zAt(d + nk)], [x1 + kb, y0 - nk, zAt(d + nk)], [x1 + kb, y1, zAt(0)], [x0 - kb, y1, zAt(0)]];
    else if (G.side === "R") pl = [[x0, y0 - kb, zAt(0)], [x1 + nk, y0 - kb, zAt(d + nk)], [x1 + nk, y1 + kb, zAt(d + nk)], [x0, y1 + kb, zAt(0)]];
    else pl = [[x0 - nk, y0 - kb, zAt(d + nk)], [x1, y0 - kb, zAt(0)], [x1, y1 + kb, zAt(0)], [x0 - nk, y1 + kb, zAt(d + nk)]];
    planes.push(pl);
  });
}
// 完成図：「階を足した」とき（増築モードで階が2つ以上）も、2階建てとして描く
function drawIso(){
  /* 段階1統合：前段 blk79（文脈フラグを落とす）→ 本体 → 後段 blk57（pvRender）→ blk62（bfRender）
     → blk74（sync162）の順に畳み込み済み。本体は return と try/finally を持つため無名関数で受け、
     本体が例外を投げれば後段は走らず伝播する（元の連鎖と同じ）。前段は drawRoom 後段の
     フラグ立て直しと対になる。登録が無い段は飛ばし、読み込み途中の段階も一致させる。 */
  if (HB.__seg179) HB.__isoRoom179 = false;
  const __rIso = (function(){
  const f0 = S.floors; let keep0 = null;
  if (S.mode === "zo" && S.fl && S.fl.length > 1) S.floors = 2;
  try {
    if (S.mode === "zo" && S.fl && S.fl.length === 2){   // 2階の窓・ドアも完成図に出すため、見積と同じく2階の中身を足して描く
      flEnsure(); const k = flSnap(), a = S.fi === 0 ? k : S.fl[0].snap, b = S.fi === 1 ? k : S.fl[1].snap;
      if (a && b && JSON.stringify(a.house) === JSON.stringify(b.house) && (JSON.stringify(a.edges) === JSON.stringify(b.edges) || (typeof ohInfo477 === "function" && ohInfo477(a, b)))){ keep0 = k; flLoad(a); S.rot = k.rot; S.floors = 2; mergeUpperFloor(b); }   /* CAD-484：2階がはね出す家も、2階の窓を出す */
    }
    return drawIso0();
  } finally { if (keep0) flLoad(keep0); S.floors = f0; }
  })();
  if (HB.__isoPost57) HB.__isoPost57();
  if (HB.__isoPost62) HB.__isoPost62();
  if (HB.__isoPost63) HB.__isoPost63(); /* CAD-347：伏図を開いていれば描き直す */
  try { if (HB.__sync162) HB.__sync162(); } catch(e){}
  return __rIso;
}
function drawIso0(){
  if (!(unknown() || dimErr.length) && RF()) return drawRoom();
  if (unknown() || dimErr.length){ $("iso").innerHTML = `<text x="180" y="150" text-anchor="middle" style="font-size:15px;font-weight:700;fill:#9A4A12">先に②で寸法を入れてください</text>`; return; }
  const R = roof(), p = pts(), b = R.b, cxm = (b.x0 + b.x1) / 2, cym = (b.y0 + b.y1) / 2, rot = ((S.rot % 4) + 4) % 4;
  const kata = S.roof === "kata";
  const z0 = S.kiso, zW = S.kiso + 105 + R.Hk, zFL = S.kiso + 105 + S.dfl;
  // 屋根の下面（壁の上端）
  function dist(x, y){
    if (kata){ const h = R.high; return h === "U" ? b.y1 - y : h === "D" ? y - b.y0 : h === "L" ? b.x1 - x : x - b.x0; }
    if (S.roof === "yose" && R.iri){ const dE = R.spanY ? Math.min(x - b.x0, b.x1 - x) : Math.min(y - b.y0, b.y1 - y), dL = R.spanY ? Math.min(y - b.y0, b.y1 - y) : Math.min(x - b.x0, b.x1 - x); return dE < R.ia ? Math.min(dE, dL) : dL; }
    if (S.roof === "yose") return Math.min(y - b.y0, b.y1 - y, x - b.x0, b.x1 - x);
    if (R.mune){ const sp = R.spanY ? y - b.y0 : x - b.x0; return sp <= R.mp ? sp : R.W - sp; }
    return S.ridge === "x" ? Math.min(y - b.y0, b.y1 - y) : Math.min(x - b.x0, b.x1 - x);
  }
  const zRoof = (x, y) => zW + dist(x, y) * R.t;
  // 回転して投影
  function W2(x, y){ let X = x - cxm, Y = y - cym; for (let i = 0; i < rot; i++){ const t = X; X = -Y; Y = t; } return [X, -Y]; }
  const PJ = (x, y, z) => { const [X, Yb] = W2(x, y); return [X + Yb * 0.5, -z - Yb * 0.32]; };
  const polys = [];
  const n = p.length;
  // 基礎・壁
  for (let i = 0; i < n; i++){
    const a = p[i], c = p[(i + 1) % n], e = S.edges[i];
    // 外向き
    let nx = c[1] - a[1], ny = -(c[0] - a[0]); const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], l = Math.hypot(nx, ny); nx /= l; ny /= l;
    if (inside([m[0] + nx * 10, m[1] + ny * 10], p)){ nx = -nx; ny = -ny; }
    const [wx, wyb] = W2(m[0] + nx, m[1] + ny), [mx, myb] = W2(m[0], m[1]);
    const ox = wx - mx, oyb = wyb - myb;
    if (!(oyb < -0.1 || ox > 0.1)) continue;      // 見える面だけ
    const depth = myb * 1 - mx * 0.3;
    // 壁の上端の折れ（切妻の妻）
    const tops = [a];
    if (R.mune){
      const sa = R.spanY ? a[1] - b.y0 : a[0] - b.x0, sc = R.spanY ? c[1] - b.y0 : c[0] - b.x0;
      if ((sa - R.mp) * (sc - R.mp) < 0){
        const q = R.spanY ? [a[0], b.y0 + R.mp] : [b.x0 + R.mp, a[1]], zA = zW + R.mp * R.t, zB = zW + (R.W - R.mp) * R.t;
        if (sa < R.mp){ tops.push([q[0], q[1], zA]); tops.push([q[0], q[1], zB]); } else { tops.push([q[0], q[1], zB]); tops.push([q[0], q[1], zA]); }
      }
    } else if (!kata && S.roof !== "yose"){ const rx = S.ridge === "x", rv = rx ? cym : cxm; if (rx && (e.d === "D" || e.d === "U") && (a[1] - rv) * (c[1] - rv) < 0) tops.push([a[0], rv]); if (!rx && (e.d === "R" || e.d === "L") && (a[0] - rv) * (c[0] - rv) < 0) tops.push([rv, a[1]]); }
    tops.push(c);
    const house = i === S.house;
    const wall = [PJ(a[0], a[1], z0), ...tops.map(q => PJ(q[0], q[1], q.length > 2 ? q[2] : Math.max(zW, zRoof(q[0], q[1])))), PJ(c[0], c[1], z0)];
    const fnd = [PJ(a[0], a[1], 0), PJ(c[0], c[1], 0), PJ(c[0], c[1], z0), PJ(a[0], a[1], z0)];
    const shade = oyb < -0.1 ? 0 : 1;
    let win = "";
    if (!house){
      [1, 2].forEach(FL => {
      const ss = S.sashes.filter(s => s.wall === i && ((R.two && s.fl === 2) ? 2 : 1) === FL).flatMap(s => Array(s.n).fill(s));
      const tw = ss.reduce((q, s) => q + s.w, 0), L = e.v, gap = Math.max(0, (L - tw) / (ss.length + 1));
      let u = gap;
      ss.forEach(s => {
        const fz = (s.fl === 2 && R.two) ? S.kiso + 105 + R.Hd + 40 : zFL;
        const sill = MS966(s) != null ? fz + MS966(s) : (/掃き出し|玄関|勝手口/.test(s.cat) ? fz : fz + 2030 - s.h), u0 = Math.min(u, L - s.w), u1 = u0 + s.w;
        const P1 = t => [a[0] + (c[0] - a[0]) * t / L, a[1] + (c[1] - a[1]) * t / L];
        const [q0, q1] = [P1(u0), P1(u1)];
        const pg = [PJ(q0[0], q0[1], sill), PJ(q1[0], q1[1], sill), PJ(q1[0], q1[1], sill + s.h), PJ(q0[0], q0[1], sill + s.h)];
        const door = /玄関|勝手口/.test(s.cat);
        win += `<polygon points="${pg.map(v => v.join(",")).join(" ")}" fill="${door ? "#8A6E45" : shade ? "#8FB3D6" : "#A9C8E6"}" stroke="#3E4A57" stroke-width="40"/>`;
        if (!door && !/FIX/.test(s.cat)){ const mid = P1((u0 + u1) / 2); win += `<line x1="${PJ(mid[0], mid[1], sill)[0]}" y1="${PJ(mid[0], mid[1], sill)[1]}" x2="${PJ(mid[0], mid[1], sill + s.h)[0]}" y2="${PJ(mid[0], mid[1], sill + s.h)[1]}" stroke="#3E4A57" stroke-width="40"/>`; }
        if (s.hisashi > 0){ const L2 = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, ux = (c[0] - a[0]) / L2, uy = (c[1] - a[1]) / L2, zH = sill + s.h + 60, d = s.hisashi;
          const A0 = [q0[0] - ux * 100, q0[1] - uy * 100], A1 = [q1[0] + ux * 100, q1[1] + uy * 100], B0 = [A0[0] + nx * d, A0[1] + ny * d], B1 = [A1[0] + nx * d, A1[1] + ny * d];
          const J = (v, z) => PJ(v[0], v[1], z).join(",");
          win += `<polygon points="${J(B0, zH)} ${J(B1, zH)} ${J(B1, zH - 70)} ${J(B0, zH - 70)}" fill="#8C7D66" stroke="#5E5547" stroke-width="25"/><polygon points="${J(A0, zH)} ${J(A1, zH)} ${J(B1, zH)} ${J(B0, zH)}" fill="#B3A388" stroke="#5E5547" stroke-width="30"/>`; }
        u = u1 + gap;
      });
      });
    }
    const band = R.two ? `<line x1="${PJ(a[0], a[1], S.kiso + 105 + R.Hd)[0]}" y1="${PJ(a[0], a[1], S.kiso + 105 + R.Hd)[1]}" x2="${PJ(c[0], c[1], S.kiso + 105 + R.Hd)[0]}" y2="${PJ(c[0], c[1], S.kiso + 105 + R.Hd)[1]}" stroke="#7C7266" stroke-width="45"/>` : "";
    polys.push({depth, svg: `<polygon points="${fnd.map(v => v.join(",")).join(" ")}" fill="#C9CED4" stroke="#8A96A3" stroke-width="20"/><polygon points="${wall.map(v => v.join(",")).join(" ")}" fill="${house ? "#D5D8DC" : shade ? "#E4DDD0" : "#F2EDE3"}" stroke="#7C7266" stroke-width="25"/>${band}${win}`});
  }
  polys.sort((q, r) => r.depth - q.depth);
  // 屋根
  const ox0 = {U: 0, D: 0, L: 0, R: 0};
  const hs = R.hs;
  let ext;
  if (S.roof === "yose") ext = {U: S.noki, D: S.noki, L: S.noki, R: S.noki};
  else if (kata){ const low = {U:"D", D:"U", L:"R", R:"L"}[R.high]; ext = {}; ext[low] = R.nokiA; ext[R.high] = R.nokiB; const sides = R.spanY ? ["L","R"] : ["U","D"]; ext[sides[0]] = R.kerA; ext[sides[1]] = R.kerB; }
  else { const eaves = R.spanY ? ["U","D"] : ["L","R"], sides = R.spanY ? ["L","R"] : ["U","D"]; ext = {}; ext[eaves[0]] = R.nokiA; ext[eaves[1]] = R.nokiB; ext[sides[0]] = R.kerA; ext[sides[1]] = R.kerB; }
  const X0 = b.x0 - ext.L, X1 = b.x1 + ext.R, Y0 = b.y0 - ext.U, Y1 = b.y1 + ext.D, th = 200;
  const rz = (x, y) => zRoof(x, y) + 60 * R.n + th;
  const planes = [];
  if (S.roof === "yose"){
    const hw = Math.min(X1 - X0, Y1 - Y0) / 2;
    if (X1 - X0 >= Y1 - Y0){ const ra = [X0 + hw, cym], rb = [X1 - hw, cym]; planes.push([[X0, Y0], [X1, Y0], rb, ra]); planes.push([ra, rb, [X1, Y1], [X0, Y1]]); planes.push([[X0, Y1], [X0, Y0], ra]); planes.push([[X1, Y0], [X1, Y1], rb]); }
    else { const ra = [cxm, Y0 + hw], rb = [cxm, Y1 - hw]; planes.push([[X0, Y0], [X1, Y0], ra]); planes.push([[X1, Y0], [X1, Y1], rb, ra]); planes.push([[X1, Y1], [X0, Y1], rb]); planes.push([[X0, Y1], [X0, Y0], ra, rb]); }
  }
  else if (R.mune){
    const off = 60 * R.n + th, zA = (sp) => zW + sp * R.t + off, zB = (sp) => zW + (R.W - sp) * R.t + off;
    if (R.spanY){ const ry = b.y0 + R.mp, sA = Y0 - b.y0, sB = Y1 - b.y0;
      planes.push([[X0, Y0, zA(sA)], [X1, Y0, zA(sA)], [X1, ry, zA(R.mp)], [X0, ry, zA(R.mp)]]);
      planes.push([[X0, ry, zB(R.mp)], [X1, ry, zB(R.mp)], [X1, Y1, zB(sB)], [X0, Y1, zB(sB)]]);
      planes.push({step: [[X0, ry, zA(R.mp)], [X1, ry, zA(R.mp)], [X1, ry, zB(R.mp)], [X0, ry, zB(R.mp)]]});
    } else { const rx = b.x0 + R.mp, sA = X0 - b.x0, sB = X1 - b.x0;
      planes.push([[X0, Y0, zA(sA)], [rx, Y0, zA(R.mp)], [rx, Y1, zA(R.mp)], [X0, Y1, zA(sA)]]);
      planes.push([[rx, Y0, zB(R.mp)], [X1, Y0, zB(sB)], [X1, Y1, zB(sB)], [rx, Y1, zB(R.mp)]]);
      planes.push({step: [[rx, Y0, zA(R.mp)], [rx, Y1, zA(R.mp)], [rx, Y1, zB(R.mp)], [rx, Y0, zB(R.mp)]]});
    }
  }
  else if (kata) planes.push([[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]]);
  else if (S.ridge === "x"){ planes.push([[X0, Y0], [X1, Y0], [X1, cym], [X0, cym]]); planes.push([[X0, cym], [X1, cym], [X1, Y1], [X0, Y1]]); }
  else { planes.push([[X0, Y0], [cxm, Y0], [cxm, Y1], [X0, Y1]]); planes.push([[cxm, Y0], [X1, Y0], [X1, Y1], [cxm, Y1]]); }
  geyaIso(R, PJ, W2, polys, planes, th);
  const roofSvg = planes.map(pl => {
    if (pl.step){ const q = pl.step; const c = q.reduce((a2, v) => [a2[0] + v[0] / q.length, a2[1] + v[1] / q.length], [0, 0]), [mx, myb] = W2(c[0], c[1]);
      /* CAD-412：段差の壁の高窓（等間隔） */
      let wins = ""; try { const MW = muneWin412(); if (MW.n){ const p0 = q[0], p1 = q[1], z0 = p0[2] + 120, L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uy = (p1[1] - p0[1]) / L, gap = (L - MW.n * MW.w) / (MW.n + 1);
        for (let i = 0; i < MW.n; i++){ const s0 = gap + i * (MW.w + gap), s1 = s0 + MW.w, A = [p0[0] + ux * s0, p0[1] + uy * s0], B = [p0[0] + ux * s1, p0[1] + uy * s1];
          wins += `<polygon points="${[PJ(A[0], A[1], z0), PJ(B[0], B[1], z0), PJ(B[0], B[1], z0 + MW.h), PJ(A[0], A[1], z0 + MW.h)].map(v => v.join(",")).join(" ")}" fill="#A9C7E3" stroke="#4A5A6A" stroke-width="18"/>`; } } } catch(e){}
      return {depth: myb - mx * 0.3 + (pl.step ? 0.01 : 0), svg: `<polygon points="${q.map(v => PJ(v[0], v[1], v[2]).join(",")).join(" ")}" fill="${pl.fill || "#D9D4C8"}" stroke="#7C7266" stroke-width="25"/>` + wins}; }
    const c = pl.reduce((q, v) => [q[0] + v[0] / pl.length, q[1] + v[1] / pl.length], [0, 0]), [mx, myb] = W2(c[0], c[1]);
    const zz = v => v.length > 2 ? v[2] : rz(v[0], v[1]);
    const top = pl.map(v => PJ(v[0], v[1], zz(v))), bot = pl.map(v => PJ(v[0], v[1], zz(v) - th));
    let edges = ""; for (let i = 0; i < pl.length; i++){ const j = (i + 1) % pl.length; edges += `<polygon points="${[top[i], top[j], bot[j], bot[i]].map(v => v.join(",")).join(" ")}" fill="#5E6670" stroke="#3E4A57" stroke-width="15"/>`; }
    return {depth: myb - mx * 0.3, svg: edges + `<polygon points="${top.map(v => v.join(",")).join(" ")}" fill="#7C8794" stroke="#3E4A57" stroke-width="25"/>`};
  }).sort((q, r) => r.depth - q.depth).map(q => q.svg).join("");
  // 地面
  const g = [[b.x0 - 1500, b.y0 - 1500], [b.x1 + 1500, b.y0 - 1500], [b.x1 + 1500, b.y1 + 1500], [b.x0 - 1500, b.y1 + 1500]].map(v => PJ(v[0], v[1], 0));
  const body = `<polygon points="${g.map(v => v.join(",")).join(" ")}" fill="#E6EBDF"/>` + polys.map(q => q.svg).join("") + roofSvg;
  // 範囲
  const all = []; const re = /points="([^"]+)"/g; let mm; while ((mm = re.exec(body))) mm[1].split(" ").forEach(s2 => { const [x, y] = s2.split(",").map(Number); if (isFinite(x)) all.push([x, y]); });
  const xs = all.map(q => q[0]), ys = all.map(q => q[1]), minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const pad = (maxX - minX) * 0.04;
  $("iso").setAttribute("viewBox", `${minX - pad} ${minY - pad} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2}`);
  $("iso").innerHTML = body;
}
$("rotL").addEventListener("click", () => { S.rot = (S.rot || 0) + 3; save(); drawIso(); });
$("rotR").addEventListener("click", () => { S.rot = (S.rot || 0) + 1; save(); drawIso(); });

