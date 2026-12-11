
/* ===== CAD-306：階段の作り直し第2段（メーカーの決め方の順・2026-11-16夜 本人の決定） =====
階段は下から順に「直（段数）／廻り（910×910、種類：踊り場・2段・3段、向き：上がる人から見た左廻り／右廻り）」
の並び（o.parts）で持つ。5つの形はプリセット。大きさは並びから自動計算する。
絵は並びから描く（直部は227.5間隔の段線、廻り部は角の中心から放射の扇、踊り場は線なし、矢印は歩行線）。
o.parts も o.sf も無い旧データは CAD-299 の描画（stairSvg299）をそのまま使う。
見積（stairRows）は無変更：o.sf/o.tn/o.t2/o.st は同期して書き続ける。詳細は build306.py の冒頭コメント。 */
(function(){ "use strict";
var SHAPES306 = [["s", "直階段"], ["k", "かね折れ"], ["d", "下回り"], ["u", "上回り"], ["b", "上下回り"]];
var TD = 227.5, MW = 910;
function shapeName306(sf){ for (var i = 0; i < SHAPES306.length; i++) if (SHAPES306[i][0] === sf) return SHAPES306[i][1]; return "直階段"; }
function tnName306(tn){ return tn === 1 ? "踊り場" : tn + "段"; }
function shapeOf306(o){
  if (!o) return { sf: "s", tn: 3, t2: 3 };
  if (o.sf){
    var tn = (o.tn === 1 || o.tn === 2 || o.tn === 3) ? o.tn : (o.sf === "k" ? (o.st === "L" ? 1 : o.st === "N" ? 2 : 3) : 3);
    var t2 = (o.t2 === 1 || o.t2 === 2 || o.t2 === 3) ? o.t2 : 3;
    return { sf: o.sf, tn: tn, t2: t2 };
  }
  if (o.st === "L") return { sf: "k", tn: 1, t2: 3 };
  if (o.st === "M") return { sf: "k", tn: 3, t2: 3 };
  if (o.st === "N") return { sf: "k", tn: 2, t2: 3 };
  return { sf: "s", tn: 3, t2: 3 };
}
function effSt306(sf, tn){ if (sf === "s") return "s"; if (sf === "k") return tn === 1 ? "L" : tn === 2 ? "N" : "M"; return "M"; }
/* CAD-299 の名前（旧データの描画・ラベル用に残す） */
function shapeOf299(o){ return shapeOf306(o); }
function tnName299(tn){ return tnName306(tn); }
function fullName299(o){
  var s = shapeOf306(o);
  if (s.sf === "s") return "直階段";
  if (s.sf === "b") return "上下回り・下" + tnName306(s.tn) + "／上" + tnName306(s.t2);
  return shapeName306(s.sf) + "・" + tnName306(s.tn);
}

/* ---- 部分の並び（o.parts） ---- */
function clampN306(n, lo, hi){ n = Math.round(+n || 0); return Math.max(lo, Math.min(hi, n)); }
function normParts306(p){
  if (!Array.isArray(p) || !p.length || p.length > 9) return null;
  var out = [];
  for (var i = 0; i < p.length; i++){
    var q = p[i]; if (!q || typeof q !== "object") return null;
    if (q.t === "m") out.push({t: "m", kind: (q.kind === 1 || q.kind === 2 || q.kind === 3) ? q.kind : 3, dir: q.dir === "R" ? "R" : "L"});
    else if (q.t === "s") out.push({t: "s", n: clampN306(q.n, 0, 40)});
    else return null;
  }
  return out;
}
function sfOfParts306(parts){
  var p = parts.map(function(q){ return q.t; }).join("");
  return p === "s" ? "s" : p === "ms" ? "d" : p === "sm" ? "u" : p === "msm" ? "b" : p === "sms" ? "k" : null;
}
function partsOf306(o){
  var p = normParts306(o && o.parts); if (p) return p;   /* CAD-395：汎用の並びも受け付ける */
  var sh = shapeOf306(o), len = Math.max(0, +o.d || 0), wid = Math.max(0, +o.w || 0);
  var sn = function(v){ return clampN306(v / TD, 0, 40); };
  if (sh.sf === "d") return [{t: "m", kind: sh.tn, dir: "L"}, {t: "s", n: sn(len - MW)}];
  if (sh.sf === "u") return [{t: "s", n: sn(len - MW)}, {t: "m", kind: sh.tn, dir: "L"}];
  if (sh.sf === "b") return [{t: "m", kind: sh.tn, dir: "L"}, {t: "s", n: sn(len - 2 * MW)}, {t: "m", kind: sh.t2, dir: "L"}];
  if (sh.sf === "k") return [{t: "s", n: sn(len - MW)}, {t: "m", kind: sh.tn, dir: "L"}, {t: "s", n: sn(wid - MW)}];
  return [{t: "s", n: Math.max(1, sn(len))}];
}
function dimsOf306(parts){
  if (!sfOfParts306(parts)){ var lg = layoutGen395(parts); return [lg.fw, lg.fd]; }   /* CAD-395：汎用の並び */
  if (sfOfParts306(parts) === "k") return [MW + TD * parts[2].n, MW + TD * parts[0].n];
  var L = 0; parts.forEach(function(q){ L += q.t === "m" ? MW : TD * q.n; });
  return [MW, L];
}
function nameOf306(o){
  var parts = partsOf306(o), sf = sfOfParts306(parts), kn = tnName306;
  var ms = parts.filter(function(q){ return q.t === "m"; }), ss = parts.filter(function(q){ return q.t === "s"; });
  if (!sf) return parts.map(function(q){ return q.t === "s" ? "直" + q.n + "段" : (q.kind === 1 ? "踊り場" : (q.dir === "R" ? "右廻り" : "左廻り") + q.kind + "段"); }).join("・");   /* CAD-395：汎用の並び */
  if (sf === "s") return "直階段";
  if (sf === "k") return "かね折れ・" + kn(ms[0].kind);
  if (sf === "d") return "下回り・" + kn(ms[0].kind) + "／直" + ss[0].n + "段";
  if (sf === "u") return "上回り・直" + ss[0].n + "段／" + kn(ms[0].kind);
  return "上下回り・下" + kn(ms[0].kind) + "／直" + ss[0].n + "段／上" + kn(ms[1].kind);
}
window.__st306 = { partsOf: partsOf306, dimsOf: dimsOf306, name: nameOf306, shapeOf: shapeOf306, sfOfParts: sfOfParts306, totalOf: totalOf306, fit: fitParts370, layoutGen: layoutGen395 };
window.__st299 = { shapeOf: shapeOf306, name: fullName299, shapeName: shapeName306, tnName: tnName306 };

/* ---- 絵の組み立て（mm・上が下端＝入口、下から上へ上がる向きで作り、dir で回す） ---- */
function fanLines306(C, d0, d1, kind, rect){
  if (kind <= 1) return [];
  var perp = [-d0[1], d0[0]]; if (perp[0] * d1[0] + perp[1] * d1[1] < 0) perp = [d0[1], -d0[0]];
  var out = [];
  for (var k = 1; k < kind; k++){
    var a = Math.PI / 2 * k / kind, ca = Math.cos(a), sa = Math.sin(a);
    var u = [d0[0] * ca + perp[0] * sa, d0[1] * ca + perp[1] * sa], best = Infinity, t, py, px;
    if (u[0] < -1e-9){ t = (rect.x - C[0]) / u[0]; py = C[1] + t * u[1]; if (t > 0 && py >= rect.y - .01 && py <= rect.y + rect.h + .01) best = Math.min(best, t); }
    if (u[0] > 1e-9){ t = (rect.x + rect.w - C[0]) / u[0]; py = C[1] + t * u[1]; if (t > 0 && py >= rect.y - .01 && py <= rect.y + rect.h + .01) best = Math.min(best, t); }
    if (u[1] < -1e-9){ t = (rect.y - C[1]) / u[1]; px = C[0] + t * u[0]; if (t > 0 && px >= rect.x - .01 && px <= rect.x + rect.w + .01) best = Math.min(best, t); }
    if (u[1] > 1e-9){ t = (rect.y + rect.h - C[1]) / u[1]; px = C[0] + t * u[0]; if (t > 0 && px >= rect.x - .01 && px <= rect.x + rect.w + .01) best = Math.min(best, t); }
    if (best < Infinity) out.push([C[0], C[1], C[0] + best * u[0], C[1] + best * u[1], .9]);
  }
  return out;
}
function arcPts306(C, d0, d1){
  var perp = [-d0[1], d0[0]]; if (perp[0] * d1[0] + perp[1] * d1[1] < 0) perp = [d0[1], -d0[0]];
  var pts = [];
  for (var a = 0; a <= 6; a++){ var t = Math.PI / 2 * a / 6, ca = Math.cos(t), sa = Math.sin(t);
    pts.push([C[0] + 455 * (d0[0] * ca + perp[0] * sa), C[1] + 455 * (d0[1] * ca + perp[1] * sa)]); }
  return pts;
}
function layoutGen395(parts){
  /* CAD-395：5形プリセット以外の並びの絵。歩行フレームで組み立てる：
     入口の辺の左角 A と進む向き h を持ち、直は向きに沿って進み、
     廻りは 910×910 の箱の中で向きを90°変える。最初の部分が廻りの時は
     箱へ横から入る（従来の下回りの絵と同じ）。preset の絵は従来分岐が描く。 */
  var HV = [[0, -1], [1, 0], [0, 1], [-1, 0]];   /* 北・東・南・西 */
  var hi = 0, A = [0, 0];
  if (parts.length && parts[0].t === "m") hi = parts[0].dir === "R" ? 3 : 1;
  var rects = [], lines = [], walk = [], turns = [], entries = [];
  var pushW = function(p){ var l = walk[walk.length - 1]; if (!l || Math.abs(l[0] - p[0]) > .01 || Math.abs(l[1] - p[1]) > .01) walk.push([p[0], p[1]]); };
  var lastStr = null;
  parts.forEach(function(q, idx){
    var h = HV[hi], r = HV[(hi + 1) % 4];
    entries.push({ a: [A[0], A[1]], b: [A[0] + MW * r[0], A[1] + MW * r[1]], idx: idx });
    if (q.t === "s"){
      var tdq = q.td > 0 ? q.td : TD, len = tdq * (q.n || 0);   /* CAD-751：踏面を割り直した直（q.td） */
      var cs = [[A[0], A[1]], [A[0] + MW * r[0], A[1] + MW * r[1]], [A[0] + MW * r[0] + len * h[0], A[1] + MW * r[1] + len * h[1]], [A[0] + len * h[0], A[1] + len * h[1]]];
      var xs = cs.map(function(c){ return c[0]; }), ys = cs.map(function(c){ return c[1]; });
      var xmn = Math.min.apply(null, xs), xmx = Math.max.apply(null, xs), ymn = Math.min.apply(null, ys), ymx = Math.max.apply(null, ys);
      rects.push({ x: xmn, y: ymn, w: xmx - xmn, h: ymx - ymn });
      for (var k = 1; k < (q.n || 0); k++) lines.push([cs[0][0] + tdq * k * h[0], cs[0][1] + tdq * k * h[1], cs[1][0] + tdq * k * h[0], cs[1][1] + tdq * k * h[1], .9]);
      if (idx === 0) pushW([A[0] + 455 * r[0] + len * .06 * h[0], A[1] + 455 * r[1] + len * .06 * h[1]]);
      pushW([A[0] + len * h[0] + 455 * r[0], A[1] + len * h[1] + 455 * r[1]]);
      A = [A[0] + len * h[0], A[1] + len * h[1]];
      lastStr = { len: len, h: h };
    } else {
      var cs2 = [[A[0], A[1]], [A[0] + MW * r[0], A[1] + MW * r[1]], [A[0] + MW * r[0] + MW * h[0], A[1] + MW * r[1] + MW * h[1]], [A[0] + MW * h[0], A[1] + MW * h[1]]];
      var xs2 = cs2.map(function(c){ return c[0]; }), ys2 = cs2.map(function(c){ return c[1]; });
      var bx = Math.min.apply(null, xs2), by = Math.min.apply(null, ys2);
      rects.push({ x: bx, y: by, w: MW, h: MW });
      var C = q.dir === "R" ? [A[0] + MW * r[0], A[1] + MW * r[1]] : [A[0], A[1]];
      var d0 = q.dir === "R" ? [-r[0], -r[1]] : [r[0], r[1]];
      lines = lines.concat(fanLines306(C, d0, [h[0], h[1]], q.kind, { x: bx, y: by, w: MW, h: MW }));
      turns.push({ x: bx + MW / 2, y: by + MW / 2, q: q });
      arcPts306(C, d0, [h[0], h[1]]).forEach(pushW);
      if (q.dir === "R"){ A = [A[0] + MW * r[0] + MW * h[0], A[1] + MW * r[1] + MW * h[1]]; hi = (hi + 1) % 4; }
      else hi = (hi + 3) % 4;
      lastStr = null;
    }
  });
  if (lastStr && walk.length > 1){ var lp = walk[walk.length - 1]; lp[0] -= lastStr.h[0] * lastStr.len * .08; lp[1] -= lastStr.h[1] * lastStr.len * .08; }
  var minX = 0, minY = 0, maxX = MW, maxY = MW;
  if (rects.length){
    minX = 1e18; minY = 1e18; maxX = -1e18; maxY = -1e18;
    rects.forEach(function(rc){ minX = Math.min(minX, rc.x); minY = Math.min(minY, rc.y); maxX = Math.max(maxX, rc.x + rc.w); maxY = Math.max(maxY, rc.y + rc.h); });
  }
  var fw = maxX - minX, fd = maxY - minY, ox = -minX, oy = -minY;
  var rectsT = rects.map(function(rc){ return { x: rc.x + ox, y: rc.y + oy, w: rc.w, h: rc.h }; });
  lines = lines.map(function(q){ return [q[0] + ox, q[1] + oy, q[2] + ox, q[3] + oy, q[4]]; });
  walk = walk.map(function(p){ return [p[0] + ox, p[1] + oy]; });
  turns = turns.map(function(t){ return { x: t.x + ox, y: t.y + oy, q: t.q }; });
  entries = entries.map(function(e){ return { a: [e.a[0] + ox, e.a[1] + oy], b: [e.b[0] + ox, e.b[1] + oy], idx: e.idx }; });
  /* 部分同士の境目（2つ目以降の入口の辺）を太線で引く */
  entries.forEach(function(e){ if (e.idx > 0) lines.push([e.a[0], e.a[1], e.b[0], e.b[1], 1.3]); });
  /* 占有形の内側の輪郭（全体の枠に重なる部分は枠が描くので除く） */
  var edOf = function(rc){ return [
    { f: rc.y, a: "x", from: rc.x, to: rc.x + rc.w }, { f: rc.y + rc.h, a: "x", from: rc.x, to: rc.x + rc.w },
    { f: rc.x, a: "y", from: rc.y, to: rc.y + rc.h }, { f: rc.x + rc.w, a: "y", from: rc.y, to: rc.y + rc.h } ]; };
  var allE = [];
  rectsT.forEach(function(rc, i){ edOf(rc).forEach(function(e){ e.i = i; allE.push(e); }); });
  allE.forEach(function(e){
    var ivs = [[e.from, e.to]];
    allE.forEach(function(e2){
      if (e2.i === e.i || e2.a !== e.a || Math.abs(e2.f - e.f) > .01) return;
      var lo = Math.max(e.from, e2.from), hi2 = Math.min(e.to, e2.to);
      if (hi2 - lo <= .01) return;
      var out = [];
      ivs.forEach(function(iv){
        if (hi2 <= iv[0] || lo >= iv[1]){ out.push(iv); return; }
        if (lo > iv[0]) out.push([iv[0], lo]);
        if (hi2 < iv[1]) out.push([hi2, iv[1]]);
      });
      ivs = out;
    });
    var onB = e.a === "x" ? (Math.abs(e.f) < .01 || Math.abs(e.f - fd) < .01) : (Math.abs(e.f) < .01 || Math.abs(e.f - fw) < .01);
    if (onB) return;
    ivs.forEach(function(iv){
      if (iv[1] - iv[0] <= .5) return;
      if (e.a === "x") lines.push([iv[0], e.f, iv[1], e.f, 1.3]); else lines.push([e.f, iv[0], e.f, iv[1], 1.3]);
    });
  });
  var head = null;
  if (walk.length){ var wp = walk[walk.length - 1], hv = HV[hi]; head = [wp[0], wp[1], hv[0], hv[1]]; }
  return { fw: fw, fd: fd, lines: lines, walk: walk, head: head, turns: turns, rects: rectsT };   /* CAD-592：占有形（部分 rect の和）も返す。3Dの段の箱と heightAt はこの内側だけにする */
}

function layout306(parts){
  if (!sfOfParts306(parts)) return layoutGen395(parts);   /* CAD-395：汎用の並び */
  var sf = sfOfParts306(parts), lines = [], walk = [], head = null, fw, fd;
  var pushW = function(pts){ pts.forEach(function(p){ var l = walk[walk.length - 1]; if (!l || Math.abs(l[0] - p[0]) > .01 || Math.abs(l[1] - p[1]) > .01) walk.push(p); }); };
  if (sf === "s"){
    var n0 = parts[0].n, t0 = parts[0].td > 0 ? parts[0].td : TD; fw = MW; fd = t0 * n0;
    for (var k = 1; k < n0; k++) lines.push([0, fd - t0 * k, MW, fd - t0 * k, .9]);
    walk = [[455, fd * .94], [455, fd * .08]]; head = [455, fd * .08, 0, -1];
  } else if (sf === "d" || sf === "u" || sf === "b"){
    fw = MW;
    var mB = sf !== "u" ? parts[0] : null;
    var mT = sf === "u" ? parts[1] : sf === "b" ? parts[2] : null;
    var sP = sf === "u" ? parts[0] : parts[1], nS = sP.n, tS = sP.td > 0 ? sP.td : TD;
    fd = (mB ? MW : 0) + tS * nS + (mT ? MW : 0);
    var runTop = mT ? MW : 0, runBot = fd - (mB ? MW : 0);
    for (var k2 = 1; k2 < nS; k2++) lines.push([0, runBot - tS * k2, MW, runBot - tS * k2, .9]);
    var CB = null, CT = null;
    if (mB){
      lines.push([0, runBot, MW, runBot, 1.3]);
      CB = mB.dir === "L" ? [0, runBot] : [MW, runBot];
      lines = lines.concat(fanLines306(CB, [0, 1], mB.dir === "L" ? [1, 0] : [-1, 0], mB.kind, {x: 0, y: runBot, w: MW, h: MW}));
    }
    if (mT){
      if (!mB || runBot !== MW) lines.push([0, MW, MW, MW, 1.3]);
      CT = mT.dir === "L" ? [0, MW] : [MW, MW];
      lines = lines.concat(fanLines306(CT, mT.dir === "L" ? [1, 0] : [-1, 0], [0, -1], mT.kind, {x: 0, y: 0, w: MW, h: MW}));
    }
    if (mB) pushW(arcPts306(CB, [0, 1], mB.dir === "L" ? [1, 0] : [-1, 0]));
    else pushW([[455, runBot - (runBot - runTop) * .06]]);
    if (mT){
      pushW([[455, MW]]);
      pushW(arcPts306(CT, mT.dir === "L" ? [1, 0] : [-1, 0], [0, -1]).slice(1));
      var eT = walk[walk.length - 1];
      head = [eT[0], eT[1], mT.dir === "L" ? -1 : 1, 0];
    } else {
      pushW([[455, runBot * .08 + runTop * .92]]);
      head = [455, runBot * .08 + runTop * .92, 0, -1];
    }
  } else {   /* かね折れ */
    var nA = parts[0].n, m = parts[1], nB = parts[2].n, tA = parts[0].td > 0 ? parts[0].td : TD, tB = parts[2].td > 0 ? parts[2].td : TD;
    fw = MW + tB * nB; fd = MW + tA * nA;
    var Lft = m.dir === "L", bx = Lft ? fw - MW : 0;
    var C = [Lft ? fw - MW : MW, MW], d0 = Lft ? [1, 0] : [-1, 0];
    lines.push([C[0], 0, C[0], fd, 1.3]);
    lines.push([0, MW, fw, MW, 1.3]);
    lines = lines.concat(fanLines306(C, d0, [0, -1], m.kind, {x: bx, y: 0, w: MW, h: MW}));
    for (var k3 = 1; k3 < nA; k3++) lines.push([bx, fd - tA * k3, bx + MW, fd - tA * k3, .9]);
    for (var k4 = 1; k4 < nB; k4++){ var x4 = Lft ? (fw - MW) - tB * k4 : MW + tB * k4; lines.push([x4, 0, x4, MW, .9]); }
    var sxC = Lft ? fw - 455 : 455;
    walk = [[sxC, MW + (fd - MW) * .92], [sxC, MW]];
    pushW(arcPts306(C, d0, [0, -1]).slice(1));
    if (nB > 0) pushW([[Lft ? (fw - MW) * .08 : fw - (fw - MW) * .08, MW - 455]]);
    var eK = walk[walk.length - 1];
    head = [eK[0], eK[1], Lft ? -1 : 1, 0];
  }
  return { fw: fw, fd: fd, lines: lines, walk: walk, head: head };
}
window.__st306.layout = layout306;

function arrow306(x, y, dx, dy, lw, lh){
  var a2 = Math.atan2(dy, dx), r = Math.max(5, Math.min(lw, lh) * .07), C = "#5B6B7A";
  return `<path d="M${x + Math.cos(a2 + 2.6) * r} ${y + Math.sin(a2 + 2.6) * r} L${x} ${y} L${x + Math.cos(a2 - 2.6) * r} ${y + Math.sin(a2 - 2.6) * r}" fill="none" stroke="${C}" stroke-width="1.5"/>`;
}
function stairSvg306(o, i, P){
  var parts = partsOf306(o); try { if (typeof stairCount750 === "function"){ var c750 = stairCount750(o); if (c750 && c750.parts) parts = c750.parts; } } catch(e){}   /* CAD-751：段の線は立体・見積と同じ割り方 */
  var lay = layout306(parts), fw = lay.fw, fd = lay.fd;
  var ew = o.dir === "e" || o.dir === "w";
  var hx = ew ? fd / 2 : fw / 2, hy = ew ? fw / 2 : fd / 2;
  var a = P([o.x - hx, o.y - hy]), b = P([o.x + hx, o.y + hy]);
  var x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]), W2 = Math.abs(b[0] - a[0]), H2 = Math.abs(b[1] - a[1]);
  var isSel = sel && sel.t === "k" && sel.i === i, cx = x0 + W2 / 2, cy = y0 + H2 / 2;
  var lw = ew ? H2 : W2, lh = ew ? W2 : H2, rot = {n: 0, e: 90, s: 180, w: 270}[o.dir || "n"] || 0, C = "#5B6B7A";
  var sx = lw / fw, sy = lh / fd;
  var X = function(v){ return v * sx; }, Y = function(v){ return v * sy; };
  var L = "";
  lay.lines.forEach(function(q){ L += `<line x1="${X(q[0])}" y1="${Y(q[1])}" x2="${X(q[2])}" y2="${Y(q[3])}" stroke="${C}" stroke-width="${q[4]}"/>`; });
  if (lay.walk.length > 1) L += `<path d="M${lay.walk.map(function(p){ return X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1); }).join(" L")}" fill="none" stroke="${C}" stroke-width="1.5"/>`;
  if (lay.head) L += arrow306(X(lay.head[0]), Y(lay.head[1]), lay.head[2], lay.head[3], lw, lh);
  var g = `<g data-tk2="${i}"><rect x="${x0}" y="${y0}" width="${W2}" height="${H2}" fill="#fff" stroke="${isSel ? "#FF00C8" : C}" stroke-width="1.6"/><g transform="translate(${cx} ${cy}) rotate(${rot}) translate(${-lw / 2} ${-lh / 2})">${L}</g>`;
  g += `<text x="${cx}" y="${y0 + H2 + 11}" text-anchor="middle" class="halo" style="font-size:9px;font-weight:800;fill:#3E4A57">階段（${nameOf306(o)}）</text></g>`;
  if (isSel && Date.now() - flashAt < 2500){ g += pulseAt([cx, cy]); flashClear(); }
  return g;
}

/* ---- CAD-299 の描画（o.parts も o.sf も無い旧データ専用・絵は従来のまま） ---- */
function stairSvg299(o, i, P){
  const [hx, hy] = tkExt(o), a = P([o.x - hx, o.y - hy]), b = P([o.x + hx, o.y + hy]), x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]), W2 = Math.abs(b[0] - a[0]), H2 = Math.abs(b[1] - a[1]), isSel = sel && sel.t === "k" && sel.i === i, cx = x0 + W2 / 2, cy = y0 + H2 / 2;
  const ew = o.dir === "e" || o.dir === "w", lw = ew ? H2 : W2, lh = ew ? W2 : H2, rot = {n: 0, e: 90, s: 180, w: 270}[o.dir || "n"] || 0, C = "#5B6B7A";
  const ln = (x1, y1, x2, y2, w) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C}" stroke-width="${w || .9}"/>`, hw = lw / 2, hh = lh / 2;
  let L = "";
  const sx = lw / o.w, sy = lh / o.d, TD = 227.5;
  const arrow = (x, y, dx, dy) => { const a2 = Math.atan2(dy, dx), r = Math.max(5, Math.min(lw, lh) * .07); return `<path d="M${x + Math.cos(a2 + 2.6) * r} ${y + Math.sin(a2 + 2.6) * r} L${x} ${y} L${x + Math.cos(a2 - 2.6) * r} ${y + Math.sin(a2 - 2.6) * r}" fill="none" stroke="${C}" stroke-width="1.5"/>`; };
  const sh = shapeOf306(o);
  const mode = sh.sf === "s" ? "s" : sh.sf === "k" ? (sh.tn === 1 ? "L" : sh.tn === 2 ? "N" : "M") : sh.sf;
  if (mode === "s"){
    const n = Math.max(4, Math.round(o.d / TD)); for (let k = 1; k < n; k++){ const y = lh * k / n; L += ln(0, y, lw, y); }
    L += ln(hw, lh * .94, hw, lh * .08, 1.5) + arrow(hw, lh * .08, 0, -1);
  } else if (mode === "L"){
    const ly = Math.min(lh * .5, 910 * sy), n = Math.max(3, Math.round((o.d - 910) / TD));
    L += ln(0, ly, lw, ly, 1.3) + ln(hw, ly, hw, lh, 1.3);
    for (let k = 1; k < n; k++){ const y = ly + (lh - ly) * k / n; L += ln(0, y, lw, y); }
    L += `<path d="M${lw * .75} ${lh * .94} L${lw * .75} ${ly * .5} L${lw * .25} ${ly * .5} L${lw * .25} ${lh * .9}" fill="none" stroke="${C}" stroke-width="1.5"/>` + arrow(lw * .25, lh * .9, 0, 1);
  } else if (mode === "M" || mode === "N"){
    const na = Math.max(3, Math.round((o.d / 2) / TD)), nw = mode === "N" ? 2 : 3;
    L += ln(hw, hh, lw, hh, 1.3) + ln(hw, 0, hw, hh, 1.3) + ln(hw, hh, hw, lh, 1.3);
    for (let k = 1; k < na; k++){ const y = lh - hh * k / na; L += ln(hw, y, lw, y); }
    for (let k = 1; k < na; k++){ const x = hw - hw * k / na; L += ln(x, 0, x, hh); }
    for (let k = 1; k < nw; k++){ const th = Math.PI / 2 * k / nw, tn = Math.tan(th); const ex = tn <= 1 ? lw : hw + hh / tn, ey = tn <= 1 ? hh - hw * tn : 0; L += ln(hw, hh, ex, ey); }
    L += `<path d="M${lw * .75} ${lh * .94} L${lw * .75} ${hh * .85} Q${lw * .75} ${hh * .5} ${lw * .5} ${hh * .5} L${lw * .1} ${hh * .5}" fill="none" stroke="${C}" stroke-width="1.5"/>` + arrow(lw * .1, hh * .5, -1, 0);
  } else {
    const na = Math.max(3, Math.round((o.d / 2) / TD));
    const fanB = nw => { let s2 = ""; for (let k = 1; k < nw; k++){ const th = Math.PI / 2 * k / nw, t = Math.tan(th); const ex = t <= 1 ? hw + hh * t : lw, ey = t <= 1 ? lh : hh + hw / t; s2 += ln(hw, hh, ex, ey); } return s2; };
    const fanT = nw => { let s2 = ""; for (let k = 1; k < nw; k++){ const th = Math.PI / 2 * k / nw, t = Math.tan(th); const ex = t <= 1 ? lw : hw + hh / t, ey = t <= 1 ? hh - hw * t : 0; s2 += ln(hw, hh, ex, ey); } return s2; };
    if (mode === "d"){
      L += ln(hw, 0, hw, lh, 1.3) + ln(hw, hh, lw, hh, 1.3);
      for (let k = 1; k < na; k++){ const y = hh - hh * k / na; L += ln(hw, y, lw, y); }
      if (sh.tn > 1) L += fanB(sh.tn);
      L += `<path d="M${lw * .08} ${lh * .93} L${lw * .68} ${lh * .93} Q${lw * .77} ${lh * .93} ${lw * .75} ${lh * .8} L${lw * .75} ${lh * .08}" fill="none" stroke="${C}" stroke-width="1.5"/>` + arrow(lw * .75, lh * .08, 0, -1);
    } else if (mode === "u"){
      L += ln(hw, hh, lw, hh, 1.3) + ln(hw, 0, hw, hh, 1.3) + ln(hw, hh, hw, lh, 1.3);
      for (let k = 1; k < na; k++){ const y = lh - hh * k / na; L += ln(hw, y, lw, y); }
      if (sh.tn > 1) L += fanT(sh.tn);
      L += `<path d="M${lw * .75} ${lh * .94} L${lw * .75} ${hh * .85} Q${lw * .75} ${hh * .5} ${lw * .5} ${hh * .5} L${lw * .1} ${hh * .5}" fill="none" stroke="${C}" stroke-width="1.5"/>` + arrow(lw * .1, hh * .5, -1, 0);
    } else {
      L += ln(hw, 0, hw, lh, 1.3) + ln(hw, hh, lw, hh, 1.3);
      if (sh.tn > 1) L += fanB(sh.tn);
      if (sh.t2 > 1) L += fanT(sh.t2);
      L += `<path d="M${lw * .08} ${lh * .93} L${lw * .68} ${lh * .93} Q${lw * .77} ${lh * .93} ${lw * .75} ${lh * .8} L${lw * .75} ${hh * .66} Q${lw * .75} ${hh * .48} ${lw * .58} ${hh * .5} L${lw * .1} ${hh * .5}" fill="none" stroke="${C}" stroke-width="1.5"/>` + arrow(lw * .1, hh * .5, -1, 0);
    }
  }
  let g = `<g data-tk2="${i}"><rect x="${x0}" y="${y0}" width="${W2}" height="${H2}" fill="#fff" stroke="${isSel ? "#FF00C8" : C}" stroke-width="1.6"/><g transform="translate(${cx} ${cy}) rotate(${rot}) translate(${-lw / 2} ${-lh / 2})">${L}</g>`;
  g += `<text x="${cx}" y="${y0 + H2 + 11}" text-anchor="middle" class="halo" style="font-size:9px;font-weight:800;fill:#3E4A57">階段（${fullName299(o)}）</text></g>`;
  if (isSel && Date.now() - flashAt < 2500){ g += pulseAt([cx, cy]); flashClear(); }
  return g;
}
if (typeof HB !== "undefined"){
  var prevBranch306 = HB.__tenkenBranch32 || null;
  HB.__tenkenBranch32 = function(o, i, P){
    if (!o || o.k !== "stair") return prevBranch306 ? prevBranch306(o, i, P) : null;
    if (o.parts || o.sf) return stairSvg306(o, i, P);
    return stairSvg299(o, i, P);
  };
}

/* ---- 変更の適用（突き抜けは CAD-298 の公開口で寄せる／戻す） ---- */
function applyStair306(o, bar, parts){
  pushUndo();
  var snap = { parts: o.parts ? JSON.parse(JSON.stringify(o.parts)) : undefined, sf: o.sf, tn: o.tn, t2: o.t2, st: o.st, w: o.w, d: o.d, x: o.x, y: o.y };
  var sf = sfOfParts306(parts);
  var ms = parts.filter(function(q){ return q.t === "m"; });
  o.parts = JSON.parse(JSON.stringify(parts));
  o.sf = sf;
  o.tn = ms.length ? ms[0].kind : 3;
  o.t2 = ms[1] ? ms[1].kind : (snap.t2 || 3);   /* CAD-395：2つ目の廻りがあればその段数 */
  o.st = effSt306(sf, o.tn);
  var dm = dimsOf306(parts); o.w = dm[0]; o.d = dm[1];
  moveTenken(o, 0, 0);
  try {
    if (window.__guard298 && (window.__guard298.pokeFit || window.__guard298.poke)(o) > 0){
      if (!window.__guard298.slide(o)){
        Object.keys(snap).forEach(function(k){ if (snap[k] === undefined) delete o[k]; else o[k] = snap[k]; });
        toast("壁に当たるため変えられませんでした");
      }
    }
  } catch(e){}
  save(); if (bar) bar.dataset.k = ""; drawPlan();
}
window.__st306.apply = applyStair306;
/* CAD-370：合計段数（直の段数＋廻りの段数）。形を変えても合計は変えない */
function totalOf306(parts){
  var t = 0;
  (parts || []).forEach(function(q){ t += q.t === "m" ? (q.kind || 0) : (q.n || 0); });
  return t;
}
/* CAD-370：並びの形はそのままに、合計が total になる様に直の段数を配り直す。
   直が2つある時は今の比率で配る。廻りだけで合計を超える時は null（変えられない）。 */
function fitParts370(parts, total){
  var turns = 0;
  parts.forEach(function(q){ if (q.t === "m") turns += q.kind || 0; });
  var budget = total - turns;
  if (budget < 0) return null;
  var sIdx = [];
  parts.forEach(function(q, i){ if (q.t === "s") sIdx.push(i); });
  if (!sIdx.length) return budget === 0 ? parts.map(function(q){ return q.t === "m" ? {t: "m", kind: q.kind, dir: q.dir} : {t: "s", n: q.n}; }) : null;
  var out = parts.map(function(q){ return q.t === "m" ? {t: "m", kind: q.kind, dir: q.dir} : {t: "s", n: q.n}; });
  if (sIdx.length === 1){ out[sIdx[0]].n = budget; return out; }
  var ssum = 0;
  sIdx.forEach(function(ix){ ssum += parts[ix].n || 0; });
  var acc = 0;
  sIdx.forEach(function(ix, j){
    if (j === sIdx.length - 1){ out[ix].n = budget - acc; return; }
    var v = ssum > 0 ? Math.round(budget * (parts[ix].n || 0) / ssum) : Math.round(budget / sIdx.length);
    out[ix].n = v; acc += v;
  });
  return out;
}
function presetParts306(o, sf){
  var cur = partsOf306(o), sh = shapeOf306(o);
  var cms = cur.filter(function(q){ return q.t === "m"; }), css = cur.filter(function(q){ return q.t === "s"; });
  var kindAt = function(j, fb){ return cms[j] ? cms[j].kind : fb; };
  var dirAt = function(j){ return cms[j] ? cms[j].dir : "L"; };
  /* CAD-370：骨組みだけ作り、直の段数は合計段数から配り直す（廻りの分だけ直が減る）。
     廻りだけで合計を超える時は null を返し、呼び出し側が理由を出して止める
     CAD-394：かね折れが絡む変更は この合わせ方のまま。それ以外（直・下回り・
     上回り・上下回りの行き来）は、壁沿いの全長を変えずに真ん中の直の段数で
     合わせる（fitLen394・本人の決定 2026-11-19）。収まらない時は
     presetErr394 に理由を入れて null を返す */
  var skel;
  if (sf === "s") skel = [{t: "s", n: 0}];
  else if (sf === "d") skel = [{t: "m", kind: kindAt(0, sh.tn), dir: dirAt(0)}, {t: "s", n: 0}];
  else if (sf === "u") skel = [{t: "s", n: 0}, {t: "m", kind: kindAt(0, sh.tn), dir: dirAt(0)}];
  else if (sf === "b") skel = [{t: "m", kind: kindAt(0, sh.tn), dir: dirAt(0)}, {t: "s", n: 0}, {t: "m", kind: kindAt(1, sh.t2), dir: dirAt(1)}];
  else skel = [{t: "s", n: css.length > 1 ? css[0].n : 1}, {t: "m", kind: kindAt(0, sh.tn), dir: dirAt(0)}, {t: "s", n: css.length > 1 ? css[1].n : 1}];   /* かね折れ：直が2つある形からは比率で、1つしかない形からは均等に配る */
  presetErr394 = "";
  var curSf394 = sfOfParts306(cur);
  if (sf === "k" || curSf394 === "k") return fitParts370(skel, totalOf306(cur));
  return fitLen394(skel, dimsOf306(cur)[1], o);
}
window.__st306.preset = presetParts306;
/* CAD-394：壁沿いの全長 L0 を変えず、直の段数だけで合わせる。
   廻りの箱（910）が長さに収まらない時と、蹴上＝階高÷合計段数が 230 を
   超える時だけ null（presetErr394 に理由）。階高は見積と同じ物差し
   （o.kh か自動＝天井高＋胴差）。直階段への変更は段数が一番増える向き
   なので蹴上の判定はしない */
var presetErr394 = "";
function fitLen394(skel, L0, o){
  var B = 0, T = 0, si = -1;
  skel.forEach(function(q, i){ if (q.t === "m"){ B += MW; T += q.kind || 0; } else si = i; });
  var n = Math.round((L0 - B) / TD);
  if (n < 0){ presetErr394 = "長さが足りないため変えられません"; return null; }
  if (T > 0){
    var total = T + n;
    var H = (o && o.kh) || ((typeof S !== "undefined" && S) ? (S.ch || 2400) + (S.dosa || 240) : 2640);
    if (total < 1 || H / total > 230){ presetErr394 = "蹴上が230を超えるため変えられません"; return null; }
  }
  if (si >= 0 && T === 0 && n < 1) n = 1;
  var out = skel.map(function(q){ return q.t === "m" ? {t: "m", kind: q.kind, dir: q.dir} : {t: "s", n: q.n}; });
  if (si >= 0) out[si].n = n;
  return out;
}
window.__st306.fitLen = fitLen394;

/* ---- 形シート ---- */
function closeShapeSheet306(){ var ov = document.getElementById("stShapeSheet306"); if (ov) ov.remove(); }
function openShapeSheet306(o, bar){
  closeShapeSheet306();
  var cur = sfOfParts306(partsOf306(o));
  var ov = document.createElement("div");
  ov.id = "stShapeSheet306";
  ov.style.cssText = "position:fixed;inset:0;z-index:99995;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center";
  ov.innerHTML = `<div style="background:#fff;width:100%;max-width:520px;border-radius:16px 16px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px));box-shadow:0 -6px 24px rgba(0,0,0,.3)">
    <div style="font-weight:800;font-size:15px;margin:2px 2px 10px">階段の形</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${SHAPES306.map(([v, n]) => `<button type="button" data-sf306="${v}" style="min-height:48px;font-size:15px;font-weight:700;border-radius:10px;border:2px solid ${v === cur ? "#2563B0" : "#C9D2DC"};background:${v === cur ? "#E8F1FB" : "#fff"};color:#1B2430">${n}</button>`).join("")}</div>
    <button type="button" data-sf306="" style="width:100%;min-height:44px;margin-top:10px;font-size:14px;border-radius:10px;border:1px solid #C9D2DC;background:#F2F5F8;color:#1B2430">やめる</button></div>`;
  ov.addEventListener("click", e => { if (e.target === ov) closeShapeSheet306(); });
  ov.querySelectorAll("[data-sf306]").forEach(b => b.onclick = () => {
    var v = b.dataset.sf306; closeShapeSheet306(); if (!v || v === cur) return;
    var np370 = presetParts306(o, v);
    if (!np370){ toast(presetErr394 || "廻りの段数だけで合計を超えるため変えられません"); return; }
    applyStair306(o, bar, np370);
  });
  document.body.appendChild(ov);
}

/* ---- 廻りのシート（種類と向きを、その場所ごとに決める） ---- */
function closeMwSheet306(){ var ov = document.getElementById("stMwSheet306"); if (ov) ov.remove(); }
function openMwSheet306(o, bar, j){
  closeMwSheet306();
  var parts = partsOf306(o), sf = sfOfParts306(parts);
  var idxs = []; parts.forEach(function(q, i2){ if (q.t === "m") idxs.push(i2); });
  var pi = idxs[j]; if (pi == null) return;
  var cur = parts[pi];
  var ttl = sf === "b" ? (j === 0 ? "下の廻り" : "上の廻り") : sf === "d" ? "下の廻り" : sf === "u" ? "上の廻り" : "廻り";
  var btn = function(kind, v, label, on){ return `<button type="button" data-mw306="${kind}" data-v306="${v}" style="min-height:48px;font-size:15px;font-weight:700;border-radius:10px;border:2px solid ${on ? "#2563B0" : "#C9D2DC"};background:${on ? "#E8F1FB" : "#fff"};color:#1B2430">${label}</button>`; };
  var ov = document.createElement("div");
  ov.id = "stMwSheet306";
  ov.style.cssText = "position:fixed;inset:0;z-index:99995;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center";
  ov.innerHTML = `<div style="background:#fff;width:100%;max-width:520px;border-radius:16px 16px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px));box-shadow:0 -6px 24px rgba(0,0,0,.3)">
    <div style="font-weight:800;font-size:15px;margin:2px 2px 10px">${ttl}</div>
    <div style="font-size:12px;color:#5B6B7A;margin:0 2px 4px">種類</div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">${[1, 2, 3].map(k => btn("kind", k, tnName306(k), cur.kind === k)).join("")}</div>
    <div style="font-size:12px;color:#5B6B7A;margin:10px 2px 4px">向き（上がる人から見た向き）</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${btn("dir", "L", "左廻り", cur.dir === "L")}${btn("dir", "R", "右廻り", cur.dir === "R")}</div>
    <button type="button" data-mw306="" style="width:100%;min-height:44px;margin-top:10px;font-size:14px;border-radius:10px;border:1px solid #C9D2DC;background:#F2F5F8;color:#1B2430">やめる</button></div>`;
  ov.addEventListener("click", e => { if (e.target === ov) closeMwSheet306(); });
  ov.querySelectorAll("[data-mw306]").forEach(b => b.onclick = () => {
    var k2 = b.dataset.mw306; closeMwSheet306(); if (!k2) return;
    var np = partsOf306(o); if (!np[pi]) return;
    if (k2 === "kind") np[pi].kind = +b.dataset.v306; else np[pi].dir = b.dataset.v306;
    applyStair306(o, bar, np);
  });
  document.body.appendChild(ov);
}

/* ---- 長さ（直の段数で吸収する） ---- */
function openLenPad306(o, bar, axis){
  var parts = partsOf306(o), sf = sfOfParts306(parts), dm = dimsOf306(parts);
  var isW = axis === "wid";
  var pr = isW ? [2, MW] : ({s: [0, 0], d: [1, MW], u: [0, MW], b: [1, 2 * MW], k: [0, MW]})[sf];
  var si = pr[0], base = pr[1], minN = sf === "s" && !isW ? 4 : 0;
  var apply = function(v){
    var n = clampN306((v - base) / TD, minN, 30);
    var np = partsOf306(o); np[si].n = n;
    applyStair306(o, bar, np);
    var applied = base + TD * n, now = partsOf306(o);
    if (now[si] && now[si].n === n && Math.abs(applied - Math.round(v)) > 1) toast("長さは " + fmt(applied) + " になりました");
  };
  openPad({ title: isW ? "階段の横の長さ" : "階段の長さ",
    sub: isW ? "上の直の段数が変わります" : sf === "k" ? "下の直の段数が変わります" : "直の段数が変わります",
    value: Math.round(isW ? dm[0] : dm[1]),
    extra: (isW ? [1365, 1820, 2730] : [2730, 3640, 4550]).filter(function(v){ return v >= base + TD * minN; }).map(function(v){ return { label: fmt(v), fn: function(){ closePad(); apply(v); } }; }),
    done: function(v){ if (v) apply(v); } });
}

/* ---- 選択バーの後処理：題名・形ボタン・廻りボタン・長さボタン ---- */
function fixBar306(bar){
  try {
    if (!bar || typeof sel === "undefined" || !sel || sel.t !== "k" || typeof S === "undefined" || !S || !S.tenken) return;
    var o = S.tenken[sel.i]; if (!o || o.k !== "stair") return;
    var parts = partsOf306(o), sf = sfOfParts306(parts), dm = dimsOf306(parts);
    var t = bar.querySelector(".r1 > span");
    if (t) t.textContent = `階段（${nameOf306(o)}）${fmt(dm[0])}×${fmt(dm[1])}　向きは下のボタン`;
    var ks = document.getElementById("sbKS"); if (!ks) return;
    if (!ks.dataset.st306){
      var cl = ks.cloneNode(true); cl.dataset.st306 = "1"; ks.replaceWith(cl); ks = cl;
      ks.onclick = function(){ openShapeSheet306(o, bar); };
    }
    ks.textContent = shapeName306(sf) + " ▸";
    var sbL = bar.querySelector(".sbL"); if (!sbL) return;
    var kh = document.getElementById("sbKH");
    var specs = [];
    var midx = []; parts.forEach(function(q, i2){ if (q.t === "m") midx.push(i2); });
    midx.forEach(function(pi, j){
      var pre = sf === "b" ? (j === 0 ? "下" : "上") : sf === "d" ? "下" : sf === "u" ? "上" : "廻り";
      specs.push({ attr: "mwbtn306", val: String(j), label: pre + " " + tnName306(parts[pi].kind) + "・" + (parts[pi].dir === "R" ? "右" : "左") + " ▸", fn: function(){ openMwSheet306(o, bar, j); } });
    });
    specs.push({ attr: "len306", val: "len", label: "長さ " + fmt(dm[1]) + " ▸", fn: function(){ openLenPad306(o, bar, "len"); } });
    if (sf === "k") specs.push({ attr: "len306", val: "wid", label: "横 " + fmt(dm[0]) + " ▸", fn: function(){ openLenPad306(o, bar, "wid"); } });
    var want = {};
    specs.forEach(function(sp){ want[sp.attr + "=" + sp.val] = sp; });
    sbL.querySelectorAll("[data-mwbtn306],[data-len306]").forEach(function(bn){
      var key = (bn.dataset.mwbtn306 != null ? "mwbtn306=" + bn.dataset.mwbtn306 : "len306=" + bn.dataset.len306);
      if (!want[key]) bn.remove();
    });
    specs.forEach(function(sp){
      var bn = sp.attr === "mwbtn306" ? sbL.querySelector(`[data-mwbtn306="${sp.val}"]`) : sbL.querySelector(`[data-len306="${sp.val}"]`);
      if (!bn){
        bn = document.createElement("button"); bn.type = "button"; bn.dataset[sp.attr] = sp.val; bn.onclick = sp.fn;
        if (kh && kh.parentNode === sbL) sbL.insertBefore(bn, kh); else sbL.appendChild(bn);
      }
      bn.textContent = sp.label;
    });
  } catch(e){}
}
if (typeof drawSelBarK === "function" && !drawSelBarK.__st306){
  var origBarK306 = drawSelBarK;
  var wrappedBarK306 = function(bar){ var r = origBarK306.apply(this, arguments); fixBar306(bar || document.getElementById("selBar")); return r; };
  wrappedBarK306.__st306 = true;
  drawSelBarK = wrappedBarK306;
}
})();
