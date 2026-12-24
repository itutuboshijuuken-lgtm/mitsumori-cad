
/* CAD-347: 伏図（基礎伏図・床伏図・小屋伏図）— 図面一式の第1弾（本人の決定 2026-11-18）
完成図(⑥)の切り替えに「伏図」を足す（新築・増築の時だけ。CAD-129 既存図と同じ組み込み方）。
裏で既に計算している構造（柱・土台・大引・小屋組・基礎）を、実物の伏図の形で出す。
図の位置と本数は見積と同じ計算（framePos・intPostList・zoInt・gridLines264・roof）から取る。
実物の伏図の形に合わせ、間柱・開口は描かない（study138：間柱は実施の伏図には描かれない）。
見積で数えていない物（人通口・アンカーボルト・継手の位置・下屋）は描かない。
2階建ての2階床伏図は出さない：床梁の物差しが未整備（構造計算ノート R8）のため、
910間隔の絵を伏図として出すと「それで足りる」という裏付けに見えてしまう。
基礎・床は1階の、小屋は最上階のデータで描く（見積の階ごとの計算と同じ差し替え方）。
見るだけで、プロジェクトのデータ・見積・保存は一切変えない。 */
/* CAD-393：伏図の表示を学校教材の伏図（写真左下・小屋伏図 1/100）の形に作り替え（本人の基準 2026-11-19）。
   部材の上に断面寸法を直接書き（例：小屋梁の上に 105×180）、外側の寸法は区間の列＋全体の2段にし、
   図の下に凡例表（見本・部材名・断面）を付ける。部材の区別は線の種類でも付ける
   （母屋・棟木は帯＋中心線、他は帯／線／印のまま。線は細く統一）。
   寸法・断面は全てアプリの設定と見積の物差しから取る（土台・大引・小つなぎ・柱 105角、
   桁 105×S.keta、小屋梁・内部の桁 105×S.hari、母屋・棟木 S.moya角、小屋束 S.tsuka角、
   隅木 105×150、根太 45×（S.joistSec）@ピッチ、基礎の立ち上がり幅150）。
   写真の 120角・120×360 などの数字は写していない。表示だけの作り替えで、見積・保存キーは不変。 */
(function(){
"use strict";
var fsOn = false, fsKind = "kiso";
var r2 = function(v){ return Math.round(v * 100) / 100;};

/* 軸平行の直線（axis="y": 横線 y=c / axis="x": 縦線 x=c）が輪郭の内側に入る区間 */
function lineSegs(axis, c){
var P = pts(), xs = [];
for (var i = 0; i < P.length; i++){
var a = P[i], d = P[(i + 1) % P.length];
var a1 = axis === "y"? a[1]: a[0], d1 = axis === "y"? d[1]: d[0];
var a0 = axis === "y"? a[0]: a[1], d0 = axis === "y"? d[0]: d[1];
if ((a1 <= c && c < d1) || (d1 <= c && c < a1)) xs.push(a0 + (c - a1) * (d0 - a0) / (d1 - a1));
}
xs.sort(function(p, q){ return p - q;});
var segs = [];
for (var j = 0; j + 1 < xs.length; j += 2) if (xs[j + 1] - xs[j] > 1) segs.push([xs[j], xs[j + 1]]);
if (!segs.length){
/* 輪郭の辺と重なる線（片流れの棟など）は、辺の範囲そのものを使う */
var b = bbox();
if (axis === "y" && (Math.abs(c - b.y0) < 1 || Math.abs(c - b.y1) < 1)) segs = [[b.x0, b.x1]];
if (axis === "x" && (Math.abs(c - b.x0) < 1 || Math.abs(c - b.x1) < 1)) segs = [[b.y0, b.y1]];
}
return segs;
}

/* 内部の柱・桁・基礎の支持ライン（intPostList と同じ決め方。平面の座標で返す） */
function fsIntLines(){
/* CAD-406：正本は intLines406（壁に寄せた内部の桁の線） */
try { return intLines406().sup.map(function(l){ return {axis: l.axis, c: l.c, cov: l.cov897};}); } catch(e){ return [];}
}
function fsKisoLines406(){
try { return intLines406().kiso.map(function(l){ return {axis: l.axis, c: l.c};}); } catch(e){ return [];}
}

/* 屋根の座標（d=棟方向, w=梁間方向）→ 平面の座標 */
function rp(R, b, d, w){ return R.spanY? [b.x0 + d, b.y0 + w]: [b.x0 + w, b.y0 + d];}
/* CAD-1208：小屋伏図の束・母屋・小屋梁の絵に、家の上の場所（mm）の札 data-mm を付ける。見回り（網6 D20）が「紙＝立体・見積」を確かめる時に読む。見た目は変わらない */
/* CAD-1209（翔伍 12/24「B：束なしで母屋を梁に直接乗せる」）：束を立てない所（母屋が梁・桁に当たる／束にならない短さ）の印＝黒い小さな点。札 data-mm は見回り用 */
function jikaNote1209(){ try { var K = window.KOYA985 ? KOYA985.calc() : null; if (!K || !K.ok) return ""; var J = K.jika || [], HP = K.kakeP || [], o = "";
  /* CAD-1210：納め方（KOYA985 の osame）ごとの字。黒い点＝欠いて乗せる・飼い木、黒い三角＝梁・桁に掛ける（大入れ蟻掛け） */
  if (K.sage > 0) o += "小屋梁・飛び梁の天は、桁の天より " + fmt(K.sage) + "mm 下げます（母屋を梁の上にじかに乗せる納まり）。";
  var dots = (K.tsuka || []).filter(function(t){ return t.jika && !t.kake; }), nd = J.filter(function(q){ return !q.kake; }).length, kk = J.length ? Math.max.apply(null, J.map(function(q){ return q.kaki || 0; })) : 0;
  if (dots.length) o += "黒い点の所" + (nd ? "（母屋 " + nd + "通り）" : "") + "は束なし：母屋を小屋梁・桁に直接乗せます" + (kk >= 1 ? "（母屋の下を欠く。いちばん深い所 " + fmt(Math.round(kk)) + "mm）" : "（飼い木で調整）") + "。";
  if (HP.length){ var nh = J.filter(function(q){ return q.kake; }).length; o += "黒い三角の所" + (nh ? "（母屋 " + nh + "通り）" : "") + "は束なし：母屋を欠かずに、小屋梁・桁の間に掛けます（大入れ蟻掛け。母屋は梁ごとに切り、壁の芯で止める）。"; }
  return o; } catch(e){ return ""; } }
function jika1209(fr, t){ if (t.kake) return kake1210(fr, t); var c = fr.P([t.x, t.y]); return "<circle class=\"fsJika1209\" data-mm=\"" + Math.round(t.x) + "," + Math.round(t.y) + "\" cx=\"" + r2(c[0]) + "\" cy=\"" + r2(c[1]) + "\" r=\"" + r2(Math.max(1.5, 34 * fr.s)) + "\" fill=\"#111\"/>"; }
/* CAD-1210：母屋を梁・桁に掛ける所（大入れ蟻掛け）の印＝黒い三角（伏図の蟻の印）。母屋の向きに、梁の面へ先を向ける。母屋が続いている側だけ。札 data-mm は見回り用 */
function kake1210(fr, t){ var K = null; try { K = KOYA985.calc(); } catch(e){ K = null; } var u = null, ea = 0, eb = 0;
  if (K && K.ok) (K.mem || []).forEach(function(m){ if (u || m.top) return; var dx = m.b[0] - m.a[0], dy = m.b[1] - m.a[1], L = Math.hypot(dx, dy); if (L < 1) return; var s0 = ((t.x - m.a[0]) * dx + (t.y - m.a[1]) * dy) / L, d0 = Math.abs((t.x - m.a[0]) * dy - (t.y - m.a[1]) * dx) / L; if (d0 > 30 || s0 < -30 || s0 > L + 30) return; u = [dx / L, dy / L]; ea = s0; eb = L - s0; });
  if (!u) u = [1, 0], ea = eb = 1e9;
  var d = "", tri = function(sg){ var A = fr.P([t.x + u[0] * sg * 60, t.y + u[1] * sg * 60]), B = fr.P([t.x + u[0] * sg * 250, t.y + u[1] * sg * 250]), nx = -(B[1] - A[1]), ny = B[0] - A[0], nl = Math.hypot(nx, ny) || 1, w = Math.max(1.8, 78 * fr.s);
    d += "M" + r2(A[0]) + " " + r2(A[1]) + "L" + r2(B[0] + nx / nl * w) + " " + r2(B[1] + ny / nl * w) + "L" + r2(B[0] - nx / nl * w) + " " + r2(B[1] - ny / nl * w) + "Z"; };
  if (ea > 100) tri(-1); if (eb > 100) tri(1); if (!d) tri(1);
  return "<path class=\"fsKake1210\" data-mm=\"" + Math.round(t.x) + "," + Math.round(t.y) + "\" d=\"" + d + "\" fill=\"#111\"/>"; }
function mm1208(svg, v){ return String(svg).replace(/^<(rect|polygon) /, "<$1 data-mm=\"" + v.map(function(x){ return Math.round(x); }).join(",") + "\" "); }

function band(fr, a, c, wMm, cls){
var A = fr.P(a), C = fr.P(c), dx = C[0] - A[0], dy = C[1] - A[1], L = Math.hypot(dx, dy) || 1;
var hx = -dy / L * wMm * fr.s / 2, hy = dx / L * wMm * fr.s / 2;
var pp = [[A[0] + hx, A[1] + hy], [C[0] + hx, C[1] + hy], [C[0] - hx, C[1] - hy], [A[0] - hx, A[1] - hy]];
return "<polygon class=\"" + cls + "\" points=\"" + pp.map(function(p){ return r2(p[0]) + "," + r2(p[1]);}).join(" ") + "\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"1.1\"/>";
}
function line(fr, a, c, cls, col, wpx, dash){
var A = fr.P(a), C = fr.P(c);
return "<line class=\"" + cls + "\" x1=\"" + r2(A[0]) + "\" y1=\"" + r2(A[1]) + "\" x2=\"" + r2(C[0]) + "\" y2=\"" + r2(C[1]) + "\" stroke=\"" + col + "\" stroke-width=\"" + wpx + "\"" + (dash? " stroke-dasharray=\"" + dash + "\"": "") + "/>";
}
function postSq(fr, x, y, sizeMm, cls){
var c = fr.P([x, y]), h = Math.max(2.4, sizeMm * fr.s / 2);
return "<rect class=\"" + cls + "\" x=\"" + r2(c[0] - h) + "\" y=\"" + r2(c[1] - h) + "\" width=\"" + r2(h * 2) + "\" height=\"" + r2(h * 2) + "\" fill=\"#111\"/>";
}
function bunMk(fr, x, y){
var c = fr.P([x, y]), r = Math.max(2.2, 50 * fr.s);
return "<circle class=\"fsBun\" cx=\"" + r2(c[0]) + "\" cy=\"" + r2(c[1]) + "\" r=\"" + r2(r) + "\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"1.1\"/>";
}
function outline(fr, skipHouse, wMm, cls){
var p = pts(), g = "";
for (var i = 0; i < p.length; i++){
if (skipHouse && i === S.house) continue;
g += band(fr, p[i], p[(i + 1) % p.length], wMm, cls);
}
return g;
}
/* 間仕切りの中心線（薄い参考線。柱の立つ線が分かる様に） */
function partRef(fr, F){
var g = "";
(F.runs || []).forEach(function(r){
if (r.kind!== "p" || r.op) return;
g += line(fr, [r.ax, r.ay], [r.bx, r.by], "fsPartRef", "#C9CFD6", 0.8, "3 3");
});
return g;
}
function postsDraw(fr, F){
var g = "";
(F.posts || []).forEach(function(q){ if (!q.op) g += postSq(fr, q.x, q.y, 105, "fsHashira");});
return g;
}
/* CAD-409：基礎伏図のホールダウンの位置（N値計算で HD になる1階の柱） */
function hdMarks409(fr){
var g = "";
try { nValue406().cols.forEach(function(c){ if (!(c.t1 >= 5)) return; var q = fr.P([c.x, c.y]), nm = NTYPES406[c.t1][2].replace("ホールダウン", "HD").replace("kN", "");
g += "<g class=\"fsHd\"><circle cx=\"" + r2(q[0]) + "\" cy=\"" + r2(q[1]) + "\" r=\"3.6\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"1.1\"/><circle cx=\"" + r2(q[0]) + "\" cy=\"" + r2(q[1]) + "\" r=\"1.4\" fill=\"#111\"/>"
+ "<text x=\"" + r2(q[0] + 5) + "\" y=\"" + r2(q[1] - 5) + "\" style=\"font-size:6px;fill:#111\">" + nm + "</text></g>";});} catch(e){}
return g;
}
/* CAD-409：耐力壁図。壁（柱と柱の間）ごとに 面材＝灰色の帯、片筋交い＝斜め1本、たすき＝×。四分割法の1/4の線は赤い点線 */
function fsTaiku409(fr, b, fl){
var g = "", WS = wallSegs406(fl || 1), O416 = fl416(fl);
var p = O416.p; for (var i = 0; i < p.length; i++) g += line(fr, p[i], p[(i + 1) % p.length], "fsTkOut", "#999", 0.6);
O416.parts.forEach(function(q){ g += line(fr, [q.x1, q.y1], [q.x2, q.y2], "fsTkPart", "#555", 0.9);});
["x", "y"].forEach(function(d){ var Q = WS.q[d]; if (!Q) return;
[Q.lo + Q.q4, Q.hi - Q.q4].forEach(function(v){ var a = d === "x"? [b.x0 - 300, v]: [v, b.y0 - 300], c = d === "x"? [b.x1 + 300, v]: [v, b.y1 + 300]; g += line(fr, a, c, "fsTkQ", "#d23", 0.8, "4 2.5");});});
WS.segs.forEach(function(sg){
var A = fr.P([sg.A.x, sg.A.y]), B = fr.P([sg.B.x, sg.B.y]), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, hw = Math.max(2.2, 60 * fr.s);
var k = sg.kind, c = sg.user? "#0a58ca": "#111"; hw = 3.2;
var poly = [[A[0] + nx * hw, A[1] + ny * hw], [B[0] + nx * hw, B[1] + ny * hw], [B[0] - nx * hw, B[1] - ny * hw], [A[0] - nx * hw, A[1] - ny * hw]].map(function(q){ return r2(q[0]) + "," + r2(q[1]);}).join(" ");
g += "<polygon points=\"" + poly + "\" fill=\"" + (k === "menzai" || k === "menzaiKata"? "#c8c8c8": "#fff") + "\" stroke=\"" + (k === "none"? "#777": c) + "\" stroke-width=\"" + (k === "none"? 0.6: 1) + "\"/>";
if (sg.solid) g += "<line class=\"tkHit\" data-sid=\"" + sg.id + "\" x1=\"" + r2(A[0]) + "\" y1=\"" + r2(A[1]) + "\" x2=\"" + r2(B[0]) + "\" y2=\"" + r2(B[1]) + "\" stroke=\"rgba(0,0,0,0)\" stroke-width=\"14\" style=\"cursor:pointer\"/>";
});
g += postsDraw(fr, withFloor416(fl === 2? 2: 1, function(){ return framePos(); }));   /* CAD-454：2階の図は2階の柱 */
g += braceSvg413(fr.P, fl || 1, fr.s);   /* CAD-413：筋交いは黒い三角（尖った方が下・広い方が上・置いた側が入る面） */
return g;
}
function fsTaikuTbl409(y0, fl){
var WS = wallSegs406(fl || 1), rq = WS.rq || {coef: 0, req: 0, rx: 0, ry: 0}, x0 = 4, wT = 352, rh = 13.5, g = "<g class=\"fsTkTbl\">";
var cw = [74, 70, 70, 70, 68], hdr = ["", "必要(cm)", "ある(cm)", "充足率", "判定"];
var f1 = function(v){ return fmt(Math.round(v));}, f2 = function(v){ return (Math.round(v * 100) / 100).toFixed(2);};
var rows = [hdr];
rows.push(["横の壁(X)", f1(WS.need.x), f1(WS.have.x), f2(WS.have.x / Math.max(1, WS.need.x)), WS.have.x >= WS.need.x - 0.5? "OK": "不足"]);
rows.push(["縦の壁(Y)", f1(WS.need.y), f1(WS.have.y), f2(WS.have.y / Math.max(1, WS.need.y)), WS.have.y >= WS.need.y - 0.5? "OK": "不足"]);
["x", "y"].forEach(function(d){ var Q = WS.q[d]; if (!Q) return; var nm = d === "x"? ["上の1/4", "下の1/4"]: ["左の1/4", "右の1/4"];
rows.push([nm[0], f1(Q.req0 != null? Q.req0: Q.sideReq), f1(Q.h0), f2(Q.r0), ""]); rows.push([nm[1], f1(Q.req1 != null? Q.req1: Q.sideReq), f1(Q.h1), f2(Q.r1), (Q.r0 > 1 && Q.r1 > 1)? "両側とも1超 OK": "壁率比 " + f2(Q.ratio) + (Q.ok? " OK": " NG")]);}); /* CAD-765：両側とも1を超える時は壁率比は問わない（告示1352号） */
rows.push(["筋交い", "", WS.n + "本", "", WS.unplaced? WS.unplaced + "本分 置けない": ""]);
rows.push(["係数", rq.coef + "cm/㎡", "", "", "余裕1.2倍"]);
g += "<rect x=\"" + x0 + "\" y=\"" + r2(y0) + "\" width=\"" + wT + "\" height=\"" + r2(rh * rows.length) + "\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"0.8\"/>";
rows.forEach(function(rw, i){ var yy = y0 + rh * i, xx = x0;
if (i) g += "<line x1=\"" + x0 + "\" y1=\"" + r2(yy) + "\" x2=\"" + (x0 + wT) + "\" y2=\"" + r2(yy) + "\" stroke=\"#111\" stroke-width=\"0.4\"/>";
rw.forEach(function(v, k){ if (k) g += i === 0? "<line x1=\"" + r2(xx) + "\" y1=\"" + r2(y0) + "\" x2=\"" + r2(xx) + "\" y2=\"" + r2(y0 + rh * rows.length) + "\" stroke=\"#111\" stroke-width=\"0.4\"/>": "";
var ng = /不足|NG|置けない/.test(String(v));
g += "<text x=\"" + r2(xx + (k? cw[k] / 2: 4)) + "\" y=\"" + r2(yy + rh / 2) + "\" dominant-baseline=\"middle\"" + (k? " text-anchor=\"middle\"": "") + " style=\"font-size:" + (i? 8: 7.5) + "px;fill:" + (ng? "#c00": "#111") + "\">" + v + "</text>"; xx += cw[k];});});
return g + "</g>";
}
/* CAD-410：決めた柱の小さなボタン（伏図の上に出す。選んだら閉じる） */
var chooser410 = null;
function chooserSvg410(fr){
if (!chooser410) return "";
var q = fr.P([chooser410.x, chooser410.y]), bw = 34, bh = 15, items = [["mvm", "←455"], ["mvp", "455→"], ["wall", "壁にする"], ["del", "外す"]];
var tw = items.length * (bw + 3) + 3, x0 = Math.max(4, Math.min(fr.W - tw - 4, q[0] - tw / 2)), y0 = q[1] - bh - 14 < 4? q[1] + 12: q[1] - bh - 14;
var g = "<g class=\"ch410\"><rect x=\"" + r2(x0) + "\" y=\"" + r2(y0 - 3) + "\" width=\"" + tw + "\" height=\"" + (bh + 6) + "\" rx=\"4\" fill=\"#fff\" stroke=\"#0a58ca\" stroke-width=\"1\"/>";
items.forEach(function(it, i){ var x = x0 + 3 + i * (bw + 3);
g += "<g data-act410=\"" + it[0] + "\" style=\"cursor:pointer\"><rect x=\"" + r2(x) + "\" y=\"" + r2(y0) + "\" width=\"" + bw + "\" height=\"" + bh + "\" rx=\"3\" fill=\"#e8f0fe\" stroke=\"#0a58ca\" stroke-width=\"0.6\"/><text x=\"" + r2(x + bw / 2) + "\" y=\"" + r2(y0 + bh / 2 + 0.5) + "\" text-anchor=\"middle\" dominant-baseline=\"middle\" style=\"font-size:7px;fill:#0a58ca\">" + it[1] + "</text></g>";});
return g + "</g>";
}
function choose410(act){
var c = chooser410; if (!c) return;
var ups = (S.userPosts406 || []).slice(), ix = ups.findIndex(function(u){ return Math.abs(u.x - c.x) < 1 && Math.abs(u.y - c.y) < 1;});
var Ln = null; try { Ln = intLines406().sup.find(function(l){ return Math.abs((l.axis === "y"? c.y: c.x) - l.c) < 2;});} catch(e){}
if (act === "mvm" || act === "mvp"){ if (ix >= 0 && Ln){ var d = act === "mvp"? 455: -455, nb = Ln.axis === "y"? {x: c.x + d, y: c.y}: {x: c.x, y: c.y + d}, b = bbox();
if (nb.x > b.x0 + 200 && nb.x < b.x1 - 200 && nb.y > b.y0 + 200 && nb.y < b.y1 - 200){ ups[ix] = nb; chooser410 = {x: nb.x, y: nb.y};}}}
else if (act === "del"){ if (ix >= 0) ups.splice(ix, 1); chooser410 = null;}
else if (act === "wall" && Ln){
/* 桁の線と直角に、隣の壁（間仕切りか外周）まで間仕切りを1本足す。その交点に柱が立つ */
var vert = Ln.axis === "y", pc = vert? c.x: c.y, pa = vert? c.y: c.x, lo = -Infinity, hi = Infinity;
(lineSegs(vert? "x": "y", pc) || []).forEach(function(sg){ if (sg[0] <= pa && pa <= sg[1]){ lo = sg[0]; hi = sg[1];}});
(S.parts2D || []).forEach(function(q){ if (pState(q) === "remove") return; var horiz = Math.abs(q.y1 - q.y2) < 1, vv = Math.abs(q.x1 - q.x2) < 1;
if (vert && horiz && Math.min(q.x1, q.x2) <= pc && pc <= Math.max(q.x1, q.x2)){ if (q.y1 < pa - 1 && q.y1 > lo) lo = q.y1; if (q.y1 > pa + 1 && q.y1 < hi) hi = q.y1;}
if (!vert && vv && Math.min(q.y1, q.y2) <= pc && pc <= Math.max(q.y1, q.y2)){ if (q.x1 < pa - 1 && q.x1 > lo) lo = q.x1; if (q.x1 > pa + 1 && q.x1 < hi) hi = q.x1;}});
if (isFinite(lo) && isFinite(hi)){ S.parts2D = (S.parts2D || []).concat([vert? {x1: pc, y1: lo, x2: pc, y2: hi, isNew: true, rid: "uw410" + Date.now()}: {x1: lo, y1: pc, x2: hi, y2: pc, isNew: true, rid: "uw410" + Date.now()}]);
if (ix >= 0) ups.splice(ix, 1);}
chooser410 = null;}
S.userPosts406 = ups; try { save();} catch(er){} fsRender();
}
/* CAD-411：金物図。柱ごとに N値の金物の記号（ろ〜ぬ）、ホールダウンは◎。下に種類ごとの個数の表 */
function fsKana411(fr, b, fl){
var g = "", NV = nValue406(), O416 = fl416(fl);
var p = O416.p; for (var i = 0; i < p.length; i++) g += line(fr, p[i], p[(i + 1) % p.length], "fsKnOut", "#111", 1.4);
O416.parts.forEach(function(q){ g += line(fr, [q.x1, q.y1], [q.x2, q.y2], "fsKnPart", "#555", 0.8);});
var WS = wallSegs406(fl || 1);
g += braceSvg413(fr.P, fl || 1, fr.s);
NV.cols.forEach(function(c){ var t = fl === 2? c.t2: c.t1; if (t === null || t === undefined) return; var q = fr.P([c.x, c.y]), h = 2.6;
g += "<rect class=\"fsHashira\" x=\"" + r2(q[0] - h) + "\" y=\"" + r2(q[1] - h) + "\" width=\"" + (h * 2) + "\" height=\"" + (h * 2) + "\" fill=\"#111\"/>";
if (t >= 5) g += "<circle cx=\"" + r2(q[0]) + "\" cy=\"" + r2(q[1]) + "\" r=\"5.2\" fill=\"none\" stroke=\"#111\" stroke-width=\"1\"/>";
if (t > 0) g += "<text x=\"" + r2(q[0] + 4.5) + "\" y=\"" + r2(q[1] - 4) + "\" style=\"font-size:7px;fill:#111\">" + (t >= 5? NTYPES406[t][2].replace("ホールダウン", "HD").replace("kN", ""): NTYPES406[t][1]) + "</text>";
if (t < 0) g += "<text x=\"" + r2(q[0] + 4.5) + "\" y=\"" + r2(q[1] - 4) + "\" style=\"font-size:7px;fill:#c00\">要計算</text>";});
return g;
}
function fsKanaTbl411(y0, fl){
var NV = nValue406(), cnt = {}, x0 = 4, wT = 352, rh = 13.5, g = "<g class=\"fsKnTbl\">";
NV.cols.forEach(function(c){ var t = fl === 2? c.t2: c.t1; if (t === null || t === undefined || t < 0) return; cnt[t] = (cnt[t] || 0) + 1;});
var rows = [["記号", "金物", "N値の範囲", "柱の本数", "個数（頭・脚）"]];
NTYPES406.forEach(function(t, i){ if (!cnt[i]) return; rows.push(["(" + t[1] + ")", t[2], (i? "≦" + t[0]: "≦0"), cnt[i] + "本", cnt[i] * 2 + "個"]);});
if (fl !== 2 && NV.anchors) rows.push(["", "HD用アンカーボルト M16", "", "", NV.anchors + "本"]);
if (NV.over) rows.push(["", "N値5.6超（構造計算が必要）", "", NV.over + "本", ""]);
var cw = [40, 130, 62, 56, 64];
g += "<rect x=\"" + x0 + "\" y=\"" + r2(y0) + "\" width=\"" + wT + "\" height=\"" + r2(rh * rows.length) + "\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"0.8\"/>";
rows.forEach(function(rw, i){ var yy = y0 + rh * i, xx = x0;
if (i) g += "<line x1=\"" + x0 + "\" y1=\"" + r2(yy) + "\" x2=\"" + (x0 + wT) + "\" y2=\"" + r2(yy) + "\" stroke=\"#111\" stroke-width=\"0.4\"/>";
rw.forEach(function(v, k){ if (k && i === 0) g += "<line x1=\"" + r2(xx) + "\" y1=\"" + r2(y0) + "\" x2=\"" + r2(xx) + "\" y2=\"" + r2(y0 + rh * rows.length) + "\" stroke=\"#111\" stroke-width=\"0.4\"/>";
g += "<text x=\"" + r2(xx + cw[k] / 2) + "\" y=\"" + r2(yy + rh / 2) + "\" text-anchor=\"middle\" dominant-baseline=\"middle\" style=\"font-size:" + (i? 8: 7.5) + "px;fill:" + (/構造計算/.test(v)? "#c00": "#111") + "\">" + v + "</text>"; xx += cw[k];});});
return g + "</g>";
}
/* CAD-413：母屋伏図＝小屋伏図から小屋梁を抜いた物（母屋・棟木・小屋束・隅木・桁） */
function fsMoya413(fr, b){ return fsKoya(fr, b).replace(/<g class="fsHari">[\s\S]*?<\/g>/g, ""); }
/* CAD-413：屋根の形（軒の出・ケラバ込み）の外形・棟・隅木を描く */
function roofOutline413(fr, RP){
var g = "", p0 = pts();
for (var i = 0; i < p0.length; i++) g += line(fr, p0[i], p0[(i + 1) % p0.length], "fsRfWall", "#777", 0.8, "5 3");
RP.planes.forEach(function(pl){ g += "<polygon points=\"" + pl.poly.map(function(q){ var c = fr.P(q); return r2(c[0]) + "," + r2(c[1]);}).join(" ") + "\" fill=\"none\" stroke=\"#111\" stroke-width=\"1.3\"/>";});
RP.ridges.forEach(function(r){ g += line(fr, r[0], r[1], "fsRfRidge", "#111", 2.2);});
RP.hips.forEach(function(r){ g += line(fr, r[0], r[1], "fsRfHip", "#111", 1.8);});
return g;
}
/* CAD-413：垂木伏図。面ごとに流れの向きの線を、端（破風垂木）から垂木の間隔で */
function fsTaru413(fr, b){
var RP = roofPlanes413(), g = roofOutline413(fr, RP), sp = +S.taruP || 455, cnt = 0;
RP.planes.forEach(function(pl){
var along = pl.run === "y"? "x": "y", vs = pl.poly.map(function(q){ return along === "x"? q[0]: q[1];}), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs);
for (var c = lo; c <= hi + 1; c += sp){ var cc = Math.min(c, hi), iv = clipLine413(pl.poly, along, cc); if (!iv || iv[1] - iv[0] < 60) continue; cnt++;
var a = along === "x"? [cc, iv[0]]: [iv[0], cc], d = along === "x"? [cc, iv[1]]: [iv[1], cc]; g += line(fr, a, d, "fsTaru", "#111", 0.9);
if (hi - cc < sp && cc < hi - 1){ var iv2 = clipLine413(pl.poly, along, hi); if (iv2 && iv2[1] - iv2[0] > 60){ cnt++; g += line(fr, along === "x"? [hi, iv2[0]]: [iv2[0], hi], along === "x"? [hi, iv2[1]]: [iv2[1], hi], "fsTaru", "#111", 0.9);}} }
});
fsTaruCnt413 = cnt;
return g;
}
var fsTaruCnt413 = 0, fsNojiCnt413 = 0;
/* CAD-413：野地板割付図。合板3×6（910×1820）を軒先から流れ方向910ずつ、棟方向1820ずつ。段ごとに910ずらす（いも目地にしない） */
function fsNoji413(fr, b){
var RP = roofPlanes413(), g = roofOutline413(fr, RP), n = RP.n, rowP = 910 / n, sheets = 0;
RP.planes.forEach(function(pl){
var run = pl.run, along = run === "y"? "x": "y", rs = pl.poly.map(function(q){ return run === "y"? q[1]: q[0];}), rlo = Math.min.apply(null, rs), rhi = Math.max.apply(null, rs);
var fromLo = Math.abs(pl.eave - rlo) < Math.abs(pl.eave - rhi), k = 0;
for (var r = 0; r * rowP < rhi - rlo - 1; r++){
var e0 = fromLo? rlo + r * rowP: rhi - r * rowP, e1 = fromLo? Math.min(rhi, e0 + rowP): Math.max(rlo, e0 - rowP), em = (e0 + e1) / 2;
if (r > 0){ var iv = clipLine413(pl.poly, run === "y"? "y": "x", e0); if (iv) g += line(fr, run === "y"? [iv[0], e0]: [e0, iv[0]], run === "y"? [iv[1], e0]: [e0, iv[1]], "fsNojiJ", "#111", 0.7);}
var ivm = clipLine413(pl.poly, run === "y"? "y": "x", em); if (!ivm) continue;
var st = ivm[0] + ((r % 2)? 910: 0);
for (var a = st; a < ivm[1] - 1; a += 1820){ if (a > ivm[0] + 1){ var y0 = Math.min(e0, e1), y1 = Math.max(e0, e1);
/* CAD-1217：継ぎ目の線は、その面の形の中だけ（斜めに切れた面・寄棟の三角の面で、線が面の外へはみ出していた） */
var ivc1217 = clipLine413(pl.poly, run === "y"? "x": "y", a); if (ivc1217){ y0 = Math.max(y0, ivc1217[0]); y1 = Math.min(y1, ivc1217[1]);} if (y1 - y0 < 1) continue;
g += line(fr, run === "y"? [a, y0]: [y0, a], run === "y"? [a, y1]: [y1, a], "fsNojiJ", "#111", 0.7);} }
sheets += Math.ceil((ivm[1] - ivm[0]) / 1820 * 2 - 1e-9) / 2;
}
});
fsNojiCnt413 = Math.ceil(sheets);
return g;
}
function taikuTapInit409(svg){
if (!svg || svg.__tk409) return; svg.__tk409 = true;
svg.addEventListener("click", function(e){
if (!fsOn) return;
/* CAD-409.1：「柱か壁（提案）」の□をタップ→その位置に柱を立てる。決めた柱をタップ→外す（□に戻る） */
var act = e.target && e.target.closest? e.target.closest("[data-act410]"): null;
if (act && chooser410){ choose410(act.getAttribute("data-act410")); return;}
var pp = e.target && e.target.closest? e.target.closest("[data-prop],[data-upost]"): null;
if (pp){ var xy = (pp.getAttribute("data-prop") || pp.getAttribute("data-upost")).split(",").map(Number);
S.userPosts406 = (S.userPosts406 || []).slice();
if (pp.hasAttribute("data-prop")){ S.userPosts406.push({x: xy[0], y: xy[1]}); chooser410 = null;}
else chooser410 = {x: xy[0], y: xy[1]};   /* CAD-410：決めた柱をタップ→ ←455・455→・壁にする・外す */
try { save();} catch(er){} fsRender(); return;}
if (chooser410){ chooser410 = null; fsRender();}
if (fsKind !== "taiku" && fsKind !== "taiku2") return;
var t = e.target && e.target.closest? e.target.closest("[data-sid]"): null; if (!t) return;
var fl = fsKind === "taiku2"? 2: 1, key = fl === 2? "braces406f2": "braces406";
var id = t.getAttribute("data-sid"), WS = wallSegs406(fl), sg = WS.segs.find(function(q){ return q.id === id;}); if (!sg) return;
var order = sg.bok? ["none", "kata", "tasuki", "menzai"]: ["none", "menzai"], cur = sg.user? sg.kind: null, nx; if (!sg.bok && !sg.solid){ try { toast("ここは柱の間が狭いか開口があるので、耐力壁にできません"); } catch(er){} return; } if (!sg.bok){ try { toast("柱の間が910より狭いので、筋交いは入れられません（面材は可）"); } catch(er){} }
if (cur === null) nx = "none"; else { var ix = order.indexOf(cur); nx = ix < 0 || ix === order.length - 1? null: order[ix + 1];}
S[key] = Object.assign({}, S[key] || {});
if (nx === null) delete S[key][id]; else S[key][id] = nx;
S.sujiN = null; try { save();} catch(er){} fsRender();
});
}
function intPostsDraw(fr){
var g = "";
try { intPostList().list.forEach(function(p){ g += postSq(fr, p.x, p.y, 105, "fsIntPost"); if (p.user){ var c = fr.P([p.x, p.y]); g += "<rect data-upost=\"" + p.x + "," + p.y + "\" x=\"" + r2(c[0] - 7) + "\" y=\"" + r2(c[1] - 7) + "\" width=\"14\" height=\"14\" fill=\"rgba(0,0,0,0)\" style=\"cursor:pointer\"/>";}});} catch(e){}
/* CAD-406：「柱か壁を入れる所」の提案は白抜きの□（見積には入れてある） */
try { intGirderH().prop.forEach(function(p){ var c = fr.P([p.x, p.y]), h = Math.max(3.2, 105 * fr.s / 2 + 1.2); g += "<rect class=\"fsPropPost\" data-prop=\"" + p.x + "," + p.y + "\" style=\"cursor:pointer\" x=\"" + r2(c[0] - h) + "\" y=\"" + r2(c[1] - h) + "\" width=\"" + r2(h * 2) + "\" height=\"" + r2(h * 2) + "\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"1.2\"/>";});} catch(e){}
return g;
}
/* 支持ライン（内部の桁・内部の立ち上がり）を、輪郭で切って帯で描く */
function intBands(fr, cls, wMm, lines){
var g = "";
(lines || fsIntLines()).forEach(function(Ln){
(Ln.cov || lineSegs(Ln.axis, Ln.c)).forEach(function(sg){
var a = Ln.axis === "y"? [sg[0], Ln.c]: [Ln.c, sg[0]];
var c = Ln.axis === "y"? [sg[1], Ln.c]: [Ln.c, sg[1]];
g += band(fr, a, c, wMm, cls);
});
});
return g;
}
function fsNorth(W){
var cx = W - 24, cy = 32, d = northDeg();
return "<g transform=\"rotate(" + d + " " + cx + " " + cy + ")\"><circle cx=\"" + cx + "\" cy=\"" + cy + "\" r=\"13\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"1.2\"/><polygon points=\"" + cx + "," + (cy - 8) + " " + (cx - 4.5) + "," + (cy + 6) + " " + cx + "," + (cy + 2.5) + " " + (cx + 4.5) + "," + (cy + 6) + "\" fill=\"#111\"/><text x=\"" + cx + "\" y=\"" + (cy - 18) + "\" text-anchor=\"middle\" style=\"font-size:11px;font-weight:700;fill:#111\">N</text></g>";
}
function fsHead(fr, b, title){
var P = fr.P, mL = fr.mL, mT = fr.mT, C = "#111";
sheetInfo409 = {title: title, scale: "1/" + niceScale409(fr.s) + "（A4）", s: fr.s};   /* CAD-409：図面名は表題欄へ */
var g = gridChain409(P, b, mT - 79 + 10, mL - 79 + 10);
var xa = P([b.x0, b.y0])[0], xb = P([b.x1, b.y0])[0], ya = P([b.x0, b.y0])[1], yb = P([b.x0, b.y1])[1];
var yT = mT - 50, xL = mL - 50, yS = mT - 24, xS = mL - 24;
var tick = function(x, y){ return "<line x1=\"" + (x - 3) + "\" y1=\"" + (y + 3) + "\" x2=\"" + (x + 3) + "\" y2=\"" + (y - 3) + "\" stroke=\"" + C + "\" stroke-width=\"1\"/>";};
/* CAD-393：寸法は区間の列（内側）＋全体（外側）の2段。区間の境は通り芯（gridLines345）と同じ位置 */
var gl393 = null;
try { gl393 = gridLines345(b); } catch(e){}
var xs393 = (gl393 && gl393.xs && gl393.xs.length > 1)? gl393.xs: [b.x0, b.x1];
var ys393 = (gl393 && gl393.ys && gl393.ys.length > 1)? gl393.ys: [b.y0, b.y1];
var X393 = function(x){ return P([x, b.y0])[0];}, Y393 = function(y){ return P([b.x0, y])[1];};
xs393.forEach(function(x){ var X = X393(x); g += "<line x1=\"" + r2(X) + "\" y1=\"" + (ya - 3) + "\" x2=\"" + r2(X) + "\" y2=\"" + (yT - 16) + "\" stroke=\"" + C + "\" stroke-width=\"0.6\"/>";});
g += "<line x1=\"" + xa + "\" y1=\"" + yS + "\" x2=\"" + xb + "\" y2=\"" + yS + "\" stroke=\"" + C + "\" stroke-width=\"0.9\"/>";
xs393.forEach(function(x){ g += tick(X393(x), yS);});
for (var i393 = 0; i393 + 1 < xs393.length; i393++){
g += "<text class=\"fsDimSeg\" x=\"" + r2((X393(xs393[i393]) + X393(xs393[i393 + 1])) / 2) + "\" y=\"" + (yS - 3) + "\" text-anchor=\"middle\" style=\"font-size:9.5px;font-weight:700;fill:#111\">" + fmt(xs393[i393 + 1] - xs393[i393]) + "</text>";
}
g += "<line x1=\"" + xa + "\" y1=\"" + yT + "\" x2=\"" + xb + "\" y2=\"" + yT + "\" stroke=\"" + C + "\" stroke-width=\"1\"/>" + tick(xa, yT) + tick(xb, yT);
g += "<text class=\"fsDimTot\" x=\"" + ((xa + xb) / 2) + "\" y=\"" + (yT - 4) + "\" text-anchor=\"middle\" style=\"font-size:11px;font-weight:700;fill:#111\">" + fmt(b.w) + "</text>";
ys393.forEach(function(y){ var Y = Y393(y); g += "<line x1=\"" + (xa - 3) + "\" y1=\"" + r2(Y) + "\" x2=\"" + (xL - 16) + "\" y2=\"" + r2(Y) + "\" stroke=\"" + C + "\" stroke-width=\"0.6\"/>";});
g += "<line x1=\"" + xS + "\" y1=\"" + ya + "\" x2=\"" + xS + "\" y2=\"" + yb + "\" stroke=\"" + C + "\" stroke-width=\"0.9\"/>";
ys393.forEach(function(y){ g += tick(xS, Y393(y));});
for (var j393 = 0; j393 + 1 < ys393.length; j393++){
var my393 = (Y393(ys393[j393]) + Y393(ys393[j393 + 1])) / 2;
g += "<text class=\"fsDimSeg\" transform=\"rotate(-90 " + (xS - 3) + " " + r2(my393) + ")\" x=\"" + (xS - 3) + "\" y=\"" + r2(my393) + "\" text-anchor=\"middle\" style=\"font-size:9.5px;font-weight:700;fill:#111\">" + fmt(ys393[j393 + 1] - ys393[j393]) + "</text>";
}
g += "<line x1=\"" + xL + "\" y1=\"" + ya + "\" x2=\"" + xL + "\" y2=\"" + yb + "\" stroke=\"" + C + "\" stroke-width=\"1\"/>" + tick(xL, ya) + tick(xL, yb);
g += "<text class=\"fsDimTot\" transform=\"rotate(-90 " + (xL - 5) + " " + ((ya + yb) / 2) + ")\" x=\"" + (xL - 5) + "\" y=\"" + ((ya + yb) / 2) + "\" text-anchor=\"middle\" style=\"font-size:11px;font-weight:700;fill:#111\">" + fmt(b.h) + "</text>";
g += gridSym345(P, b, mT - 79, mL - 79, 9); /* CAD-345 の番付とそろえる */
g += fsNorth(fr.W);
return g;
}

/* CAD-393：部材の上に断面寸法を直接書く（帯の真ん中。縦の帯は回す。白い縁取りで線の上でも読める様に） */
var lblSeen401 = {};
function sizeLbl393(fr, a, c, text){
var A = fr.P(a), C2 = fr.P(c);
/* CAD-401: 同じ表記は1枚の図に1回だけ。帯が文字より短ければ書かない（線に重ねない） */
if (lblSeen401[text]) return "";
if (Math.hypot(C2[0] - A[0], C2[1] - A[1]) < String(text).length * 6.6 + 8) return "";
lblSeen401[text] = 1;
var mx = (A[0] + C2[0]) / 2, my = (A[1] + C2[1]) / 2;
var vert = Math.abs(C2[0] - A[0]) < Math.abs(C2[1] - A[1]);
var t = "<text class=\"fsSize\" x=\"" + r2(mx) + "\" y=\"" + r2(my) + "\" text-anchor=\"middle\" dominant-baseline=\"middle\" style=\"font-size:9px;font-weight:700;fill:#111;paint-order:stroke;stroke:#fff;stroke-width:2.6px\"";
if (vert) t += " transform=\"rotate(-90 " + r2(mx) + " " + r2(my) + ")\"";
return t + ">" + text + "</text>";
}
/* 輪郭の各辺に寸法を書く（土台・桁。skipHouse の辺は除く。短い辺は凡例に任せる） */
function outlineLbl393(fr, skipHouse, text){
var p = pts(), g = "";
for (var i = 0; i < p.length; i++){
if (skipHouse && i === S.house) continue;
var a = p[i], c = p[(i + 1) % p.length];
if (Math.hypot(c[0] - a[0], c[1] - a[1]) < 400) continue;
g += sizeLbl393(fr, a, c, text);
}
return g;
}
/* 内部の支持ラインの最初の区間に寸法を書く */
function intBandLbl393(fr, text, lines){
var g = "";
(lines || fsIntLines()).forEach(function(Ln){
if (g) return;
(Ln.cov || lineSegs(Ln.axis, Ln.c)).forEach(function(sg){
if (g) return;
var a = Ln.axis === "y"? [sg[0], Ln.c]: [Ln.c, sg[0]];
var c = Ln.axis === "y"? [sg[1], Ln.c]: [Ln.c, sg[1]];
g = sizeLbl393(fr, a, c, text);
});
});
return g;
}
/* 母屋・棟木の中心線（線の種類で部材を区別する。写真の凡例の書き方） */
function ctrLine393(fr, a, c, cls){
var A = fr.P(a), C2 = fr.P(c);
return "<line class=\"" + cls + "\" x1=\"" + r2(A[0]) + "\" y1=\"" + r2(A[1]) + "\" x2=\"" + r2(C2[0]) + "\" y2=\"" + r2(C2[1]) + "\" stroke=\"#111\" stroke-width=\"0.7\" stroke-dasharray=\"11 2.4 2.4 2.4\"/>";
}
/* CAD-393：凡例表の行（今の伏図に描いている部材だけ。断面はアプリの設定・見積の物差し） */
function fsLegendRows393(hasInt, intPosts){
var rows = [], SQ = "105×105";
if (fsKind === "kiso"){
if (!S.kisoNew) return rows;
rows.push({sw: "band", nm: "立ち上がり", sz: "幅150"});
if (hasInt) rows.push({sw: "band", nm: "内部の立ち上がり", sz: "幅150"});
try { if (nValue406().cols.some(function(c){ return c.t1 >= 5;})) rows.push({sw: "hd", nm: "ホールダウン", sz: "HD10〜25kN"}); } catch(e){}
return rows;
}
if (fsKind === "yuka"){
rows.push({sw: "band", nm: "土台", sz: SQ});
var wood = S.floor!== "doma" && S.floor!== "oki";
if (wood){
rows.push({sw: "band", nm: "大引", sz: SQ});
if (S.floorKoho === "neda") rows.push({sw: "line", nm: "根太", sz: "45×" + (jsB840()) + " @" + (S.joistP === 455? 455: 303)});
else { rows.push({sw: "band", nm: "小つなぎ", sz: String(S.koSec) === "90" ? "90×90" : String(S.koSec) === "45x60" ? "45×60" : SQ}); rows.push({sw: "cir", nm: "鋼製束", sz: "—"}); }   /* CAD-985 */
}
rows.push({sw: "sq", nm: "柱", sz: SQ});
if (intPosts > 0) rows.push({sw: "sq", nm: "内部の柱", sz: SQ});
try { if (intGirderH().prop.length) rows.push({sw: "sqO", nm: "柱か壁（提案）", sz: SQ}); } catch(e){}
return rows;
}
rows.push({sw: "band", nm: "桁", sz: "105×" + fmt(S.keta)});
rows.push({sw: "band", nm: "小屋梁", sz: "105×" + (function(){ try { return (window.KOZO && KOZO.koyaSz && KOZO.koyaSz()) || fmt(S.hari);} catch(e){ return fmt(S.hari);} })() + (function(){ try { var Ks = window.KOYA985 ? KOYA985.calc() : null; return Ks && Ks.ok && Ks.sage > 0 ? "・天−" + fmt(Ks.sage) : ""; } catch(e){ return ""; } })()});   /* CAD-897・CAD-1210：小屋梁を下げた量 */
try { var T985 = window.KOYA985 ? KOYA985.calc() : null; if (T985 && T985.ok && T985.tobi.length){ var th985 = {}; T985.tobi.forEach(function(t){ th985[t.h] = 1; }); rows.push({sw: "band", nm: "飛び梁", sz: "105×" + Object.keys(th985).join("・")}); } } catch(e){}   /* CAD-985 */
var mq = fmt(+S.moya || 105);
rows.push({sw: "bandCL", nm: "母屋", sz: mq + "×" + mq});
if (S.roof !== "kata") rows.push({sw: "bandCL", nm: "棟木", sz: mq + "×" + mq});   /* CAD-1210：片流れに棟木は無い（高い側の壁の上は母屋。CAD-396）ので、凡例から外す。凡例が1行増えるごとに図が約1割小さくなり、確認の家は「掛ける」の行を足すと 1:100 → 1:150 に落ちた */
rows.push({sw: "sq", nm: "小屋束", sz: fmt(+S.tsuka || 105) + "×" + fmt(+S.tsuka || 105)});
try { var J1209 = window.KOYA985 ? KOYA985.calc() : null; if (J1209 && J1209.ok){ var dt1210 = (J1209.tsuka || []).filter(function(t){ return t.jika && !t.kake; }), hp1210 = J1209.kakeP || [];
    if (dt1210.length){ var kk1209 = Math.max.apply(null, dt1210.map(function(t){ return t.kaki || 0; })); rows.push({sw: "dot", nm: "母屋を梁に乗せる", sz: "束なし・" + (kk1209 >= 1 ? "欠き 最大" + fmt(Math.round(kk1209)) : "飼い木")}); }   /* CAD-1210：字が凡例の欄からはみ出して、となりの欄の字に重なっていたので短く */   /* CAD-1209（翔伍 12/24：B） */
    if (hp1210.length) rows.push({sw: "ari", nm: "母屋を梁に掛ける", sz: "束なし・蟻掛け"}); } } catch(e){}   /* CAD-1210 */
if (window.TSUGI987){ rows.push({sw: "band", nm: "火打梁", sz: "90×90"}); rows.push({sw: "dashF", nm: "振れ止め（貫）", sz: "15×90"}); rows.push({sw: "dashS", nm: "桁行筋交い（貫）", sz: "15×90"}); rows.push({sw: "tsugi", nm: "継ぎ目", sz: "柱・束の上"}); }   /* CAD-987 */
if (S.roof === "yose") rows.push({sw: "line", nm: "隅木", sz: "105×150"});
if (hasInt) rows.push({sw: "band", nm: "内部の桁", sz: "105×" + (intGirderH().hs || fmt(intGirderH().h))});
rows.push({sw: "sq", nm: "柱", sz: SQ});
if (intPosts > 0) rows.push({sw: "sq", nm: "内部の柱", sz: SQ});
try { if (intGirderH().prop.length) rows.push({sw: "sqO", nm: "柱か壁（提案）", sz: SQ}); } catch(e){}
return rows;
}
/* CAD-393：凡例表を図の下に描く（見本・部材名・断面） */
function fsLegendSvg393(rows, y0){
if (!rows.length) return "";
var W906 = !!(rows && rows.wide906), x0 = 4, wT = W906 ? 352 : 216, c2x906 = W906 ? 146 : 124, rh = 13.5, C = "#111", g = "<g class=\"fsLegendTbl\">";   /* CAD-906（Fable）：基礎配筋図は広い表 */
g += "<rect x=\"" + x0 + "\" y=\"" + r2(y0) + "\" width=\"" + wT + "\" height=\"" + r2(rh * (rows.length + 1)) + "\" fill=\"#fff\" stroke=\"" + C + "\" stroke-width=\"0.8\"/>";
g += "<line x1=\"" + (x0 + 30) + "\" y1=\"" + r2(y0) + "\" x2=\"" + (x0 + 30) + "\" y2=\"" + r2(y0 + rh * (rows.length + 1)) + "\" stroke=\"" + C + "\" stroke-width=\"0.5\"/><line x1=\"" + (x0 + c2x906) + "\" y1=\"" + r2(y0) + "\" x2=\"" + (x0 + c2x906) + "\" y2=\"" + r2(y0 + rh * (rows.length + 1)) + "\" stroke=\"" + C + "\" stroke-width=\"0.5\"/>";
g += "<text x=\"" + (x0 + 36) + "\" y=\"" + r2(y0 + rh / 2) + "\" dominant-baseline=\"middle\" style=\"font-size:10px;font-weight:700;fill:#111\">凡例</text><text x=\"" + (x0 + c2x906 + 6) + "\" y=\"" + r2(y0 + rh / 2) + "\" dominant-baseline=\"middle\" style=\"font-size:10px;font-weight:700;fill:#111\">" + (W906 ? "寸法・鉄筋" : "断面") + "</text>";
rows.forEach(function(rw, i){
var yy = y0 + rh * (i + 1), cy = yy + rh / 2, cx = x0 + 15;
g += "<line x1=\"" + x0 + "\" y1=\"" + r2(yy) + "\" x2=\"" + (x0 + wT) + "\" y2=\"" + r2(yy) + "\" stroke=\"" + C + "\" stroke-width=\"0.5\"/>";
if (rw.sw === "band" || rw.sw === "bandCL"){
g += "<rect x=\"" + (cx - 11) + "\" y=\"" + r2(cy - 2.6) + "\" width=\"22\" height=\"5.2\" fill=\"#fff\" stroke=\"" + C + "\" stroke-width=\"0.9\"/>";
if (rw.sw === "bandCL") g += "<line x1=\"" + (cx - 11) + "\" y1=\"" + r2(cy) + "\" x2=\"" + (cx + 11) + "\" y2=\"" + r2(cy) + "\" stroke=\"" + C + "\" stroke-width=\"0.6\" stroke-dasharray=\"6 1.6 1.6 1.6\"/>";
} else if (rw.sw === "line"){
g += "<line x1=\"" + (cx - 11) + "\" y1=\"" + r2(cy) + "\" x2=\"" + (cx + 11) + "\" y2=\"" + r2(cy) + "\" stroke=\"" + C + "\" stroke-width=\"1.4\"/>";
} else if (rw.sw === "hd"){
g += "<circle cx=\"" + cx + "\" cy=\"" + r2(cy) + "\" r=\"3.4\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"0.9\"/><circle cx=\"" + cx + "\" cy=\"" + r2(cy) + "\" r=\"1.3\" fill=\"#111\"/>";
} else if (rw.sw === "sqO"){
g += "<rect x=\"" + r2(cx - 3.6) + "\" y=\"" + r2(cy - 3.6) + "\" width=\"7.2\" height=\"7.2\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"1.1\"/>";
} else if (rw.sw === "sq"){
g += "<rect x=\"" + r2(cx - 3.6) + "\" y=\"" + r2(cy - 3.6) + "\" width=\"7.2\" height=\"7.2\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"0.8\"/><path d=\"M" + r2(cx - 3.6) + " " + r2(cy - 3.6) + "l7.2 7.2m0 -7.2l-7.2 7.2\" stroke=\"#111\" stroke-width=\"0.6\"/>";   /* CAD-409：柱は☒ */
} else if (rw.sw === "sqH"){   /* CAD-897：重さを受けない柱（大引の上） */
g += "<rect x=\"" + r2(cx - 3.6) + "\" y=\"" + r2(cy - 3.6) + "\" width=\"7.2\" height=\"7.2\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"0.8\"/><path d=\"M" + r2(cx - 3.6) + " " + r2(cy + 3.6) + "l7.2 -7.2\" stroke=\"#111\" stroke-width=\"0.6\"/>";
} else if (rw.sw === "dashF" || rw.sw === "dashS"){   /* CAD-987：振れ止め・桁行筋交い（貫） */
g += "<line x1=\"" + (cx - 11) + "\" y1=\"" + r2(cy) + "\" x2=\"" + (cx + 11) + "\" y2=\"" + r2(cy) + "\" stroke=\"#111\" stroke-width=\"0.7\" stroke-dasharray=\"" + (rw.sw === "dashF" ? "3 1.6" : "1.2 1.2") + "\"/>";
} else if (rw.sw === "tsugi"){   /* CAD-987：継ぎ目の印 */
g += "<rect x=\"" + (cx - 11) + "\" y=\"" + r2(cy - 2.6) + "\" width=\"22\" height=\"5.2\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"0.9\"/><path d=\"M" + r2(cx - 2.6) + " " + r2(cy + 3.6) + "l2.4 -7.2m1.8 0l-2.4 7.2\" stroke=\"#111\" stroke-width=\"0.8\" fill=\"none\"/>";
} else if (rw.sw === "ari"){   /* CAD-1210：母屋を梁に掛ける所（大入れ蟻掛け）＝黒い三角が梁の面へ向く */
g += "<line x1=\"" + cx + "\" y1=\"" + r2(cy - 4) + "\" x2=\"" + cx + "\" y2=\"" + r2(cy + 4) + "\" stroke=\"#111\" stroke-width=\"0.9\"/><path d=\"M" + r2(cx - 1.4) + " " + r2(cy) + "l-5.6 -2.6v5.2zM" + r2(cx + 1.4) + " " + r2(cy) + "l5.6 -2.6v5.2z\" fill=\"#111\"/>";
} else if (rw.sw === "dot"){   /* CAD-775：アンカーボルト */
g += "<circle cx=\"" + cx + "\" cy=\"" + r2(cy) + "\" r=\"1.7\" fill=\"#111\"/>";
} else if (rw.sw === "dash"){   /* CAD-775：人通口（点線） */
g += "<line x1=\"" + (cx - 11) + "\" y1=\"" + r2(cy) + "\" x2=\"" + (cx + 11) + "\" y2=\"" + r2(cy) + "\" stroke=\"#111\" stroke-width=\"0.8\" stroke-dasharray=\"2.2 1.6\"/>";
} else if (rw.sw === "hatch"){   /* CAD-775：床下点検口 */
g += "<rect x=\"" + (cx - 6) + "\" y=\"" + r2(cy - 4) + "\" width=\"12\" height=\"8\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"0.7\"/><line x1=\"" + (cx - 6) + "\" y1=\"" + r2(cy - 4) + "\" x2=\"" + (cx + 6) + "\" y2=\"" + r2(cy + 4) + "\" stroke=\"#111\" stroke-width=\"0.6\"/><line x1=\"" + (cx - 6) + "\" y1=\"" + r2(cy + 4) + "\" x2=\"" + (cx + 6) + "\" y2=\"" + r2(cy - 4) + "\" stroke=\"#111\" stroke-width=\"0.6\"/>";
} else if (rw.sw === "bandG"){   /* CAD-775：土台（基礎の上・うすい灰色） */
g += "<rect x=\"" + (cx - 11) + "\" y=\"" + r2(cy - 2.6) + "\" width=\"22\" height=\"5.2\" fill=\"#dcdcdc\" stroke=\"#111\" stroke-width=\"0.9\"/>";
} else if (rw.sw === "mk906"){   /* CAD-906（Fable）：○に字（S1・A・B） */
g += "<circle cx=\"" + cx + "\" cy=\"" + r2(cy) + "\" r=\"4.6\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"0.8\"/><text x=\"" + cx + "\" y=\"" + r2(cy + 0.2) + "\" text-anchor=\"middle\" dominant-baseline=\"central\" style=\"font-size:5.6px;font-weight:700;fill:#111\">" + rw.mk + "</text>";
} else if (rw.sw === "cir"){
g += "<circle cx=\"" + cx + "\" cy=\"" + r2(cy) + "\" r=\"3.4\" fill=\"#fff\" stroke=\"" + C + "\" stroke-width=\"1\"/>";
}
g += "<text x=\"" + (x0 + 36) + "\" y=\"" + r2(cy) + "\" dominant-baseline=\"middle\" style=\"font-size:10px;fill:#111\">" + rw.nm + "</text>";
g += "<text x=\"" + (x0 + c2x906 + 6) + "\" y=\"" + r2(cy) + "\" dominant-baseline=\"middle\" style=\"font-size:10px;fill:#111\">" + rw.sz + "</text>";
});
return g + "</g>";
}

/* ===== 基礎伏図 ===== */
function fsKiso(fr, b){
lblSeen401 = {};
if (!S.kisoNew){
var p = pts(), g = "";
for (var i = 0; i < p.length; i++) g += line(fr, p[i], p[(i + 1) % p.length], "fsRef", "#9AA3AD", 1);
return g;
}
/* 立ち上がり：外まわりは基礎の見積行（perK）と同じく母屋側の辺を除く。内部は内部の桁の下の線 */
return outline(fr, true, 150, "fsKiso") + intBands(fr, "fsKisoInt", 150, fsKisoLines406()) + outlineLbl393(fr, true, "幅150") + intBandLbl393(fr, "幅150", fsKisoLines406()) + hdMarks409(fr);
}

/* ===== 床伏図 ===== */
function fsYuka(fr, b){
lblSeen401 = {};
var F = framePos(), g = partRef(fr, F);
g += outline(fr, true, 105, "fsDodai") + outlineLbl393(fr, true, "105×105"); /* 土台：見積行（lensD）と同じく母屋側の辺を除く */
var wood = S.floor!== "doma" && S.floor!== "oki";
if (wood){
var alongX = obikiAlongX264(b);
var A = gridLines264(alongX, 910), B = gridLines264(!alongX, 910);
var segA = function(along, c, v){ return along? [v, c]: [c, v];};
A.lines.forEach(function(Ln){
var gg = "", bestO = null;
Ln.segs.forEach(function(sg){ gg += band(fr, segA(alongX, Ln.c, sg[0]), segA(alongX, Ln.c, sg[1]), 105, "fsObikiSeg"); if (!bestO || sg[1] - sg[0] > bestO[1] - bestO[0]) bestO = sg;});
if (bestO) gg += sizeLbl393(fr, segA(alongX, Ln.c, bestO[0]), segA(alongX, Ln.c, bestO[1]), "105×105");
g += "<g class=\"fsObiki\">" + gg + "</g>";
});
if (S.floorKoho === "neda"){
var Bj = gridLines264(!alongX, S.joistP === 455? 455: 303), nedaLbl393 = 0;
Bj.lines.forEach(function(Ln){
Ln.segs.forEach(function(sg){ g += line(fr, segA(!alongX, Ln.c, sg[0]), segA(!alongX, Ln.c, sg[1]), "fsNeda", "#111", Math.max(1, 45 * fr.s)); if (!nedaLbl393){ nedaLbl393 = 1; g += sizeLbl393(fr, segA(!alongX, Ln.c, sg[0]), segA(!alongX, Ln.c, sg[1]), "45×" + (jsB840()));}});
});
/* 鋼製束：大引の上、910以内の間隔（calc の JR2.posts と同じ数え方） */
A.lines.forEach(function(Ln){
Ln.segs.forEach(function(sg){
var L = sg[1] - sg[0], NN = Math.ceil(L / 910 - 1e-9), n = Math.max(0, NN - 1);
for (var k = 1; k <= n; k++){ var pt = segA(alongX, Ln.c, sg[0] + L * k / NN); g += bunMk(fr, pt[0], pt[1]);}
});
});
} else {
/* 剛床：小つなぎは大引と直交の格子を大引の位置で区切る（calc の koNeeds264 と同じ割り）。
鋼製束は格子の交点（calc の gridPosts264 と同じ数え方） */
var kotLbl393 = 0, EX393 = kisoEx264(A, B, alongX);
B.lines.forEach(function(Ln){
Ln.segs.forEach(function(sg){
var cuts = A.pos.filter(function(p){ return p > sg[0] + 1 && p < sg[1] - 1;});
var pp = [sg[0]].concat(cuts, [sg[1]]);
for (var i = 0; i + 1 < pp.length; i++) g += band(fr, segA(!alongX, Ln.c, pp[i]), segA(!alongX, Ln.c, pp[i + 1]), 105, "fsKotsunagi");
if (!kotLbl393 && pp.length > 1){ kotLbl393 = 1; g += sizeLbl393(fr, segA(!alongX, Ln.c, pp[0]), segA(!alongX, Ln.c, pp[1]), "105×105");}
cuts.forEach(function(p){ if (kisoOn264(EX393, p, Ln.c)) return; var pt = segA(!alongX, Ln.c, p); g += bunMk(fr, pt[0], pt[1]);});
});
});
}
}
g += postsDraw(fr, F);
g += intPostsDraw(fr);
return g;
}

/* ===== 小屋伏図 ===== */
function tsukaOnSeg(fr, a, c, L, sizeMm){
var n = Math.ceil(L / (+S.hariP || 1820) - 1e-9) + 1, g = "";
for (var k = 0; k < n; k++){
var f = n <= 1? 0: k / (n - 1);
g += postSq(fr, a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, sizeMm, "fsTsuka");
}
return g;
}
function fsKoya(fr, b){
lblSeen401 = {};
var R = roof(), F = framePos(), g = partRef(fr, F);
var moyaW = +S.moya || 105, tsukaW = +S.tsuka || 105, hariP = +S.hariP || 1820;
g += outline(fr, false, 105, "fsKeta") + outlineLbl393(fr, false, "105×" + fmt(S.keta));
/* 小屋梁：棟方向に hariP で等分（見積の beams と同じ本数）。梁間の方向に張る */
var N = Math.max(1, Math.ceil(R.D / hariP - 1e-9)), beamPos = [];
if (typeof koyaPos985 === "function") beamPos = koyaPos985(R.D, hariP); else for (var k = 1; k < N; k++) beamPos.push(R.D * k / N);   /* CAD-985：910の格子に1,820以内ごと（KOZO・立体と同じ） */
var K985 = null; try { K985 = window.KOYA985 ? KOYA985.calc() : null; } catch(e){ K985 = null; } if (K985 && !K985.ok) K985 = null;
/* CAD-1208：小屋梁の線は、立体・見積・束と同じ KOYA985 の梁から描く（同じ通りの続いたスパンは1本の線に）。
   前は端から 1,820 ごとに自分で数えていて、数える向きが逆の家（CAD-1198 の「家の形から決める向き」。L字など）で、梁の線だけ 910 ずれていた＝束・振れ止めが梁の線に乗らない。KOYA985 が無い時は今まで通り */
var hari1208 = null;
if (K985 && K985.beams && K985.beams.length && (K985.bc === "x" || K985.bc === "y")){ var by1208 = {};
  K985.beams.forEach(function(B){ var k = Math.round(B.c * 10) / 10; (by1208[k] = by1208[k] || {c: B.c, iv: []}).iv.push([Math.min(B.lo, B.hi), Math.max(B.lo, B.hi)]); });
  hari1208 = Object.keys(by1208).map(function(k){ var o = by1208[k], m = []; o.iv.sort(function(x, y){ return x[0] - y[0]; }); o.iv.forEach(function(v){ var l = m[m.length - 1]; if (l && v[0] <= l[1] + 1) l[1] = Math.max(l[1], v[1]); else m.push([v[0], v[1]]); }); return {axis: K985.bc, c: o.c, segs: m}; }).sort(function(x, y){ return x.c - y.c; }); }
(hari1208 || beamPos.map(function(p){ var ax0 = R.spanY? "x": "y", c0 = R.spanY? b.x0 + p: b.y0 + p; return {axis: ax0, c: c0, segs: lineSegs(ax0, c0)}; })).forEach(function(H1208){
var axis = H1208.axis, c = H1208.c, gg = "", bestH = null;
H1208.segs.forEach(function(sg){
var a = axis === "x"? [c, sg[0]]: [sg[0], c], c2 = axis === "x"? [c, sg[1]]: [sg[1], c];
gg += mm1208(band(fr, a, c2, 105, "fsHariSeg"), [a[0], a[1], c2[0], c2[1]]);
if (!bestH || sg[1] - sg[0] > bestH[1] - bestH[0]) bestH = [a, c2];
});
if (bestH){ var kl897 = null; try { kl897 = (window.KOZO && KOZO.koyaLbl)? KOZO.koyaLbl(): null;} catch(e){ kl897 = null;}   /* CAD-897：スパンごとの大きさ */
gg += kl897 !== null? kl897: sizeLbl393(fr, bestH[0], bestH[1], "105×" + fmt(S.hari)); }
g += "<g class=\"fsHari\">" + gg + "</g>";
});
/* CAD-985：飛び梁（下に梁の無い小屋束を受ける。寄棟の隅など）。立体・見積と同じ KOYA985 */
if (K985 && K985.tobi.length){ var tg985 = "", tb985 = null; K985.tobi.forEach(function(t){ tg985 += band(fr, t.a, t.b, 105, "fsTobiSeg"); if (!tb985 || t.L > tb985.L) tb985 = t; }); if (tb985) tg985 += sizeLbl393(fr, tb985.a, tb985.b, "飛び梁 105×" + fmt(tb985.h)); g += "<g class=\"fsTobi\">" + tg985 + "</g>"; }
/* CAD-1208 母屋の字：柱・束の□、小屋梁と交わる所をよけて、いちばん広く空いた所の真ん中に書く。入る所が無ければ書かない（大きさは凡例にある。線・□に字を重ねない） */
function moyaLbl1208(cand1208, extra1208){
  var OB = [], mLbl1208 = fmt(+S.moya || 105) + "×" + fmt(+S.moya || 105);
  (F.posts || []).forEach(function(q){ if (!q.op) OB.push([q.x, q.y]); });
  try { intPostList().list.forEach(function(q){ OB.push([q.x, q.y]); }); } catch(e){}
  if (K985) K985.tsuka.forEach(function(t){ OB.push([t.x, t.y]); }); (extra1208 || []).forEach(function(q){ OB.push(q); });
  var need = (mLbl1208.length * 6.6 + 9) / fr.s, hw = 52.5 + 2.5 / fr.s, hh = 52.5 + 7 / fr.s, best = null;   /* 字の幅＋少し／□の半分＋すき間（紙の上の px を mm に直す） */
  cand1208.forEach(function(cd){
    var obs = [];
    OB.forEach(function(o){ var al = cd.axis === "y" ? o[0] : o[1], pp = cd.axis === "y" ? o[1] : o[0]; if (Math.abs(pp - cd.c) < hh && al > cd.a - hw && al < cd.b + hw) obs.push(al); });
    obs.sort(function(x, y){ return x - y; });
    var lo = cd.a;
    obs.concat([cd.b + hw]).forEach(function(o){ var hi = o - hw, w = hi - lo - (cd.top ? 1 : 0); if (hi - lo >= need && (!best || w > best.w + 0.5)) best = {w: w, cd: cd, lo: lo, hi: hi}; lo = Math.max(lo, o + hw); });
  });
  if (best){ var cd = best.cd; g += "<g class=\"fsMoya\">" + sizeLbl393(fr, cd.axis === "y" ? [best.lo, cd.c] : [cd.c, best.lo], cd.axis === "y" ? [best.hi, cd.c] : [cd.c, best.hi], mLbl1208) + "</g>"; }
}
var candY1208 = [], segC1208 = function(p, q, top){ var hz = Math.abs(p[1] - q[1]) < 2; if (!hz && Math.abs(p[0] - q[0]) >= 2) return; candY1208.push(hz ? {axis: "y", c: p[1], a: Math.min(p[0], q[0]), b: Math.max(p[0], q[0]), top: !!top} : {axis: "x", c: p[0], a: Math.min(p[1], q[1]), b: Math.max(p[1], q[1]), top: !!top}); };
if (S.roof === "yose"){
/* 寄棟：母屋は内側へ x ずれた矩形（見積の moyaNeeds の lenL・lenS と同じ辺）。
小屋束は母屋の辺と棟の上に等間隔（見積の tsuka の数え方と同じ本数。角は辺ごとに数える） */
var seenX = {};
R.ms.forEach(function(m){
if (m.top) return;
var x = Math.min(m.x, R.W - m.x);
if (!(x > 0) || seenX[x]) return; seenX[x] = 1;
var lenL = R.D - 2 * x, lenS = R.W - 2 * x;
var c1 = rp(R, b, x, x), c2 = rp(R, b, R.D - x, x), c3 = rp(R, b, R.D - x, R.W - x), c4 = rp(R, b, x, R.W - x);
if (R.iri && x >= R.ia){ lenL = R.D - 2 * R.ia + 600; lenS = 0; c1 = rp(R, b, R.ia - 300, x); c2 = rp(R, b, R.D - R.ia + 300, x); c3 = rp(R, b, R.D - R.ia + 300, R.W - x); c4 = rp(R, b, R.ia - 300, R.W - x); }   /* CAD-446 入母屋 */
var gg = "";
if (lenL > 300) gg += band(fr, c1, c2, moyaW, "fsMoyaSeg") + band(fr, c3, c4, moyaW, "fsMoyaSeg") + ctrLine393(fr, c1, c2, "fsMoyaCL") + ctrLine393(fr, c3, c4, "fsMoyaCL");
if (lenL > 300){ segC1208(c1, c2); segC1208(c3, c4); } if (lenS > 300){ segC1208(c2, c3); segC1208(c4, c1); }
if (lenS > 300) gg += band(fr, c2, c3, moyaW, "fsMoyaSeg") + band(fr, c4, c1, moyaW, "fsMoyaSeg") + ctrLine393(fr, c2, c3, "fsMoyaCL") + ctrLine393(fr, c4, c1, "fsMoyaCL");
g += "<g class=\"fsMoya\">" + gg + "</g>";
if (m.L > 0 && !K985){
if (lenL > 300) g += tsukaOnSeg(fr, c1, c2, lenL, tsukaW) + tsukaOnSeg(fr, c3, c4, lenL, tsukaW);
if (lenS > 300) g += tsukaOnSeg(fr, c2, c3, lenS, tsukaW) + tsukaOnSeg(fr, c4, c1, lenS, tsukaW);
}
});
var ridgeLen = R.iri ? R.D - 2 * R.ia + 600 : Math.max(0, R.D - R.W);
var e1 = R.iri ? rp(R, b, R.ia - 300, R.W / 2) : rp(R, b, R.W / 2, R.W / 2), e2 = R.iri ? rp(R, b, R.D - R.ia + 300, R.W / 2) : rp(R, b, R.D - R.W / 2, R.W / 2);
if (ridgeLen > 1){ g += band(fr, e1, e2, moyaW, "fsMune") + ctrLine393(fr, e1, e2, "fsMuneCL"); segC1208(e1, e2, true); }
var topM = null;
R.ms.forEach(function(m){ if (m.top) topM = m;});
if (K985) K985.tsuka.forEach(function(t){ if (KOYA985.lenOf(R, t) > 0) g += mm1208(postSq(fr, t.x, t.y, tsukaW, "fsTsuka"), [t.x, t.y]); else if (t.jika) g += jika1209(fr, t); });   /* CAD-985：束は母屋と小屋梁・飛び梁の交わる所（見積の本数と同じ） */
else if (topM && topM.L > 0){
if (ridgeLen > 1) g += tsukaOnSeg(fr, e1, e2, ridgeLen, tsukaW);
else g += postSq(fr, e1[0], e1[1], tsukaW, "fsTsuka");
}
var cn = [rp(R, b, 0, 0), rp(R, b, R.D, 0), rp(R, b, R.D, R.W), rp(R, b, 0, R.W)];
if (R.iri){ var hA = rp(R, b, R.ia, R.ia), hB = rp(R, b, R.ia, R.W - R.ia), hC = rp(R, b, R.D - R.ia, R.ia), hD = rp(R, b, R.D - R.ia, R.W - R.ia);
g += line(fr, cn[0], hA, "fsSumigi", "#111", 2) + line(fr, cn[3], hB, "fsSumigi", "#111", 2) + line(fr, cn[1], hC, "fsSumigi", "#111", 2) + line(fr, cn[2], hD, "fsSumigi", "#111", 2) + line(fr, hA, hB, "fsSumigi", "#111", 1.2) + line(fr, hC, hD, "fsSumigi", "#111", 1.2); }
else g += line(fr, cn[0], e1, "fsSumigi", "#111", 2) + line(fr, cn[3], e1, "fsSumigi", "#111", 2)
+ line(fr, cn[1], e2, "fsSumigi", "#111", 2) + line(fr, cn[2], e2, "fsSumigi", "#111", 2);
moyaLbl1208(candY1208, null);   /* CAD-1208：寄棟も、母屋の大きさの字は柱・束の□に重ねない */
} else {
/* 切妻・片流れ・棟違い：母屋は棟方向に通る線（roof の ms。同じ位置は1本にまとめる） */
var seen = {}, cand1208 = [];   /* CAD-1208：母屋の大きさの字は、柱・束の□と重ならない所を探して1回だけ書く（下の「母屋の字」） */
/* CAD-1208：母屋・棟木の線も、立体・見積・束と同じ KOYA985 の母屋の通りに描く。
   前は「家の端＋軒からの距離」で描いていて、片流れで低い側（軒）が逆の端にある家だと、母屋が逆の端から並んだ（確認の家：梁間 7,735 で 455 ずれ・棟木が軒の桁の上）。KOYA985 が無い時は今まで通り */
var ML1208 = null;
if (K985 && K985.mem && K985.mem.length){ ML1208 = []; var sn1208 = {};
  K985.mem.forEach(function(m){ var hz = Math.abs(m.a[1] - m.b[1]) < 2, vt = Math.abs(m.a[0] - m.b[0]) < 2; if (!hz && !vt) return;
    var ax = hz ? "y" : "x", cc = hz ? m.a[1] : m.a[0], k = ax + (Math.round(cc * 10) / 10);
    if (sn1208[k]){ if (m.top) sn1208[k].top = true; return; } sn1208[k] = {axis: ax, c: cc, top: !!m.top}; ML1208.push(sn1208[k]); }); }
if (!ML1208){ ML1208 = []; R.ms.forEach(function(m){ var xk = Math.round(m.x * 10) / 10; if (seen[xk]) return; seen[xk] = 1; ML1208.push({axis: R.spanY? "y": "x", c: R.spanY? b.y0 + m.x: b.x0 + m.x, top: !!m.top}); }); }
ML1208.forEach(function(m){
var axis = m.axis, c = m.c, gg = "", bestM = null;
lineSegs(axis, c).forEach(function(sg){
var a = axis === "y"? [sg[0], c]: [c, sg[0]], c2 = axis === "y"? [sg[1], c]: [c, sg[1]];
gg += mm1208(band(fr, a, c2, moyaW, m.top? "fsMuneSeg": "fsMoyaSeg"), [a[0], a[1], c2[0], c2[1]]);
gg += ctrLine393(fr, a, c2, m.top? "fsMuneCL": "fsMoyaCL");
if (!bestM || sg[1] - sg[0] > bestM[1] - bestM[0]) bestM = [a, c2];
cand1208.push({axis: axis, c: c, a: sg[0], b: sg[1], top: !!m.top});
});
g += "<g class=\"" + (m.top? "fsMune": "fsMoya") + "\">" + gg + "</g>";
});
/* 小屋束：母屋×（小屋梁＋両端）の交点。m.L>0 の母屋だけ（見積の tsuka と同じ） */
var rowsPos = [0].concat(beamPos, [R.D]);
if (K985) K985.tsuka.forEach(function(t){ if (KOYA985.lenOf(R, t) > 0) g += mm1208(postSq(fr, t.x, t.y, tsukaW, "fsTsuka"), [t.x, t.y]); else if (t.jika) g += jika1209(fr, t); });   /* CAD-1208：束は見積・立体と同じ KOYA985 から（L字の家で、家の外に束の印が出ていた） */
else R.ms.forEach(function(m){
if (!(m.L > 0)) return;
rowsPos.forEach(function(p){ var pt = rp(R, b, p, m.x); g += mm1208(postSq(fr, pt[0], pt[1], tsukaW, "fsTsuka"), pt);});
});
moyaLbl1208(cand1208, K985 ? null : (function(){ var o = []; R.ms.forEach(function(m){ rowsPos.forEach(function(p){ o.push(rp(R, b, p, m.x)); }); }); return o; })());
}
/* CAD-987（翔伍 12/08）：火打梁（外まわりの角ごと）・桁と母屋の継ぎ目（柱・束の真上）・小屋束の振れ止めと桁行筋交い（貫15×90）。見積・立体と同じ所から */
try { if (window.TSUGI987){
  TSUGI987.hiuchi(pts()).forEach(function(h){ g += band(fr, h.a, h.b, 90, "fsHiuchi987"); });
  var KJ987 = TSUGI987.keta(F); (F.runs || []).forEach(function(r, ri){ (KJ987[ri] || []).forEach(function(t){ var t2 = t + (t + 130 < r.L ? 130 : -130); g += TSUGI987.mark(fr, [r.ax + r.ux * t2, r.ay + r.uy * t2], [r.ux, r.uy], 105); }); });   /* 柱の上の継ぎ目：印は柱の□の横（重ならない様に） */
  if (K985){ var MJ987 = TSUGI987.moya(K985); K985.mem.forEach(function(m, i){ var dx = m.b[0] - m.a[0], dy = m.b[1] - m.a[1], L = Math.hypot(dx, dy); if (L < 1) return; (MJ987[i] && MJ987[i].kake ? [] : (MJ987[i] || [])).forEach(function(s){ var s2 = s + 120; g += TSUGI987.mark(fr, [m.a[0] + dx / L * s2, m.a[1] + dy / L * s2], [dx / L, dy / L], moyaW); }); });
    if (fsKind !== "moya"){ var BR987 = KOYA985.brace(K985, function(t){ return KOYA985.lenOf(R, t); }), OF987 = tsukaW / 2 + 40, off987 = function(a, b, o){ var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * o, ny = dx / L * o; return [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny]]; };
      var lf987 = null, ls987 = null;
      BR987.fure.forEach(function(f){ var q = off987(f.a, f.b, OF987); g += line(fr, q[0], q[1], "fsFure987", "#111", 0.7, "3 1.6"); if (!lf987 || f.L > lf987.L) lf987 = {a: q[0], b: q[1], L: f.L}; });
      BR987.suji.forEach(function(sj){ var q = off987([sj.ta.x, sj.ta.y], [sj.tb.x, sj.tb.y], -OF987); g += line(fr, q[0], q[1], "fsKgSuji987", "#111", 0.7, "1.2 1.2"); if (!ls987 || sj.g > ls987.g) ls987 = {a: q[0], b: q[1], g: sj.g}; });
      } }
} } catch(e){}
g += intBands(fr, "fsIntKeta", 105) + intBandLbl393(fr, "105×" + (intGirderH().hs || fmt(intGirderH().h)));
g += intPostsDraw(fr);
g += postsDraw(fr, F);
try { if (window.KOZO && KOZO.koyaLblOut) g += KOZO.koyaLblOut(fr);} catch(e){}   /* CAD-897：小屋梁の大きさの字（基本とちがう所だけ・梁の横） */
return g;
}

HB.__fsRender410 = function(kind){ var k0 = fsKind, c0 = chooser410; fsKind = kind; chooser410 = null; try { fsRender(); } finally { fsKind = k0; chooser410 = c0; } };   /* CAD-411：図面集から呼ぶ */
function fsRender(){
var svg = document.getElementById("pvSvg"); if (!svg) return;
var lg = document.getElementById("pvLegend");
if (!S.edges ||!S.edges.length){ svg.innerHTML = ""; if (lg) lg.textContent = "伏図：まだ図面がありません。"; return;}
var keep = null, fl0 = S.floors;
try {
try { flEnsure();} catch(e){}
if (S.fl && S.fl.length > 1){
keep = flSnap();
var target = (fsKind === "koya" || fsKind === "moya" || fsKind === "taru" || fsKind === "noji" || fsKind === "yuka2")? S.fl.length - 1: 0;   /* CAD-769：2階床伏図は2階の外形で描く */
if (target!== S.fi){ var snap = S.fl[target] && S.fl[target].snap; if (snap) flLoad(snap);}
}
var b = bbox();
var fsHasInt393 = false; try { fsHasInt393 = (fsKind === "kiso"? fsKisoLines406(): fsIntLines()).length > 0; } catch(e){}
var fsIntPosts393 = 0; try { fsIntPosts393 = intPostList().n; } catch(e){}
var lgRows393 = fsLegendRows393(fsHasInt393, fsIntPosts393);
if (fsKind === "moya") lgRows393 = lgRows393.filter(function(r){ return r.nm !== "小屋梁";});   /* CAD-413：母屋伏図は小屋梁を描かない */
if (fsKind === "yuka2"){ try { lgRows393 = KOZO.legendRows();} catch(e){ lgRows393 = [];} }   /* CAD-769 */
if (fsKind === "kiso"){ try { var lr775 = KOZO.kisoLegend(); if (lr775) lgRows393 = lr775;} catch(e){} }   /* CAD-775 */
if (fsKind === "yuka"){ try { var ly775 = KOZO.yukaLegend(); if (ly775) lgRows393 = ly775;} catch(e){} }
var tblH393 = (fsKind === "taru" || fsKind === "noji")? 3 * 13.5 + 10: (fsKind === "kana" || fsKind === "kana2")? 12 * 13.5 + 10: (fsKind === "taiku" || fsKind === "taiku2")? 11 * 13.5 + 10: lgRows393.length? (lgRows393.length + 1) * 13.5 + 10: 0;
var fr = {W: 360, mL: 94, mT: 94, s: 0, H: 0, P: null};
/* CAD-1217：垂木伏図・野地板割付図は、屋根が外壁の線より下へ出る分（軒の出・ケラバの出）だけ、凡例を下げる。前は、凡例が屋根の下の端に重なっていた */
var ovB1217 = (fsKind === "taru" || fsKind === "noji")? Math.max(+S.noki || 0, +S.keraba || 0): 0;
fr.s = Math.min((fr.W - fr.mL - 42) / b.w, (470 - fr.mT - 38 - tblH393) / (b.h + ovB1217));
fr.H = Math.round(fr.mT + (b.h + ovB1217) * fr.s + 38 + tblH393);
try { var kf915 = (fsKind === "kiso" && sheetMode410 && window.KOZO && KOZO.kisoFrame) ? KOZO.kisoFrame(b, tblH393, sheetArea410, !!(lgRows393 && lgRows393.wide906)) : null; if (kf915){ fr.W = kf915.W; fr.s = kf915.s; fr.H = kf915.H; fr.k915 = kf915; } } catch(e){}   /* CAD-915（Fable）：基礎伏図・基礎配筋図は、紙に入る家は 1/50（アンカーの寸法を1本ずつ書く）。凡例は図の右 */
fr.P = function(q){ return [fr.mL + (q[0] - b.x0) * fr.s, fr.mT + (q[1] - b.y0) * fr.s];};
var R = roof();
var title = fsKind === "yuka2"? "2階床伏図": fsKind === "kiso"? (window.__hk906 ? "基礎配筋図" : "基礎伏図"): fsKind === "yuka"? (R.two? "1階床伏図": "床伏図"): fsKind === "taiku"? (R.two? "1階耐力壁図": "耐力壁図"): fsKind === "taiku2"? "2階耐力壁図": fsKind === "kana"? (R.two? "1階金物図": "金物図"): fsKind === "kana2"? "2階金物図": fsKind === "moya"? "母屋伏図": fsKind === "taru"? "垂木伏図": fsKind === "noji"? "野地板割付図": "小屋伏図";
var g = fsHead(fr, b, title), legend = "";
var H775 = {band: band, line: line, r2: r2, outline: outline, outlineLbl393: outlineLbl393, hdMarks409: hdMarks409, bunMk: bunMk, postsDraw: postsDraw, intPostsDraw: intPostsDraw, partRef: partRef, sizeLbl393: sizeLbl393};   /* CAD-775（Fable）：基礎伏図・1階床伏図は骨組みの正本（KOZO）が描く。描けない家は今まで通り */
var hasInt349 = false; try { hasInt349 = fsIntLines().length > 0; } catch(e){} /* CAD-349：内部の線を描くかどうか（描画と同じ fsIntLines が正本） */
var geyaNote = (S.geya && S.geya.length)? "下屋の分は描いていません。": "";
if (fsKind === "taiku2" && !R.two) fsKind = "taiku";
if (fsKind === "kana2" && !R.two) fsKind = "kana";
try { var k2b = document.querySelector("[data-fs=\"kana2\"]"); if (k2b) k2b.style.display = R.two? "": "none";} catch(e){}
try { var t2b = document.querySelector("[data-fs=\"taiku2\"]"); if (t2b) t2b.style.display = R.two? "": "none";} catch(e){}
if (fsKind === "yuka2"){ /* CAD-769（Fable）：2階床伏図。梁の線・大きさは骨組みの正本（KOZO） */
var k769 = {g: "", legend: ""}; try { k769 = KOZO.fs2(fr, b, {band: band, line: line, r2: r2});} catch(e){} g += k769.g; legend = k769.legend;
} else if (fsKind === "moya"){
g += fsMoya413(fr, b);
legend = "母屋伏図：母屋・棟木・小屋束・隅木・桁は見積と同じ位置と本数です（小屋梁は小屋伏図）。" + jikaNote1209();
} else if (fsKind === "taru"){
g += fsTaru413(fr, b);
legend = "垂木伏図：軒の出・ケラバまで含めた屋根の形に、垂木（45×60 @" + fmt(+S.taruP || 455) + "）を描いています。点線は外壁の線。";
} else if (fsKind === "noji"){
g += fsNoji413(fr, b);
legend = "野地板割付図：構造用合板12mm（910×1820）を軒先から張り、段ごとに910ずらします。線は合板の継ぎ目。";
} else if (fsKind === "kana" || fsKind === "kana2"){
g += fsKana411(fr, b, fsKind === "kana2"? 2: 1);
legend = "金物図：柱頭・柱脚の金物はN値計算（告示1460号）による。記号の無い柱は (い) かすがい。◎はホールダウン（1階は基礎へアンカーM16）。筋交いの位置は耐力壁図による。";
} else if (fsKind === "taiku" || fsKind === "taiku2"){
g += fsTaiku409(fr, b, fsKind === "taiku2"? 2: 1);
legend = "耐力壁図：筋交い・面材の位置です（見積の本数と同じ）。壁をタップすると なし→片筋交い→たすき→面材→自動 の順に変わります。赤い点線は四分割法の1/4の線です。";
} else if (fsKind === "kiso"){
var kk775 = null; try { kk775 = (window.KOZO && KOZO.fsKiso)? KOZO.fsKiso(fr, b, H775): null;} catch(e){ kk775 = null;}
g += kk775? kk775.g: fsKiso(fr, b);
legend = S.kisoNew
? "基礎伏図：立ち上がりは見積と同じ線です（幅150）。" + (hasInt349 ? "真ん中を通る立ち上がりは、内部の桁の下の線です（見積の「内部の基礎」）。" : "") + "人通口とアンカーボルトは、見積で数えていないので描いていません。" + geyaNote
: "基礎伏図：この家は基礎の新設が無いので、立ち上がりは描いていません。";
if (kk775) legend = kk775.legend + geyaNote;
} else if (fsKind === "yuka"){
var ky775 = null; try { ky775 = (window.KOZO && KOZO.fsYuka)? KOZO.fsYuka(fr, b, H775): null;} catch(e){ ky775 = null;}
g += ky775? ky775.g: fsYuka(fr, b);
var wood = S.floor!== "doma" && S.floor!== "oki";
legend =!wood
? "床伏図：この家は床が土間なので、床組（大引など）はありません。土台と柱だけ描いています。"
: (S.floorKoho === "neda"
? "床伏図：土台・大引・根太・柱は見積と同じ位置と本数です。間柱は伏図には描きません（実物の伏図の形です）。" + geyaNote
: "床伏図：土台・大引・小つなぎ・鋼製束・柱は見積と同じ位置と本数です。間柱は伏図には描きません（実物の伏図の形です）。" + geyaNote);
if (ky775) legend = ky775.legend + geyaNote;
} else {
g += fsKoya(fr, b);
legend = "小屋伏図：桁・小屋梁・母屋・棟木・小屋束" + (hasInt349 ? "・内部の桁" : "") + "は見積と同じ位置と本数です。" + (hasInt349 ? "真ん中を通るのが内部の桁です。" : "")
+ (R.two? "2階の小屋組です。": "")
+ (S.roof === "yose"? "寄棟の母屋は内側の矩形に、隅木は四隅から棟の端へ描いています。": "") + jikaNote1209() + geyaNote;
}
if (fsKind === "yuka" || fsKind === "koya") g += chooserSvg410(fr); else chooser410 = null;
g += fsKind === "taru"? fsLegendSvg393([{sw: "line", nm: "垂木 @" + fmt(+S.taruP || 455), sz: "45×60・" + fsTaruCnt413 + "本"}, {sw: "band", nm: "棟・隅木", sz: "太線"}], fr.mT + (b.h + ovB1217) * fr.s + 12): fsKind === "noji"? fsLegendSvg393([{sw: "line", nm: "合板の継ぎ目", sz: "3×6・約" + fsNojiCnt413 + "枚"}, {sw: "band", nm: "棟・隅木", sz: "太線"}], fr.mT + (b.h + ovB1217) * fr.s + 12): (fsKind === "kana" || fsKind === "kana2")? fsKanaTbl411(fr.mT + b.h * fr.s + 12, fsKind === "kana2"? 2: 1): (fsKind === "taiku" || fsKind === "taiku2")? fsTaikuTbl409(fr.mT + b.h * fr.s + 12, fsKind === "taiku2"? 2: 1): (fr.k915 ? "<g class=\"fsLegendAt915\" transform=\"translate(" + fr.k915.lx + " 0)\">" + fsLegendSvg393(lgRows393, fr.k915.ly) + "</g>" : fsLegendSvg393(lgRows393, fr.mT + b.h * fr.s + 12));
svg.setAttribute("viewBox", "0 0 " + fr.W + " " + fr.H);
svg.innerHTML = g;
sheetFinish409(svg);
taikuTapInit409(svg);
if (lg) lg.textContent = legend;
} finally {
if (keep){ try { flLoad(keep);} catch(e){} S.floors = fl0;}
}
}

function segBtns(){
var seg = document.getElementById("pvSeg");
return seg? Array.prototype.slice.call(seg.querySelectorAll("[data-pv]")): [];
}
function fsSet(on){
var st = document.getElementById("st6"); if (!st) return;
fsOn =!!on;
st.classList.toggle("fsOn", fsOn);
if (fsOn){
st.classList.add("pvOn");
segBtns().forEach(function(btn){ btn.setAttribute("aria-pressed", String(btn.dataset.pv === "fuse"));});
fsRender();
}
}
function fsOff(full){
fsOn = false;
var st = document.getElementById("st6"); if (!st) return;
st.classList.remove("fsOn");
if (full){
st.classList.remove("pvOn");
segBtns().forEach(function(btn){ btn.setAttribute("aria-pressed", String(btn.dataset.pv === "iso"));});
}
}
function fsSegInit(){
var bar = document.getElementById("pvBar");
if (!bar || document.getElementById("fsSeg")) return;
var seg = document.createElement("div");
seg.className = "seg"; seg.id = "fsSeg"; seg.style.margin = "0 0 6px";
seg.innerHTML = "<button data-fs=\"kiso\" type=\"button\" aria-pressed=\"true\">基礎伏図</button><button data-fs=\"yuka\" type=\"button\" aria-pressed=\"false\">床伏図</button><button data-fs=\"koya\" type=\"button\" aria-pressed=\"false\">小屋伏図</button><button data-fs=\"taiku\" type=\"button\" aria-pressed=\"false\">耐力壁</button><button data-fs=\"taiku2\" type=\"button\" aria-pressed=\"false\" style=\"display:none\">耐力壁2F</button><button data-fs=\"moya\" type=\"button\" aria-pressed=\"false\">母屋</button><button data-fs=\"taru\" type=\"button\" aria-pressed=\"false\">垂木</button><button data-fs=\"noji\" type=\"button\" aria-pressed=\"false\">野地板</button><button data-fs=\"kana\" type=\"button\" aria-pressed=\"false\">金物</button><button data-fs=\"kana2\" type=\"button\" aria-pressed=\"false\" style=\"display:none\">金物2F</button>";
bar.insertBefore(seg, bar.firstChild);
seg.querySelectorAll("[data-fs]").forEach(function(btn){
btn.addEventListener("click", function(){
fsKind = btn.dataset.fs;
seg.querySelectorAll("[data-fs]").forEach(function(x){ x.setAttribute("aria-pressed", String(x === btn));});
if (fsOn) fsRender();
});
});
}
function fsInit(){
fsSegInit();
var seg = document.getElementById("pvSeg");
if (!seg || document.getElementById("fsBtn347")) return;
var b = document.createElement("button");
b.type = "button"; b.id = "fsBtn347"; b.dataset.pv = "fuse"; /* CAD-349：id は fsBtn347。素の fsBtn は間取り画面の全画面ボタンが使用中で、衝突すると作成済みと誤判定して伏図ボタンが永遠に作られなかった（CAD-347〜348 の不具合） */ b.textContent = "伏図";
b.setAttribute("aria-pressed", "false"); b.style.display = "none";
seg.appendChild(b);
b.addEventListener("click", function(){
if (fsOn) fsOff(true);
else { if (S.mode!== "zo") return; fsSet(true);}
});
seg.addEventListener("click", function(e){
var t = e.target && e.target.closest? e.target.closest("[data-pv]"): null;
if (t && t.dataset.pv!== "fuse" && fsOn) fsOff(false);
}, true);
}
fsInit();
/* 完成図が描き直されるたび、伏図モードなら伏図も今のデータで描き直す */
HB.__isoPost63 = function(){ try { if (fsOn) fsRender();} catch(e){}};
setInterval(function(){
try {
fsInit();
var b = document.getElementById("fsBtn347");
if (b){
var zo = S.mode === "zo";
b.style.display = "none";   /* CAD-477：伏図は図面集に入っているため、完成図のバーには出さない（本人の指示 2026-11-21） */
if (!zo && fsOn) fsOff(true);
if (b.getAttribute("aria-pressed")!== String(fsOn)) b.setAttribute("aria-pressed", String(fsOn));
}
var st = document.getElementById("st6");
if (fsOn && st &&!st.classList.contains("pvOn")) fsOff(false);
} catch(e){}
}, 600);
HB.__fs347 = { on: function(){ return fsOn;}, render: fsRender, set: fsSet};
})();
