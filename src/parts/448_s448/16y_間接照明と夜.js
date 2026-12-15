  /* ===== CAD-1141：間接照明（造作の形・夜の光）と［夜］。Opus 12/15 =====
     翔伍 12/15「それを立体図でも夜にしてこんな感じってわかりやすく、壁の高さ変えたり、懐かえたり、ライト自体の置く場所変えたりで。照らし方かわるやん？それをイメージできるように本格的に」
     ・形と光の計算は外の部材 src/kan1140.js（window.KAN1140.runs()＝断面ごとの光の当たり方まで計算済み）。ここは「立体に作る」だけ。
     ・造作（下がり天井・幕板・箱・段・家具）：断面の形を、壁に沿って走る向きに押し出した箱。
     ・光：断面で計算した明るさを、天井・壁・床・造作の面に「光の膜」（足し算で光る薄い板）として貼る。LED の端の先は、線の光の長さの分だけ弱める。
       普通の3Dの明かり（点の光・影）では、間接照明の「やわらかく広がる光」と「幕板で切れる所」が出ないので、計算した明るさを面に塗る形にした（iPhone でも重くならない）。
     ・［夜］（下のボタンの列）：空と日ざしを落とし、間接照明の明るさから跳ね返りの光（部屋ぜんたいのほのかな明るさ）を足す。間接照明の帯を開くと自動で夜。
     ・天井を消している時（上から）は、天井に付く物と天井の光は出さない。工程のつまみが仕上げ（8）より前の時は出さない。
     つなぎ：08 の lightSet の最後で kanNight1140()、16 の afterModel で kanBuild1140()、17 の口 RITTAI.kan。保存キーは増やさない（記録は S.kan1140＝外の部材） */
  var KN1140 = { g: null, on: false, bounce: 0, mats: Object.create(null), bg: 0xe9eef2, envOff: false };
  function kanGrp1140(){ if (!KN1140.g && scene){ KN1140.g = new T.Group(); KN1140.g.name = "kan1140"; scene.add(KN1140.g); } return KN1140.g; }
  function kanClear1140(){
    var g = KN1140.g; if (!g) return;
    for (var i = g.children.length - 1; i >= 0; i--){ var o = g.children[i]; g.remove(o); o.traverse(function(q){ if (q.geometry) try { q.geometry.dispose(); } catch(e){} var m = q.material; if (m && !(m.userData && m.userData.keep)) try { if (m.map) m.map.dispose(); m.dispose(); } catch(e){} }); }
  }
  function kanMat1140(hex){ var k = "f" + hex, m = KN1140.mats[k]; if (!m){ m = new T.MeshStandardMaterial({ color: new T.Color(hex), roughness: .8, metalness: 0, side: T.DoubleSide }); m.userData.keep = true; KN1140.mats[k] = m; } return m; }
  function kanTex1140(s, r, u0, u1){   /* 光の膜の絵：縦＝断面の面に沿って（明るさ）、横＝走る向き（端は線の光の長さで弱める） */
    var pts = s.pts; if (!pts || pts.length < 2) return null;
    var slen = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), rows = Math.max(8, Math.min(128, Math.ceil(slen / 25))), cols = (u1 - u0) > 2400 ? 64 : 40, ns = pts.length;
    var c = document.createElement("canvas"); c.width = cols; c.height = rows; var cx = c.getContext("2d"), id = cx.createImageData(cols, rows), d = id.data;
    var G3 = 1300 * (r.gain || 1), Lx = r.G.L.x, Ly = r.G.L.y, len = r.len, best = 0;
    for (var i = 0; i < rows; i++){
      var j0 = Math.floor(i * (ns - 1) / rows), j1 = Math.max(j0 + 1, Math.floor((i + 1) * (ns - 1) / rows)), e = 0, k = 0;
      for (var j = j0; j <= j1 && j < ns; j++){ e += pts[j][2]; k++; }
      e /= k || 1; var pm = pts[Math.min(ns - 1, Math.round((j0 + j1) / 2))], rr = Math.max(30, Math.hypot(pm[0] - Lx, pm[1] - Ly));
      for (var q = 0; q < cols; q++){
        var uu = u0 + (u1 - u0) * (q + .5) / cols, f = .5 * ((len - uu) / Math.hypot(len - uu, rr) + uu / Math.hypot(uu, rr)), v = 1 - Math.exp(-e * G3 * Math.max(0, f));
        var sv = v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055, o = (i * cols + q) * 4; d[o] = d[o + 1] = d[o + 2] = Math.round(sv * 255); d[o + 3] = 255; if (v > best) best = v;
      }
    }
    if (best < .004) return null;
    cx.putImageData(id, 0, 0);
    var t = new T.CanvasTexture(c); t.flipY = false; if ("colorSpace" in t) t.colorSpace = T.SRGBColorSpace; t.minFilter = T.LinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
    return t;
  }
  function kanRun1140(r, g){
    var A = r.A, e = r.e, n = r.n, len = r.len, G = r.G, top = !!r.top, lv = 0;
    try { lv = lvOf(MODEL, A[0] + e[0] * len / 2 + n[0] * 300, A[1] + e[1] * len / 2 + n[1] * 300) || 0; } catch(x){ lv = 0; }
    var W3 = function(X, Y, u){ return [(A[0] + e[0] * u + n[0] * X) * K, (Y + lv) * K, (A[1] + e[1] * u + n[1] * X) * K]; };
    var flip = n[0] * e[1] - e[0] * n[1] < 0;   /* 押し出しの向き（面の表と裏が逆にならないように） */
    var mtx = function(){ var o = flip ? [A[0] + e[0] * len, A[1] + e[1] * len] : A, ee = flip ? [-e[0], -e[1]] : e, m = new T.Matrix4();
      m.set(n[0] * K, 0, ee[0] * K, o[0] * K, 0, K, 0, lv * K, n[1] * K, 0, ee[1] * K, o[1] * K, 0, 0, 0, 1); return m; };
    G.P.forEach(function(poly){   /* 造作 */
      var sh = new T.Shape(); poly.forEach(function(p, i){ if (i) sh.lineTo(p[0], p[1]); else sh.moveTo(p[0], p[1]); });
      var gm = new T.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false, steps: 1, curveSegments: 1 }); gm.applyMatrix4(mtx()); gm.computeVertexNormals();
      var me = new T.Mesh(gm, kanMat1140(r.fin)); me.castShadow = me.receiveShadow = true; me.userData.kan = r.id; me.userData.top1140 = top; g.add(me);
    });
    var sl = new T.Shape(), Lx = G.L.x, Ly = G.L.y; sl.moveTo(Lx - 5, Ly - 4); sl.lineTo(Lx + 5, Ly - 4); sl.lineTo(Lx + 5, Ly + 4); sl.lineTo(Lx - 5, Ly + 4);   /* LED の線 */
    var lg = new T.ExtrudeGeometry(sl, { depth: len, bevelEnabled: false, steps: 1, curveSegments: 1 }); lg.applyMatrix4(mtx());
    var led = new T.Mesh(lg, new T.MeshBasicMaterial({ color: KN1140.on ? new T.Color(r.hex).multiplyScalar(5) : new T.Color(0xcfd3d6) })); led.userData.kan = r.id; led.userData.top1140 = top; g.add(led);
    if (!KN1140.on) return;
    G.S.forEach(function(s){   /* 光の膜（夜だけ） */
      var rm = s.role !== "zo", u0 = rm ? r.u0 : 0, u1 = rm ? r.u1 : len; if (!(u1 - u0 > 50)) return;
      var tex = kanTex1140(s, r, u0, u1); if (!tex) return;
      var off = rm ? 3 : 1.5, ox = s.n[0] * off, oy = s.n[1] * off, a = s.a, b = s.b;
      var P = [].concat(W3(a[0] + ox, a[1] + oy, u0), W3(b[0] + ox, b[1] + oy, u0), W3(a[0] + ox, a[1] + oy, u1), W3(b[0] + ox, b[1] + oy, u1));
      var bg = new T.BufferGeometry(); bg.setAttribute("position", new T.Float32BufferAttribute(P, 3)); bg.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 0, 1, 1, 0, 1, 1], 2)); bg.setIndex([0, 1, 2, 2, 1, 3]);
      var alb = s.role === "zo" ? r.alb : s.role === "floor" ? .5 : s.role === "ceil" ? .9 : .85;
      var mat = new T.MeshBasicMaterial({ map: tex, color: new T.Color(r.hex).multiplyScalar(2.3 * alb), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
      var me = new T.Mesh(bg, mat); me.userData.glow1140 = 1; me.userData.top1140 = top || s.role === "ceil"; me.renderOrder = 2; g.add(me);
    });
  }
  function kanVis1140(){
    var g = KN1140.g; if (!g) return; var show = !(STEP980 < 8), ceil = CEILON !== false;
    g.children.forEach(function(o){ var u = o.userData || {}; o.visible = show && (!u.top1140 || ceil) && (!u.glow1140 || KN1140.on); });
  }
  function kanBuild1140(){
    if (!scene || !T) return; var g = kanGrp1140(); if (!g) return; kanClear1140(); kanBtn1140();
    var L = []; if (MODEL && window.KAN1140 && window.KAN1140.runs) try { L = window.KAN1140.runs() || []; } catch(e){ warn("間接照明を読めませんでした", e); L = []; }
    var fx = 0, ar = 0, rs = Object.create(null);
    L.forEach(function(r){ try { kanRun1140(r, g); fx += r.flux * .55; if (!rs[r.room]){ rs[r.room] = 1; ar += r.area || 0; } } catch(e){ warn("間接照明を作れませんでした", e); } });
    KN1140.bounce = ar > 0 ? Math.min(.5, fx / ar * .0007) : 0;   /* 跳ね返り：光の量（lm）× 壁・天井の白さ ÷ 部屋の広さ */
    kanVis1140(); if (KN1140.on) lightSet(); if (R) R.shadowMap.needsUpdate = true; ask();
    return g.children.length;
  }
  function kanNight1140(){   /* lightSet の最後に呼ばれる：夜なら、空と日ざしを落として跳ね返りの光だけにする */
    if (!hemi || !scene) return;
    try { kanVis1140(); } catch(e){}
    if (!KN1140.on){
      if (scene.background && scene.background.isColor) scene.background.setHex(KN1140.bg);
      if (R) R.toneMappingExposure = EXPO;
      if (KN1140.envOff){ KN1140.envOff = false; sun.castShadow = QUAL === "hq"; Object.keys(MATS).forEach(function(k){ try { envSet(MATS[k], k); } catch(e){} }); if (R) R.shadowMap.needsUpdate = true; }
      return;
    }
    hemi.intensity = .045 + KN1140.bounce; if (R) R.toneMappingExposure = EXPO * 1.25;   /* 夜は目が暗さに慣れた明るさ */ sun.intensity = 0; sun.castShadow = false; if (fill){ fill.intensity = 0; fill.visible = false; }
    if (scene.background && scene.background.isColor) scene.background.setHex(0x0b1018);
    KN1140.envOff = true; Object.keys(MATS).forEach(function(k){ var m = MATS[k]; if (m && m.isMeshStandardMaterial && m.envMap) m.envMapIntensity = .02; });   /* つやに映る「昼の部屋の絵」は夜は消す */
  }
  function kanNightSet1140(on, user){
    on = !!on; if (on === KN1140.on){ kanBtnSync1140(); return on; }
    KN1140.on = on; kanBuild1140(); lightSet(); kanBtnSync1140();
    if (user) say(on ? "夜にしました（間接照明の光を見られます）" : "昼にもどしました", 1800);
    ask(); return on;
  }
  function kanAt1142(sx, sy, h){   /* CAD-1143：立体で間接照明（造作・LED）を触ったか。壁・天井・床の当たりより手前なら、その id */
    var g = KN1140.g; if (!g || !g.children.length || !R || !cam || !V || !V.cvs) return null;
    var rc = V.cvs.getBoundingClientRect(); if (!(rc.width > 0) || !(rc.height > 0)) return null;
    place(); cam.updateMatrixWorld(true);
    var ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2((sx - rc.left) / rc.width * 2 - 1, -((sy - rc.top) / rc.height * 2 - 1)), cam);
    var hs = ray.intersectObjects(g.children.filter(function(o){ return o.visible && o.userData.kan && !o.userData.glow1140; }), false); if (!hs.length) return null;
    var d = hs[0].distance, z = h ? (h.kind === "wall" ? h.z : h.kind === "ceil" ? h.ch : (h.lv || 0)) : null;
    if (h && fin(h.x) && fin(h.y) && fin(z) && new T.Vector3(h.x * K, z * K, h.y * K).distanceTo(ray.ray.origin) < d - .02) return null;   /* 壁などの方が手前 */
    return hs[0].object.userData.kan;
  }
  function kanBtn1140(){ if (!V || !V.row || XB.night1140) return; btnSet("night1140", "夜", function(){ kanNightSet1140(!KN1140.on, true); }); kanBtnSync1140(); }
  function kanBtnSync1140(){ var b = XB.night1140; if (!b) return; b.dataset.kan1140 = KN1140.on ? "on" : "off"; b.setAttribute("aria-pressed", String(KN1140.on)); }   /* 夜の間は黄色（iPhone のカメラの夜モードと同じ） */
