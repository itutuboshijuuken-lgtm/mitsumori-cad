  /* ===== CAD-980：工程のつまみ（翔伍 12/08「立体図全部つなげて、どんどん裸にしていける」「いつもの歩いてる図面から切り替えれるように」）=====
     上の段［基礎・骨組み・断熱・合板・屋根・床・ボード・クロス］を指でなぞる。8＝クロス＝今までの立体。下げると、その工程までの家になる（新築の工事の順番）
     骨組みは KT980（柱・間柱＝framePos、基礎・床組＝KOZO.kiso、筋交い＝wallSegs406core、2階の梁＝KOZO.build。図面集・見積と同じ所から取る）
     ・床（仕上げ）は6から、壁・天井は7（ボード：本物の窓の枠も出る）から、クロス・巾木・廻り縁・器具・室内の戸は8から
     ・外のサッシ・玄関ドアの戸は4（合板）から。外の枠は KT980 が4〜6だけ描く。屋根（ROOF973）は5から。階段は2から
     ・表示だけ。見積は変えない（段階2から、層を押して変えると見積の記録を直す） */
  /* はがす所を赤に（部屋の「○○から」＝ rr.sel。家の骨組みの画面と同じ決まり） */
  function red980(kind, x, y){ var r = null; try { r = window.roomAt(x, y); } catch(e){} if (!r) return false; var e = null; try { e = roomFinOf(r); } catch(x2){} var rr = e && e.rr, si = rr && rr.sel ? ["fin", "ply", "neda", "obiki", "tsuka"].indexOf(rr.sel) : -1; return kind === "neda" ? si >= 2 : kind === "obiki" ? si >= 3 : kind === "tsuka" ? si >= 4 : false; }
  /* CAD-1208：歩く立体の「階の高さ」（上の階を見ている時に、地面・下の階を下げる量）＝正本 kaidaka1208（前は固定の 2850） */
  function kaiH1208(){ try { if (typeof kaidaka1208 === "function"){ var v = kaidaka1208(); if (v > 1500) return v; } } catch(e){} return 2850; }
  function sk980(){
    if (!window.KT980 || !MODEL || !scene || !T) return null;
    var sig = ""; try { sig = JSON.stringify([MODEL.rev, MODEL.fi, MODEL.pid, S.danW || 0, S.danF || 0, S.danC || 0, S.danPW || "", S.danPC || "", S.danPF || "", JSON.stringify(S.dk1006 || null), S.tr || "", S.kisoType || "", S.floor || "", S.ch || 0, S.fuko || 0, S.colPe || 0, S.colPi || 0, (S.sashes || []).length, (S.parts2D || []).length, S.mabaSec || "", S.mabaKata || "", S.floorKoho || "", S.joistSec || "", S.suji || "", JSON.stringify(S.roomFin || []), S.rfMawari ? 1 : 0]); } catch(e){ sig = String(Math.random()); }
    if (SK980 && SKSIG980 === sig) return SK980;
    if (SK980){ scene.remove(SK980.root); try { KT980.dispose(SK980.G); } catch(e){} SK980 = null; }
    SKSIG980 = sig;
    var G = null; try { G = KT980.build(T, { gl: GL - (MODEL.fi || 0) * kaiH1208(), ch: MODEL.ch, red: red980 }); } catch(e){ warn("骨組みを作れませんでした", e); G = null; }
    if (!G) return null;
    var g = new T.Group(); g.name = "kt980";
    ["kiso", "yuka", "hone", "ten", "koya", "dan", "danC", "ply", "noji", "sash"].forEach(function(k){ G[k].name = "kt_" + k; g.add(G[k]); });
    scene.add(g); SK980 = { root: g, G: G }; return SK980;
  }
  /* CAD-998（翔伍 12/08）：ボードの継ぎ目。L＝ボードの長さ（壁＝床から桁・胴差の下＋30まで届く定尺 BD998、天井＝3×6の1820）。
     縦の継ぎ目は910ごと、横の継ぎ目は床（v=0）と L ごと＝壁は天井より上に来るので、部屋の中には縦の継ぎ目だけ見える */
  /* CAD-1178（翔伍 12/16「ボードは黄色が多い。普通貼るのは黄色だけど、強化ボードとかだったら白っぽい」）：仕様で選んだボードの種類で色を変える */
  function brdCol1178(kind){ var k = String(kind || ""); return /強化/.test(k) ? "#eceae3" : /シージング|耐水|防水/.test(k) ? "#cfe0c4" : /ケイカル/.test(k) ? "#e9e8e4" : /ラワン|合板/.test(k) ? "#e7e4dd" : "#e9ddb3"; }   /* 普通＝黄色っぽい／強化＝白っぽい（翔伍）／シージング（耐水）＝薄い緑 */
  function brdTex980(L, noV, col){   /* CAD-1177：noV＝壁（縦の継ぎ目は bj1176 が柱の上に線で引く）。天井は今まで通り縦横の継ぎ目を絵柄で */
    L = +L > 0 ? Math.round(+L) : 1820; col = col || "#e9ddb3"; BTEX980 = BTEX980 || {}; var key = L + (noV ? "w" : "") + col; if (BTEX980[key]) return BTEX980[key];
    var c = document.createElement("canvas"); c.width = 256; c.height = 512; var g = c.getContext("2d"), r = rng(980);
    g.fillStyle = col; g.fillRect(0, 0, 256, 512);
    for (var i = 0; i < 2600; i++){ g.fillStyle = "rgba(" + (r() < .5 ? "255,255,255" : "120,112,100") + "," + (r() * .07).toFixed(3) + ")"; g.fillRect(r() * 256, r() * 512, 2, 2); }
    g.fillStyle = "rgba(110,104,95,.55)"; g.fillRect(0, 0, 256, 2); if (!noV) g.fillRect(0, 0, 2, 512);   /* ボードの継ぎ目（910×L）。壁の縦の継ぎ目は CAD-1176 で壁ごとに線を引く（bj1176） */
    /* CAD-1180（翔伍 12/16「天井は303ピッチで野縁入れるから。ボードのビスの間隔違うよ」）：
       天井＝野縁（303ごと・ボードの長い方と直交）の上に、150ピッチでビス。壁のビスは bj1176 が実際の柱・間柱の上に150ピッチで打つ（絵柄には描かない） */
    if (!noV){ g.fillStyle = "rgba(90,86,80,.55)"; var dot = function(xm, ym){ g.fillRect(xm / 910 * 256 - 1.5, Math.min(509, Math.max(3, ym / L * 512)) - 1.5, 3, 3); };
      for (var ym = 0; ym <= L + 1; ym += 303) for (var xm = 165; xm < 800; xm += 150) dot(xm, ym);   /* 野縁の上（303ごと）に150ピッチ */
      for (var yj = 15; yj < L; yj += 150){ dot(15, yj); dot(895, yj); }   /* 長い辺の継ぎ目：受けの木に150ピッチ（両側のボード） */ }
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / .91, 1000 / L); if ("colorSpace" in t) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    return (BTEX980[key] = t);
  }
  /* CAD-1176（翔伍 12/16「サッシずらしたら柱位置もずれないと。ボードの継ぎ目がおかしい」）：
     前は縦の継ぎ目を壁の絵柄で「壁の始まりから910ごと」に描いていたので、柱と関係なく窓の上を横切っていた。
     翔伍の決まり（12/07「継ぎ目は窓の近くから910で数えてよい」・12/08「継ぎ目は柱に乗せる」）で、壁の面ごとに線を引く：
     ① 窓・ドアの両脇の柱（framePos の柱・間柱で、開口の端に一番近い物）には必ず継ぎ目
     ② そこから910ごと（近くの柱・間柱があれば、その上に寄せる）。窓の無い面は今まで通り壁の始まりから910ごと
     ③ 窓・ドアの開いている所には線を引かない。ボード（工程7）の時だけ出す */
  var BJ1176 = null, BJSIG1176 = "";
  function bjPos1176(a, b, sup, ops, grid){
    var snap = function(v){ var best = null; sup.forEach(function(q){ if (Math.abs(q - v) <= 60 && (best == null || Math.abs(q - v) < Math.abs(best - v))) best = q; }); return best == null ? v : best; };
    var R = [];
    ops.forEach(function(o){ var l = null, r = null; sup.forEach(function(q){ if (q <= o.s0 + 1 && q >= o.s0 - 400 && (l == null || q > l)) l = q; if (q >= o.s1 - 1 && q <= o.s1 + 400 && (r == null || q < r)) r = q; }); R.push(l == null ? o.s0 : l, r == null ? o.s1 : r); });
    R = R.filter(function(v){ return v > a + 50 && v < b - 50; }).sort(function(x, y){ return x - y; });
    var J = R.slice(), s;
    if (!R.length){ grid.forEach(function(v){ if (v > a + 50 && v < b - 50) J.push(snap(v)); }); }   /* CAD-1177：窓の無い面は、家の通り芯から910ごと */
    else {
      for (s = R[0] - 910; s > a + 50; s -= 910) J.push(snap(s));
      for (var i = 0; i < R.length; i++){ var lim = i + 1 < R.length ? R[i + 1] : b; for (s = R[i] + 910; s < lim - 150; s += 910) J.push(snap(s)); }
    }
    J.sort(function(x, y){ return x - y; }); var out = [];
    J.forEach(function(v){ if (v > a + 50 && v < b - 50 && (!out.length || v - out[out.length - 1] > 20)) out.push(v); });
    return out;
  }
  function bj1176(){
    var want = STEP980 === 7 && !!MODEL && !!T;
    if (!want){ if (BJ1176) BJ1176.visible = false; return; }
    var sig = ""; try { sig = JSON.stringify([MODEL.rev, MODEL.fi, MODEL.pid, (S.sashes || []).map(function(q){ return [q.pos, q.w]; })]); } catch(e){ sig = String(Math.random()); }
    if (BJ1176 && BJSIG1176 === sig && BJ1176.parent){ BJ1176.visible = true; return; }
    if (BJ1176){ if (BJ1176.parent) BJ1176.parent.remove(BJ1176); try { BJ1176.geometry.dispose(); BJ1176.material.dispose(); } catch(e){} BJ1176 = null; }
    BJSIG1176 = sig;
    var F = { posts: [], studs: [], opStuds: [] }; try { F = framePos() || F; } catch(e){}
    var P = [], par = null, KK = 0.001; var DBG = []; window.__bj1176 = DBG;   /* 検査用：引いた線 */
    var pt = function(d, s, t, z){ P.push((d.a[0] + d.ux * s - d.uy * t) * KK, z * KK, (d.a[1] + d.uy * s + d.ux * t) * KK); };
    /* CAD-1177：まっすぐつながっている壁（同じ通りで端が接する壁）はひと続きで数える。開口・柱は、ひと続き全部から集める */
    var WL = []; MODEL.units.forEach(function(u){ if (u.kind === "wall" && u.d && !u.d.ghost && u.d.form !== "open" && (Math.abs(u.d.ux) > .99 || Math.abs(u.d.uy) > .99)) WL.push(u); });
    var ax77 = function(d){ return Math.abs(d.uy) < .01 ? 0 : 1; }, lineOf = function(d){ var k = ax77(d); return k + ":" + Math.round(k ? d.a[0] : d.a[1]); }, ext77 = function(d){ var k = ax77(d), c0 = d.a[k], c1 = c0 + (k ? d.uy : d.ux) * d.len; return [Math.min(c0, c1), Math.max(c0, c1)]; };
    var byLine = {}; WL.forEach(function(u){ var k = lineOf(u.d); (byLine[k] = byLine[k] || []).push(u.d); });
    var chainOf = function(d){ var L = byLine[lineOf(d)] || [d], e = ext77(d), lo = e[0], hi = e[1], ch = [d], more = true;
      while (more){ more = false; L.forEach(function(q){ if (ch.indexOf(q) >= 0) return; var f = ext77(q); if (f[0] <= hi + 2 && f[1] >= lo - 2){ ch.push(q); lo = Math.min(lo, f[0]); hi = Math.max(hi, f[1]); more = true; } }); }
      return { ws: ch, lo: lo, hi: hi }; };
    WL.forEach(function(u){
      var d = u.d; if (!par && UNITS[u.key] && UNITS[u.key].obj) par = UNITS[u.key].obj.parent;
      var k = ax77(d), c0 = d.a[k], dr = k ? d.uy : d.ux, toS = function(c){ return (c - c0) * dr; }, C = chainOf(d);
      var sA = Math.min(toS(C.lo), toS(C.hi)), sB = Math.max(toS(C.lo), toS(C.hi));
      var sup = []; (F.posts || []).concat(F.studs || [], F.opStuds || []).forEach(function(q){ if (!q) return; var dx = q.x - d.a[0], dy = q.y - d.a[1], s0 = dx * d.ux + dy * d.uy, n = Math.abs(dx * d.uy - dy * d.ux); if (n < 40 && s0 > sA - 60 && s0 < sB + 60) sup.push(s0); });
      var ops = (d.ops || []).concat(d.xop || []).filter(function(o){ return o && !o.gone && o.s1 > o.s0; });
      var opsC = []; C.ws.forEach(function(q){ var qk = q.a[ax77(q)], qd = ax77(q) ? q.uy : q.ux; (q.ops || []).concat(q.xop || []).forEach(function(o){ if (!o || o.gone || !(o.s1 > o.s0)) return; var x0 = toS(qk + qd * o.s0), x1 = toS(qk + qd * o.s1); opsC.push({ s0: Math.min(x0, x1), s1: Math.max(x0, x1), z0: o.z0, z1: o.z1 }); }); });
      var grid = []; for (var m77 = Math.ceil(C.lo / 910) * 910; m77 <= C.hi; m77 += 910) grid.push(toS(m77));   /* 家の通り芯（0 から 910 ごと） */
      var JC = bjPos1176(sA, sB, sup, opsC, grid);
      [[1, d.sp], [-1, d.sm]].forEach(function(SS){ var sd = SS[0];
        (SS[1] || []).forEach(function(g){
          if (!g || g.m === "ext" || g.m === "ubw") return; var ga = Math.max(g.s0, 0), gb = Math.min(g.s1, d.len); if (!(gb - ga > 200)) return;   /* 面の範囲は壁の長さの中だけ（端なしの面がある） */
          var top = Math.min(d.top, g.ch > 0 ? g.ch : d.top), z0 = d.z0 || 0, t = sd * (d.th / 2 + 1.5);
          var JF = [];
          JC.filter(function(v){ return (v > ga + 20 && v < gb - 20) || (Math.abs(v - ga) <= 20 && Math.abs(ga) < 1 && sA < -1) || (Math.abs(v - gb) <= 20 && Math.abs(gb - d.len) < 1 && sB > d.len + 1); }).forEach(function(sj){   /* 壁の端の継ぎ目は、その先に壁が続く時だけ */
            var segs = [[z0, top]];
            ops.forEach(function(o){ if (!(sj > o.s0 + 1 && sj < o.s1 - 1)) return; var nx = []; segs.forEach(function(v){ if (o.z1 <= v[0] || o.z0 >= v[1]){ nx.push(v); return; } if (o.z0 > v[0]) nx.push([v[0], o.z0]); if (o.z1 < v[1]) nx.push([o.z1, v[1]]); }); segs = nx; });
            DBG.push([d.id, sd, Math.round(sj)]);
            JF.push(sj);
            segs.forEach(function(v){ if (v[1] - v[0] < 20) return; var w = 2.5;
              pt(d, sj - w, t, v[0]); pt(d, sj + w, t, v[0]); pt(d, sj + w, t, v[1]); pt(d, sj - w, t, v[0]); pt(d, sj + w, t, v[1]); pt(d, sj - w, t, v[1]); });
          });
          /* CAD-1180：壁のビス＝柱・間柱の上に、床から75・150ピッチ。継ぎ目の柱は両側のボードに（継ぎ目から15）、面の端（入隅）は端から15。窓・ドアの所には打たない */
          var cols = [], near = function(v){ return JF.some(function(j){ return Math.abs(j - v) < 40; }); };
          JF.forEach(function(j){ cols.push(j - 15, j + 15); });
          sup.forEach(function(q){ if (q > ga + 40 && q < gb - 40 && !near(q)) cols.push(q); });
          cols.push(ga + 15, gb - 15);
          cols.forEach(function(sc){ if (sc < ga + 5 || sc > gb - 5) return;
            for (var zz = z0 + 75; zz < top - 20; zz += 150){ var inOp = ops.some(function(o){ return sc > o.s0 - 5 && sc < o.s1 + 5 && zz > o.z0 - 5 && zz < o.z1 + 5; }); if (inOp) continue; var r = 4;
              pt(d, sc - r, t, zz - r); pt(d, sc + r, t, zz - r); pt(d, sc + r, t, zz + r); pt(d, sc - r, t, zz - r); pt(d, sc + r, t, zz + r); pt(d, sc - r, t, zz + r); } });
        });
      });
    });
    if (!P.length || !par) return;
    var geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3));
    var m = new T.MeshBasicMaterial({ color: 0x8c8479, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    BJ1176 = new T.Mesh(geo, m); BJ1176.name = "bj1176"; BJ1176.renderOrder = 2; par.add(BJ1176);
  }
  function brdLen980(){ try { return window.BD998 ? BD998.len((S.fi || 0) > 0 ? 2 : 1, MODEL && MODEL.ch) : 1820; } catch(e){ return 1820; } }
  function mat980(st){
    var on = st === 7, keys = { cloth: 1, ceil: 1, cap: 1, cut: 1, bare: 1 }, wk = { cloth: 1, cap: 1, cut: 1, bare: 1 }, bL = on ? brdLen980() : 1820;   /* CAD-998：壁の材料（wk）は壁のボードの長さ、天井だけの材料は3×6 */
    if (MODEL) MODEL.units.forEach(function(u){
      if (u.kind === "wall" && u.d) (u.d.sp || []).concat(u.d.sm || []).forEach(function(g){ if (g && g.m && g.m !== "ext" && g.m !== "ubw"){ keys[g.m] = 1; wk[g.m] = 1; } });
      if (u.kind === "room" && u.d && u.d.cf) keys[u.d.cf] = 1;
    });
    Object.keys(MATS).forEach(function(k){
      var m = MATS[k]; if (!m || !m.color || !m.userData) return;
      if (keys[k] && on){ if (!m.userData.b980) m.userData.b980 = { c: m.color.getHex(), map: m.map, r: m.roughness }; m.color.setHex(0xffffff); m.map = wk[k] ? brdTex980(bL, true, brdCol1178(S.gbW)) : brdTex980(1820, false, brdCol1178(typeof gbCcur1186 === "function" ? gbCcur1186() : S.gbC)); m.roughness = .95; m.needsUpdate = true; }
      else if (m.userData.b980){ var b = m.userData.b980; m.color.setHex(b.c); m.map = b.map; m.roughness = b.r; delete m.userData.b980; m.needsUpdate = true; }
    });
    ["base", "crown", "tsuke841", "ao", "domaHaba"].forEach(function(k){ var m = MATS[k]; if (m) m.visible = st >= 8; });   /* 巾木・廻り縁・付け柱・陰の帯はクロスの後 */
    ["o_fnd", "o_mizu"].forEach(function(k){ var m = MATS[k]; if (m) m.visible = st >= 7; });   /* 外から見た基礎の化粧・水切りは、骨組みの間は消す（中の基礎・土台が見えるように） */
  }
  function vis980(o){ while (o){ if (!o.visible) return false; o = o.parent; } return true; }
  function kt980(){
    if (!T || !scene) return;
    var st = STEP980, full = st >= 8;
    if (full && !KTD980) return;
    var S9 = full ? SK980 : sk980();
    if (SK980) SK980.root.visible = !full;
    if (S9 && !full){ var G = S9.G; G.kiso.visible = st >= 1; G.yuka.visible = st >= 2; G.hone.visible = st >= 2; G.ten.visible = st >= 2 && CEILON; G.koya.visible = st >= 2 && CEILON; G.dan.visible = st >= 3; G.danC.visible = st >= 3 && CEILON; G.ply.visible = st >= 4; G.noji.visible = st >= 4 && st < 5 && CEILON; G.sash.visible = st >= 4 && st < 7; }
    var U = Object.create(null), ext = Object.create(null);
    if (MODEL){ MODEL.units.forEach(function(u){ U[u.key] = u; }); (MODEL.doors || []).forEach(function(d){ if (d.ext) ext[d.id] = 1; }); }
    Object.keys(UNITS).forEach(function(k){
      var o = UNITS[k].obj, u = U[k]; if (!o || !u) return;
      if (u.kind === "wall") o.visible = full || st >= 7 || !!(u.d && u.d.ghost);
      else if (u.kind === "room") o.children.forEach(function(c){ if (c.userData && c.userData.ceil) c.visible = CEILON && (full || st >= 7); else c.visible = full || st >= 6; });
      else if (u.kind === "door") o.visible = full || (ext[u.d && u.d.id] ? st >= 4 : st >= 8);
      else o.visible = full || ((u.d && u.d.k === "stair") ? st >= 2 : st >= 8);
    });
    if (OUTG) OUTG.children.forEach(function(c){ if (c.userData && c.userData.roof980) c.visible = full || st >= 5; });
    try { bj1176(); } catch(e){ warn("ボードの継ぎ目を描けませんでした", e); }   /* CAD-1176 */
    mat980(st);
    KTD980 = !full;
    try { outVis(); } catch(e){}
    if (R) R.shadowMap.needsUpdate = true;
  }
  function ktBar980(){
    if (!V || !V.kt || !window.KT980) return; var row = V.kt;
    if (!row.firstChild){
      KT980.STEPS.forEach(function(nm, i){ var b = el("div", "flex:1 1 0;min-width:0;text-align:center;padding:7px 0;border-radius:8px;font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;pointer-events:none", nm); row.appendChild(b); });
      var dn = false, pick = function(e){ var r = row.getBoundingClientRect(); if (!(r.width > 0)) return; var i = Math.max(1, Math.min(8, Math.floor((e.clientX - r.left) / r.width * 8) + 1)); if (i !== STEP980) step980(i); };
      row.addEventListener("pointerdown", function(e){ dn = true; try { row.setPointerCapture(e.pointerId); } catch(x){} pick(e); });
      row.addEventListener("pointermove", function(e){ if (dn) pick(e); });
      ["pointerup", "pointercancel"].forEach(function(t){ row.addEventListener(t, function(){ dn = false; }); });
    }
    Array.prototype.forEach.call(row.children, function(b, i){ var n = i + 1, on = n <= STEP980, cur = n === STEP980;
      b.style.background = cur ? "var(--ai,#2563B0)" : on ? "#EAF2FB" : "transparent"; b.style.color = cur ? "#fff" : on ? "#1E3A8A" : "#8A96A3"; b.style.border = "1px solid " + (cur ? "var(--ai,#2563B0)" : on ? "#C9DBF2" : "var(--line,#DCE3EB)"); });
  }
  /* CAD-1007（翔伍 12/08）：工程のつまみの時、見えている材料の色と名前を画面の下に出す（図面の外の段。図面に被せない） */
  var NM1006 = { kiso: "基礎（立ち上がり）", slab: "基礎（底盤）", doma: "土間", dodai: "土台", obiki: "大引", tsuka: "束", neda: "根太", hashira: "柱", ma: "間柱", uke: "受け材", keta: "桁・胴差", hari: "梁", moya: "母屋", taru: "垂木", tsuka2: "小屋束", suji: "筋交い", ten: "天井の下地", tuke: "付け", tsuri: "吊木", ply: "合板", alu: "サッシ", glass: "ガラス", door: "ドア" };
  function lgName1006(p){ if (!p) return ""; if (p === "danW" || p === "danF" || p === "danC"){ var b = { danW: "壁の断熱", danF: "床の断熱", danC: "天井の断熱" }[p]; try { return danName266(p, b); } catch(e){ return b; } } return NM1006[p] || (/[^\x00-\x7f]/.test(p) ? p : ""); }
  function lg1006(){
    if (!V || !V.box) return; var lg = V.lg1006;
    if (!lg){ lg = V.lg1006 = el("div", "display:none;align-items:center;gap:0;overflow-x:auto;white-space:nowrap;padding:5px 8px;background:var(--panel,#fff);border-top:1px solid var(--line,#DCE3EB);font-size:11.5px;font-weight:700;color:var(--ink,#1b2430);flex:0 0 auto;-webkit-overflow-scrolling:touch"); lg.id = "rittaiLg1006"; try { V.box.insertBefore(lg, V.bot); } catch(e){ return; } }
    if (STEP980 >= 8 || !SK980 || !SK980.root){ lg.style.display = "none"; return; }
    var seen = {}, out = [];
    try { SK980.root.traverseVisible(function(o){ if (!o.isMesh || !o.material) return; var m = o.material, nm = lgName1006((m.userData && m.userData.part) || ""); if (!nm || seen[nm]) return; seen[nm] = 1; out.push([m.color ? "#" + m.color.getHexString() : "#ccc", nm]); }); } catch(e){}
    if (STEP980 >= 5 && STEP980 < 8 && OUTG && OUTG.children.some(function(c){ return c.visible && c.userData && c.userData.roof980; })) out.push(["#6b7280", "屋根"]);
    var fr = ({ 1: /基礎|土台|土間/, 3: /断熱/, 4: /合板/, 5: /屋根|垂木|母屋/ })[STEP980]; if (fr) out.sort(function(p, q){ return (fr.test(q[1]) ? 1 : 0) - (fr.test(p[1]) ? 1 : 0); });   /* 今の工程の材料を先に */
    lg.innerHTML = out.map(function(x){ return '<span style="display:inline-flex;align-items:center;gap:4px;margin-right:10px"><i style="display:inline-block;width:12px;height:12px;border-radius:3px;border:1px solid rgba(0,0,0,.25);background:' + x[0] + '"></i>' + esc(x[1]) + "</span>"; }).join("");
    lg.style.display = out.length ? "flex" : "none";
  }
  function roof980(n){   /* 屋根の工程（5〜7）に入った時だけ、立体の屋根を一時的にのせる。出たら元に戻す（［屋根をのせる／はずす］は、その間も押せる） */
    var R9 = window.ROOF973; if (!R9 || !R9.show3d) return; var want = n >= 5 && n < 8;
    if (want && !RF980){ var was = !!R9.show3d(); RF980 = { prev: was }; if (!was){ R9.show3d(true); OUTSIG = ""; try { outBuild(); } catch(e){} } }
    else if (!want && RF980){ var pv = RF980.prev; RF980 = null; if (R9.show3d() !== pv){ R9.show3d(pv); OUTSIG = ""; try { outBuild(); } catch(e){} } }
  }
  function step980(n){
    n = Math.max(1, Math.min(8, Math.round(+n) || 8)); if (n !== STEP980){ try { barSet(null); markAt(null); } catch(e){} }   /* CAD-985：つまみを動かしたら、前に触った床・壁の帯は閉じる（工程が変わると押す物が変わる） */
    STEP980 = n; if (V && V.ktSh && V.ktSh.style.display !== "none") ktSheetEnd980(); try { roof980(n); } catch(e){}
    try { kt980(); } catch(e){ warn("工程の切り替えで、うまくいきませんでした", e); }
    ktBar980(); try { labels(); } catch(e){} try { roofOvl980(); } catch(e){} try { lg1006(); } catch(e){}
    var inf = SK980 && SK980.G && SK980.G.info;
    if (n === 3 && inf && !(inf.dan.w || inf.dan.f || inf.dan.c)) say("断熱が入っていない仕様です（［仕様］の断熱で入れられます）", 2600);
    renderNow(); return n;
  }
  /* ===== CAD-980 段階2：層を押して変える（翔伍 12/08「断熱を触ったら断熱を変えれる」「間柱30・45を全部45に」）=====
     骨組み・断熱・合板の部材を押す → その層の選ぶ板。選ぶと仕様と同じ記録（S.mabaSec など）を直す＝見積も同じ数で出る（二重に数えない）
     ボード（7）の時に壁・天井を押すと、ボードの種類（S.gbW・S.gbC） */
  function kC1186(){ return S.mode === "zo" && !((S.fi || 0) > 0) ? "gbC1" : "gbC"; }
  function dC1186(){ return kC1186() === "gbC1" ? "強化石膏ボード 12.5" : "石膏ボード 9.5"; }
  var KTO980 = {
    ma: function(){ return { t: "間柱", sub: "柱壁伏図・見積の間柱と同じです", quick: ["全部 45×105 にする", { mabaSec: "45x105", mabaKata: "all" }],
      rows: [{ n: "太さ", k: "mabaSec", d: "45x105", o: [["45x105", "45×105"], ["30x105", "30×105"], ["30x90", "30×90"], ["45x90", "45×90"]] },
             { n: "数え方", k: "mabaKata", d: "all", o: [["all", "全部同じ太さ"], ["mix", "柱の間は30（継ぎ目だけ45）"]] }] }; },
    /* CAD-985：外壁（間柱・耐力壁・断熱・ボード）／間仕切り（間柱・ボード）／基礎／小屋組／天井。どれも仕様と同じ記録＝見積も同じ */
    kabe: function(){ var rw = KTO980.ma().rows.concat(KTO980.suji().rows); rw.push({ n: "断熱", k: "danW", d: true, b: 1, o: [[1, "入れる"], [0, "入れない"]] }); rw.push({ n: "ボード", k: "gbW", d: "石膏ボード 12.5", o: GBW.map(function(v){ return [v, v.replace("石膏ボード ", "PB ")]; }) });
      return { t: "外壁", sub: "柱壁伏図・耐力壁の図・見積と同じです", quick: KTO980.ma().quick, rows: rw }; },
    shikiri: function(){ var rw = KTO980.ma().rows.slice(); rw.push({ n: "ボード", k: "gbW", d: "石膏ボード 12.5", o: GBW.map(function(v){ return [v, v.replace("石膏ボード ", "PB ")]; }) });
      return { t: "間仕切り", sub: "柱壁伏図・見積と同じです（ボードは家じゅうの壁で同じ）", quick: KTO980.ma().quick, rows: rw }; },
    kiso: function(){ if (S.mode !== "zo") return { t: "基礎", sub: "リフォームは今ある基礎のままです", rows: [] };
      return { t: "基礎", sub: "基礎伏図・基礎断面・見積と同じです", rows: [{ n: "基礎の形", k: "kisoType", d: "beta", o: [["beta", "ベタ基礎"], ["nuno", "布基礎"]] }, { n: "高さ（GLから土台の下まで）", k: "kiso", d: 400, o: [[300, "300"], [400, "400"], [450, "450"], [500, "500"], [600, "600"]] }] }; },
    koya: function(){ var rw = [{ n: "母屋・棟木", k: "moya", d: 105, o: [[90, "90角"], [105, "105角"]] }, { n: "小屋束", k: "tsuka", d: 105, o: [[90, "90角"], [105, "105角"]] }];
      /* CAD-1210（翔伍 12/24「選択できるようにして」）：束が立たない母屋の納め方。屋根がゆるくて束の立たない母屋がある家だけ出す（③屋根の詳細設定と同じ名前・同じ記録 S.moyaOsame） */
      try { var K1210 = window.KOYA985 ? KOYA985.calc() : null; if (K1210 && K1210.ok && K1210.need) rw.push({ n: "束が立たない母屋（屋根がゆるい時）", k: "moyaOsame", d: "kake", o: KOYA985.OSAME.map(function(q){ return [q[0], q[1] + (q[0] === "kake" ? "（標準）" : "")]; }) }); } catch(e){}
      return { t: "小屋組", sub: "小屋伏図・見積と同じです（小屋梁・飛び梁・束の並びは自動）", rows: rw }; },
    /* CAD-1186：新築・増築の1階の天井は S.gbC1（基本＝強化石膏ボード 12.5） */
    ten: function(){ return { t: "天井", sub: "見積の天井と同じです", rows: [{ n: "ボード", k: kC1186(), d: dC1186(), o: GBC.map(function(v){ return [v, v.replace("石膏ボード ", "PB ")]; }) }, { n: "断熱", k: "danC", d: true, b: 1, o: [[1, "入れる"], [0, "入れない"]] }] }; },
    suji: function(){ var rw = [{ n: "耐力壁", k: "tr", d: "suji", o: [["suji", "筋交い"], ["menzai", "面材（構造用合板）"]] }];
      if (S.tr !== "menzai") rw.push({ n: "筋交い", k: "suji", d: "kata", o: [["kata", "片筋交い"], ["tasuki", "たすき掛け"]] });
      return { t: "耐力壁", sub: "耐力壁の図・壁量の計算と同じです", rows: rw }; },
    neda: function(){ if (S.mode !== "zo") return { t: "床の下地", sub: "リフォームの床は、部屋ごとの「③ どこからやり直す？」で決めます", rows: [] };
      var rw = [{ n: "床組", k: "floorKoho", d: "goushou", o: [["goushou", "剛床"], ["neda", "根太（45×45＋合板12）"]] }];
      if (S.floorKoho === "neda") rw.push({ n: "根太", k: "joistSec", d: "45", o: [["45", "45×45"], ["60", "45×60"]] });
      else { rw.push({ n: "合板", k: "plyG", d: "24", o: [["24", "24（標準）"], ["28", "28"]] }); rw.push({ n: "小つなぎ（天は大引とそろえる）", k: "koSec", d: "105", o: [["105", "105角（標準）"], ["90", "90角"], ["45x60", "45×60（60を上）"]] }); }   /* CAD-985 */
      return { t: "床の下地", sub: "床伏図・見積と同じです", rows: rw }; },
    dan: function(k){ var nm = { danW: "壁", danF: "床", danC: "天井" }[k], st = { danW: "グラスウール 105mm", danF: "押出法ポリスチレン", danC: "グラスウール 155mm" }[k], n2 = st; try { n2 = danName266(k, "") || st; } catch(e){}
      return { t: "断熱（" + nm + "）", sub: String(n2).replace(/^（|）$/g, "") + "。商品は、じゅうちゃんの定価データが届いたらカタログから選べるようにします", rows: [{ n: nm, k: k, d: true, b: 1, o: [[1, "入れる"], [0, "入れない"]] }] }; },
    board: function(w){ var L = w ? GBW : GBC, k = w ? "gbW" : kC1186();
      var sub = "見積のボードと同じです";
      if (w && window.BD998){ try { var f9 = (S.fi || 0) > 0 ? 2 : 1, L9 = BD998.len(f9, MODEL && MODEL.ch); sub = BD998.nm(L9) + "（" + L9 + "）：" + (S.mode === "rf" ? "リフォームは3×6を継いで貼る" : "床から" + BD998.what(f9) + "の下＋30（" + Math.round(BD998.need(f9, MODEL && MODEL.ch)) + "）まで1枚") + "・見積と同じです"; } catch(e){} }   /* CAD-998 */
      return { t: "ボード（" + (w ? "壁" : "天井") + "）", sub: sub, rows: [{ n: w ? "壁" : "天井", k: k, d: w ? "石膏ボード 12.5" : dC1186(), o: L.map(function(v){ return [v, v.replace("石膏ボード ", "PB ")]; }) }] }; }
  };
  function partOf980(o){ var g = o, grp = ""; while (g){ if (g.name && /^kt_/.test(g.name)){ grp = g.name.slice(3); break; } g = g.parent; } var p = (o.material && o.material.userData && o.material.userData.part) || ""; return { grp: grp, part: p }; }
  function lit980(part){   /* 押した層の部材を青く光らせる（選ぶ板を閉じたら戻す） */
    if (!SK980 || !SK980.G) return; Object.keys(SK980.G.mats || {}).forEach(function(k){ var m = SK980.G.mats[k]; if (!m.emissive) return; var on = !!part && (m.userData.part === part || (part === "suji" && m.userData.part === "menzai") || (part === "neda" && (m.userData.part === "plyF" || m.userData.part === "ko"))); m.emissive.setHex(on ? 0x1d4ed8 : 0x000000); m.emissiveIntensity = on ? .45 : 0; });
  }
  function kt980Tap(cx, cy){
    if (!V || !R || !cam) return false;
    var rc = V.cvs.getBoundingClientRect(), v = new T.Vector2((cx - rc.left) / rc.width * 2 - 1, -((cy - rc.top) / rc.height * 2 - 1));
    place(); cam.updateMatrixWorld(true);
    var ray = new T.Raycaster(); ray.setFromCamera(v, cam);
    var near = ray.intersectObjects(root.children, true).filter(function(q){ return vis980(q.object) && (q.object.userData.tags || [])[q.faceIndex]; })[0] || null;
    if (STEP980 === 7 && near){ var tg = near.object.userData.tags[near.faceIndex]; if (tg && (tg.k === "face" || tg.k === "ceil")){ var wsd = tg.k === "face"; if (wsd){ var wu = wallD(tg.wall), g0 = wu && (tg.side > 0 ? wu.sp : wu.sm), ex = g0 && g0.some(function(g){ return g.m === "ext"; }); if (ex) return false; } ktSheet980("board", wsd); return true; } }
    if (!SK980 || !SK980.root.visible) return false;
    var hs = ray.intersectObject(SK980.root, true).filter(function(h){ return vis980(h.object); });
    if (!hs.length) return false;
    var h = hs[0]; if (near && near.distance < h.distance - .01) return false;
    var pp = partOf980(h.object), p = pp.part, g = pp.grp, key = "";
    /* CAD-985（翔伍 12/08「断熱とか剛床、間仕切り、触れたら必要な設定できる様にして」）：押した部材ごとに、その部材の設定 */
    if (/^dan[WFC]$/.test(p)) key = p;
    else if (p === "suji" || p === "menzai") key = "suji";
    else if (g === "kiso" || p === "kiso" || p === "slab" || p === "doma") key = "kiso";
    else if (g === "yuka" || p === "plyF" || p === "neda" || p === "ko" || p === "obiki" || p === "dodai" || p === "tsuka" || (g === "ten" && (p === "hari" || p === "keta"))) key = "neda";
    else if (g === "koya" || g === "noji") key = "koya";
    else if (g === "ten") key = "ten";
    else if (g === "hone"){ var hx = h.point.x / K, hy = h.point.z / K, ext = false; try { var PP = pts(); for (var ei = 0; ei < PP.length && !ext; ei++){ var A = PP[ei], B = PP[(ei + 1) % PP.length], dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy, u = L2 ? Math.max(0, Math.min(1, ((hx - A[0]) * dx + (hy - A[1]) * dy) / L2)) : 0; if (Math.hypot(hx - A[0] - dx * u, hy - A[1] - dy * u) < 160) ext = true; } } catch(e){} key = ext ? "kabe" : "shikiri"; }
    if (!key) return false;
    ktSheet980(key); return true;
  }
  function ktSheet980(key, arg){
    var o = /^dan/.test(key) ? KTO980.dan(key) : KTO980[key] ? KTO980[key](arg) : null; if (!o) return;
    var box = V.ktSh; if (!box){ box = V.ktSh = el("div", "position:absolute;left:8px;right:8px;bottom:8px;z-index:5;display:none;flex-direction:column;gap:8px;padding:12px;border-radius:14px;background:var(--panel,#fff);border:1px solid var(--line,#DCE3EB);box-shadow:0 6px 24px rgba(0,0,0,.22);max-height:70%;overflow:auto"); V.mid.appendChild(box); }
    box.textContent = ""; box.dataset.mode = key;
    var hd = el("div", "display:flex;align-items:flex-start;gap:8px"), tt = el("div", "flex:1;min-width:0");
    tt.appendChild(el("div", "font-size:16px;font-weight:900", o.t)); tt.appendChild(el("div", "font-size:12px;color:#5B6673;margin-top:2px", o.sub || ""));
    var bx = el("button", BTN, "閉じる"); bx.type = "button"; bx.onclick = function(){ ktSheetEnd980(); };
    hd.appendChild(tt); hd.appendChild(bx); box.appendChild(hd);
    var apply = function(ch, msg){ Object.keys(ch).forEach(function(k){ S[k] = ch[k]; }); try { save(); } catch(e){} try { if (typeof drawSpec === "function") drawSpec(); } catch(e){}
      ktSheetEnd980(); try { kt980(); } catch(e){ warn("骨組みを作り直せませんでした", e); } renderNow(); say(msg + "（見積も同じ記録から出ます）", 2800); };
    if (o.quick){ var qb = el("button", BTN + ";width:100%;border:2px solid var(--ai,#2563B0);color:var(--ai,#2563B0);font-weight:900", o.quick[0]); qb.type = "button"; qb.onclick = function(){ apply(o.quick[1], o.t + "を" + o.quick[0].replace(/にする$/, "") + "にしました"); }; box.appendChild(qb); }
    o.rows.forEach(function(r){
      var cur = S[r.k] == null || S[r.k] === "" ? r.d : S[r.k]; if (r.b) cur = cur ? 1 : 0;
      box.appendChild(el("div", "font-size:12px;font-weight:800;color:#5B6673", r.n));
      var w = el("div", "display:flex;gap:6px;flex-wrap:wrap");
      r.o.forEach(function(op){ var on = String(cur) === String(op[0]), b = el("button", BTN + (on ? ";border:2px solid var(--ai,#2563B0);background:#EAF2FB;color:#1E3A8A" : ""), (on ? "✓ " : "") + op[1]); b.type = "button"; b.setAttribute("data-on1168", on ? "1" : "0");
        b.onclick = function(){ if (on){ ktSheetEnd980(); return; } var ch = {}; ch[r.k] = r.b ? !!op[0] : op[0]; apply(ch, r.n + "を「" + op[1] + "」にしました"); }; w.appendChild(b); });
      box.appendChild(w);
    });
    box.style.display = "flex"; lit980(key === "suji" ? "suji" : key === "neda" ? "neda" : (key === "ma" || key === "kabe" || key === "shikiri") ? "ma" : key === "kiso" ? "kiso" : key === "koya" ? "moya" : key === "ten" ? "ten" : /^dan/.test(key) ? key : ""); renderNow();
  }
  function ktSheetEnd980(){ if (V && V.ktSh){ V.ktSh.style.display = "none"; V.ktSh.dataset.mode = ""; } lit980(""); renderNow(); }
  /* ===== CAD-980 段階3：屋根の面を押して「やり替える範囲」を選ぶ（翔伍 12/08「屋根も、ここからここまでと現場とほぼ同じ感覚で選べる」）=====
     ［屋根］の工程（5）で屋根の面を押す → その面を範囲に入れる／外す（続けて押せる）。選んだ面は赤くうすく塗る。何も選ばない＝屋根ぜんぶ
     記録は屋根の②工事の選び方と同じ S.roof973.w（faces・fsig）。見積は RW974 の1か所（選んだ面の面積・その面の棟・軒の長さ）。新築・増築は屋根ぜんぶ */
  var ROV980 = null;
  function roofHit980(cx, cy){
    if (!OUTG || !OUTG.visible || !window.ROOF973 || !ROOF973.res) return null;
    var objs = []; OUTG.children.forEach(function(c){ if (c.userData && c.userData.roof980 && c.visible) objs.push(c); }); if (!objs.length) return null;
    var rc = V.cvs.getBoundingClientRect(), v = new T.Vector2((cx - rc.left) / rc.width * 2 - 1, -((cy - rc.top) / rc.height * 2 - 1));
    place(); cam.updateMatrixWorld(true); var ray = new T.Raycaster(); ray.setFromCamera(v, cam);
    var hs = ray.intersectObjects(objs, true); if (!hs.length) return null;
    var R9 = null; try { R9 = ROOF973.res(); } catch(e){} if (!R9 || !R9.ok) return null;
    var x = hs[0].point.x / K, y = hs[0].point.z / K, best = -1, bz = -1e9;
    R9.faces.forEach(function(f, i){ if (!ROOF973.inPoly(f.poly, x, y)) return; var z = R9.href + ((-f.n[0]) * x + (-f.n[1]) * y - f.c) * f.s; if (z > bz){ bz = z; best = i; } });
    return best >= 0 ? { i: best, R: R9 } : null;
  }
  function roofOvl980(){
    if (ROV980){ scene.remove(ROV980); ROV980.traverse(function(o){ if (o.geometry) o.geometry.dispose(); }); ROV980 = null; }
    if (!(STEP980 >= 5 && STEP980 < 8) || !window.RW974 || !RW974.W || !window.ROOF973) return;
    var w = RW974.W(), R9 = null; try { R9 = ROOF973.res(); } catch(e){} if (!w || !R9 || !R9.ok || !Array.isArray(w.faces) || !w.faces.length || w.fsig !== RW974.fsig(R9)) return;
    var g = new T.Group(), m = new T.MeshBasicMaterial({ color: 0xe05252, transparent: true, opacity: .38, depthWrite: false, side: T.DoubleSide });
    w.faces.forEach(function(i){ var f = R9.faces[i]; if (!f) return; var P2 = f.poly.map(function(q){ return new T.Vector2(q[0], q[1]); }), pos = [];
      T.ShapeUtils.triangulateShape(P2, []).forEach(function(t3){ t3.forEach(function(j){ var q = f.poly[j]; pos.push(q[0] * K, (q[2] + 25) * K, q[1] * K); }); });
      var gg = new T.BufferGeometry(); gg.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); var me = new T.Mesh(gg, m); me.renderOrder = 12; g.add(me); });
    ROV980 = g; scene.add(g);
  }
  function roofTap980(cx, cy){
    var h = roofHit980(cx, cy); if (!h) return false;
    var o = S.mode === "zo";
    if (!o && window.RW974 && RW974.W){
      var w = RW974.W(), sg = RW974.fsig(h.R); if (w.fsig !== sg || !Array.isArray(w.faces)){ w.faces = []; w.fsig = sg; }
      var k = w.faces.indexOf(h.i); if (k >= 0) w.faces.splice(k, 1); else w.faces.push(h.i);
      if (w.faces.length >= h.R.faces.length) w.faces = [];
      try { save(); } catch(e){} try { if (window.RW974.syncEx) RW974.syncEx(); } catch(e){}
    }
    roofOvl980(); roofSheet980(h.R); renderNow(); return true;
  }
  function roofSheet980(R9){
    var box = V.ktSh; if (!box){ ktSheet980("ma"); box = V.ktSh; }
    box.textContent = ""; box.dataset.mode = "roof";
    var zo9 = S.mode === "zo", w = (window.RW974 && RW974.W) ? RW974.W() : null, sel = (!zo9 && w && Array.isArray(w.faces) && w.fsig === RW974.fsig(R9)) ? w.faces : [];
    var A = 0; sel.forEach(function(i){ if (R9.faces[i]) A += R9.faces[i].area; });
    var hd = el("div", "display:flex;align-items:flex-start;gap:8px"), tt = el("div", "flex:1;min-width:0");
    tt.appendChild(el("div", "font-size:16px;font-weight:900", zo9 ? "屋根" : "屋根のやり替える範囲"));
    tt.appendChild(el("div", "font-size:12px;color:#5B6673;margin-top:2px", zo9 ? "新築・増築は屋根ぜんぶを見積に入れます。屋根材は屋根の画面で選びます" : (sel.length ? "赤い面だけ：" + sel.length + "面・" + A.toFixed(1) + "㎡（屋根ぜんぶ " + R9.tot.area.toFixed(1) + "㎡）" : "屋根ぜんぶ（" + R9.tot.area.toFixed(1) + "㎡）。面を押すと、その面だけにできます（続けて押せます）")));
    var bx = el("button", BTN, "閉じる"); bx.type = "button"; bx.onclick = function(){ ktSheetEnd980(); };
    hd.appendChild(tt); hd.appendChild(bx); box.appendChild(hd);
    var row = el("div", "display:flex;gap:6px;flex-wrap:wrap");
    if (!zo9 && sel.length){ var ba = el("button", BTN, "屋根ぜんぶにする"); ba.type = "button"; ba.onclick = function(){ w.faces = []; try { save(); } catch(e){} try { RW974.syncEx && RW974.syncEx(); } catch(e){} roofOvl980(); roofSheet980(R9); renderNow(); }; row.appendChild(ba); }
    var bo = el("button", BTN + ";border:2px solid var(--ai,#2563B0);color:var(--ai,#2563B0);font-weight:900", zo9 ? "屋根の画面を開く" : "工事の選び方を開く"); bo.type = "button";
    bo.onclick = function(){ ktSheetEnd980(); close(); try { ROOF973.open(); } catch(e){} };
    row.appendChild(bo); box.appendChild(row); box.style.display = "flex";
  }
  /* ===== CAD-980 段階4：リフォームは「下げた所＝やり直す所」（翔伍 12/08。今の「③ どこからやり直す？」を立体で決める）=====
     つまみを下げて、やり直す部屋の床を押す → その部屋を「その工程まで裸にして、作り直す」。記録は ③ と同じ S.roomFin（rr・f・w・c）＝見積も同じ1か所（二重に数えない）
     床：屋根・合板まで＝仕上げだけ（fin）／断熱まで＝下地板から（ply）／骨組みまで＝下地板から＋床断熱／基礎まで＝束から（床組ぜんぶ）
     壁：ボード＝クロス張替え／それより下＝ボード張替え。天井：ボード＝クロス張替え／それより下＝ボード張替え／基礎まで＝下地から */
  var RRF980 = { 1: ["tsuka", "束から（床組ぜんぶ）"], 2: ["ply", "下地板から＋床断熱"], 3: ["ply", "下地板から"], 4: ["fin", "仕上げだけ"], 5: ["fin", "仕上げだけ"] };
  var RRW980 = { cloth: "クロス張替え", board: "ボード張替え", frame: "下地から" };
  function rrPlan980(s){ return { f: s <= 5 ? RRF980[s] : null, w: s >= 8 ? null : s === 7 ? "cloth" : "board", c: s >= 8 ? null : s === 7 ? "cloth" : s === 1 ? "frame" : "board" }; }
  function rrApply980(r, s, off){
    var R2 = roomsCalc(), at = function(e){ var i = Math.floor((e.p[0] - R2.b.x0) / R2.st), j = Math.floor((e.p[1] - R2.b.y0) / R2.st); return i >= 0 && j >= 0 && i < R2.NX && j < R2.NY && R2.comp[j * R2.NX + i] === r.cid; };
    var e0 = roomFinOf(r) || {}, cur = Object.assign({}, e0), pl = rrPlan980(s); delete cur.p; delete cur.auto;
    if (window.RR959 && (off || pl.f)){
      var rr = RR959.init(e0); rr.ones = {}; rr.ue = false; rr.yk = rr.yk || {};
      if (off) rr.sel = null;
      else if (rr.now !== "doma"){ rr.sel = pl.f[0]; if (rr.aft === "none") rr.aft = rr.now === "tatami" ? "wood" : rr.now; if (s === 2) rr.yk.dan = true; }
      var P = RR959.plan(rr, r.area); cur.rr = rr; cur.f = off ? "none" : P.f; cur.cur = RR959.NOW2CUR[rr.now]; cur.t = rr.ft || cur.t;
    }
    if (off){ cur.w = "none"; cur.c = "none"; } else { if (pl.w) cur.w = pl.w; if (pl.c) cur.c = pl.c; }
    Object.keys(cur).forEach(function(k){ if (cur[k] === "" || cur[k] == null) delete cur[k]; });
    S.roomFin = (S.roomFin || []).filter(function(e){ return !at(e); }); S.roomFin.push(Object.assign({ p: r.p.slice() }, cur));
    try { save(); } catch(e){} try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} try { if (typeof drawSpec === "function") drawSpec(); } catch(e){}
  }
  function rrNm980(r){ try { return (typeof roomDispNm366 === "function" && roomDispNm366(r)) || r.label || "部屋"; } catch(e){ return r.label || "部屋"; } }
  function rrSheet980(r){
    var s = STEP980, pl = rrPlan980(s), box = V.ktSh; if (!box){ ktSheet980("ma"); box = V.ktSh; }
    box.textContent = ""; box.dataset.mode = "rr";
    var e0 = null; try { e0 = roomFinOf(r); } catch(e){} var now = ""; try { now = (window.RR959 && e0) ? RR959.short(e0) : ""; } catch(e){}
    var hd = el("div", "display:flex;align-items:flex-start;gap:8px"), tt = el("div", "flex:1;min-width:0");
    tt.appendChild(el("div", "font-size:16px;font-weight:900", rrNm980(r) + "を「" + KT980.STEPS[s - 1] + "」まで裸にして、作り直す"));
    tt.appendChild(el("div", "font-size:12px;color:#5B6673;margin-top:2px", "今：" + (now && now !== "工事なし" ? now : "工事なし")));
    var bx = el("button", BTN, "閉じる"); bx.type = "button"; bx.onclick = function(){ ktSheetEnd980(); };
    hd.appendChild(tt); hd.appendChild(bx); box.appendChild(hd);
    var li = el("div", "font-size:13px;line-height:1.7;padding:6px 10px;border-radius:10px;background:#FFF4F4;color:#7F1D1D");
    li.innerHTML = "床：" + (pl.f ? pl.f[1] : "今のまま") + "<br>壁：" + (pl.w ? RRW980[pl.w] : "今のまま") + "<br>天井：" + (pl.c ? RRW980[pl.c] : "今のまま");
    box.appendChild(li);
    var row = el("div", "display:flex;gap:6px;flex-wrap:wrap");
    var bg = el("button", BTN + ";border:2px solid #C62828;color:#C62828;font-weight:900", "この部屋を作り直す"); bg.type = "button";
    bg.onclick = function(){ rrApply980(r, s, false); ktSheetEnd980(); try { kt980(); } catch(e){} renderNow(); say(rrNm980(r) + "を「" + KT980.STEPS[s - 1] + "」から作り直す見積にしました", 2800); };
    var bn = el("button", BTN, "この部屋は工事なし"); bn.type = "button";
    bn.onclick = function(){ rrApply980(r, s, true); ktSheetEnd980(); try { kt980(); } catch(e){} renderNow(); say(rrNm980(r) + "は工事なしにしました", 2400); };
    var b3 = el("button", BTN, "③で細かく"); b3.type = "button";
    b3.onclick = function(){ ktSheetEnd980(); close(); try { roomFinSheet(r); } catch(e){} };
    row.appendChild(bg); row.appendChild(bn); row.appendChild(b3); box.appendChild(row); box.style.display = "flex"; renderNow();
  }
  /* 押した所の床の点（図面の mm）→ 部屋。骨組みの床まわり・床の仕上げ・床下のコンクリートを押した時 */
  function rrTap980(cx, cy){
    if (S.mode === "zo" || !window.RR959) return false;
    var rc = V.cvs.getBoundingClientRect(), v = new T.Vector2((cx - rc.left) / rc.width * 2 - 1, -((cy - rc.top) / rc.height * 2 - 1));
    place(); cam.updateMatrixWorld(true); var ray = new T.Raycaster(), cand = []; ray.setFromCamera(v, cam);
    ray.intersectObjects(root.children, true).forEach(function(q){ if (!vis980(q.object)) return; var tg = (q.object.userData.tags || [])[q.faceIndex]; if (tg) cand.push({ d: q.distance, p: q.point, fl: tg.k === "floor" }); });
    if (SK980 && SK980.root.visible) ray.intersectObject(SK980.root, true).forEach(function(q){ if (!vis980(q.object)) return; var pp = partOf980(q.object), fl = pp.grp === "yuka" || pp.grp === "kiso" || pp.part === "plyF" || pp.part === "danF"; cand.push({ d: q.distance, p: q.point, fl: fl }); });
    cand.sort(function(a, b){ return a.d - b.d; }); var h = cand[0]; if (!h || !h.fl) return false;
    var r = null, rA = window.roomAt; try { r = rA(h.p.x / K, h.p.z / K); for (var k9 = 0; !r && k9 < 8; k9++){ var an = k9 * Math.PI / 4; r = rA(h.p.x / K + Math.cos(an) * 120, h.p.z / K + Math.sin(an) * 120); } } catch(e){} if (!r) return false;   /* RITTAI の中の roomAt とは別（図面の部屋）。壁の上を押した時は少し横を見る */
    rrSheet980(r); return true;
  }
  function ceilShow(on){
    Object.keys(UNITS).forEach(function(k){ var o = UNITS[k].obj; if (o) o.children.forEach(function(c){ if (c.userData && c.userData.ceil) c.visible = on; }); });
    CEILON = !!on; lightSet(); if (KTD980) try { kt980(); } catch(e){}   /* 天井を消した時（上から）は、日ざしを弱める */
    if (R) R.shadowMap.needsUpdate = true;
  }
