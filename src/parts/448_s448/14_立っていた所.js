  /* ----- 立っていた所を覚える（現場ごと・階ごと。walk2-v1 の中だけ） ----- */
  function posKey(){ return MODEL ? MODEL.pid + ":" + (MODEL.fi || 0) : ""; }
  function posSave(now){
    clearTimeout(tmPos); if (!fp || !MODEL || fpPid !== MODEL.pid || !V || !V.open) return;
    var f = function(){ try { if (!fp || !MODEL) return; var k = posKey(), P = window.WALK2.get("pos"); P = Array.isArray(P) ? P.filter(function(q){ return Array.isArray(q) && q[0] !== k; }) : []; P.unshift([k, Math.round(fp.x / K), Math.round(fp.z / K), Math.round(fp.yaw * 1800 / Math.PI) / 10, Math.round(fp.p * 1800 / Math.PI) / 10]); if (P.length > 16) P.length = 16; window.WALK2.set("pos", P); } catch(e){} };
    if (now) f(); else tmPos = setTimeout(f, 700);
  }
  function posLoad(){
    try {
      var k = posKey(), P = window.WALK2.get("pos"), e = Array.isArray(P) ? P.filter(function(q){ return Array.isArray(q) && q[0] === k; })[0] : null;
      if (!e || !fin(e[1]) || !fin(e[2])) return false;
      var r = roomAt(MODEL, e[1], e[2]); if (!r || !okPt(MODEL, e[1], e[2], 150)) return false;
      fp = { x: e[1] * K, y: Math.min(EYE, r.ch - 200) * K, z: e[2] * K, yaw: (fin(e[3]) ? e[3] : 0) * Math.PI / 180, p: clamp((fin(e[4]) ? e[4] : 0) * Math.PI / 180, -1.2, 1.2), fov: fovFor(r) };
      fpRoom = r.id; fpPid = MODEL.pid; return true;
    } catch(x){ return false; }
  }
  function toPlan(){   /* 図面へ。立体はとじる（立っていた所は覚えておき、戻ると同じ場所・同じ向き）。先にとじてから図面を開く＝図面が、立っていた所の印を描けるように */
    var z = window.ZUMEN; posSave(true);
    close();
    try { if (z && typeof z.open === "function" && !z.isOpen()) z.open(); } catch(e){ warn("図面を開けませんでした", e); }
  }
  /* 部屋の中の立ち位置：いちばん遠い角の少し内側に立ち、部屋の奥を向く */
  function stand(id){
    if (!MODEL){ fp = null; return; }
    if (!MODEL.rooms.length){ var bx = MODEL.box; fp = { x: (bx.x0 + bx.x1) / 2 * K, y: EYE * K, z: (bx.y0 + bx.y1) / 2 * K, yaw: 0, p: -.06, fov: fovUser && fp ? fp.fov : autoFov() }; fpRoom = null; fpPid = MODEL.pid; return; }
    var r = null; MODEL.rooms.forEach(function(q){ if (q.id === id) r = q; }); if (!r) r = MODEL.rooms.slice().sort(function(a, b){ return b.area - a.area; })[0];
    var P = r.poly, cx = 0, cy = 0, i, j, pts = [], xs = P.map(function(q){ return q[0]; }), ys = P.map(function(q){ return q[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), small = Math.min(x1 - x0, y1 - y0) < 1900;
    for (i = 0; i < P.length; i++){ cx += P[i][0]; cy += P[i][1]; } cx /= P.length; cy /= P.length;
    for (i = 0; i < P.length; i++){ var dx = cx - P[i][0], dy = cy - P[i][1], L = Math.hypot(dx, dy) || 1, k = Math.min(.45, 520 / L); pts.push([P[i][0] + dx * k, P[i][1] + dy * k]); }   /* 角の少し内側（CAD-817：700→520。隅から対角線に見る方が奥行きが長く見える） */
    for (i = 1; i < 7; i++) for (j = 1; j < 7; j++) pts.push([x0 + (x1 - x0) * i / 7, y0 + (y1 - y0) * j / 7]);                                                  /* 部屋の中の点 */
    pts.push([cx, cy]);
    var cands = pts.filter(function(q){ return inRoom(q[0], q[1], r); }).map(function(q){ return [q[0], q[1], clearOf(q[0], q[1], r)]; });
    var free = function(c){ return !MODEL.blocks.some(function(b){ return c[0] > b[0] && c[0] < b[2] && c[1] > b[1] && c[1] < b[3]; }); };
    var ok = cands.filter(function(c){ return c[2] >= 300 && free(c); });
    if (!ok.length) ok = cands.filter(function(c){ return c[2] >= 300; });
    if (!ok.length){ cands.sort(function(a, b){ return b[2] - a[2]; }); ok = [cands[0] || [cx, cy, 0]]; }
    var ND = 24, bestS = -1, me = ok[0], yaw = 0;                     /* 壁から離れていて、いちばん遠くまで広く見渡せる所と向きを選ぶ */
    ok.forEach(function(c){
      var fl = [], k2, n2, s;
      for (k2 = 0; k2 < ND; k2++){ var an = k2 / ND * 6.283185; fl.push(Math.min(freeLen(c[0], c[1], Math.sin(an), -Math.cos(an), r), 12000)); }
      for (k2 = 0; k2 < ND; k2++){ s = 0; for (n2 = -2; n2 <= 2; n2++) s += fl[(k2 + n2 + ND) % ND]; if (s > bestS){ bestS = s; me = c; yaw = k2 / ND * 6.283185; } }
    });
    fp = { x: me[0] * K, y: Math.min(EYE, r.ch - 200) * K, z: me[1] * K, yaw: yaw, p: small ? -.16 : -.06, fov: fovUser && fp ? fp.fov : (small ? Math.max(autoFov(), 100) : autoFov()) };
    fpRoom = r.id; fpPid = MODEL.pid;
  }
  function ringsOf(r){ return [r.poly].concat(r.holes); }
  function segD(x, y, ax, ay, bx, by){ var ex = bx - ax, ey = by - ay, L2 = ex * ex + ey * ey, tt = L2 > 0 ? clamp(((x - ax) * ex + (y - ay) * ey) / L2, 0, 1) : 0; return Math.hypot(x - ax - ex * tt, y - ay - ey * tt); }
  function clearOf(x, y, r){   /* 部屋のふちと、部屋の中に立つ壁からの離れ（mm） */
    var m = 1e9;
    ringsOf(r).forEach(function(Q){ for (var i = 0; i < Q.length; i++){ var a = Q[i], b = Q[(i + 1) % Q.length], d = segD(x, y, a[0], a[1], b[0], b[1]) - 75; if (d < m) m = d; } });
    MODEL.segs.forEach(function(s){ var d = segD(x, y, s[0], s[1], s[2], s[3]) - s[4]; if (d < m) m = d; });
    return m;
  }
  function freeLen(x, y, dx, dy, r){   /* 点から向き(dx,dy)へ進んで、部屋のふちか壁に当たるまでの距離 */
    var best = 1e9;
    function hit(ax, ay, bx, by, pad){ var ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) return; var tt = ((ax - x) * ey - (ay - y) * ex) / den, uu = ((ax - x) * dy - (ay - y) * dx) / den; if (tt > 1 && uu >= 0 && uu <= 1 && tt - pad < best) best = Math.max(0, tt - pad); }
    ringsOf(r).forEach(function(Q){ for (var i = 0; i < Q.length; i++) hit(Q[i][0], Q[i][1], Q[(i + 1) % Q.length][0], Q[(i + 1) % Q.length][1], 0); });
    MODEL.segs.forEach(function(s){ hit(s[0], s[1], s[2], s[3], s[4]); });
    return best;
  }
  function roomOfFp(){ if (!fp || !MODEL) return null; var x = fp.x / K, y = fp.z / K, hit = null; MODEL.rooms.forEach(function(r){ if (!hit && inRoom(x, y, r)) hit = r.id; }); return hit; }
  /* 外まわり（CAD-688）：空・地面・犬走り・基礎・水切り・ポーチ・塀と生垣。見た目だけ（家のデータ・見積とは無関係）。
     タップや歩く計算には入れない（root の外に置く）。外形が変わった時だけ作り直す */
  function skyTex(){
    var c = document.createElement("canvas"); c.width = 1024; c.height = 512; var g = c.getContext("2d"), r = rng(688), gr = g.createLinearGradient(0, 0, 0, 256), i;
    gr.addColorStop(0, "#5b97d4"); gr.addColorStop(.55, "#9cc4ea"); gr.addColorStop(.9, "#dcebf7"); gr.addColorStop(1, "#f1f6fa"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
    gr = g.createLinearGradient(0, 256, 0, 512); gr.addColorStop(0, "#d9d6cb"); gr.addColorStop(.2, "#c9c4b6"); gr.addColorStop(1, "#c9c4b6"); g.fillStyle = gr; g.fillRect(0, 256, 1024, 256);
    g.save(); g.shadowColor = "rgba(255,255,255,.9)"; g.shadowBlur = 26;   /* 雲 */
    for (i = 0; i < 16; i++){ g.fillStyle = "rgba(255,255,255," + (.25 + r() * .3).toFixed(2) + ")"; g.beginPath(); g.ellipse(60 + r() * 900, 70 + r() * 130, 40 + r() * 70, 8 + r() * 12, 0, 0, 6.2832); g.fill(); }
    g.restore(); g.save(); g.shadowBlur = 5;   /* 遠くの家と木（ぼんやり） */
    for (i = 0; i < 130; i++){
      var x = 16 + r() * 992, hgt = 2 + r() * 4.5, wd = 5 + r() * 12;
      if (r() < .5){ g.shadowColor = "rgba(96,120,96,.7)"; g.fillStyle = "rgba(" + Math.round(104 + r() * 30) + "," + Math.round(132 + r() * 26) + "," + Math.round(108 + r() * 20) + ",.75)"; g.beginPath(); g.ellipse(x, 257 - hgt * .8, wd * .55, hgt, 0, 0, 6.2832); g.fill(); }
      else { g.shadowColor = "rgba(150,150,150,.6)"; g.fillStyle = "rgba(" + Math.round(214 + r() * 26) + "," + Math.round(210 + r() * 24) + "," + Math.round(200 + r() * 24) + ",.9)"; g.fillRect(x, 257 - hgt, wd, hgt); g.fillStyle = "rgba(128,130,136,.8)"; g.beginPath(); g.moveTo(x - 1, 257 - hgt); g.lineTo(x + wd / 2, 257 - hgt - 1.5 - r() * 1.5); g.lineTo(x + wd + 1, 257 - hgt); g.closePath(); g.fill(); }
    }
    g.restore(); g.fillStyle = "rgba(241,246,250,.42)"; g.fillRect(0, 244, 1024, 14);   /* かすみ */
    var t = new T.CanvasTexture(c); if ("colorSpace" in t) t.colorSpace = T.SRGBColorSpace; return t;
  }
  var SKYTEX1156 = null;   /* CAD-1156：空の絵（雲・遠くの家）は1回だけ描いて使い回す（外に出入りするたびに描き直すと重い） */
  function outBuild(){
    if (!scene || !T) return;
    var M = MODEL, sig = (M && M.outl) ? JSON.stringify([M.outl, M.fi, M.doors.filter(function(d){ return d.ext; }).map(function(d){ return [d.x, d.y, d.w, d.zb, d.entry]; })]) : "";
    if (sig && window.ROOF973 && ROOF973.sig3d) try { sig += "|" + ROOF973.sig3d(M); } catch(e){}
    if (sig) sig += "|soto:" + (sotoOn() ? 1 + ":" + SOTO.up + ":" + SOTO.skins.length : 0);   /* CAD-1091：外の見え方（屋根をのせる・2階の皮）が変わったら作り直す */   /* CAD-973：屋根（Opus）。屋根の形・のせる／はずすが変わったら作り直す */
    if (OUTG && sig === OUTSIG) return;
    if (OUTG){ scene.remove(OUTG); OUTG.traverse(function(o){ if (o.geometry) try { o.geometry.dispose(); } catch(e){} if (o.userData && o.userData.sky1151 && o.material) try { o.material.dispose(); } catch(e){} }); OUTG = null; }   /* CAD-1156：空の材も捨てる（空の絵は使い回す） */
    OUTSIG = sig; if (!sig) return;
    var G = new T.Group(), acc = new Acc(), O = ring(M.outl), n = O.length, sgA = polyArea(O) > 0 ? 1 : -1, os = -sgA, gl = GL - (M.fi || 0) * kaiH1208(), i;   /* os＝外向きが ＋t か −t か。2階を見ている時は、地面をその分だけ下げる */
    var xs = O.map(function(p){ return p[0]; }), ys = O.map(function(p){ return p[1]; }), b = { x0: Math.min.apply(null, xs), y0: Math.min.apply(null, ys), x1: Math.max.apply(null, xs), y1: Math.max.apply(null, ys) }, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
    var ext = M.doors.filter(function(d){ return d.ext; }), ent = ext.filter(function(d){ return d.entry; })[0] || null, HG = 60000;
    var partsAll = [], accG = new Acc(), sq = [[cx - HG, cy - HG], [cx + HG, cy - HG], [cx + HG, cy + HG], [cx - HG, cy + HG]], allP = sq.concat(O);   /* 地面は、家の外形の外だけ（家の中を見ている時に、床の下の地面を描く手間をなくす） */
    T.ShapeUtils.triangulateShape(sq.map(function(q){ return new T.Vector2(q[0], q[1]); }), [O.map(function(q){ return new T.Vector2(q[0], q[1]); })]).forEach(function(t){
      var a = allP[t[0]], b2 = allP[t[1]], c = allP[t[2]];
      accG.tri("o_ground", [a[0] * K, gl * K, a[1] * K], [b2[0] * K, gl * K, b2[1] * K], [c[0] * K, gl * K, c[1] * K], [0, 1, 0], [a[0] * K, a[1] * K], [b2[0] * K, b2[1] * K], [c[0] * K, c[1] * K], null);
    });
    partsAll.push(accG);
    if (!M.fi) for (i = 0; i < n; i++){   /* 外形の辺ごと：犬走り・基礎・水切り。外へ出る扉が床より下がる所は、基礎をその分だけ欠く */
      var p = O[i], q = O[(i + 1) % n], Ln = Math.hypot(q[0] - p[0], q[1] - p[1]); if (Ln < 40) continue;
      var fr = { a: p, ux: (q[0] - p[0]) / Ln, uy: (q[1] - p[1]) / Ln }, cuts = [], at = -62, T2 = function(a, c){ return os > 0 ? [a, c] : [-c, -a]; }, tf = T2(46, 60), tm = T2(54, 86), ti = T2(60, 560);
      ext.forEach(function(d){ var dx = d.x - p[0], dy = d.y - p[1], s = dx * fr.ux + dy * fr.uy; if (Math.abs(dx * fr.uy - dy * fr.ux) < 100 && s > 0 && s < Ln && d.zb < -8) cuts.push([s - d.w / 2 - 34, s + d.w / 2 + 34, d.zb]); });
      cuts.sort(function(x, y){ return x[0] - y[0]; }); cuts.push([Ln + 62, Ln + 62, 0]);
      cuts.forEach(function(c){
        if (c[0] - at > 1){ fbox(acc, fr, at, c[0], tf[0], tf[1], gl, 0, [os > 0 ? "o_fnd" : null, os > 0 ? null : "o_fnd", "o_fnd", "o_fnd", null, null], null); fbox(acc, fr, at, c[0], tm[0], tm[1], -48, -30, "o_mizu", null); }
        if (c[1] - c[0] > 1) fbox(acc, fr, c[0], c[1], tf[0], tf[1], gl, c[2] - 24, [os > 0 ? "o_fnd" : null, os > 0 ? null : "o_fnd", null, null, "o_fnd", null], null);
        at = c[1];
      });
      fbox(acc, fr, -560, Ln + 560, ti[0], ti[1], gl, gl + 30, [null, null, null, null, "o_inu", null], null);
    }
    if (!M.fi) ext.forEach(function(d){   /* ポーチ：外へ出る扉の前。上面は扉の下端より 20 下。地面まで遠い時は、一段足す */
      if (!d.entry && !(d.zb < -8)) return;
      var od = -d.nIn, frp = { a: [d.x - d.ux * d.w / 2, d.y - d.uy * d.w / 2], ux: d.ux, uy: d.uy }, top = d.zb - 20, P2 = function(a, c){ return od > 0 ? [a, c] : [-c, -a]; }, t1 = P2(d.half + 14, d.half + 1250), t2 = P2(d.half + 1250, d.half + 1560);
      if (!(top - gl > 30)) return;
      fbox(acc, frp, -320, d.w + 320, t1[0], t1[1], gl, top, ["o_porchS", "o_porchS", "o_porchS", "o_porchS", "o_porch", null], null);
      if (top - gl > 260) fbox(acc, frp, -320, d.w + 320, t2[0], t2[1], gl, gl + Math.round((top - gl) / 2), ["o_porchS", "o_porchS", "o_porchS", "o_porchS", "o_porch", null], null);
    });
    var F = 4200, HD = 3850, sides = [[b.x0 - F, b.y0 - F, b.x1 + F, b.y0 - F, 0, -1], [b.x1 + F, b.y0 - F, b.x1 + F, b.y1 + F, 1, 0], [b.x1 + F, b.y1 + F, b.x0 - F, b.y1 + F, 0, 1], [b.x0 - F, b.y1 + F, b.x0 - F, b.y0 - F, -1, 0]];
    sides.forEach(function(sd){   /* 塀と生垣（敷地のまわり）。玄関の正面は、門の分だけあける */
      var Ls = Math.hypot(sd[2] - sd[0], sd[3] - sd[1]), frs = { a: [sd[0], sd[1]], ux: (sd[2] - sd[0]) / Ls, uy: (sd[3] - sd[1]) / Ls }, gap = null, parts = [[-60, Ls + 60]], OP = partsAll;
      if (ent){ var eox = -ent.nIn * -ent.uy, eoy = -ent.nIn * ent.ux; if (eox * sd[4] + eoy * sd[5] > .7){ var sg2 = (ent.x - sd[0]) * frs.ux + (ent.y - sd[1]) * frs.uy; gap = [sg2 - 1300, sg2 + 1300]; parts = [[-60, gap[0]], [gap[1], Ls + 60]]; } }
      var accS = new Acc();
      parts.forEach(function(pt){
        fbox(accS, frs, pt[0], pt[1], -60, 60, gl, gl + 1250, "o_fence", null);
        fbox(accS, frs, pt[0] + 300, pt[1] - 300, 100, 100 + (F - HD) + 250, gl, gl + 1500, "o_hedge", null);
      });
      OP.push(accS);
    });
    partsAll.push(acc); var ntri = 0;
    partsAll.forEach(function(ac){ var m = ac.mesh(); if (!m) return; m.traverse(function(o){ if (o.isMesh){ o.castShadow = false; o.renderOrder = 9; } }); ntri += m.userData.tris || 0; G.add(m); });   /* 家の後に描く（壁に隠れる所は、描く手間がかからない）。形は、地面・家のまわり・塀の辺ごとに分ける（視界の外は描かない） */
    var sky = new T.Mesh(new T.SphereGeometry(150, 40, 20), new T.MeshBasicMaterial({ map: SKYTEX1156 || (SKYTEX1156 = skyTex()), side: T.BackSide, depthWrite: false, fog: false })); sky.material.toneMapped = false; sky.userData.sky1151 = 1; sky.position.set(cx * K, gl * K, cy * K); sky.renderOrder = 10;   /* 空は、不透明な物のいちばん最後（窓の中など、見えている所だけ塗る） */ sky.frustumCulled = false; sky.name = "sky"; G.add(sky);
    G.userData.tris = ntri; G.userData.gl = gl;
    var rt1156 = 0; try { rt1156 = sotoRoof(G, M) || 0; G.userData.tris += rt1156; } catch(e){ try { console.warn("[CAD-973]", e); } catch(x){} }   /* CAD-1091：外の見え方の時は、いつも屋根をのせる（sotoRoof） */
    try { G.userData.tris += sotoSkins(G, rt1156 > 0); } catch(e){ warn("2階の外壁を作れませんでした", e); }   /* CAD-1091：階の間・2階の外壁（皮） */   /* CAD-973：屋根と、外壁の上（妻の三角・軒の帯） */
    OUTG = G; scene.add(G);
    if (KN1140.on) try { nlOut1151(true); } catch(e){}   /* CAD-1151：夜の間に外を作り直しても、空は夜の色 */
    if (KTD980) try { kt980(); } catch(e){}   /* CAD-980：屋根・基礎の見せ方を工程に合わせる */
  }
  function outVis(){
    if (!OUTG || !cam) return;
    var on = STEP980 < 7 || VIEW !== "eye" || !MODEL || !!MODEL.outAlways || !!POSE || !!SOTO.out, ops = (MODEL && MODEL.outOps) || [], v = OUTV || (OUTV = new T.Vector3()), pm = cam.projectionMatrix.elements, NR = .05, OD = [0, 1, 3, 2], i, j, k, o, hw, sg, P, Q, a, b, t, x0, x1, y0, y1;
    if (!on){
      cam.updateMatrixWorld(true);
      for (i = 0; i < ops.length && !on; i++){
        o = ops[i]; hw = o[4] / 2; P = []; Q = [];
        for (j = 0; j < 4; j++){ sg = (j & 1) ? hw : -hw; v.set((o[0] + o[2] * sg) * K, ((j & 2) ? o[6] : o[5]) * K, (o[1] + o[3] * sg) * K).applyMatrix4(cam.matrixWorldInverse); P.push([v.x, v.y, v.z]); }
        for (k = 0; k < 4; k++){   /* 開口の四角を、カメラのすぐ前の面で切る（後ろに回った分を捨てる） */
          a = P[OD[k]]; b = P[OD[(k + 1) % 4]];
          if (a[2] < -NR) Q.push(a);
          if ((a[2] < -NR) !== (b[2] < -NR)){ t = (-NR - a[2]) / (b[2] - a[2]); Q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, -NR]); }
        }
        if (!Q.length) continue;
        x0 = y0 = 1e9; x1 = y1 = -1e9;
        Q.forEach(function(q){ var nx = pm[0] * q[0] / -q[2], ny = pm[5] * q[1] / -q[2]; if (nx < x0) x0 = nx; if (nx > x1) x1 = nx; if (ny < y0) y0 = ny; if (ny > y1) y1 = ny; });
        if (x1 > -1.1 && x0 < 1.1 && y1 > -1.1 && y0 < 1.1) on = true;   /* 開口が画面にかかる */
      }
    }
    if (OUTG.visible !== on) OUTG.visible = on;
    if (SOTO.H && SOTO.H.visible !== on) SOTO.H.visible = on;   /* CAD-1156：家の中にいる間は、外の面の色も描かない */
    if (SOTO.AH && SOTO.AH.visible !== on) SOTO.AH.visible = on;   /* CAD-1163：足場も */
  }
  /* 触った場所を知らせる口（Fable の作業番号 689）。Opus の「触って候補」（候補の表 KOHO・候補の帯・置いた記録・見積へのつなぎ）が使う。
     hitOf＝画面の点 → 触った場所。どれにも sx・sy（画面の点）と view（eye／top）。
     壁：{kind:"wall", wall, side, room, name, u, z, x, y, floor, ch}（wall＝壁の id、side＝面（＋1／−1）、u＝壁の a からの距離、z＝FL からの高さ。MADO.write の fx の wall・side・u・z にそのまま使える）
     床：{kind:"floor", room, name, x, y, floor}／天井：{kind:"ceil", room, name, x, y, ch}／置いてある物：{kind:"thing", list, id, i, k, room, name, x, y, z}／建具：{kind:"sash", id, room, name, x, y, z}／何も無い所：null */
  function wallD(id){ var w = null; if (MODEL) MODEL.units.forEach(function(u){ if (u.key === "w:" + id) w = u.d; }); return w; }
  function hitOf(cx, cy, near){
    if (!R || !MODEL || !fp || !V || !V.open) return null;
    var rc = V.cvs.getBoundingClientRect(), nx = (cx - rc.left) / rc.width * 2 - 1, ny = -((cy - rc.top) / rc.height * 2 - 1);
    if (!(rc.width > 0) || !(rc.height > 0) || !(nx >= -1 && nx <= 1 && ny >= -1 && ny <= 1)) return null;
    place(); cam.updateMatrixWorld(true);
    var ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2(nx, ny), cam);
    var hits = ray.intersectObjects(root.children, true), i, h, tg, x, y, z, o = null, wu, rm, off, ti;
    for (i = 0; i < hits.length; i++){
      h = hits[i]; tg = (h.object.userData.tags || [])[h.faceIndex] || null;
      if (KTD980 && !vis980(h.object)) continue;   /* CAD-980：工程で消している壁・天井・器具は触れない（その奥を見る） */
      if (!tg || tg.k === "ghost" || tg.k === "gone" || (VIEW === "top" && tg.k === "ceil")) continue;   /* 札の無い面（巾木・陰の帯など）は飛ばして、その奥を見る */
      x = Math.round(h.point.x / K); y = Math.round(h.point.z / K); z = Math.round(h.point.y / K); rm = null;
      if (tg.k === "face"){
        wu = wallD(tg.wall); if (!wu) break;
        rm = tg.room ? roomById(tg.room) : null; off = (tg.side < 0 ? -1 : 1) * (wu.th / 2 + 60);
        var rmid1151 = tg.room || null, dxz1151 = Math.hypot(ray.ray.direction.x, ray.ray.direction.z);   /* CAD-1151（翔伍 12/15 LDKの壁で「UBの間接照明」）：触った面の部屋は、見ている側の部屋。光の筋を15cm戻った所の部屋が札とちがう時は、そちらにする */
        if (dxz1151 > .05){ var rq1151 = roomAt(MODEL, x - ray.ray.direction.x / dxz1151 * 150, y - ray.ray.direction.z / dxz1151 * 150); if (rq1151 && rq1151.id !== rmid1151){ rmid1151 = rq1151.id; rm = rq1151; } }
        o = { kind: "wall", wall: tg.wall, side: tg.side < 0 ? -1 : 1, room: rmid1151, u: Math.round((x - wu.a[0]) * wu.ux + (y - wu.a[1]) * wu.uy), z: z, x: x, y: y, lv: lvOf(MODEL, x - wu.uy * off, y + wu.ux * off), ch: rm ? rm.ch : MODEL.ch };
        if (wu.sw) wu.sw.forEach(function(q){ if (q.sd === o.side && o.u >= q.s0 - 2 && o.u <= q.s1 + 2){ o.sw = q.k; o.ksz = q.kz; } });   /* CAD-1151：吹き抜けの壁（sw＝"up" 1階から見上げる／"dn" 2階から見下ろす、ksz＝2階の床の高さ） */
        if (tg.ksm) o.ksm = 1;   /* CAD-1151：胴見切りを触った */
      } else if (tg.k === "floor" || tg.k === "step"){
        rm = (tg.room && roomById(tg.room)) || roomAt(MODEL, x, y);
        o = { kind: "floor", room: rm ? rm.id : null, x: x, y: y, lv: lvOf(MODEL, x, y), step: tg.k === "step" ? 1 : 0 };   /* CAD-1127：step＝段（上がり框）を触った */
      } else if (tg.k === "ceil"){ rm = roomById(tg.room); o = { kind: "ceil", room: tg.room || null, x: x, y: y, ch: rm ? rm.ch : MODEL.ch }; }
      else if (tg.k === "thing"){ ti = (MODEL.ti && MODEL.ti[tg.id]) || {}; rm = roomAt(MODEL, x, y); o = { kind: "thing", list: tg.list, id: tg.id, i: fin(ti.i) ? ti.i : null, k: ti.k || null, room: rm ? rm.id : null, x: x, y: y, z: z }; }
      else if (tg.k === "sash"){ rm = roomOfFp() ? roomById(roomOfFp()) : null; o = { kind: "sash", id: tg.id, room: rm ? rm.id : null, x: x, y: y, z: z }; }
      break;   /* 壁の木口など、ほかの面は「何も無い所」 */
    }
    if (o){ o.name = rm ? (rm.name || "") : ""; o.sx = Math.round(cx); o.sy = Math.round(cy); o.view = VIEW; o.fi = MODEL.fi || 0; o.floor = o.fi; }   /* fi・floor＝今見ている階の番号（0＝1階）。床の高さは lv */
    /* CAD-940（翔伍 12/07 の録画「コンセントが選択しにくい」）：壁・床・天井に当たった時、指1本分（12・24・36pt）の近くに置いてある物（コンセント・スイッチなど）があれば、その物を選ぶ。
       床の範囲（tatami・zones）と下の階の段は、物として拾わない */
    if (!near && o && (o.kind === "wall" || o.kind === "floor" || o.kind === "ceil")){
      var RAD = [12, 24, 36], k, a, q;   /* 指の幅ぐらい（36pt）まで。近い方から */
      for (k = 0; k < RAD.length; k++) for (a = 0; a < 8; a++){
        q = hitOf(cx + Math.cos(a * Math.PI / 4) * RAD[k], cy + Math.sin(a * Math.PI / 4) * RAD[k], true);
        if (q && q.kind === "thing" && q.list !== "tatami" && q.list !== "zones" && q.list !== "below"){ q.sx = Math.round(cx); q.sy = Math.round(cy); return q; }
      }
    }
    return o;
  }
  function touchTap(cx, cy){ var f = TOUCH, ht = hitOf(cx, cy); SQH = ht; try { f(ht, "tap"); } catch(e){ warn("触った場所の知らせ先で、うまくいきませんでした", e); } }
  function touchSet(fn, opt){   /* fn(hit, わけ) を渡すと、タップが「歩く」から「触った場所を知らせる」に替わる。opt.walk＝足あとのタップだけは今までどおり歩く */
    if (typeof fn !== "function"){ touchEnd(null); return false; }
    var w0 = !!TOUCH && !TWALK; TOUCH = fn; TWALK = !!(opt && opt.walk);
    if ((!!TOUCH && !TWALK) !== w0 && V && V.open){ footBuild(); ask(); }
    return true;
  }
  function touchEnd(why){   /* 知らせ先を外す：タップは元どおり（足あとへ歩く）。知らせ先には (null, わけ) で1回知らせる */
    var f = TOUCH, w0 = !!TOUCH && !TWALK; TOUCH = null; TWALK = false; markAt(null);
    if (why === "close") barSet(null);
    else if (w0 && V && V.open){ footBuild(); ask(); }
    if (f && why){ try { f(null, why); } catch(e){ warn("触った場所の知らせ先で、うまくいきませんでした", e); } }
  }
  function markAt(hit, w, hh){   /* 触った所に、青い印（置く前の目印）。w・hh＝印の大きさ（mm。置く物の大きさに合わせられる） */
    if (MARKO){ if (scene) scene.remove(MARKO); try { MARKO.geometry.dispose(); } catch(e){} MARKO = null; ask(); }
    MARKP = null;   /* CAD-847：一緒に歩く相手に見せる指さし（青い印の場所・向き・大きさ） */
    if (SEL910) selSet910(null);   /* CAD-910：物の枠も外す */
    if (!hit || !MODEL || !scene || !T) return null;
    w = (fin(w) && w > 0) ? w : 240; hh = (fin(hh) && hh > 0) ? hh : 240;
    var wu, sd, t, px, py, pz, ry = 0, rx = 0;
    if (hit.kind === "wall"){
      wu = wallD(hit.wall); if (!wu || !fin(hit.u) || !fin(hit.z)) return null;
      sd = hit.side < 0 ? -1 : 1; t = sd * (wu.th / 2 + 16); px = wu.a[0] + wu.ux * hit.u - wu.uy * t; py = wu.a[1] + wu.uy * hit.u + wu.ux * t; pz = hit.z;
      ry = Math.atan2(-wu.uy * sd, wu.ux * sd);
    } else if (hit.kind === "floor" || hit.kind === "ceil"){
      if (!fin(hit.x) || !fin(hit.y)) return null;
      px = hit.x; py = hit.y; pz = hit.kind === "ceil" ? (fin(hit.ch) ? hit.ch : MODEL.ch) - 6 : lvOf(MODEL, hit.x, hit.y) + 16;
      rx = hit.kind === "ceil" ? Math.PI / 2 : -Math.PI / 2;
    } else return null;
    var m;
    if (MYCOL869){ var c869 = new T.Color(MYCOL869.c); m = new T.Group(); m.add(new T.Mesh(new T.PlaneGeometry(w * K, hh * K), new T.MeshBasicMaterial({ color: c869, transparent: true, opacity: .35, side: T.DoubleSide, depthWrite: false }))); m.add(new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(w * K * 1.08, hh * K * 1.08)), new T.LineBasicMaterial({ color: c869 }))); }   /* CAD-869：一緒に歩く間は、自分の色の印（相手のスマホと同じ色・同じ形） */
    else m = new T.Mesh(new T.PlaneGeometry(w * K, hh * K), mat("mark3"));
    m.rotation.set(rx, ry, 0); m.position.set(px * K, pz * K, py * K); m.renderOrder = 5; MARKO = m; scene.add(m); ask();
    MARKP = [Math.round(px), Math.round(py), Math.round(pz), Math.round(rx * 1000) / 1000, Math.round(ry * 1000) / 1000, Math.round(w), Math.round(hh)];
    return { x: Math.round(px), y: Math.round(py), z: Math.round(pz), w: w, h: hh };
  }
  function barSet(node){   /* 候補の帯などを、立体の下のボタンの列のすぐ上に差し込む（立体の絵はその分だけ縮む＝絵に被らない） */
    if (HOLD911){ HOLD911.set = 1; HOLD911.node = (node && node.nodeType === 1) ? node : null; return !!HOLD911.node; }   /* CAD-911：つまんだ指を離すまで、帯は動かさない */
    var v = V || frame();
    if (BARE && BARE.parentNode === v.bot) v.bot.removeChild(BARE);
    BARE = null;
    if (node && node.nodeType === 1){ v.bot.insertBefore(node, v.bot.firstChild); BARE = node; }
    if (v.open && R){ resize(); renderNow(); }
    return !!BARE;
  }
  function btnSet(key, label, fn){   /* 下のボタンの列に、ボタンを1つ足す（［設定］の左）。label を null にすると外す。見た目はほかのボタンと同じ */
    var v = V || frame(), b = XB[key];
    if (b){ if (b.parentNode) b.parentNode.removeChild(b); delete XB[key]; }
    if (!label || typeof fn !== "function"){ rowFit(); return null; }
    b = el("button", BTN + ";padding:0 10px", String(label)); b.type = "button";
    b.onclick = function(){ sheetShow(false); try { fn(); } catch(e){ warn("足したボタンの先で、うまくいきませんでした", e); } };
    v.row.insertBefore(b, v.bSet); XB[key] = b; rowFit();
    return b;
  }
  function rowFit(){   /* 下のボタンの列が横にはみ出す時は、ボタンの左右の余白とすき間を詰める（ボタンが画面の外に隠れないように。高さ 44 はそのまま） */
    if (!V || !V.open) return;
    var row = V.row, bs = row.children, st = [[10, 6], [8, 6], [6, 6], [5, 4], [3, 3]], i, k;
    for (k = 0; k < bs.length; k++){ if (bs[k].id === "rUndo1039" || bs[k].id === "rRedo1039") continue; if (bs[k].style.fontSize === "12px") bs[k].style.fontSize = "14px"; bs[k].style.letterSpacing = ""; }   /* CAD-1091：小さくした字を、いったん元（14px）に戻してから測る */
    if (V.bHome && V.bHome.firstChild && V.bHome.firstChild.style && V.bHome.firstChild.style.fontSize === "12px"){ V.bHome.firstChild.style.fontSize = "14px"; if (V.bHome.lastChild !== V.bHome.firstChild && V.bHome.lastChild.style) V.bHome.lastChild.style.fontSize = "11.5px"; }
    for (i = 0; i < st.length; i++){
      for (k = 0; k < bs.length; k++) bs[k].style.padding = "0 " + st[i][0] + "px";
      row.style.gap = st[i][1] + "px";
      if (row.scrollWidth <= row.clientWidth + .5) break;
    }
    var tight1091 = row.scrollWidth > row.clientWidth + .5;   /* CAD-1091：それでもはみ出す時（ボタンが7つ＋金額が長い時）は、字を少し小さくして、最後のボタンが隠れないようにする */
    for (k = 0; k < bs.length; k++){ if (bs[k].id === "rUndo1039" || bs[k].id === "rRedo1039") continue; if (tight1091) bs[k].style.fontSize = "12px"; bs[k].style.letterSpacing = tight1091 ? "-.4px" : ""; }
    if (tight1091 && V.bHome && V.bHome.firstChild && V.bHome.firstChild.style){ V.bHome.firstChild.style.fontSize = "12px"; if (V.bHome.lastChild !== V.bHome.firstChild && V.bHome.lastChild.style) V.bHome.lastChild.style.fontSize = "10.5px"; }
    if (tight1091 && row.scrollWidth > row.clientWidth + .5) for (k = 0; k < bs.length; k++) bs[k].style.padding = "0 1px";
  }
