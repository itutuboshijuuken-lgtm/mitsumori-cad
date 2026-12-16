  /* ===== CAD-1091：外に出る（外を歩く）と、外の面（外の工事で、面を押して選ぶ）。Fable 12/14 =====
     翔伍 12/14「外壁って正直平面図とかいらない。立体で外から見た感じで、ここを工事するって選べた方が一番わかりやすい」
     　　　　　「後に外構もこのアプリに入れていきたいから、外を歩くは必須」
     ・外に出る：部屋の名前の列の［外］／［上から］で家の外の地面をタップ／玄関・勝手口を歩いて出る。
       外では、目の高さは地面から。屋根と、2階の外壁（皮）も見せる。敷地の塀の内側だけ歩ける。
     ・外の面：アプリの側（src/soto1091.js）が、面（1辺×階）と、足りない外壁の皮（階の間・2階）を渡す。
       ここは「描く」と「指で押した面を返す」だけ（面積・見積は知らない）。
     ・高さは、1階の床（FL＝0）から。外の工事の間と外にいる間は、1階の家にしておく（2階は皮で見せる）。 */
  var SOTO = { out: false, show: false, pick: null, end: null, faces: [], skins: [], lids: [], mark: null, up: 0, upCh: 0, H: null, rm: null, ring: null, mats: null, hint: 0 };
  var SOTO_OFF = 76, SOTO_YARD = 3400;
  function sotoRing(){ if (!MODEL) return null; if (SOTO.rm !== MODEL){ SOTO.rm = MODEL; SOTO.ring = MODEL.outl ? ring(MODEL.outl) : null; } return SOTO.ring; }
  function sotoOutAt(x, y){ var O = sotoRing(); return !!(O && O.length > 2 && !inPoly(x, y, O)); }
  function sotoOn(){ return !!(SOTO.out || SOTO.show) && !!MODEL && !(MODEL.fi > 0); }   /* 外の見え方（屋根・皮）にするか */
  function sotoClamp(x, y){ var b = MODEL.box; return [clamp(x, b.x0 - SOTO_YARD, b.x1 + SOTO_YARD), clamp(y, b.y0 - SOTO_YARD, b.y1 + SOTO_YARD)]; }   /* 塀の内側まで */
  function sotoRefresh(){ OUTSIG = ""; try { outBuild(); outVis(); sotoMarks(); } catch(e){ warn("外まわりを作り直せませんでした", e); } ask(); }
  function sotoSync(){   /* 外にいるか（目線で、足もとが外形の外）を見直す。変わった時だけ、外まわり（屋根・皮）を作り直す */
    if (!fp || !MODEL) return;
    var o = VIEW === "eye" && !(MODEL.fi > 0) && sotoOutAt(fp.x / K, fp.z / K), r;
    if (o === SOTO.out) return;
    var was = sotoOn(); SOTO.out = o;
    if (o){ fpRoom = null; fp.y = EYE * K; } else { r = roomOfFp(); if (r) fpRoom = r; }
    if (sotoOn() !== was) sotoRefresh(); else outVis();   /* CAD-1156（翔伍 12/16「外から中にはいったら重たくなる」）：外の工事の間は、出入りのたびに外まわり（空・塀・屋根）を作り直さない */
    chips();
    if (o && !SOTO.hint){ SOTO.hint = 1; say("家の外です。左の丸で歩けます。地面をタップしても進めます。", 4600); }
  }
  function sotoSpot(){   /* 外に立つ場所の決まり：玄関の正面 3m（玄関が無ければ、いちばん長い辺の前）。家の方を向く */
    var M = MODEL, O = sotoRing(), e = null, i, bi = -1, bl = 0, x, y, nx, ny;
    if (!M || !O || O.length < 3) return null;
    M.doors.forEach(function(d){ if (d.entry && !e) e = d; });
    if (e){ nx = e.uy * e.nIn; ny = -e.ux * e.nIn; x = e.x + nx * 3000; y = e.y + ny * 3000; if (sotoOutAt(x, y)) return { x: x, y: y, yaw: Math.atan2(-nx, ny) }; }
    for (i = 0; i < O.length; i++){ var a = O[i], b = O[(i + 1) % O.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > bl){ bl = L; bi = i; } }
    if (bi < 0) return null;
    var p = O[bi], q = O[(bi + 1) % O.length], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; nx = (q[1] - p[1]) / bl; ny = -(q[0] - p[0]) / bl;
    if (!sotoOutAt(mx + nx * 30, my + ny * 30)){ nx = -nx; ny = -ny; }
    return { x: mx + nx * 3000, y: my + ny * 3000, yaw: Math.atan2(-nx, ny) };
  }
  function outGo(x, y, yaw){   /* 外に出る。場所を渡さなければ、決まりの場所（sotoSpot） */
    if (!MODEL || !fp || POSE || !R) return false;
    try { folStop1068("room"); } catch(e){}
    if ((MODEL.fi || 0) !== 0 && !floorGo(0)) return false;
    var q = (fin(x) && fin(y)) ? { x: x, y: y, yaw: yaw } : sotoSpot(); if (!q) return false;
    var c = sotoClamp(q.x, q.y), p = push(c[0], c[1]), b = MODEL.box;
    if (!sotoOutAt(p[0], p[1])) return false;
    var yw = fin(q.yaw) ? q.yaw : Math.atan2((b.x0 + b.x1) / 2 - p[0], -((b.y0 + b.y1) / 2 - p[1]));
    TW = null; ringHide(); sheetShow(false); ONST = null;
    if (VIEW === "eye"){ fp.x = p[0] * K; fp.z = p[1] * K; fp.yaw = yw; fp.p = .04; fp.y = EYE * K; if (!fovUser){ FOVT = autoFov(); fp.fov = FOVT; } arrive(-1); }
    else {
      place(); var from = { p: [cam.position.x, cam.position.y, cam.position.z], q: pose().q, fov: cam.fov };
      fp.x = p[0] * K; fp.z = p[1] * K; fp.yaw = yw; fp.p = .04; fp.y = EYE * K; if (!fovUser){ FOVT = autoFov(); fp.fov = FOVT; }
      VIEW = "eye"; POSE = { a: from, t: 0, dur: .85, done: function(){ ceilShow(true); arrive(-1); } };
      setTimeout(lensSync, 0); labels(); footBuild(); doorsAim(); mapDraw(); kick();
    }
    sotoSync(); ask();
    return true;
  }
  function sotoWalk(x, y){   /* 外で、地面をタップした所へ、まっすぐ歩く（途中に壁がある時は行かない） */
    var x0 = fp.x / K, y0 = fp.z / K, c = sotoClamp(x, y), p = push(c[0], c[1]), L = Math.hypot(p[0] - x0, p[1] - y0);
    if (L < 120) return true;
    if (!sotoOutAt(p[0], p[1]) || !okSeg(MODEL, x0, y0, p[0], p[1], 200)){ say("そこへは、まっすぐ行けません。左の丸で歩いてください。", 2600); return true; }
    TW = { pts: [[x0, y0], [p[0], p[1]]], cum: [0, L], L: L, t: 0, dur: clamp(L / 1250 + .5, 1.2, 16), yaw1: null, free: false, node: -1, end: 0 };
    ringHide(); kick();
    return true;
  }
  function sotoRay(cx, cy){
    if (!R || !MODEL || !fp || !V || !V.open) return null;
    var rc = V.cvs.getBoundingClientRect(), nx = (cx - rc.left) / rc.width * 2 - 1, ny = -((cy - rc.top) / rc.height * 2 - 1);
    if (!(rc.width > 0) || !(rc.height > 0) || !(nx >= -1 && nx <= 1 && ny >= -1 && ny <= 1)) return null;
    place(); cam.updateMatrixWorld(true);
    var ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2(nx, ny), cam); return ray;
  }
  function sotoFaceAt(ray){   /* 指の先の、外の面（こちらを向いている面のうち、いちばん手前） */
    var o = ray.ray.origin, d = ray.ray.direction, ox = o.x / K, oy = o.z / K, oz = o.y / K, best = null;
    SOTO.faces.forEach(function(f){
      var dn = d.x * f.n[0] + d.z * f.n[1]; if (!(dn < -1e-5)) return;   /* 裏から見ている面は、拾わない */
      var t = ((f.a[0] + f.n[0] * SOTO_OFF - ox) * f.n[0] + (f.a[1] + f.n[1] * SOTO_OFF - oy) * f.n[1]) / dn; if (!(t > 0)) return;
      var hx = ox + d.x * t, hy = oy + d.z * t, hz = oz + d.y * t, u = (hx - f.a[0]) * f.ux + (hy - f.a[1]) * f.uy;
      if (u < -SOTO_OFF || u > f.L + SOTO_OFF || hz < f.z0 || hz > f.z1) return;
      if (!best || t < best.t) best = { face: f, t: t, u: Math.round(u), z: Math.round(hz) };
    });
    return best;
  }
  function sotoNear(ray){   /* 家の部品（壁・床・物）に、いちばん手前で当たる所までの長さ（mm）。当たらなければ Infinity */
    var hits = ray.intersectObjects(root.children, true), i, tg;
    for (i = 0; i < hits.length; i++){ tg = (hits[i].object.userData.tags || [])[hits[i].faceIndex] || null; if (!tg || tg.k === "ghost" || tg.k === "gone" || (VIEW === "top" && tg.k === "ceil")) continue; return hits[i].distance / K; }
    return Infinity;
  }
  function sotoTap(cx, cy){   /* 外の面・外の地面をタップした時。ここで使ったら true（使わなければ、今まで通りの動き） */
    if (!MODEL || MODEL.fi > 0 || !fp) return false;
    var ray = sotoRay(cx, cy); if (!ray) return false;
    var f = SOTO.pick ? sotoFaceAt(ray) : null, o = ray.ray.origin, d = ray.ray.direction, t, gx, gy;
    if (f){ try { SOTO.pick(f.face.id, { u: f.u, z: f.z, sx: Math.round(cx), sy: Math.round(cy), view: VIEW }); } catch(e){ warn("外の面の知らせ先で、うまくいきませんでした", e); } return true; }
    if (!(d.y < -1e-4)) return !!SOTO.pick && SOTO.out;   /* 空をタップ */
    t = (GL * K - o.y) / d.y; if (!(t > 0)) return false;
    gx = (o.x + d.x * t) / K; gy = (o.z + d.z * t) / K;
    if (!sotoOutAt(gx, gy)) return false;                 /* 家の中を指している：今まで通り */
    if (sotoNear(ray) < t / K - 40) return false;         /* 手前に家の壁や物がある：今まで通り */
    if (VIEW === "top") return outGo(gx, gy) || true;
    if (!SOTO.out) return false;                          /* 家の中から、窓ごしに外の地面：何もしない */
    return sotoWalk(gx, gy);
  }
  /* --- 外壁の皮（アプリの側から渡された、階の間・2階の外壁）と、屋根。outBuild から呼ぶ --- */
  function sotoRoof(G, M){   /* 屋根を作る。外の見え方の時は、いつも屋根をのせる（2階の皮がある時は、その上へ持ち上げる） */
    var RF = window.ROOF973; if (!RF || !RF.build3d) return 0;
    var want = sotoOn(), s0 = !!(RF.show3d && RF.show3d()), up = want ? SOTO.up : 0, n0, tris = 0, Gp = G, j;
    if (want && !s0 && RF.show3d) RF.show3d(true);
    try {
      if (up > 0){ Gp = new T.Group(); Gp.position.y = up * K; Gp.name = "soto-roof"; tris = RF.build3d(T, Gp, { fi: 1, ch: SOTO.upCh || M.ch }, K, mat) || 0; Gp.userData.roof980 = 1; G.add(Gp); }
      else { n0 = G.children.length; tris = RF.build3d(T, G, M, K, mat) || 0; for (j = n0; j < G.children.length; j++) G.children[j].userData.roof980 = 1; }
    } finally { if (want && !s0 && RF.show3d) RF.show3d(false); }
    return tris;
  }
  function sotoSkins(G, roofOk){
    if (!sotoOn() || (!SOTO.skins.length && !SOTO.lids.length)) return 0;
    var acc = new Acc(), GP = [], off = SOTO_OFF;
    SOTO.skins.forEach(function(s){
      var n3 = [s.n[0], 0, s.n[1]], at = -off;
      var P = function(u, z, o2){ var o = off + (o2 || 0); return [(s.a[0] + s.n[0] * o + s.ux * u) * K, z * K, (s.a[1] + s.n[1] * o + s.uy * u) * K]; };
      var Q = function(mk, u0, u1, z0, z1, o2){ if (u1 - u0 < 1 || z1 - z0 < 1) return; acc.quad(mk, [P(u0, z0, o2), P(u1, z0, o2), P(u1, z1, o2), P(u0, z1, o2)], n3, [[u0 * K, z0 * K], [u1 * K, z0 * K], [u1 * K, z1 * K], [u0 * K, z1 * K]], null); };
      s.holes.map(function(h){ return { u0: clamp(+h.u0 || 0, 0, s.L), u1: clamp(+h.u1 || 0, 0, s.L), z0: clamp(+h.z0 || 0, s.z0, s.z1), z1: clamp(+h.z1 || 0, s.z0, s.z1) }; }).sort(function(p, q){ return p.u0 - q.u0; }).forEach(function(h){
        if (h.u0 < at) h.u0 = at; if (h.u1 - h.u0 < 60 || h.z1 - h.z0 < 60) return;
        Q("ext", at, h.u0, s.z0, s.z1); Q("ext", h.u0, h.u1, s.z0, h.z0); Q("ext", h.u0, h.u1, h.z1, s.z1);
        var F = 36; Q("aluO", h.u0, h.u1, h.z0, h.z0 + F, 6); Q("aluO", h.u0, h.u1, h.z1 - F, h.z1, 6); Q("aluO", h.u0, h.u0 + F, h.z0 + F, h.z1 - F, 6); Q("aluO", h.u1 - F, h.u1, h.z0 + F, h.z1 - F, 6);
        var a = P(h.u0 + F, h.z0 + F, -24), b = P(h.u1 - F, h.z0 + F, -24), c = P(h.u1 - F, h.z1 - F, -24), e = P(h.u0 + F, h.z1 - F, -24);   /* ガラス（外から見て、暗い青） */
        GP.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], a[0], a[1], a[2], c[0], c[1], c[2], e[0], e[1], e[2]);
        at = h.u1;
      });
      Q("ext", at, s.L + off, s.z0, s.z1);
    });
    var m = acc.mesh(), tris = 0;
    if (m){ m.traverse(function(o){ if (o.isMesh) o.castShadow = false; }); m.name = "soto-skin"; G.add(m); tris += m.userData.tris || 0; }
    var LP = [];   /* CAD-1156：ふた（下屋の上・屋根を作れなかった時のいちばん上）。上から見て中が透けないように */
    SOTO.lids.forEach(function(l){
      if (l.fb && roofOk) return;
      var P = l.P, z = l.z * K;
      T.ShapeUtils.triangulateShape(P.map(function(q){ return new T.Vector2(q[0], q[1]); }), []).forEach(function(t){ t.forEach(function(k){ LP.push(P[k][0] * K, z, P[k][1] * K); }); });
    });
    if (LP.length){
      var lg = new T.BufferGeometry(); lg.setAttribute("position", new T.Float32BufferAttribute(LP, 3)); lg.computeVertexNormals();
      if (!SOTO.lidM) SOTO.lidM = new T.MeshStandardMaterial({ color: 0x6f747b, roughness: .85, metalness: .05, side: T.DoubleSide });
      var lm = new T.Mesh(lg, SOTO.lidM); lm.name = "soto-lid"; lm.castShadow = false; G.add(lm); tris += LP.length / 9;
    }
    if (GP.length){
      var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(GP, 3)); g.computeVertexNormals();
      if (!SOTO.glass) SOTO.glass = new T.MeshStandardMaterial({ color: 0x7f97aa, roughness: .22, metalness: .25, side: T.DoubleSide });
      var me = new T.Mesh(g, SOTO.glass); me.name = "soto-glass"; G.add(me); tris += GP.length / 9;
    }
    return tris;
  }
  /* --- 選んだ面の色（塗りつぶし・縦の線・軒の帯）。選び直すたびに、ここだけ作り直す --- */
  function sotoMat(col, op){ var k = col + ":" + op; if (!SOTO.mats) SOTO.mats = Object.create(null); if (SOTO.mats[k]) return SOTO.mats[k]; var m = SOTO.mats[k] = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide, fog: false }); if (KN1140.on){ m.userData.c1151 = m.color.getHex(); m.color.multiplyScalar(.35); } return m; }   /* CAD-1151：夜は暗く */
  function sotoQuad(P, f, u0, u1, z0, z1, off){
    if (u1 - u0 < 1 || z1 - z0 < 1) return;
    var ax = f.a[0] + f.n[0] * off, ay = f.a[1] + f.n[1] * off, x0 = (ax + f.ux * u0) * K, y0 = (ay + f.uy * u0) * K, x1 = (ax + f.ux * u1) * K, y1 = (ay + f.uy * u1) * K;
    P.push(x0, z0 * K, y0, x1, z0 * K, y1, x1, z1 * K, y1, x0, z0 * K, y0, x1, z1 * K, y1, x0, z1 * K, y0);
  }
  function sotoMarks(){
    if (SOTO.H){ if (scene) scene.remove(SOTO.H); SOTO.H.traverse(function(o){ if (o.geometry) try { o.geometry.dispose(); } catch(e){} }); SOTO.H = null; }
    if (!scene || !T || !MODEL || !sotoOn() || !SOTO.mark) return;
    var by = Object.create(null), put = function(col, op){ var k = col + ":" + op; return (by[k] || (by[k] = { col: col, op: op, P: [] })).P; };
    SOTO.faces.forEach(function(f){
      var m = SOTO.mark[f.id], n, i, u; if (!m) return;
      if (m.fill != null) sotoQuad(put(m.fill, .52), f, -SOTO_OFF, f.L + SOTO_OFF, f.z0, f.z1, SOTO_OFF + 14);
      if (m.lines != null){ n = Math.max(1, Math.round(f.L / 3030)); for (i = 0; i <= n; i++){ u = clamp(f.L * i / n - 35, 0, Math.max(0, f.L - 70)); sotoQuad(put(m.lines, .95), f, u, u + 70, f.z0, f.z1, SOTO_OFF + 20); } }
      arr(m.bars).forEach(function(c, k){ sotoQuad(put(c, .96), f, -SOTO_OFF, f.L + SOTO_OFF, f.z1 - 170 * (k + 1) + 20, f.z1 - 170 * k, SOTO_OFF + 26); });   /* 軒の帯：上から順に */
    });
    var G = new T.Group(); G.name = "soto-marks";
    Object.keys(by).forEach(function(k){ var q = by[k]; if (!q.P.length) return; var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(q.P, 3)); var me = new T.Mesh(g, sotoMat(q.col, q.op)); me.renderOrder = 12; me.frustumCulled = false; G.add(me); });
    SOTO.H = G; scene.add(G);
  }
  /* --- アプリの側から使う口 --- */
  function sotoNorm(f){ var dx = f.b[0] - f.a[0], dy = f.b[1] - f.a[1], L = Math.hypot(dx, dy) || 1; return { id: f.id, a: [+f.a[0], +f.a[1]], b: [+f.b[0], +f.b[1]], n: [+f.n[0], +f.n[1]], ux: dx / L, uy: dy / L, L: L, z0: +f.z0 || 0, z1: +f.z1 || 0, holes: arr(f.holes) }; }
  function sotoSet(o){   /* 面と皮を受け取る。o＝{ faces:[{id,a,b,n,z0,z1}], skins:[{a,b,n,z0,z1,holes:[{u0,u1,z0,z1}]}], up:屋根を持ち上げる高さ, upCh:いちばん上の階の天井の高さ } */
    o = o || {};
    SOTO.faces = arr(o.faces).filter(function(f){ return f && f.a && f.b && f.n; }).map(sotoNorm); SOTO.skins = arr(o.skins).filter(function(f){ return f && f.a && f.b && f.n; }).map(sotoNorm);
    SOTO.up = fin(o.up) && o.up > 0 ? o.up : 0; SOTO.upCh = fin(o.upCh) ? o.upCh : 0;
    SOTO.lids = arr(o.lids).filter(function(l){ return l && Array.isArray(l.P) && l.P.length > 2 && fin(l.z); }).map(function(l){ return { P: l.P.map(function(q){ return [+q[0], +q[1]]; }), z: +l.z, fb: !!l.fb }; });
    if (V && V.open && R && sotoOn()) sotoRefresh();   /* 外の見え方の時だけ作り直す（中にいる間は、何も変わらない） */
    return SOTO.faces.length;
  }
  function sotoShow(on, fn, end){   /* 外の工事を始める／終える。fn(面の id, くわしく)＝面を押した時。end(わけ)＝立体の側で終わった時（階を替えた・とじた） */
    on = !!on;
    if (on && MODEL && (MODEL.fi || 0) !== 0 && V && V.open) floorGo(0);
    SOTO.show = on; SOTO.pick = (on && typeof fn === "function") ? fn : null; SOTO.end = (on && typeof end === "function") ? end : null;
    if (!on) SOTO.mark = null;
    if (V && V.open && R){ if (on && VIEW === "top" && TV) sotoTopPose(); sotoRefresh(); try { labels(); } catch(e){} renderNow(); }
    return SOTO.show;
  }
  function sotoTopPose(){   /* 外の工事の間の［上から］：壁が見えるように、低めの斜めから（角から2面が見える向き） */
    if (!TV) return;
    if (TV.pitch > .5) TV.pitch = .42;
    if (!TV.soto1091){ TV.soto1091 = 1; if (Math.abs(TV.yaw) < .01) TV.yaw = .6; }
  }
  function sotoMarkSet(m){ SOTO.mark = (m && typeof m === "object") ? m : null; if (V && V.open && R){ try { sotoMarks(); } catch(e){ warn("選んだ面の色を付けられませんでした", e); } ask(); } return !!SOTO.mark; }
  function sotoEnd(why){   /* 立体の側で終わる（とじた・階を替えた） */
    var e = SOTO.end, was = SOTO.show || SOTO.out;
    SOTO.show = false; SOTO.pick = null; SOTO.end = null; SOTO.mark = null; SOTO.out = false;
    if (SOTO.H){ if (scene) scene.remove(SOTO.H); SOTO.H.traverse(function(o){ if (o.geometry) try { o.geometry.dispose(); } catch(x){} }); SOTO.H = null; }
    if (was && why !== "close") try { OUTSIG = ""; outBuild(); } catch(x){}
    if (e) try { e(why); } catch(x){ warn("外の工事の終わりの知らせ先で、うまくいきませんでした", x); }
  }

