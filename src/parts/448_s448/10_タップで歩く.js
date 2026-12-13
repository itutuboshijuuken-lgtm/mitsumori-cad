  /* ----- タップした所の足あとへ歩く ----- */
  function tap(cx, cy){
    if (!R || !MODEL || !fp || POSE) return;
    folStop1068("tap");   /* CAD-1068 */
    if (V.sheet.style.display !== "none"){ sheetShow(false); return; }
    if (SOTO.pick){ try { sotoTap(cx, cy); } catch(e){ warn("外の面をタップした時に、うまくいきませんでした", e); } return; }   /* CAD-1091：外の工事の間は、タップは「面を選ぶ・外の地面へ出る／歩く」だけ（候補の帯は出さない） */
    if (SOTO.out || VIEW === "top"){   /* CAD-1091：外の地面をタップ＝外へ出る／そこへ歩く（物を持って置いている間は、しない） */
      var st1091 = false, bz1091 = false;
      try { bz1091 = !!((window.KAKU2 && KAKU2.state && KAKU2.state().tool === "put") || (window.REN839 && REN839.on && REN839.on())); } catch(e){}
      if (!bz1091){ try { st1091 = sotoTap(cx, cy); } catch(e){ warn("外をタップした時に、うまくいきませんでした", e); } if (st1091) return; }
    }
    if (TOUCH && !TWALK && !(KTD980 && STEP980 < 8)){ touchTap(cx, cy); return; }   /* 置く物を持っている間（RITTAI.touch）：歩かない。CAD-985：工程のつまみが下がっている間は、層を押す方が先 */
    if (V.ktSh && V.ktSh.style.display !== "none" && V.ktSh.dataset.mode !== "roof"){ ktSheetEnd980(); return; }   /* CAD-980：選ぶ板が出ている時は、閉じるだけ（屋根の範囲は続けて押せる） */
    if (KTD980 && STEP980 >= 5 && STEP980 < 8){ var rh = false; try { rh = roofTap980(cx, cy); } catch(e){ warn("屋根の面を選べませんでした", e); } if (rh) return; }   /* CAD-980：屋根の面を押して範囲を選ぶ */
    if (V.ktSh && V.ktSh.style.display !== "none"){ ktSheetEnd980(); return; }
    if (KTD980 && STEP980 < 8 && S.mode !== "zo"){ var rq = false; try { rq = rrTap980(cx, cy); } catch(e){ warn("押した部屋を調べられませんでした", e); } if (rq) return; }   /* CAD-980 段階4：リフォームは床を押して、その部屋を作り直す */
    if (KTD980 && STEP980 < 8){ var kh = false; try { kh = kt980Tap(cx, cy); } catch(e){ warn("押した層を調べられませんでした", e); } if (kh) return; }   /* CAD-980：層を押して変える */
    if (TOUCH && !TWALK){ touchTap(cx, cy); return; }   /* CAD-985：層に当たらなかった時（床の仕上げ・建具など）は、今まで通り触った所の帯 */
    var rc = V.cvs.getBoundingClientRect(), nx = (cx - rc.left) / rc.width * 2 - 1, ny = -((cy - rc.top) / rc.height * 2 - 1);
    place(); cam.updateMatrixWorld(true);
    var ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2(nx, ny), cam);
    var hits = ray.intersectObjects(root.children, true), hit = null, i, tg = null;
    for (i = 0; i < hits.length; i++){ tg = (hits[i].object.userData.tags || [])[hits[i].faceIndex] || null; if (!tg || tg.k === "ghost" || tg.k === "gone" || (VIEW === "top" && tg.k === "ceil")) continue; hit = hits[i]; break; }
    var o = ray.ray.origin, d = ray.ray.direction, t = -1, x, y, best = -1, bd = 1e9, tl = Object.create(null);
    if (SHOWF && d.y < -1e-4){   /* 床が見えている点：近くの足あとへ（手前に壁や物がある時は拾わない）。足あとの床の高さごとに、指の先の床の点を出す（CAD-687） */
      NODES.forEach(function(nd, k){
        if (nd.sm && VIEW === "eye") return;   /* 階段の印と重なる足あとは、印の方を拾う（Fable 699） */
        var L = nd.lv || 0, tq = tl[L]; if (tq === undefined) tq = tl[L] = (L * K + .009 - o.y) / d.y;
        if (!(tq > 0) || tq > (hit ? hit.distance : Infinity) + .04) return;
        var dd = Math.hypot(nd.x - (o.x + d.x * tq) / K, nd.y - (o.z + d.z * tq) / K); if (dd < bd){ bd = dd; best = k; t = tq; }
      });
      var bs = -1;
      if (VIEW === "eye") (MODEL.smark || []).forEach(function(mk, k){   /* 階段の印（Fable 699） */
        var L = mk.lv || 0, tq = tl[L]; if (tq === undefined) tq = tl[L] = (L * K + .009 - o.y) / d.y;
        if (!(tq > 0) || tq > (hit ? hit.distance : Infinity) + .04) return;
        var dd = Math.hypot(mk.x - (o.x + d.x * tq) / K, mk.y - (o.z + d.z * tq) / K); if (dd < bd){ bd = dd; bs = k; best = -1; t = tq; }
      });
      if (bs >= 0 && bd <= clamp(t / K * .17, 340, 640)){ if (stairWalk(MODEL.smark[bs])) return; }
      if (best >= 0 && bd <= (VIEW === "top" ? 700 : clamp(t / K * .17, 340, 640))){ walkTo(best); return; }   /* 遠い足あとは、少し広めに拾う */
    }
    if (TOUCH){ touchTap(cx, cy); return; }   /* 足あとの外をタップ（RITTAI.touch の walk つき）：触った場所を知らせる */
    if (VIEW === "top" && hit){   /* 上から：触った部屋へ降りる */
      x = hit.point.x / K; y = hit.point.z / K;
      var rm = (tg.room && roomById(tg.room)) || roomAt(MODEL, x, y);
      if (rm){ var k2 = nodeIn(rm.id, x, y); if (k2 >= 0) walkTo(k2); else jumpRoom(rm.id); return; }
    }
    miss();
  }
  function miss(){ if (VIEW === "eye" && SHOWF && missed < 3){ missed++; say("床の足あとをタップすると、そこへ歩きます。", 2400); } }
  function nodeIn(room, x, y){ var best = -1, bd = 1e9; NODES.forEach(function(nd, k){ if (nd.room !== room) return; var dd = Math.hypot(nd.x - x, nd.y - y) + (nd.kind === "d" ? 600 : 0); if (dd < bd){ bd = dd; best = k; } }); return best; }
  function nodeNear(){ if (!fp) return -1; var x = fp.x / K, y = fp.z / K, best = -1, bd = 260; NODES.forEach(function(nd, k){ var dd = Math.hypot(nd.x - x, nd.y - y); if (dd < bd){ bd = dd; best = k; } }); return best; }
  /* 道すじ：家を13cmの升目に分け、壁と設備から17cm以上離れた升だけを通って、いちばん短い道を探す（ドアの所は必ず通れる升にする）。
     見つけた道は、まっすぐ行ける所をまっすぐにつなぎ直す。決まりだけで決まるので、毎回同じ道になる */
  function walkGrid(){   /* 名前に注意：grid は柄を描く道具（目地の線）の名前。同じ名前にすると床の柄が描けなくなる */
    var M = MODEL; if (M.grid) return M.grid;
    var b = M.box, st = 130, x0 = b.x0 + st / 2, y0 = b.y0 + st / 2, nx = Math.max(1, Math.ceil((b.x1 - b.x0) / st)), ny = Math.max(1, Math.ceil((b.y1 - b.y0) / st)), ok = new Uint8Array(nx * ny), i, j;
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) if (okPt(M, x0 + i * st, y0 + j * st, 170)) ok[j * nx + i] = 1;
    var ok0 = ok.slice();
    function mark(x, y, v){ var ci = Math.round((x - x0) / st), cj = Math.round((y - y0) / st); if (ci >= 0 && cj >= 0 && ci < nx && cj < ny && !ok[cj * nx + ci]) ok[cj * nx + ci] = v; }
    function line(ax, ay, bx, by, v){ var n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 50)); for (var q = 0; q <= n; q++) mark(ax + (bx - ax) * q / n, ay + (by - ay) * q / n, v); }
    function wallFree(ax, ay, bx, by){ var n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 60)); for (var q = 0; q <= n; q++) if (colD(M, ax + (bx - ax) * q / n, ay + (by - ay) * q / n) < 15) return false; return true; }
    M.doors.forEach(function(d){   /* ドアの所：壁の厚みをくぐる升（2）と、両側のいちばん近い「通れる升」までの升（3）を、通れるようにする。
                                      すぐ前に設備があるドアでも部屋へ入れるようにするため。ただし遠回りでも空いた道があれば、そちらを選ぶ（2・3 は遠い道として数える） */
      if (!d.walk) return;
      var cx = fin(d.cx) ? d.cx : d.x, cy = fin(d.cy) ? d.cy : d.y, ux = -d.uy, uy = d.ux, off = d.half + 90;
      line(cx - ux * off, cy - uy * off, cx + ux * off, cy + uy * off, 2);
      [1, -1].forEach(function(sd){
        var px = cx + ux * sd * off, py = cy + uy * sd * off, best = -1, bd = 1100, i2, j2;
        for (j2 = 0; j2 < ny; j2++) for (i2 = 0; i2 < nx; i2++){
          if (!ok0[j2 * nx + i2]) continue;
          var gx = x0 + i2 * st, gy = y0 + j2 * st, dd = Math.hypot(gx - px, gy - py);
          if (dd >= bd || ((gx - cx) * ux + (gy - cy) * uy) * sd < d.half + 60 || !wallFree(px, py, gx, gy)) continue;
          bd = dd; best = j2 * nx + i2;
        }
        if (best >= 0) line(px, py, x0 + (best % nx) * st, y0 + ((best - best % nx) / nx) * st, 3);
      });
    });
    return (M.grid = { st: st, x0: x0, y0: y0, nx: nx, ny: ny, ok: ok });
  }
  function cellNear(G, x, y){
    var ci = Math.round((x - G.x0) / G.st), cj = Math.round((y - G.y0) / G.st), best = -1, bd = 1e9, i, j;
    for (j = cj - 3; j <= cj + 3; j++) for (i = ci - 3; i <= ci + 3; i++){ if (i < 0 || j < 0 || i >= G.nx || j >= G.ny || !G.ok[j * G.nx + i]) continue; var d = Math.hypot(G.x0 + i * G.st - x, G.y0 + j * G.st - y); if (d < bd){ bd = d; best = j * G.nx + i; } }
    return best;
  }
  function routeXY(sx, sy, gx, gy){
    var M = MODEL, G = walkGrid(), nx = G.nx, a = cellNear(G, sx, sy), z = cellNear(G, gx, gy), n = nx * G.ny;
    if (a < 0 || z < 0) return null;
    var dist = new Float64Array(n), prev = new Int32Array(n), done = new Uint8Array(n), heap = [], hx = z % nx, hy = (z - hx) / nx, i, k;
    for (i = 0; i < n; i++){ dist[i] = 1e9; prev[i] = -1; }
    function hpush(c, f){ var q = heap.length; heap.push([f, c]); while (q > 0){ var pa = (q - 1) >> 1; if (heap[pa][0] <= heap[q][0]) break; var tm = heap[pa]; heap[pa] = heap[q]; heap[q] = tm; q = pa; } }
    function hpop(){ var top = heap[0], lst = heap.pop(), q = 0; if (heap.length){ heap[0] = lst; for (;;){ var l = q * 2 + 1, r = l + 1, m = q; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === q) break; var tm = heap[m]; heap[m] = heap[q]; heap[q] = tm; q = m; } } return top; }
    dist[a] = 0; hpush(a, 0);
    var DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1], found = false;
    while (heap.length){
      var cur = hpop()[1]; if (done[cur]) continue; done[cur] = 1; if (cur === z){ found = true; break; }
      var cx = cur % nx, cy = (cur - cx) / nx, dc = dist[cur];
      for (k = 0; k < 8; k++){
        var ex = cx + DX[k], ey = cy + DY[k]; if (ex < 0 || ey < 0 || ex >= nx || ey >= G.ny) continue;
        var e = ey * nx + ex; if (!G.ok[e] || done[e]) continue;
        if (k > 3 && (!G.ok[cy * nx + ex] || !G.ok[ey * nx + cx])) continue;      /* 角をかすめない */
        var nd = dc + (k > 3 ? 1.41421 : 1) * (G.ok[e] === 1 ? 1 : G.ok[e] === 2 ? 2.5 : 14); if (nd >= dist[e] - 1e-9) continue;
        dist[e] = nd; prev[e] = cur; hpush(e, nd + Math.hypot(ex - hx, ey - hy));
      }
    }
    if (!found) return null;
    var raw = [[gx, gy]]; for (i = z; i >= 0; i = prev[i]){ var px = i % nx; raw.push([G.x0 + px * G.st, G.y0 + ((i - px) / nx) * G.st]); }
    raw.push([sx, sy]); raw.reverse();
    var out = [raw[0]], at = 0;                                                    /* まっすぐ行ける所は、まっすぐにつなぐ */
    while (at < raw.length - 1){ var j = at + 1; while (j + 1 < raw.length && okSeg(M, raw[at][0], raw[at][1], raw[j + 1][0], raw[j + 1][1], 165)) j++; out.push(raw[j]); at = j; }
    return out;
  }
  function route(goal){ var nd = NODES[goal]; return (nd && fp && MODEL) ? routeXY(fp.x / K, fp.z / K, nd.x, nd.y) : null; }
  function walkTo(i){
    if (!fp || !MODEL || !NODES[i] || POSE) return false;
    if (VIEW !== "eye"){ setView("eye", i); return true; }
    sheetShow(false);
    var nd = NODES[i], path = route(i);
    if (!path){ jumpTo(nd.x, nd.y, nd.yaw, i); return true; }                     /* 道すじが無い時は、その場へ移る */
    var pts = path, cum = [0], L = 0, k;
    for (k = 1; k < pts.length; k++){ L += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); cum.push(L); }
    if (L < 30){ arrive(i); return true; }
    var w = { pts: pts, cum: cum, L: L, t: 0, dur: clamp(L / 1700 + .3, .55, 3.4), yaw1: null, free: false, node: i }, p0 = along(w, Math.max(0, L - 700));
    if (nd.kind === "d" && nd.yaw !== null){ var td = Math.atan2(nd.x - p0[0], -(nd.y - p0[1])); if (Math.abs(((nd.yaw - td) % 6.283185 + 9.424778) % 6.283185 - 3.141593) < 1.75) w.yaw1 = nd.yaw; }   /* ドアの手前に着いたら、ドアを向く（ドアをくぐって来た時は、進む向きのまま） */
    TW = w; ringAt(nd.x, nd.y); kick();
    return true;
  }
  function along(w, s){   /* 道すじの上で、歩き始めから s（mm）の点 */
    var i = 1; while (i < w.cum.length - 1 && w.cum[i] < s) i++;
    var a = w.pts[i - 1], b = w.pts[i], sg = w.cum[i] - w.cum[i - 1], u = sg > 0 ? clamp((s - w.cum[i - 1]) / sg, 0, 1) : 1;
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  }
  function stepWalk(dt){
    var w = TW; w.t = Math.min(1, w.t + dt / w.dur);
    var e = w.st ? (w.t < .12 ? w.t * w.t / .2112 : w.t > .88 ? 1 - (1 - w.t) * (1 - w.t) / .2112 : (w.t - .06) / .88) : (w.t < .5 ? 2 * w.t * w.t : 1 - 2 * (1 - w.t) * (1 - w.t)), s = e * w.L, p = along(w, s);   /* ゆっくり出て、ゆっくり止まる（階段は、途中を同じ速さで） */
    fp.x = p[0] * K; fp.z = p[1] * K;
    if (w.st){ w.sNow = s; stairTrack(w, p[0], p[1]); if (TW !== w) return; s = w.sNow; }
    if (!w.free){   /* 向き：道すじの80cm先を見る（細かい折れ曲がりで首を振らない）。着く手前では、向きを保つか、ドアを向く */
      var ty = fp.yaw, rest = w.L - s, q;
      if (w.yaw1 !== null && rest < 900) ty = w.yaw1;
      else if (rest > 260){ q = along(w, Math.min(w.L, s + 800)); if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 40) ty = Math.atan2(q[0] - p[0], -(q[1] - p[1])); }
      var dy = ((ty - fp.yaw) % 6.283185 + 9.424778) % 6.283185 - 3.141593;
      fp.yaw += dy * (1 - Math.pow(.0008, dt)); fp.p += ((w.st && ONST ? (w.st.up ? -.26 : -.42) : -.1) - fp.p) * (1 - Math.pow(.03, dt));   /* 階段の上では、足もとの段を見る */
    }
    if (w.t >= 1 || (w.end && s >= w.end)){ TW = null; ringHide(); arrive(w.node); }
  }
  /* 壁と設備から離す（すべって進む）。壁の端＝ドアの枠の所は少し甘くして、通りやすくする */
  function push(x, y){
    var M = MODEL, RW = 250, it, i;
    for (it = 0; it < 3; it++){
      for (i = 0; i < M.col.length; i++){
        var s = M.col[i], ex = s[2] - s[0], ey = s[3] - s[1], L2 = ex * ex + ey * ey, tt = L2 > 0 ? ((x - s[0]) * ex + (y - s[1]) * ey) / L2 : 0, tc = clamp(tt, 0, 1), px = s[0] + ex * tc, py = s[1] + ey * tc, d = Math.hypot(x - px, y - py), nd = s[4] + ((tt < 0 || tt > 1) ? 120 : RW);
        if (d >= nd) continue;
        if (d < .01){ var Ln = Math.sqrt(L2) || 1; x += -ey / Ln * nd; y += ex / Ln * nd; } else { x = px + (x - px) / d * nd; y = py + (y - py) / d * nd; }
      }
      for (i = 0; i < M.blocks.length; i++){
        var b = M.blocks[i], pad = RW - 120; if (!(x > b[0] - pad && x < b[2] + pad && y > b[1] - pad && y < b[3] + pad)) continue;
        if (b[4] && gateOpen(M, b[4], x, y)) continue;   /* 階段の門の前（Fable 699） */
        var dl = x - (b[0] - pad), dr = (b[2] + pad) - x, du = y - (b[1] - pad), dd = (b[3] + pad) - y, m = Math.min(dl, dr, du, dd);
        if (m === dl) x = b[0] - pad; else if (m === dr) x = b[2] + pad; else if (m === du) y = b[1] - pad; else y = b[3] + pad;
      }
    }
    return [x, y];
  }
