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
function chain(P, list){   /* 分電盤から一番近い物へ、そこから一番近い物へ…と送る */
  var rest = list.slice(), L = 0, cur = null;
  while (rest.length){ var bi = 0, bd = Infinity; rest.forEach(function(d, i){ var v = cur ? hop(cur, d) : hopP(P, d); if (v < bd){ bd = v; bi = i; } }); L += bd; cur = rest.splice(bi, 1)[0]; }
  return L;
}
function grow(src, list){   /* 今ある所（src）から、近い順に送る（リフォーム） */
  var con = src.slice(), rest = list.slice(), L = 0;
  while (rest.length && con.length){ var bi = 0, bd = Infinity; rest.forEach(function(d, i){ con.forEach(function(c){ var v = hop(c, d); if (v < bd){ bd = v; bi = i; } }); }); L += bd; con.push(rest.splice(bi, 1)[0]); }
  return L;
}
function chunks(a, n){ var o = []; for (var i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; }
function dist(a, b){ return Math.hypot(a.x - b.x, a.y - b.y); }
function byRoom(list){ var m = {}; list.forEach(function(d){ var k = String(d.cid); (m[k] = m[k] || []).push(d); }); return m; }
function panelPt(F, out){
  for (var i = 0; i < F.length; i++) if (F[i].panel) return { x: F[i].panel.x, y: F[i].panel.y, z: F[i].panel.z, fi: i, t: "p" };
  var D0 = F[0], ks = Object.keys(D0.rooms), pick = null;
  [/玄関/, /洗面|脱衣/, /キッチン|台所/, /ホール|廊下/].some(function(re){ var k = ks.filter(function(k){ return re.test(D0.rooms[k].nm) && D0.rooms[k].p; })[0]; if (k){ pick = D0.rooms[k]; return true; } return false; });
  out.note.push(pick ? "分電盤は図面に無いので「" + pick.nm + "」の所として計算（［置く］で分電盤を置くと正確になります）" : "分電盤は図面に無いので家の角として計算（［置く］で分電盤を置くと正確になります）");
  if (pick) return { x: pick.p[0], y: pick.p[1], z: 1.8, fi: 0, t: "p" };
  var b = null; try { b = bbox(); } catch(e){} return { x: b ? b.x0 : 0, y: b ? b.y0 : 0, z: 1.8, fi: 0, t: "p" };
}
var SMALL = /トイレ|便所|廊下|ホール|玄関|洗面|脱衣|収納|クローゼット|ＷＩＣ|WIC|納戸|階段|物入/;

/* ---------- 新築：回路を組む ---------- */
function planNew(F){
  var o = { a: 0, b: 0, nL: 0, nO: 0, nD: 0, imp: { o: 0, ac: 0 }, br: 0, rw: 0, note: [], ded: [] };
  var P = panelPt(F, o);
  F.forEach(function(D){
    var L = D.dev.filter(function(d){ return d.t === "l"; }), SW = D.dev.filter(function(d){ return d.t === "s"; }), O = D.dev.filter(function(d){ return d.t === "o"; }),
        AC = D.dev.filter(function(d){ return d.t === "ac"; }), EQ = D.dev.filter(function(d){ return d.t === "wc" || d.t === "wm" || d.t === "mw"; });
    /* 専用回路：エアコン（室内機とエアコン用コンセントは1つに）・温水便座・洗濯機・電子レンジ */
    var acs = []; AC.forEach(function(d){ if (!acs.some(function(q){ return dist(q, d) < 1500; })) acs.push(d); });
    acs.forEach(function(d){ if (d.k === "aircon" && !AC.some(function(q){ return q.k === "acout" && dist(q, d) < 1500; })) o.imp.ac++; o.b += hopP(P, d); o.nD++; o.ded.push("エアコン"); });
    EQ.forEach(function(d){
      var nr = O.filter(function(q){ return q.cid === d.cid && dist(q, d) < 1200; }).sort(function(p, q){ return dist(p, d) - dist(q, d); })[0];
      if (nr) O.splice(O.indexOf(nr), 1); else o.imp.o++;
      o.b += hopP(P, nr || d); o.nD++; o.ded.push({ wc: "温水便座", wm: "洗濯機", mw: "電子レンジ" }[d.t]);
    });
    /* 照明：階ごとに1回路（20か所まで）。スイッチは同じ部屋の一番近い照明まで */
    chunks(L, LPER).forEach(function(c){ o.a += chain(P, c); o.nL++; });
    SW.forEach(function(s){ var c = L.filter(function(l){ return l.cid === s.cid; }); if (!c.length) c = L.filter(function(l){ return dist(l, s) < 6000; }); if (!c.length) return; o.a += Math.min.apply(null, c.map(function(l){ return hop(s, l); })); });
    /* 普通のコンセント：1部屋1回路（8か所まで）。キッチンの近く（3m）は2回路。小さい所（トイレ・廊下・玄関・洗面など2か所まで）はまとめる */
    var G = [], small = [], M = byRoom(O);
    Object.keys(M).forEach(function(k){
      var list = M[k], nm = (D.rooms[k] || {}).nm || "", kd = D.dev.filter(function(d){ return d.t === "mw" && String(d.cid) === k; })[0];
      if (kd || /キッチン|台所/.test(nm)){
        var K = kd ? list.filter(function(q){ return dist(q, kd) < 3000; }) : list.slice(), rest = list.filter(function(q){ return K.indexOf(q) < 0; });
        if (K.length >= 2){ K.sort(function(p, q){ return kd ? dist(p, kd) - dist(q, kd) : (p.x + p.y) - (q.x + q.y); }); G.push(K.filter(function(_, i){ return i % 2 === 0; }), K.filter(function(_, i){ return i % 2 === 1; })); }
        else rest = rest.concat(K);
        if (rest.length) G.push(rest); return;
      }
      if (SMALL.test(nm) && list.length <= 2){ small = small.concat(list); return; }
      G.push(list);
    });
    if (small.length) G.push(small);
    G.forEach(function(g){ chunks(g, PER).forEach(function(c){ o.a += chain(P, c); o.nO++; }); });
  });
  return o;
}
/* ---------- リフォーム：近くからつなぐ／分電盤から ---------- */
function planRf(F){
  var o = { a: 0, b: 0, nL: 0, nO: 0, nD: 0, imp: { o: 0, ac: 0 }, br: 0, rw: 0, note: [], ded: [], near: 0, nearO: 0, far: 0 };
  var P = null, needP = function(){ if (!P) P = panelPt(F, o); return P; }, ctr = 0;
  F.forEach(function(D){
    var Ln = D.dev.filter(function(d){ return d.t === "l" && d.nw; }), Lx = D.dev.filter(function(d){ return d.t === "l" && !d.nw; }),
        SW = D.dev.filter(function(d){ return d.t === "s"; }), O = D.dev.filter(function(d){ return d.t === "o"; }), AC = D.dev.filter(function(d){ return d.t === "ac"; });
    /* 新しい照明：同じ部屋の今の照明から（無ければ部屋の真ん中の今の照明から） */
    var ML = byRoom(Ln);
    Object.keys(ML).forEach(function(k){
      var src = Lx.filter(function(d){ return String(d.cid) === k; });
      if (!src.length){ var rm = D.rooms[k]; if (rm && rm.p){ src = [{ x: rm.p[0], y: rm.p[1], z: D.ch, fi: D.fi, t: "l" }]; ctr++; } }
      if (!src.length){ o.a += chain(needP(), ML[k]); o.br++; o.far += ML[k].length; }
      else { o.a += grow(src, ML[k]); o.near += ML[k].length; }
      o.rw += ML[k].length;
    });
    /* スイッチ：同じ部屋の照明（新しい物・今の物）まで */
    SW.forEach(function(s){ var c = Ln.concat(Lx).filter(function(l){ return l.cid === s.cid; }); if (!c.length){ var rm = D.rooms[String(s.cid)]; if (rm && rm.p) c = [{ x: rm.p[0], y: rm.p[1], z: D.ch, fi: D.fi, t: "l" }]; }
      if (c.length) o.a += Math.min.apply(null, c.map(function(l){ return hop(s, l); })); o.rw++; });
    /* 新しいコンセント：1部屋2か所までは近くの今のコンセントから、3か所からは分電盤から新しい回路 */
    var MO = byRoom(O);
    Object.keys(MO).forEach(function(k){ var list = MO[k];
      if (list.length <= RFBR) list.forEach(function(d){ var s = sp(d); o.a += vert(d, s) + RFNEAR + vert({ z: .3, fi: d.fi }, s) + 2 * SLACK; o.near++; o.nearO++; });
      else { chunks(list, PER).forEach(function(c){ o.a += chain(needP(), c); o.br++; o.nO++; }); o.far += list.length; }
      o.rw += list.length;
    });
    /* エアコン：分電盤から専用回路 */
    var acs = []; AC.forEach(function(d){ if (!acs.some(function(q){ return dist(q, d) < 1500; })) acs.push(d); });
    acs.forEach(function(d){ if (d.k === "aircon" && !AC.some(function(q){ return q.k === "acout" && dist(q, d) < 1500; })) o.imp.ac++; o.b += hopP(needP(), d); o.br++; o.nD++; o.rw++; o.ded.push("エアコン"); o.far++; });
  });
  if (ctr) o.note.push("今の照明が図面に無い部屋は、部屋の真ん中に今の照明があるとして計算");
  if (o.nearO) o.note.push("今のコンセントは図面に無いので、約" + RFNEAR + "m先の今のコンセントから分けるとして計算");
  return o;
}
function plan(){
  if (!on()) return null;
  var F = floors(); CH = F.map(function(d){ return d.ch; }); RF = S.mode === "rf";
  var any = F.some(function(D){ return D.dev.some(function(d){ return d.nw; }); }); if (!any) return null;
  return RF ? planRf(F) : planNew(F);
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
window.EL1109 = { plan: plan, put: put, PER: PER, on: on, MAP: MAP };
})();
