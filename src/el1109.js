// @block el1109
/* ===== CAD-1109（翔伍 12/14「新築の場合もある程度引っ張って分岐させるよね？その分岐がどんだけ分岐して良いのかも詳しく調べて、ここは分電盤からとか正確に出るように」）=====
   電気を「器具の取付（か所）」「電線（m）」「回路（ブレーカー）」に分けて見積もる。
   調べた決まり（12/14・パナソニックの資料／内線規程）：
     ・1つの回路は20A（100Vで2000W）まで、1つのコンセントは1500Wまで。何か所までという数の決まりは無く、使う電気の量で決まる
     ・1部屋1回路がおすすめ。キッチンの普通のコンセントは2回路
     ・専用回路（分電盤から1台1回路）：エアコン・電子レンジ・食洗機・IH・洗濯乾燥機・温水便座・エコキュートなど
     ・20Aの回路は電線1.6mm以上、30Aは2.6mm以上
   アプリの決まり（目安・翔伍 OK 12/14）：
     ・1回路のコンセントは8か所まで（PER）。照明は階ごとに1回路（20か所まで）
     ・専用回路は VVF2.0-2C、ほかは VVF1.6-2C
     ・電線の道：天井裏（または床下）を壁に沿ってカクカク（縦横の和）。器具の所で上り下り、ボックスの所に余り0.3m
       1階のコンセントは 新築＝天井から下ろす／リフォーム＝床下から。2階の低い物（コンセント）は2階の床の中（1階の天井裏）から
     ・リフォーム：新しい照明は同じ部屋の今の照明から（今の照明が図面に無い時は部屋の真ん中にあるとして）。
       新しいコンセントは、1部屋2か所までは近くの今のコンセント（約1.8m先とする）から分ける。3か所からは分電盤から新しい回路。
       エアコンなど専用回路の物は分電盤から（ブレーカー1回路増）。トイレ・洗濯機・キッチンは今のコンセントを使う
     ・新築：専用回路の物（エアコン・温水便座・洗濯機・電子レンジ）は1台1回路。近くにコンセントが置いて無ければ、その物の所に専用コンセントを足す
   IH・食洗機・エコキュート・ユニットバスは、今まで通り設備の「電気工事」の行（配線込み）のまま（二重に数えない）
   今までの「1か所いくら（配線込み）」の行は、取付だけの値段の行に替える（el1109k）。設備の電気工事（電気の追加工事の行）は今まで通り */
(function(){
"use strict";
if (window.EL1109) return;
var PER = 8, LPER = 20, RFBR = 2, FUT = .45, SLACK = .3, UNDER = .4, INTO = .2, RFNEAR = 1.8;
try { WORK.push(
  ["eT1109o", "電気 コンセント 取付（器具・ボックス・結線。配線は別）（仮）", "円/か所", 0, 2500],
  ["eT1109s", "電気 スイッチ 取付（器具・ボックス・結線。配線は別）（仮）", "円/か所", 0, 2500],
  ["eT1109d", "電気 ダウンライト 新設 取付（LED器具込み。配線は別）（仮）", "円/か所", 0, 6500],
  ["eT1109c", "電気 シーリング 新設 取付（引掛シーリング。配線は別）（仮）", "円/か所", 0, 3000],
  ["eT1109r", "電気 ライティングレール 新設 取付（配線は別）（仮）", "円/か所", 0, 6000],
  ["eT1109w", "電気 壁付け照明 取付（器具は別。配線は別）（仮）", "円/か所", 0, 3000],
  ["eT1109a", "電気 エアコン用コンセント 取付（配線は別）（仮）", "円/か所", 0, 3000],
  ["eT1109u", "電気 USBコンセント 取付（配線は別）（仮）", "円/か所", 0, 5000],
  ["eT1109m", "電気 人感センサー・調光スイッチ 取付（配線は別）（仮）", "円/か所", 0, 8000],
  ["eW1109a", "電気 配線 VVF1.6-2C（照明・コンセント・スイッチ・材工）（仮）", "円/m", 0, 350],
  ["eW1109b", "電気 配線 VVF2.0-2C（専用回路・材工）（仮）", "円/m", 0, 500],
  ["eB1109", "電気 回路の増設（分岐ブレーカー・材工）（仮）", "円/回路", 0, 5000],
  ["eR1109", "電気 リフォームの通線の手間（今の壁・床下・天井裏に通す）（仮）", "円/か所", 0, 5000]
); } catch(e){}
try { [["eT1109o", 12], ["eT1109s", 12], ["eT1109d", 10], ["eT1109c", 12], ["eT1109r", 6], ["eT1109w", 8], ["eT1109a", 8], ["eT1109u", 10], ["eT1109m", 8], ["eW1109a", 120], ["eW1109b", 80], ["eB1109", 6], ["eR1109", 4]].forEach(function(q){ PH_RATE[q[0]] = ["denki", q[1]]; }); } catch(e){}   /* 工程表：電気の日数 */

/* ---------- 今までの「1か所いくら（配線込み）」→ 取付だけ ---------- */
var MAP = { tConsent: "eT1109o", fxSwitch: "eT1109s", ltDownNew: "eT1109d", ltCeilNew: "eT1109c", ltRailNew: "eT1109r", fxSconce: "eT1109w", acOutlet: "eT1109a", fxUsb: "eT1109u", fxSensor: "eT1109m", fxDimmer: "eT1109m" };
function on(){ try { return S.mode === "rf" || S.mode === "zo"; } catch(e){ return false; } }
window.el1109k = function(key, name){ return on() && MAP[key] ? [MAP[key], name + "（取付・配線は別の行）"] : [key, name]; };

/* ---------- 図面から電気の物を集める（階ごと） ---------- */
var KIND = { outlet: "o", usb: "o", "switch": "s", dimmer: "s", sensor: "s", sconce: "l", indirect: "l", duct: "l", aircon: "ac" };
var ZD = { outlet: 300, usb: 300, "switch": 1200, dimmer: 1200, sensor: 2200, sconce: 1800, indirect: 2300, duct: 2350, aircon: 2175, panel: 1800 };
function one(fi){
  var D = { fi: fi, ch: (+S.ch || 2400) / 1000, dev: [], panel: null, rooms: {} };
  var R = null; try { R = roomsCalc(); } catch(e){}
  var room = function(cid){ if (cid == null || D.rooms[cid]) return; var r = R && R.byCid ? R.byCid[cid] : null; if (!r) return; var n = ""; try { n = roomLbl(r) || ""; } catch(e){} D.rooms[cid] = { nm: n, p: r.p ? r.p.slice() : null }; };
  var at = function(x, y){ try { var q = roomAt(x, y); return q && q.cid != null ? q.cid : null; } catch(e){ return null; } };
  var g = null; try { g = fxProj(); } catch(e){}
  (S.fx || []).forEach(function(f){
    if (!f || (!KIND[f.k] && f.k !== "panel")) return;
    var p; try { var w = fxWall(g, f.w), u = (+f.u || 0) + ((typeof FK !== "undefined" && FK[f.k] && FK[f.k][1] === "seg") ? (+f.len || 0) / 2 : 0); p = [w.a[0] + w.ux * u, w.a[1] + w.uy * u]; } catch(e){ return; }
    var z = (+f.z || ZD[f.k] || 300) / 1000;
    if (f.k === "panel"){ if (!D.panel) D.panel = { x: p[0], y: p[1], z: z }; return; }
    var cid = null; try { cid = fxRoom839(g, f); } catch(e){} room(cid);
    D.dev.push({ t: KIND[f.k], k: f.k, x: p[0], y: p[1], z: z, cid: cid, fi: fi, nw: true });
  });
  (S.lights || []).forEach(function(l){ if (!l || typeof l.x !== "number") return; var a = l.act || "new", cid = at(l.x, l.y); room(cid);
    D.dev.push({ t: "l", k: l.k, x: l.x, y: l.y, z: D.ch, cid: cid, fi: fi, nw: a === "new" }); });
  (S.tenken || []).forEach(function(o){ var t = { acout: "ac", wc: "wc", senpan: "wm", kitchen: "mw" }[o.k]; if (!t || typeof o.x !== "number") return; var cid = at(o.x, o.y); room(cid);
    D.dev.push({ t: t, k: o.k, x: o.x, y: o.y, z: t === "ac" ? D.ch - .2 : t === "wc" ? .3 : 1.1, cid: cid, fi: fi, nw: true }); });
  return D;
}
function floors(){
  if (!Array.isArray(S.fl) || S.fl.length < 2) return [one(S.fi || 0)];
  var keep = flSnap(), cur = S.fi || 0, out = [];
  try { S.fl.forEach(function(f, i){ flLoad(i === cur ? keep : f.snap); out.push(one(i)); }); }
  finally { flLoad(keep); }
  return out;
}

/* ---------- 電線の道の長さ（m） ---------- */
var CH = [], RF = false;
function low(d){ return d.z < 1 && (d.t === "o" || d.t === "wc"); }
function sp(d){ return !low(d) ? d.fi : d.fi === 0 ? (RF ? -1 : 0) : d.fi - 1; }   /* 通す所：-1＝1階の床下、k＝k階の天井裏 */
function ch(i){ return CH[i] != null ? CH[i] : 2.4; }
function rise(a, b){ if (a === b) return 0; var lo = Math.min(a, b), hi = Math.max(a, b), s = 0; for (var j = lo + 1; j <= hi; j++) s += j === 0 ? ch(0) + UNDER : ch(j) + FUT; return s; }
function vert(d, s){ return s === d.fi ? Math.max(0, ch(d.fi) - d.z) + INTO : d.z + (s === -1 ? UNDER : INTO); }
function man(a, b){ return (Math.abs(a.x - b.x) + Math.abs(a.y - b.y)) / 1000; }
function hop(a, b){ var sa = sp(a), sb = sp(b); return vert(a, sa) + rise(sa, sb) + man(a, b) + vert(b, sb) + 2 * SLACK; }
function hopP(P, d){ var sd = sp(d), best = Infinity; [P.fi, P.fi - 1].forEach(function(s){ if (s < -1 || (s === -1 && !RF)) return; var v = vert(P, s) + rise(s, sd) + man(P, d) + vert(d, sd) + 2 * SLACK; if (v < best) best = v; }); return best; }
function chain(P, list){   /* 分電盤から一番近い物へ、そこから一番近い物へ…と送る。返り {len, seq（送る順）} */
  var rest = list.slice(), L = 0, cur = null, seq = [];
  while (rest.length){ var bi = 0, bd = Infinity; rest.forEach(function(d, i){ var v = cur ? hop(cur, d) : hopP(P, d); if (v < bd){ bd = v; bi = i; } }); L += bd; cur = rest.splice(bi, 1)[0]; seq.push(cur); }
  return { len: L, seq: seq };
}
function grow(src, list){   /* 今ある所（src）から、近い順に送る（リフォーム）。返り {len, ed（[から, へ]）} */
  var con = src.slice(), rest = list.slice(), L = 0, ed = [];
  while (rest.length && con.length){ var bi = 0, bc = null, bd = Infinity; rest.forEach(function(d, i){ con.forEach(function(c){ var v = hop(c, d); if (v < bd){ bd = v; bi = i; bc = c; } }); }); L += bd; var nd = rest.splice(bi, 1)[0]; ed.push([bc, nd]); con.push(nd); }
  return { len: L, ed: ed };
}
function chunks(a, n){ var o = []; for (var i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; }
function dist(a, b){ return Math.hypot(a.x - b.x, a.y - b.y); }
function byRoom(list){ var m = {}; list.forEach(function(d){ var k = String(d.cid); (m[k] = m[k] || []).push(d); }); return m; }
function rn(D, d){ return ((D.rooms[String(d.cid)] || {}).nm) || ""; }
function rns(D, list){ var u = []; list.forEach(function(d){ var n = rn(D, d); if (n && u.indexOf(n) < 0) u.push(n); }); return u.length > 2 ? u.slice(0, 2).join("・") + "ほか" : u.join("・"); }
function flNm(i){ try { return (S.fl && S.fl[i] && S.fl[i].name) || (i + 1) + "階"; } catch(e){ return (i + 1) + "階"; } }
function panelPt(F, out){
  for (var i = 0; i < F.length; i++) if (F[i].panel) return { x: F[i].panel.x, y: F[i].panel.y, z: F[i].panel.z, fi: i, t: "p" };
  var D0 = F[0], ks = Object.keys(D0.rooms), pick = null;
  [/玄関/, /洗面|脱衣/, /キッチン|台所/, /ホール|廊下/].some(function(re){ var k = ks.filter(function(k){ return re.test(D0.rooms[k].nm) && D0.rooms[k].p; })[0]; if (k){ pick = D0.rooms[k]; return true; } return false; });
  out.note.push(pick ? "分電盤は図面に無いので「" + pick.nm + "」の所として計算（［置く］で分電盤を置くと正確になります）" : "分電盤は図面に無いので、器具からいちばん遠い家の角として計算（［置く］で分電盤を置くと正確になります）");
  if (pick) return { x: pick.p[0], y: pick.p[1], z: 1.8, fi: 0, t: "p", as: true };
  /* CAD-1198：家の角は、器具の集まりからいちばん遠い角（前は左上の角に決め打ち＝鏡に映した家で電線の長さが変わった。足りないより余る方） */
  var b = null; try { b = bbox(); } catch(e){} if (!b) return { x: 0, y: 0, z: 1.8, fi: 0, t: "p", as: true };
  var dv = (D0.dev || []), cx = 0, cy = 0, far = [b.x0, b.y0], fd = -1; dv.forEach(function(d){ cx += d.x / dv.length; cy += d.y / dv.length; });
  var mk = { fx: 1, fy: 1 }; try { if (window.MUKI1198) mk = MUKI1198.ie(); } catch(e){}   /* 同じ遠さの角が2つある時は、家の形から決めた向きの手前 */
  var lessC = function(p, q){ return mk.fx * p[0] < mk.fx * q[0] - 0.5 || (Math.abs(p[0] - q[0]) <= 0.5 && mk.fy * p[1] < mk.fy * q[1] - 0.5); };
  if (dv.length) [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]].forEach(function(c){ var d = Math.hypot(c[0] - cx, c[1] - cy); if (d > fd + 0.5 || (Math.abs(d - fd) <= 0.5 && lessC(c, far))){ fd = d; far = c; } });
  else far = [mk.fx > 0 ? b.x0 : b.x1, mk.fy > 0 ? b.y0 : b.y1];
  return { x: far[0], y: far[1], z: 1.8, fi: 0, t: "p", as: true };
}
var SMALL = /トイレ|便所|廊下|ホール|玄関|洗面|脱衣|収納|クローゼット|ＷＩＣ|WIC|納戸|階段|物入/;
var EQN = { wc: ["温水便座", "便座"], wm: ["洗濯機", "洗濯"], mw: ["電子レンジ", "レンジ"] };
function nearest(s, list){ var b = null, bv = Infinity; list.forEach(function(l){ var v = hop(s, l); if (v < bv){ bv = v; b = l; } }); return b ? { l: b, v: bv } : null; }

/* ---------- 新築：回路を組む（回路ごとに 送る順・長さ・つなぐ物 を残す＝電灯コンセント図に描く） ---------- */
function planNew(F){
  var o = { a: 0, b: 0, nL: 0, nO: 0, nD: 0, imp: { o: 0, ac: 0 }, br: 0, rw: 0, note: [], ded: [], cir: [], legs: [] };
  var P = panelPt(F, o); o.P = P;
  F.forEach(function(D){
    var L = D.dev.filter(function(d){ return d.t === "l"; }), SW = D.dev.filter(function(d){ return d.t === "s"; }), O = D.dev.filter(function(d){ return d.t === "o"; }),
        AC = D.dev.filter(function(d){ return d.t === "ac"; }), EQ = D.dev.filter(function(d){ return d.t === "wc" || d.t === "wm" || d.t === "mw"; });
    /* 専用回路：エアコン（室内機とエアコン用コンセントは1つに）・温水便座・洗濯機・電子レンジ */
    var acs = []; AC.forEach(function(d){ if (!acs.some(function(q){ return dist(q, d) < 1500; })) acs.push(d); });
    acs.forEach(function(d){ if (d.k === "aircon" && !AC.some(function(q){ return q.k === "acout" && dist(q, d) < 1500; })) o.imp.ac++; var v = hopP(P, d); o.b += v; o.nD++; o.ded.push("エアコン");
      o.cir.push({ typ: "d", nm: "エアコン" + (rn(D, d) ? "（" + rn(D, d) + "）" : ""), len: v, cab: "2.0", seq: [d], home: true }); });
    EQ.forEach(function(d){
      var nr = O.filter(function(q){ return q.cid === d.cid && dist(q, d) < 1200; }).sort(function(p, q){ return dist(p, d) - dist(q, d); })[0];
      if (nr) O.splice(O.indexOf(nr), 1); else o.imp.o++;
      var t = nr || d, v = hopP(P, t); o.b += v; o.nD++; o.ded.push(EQN[d.t][0]);
      o.cir.push({ typ: "d", nm: EQN[d.t][0] + (rn(D, d) ? "（" + rn(D, d) + "）" : ""), len: v, cab: "2.0", seq: [t], home: true, eq: nr ? null : d, eqn: EQN[d.t][1] });
    });
    /* 照明：階ごとに1回路（20か所まで）。スイッチは同じ部屋の一番近い照明まで（その階の照明の回路に数える） */
    chunks(L, LPER).forEach(function(c, i){ var r = chain(P, c); o.a += r.len; o.nL++; o.cir.push({ typ: "l", nm: "照明 " + flNm(D.fi) + (i ? "（" + (i + 1) + "）" : "") + "・" + c.length + "か所", len: r.len, cab: "1.6", seq: r.seq, home: true, legs: [] }); });
    var lc = o.cir.filter(function(c){ return c.typ === "l" && c.seq[0] && c.seq[0].fi === D.fi; })[0];
    SW.forEach(function(s){ var c = L.filter(function(l){ return l.cid === s.cid; }); if (!c.length) c = L.filter(function(l){ return dist(l, s) < 6000; }); var nb = nearest(s, c); if (!nb) return;
      o.a += nb.v; if (lc){ lc.len += nb.v; lc.legs.push([s, nb.l]); } else o.legs.push([s, nb.l]); });
    if (lc && lc.legs.length) lc.nm += "・スイッチ" + lc.legs.length;
    /* 普通のコンセント：1部屋1回路（8か所まで）。キッチンの近く（3m）は2回路。小さい所（トイレ・廊下・玄関・洗面など2か所まで）はまとめる */
    var G = [], small = [], M = byRoom(O);
    Object.keys(M).forEach(function(k){
      var list = M[k], nm = (D.rooms[k] || {}).nm || "", kd = D.dev.filter(function(d){ return d.t === "mw" && String(d.cid) === k; })[0];
      if (kd || /キッチン|台所/.test(nm)){
        var K = kd ? list.filter(function(q){ return dist(q, kd) < 3000; }) : list.slice(), rest = list.filter(function(q){ return K.indexOf(q) < 0; });
        if (K.length >= 2){ K.sort(function(p, q){ return kd ? dist(p, kd) - dist(q, kd) : (p.x + p.y) - (q.x + q.y); }); G.push({ k: 1, l: K.filter(function(_, i){ return i % 2 === 0; }) }, { k: 1, l: K.filter(function(_, i){ return i % 2 === 1; }) }); }
        else rest = rest.concat(K);
        if (rest.length) G.push({ l: rest }); return;
      }
      if (SMALL.test(nm) && list.length <= 2){ small = small.concat(list); return; }
      G.push({ l: list });
    });
    if (small.length) G.push({ l: small });
    G.forEach(function(gq){ chunks(gq.l, PER).forEach(function(c){ var r = chain(P, c); o.a += r.len; o.nO++;
      o.cir.push({ typ: "o", nm: "コンセント " + (rns(D, c) || flNm(D.fi)) + (gq.k ? "（キッチン）" : "") + "・" + c.length + "か所", len: r.len, cab: "1.6", seq: r.seq, home: true }); }); });
  });
  var ord = { l: 0, o: 1, d: 2 }; o.cir.sort(function(a, b){ return ord[a.typ] - ord[b.typ]; }); o.cir.forEach(function(c, i){ c.no = String(i + 1); });
  return o;
}
/* ---------- リフォーム：近くからつなぐ／分電盤から ---------- */
function planRf(F){
  var o = { a: 0, b: 0, nL: 0, nO: 0, nD: 0, imp: { o: 0, ac: 0 }, br: 0, rw: 0, note: [], ded: [], near: 0, nearO: 0, far: 0, cir: [], legs: [], P: null };
  var needP = function(){ if (!o.P) o.P = panelPt(F, o); return o.P; }, ctr = 0;
  F.forEach(function(D){
    var Ln = D.dev.filter(function(d){ return d.t === "l" && d.nw; }), Lx = D.dev.filter(function(d){ return d.t === "l" && !d.nw; }),
        SW = D.dev.filter(function(d){ return d.t === "s"; }), O = D.dev.filter(function(d){ return d.t === "o"; }), AC = D.dev.filter(function(d){ return d.t === "ac"; });
    var lrec = {};   /* 部屋ごとの照明の記録（スイッチの線をここに数える） */
    /* 新しい照明：同じ部屋の今の照明から（無ければ部屋の真ん中の今の照明から） */
    var ML = byRoom(Ln);
    Object.keys(ML).forEach(function(k){
      var src = Lx.filter(function(d){ return String(d.cid) === k; }), nm = (D.rooms[k] || {}).nm || "";
      if (!src.length){ var rm = D.rooms[k]; if (rm && rm.p){ src = [{ x: rm.p[0], y: rm.p[1], z: D.ch, fi: D.fi, t: "l", as: true }]; ctr++; } }
      if (!src.length){ var r = chain(needP(), ML[k]); o.a += r.len; o.br++; o.far += ML[k].length; lrec[k] = { typ: "l", nm: "照明 " + nm + "（新しい回路）・" + ML[k].length + "か所", len: r.len, cab: "1.6", seq: r.seq, home: true, legs: [] }; }
      else { var g2 = grow(src, ML[k]); o.a += g2.len; o.near += ML[k].length; lrec[k] = { typ: "n", nm: "照明 " + nm + "（今の照明から）・" + ML[k].length + "か所", len: g2.len, cab: "1.6", ed: g2.ed, home: false, legs: [] }; }
      o.rw += ML[k].length; o.cir.push(lrec[k]);
    });
    /* スイッチ：同じ部屋の照明（新しい物・今の物）まで */
    SW.forEach(function(s){ var k = String(s.cid), c = Ln.concat(Lx).filter(function(l){ return l.cid === s.cid; }); if (!c.length){ var rm = D.rooms[k]; if (rm && rm.p) c = [{ x: rm.p[0], y: rm.p[1], z: D.ch, fi: D.fi, t: "l", as: true }]; }
      var nb = nearest(s, c); o.rw++; if (!nb) return; o.a += nb.v;
      if (lrec[k]){ lrec[k].len += nb.v; lrec[k].legs.push([s, nb.l]); }
      else { lrec[k] = { typ: "n", nm: "スイッチ " + rn(D, s) + "（今の照明へ）", len: nb.v, cab: "1.6", home: false, legs: [[s, nb.l]] }; o.cir.push(lrec[k]); } });
    /* 新しいコンセント：1部屋2か所までは近くの今のコンセントから、3か所からは分電盤から新しい回路 */
    var MO = byRoom(O);
    Object.keys(MO).forEach(function(k){ var list = MO[k], nm = (D.rooms[k] || {}).nm || "";
      if (list.length <= RFBR){ var L1 = 0; list.forEach(function(d){ var s = sp(d); L1 += vert(d, s) + RFNEAR + vert({ z: .3, fi: d.fi }, s) + 2 * SLACK; o.near++; o.nearO++; }); o.a += L1;
        o.cir.push({ typ: "n", nm: "コンセント " + nm + "（今のコンセントから）・" + list.length + "か所", len: L1, cab: "1.6", near1: list.slice(), home: false }); }
      else { chunks(list, PER).forEach(function(c){ var r = chain(needP(), c); o.a += r.len; o.br++; o.nO++; o.cir.push({ typ: "o", nm: "コンセント " + nm + "（新しい回路）・" + c.length + "か所", len: r.len, cab: "1.6", seq: r.seq, home: true }); }); o.far += list.length; }
      o.rw += list.length;
    });
    /* エアコン：分電盤から専用回路 */
    var acs = []; AC.forEach(function(d){ if (!acs.some(function(q){ return dist(q, d) < 1500; })) acs.push(d); });
    acs.forEach(function(d){ if (d.k === "aircon" && !AC.some(function(q){ return q.k === "acout" && dist(q, d) < 1500; })) o.imp.ac++; var v = hopP(needP(), d); o.b += v; o.br++; o.nD++; o.rw++; o.ded.push("エアコン"); o.far++;
      o.cir.push({ typ: "d", nm: "エアコン" + (rn(D, d) ? "（" + rn(D, d) + "）" : ""), len: v, cab: "2.0", seq: [d], home: true }); });
  });
  if (ctr) o.note.push("今の照明が図面に無い部屋は、部屋の真ん中に今の照明があるとして計算");
  if (o.nearO) o.note.push("今のコンセントは図面に無いので、約" + RFNEAR + "m先の今のコンセントから分けるとして計算");
  var ord = { l: 0, o: 1, d: 2, n: 3 }, n = 0; o.cir.sort(function(a, b){ return ord[a.typ] - ord[b.typ]; }); o.cir.forEach(function(c){ c.no = c.home ? "新" + (++n) : ""; });
  return o;
}
function plan(){
  if (!on()) return null;
  var F = floors(); CH = F.map(function(d){ return d.ch; }); RF = S.mode === "rf";
  var any = F.some(function(D){ return D.dev.some(function(d){ return d.nw; }); }); if (!any) return null;
  var R = RF ? planRf(F) : planNew(F); R.rf = RF; R.ch = CH.slice();
  if (!R.P) for (var i = 0; i < F.length; i++) if (F[i].panel){ R.P = { x: F[i].panel.x, y: F[i].panel.y, z: F[i].panel.z, fi: i, t: "p" }; break; }
  LAST = R; return R;
}

/* ---------- 電灯コンセント図に描く（CAD-1110 翔伍 12/14「図で見れる様にして」）----------
   回路ごとに色と番号。送る順に線（実線＝天井裏、破線＝床下）。分電盤へ戻る所は矢印と回路の番号。スイッチ→照明は弧。
   リフォームの「今の物から」は灰色（今の照明の所に「既」、今のコンセントから分ける所に「既設より」）。下に回路表 */
var LAST = null, PAL = ["#C2410C", "#1D4ED8", "#047857", "#7C3AED", "#BE185D", "#0E7490", "#A16207", "#4D7C0F", "#9F1239", "#3730A3"];
var TY = { l: "照明", o: "コンセント", d: "専用回路", n: "今の物から" };
try { if (typeof withFloor416 === "function" && !withFloor416.__e1110){ var wf0 = withFloor416; withFloor416 = function(fl, fn){ var pv = window.__fl1110; window.__fl1110 = fl - 1; try { return wf0(fl, fn); } finally { window.__fl1110 = pv; } }; withFloor416.__e1110 = true; } } catch(e){}   /* 図面集で今どの階を描いているか */
function cached(){ var sw = window.__fl1110 != null && window.__fl1110 !== (S.fi || 0); if (!sw){ try { plan(); } catch(e){} } return LAST; }   /* 階を入れ替えて描いている間は、先に組んだ物を使う */
function f1(v){ return (+v).toFixed(1); }
function draw(F, fi){
  var R = cached(); if (!R || !R.cir || !R.cir.length) return null;
  RF = R.rf; CH = R.ch;
  var g = "", rows = [], on = function(d){ return !!d && d.fi === fi; }, pt = function(d){ return F.P([d.x, d.y]); };
  var ln = function(A, B, c, dash){ return '<line x1="' + f1(A[0]) + '" y1="' + f1(A[1]) + '" x2="' + f1(B[0]) + '" y2="' + f1(B[1]) + '" stroke="' + c + '" stroke-width="0.9"' + (dash ? ' stroke-dasharray="3 2"' : "") + "/>"; };
  var tx = function(x, y, t, c, fs, anc){ return '<text x="' + f1(x) + '" y="' + f1(y) + '" text-anchor="' + (anc || "middle") + '" style="font-size:' + (fs || 6) + "px;fill:" + c + ';font-weight:700">' + String(t).replace(/[&<>]/g, "") + "</text>"; };
  var arrow = function(A, u, c, no){   /* 分電盤へ（矢印と回路の番号） */
    var T = [A[0] + u[0] * 11, A[1] + u[1] * 11], n = [-u[1], u[0]];
    return ln(A, T, c) + '<path d="M' + f1(T[0]) + " " + f1(T[1]) + " L" + f1(T[0] - u[0] * 3.4 + n[0] * 1.7) + " " + f1(T[1] - u[1] * 3.4 + n[1] * 1.7) + " L" + f1(T[0] - u[0] * 3.4 - n[0] * 1.7) + " " + f1(T[1] - u[1] * 3.4 - n[1] * 1.7) + 'Z" fill="' + c + '"/>' + tx(T[0] + u[0] * 5, T[1] + u[1] * 5 + 2, no, c, 6.5); };
  R.cir.forEach(function(c, ci){
    var s = c.seq || [], mine = s.some(on) || (c.ed || []).some(function(e){ return on(e[1]); }) || (c.legs || []).some(function(l){ return on(l[0]); }) || (c.near1 || []).some(on);
    if (!mine) return;
    var col = c.typ === "n" ? "#6B7280" : PAL[ci % PAL.length];
    for (var i = 1; i < s.length; i++){ var A = s[i - 1], B = s[i];
      if (on(A) && on(B)) g += ln(pt(A), pt(B), col, sp(A) === -1 || sp(B) === -1);
      else if (on(B) || on(A)){ var X = on(B) ? B : A, Y = on(B) ? A : B, q = pt(X); g += tx(q[0] + 5, q[1] - 4, Y.fi > X.fi ? "↑" + flNm(Y.fi) : "↓" + flNm(Y.fi), col, 5.5, "start"); } }
    if (c.home && on(s[0])){ var q0 = pt(s[0]), u = [0, -1];
      if (R.P){ var pp = F.P([R.P.x, R.P.y]), dx = pp[0] - q0[0], dy = pp[1] - q0[1], dl = Math.hypot(dx, dy); if (dl > 1) u = [dx / dl, dy / dl]; }
      g += arrow(q0, u, col, c.no) + (R.P && R.P.fi !== fi ? tx(q0[0] + u[0] * 11, q0[1] + u[1] * 11 + 9, flNm(R.P.fi) + "の分電盤へ", col, 4.8) : ""); }
    (c.ed || []).forEach(function(e){ if (!on(e[1])) return; var A = pt(e[0]), B = pt(e[1]); g += ln(A, B, col); if (e[0].as) g += '<circle cx="' + f1(A[0]) + '" cy="' + f1(A[1]) + '" r="3.4" fill="#fff" stroke="' + col + '" stroke-width="0.7" stroke-dasharray="1.5 1"/>' + tx(A[0], A[1] + 2, "既", col, 4.6); });
    (c.near1 || []).forEach(function(d){ if (!on(d)) return; var A = pt(d), B = [A[0] + 7, A[1] - 7]; g += ln(A, B, col, true) + tx(B[0] + 1, B[1] - 1, "既設より", col, 4.8, "start"); });
    (c.legs || []).forEach(function(l){ if (!on(l[0])) return; var A = pt(l[0]), B = pt(l[1]), mx = (A[0] + B[0]) / 2 - (B[1] - A[1]) * .25, my = (A[1] + B[1]) / 2 + (B[0] - A[0]) * .25;
      g += '<path d="M' + f1(A[0]) + " " + f1(A[1]) + " Q" + f1(mx) + " " + f1(my) + " " + f1(B[0]) + " " + f1(B[1]) + '" fill="none" stroke="' + col + '" stroke-width="0.7"/>';
      if (l[1].as) g += '<circle cx="' + f1(B[0]) + '" cy="' + f1(B[1]) + '" r="3.4" fill="#fff" stroke="' + col + '" stroke-width="0.7" stroke-dasharray="1.5 1"/>' + tx(B[0], B[1] + 2, "既", col, 4.6); });
    if (c.eq && on(c.eq)){ var E = pt(c.eq); g += '<circle cx="' + f1(E[0]) + '" cy="' + f1(E[1]) + '" r="3.2" fill="#fff" stroke="#111" stroke-width="0.8"/>' + tx(E[0], E[1] + 2, "E", "#111", 4.6) + tx(E[0], E[1] - 5, c.eqn || "", col, 4.8); }
    else if (c.typ === "d" && on(s[0]) && s[0].t !== "o"){ var E2 = pt(s[0]); g += tx(E2[0], E2[1] - 5, c.nm.replace(/（.*$/, ""), col, 4.8); }
    rows.push([c.no || "—", TY[c.typ], c.nm, "VVF" + c.cab + "-2C", Math.ceil(c.len) + "m", col]);
  });
  (R.legs || []).forEach(function(l){ if (!on(l[0])) return; var A = pt(l[0]), B = pt(l[1]); g += ln(A, B, "#6B7280", true); });
  if (R.P && R.P.fi === fi){ var Q = F.P([R.P.x, R.P.y]);
    g += '<rect x="' + f1(Q[0] - 6) + '" y="' + f1(Q[1] - 3) + '" width="12" height="6" fill="#fff" stroke="#111" stroke-width="0.9"' + (R.P.as ? ' stroke-dasharray="2 1.2"' : "") + '/><path d="M' + f1(Q[0] - 6) + " " + f1(Q[1] + 3) + " L" + f1(Q[0] + 6) + " " + f1(Q[1] - 3) + " L" + f1(Q[0] + 6) + " " + f1(Q[1] + 3) + 'Z" fill="#111"/>' + tx(Q[0], Q[1] - 5, R.P.as ? "分電盤（仮の場所）" : "分電盤", "#111", 5.5); }
  return { g: g, rows: rows, note: R.note };
}
/* 回路表（電灯コンセント図の下）。返り {g, h} */
function table(D, x0, y0){
  if (!D || !D.rows.length || typeof table415 !== "function") return { g: "", h: 0 };
  var cw = [30, 56, 172, 58, 36], rh = 13, rows = [["回路", "種類", "つなぐ物", "電線", "長さ"]].concat(D.rows.map(function(r){ var t = r[2].replace(/^(照明|コンセント|スイッチ) /, ""); return [r[0], r[1], t.length > 20 ? t.slice(0, 19) + "…" : t, r[3], r[4]]; }));   /* 文字が隣の欄にはみ出さない幅（8px の字で 20字まで） */
  var g = table415(rows, cw, x0, y0, rh);
  D.rows.forEach(function(r, i){ var yy = y0 + rh * (i + 1) + rh / 2; g += '<line x1="' + (x0 + 3) + '" y1="' + f1(yy) + '" x2="' + (x0 + 8) + '" y2="' + f1(yy) + '" stroke="' + r[5] + '" stroke-width="2"/>'; });
  var L = ["実線＝天井裏の配線　破線＝床下の配線　矢印と数字＝分電盤へ（回路の番号）　弧＝スイッチから照明"].concat(D.note || []), ty = y0 + rh * rows.length + 9;
  L.forEach(function(t, i){ g += '<text x="' + x0 + '" y="' + (ty + i * 8) + '" style="font-size:6px;fill:#111">' + String(t).replace(/[&<>]/g, "") + "</text>"; });
  return { g: g, h: rh * rows.length + 8 + L.length * 8 + 4 };
}

/* ---------- 見積の行 ---------- */
var CUR = null;   /* calc() の間だけ：先に組んだ配線（calcFloor の最後で1回だけ行にする） */
function put(C){
  if (!CUR || CUR.used || !C || !Array.isArray(C.rows)) return; CUR.used = true;
  var R = CUR.R; if (!R) return;
  var out = [], add = function(key, name, q, unit, spec, nt){ if (!(q > 0)) return; var w = workP(key); out.push({ name: name, spec: spec + " × " + fmt(w.p) + "円" + (nt ? "　※" + nt : ""), qty: "", cost: q * w.p, avg: w.avg, miss: !w.p, fix: { kind: "work", key: key }, q: q }); };
  var a = Math.ceil(R.a), b = Math.ceil(R.b), nt = R.note.join("。");
  var cnt = (R.nL ? "照明" + R.nL + "回路" : "") + (R.nO ? (R.nL ? "・" : "") + "コンセント" + R.nO + "回路" : "");
  add("eW1109a", "電気 配線 VVF1.6-2C（照明・コンセント・スイッチ）", a, "m", (RF ? "近くから" + R.near + "か所" + (R.far ? "・分電盤から" + R.far + "か所" : "") : cnt + "・分電盤から送る") + "・上り下りと余りも入れて " + a + "m", nt);
  var dd = {}; R.ded.forEach(function(n){ dd[n] = (dd[n] || 0) + 1; });
  add("eW1109b", "電気 配線 VVF2.0-2C（専用回路）", b, "m", "分電盤から1台1回路 " + R.nD + "回路（" + Object.keys(dd).map(function(n){ return n + dd[n]; }).join("・") + "）" + b + "m");
  if (R.imp.ac) add("eT1109a", "電気 エアコン用コンセント 取付（図面のエアコンの所・配線は別の行）", R.imp.ac, "か所", R.imp.ac + "か所");
  if (R.imp.o) add("eT1109o", "電気 専用コンセント 取付（配線は別の行）", R.imp.o, "か所", R.imp.o + "か所（温水便座・洗濯機・電子レンジの所。近くにコンセントが置いて無い分）");
  if (RF){ add("eB1109", "電気 回路の増設（分電盤に分岐ブレーカー）", R.br, "回路", R.br + "回路（分電盤に空きが無い時は、分電盤取替が要ります）");
    add("eR1109", "電気 リフォームの通線の手間（今の壁・床下・天井裏に通す）", R.rw, "か所", R.rw + "か所"); }
  if (!out.length) return;
  /* 見積の画面は「上の見出し」で工事を分けるので、電気の行のすぐ後ろに入れる（最後に足すと諸経費の見出しの下に入ってしまう）。階が2つ以上の時は、最後に自分の見出しを付けて足す */
  C.genka = (C.genka || 0) + out.reduce(function(a, r){ return a + (r.cost || 0); }, 0);   /* CAD-1141：諸経費（％）の元にも入れる（今までは入っていなかった） */
  if (Array.isArray(S.fl) && S.fl.length > 1){ C.rows.push({ grp: "■ 電気の配線（全部の階）" }); out.forEach(function(r){ C.rows.push(r); }); return; }
  var EK = /^(eT1109|eW1109|tConsent|fxSwitch|ltDown|ltCeil|ltRail|fxSconce|acOutlet|fxUsb|fxSensor|fxDimmer|ePanel|eKae|eHik|eIsetsu|eLight|eTekkyo|fxPanel|denkiHik478)/, at = -1;
  C.rows.forEach(function(r, i){ if (r && !r.grp && r.fix && EK.test(String(r.fix.key || ""))) at = i; });
  if (at < 0) C.rows.forEach(function(r, i){ if (at < 0 && r && r.grp && /諸経費|交通費|近隣/.test(r.grp)) at = i - 1; });
  if (at < 0) at = C.rows.length - 1;
  Array.prototype.splice.apply(C.rows, [at + 1, 0].concat(out));
}
function wrap(){ if (typeof calc !== "function" || calc.__e1109) return; var c0 = calc, w = function(){ var R = null; try { R = plan(); } catch(e){ try { console.warn("CAD-1109", e); } catch(x){} }
    var prev = CUR; CUR = { R: R, used: false }; try { return c0.apply(this, arguments); } finally { CUR = prev; } };
  try { Object.keys(c0).forEach(function(k){ w[k] = c0[k]; }); } catch(e){} w.__e1109 = true; window.calc = w; }
wrap(); window.addEventListener("load", function(){ setTimeout(wrap, 0); });
window.EL1109 = { plan: plan, put: put, draw: draw, table: table, PER: PER, on: on, MAP: MAP };
})();
