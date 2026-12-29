// @block mimawari
/* 見回りの口（CAD-1193 Opus 12/18。設計 test/見回りの設計.md §4）
   見回り（test/mimawari.mjs）がアプリを見る時は、この口だけを使う。アプリの中の関数名を見回りが直接呼ばない＝画面を作り替えても見回りが壊れない。
   中の名前が変わった時は、ここだけ直す。口の関数は「読むだけ」。家を変えてよいのは open・tsukuru・modosu・susumeru だけ。
   画面・操作・見積には何も足していない（エラーを覚えておく見張りだけ。表には出ない）。 */
(function(){
  "use strict";
  var q = function(fn, d){ try { var v = fn(); return v === undefined ? d : v; } catch(e){ return d; } };
  var num = function(v){ var n = Number(v); return isFinite(n) ? Math.round(n * 100) / 100 : v; };
  /* アプリが自分で覚えるエラー（画面まで届いた物だけ。黙って続ける所の物は、見回りがブラウザの道具で数える） */
  var ERR = [];
  var keep = function(kind, msg, src){ try { if (ERR.length >= 50) ERR.shift(); ERR.push({k: kind, m: String(msg || "").slice(0, 300), s: String(src || "").slice(0, 120), t: Date.now()}); } catch(e){} };
  try {
    window.addEventListener("error", function(ev){ keep("error", ev && (ev.message || (ev.error && ev.error.message)), ev && ev.filename ? ev.filename.split("/").pop() + ":" + ev.lineno : ""); });
    window.addEventListener("unhandledrejection", function(ev){ var r = ev && ev.reason; keep("promise", r && (r.message || r), ""); });
  } catch(e){}

  /* 見積：画面・PDF と同じ calc() の行を、工事の札ごとに */
  function mitsumori(){
    var C = calc(), koji = "", out = [], mk0 = 1 / (1 - ((S && S.margin) || 0) / 100);   /* 行に mk が無い時（あとから足す金物代など）は、calc と同じく工事の利益率 */
    (C.rows || []).forEach(function(r){
      if (!r) return;
      if (r.grp){ koji = String(r.grp).replace(/^■\s*/, ""); return; }
      out.push({koji: koji, name: r.name == null ? "" : String(r.name), spec: r.spec == null ? "" : String(r.spec).replace(/\s+/g, " "), qty: r.qty == null ? "" : String(r.qty), genka: num(r.cost), uri: num((+r.cost || 0) * (r.mk || mk0)), note: r.note ? String(r.note).replace(/\s+/g, " ") : "", chui: !!(r.zoNote || r.intNote || r.sjNote)});
    });
    return {rows: out, genka: num(C.genka), mitsu: num(C.mitsu), genkaReal: num(C.genkaReal), nobeT: num(C.nobeT), tsubo: num(C.tsubo), area: num(C.area)};
  }
  /* 見積の前のチェック（画面と同じ物） */
  function chui(){ return (HB.__check434() || []).map(function(o){ return {lv: o.lv || 1, t: String(o.t || "")}; }); }
  /* 図面集（ぜんぶ）：画面と同じ dzOpen411 で作って、紙を読む。keep の時は開いたまま（見回りが紙の中を測る）。 */
  function kami(opt){
    opt = opt || {};
    var all0 = window.__dzAll1113; window.__dzAll1113 = true;
    try { dzOpen411(); } finally { window.__dzAll1113 = all0; }
    var box = document.getElementById("dz411"); if (!box) return [];
    var names = box.querySelectorAll(".dzActName"), L = [];
    box.querySelectorAll(".dzSheet").forEach(function(sh, i){
      var t = names[i] ? names[i].textContent : "", m = t.match(/^(\S+)\s+(.*)$/), svg = sh.querySelector("svg.dzSvg");
      var o = {no: m ? m[1] : t, name: m ? m[2] : "", ok: !/この図面は、まだ描けません/.test(sh.textContent), sen: svg ? svg.querySelectorAll("line,path,polyline,polygon,rect,circle,ellipse").length : 0, ji: svg ? svg.querySelectorAll("text").length : 0};
      /* CAD-1208：小屋伏図・母屋伏図の束・母屋・小屋梁の「家の上の場所」（絵に付けた札 data-mm）。網6 D20 が立体・見積の骨組みと比べる */
      var mm = svg ? svg.querySelectorAll("[data-mm]") : [];
      if (mm.length){ o.zu = {tsuka: [], moya: [], hari: [], jika: [], kake: []}; Array.prototype.forEach.call(mm, function(e){ var v = String(e.getAttribute("data-mm")).split(",").map(Number), c = String(e.getAttribute("class") || ""); if (/fsTsuka/.test(c)) o.zu.tsuka.push(v); else if (/fsJika1209/.test(c)) o.zu.jika.push(v); else if (/fsKake1210/.test(c)) o.zu.kake.push(v); else if (/fsMoyaSeg|fsMuneSeg/.test(c)) o.zu.moya.push(v.concat([/fsMune/.test(c) ? 1 : 0])); else if (/fsHariSeg/.test(c)) o.zu.hari.push(v); }); }
      L.push(o);
    });
    if (!opt.keep) kamiClose();
    return L;
  }
  function kamiClose(){ var box = document.getElementById("dz411"); if (box){ box.style.display = "none"; box.innerHTML = ""; } document.body.classList.remove("dzPrint411"); }
  /* 全部の階の物（今の階は S、ほかの階は控え S.fl[i].snap） */
  function zenkai(k){
    var out = [];
    if (Array.isArray(S.fl) && S.fl.length > 1) S.fl.forEach(function(f, i){ var L = i === (S.fi || 0) ? S[k] : (f && f.snap ? f.snap[k] : null); (L || []).forEach(function(x){ out.push([i + 1, x]); }); });
    else (S[k] || []).forEach(function(x){ out.push([1, x]); });
    return out;
  }
  /* 家の中身（数を比べる元） */
  function mono(){
    var R = q(function(){ return roomsCalc().rooms; }, []) || [];
    return {
      heya: R.map(function(r){ return {name: String(r.label || r.name || ""), menseki: num(r.area)}; }),
      tategu: q(function(){ return zenkai("sashes").filter(function(a){ return a[1] && a[1].drawn !== false; }).map(function(a){ var s = a[1]; return {kai: a[0], cat: s.cat || "", name: s.name || "", w: s.w, h: s.h, st: s.st || "new"}; }); }, []),
      shomei: q(function(){ return zenkai("lights").map(function(a){ return {kai: a[0], k: a[1].k, act: a[1].act || "new"}; }); }, []),
      setsubi: q(function(){ return (S.extras || []).map(function(x){ return {k: x.k, n: x.n || 1}; }); }, []),
      kai: q(function(){ return Array.isArray(S.fl) ? S.fl.length : 1; }, 1), mode: q(function(){ return S.mode; }, "")
    };
  }
  /* 読み込みが落ち着くまで（カタログ・絵）：新しい読み込みが ms の間なければ終わり */
  function ready(ms, max){
    ms = ms || 1200; max = max || 20000;
    return new Promise(function(res){
      var t0 = Date.now(), n0 = -1, tq = Date.now();
      (function tick(){
        var n = q(function(){ return performance.getEntriesByType("resource").length; }, 0);
        if (n !== n0){ n0 = n; tq = Date.now(); }
        if (Date.now() - tq >= ms || Date.now() - t0 >= max) return res({ok: Date.now() - t0 < max, yonda: n});
        setTimeout(tick, 200);
      })();
    });
  }
  /* ====== 骨組みを読む口（CAD-1208 Fable 12/23。大工の決まりの網・骨組みのつながりの網・構造の検算の網が使う） ======
     読むだけ。家も計算も変えない。図面集・見積・立体が使っている同じ関数（framePos・KOZO・KOYA985・TSUGI987・wallSegs406core・nValue406・roof）の答えを、そのまま写して渡す。
     網の方は、この写しを「アプリとは別の、かんたんな決まり」で確かめる（アプリの計算をもう一度なぞらない＝作る側の間違いを見つけられる）。 */
  var cp = function(v){ try { return JSON.parse(JSON.stringify(v, function(k, x){ return typeof x === "function" ? undefined : (typeof x === "number" ? (isFinite(x) ? Math.round(x * 10) / 10 : null) : x); })); } catch(e){ return null; } };
  var nkai = function(){ return q(function(){ return Array.isArray(S.fl) && S.fl.length > 1 ? S.fl.length : 1; }, 1); };
  /* 階ごとに読む（図面集と同じ withFloor416。2階建てまで） */
  function kaiGoto(fn){ var n = Math.min(2, nkai()), out = []; for (var f = 1; f <= n; f++){ (function(f){ out.push(q(function(){ return n > 1 ? withFloor416(f, function(){ return fn(f, n); }) : fn(1, 1); }, null)); })(f); } return out; }
  function kozo(){
    var o = {ver: 1, mode: q(function(){ return S.mode; }, ""), kai: nkai(), fi: q(function(){ return S.fi || 0; }, 0), zo: false};
    o.set = q(function(){ return cp({roof: S.roof, k: S.k, ridge: S.ridge, high: S.high, noki: S.noki, keraba: S.keraba, moyaP: S.moyaP, hariP: S.hariP, taruP: S.taruP, modul: S.modul, ch: S.ch, ch2: S.ch2, fuko: S.fuko, fuko2: S.fuko2, dosa: S.dosa, dfl: S.dfl, keta: S.keta, hari: S.hari, moya: S.moya, tsuka: S.tsuka, kisoNew: !!S.kisoNew, floors: S.floors, floorKoho: S.floorKoho, plyG: S.plyG, koSec: S.koSec, tr: S.tr, suji: S.suji, gaiheki: S.gaiheki, roofW: S.roofW, precut: !!S.precut}); }, {});
    /* 階ごと：外形・壁・柱・間柱・部屋・建具・階段・耐力壁 */
    o.fl = kaiGoto(function(f, n){
      var F = q(function(){ return framePos(); }, {}) || {}, md = q(function(){ return MADO.read(); }, null), cur = n === 1 || (f - 1) === (S.fi || 0);
      return cp({f: f, cur: cur, ch: S.ch,
        soto: q(function(){ return pts(); }, []),
        runs: (F.runs || []).map(function(r){ return {a: [r.ax, r.ay], b: [r.bx, r.by], L: r.L, kind: r.kind, nw: r.isNew ? 1 : 0, wf: r.wf || "full", op: r.op ? 1 : 0, ops: r.ops || [], cats: (r.opsD || []).map(function(d){ return (d && d.cat) || ""; }), postT: r.postT || []}; }),
        posts: (F.posts || []).filter(function(p){ return p.k; }).map(function(p){ return {x: p.x, y: p.y, k: p.k}; }),
        studs: (F.studs || []).filter(function(p){ return p.k; }).map(function(p){ return {x: p.x, y: p.y, k: p.k, th: p.thick ? 1 : 0}; }),
        hang: F.hang994 || [],
        ketaJ: f === n ? q(function(){ return TSUGI987.keta(F); }, null) : null,
        heya: md && md.rooms ? md.rooms.map(function(r){ return {name: String(r.disp || r.name || ""), poly: r.poly, area: r.area}; }) : [],
        /* 建具：a→b＝付いている壁の線、pos＝a からの距離。rec・warn（アプリのおすすめの向き・警告）は今見ている階だけ（ほかの階は「下の階の階段」が合わないので出さない） */
        tobira: (S.sashes || []).filter(function(sa){ return sa && sa.drawn !== false && sa.host; }).map(function(sa){ var sg = q(function(){ return hostSeg(sa.host); }, null); if (!sg) return null;
          return {cat: sa.cat || "", name: sa.name || "", w: sa.w, h: sa.h, pos: sa.pos || 0, flip: sa.flip || 0, st: sa.st || "new", ht: sa.host.t, a: sg[0], b: sg[1],
            rec: cur ? q(function(){ return doorRec752(sa); }, null) : undefined, warn: cur ? q(function(){ return doorWarn752(sa); }, "") : undefined}; }).filter(Boolean),
        kaidan: (S.tenken || []).filter(function(t){ return t && t.k === "stair"; }).map(function(t){ var c = q(function(){ return stairCount750(t); }, null); return {x: t.x, y: t.y, dir: t.dir, w: t.w, d: t.d, kh: t.kh || 0, st: t.st || "", n: c ? c.n : null, riser: c ? c.riser : null}; }),
        mono: (S.tenken || []).filter(function(t){ return t && t.k !== "stair"; }).map(function(t){ return {k: t.k, x: t.x, y: t.y}; }),
        akari: (S.lights || []).map(function(l){ return {k: l.k, x: l.x, y: l.y}; }),
        taiheki: q(function(){ var W = wallSegs406core(f); return {segs: (W.segs || []).map(function(g){ return {a: [g.A.x, g.A.y], b: [g.B.x, g.B.y], L: g.L, kind: g.kind || "none", ext: !!g.ext, user: !!g.user, dirX: !!g.dirX, solid: !!g.solid, bai: WALLF406[g.kind] || 0}; }), need: W.need, have: W.have, q: W.q, rq: W.rq}; }, null)
      });
    });
    o.roof = q(function(){ var R = roof(); return cp({two: !!R.two, spanY: !!R.spanY, W: R.W, D: R.D, Lc: R.Lc, Lc2: R.Lc2, Hd: R.Hd, Hk: R.Hk, high: R.high, ms: R.ms, kerA: R.kerA, kerB: R.kerB, nokiA: R.nokiA, nokiB: R.nokiB, t: R.t}); }, null);
    /* 階の高さ（1FL〜2FL）：使っている所ごと。sei＝矩計図・立面図・柱の長さと同じ決まり（胴差の天＋2階の床40−1階の床） */
    o.takasa = q(function(){ var R = roof(); if (!R.two) return null; return cp({
      sei: R.Hd + 40 - (+S.dfl || 0),
      fn: typeof kaidaka1208 === "function" ? q(function(){ return kaidaka1208(); }, null) : null,
      toshi: R.Lc + (+S.dosa || 240) + R.Lc2, toshiSei: R.Lc + (+S.dosa || 240) + R.Lc2,
      ritsumen: q(function(){ var E = elevGeo1076(); return E.zFL2 ? E.zFL2 - E.zFL : null; }, null),
      hone: q(function(){ return window.IE968 && IE968.fz ? IE968.fz() : null; }, null),
      rittai: q(function(){ return window.RITTAI && RITTAI.kaidaka ? RITTAI.kaidaka() : null; }, null),
      soto: q(function(){ return window.SOTO1091 && SOTO1091.story ? SOTO1091.story() : null; }, null),
      kaidanZu: q(function(){ return window.KAIDAN ? KAIDAN.posts().map(function(p){ return {H: p.H, n: p.n, riser: p.riser}; }) : null; }, null)
    }); }, null);
    var zo = o.mode === "zo" && q(function(){ return !!S.kisoNew && !!(S.edges && S.edges.length); }, false);
    o.zo = zo;
    if (!zo) return o;
    o.build = q(function(){ var K = KOZO.build(); if (!K) return null; return cp({ok: !!K.ok, two: !!K.two, dir: K.dir,
      lines: (K.lines || []).map(function(L){ return {ax: L.ax, c: L.c, pcs: (L.pcs || []).map(function(p){ return {a: p.a, b: p.b, h: p.h, len: p.len, role: p.role, j: p.jointA ? 1 : 0, sk: p.sk || 0, long: p.long ? 1 : 0}; }),   /* CAD-1220：sk＝端を斜めに切る分・long＝4m材に入らない1スパン（1本物） */ spans: (L.spans || []).map(function(g){ return {a: g.a, b: g.b, h: g.h, w2: g.w2 ? 1 : 0}; })}; }),
      linesD: (K.linesD || []).map(function(L){ return {A: L.A, B: L.B, L: L.L, w1: L.w1 ? 1 : 0, w2: L.w2 ? 1 : 0, pcs: (L.pcs || []).map(function(p){ return {a: p.a, b: p.b, h: p.h, len: p.len, role: p.role, j: p.jointA ? 1 : 0, sk: 0, long: p.long ? 1 : 0}; }), spans: (L.spans || []).map(function(g){ return {a: g.a, b: g.b, h: g.h, w2: g.w2 ? 1 : 0}; })}; }),   /* CAD-1211：斜めの外壁の上の胴差（A→B の線の上の位置） */
      joists: K.joists, ko: K.ko, p1: K.p1, p2: K.p2, joint: K.joint, holes: K.holes, obeam: K.obeam, add1: K.add1, bear: K.bear, light: K.light, w1: K.w1, w2: K.w2, colN: K.colN, mat: K.mat, matK: K.matK, ld: K.ld, warn: K.warn, poly1: K.poly1, poly2: K.poly2}); }, null);
    /* CAD-1220：刻みの一覧（K-01・大工の画面の［刻み］）の行。2階の梁が 2階床伏図の材（上の pcs）と同じかを、網 D25 が見る */
    o.kizami = q(function(){ if (!window.KAKOU) return null; var D = KAKOU.rows(); if (!D || !D.R) return null; return cp({two: !!D.two, rows: D.R.map(function(r){ return {ban: r.ban, nm: r.nm, sec: r.sec, L: r.L, st: r.st, stT: r.stT || "", warn: r.warn ? 1 : 0, over6: r.over6 ? 1 : 0, dg: r.dg ? 1 : 0}; })}); }, null);
    o.kiso = q(function(){ var Q = KOZO.kiso(); if (!Q) return null; return cp({ok: !!Q.ok, why: Q.why || "", diag: Q.diag || 0, perimD: Q.perimD || [], dodaiD: Q.dodaiD || [], anchorsD: Q.anchorsD || [],   /* CAD-1211：斜めの辺（立ち上がり・土台・アンカー） */ rises: Q.rises, perim: Q.perim, jin: Q.jin, cells: Q.cells, anchors: Q.anchors, dodai: Q.dodai, obiki: Q.obiki, ko: Q.ko, neda: Q.neda, tsuka: Q.tsuka, zones: Q.zones, tw: Q.tw, hatch: Q.hatch, hatchOn: Q.hatchOn || [], hatchTk: Q.hatchTk || [],   /* CAD-1227：点検口・収納庫の四角と、立ち上がりに掛かっている物 */ slab: Q.slab, p1: Q.p1, lightCols: Q.lightCols, colNo: Q.colNo, ancNeed: Q.ancNeed, ancFar: Q.ancFar, tsugiBad: Q.tsugiBad, entDoors: Q.entDoors, jinGroups: Q.jinGroups, nuno: !!Q.nuno, goushou: !!Q.goushou, warn: Q.warn, poly: Q.poly}); }, null);
    o.koya = q(function(){ var Y = KOZO.koya(); if (!Y) return null; return cp({ok: !!Y.ok, two: !!Y.two, axis: Y.axis, bax: Y.bax, lines: Y.lines, gaps: Y.gaps, beams: Y.beams, uke: Y.uke, maxL: Y.maxL, maxH: Y.maxH, q: Y.q, baseH: Y.baseH, mat: Y.mat, warn: Y.warn}); }, null);
    o.koya985 = q(function(){ var C = KOYA985.calc(); if (!C) return null; var R = q(function(){ return roof(); }, null);
      return cp({ok: !!C.ok, why: C.why || "", src: C.src, bc: C.bc, beams: C.beams, tobi: C.tobi, tori: C.tori, mem: C.mem, moyaP: C.moyaP,
        tsuka: (C.tsuka || []).map(function(t){ return {x: t.x, y: t.y, zs: t.zs, k: t.k, top: !!t.top, on: t.on || "", L: R ? q(function(){ return KOYA985.lenOf(R, t); }, null) : null, Lr: typeof t.L === "number" ? t.L : null, L0: typeof t.L0 === "number" ? t.L0 : null, jika: !!t.jika, kaki: t.kaki || 0, kai: t.kai || 0, kake: !!t.kake, kx: t.kx || 0}; }),
        grid: !!C.grid, MS: C.MS || null, tmin: C.tmin || null, jika: C.jika || [], osame: C.osame || "", lim: C.lim || null, sage: C.sage || 0, need: !!C.need,   /* CAD-1210：束が立たない母屋の納め方（kake・sage・kaki）・小屋梁を下げた量 */   /* CAD-1209：母屋を通り芯に合わせたか・束を立てない通り（束なしで梁に乗せる） */
        mj: C.ok ? q(function(){ return TSUGI987.moya(C); }, null) : null}); }, null);
    o.yane = q(function(){ var r = ROOF973.res(); if (!r || !r.ok) return null; return cp({P: r.P0 || r.P, href: r.href, top: r.top, lines: r.lines, faces: (r.faces || []).map(function(f){ return {n: f.n, nk: [Math.round(f.n[0] * 1e6), Math.round(f.n[1] * 1e6)], s: f.s, c: f.c, poly: f.poly, cut: f.cut ? 1 : 0}; })   /* CAD-1211：nk＝面の向き×100万（斜めの面は、0.1 の丸めでは向きが狂う）。cut＝斜めの辺で切った面 */}); }, null);
    o.nchi = q(function(){ var N = nValue406(); return cp({cols: N.cols, cnt: N.cnt, over: N.over, anchors: N.anchors, unplaced: N.unplaced}); }, null);
    o.hd = q(function(){ return cp((KOZO.hdList() || []).map(function(h){ return {x: h.x, y: h.y, nm: h.nm}; })); }, null);
    o.hashira = q(function(){ return cp(KOZO.colCheck()); }, null);
    o.checks = q(function(){ return cp(KOZO.checks()); }, null);
    return o;
  }
  /* 骨組みの立体（KT980）の部材を、階ごとに。家の骨組みの画面（IE968）と同じ読み方・同じ重ね方（fz＝各階の床の高さ）。
     上に階のある階は、歩く立体と同じく「上の階の梁」も入る（g＝ten の keta・hari）。高さ z0・z1 は、その階の床から */
  function three1208(){ if (window.THREE) return Promise.resolve(true); return new Promise(function(res){ try { var bin = atob(document.getElementById("threeSrc254").textContent.replace(/\s+/g, "")), by = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) by[i] = bin.charCodeAt(i); var sc = document.createElement("script"); sc.textContent = new TextDecoder("utf-8").decode(by); document.head.appendChild(sc); } catch(e){} res(!!window.THREE); }); }
  var HONE_P = {dodai: 1, obiki: 1, tsuka: 1, kiso: 1, neda: 1, hashira: 1, ma: 1, uke: 1, keta: 1, hari: 1, tobi: 1, moya: 1, tsuka2: 1};
  function hone(){
    return three1208().then(function(ok){
      if (!ok || !window.KT980 || !window.IE968 || !IE968.eachFloor) return {err: "立体の道具が読めない"};
      var T = window.THREE, out = {fz: q(function(){ return IE968.fz(); }, [0]), fl: []}, has = [];
      IE968.eachFloor(function(i){ has[i] = !!(S.edges && S.edges.length); });
      IE968.eachFloor(function(i, n){
        var up = false; for (var j = i + 1; j < n; j++) if (has[j]) up = true;
        var G = null, er = ""; try { G = KT980.build(T, {fi: i, up: up, gl: -450, log: true}); } catch(x){ er = String((x && x.message) || x).slice(0, 120); }
        out.fl[i] = {up: up, err: er, src: G && G.info ? G.info.src : null, mem: G && G.info && G.info.log ? G.info.log.filter(function(m){ return HONE_P[m.p]; }) : []};
        try { if (G) KT980.dispose(G); } catch(x){}
      });
      return out;
    });
  }
  window.MIMAWARI = {
    ver: 1,
    /* 現場1つ分の記録を仮の現場「見回り」として開く（ページを開き直す）。翔伍の現場一覧のほかの現場には触らない */
    open: function(kiroku){
      var id = "mimawari";
      localStorage.setItem("zochiku-p-" + id, JSON.stringify(kiroku || {}));
      var P = q(function(){ return JSON.parse(localStorage.getItem("zochiku-projects-v1")); }, null) || {list: []};
      P.list = (P.list || []).filter(function(x){ return x && x.id !== id; }).concat([{id: id, name: "見回り", mode: (kiroku && kiroku.mode) || "zo", upd: Date.now()}]);
      P.cur = id; localStorage.setItem("zochiku-projects-v1", JSON.stringify(P));
      location.reload();
    },
    ready: ready,
    /* 後から読むカタログ（造作材など）が読めたか。読めない時（電波なし）は見回りが時間で切る */
    /* CAD-1208：加工図（kakou.js・kaidan.js。開いて少し後で読む）も待つ。届く前に図面集を数えて「K-01 が消えた」と空振りした（12/23 朝の止める級）。まだなら読み直しを頼む */
    ready0: function(){ var z = q(function(){ return !window.ZOU935 || ZOU935.ready; }, true), kk = q(function(){ return !window.__kakou1016 || (!!window.KAKOU && !!window.KAIDAN); }, true);
      if (!kk) q(function(){ window.__kakou1016(); return 1; }, 0); return z && kk && !q(function(){ return WCAT828.hoseiMachi(); }, false); },
    mitsumori: mitsumori,
    chui: chui,
    kami: kami, kamiClose: kamiClose,
    mono: mono,
    kozo: kozo, hone: hone,   /* CAD-1208：骨組みを読む口（上の説明） */
    kiroku: function(){ return JSON.parse(JSON.stringify(S)); },
    hozon: function(){ try { save(); return true; } catch(e){ return false; } },
    /* 戻す・進める：画面のボタンと同じ所を押す（ボタンが無い時は false） */
    modosu: function(){ var b = document.getElementById("undoBtn"); if (!b || b.disabled) return false; b.click(); return true; },
    susumeru: function(){ var b = document.getElementById("redoBtn"); if (!b || b.disabled) return false; b.click(); return true; },
    /* 試しの1手：明かりを1つ足す（戻すの控えを取ってから。指で置いた時と同じく pushUndo を通す） */
    akariTasu: function(x, y){ pushUndo(); S.lights = (S.lights || []).concat([{k: "down", x: x, y: y, act: "new", nid: "lmm" + Date.now().toString(36)}]); try { save(); } catch(e){} try { undoUi(); } catch(e){} return S.lights.length; },
    errors: function(){ return ERR.slice(); },
    /* 画面：図面の点（mm）が画面のどこか（ロボットが部屋・壁を指で押す時に使う）。図面が見えていなければ null */
    gamen: {
      xy: function(x, y){ var sv = document.getElementById("k2Ov") || document.getElementById("k3Ov"); if (!sv) return null; var M = sv.getScreenCTM(); if (!M) return null; var r = sv.getBoundingClientRect(); if (r.width < 50) return null; return [M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f]; },
      heya: function(){ return q(function(){ return (S.roomNames || []).map(function(r){ return {name: r.name, p: r.p}; }); }, []); },
      kabe: function(){ return q(function(){ var P = pts(), L = []; P.forEach(function(p, i){ var n = P[(i + 1) % P.length]; L.push({name: "外壁" + (i + 1), p: [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2]}); }); (S.parts2D || []).forEach(function(z, i){ L.push({name: "間仕切り" + (i + 1), p: [(z.x1 + z.x2) / 2, (z.y1 + z.y2) / 2]}); }); return L; }, []); }
    },
    /* ［おかしい所を知らせる］（CAD-1196）：その時の家の記録・直前の5手（戻すの控え）・版・覚えているエラーを1つのファイルにして、
       iPhone の共有で Claude に渡す。受け取った Claude は node test/mimawari.mjs --ie <ファイル> でそのまま見回りにかけられる（説明を書かなくても同じ家で試せる） */
    okashii: function(){
      var memo = "";
      try { memo = window.prompt("どこがおかしい？（書かなくても大丈夫です）", "") || ""; } catch(e){}
      var d = new Date(), z = function(n){ return ("0" + n).slice(-2); };
      var rep = {kind: "見積即答CAD おかしい報告", v: 1, toki: d.toISOString(), memo: memo,
        ban: q(function(){ return window.APP_VER || ""; }, ""),
        gamen: {w: innerWidth, h: innerHeight, ua: navigator.userAgent.slice(0, 160)},
        kiroku: q(function(){ return JSON.parse(JSON.stringify(S)); }, null),
        tejun: q(function(){ return undoStack.slice(-5); }, []),
        errors: ERR.slice(-20)};
      var name = "okashii-houkoku-" + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + "-" + z(d.getHours()) + z(d.getMinutes()) + ".json";
      var blob = new Blob([JSON.stringify(rep)], {type: "application/json"}), file = null;
      try { file = new File([blob], name, {type: "application/json"}); } catch(e){}
      var dl = function(){ var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function(){ try { URL.revokeObjectURL(a.href); a.remove(); } catch(e){} }, 4000); };
      try { if (file && navigator.canShare && navigator.canShare({files: [file]})) { navigator.share({files: [file], title: "おかしい所", text: memo || "見積即答CAD のおかしい所"}).catch(function(){}); return name; } } catch(e){}
      dl(); return name;
    }
  };
})();
