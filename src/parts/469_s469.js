
/* ---------- CAD-752：ドアの向きを、置いた時から「おすすめ」に（2026-11-27 Opus）----------
   翔伍の決まり：開く向きは部屋の中（廊下・ホール・階段の側に開くと危ない）。吊元は壁（角）のある方＝開けた扉が壁に沿う。
   下が階段の吹き抜けの側には開かない。室内の開き戸だけ（玄関・勝手口・引き戸・折れ戸は今まで通り）。
   向きの持ち方（平面図の opSym と同じ）：開く側＝nIn×(flip&1 ? −1 : 1)×(−uy, ux)、吊元＝flip&2 ? 終わりの端 : 始まりの端。 */
(function(){
  "use strict";
  if (window.doorOrient752) return;
  var PASS = /廊下|ホール|階段|玄関|ポーチ|吹抜|吹き抜け|ポーチ|通路/;
  function inPoly(x, y, P){ var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++){ if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; } return c; }
  function isDoor(sa){ if (!sa || sa.cat !== "室内ドア") return false; var n = String(sa.name || ""); return !(/引|折れ|折戸|開口|ふすま|襖/.test(n)); }
  function roomAt(md, p){ var best = null; (md.rooms || []).forEach(function(r){ if (r.poly && inPoly(p[0], p[1], r.poly) && (!best || r.area < best.area)) best = r; }); return best; }
  function voidAt(md, p){ var L = md && md.below && md.below.stairs; if (!L || typeof tkExt !== "function") return false; return L.some(function(q){ var o = q.raw || q; if (typeof o.x !== "number") return false; var e = tkExt(o); return Math.abs(p[0] - o.x) <= e[0] && Math.abs(p[1] - o.y) <= e[1]; }); }
  function segs(){ var out = []; try { var P = pts(); P.forEach(function(a, i){ var b = P[(i + 1) % P.length]; out.push([a, b]); }); } catch(e){} (S.parts2D || []).forEach(function(q){ if (q && q.st !== "remove" && q.state !== "remove") out.push([[q.x1, q.y1], [q.x2, q.y2]]); }); return out; }
  /* CAD-820（翔伍 11/30「トイレは中で倒れてたら外から開けられないから、トイレは外側に開く」「狭すぎる部屋も」）：
     トイレ・便所の扉は外へ開く（−2）。扉が中で開ききらない狭い部屋（扉の幅＋100 より奥行が浅い）も外へ（−1）。廊下などは 0、ふつうの部屋は 1（中へ開く） */
  var TOI = /トイレ|便所|WC|ＷＣ|手洗/;
  function depthOf(r, mid, dir){ var m = 0; (r.poly || []).forEach(function(p){ var d = (p[0] - mid[0]) * dir[0] + (p[1] - mid[1]) * dir[1]; if (d > m) m = d; }); return m; }
  var lastWhy = "";
  /* おすすめの flip（決められない時は null） */
  function rec(sa){
    if (!isDoor(sa) || !sa.host || typeof hostSeg !== "function") return null;
    var sg = hostSeg(sa.host); if (!sg) return null;
    var L = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]); if (!(L > 0)) return null;
    var ux = (sg[1][0] - sg[0][0]) / L, uy = (sg[1][1] - sg[0][1]) / L, nv = [-uy, ux], u0 = +sa.pos || 0, u1 = u0 + (+sa.w || 0), um = (u0 + u1) / 2;
    var mid = [sg[0][0] + ux * um, sg[0][1] + uy * um], pA = [mid[0] + nv[0] * 300, mid[1] + nv[1] * 300], pB = [mid[0] - nv[0] * 300, mid[1] - nv[1] * 300];
    var md = null; try { md = MADO.read(); } catch(e){} if (!md) return null;
    var nIn = 1; if (sa.host.t === "e"){ try { var OUT = pts(); if (!inPoly(pA[0], pA[1], OUT)) nIn = -1; } catch(e){} }
    var score = function(p, dir){ if (voidAt(md, p)) return -9; var r = roomAt(md, p); if (!r) return -5; var nm = String(r.disp || r.name || ""); if (TOI.test(nm)) return -2; if (depthOf(r, mid, dir) < (+sa.w || 780) + 100) return -1; return PASS.test(nm) ? 0 : 1; };
    var sA = score(pA, nv), sB = score(pB, [-nv[0], -nv[1]]), side = sA > sB ? 1 : sB > sA ? -1 : 0;   /* +1＝(−uy,ux) の側へ開く */
    var lo = Math.min(sA, sB); lastWhy = !side ? "" : lo === -2 ? "トイレの扉は外側に開くのがおすすめです（中で倒れた時に、外から開けられるように）" : lo === -1 ? "この部屋は狭くて、扉が中で開ききりません。外側に開くのがおすすめです" : "";
    /* 部屋と部屋の時は決めない（今のまま。どちらへ入るかは図面ごとに違うので、翔伍さんが［開き勝手］で決める） */
    if (!side) return null;
    var f1 = (nIn * side) < 0 ? 1 : 0;
    /* 吊元：開く側の部屋で、扉の端からいちばん近い直交の壁（角）の方 */
    var sn = [nv[0] * side, nv[1] * side], d0 = Infinity, d1 = Infinity;
    segs().forEach(function(g){ var a = g[0], b = g[1], vx = b[0] - a[0], vy = b[1] - a[1], l = Math.hypot(vx, vy); if (!(l > 1)) return; vx /= l; vy /= l; if (Math.abs(vx * ux + vy * uy) > .05) return;
      /* その壁が、扉の開く側へ伸びているか（扉の壁の線から開く側へ 100 以上） */
      var da = (a[0] - sg[0][0]) * sn[0] + (a[1] - sg[0][1]) * sn[1], db = (b[0] - sg[0][0]) * sn[0] + (b[1] - sg[0][1]) * sn[1]; if (Math.max(da, db) < 100 || Math.min(da, db) > 150) return;
      var uc = (a[0] - sg[0][0]) * ux + (a[1] - sg[0][1]) * uy; if (uc <= u0 + 1) d0 = Math.min(d0, u0 - uc); if (uc >= u1 - 1) d1 = Math.min(d1, uc - u1); });
    if (d0 === Infinity && d1 === Infinity){ d0 = u0; d1 = L - u1; }
    var f2 = d1 < d0 ? 2 : 0;
    return (f1 | f2);
  }
  /* 吹き抜けの確かめ（Fable 23:40 の決まり）：戸の「通る所」の真ん中から、壁の両側へ 300 出た点が、下の階の階段の箱の中にある。外壁の外は数えない
     通る所＝開き戸は開口ぜんぶ、片引き戸は戸袋でない半分（flip&2 ? 終わりの半分 : 始まりの半分） */
  function isHiki(sa){ return !!(sa && sa.cat === "室内ドア" && String(sa.name || "") === "片引き戸"); }
  function geo(sa){ if (!sa || !sa.host || typeof hostSeg !== "function") return null; var sg = hostSeg(sa.host); if (!sg) return null; var L = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]); if (!(L > 0)) return null; return { a: sg[0], ux: (sg[1][0] - sg[0][0]) / L, uy: (sg[1][1] - sg[0][1]) / L, L: L }; }
  function passU(sa, flip){ var u0 = +sa.pos || 0, w = +sa.w || 0; if (isHiki(sa)) return (flip & 2) ? u0 + w * .75 : u0 + w * .25; return u0 + w / 2; }
  function voidSides(sa, flip, md){ var g = geo(sa); if (!g || !md) return { a: false, b: false, c: null }; var um = passU(sa, flip), c = [g.a[0] + g.ux * um, g.a[1] + g.uy * um], nv = [-g.uy, g.ux];
    var pa = [c[0] + nv[0] * 300, c[1] + nv[1] * 300], pb = [c[0] - nv[0] * 300, c[1] - nv[1] * 300], OUT = null; try { OUT = pts(); } catch(e){}
    var ok = function(p){ return !(sa.host.t === "e" && OUT && !inPoly(p[0], p[1], OUT)); };
    return { a: ok(pa) && voidAt(md, pa), b: ok(pb) && voidAt(md, pb), c: c, sideA: nv }; }
  /* 今の向きの警告 {why, fix}（無ければ null） */
  function warnObj(sa){
    if (!sa || sa.cat !== "室内ドア" || (!isDoor(sa) && !isHiki(sa))) return null;
    if (isDoor(sa)){ var r0 = rec(sa), w0 = lastWhy, f0 = +sa.flip || 0; if (r0 != null && w0 && (f0 & 1) !== (r0 & 1)) return { why: w0, fix: (f0 & ~3) | r0, c: null }; }   /* CAD-820：トイレ・狭い部屋へ中開きになっている */
    var md = null; try { md = MADO.read(); } catch(e){} if (!md || !md.below) return null;
    var f = +sa.flip || 0, v = voidSides(sa, f, md); if (!v.a && !v.b) return null;
    if (isHiki(sa)){ var f2 = f ^ 2, v2 = voidSides(sa, f2, md); return { why: "この引き戸の通る所の先は、下の階の階段の吹き抜けです（床がありません）。" + (!v2.a && !v2.b ? "［おすすめの向き］で戸袋の側を入れ替えると直ります" : "戸の位置を動かしてください"), fix: (!v2.a && !v2.b) ? f2 : null, c: v.c }; }
    var g = geo(sa), nIn = 1; if (sa.host.t === "e"){ try { if (!inPoly(v.c[0] - g.uy * 300, v.c[1] + g.ux * 300, pts())) nIn = -1; } catch(e){} }
    var swingA = nIn * ((f & 1) ? -1 : 1) > 0, swingVoid = swingA ? v.a : v.b, passVoid = swingA ? v.b : v.a;
    if (passVoid || (v.a && v.b)) return { why: "この戸を通った先は、下の階の階段の吹き抜けです（床がありません）。戸の位置を動かしてください", fix: null, c: v.c };
    if (swingVoid){ var r = rec(sa); return { why: "この戸を開けた先は、下の階の階段の吹き抜けです（床がありません）。" + (r != null ? "［おすすめの向き］で直ります" : ""), fix: r != null ? ((f & ~3) | r) : null, c: v.c }; }
    return null;
  }
  function warnDoor(sa){ var w = warnObj(sa); return w ? w.why : ""; }
  function orient(sa){ var f = rec(sa); if (f == null) return false; sa.flip = ((+sa.flip || 0) & ~3) | f; return true; }
  /* 置いた直後の印（_o752）が付いたドアだけ、少し後で向きを決める（取り込みの途中では読まない。翔伍さんが向きを変えたドアには触らない） */
  var tm = null;
  function sweep(){ if (typeof S === "undefined" || !S || !Array.isArray(S.sashes)) return; var ch = false; S.sashes.forEach(function(sa){ if (!sa || !sa._o752) return; if ((+sa.flip || 0) !== (+sa._f752 || 0) || (!isDoor(sa) && !isHiki(sa))){ delete sa._o752; delete sa._f752; return; }
      if (isHiki(sa)){ var wh = warnObj(sa); if (wh && wh.fix != null){ sa.flip = wh.fix; ch = true; } delete sa._o752; delete sa._f752; return; }   /* 片引き戸：通る所が吹き抜けに向かない戸袋の側 */ var f = rec(sa); if (f == null) return; var f0 = +sa.flip || 0; sa.flip = (f0 & ~3) | f; delete sa._o752; delete sa._f752; if (sa.flip !== f0) ch = true; });   /* 部屋が決まるまで待つ。翔伍さんが向きを変えたら印を外す */ if (ch){ try { save(); } catch(e){} try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} } }
  window.addEventListener("mado-change", function(){ clearTimeout(tm); tm = setTimeout(function(){ try { sweep(); } catch(e){ try { console.warn("CAD-752", e); } catch(x){} } }, 400); });
  window.doorRec752 = rec; window.doorOrient752 = orient; window.doorSweep752 = sweep; window.doorWarn752 = warnDoor; window.doorWarnObj752 = warnObj;
})();
