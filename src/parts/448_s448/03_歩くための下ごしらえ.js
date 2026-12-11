  /* ----- 歩くための下ごしらえ（three.js を使わない。検査でそのまま見られる） ----- */
  function colD(M, x, y){ var m = 1e9; for (var i = 0; i < M.col.length; i++){ var s = M.col[i], d = segD(x, y, s[0], s[1], s[2], s[3]) - s[4]; if (d < m) m = d; } return m; }   /* 当たる壁の面までの離れ（mm） */
  function inBlock(M, x, y, pad){ for (var i = 0; i < M.blocks.length; i++){ var b = M.blocks[i]; if (x > b[0] - pad && x < b[2] + pad && y > b[1] - pad && y < b[3] + pad) return true; } return false; }
  function okPt(M, x, y, r){ return colD(M, x, y) >= r && !inBlock(M, x, y, r - 120); }                 /* 壁と設備から r 以上離れているか */
  function okSeg(M, ax, ay, bx, by, r){ var n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 90)); for (var i = 0; i <= n; i++){ var t = i / n; if (!okPt(M, ax + (bx - ax) * t, ay + (by - ay) * t, r)) return false; } return true; }
  function roomAt(M, x, y){ for (var i = 0; i < M.rooms.length; i++) if (inRoom(x, y, M.rooms[i])) return M.rooms[i]; return null; }
  /* 足あとの場所：各ドアの手前と向こう／部屋の真ん中／広い部屋は 1.7m 以上あけて何か所か。決まりで出るので、毎回同じ */
  function mkNodes(M){
    var N = [], isCl = Object.create(null);
    function add(x, y, room, kind, yaw){ N.push({ x: Math.round(x), y: Math.round(y), room: room, kind: kind, yaw: yaw, pair: -1, lv: lvOf(M, Math.round(x), Math.round(y)) }); return N.length - 1; }
    M.rooms.forEach(function(r){ isCl[r.id] = nameMat(r.name) === "Ply"; });   /* 収納の中には足あとを置かない */
    M.doors.forEach(function(d){
      var nx = -d.uy, ny = d.ux;
      if (d.entry && !M.entry){ var ex = d.x + nx * d.nIn * (d.half + 800), ey = d.y + ny * d.nIn * (d.half + 800), er = roomAt(M, ex, ey); if (er) M.entry = { x: Math.round(ex), y: Math.round(ey), yaw: Math.atan2(nx * d.nIn, -ny * d.nIn), room: er.id }; }
      if (!d.walk) return;
      /* くぐる所：開口の幅の中で、両側が空いている所（ドアのすぐ前に設備がある時は、真ん中からずらす） */
      var lim = Math.max(0, d.w / 2 - 100), lat = 0, k, c, hit = false, pair = [];
      for (k = 0; k * 60 <= lim && !hit; k++) for (c = 0; c < (k ? 2 : 1) && !hit; c++){
        var tt = (c ? -1 : 1) * k * 60, px = d.x + d.ux * tt, py = d.y + d.uy * tt;
        if (okPt(M, px + nx * (d.half + 240), py + ny * (d.half + 240), 170) && okPt(M, px - nx * (d.half + 240), py - ny * (d.half + 240), 170)){ lat = tt; hit = true; }
      }
      d.cx = d.x + d.ux * lat; d.cy = d.y + d.uy * lat;
      [1, -1].forEach(function(sd){
        var offs = [560, 430, 320], lats = [0, -150, 150, -300, 300, -450, 450], k2, j, x = 0, y = 0, r = null, ix = d.cx + nx * sd * (d.half + 200), iy = d.cy + ny * sd * (d.half + 200);
        for (k2 = 0; k2 < offs.length && !r; k2++) for (j = 0; j < lats.length && !r; j++){ x = d.cx + d.ux * lats[j] + nx * sd * (d.half + offs[k2]); y = d.cy + d.uy * lats[j] + ny * sd * (d.half + offs[k2]); r = roomAt(M, x, y); if (!(r && okPt(M, x, y, 190) && okSeg(M, ix, iy, x, y, 150))) r = null; }
        if (!r || isCl[r.id]) return;
        var dup = -1; N.forEach(function(q, qi){ if (dup < 0 && q.room === r.id && Math.hypot(q.x - x, q.y - y) < 420) dup = qi; });   /* すぐ近くに別のドアの足あとがある時は、1つで兼ねる */
        pair.push(dup >= 0 ? dup : add(x, y, r.id, "d", Math.atan2(d.cx - x, -(d.cy - y))));       /* ドアの方を向く */
      });
      if (pair.length === 2 && N[pair[0]].pair < 0 && N[pair[1]].pair < 0){ N[pair[0]].pair = pair[1]; N[pair[1]].pair = pair[0]; }
    });
    M.rooms.forEach(function(r){
      if (isCl[r.id]) return;
      var xs = r.poly.map(function(q){ return q[0]; }), ys = r.poly.map(function(q){ return q[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, C = [], x, y, i, k;
      for (x = x0 + 227.5; x < x1; x += 227.5) for (y = y0 + 227.5; y < y1; y += 227.5){ if (!inRoom(x, y, r) || !okPt(M, x, y, 300)) continue; C.push([x, y, Math.min(colD(M, x, y), 2000), Math.hypot(x - cx, y - cy)]); }
      if (!C.length) return;
      C.sort(function(a, b){ return (b[2] - a[2]) || (a[3] - b[3]); });
      var best = C[0]; for (i = 1; i < C.length; i++) if (C[0][2] - C[i][2] < 160 && C[i][3] < best[3]) best = C[i];   /* 壁からいちばん離れた所のうち、部屋の真ん中に近い点 */
      var near = function(px, py){ var m = 1e9; N.forEach(function(n){ if (n.room === r.id){ var dd = Math.hypot(n.x - px, n.y - py); if (dd < m) m = dd; } }); return m; };
      if (near(best[0], best[1]) >= 750) add(best[0], best[1], r.id, "c", null);
      for (k = 0; k < 4; k++){
        var pick = null, pd = 0;
        C.forEach(function(c){ if (c[2] < 420) return; var m = near(c[0], c[1]); if (m > pd){ pd = m; pick = c; } });
        if (!pick || pd < 1700) break;
        add(pick[0], pick[1], r.id, "g", null);
      }
    });
    return N;
  }

