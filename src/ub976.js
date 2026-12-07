// @block ub976js
/* ===== CAD-976：階段下を物入にする（翔伍 12/08「この階段下の物入れの使い方真似できる様にして。立体でもね」） =====
   記録：階段の o.ub＝1（物入）、o.ubd＝扉の面（"end"＝突き当たり／"l"＝左の横／"r"＝右の横。上る向きで見た左右）。
         o.ubd が無い時・その面に付けられない時は、付けられる最初の面（突き当たり→左→右）。
   物入の範囲：一番上のまっすぐの所のうち、段の上が 1200 を超える所から先（平面図を切る高さより上）。
         折り返し・かね折れは、2つ目のまっすぐの所がほぼ全部物入になる（インスタの間取りと同じ）。直階段は上の半分くらい。
   扉：物入の外まわりの面のうち、ほかの段に当たらない面。幅は 780 まで。横の面は高い方の端に寄せる。高さは段の裏に当たらない高さ（2000 まで）。
   平面図：物入の所を白でおおい、物入の字・段の裏の斜めの点線・開き戸の記号（外へ開く）。「上り」の字は残った段の所へ。
   2階から見た「下り」には描かない。立体：枠つきの扉と取っ手（下の階の階段を上から見る時は作らない）。
   見積は変えない（表示だけ）。
   CAD-979（翔伍 12/08「階段下トイレの場合もあるからそれも足して」）：o.ub＝2 はトイレ。
   トイレの範囲＝段の裏が 1200 を超える所から先（座った頭が当たらない所。そこへ便器の背中＝タンクを付ける）。奥行き 1200 いる。
   扉は高さ 1800 が取れる面だけ（幅 600 以上）。外開き（狭い部屋）。平面図はトイレの字と便器の記号。足りない時は理由を出す。 */
(function(){ "use strict";
if (window.UB976) return;
var MW = 910, TD = 227.5, CUTZ = 1200, HV = [[0, -1], [1, 0], [0, 1], [-1, 0]];
function fin(v){ return typeof v === "number" && isFinite(v); }
function partsOf(o){
  var p = null;
  try { if (typeof stairCount750 === "function"){ var c = stairCount750(o); if (c && Array.isArray(c.parts)) p = c.parts; } } catch(e){}
  try { if (!p && window.__st306 && typeof __st306.partsOf === "function") p = __st306.partsOf(o); } catch(e){}
  return Array.isArray(p) && p.length ? p : null;
}
function khOf(o){
  var v = o && +o.kh; if (fin(v) && v > 1500) return v;
  try { if (typeof S !== "undefined" && S) return (S.ch || 2400) + (S.dosa || 240); } catch(e){}
  return 2640;
}
/* 段の箱を、立体の stairGeo と同じ歩き方で並べる（入口の辺の左の角 A＝[0,0]、最初は上（-y）へ） */
function boxes(parts){
  var hi = 0, A = [0, 0], k = 0, B = [];
  if (parts[0] && parts[0].t === "m") hi = parts[0].dir === "R" ? 3 : 1;
  parts.forEach(function(q){
    var h = HV[hi], r = HV[(hi + 1) % 4], A0 = [A[0], A[1]], P = function(a, b){ return [A0[0] + r[0] * a + h[0] * b, A0[1] + r[1] * a + h[1] * b]; };
    if (q && q.t === "s"){
      var n = Math.max(0, Math.min(40, Math.round(+q.n || 0))), td = (fin(q.td) && q.td > 0) ? q.td : TD;
      B.push({ s: 1, i0: k, n: n, td: td, A: A0, h: h, r: r, L: td * n, c: [P(0, 0), P(MW, 0), P(MW, td * n), P(0, td * n)] });
      k += n; A = P(0, td * n);
    } else {
      var kd = (q && (q.kind === 1 || q.kind === 2)) ? q.kind : 3, R = q && q.dir === "R";
      B.push({ s: 0, c: [P(0, 0), P(MW, 0), P(MW, MW), P(0, MW)] });
      k += kd;
      if (R){ A = P(MW, MW); hi = (hi + 1) % 4; } else hi = (hi + 3) % 4;
    }
  });
  return { B: B, n: k };
}
function inBox(b, x, y){
  var xs = b.c.map(function(p){ return p[0]; }), ys = b.c.map(function(p){ return p[1]; });
  return x > Math.min.apply(null, xs) + .5 && x < Math.max.apply(null, xs) - .5 && y > Math.min.apply(null, ys) + .5 && y < Math.max.apply(null, ys) - .5;
}
/* 物入の範囲と扉を出す。返す物＝null（作れない。why に理由）か、
   { poly: 物入の4つの角, lab: 字の所, diag: 段の裏の線, free: 「上り」の字の所, cands: 扉を付けられる面, face: 決めた面, door: { a: 吊元, b: 反対の端, n: 外向き, W: 幅, kLow: 扉の低い方の端の段の高さ（段の番号。小数） } }（図面のmm） */
function geo(o, cx, cy, dir, parts, kh){
  var out = { why: "" };
  parts = parts || partsOf(o);
  if (!parts){ out.why = "この階段は形が決まっていないため、階段下に物入を作れません（［形］で決めてください）"; return out; }
  var bx = boxes(parts), B = bx.B, li = -1, i;
  for (i = B.length - 1; i >= 0; i--) if (B[i].s && B[i].n > 0){ li = i; break; }
  if (li < 0){ out.why = "まっすぐ上がる所が無い階段は、階段下に物入を作れません"; return out; }
  var b = B[li], R = (kh || khOf(o)) / (bx.n + 1), c = Math.max(0, Math.ceil(CUTZ / R) - 1), t0 = Math.max(0, c - b.i0) * b.td, L = b.L, WC = o.ub === 2;
  if (WC) t0 = Math.ceil(Math.max(0, Math.min(L, (1350 / R - b.i0) * b.td)) / 5) * 5;   /* 段の裏（段の上−150）が 1200 を超える所（タンクの上。座った頭はそれより 300 ほど前で、段の裏は 250 ほど高い） */
  if (WC && L - t0 < 1200){ out.why = "階段下をトイレにするには、頭が当たらない高さの所が奥行き 1200 いります（この階段は " + Math.max(0, Math.round(L - t0)) + "）"; return out; }
  if (L - t0 < 455){ out.why = "まっすぐ上がる所が短く、段の下に人が入れる高さがありません（階段下に物入を作れません）"; return out; }
  var Pb = function(a, t){ return [b.A[0] + b.r[0] * a + b.h[0] * t, b.A[1] + b.r[1] * a + b.h[1] * t]; };
  var others = B.filter(function(q, j){ return j !== li; });
  var free = function(p, nv){ var x = p[0] + nv[0] * 60, y = p[1] + nv[1] * 60; return !others.some(function(q){ return inBox(q, x, y); }); };
  var F = [];
  var We = MW - 130;   /* 突き当たり：面の真ん中（壁の半分 65 ずつよける） */
  if (free(Pb(MW / 2, L), b.h)) F.push({ k: "end", a: Pb((MW - We) / 2, L), b: Pb((MW + We) / 2, L), n: b.h, W: We, kLow: b.i0 + b.n });
  var Ws = Math.min(780, (L - t0) - 200);   /* 横：高い方の端から 100 の所まで */
  if (Ws >= (WC ? 600 : 450)){
    var tl = L - 100 - Ws, kl = b.i0 + tl / b.td, nl = [-b.r[0], -b.r[1]];
    if (free(Pb(0, (t0 + L) / 2), nl)) F.push({ k: "l", a: Pb(0, L - 100), b: Pb(0, tl), n: nl, W: Ws, kLow: kl });
    if (free(Pb(MW, (t0 + L) / 2), b.r)) F.push({ k: "r", a: Pb(MW, L - 100), b: Pb(MW, tl), n: b.r, W: Ws, kLow: kl });
  }
  F.forEach(function(f){ f.H = Math.min(2000, Math.round(f.kLow * R - 180)); });   /* 扉の高さ（段の裏に当たらない所まで） */
  if (WC) F = F.filter(function(f){ return f.H >= 1800; });
  if (!F.length){ out.why = WC ? "トイレの扉を付けられる面がありません（高さ 1800 の扉が入る面が無い、またはほかの段に囲まれています）" : "物入の扉を付けられる面がありません（ほかの段に囲まれています）"; return out; }
  var d = F.filter(function(f){ return f.k === o.ubd; })[0] || F[0];
  /* 「上り」の字：物入の手前に段が残る時はその真ん中、残らない時は一つ前のまっすぐの所の真ん中（無ければ最初の箱） */
  var fp = null;
  if (t0 >= 455) fp = Pb(MW / 2, t0 / 2);
  else { for (i = li - 1; i >= 0 && !fp; i--) if (B[i].s && B[i].n > 0){ var q = B[i]; fp = [q.A[0] + q.r[0] * MW / 2 + q.h[0] * q.L / 2, q.A[1] + q.r[1] * MW / 2 + q.h[1] * q.L / 2]; } }
  if (!fp && li > 0){ var c0 = B[0].c; fp = [(c0[0][0] + c0[2][0]) / 2, (c0[0][1] + c0[2][1]) / 2]; }
  /* 平面図・立体と同じ回し方で、図面の座標へ */
  var x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18;
  B.forEach(function(q){ q.c.forEach(function(p){ x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }); });
  var mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  var RV = { n: function(x, y){ return [x, y]; }, e: function(x, y){ return [-y, x]; }, s: function(x, y){ return [-x, -y]; }, w: function(x, y){ return [y, -x]; } }[dir] || function(x, y){ return [x, y]; };
  var W = function(p){ var v = RV(p[0] - mx, p[1] - my); return [Math.round((cx + v[0]) * 10) / 10, Math.round((cy + v[1]) * 10) / 10]; };
  var Vv = function(v){ return RV(v[0], v[1]); };
  var wc = null;
  if (WC){   /* 便器：背中（タンク 450×200）を低い方の端に、前へ便器（360×500） */
    var bw = [], k2; for (k2 = 0; k2 < 16; k2++){ var th = Math.PI * 2 * k2 / 16; bw.push(W(Pb(MW / 2 + 180 * Math.cos(th), t0 + 520 + 250 * Math.sin(th)))); }
    wc = { tank: [Pb(MW / 2 - 225, t0 + 70), Pb(MW / 2 + 225, t0 + 70), Pb(MW / 2 + 225, t0 + 270), Pb(MW / 2 - 225, t0 + 270)].map(W), bowl: bw };
  }
  return {
    wc: wc,
    poly: [Pb(0, t0), Pb(MW, t0), Pb(MW, L), Pb(0, L)].map(W),
    lab: W(Pb(MW / 2, WC ? (t0 + 770 + L) / 2 : (t0 + L) / 2)),
    diag: [W(Pb(d.k === "r" ? 0 : MW, t0)), W(Pb(d.k === "r" ? MW : 0, L))],
    free: fp ? W(fp) : null,
    cands: F.map(function(f){ return f.k; }), face: d.k,
    door: { a: W(d.a), b: W(d.b), n: Vv(d.n), W: d.W, kLow: d.kLow, H: d.H }
  };
}
/* 平面図の絵（P＝図面のmm→画面）。<g data-ub="1"> の中に入れる（2階の「下り」の時に丸ごと外すため。中に g は入れない） */
function svg(o, P){
  if (!o || !o.ub || !fin(o.x) || !fin(o.y)) return null;
  var g = geo(o, o.x, o.y, o.dir || "n");
  if (!g || !g.poly) return null;
  var C = "#5B6B7A", Q = g.poly.map(P), f1 = function(v){ return (+v).toFixed(1); };
  var s = '<g data-ub="1"><polygon points="' + Q.map(function(p){ return f1(p[0]) + "," + f1(p[1]); }).join(" ") + '" fill="#fff" stroke="' + C + '" stroke-width="1"/>';
  var d0 = P(g.diag[0]), d1 = P(g.diag[1]), pts = function(A){ return A.map(function(q){ var p = P(q); return f1(p[0]) + "," + f1(p[1]); }).join(" "); };
  if (g.wc) s += '<polygon points="' + pts(g.wc.tank) + '" fill="#fff" stroke="' + C + '" stroke-width=".8"/><polygon points="' + pts(g.wc.bowl) + '" fill="#fff" stroke="' + C + '" stroke-width=".8"/>';
  else s += '<line x1="' + f1(d0[0]) + '" y1="' + f1(d0[1]) + '" x2="' + f1(d1[0]) + '" y2="' + f1(d1[1]) + '" stroke="' + C + '" stroke-width=".7" stroke-dasharray="3 2"/>';
  var dr = g.door, ha = P(dr.a), hb = P(dr.b), m0 = P([dr.a[0] + dr.n[0] * dr.W, dr.a[1] + dr.n[1] * dr.W]);
  var rr = Math.hypot(m0[0] - ha[0], m0[1] - ha[1]), cr = (m0[0] - ha[0]) * (hb[1] - ha[1]) - (m0[1] - ha[1]) * (hb[0] - ha[0]);
  s += '<line x1="' + f1(ha[0]) + '" y1="' + f1(ha[1]) + '" x2="' + f1(hb[0]) + '" y2="' + f1(hb[1]) + '" stroke="#fff" stroke-width="2.2"/>';   /* 扉の所は物入の線を切る */
  s += '<line x1="' + f1(ha[0]) + '" y1="' + f1(ha[1]) + '" x2="' + f1(m0[0]) + '" y2="' + f1(m0[1]) + '" stroke="' + C + '" stroke-width="1.2"/>';
  s += '<path d="M' + f1(m0[0]) + ' ' + f1(m0[1]) + ' A' + f1(rr) + ' ' + f1(rr) + ' 0 0 ' + (cr > 0 ? 1 : 0) + ' ' + f1(hb[0]) + ' ' + f1(hb[1]) + '" fill="none" stroke="' + C + '" stroke-width=".7"/>';
  var lb = P(g.lab);
  s += '<text data-ub="1" x="' + f1(lb[0]) + '" y="' + f1(lb[1] + 3) + '" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="2.4" style="font-size:8px;font-weight:700;fill:#3E4A57">' + (g.wc ? "トイレ" : "物入") + '</text></g>';
  return { s: s, free: g.free ? P(g.free) : null };
}
/* 平面図：階段の線画（stairSvg306）に物入を重ねる。「上り」の字の場所を data-ux/uy で渡す（CAD-733 の stairMark が見る） */
try {
  if (typeof HB !== "undefined" && HB && typeof HB.__tenkenBranch32 === "function" && !HB.__tenkenBranch32.__ub974){
    var prev = HB.__tenkenBranch32;
    var nb = function(o, i, P){
      var r = prev(o, i, P);
      try {
        if (typeof r === "string" && o && o.k === "stair" && o.ub && (o.parts || o.sf)){
          var u = svg(o, P), k = r.indexOf("<text ");
          if (u && k >= 0) r = r.slice(0, k) + u.s + (u.free ? "<text " + 'data-ux="' + u.free[0].toFixed(1) + '" data-uy="' + u.free[1].toFixed(1) + '" ' + r.slice(k + 6) : r.slice(k));
        }
      } catch(e){ try { console.warn("CAD-976", e); } catch(x){} }
      return r;
    };
    nb.__ub974 = true;
    HB.__tenkenBranch32 = nb;
  }
} catch(e){}
function say976(m){ try { if (typeof toast === "function") toast(m); } catch(e){} }
/* 選んだ階段の帯に［階段下］［扉の場所］を足す（edit＝帯の直し方。re＝帯を出し直す） */
function band(o, B2, edit, re){
  if (!o || o.k !== "stair" || !Array.isArray(B2)) return;
  var NM = { 1: "物入", 2: "トイレ" };
  [1, 2].forEach(function(v){
    B2.push(["階段下 " + NM[v] + (o.ub === v || (v === 1 && o.ub && o.ub !== 2) ? " ✓" : ""), function(){   /* 押すと付く・付いている物を押すと外れる */
      var on = o.ub === v || (v === 1 && o.ub && o.ub !== 2);
      if (on){ edit(function(){ delete o.ub; delete o.ubd; }, "階段下の" + NM[v] + "をやめました"); }
      else {
        var g = geo(Object.assign({}, o, { ub: v }), o.x || 0, o.y || 0, o.dir || "n");
        if (!g || !g.poly){ say976((g && g.why) || "階段下に" + NM[v] + "を作れません"); return; }
        edit(function(){ o.ub = v; o.ubd = g.face; }, "階段下を" + NM[v] + "にしました（扉は［扉の場所］で替えられます）");
      }
      try { if (re) re(); } catch(e){}
    }]);
  });
  if (o.ub){
    var g2 = geo(o, o.x || 0, o.y || 0, o.dir || "n");
    if (g2 && g2.cands && g2.cands.length > 1) B2.push(["扉の場所", function(){
      var c = g2.cands, nx = c[(c.indexOf(g2.face) + 1) % c.length];
      edit(function(){ o.ubd = nx; }, "扉を" + ({ end: "突き当たり", l: "左の横", r: "右の横" })[nx] + "にしました（押すたびに替わります）");
      try { if (re) re(); } catch(e){}
    }]);
  }
}
window.UB976 = { geo: geo, svg: svg, band: band, boxes: boxes };
})();
