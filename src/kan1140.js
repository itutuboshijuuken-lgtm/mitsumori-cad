// @block kan1140
/* ===== CAD-1141：間接照明の造作（Opus 12/15）=====
   翔伍 12/15「間接照明の造作パターンもつくらないとね。天井壁床」
   　　　　　「深さと、ライトの種類と、置く場所で、ライトの照らしぐあいが変わる様子がわかるやつ」
   　　　　　「それを動かして調整できる様にして、それを立体図でも夜にしてこんな感じってわかりやすく、壁の高さ変えたり、懐かえたり、ライト自体の置く場所変えたりで。照らし方かわるやん？それをイメージできるように本格的に」
   ・形（7つ）：天井＝折り上げ（下がり天井のコーブ）・窓の上の箱／壁＝天井際の幕板・壁の途中の棚／床＝足元の幕板・段差の下・浮かせ家具
     （壁際の溝・ニッチは、立体の天井・壁に穴をあける仕組みが要るので次の回）
   ・記録：S.kan1140（階ごと＝FLOOR_KEYS）＝[{id, ty, room, wall, side, s0, s1, A, B, n, v:{寸法}, led, lm, k, dim, fin, on, cat}]
     壁（wall の id・面の側 side・壁の上の範囲 s0〜s1）で持つ。壁が動いても付いて行く。壁が無くなった時は A・B・n（平面図の mm）で描く
   ・置き方：平面図［置く］→照明→間接照明→付けたい壁をタップ／立体で壁・天井・床をタップ→帯の［間接照明］。形を選ぶと壁の端から端まで付く
   ・決め方：帯の断面の絵（12/15 の試作と同じ計算）と数字。立体は自動で夜になり、照らし方がその場で変わる
   ・光の計算（目安）：LED を線の光として、断面の中で光が当たる所・幕板でさえぎられる所・遠くほど弱い（1/距離）・斜めに当たるほど弱い、を出す。
     立体（parts/448_s448/16y）は、この計算を天井・壁・床・造作の面に「光の膜」として貼る。跳ね返りは部屋ぜんたいのほのかな明るさで足す
   ・見積：■ 間接照明（造作の手間・材料・幕板の仕上げ・LED・電源・取付・配線・調光）。電気の配線（el1109）とは別の行（二重にしない）
   ・LED の品：じゅうちゃんのカタログ（data 枝 group "間接照明"・指示 jyuu/指示/1215-間接照明のLED.md）が届いたら選べる。今は仮の3種類
   口：KAN1140.placeAt(p)（平面図）・from3d(h, pt)（立体の帯）・open(id, "3d"|"plan")・runs()（立体が読む）・plan(g)（平面図の記号）・put(C)（見積） */
(function(){
"use strict";
if (window.KAN1140) return;
try { if (typeof FLOOR_KEYS !== "undefined" && FLOOR_KEYS.indexOf("kan1140") < 0) FLOOR_KEYS.push("kan1140"); } catch(e){}

/* ---------- 形と寸法（[鍵, 名前, 最小, 最大（数か関数）, 刻み, はじめ]）---------- */
var TY = {
  cove: { n: "折り上げ（下がり天井）", w: "ceil", d: "下がり天井の上にLED。天井を照らす", day: 3, mat: 3500 },
  curt: { n: "窓の上の箱", w: "ceil", d: "窓の上の箱にLED。天井を照らす", day: 4, mat: 2200 },
  corn: { n: "天井際の幕板", w: "wall", d: "天井際の幕板の裏にLED。壁を照らす", day: 6, mat: 1500 },
  bal: { n: "壁の途中の棚", w: "wall", d: "壁の途中の幕板の裏にLED。上と下を照らす", day: 6, mat: 1500 },
  foot: { n: "足元の幕板", w: "floor", d: "足元の箱の下にLED。床を照らす", day: 6, mat: 1500 },
  step: { n: "段差の下", w: "floor", d: "段（小上がり）の鼻先の下にLED。床を照らす", day: 2, mat: 6000 },
  flt: { n: "浮かせ家具の下", w: "floor", d: "浮かせた家具の下にLED。床と壁を照らす", day: 8, mat: 800 }
};
var ORDER = ["cove", "curt", "corn", "bal", "foot", "step", "flt"];
var PS = {
  cove: [["D", "懐（LEDから上の天井まで）", 50, function(v, ch){ return Math.min(400, ch - 1400); }, 10, 250], ["B", "幕板の高さ", 0, function(v){ return v.D - 20; }, 5, 30],
    ["p", "LEDの位置（幕板から奥へ）", 20, function(v){ return Math.min(300, v.W - 100) - 30; }, 10, 100], ["t", "LEDの向き（部屋側へ傾ける）", 0, 60, 5, 30], ["W", "下がり天井の幅（壁から）", 400, 1500, 50, 600]],
  curt: [["G", "懐（天井までのすき間）", 50, 400, 10, 200], ["B", "幕板の高さ", 40, 250, 10, 100], ["D", "箱の奥行き（壁から幕板）", 100, 300, 10, 150],
    ["p", "LEDの位置（壁から）", 10, function(v){ return v.D - 20; }, 5, 80], ["t", "LEDの向き（部屋側へ傾ける）", 0, 45, 5, 10]],
  corn: [["D", "懐（壁から幕板まで）", 50, 400, 10, 250], ["B", "幕板の高さ", 30, 300, 10, 150], ["p", "LEDの位置（壁から）", 10, function(v){ return v.D - 25; }, 5, 180], ["t", "LEDの向き（壁側へ傾ける）", 0, 45, 5, 10]],
  bal: [["h", "高さ（床から幕板の真ん中）", 900, function(v, ch){ return ch - v.B / 2 - 60; }, 10, 1900], ["D", "懐（壁から幕板まで）", 60, 300, 10, 120], ["B", "幕板の高さ", 60, 300, 10, 150],
    ["p", "LEDの位置（壁から）", 10, function(v){ return v.D - 20; }, 5, 30], ["t", "LEDの向き（上が0°・部屋側へ）", 0, 180, 5, 30]],
  foot: [["H", "高さ（床から箱の上）", 150, 900, 10, 300], ["D", "懐（壁から幕板まで）", 60, 300, 10, 120], ["B", "幕板の高さ", 20, function(v){ return v.H - 48; }, 5, 60],
    ["p", "LEDの位置（壁から）", 10, function(v){ return v.D - 20; }, 5, 40], ["t", "LEDの向き（部屋側へ傾ける）", 0, 45, 5, 15]],
  step: [["H", "段の高さ", 150, 500, 10, 350], ["W", "段の奥行き（壁から）", 400, function(v, ch, dp){ return Math.max(500, Math.min(2400, dp - 300)); }, 50, 900], ["D", "懐（蹴込みの引っ込み）", 60, 300, 10, 120],
    ["B", "幕板の高さ（鼻先の下がり）", 0, function(v){ return v.H - 70; }, 5, 40], ["p", "LEDの位置（幕板から奥へ）", 10, function(v){ return v.D - 30; }, 10, 40], ["t", "LEDの向き（部屋側へ傾ける）", 0, 45, 5, 15]],
  flt: [["H", "家具の下の高さ（床から）", 100, 600, 10, 250], ["C", "家具の高さ", 200, 900, 10, 450], ["D", "家具の奥行き", 250, 650, 10, 450],
    ["p", "LEDの位置（家具の前から奥へ）", 20, function(v){ return v.D - 20; }, 10, 60], ["t", "LEDの向き（部屋側へ傾ける）", 0, 45, 5, 0]]
};
/* LED（仮の3種類）：m＝光の広がりの強さ（cos の何乗）。値段は 12/15 に調べた目安（マックスレイ IN-D テープ 1m 6,500円 など） */
var LT = { tape: { n: "テープ（広い・約120°）", s: "テープライト", m: 1, key: "kanL1140tape" }, line: { n: "ライン（ふつう・約75°）", s: "ライン照明", m: 3, key: "kanL1140line" }, narrow: { n: "狭角（遠くへ・約40°）", s: "狭角ライン", m: 10, key: "kanL1140narrow" } };
var LM = [[400, "ひかえめ"], [800, "ふつう"], [1200, "明るい"]];
var KC = [[2700, "電球色", "#FFA858", [255, 168, 88]], [3500, "温白色", "#FFCC94", [255, 204, 148]], [5000, "昼白色", "#F2F4FF", [232, 240, 255]]];
var FIN = { c: ["クロス巻き（白）", "#F3F1EC", .85, "kanF1140c"], w: ["化粧板（木目）", "#B08356", .45, "kanF1140w"], b: ["黒", "#2B2B2B", .06, "kanF1140b"] };
var DAY = 25000;
try { WORK.push(
  ["kanT1140cove", "間接照明 造作の手間 折り上げ・下がり天井（大工）（仮）", "円/m", 0, Math.round(DAY / TY.cove.day)],
  ["kanT1140curt", "間接照明 造作の手間 窓の上の箱（大工）（仮）", "円/m", 0, Math.round(DAY / TY.curt.day)],
  ["kanT1140corn", "間接照明 造作の手間 天井際の幕板（大工）（仮）", "円/m", 0, Math.round(DAY / TY.corn.day)],
  ["kanT1140bal", "間接照明 造作の手間 壁の途中の棚（大工）（仮）", "円/m", 0, Math.round(DAY / TY.bal.day)],
  ["kanT1140foot", "間接照明 造作の手間 足元の幕板（大工）（仮）", "円/m", 0, Math.round(DAY / TY.foot.day)],
  ["kanT1140step", "間接照明 造作の手間 段差（小上がり）（大工）（仮）", "円/m", 0, Math.round(DAY / TY.step.day)],
  ["kanT1140flt", "間接照明 造作の手間 浮かせ家具の下のLEDの溝（大工）（仮）", "円/m", 0, Math.round(DAY / TY.flt.day)],
  ["kanM1140cove", "間接照明 造作の材料（下地・ボード・幕板）折り上げ（仮）", "円/m", 0, TY.cove.mat],
  ["kanM1140curt", "間接照明 造作の材料（下地・幕板）窓の上の箱（仮）", "円/m", 0, TY.curt.mat],
  ["kanM1140corn", "間接照明 造作の材料（下地・幕板）天井際の幕板（仮）", "円/m", 0, TY.corn.mat],
  ["kanM1140bal", "間接照明 造作の材料（下地・幕板）壁の途中の棚（仮）", "円/m", 0, TY.bal.mat],
  ["kanM1140foot", "間接照明 造作の材料（下地・幕板）足元の幕板（仮）", "円/m", 0, TY.foot.mat],
  ["kanM1140step", "間接照明 造作の材料（床組・合板・框）段差（仮）", "円/m", 0, TY.step.mat],
  ["kanM1140flt", "間接照明 造作の材料（LEDの溝・見切り）浮かせ家具の下（仮）", "円/m", 0, TY.flt.mat],
  ["kanF1140c", "間接照明 幕板の仕上げ クロス巻き（仮）", "円/m", 0, 1500],
  ["kanF1140w", "間接照明 幕板の仕上げ 化粧板（木目）（仮）", "円/m", 0, 3000],
  ["kanF1140b", "間接照明 幕板の仕上げ 黒（塗装）（仮）", "円/m", 0, 2500],
  ["kanL1140tape", "間接照明 LED テープライト（仮）", "円/m", 0, 6500],
  ["kanL1140line", "間接照明 LED ライン照明（仮）", "円/m", 0, 18000],
  ["kanL1140narrow", "間接照明 LED 狭角ライン（仮）", "円/m", 0, 22000],
  ["kanP1140", "間接照明 電源（直流電源装置）（仮）", "円/台", 0, 15000],
  ["kanE1140", "電気 間接照明 取付・結線（仮）", "円/か所", 0, 5000],
  ["kanW1140", "電気 間接照明への配線 VVF1.6-2C（仮）", "円/m", 0, 400],
  ["kanD1140", "電気 間接照明の調光スイッチ（仮）", "円/か所", 0, 9000]
); } catch(e){}

/* ---------- 小物 ---------- */
(function(){ if (document.getElementById("kan1140css")) return; var c = document.createElement("style"); c.id = "kan1140css";
  var on = "{background-color:#EEF4FC!important;border-color:#2563B0!important;color:#2563B0!important}", hl = "{border-color:#2563B0!important}", ny = "{background-color:#F5C518!important;border-color:#E0A800!important;color:#1a1a1a!important}";
  var Q = function(a){ return ["#rittaiRoot #kan1140panel", "#rittaiRoot #kan1140pick", "html body #kan1140sheet"].map(function(p){ return p + " button" + a; }).join(","); };   /* 白の見た目（body.simple822 #rittaiRoot button の !important）より強く */
  c.textContent = Q("[data-on='1']") + on + Q("[data-hl='1']") + hl + "html body #rittaiRoot button[data-kan1140='on']" + ny;
  document.head.appendChild(c); })();
function arr(a){ return Array.isArray(a) ? a : []; }
function fin(v){ return typeof v === "number" && isFinite(v); }
function cl(v, a, b){ return v < a ? a : v > b ? b : v; }
function say(t){ try { toast(t); } catch(e){} }
function mk(tag, css, txt){ var d = document.createElement(tag); if (css) d.style.cssText = css; if (txt != null) d.textContent = txt; return d; }
function yen(n){ return Math.round(n).toLocaleString("ja-JP"); }
function mado(){ try { return (window.MADO && MADO.read) ? MADO.read() : null; } catch(e){ return null; } }
function rit(){ var r = window.RITTAI; return (r && r.isOpen && r.isOpen()) ? r : null; }
function list(){ try { if (!Array.isArray(S.kan1140)) S.kan1140 = []; return S.kan1140; } catch(e){ return []; } }
function byId(id){ return list().filter(function(r){ return r && r.id === id; })[0] || null; }
function undo(){ try { if (typeof pushUndo === "function") pushUndo(); if (typeof undoUi === "function") undoUi(); } catch(e){} }   /* undoUi：［戻す］を押せるように */
var svT = 0;
function saveSoon(){ clearTimeout(svT); svT = setTimeout(function(){ try { save(); } catch(e){} }, 400); }
function redraw(){ try { if (window.ZUMEN && ZUMEN.redraw) ZUMEN.redraw(); } catch(e){} }
function inPoly(x, y, P){ var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++){ var a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function areaM2(P){ var s = 0; for (var i = 0, j = P.length - 1; i < P.length; j = i++) s += (P[j][0] + P[i][0]) * (P[j][1] - P[i][1]); return Math.abs(s) / 2 / 1e6; }
function kOf(rec){ return KC.filter(function(c){ return c[0] === rec.k; })[0] || KC[0]; }
function lmOf(rec){ var c = rec.cat; if (c){ if (c.lmPerM > 0) return c.lmPerM; if (c.lm > 0 && c.len > 0) return c.lm / c.len * 1000; } return rec.lm > 0 ? rec.lm : 800; }
function mOf(rec){ var c = rec.cat; if (c && c.deg > 5 && c.deg < 175){ var h = Math.cos(c.deg / 2 * Math.PI / 180); return cl(Math.log(.5) / Math.log(h), .6, 30); } return (LT[rec.led] || LT.tape).m; }
function finOf(rec){ return FIN[rec.fin] || FIN.c; }

/* ---------- 寸法をおさめる（形がこわれない範囲） ---------- */
function mx(q, v, ch, dp){ return typeof q[3] === "function" ? q[3](v, ch, dp) : q[3]; }
function snapK(rec, ks){ var L = PS[rec.ty] || []; ks.forEach(function(k){ var q = L.filter(function(x){ return x[0] === k; })[0], st = q ? q[4] : 1; if (st > 1 && fin(rec.v[k])) rec.v[k] = Math.round(rec.v[k] / st) * st; }); }   /* CAD-1144：指で動かした寸法は、数字の刻み（10mm など）にそろえる＝きれいな数字 */
function clampV(rec, ch, dp){
  var v = rec.v || (rec.v = {}), L = PS[rec.ty] || [];
  L.forEach(function(q){ if (!fin(v[q[0]])) v[q[0]] = q[5]; });
  for (var k = 0; k < 2; k++) L.forEach(function(q){ var hi = mx(q, v, ch, dp); v[q[0]] = Math.round(cl(v[q[0]], q[2], Math.max(q[2], hi))); });
  if (rec.ty === "step") v.W = Math.max(v.W, v.D + 100);
  return v;
}

/* ---------- 断面の形（壁の面＝X 0、部屋は X＋、床＝Y 0、天井＝ch。dp＝向かいの壁まで） ---------- */
function geo(rec, ch, dp){
  var v = rec.v, S0 = [], P = [], G = { S: S0, P: P, ty: rec.ty, ch: ch, dp: dp }, r = (+v.t || 0) * Math.PI / 180, sn = Math.sin(r), cs = Math.cos(r);
  var Z = function(x0, y0, x1, y1, nx, ny, role, m){ if (Math.hypot(x1 - x0, y1 - y0) > .5) S0.push({ a: [x0, y0], b: [x1, y1], n: [nx, ny], role: role, m: !!m }); };
  var D, B, W, x, y0, y1;
  if (rec.ty === "cove"){
    W = v.W; var Lp = Math.min(300, W - 100), Xb = W - Lp, Yt = ch - v.D, Ys = Yt - 60; B = v.B;
    P.push([[0, Ys], [W, Ys], [W, Yt + B], [W - 20, Yt + B], [W - 20, Yt], [Xb, Yt], [Xb, ch], [0, ch]]);
    Z(Xb, ch, dp, ch, 0, -1, "ceil", 1); Z(Xb, Yt, Xb, ch, 1, 0, "zo"); Z(Xb, Yt, W - 20, Yt, 0, 1, "zo"); Z(W - 20, Yt, W - 20, Yt + B, -1, 0, "zo"); Z(W - 20, Yt + B, W, Yt + B, 0, 1, "zo");
    Z(W, Ys, W, Yt + B, 1, 0, "zo"); Z(0, Ys, W, Ys, 0, -1, "zo"); Z(0, 0, 0, Ys, 1, 0, "wall"); Z(0, 0, dp, 0, 0, 1, "floor"); Z(dp, 0, dp, ch, -1, 0, "far");
    G.L = { x: W - 20 - v.p, y: Yt + 8, ax: sn, ay: cs }; G.ms = function(x){ return x >= W ? x - W : -1; };
    G.vw = { x0: -80, x1: W + 260, y0: Ys - 120, y1: ch + 60 }; G.top = true; G.foot = W;
  } else if (rec.ty === "curt"){
    D = v.D; B = v.B; var Yb = ch - v.G - B;
    P.push([[0, Yb - 18], [D + 20, Yb - 18], [D + 20, Yb + B], [D, Yb + B], [D, Yb], [0, Yb]]);
    Z(0, Yb, 0, ch, 1, 0, "wall"); Z(0, Yb, D, Yb, 0, 1, "zo"); Z(D, Yb, D, Yb + B, -1, 0, "zo"); Z(D, Yb + B, D + 20, Yb + B, 0, 1, "zo"); Z(D + 20, Yb - 18, D + 20, Yb + B, 1, 0, "zo");
    Z(0, Yb - 18, D + 20, Yb - 18, 0, -1, "zo"); Z(0, 0, 0, Yb - 18, 1, 0, "wall"); Z(0, ch, dp, ch, 0, -1, "ceil", 1); Z(0, 0, dp, 0, 0, 1, "floor"); Z(dp, 0, dp, ch, -1, 0, "far");
    G.L = { x: v.p, y: Yb + 8, ax: sn, ay: cs }; G.ms = function(x){ return x >= D + 20 ? x - D - 20 : -1; };
    G.vw = { x0: -80, x1: D + 320, y0: Yb - 140, y1: ch + 60 }; G.top = true; G.foot = D + 20;
  } else if (rec.ty === "corn"){
    D = v.D; B = v.B;
    P.push([[D, ch - B], [D + 20, ch - B], [D + 20, ch], [D, ch]]);
    Z(0, 0, 0, ch, 1, 0, "wall", 1); Z(0, ch, D, ch, 0, -1, "ceil"); Z(D, ch - B, D, ch, -1, 0, "zo"); Z(D, ch - B, D + 20, ch - B, 0, -1, "zo"); Z(D + 20, ch - B, D + 20, ch, 1, 0, "zo");
    Z(D + 20, ch, dp, ch, 0, -1, "ceil"); Z(0, 0, dp, 0, 0, 1, "floor"); Z(dp, 0, dp, ch, -1, 0, "far");
    G.L = { x: v.p, y: ch - 12, ax: -sn, ay: -cs }; G.ms = function(x, y){ return y <= ch - B ? ch - B - y : -1; };
    G.vw = { x0: -60, x1: D + 240, y0: ch - B - 280, y1: ch + 60 }; G.top = true; G.foot = D + 20;
  } else if (rec.ty === "bal"){
    D = v.D; B = v.B; y0 = v.h - B / 2; y1 = v.h + B / 2;
    P.push([[D, y0], [D + 20, y0], [D + 20, y1], [D, y1]]);
    Z(0, 0, 0, ch, 1, 0, "wall", 1); Z(D, y0, D, y1, -1, 0, "zo"); Z(D, y1, D + 20, y1, 0, 1, "zo"); Z(D, y0, D + 20, y0, 0, -1, "zo"); Z(D + 20, y0, D + 20, y1, 1, 0, "zo");
    Z(0, ch, dp, ch, 0, -1, "ceil"); Z(0, 0, dp, 0, 0, 1, "floor"); Z(dp, 0, dp, ch, -1, 0, "far");
    G.L = { x: v.p, y: v.h, ax: sn, ay: cs }; G.ms = function(x, y){ return y > y1 ? y - y1 : y < y0 ? y0 - y : -1; };
    G.vw = { x0: -60, x1: D + 280, y0: y0 - 320, y1: y1 + 320 }; G.top = false; G.foot = D + 20;
  } else if (rec.ty === "foot"){
    D = v.D; B = v.B; var Ht = v.H, yb = Ht - 18;
    P.push([[0, yb], [D, yb], [D, yb - B], [D + 20, yb - B], [D + 20, Ht], [0, Ht]]);
    Z(0, 0, 0, yb, 1, 0, "wall"); Z(0, yb, D, yb, 0, -1, "zo"); Z(D, yb - B, D, yb, -1, 0, "zo"); Z(D, yb - B, D + 20, yb - B, 0, -1, "zo"); Z(D + 20, yb - B, D + 20, Ht, 1, 0, "zo");
    Z(0, Ht, D + 20, Ht, 0, 1, "zo"); Z(0, Ht, 0, ch, 1, 0, "wall"); Z(0, 0, dp, 0, 0, 1, "floor", 1); Z(0, ch, dp, ch, 0, -1, "ceil"); Z(dp, 0, dp, ch, -1, 0, "far");
    G.L = { x: v.p, y: yb - 8, ax: sn, ay: -cs }; G.ms = function(x){ return x >= D + 20 ? x - D - 20 : -1; };
    G.vw = { x0: -60, x1: D + 460, y0: -40, y1: Ht + 140 }; G.top = false; G.foot = D + 20;
  } else if (rec.ty === "step"){
    var Sh = v.H, u = Sh - 30; W = v.W; D = v.D; B = v.B;
    P.push([[0, 0], [W - D, 0], [W - D, u], [W - 20, u], [W - 20, u - B], [W, u - B], [W, Sh], [0, Sh]]);
    Z(W - D, 0, dp, 0, 0, 1, "floor", 1); Z(W - D, 0, W - D, u, 1, 0, "zo"); Z(W - D, u, W - 20, u, 0, -1, "zo"); Z(W - 20, u - B, W - 20, u, -1, 0, "zo"); Z(W - 20, u - B, W, u - B, 0, -1, "zo");
    Z(W, u - B, W, Sh, 1, 0, "zo"); Z(0, Sh, W, Sh, 0, 1, "zo"); Z(0, Sh, 0, ch, 1, 0, "wall"); Z(0, ch, dp, ch, 0, -1, "ceil"); Z(dp, 0, dp, ch, -1, 0, "far");
    G.L = { x: W - 20 - v.p, y: u - 8, ax: sn, ay: -cs }; G.ms = function(x){ return x >= W ? x - W : -1; };
    G.vw = { x0: W - D - 120, x1: W + 360, y0: -40, y1: Sh + 100 }; G.top = false; G.foot = W;
  } else {
    var Hb = v.H, Hc = v.C; D = v.D;
    P.push([[0, Hb], [D, Hb], [D, Hb + Hc], [0, Hb + Hc]]);
    Z(0, 0, 0, Hb, 1, 0, "wall"); Z(0, Hb, D, Hb, 0, -1, "zo"); Z(D, Hb, D, Hb + Hc, 1, 0, "zo"); Z(0, Hb + Hc, D, Hb + Hc, 0, 1, "zo"); Z(0, Hb + Hc, 0, ch, 1, 0, "wall");
    Z(0, 0, dp, 0, 0, 1, "floor", 1); Z(0, ch, dp, ch, 0, -1, "ceil"); Z(dp, 0, dp, ch, -1, 0, "far");
    G.L = { x: D - v.p, y: Hb - 8, ax: sn, ay: -cs }; G.ms = function(x){ return x >= D ? x - D : -1; };
    G.vw = { x0: -60, x1: D + 460, y0: -40, y1: Hb + Hc + 100 }; G.top = false; G.foot = D;
  }
  return G;
}

/* ---------- 光の計算（12/15 の試作と同じ：線の光・1/距離・斜めほど弱い・さえぎり） ---------- */
function hit(G, x0, y0, x1, y1, skip){ var dx = x1 - x0, dy = y1 - y0, S0 = G.S;
  for (var j = 0; j < S0.length; j++){ if (j === skip) continue; var s = S0[j], ex = s.b[0] - s.a[0], ey = s.b[1] - s.a[1], d = dx * ey - dy * ex; if (Math.abs(d) < 1e-9) continue;
    var ax = s.a[0] - x0, ay = s.a[1] - y0, t = (ax * ey - ay * ex) / d, u = (ax * dy - ay * dx) / d; if (t > 1e-4 && t < 1 - 1e-4 && u >= -1e-6 && u <= 1 + 1e-6) return true; }
  return false; }
function first(G, x0, y0, x1, y1){ var dx = x1 - x0, dy = y1 - y0, b = 1; G.S.forEach(function(s){ var ex = s.b[0] - s.a[0], ey = s.b[1] - s.a[1], d = dx * ey - dy * ex; if (Math.abs(d) < 1e-9) return;
  var ax = s.a[0] - x0, ay = s.a[1] - y0, t = (ax * ey - ay * ex) / d, u = (ax * dy - ay * dx) / d; if (t > 1e-4 && t < b && u >= 0 && u <= 1) b = t; }); return b; }
var INTG = {};
function intg(m){ var k = Math.round(m * 100); if (INTG[k]) return INTG[k]; var s = 0; for (var i = -89.5; i < 90; i += 1) s += Math.pow(Math.cos(i * Math.PI / 180), m); return (INTG[k] = s * Math.PI / 180); }
function irr(G, x, y, nx, ny, j, m){ var L = G.L, dx = x - L.x, dy = y - L.y, r = Math.hypot(dx, dy); if (r < 2) return 0;
  var ux = dx / r, uy = dy / r, c = ux * L.ax + uy * L.ay; if (c <= 0) return 0; var inc = -(ux * nx + uy * ny); if (inc <= 0) return 0;
  if (hit(G, L.x, L.y, x + nx * .5, y + ny * .5, j)) return 0; return Math.pow(c, m) * inc / r; }
function samp(G, m){ var K = 1 / intg(m); G.m = m; G.S.forEach(function(s, j){ var len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), n = Math.max(2, Math.min(1200, Math.ceil(len / 5))); s.pts = [];
  for (var i = 0; i <= n; i++){ var f = i / n, x = s.a[0] + (s.b[0] - s.a[0]) * f, y = s.a[1] + (s.b[1] - s.a[1]) * f; s.pts.push([x, y, irr(G, x, y, s.n[0], s.n[1], j, m) * K]); } }); return G; }
function rays(G, m){ var L = G.L, o = [], b0 = Math.atan2(L.ay, L.ax); for (var i = -88; i <= 88; i += 2){ var a = b0 + i * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), best = 12000;
  G.S.forEach(function(s){ var ex = s.b[0] - s.a[0], ey = s.b[1] - s.a[1], d = dx * ey - dy * ex; if (Math.abs(d) < 1e-9) return; var ax = s.a[0] - L.x, ay = s.a[1] - L.y, t = (ax * ey - ay * ex) / d, u = (ax * dy - ay * dx) / d; if (t > .5 && t < best && u >= 0 && u <= 1) best = t; });
  o.push([L.x + dx * best, L.y + dy * best, Math.pow(Math.cos(i * Math.PI / 180), m)]); } return o; }
var tone = function(e, g){ return Math.pow(1 - Math.exp(-e * 2500 * (g || 1)), .55); };
function stats(G, g){ var mx0 = 0, rc = 0, e0 = 0, n0 = 0, e3 = 0, n3 = 0; G.S.forEach(function(s){ if (!s.m) return; s.pts.forEach(function(p){ var q = G.ms(p[0], p[1]); if (q < 0 || q > 4000) return; var b = tone(p[2], g); if (b > mx0) mx0 = b; if (b >= .3 && q > rc) rc = q;
  if (q <= 40){ e0 += p[2]; n0++; } if (q >= 280 && q <= 320){ e3 += p[2]; n3++; } }); }); e0 /= (n0 || 1); e3 /= (n3 || 1); return { mx: mx0, rc: rc, rr: e3 > 0 ? e0 / e3 : Infinity, e3: e3 }; }
function seen(G){ var L = G.L, st = -1, se = -1, end = Math.min(4500, G.dp - 200); for (var x = 800; x <= end; x += 100){ if (st < 0 && !hit(G, x, 1500, L.x, L.y, -1)) st = x; if (se < 0 && x >= 1500 && !hit(G, x, 1100, L.x, L.y, -1)) se = x; } return { st: st, se: se }; }
var HB = { cove: "光の近くだけ強く光ります。懐を深くすると、なだらかに", curt: "光の近くだけ強く光ります。懐（すき間）を広げると、なだらかに", corn: "壁の上だけ強く光ります。懐を広げてLEDを壁から離すと、なだらかに",
  bal: "幕板の近くだけ強く光ります。LEDを壁から離すと、なだらかに", foot: "光の近くだけ強く光ります。箱を高くすると、なだらかに", step: "光の近くだけ強く光ります。段を高くするか、LEDを奥へ", flt: "光の近くだけ強く光ります。家具を高く浮かせると、なだらかに" };
function judge(G, rec){ var st = stats(G, lmOf(rec) / 800), sn = seen(G), w = { ceil: "天井", wall: "壁", floor: "床" }[TY[rec.ty].w === "wall" ? "wall" : rec.ty === "cove" || rec.ty === "curt" ? "ceil" : "floor"], pills = [], h = [];
  if (st.mx < .3){ pills.push(["ほとんど光らない", "ng"]); h.push("幕板が光をふさいでいます。幕板を低く（短く）するか、LEDを奥へ"); }
  else { pills.push([w + "が明るい範囲 約" + Math.round(st.rc / 10) + "cm", "ok"]); var m = st.rr <= 4 ? ["なだらか", "ok"] : st.rr <= 8 ? ["少し帯が出る", "w"] : ["帯が強い", "ng"]; pills.push(["ムラ：" + m[0], m[1]]);
    if (st.e3 === 0) h.push("幕板で光が途中で切れます。幕板を低く（短く）するか、LEDを奥へ"); else if (st.rr > 4) h.push(HB[rec.ty]);
    if (st.e3 > 0 && st.rc < 300) h.push("光の届く範囲がせまいです。向きを照らす面へ傾けるか、狭角に"); }
  pills.push(sn.st > 0 ? ["LED：立つと見える", "ng"] : sn.se > 0 ? ["LED：座ると見える", "w"] : ["LED：見えない", "ok"]);
  if (sn.st > 0 || sn.se > 0) h.push(rec.ty === "corn" ? "LEDが見えます。幕板を長くするか、LEDを壁側へ" : "LEDが見えます。幕板を高くするか、LEDを奥へ");
  if (!h.length) h.push("いい納まりです。光がなだらかに広がり、LEDも見えません");
  return { pills: pills, hint: h.join("／"), seen: sn, st: st }; }

/* ---------- 壁の面に付ける（立体・平面図・見積が同じ所から読む） ---------- */
function wallOf(M, id){ return M ? arr(M.walls).filter(function(w){ return w.id === id; })[0] || null : null; }
function roomOf(M, id){ return M ? arr(M.rooms).filter(function(r){ return r.id === id; })[0] || null : null; }
function roomAtPt(M, p){ var got = null; arr(M && M.rooms).forEach(function(r){ if (!got && Array.isArray(r.poly) && r.poly.length > 2 && inPoly(p[0], p[1], r.poly) && !arr(r.holes).some(function(h){ return h.length > 2 && inPoly(p[0], p[1], h); })) got = r; }); return got; }
/* CAD-1148：ユニットバス（浴室）の部屋か。立体（parts/448_s448/02 の isUb）と同じ決め方＝部屋の名前か、浴室の区画が部屋の6割以上。
   翔伍 12/15「風呂でもできてしまうよ」：ユニットバスの中はメーカーのパネルなので、間接照明・仕上げ・巾木・回り縁・コンセントなどは付けない（理由を出す） */
function isUbRoom(roomId, M){ try { M = M || mado(); var r = roomOf(M, roomId); if (!r || !Array.isArray(r.poly) || r.poly.length < 3) return false;
  if (/浴|UB|ＵＢ|ユニットバス|バスルーム/i.test(r.disp || r.name || r.label || "")) return true;
  var A = areaM2(r.poly) * 1e6; return arr(M.things).some(function(z){ return z && z.list === "zones" && z.kind === "ub" && [z.x0, z.y0, z.x1, z.y1].every(fin) && inPoly((z.x0 + z.x1) / 2, (z.y0 + z.y1) / 2, r.poly) && Math.abs((z.x1 - z.x0) * (z.y1 - z.y0)) >= A * .6; });
} catch(e){ return false; } }
var UBWHY = "ユニットバスの中は、メーカーのパネル（壁・天井・床）なので、間接照明は付けられません。浴室の照明は、ユニットバスの商品の中で選びます";
try { window.isUbRoom1147 = isUbRoom; } catch(e){}
function faceNear(M, p, roomId, wallId){   /* その部屋の壁の面で、p にいちばん近い所 */
  var best = null;
  arr(M && M.faces).forEach(function(f){
    if (roomId && f.room !== roomId) return; if (wallId && f.wall !== wallId) return; var w = wallOf(M, f.wall); if (!w || !(w.len > 0)) return;
    var th = +w.th || 120, ux = w.ux, uy = w.uy, nx = -uy * f.side, ny = ux * f.side, s = cl((p[0] - w.a[0]) * ux + (p[1] - w.a[1]) * uy, f.s0, f.s1);
    var q = [w.a[0] + ux * s + nx * th / 2, w.a[1] + uy * s + ny * th / 2], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (!best || d < best.d) best = { f: f, w: w, d: d };
  });
  return best;
}
function resolve(rec, M, lite){
  if (!rec || !TY[rec.ty]) return null;
  var w = wallOf(M, rec.wall), A, B, n;
  if (w && w.len > 0){
    var th = +w.th || 120, sd = rec.side === -1 ? -1 : 1, s0 = cl(+rec.s0 || 0, 0, w.len), s1 = cl(fin(+rec.s1) ? +rec.s1 : w.len, 0, w.len); if (s1 - s0 < 300) return null;
    var ea = Math.min(60, (s1 - s0) / 4), nx = -w.uy * sd, ny = w.ux * sd;
    A = [w.a[0] + w.ux * (s0 + ea) + nx * th / 2, w.a[1] + w.uy * (s0 + ea) + ny * th / 2]; B = [w.a[0] + w.ux * (s1 - ea) + nx * th / 2, w.a[1] + w.uy * (s1 - ea) + ny * th / 2]; n = [nx, ny];
  } else if (Array.isArray(rec.A) && Array.isArray(rec.B) && Array.isArray(rec.n)){ A = rec.A; B = rec.B; n = rec.n; }
  else return null;
  var len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (len < 200) return null;
  var e = [(B[0] - A[0]) / len, (B[1] - A[1]) / len], room = roomOf(M, rec.room), ch = (room && room.ch > 1500) ? room.ch : (M && M.ch > 1500 ? M.ch : 2400), dp = 3600, u0 = -600, u1 = len + 600, area = 13;
  if (room && Array.isArray(room.poly) && room.poly.length > 2){
    var dm = 0, a0 = 0, a1 = len; room.poly.forEach(function(p){ var dx = p[0] - A[0], dy = p[1] - A[1], d = dx * n[0] + dy * n[1], u = dx * e[0] + dy * e[1]; if (d > dm) dm = d; if (u < a0) a0 = u; if (u > a1) a1 = u; });
    dp = cl(dm - 60, 700, 9000); u0 = Math.max(-1500, a0 + 60); u1 = Math.min(len + 1500, a1 - 60); area = Math.max(1, areaM2(room.poly));
  }
  clampV(rec, ch, dp);
  var G = geo(rec, ch, dp); if (!lite) samp(G, mOf(rec));
  var kc = kOf(rec);
  return { id: rec.id, ty: rec.ty, on: rec.on !== 0, rec: rec, A: A, B: B, e: e, n: n, len: len, dp: dp, ch: ch, u0: u0, u1: u1, room: rec.room, area: area,
    flux: lmOf(rec) * len / 1000, gain: lmOf(rec) / 600, hex: kc[2], rgb: kc[3], fin: finOf(rec)[1], alb: finOf(rec)[2], top: G.top, G: G };
}
function runs(){ var M = mado(), out = []; list().forEach(function(rec){ try { var r = resolve(rec, M); if (r && r.on) out.push(r); } catch(e){ try { console.warn("CAD-1141", e); } catch(x){} } }); return out; }
function make(ty, roomId, p, M, wallId){
  M = M || mado(); var fc = faceNear(M, p, roomId, wallId) || faceNear(M, p, roomId) || faceNear(M, p, null); if (!fc){ say("付ける壁が見つかりませんでした"); return null; }
  var f = fc.f, w = fc.w, rec = { id: "kan" + Date.now().toString(36) + Math.floor(Math.random() * 1e3), ty: ty, room: f.room || roomId || null, wall: w.id, side: f.side === -1 ? -1 : 1, s0: Math.round(f.s0), s1: Math.round(f.s1),
    v: {}, led: ty === "corn" || ty === "bal" ? "line" : "tape", lm: 800, k: 2700, dim: 0, fin: ty === "step" || ty === "flt" ? "w" : "c", on: 1 };
  var r = resolve(rec, M, true); if (!r){ say("この壁は短すぎて付けられません"); return null; }
  rec.A = r.A.map(Math.round); rec.B = r.B.map(Math.round); rec.n = r.n.slice();
  undo(); list().push(rec); saveSoon(); redraw();
  return rec;
}
function near(M, p, roomId){   /* p の近く（400 以内）に付いている間接照明 */
  return list().map(function(rec){ var r = resolve(rec, M, true); if (!r || (roomId && rec.room !== roomId)) return null; var dx = p[0] - r.A[0], dy = p[1] - r.A[1], u = cl(dx * r.e[0] + dy * r.e[1], 0, r.len), d = Math.hypot(p[0] - (r.A[0] + r.e[0] * u), p[1] - (r.A[1] + r.e[1] * u)); return d < 400 + r.G.foot ? { rec: rec, d: d } : null; })
    .filter(Boolean).sort(function(a, b){ return a.d - b.d; }).map(function(x){ return x.rec; });
}

/* ---------- 断面の絵（夜）と、指でつかむ所 ----------
   CAD-1143（翔伍 12/15「ライトとか壁紙直接触って動かせる方がいいかな、文読まずに直感的にできるほうがいい」）：
   ・断面の絵の上の矢印（↔ 横・↕ 縦・✥ 上下左右・↻ 向き）を指でつかんで動かす。動かしている間は、左上に今の数字（指で隠れない所）
   ・LED をタップ＝光の種類・色・明るさ、幕板（造作）をタップ＝仕上げ。どれも絵の見本で選ぶ（文は小さく添えるだけ）
   ・細かい数字は［数字］を押した時だけ（数字で直せる所は残す） */
function aimT(ty, dx, dy){ var a = ty === "corn" ? Math.atan2(-dx, -dy) : (ty === "foot" || ty === "step" || ty === "flt") ? Math.atan2(dx, -dy) : Math.atan2(dx, dy); return Math.round(a * 180 / Math.PI / 5) * 5; }
function hands(rec, G){   /* つかむ所：ax（x 横・y 縦・xy 上下左右・r 向き）、x・y（断面の mm）、nm（左上に出す名前）、set（指の所 mm → 寸法） */
  var v = rec.v, ch = G.ch, ty = rec.ty, L = G.L, H = [], q = function(ax, x, y, nm, set, ks){ H.push({ ax: ax, x: x, y: y, nm: nm, set: set, ks: ks }); };
  var lp = ty === "cove" || ty === "step" ? function(x, y, v0){ return { p: v0.W - 20 - x }; } : ty === "flt" ? function(x, y, v0){ return { p: v0.D - x }; } : function(x){ return { p: x }; };
  q("x", L.x, L.y, "LEDの位置", lp, ["p"]);
  q("r", L.x, L.y, "LEDの向き", function(x, y, v0, G0){ return { t: aimT(ty, x - G0.L.x, y - G0.L.y) }; }, ["t"]);
  if (ty === "cove"){ var Yt = ch - v.D, Ys = Yt - 60;
    q("y", v.W * .35, Ys, "懐", function(x, y){ return { D: ch - 60 - y }; }, ["D"]); q("y", v.W - 10, Yt + v.B, "幕板", function(x, y, v0){ return { B: y - (ch - v0.D) }; }, ["B"]); q("x", v.W, Ys + 30, "幅", function(x){ return { W: x }; }, ["W"]); }
  else if (ty === "curt"){ var Yb = ch - v.G - v.B;
    q("y", (v.D + 20) / 2, Yb - 18, "箱の高さ", function(x, y, v0){ return { G: ch - v0.B - (y + 18) }; }, ["G"]); q("y", v.D + 10, Yb + v.B, "懐", function(x, y, v0){ return { G: ch - y, B: y - (ch - v0.G - v0.B) }; }, ["G", "B"]); q("x", v.D + 20, Yb + v.B / 2, "奥行き", function(x){ return { D: x - 20 }; }, ["D"]); }
  else if (ty === "corn"){ q("y", v.D + 10, ch - v.B, "幕板", function(x, y){ return { B: ch - y }; }, ["B"]); q("x", v.D + 20, ch - v.B / 2, "懐", function(x){ return { D: x - 20 }; }, ["D"]); }
  else if (ty === "bal"){ q("xy", v.D + 10, v.h, "幕板", function(x, y){ return { D: x - 10, h: y }; }, ["D", "h"]); q("y", v.D + 10, v.h + v.B / 2, "幕板の高さ", function(x, y, v0){ return { B: 2 * (y - v0.h) }; }, ["B"]); }
  else if (ty === "foot"){ var yb = v.H - 18;
    q("y", (v.D + 20) / 2, v.H, "高さ", function(x, y){ return { H: y }; }, ["H"]); q("x", v.D + 20, yb - v.B / 2, "懐", function(x){ return { D: x - 20 }; }, ["D"]); q("y", v.D + 10, yb - v.B, "幕板", function(x, y, v0){ return { B: v0.H - 18 - y }; }, ["B"]); }
  else if (ty === "step"){ var u = v.H - 30;
    q("y", v.W * .4, v.H, "段の高さ", function(x, y){ return { H: y }; }, ["H"]); q("x", v.W, (u - v.B + v.H) / 2, "奥行き", function(x){ return { W: x }; }, ["W"]); q("x", v.W - v.D, u / 2, "懐", function(x, y, v0){ return { D: v0.W - x }; }, ["D"]); q("y", v.W - 10, u - v.B, "幕板", function(x, y, v0){ return { B: v0.H - 30 - y }; }, ["B"]); }
  else { q("y", v.D / 2, v.H + v.C / 2, "浮かせる高さ", function(x, y, v0){ return { H: y - v0.C / 2 }; }, ["H"]); q("y", v.D / 2, v.H + v.C, "家具の高さ", function(x, y, v0){ return { C: y - v0.H }; }, ["C"]); q("x", v.D, v.H + v.C * .75, "奥行き", function(x){ return { D: x }; }, ["D"]); }
  return H;
}
function hp(h, T, G){ var x = T.X(h.x), y = T.Y(h.y); if (h.ax === "r"){ var L = G.L, d = Math.hypot(L.ax, L.ay) || 1; x += L.ax / d * 30; y -= L.ay / d * 30; } return [x, y]; }   /* つかむ所の画面の点（向きは LED から光の向きへ 30px） */
function placeHands(H, T, G){   /* 矢印どうしが重ならないように、近すぎる時は動かす向きと直角にずらす（指でつかみ分けられるように） */
  var P = H.map(function(h){ return hp(h, T, G); });
  for (var i = 0; i < P.length; i++) for (var j = 0; j < i; j++){ var dx = P[i][0] - P[j][0], dy = P[i][1] - P[j][1], d = Math.hypot(dx, dy), s = 32 - d, ax = H[i].ax; if (s <= 0) continue;
    if (ax === "y") P[i][0] += (dx >= 0 ? 1 : -1) * s; else if (ax === "x") P[i][1] += (dy >= 0 ? 1 : -1) * s; else { var L = d || 1; P[i][0] += (d ? dx / L : 1) * s; P[i][1] += (d ? dy / L : 0) * s; } }
  return P;
}
function arrow(cx, x1, y1, x2, y2){ var a = Math.atan2(y2 - y1, x2 - x1), s = 4.5; cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); [[x1, y1, a + Math.PI], [x2, y2, a]].forEach(function(e){ cx.moveTo(e[0] + Math.cos(e[2] + 2.5) * s, e[1] + Math.sin(e[2] + 2.5) * s); cx.lineTo(e[0], e[1]); cx.lineTo(e[0] + Math.cos(e[2] - 2.5) * s, e[1] + Math.sin(e[2] - 2.5) * s); }); cx.stroke(); }
function drawHand(cx, h, p, on){
  var x = p[0], y = p[1], c = on ? "#F5C518" : "rgba(255,255,255,.92)";
  cx.lineCap = "round"; cx.lineJoin = "round";
  [["rgba(0,0,0,.55)", 4], [c, 1.8]].forEach(function(s){ cx.strokeStyle = s[0]; cx.lineWidth = s[1];
    if (h.ax === "x" || h.ax === "xy") arrow(cx, x - 11, y, x + 11, y);
    if (h.ax === "y" || h.ax === "xy") arrow(cx, x, y - 11, x, y + 11);
    if (h.ax === "r"){ cx.beginPath(); cx.arc(x, y, 8, -2.4, 1.4); cx.stroke(); var ex = x + Math.cos(1.4) * 8, ey = y + Math.sin(1.4) * 8; cx.beginPath(); cx.moveTo(ex - 5, ey - 1); cx.lineTo(ex, ey); cx.lineTo(ex + 1, ey - 5); cx.stroke(); } });
}
function drawSec(cv, r, H, o){
  o = o || {};
  var G = r.G, m = G.m || mOf(r.rec), LC = r.rgb, lc = LC.join(","), g = r.gain, W = Math.round(cv.getBoundingClientRect().width) || 340, dpr = window.devicePixelRatio || 1, cx = cv.getContext("2d");
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = o.th ? "#161a22" : "#0a0c11"; cx.fillRect(0, 0, W, H);
  var vw = o.vw || G.vw, pad = o.th ? 3 : 26, tp = o.th ? 3 : 22, vb = o.th ? 6 : 30, k = Math.min((W - pad * 2) / (vw.x1 - vw.x0), (H - vb) / (vw.y1 - vw.y0)), ox = (W - (vw.x1 - vw.x0) * k) / 2, oy = tp + (H - vb - (vw.y1 - vw.y0) * k) / 2;   /* o.th＝形を選ぶ札の小さい絵（CAD-1148） */
  var X = function(x){ return ox + (x - vw.x0) * k; }, Y = function(y){ return oy + (vw.y1 - y) * k; }, T = { X: X, Y: Y, k: k, ox: ox, oy: oy, vw: vw };
  var L = G.L, Lx = X(L.x), Ly = Y(L.y);
  cx.globalCompositeOperation = "lighter"; cx.lineWidth = 1; rays(G, m).forEach(function(q){ cx.strokeStyle = "rgba(" + lc + "," + (.09 * q[2]).toFixed(3) + ")"; cx.beginPath(); cx.moveTo(Lx, Ly); cx.lineTo(X(q[0]), Y(q[1])); cx.stroke(); });
  cx.globalCompositeOperation = "source-over"; cx.fillStyle = o.th ? "#3a414e" : "#1a1e26"; cx.strokeStyle = o.th ? "#7a8494" : "#3b4250";   /* 小さい絵は、壁・天井・床の形が分かるように少し明るく */
  [[-400, 0, 0, G.ch + 300], [-400, G.ch, G.dp + 400, G.ch + 300], [-400, -300, G.dp + 400, 0]].forEach(function(b){ cx.fillRect(X(b[0]), Y(b[3]), (b[2] - b[0]) * k, (b[3] - b[1]) * k); });
  G.P.forEach(function(p){ cx.beginPath(); p.forEach(function(q, i){ if (i) cx.lineTo(X(q[0]), Y(q[1])); else cx.moveTo(X(q[0]), Y(q[1])); }); cx.closePath(); cx.fillStyle = r.fin; cx.globalAlpha = o.sel === "fin" || o.th ? .55 : .3; cx.fill(); cx.globalAlpha = 1; cx.strokeStyle = o.sel === "fin" ? "#5B9BF0" : "#3b4250"; cx.lineWidth = o.sel === "fin" ? 2 : 1; cx.stroke(); });
  cx.lineWidth = 1; var gl = Math.max(8, Math.min(22, k * 120));
  G.S.forEach(function(s){ var p = s.pts, nx = s.n[0], ny = -s.n[1], i0 = 0; if (!p) return;
    for (var i = 1; i < p.length; i++){ var ax = X(p[i0][0]), ay = Y(p[i0][1]), bx = X(p[i][0]), by = Y(p[i][1]); if (Math.hypot(bx - ax, by - ay) < 2 && i < p.length - 1) continue;
      var e = 0; for (var j = i0; j <= i; j++) e += p[j][2]; e /= (i - i0 + 1); i0 = i;
      if (Math.max(ax, bx) < -30 || Math.min(ax, bx) > W + 30 || Math.max(ay, by) < -30 || Math.min(ay, by) > H + 30) continue;
      var v = tone(e, g); cx.strokeStyle = "rgb(" + LC.map(function(c){ return Math.min(255, Math.round(26 + c * v * .9)); }).join(",") + ")"; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(ax + nx * 1.5, ay + ny * 1.5); cx.lineTo(bx + nx * 1.5, by + ny * 1.5); cx.stroke();
      if (v > .05){ var gg = cx.createLinearGradient(ax, ay, ax + nx * gl, ay + ny * gl); gg.addColorStop(0, "rgba(" + lc + "," + (v * .42).toFixed(3) + ")"); gg.addColorStop(1, "rgba(" + lc + ",0)");
        cx.globalCompositeOperation = "lighter"; cx.fillStyle = gg; cx.beginPath(); cx.moveTo(ax, ay); cx.lineTo(bx, by); cx.lineTo(bx + nx * gl, by + ny * gl); cx.lineTo(ax + nx * gl, ay + ny * gl); cx.closePath(); cx.fill(); cx.globalCompositeOperation = "source-over"; } } });
  var rg = cx.createRadialGradient(Lx, Ly, 0, Lx, Ly, o.sel === "led" ? 16 : 12); rg.addColorStop(0, "rgba(" + lc + ",.95)"); rg.addColorStop(1, "rgba(" + lc + ",0)"); cx.fillStyle = rg; cx.beginPath(); cx.arc(Lx, Ly, o.sel === "led" ? 16 : 12, 0, 7); cx.fill();
  cx.fillStyle = "#fff"; cx.beginPath(); cx.arc(Lx, Ly, 2.4, 0, 7); cx.fill();
  var sn = seen(G), ex = sn.st > 0 ? sn.st : sn.se, ey = sn.st > 0 ? 1500 : 1100;   /* LED が見える時だけ、見える目線を赤い点線で */
  if (ex > 0 && !o.th){ cx.setLineDash([4, 4]); cx.strokeStyle = "#ff6b6b"; cx.lineWidth = 1.2; cx.beginPath(); cx.moveTo(X(ex), Y(ey)); cx.lineTo(Lx, Ly); cx.stroke(); cx.setLineDash([]); }
  T.hp = placeHands(o.hs || [], T, G); (o.hs || []).forEach(function(h, i){ drawHand(cx, h, T.hp[i], i === o.act); });
  cx.font = "700 12px system-ui,sans-serif"; cx.textBaseline = "middle";
  if (o.live){ var tw = cx.measureText(o.live).width; cx.fillStyle = "rgba(0,0,0,.6)"; cx.fillRect(6, 4, tw + 14, 20); cx.fillStyle = "#F5C518"; cx.fillText(o.live, 13, 14); }   /* 動かしている数字は左上（指で隠れない所） */
  else if (o.hint){ var t = "矢印を指で動かせます（LED・幕板はタップ）", tw2 = cx.measureText(t).width; cx.fillStyle = "rgba(0,0,0,.55)"; cx.fillRect((W - tw2) / 2 - 8, 4, tw2 + 16, 20); cx.fillStyle = "#fff"; cx.fillText(t, (W - tw2) / 2, 14); }
  return T;
}

/* ---------- 帯（決める画面） ---------- */
var CHIP = "flex:0 0 auto;min-height:36px;padding:0 10px;border-radius:9px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:12.5px;font-weight:700;color:var(--ink,#18202A)";
var CHON = ";border-color:var(--ai,#2563B0);background:#EEF4FC;color:var(--ai,#2563B0)";
var GRY = "flex:0 0 auto;min-height:40px;padding:0 12px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:13px;font-weight:800;color:var(--ink,#18202A)";
var ICO = "flex:0 0 auto;min-width:50px;min-height:54px;padding:3px 4px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:10.5px;font-weight:700;color:var(--sub,#5B6673);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;line-height:1.1";
var PILL = { ok: "background:#E8F5EE;color:#0F6E56", w: "background:#FDF3E1;color:#854F0B", ng: "background:#FCEBEB;color:#A32D2D" };
var P0 = null;
function host(ctx){
  if (ctx === "3d" && rit() && RITTAI.bar){ var nd = null; return { mount: function(n){ nd = n; RITTAI.bar(n); }, unmount: function(){ try { if (nd && nd.isConnected) RITTAI.bar(null); } catch(e){} nd = null; } }; }   /* ほかの帯に替わっていたら外さない */
  return { mount: function(n){ var w = document.getElementById("kan1140sheet"); if (!w){ w = mk("div", "position:fixed;left:0;right:0;bottom:0;z-index:2147482995;max-height:80vh;overflow:auto;background:#fff;border-top:1px solid var(--line,#DCE3EB);box-shadow:0 -4px 16px rgba(0,0,0,.12);padding-bottom:env(safe-area-inset-bottom,0px)"); w.id = "kan1140sheet"; document.body.appendChild(w); } w.innerHTML = ""; w.appendChild(n); },
    unmount: function(){ var w = document.getElementById("kan1140sheet"); if (w) w.remove(); } };
}
function chips(box, label, items, cur, fn){
  if (label) box.appendChild(mk("div", "font-size:12px;font-weight:700;color:var(--sub,#5B6673);margin:6px 0 4px", label));
  var row = mk("div", "display:flex;gap:6px;flex-wrap:wrap"); items.forEach(function(it){ var b = mk("button", CHIP + (it[0] === cur ? CHON : ""), it[1]); b.type = "button"; if (it[0] === cur) b.dataset.on = "1"; b.onclick = function(){ fn(it[0]); }; row.appendChild(b); }); box.appendChild(row); return row;
}
function ico(row, svg, label, on, fn){ var b = mk("button", ICO); b.type = "button"; b.innerHTML = svg + "<span>" + label + "</span>"; if (on) b.dataset.on = "1"; b.onclick = fn; row.appendChild(b); return b; }
function svgBeam(deg, col){ var w = Math.min(15, Math.tan(deg / 2 * Math.PI / 180) * 18); return '<svg width="34" height="24" viewBox="0 0 34 24" aria-hidden="true"><path d="M17 4L' + (17 - w).toFixed(1) + ' 23L' + (17 + w).toFixed(1) + ' 23Z" fill="' + col + '" opacity=".9"/><rect x="11" y="1" width="12" height="4" rx="1.5" fill="#4B5563"/></svg>'; }
function svgSw(fill, extra){ return '<svg width="26" height="24" viewBox="0 0 26 24" aria-hidden="true"><rect x="2" y="1" width="22" height="22" rx="5" fill="' + fill + '" stroke="#C9CED6"/>' + (extra || "") + '</svg>'; }
function svgLm(n){ var s = '<svg width="26" height="24" viewBox="0 0 26 24" aria-hidden="true"><rect x="9" y="8" width="8" height="8" rx="2" fill="#F5B940"/>'; for (var i = 0; i < n * 4; i++){ var a = i / (n * 4) * Math.PI * 2, r0 = 6.5, r1 = 8 + n * 1.6; s += '<line x1="' + (13 + Math.cos(a) * r0).toFixed(1) + '" y1="' + (12 + Math.sin(a) * r0).toFixed(1) + '" x2="' + (13 + Math.cos(a) * r1).toFixed(1) + '" y2="' + (12 + Math.sin(a) * r1).toFixed(1) + '" stroke="#F5B940" stroke-width="1.4" stroke-linecap="round"/>'; } return s + "</svg>"; }
var WOOD = '<path d="M4 7c6 2 12-2 18 0M4 12c6 2 12-2 18 0M4 17c6 2 12-2 18 0" stroke="#8A6239" stroke-width="1" fill="none"/>';
function close(quiet){
  if (!P0) return; var p = P0; P0 = null; try { p.h.unmount(); } catch(e){} clearTimeout(p.tm3);
  try { var R0 = rit(); if (R0 && R0.kan && R0.kan.hands) R0.kan.hands(null); } catch(e){}   /* CAD-1144：立体の矢印も消す */
  try { var R3 = rit(); if (R3 && R3.kan) R3.kan.refresh(); } catch(e){}
  if (!quiet && p.ctx === "3d" && p.autoNight) say("夜のままです（下の［夜］で昼に戻せます）");
  saveSoon(); redraw();
}
function open(id, ctx){
  var rec = byId(id); if (!rec) return false;
  if (P0) close(true);
  ctx = ctx === "3d" && rit() ? "3d" : "plan";
  var M = mado(), r = resolve(rec, M); if (!r){ say("この間接照明の壁が見つかりません"); return false; }
  var root = mk("div", "display:flex;flex-direction:column;gap:6px;padding:8px 10px;background:#fff;color:var(--ink,#18202A);font-size:13px"); root.id = "kan1140panel";
  P0 = { id: id, ctx: ctx, h: host(ctx), el: root, M: M, r: r, inputs: {}, sel: "led", num: false };
  var top = mk("div", "display:flex;gap:6px;align-items:center"), room = roomOf(M, rec.room);
  top.appendChild(mk("div", "flex:1 1 auto;min-width:0;font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis", TY[rec.ty].n + (room && (room.disp || room.name) ? "（" + (room.disp || room.name) + "）" : "")));
  var bnum = mk("button", GRY, "数字"); bnum.type = "button"; bnum.onclick = function(){ P0.num = !P0.num; bnum.dataset.on = P0.num ? "1" : "0"; nums(); }; top.appendChild(bnum);
  if (ctx === "3d"){ var bn = mk("button", GRY, "夜"); bn.type = "button"; P0.bn = bn; bn.onclick = function(){ try { RITTAI.kan.night(!RITTAI.kan.night()); } catch(e){} nightBtn(); }; top.appendChild(bn); }
  else { var b3 = mk("button", GRY, "立体で見る"); b3.type = "button"; b3.onclick = function(){ to3d(rec); }; top.appendChild(b3); }
  var bc = mk("button", GRY, "閉じる"); bc.type = "button"; bc.onclick = function(){ close(); }; top.appendChild(bc); root.appendChild(top);
  var H0 = ctx === "3d" ? 160 : 220, cv = mk("canvas", "display:block;width:100%;height:" + H0 + "px;border-radius:10px;background:#0a0c11;touch-action:none"); root.appendChild(cv); P0.cv = cv; P0.cvH = H0; canvasIO(cv);
  var pl = mk("div", "display:flex;gap:4px;flex-wrap:wrap;align-items:center"); root.appendChild(pl); P0.pl = pl;
  var st = mk("div", "display:flex;flex-direction:column;gap:6px"); root.appendChild(st); P0.st = st;
  var nb = mk("div", "max-height:" + (ctx === "3d" ? "22vh" : "30vh") + ";overflow:auto;display:none"); root.appendChild(nb); P0.nb = nb;
  P0.h.mount(root); strip(); paint();
  if (ctx === "3d"){ try { if (!RITTAI.kan.night()){ RITTAI.kan.night(true); P0.autoNight = true; say("夜にしました。矢印を動かすと、光がその場で変わります"); } RITTAI.kan.refresh(); if (RITTAI.kan.hands) RITTAI.kan.hands(id); } catch(e){} nightBtn(); }   /* CAD-1144：立体にも矢印 */
  return true;
}
function nightBtn(){ if (!P0 || !P0.bn) return; var on = false; try { on = RITTAI.kan.night(); } catch(e){} P0.bn.dataset.kan1140 = on ? "on" : "off"; }
var HINT = "kan1143hint";
function paint(){
  if (!P0) return; if (P0.ctx === "plan"){ clearTimeout(P0.tmP); P0.tmP = setTimeout(redraw, 150); }   /* 平面図の記号も、その場で */
  var rec = byId(P0.id); if (!rec){ close(true); return; }
  var r = resolve(rec, P0.M); if (!r) return; P0.r = r; P0.hs = hands(rec, r.G);
  var dg = P0.drag, hint = false; try { hint = !localStorage.getItem(HINT); } catch(e){}
  try { P0.T = drawSec(P0.cv, r, P0.cvH, { vw: dg ? dg.vw : null, hs: P0.hs, act: dg ? dg.i : -1, sel: P0.sel, live: dg ? dg.live : "", hint: hint }); } catch(e){ try { console.warn("CAD-1143 絵", e); } catch(x){} }
  var j = judge(r.G, rec); P0.pl.innerHTML = ""; j.pills.forEach(function(p){ P0.pl.appendChild(mk("span", "font-size:11.5px;font-weight:700;padding:3px 8px;border-radius:999px;" + PILL[p[1]], p[0])); });
  if (j.pills.some(function(p){ return p[1] !== "ok"; })) P0.pl.appendChild(mk("span", "flex:1 1 100%;font-size:11.5px;line-height:1.45;color:var(--sub,#5B6673)", j.hint));   /* 困った時だけ、どうするか */
  Object.keys(P0.inputs).forEach(function(k){ var o = P0.inputs[k], hi = mx(o.q, rec.v, r.ch, r.dp); o.inp.max = String(Math.max(o.q[2], hi)); if (+o.inp.value !== rec.v[k]) o.inp.value = rec.v[k]; o.vb.textContent = rec.v[k].toLocaleString("ja-JP") + (k === "t" ? "°" : " mm"); });
  var p3 = P0; if (!p3.tm3) p3.tm3 = setTimeout(function(){ p3.tm3 = 0; try { var R3 = rit(); if (R3 && R3.kan) R3.kan.refresh(); } catch(e){} }, dg ? 50 : 90);   /* CAD-1144：動かしている間も立体を作り直す（止めるまで待たない） */
}
function liveText(h, v){ return h.nm + " " + h.ks.map(function(k){ return (k === "t" ? v[k] + "°" : v[k].toLocaleString("ja-JP")); }).join("・") + (h.ks[0] === "t" ? "" : " mm"); }
function canvasIO(cv){
  var st = null, raf = 0;
  var loc = function(e){ var rc = cv.getBoundingClientRect(); return [e.clientX - rc.left, e.clientY - rc.top]; };
  cv.addEventListener("pointerdown", function(e){
    if (!P0 || !P0.T || !e.isPrimary) return; var p = loc(e), best = -1, bd = 30;
    (P0.hs || []).forEach(function(h, i){ var q = (P0.T.hp && P0.T.hp[i]) || hp(h, P0.T, P0.r.G), d = Math.hypot(q[0] - p[0], q[1] - p[1]) - (h.ax === "x" && h.nm === "LEDの位置" ? 4 : 0); if (d < bd){ bd = d; best = i; } });
    var rec = byId(P0.id); st = { id: e.pointerId, p: p, i: best, moved: false, v0: JSON.parse(JSON.stringify(rec ? rec.v : {})), G0: P0.r.G, T: P0.T };
    try { cv.setPointerCapture(e.pointerId); } catch(x){} e.preventDefault();
  });
  cv.addEventListener("pointermove", function(e){
    if (!st || e.pointerId !== st.id || !P0) return; var p = loc(e);
    if (!st.moved && Math.hypot(p[0] - st.p[0], p[1] - st.p[1]) < 5) return; st.moved = true; if (st.i < 0) return;
    var rec = byId(P0.id); if (!rec) return; if (!st.und){ undo(); st.und = 1; }
    var T = st.T, xm = T.vw.x0 + (p[0] - T.ox) / T.k, ym = T.vw.y1 - (p[1] - T.oy) / T.k, h = P0.hs[st.i] || null, o = h ? h.set(xm, ym, st.v0, st.G0) : {};
    Object.keys(o).forEach(function(k){ rec.v[k] = Math.round(o[k]); }); snapK(rec, Object.keys(o)); clampV(rec, P0.r.ch, P0.r.dp);
    P0.drag = { i: st.i, vw: T.vw, live: h ? liveText(h, rec.v) : "" };
    if (!raf) raf = requestAnimationFrame(function(){ raf = 0; paint(); });
    e.preventDefault();
  });
  var end = function(e){
    if (!st || e.pointerId !== st.id) return; var s2 = st; st = null; try { cv.releasePointerCapture(e.pointerId); } catch(x){}
    if (!P0) return;
    if (s2.moved){ if (s2.i >= 0){ try { localStorage.setItem(HINT, "1"); } catch(x){} P0.drag = null; saveSoon(); paint(); } return; }
    var T = s2.T, G = P0.r.G, L = G.L, p = s2.p, xm = T.vw.x0 + (p[0] - T.ox) / T.k, ym = T.vw.y1 - (p[1] - T.oy) / T.k;   /* タップ：LED＝光、造作＝仕上げ */
    if (Math.hypot(T.X(L.x) - p[0], T.Y(L.y) - p[1]) < 30) P0.sel = "led";
    else if (G.P.some(function(q){ return inPoly(xm, ym, q); })) P0.sel = "fin";
    strip(); paint();
  };
  cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
}
var H3 = null;   /* CAD-1144：立体の矢印を動かしている間（はじめの寸法） */
function hand3d(id, ph, i, X, Y){   /* 立体の矢印から：start（戻すの印）／move（断面の mm の所へ）／end（保存） */
  var rec = byId(id); if (!rec) return false;
  if (ph === "start"){ undo(); H3 = { id: id, v0: JSON.parse(JSON.stringify(rec.v)) }; return true; }
  if (!H3 || H3.id !== id) return false;
  if (ph === "end"){ H3 = null; if (P0){ P0.drag = null; paint(); } saveSoon(); try { var R3 = rit(); if (R3 && R3.kan) R3.kan.refresh(); } catch(e){} try { localStorage.setItem(HINT, "1"); } catch(e){} return true; }
  var M = P0 && P0.id === id ? P0.M : mado(), r = resolve(rec, M, true); if (!r) return false;
  var all = hands(rec, r.G), h = all.filter(function(q){ return q.ax !== "r"; })[i]; if (!h) return false;
  var o = h.set(X, Y, H3.v0, r.G); Object.keys(o).forEach(function(k){ rec.v[k] = Math.round(o[k]); }); snapK(rec, Object.keys(o)); clampV(rec, r.ch, r.dp);
  var lt = liveText(h, rec.v);
  if (P0 && P0.id === id){ P0.drag = { i: all.indexOf(h), vw: (P0.drag && P0.drag.vw) || (P0.T && P0.T.vw) || null, live: lt }; paint(); }   /* 帯の絵も同じ矢印を黄色に・絵の大きさは動かしている間止める */ else { try { var R4 = rit(); if (R4 && R4.kan) R4.kan.refresh(); } catch(e){} }
  return lt;
}
function change(fn){ var rec = P0 && byId(P0.id); if (!rec) return; undo(); fn(rec); saveSoon(); strip(); paint(); }
function strip(){   /* 絵の見本で選ぶ所：左の［光］［幕板］で切り替え（断面の絵で LED・幕板をタップしても同じ） */
  if (!P0) return; var rec = byId(P0.id), box = P0.st; if (!rec) return; box.innerHTML = "";
  var hex = kOf(rec)[2], fin0 = P0.sel === "fin", row = function(){ return mk("div", "display:flex;gap:6px;align-items:stretch"); };
  var wrap = mk("div", "display:flex;gap:6px;align-items:stretch"), sw = mk("div", "display:flex;flex-direction:column;gap:6px;flex:0 0 40px"), ct = mk("div", "flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:6px");
  [["led", '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><rect x="4" y="3" width="14" height="4" rx="1.5" fill="#4B5563"/><path d="M11 7L4 19H18Z" fill="' + hex + '"/></svg>', "光"], ["fin", '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><rect x="8" y="2" width="6" height="18" rx="1" fill="' + finOf(rec)[1] + '" stroke="#9CA3AF"/></svg>', "幕板"]].forEach(function(s){
    var b = mk("button", ICO + ";min-width:40px;flex:1 1 0;padding:2px"); b.type = "button"; b.innerHTML = s[1] + "<span>" + s[2] + "</span>"; if ((s[0] === "fin") === fin0) b.dataset.on = "1"; b.onclick = function(){ P0.sel = s[0]; strip(); paint(); }; sw.appendChild(b); });
  if (!fin0){
    var r1 = row(), r2 = row();
    [["tape", 120, "広い"], ["line", 75, "ふつう"], ["narrow", 40, "狭い"]].forEach(function(q){ ico(r1, svgBeam(q[1], hex), q[2], !rec.cat && rec.led === q[0], function(){ change(function(x){ x.led = q[0]; delete x.cat; }); }); });
    KC.forEach(function(c){ ico(r1, svgSw(c[2]), c[1], rec.k === c[0], function(){ change(function(x){ x.k = c[0]; }); }); });
    if (!rec.cat) LM.forEach(function(c, i){ ico(r2, svgLm(i + 1), ["弱", "中", "強"][i], rec.lm === c[0], function(){ change(function(x){ x.lm = c[0]; }); }); });
    ico(r2, '<svg width="26" height="24" viewBox="0 0 26 24" aria-hidden="true"><rect x="3" y="10" width="20" height="4" rx="2" fill="#D1D5DB"/><rect x="3" y="10" width="12" height="4" rx="2" fill="#F5B940"/><rect x="13" y="6" width="4" height="12" rx="2" fill="#4B5563"/></svg>', "調光", !!rec.dim, function(){ change(function(x){ x.dim = x.dim ? 0 : 1; }); });
    ico(r2, '<svg width="26" height="24" viewBox="0 0 26 24" aria-hidden="true"><rect x="5" y="3" width="16" height="18" rx="2" fill="#fff" stroke="#6B7280"/><path d="M8 8h10M8 12h10M8 16h6" stroke="#6B7280" stroke-width="1.4"/></svg>', rec.cat ? (rec.cat.hinban || "カタログ") : "カタログ", !!rec.cat, catPick);
    ct.appendChild(r1); ct.appendChild(r2);
  } else {
    var r3 = row();
    [["c", "#F3F1EC", "", "白"], ["w", "#B08356", WOOD, "木目"], ["b", "#2B2B2B", "", "黒"]].forEach(function(f){ ico(r3, svgSw(f[1], f[2]), f[3], (rec.fin || "c") === f[0], function(){ change(function(x){ x.fin = f[0]; }); }); });
    ico(r3, '<svg width="26" height="24" viewBox="0 0 26 24" aria-hidden="true"><rect x="3" y="7" width="20" height="10" rx="2" fill="none" stroke="#9CA3AF" stroke-dasharray="3 2"/><path d="M4 20L22 4" stroke="#B91C1C" stroke-width="1.6"/></svg>', "なし", rec.on === 0, function(){ change(function(x){ x.on = x.on === 0 ? 1 : 0; }); });
    ico(r3, '<svg width="26" height="24" viewBox="0 0 26 24" aria-hidden="true"><path d="M7 7h12l-1 14H8z" fill="none" stroke="#B91C1C" stroke-width="1.6"/><path d="M5 7h16M10 4h6" stroke="#B91C1C" stroke-width="1.6" stroke-linecap="round"/></svg>', "消す", false, function(){ if (!confirm("この間接照明を消しますか？（戻すで戻せます）")) return; undo(); var L = list(), i = L.indexOf(rec); if (i >= 0) L.splice(i, 1); saveSoon(); close(true); say("間接照明を消しました（戻すで戻せます）"); });
    ct.appendChild(r3);
  }
  wrap.appendChild(sw); wrap.appendChild(ct); box.appendChild(wrap);
  if (P0.num) nums();
}
function nums(){   /* ［数字］：細かい数字を直す（指だけでは合わせにくい時） */
  if (!P0) return; var rec = byId(P0.id), nb = P0.nb; if (!rec) return; nb.innerHTML = ""; P0.inputs = {}; nb.style.display = P0.num ? "block" : "none"; if (!P0.num) return;
  (PS[rec.ty] || []).forEach(function(q){
    var row = mk("div", "margin:4px 0"), lb = mk("div", "display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--sub,#5B6673)");
    lb.appendChild(mk("span", "", q[1])); var vb = mk("button", "min-height:30px;padding:0 8px;border-radius:8px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:13px;font-weight:800;color:var(--ink,#18202A)"); vb.type = "button"; lb.appendChild(vb);
    var inp = document.createElement("input"); inp.type = "range"; inp.min = String(q[2]); inp.step = String(q[4]); inp.style.cssText = "width:100%;margin:2px 0 0"; inp.setAttribute("aria-label", q[1]);
    inp.addEventListener("pointerdown", function(){ undo(); }); inp.addEventListener("input", function(){ var r0 = byId(P0.id); if (!r0) return; r0.v[q[0]] = +inp.value; saveSoon(); paint(); });
    vb.onclick = function(){ var r0 = byId(P0.id); if (!r0) return; var s = prompt(q[1] + "（" + (q[0] === "t" ? "度" : "mm") + "）", String(r0.v[q[0]])); if (s == null) return; var n = parseFloat(String(s).replace(/[^\d.\-]/g, "")); if (!isFinite(n)) return; change(function(x){ x.v[q[0]] = n; }); };
    row.appendChild(lb); row.appendChild(inp); nb.appendChild(row); P0.inputs[q[0]] = { inp: inp, vb: vb, q: q };
  });
  var r = P0.r; if (r) nb.appendChild(mk("div", "font-size:12px;color:var(--sub,#5B6673);margin-top:4px", "長さ " + Math.round(r.len).toLocaleString("ja-JP") + " mm（壁の端から端）"));
  paint();
}
function catPick(){   /* じゅうちゃんのカタログ（group "間接照明"）から品を選ぶ */
  var C = window.CAT705; if (!C || !C.loadIndex){ say("カタログを読めませんでした"); return; }
  C.loadIndex().then(function(ix){
    var fs = arr(ix).filter(function(e){ return e && e.group === "間接照明"; });
    if (!fs.length){ say("間接照明のカタログは、まだ届いていません（今は仮の3種類で計算しています）"); return; }
    return Promise.all(fs.map(function(e){ return C.loadFile(e.file).then(function(j){ return { e: e, j: j }; }).catch(function(){ return null; }); })).then(function(L){
      if (!P0) return; var nb = P0.nb; P0.num = false; nb.style.display = "block"; nb.innerHTML = ""; nb.appendChild(mk("div", "font-size:12px;font-weight:800;color:var(--sub,#5B6673);margin:4px 0", "カタログの間接照明（押すと決まります）"));
      L.filter(Boolean).forEach(function(o){ var j = o.j || {}, pk = arr(j.pick), cn = function(id, v){ var p = pk.filter(function(q){ return q.id === id; })[0], q = p && arr(p.values).filter(function(x){ return x.id === v; })[0]; return q || {}; };
        nb.appendChild(mk("div", "font-size:12.5px;font-weight:800;margin:8px 0 4px", (j.makerName || j.maker || "") + "　" + (j.seriesName || j.series || "")));
        var row = mk("div", "display:flex;gap:6px;flex-wrap:wrap");
        /* CAD-1164：同じに見えるボタンをなくす。光色は K も出す（電球色2700K／3000K）、カバー・本体色など品ごとに違う選び目も出す。それでも同じ時は品番 */
        var rows = arr(j.base).filter(function(b){ return b && (b.part || "器具") === "器具" && b.teika > 0 && (b.len > 0 || b.perM > 0); }).slice(0, 60);
        var exP = pk.filter(function(p){ if (!p || p.id === "colorTemp" || p.id === "beam") return false; var s = {}; rows.forEach(function(b){ s[String(b[p.id])] = 1; }); return Object.keys(s).length > 1; });
        var lab = function(b){ var ct = cn("colorTemp", b.colorTemp), bm = cn("beam", b.beam); return [(ct.name || "") + (ct.k ? ct.k + "K" : ""), bm.name || ""].concat(exP.map(function(p){ return cn(p.id, b[p.id]).name || ""; })).filter(Boolean).join(" ") + " " + (b.len ? "L" + b.len : "1m") + "・" + yen(b.teika) + "円"; }, cnt = {};
        rows.forEach(function(b){ var t = lab(b); cnt[t] = (cnt[t] || 0) + 1; });
        rows.forEach(function(b){
          var t = lab(b); if (cnt[t] > 1 && b.hinban) t += "（" + b.hinban + "）";
          var bb = mk("button", CHIP, t); bb.type = "button";
          bb.onclick = function(){ nb.style.display = "none"; change(function(x){ x.cat = { file: o.e.file, maker: j.makerName || j.maker || "", mk: j.maker || "", hinban: b.hinban, teika: b.teika, len: b.len || 0, perM: b.perM || 0, lm: b.lm || 0, lmPerM: b.lmPerM || 0, deg: bm.deg || b.deg || 0, psu: b.psu || "", maxRun: b.maxRun || 0 }; if (ct.k) x.k = ct.k >= 4500 ? 5000 : ct.k >= 3200 ? 3500 : 2700; }); };
          row.appendChild(bb); });
        nb.appendChild(row); });
    });
  }).catch(function(){ say("カタログを読めませんでした"); });
}
function to3d(rec){
  var R3 = window.RITTAI; if (!R3 || !R3.open){ say("立体を開けませんでした"); return; }
  close(true);
  Promise.resolve(R3.open()).then(function(res){ if (res && res.ok === false) return; try { if (rec.room) R3.jump(rec.room); } catch(e){} try { R3.kan.night(true); R3.kan.refresh(); } catch(e){} setTimeout(function(){ open(rec.id, "3d"); }, 300); });
}

/* ---------- 形を選ぶ（新しく付ける・付いている物を直す） ---------- */
function chooser(ctx, where, roomId, p, M, wallId){
  var h = host(ctx), root = mk("div", "display:flex;flex-direction:column;gap:6px;padding:8px 10px;background:#fff;color:var(--ink,#18202A);max-height:64vh;overflow:auto"), room = roomOf(M, roomId); root.id = "kan1140pick";
  var top = mk("div", "display:flex;gap:6px;align-items:center"); top.appendChild(mk("div", "flex:1 1 auto;font-size:14px;font-weight:800", (room && (room.disp || room.name) ? (room.disp || room.name) + "の" : "") + "間接照明"));
  var bc = mk("button", GRY, "閉じる"); bc.type = "button"; bc.onclick = function(){ h.unmount(); }; top.appendChild(bc); root.appendChild(top);
  var ex = near(M, p, roomId);
  if (ex.length){ root.appendChild(mk("div", "font-size:12px;font-weight:700;color:var(--sub,#5B6673)", "付いている物を直す")); var r0 = mk("div", "display:flex;gap:6px;flex-wrap:wrap");
    ex.slice(0, 3).forEach(function(rec){ var b = mk("button", CHIP + CHON, TY[rec.ty].n + (rec.on === 0 ? "（なし）" : "")); b.type = "button"; b.dataset.on = "1"; b.onclick = function(){ h.unmount(); open(rec.id, ctx); }; r0.appendChild(b); }); root.appendChild(r0); }
  root.appendChild(mk("div", "font-size:12px;font-weight:700;color:var(--sub,#5B6673)", "新しく付ける（形を選ぶと、この壁の端から端まで付きます）"));
  var grid = mk("div", "display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px");
  var order = ORDER.slice().sort(function(a, b){ return (TY[b].w === where) - (TY[a].w === where); });
  var cvs = [];
  order.forEach(function(k){ var b = mk("button", "min-height:52px;padding:5px 5px 6px;border-radius:10px;border:1px solid " + (TY[k].w === where ? "var(--ai,#2563B0)" : "var(--line,#DCE3EB)") + ";background:#fff;font:inherit;text-align:left;color:var(--ink,#18202A)"); b.type = "button";
    if (TY[k].w === where) b.dataset.hl = "1";
    var cv = mk("canvas", "display:block;width:100%;height:88px;border-radius:7px;background:#0a0c11;margin-bottom:4px"); b.appendChild(cv); cvs.push([cv, k]);   /* CAD-1148：形の絵（夜の断面＝決める帯と同じ絵・同じ光の計算） */
    var dd = String(TY[k].d).split("。"); b.appendChild(mk("div", "font-size:13px;font-weight:800;padding:0 3px", TY[k].n)); b.appendChild(mk("div", "font-size:11px;color:var(--sub,#5B6673);line-height:1.35;padding:0 3px", dd[1] || dd[0]));
    b.onclick = function(){ var rec = make(k, roomId, p, M, wallId); h.unmount(); if (rec){ say(TY[k].n + "を付けました。下の帯で寸法・ライトを決めます"); open(rec.id, ctx); } }; grid.appendChild(b); });
  root.appendChild(grid); h.mount(root);
  requestAnimationFrame(function(){ cvs.forEach(function(q){ thumb(q[0], q[1]); }); });
}
/* CAD-1148：形を選ぶ札の小さい絵。はじめの寸法・LED（make と同じ）で断面を描く。横は部屋の側へ広げて、光がどこを照らすかも見せる */
function thumb(cv, k){ try {
  var rec = { ty: k, A: [0, 0], B: [3000, 0], n: [0, 1], v: {}, led: k === "corn" || k === "bal" ? "line" : "tape", lm: 800, k: 2700, fin: k === "step" || k === "flt" ? "w" : "c", on: 1 };
  var r = resolve(rec, null); if (!r) return; var bx = cv.getBoundingClientRect(), Wc = bx.width || 160, Hc = bx.height || 74, vw = r.G.vw, v2 = { x0: vw.x0, x1: vw.x1, y0: vw.y0, y1: vw.y1 };
  var need = (vw.y1 - vw.y0) * (Wc - 6) / (Hc - 6); if (need > v2.x1 - v2.x0) v2.x1 = Math.min(r.dp + 200, v2.x0 + need);
  drawSec(cv, r, Hc, { vw: v2, th: 1 });
} catch(e){ try { console.warn("CAD-1148 形の絵", e); } catch(x){} } }
function placeAt(p){   /* 平面図［置く］→間接照明→タップ */
  var M = mado(); if (!M || !M.ok){ say("図面を読めませんでした"); return { ok: false, why: "msg" }; }
  var room = roomAtPt(M, p), fc = faceNear(M, p, room ? room.id : null); if (!fc || fc.d > 1500){ say("付けたい部屋の壁の近くをタップしてください"); return { ok: false, why: "msg" }; }
  var rid47 = fc.f.room || (room && room.id); if (isUbRoom(rid47, M)){ say("⚠ " + UBWHY); return { ok: false, why: "msg", msg: UBWHY }; }   /* CAD-1148 */
  chooser("plan", "", rid47, p, M);
  return { ok: false, why: "msg" };
}
function from3d(h, pt){   /* 立体で壁・天井・床をタップ→帯の［間接照明］ */
  var M = mado(); if (!M || !M.ok || !h){ say("家のデータを読めませんでした"); return false; }
  var p = pt || [h.x, h.y], room = h.room || ((roomAtPt(M, p) || {}).id) || null;
  if (isUbRoom(room, M)){ say("⚠ " + UBWHY); return false; }   /* CAD-1148 */
  chooser("3d", h.kind, room, p, M, h.kind === "wall" ? h.wall : null); return true;
}

/* ---------- 平面図の記号：造作の外形（天井に付く物は破線）と LED の線（一点鎖線） ---------- */
function plan(g){
  if (!g) return; var L = list(); if (!L.length) return; var M = mado(), NS = "http://www.w3.org/2000/svg", gg = document.createElementNS(NS, "g"); gg.setAttribute("class", "zsym kan1140"); g.appendChild(gg);
  var E = function(tag, at){ var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); gg.appendChild(e); return e; };
  L.forEach(function(rec){ var r = null; try { r = resolve(rec, M, true); } catch(e){} if (!r) return;
    var P = function(x, u){ return [r.A[0] + r.e[0] * u + r.n[0] * x, r.A[1] + r.e[1] * u + r.n[1] * x]; }, f = r.G.foot, a = P(0, 0), b = P(0, r.len), c = P(f, r.len), d = P(f, 0), lx = r.G.L.x, la = P(lx, 0), lb = P(lx, r.len);
    E("path", { d: "M" + [a, b, c, d].map(function(q){ return q[0].toFixed(1) + " " + q[1].toFixed(1); }).join("L") + "Z", fill: rec.on === 0 ? "none" : "rgba(245,197,24,.10)", stroke: "#5B6673", "stroke-width": ".8", "stroke-dasharray": r.top ? "6 4" : "none" });
    if (rec.on !== 0) E("line", { x1: la[0].toFixed(1), y1: la[1].toFixed(1), x2: lb[0].toFixed(1), y2: lb[1].toFixed(1), stroke: "#D08A00", "stroke-width": "1.4", "stroke-dasharray": "10 3 2 3" });
  });
}

/* ---------- 見積：■ 間接照明 ---------- */
function put(C){
  if (!C || !Array.isArray(C.rows)) return; var L = list().filter(function(r){ return r && r.on !== 0; }); if (!L.length) return;
  var M = mado(), q = {}, nm = {}, sp = {}, out = [];
  var addQ = function(key, v, label, note){ if (!(v > 0)) return; q[key] = (q[key] || 0) + v; if (label) nm[key] = label; if (note){ sp[key] = sp[key] || []; if (sp[key].indexOf(note) < 0) sp[key].push(note); } };
  var cat = [];
  L.forEach(function(rec){ var r = resolve(rec, M, true); var m = r ? r.len / 1000 : (+rec.len || 0) / 1000; if (!(m > 0)) return; var T0 = TY[rec.ty];
    addQ("kanT1140" + rec.ty, m, null, T0.n); addQ("kanM1140" + rec.ty, m, null, T0.n); addQ(finOf(rec)[3], m, null, T0.n);
    if (rec.cat && rec.cat.teika > 0){ var c = rec.cat, per = c.perM > 0 ? c.perM : c.teika / Math.max(.1, c.len / 1000), rate = 65; try { if (typeof tkRatePct379 === "function") rate = tkRatePct379(c.mk || c.maker, "照明") || 65; } catch(e){} cat.push({ c: c, m: m, per: per, rate: rate }); }
    else addQ((LT[rec.led] || LT.tape).key, m, null, (LT[rec.led] || LT.tape).s + " " + lmOf(rec) + "lm/m");
    if (!(rec.cat && rec.cat.psu === "内蔵")) addQ("kanP1140", Math.max(1, Math.ceil(m * 1000 / ((rec.cat && rec.cat.maxRun) || 5000))), null, "LED " + (rec.cat && rec.cat.maxRun ? rec.cat.maxRun / 1000 : 5) + "mごとに1台");
    addQ("kanE1140", 1); addQ("kanW1140", 6, null, "1か所6m（スイッチ・電源まで。仮）"); if (rec.dim) addQ("kanD1140", 1);
  });
  var add = function(key, unit){ var v = q[key]; if (!(v > 0)) return; var w = workP(key), qq = unit === "m" ? Math.round(v * 100) / 100 : v, name = ""; try { name = (WORK.filter(function(x){ return x[0] === key; })[0] || [])[1] || key; } catch(e){ name = key; }
    out.push({ name: name.replace(/（仮）$/, ""), spec: qq + unit + " × " + yen(w.p) + "円" + (sp[key] ? "（" + sp[key].join("・") + "）" : ""), qty: "", cost: qq * w.p, avg: w.avg, miss: !w.p, fix: { kind: "work", key: key }, q: qq }); };
  ORDER.forEach(function(k){ add("kanT1140" + k, "m"); });
  ORDER.forEach(function(k){ add("kanM1140" + k, "m"); });
  ["kanF1140c", "kanF1140w", "kanF1140b", "kanL1140tape", "kanL1140line", "kanL1140narrow"].forEach(function(k){ add(k, "m"); });
  cat.forEach(function(o){ var cost = o.m * o.per * o.rate / 100; out.push({ name: "間接照明 LED " + (o.c.maker || "") + " " + (o.c.hinban || ""), spec: (Math.round(o.m * 100) / 100) + "m × 定価" + yen(o.per) + "円/m × 掛率" + o.rate + "%", qty: "", cost: cost, avg: cost, miss: false, q: o.m }); });
  add("kanP1140", "台"); add("kanE1140", "か所"); add("kanW1140", "m"); add("kanD1140", "か所");
  if (!out.length) return;
  var at = -1; C.rows.forEach(function(r, i){ if (at < 0 && r && r.grp && /諸経費|交通費|近隣/.test(r.grp)) at = i; }); if (at < 0) at = C.rows.length;
  Array.prototype.splice.apply(C.rows, [at, 0, { grp: "■ 間接照明" }].concat(out));
  C.genka = (C.genka || 0) + out.reduce(function(a, r){ return a + (r.cost || 0); }, 0);   /* 諸経費（％）の元にも入れる */
}

window.KAN1140 = { v: 2, isUb: isUbRoom, TY: TY, PS: PS, ORDER: ORDER, placeAt: placeAt, from3d: from3d, open: open, close: close, runs: runs, resolve: resolve, plan: plan, put: put, list: list, make: make,
  geo: geo, samp: samp, judge: judge, handsOf: function(rec, G){ return hands(rec, G).filter(function(h){ return h.ax !== "r"; }); }, hand3d: hand3d, isOpen: function(){ return !!P0; },
  _hs: function(){ if (!P0 || !P0.T) return null; var rc = P0.cv.getBoundingClientRect(); return P0.hs.map(function(h, i){ var p = (P0.T.hp && P0.T.hp[i]) || hp(h, P0.T, P0.r.G); return { nm: h.nm, ax: h.ax, x: rc.left + p[0], y: rc.top + p[1] }; }); },   /* 検査用：つかむ所の画面の点 */
  _v: function(){ var r = P0 && byId(P0.id); return r ? JSON.parse(JSON.stringify(r.v)) : null; } };
})();
