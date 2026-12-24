// @block kt980
/* ===== CAD-980：立体を1つにして「工程のつまみ」で裸にしていく（段階1・表示だけ）=====
   翔伍 12/08「立体図全部つなげて、どんどん裸にしていける」「いつもの歩いてる図面から切り替えれるように」「ちゃんと図面集通りに作ってね」
   ・いつもの立体（RITTAI＝歩く立体）の上の［基礎・骨組み・断熱・合板・屋根・床・ボード・クロス］を指でなぞると、その工程までの家になる
   ・骨組みは、図面集・見積と同じ所から取る（二重に決めない）：
       柱・間柱・窓まわりの短い間柱・開口 ＝ framePos()（柱壁伏図・見積の本数と同じ）
       基礎の立ち上がり・人通口・土台・大引・束・根太・小つなぎ ＝ KOZO.kiso()（基礎伏図・1階床伏図と同じ）
       筋交い（片・たすき）・耐力面材 ＝ wallSegs406core()（耐力壁の図と同じ。片筋交いの向き＝柱頭の側 hb）
       2階の床の胴差・梁・小梁 ＝ KOZO.build()（2階床伏図と同じ）
       断熱の入る所 ＝ 仕様の S.danW・S.danF・S.danC（種類は danName266 の字で色分け）
     KOZO が使えない家（リフォーム・斜めの壁など）は、床組・基礎だけ今までの骨組み（CAD-968）と同じ決まりで作る
   ・窓台・まぐさは 105×45（翔伍 11/21）。根太 45×45 @303、根太の上の合板 12（翔伍 12/07）。剛床は合板 24（28も選べる S.plyG。翔伍 12/08）
   ・大引は見積と同じ105角（CAD-1186 リフォームの床も105角）。小つなぎは S.koSec（105角・90角・45×60＝60の面を上）、天は大引とそろえる（CAD-985）
   ・小屋組（小屋梁・飛び梁・束・母屋）は KOYA985（小屋伏図・見積と同じ並び。CAD-985）
   使い方：KT980.build(THREE) → 今の階の部品の組 {kiso, hone, ten, dan, danC, ply, sash}（mm×0.001、図面の座標そのまま。床＝0） */
(function(){
  "use strict";
  if (window.KT980) return;
  var STEPS = ["基礎", "骨組み", "断熱", "合板", "屋根", "床", "ボード", "クロス"];
  var COL = {kiso: 0xc4c7cb, slab: 0xc9ccce, doma: 0xb9bcc0, dodai: 0xa9b58f, obiki: 0xc9a06a, tsuka: 0x9aa3ad, neda: 0xe2c08f, hashira: 0xdcb784, ma: 0xead2a6, uke: 0xd6b886, keta: 0xc49a63, hari: 0xbf9462, moya: 0xc89b62, taru: 0xdcb07a, tsuka2: 0xd2aa74, suji: 0xd9a35c, ten: 0xead7b3, tuke: 0xd8bd8e, tsuri: 0xcfae7d, ply: 0xd0a468, alu: 0x50565d, glass: 0x9cc3d9, door: 0x6b5a4a};
  function num(v, d){ v = +v; return isFinite(v) && v > 0 ? v : d; }
  function multi(){ return Array.isArray(S.fl) && S.fl.length > 1; }
  function upper(){   /* 上に階があるか（2階建の1階） */
    if (!multi()) return false; var fi = S.fi || 0;
    for (var j = fi + 1; j < S.fl.length; j++){ var sn = S.fl[j] && S.fl[j].snap; if (sn && sn.edges && sn.edges.length) return true; }
    return false;
  }
  function sillOf(cat, h, s){ if (s != null && isFinite(+s)) return +s; return (/玄関|勝手口|室内ドア|クローゼット|開口|掃き出し/.test(String(cat || ""))) ? 0 : Math.max(0, 2030 - (+h || 0)); }
  /* CAD-1182（翔伍 12/16「断熱材もカタログから選んで入れるものに近い色に。アクリアは白いフィルムが巻いてあるから見た目は白い。今はロックウールの綿みたい」「吹付けならどうするつもり」「1階の床断熱もだよ」）：
     仕様で選んだ断熱材の商品（S.danPW・S.danPC・S.danPF）で、色と表面の絵柄を変える。選んでいない時は今まで通り */
  var DANP = {
    gw: { c: 0xf1d36a, k: "fluff" }, acria_w: { c: 0xf6f7f7, k: "film" }, acria_wa: { c: 0xf6f7f7, k: "film" }, acria_c: { c: 0xf6f7f7, k: "film" }, acria_ca: { c: 0xf6f7f7, k: "film" }, acria_wool: { c: 0xf4f4f1, k: "fluff" }, acria_f: { c: 0xf4f4f1, k: "board" },   /* アクリアは中身も白（旭ファイバーグラスの写真で確認 12/16）。昔のグラスウールは黄色 */
    rw: { c: 0xd6cdb9, k: "fluff" }, cell: { c: 0xbdb3a2, k: "fluff" }, spray: { c: 0xf2e6c6, k: "foam" }, xps_b: { c: 0x8ab8e6, k: "board" }, xps_p: { c: 0xf0a8b8, k: "board" }
  };
  function danP(key){ var v = typeof danPV1186 === "function" ? danPV1186(key) : (key === "danW" ? S.danPW : key === "danC" ? S.danPC : S.danPF); return v && DANP[v] ? DANP[v] : null; }   /* CAD-1186：選んでいない時は基本の商品（新築・増築） */
  var DTEX = {};
  function danTex(T, kind){
    if (DTEX[kind]) return DTEX[kind];
    var c = document.createElement("canvas"); c.width = c.height = 128; var g = c.getContext("2d"), seed = 7, rnd = function(){ seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 128);
    if (kind === "film"){   /* 防湿フィルムの袋：白くて、たるんだしわと光り */
      for (var i = 0; i < 14; i++){ var y = rnd() * 128, gr = g.createLinearGradient(0, y - 6, 0, y + 6); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(.5, "rgba(120,125,130,.10)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, y - 6, 128, 12); }
      for (var j = 0; j < 6; j++){ g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(rnd() * 128, 0, 2 + rnd() * 3, 128); }
      g.fillStyle = "rgba(40,110,190,.75)"; g.font = "bold 11px sans-serif"; g.fillText("Aclear α", 20, 40); g.fillText("Aclear α", 70, 104);   /* 袋の青い印刷（ロゴ・表示） */
      g.strokeStyle = "rgba(40,110,190,.45)"; g.lineWidth = 1; g.strokeRect(84, 20, 30, 22); g.strokeRect(14, 76, 30, 22); g.fillStyle = "rgba(40,110,190,.35)"; [24, 29, 34].forEach(function(yy){ g.fillRect(87, yy, 24, 1.5); g.fillRect(17, yy + 56, 24, 1.5); });
    } else if (kind === "fluff"){   /* 綿（グラスウール・ロックウール）：細かいむら */
      for (var f = 0; f < 2600; f++){ var v = rnd(); g.fillStyle = v < .5 ? "rgba(0,0,0," + (rnd() * .12).toFixed(3) + ")" : "rgba(255,255,255," + (rnd() * .25).toFixed(3) + ")"; g.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 3, 1 + rnd() * 2); }
    } else if (kind === "foam"){   /* 吹付けの泡：ふくらんだでこぼこ */
      for (var b = 0; b < 160; b++){ var x = rnd() * 128, yy = rnd() * 128, r = 4 + rnd() * 12, rg = g.createRadialGradient(x - r * .3, yy - r * .3, 1, x, yy, r); rg.addColorStop(0, "rgba(255,255,255,.55)"); rg.addColorStop(.7, "rgba(255,255,255,0)"); rg.addColorStop(1, "rgba(110,90,50,.16)"); g.fillStyle = rg; g.beginPath(); g.arc(x, yy, r, 0, Math.PI * 2); g.fill(); }
    } else {   /* 板：ほぼ平ら */
      for (var q = 0; q < 400; q++){ g.fillStyle = "rgba(0,0,0," + (rnd() * .04).toFixed(3) + ")"; g.fillRect(rnd() * 128, rnd() * 128, 2, 2); }
    }
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(kind === "film" ? 1 : 2, kind === "film" ? 1 : 2); if ("colorSpace" in t) t.colorSpace = T.SRGBColorSpace;
    return (DTEX[kind] = t);
  }
  function danCol(key){
    var P1182 = danP(key); if (P1182) return P1182.c;
    var n = ""; try { n = danName266(key, "") || ""; } catch(e){}
    if (/カネライト|ピンク/.test(n)) return 0xf0a8b8;
    if (/押出|ポリスチレン|スタイロ|フクフォーム|フェノール|ウレタン|PS/.test(n)) return 0x8ab8e6;
    if (/ロックウール/.test(n)) return 0xd9cbb0;
    if (/セルロース/.test(n)) return 0xc8b79a;
    return key === "danF" ? 0x8ab8e6 : 0xf1d36a;   /* 床は押出法ポリスチレン、壁・天井はグラスウールが標準 */
  }

  function build(T, opt){
    opt = opt || {};
    if (!S || !S.edges || !S.edges.length) return null;
    var UG = new T.BoxGeometry(1, 1, 1), MATS = {}, K = 0.001;
    var G = {kiso: new T.Group(), yuka: new T.Group(), hone: new T.Group(), ten: new T.Group(), koya: new T.Group(), dan: new T.Group(), danC: new T.Group(), ply: new T.Group(), noji: new T.Group(), sash: new T.Group()};
    var info = {src: {}, n: {}, dan: {w: false, f: false, c: false}};
    var PART = {}; Object.keys(COL).forEach(function(k){ PART[COL[k]] = k; });
    /* CAD-1208：部材の記録（見回りの口 MIMAWARI.hone が読む。opt.log の時だけ）。t＝形（beam 横・post 縦・box 四角・slope 斜め）、g＝組、p＝部材の名前、高さは今の階の床から */
    var LOG = opt.log ? [] : null, gn1208 = function(g){ for (var k in G) if (G[k] === g) return k; return ""; }, pn1208 = function(c){ return Array.isArray(c) ? (c[1] || PART[c[0]] || "") : (PART[c] || ""); }, r1208 = function(v){ return Math.round(v * 10) / 10; };
    /* c＝色、または [色, 部材の名前]。部材の名前は、押した時にどの層か知るため（RITTAI の工程のつまみ） */
    function mat(c, op){ var part = ""; if (Array.isArray(c)){ part = c[1]; c = c[0]; } var k = c + "|" + (op || 1) + "|" + part; if (!MATS[k]){ MATS[k] = new T.MeshStandardMaterial({color: c, roughness: 0.82, metalness: 0, transparent: !!op && op < 1, opacity: op || 1, depthWrite: !(op && op < 1)}); MATS[k].userData.part = part || PART[c] || ""; if (/^dan[WCF]$/.test(part)){ var dp = danP(part); if (dp){ MATS[k].map = danTex(T, dp.k); MATS[k].roughness = dp.k === "film" ? .55 : dp.k === "board" ? .7 : .95; } } } return MATS[k]; }   /* CAD-1182：断熱材の表面 */
    function cnt(k){ info.n[k] = (info.n[k] || 0) + 1; }
    /* 四角（図面の x0〜x1・y0〜y1、高さ z0〜z1） */
    function box(g, x0, x1, y0, y1, z0, z1, c, op){
      if (!(Math.abs(x1 - x0) > 0.5) || !(Math.abs(y1 - y0) > 0.5) || !(z1 - z0 > 0.5)) return null;
      if (LOG) LOG.push({t: "box", g: gn1208(g), p: pn1208(c), x0: r1208(Math.min(x0, x1)), x1: r1208(Math.max(x0, x1)), y0: r1208(Math.min(y0, y1)), y1: r1208(Math.max(y0, y1)), z0: r1208(z0), z1: r1208(z1)});
      var m = new T.Mesh(UG, mat(c, op)); m.scale.set(Math.abs(x1 - x0) * K, (z1 - z0) * K, Math.abs(y1 - y0) * K); m.position.set((x0 + x1) / 2 * K, (z0 + z1) / 2 * K, (y0 + y1) / 2 * K); g.add(m); return m;
    }
    /* 横の材（a→b の線の上、幅 w、高さ z0〜z1。off＝線から横にずらす mm） */
    function beam(g, a, b, w, z0, z1, c, off, op){
      var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 1 || !(z1 - z0 > 0.5)) return null;
      var ux = dx / L, uy = dy / L, o = off || 0, m = new T.Mesh(UG, mat(c, op));
      if (LOG) LOG.push({t: "beam", g: gn1208(g), p: pn1208(c), a: [r1208(a[0] - uy * o), r1208(a[1] + ux * o)], b: [r1208(b[0] - uy * o), r1208(b[1] + ux * o)], w: r1208(w), z0: r1208(z0), z1: r1208(z1)});
      m.scale.set(L * K, (z1 - z0) * K, w * K); m.rotation.y = Math.atan2(-uy, ux);
      m.position.set(((a[0] + b[0]) / 2 - uy * o) * K, (z0 + z1) / 2 * K, ((a[1] + b[1]) / 2 + ux * o) * K); g.add(m); return m;
    }
    /* 縦の材（柱・間柱・束）。ux・uy＝壁の向き（along＝壁に沿う幅、across＝壁の厚さの向き） */
    function post(g, x, y, ux, uy, along, across, z0, z1, c){
      if (!(z1 - z0 > 0.5)) return null;
      if (LOG) LOG.push({t: "post", g: gn1208(g), p: pn1208(c), x: r1208(x), y: r1208(y), w: r1208(along), d: r1208(across), z0: r1208(z0), z1: r1208(z1)});
      var m = new T.Mesh(UG, mat(c)); m.scale.set(along * K, (z1 - z0) * K, across * K); m.rotation.y = Math.atan2(-(uy || 0), (ux == null ? 1 : ux)); m.position.set(x * K, (z0 + z1) / 2 * K, y * K); g.add(m); return m;
    }
    /* 斜めの材（筋交い）：壁の線の上の点 A（s＝0）から、壁に沿って s0,z0 → s1,z1。w＝見付け（90）、t＝厚さ（45）、off＝壁の芯からの出 */
    function diag(g, A, ux, uy, s0, z0, s1, z1, w, t, off, c){
      var ds = s1 - s0, dz = z1 - z0, L = Math.hypot(ds, dz); if (L < 1) return null;
      var X = new T.Vector3(ux * ds / L, dz / L, uy * ds / L), Z = new T.Vector3(-uy, 0, ux), Y = new T.Vector3().crossVectors(Z, X);
      var m = new T.Mesh(UG, mat(c)); m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)); m.scale.set(L * K, w * K, t * K);
      var sm = (s0 + s1) / 2, zm = (z0 + z1) / 2; m.position.set((A[0] + ux * sm - uy * off) * K, zm * K, (A[1] + uy * sm + ux * off) * K); g.add(m); return m;
    }
    var pt = function(ax, c, t){ return ax === "x" ? [t, c] : [c, t]; };
    /* はがす所を赤で（家の骨組みの画面：部屋の「○○から」。opt.red(kind, x, y)→true で赤） */
    var red = function(kind, x, y, c){ try { return (opt.red && opt.red(kind, x, y)) ? 0xff6b6b : c; } catch(e){ return c; } };
    var redL = function(kind, q, c){ var m = (q.a + q.b) / 2; return red(kind, q.ax === "x" ? m : q.c, q.ax === "x" ? q.c : m, c); };

    var fi = opt.fi != null ? opt.fi : (S.fi || 0), low = fi === 0, up = opt.up != null ? !!opt.up : upper(), GL = opt.gl != null ? opt.gl : -550;
    /* 桁（胴差）の下＝天井高＋ふところ（見積の柱・間柱の長さ、屋根の形 ROOF973 の高さと同じ決まり。2階建の2階は ch2・fuko2） */
    var two = S.floors === 2 && S.mode !== "rf", top2 = two && fi > 0 && !up;
    var ch = opt.ch > 0 ? +opt.ch : top2 ? num(S.ch2, num(S.ch, 2400)) : num(S.ch, 2400), fk = top2 ? (S.fuko2 != null ? +S.fuko2 : num(S.fuko, 100)) : num(S.fuko, 100), zb = ch + Math.max(fk, 40), KH = num(S.keta, 180);
    /* CAD-984：天井の下地はボードの厚み（gbC）だけ上から（下の天井下地の所に説明） */
    var BTC = 9.5; try { var gp = gbParse(String(typeof gbCcur1186 === "function" ? gbCcur1186() : S.gbC || "")); if (gp && +gp[1] > 0) BTC = +gp[1]; } catch(e){}
    var chOfR = function(r){ var v = 0; try { v = +roomChOf(r) || 0; } catch(e){} return (v > 0 ? v : ch) + BTC; };
    var Q = null; if (low){ try { Q = (window.KOZO && KOZO.kiso) ? KOZO.kiso() : null; } catch(e){ Q = null; } if (Q && !Q.ok) Q = null; }
    var goushou = Q ? !!Q.goushou : (S.mode === "zo" && S.floorKoho !== "neda" && !!S.kisoNew), NH = S.joistSec === "60" ? 60 : 45;   /* 根太 45×45／45×60（仕様の joistSec） */
    var PG = String(S.plyG) === "28" ? 28 : 24;   /* CAD-985：剛床の合板（標準24・28も選べる。見積の床合板と同じ） */
    var gsF = !low || goushou;   /* CAD-995：この階の床が剛床（2階はいつも剛床） */
    var ZD = low ? (goushou ? -(PG + 12) : -(24 + NH)) : -(PG + 12);   /* 土台（2階は胴差・梁）の天＝床から。根太床：根太45＋合板12＋仕上げ12／剛床：合板24（28）＋仕上げ12 */
    var OB = 105,   /* CAD-1186（翔伍 12/16「土台・大引はすべて105角を基本に」）：リフォームの床も105角 */ KS = String(S.koSec || "105"), KO = KS === "90" ? {w: 90, h: 90} : KS === "45x60" ? {w: 60, h: 45} : {w: 105, h: 105};   /* CAD-985：大引105角（リフォームは90角）。小つなぎ＝45×60は60の面を上 */
    var P = pts(), area2 = 0; P.forEach(function(p, i){ var q = P[(i + 1) % P.length]; area2 += p[0] * q[1] - q[0] * p[1]; });
    var OUTS = area2 > 0 ? 1 : -1;   /* 外向き＝(uy,−ux)×OUTS（左回りの外形なら左が中） */
    var F = {posts: [], studs: [], opStuds: [], runs: []}; try { F = framePos() || F; } catch(e){}
    info.src.frame = !F.err;
    var KZ = null; if (up || !low){ try { KZ = (window.KOZO && KOZO.build) ? KOZO.build() : null; } catch(e){ KZ = null; } if (KZ && !KZ.ok) KZ = null; }
    var WS = null; try { WS = (typeof wallSegs406core === "function") ? wallSegs406core(fi + 1) : null; } catch(e){ WS = null; }

    /* ---------- 基礎（1階） ---------- */
    var TK = ZD - 105;   /* 基礎の天＝土台の下 */
    var RM = null; try { RM = roomsCalc(); } catch(e){ RM = null; }
    if (low){
      /* 床下のコンクリート（ベタ基礎の底盤・布基礎の防湿コンクリート）：外形の中 */
      try {
        var tri = T.ShapeUtils.triangulateShape(P.map(function(p){ return new T.Vector2(p[0], p[1]); }), []), pos = [], zt = (GL + 50) * K;
        tri.forEach(function(t){ [0, 2, 1].forEach(function(j){ var p = P[t[j]]; pos.push(p[0] * K, zt, p[1] * K); }); });
        var gg = new T.BufferGeometry(); gg.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); gg.computeVertexNormals();
        var nz = gg.attributes.normal; if (nz.count && nz.getY(0) < 0){ for (var ii = 0; ii < pos.length; ii += 9){ var tx = pos[ii + 3], ty = pos[ii + 4], tz = pos[ii + 5]; pos[ii + 3] = pos[ii + 6]; pos[ii + 4] = pos[ii + 7]; pos[ii + 5] = pos[ii + 8]; pos[ii + 6] = tx; pos[ii + 7] = ty; pos[ii + 8] = tz; } gg.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); gg.computeVertexNormals(); }
        var sm = new T.Mesh(gg, mat(COL.slab)); sm.receiveShadow = true; G.kiso.add(sm);
      } catch(e){}
      var KL = [];
      if (Q){ info.src.kiso = "KOZO";
        (Q.perim || []).forEach(function(e){ KL.push({ax: e.ax, c: e.c, a: e.a, b: e.b}); });
        (Q.rises || []).forEach(function(r){ KL.push({ax: r.ax, c: r.c, a: r.a, b: r.b}); });
        KL.forEach(function(L){
          var cuts = (Q.jin || []).filter(function(j){ return j.ax === L.ax && Math.abs(j.c - L.c) <= 2 && j.t > L.a && j.t < L.b; }).map(function(j){ return [j.t - (j.w || 600) / 2, j.t + (j.w || 600) / 2]; }).sort(function(p, q){ return p[0] - q[0]; });
          var at = L.a - 75;
          cuts.forEach(function(c){ if (c[0] - at > 1) beam(G.kiso, pt(L.ax, L.c, at), pt(L.ax, L.c, c[0]), 150, GL, TK, COL.kiso); at = Math.max(at, c[1]); cnt("jin"); });
          if (L.b + 75 - at > 1) beam(G.kiso, pt(L.ax, L.c, at), pt(L.ax, L.c, L.b + 75), 150, GL, TK, COL.kiso);
        });
        /* CAD-1211：斜めの辺の立ち上がりと土台（KOZO.kiso の perimD・dodaiD。位置は辺の始まりの角からの長さ）。角は、となりの辺の幅の中まで伸ばす */
        (Q.perimD || []).forEach(function(e){ beam(G.kiso, [e.A[0] - e.ux * 40, e.A[1] - e.uy * 40], [e.B[0] + e.ux * 40, e.B[1] + e.uy * 40], 150, GL, TK, COL.kiso); });
        (Q.dodaiD || []).forEach(function(d){ var at1211 = function(t){ return [d.A[0] + d.ux * t, d.A[1] + d.uy * t]; }, sp1211 = window.TSUGI987 ? TSUGI987.split(-30, d.L + 30, d.js, 6) : [[-30, d.L + 30]];
          sp1211.forEach(function(v){ beam(G.yuka, at1211(v[0]), at1211(v[1]), 105, ZD - 105, ZD, COL.dodai); }); cnt("dodai"); });
        (Q.dodai || []).forEach(function(d){ var sp987 = window.TSUGI987 ? TSUGI987.split(d.a - 52.5, d.b + 52.5, d.js, 6) : [[d.a - 52.5, d.b + 52.5]];   /* CAD-987：継ぎ目（柱の真下を避ける）で分けて描く＝見積・基礎伏図と同じ */
          sp987.forEach(function(v){ beam(G.yuka, pt(d.ax, d.c, v[0]), pt(d.ax, d.c, v[1]), 105, ZD - 105, ZD, COL.dodai); }); cnt("dodai"); });
        (Q.cells || []).forEach(function(c){ if (c.kind === "doma") box(G.kiso, c.x0, c.x1, c.y0, c.y1, GL + 50, -190, COL.doma); });
      } else { info.src.kiso = "rule";
        (F.runs || []).forEach(function(r){ if (r.op) return; var a = [r.ax, r.ay], b = [r.bx, r.by]; beam(G.kiso, a, b, 150, GL, TK, COL.kiso); beam(G.yuka, a, b, 105, ZD - 105, ZD, COL.dodai); cnt("dodai"); });
      }
    }

    /* ---------- 床組 ---------- */
    function rects(r){   /* 部屋の升目を、同じ幅の行ごとにまとめた四角 [x0, x1, y0, y1] */
      var out = [], open = {}, st = RM.st, b = bb(r);
      for (var y = b.y0 + st / 2; y < b.y1; y += st){
        var sp = spans(r, true, y), seen = {};
        sp.forEach(function(s){ var k = s[0] + "," + s[1]; seen[k] = 1; if (open[k]) open[k][3] = y + st / 2; else open[k] = [s[0], s[1], y - st / 2, y + st / 2]; });
        Object.keys(open).forEach(function(k){ if (!seen[k]){ out.push(open[k]); delete open[k]; } });
      }
      Object.keys(open).forEach(function(k){ out.push(open[k]); });
      return out;
    }
    function spans(r, alongX, k){
      var b = RM.b, st = RM.st, out = [], cur = null, n = alongX ? RM.NX : RM.NY, fix = Math.floor((alongX ? k - b.y0 : k - b.x0) / st);
      if (fix < 0 || fix >= (alongX ? RM.NY : RM.NX)) return out;
      for (var t = 0; t <= n; t++){ var ok = t < n && RM.comp[alongX ? fix * RM.NX + t : t * RM.NX + fix] === r.cid, v = (alongX ? b.x0 : b.y0) + t * st; if (ok && !cur) cur = [v, v]; if (ok) cur[1] = v + st; if (!ok && cur){ out.push(cur); cur = null; } }
      return out;
    }
    function bb(r){ var i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1; r.cells.forEach(function(c){ var i = c % RM.NX, j = (c - i) / RM.NX; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; }); return {x0: RM.b.x0 + i0 * RM.st, x1: RM.b.x0 + (i1 + 1) * RM.st, y0: RM.b.y0 + j0 * RM.st, y1: RM.b.y0 + (j1 + 1) * RM.st}; }
    function grid(o, lo, hi, step, edge){ var a = [], k0 = Math.ceil((lo + edge - o) / step), k1 = Math.floor((hi - edge - o) / step); for (var k = k0; k <= k1; k++) a.push(o + k * step); return a; }
    function roomKind(r){ try { var e = roomFinOf(r), rr = e && e.rr; if ((rr && rr.now === "doma") || (e && e.cur === "dobuki")) return "doma"; } catch(x){} try { if (/浴室|UB|ユニットバス/.test(String(r.label || "") + (typeof roomDispNm366 === "function" ? roomDispNm366(r) : ""))) return "ub"; } catch(x){} return ""; }
    var floorRects = [];   /* 床の合板・床の断熱を張る所 */
    if (low && Q){
      info.src.yuka = "KOZO";
      (Q.obiki || []).forEach(function(q){ beam(G.yuka, pt(q.ax, q.c, q.a), pt(q.ax, q.c, q.b), OB, ZD - OB, ZD, redL("obiki", q, COL.obiki)); cnt("obiki"); });
      (Q.ko || []).forEach(function(q){ beam(G.yuka, pt(q.ax, q.c, q.a), pt(q.ax, q.c, q.b), KO.w, ZD - KO.h, ZD, [redL("obiki", q, COL.obiki), "ko"]); cnt("ko"); });   /* 天は大引とそろえる（前は45下がって合板に届いていなかった） */
      (Q.tsuka || []).forEach(function(t){ box(G.yuka, t.x - 45, t.x + 45, t.y - 45, t.y + 45, GL + 50, ZD - OB, red("tsuka", t.x, t.y, COL.tsuka)); cnt("tsuka"); });
      if (!goushou) (Q.neda || []).forEach(function(q){ beam(G.yuka, pt(q.ax, q.c, q.a), pt(q.ax, q.c, q.b), 45, ZD, ZD + NH, redL("neda", q, COL.neda)); cnt("neda"); });
      if (Q.diag && RM) RM.rooms.forEach(function(r){ if (!roomKind(r)) rects(r).forEach(function(q){ floorRects.push(q); }); });   /* CAD-1211：斜めの辺がある家は、ますの四角だと斜めの壁の外へはみ出すので、部屋の形から */
      else (Q.cells || []).forEach(function(c){ if (c.kind === "floor") floorRects.push([c.x0, c.x1, c.y0, c.y1]); });
    } else if (low && RM){
      info.src.yuka = "rule";
      var O = P[0] || [0, 0];
      RM.rooms.forEach(function(r){
        var k = roomKind(r), b = bb(r), lx = b.x1 - b.x0 >= b.y1 - b.y0;
        /* CAD-984：大引の向きは KOZO と同じ決まり（標準は長手・S.obikiDir="short"で短手。切る長さが4mを超え、もう一方が4m以内ならそちらへ）。前は長手のまま4mを見ていなかった */
        var wl = (lx ? b.x1 - b.x0 : b.y1 - b.y0) - 75, ws = (lx ? b.y1 - b.y0 : b.x1 - b.x0) - 75;
        if (S.obikiDir === "short"){ lx = !lx; var w9 = wl; wl = ws; ws = w9; }
        if (wl > 4000 && ws <= 4000) lx = !lx;
        if (k === "doma"){ rects(r).forEach(function(q){ box(G.kiso, q[0], q[1], q[2], q[3], GL + 50, -190, COL.doma); }); return; }
        if (k === "ub") return;
        var oA = lx ? O[1] : O[0], oB = lx ? O[0] : O[1], B0 = lx ? b.y0 : b.x0, B1 = lx ? b.y1 : b.x1;
        /* CAD-985（翔伍 12/08）：新築で、どちらの向きも大引が4mを超える部屋は、基礎の立ち上がりを足して4m以内に割る。
           ふさがず、足した立ち上がりにも人通口（600）を開ける（補強筋は基礎の決まりと同じ）。土台は人通口の上も通す */
        var cuts = [];
        if (S.mode === "zo" && wl > 4000 && ws > 4000){ var A0 = lx ? b.x0 : b.y0, A1 = lx ? b.x1 : b.y1, nP = Math.ceil((A1 - A0 - 75) / 4000 - 1e-9);
          for (var ci = 1; ci < nP; ci++){ var cm = A0 + (A1 - A0) * ci / nP, cg = oB + Math.round((cm - oB) / 910) * 910; if (cg - (cuts.length ? cuts[cuts.length - 1] : A0) - 75 > 4000) cg -= 910; cuts.push(cg); }
          cuts.forEach(function(cc){ spans(r, !lx, cc).forEach(function(s){ var a0 = s[0], a1 = s[1], m = (a0 + a1) / 2, P0 = function(t){ return lx ? [cc, t] : [t, cc]; };
            if (a1 - a0 > 1200){ beam(G.kiso, P0(a0), P0(m - 300), 150, GL, TK, COL.kiso); beam(G.kiso, P0(m + 300), P0(a1), 150, GL, TK, COL.kiso); cnt("jin"); } else beam(G.kiso, P0(a0), P0(a1), 150, GL, TK, COL.kiso);
            beam(G.yuka, P0(a0), P0(a1), 105, ZD - 105, ZD, COL.dodai); cnt("dodai"); cnt("kisoAdd"); }); }); }
        var cutSp = function(s){ var pc = [s[0]]; cuts.forEach(function(cc){ if (cc > s[0] + 300 && cc < s[1] - 300) pc.push(cc); }); pc.push(s[1]); var o = []; for (var i = 0; i + 1 < pc.length; i++) o.push([pc[i], pc[i + 1]]); return o; };
        grid(oA, B0, B1, 910, 120).forEach(function(kk){ spans(r, lx, kk).forEach(function(s0){ cutSp(s0).forEach(function(s){ var lo = s[0] + 75, hi = s[1] - 75; if (hi - lo < 300) return;
          beam(G.yuka, lx ? [lo, kk] : [kk, lo], lx ? [hi, kk] : [kk, hi], OB, ZD - OB, ZD, red("obiki", lx ? (lo + hi) / 2 : kk, lx ? kk : (lo + hi) / 2, COL.obiki)); cnt("obiki");
          grid(oB, lo, hi, 910, 150).forEach(function(t){ var x = lx ? t : kk, y = lx ? kk : t; box(G.yuka, x - 45, x + 45, y - 45, y + 45, GL + 50, ZD - OB, red("tsuka", x, y, COL.tsuka)); cnt("tsuka"); }); }); }); });
        if (!goushou) grid(oB, lx ? b.x0 : b.y0, lx ? b.x1 : b.y1, 910 / 3, 100).forEach(function(kk){ spans(r, !lx, kk).forEach(function(s){ var lo = s[0] + 52, hi = s[1] - 52; if (hi - lo < 200) return; beam(G.yuka, lx ? [kk, lo] : [lo, kk], lx ? [kk, hi] : [hi, kk], 45, ZD, ZD + NH, red("neda", lx ? kk : (lo + hi) / 2, lx ? (lo + hi) / 2 : kk, COL.neda)); cnt("neda"); }); });
        rects(r).forEach(function(q){ floorRects.push(q); });
      });
    } else if (!low){
      /* 2階の床：2階床伏図（KOZO）の胴差・梁・小梁。天＝床から 合板（24・28）＋仕上げ12 下 */
      if (KZ){ info.src.yuka = "KOZO";
        (KZ.lines || []).forEach(function(L){ (L.pcs || []).forEach(function(p){ beam(G.yuka, pt(L.ax, L.c, p.a), pt(L.ax, L.c, p.b), 105, ZD - (p.h || 150), ZD, p.role === "dosa" ? COL.keta : COL.hari); cnt("hari"); }); });
        (KZ.linesD || []).forEach(function(L){ (L.pcs || []).forEach(function(p){ beam(G.yuka, [L.A[0] + L.ux * p.a, L.A[1] + L.uy * p.a], [L.A[0] + L.ux * p.b, L.A[1] + L.uy * p.b], 105, ZD - (p.h || 150), ZD, COL.keta); cnt("hari"); }); });   /* CAD-1211：斜めの外壁の上の胴差 */
        (KZ.joists || []).forEach(function(q){ beam(G.yuka, pt(q.ax, q.c, q.a), pt(q.ax, q.c, q.b), 105, ZD - (q.h || 105), ZD, COL.hari); cnt("kobari"); });
        /* CAD-992（翔伍 12/08「2階床の小繋は？剛床どうやって止めるつもりなん？」）：剛床の合板の長い辺を受ける小つなぎ（小梁と直交・910ごと・天は梁とそろえる。KOZO.build の ko＝2階床伏図・見積と同じ） */
        (KZ.ko || []).forEach(function(q){ beam(G.yuka, pt(q.ax, q.c, q.a), pt(q.ax, q.c, q.b), KO.w, ZD - KO.h, ZD, COL.obiki); cnt("ko2"); });
      } else { info.src.yuka = "rule";
        var dosa = num(S.dosa, 240);
        (F.runs || []).forEach(function(r){ if (r.kind === "e") beam(G.yuka, [r.ax, r.ay], [r.bx, r.by], 105, ZD - dosa, ZD, COL.keta); });
      }
      if (RM) RM.rooms.forEach(function(r){ rects(r).forEach(function(q){ floorRects.push(q); }); });
      /* CAD-993：2階の床の合板は、階段の穴（KOZO の holes＝1階の階段の上）を抜く（前は穴の上にも合板が張られていた） */
      if (KZ && KZ.holes && KZ.holes.length){ var cutH = function(q, h){ var x0 = q[0], x1 = q[1], y0 = q[2], y1 = q[3], hx0 = Math.max(x0, h[0]), hx1 = Math.min(x1, h[2]), hy0 = Math.max(y0, h[1]), hy1 = Math.min(y1, h[3]);
          if (!(hx1 - hx0 > 1 && hy1 - hy0 > 1)) return [q]; var o = []; if (hy0 - y0 > 1) o.push([x0, x1, y0, hy0]); if (y1 - hy1 > 1) o.push([x0, x1, hy1, y1]); if (hx0 - x0 > 1) o.push([x0, hx0, hy0, hy1]); if (x1 - hx1 > 1) o.push([hx1, x1, hy0, hy1]); return o; };
        KZ.holes.forEach(function(h){ var nx = []; floorRects.forEach(function(q){ cutH(q, h).forEach(function(r){ nx.push(r); }); }); floorRects = nx; }); }
    }

    /* ---------- 壁：柱・間柱・窓まわり（framePos＝柱壁伏図・見積と同じ） ---------- */
    /* CAD-1017（翔伍 12/08「腰壁上まで行ってるし」）：腰壁の柱・間柱は腰壁の高さまで、垂れ壁は天井から下がった所から上だけ。
       取り合いの柱（天井までの壁にも乗っている柱）は今まで通り上まで */
    var LOW17 = [], FULL17 = [];
    (F.runs || []).forEach(function(r){ if (r.wf === "open") return; ((r.wf === "koshi" || r.wf === "tare") ? LOW17 : FULL17).push(r); });
    var onR17 = function(r, x, y){ var dx = r.bx - r.ax, dy = r.by - r.ay, L2 = dx * dx + dy * dy; if (!L2) return false; var t = ((x - r.ax) * dx + (y - r.ay) * dy) / L2; if (t < -0.002 || t > 1.002) return false; return Math.hypot(r.ax + dx * t - x, r.ay + dy * t - y) <= 2; };
    var span17 = function(x, y){ if (!LOW17.length || FULL17.some(function(r){ return onR17(r, x, y); })) return null; var r = LOW17.filter(function(q){ return onR17(q, x, y); })[0]; if (!r) return null;
      var h = +r.hq || 900; return r.wf === "koshi" ? { lo: null, hi: Math.max(ZD + 200, h - 25) } : { lo: Math.max(ZD + 200, (ch || 2400) - h + 25), hi: null }; };
    /* CAD-1208（Opus 12/23 の点検「1階の柱が2階の梁に届いていない／梁330が天井より下に出て柱と重なる」）：
       上に階がある時、梁（胴差・床梁・小梁）の天＝階の高さ（正本 kaidaka1208）−2階の床の厚み（合板＋仕上げ12）。2階の番で描く梁と同じ高さ。
       柱・外まわりの間柱は「真上の梁の下端」まで（胴差150の下の柱は長く、梁330の下の柱は短い）。真上に梁の無い柱は今まで通り 天井高＋ふところ まで */
    /* CAD-1208（Opus 12/23 の点検「小屋梁を受ける内部の桁が、立体と図面・見積でちがう」）：屋根を受ける通り（KOZO.koya）を立体にも。
       2階建：2階の壁の上の受け梁（uke。大きさは乗る小屋梁の重さから）／平屋：通りは家の端から端まで（大きさは見積と同じ intGirderH） */
    var UK1208 = [];
    if (!up){ try { var KYu = (window.KOZO && KOZO.koya) ? KOZO.koya() : null;
        if (KYu && KYu.ok){ var bxu = KYu.bax === "x";
          if (KYu.two) (KYu.uke || []).forEach(function(u){ if (u.b - u.a > 30) UK1208.push({a: bxu ? [u.a, u.c] : [u.c, u.a], b: bxu ? [u.b, u.c] : [u.c, u.b], h: +u.h || 180}); });
          else { var gh1208 = 180; try { gh1208 = +intGirderH().h || 180; } catch(e){} (KYu.lines || []).forEach(function(l){ clipLine(P, bxu ? [0, 1] : [1, 0], l.c).forEach(function(sg){ UK1208.push({a: sg[0], b: sg[1], h: gh1208}); }); }); }
        } } catch(e){ UK1208 = []; } }
    /* 内部の桁の高さ：天は外まわりの桁の天（zb＋桁せい）にそろえる（小屋梁・小屋束の足・見積の束の長さと同じ高さ）。せいが桁より大きい分は下へ出る。
       その下の柱・間柱は、内部の桁の下端まで（前は下端を柱の天にそろえていて、天が桁より 150 高くなり、束の足が桁の中に埋まっていた） */
    var ukAt1208 = function(x, y){ var best = null; UK1208.forEach(function(u){ var dx = u.b[0] - u.a[0], dy = u.b[1] - u.a[1], L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((x - u.a[0]) * dx + (y - u.a[1]) * dy) / L2)) : 0; if (Math.hypot(x - u.a[0] - dx * t, y - u.a[1] - dy * t) <= 60 && (!best || u.h > best.h)) best = u; }); return best; };
    var ukBot1208 = function(u){ return zb + KH - Math.max(105, u.h); };
    var ZT1208 = (function(){ var kh = 0; try { kh = typeof kaidaka1208 === "function" ? kaidaka1208() : 0; } catch(e){} return kh > 1500 ? kh - (PG + 12) : zb + num(S.dosa, 240) + 4; })();
    var hUp1208 = function(x, y){ if (!up || !KZ) return 0; var h = 0, hit = function(ax, c, a, b, hh){ var t = ax === "x" ? x : y, o = ax === "x" ? y : x; if (Math.abs(o - c) <= 60 && t >= a - 60 && t <= b + 60 && hh > h) h = hh; };
      (KZ.lines || []).forEach(function(L){ (L.pcs || []).forEach(function(p){ hit(L.ax, L.c, p.a, p.b, p.h || 150); }); });
      (KZ.joists || []).forEach(function(q){ hit(q.ax, q.c, q.a, q.b, q.h || 105); });
      (KZ.linesD || []).forEach(function(L){ var t = (x - L.A[0]) * L.ux + (y - L.A[1]) * L.uy, dd = Math.abs((x - L.A[0]) * L.uy - (y - L.A[1]) * L.ux); if (dd > 60) return; (L.pcs || []).forEach(function(p){ if (t >= p.a - 60 && t <= p.b + 60 && (p.h || 150) > h) h = p.h || 150; }); });   /* CAD-1211：斜めの胴差の下の柱 */
      return h; };
    var zTopP = function(k, x, y){ var h = hUp1208(x, y); if (h) return ZT1208 - h; var u = up ? null : ukAt1208(x, y); return u ? ukBot1208(u) : zb; };
    /* CAD-1211：斜めの外壁だけに乗っている柱（角でない柱）は、壁の向きに回して描く */
    var dgDir1211 = function(x, y){ var d = null, axis = false; (F.runs || []).forEach(function(r){ if (r.op || !onR17(r, x, y)) return; var L = Math.hypot(r.bx - r.ax, r.by - r.ay); if (!(L > 1)) return; var ux = (r.bx - r.ax) / L, uy = (r.by - r.ay) / L; if (Math.abs(ux) > 0.99 || Math.abs(uy) > 0.99) axis = true; else d = [ux, uy]; }); return axis ? null : d; };
    /* CAD-1218：斜めの間仕切りだけに乗っている柱（構造を持たせない壁の柱）は、間仕切りの間柱と同じく、床（剛床の合板）の上から、天井の上まで */
    var dgp1218 = function(x, y){ var on = false, other = false; (F.runs || []).forEach(function(r){ if (r.op || !onR17(r, x, y)) return; if (r.kind === "p" && Math.abs(r.ax - r.bx) > 1 && Math.abs(r.ay - r.by) > 1) on = true; else other = true; }); return on && !other; };
    (F.posts || []).forEach(function(p){ if (!p.k) return; var s17 = span17(p.x, p.y), dr1211 = dgDir1211(p.x, p.y), dp1218 = dgp1218(p.x, p.y); post(G.hone, p.x, p.y, dr1211 ? dr1211[0] : 1, dr1211 ? dr1211[1] : 0, 105, 105, (s17 && s17.lo !== null) ? s17.lo : (dp1218 && gsF) ? ZD + PG : ZD, (s17 && s17.hi !== null) ? s17.hi : dp1218 ? Math.min(zb, ch + 80, zTopP(p.k, p.x, p.y)) : zTopP(p.k, p.x, p.y), COL.hashira); cnt("hashira"); });
    /* 間柱の太さ＝仕様の mabaSec（45×105 など）。数え方 mabaKata＝mix の時だけ、継ぎ目（thick）以外は30（framePos・見積と同じ） */
    var MS = [45, 105]; try { MS = mabaSecP(); } catch(e){} var mix = S.mabaKata === "mix", mw = function(th){ return mix ? (th ? MS[0] : 30) : MS[0]; }, MD = MS[1] || 105;
    /* CAD-995（翔伍 12/08「中はごうしょうの上に間柱をたてます」）：剛床の階は、間仕切りの間柱を合板の上から立てる（柱・外周の間柱は合板を欠いて胴差・土台から） */
    (F.studs || []).forEach(function(s){ if (!s.k) return; var w = mw(s.thick), s17 = span17(s.x, s.y), z0 = (gsF && s.k === "p") ? ZD + PG : ZD, z1 = s.k === "p" ? Math.min(zb, ch + 80, zTopP(s.k, s.x, s.y)) : zTopP(s.k, s.x, s.y);
      if (s17){ if (s17.hi !== null) z1 = s17.hi; if (s17.lo !== null) z0 = s17.lo; }
      post(G.hone, s.x, s.y, s.ux, s.uy, w, MD, z0, z1, COL.ma); cnt("ma" + w); });
    (F.opStuds || []).forEach(function(s){
      var w = mw(s.thick), sill = +s.sill || 0, head = sill + (+s.h || 0);
      if (s.seg === "dn" && sill > 60) post(G.hone, s.x, s.y, s.ux, s.uy, w, MD, ZD, sill - 45, COL.ma);
      else if (s.seg === "up") post(G.hone, s.x, s.y, s.ux, s.uy, w, MD, head + 45, zTopP("f", s.x, s.y), COL.ma);
      else if (s.seg === "side") post(G.hone, s.x, s.y, s.ux, s.uy, w, MD, ZD, zTopP("f", s.x, s.y), COL.ma);
      cnt("opStud");
    });
    var extRuns = [], KJ987 = null; try { KJ987 = (!up && window.TSUGI987) ? TSUGI987.keta(F) : null; } catch(e){ KJ987 = null; }
    (F.runs || []).forEach(function(r){
      if (r.op) return;
      var A = [r.ax, r.ay], at = function(t){ return [r.ax + r.ux * t, r.ay + r.uy * t]; };
      if (r.kind === "e") extRuns.push(r);
      /* CAD-984（翔伍 12/08「間柱が宙に浮いたような形」）：まぐさ・窓台は、外壁は開口の両側の柱の面から面まで（柱に欠き込んで掛ける＝見積 CAD-490 と同じ長さ）。
         前は開口＋45ずつで止めていたので、455の割り付けに立つ柱まで届かず、上の短い間柱ごと宙に浮いていた。間仕切りは今まで通り枠脇の間柱から間柱（開口＋90） */
      var PT = (r.postT || []).slice().sort(function(p, q){ return p - q; });
      (r.ops || []).forEach(function(o, i){
        var d = (r.opsD || [])[i] || {}, sill = sillOf(d.cat, d.h, d.sill), head = sill + (+d.h || 2000);
        var s0 = Math.max(0, o[0] - 45), s1 = Math.min(r.L, o[1] + 45), a0 = null, c0 = null;
        if (r.kind === "e"){ PT.forEach(function(t){ if (t <= o[0] + 1) a0 = t; if (c0 === null && t >= o[1] - 1) c0 = t; }); if (a0 !== null) s0 = Math.min(a0 + 52.5, s0); if (c0 !== null) s1 = Math.max(c0 - 52.5, s1); }
        if (head < zb - 50){ beam(G.hone, at(s0), at(s1), 105, head, head + 45, COL.uke); cnt("magusa"); }   /* まぐさ 105×45 */
        /* CAD-1018（翔伍 12/08「ドア枠の上のまぐさ間柱ないし」）：間仕切りのドア・開口の上にも、まぐさの上に短い間柱（通り芯から455ごと）。外壁は framePos の opStuds が持っている */
        if (r.kind === "p" && head < zb - 120){
          var top18 = Math.min(zb, ch + 80), hx18 = Math.abs(r.ux) > 0.99, hy18 = Math.abs(r.uy) > 0.99, ph18 = 0;
          try { if (hx18 || hy18){ var bb18 = bbox(), s18 = hx18 ? r.ax : r.ay, sg18 = hx18 ? Math.sign(r.ux) : Math.sign(r.uy), o18 = hx18 ? bb18.x0 : bb18.y0; ph18 = ((sg18 * (o18 - s18)) % 455 + 455) % 455; } } catch(e18){}
          if (top18 - head > 120) for (var t18 = ph18; t18 < r.L; t18 += 455){ if (t18 <= o[0] + 50 || t18 >= o[1] - 50) continue; var q18 = at(t18); post(G.hone, q18[0], q18[1], r.ux, r.uy, mw(false), MD, head + 45, top18, COL.ma); cnt("ma" + mw(false)); }
        }
        if (sill > 60){ beam(G.hone, at(s0), at(s1), 105, sill - 45, sill, COL.uke); cnt("madodai"); }   /* 窓台 105×45 */
        /* 窓の横のすき間（窓台とまぐさの間）＝見積 CAD-494 と同じ決まり。片側＝柱の面から窓まで−7.5（クリアランス両側15）
           9未満＝無し／9〜30＝合板12か9／30〜135＝間柱45・30を3本まで＋残りに合板／135超＝サッシの横に間柱1本＋柱との間に上下2本の水平の受け */
        var cat = String(d.cat || "");
        if (r.kind !== "e" || a0 === null || c0 === null || !/窓|掃|FIX/.test(cat) || /玄関|勝手口|ドア/.test(cat)) return;
        var zLo = sill > 60 ? sill : ZD;
        [[a0 + 52.5, o[0] - 7.5, 1], [c0 - 52.5, o[1] + 7.5, -1]].forEach(function(sd){
          var u = sd[0], dir = sd[2], g = (sd[1] - sd[0]) * dir; if (!(g >= 9)) return;
          var put = function(w, c){ var t = u + dir * w / 2; post(G.hone, r.ax + r.ux * t, r.ay + r.uy * t, r.ux, r.uy, w, 105, zLo, head, c); u += dir * w; };
          if (g > 135){
            var t1 = sd[1] - dir * 22.5; post(G.hone, r.ax + r.ux * t1, r.ay + r.uy * t1, r.ux, r.uy, 45, 105, zLo, head, COL.ma); cnt("ma45");
            var e0 = at(sd[0]), e1 = at(sd[1] - dir * 45);
            beam(G.hone, e0, e1, 105, zLo, zLo + 45, COL.ma); beam(G.hone, e0, e1, 105, head - 45, head, COL.ma); cnt("ukeBlk"); cnt("ukeBlk");
            return;
          }
          var best = [0, 0, 0]; for (var n45 = 0; n45 <= 3; n45++) for (var n30 = 0; n45 + n30 <= 3; n30++){ var tt = n45 * 45 + n30 * 30; if (tt <= g + 0.5 && tt > best[0]) best = [tt, n45, n30]; }
          for (var k1 = 0; k1 < best[1]; k1++){ put(45, COL.ma); cnt("ma45"); }
          for (var k2 = 0; k2 < best[2]; k2++){ put(30, COL.ma); cnt("ma30"); }
          var rest = g - best[0]; if (rest >= 12) put(12, [COL.ply, "ma"]); else if (rest >= 9) put(9, [COL.ply, "ma"]);
        });
      });
      /* 上の横架材：上に階がある→胴差・梁は KOZO で描く（無ければ外まわりに胴差）／いちばん上の階→外まわりは桁 105×180、間仕切りは頭つなぎ 105×105 */
      if (up){ if (!KZ && r.kind === "e") beam(G.hone, A, [r.bx, r.by], 105, zb, zb + num(S.dosa, 240), COL.keta); }
      else if (r.kind === "e" && KJ987){ TSUGI987.split(-52.5, r.L + 52.5, KJ987[(F.runs || []).indexOf(r)], 6).forEach(function(v){ beam(G.hone, at(v[0]), at(v[1]), 105, zb, zb + KH, COL.keta); }); }   /* CAD-987：桁は柱の真上で継ぐ（見積・小屋伏図と同じ継ぎ目） */
      else if (r.kind !== "e" && UK1208.length){   /* CAD-1208：内部の桁の乗る所は、頭つなぎを描かない（同じ所に2本重ねない） */
        var cut = []; UK1208.forEach(function(u){ var da = Math.abs((u.a[0] - r.ax) * r.uy - (u.a[1] - r.ay) * r.ux), db = Math.abs((u.b[0] - r.ax) * r.uy - (u.b[1] - r.ay) * r.ux); if (da > 60 || db > 60) return; var t0 = (u.a[0] - r.ax) * r.ux + (u.a[1] - r.ay) * r.uy, t1 = (u.b[0] - r.ax) * r.ux + (u.b[1] - r.ay) * r.uy; cut.push([Math.min(t0, t1), Math.max(t0, t1)]); });
        cut.sort(function(p, q){ return p[0] - q[0]; }); var c0 = -52.5; cut.forEach(function(v){ if (v[0] - c0 > 30) beam(G.hone, at(c0), at(Math.min(v[0], r.L + 52.5)), 105, zb, zb + 105, COL.keta); c0 = Math.max(c0, v[1]); }); if (r.L + 52.5 - c0 > 30) beam(G.hone, at(c0), at(r.L + 52.5), 105, zb, zb + 105, COL.keta);
      }
      else beam(G.hone, at(-52.5), at(r.L + 52.5), 105, zb, zb + (r.kind === "e" ? KH : 105), COL.keta);
    });
    /* CAD-1208：屋根を受ける通り＝小屋梁を受ける内部の桁（小屋伏図 S-03・見積と同じ線と大きさ）。天は外まわりの桁の天にそろえる */
    UK1208.forEach(function(u){ beam(G.hone, u.a, u.b, 105, ukBot1208(u), zb + KH, COL.keta); cnt("uchiketa"); });
    /* 平屋の「内部の柱」（見積の行と同じ：通りと間仕切りの交点＋「柱か壁を入れる所」の提案）。提案の柱は、動かせる仮の柱なので半透明 */
    if (!up && low && UK1208.length){ try { var IP1208 = (typeof intPostList === "function" ? intPostList().list : []) || [], GP1208 = (typeof intGirderH === "function" ? intGirderH().prop : []) || [];
        IP1208.forEach(function(q){ post(G.hone, q.x, q.y, 1, 0, 105, 105, ZD, zTopP("k", q.x, q.y), COL.hashira); cnt("uchibashira"); });
        GP1208.forEach(function(q){ box(G.hone, q.x - 52.5, q.x + 52.5, q.y - 52.5, q.y + 52.5, ZD, zTopP("k", q.x, q.y), [COL.hashira, "hashiraKari"], 0.5); cnt("uchibashiraKari"); }); } catch(e){} }
    /* CAD-994：いちばん上の階で、引き戸の戸袋の中の柱を抜いた所は、開口の上の梁（柱から柱。大きさは KOZO の obeam＝見積と同じ）。天は頭つなぎ・桁にそろえて下へ */
    if (!up) (F.hang994 || []).forEach(function(h, i){ var ob = (KZ && KZ.obeam && KZ.obeam.length === F.hang994.length) ? KZ.obeam[i] : null, hh = ob ? +ob.h || 150 : 150, top = zb + (h.kind === "e" ? KH : 105);
      beam(G.hone, [h.ax, h.ay], [h.bx, h.by], 105, top - hh, top + 1, COL.hari); cnt("obeam"); });
    /* 2階建の1階：2階の床の胴差・梁・小梁（2階床伏図と同じ）。天＝胴差の上 */
    if (up && low && KZ && !opt.skipUp){   /* 家の骨組みの画面（階を重ねる）は、上の階の番で描くので skipUp */
      var ZT = ZT1208;   /* CAD-1208：前は 桁の下＋150 に固定（梁330の下端が天井より下に出ていた） */
      /* 天井より上なので、天井と同じ組（「上から」見る時は消す） */
      (KZ.lines || []).forEach(function(L){ (L.pcs || []).forEach(function(p){ beam(G.ten, pt(L.ax, L.c, p.a), pt(L.ax, L.c, p.b), 105, ZT - (p.h || 150), ZT, p.role === "dosa" ? COL.keta : COL.hari); cnt("hari"); }); });
      (KZ.linesD || []).forEach(function(L){ (L.pcs || []).forEach(function(p){ beam(G.ten, [L.A[0] + L.ux * p.a, L.A[1] + L.uy * p.a], [L.A[0] + L.ux * p.b, L.A[1] + L.uy * p.b], 105, ZT - (p.h || 150), ZT, COL.keta); cnt("hari"); }); });   /* CAD-1211：斜めの外壁の上の胴差 */
      (KZ.joists || []).forEach(function(q){ beam(G.ten, pt(q.ax, q.c, q.a), pt(q.ax, q.c, q.b), 105, ZT - (q.h || 105), ZT, COL.hari); cnt("kobari"); });
      (KZ.ko || []).forEach(function(q){ beam(G.ten, pt(q.ax, q.c, q.a), pt(q.ax, q.c, q.b), KO.w, ZT - KO.h, ZT, COL.obiki); cnt("ko2"); });   /* CAD-992：2階床の小つなぎ（下から見た所） */
    }

    /* ---------- 筋交い・耐力面材（耐力壁の図と同じ） ---------- */
    var menz = [];
    ((WS && WS.segs) || []).forEach(function(sg){
      var k = sg.kind; if (!k || k === "none" || !sg.A || !sg.B) return;
      var L = Math.hypot(sg.B.x - sg.A.x, sg.B.y - sg.A.y); if (L < 300) return;
      var ux = (sg.B.x - sg.A.x) / L, uy = (sg.B.y - sg.A.y) / L, A = [sg.A.x, sg.A.y];
      if (k === "kata" || k === "menzaiKata"){ var hb = sg.head != null ? sg.head === sg.b : !!sg.hb;   /* 柱頭の側（耐力壁の図の三角と同じ：braceHeads453 の head） */ diag(G.hone, A, ux, uy, hb ? 52.5 : L - 52.5, ZD + 20, hb ? L - 52.5 : 52.5, zb - 20, 90, 45, 0, COL.suji); cnt("suji"); }
      if (k === "tasuki"){ diag(G.hone, A, ux, uy, 52.5, ZD + 20, L - 52.5, zb - 20, 90, 45, -23, COL.suji); diag(G.hone, A, ux, uy, L - 52.5, ZD + 20, 52.5, zb - 20, 90, 45, 23, COL.suji); cnt("suji"); cnt("suji"); }
      if ((k === "menzai" || k === "menzaiKata") && sg.ext) menz.push({A: A, B: [sg.B.x, sg.B.y], ux: ux, uy: uy, L: L});
    });

    /* ---------- 断熱（仕様の S.danW・S.danF・S.danC がある所） ---------- */
    function wallPieces(r, z0, z1, pad0, pad1, fn){   /* 壁の開口を抜いた四角 fn(s0, s1, za, zb) */
      var ops = (r.ops || []).map(function(o, i){ var d = (r.opsD || [])[i] || {}, sl = sillOf(d.cat, d.h, d.sill); return {s0: o[0], s1: o[1], sill: sl, head: sl + (+d.h || 2000)}; }).sort(function(p, q){ return p.s0 - q.s0; }), at = 0;
      ops.forEach(function(o){ if (o.s0 > at + 1) fn(at, o.s0, z0, z1); if (o.sill - pad0 > z0 + 1) fn(o.s0, o.s1, z0, o.sill - pad0); if (o.head + pad1 < z1 - 1) fn(o.s0, o.s1, o.head + pad1, z1); at = Math.max(at, o.s1); });
      if (r.L > at + 1) fn(at, r.L, z0, z1);
    }
    /* CAD-1009：仕様の［断熱・気密］の場所（S.dk1006）に合わせる：柱の間⇄外張り⇄両方、床⇄基礎、天井⇄屋根（屋根は下の屋根の面で） */
    var DK = { yuka: "yuka", kabe: "ju", ten: "tenjo" }; try { if (window.DK1006) DK = DK1006.st(); } catch(e){}
    var cPS = [0x8ab8e6, "外張り・基礎の断熱（板）"];
    if (S.danW){ info.dan.w = true; var cW = [danCol("danW"), "danW"];
      if (DK.kabe !== "soto") extRuns.forEach(function(r){ wallPieces(r, ZD, zb, 45, 45, function(s0, s1, za, zz){ beam(G.dan, [r.ax + r.ux * s0, r.ay + r.uy * s0], [r.ax + r.ux * s1, r.ay + r.uy * s1], 85, za, zz, cW); }); });
      if (DK.kabe !== "ju") extRuns.forEach(function(r){ wallPieces(r, ZD - 105, zb, 0, 0, function(s0, s1, za, zz){ beam(G.dan, [r.ax + r.ux * s0, r.ay + r.uy * s0], [r.ax + r.ux * s1, r.ay + r.uy * s1], 30, za, zz, cPS, -OUTS * 76.5); }); });   /* 柱の外（芯から52.5＋面材9＋板の半分15） */
    }
    if (S.danF && low){ info.dan.f = true; var cF = [danCol("danF"), "danF"];
      if (DK.yuka === "kiso") extRuns.forEach(function(r){ var a = [r.ax, r.ay], b = [r.bx, r.by]; beam(G.dan, a, b, 50, GL, TK, cPS, OUTS * 100); beam(G.dan, a, b, 910, GL, GL + 50, cPS, OUTS * (75 + 455)); });   /* 立ち上がりの内側＋底盤の折り返し910 */
      else floorRects.forEach(function(q){ box(G.dan, q[0], q[1], q[2], q[3], ZD - 75, ZD - 6, cF); });
    }
    if (S.danC && !up && RM && DK.ten !== "yane"){ info.dan.c = true; var cC = [danCol("danC"), "danC"];
      /* CAD-996（翔伍 12/08 赤丸「天井の断熱の隙間から空が見える」）：部屋ごとの四角だと間仕切りの上が抜けていた。
         天井の高さが全部の部屋で同じなら、外壁の内の面（芯から52.5内）まで1枚につなげる（剛床の合板と同じ作り）。高さが違う部屋がある家は今まで通り部屋ごと */
      var czs = RM.rooms.map(function(r){ return Math.round(chOfR(r)); }), czU = czs.length && czs.every(function(v){ return v === czs[0]; }), cR = null;
      if (czU){ try { cR = gsRects([], -52.5); } catch(e){ cR = null; } }
      if (cR) cR.forEach(function(q){ box(G.danC, q[0], q[1], q[2], q[3], czs[0] + 42, czs[0] + 42 + 150, cC); });
      else RM.rooms.forEach(function(r){ var cz = chOfR(r); rects(r).forEach(function(q){ box(G.danC, q[0], q[1], q[2], q[3], cz + 42, cz + 42 + 150, cC); }); });
    }

    /* ---------- 合板（床の下地・耐力面材） ---------- */
    /* CAD-995（翔伍 12/08「ごうしょうも本来は柱と、外周まわりの間柱かぎ以外は全部潰れます。隙間ありません」）：
       剛床の合板は、部屋ごとの四角（壁の下が抜けて隙間になっていた）をやめ、外形（胴差・土台の外の面＝芯から52.5外）から穴だけを抜いて1枚につなげる。
       穴＝2階は階段の穴（KOZO.holes）、1階は土間・浴室（床組の無い所）。柱・外周の間柱は合板を欠いて通る（立体では柱がそのまま合板を通る）。
       見積の床合板（外形の面積−穴）と同じ考え。斜めの壁がある家は今まで通り部屋ごと */
    function plyHoles(){
      var H = [];
      if (!low){ if (KZ && KZ.holes) KZ.holes.forEach(function(h){ H.push([h[0], h[2], h[1], h[3]]); }); return H; }
      if (Q) (Q.cells || []).forEach(function(c){ if (c.kind !== "floor") H.push([c.x0, c.x1, c.y0, c.y1]); });
      else if (RM) RM.rooms.forEach(function(r){ if (roomKind(r)) rects(r).forEach(function(q){ H.push(q); }); });
      return H;
    }
    function gsRects(H, D){   /* D＝外形の芯から外へ（負＝内へ）。剛床の合板は52.5（胴差・土台の外の面） */
      if (D == null) D = 52.5;
      var Pp = [], i, n;
      P.forEach(function(p){ var l = Pp[Pp.length - 1]; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.5) Pp.push([p[0], p[1]]); });
      if (Pp.length > 1 && Math.hypot(Pp[0][0] - Pp[Pp.length - 1][0], Pp[0][1] - Pp[Pp.length - 1][1]) <= 0.5) Pp.pop();
      for (var ch2 = true; ch2 && Pp.length > 3;){ ch2 = false; for (i = 0; i < Pp.length; i++){ var a = Pp[(i + Pp.length - 1) % Pp.length], b = Pp[i], c = Pp[(i + 1) % Pp.length]; if (Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) < 1){ Pp.splice(i, 1); ch2 = true; break; } } }   /* 一直線の点を除く */
      n = Pp.length; if (n < 4) return null;
      for (i = 0; i < n; i++){ var e0 = Pp[i], e1 = Pp[(i + 1) % n]; if (Math.abs(e0[0] - e1[0]) > 0.5 && Math.abs(e0[1] - e1[1]) > 0.5) return null; }   /* 斜めの壁 */
      var nrm = function(a, b){ var L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / L * OUTS, -(b[0] - a[0]) / L * OUTS]; }, O = [];
      for (i = 0; i < n; i++){ var p0 = Pp[(i + n - 1) % n], p1 = Pp[i], p2 = Pp[(i + 1) % n], n1 = nrm(p0, p1), n2 = nrm(p1, p2); O.push([p1[0] + D * (n1[0] + n2[0]), p1[1] + D * (n1[1] + n2[1])]); }
      var uq = function(a){ a.sort(function(p, q){ return p - q; }); var o = []; a.forEach(function(v){ if (!o.length || v - o[o.length - 1] > 0.5) o.push(v); }); return o; };
      var xs = [], ys = []; O.forEach(function(p){ xs.push(p[0]); ys.push(p[1]); }); H.forEach(function(h){ xs.push(h[0], h[1]); ys.push(h[2], h[3]); }); xs = uq(xs); ys = uq(ys);
      var inO = function(x, y){ var c = false; for (var a = 0, b = O.length - 1; a < O.length; b = a++){ if ((O[a][1] > y) !== (O[b][1] > y) && x < (O[b][0] - O[a][0]) * (y - O[a][1]) / (O[b][1] - O[a][1]) + O[a][0]) c = !c; } return c; };
      var inH = function(x, y){ return H.some(function(h){ return x > h[0] && x < h[1] && y > h[2] && y < h[3]; }); };
      var out = [], open = {};
      for (var j = 0; j + 1 < ys.length; j++){
        var y = (ys[j] + ys[j + 1]) / 2, row = [], cur = null, seen = {};
        for (var k = 0; k + 1 < xs.length; k++){ var ok = inO((xs[k] + xs[k + 1]) / 2, y) && !inH((xs[k] + xs[k + 1]) / 2, y); if (ok && !cur) cur = [xs[k], xs[k + 1]]; else if (ok) cur[1] = xs[k + 1]; if (!ok && cur){ row.push(cur); cur = null; } }
        if (cur) row.push(cur);
        row.forEach(function(s){ var kk = s[0] + "," + s[1]; seen[kk] = 1; if (open[kk]) open[kk][3] = ys[j + 1]; else open[kk] = [s[0], s[1], ys[j], ys[j + 1]]; });
        Object.keys(open).forEach(function(kk){ if (!seen[kk]){ out.push(open[kk]); delete open[kk]; } });
      }
      Object.keys(open).forEach(function(kk){ out.push(open[kk]); });
      return out.length ? out : null;
    }
    var gsR = null; if (gsF){ try { gsR = gsRects(plyHoles()); } catch(e){ gsR = null; } } info.src.plyG = gsR ? "outline" : "rooms";
    if (gsR) gsR.forEach(function(q){ box(G.ply, q[0], q[1], q[2], q[3], ZD, ZD + PG, [COL.ply, "plyF"]); cnt("plyF"); });
    else floorRects.forEach(function(q){ if (low && !goushou) box(G.ply, q[0], q[1], q[2], q[3], ZD + NH, ZD + NH + 12, [COL.ply, "plyF"]); else box(G.ply, q[0], q[1], q[2], q[3], ZD, ZD + PG, [COL.ply, "plyF"]); cnt("plyF"); });
    menz.forEach(function(m){ var o = OUTS * 57, z0 = low ? ZD - 105 : ZD - 150; beam(G.ply, [m.A[0] - m.ux * 52.5, m.A[1] - m.uy * 52.5], [m.B[0] + m.ux * 52.5, m.B[1] + m.uy * 52.5], 9, z0, zb + (up ? 150 : 180), [COL.ply, "menzai"], -o * 1); cnt("menzai"); });

    /* ---------- サッシ・玄関ドア（合板〜床の間だけ。ボードからは本物の窓が出る） ---------- */
    extRuns.forEach(function(r){
      (r.ops || []).forEach(function(o, i){
        var d = (r.opsD || [])[i] || {}, sill = sillOf(d.cat, d.h, d.sill), head = sill + (+d.h || 2000), at = function(t){ return [r.ax + r.ux * t, r.ay + r.uy * t]; }, off = OUTS * 20;
        if (/^開口$|開口のみ/.test(String(d.cat || ""))) return;
        /* 外の枠だけ（障子・ドアの戸は、いつもの立体の建具がそのまま出る） */
        beam(G.sash, at(o[0]), at(o[0] + 35), 70, sill, head, COL.alu, -off); beam(G.sash, at(o[1] - 35), at(o[1]), 70, sill, head, COL.alu, -off);
        beam(G.sash, at(o[0]), at(o[1]), 70, head - 35, head, COL.alu, -off); beam(G.sash, at(o[0]), at(o[1]), 70, sill, sill + 35, COL.alu, -off);
      });
    });

    /* ---------- 小屋組・野地（いちばん上の階）：屋根の形＝ROOF973.res()（立体の屋根・屋根伏図・垂木伏図・野地板の図と同じ形） ----------
       垂木 45×60＠455（面の流れの向き）／母屋・棟木 S.moya角＠910（桁の通りから）／隅木・谷木 105×150／小屋束 S.tsuka角／
       小屋梁・飛び梁・小屋束の並び＝KOYA985（小屋伏図・見積と同じ。CAD-985）。野地板 12（合板の工程） */
    if (!up && window.ROOF973 && ROOF973.res){
      var RR = null; try { RR = ROOF973.res(); } catch(e){ RR = null; }
      if (RR && RR.ok && RR.faces && RR.faces.length){ info.src.roof = "ROOF973"; roofFrame(RR); }
    }
    function sloped(g, A, B, w, h, zoff, c){   /* A・B＝[x, y, z]。上の面が線から zoff（下へ負）、幅 w、せい h */
      var dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L = Math.hypot(dx, dy, dz), Lh = Math.hypot(dx, dy); if (L < 1 || Lh < 1) return null;
      if (LOG) LOG.push({t: "slope", g: gn1208(g), p: pn1208(c), a: [r1208(A[0]), r1208(A[1]), r1208(A[2])], b: [r1208(B[0]), r1208(B[1]), r1208(B[2])], w: r1208(w), h: r1208(h), zoff: r1208(zoff)});
      var X = new T.Vector3(dx / L, dz / L, dy / L), Z = new T.Vector3(-dy / Lh, 0, dx / Lh), Y = new T.Vector3().crossVectors(Z, X);
      var m = new T.Mesh(UG, mat(c)); m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)); m.scale.set(L * K, h * K, w * K);
      var o = zoff - h / 2; m.position.set(((A[0] + B[0]) / 2 + Y.x * o) * K, ((A[2] + B[2]) / 2 + Y.y * o) * K, ((A[1] + B[1]) / 2 + Y.z * o) * K); g.add(m); return m;
    }
    function clipLine(P2, m, t){   /* 多角形 P2 と、m・p＝t の線が重なる所 [[p0, p1] …]（線に沿う向き e＝(−m1, m0)） */
      var e = [-m[1], m[0]], ss = [];
      for (var i = 0; i < P2.length; i++){ var a = P2[i], b = P2[(i + 1) % P2.length], fa = m[0] * a[0] + m[1] * a[1] - t, fb = m[0] * b[0] + m[1] * b[1] - t;
        if ((fa < 0) !== (fb < 0)){ var u = fa / (fa - fb), x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u; ss.push(e[0] * x + e[1] * y); } }
      ss.sort(function(p, q){ return p - q; }); var out = [];
      for (var j = 0; j + 1 < ss.length; j += 2) if (ss[j + 1] - ss[j] > 30) out.push([[m[0] * t + e[0] * ss[j], m[1] * t + e[1] * ss[j]], [m[0] * t + e[0] * ss[j + 1], m[1] * t + e[1] * ss[j + 1]]]);
      return out;
    }
    function roofFrame(RR){
      /* CAD-1209：小屋組の高さを、見積・矩計図と同じ決まりにそろえる（翔伍 12/24「B：束なしで母屋を梁に直接乗せる」を、立体でも見積と同じ数字で出すため）。
         ・小屋梁・飛び梁の天＝軒の桁の天（前は 桁の天＋60。束が見積より 30〜60 短かった）
         ・垂木の下＝軒の桁の芯の上で桁の天（DZ：屋根の高さの基準 href とのずれ。前は平屋で −10、2階建で ＋30 と、家で違っていた）
         → 束の長さ＝軒からの上がり − 母屋のせい（KOYA985 の t.L と同じ）。母屋が梁に当たる所は、当たる分だけ母屋が梁に重なって見える（＝母屋の下を欠いて乗せる所） */
      var RT = 30, TH = 60, ZBT = zb + KH, ZBK = ZBT, DZ = (zb + KH + RT + TH) - RR.href, beams = [], P0 = P[0] || [0, 0], MS = num(S.moya, 105), TSZ = num(S.tsuka, 105);   /* 母屋・棟木・束の太さ＝見積と同じ（S.moya・S.tsuka） */
      var zAt = function(f, x, y){ return RR.href + DZ + ((-f.n[0]) * x + (-f.n[1]) * y - f.c) * f.s; };
      /* CAD-985：小屋梁・飛び梁・小屋束は KOYA985（小屋伏図・見積と同じ並び）。梁は910の格子に1,820以内、束は母屋と梁の交わる所すべて */
      var KC = null; try { KC = window.KOYA985 ? KOYA985.calc() : null; } catch(e){ KC = null; } if (KC && !KC.ok) KC = null;
      var KY = null; if (!KC){ try { KY = (window.KOZO && KOZO.koya) ? KOZO.koya() : null; } catch(e){ KY = null; } }
      if (KC){ info.src.koya = "KOYA985-" + KC.src;
        /* CAD-1210：納め方「小屋梁を下げる」（KOYA985 の sage）：小屋梁・飛び梁の天を桁の天より sage 下げる。束の足は、その束の下の材の天（壁の上の束は桁の天のまま） */
        ZBK = ZBT - (+KC.sage || 0);
        KC.beams.forEach(function(b){ beam(G.koya, b.a, b.b, 105, ZBK - b.h, ZBK, COL.hari); beams.push([b.a, b.b]); cnt("koyabari"); });
        KC.tobi.forEach(function(b){ beam(G.koya, b.a, b.b, 105, ZBK - b.h, ZBK, [COL.hari, "tobi"]); cnt("tobibari"); });
        KC.tsuka.forEach(function(t){ var top = t.zs + DZ - RT - TH - MS, bot = t.on === "wall" ? ZBT : ZBK; if (t.jika || top - bot < 20) return;   /* CAD-1209：束を立てない所（短い・梁に当たる）は描かない */
          box(G.koya, t.x - TSZ / 2, t.x + TSZ / 2, t.y - TSZ / 2, t.y + TSZ / 2, bot, top, COL.tsuka2); cnt("koyazuka"); });
      } else if (KY && KY.ok && KY.beams && KY.beams.length){ info.src.koya = "KOZO";
        KY.beams.forEach(function(B){ (B.spans || []).forEach(function(q){ var a = pt(KY.axis, B.c, q.a), b = pt(KY.axis, B.c, q.b), h = q.h || 180; beam(G.koya, a, b, 105, ZBT - h, ZBT, COL.hari); beams.push([a, b]); cnt("koyabari"); }); });
      } else { info.src.koya = "rule";
        var bx0 = Math.min.apply(null, P.map(function(p){ return p[0]; })), bx1 = Math.max.apply(null, P.map(function(p){ return p[0]; })), by0 = Math.min.apply(null, P.map(function(p){ return p[1]; })), by1 = Math.max.apply(null, P.map(function(p){ return p[1]; }));
        var lxx = bx1 - bx0 >= by1 - by0, m = lxx ? [1, 0] : [0, 1];
        grid(lxx ? P0[0] : P0[1], lxx ? bx0 : by0, lxx ? bx1 : by1, 1820, 300).forEach(function(t){ clipLine(P, m, t).forEach(function(sg){ beam(G.koya, sg[0], sg[1], 105, ZBT - 180, ZBT, COL.hari); beams.push(sg); cnt("koyabari"); }); });
      }
      var onBeam = function(x, y){ for (var i = 0; i < beams.length; i++){ var a = beams[i][0], b = beams[i][1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; if (!L2) continue; var u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)); if (Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u) < 80) return true; } return false; };
      var tsukaAt = function(x, y, ztop){ if (KC || ztop - ZBT < 120 || !onBeam(x, y)) return; box(G.koya, x - TSZ / 2, x + TSZ / 2, y - TSZ / 2, y + TSZ / 2, ZBT, ztop, COL.tsuka2); cnt("koyazuka"); };   /* KOYA985 がある時は上で立てた */
      var tsukaAlong = function(a, b, ztop){ var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 100) return; for (var s0 = 0; s0 <= L + 1; s0 += 910){ var u = Math.min(1, s0 / L); tsukaAt(a[0] + dx * u, a[1] + dy * u, ztop); } };
      var taruP = num(S.taruP, 455), moyaP = num(S.moyaP, 910);
      /* CAD-987：母屋・棟木は KOYA985 の線（見積・小屋伏図と同じ）を、束の真上の継ぎ目で分けて描く */
      if (KC && window.TSUGI987){ var MJ = TSUGI987.moya(KC);
        KC.mem.forEach(function(m, i){ var dx = m.b[0] - m.a[0], dy = m.b[1] - m.a[1], L = Math.hypot(dx, dy); if (L < 30) return; var ux = dx / L, uy = dy / L, zt = m.zs + DZ - RT - TH;
          TSUGI987.split(0, L, MJ[i], 6).forEach(function(v){ beam(G.koya, [m.a[0] + ux * v[0], m.a[1] + uy * v[0]], [m.a[0] + ux * v[1], m.a[1] + uy * v[1]], MS, zt - MS, zt, COL.moya); }); cnt(m.top ? "munagi" : "moya"); });
        /* CAD-987：小屋束の振れ止め（梁間の向きに水平）と桁行筋交い（束から束へ斜め）。どちらも貫 15×90（見積・小屋伏図と同じ KOYA985.brace） */
        var tTop = function(t){ return t.zs + DZ - RT - TH - MS; }, tBot = function(t){ return t.on === "wall" ? ZBT : ZBK; }, NK = COL.nuki || 0xe8cf9f, OFF = TSZ / 2 + 7.5;
        var R987 = null; try { R987 = roof(); } catch(e){ R987 = null; }
        var BR = KOYA985.brace(KC, function(t){ return R987 ? KOYA985.lenOf(R987, t) : tTop(t) - tBot(t); });   /* 入れる所の決め方は見積と同じ（束の長さ＝見積の束の長さ） */
        BR.fure.forEach(function(f){ beam(G.koya, f.a, f.b, 15, ZBK + 150, ZBK + 240, NK, OFF); cnt("fure"); });
        BR.suji.forEach(function(q){ var dx = q.tb.x - q.ta.x, dy = q.tb.y - q.ta.y, g = Math.hypot(dx, dy); if (g < 1) return; diag(G.koya, [q.ta.x, q.ta.y], dx / g, dy / g, 0, tTop(q.ta) - 100, g, tBot(q.tb) + 100, 90, 15, OFF, NK); cnt("kgsuji"); });
      }
      /* CAD-987：火打梁 90×90（見積と同じ：外まわりの角ごとに1本）。桁の天にそろえる。入隅は家の中の側（壁の延長と次の壁の間） */
      if (window.TSUGI987) TSUGI987.hiuchi(P).forEach(function(h){ beam(G.koya, h.a, h.b, 90, zb + KH - 90, zb + KH, COL.hari); cnt("hiuchi"); });
      RR.faces.forEach(function(f){
        var P2 = f.poly.map(function(q){ return [q[0], q[1]]; }), d = [-f.n[1], f.n[0]], upv = [-f.n[0], -f.n[1]];
        /* 垂木 */
        var pj = P2.map(function(q){ return d[0] * q[0] + d[1] * q[1]; }), t0 = Math.min.apply(null, pj), t1 = Math.max.apply(null, pj), o = d[0] * P0[0] + d[1] * P0[1], ts = [t0 + 22.5, t1 - 22.5];
        for (var t = Math.ceil((t0 + 40 - o) / taruP) * taruP + o; t < t1 - 40; t += taruP) ts.push(t);
        ts.forEach(function(t){ clipLine(P2, d, t).forEach(function(sg){ var A = [sg[0][0], sg[0][1], zAt(f, sg[0][0], sg[0][1])], B = [sg[1][0], sg[1][1], zAt(f, sg[1][0], sg[1][1])]; sloped(G.koya, A, B, 45, TH, -RT, COL.taru); cnt("taruki"); }); });
        /* 母屋（桁の通りから moyaP ごと。棟の近くは棟木にまかせる） */
        var pu = P2.map(function(q){ return upv[0] * q[0] + upv[1] * q[1]; }), uMax = Math.max.apply(null, pu);
        if (!KC) for (var k = 1; f.c + k * moyaP < uMax - 200; k++){ var v = f.c + k * moyaP, zt = RR.href + DZ + k * moyaP * f.s - RT - TH;
          clipLine(P2, upv, v).forEach(function(sg){ beam(G.koya, sg[0], sg[1], MS, zt - MS, zt, COL.moya); cnt("moya"); tsukaAlong(sg[0], sg[1], zt - MS); }); }
        /* 野地板 12（合板の工程） */
        try { var tri = T.ShapeUtils.triangulateShape(P2.map(function(q){ return new T.Vector2(q[0], q[1]); }), []), pos = [];
          tri.forEach(function(t3){ t3.forEach(function(j){ var q = f.poly[j]; pos.push(q[0] * K, (zAt(f, q[0], q[1]) - 24) * K, q[1] * K); }); });
          var gg = new T.BufferGeometry(); gg.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); gg.computeVertexNormals();
          var nm = MATS.noji || (MATS.noji = new T.MeshStandardMaterial({color: COL.ply, roughness: 0.85, side: T.DoubleSide})); nm.userData.part = "noji";
          var me = new T.Mesh(gg, nm); G.noji.add(me); cnt("noji");
          if (S.danC && DK.ten === "yane"){   /* CAD-1009：屋根断熱（垂木の間）。野地の下に1枚 */
            var pos2 = []; tri.forEach(function(t3){ t3.forEach(function(j){ var q = f.poly[j]; pos2.push(q[0] * K, (zAt(f, q[0], q[1]) - 24 - Math.max(40, TH * 0.6)) * K, q[1] * K); }); });
            var g2 = new T.BufferGeometry(); g2.setAttribute("position", new T.Float32BufferAttribute(pos2, 3)); g2.computeVertexNormals();
            var dm = MATS.yane1009 || (MATS.yane1009 = new T.MeshStandardMaterial({color: danCol("danC"), roughness: 0.9, side: T.DoubleSide})); dm.userData.part = "屋根断熱";
            G.danC.add(new T.Mesh(g2, dm)); info.dan.c = true; cnt("danYane"); }
        } catch(e){}
      });
      /* 棟木・隅木・谷木 */
      (RR.lines || []).forEach(function(l){
        if ((l.k === "mune" || l.k === "mizu") && KC) return;   /* CAD-987：KOYA985 がある時は下で継ぎ目ごとに描いた */
        if (l.k === "mune" || l.k === "mizu"){ var zt = Math.max(l.a[2], l.b[2]) + DZ - RT - TH; beam(G.koya, [l.a[0], l.a[1]], [l.b[0], l.b[1]], MS, zt - MS, zt, COL.moya); cnt("munagi"); tsukaAlong([l.a[0], l.a[1]], [l.b[0], l.b[1]], zt - MS); }
        else if (l.k === "sumi" || l.k === "tani"){ sloped(G.koya, [l.a[0], l.a[1], l.a[2] + DZ], [l.b[0], l.b[1], l.b[2] + DZ], 105, 150, -RT, COL.moya); cnt(l.k === "sumi" ? "sumigi" : "tanigi"); }
      });
    }

    /* ---------- 天井下地（翔伍の決まり：野縁受け＠910・吊木＠910・野縁＠303・縁） ---------- */
    /* CAD-984（翔伍 12/08「ボードが透けて下地が見える」）：天井高＝ボードの下の面。野縁の下はボードの厚み（仕様の gbC）だけ上。
       前は野縁の下＝天井高で、ボードと同じ面に重なって透けて見えていた。部屋ごとの天井高（③で変えた部屋）にも合わせる */
    /* CAD-987（翔伍 12/08「なんで所々とぎれてる？」「周りの野縁はぐるりと最初に切れ目なく回すんだよ」）：
       天井下地は、部屋の形を壁の芯の線にそろえた輪から作る。
       ① 縁を最初に、部屋のまわりを切れ目なく一周（柱面から。長手の縁は壁いっぱい・短手は突き付け）
       ② 野縁・野縁受けは縁の内側だけに入れる（両端は縁に突き付け＝柱面−90。縁と重ならない）
       前は部屋の升目（50mm）を四角に分けて四角ごとに縁を回していたので、L字の部屋や、間仕切りの判定の延長（300）が
       食い込んだ所で、縁が途中で切れたり部屋の中に縁が出たり、野縁が途中で途切れていた */
    var WL = null;
    function wallLines(){   /* 壁の芯の線（縦横だけ）{ax:"x"＝x方向に走る（y＝c）／"y", c, a, b}。部屋を分ける線（roomsCalc）と同じ所から */
      if (WL) return WL; WL = [];
      var add = function(x1, y1, x2, y2){ var dx = x2 - x1, dy = y2 - y1;
        if (Math.abs(dy) <= 30 && Math.abs(dx) >= 100) WL.push({ax: "x", c: (y1 + y2) / 2, a: Math.min(x1, x2), b: Math.max(x1, x2)});
        else if (Math.abs(dx) <= 30 && Math.abs(dy) >= 100) WL.push({ax: "y", c: (x1 + x2) / 2, a: Math.min(y1, y2), b: Math.max(y1, y2)}); };
      P.forEach(function(p, i){ var q = P[(i + 1) % P.length]; add(p[0], p[1], q[0], q[1]); });
      try { (S.parts2D || []).forEach(function(q){ if (typeof pState === "function" && pState(q) === "remove") return; add(+q.x1, +q.y1, +q.x2, +q.y2); }); } catch(e){}
      try { if (typeof zoneWallSegs === "function") zoneWallSegs().forEach(function(q){ add(+q.x1, +q.y1, +q.x2, +q.y2); }); } catch(e){}
      return WL;
    }
    function coreLoops(r){   /* 部屋の形（壁の芯の線）：[[x,y]…] の輪（中を左に見て回る）の配列 */
      var NX = RM.NX, st = RM.st, R = 2, i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1;
      r.cells.forEach(function(c){ var i = c % NX, j = (c - i) / NX; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; });
      if (i1 < 0) return [];
      var off = R + 1, W = i1 - i0 + 1 + 2 * off, H = j1 - j0 + 1 + 2 * off, m = new Uint8Array(W * H);
      r.cells.forEach(function(c){ var i = c % NX, j = (c - i) / NX; m[(j - j0 + off) * W + (i - i0 + off)] = 1; });
      /* 判定のくせ（2升＝100mmくらいの出っ張り・へこみ）を消す：開いてから閉じる（5升の四角） */
      var mor = function(a, mx){ var t = new Uint8Array(W * H), o = new Uint8Array(W * H), x, y, k, e;
        for (y = 0; y < H; y++) for (x = 0; x < W; x++){ var v = mx ? 0 : 1; for (k = -R; k <= R; k++){ e = (x + k < 0 || x + k >= W) ? 0 : a[y * W + x + k]; if (mx ? e : !e){ v = mx ? 1 : 0; break; } } t[y * W + x] = v; }
        for (y = 0; y < H; y++) for (x = 0; x < W; x++){ var v2 = mx ? 0 : 1; for (k = -R; k <= R; k++){ e = (y + k < 0 || y + k >= H) ? 0 : t[(y + k) * W + x]; if (mx ? e : !e){ v2 = mx ? 1 : 0; break; } } o[y * W + x] = v2; }
        return o; };
      m = mor(mor(mor(mor(m, false), true), true), false);
      var inM = function(x, y){ return x >= 0 && y >= 0 && x < W && y < H && m[y * W + x] === 1; };
      /* 升目の外の辺（中を左に見る向き） */
      var E = {}, used = {}, keys = [], X = function(x){ return RM.b.x0 + (x - off + i0) * st; }, Y = function(y){ return RM.b.y0 + (y - off + j0) * st; };
      var add = function(a, b2, c, d){ var k = a + "," + b2; (E[k] = E[k] || []).push([c, d]); keys.push(k); };
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++){ if (!inM(x, y)) continue;
        if (!inM(x, y - 1)) add(x, y, x + 1, y); if (!inM(x + 1, y)) add(x + 1, y, x + 1, y + 1);
        if (!inM(x, y + 1)) add(x + 1, y + 1, x, y + 1); if (!inM(x - 1, y)) add(x, y + 1, x, y); }
      var out = [], WLs = wallLines();
      keys.forEach(function(k0){
        if (!E[k0] || !E[k0].length) return;
        var p0 = k0.split(",").map(Number), cur = p0, dir = null, pts0 = [];
        for (var guard = 0; guard < 100000; guard++){
          var k = cur[0] + "," + cur[1], L = E[k]; if (!L || !L.length) break;
          var pick = 0;
          if (L.length > 1 && dir){ var best = -9; L.forEach(function(q, ii){ var ux = q[0] - cur[0], uy = q[1] - cur[1], cr = dir[0] * uy - dir[1] * ux, sc = cr > 0 ? 2 : cr === 0 ? 1 : 0; if (sc > best){ best = sc; pick = ii; } }); }
          var nx = L.splice(pick, 1)[0], nd = [nx[0] - cur[0], nx[1] - cur[1]];
          if (!dir || nd[0] !== dir[0] || nd[1] !== dir[1]) pts0.push(cur);
          dir = nd; cur = nx; if (cur[0] === p0[0] && cur[1] === p0[1]) break;
        }
        /* 角だけ残す（始点が辺の途中の時など、まっすぐ並んだ点を外す） */
        pts0 = pts0.filter(function(p, i){ var a = pts0[(i - 1 + pts0.length) % pts0.length], b2 = pts0[(i + 1) % pts0.length]; return (p[0] - a[0]) * (b2[1] - p[1]) - (p[1] - a[1]) * (b2[0] - p[0]) !== 0; });
        if (pts0.length < 4) return;
        var V = pts0.map(function(p){ return [X(p[0]), Y(p[1])]; }), n = V.length;
        /* 辺ごとに壁の芯へ寄せる（間仕切りは升目が芯から35〜85内側、外壁は±25） */
        var sc = V.map(function(p, i){ var q = V[(i + 1) % n], hx = Math.abs(q[1] - p[1]) < 0.5, ux = Math.sign(q[0] - p[0]), uy = Math.sign(q[1] - p[1]);
          var c = hx ? p[1] : p[0], so = hx ? -ux : uy, t0 = hx ? Math.min(p[0], q[0]) : Math.min(p[1], q[1]), t1 = hx ? Math.max(p[0], q[0]) : Math.max(p[1], q[1]), need = Math.min(100, (t1 - t0) / 2), bd = 1e9, bc = c;
          /* so＝外向き（中を左に見て回るので、x方向の辺の外は −ux・y方向の辺の外は +uy の向き） */
          WLs.forEach(function(w){ if ((w.ax === "x") !== hx) return; var ov = Math.min(t1, w.b + 300) - Math.max(t0, w.a - 300); if (ov < need) return;
            var dd = (w.c - c) * so; if (dd < -40 || dd > 130) return; if (Math.abs(dd) < bd){ bd = Math.abs(dd); bc = w.c; } });
          return {h: hx, c: bc}; });
        var Q = V.map(function(p, i){ var e0 = sc[(i - 1 + n) % n], e1 = sc[i]; return e1.h ? [e0.c, e1.c] : [e1.c, e0.c]; });
        /* 寄せて長さ0になった辺・まっすぐ並んだ点を外す */
        for (var pass = 0; pass < 8; pass++){ var Q2 = [];
          Q.forEach(function(p){ var l = Q2[Q2.length - 1]; if (!l || Math.abs(l[0] - p[0]) > 0.5 || Math.abs(l[1] - p[1]) > 0.5) Q2.push(p); });
          while (Q2.length > 1 && Math.abs(Q2[0][0] - Q2[Q2.length - 1][0]) <= 0.5 && Math.abs(Q2[0][1] - Q2[Q2.length - 1][1]) <= 0.5) Q2.pop();
          var Q3 = Q2.filter(function(p, i){ var a = Q2[(i - 1 + Q2.length) % Q2.length], b2 = Q2[(i + 1) % Q2.length]; return Math.abs((p[0] - a[0]) * (b2[1] - p[1]) - (p[1] - a[1]) * (b2[0] - p[0])) > 1; });
          var same = Q3.length === Q.length; Q = Q3; if (same) break; }
        if (Q.length >= 4) out.push(Q);
      });
      return out;
    }
    function cutAt(L, alongX, k){   /* 輪 L の中を通る、線（alongX なら y＝k）の区間 [[a,b]…] */
      var xs = []; L.forEach(function(Q){ Q.forEach(function(p, i){ var q = Q[(i + 1) % Q.length];
        if (alongX){ if (Math.abs(p[0] - q[0]) < 0.5 && Math.min(p[1], q[1]) <= k && k < Math.max(p[1], q[1])) xs.push(p[0]); }
        else if (Math.abs(p[1] - q[1]) < 0.5 && Math.min(p[0], q[0]) <= k && k < Math.max(p[0], q[0])) xs.push(p[1]); }); });
      xs.sort(function(a, b){ return a - b; }); var o = []; for (var i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 1) o.push([xs[i], xs[i + 1]]); return o;
    }
    function isect(A, B){ var o = []; A.forEach(function(a){ B.forEach(function(b){ var lo = Math.max(a[0], b[0]), hi = Math.min(a[1], b[1]); if (hi > lo) o.push([lo, hi]); }); }); return o; }
    /* 縁の内側に入る区間：材の芯 k から両側 hw＋97.5（柱面52.5＋縁45）が部屋の中にある所。両端は縁の内側の面（芯から97.5）まで */
    function inner(L, alongX, k, hw){ var d = 97.5 + hw; return isect(isect(cutAt(L, alongX, k - d + 0.01), cutAt(L, alongX, k + 0.01)), cutAt(L, alongX, k + d - 0.01)).map(function(s){ return [s[0] + 97.5, s[1] - 97.5]; }); }
    function ceilNew(r){
      var L = coreLoops(r); if (!L.length) return false;
      var ch = chOfR(r), O2 = P[0] || [0, 0], x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      L.forEach(function(Q){ Q.forEach(function(p){ if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }); });
      var lx = x1 - x0 >= y1 - y0, oA = lx ? O2[1] : O2[0], oB = lx ? O2[0] : O2[1];
      /* ① 縁：部屋のまわりを一周（柱面52.5から幅45。角は長手の縁が通し、短手の縁が突き付け） */
      L.forEach(function(Q){ var n = Q.length, U = Q.map(function(p, i){ var q = Q[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; });
        var N = U.map(function(u){ return [-u[1], u[0]]; });
        var C = Q.map(function(p, i){ var a = N[(i - 1 + n) % n], b2 = N[i]; return [p[0] + 75 * (a[0] + b2[0]), p[1] + 75 * (a[1] + b2[1])]; });
        Q.forEach(function(p, i){ var u = U[i], hx = Math.abs(u[1]) < 0.5, own = hx === lx, e = own ? 22.5 : -22.5, A = C[i], B = C[(i + 1) % n];
          var s = [A[0] - u[0] * e, A[1] - u[1] * e], t = [B[0] + u[0] * e, B[1] + u[1] * e];
          if ((t[0] - s[0]) * u[0] + (t[1] - s[1]) * u[1] < 30) return;
          if (hx) box(G.ten, Math.min(s[0], t[0]), Math.max(s[0], t[0]), s[1] - 22.5, s[1] + 22.5, ch, ch + 40, COL.tuke);
          else box(G.ten, s[0] - 22.5, s[0] + 22.5, Math.min(s[1], t[1]), Math.max(s[1], t[1]), ch, ch + 40, COL.tuke);
          cnt("fuchi"); }); });
      /* ② 野縁受け（長手）＠910・吊木＠910 */
      grid(oA, lx ? y0 : x0, lx ? y1 : x1, 910, 0).forEach(function(kk){ inner(L, lx, kk, 22.5).forEach(function(s){ var lo = s[0], hi = s[1]; if (hi - lo < 300) return;
        beam(G.ten, lx ? [lo, kk] : [kk, lo], lx ? [hi, kk] : [kk, hi], 45, ch + 40, ch + 80, COL.tuke);
        grid(oB, lo, hi, 910, 150).forEach(function(t){ var x = lx ? t : kk, y = lx ? kk : t; box(G.ten, x - 20, x + 20, y - 22, y + 22, ch + 80, zb, COL.tsuri); }); }); });
      /* ③ 野縁（短手）＠303：縁の内側だけ */
      grid(oB, lx ? x0 : y0, lx ? x1 : y1, 910 / 3, 0).forEach(function(kk){ inner(L, !lx, kk, 22.5).forEach(function(s){ var lo = s[0], hi = s[1]; if (hi - lo < 200) return; beam(G.ten, lx ? [kk, lo] : [lo, kk], lx ? [kk, hi] : [hi, kk], 45, ch, ch + 40, COL.ten); }); });
      return true;
    }
    if (RM){ var O2 = P[0] || [0, 0];
      RM.rooms.forEach(function(r){
        var okN = false; try { okN = ceilNew(r); } catch(e){ okN = false; try { console.warn("[CAD-987]", e); } catch(x){} }
        if (okN) return;
        var ch = chOfR(r);
        var b = bb(r), lx = b.x1 - b.x0 >= b.y1 - b.y0, oA = lx ? O2[1] : O2[0], oB = lx ? O2[0] : O2[1], B0 = lx ? b.y0 : b.x0, B1 = lx ? b.y1 : b.x1;
        grid(oA, B0, B1, 910, 120).forEach(function(kk){ spans(r, lx, kk).forEach(function(s){ var lo = s[0] + 120, hi = s[1] - 120; if (hi - lo < 300) return;
          beam(G.ten, lx ? [lo, kk] : [kk, lo], lx ? [hi, kk] : [kk, hi], 45, ch + 40, ch + 80, COL.tuke);
          grid(oB, lo, hi, 910, 150).forEach(function(t){ var x = lx ? t : kk, y = lx ? kk : t; box(G.ten, x - 20, x + 20, y - 22, y + 22, ch + 80, zb, COL.tsuri); }); }); });
        grid(oB, lx ? b.x0 : b.y0, lx ? b.x1 : b.y1, 910 / 3, 100).forEach(function(kk){ spans(r, !lx, kk).forEach(function(s){ var lo = s[0] + 75, hi = s[1] - 75; if (hi - lo < 200) return; beam(G.ten, lx ? [kk, lo] : [lo, kk], lx ? [kk, hi] : [hi, kk], 45, ch, ch + 40, COL.ten); }); });
        rects(r).forEach(function(q){ var i0 = 52.5, X0 = q[0] + i0, X1 = q[1] - i0, Y0 = q[2] + i0, Y1 = q[3] - i0; if (X1 - X0 < 200 || Y1 - Y0 < 200) return;
          box(G.ten, X0, X1, Y0, Y0 + 45, ch, ch + 40, COL.tuke); box(G.ten, X0, X1, Y1 - 45, Y1, ch, ch + 40, COL.tuke); box(G.ten, X0, X0 + 45, Y0 + 45, Y1 - 45, ch, ch + 40, COL.tuke); box(G.ten, X1 - 45, X1, Y0 + 45, Y1 - 45, ch, ch + 40, COL.tuke); });
      });
    }

    /* 同じ色の部材を1つにまとめて描く（CAD-977 と同じ。数千本→色の数だけ） */
    Object.keys(G).forEach(function(k){ pack(T, G[k], UG); G[k].traverse(function(o){ if (o.isMesh){ o.castShadow = !o.material.transparent; o.receiveShadow = true; } }); });
    if (LOG) info.log = LOG;
    G.info = info; G.mats = MATS; G.geo = UG;
    return G;
  }
  function pack(T, g, UG){
    var by = {};
    g.children.slice().forEach(function(m){ if (m.isMesh && !m.isInstancedMesh && m.geometry === UG){ var k = m.material.uuid; (by[k] = by[k] || []).push(m); } });
    Object.keys(by).forEach(function(k){
      var a = by[k]; if (a.length < 2) return;
      var im = new T.InstancedMesh(UG, a[0].material, a.length);
      a.forEach(function(m, j){ m.updateMatrix(); im.setMatrixAt(j, m.matrix); g.remove(m); });
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere && im.computeBoundingSphere(); im.frustumCulled = false; g.add(im);
    });
  }
  function dispose(G){ if (!G) return; try { Object.keys(G.mats || {}).forEach(function(k){ G.mats[k].dispose(); }); } catch(e){} try { if (G.geo) G.geo.dispose(); } catch(e){}
    ["kiso", "yuka", "hone", "ten", "koya", "dan", "danC", "ply", "noji", "sash"].forEach(function(k){ var g = G[k]; if (g) g.traverse(function(o){ if (o.geometry && o.geometry !== G.geo) try { o.geometry.dispose(); } catch(e){} }); }); }
  window.KT980 = {STEPS: STEPS, build: build, dispose: dispose};
})();
