  /* ===== 6. 入口（スイッチが「入」の時だけ ⋯ に出す） ===== */
  var NOTE_ON = "切のままなら、今までと同じです。入にすると、下に「新しい立体を見る」が出ます（中を歩けます）。";
  function menu(){
    try {
      var mm = document.querySelector("details.mo .mm"), b = document.getElementById("rittaiMenu"), nt = document.getElementById("walk2Note"), on = sw();
      if (!on){ if (b) b.remove(); if (nt && noteOrg !== null && nt.textContent === NOTE_ON) nt.textContent = noteOrg; return; }
      if (!mm) return;
      if (nt && nt.textContent !== NOTE_ON){ if (noteOrg === null) noteOrg = nt.textContent; nt.textContent = NOTE_ON; }
      if (b) return;
      b = document.createElement("button"); b.type = "button"; b.id = "rittaiMenu"; b.textContent = "新しい立体を見る（歩ける）";
      b.onclick = function(){ open(); };
      if (nt && nt.parentNode === mm) mm.insertBefore(b, nt.nextSibling); else mm.appendChild(b);
    } catch(e){}
  }
  window.addEventListener("walk2-switch", function(e){ setTimeout(menu, 0); if (e && e.detail && !e.detail.on) close(); });
  window.addEventListener("mado-change", function(){
    if (!(V && V.open && R)) return;
    clearTimeout(tmSync);
    tmSync = setTimeout(function(){ try { var r = sync(); if (r.ok && !r.empty){ afterSync(); say(""); } else if (r.empty){ fp = null; chips(); say("まだ外枠がありません。①描く で外枠をなぞってください。"); } ask(); } catch(e){ warn("直した所の差し替え", e); } }, 60);
  });
  window.addEventListener("resize", function(){ if (V && V.open && R){ resize(); ask(); } });
  setInterval(menu, 1500); menu();
  function here(){ return fp ? { x: Math.round(fp.x / K), y: Math.round(fp.z / K), room: fpRoom, yaw: fp.yaw * 180 / Math.PI, node: hereNode, view: VIEW, lv: MODEL ? lvOf(MODEL, fp.x / K, fp.z / K) : 0, eye: Math.round(fp.y / K + LVY), fi: MODEL ? MODEL.fi || 0 : 0, stair: (ONST && MODEL && ONST.M === MODEL) ? { id: ONST.s.id, i: ONST.i, n: ONST.s.n, dn: ONST.s.dn ? 1 : 0 } : null } : null; }   /* fi＝見ている階、stair＝階段の上にいる時の段（Fable 699） */

  var SWC839 = Object.create(null);   /* CAD-839：見本の絵の控え */
  /* CAD-841：付け柱の本数（見積用）。聚楽・珪藻土が無い時は数えない（重い計算をしない） */
  function tsukeAny841(){ try { if (S.tsuke841 === false) return false; if ((S.rfWallMat === "diato" || S.rfWallMat === "juraku") && !(S.mode === "zo" && S.cloth === false)) return true;
    if ((S.fx || []).some(function(f){ return f && f.k === "accent" && f.pat === "cat" && f.cat && f.cat.g === "塗り壁" && (f.cat.k841 === "diato" || f.cat.k841 === "juraku"); })) return true;
    return /"wm":"(diato|juraku)"/.test(JSON.stringify([S.roomFin || null, S.roomRecs || null])); } catch(e){ return false; } }
  function tsukeCount841(){
    if (!tsukeAny841()) return 0; var m = mado(); if (!m) return 0; var rd = m.read(); if (!rd || !rd.ok || rd.empty) return 0;
    var M = model(rd), n = 0;
    M.units.forEach(function(u){ if (u.kind !== "wall" || !u.d || u.d.ghost) return; var d = u.d, ops = (d.ops || []).concat(d.xop || []).filter(function(o){ return !o.gone; }).map(function(o){ return { s0: o.c0, s1: o.c1 }; });
      [d.sp, d.sm].forEach(function(sg){ (sg || []).forEach(function(g){ if (g.tk && g.ch > 0) n += tsukePos841(g, ops).length; }); }); });
    return n;
  }
  window.RITTAI = {
    kaidaka: function(){ return kaiH1208(); },   /* CAD-1208：歩く立体の階の高さ（見回りが読む） */
    tatamiCells: function(nx, ny){ try { return tatamiCells(nx, ny).map(function(m){ return m.slice(); }); } catch(e){ return null; } },   /* CAD-901：畳の割り付け（半畳のます目の [左,上,右,下]）。平面図も同じ形で描けるように */
    peers: function(list){ try { return peers843(list); } catch(e){ return -1; } },   /* CAD-843 */
    myMark: function(){ return MARKO && MARKP ? MARKP.slice() : null; },
    mySel: function(){ return SEL910 ? SEL910.list + "|" + SEL910.id : (SQ && SQ.mv && SQ.mv.id != null) ? String(SQ.mv.list || "") + "|" + SQ.mv.id : null; },   /* CAD-910：自分が触っている窓・物（"list|id"。動かしている最中の物も）。一緒に歩く相手に知らせる */
    select: function(hit){ try { markAt(null); return hit ? selSet910(hit) : false; } catch(e){ warn("触った物を囲めませんでした", e); return false; } },   /* CAD-910：触った窓・物（触った所の知らせ）を、自分の色の枠で囲む。null で外す（RITTAI.mark を使った時も外れる） */
    selState: function(){ return selState910(); },   /* 検査用（CAD-910） */
    loupe: function(cx, cy){ try { if (cx == null) lpHide911(); else lpShow911(+cx, +cy); } catch(e){} return !!(LP911 && LP911.on); },   /* CAD-911：虫眼鏡（画面の点。null で消す）。並びから引っぱって置く時に、つなぐ側が呼ぶ */
    loupeState: function(){ var L = LP911; return L ? { on: L.on, x: L.x, y: L.y, n: L.n, tf: L.node.style.transform } : { on: false, n: 0 }; },   /* 検査用（CAD-911） */
    myCol: function(c, n){ if (arguments.length){ MYCOL869 = c ? { c: c, n: n || "" } : null; } return MYCOL869; },   /* CAD-869：一緒に歩く間の自分の色（印の色）。null で青に戻す */   /* CAD-847：自分の青い印（相手に見せる指さし） */
    me: function(){ if (!fp || !V || !V.open) return null; return { x: fp.x / K, y: fp.z / K, h: fp.y / K, yaw: fp.yaw, p: fp.p }; },
    follow: function(id){ if (arguments.length){ if (!id) folStop1068("off"); else if (PEER843[id] && V && V.open){ FOL1068 = id; TW = null; try { ringHide(); } catch(e){} var q = PEER843[id]; if (q.obj) peerPut869(q); kick(); } } return FOL1068; },   /* CAD-1068：相手の見ている所についていく（null でやめる） */
    tsuke841: function(){ try { return tsukeCount841(); } catch(e){ return 0; } },
    koutei: function(n){ return n == null ? STEP980 : step980(n); },   /* CAD-980：工程のつまみ（1基礎〜8クロス）。step は土間の下がりで使っている */
    ktTap: function(cx, cy){ return kt980Tap(cx, cy); }, rrTap: function(cx, cy){ return rrTap980(cx, cy); }, roofTap: function(cx, cy){ return roofTap980(cx, cy); }, ktSheet: function(k, a){ ktSheet980(k, a); return !!(V && V.ktSh && V.ktSh.style.display !== "none"); },
    kt980: function(){ var G = SK980 && SK980.G; return G ? { info: G.info, shown: STEP980 < 8 && SK980.root.visible, vis: { kiso: G.kiso.visible, koya: G.koya.visible, noji: G.noji.visible, hone: G.hone.visible, ten: G.ten.visible, dan: G.dan.visible, ply: G.ply.visible, sash: G.sash.visible } } : null; },
    roof973: function(){ OUTSIG = ""; try { outBuild(); outVis(); } catch(e){ warn("屋根を作れませんでした", e); } ask(); return !!OUTG; },   /* CAD-973：屋根を作り直す（Opus） */
    v: VER, stage: STAGE,
    /* CAD-791（Fable 11/29 の渡し方のまま）：平面図が立体と同じ床の絵を使うための口。立体の動きは変えない。mm＝絵1枚が実物で何mm四方か */
    floorTex: function(fk){ var k = FLOORS[fk] || FLOORS.floorFin, d = k[0] && TEXDEF[k[0]]; if (!d) return null;
      var c = document.createElement("canvas"); c.width = c.height = d[0];
      d[2](c.getContext("2d"), d[0], rng(d[3] || (d[0] * 31 + k[0].length * 977 + k[0].charCodeAt(0) * 13)));
      var ph = TEXIMG[k[0]]; if (ph && ph.img && ph.full){ c.width = c.height = 512; if (imgDraw945(c, k[0])) return { canvas: c, mm: ph.m * 1000, name: k[0], ph: 1 }; }   /* CAD-1157：写真の床は平面図も同じ写真 */
      return { canvas: c, mm: d[1] * 1000, name: k[0], wait: (ph && ph.full && !ph.img) ? 1 : 0 /* CAD-1162：写真がまだ読めていない（床の1画面の見本は、読めたら作り直す） */ }; },
    /* CAD-839：材料の見本の絵（立体と同じ絵×同じ色）。仕上げを選ぶボタンに付ける。px＝見本の大きさ。だいたい 60cm 四方を見せる */
    /* CAD-839：カタログの商品の見本（立体と同じ柄を、その商品の色にしたもの）。tx＝柄（wtRelief など）、hx＝"#rrggbb" */
    swatchTx: function(tx, hx, px){ px = px || 96; tx = ({ grainV: "wtPanel", tileS: "wtStone" })[tx] || tx || "cloth"; var d = TEXDEF[tx]; if (!d || !/^#[0-9a-f]{6}$/i.test(hx || "")) return null;
      var key = tx + "|" + hx + "|" + px; SWC839[key] = SWC839[key] || (function(){
        var sc = document.createElement("canvas"); sc.width = sc.height = d[0]; d[2](sc.getContext("2d"), d[0], rng(d[3] || (d[0] * 31 + tx.length * 977 + tx.charCodeAt(0) * 13)));
        var c = document.createElement("canvas"); c.width = c.height = px; var g = c.getContext("2d"), f0 = Math.min(1, .6 / d[1]); g.drawImage(sc, 0, 0, d[0] * f0, d[0] * f0, 0, 0, px, px);
        var id = g.getImageData(0, 0, px, px), q = id.data, n = q.length / 4, sum = 0, i; for (i = 0; i < q.length; i += 4) sum += .299 * q[i] + .587 * q[i + 1] + .114 * q[i + 2];
        var mean = Math.max(1, sum / n), cr = parseInt(hx.slice(1, 3), 16), cg = parseInt(hx.slice(3, 5), 16), cb = parseInt(hx.slice(5, 7), 16);
        for (i = 0; i < q.length; i += 4){ var f = (.299 * q[i] + .587 * q[i + 1] + .114 * q[i + 2]) / mean; f = 1 + (f - 1) * .8; q[i] = Math.min(255, cr * f); q[i + 1] = Math.min(255, cg * f); q[i + 2] = Math.min(255, cb * f); }
        g.putImageData(id, 0, 0); return c.toDataURL("image/jpeg", .85); })();
      return SWC839[key]; },
    swatch: function(mk, px){ px = px || 144; var k = SOLID[mk]; if (!k) return null;
      var c = document.createElement("canvas"); c.width = c.height = px; var g = c.getContext("2d"), hx = "#" + ("000000" + k[0].toString(16)).slice(-6), d = k[2] && TEXDEF[k[2]];
      if (d){ var sc = document.createElement("canvas"); sc.width = sc.height = d[0]; d[2](sc.getContext("2d"), d[0], rng(d[3] || (d[0] * 31 + k[2].length * 977 + k[2].charCodeAt(0) * 13)));
        var f = Math.min(1, .6 / d[1]), sw = d[0] * f; g.drawImage(sc, 0, 0, sw, sw, 0, 0, px, px);
        if (hx !== "#ffffff"){ g.globalCompositeOperation = "multiply"; g.fillStyle = hx; g.fillRect(0, 0, px, px); g.globalCompositeOperation = "source-over"; } }
      else { g.fillStyle = hx; g.fillRect(0, 0, px, px); }
      return c.toDataURL("image/jpeg", .85); },
    ksm1151: function(){ return MODEL ? { L: MODEL.ksmL || 0, fi: MODEL.fi || 0 } : null; },   /* CAD-1151：吹き抜けの壁のまわりの長さ（mm。胴見切りの見積） */
    ready: function(){ return !!mado(); },
    open: open, close: close, isOpen: function(){ return !!(V && V.open); },
    sync: function(){ var r = sync(); if (r.ok && V && V.open){ if (!r.empty) afterSync(); renderNow(); } return r; },
    plan: plan, check: check, stats: stats, pick: pick, bench: function(){ var b = bench(); if (b) renderNow(); return b; },
    quality: function(q){ return q ? setQual(q, true) : QUAL; },
    rooms: function(){ return MODEL ? MODEL.rooms.map(function(r){ return { id: r.id, name: r.name, fk: r.fk, fr: r.fr || 0 }; }) : []; },   /* fr＝板の向き（1＝南北に流す・0＝東西。Fable 693） */
    stand: function(id){ if (!MODEL) return null; jumpRoom(id); renderNow(); return fp ? { x: fp.x / K, y: fp.z / K, room: fpRoom } : null; },
    cam: function(o){ if (!fp) return null; o = o || {}; if (fin(o.x)) fp.x = o.x * K; if (fin(o.y)) fp.z = o.y * K; if (fin(o.h)) fp.y = o.h * K; if (fin(o.yaw)) fp.yaw = o.yaw * Math.PI / 180; if (fin(o.pitch)) fp.p = o.pitch * Math.PI / 180; if (fin(o.fov)){ fp.fov = o.fov; fovUser = true; FOVT = o.fov; } if (fin(o.x) || fin(o.y)){ ONST = null; if (TW && TW.st){ TW = null; ringHide(); } onMove(); kick(); } renderNow(); return { x: fp.x / K, y: fp.z / K, h: fp.y / K, yaw: fp.yaw * 180 / Math.PI, pitch: fp.p * 180 / Math.PI, fov: fp.fov }; },
    ghost: function(on){ if (!T) return null; var g = mat("ghost"); if (typeof on === "boolean"){ g.visible = on; labels(); renderNow(); } return g.visible; },
    /* 段階4（歩く）で足した入口 */
    here: here,
    box: boxOf,   /* 検査用（CAD-668）：部品の外形 */
    steps: function(key){ var u = MODEL ? MODEL.units.filter(function(q){ return q.key === key; })[0] : null, st = u && u.d && u.d.st; return st ? JSON.parse(JSON.stringify(st)) : null; },   /* 検査用（Fable 695）：階段の段の形 */
    stairs: function(){   /* 階段ごとの「立つ場所」（Fable 697）。foot＝階段の下の階で、上り口の手前（階段を向く）。top＝上の階で、下り口の先（進む向き）。そのまま RITTAI.cam() に渡せる。below＝1 は、下の階の階段（この階では下りていく段） */
      if (!MODEL) return [];
      var yawOf = function(nx, ny){ return Math.round(Math.atan2(nx, -ny) * 1800 / Math.PI) / 10; };
      return MODEL.units.filter(function(u){ return u.kind === "thing" && u.d && u.d.st && u.d.k === "stair"; }).map(function(u){
        var st = u.d.st, f = st.tr[0].slice(1), l = st.tr[st.tr.length - 1], lp = l.slice(1), ex = l[0];
        var nrm = function(a, b, P){ var gx = 0, gy = 0, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L; P.forEach(function(p){ gx += p[0] / P.length; gy += p[1] / P.length; }); if (((a[0] + b[0]) / 2 - gx) * nx + ((a[1] + b[1]) / 2 - gy) * ny < 0){ nx = -nx; ny = -ny; } return [nx, ny]; };   /* その辺の、段の外への向き */
        var n0 = nrm(f[0], f[1], f), e0 = lp[ex], e1 = lp[(ex + 1) % lp.length], n1 = nrm(e0, e1, lp);
        return { id: u.d.sid || u.d.id, key: u.key, below: u.d.dn ? 1 : 0, kh: st.kh, hand: (u.d.hr || []).map(function(h){ return h.slice(0, 4); }), guard: (u.d.gr || []).map(function(g){ return g.slice(); }),   /* hand＝階段の手すりの線、guard＝落下防止の手すりの線（検査用） */
          mark: (function(){ var m = (MODEL.smark || []).filter(function(q){ return q.key === u.key; })[0]; return m ? { x: m.x, y: m.y, up: m.up, label: m.label } : null; })(),   /* mark＝タップする印（Fable 699。行き先の階が無い時は null） */
          foot: { x: Math.round((f[0][0] + f[1][0]) / 2 + n0[0] * 600), y: Math.round((f[0][1] + f[1][1]) / 2 + n0[1] * 600), yaw: yawOf(-n0[0], -n0[1]) },
          top: (function(){ var t0 = { x: Math.round((e0[0] + e1[0]) / 2 + n1[0] * 600), y: Math.round((e0[1] + e1[1]) / 2 + n1[1] * 600), yaw: yawOf(n1[0], n1[1]) }, q = u.d.dn ? stairStand(MODEL, (e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2, n1[0], n1[1]) : null; if (q){ t0.x = Math.round(q.x); t0.y = Math.round(q.y); if (q.yaw !== null) t0.yaw = Math.round((((q.yaw + 3.141593) % 6.283185 + 6.283185) % 6.283185 - 3.141593) * 1800 / Math.PI) / 10; } return t0; })() };   /* 上の階（下りていく段）では、壁から離れた所に立ち、前が詰まる時は広い方を向く（Fable 699） */
      });
    },
    nodes: function(){ return NODES.map(function(n, i){ return { i: i, x: n.x, y: n.y, room: n.room, kind: n.kind, pair: n.pair, lv: n.lv || 0 }; }); },
    go: function(i){ return walkTo(i); },
    /* 歩いて階段を上る・下りる（Fable 699） */
    climb: function(id){ if (!MODEL) return false; var m = (MODEL.smark || []).filter(function(q){ return id == null || q.id === id || q.key === id || q.key === "t:" + id; })[0]; return m ? stairWalk(m) : false; },   /* 階段の印をタップしたのと同じ（id＝階段の名札か部品の名前。省くと最初の階段）。行き先の階が無い時は false */
    move: function(dx, dy){ if (!fp || !MODEL || VIEW !== "eye" || POSE) return null; if (TW){ TW = null; ringHide(); } tryMove(+dx || 0, +dy || 0); onMove(); renderNow(); return here(); },   /* 検査用：スティックで (dx, dy) mm 動かしたのと同じ */
    floorFn: function(fn){ FLFN = typeof fn === "function" ? fn : null; return true; },
    floor: function(i){ if (!MODEL || !V || !V.open) return false; if ((MODEL.fi || 0) === i) return true; var ok = floorGo(i); if (ok) try { flBar940(); } catch(e){} return ok; },   /* CAD-1067：階を替える（階のボタンと同じ）。一緒に歩くで相手の所へ行く時に使う */
    /* Fable 700：段数の決まり・戸の警告・画面の向き。どれも、立体を開いていなくても使える（viewAxes だけは立体を開いている時） */
    stairCount: function(o, kh){ try { var A3 = window.__st306; if (!A3 || !o) return null; var H = (fin(+kh) && +kh > 1500) ? +kh : (fin(+o.kh) && +o.kh > 1500) ? +o.kh : 0; if (!H) return null; var p = stairPlan(A3.partsOf(o), H); return { n: p.n, treads: p.treads, riser: p.riser, div: p.div, parts: p.parts.map(function(q){ return q.t === "s" ? { t: "s", n: q.n, td: q.td } : { t: "m", kind: q.kind, dir: q.dir }; }) };   /* 数字は丸めない（平面図・見積がこの数字で線を引くので、丸めると箱の長さが 0.2mm 合わなくなる。CAD-751 の同じ決まりの計算と1文字も同じ結果） */ } catch(e){ return null; } },   /* 段数（蹴上げが 200 に一番近くなる数）と、直の所の割り方。o＝階段の記録、kh＝階の高さ */
    doorWarn: function(rd){ try { return doorWarnList(rd || (mado() ? mado().read() : null)); } catch(e){ return []; } },   /* 開けた先に床が無い戸の一覧 [{id, wall, why:"void", side, fix, msg}]。rd を省くと今の階 */
    rect: function(opt, cb){ if (!opt){ sqEnd("cancel"); return false; } try { return sqStart(opt, cb); } catch(e){ warn("範囲を決める道具を始められませんでした", e); SQ = null; return false; } },   /* 新しい範囲を、指で引っ張って決める（Fable 701）。cb(四角, わけ)。わけ＝"ok"／"cancel"／"close"／"gone"。記録は書かない */
    adjust: function(opt, cb){ if (!opt){ sqEnd("cancel"); return false; } try { return sqMoveStart(opt, cb); } catch(e){ warn("動かす道具を始められませんでした", e); SQ = null; return false; } },   /* 置いてある物を、同じ手つきで動かす。opt＝{ list, id, name }。cb(動かした先（触った所の知らせと同じ形＋du・dz・dx・dy）, わけ) */
    rectState: function(){ return sqState(); },   /* 今の様子（検査・つなぐ側用） */
    adjustDims: function(opt){ return sqMoveDims(opt); },   /* 道具を開かずに、その物の寸法の札だけ [{ label, v, axis, side, hz, ss }]（帯に同じ数字を出す時用）。だめなら null */
    viewAxes: function(h){   /* 画面の右・奥が、家のどの向きか。壁の物：right＝画面の右が壁の u の増える向きなら +1。床・天井の物：right・away＝東西南北の一番近い向き（mm の単位ベクトル） */
      if (!fp || !MODEL || !V || !V.open) return null;
      var fx, fy; if (VIEW === "top" && TV){ fx = -Math.sin(TV.yaw); fy = -Math.cos(TV.yaw); } else { fx = Math.sin(fp.yaw); fy = -Math.cos(fp.yaw); }
      var rx = -fy, ry = fx, snap = function(x, y){ return Math.abs(x) >= Math.abs(y) ? [x >= 0 ? 1 : -1, 0] : [0, y >= 0 ? 1 : -1]; }, o = { right: snap(rx, ry), away: snap(fx, fy), wall: null, u: 0 };
      var wid = h && (h.wall || null), wu = wid ? wallD(wid) : null;
      if (!wu && h && h.kind === "sash" && h.id){ MODEL.units.forEach(function(u){ if (!wu && u.kind === "door" && u.d && u.d.id === h.id) wu = u.d; }); }
      if (wu && fin(wu.ux) && fin(wu.uy)){ o.wall = wid || null; o.u = (rx * wu.ux + ry * wu.uy) >= 0 ? 1 : -1; }
      return o;
    },   /* 階を替える時に呼ぶ関数を差し替える（渡さなければ window.flSwitch）。fn(階の番号) が false を返したら、替えない */
    route: function(i){ return (fp && MODEL && NODES[i]) ? route(i) : null; },
    busy: function(){ return !!(TW || POSE || LOOP); },
    view: function(v){ if (v) setView(v, -1); return VIEW; },
    doors: function(hold){ if (hold === true || hold === false || hold === null){ HOLD = hold === null ? null : hold ? 1 : 0; doorsAim(); kick(); } return DOORS.map(function(d){ return { id: d.id, ty: d.ty, a: Math.round(d.a * 100) / 100, auto: d.auto, x: Math.round(d.x), y: Math.round(d.y) }; }); },
    screen: function(x, y, h){ if (!R || !fp) return null; place(); cam.updateMatrixWorld(true); var v = new T.Vector3(x * K, (h || 0) * K, y * K).project(cam), rc = V.cvs.getBoundingClientRect(); return { x: rc.left + (v.x + 1) / 2 * rc.width, y: rc.top + (1 - v.y) / 2 * rc.height, front: v.z < 1 }; },
    ctl: function(m){ if (m){ setCtl(m); labels(); } return CTL; },
    home: function(){ goHome(); renderNow(); return here(); },
    jump: function(id){ jumpRoom(id); renderNow(); return here(); },
    /* 触った場所を知らせる口（Fable の作業番号 689）。Opus の「触って候補」が使う */
    touch: function(fn, opt){ if (fn === undefined) return !!TOUCH; return touchSet(fn, opt); },   /* fn(hit, わけ) を渡すと、タップで歩かずに知らせる（opt.walk＝足あとだけは歩く）。null で元に戻す。とじた時も元に戻る */
    touching: function(){ return !TOUCH ? false : TWALK ? "walk" : "only"; },
    hit: function(cx, cy){ return hitOf(cx, cy); },                 /* 画面の点（clientX・clientY）→ 触った場所 */
    mark: function(hit, w, h){ return markAt(hit, w, h); },         /* 触った所に青い印。null で消す */
    bar: function(node){ return barSet(node); },                    /* 帯を、下のボタンの列のすぐ上に差し込む（絵は縮む）。null で外す。とじた時も外れる */
    button: function(key, label, fn){ return btnSet(String(key), label, fn); },
    ptGet: function(){ if (!R || !scene || !cam || !V || !V.open) return null; try { place(); cam.updateMatrixWorld(true); } catch(e){} return { R: R, scene: scene, cam: cam, night: !!(KN1140 && KN1140.on), out: !!(SOTO && SOTO.out) }; },   /* CAD-1154：［綺麗に撮る］が今の立体（場面・目）をそのまま借りる口。中は変えない */   /* 下のボタンの列に、ボタンを1つ足す。label を null で外す */
    watch: function(fn){ if (typeof fn === "function" && WATCH.indexOf(fn) < 0) WATCH.push(fn); return WATCH.length; },   /* 立体を開いた時 fn("open")・とじた時 fn("close") */
    mats: function(nx, ny){ return tatamiCells(nx, ny).map(function(m){ return m.slice(); }); },   /* 検査用（Fable 690）：畳の敷き方（半畳のます目 nx×ny） */
    dragLook: function(){ return !noDrag(); },   /* 検査用（Fable 692）：絵をなぞって見回せる状態か */
    out: function(o){ o = o || {}; var ok = outGo(o.x, o.y, fin(o.yaw) ? o.yaw * Math.PI / 180 : undefined); if (ok) renderNow(); return ok; },   /* CAD-1091：外に出る（場所を渡さなければ、玄関の正面） */
    isOut: function(){ return !!SOTO.out; },
    soto: { set: sotoSet, show: sotoShow, mark: sotoMarkSet, state: function(){ return { show: SOTO.show, out: SOTO.out, on: sotoOn(), faces: SOTO.faces.length, skins: SOTO.skins.length, up: SOTO.up, marks: SOTO.H ? SOTO.H.children.length : 0, parts: SOTO.parts.length, gut: SOTO.gut.length }; },
      proj: function(L){ if (!cam || !V || !V.cvs) return null; try { place(); cam.updateMatrixWorld(true); } catch(e){} var rc = V.cvs.getBoundingClientRect(), v = new T.Vector3(); return arr(L).map(function(q){ v.set(q[0] * K, q[2] * K, q[1] * K).project(cam); return [rc.left + (v.x + 1) / 2 * rc.width, rc.top + (1 - v.y) / 2 * rc.height, v.z > -1 && v.z < 1 ? 1 : 0]; }); },   /* CAD-1161：3Dの点（mm）→ 画面の点（なぞる時に使う） */
      cvs: function(){ return V && V.cvs ? V.cvs.getBoundingClientRect() : null; },
      pickDbg: function(cx, cy){ var ray = sotoRay(cx, cy); if (!ray) return null; var f = sotoFaceAt(ray); return { f: f ? { id: f.face.id, t: Math.round(f.t / K) } : null, c: sotoPartAt(cx, cy, ray).map(function(c){ return { k: c.k, d: Math.round(c.d), z: Math.round(c.z), ln: c.ln }; }) }; },   /* 検査用 */
      at: function(cx, cy){ var ry = sotoRay(cx, cy), f = ry ? sotoFaceAt(ry) : null; return f ? { id: f.face.id, u: f.u, z: f.z } : null; },   /* 検査用：その点の外の面 */
      tap: function(cx, cy){ return sotoTap(cx, cy); } },
    outside: outInfo,   /* 検査用（CAD-688）：外まわり（地面・基礎・塀など）の外形 */
    kan: { dim: function(k, o){ return nlDim1151(k, o); }, lights: function(){ return nlState1151(); }, hands: function(id){ return kanHandsOn1144(id || null); }, at: function(sx, sy, h){ return kanAt1142(sx, sy, h); }, refresh: function(){ return kanBuild1140(); }, night: function(on){ if (on !== undefined) kanNightSet1140(on, false); return KN1140.on; }, state: function(){ return { on: KN1140.on, n: KN1140.g ? KN1140.g.children.length : 0, bounce: Math.round(KN1140.bounce * 1000) / 1000, hs: KH1144 ? KH1144.sp.map(function(q){ return q ? [Math.round(q[0]), Math.round(q[1])] : null; }) : null, drag: KH1144 && KH1144.drag ? KH1144.drag.i : -1 }; } },   /* CAD-1141：間接照明の作り直し・［夜］ */
    /* 床の高さ（CAD-687） */
    level: function(x, y){ return MODEL ? lvOf(MODEL, x, y) : null; },                        /* その点の床の高さ（FL＝0、mm） */
    step: function(v){ if (v !== undefined){ setDh(v); renderNow(); } return dhGet(); },    /* 土間の下がり（mm）。数を渡すと替える */
    clear: function(x, y, r){ return MODEL ? okPt(MODEL, x, y, r || 0) : null; }
  };
})();
