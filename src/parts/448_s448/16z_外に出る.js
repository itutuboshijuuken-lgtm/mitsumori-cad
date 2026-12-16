  /* ===== CAD-1091：外に出る（外を歩く）と、外の面（外の工事で、面を押して選ぶ）。Fable 12/14 =====
     翔伍 12/14「外壁って正直平面図とかいらない。立体で外から見た感じで、ここを工事するって選べた方が一番わかりやすい」
     　　　　　「後に外構もこのアプリに入れていきたいから、外を歩くは必須」
     ・外に出る：部屋の名前の列の［外］／［上から］で家の外の地面をタップ／玄関・勝手口を歩いて出る。
       外では、目の高さは地面から。屋根と、2階の外壁（皮）も見せる。敷地の塀の内側だけ歩ける。
     ・外の面：アプリの側（src/soto1091.js）が、面（1辺×階）と、足りない外壁の皮（階の間・2階）を渡す。
       ここは「描く」と「指で押した面を返す」だけ（面積・見積は知らない）。
     ・高さは、1階の床（FL＝0）から。外の工事の間と外にいる間は、1階の家にしておく（2階は皮で見せる）。 */
  var SOTO = { out: false, show: false, pick: null, end: null, faces: [], skins: [], lids: [], parts: [], gut: [], dsp: [], mark: null, up: 0, upCh: 0, H: null, rm: null, ring: null, mats: null, hint: 0 };
  var SOTO_OFF = 76, SOTO_YARD = 3400, SOTO_TOL = 24;   /* CAD-1161：線の部品（破風・鼻隠し・雨樋・軒天）は、指から24px以内なら拾う */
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
      if (u < -SOTO_OFF || u > f.L + SOTO_OFF || hz < f.z0 || hz > (f.tp ? sotoTopAt(f, u) : f.z1)) return;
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
    if (SOTO.pick && SOTO.parts.length){   /* CAD-1161：破風・鼻隠し・雨樋・軒天・屋根を、押した物そのままで選ぶ（壁より手前の物だけ） */
      var C = sotoPartAt(cx, cy, ray), fz = f ? f.t / K : Infinity, ar = C.filter(function(c){ return !c.ln; }), aMin = ar.length ? Math.min.apply(null, ar.map(function(c){ return c.z; })) : Infinity;
      var lim = Math.min(fz, aMin) + 150, ks = [], hid = [];   /* 屋根・壁の向こうに隠れている物は選ばない（150mm までは同じ所とみなす）。隠れていても指の近くの物は「ちがう時」に出す */
      C.filter(function(c){ return c.ln; }).sort(function(a, b){ return a.d - b.d || a.z - b.z; }).forEach(function(c){ var L = c.z <= lim ? ks : hid; if (ks.indexOf(c.k) < 0 && hid.indexOf(c.k) < 0) L.push(c.k); });
      var best = ks.length ? ks[0] : (ar.length && aMin < fz) ? ar.filter(function(c){ return c.z === aMin; })[0].k : null;
      if (best){ var alt = ks.filter(function(k){ return k !== best; }); hid.concat(ar.map(function(c){ return c.k; })).forEach(function(k){ if (k !== best && alt.indexOf(k) < 0) alt.push(k); }); if (f && alt.indexOf(f.face.id) < 0) alt.push(f.face.id);
        try { SOTO.pick(best, { alt: alt.slice(0, 3), sx: Math.round(cx), sy: Math.round(cy), view: VIEW }); } catch(e){ warn("外の部品の知らせ先で、うまくいきませんでした", e); } return true; }
    }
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
  /* ===== CAD-1161：外の部品（アプリの側 src/soto1091.js が形を渡す）=====
     parts：[{k, ln:[[x0,y0,z0,x1,y1,z1]…]（画面で近い線を拾う）, pg:[[[x,y,z]…]…]（指の先で当たる面）}]（mm・1階の床から）
     gut：雨樋（軒の線 a→b と外向き n）。dsp：竪樋（g＝軒樋の端、w＝壁ぎわの位置、z1＝上、z0＝地面） */
  function sotoTri(pg){ var out = []; arr(pg).forEach(function(P){ if (!Array.isArray(P) || P.length < 3) return; var ids = []; try { ids = T.ShapeUtils.triangulateShape(P.map(function(q){ return new T.Vector2(q[0], q[1]); }), []); } catch(e){ ids = []; } if (!ids.length && P.length === 4) ids = [[0, 1, 2], [0, 2, 3]]; ids.forEach(function(t){ out.push([P[t[0]], P[t[1]], P[t[2]]].map(function(q){ return new T.Vector3(q[0] * K, q[2] * K, q[1] * K); })); }); }); return out; }
  function sotoPartAt(cx, cy, ray){   /* 指の先の部品の候補：線は画面で近い順（d＝px）、面は当たった物。z＝目からの長さ（mm） */
    var res = []; if (!SOTO.parts.length || !cam || !V || !V.cvs) return res;
    var rc = V.cvs.getBoundingClientRect(), o = ray.ray.origin, v = new T.Vector3(), tv = new T.Vector3();
    var scr = function(x, y, z){ v.set(x * K, z * K, y * K); var dd = v.distanceTo(o) / K; v.project(cam); return [rc.left + (v.x + 1) / 2 * rc.width, rc.top + (1 - v.y) / 2 * rc.height, dd, v.z]; };
    SOTO.parts.forEach(function(p){
      var bd = Infinity, bz = 0;
      p.ln.forEach(function(sg){   /* 線を細かく分けて（150mm ごと）、画面でいちばん近い所と、そこまでの長さ（遠近で、長い線の途中は端の平均より近い） */
        var n = Math.max(8, Math.ceil(Math.hypot(sg[3] - sg[0], sg[4] - sg[1], sg[5] - sg[2]) / 150)), pv = null, i;
        for (i = 0; i <= n; i++){ var tq = i / n, A = scr(sg[0] + (sg[3] - sg[0]) * tq, sg[1] + (sg[4] - sg[1]) * tq, sg[2] + (sg[5] - sg[2]) * tq); if (!(A[3] < 1 && A[3] > -1)){ pv = null; continue; }
          if (pv){ var dx = A[0] - pv[0], dy = A[1] - pv[1], L2 = dx * dx + dy * dy, tt = L2 > 0 ? clamp(((cx - pv[0]) * dx + (cy - pv[1]) * dy) / L2, 0, 1) : 0, dd = Math.hypot(pv[0] + dx * tt - cx, pv[1] + dy * tt - cy);
            if (dd < bd){ bd = dd; bz = pv[2] + (A[2] - pv[2]) * tt; } }
          pv = A; } });
      if (bd <= SOTO_TOL) res.push({ k: p.k, d: bd, z: bz, ln: 1 });
      if (p.pg.length){ if (!p.tri) p.tri = sotoTri(p.pg); var hit = null;
        p.tri.forEach(function(t3){ var r = ray.ray.intersectTriangle(t3[0], t3[1], t3[2], false, tv); if (r){ var dd = r.distanceTo(o) / K; if (hit === null || dd < hit) hit = dd; } });
        if (hit !== null) res.push({ k: p.k, d: 0, z: hit, ln: 0 }); }
    });
    return res;
  }
  function sotoBox(P, c, ax, ay, az){   /* 箱：中心 c と、半分の大きさの3つの向き（mm。平面の x・y と高さ z） */
    var Vv = [], i; for (i = 0; i < 8; i++){ var sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1, sz = i & 4 ? 1 : -1; Vv.push([c[0] + ax[0] * sx + ay[0] * sy + az[0] * sz, c[1] + ax[1] * sx + ay[1] * sy + az[1] * sz, c[2] + ax[2] * sx + ay[2] * sy + az[2] * sz]); }
    [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]].forEach(function(f){ var a = Vv[f[0]], b = Vv[f[1]], c2 = Vv[f[2]], d = Vv[f[3]]; [a, b, c2, a, c2, d].forEach(function(q){ P.push(q[0] * K, q[2] * K, q[1] * K); }); });
  }
  function sotoGut(G){   /* 雨樋：軒樋（軒の線の前に下げる）と竪樋（壁ぎわを地面まで）。両面の材（向きで消えないように） */
    if (!sotoOn() || (!SOTO.gut.length && !SOTO.dsp.length)) return 0;
    var P = [];
    SOTO.gut.forEach(function(g){ var a = g.a, b = g.b, n = g.n, L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!(L > 50)) return; var ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, z = (a[2] + b[2]) / 2;
      sotoBox(P, [(a[0] + b[0]) / 2 + n[0] * 70, (a[1] + b[1]) / 2 + n[1] * 70, z - 120], [ux * L / 2, uy * L / 2, 0], [n[0] * 55, n[1] * 55, 0], [0, 0, 48]); });
    SOTO.dsp.forEach(function(d){ var g = d.g, w = d.w, z1 = d.z1, z0 = d.z0, dx = w[0] - g[0], dy = w[1] - g[1], L = Math.hypot(dx, dy);
      if (L > 30) sotoBox(P, [(g[0] + w[0]) / 2, (g[1] + w[1]) / 2, z1], [dx / 2 + (dx / L) * 30, dy / 2 + (dy / L) * 30, 0], [-dy / L * 30, dx / L * 30, 0], [0, 0, 30]);
      if (z1 - z0 > 100) sotoBox(P, [w[0], w[1], (z0 + z1) / 2], [30, 0, 0], [0, 30, 0], [0, 0, (z1 - z0) / 2]); });
    if (!P.length) return 0;
    var g2 = new T.BufferGeometry(); g2.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g2.computeVertexNormals();
    if (!SOTO.gutM) SOTO.gutM = new T.MeshStandardMaterial({ color: 0x4b4038, roughness: .55, metalness: .05, side: T.DoubleSide });
    var me = new T.Mesh(g2, SOTO.gutM); me.name = "soto-toi"; me.castShadow = true; G.add(me); return P.length / 9;
  }
  function sotoSkins(G, roofOk){
    var gt = 0; try { gt = sotoGut(G); } catch(e){ warn("雨樋を作れませんでした", e); }
    if (!sotoOn() || (!SOTO.skins.length && !SOTO.lids.length)) return gt;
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
    tris += gt;
    if (GP.length){
      var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(GP, 3)); g.computeVertexNormals();
      if (!SOTO.glass) SOTO.glass = new T.MeshStandardMaterial({ color: 0x7f97aa, roughness: .22, metalness: .25, side: T.DoubleSide });
      var me = new T.Mesh(g, SOTO.glass); me.name = "soto-glass"; G.add(me); tris += GP.length / 9;
    }
    return tris;
  }
  /* --- 選んだ面の色（塗りつぶし・縦の線・軒の帯）。選び直すたびに、ここだけ作り直す --- */
  function sotoMat(col, op, nd){ var k = col + ":" + op + (nd ? ":nd" : ""); if (!SOTO.mats) SOTO.mats = Object.create(null); if (SOTO.mats[k]) return SOTO.mats[k]; var m = SOTO.mats[k] = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, depthTest: !nd, side: T.DoubleSide, fog: false }); if (KN1140.on){ m.userData.c1151 = m.color.getHex(); m.color.multiplyScalar(.35); } return m; }   /* CAD-1151：夜は暗く */
  /* CAD-1192：上の端が斜め（妻の三角・屋根の下）の面。tp＝[[u, z], …] の上の線まで */
  function sotoTopAt(f, u){ var t = f.tp, i; if (!t) return f.z1; if (u <= t[0][0]) return t[0][1]; for (i = 1; i < t.length; i++) if (u <= t[i][0]){ var a = t[i - 1], b = t[i], w = b[0] - a[0]; return w > 0 ? a[1] + (b[1] - a[1]) * (u - a[0]) / w : b[1]; } return t[t.length - 1][1]; }
  function sotoQuadT(P, f, u0, u1, z0, off){
    if (!f.tp){ sotoQuad(P, f, u0, u1, z0, f.z1, off); return; }
    var us = [u0], i; f.tp.forEach(function(t){ if (t[0] > u0 && t[0] < u1) us.push(t[0]); }); us.push(u1);
    var ax = f.a[0] + f.n[0] * off, ay = f.a[1] + f.n[1] * off;
    for (i = 1; i < us.length; i++){ var p = us[i - 1], q = us[i], zp = sotoTopAt(f, p), zq = sotoTopAt(f, q); if (q - p < 1) continue;
      var x0 = (ax + f.ux * p) * K, y0 = (ay + f.uy * p) * K, x1 = (ax + f.ux * q) * K, y1 = (ay + f.uy * q) * K;
      P.push(x0, z0 * K, y0, x1, z0 * K, y1, x1, zq * K, y1, x0, z0 * K, y0, x1, zq * K, y1, x0, zp * K, y0); }
  }
  function sotoQuad(P, f, u0, u1, z0, z1, off){
    if (u1 - u0 < 1 || z1 - z0 < 1) return;
    var ax = f.a[0] + f.n[0] * off, ay = f.a[1] + f.n[1] * off, x0 = (ax + f.ux * u0) * K, y0 = (ay + f.uy * u0) * K, x1 = (ax + f.ux * u1) * K, y1 = (ay + f.uy * u1) * K;
    P.push(x0, z0 * K, y0, x1, z0 * K, y1, x1, z1 * K, y1, x0, z0 * K, y0, x1, z1 * K, y1, x0, z1 * K, y0);
  }
  function sotoPoly(P, Q){   /* 3D の多角形（mm）を三角に。4つまでは扇、それより多い時は平面で割る */
    if (!Q || Q.length < 3) return; var ids = [], i;
    if (Q.length <= 4){ for (i = 1; i < Q.length - 1; i++) ids.push([0, i, i + 1]); }
    else { try { ids = T.ShapeUtils.triangulateShape(Q.map(function(q){ return new T.Vector2(q[0], q[1]); }), []); } catch(e){ ids = []; } }
    ids.forEach(function(t){ t.forEach(function(k){ var q = Q[k]; P.push(q[0] * K, q[2] * K, q[1] * K); }); });
  }
  /* ===== CAD-1163：立体の足場（アプリの側が、見積の足場と同じ所・高さを渡す）=====
     sp = { paths:[{a:内側の点[[x,y]…], b:外側の点, closed}], z0:地面, zw:いちばん高い工事の所, zt:足場の上, lift:段の高さ, W:幅, waku, sheet:"mesh"|"sound"|"" }（mm・1階の床から）
     支柱（1.8m以内ごと・内と外）・ジャッキベース・踏み板（段ごと）・外の手すり（段ごとに上下2本）・内の手すり（いちばん上）・筋交い（外の面）・根がらみ・養生シート。形が変わった時だけ作り直す */
  function sotoPipe(P, p, q, r){   /* p→q の細い角材（mm の3D の点） */
    var dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.hypot(dx, dy, dz); if (!(L > 1)) return;
    var ux = dx / L, uy = dy / L, uz = dz / L, ax = [dx / 2, dy / 2, dz / 2], a1, b1;
    if (Math.abs(uz) > .9){ a1 = [r, 0, 0]; b1 = [0, r, 0]; }
    else { var hx = -uy, hy = ux, hl = Math.hypot(hx, hy) || 1; a1 = [hx / hl * r, hy / hl * r, 0]; b1 = [-uz * hy / hl * r, uz * hx / hl * r, (ux * hy - uy * hx) / hl * r]; }
    sotoBox(P, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], ax, a1, b1);
  }
  function sotoAshi(sp){
    var sig = sp ? JSON.stringify(sp) : "";
    if (sig === SOTO.ashSig && (!!SOTO.AH === !!sp)) return;
    if (SOTO.AH){ if (scene) scene.remove(SOTO.AH); SOTO.AH.traverse(function(o){ if (o.geometry) try { o.geometry.dispose(); } catch(e){} }); SOTO.AH = null; }
    SOTO.ashSig = sig; if (!sp || !scene || !T || !arr(sp.paths).length) return;
    var PI = [], PK = [], PJ = [], PS = [], lift = sp.lift > 500 ? sp.lift : 1900, z0 = sp.z0, zw = sp.zw, lv = [], z;
    for (z = z0 + lift; z <= zw - 100; z += lift) lv.push(z);
    if (!lv.length) lv.push(Math.max(z0 + 900, zw - 100));
    var top = lv[lv.length - 1], zt = Math.max(sp.zt, top + 950), lp = function(a, b, t){ return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    var pole = function(p){ sotoPipe(PI, [p[0], p[1], z0 + 60], [p[0], p[1], zt], 24); sotoBox(PJ, [p[0], p[1], z0 + 30], [75, 0, 0], [0, 75, 0], [0, 0, 30]); };
    var rail = function(p, q, zz){ sotoPipe(PI, [p[0], p[1], zz], [q[0], q[1], zz], 22); };
    arr(sp.paths).forEach(function(pa){
      var A = pa.a, B = pa.b, n = Math.min(A.length, B.length), segs = pa.closed ? n : n - 1, i, j;
      for (i = 0; i < segs; i++){
        var a0 = A[i], a1 = A[(i + 1) % n], b0 = B[i], b1 = B[(i + 1) % n], L = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]); if (!(L > 50)) continue;
        var ns = Math.max(1, Math.ceil(L / 1800 - 1e-6));
        for (j = 0; j < ns; j++){
          var t0 = j / ns, t1 = (j + 1) / ns, i0 = lp(a0, a1, t0), i1 = lp(a0, a1, t1), o0 = lp(b0, b1, t0), o1 = lp(b0, b1, t1);
          pole(i0); pole(o0);
          rail(i0, i1, z0 + 200); rail(o0, o1, z0 + 200);   /* 根がらみ */
          lv.forEach(function(zz, k){
            var cx = (i0[0] + i1[0] + o0[0] + o1[0]) / 4, cy = (i0[1] + i1[1] + o0[1] + o1[1]) / 4;   /* 踏み板（内と外の支柱の間） */
            sotoBox(PK, [cx, cy, zz - 20], [((i1[0] - i0[0]) + (o1[0] - o0[0])) / 4, ((i1[1] - i0[1]) + (o1[1] - o0[1])) / 4, 0], [((o0[0] - i0[0]) + (o1[0] - i1[0])) / 4 * .96, ((o0[1] - i0[1]) + (o1[1] - i1[1])) / 4 * .96, 0], [0, 0, 20]);
            rail(o0, o1, zz + 450); rail(o0, o1, zz + 900);   /* 外の手すり（中さんと上さん） */
            if (k === lv.length - 1) rail(i0, i1, zz + 900);   /* いちばん上は内側にも */
            if ((j + k) % 2 === 0) sotoPipe(PI, [o0[0], o0[1], zz - lift + (k === 0 ? 300 : 0)], [o1[0], o1[1], zz], 20);   /* 筋交い（外の面） */
            rail(i0, o0, zz - 30);   /* 腕木（内と外をつなぐ） */
          });
          if (sp.sheet){ var nx = o0[0] - i0[0], ny = o0[1] - i0[1], nl = Math.hypot(nx, ny) || 1, ox = nx / nl * 50, oy = ny / nl * 50;   /* 養生シート：外の面の少し外 */
            PS.push([o0[0] + ox, o0[1] + oy, z0 + 250, o1[0] + ox, o1[1] + oy, zt - 40, Math.hypot(o1[0] - o0[0], o1[1] - o0[1])]); }
        }
        if (!pa.closed && i === segs - 1){ pole(a1); pole(b1); lv.forEach(function(zz){ rail(a1, b1, zz - 30); rail(a1, b1, zz + 900); }); }   /* 端の支柱と、妻側（端）の手すり */
        if (!pa.closed && i === 0) lv.forEach(function(zz){ rail(a0, b0, zz + 900); });
      }
    });
    var Gp = new T.Group(); Gp.name = "soto-ashi";
    var mesh = function(P, mat, nm){ if (!P.length) return; var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); var m = new T.Mesh(g, mat); m.name = nm; m.castShadow = false; m.receiveShadow = false; Gp.add(m); };
    if (!SOTO.ashM) SOTO.ashM = {
      pipe: new T.MeshStandardMaterial({ color: 0xC4CAD0, roughness: .36, metalness: .55, side: T.DoubleSide }),
      plank: new T.MeshStandardMaterial({ color: 0x858D95, roughness: .6, metalness: .4, side: T.DoubleSide }),
      jack: new T.MeshStandardMaterial({ color: 0x5B6066, roughness: .5, metalness: .5, side: T.DoubleSide }) };
    mesh(PI, SOTO.ashM.pipe, "ashi-pipe"); mesh(PK, SOTO.ashM.plank, "ashi-plank"); mesh(PJ, SOTO.ashM.jack, "ashi-jack");
    if (PS.length){   /* 養生シート：1.8m ごとの継ぎ目と、細かい目のある白い半透明（メッシュ）。防音はねずみ色でほぼ見えない */
      var SP = [], SU = [];
      PS.forEach(function(r){ var a = [r[0], r[1], r[2]], b = [r[3], r[4], r[2]], c = [r[3], r[4], r[5]], d = [r[0], r[1], r[5]], u1 = r[6] / 1800, v0 = r[2] / 1800, v1 = r[5] / 1800;
        [[a, 0, v0], [b, u1, v0], [c, u1, v1], [a, 0, v0], [c, u1, v1], [d, 0, v1]].forEach(function(x){ SP.push(x[0][0] * K, x[0][2] * K, x[0][1] * K); SU.push(x[1], x[2]); }); });
      var gs = new T.BufferGeometry(); gs.setAttribute("position", new T.Float32BufferAttribute(SP, 3)); gs.setAttribute("uv", new T.Float32BufferAttribute(SU, 2)); gs.computeVertexNormals();
      if (!SOTO.ashTx){ var cv = document.createElement("canvas"); cv.width = cv.height = 128; var cg = cv.getContext("2d");
        cg.fillStyle = "rgba(238,242,245,.58)"; cg.fillRect(0, 0, 128, 128); cg.strokeStyle = "rgba(255,255,255,.4)"; cg.lineWidth = 1;
        for (var gi = 0; gi < 128; gi += 4){ cg.beginPath(); cg.moveTo(gi + .5, 0); cg.lineTo(gi + .5, 128); cg.stroke(); cg.beginPath(); cg.moveTo(0, gi + .5); cg.lineTo(128, gi + .5); cg.stroke(); }
        cg.strokeStyle = "rgba(176,186,194,.9)"; cg.lineWidth = 3; cg.strokeRect(1.5, 1.5, 125, 125);
        SOTO.ashTx = new T.CanvasTexture(cv); SOTO.ashTx.wrapS = SOTO.ashTx.wrapT = T.RepeatWrapping; }
      var mt = sp.sheet === "sound" ? new T.MeshStandardMaterial({ color: 0x9AA1A7, roughness: .9, metalness: 0, transparent: true, opacity: .93, side: T.DoubleSide, depthWrite: false })
                                    : new T.MeshStandardMaterial({ color: 0xFFFFFF, map: SOTO.ashTx, roughness: .95, metalness: 0, transparent: true, side: T.DoubleSide, depthWrite: false });
      var ms = new T.Mesh(gs, mt); ms.name = "ashi-sheet"; ms.renderOrder = 6; Gp.add(ms);
    }
    scene.add(Gp); SOTO.AH = Gp;
    try { if (typeof OUTG !== "undefined" && OUTG) Gp.visible = OUTG.visible; } catch(e){}
  }
  function sotoMarks(){
    try { sotoAshi((SOTO.mark && sotoOn() && MODEL && !(MODEL.fi > 0)) ? SOTO.mark.ashi || null : null); } catch(e){ warn("足場を作れませんでした", e); }
    if (SOTO.H){ if (scene) scene.remove(SOTO.H); SOTO.H.traverse(function(o){ if (o.geometry) try { o.geometry.dispose(); } catch(e){} }); SOTO.H = null; }
    if (!scene || !T || !MODEL || !sotoOn() || !SOTO.mark) return;
    var by = Object.create(null), put = function(col, op, nd){ var k = col + ":" + op + (nd ? ":nd" : ""); return (by[k] || (by[k] = { col: col, op: op, nd: !!nd, P: [] })).P; };
    var MK = SOTO.mark, FM = (MK.f || MK.q || MK.hl) ? (MK.f || {}) : MK;   /* CAD-1161：新しい形（f＝面の印、q＝部品の四角、hl＝押した物）。古い形（面の id → 印）もそのまま読む */
    arr(MK.q).forEach(function(g){ var P = put(g.c, g.o != null ? g.o : .7); arr(g.q).forEach(function(Q){ sotoPoly(P, Q); }); });
    arr(MK.hl).forEach(function(g){ var P = put(g.c != null ? g.c : 0xFFC400, g.o != null ? g.o : .92, true); arr(g.q).forEach(function(Q){ sotoPoly(P, Q); }); });
    SOTO.faces.forEach(function(f){
      var m = FM[f.id], n, i, u; if (!m) return;
      if (m.fill != null) sotoQuadT(put(m.fill, .52), f, -SOTO_OFF, f.L + SOTO_OFF, f.z0, SOTO_OFF + 14);   /* CAD-1192：屋根の下まで */
      if (m.lines != null){ n = Math.max(1, Math.round(f.L / 3030)); for (i = 0; i <= n; i++){ u = clamp(f.L * i / n - 35, 0, Math.max(0, f.L - 70)); sotoQuadT(put(m.lines, .95), f, u, u + 70, f.z0, SOTO_OFF + 20); } }
      arr(m.bars).forEach(function(c, k){ sotoQuad(put(c, .96), f, -SOTO_OFF, f.L + SOTO_OFF, f.z1 - 170 * (k + 1) + 20, f.z1 - 170 * k, SOTO_OFF + 26); });   /* 軒の帯：上から順に */
    });
    var G = new T.Group(); G.name = "soto-marks";
    Object.keys(by).forEach(function(k){ var q = by[k]; if (!q.P.length) return; var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(q.P, 3)); var me = new T.Mesh(g, sotoMat(q.col, q.op, q.nd)); me.renderOrder = q.nd ? 14 : 12; me.frustumCulled = false; G.add(me); });
    SOTO.H = G; scene.add(G);
  }
  /* --- アプリの側から使う口 --- */
  function sotoNorm(f){ var dx = f.b[0] - f.a[0], dy = f.b[1] - f.a[1], L = Math.hypot(dx, dy) || 1; return { id: f.id, a: [+f.a[0], +f.a[1]], b: [+f.b[0], +f.b[1]], n: [+f.n[0], +f.n[1]], ux: dx / L, uy: dy / L, L: L, z0: +f.z0 || 0, z1: +f.z1 || 0, tp: Array.isArray(f.tp) && f.tp.length > 1 ? f.tp : null, holes: arr(f.holes) }; }
  function sotoSet(o){   /* 面と皮を受け取る。o＝{ faces:[{id,a,b,n,z0,z1}], skins:[{a,b,n,z0,z1,holes:[{u0,u1,z0,z1}]}], up:屋根を持ち上げる高さ, upCh:いちばん上の階の天井の高さ } */
    o = o || {};
    SOTO.faces = arr(o.faces).filter(function(f){ return f && f.a && f.b && f.n; }).map(sotoNorm); SOTO.skins = arr(o.skins).filter(function(f){ return f && f.a && f.b && f.n; }).map(sotoNorm);
    SOTO.up = fin(o.up) && o.up > 0 ? o.up : 0; SOTO.upCh = fin(o.upCh) ? o.upCh : 0;
    SOTO.parts = arr(o.parts).filter(function(p){ return p && p.k; }).map(function(p){ return { k: String(p.k), ln: arr(p.ln).filter(function(sg){ return Array.isArray(sg) && sg.length === 6 && sg.every(fin); }), pg: arr(p.pg).filter(function(P){ return Array.isArray(P) && P.length > 2; }), tri: null }; });   /* CAD-1161 */
    SOTO.gut = arr(o.gut).filter(function(g){ return g && Array.isArray(g.a) && Array.isArray(g.b) && Array.isArray(g.n); }); SOTO.dsp = arr(o.dsp).filter(function(d){ return d && Array.isArray(d.g) && Array.isArray(d.w) && fin(d.z0) && fin(d.z1); });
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

