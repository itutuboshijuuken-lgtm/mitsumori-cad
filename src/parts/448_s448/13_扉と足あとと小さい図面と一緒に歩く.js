  /* ----- 扉：近づくと開く ----- */
  var DWS = Object.create(null), DWID = null, DWTXT = "この戸を開けた先は、階段の吹き抜けです（床がありません）。戸の向きを直してください。";   /* 戸の警告の知らせ：戸ごとの「もう出した」と出した時刻・今出している戸（Fable 703） */
  function seeDoor(x, y, d, tx, ty){   /* 目の場所から、その戸（の赤い印の下。tx・ty＝壁の芯の上の点）の面の手前まで、目の高さの壁に当たらずに見通せるか（壁の向こうの戸には、警告の知らせを出さない。Fable 703） */
    var G = MODEL && MODEL.segs, nx = -(d.uy || 0), ny = d.ux || 0, pv, k, ex, ey, n, i, j, t, px, py, s;
    if (!G || (!nx && !ny)) return true;
    pv = Math.abs((x - tx) * nx + (y - ty) * ny); k = (d.th || 120) / 2 + 40;
    if (pv <= k + 20) return true;                                                  /* 戸口の中に立っている */
    ex = tx + (x - tx) * k / pv; ey = ty + (y - ty) * k / pv;                       /* 戸の面の少し手前（目の側） */
    n = Math.max(1, Math.ceil(Math.hypot(ex - x, ey - y) / 50));
    for (i = 0; i <= n; i++){ t = i / n; px = x + (ex - x) * t; py = y + (ey - y) * t; for (j = 0; j < G.length; j++){ s = G[j]; if (segD(px, py, s[0], s[1], s[2], s[3]) < s[4]) return false; } }
    return true;
  }
  function doorSay(d, x, y){   /* 警告のある戸：赤い印（通る所の上・片引き戸は戸袋の上も）の近く（1.4m 以内）にいて、見えている時に、理由を 1 回出す。見えなくなったら（となりの部屋へ移った等）すぐ消す。1.9m より離れたら、また出せるようにする。同じ戸は 20 秒あける（Fable 703） */
    var w = DWS[d.id] || (DWS[d.id] = { on: 0, t: 0 }), P = [[d.x, d.y]], L = 1e9, far, now = performance.now();
    function see(r){ var ok = false; P.forEach(function(p){ if (!ok && p[2] < r && seeDoor(x, y, d, p[0], p[1])) ok = true; }); return ok; }
    if (d.pk) P.push([d.x + d.ux * d.pk, d.y + d.uy * d.pk]);
    P.forEach(function(p){ p[2] = Math.hypot(p[0] - x, p[1] - y); if (p[2] < L) L = p[2]; });
    if (HOLD !== null || SQ) return;
    far = VIEW !== "eye" || L >= 1900; if (far) w.on = 0;
    if (far || !see(1900)){ if (DWID === d.id){ if (V && V.msg.textContent === DWTXT) say(""); DWID = null; } return; }   /* 離れた・見えなくなった：出ている知らせを消す */
    if (w.on || !see(1400)) return;
    w.on = 1; if (w.t && now - w.t < 20000) return;
    w.t = now; DWID = d.id; say(DWTXT, 5200);
  }
  function doorsAim(){ if (!fp) return; var x = fp.x / K, y = fp.z / K, ch = false; DOORS.forEach(function(d){ if (!d.auto) return; var near = VIEW === "eye" && Math.hypot(d.x - x, d.y - y) < (d.tgt ? 1900 : 1400), t = HOLD !== null ? HOLD : near ? 1 : 0; if (t !== d.tgt){ d.tgt = t; ch = true; } if (d.wv) doorSay(d, x, y); }); if (DWID && !DOORS.some(function(d){ return d.wv && d.id === DWID; })){ if (V && V.msg.textContent === DWTXT) say(""); DWID = null; } if (ch) kick(); }
  function doorsStep(dt){
    var act = false, endAny = false;
    DOORS.forEach(function(d){
      if (d.a === d.tgt) return;
      var na = d.a + (d.tgt - d.a) * (1 - Math.pow(.0005, dt)); if (Math.abs(d.tgt - na) < .006) na = d.tgt;
      d.a = na; d.apply(); if (na === d.tgt) endAny = true; else act = true;
    });
    if (endAny && R && QUAL === "hq") R.shadowMap.needsUpdate = true;   /* 開け閉めが済んだら、日ざしの影を1回だけ直す */
    return act || endAny;
  }
  /* ----- 足あと ----- */
  function footBuild(){
    if (!scene) return;
    if (footObj){ scene.remove(footObj); footObj.traverse(function(o){ if (o.geometry) try { o.geometry.dispose(); } catch(e){} }); footObj = null; }
    if (!SHOWF || SQ || (TOUCH && !TWALK) || !MODEL || (!NODES.length && !(MODEL.smark && MODEL.smark.length)) || !fp) return;   /* 置く物を持っている間は、足あとを出さない（タップ＝置く、と分かるように） */
    var acc = new Acc(), S = 245, hx = fp.x / K, hy = fp.z / K;
    NODES.forEach(function(nd, i){
      if (VIEW === "eye" && (nd.sm || Math.hypot(nd.x - hx, nd.y - hy) < 430)) return;   /* いま立っている所の足あとは出さない（階段の印と重なる足あとも） */
      var yw = (nd.yaw !== null && nd.kind === "d") ? nd.yaw : Math.atan2(nd.x - hx, -(nd.y - hy)), fx = Math.sin(yw), fy = -Math.cos(yw), rx = -fy, ry = fx;
      var P = function(a, b){ return [(nd.x + (rx * a + fx * b) * S) * K, (nd.lv || 0) * K + .009, (nd.y + (ry * a + fy * b) * S) * K]; };
      acc.quad("foot", [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], { k: "foot", i: i });
    });
    if (VIEW === "eye") (MODEL.smark || []).forEach(function(mk, i){   /* 階段の印（Fable 699）：上が階段の方 */
      var fx = Math.sin(mk.yaw), fy = -Math.cos(mk.yaw), rx = -fy, ry = fx, S2 = 300;
      var P = function(a, b){ return [(mk.x + (rx * a + fx * b) * S2) * K, (mk.lv || 0) * K + .0095, (mk.y + (ry * a + fy * b) * S2) * K]; };
      acc.quad("stm:" + (mk.up ? "u" : "d") + ":" + mk.label, [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], { k: "foot", s: i });
    });
    footObj = acc.mesh(); if (footObj){ footObj.children.forEach(function(m){ m.renderOrder = 3; }); scene.add(footObj); }
  }
  function ringAt(x, y){
    if (!scene || !T) return;
    if (!ringObj){ var g = new T.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); ringObj = new T.Mesh(g, mat("ring")); ringObj.renderOrder = 4; ringObj.visible = false; scene.add(ringObj); }
    ringObj.position.set(x * K, (MODEL ? lvOf(MODEL, x, y) : 0) * K + .012, y * K); ringObj.visible = true; RING = 0;
  }
  function ringHide(){ if (ringObj) ringObj.visible = false; RING = -1; }
  function ringStep(dt){ if (!ringObj || !ringObj.visible || RING < 0) return false; RING += dt; var u = (RING % .9) / .9, s = .5 + u * .55; ringObj.scale.set(s, 1, s); ringObj.material.opacity = 1 - u * u; return true; }
  /* ----- 右上の小さい図面：いまいる所と向き。部屋をタップすると、そこへ移る ----- */
  function mapGeo(){
    if (!MODEL || !V) return null;
    var b = MODEL.box, bw = Math.max(1, b.x1 - b.x0), bh = Math.max(1, b.y1 - b.y0), pad = 7, W = Math.min(124, Math.max(86, V.mid.clientWidth * .3)), H = Math.min(150, Math.max(70, V.mid.clientHeight * .24)), sc = Math.min((W - 2 * pad) / bw, (H - 2 * pad) / bh);
    return { sc: sc, pad: pad, x0: b.x0, y0: b.y0, w: Math.round(bw * sc + 2 * pad), h: Math.round(bh * sc + 2 * pad) };
  }
  function mapDraw(){
    if (!V) return; var c = V.map, g = mapGeo();
    if (!g || !fp){ c.style.display = "none"; V.mapK = null; return; }
    var dpr = Math.min(window.devicePixelRatio || 1, 3), X = function(x){ return g.pad + (x - g.x0) * g.sc; }, Y = function(y){ return g.pad + (y - g.y0) * g.sc; };
    if (V.mapK !== g.w + "x" + g.h + "@" + dpr){ V.mapK = g.w + "x" + g.h + "@" + dpr; c.width = Math.round(g.w * dpr); c.height = Math.round(g.h * dpr); c.style.width = g.w + "px"; c.style.height = g.h + "px"; }
    var shown = c.style.display === "block"; c.style.display = "block"; V.mapG = g; if (!shown || V.mapPlaced !== V.mid.clientWidth + "x" + V.mid.clientHeight){ V.mapPlaced = V.mid.clientWidth + "x" + V.mid.clientHeight; mapPlace(); }
    var x = c.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, g.w, g.h);
    MODEL.rooms.forEach(function(r){
      x.beginPath(); [r.poly].concat(r.holes).forEach(function(Q){ Q.forEach(function(p, i){ if (i) x.lineTo(X(p[0]), Y(p[1])); else x.moveTo(X(p[0]), Y(p[1])); }); x.closePath(); });
      x.fillStyle = r.id === fpRoom ? "rgba(37,99,176,.20)" : "#ffffff"; x.fill("evenodd");
    });
    x.fillStyle = "#d5dae0"; MODEL.blocks.forEach(function(q){ x.fillRect(X(q[0] + 120), Y(q[1] + 120), (q[2] - q[0] - 240) * g.sc, (q[3] - q[1] - 240) * g.sc); });
    x.strokeStyle = "#2c343e"; x.lineCap = "butt"; MODEL.col.forEach(function(s){ x.lineWidth = Math.max(1.5, s[4] * 2 * g.sc); x.beginPath(); x.moveTo(X(s[0]), Y(s[1])); x.lineTo(X(s[2]), Y(s[3])); x.stroke(); });
    var px = clamp(X(fp.x / K), 5, g.w - 5), py = clamp(Y(fp.z / K), 5, g.h - 5), yw = (VIEW === "top" && TV) ? -TV.yaw : fp.yaw, hv = Math.atan(Math.tan(fp.fov * Math.PI / 360) * (cam ? cam.aspect : 1)), L = 26;
    x.fillStyle = "rgba(37,99,176,.28)"; x.beginPath(); x.moveTo(px, py); x.arc(px, py, L, yw - Math.PI / 2 - hv, yw - Math.PI / 2 + hv); x.closePath(); x.fill();
    x.fillStyle = "#2563B0"; x.strokeStyle = "#ffffff"; x.lineWidth = 1.5; x.beginPath(); x.arc(px, py, 4.2, 0, 6.2832); x.fill(); x.stroke();
    Object.keys(PEER843).forEach(function(id){ var q = PEER843[id]; if (!q || !isFinite(q.x)) return; var qx = X(q.x), qy = Y(q.y);   /* CAD-843：一緒に歩いている人 */
      x.fillStyle = q.col + "55"; x.beginPath(); x.moveTo(qx, qy); x.arc(qx, qy, 20, q.yaw - Math.PI / 2 - .5, q.yaw - Math.PI / 2 + .5); x.closePath(); x.fill();
      x.fillStyle = q.col; x.strokeStyle = "#ffffff"; x.lineWidth = 1.5; x.beginPath(); x.arc(qx, qy, 4.6, 0, 6.2832); x.fill(); x.stroke();
      if (q.mkp){ x.fillStyle = q.col; x.strokeStyle = "#ffffff"; x.lineWidth = 1.5; x.fillRect(X(q.mkp[0]) - 4, Y(q.mkp[1]) - 4, 8, 8); x.strokeRect(X(q.mkp[0]) - 4, Y(q.mkp[1]) - 4, 8, 8); } if (q.slb){ x.strokeStyle = "#ffffff"; x.lineWidth = 4.5; x.strokeRect(X(q.slb[0]) - 6, Y(q.slb[1]) - 6, 12, 12); x.strokeStyle = q.col; x.lineWidth = 2.5; x.strokeRect(X(q.slb[0]) - 6, Y(q.slb[1]) - 6, 12, 12); }   /* CAD-910 */ });   /* CAD-847：相手が指している所 */
  }
  /* CAD-843：一緒に歩いている人の人形（体・頭・鼻＝向き・名札）。list＝[{id, x, y, h（目の高さ・mm）, yaw（ラジアン）, n（名前）, col}]。null で全部消す */
  var PEER843 = Object.create(null), MARKP = null, MYCOL869 = null;
  /* ===== CAD-910（Fable。翔伍 12/1「一緒に歩く」で見つかった山①）：触った窓・物を、触った人の色の枠で囲む =====
     ・自分：RITTAI.select(触った所の知らせ) で、その窓・物を自分の色（1人の時は青）の枠で囲む。壁・床・天井の印（RITTAI.mark）を出した時と、帯を閉じた時（mark(null)）に消える。
     ・相手：一緒に歩くの位置の知らせに sl＝"list|id" を足す（古い版は読み飛ばすだけ）。受け取った側は、自分の家の同じ物を、相手の色の枠で囲み、相手の名札を付ける。
     ・枠は見た目だけ（scene に直に置く＝タップ・歩く計算・保存・見積には入らない）。相手の名札は、壁の向こうでも見える（どこの話か探せるように。大きさは、遠くても同じ）。 */
  var SEL910 = null;   /* 自分が触っている物：{ list, id, sig, o（枠の部品）, b（外形） } */
  /* ===== CAD-911（Fable。翔伍 12/1「一緒に歩く」の山②③）=====
     ② 虫眼鏡：指で引っぱっている間、指の下は見えないので、指の先のまわりを2倍にして、指の少し上に丸く出す（iPhone の虫眼鏡と同じ考え）。真ん中の十字＝指の先。
        動かす道具・範囲を引っぱる道具（RITTAI.adjust／rect）の間は自動で出る。並びから引っぱって置く時（触って候補）は RITTAI.loupe(x, y)／loupe(null)。
     ③ つまんで動かす：置いてある窓・物の上で指を止めたまま 0.45秒 → 動かす道具が開いて、その指のまま引っぱれる → 指を離した所に置く（戻すで戻せる）。
        動かしている間、床から・近くの壁（端）からの寸法が、絵の上に出る（動かす道具の線と数字のまま）。置いた後は、その物の帯が出る（細かい直しは帯の矢印・数字で）。
        動かさずに離したら、タップと同じ（その物の帯）。知らせ先（RITTAI.touch）には わけ＝"hold" で知らせ、知らせ先が RITTAI.adjust を開いた時だけ、指を引き継ぐ。
        つまんでいる間は、下の帯を出さない・今ある帯も動かさない（絵の大きさが変わると、物が指の下からずれるため）。 */
  var LP911 = null, LPD911 = 124, HOLD911 = null, HINT911 = 0;   /* HOLD911＝つまんだ知らせを出している最中（この間に開いた道具は、帯を出さない・今の帯も動かさない） */
  function lpMake911(){
    var d = el("div", "position:fixed;left:0;top:0;width:" + LPD911 + "px;height:" + LPD911 + "px;border-radius:50%;overflow:hidden;pointer-events:none;z-index:2147483000;display:none;background:#dfe5ec;box-shadow:0 0 0 3px #fff,0 0 0 5px " + SQC + ",0 8px 20px rgba(0,0,0,.38)"), c = document.createElement("canvas");
    c.style.cssText = "width:100%;height:100%;display:block"; d.appendChild(c); d.id = "rittaiLoupe"; document.body.appendChild(d);
    return { node: d, cvs: c, on: false, x: 0, y: 0, n: 0 };
  }
  function lpShow911(cx, cy){
    if (!V || !V.open || !R || !V.cvs || !fin(cx) || !fin(cy)){ lpHide911(); return; }
    var rc = V.cvs.getBoundingClientRect(), D = LPD911, L, x, y;
    if (cx < rc.left || cx > rc.right || cy < rc.top || cy > rc.bottom){ lpHide911(); return; }   /* 立体の絵の外（下の並びの上など）では出さない */
    L = LP911 || (LP911 = lpMake911()); L.x = cx; L.y = cy;
    x = clamp(cx, rc.left + D / 2 + 6, rc.right - D / 2 - 6); y = cy - D / 2 - 64;
    if (y - D / 2 < rc.top + 6){ y = clamp(cy - 16, rc.top + D / 2 + 6, rc.bottom - D / 2 - 6); x = clamp(cx > (rc.left + rc.right) / 2 ? cx - D / 2 - 58 : cx + D / 2 + 58, rc.left + D / 2 + 6, rc.right - D / 2 - 6); }   /* 上に置く場所が無い時は、指の横 */
    L.node.style.transform = "translate(" + Math.round(x - D / 2) + "px," + Math.round(y - D / 2) + "px)";
    if (!L.on){ L.on = true; L.node.style.display = "block"; }
    ask();
  }
  function lpHide911(){ var L = LP911; if (L && L.on){ L.on = false; L.node.style.display = "none"; } }
  function lpDraw911(){   /* 立体を描いた直後に、その絵から写す（後から写すと、絵が消えている端末がある） */
    var L = LP911; if (!L || !L.on || !V || !V.cvs) return;
    var rc = V.cvs.getBoundingClientRect(); if (!(rc.width > 0) || !(rc.height > 0)) return;
    var D = LPD911, Z = 2, dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(D * dpr), c = L.cvs, kx = V.cvs.width / rc.width, ky = V.cvs.height / rc.height, sw = D / Z * kx, sh = D / Z * ky, sx = (L.x - rc.left) * kx - sw / 2, sy = (L.y - rc.top) * ky - sh / 2, g, m = w / 2, r = 9 * dpr;
    if (c.width !== w){ c.width = w; c.height = w; }
    g = c.getContext("2d"); g.fillStyle = "#dfe5ec"; g.fillRect(0, 0, w, w);
    try { g.drawImage(V.cvs, sx, sy, sw, sh, 0, 0, w, w); } catch(e){}
    var P = (SQ && SQ.lpp) || [], fx = L.x - rc.left, fy = L.y - rc.top, k = Z * dpr, X = function(a){ return (a[0] - fx) * k + m; }, Y = function(a){ return (a[1] - fy) * k + m; }, tr = function(ps, close){ g.beginPath(); ps.forEach(function(a, i){ if (i) g.lineTo(X(a), Y(a)); else g.moveTo(X(a), Y(a)); }); if (close) g.closePath(); };
    g.lineCap = "round"; g.lineJoin = "round";
    P.forEach(function(q){   /* 動かす道具の線（立体の絵の上に重ねている線）も、同じ倍率で写す：外形の四角・寸法の点線・印 */
      if (q[0] === 1){ tr(q[1], true); g.fillStyle = SQC; g.globalAlpha = q[2]; g.fill(); g.globalAlpha = 1; }
      else if (q[0] === 0){ tr(q[1], false); g.setLineDash([]); g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 5 * dpr; g.stroke(); g.strokeStyle = SQC; g.lineWidth = 2.4 * dpr; g.setLineDash(q[2] ? [7 * dpr, 5 * dpr] : []); g.stroke(); g.setLineDash([]); }
      else if (q[0] === 2){ g.beginPath(); g.arc(X(q[1]), Y(q[1]), 13 * dpr, 0, 6.2832); g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 6 * dpr; g.stroke(); g.strokeStyle = SQC; g.lineWidth = 3 * dpr; g.stroke(); }
    });
    [["#ffffff", 3.5 * dpr], [SQC, 1.6 * dpr]].forEach(function(q){ g.strokeStyle = q[0]; g.lineWidth = q[1]; g.beginPath(); g.moveTo(m - r, m); g.lineTo(m + r, m); g.moveTo(m, m - r); g.lineTo(m, m + r); g.stroke(); });   /* 真ん中の十字＝指の先 */
    L.n++;
  }
  function selBox910(list, id){   /* その窓・物の外形（mm）：{ x, y, z＝真ん中、sx＝幅（壁の物は壁に沿う向き）、sy＝奥行、sz＝高さ、ry＝向き }。この家に無ければ null */
    if (!MODEL || !T || id == null) return null;
    id = String(id); list = String(list || "");
    var sash = list === "sashes", keys = list === "fx" ? ["f:" + id] : sash ? ["d:" + id] : ["t:" + id, "f:" + id, "d:" + id], u = null, key = null, op = null, wu = null, d, g, bb, W, mid;
    keys.forEach(function(k){ if (!u) MODEL.units.forEach(function(q){ if (!u && q.key === k){ u = q; key = k; } }); });
    if (!u && (sash || !list)) MODEL.units.forEach(function(q){ if (q.kind === "wall" && q.d && !q.d.ghost) arr(q.d.ops).forEach(function(c){ if (!op && String(c.id) === id && !c.gone){ op = c; wu = q.d; } }); });   /* 窓：壁の部品の中の開口 */
    if (!u && !op) return null;
    d = u ? u.d : null;
    if (op || u.kind === "door"){
      g = op ? { s0: op.s0, s1: op.s1, z0: op.v0 !== undefined ? op.v0 : op.z0, z1: op.v1 !== undefined ? op.v1 : op.z1 } : { s0: d.s0, s1: d.s1, z0: d.z0 || 0, z1: d.z1 || 0 };
      if (!op) MODEL.units.forEach(function(q){ if (q.kind === "wall" && q.d && q.d.a === d.a) wu = q.d; });
      W = wu || d; if (!W || !W.a || !fin(W.ux) || !fin(W.uy) || !fin(g.s0) || !(g.s1 > g.s0) || !fin(g.z0) || !fin(g.z1)) return null;
      mid = (g.s0 + g.s1) / 2;
      return { x: W.a[0] + W.ux * mid, y: W.a[1] + W.uy * mid, z: (g.z0 + g.z1) / 2, sx: g.s1 - g.s0, sy: (fin(W.th) ? W.th : 130) + 40, sz: Math.abs(g.z1 - g.z0), ry: Math.atan2(-W.uy, W.ux) };
    }
    if (!UNITS[key] || !UNITS[key].obj) return null;
    bb = boxOf(key); if (!bb) return null;
    return { x: (bb.x0 + bb.x1) / 2, y: (bb.y0 + bb.y1) / 2, z: (bb.z0 + bb.z1) / 2, sx: bb.x1 - bb.x0, sy: bb.y1 - bb.y0, sz: bb.z1 - bb.z0, ry: 0 };
  }
  function tex910(cv){ var t = new T.CanvasTexture(cv); try { if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; } catch(e){} return t; }   /* 名札の絵：色をそのまま出す（前は白っぽくなっていた） */
  function selMesh910(b, col, name){   /* 枠の部品：うすい色の箱＋太い枠＋名札（相手の時だけ） */
    var g = new T.Group(), c = new T.Color(col), pad = Math.max(b.sx, b.sy, b.sz) < 300 ? 45 : 28, X = (Math.max(b.sx, 30) + pad * 2) * K, Y = (Math.max(b.sz, 30) + pad * 2) * K, Z = (Math.max(b.sy, 30) + pad * 2) * K, t = clamp(Math.max(X, Y, Z) * .018, .012, .026);
    var mf = new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide }), mb = new T.MeshBasicMaterial({ color: c });
    var fill = new T.Mesh(new T.BoxGeometry(X, Y, Z), mf), sp = null; fill.renderOrder = 6; g.add(fill);
    [-1, 1].forEach(function(p){ [-1, 1].forEach(function(q){
      [[X + t, t, t, 0, p * Y / 2, q * Z / 2], [t, Y + t, t, p * X / 2, 0, q * Z / 2], [t, t, Z + t, p * X / 2, q * Y / 2, 0]].forEach(function(r){
        var m1 = new T.Mesh(new T.BoxGeometry(r[0], r[1], r[2]), mb); m1.position.set(r[3], r[4], r[5]); m1.renderOrder = 7; g.add(m1); });
    }); });
    if (name){   /* 相手の名札（下向きの矢つき＝「この物」） */
      var cv = document.createElement("canvas"); cv.width = 256; cv.height = 96; var c2 = cv.getContext("2d");
      c2.fillStyle = col; c2.beginPath(); if (c2.roundRect) c2.roundRect(4, 4, 248, 56, 28); else c2.rect(4, 4, 248, 56); c2.fill();
      c2.beginPath(); c2.moveTo(104, 58); c2.lineTo(152, 58); c2.lineTo(128, 92); c2.closePath(); c2.fill();
      c2.fillStyle = "#fff"; c2.font = "bold 30px sans-serif"; c2.textAlign = "center"; c2.textBaseline = "middle"; c2.fillText(String(name).slice(0, 8), 128, 33);
      sp = new T.Sprite(new T.SpriteMaterial({ map: tex910(cv), depthTest: false, sizeAttenuation: false, toneMapped: false })); sp.center.set(.5, 0); sp.scale.set(.2, .075, 1); sp.position.y = Y / 2 + .02; sp.renderOrder = 9; g.add(sp);
    }
    g.position.set(b.x * K, b.z * K, b.y * K); g.rotation.y = b.ry || 0; g.userData.sel910 = { fill: mf, u: 1, tag: sp };
    return g;
  }
  function selDrop910(o){ if (!o) return; if (o.parent) o.parent.remove(o); o.traverse(function(c){ try { if (c.geometry) c.geometry.dispose(); var m = c.material; if (m){ if (m.map) m.map.dispose(); m.dispose(); } } catch(e){} }); }
  function selPose910(o){ var s = o && o.userData.sel910; if (!s) return; var r = 1 - s.u, k = 1 + .14 * r * r; o.scale.set(k, k, k); s.fill.opacity = .16 + .34 * r; }
  function selTag910(){   /* 描く直前：相手の名札を、画面の上でいつも同じ大きさ（横 約112px）にする。見る角度の広さ（目線・上から）と画面の高さ（縦・横）に合わせる */
    var H = 0, sx = 0; Object.keys(PEER843).forEach(function(id){ var q = PEER843[id], o = q && q.slo, sp = o && o.userData.sel910.tag; if (!sp || !cam || !V || !V.cvs) return;
      if (!H){ H = V.cvs.clientHeight || 600; sx = 112 * 2 * Math.tan(cam.fov * Math.PI / 360) / H; }
      var sc = o.scale.x || 1; sp.scale.set(sx / sc, sx * .375 / sc, 1); });
  }
  function selStep910(dt){   /* 触った時、枠が少し大きい所から縮んで収まる（0.6秒。目を引くため）。動いている間は true */
    var on = false, f = function(o){ var s = o && o.userData.sel910; if (!s || s.u >= 1) return; s.u = Math.min(1, s.u + dt / .6); selPose910(o); on = true; };
    if (SEL910) f(SEL910.o); Object.keys(PEER843).forEach(function(id){ var q = PEER843[id]; if (q && q.slo) f(q.slo); });
    return on;
  }
  function selSet910(sel, quiet){   /* 自分の枠を付ける・外す（sel＝{ kind:"sash", id }／{ list, id }／null）。quiet＝縮む動きなし（家が描き直された時の取り直し） */
    var list = sel ? (sel.kind === "sash" ? "sashes" : String(sel.list || "")) : "", id = (sel && sel.id != null) ? String(sel.id) : "", b = id ? selBox910(list, id) : null, col = MYCOL869 ? MYCOL869.c : "#2563b0";
    var sig = b ? col + "|" + JSON.stringify(b) : "", same = !!(SEL910 && b && SEL910.list === list && SEL910.id === id);
    if (same && SEL910.sig === sig && SEL910.o.parent === scene) return true;
    if (SEL910){ selDrop910(SEL910.o); SEL910 = null; ask(); }
    if (!b || !scene) return false;
    var o = selMesh910(b, col, ""); o.userData.sel910.u = (same || quiet) ? 1 : 0; selPose910(o); scene.add(o);
    SEL910 = { list: list, id: id, sig: sig, o: o, b: b };
    if (o.userData.sel910.u < 1) kick(); ask();
    return true;
  }
  function peerSel910(q, quiet){   /* 相手が触っている物（q.sls＝"list|id"）を、相手の色の枠で囲む。自分の家にその物がまだ無い時は出さない（家が届いて描き直された時に、もう一度見る） */
    if (q.slo){ selDrop910(q.slo); q.slo = null; } q.slb = null;
    var s = q.sls || "", i = s.indexOf("|"), b = (i >= 0 && scene && T) ? selBox910(s.slice(0, i), s.slice(i + 1)) : null; if (!b) return;
    q.slo = selMesh910(b, q.col, q.n || "相手"); q.slo.userData.sel910.u = quiet ? 1 : 0; selPose910(q.slo); q.slb = [b.x, b.y]; scene.add(q.slo);
  }
  function selSync910(){   /* 家が描き直された時：枠を取り直す（動かした・大きさを変えた・消えた） */
    if (SEL910) selSet910({ list: SEL910.list, id: SEL910.id }, true);
    Object.keys(PEER843).forEach(function(id){ var q = PEER843[id]; if (q && q.sls) peerSel910(q, true); });
  }
  function selState910(){   /* 検査用 */
    return { me: SEL910 ? { list: SEL910.list, id: SEL910.id, b: SEL910.b, on: SEL910.o.parent === scene, u: SEL910.o.userData.sel910.u } : null,
      peers: Object.keys(PEER843).map(function(id){ var q = PEER843[id]; return { id: id, n: q.n, col: q.col, sls: q.sls || "", on: !!(q.slo && q.slo.parent === scene), b: q.slb || null }; }) };
  }
  function peerMark847(q, mk){   /* CAD-847：相手が指している所（相手の青い印）を、相手の名札の色で出す */
    if (q.mko && scene){ scene.remove(q.mko); q.mko = null; }
    if (!mk || !Array.isArray(mk) || mk.length < 7 || !T || !scene) return;
    var w = mk[5] * K, h = mk[6] * K, g = new T.Group(), c = new T.Color(q.col);
    var pl = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .35, side: T.DoubleSide, depthWrite: false }));
    var ln = new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(w * 1.08, h * 1.08)), new T.LineBasicMaterial({ color: c }));
    g.add(pl); g.add(ln); g.rotation.set(mk[3], mk[4], 0); g.position.set(mk[0] * K, mk[2] * K, mk[1] * K); g.renderOrder = 6; q.mko = g; scene.add(g);
  }
  function peerMesh843(q){   /* CAD-846：職人＝大工の姿（ヘルメット・作業着・腰袋・地下足袋）、お客さん＝普段着の人（翔伍「大工の姿にして！お客さんも人に変えて」） */
    var g = new T.Group(), pro = q.k === "pro", MT = {};
    var M = function(c, r){ var k = c + "|" + (r || .7); return MT[k] || (MT[k] = new T.MeshStandardMaterial({ color: new T.Color(c), roughness: r || .7, metalness: 0 })); };
    var A = function(geo, mat, x, y, z, rx, ry, rz, sx, sy, sz){ var o = new T.Mesh(geo, mat); o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0); if (sx) o.scale.set(sx, sy, sz); o.castShadow = true; g.add(o); return o; };
    var Cap = function(r, l){ return new T.CapsuleGeometry(r, l, 6, 14); }, Cyl = function(a, b, h){ return new T.CylinderGeometry(a, b, h, 16); }, Sph = function(r){ return new T.SphereGeometry(r, 20, 14); };
    var skin = M("#e0b08a", .6), eye = M("#1d1d1f", .4), col = M(q.col, .55);
    if (pro){
      var pants = M("#34404f", .85), jk = M("#9a8e68", .8), boot = M("#1e232b", .6), lea = M("#7a4a24", .65), lea2 = M("#5b3519", .7);
      [-1, 1].forEach(function(sd){ var dx = .095 * sd;
        A(Cap(.056, .17), boot, dx, .056, .035, Math.PI / 2, 0, 0, 1.1, .9, 1);      /* 地下足袋 */
        A(Cyl(.062, .06, .16), boot, dx, .17, 0);                                      /* 足首まで */
        A(Cyl(.105, .066, .34), pants, dx, .4, 0);                                     /* ニッカの膝下（膨らみ） */
        A(Cyl(.1, .106, .4), pants, dx, .77, 0);                                       /* 太もも */
        A(Cap(.058, .42), jk, .232 * sd, 1.145, 0, 0, 0, .08 * sd);                     /* 腕（作業着の袖） */
        A(Sph(.05), skin, .255 * sd, .88, 0);                                           /* 手 */
        A(new T.BoxGeometry(.12, .16, .085), lea, .2 * sd, .96, .03, 0, .3 * sd, 0);   /* 腰袋 */
        A(new T.BoxGeometry(.09, .1, .07), lea2, .19 * sd, .985, -.07, 0, -.2 * sd, 0); /* 小袋 */
      });
      A(Cyl(.175, .165, .2), pants, 0, .99, 0, 0, 0, 0, 1, 1, .78);                  /* 腰 */
      A(new T.TorusGeometry(.172, .022, 8, 28), lea2, 0, 1.07, 0, Math.PI / 2, 0, 0, 1, .78, 1);   /* ベルト */
      A(Cyl(.012, .012, .22), M("#c8a66b", .6), .26, 1.0, -.02, .15, 0, .1);        /* 金づちの柄 */
      A(new T.BoxGeometry(.03, .03, .1), M("#8a9097", .35), .27, 1.11, -.01);        /* 金づちの頭 */
      A(Cap(.17, .22), jk, 0, 1.2, 0, 0, 0, 0, 1.15, 1, .72);                      /* 胴（作業着） */
      [-1, 1].forEach(function(sd){ A(new T.BoxGeometry(.08, .085, .012), M("#8a7e5a", .85), .085 * sd, 1.3, .118); });   /* 胸ポケット */
      A(new T.TorusGeometry(.068, .024, 8, 20), M("#f3f1ea", .9), 0, 1.46, 0, Math.PI / 2, 0, 0);   /* 首のタオル */
      A(Cyl(.05, .054, .1), skin, 0, 1.5, 0);
      A(Sph(.108), skin, 0, 1.62, 0, 0, 0, 0, .95, 1.06, 1);
      [-1, 1].forEach(function(sd){ A(new T.SphereGeometry(.013, 8, 6), eye, .036 * sd, 1.63, .098); A(new T.SphereGeometry(.026, 10, 8), skin, .1 * sd, 1.615, 0, 0, 0, 0, .5, 1, .8); });
      A(new T.SphereGeometry(.019, 10, 8), skin, 0, 1.6, .104, 0, 0, 0, 1, 1.2, 1.1);   /* 耳・鼻 */
      var hw = M("#f6f6f3", .35);
      A(new T.SphereGeometry(.128, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hw, 0, 1.643, -.005, 0, 0, 0, 1, 1, 1.07);   /* ヘルメット */
      A(Cyl(.138, .146, .014), hw, 0, 1.643, .018, 0, 0, 0, 1, 1, 1.13);            /* つば */
      A(new T.TorusGeometry(.126, .009, 6, 32), col, 0, 1.665, -.005, Math.PI / 2, 0, 0, 1, 1.07, 1);   /* 色の帯（名札と同じ色） */
    } else {
      var jean = M("#3f5f8a", .8), shoe = M("#f2f2f2", .5), knit = M(q.col, .9), hair = M("#3a2a20", .8);
      [-1, 1].forEach(function(sd){ var dx = .085 * sd;
        A(Cap(.047, .15), shoe, dx, .047, .03, Math.PI / 2, 0, 0, 1.1, .9, 1);       /* 靴 */
        A(Cyl(.088, .058, .84), jean, dx, .5, 0);                                      /* ジーンズ */
        A(Cap(.052, .42), knit, .205 * sd, 1.105, 0, 0, 0, .07 * sd);                   /* 腕（セーター） */
        A(Sph(.046), skin, .225 * sd, .88, 0);
      });
      A(Cyl(.16, .15, .14), jean, 0, .93, 0, 0, 0, 0, 1, 1, .8);
      A(Cap(.155, .2), knit, 0, 1.15, 0, 0, 0, 0, 1.1, 1, .74);                     /* 胴（セーター） */
      A(new T.TorusGeometry(.06, .018, 8, 20), knit, 0, 1.415, 0, Math.PI / 2, 0, 0); /* 襟 */
      A(Cyl(.046, .05, .1), skin, 0, 1.48, 0);
      A(Sph(.104), skin, 0, 1.585, 0, 0, 0, 0, .95, 1.06, 1);
      [-1, 1].forEach(function(sd){ A(new T.SphereGeometry(.012, 8, 6), eye, .034 * sd, 1.595, .095); A(new T.SphereGeometry(.024, 10, 8), skin, .097 * sd, 1.58, 0, 0, 0, 0, .5, 1, .8); });
      A(new T.SphereGeometry(.017, 10, 8), skin, 0, 1.567, .1, 0, 0, 0, 1, 1.2, 1.1);
      A(new T.SphereGeometry(.112, 22, 12, 0, Math.PI * 2, 0, Math.PI * .45), hair, 0, 1.592, -.006, 0, 0, 0, .97, 1.06, 1.03);   /* 髪（上） */
      A(new T.SphereGeometry(.111, 22, 10, Math.PI, Math.PI, Math.PI * .4, Math.PI * .36), hair, 0, 1.585, -.004, 0, 0, 0, .97, 1.06, 1.03);   /* 髪（後ろ） */
    }
    var cv = document.createElement("canvas"); cv.width = 256; cv.height = 64; var c2 = cv.getContext("2d"); c2.fillStyle = q.col; c2.beginPath(); if (c2.roundRect) c2.roundRect(4, 6, 248, 52, 26); else c2.rect(4, 6, 248, 52); c2.fill();
    c2.fillStyle = "#fff"; c2.font = "bold 30px sans-serif"; c2.textAlign = "center"; c2.textBaseline = "middle"; c2.fillText(String(q.n || "").slice(0, 8), 128, 33);
    var sp = new T.Sprite(new T.SpriteMaterial({ map: tex910(cv), depthTest: false, toneMapped: false })); sp.scale.set(.6, .15, 1);   /* CAD-910：名札の色を、上の帯の丸と同じ色に */ sp.position.y = pro ? 1.92 : 1.84; sp.renderOrder = 9; g.add(sp);
    g.userData.peer843 = 1; return g;
  }
  function peers843(list){
    if (!list){ Object.keys(PEER843).forEach(function(id){ var q = PEER843[id]; if (q && q.obj && scene) scene.remove(q.obj); if (q && q.mko && scene) scene.remove(q.mko); if (q && q.slo){ selDrop910(q.slo); q.slo = null; } delete PEER843[id]; }); try { mapDraw(); } catch(e){} if (V && V.open) renderNow(); return 0; }
    var seen = {}, chg = false;   /* CAD-869：変わった時だけ描き直す（前は 0.25秒ごとに毎回1枚余分に描いていて、相手のスマホが重くなっていた） */
    list.forEach(function(p){ if (!p || !p.id || !isFinite(p.x) || !isFinite(p.y)) return; seen[p.id] = 1; var q = PEER843[p.id];
      if (q && !q.obj && T && scene){ q.obj = peerMesh843(q); scene.add(q.obj); }   /* 立体を開く前に来た人も、開いたら出す */
      var pk = p.k || (p.col === "#ea580c" ? "pro" : "cust");
      if (!q || q.col !== p.col || q.n !== p.n || q.k !== pk){ if (q && q.obj && scene) scene.remove(q.obj); if (q && q.mko && scene) scene.remove(q.mko); if (q && q.slo){ selDrop910(q.slo); q.slo = null; } q = PEER843[p.id] = { col: p.col || "#16a34a", n: p.n || "", k: pk }; q.obj = (T && scene) ? peerMesh843(q) : null; if (q.obj) scene.add(q.obj); }
      q.x = p.x; q.y = p.y; q.yaw = isFinite(p.yaw) ? p.yaw : 0; q.h = isFinite(p.h) ? p.h : 1450; q.p = isFinite(p.p) ? p.p : 0; q.fi = typeof p.fi === "number" ? p.fi : null; if (q.fol !== !!p.fol){ q.fol = !!p.fol; chg = true; }   /* CAD-1068 */
      if (q.obj){ if (scene && q.obj.parent !== scene){ scene.add(q.obj); chg = true; }
        var pk869 = q.x + "," + q.y + "," + q.h + "," + q.yaw + "," + q.p;
        if (q.cx == null || Math.hypot(q.x - q.cx, q.y - q.cy) > 9000 || Math.abs(q.h - q.ch) > 1500){ q.cx = q.x; q.cy = q.y; q.ch = q.h; q.cyaw = q.yaw; q.cp = q.p; q.u = 1; q.pk = pk869; peerPut869(q); chg = true; }   /* はじめて・4m以上とんだ時は、その場に出す */
        else if (pk869 !== q.pk){ var now = performance.now(); q.pk = pk869; q.sx = q.cx; q.sy = q.cy; q.sh = q.ch; q.syaw = q.cyaw; q.sp = isFinite(q.cp) ? q.cp : q.p; q.dyaw = ((q.yaw - q.cyaw) % 6.283185 + 9.424778) % 6.283185 - 3.141593; var gap = now - (q.lt || now - 250); q.iv = q.iv ? q.iv * .7 + Math.min(gap, 1000) * .3 : 250; q.dur = Math.min(1500, Math.max(150, q.iv * 1.15, Math.hypot(q.x - q.sx, q.y - q.sy) / 6)); q.lt = q.t0 = now; q.u = 0; chg = true; } }   /* CAD-1067：かける時間は「届く間隔のならし」（電波で間が空いたり、まとめて届いても、止まる・ワープするのを減らす）。離れていても秒速6mより速くは動かさない。ワープは9m以上・階が変わった時だけ（前は4mで、急に目の前に出ていた） */   /* 次の位置へ、届く間隔をかけてなめらかに歩かせる */
      q.mkp = Array.isArray(p.mk) ? p.mk : null; var mks = p.mk ? JSON.stringify(p.mk) : ""; if (mks !== q.mks || (q.mko && q.mko.parent !== scene)){ q.mks = mks; peerMark847(q, p.mk || null); chg = true; }
      var sls910 = typeof p.sl === "string" ? p.sl : ""; if (sls910 !== (q.sls || "") || (q.slo && q.slo.parent !== scene)){ var nw910 = sls910 !== (q.sls || ""); q.sls = sls910; peerSel910(q, !nw910); chg = true; }   /* CAD-910：相手が触っている窓・物 */
    });
    Object.keys(PEER843).forEach(function(id){ if (!seen[id]){ var q = PEER843[id]; if (q && q.obj && scene) scene.remove(q.obj); if (q && q.mko && scene) scene.remove(q.mko); if (q && q.slo){ selDrop910(q.slo); q.slo = null; } delete PEER843[id]; chg = true; } });
    if (chg){ try { mapDraw(); } catch(e){} kick(); }
    return Object.keys(PEER843).length;
  }
  function peerPut869(q){ q.obj.position.set(q.cx * K, (q.ch - 1450) * K, q.cy * K); q.obj.rotation.y = Math.PI - q.cyaw; q.obj.visible = !q.fol && !(FOL1068 && PEER843[FOL1068] === q); }   /* CAD-1068：画面を見せている間は、見せている人・ついて見ている人の人形は出さない（自分の目の前に重なるため） */
  var FOL1068 = null;   /* CAD-1068：ついて見ている相手（PEER843 の id） */
  function folStop1068(why){ if (!FOL1068) return; var q = PEER843[FOL1068]; FOL1068 = null; if (q && q.obj) peerPut869(q); try { window.dispatchEvent(new CustomEvent("rittai-follow", { detail: { on: false, why: why || "" } })); } catch(e){} renderNow(); }
  function folStep1068(){   /* 相手の目の場所・向きに、自分の目を合わせる（毎こま） */
    if (!FOL1068 || !fp || !MODEL || VIEW !== "eye" || POSE) return false; var q = PEER843[FOL1068]; if (!q || q.cx == null){ folStop1068("gone"); return false; }
    if (typeof q.fi === "number" && (MODEL.fi || 0) !== q.fi && q.fiTry !== q.fi){ q.fiTry = q.fi; try { floorGo(q.fi); } catch(e){} if (!MODEL) return false; }
    var x = q.cx * K, z = q.cy * K, yw = q.cyaw, pp = isFinite(q.cp) ? q.cp : fp.p;
    if (Math.abs(fp.x - x) < 1e-6 && Math.abs(fp.z - z) < 1e-6 && Math.abs(fp.yaw - yw) < 1e-6 && Math.abs(fp.p - pp) < 1e-6) return false;
    fp.x = x; fp.z = z; fp.yaw = yw; fp.p = pp; return true;
  }
  function peerStep869(){   /* CAD-869：相手の人形を、毎こまで少しずつ動かす（0.25秒ごとにワープしない） */
    var on = false, now = performance.now();
    Object.keys(PEER843).forEach(function(id){ var q = PEER843[id]; if (!q || !q.obj || q.cx == null || q.u >= 1) return;
      var u = q.u = Math.min(1, (now - q.t0) / (q.dur || 250));
      if (u >= 1){ q.cx = q.x; q.cy = q.y; q.ch = q.h; q.cyaw = q.yaw; q.cp = q.p; }
      else { q.cx = q.sx + (q.x - q.sx) * u; q.cy = q.sy + (q.y - q.sy) * u; q.ch = q.sh + (q.h - q.sh) * u; q.cyaw = q.syaw + q.dyaw * u; q.cp = q.sp + (q.p - q.sp) * u; }
      peerPut869(q); on = true; });
    return on;
  }
  /* CAD-940（L2・翔伍の実機テスト）：小さい図面を指で引っぱって動かせる。置いた所は新しいキー map940 に（絵の場所に対する割合。前のキーは変えない） */
  function mapPlace(){
    if (!V || !V.map || !V.mid) return; var c = V.map, m = V.mid, P = null;
    try { P = JSON.parse(localStorage.getItem("map940") || "null"); } catch(e){}
    if (!P || !isFinite(P.x) || !isFinite(P.y)){ c.style.left = ""; c.style.right = "8px"; c.style.top = "8px"; return; }
    var W = m.clientWidth, H = m.clientHeight, w = c.offsetWidth || parseFloat(c.style.width) || 120, h = c.offsetHeight || parseFloat(c.style.height) || 120;
    c.style.right = ""; c.style.left = Math.round(Math.max(4, Math.min(W - w - 4, P.x * W))) + "px"; c.style.top = Math.round(Math.max(4, Math.min(H - h - 4, P.y * H))) + "px";
  }
  function bindMap(map){
    var dn = null, mv = null;
    map.addEventListener("pointerdown", function(e){ dn = [e.clientX, e.clientY]; mv = null; try { map.setPointerCapture(e.pointerId); } catch(x){} e.preventDefault(); e.stopPropagation(); });
    map.addEventListener("pointermove", function(e){
      if (!dn || !V) return; var dx = e.clientX - dn[0], dy = e.clientY - dn[1];
      if (!mv){ if (Math.hypot(dx, dy) <= 12) return; var rm0 = V.mid.getBoundingClientRect(), rc0 = map.getBoundingClientRect(); mv = [rc0.left - rm0.left, rc0.top - rm0.top]; }
      var W = V.mid.clientWidth, H = V.mid.clientHeight, w = map.offsetWidth, h = map.offsetHeight;
      map.style.right = ""; map.style.left = Math.round(Math.max(4, Math.min(W - w - 4, mv[0] + dx))) + "px"; map.style.top = Math.round(Math.max(4, Math.min(H - h - 4, mv[1] + dy))) + "px";
      e.preventDefault(); e.stopPropagation();
    });
    map.addEventListener("pointercancel", function(){ dn = null; mv = null; });
    map.addEventListener("pointerup", function(e){
      if (mv){ dn = null; mv = null; try { localStorage.setItem("map940", JSON.stringify({ x: parseFloat(map.style.left) / (V.mid.clientWidth || 1), y: parseFloat(map.style.top) / (V.mid.clientHeight || 1) })); } catch(x){} return; }   /* 引っぱった時は、部屋へ移らない */
      if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 12 || !MODEL || !V.mapG || POSE){ dn = null; return; } dn = null;
      var rc = map.getBoundingClientRect(), g = V.mapG, x = (e.clientX - rc.left - g.pad) / g.sc + g.x0, y = (e.clientY - rc.top - g.pad) / g.sc + g.y0, rm = roomAt(MODEL, x, y);
      if (!rm) return; sheetShow(false);
      var k = nodeIn(rm.id, x, y);
      if (k >= 0){ var nd = NODES[k]; jumpTo(nd.x, nd.y, wideYaw(nd.x, nd.y, rm), k); } else jumpRoom(rm.id);
    });
  }
  function lookYaw(x, y, yaw0){   /* その場から、同じ部屋の足あとがいちばん多く見える向き（同じくらいなら、元の向きに近い方） */
    var rm = roomAt(MODEL, x, y), c = [], best = yaw0, bs = -1, df = function(a, b){ return Math.abs(((a - b) % 6.283185 + 9.424778) % 6.283185 - 3.141593); };
    NODES.forEach(function(nd){ var d = Math.hypot(nd.x - x, nd.y - y); if (rm && nd.room === rm.id && d > 350 && okSeg(MODEL, x, y, nd.x, nd.y, 120)) c.push(Math.atan2(nd.x - x, -(nd.y - y))); });
    c.concat([yaw0]).forEach(function(y1){ var s = -df(y1, yaw0) * .12; c.forEach(function(y2){ if (df(y2, y1) < .42) s += 1; }); if (s > bs){ bs = s; best = y1; } });
    return best;
  }
  function wideYaw(x, y, r){   /* その場から、いちばん広く見渡せる向き */
    var ND = 24, fl = [], k, n2, s, best = -1, yaw = 0;
    for (k = 0; k < ND; k++){ var an = k / ND * 6.283185; fl.push(Math.min(freeLen(x, y, Math.sin(an), -Math.cos(an), r), 12000)); }
    for (k = 0; k < ND; k++){ s = 0; for (n2 = -2; n2 <= 2; n2++) s += fl[(k + n2 + ND) % ND]; if (s > best){ best = s; yaw = k / ND * 6.283185; } }
    return yaw;
  }
