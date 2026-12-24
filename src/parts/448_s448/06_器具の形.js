  /* ===== 3b. 器具の形（CAD-668）=====
     ローカルの決まり：s＝幅の向き、t＝奥行き（−t が奥＝壁側、＋t が手前＝人が立つ側）、z＝床からの高さ（mm）。
     向き dir（n・e・s・w）で時計回りに回す。今のアプリの平面図と同じ：便器はタンクが奥、洗面は鏡と水栓が奥、キッチンは人の立つ側が手前、
     浴槽は長手が s。キッチンだけ、fb＝前後を返す・lr＝左右を返す（シンクは −s 側）。 */
  Acc.prototype.triN = function(mk, a, b, c, na, nb, nc, tag){   /* 頂点ごとの向きを持つ三角（丸い面をなめらかに見せる） */
    var g = this.b[mk]; if (!g){ g = this.b[mk] = { p: [], n: [], u: [], t: [] }; this.keys.push(mk); }
    var ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], fx = c[0] - a[0], fy = c[1] - a[1], fz = c[2] - a[2], q;
    if (((ey * fz - ez * fy) * (na[0] + nb[0] + nc[0]) + (ez * fx - ex * fz) * (na[1] + nb[1] + nc[1]) + (ex * fy - ey * fx) * (na[2] + nb[2] + nc[2])) < 0){ q = b; b = c; c = q; q = nb; nb = nc; nc = q; }
    g.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    g.n.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]);
    g.u.push(a[0] + a[2], a[1], b[0] + b[2], b[1], c[0] + c[2], c[1]);
    g.t.push(tag || null);
  };
  function ovalP(cs, ct, a, b, n){ var o = []; for (var i = 0; i < n; i++){ var an = i / n * 6.283185; o.push([cs + a * Math.cos(an), ct + b * Math.sin(an)]); } return o; }
  function rrP(cs, ct, w, d, r, n){   /* 角の丸い四角（角ごとに n 分割） */
    var o = [], hw = w / 2, hd = d / 2; r = Math.max(1, Math.min(r, hw - .5, hd - .5));
    [[hw - r, hd - r], [-hw + r, hd - r], [-hw + r, -hd + r], [hw - r, -hd + r]].forEach(function(c, k){ for (var i = 0; i <= n; i++){ var an = (k + i / n) * 1.570796; o.push([cs + c[0] + r * Math.cos(an), ct + c[1] + r * Math.sin(an)]); } });
    return o;
  }
  var FIXK = { wc: 1, bath: 1, senmen: 1, tearai: 1, kitchen: 1, geta: 1, senpan: 1 };
  /* 階段の段（Fable 695）：段板の上（木目は段の幅の向き）・蹴込み（入口の辺）・外まわりの側面。天井に穴がある時は上の階まで、無い時は天井まで */
  function stairBuild(acc, d, tag){
    var st = d.st, n = st.tr.length, base = d.dn ? 0 : (d.dz || 0), H = st.kh - base, R = H / (n + 1), top = (st.hole || d.dn) ? H : Math.min(H, d.ch - base - 2), off = d.dn ? -st.kh - 3 : 0, i;   /* dn＝上の階から見た階段：一番上の段が、この階の床のすぐ下（3mm）に来るように下げる */   /* 蹴上げ＝階の高さ÷（段の数＋1）：図面の段は全部踏み板で、その上に階段框（Fable 696。翔伍さんの決まり） */
    if (!(n > 0) || !(R > 30) || !(top > 100)) return false;
    var V = function(p, z){ return [p[0] * K, (z + off) * K, p[1] * K]; };
    /* CAD-976（翔伍 12/08「階段手すりありえない収まりになってるよ」）：2階へ抜ける階段の、1階の天井より上の段・框・手すりは
       吹き抜けの壁と同じ組（「上から」では消す）に入れる。外から見た時に、天井より上の物が家の外へ飛び出して見えないように */
    var ZC = (st.hole && !d.dn && fin(d.ch)) ? d.ch - base : 1e9, UP = ZC < 1e8 ? new Acc() : null, nUP = 0;
    var AC = function(z){ if (UP && z > ZC + .5){ nUP++; return UP; } return acc; };
    var VQ = function(mat, a, b, za, zb, nrm, L, cl){   /* 立った面（cl＝クロスの張り方の uv）。天井の高さをまたぐ時は2つに分ける */
      var put = function(ac, y0, y1){ if (y1 - y0 < .5) return; ac.quad(mat, [V(a, y0), V(b, y0), V(b, y1), V(a, y1)], nrm, cl ? [[0, y0 * K], [L * K, y0 * K], [L * K, y1 * K], [0, y1 * K]] : [[y0 * K, 0], [y0 * K, L * K], [y1 * K, L * K], [y1 * K, 0]], tag); };
      if (UP && za < ZC && zb > ZC){ put(acc, za, ZC); put(UP, ZC, zb); nUP++; } else put(AC((za + zb) / 2), za, zb);
    };
    d.__up976 = null; var SMT = d.sm ? d.sm[0] : "stairT", SMR = d.sm ? d.sm[1] : "stairR", SMK = d.sm ? d.sm[0] : "stairK";   /* CAD-1213：カタログで選んだ階段の色 */
    for (i = 0; i < n; i++){
      var q = st.tr[i], ex = q[0], pg = q.slice(1), m = pg.length, z0 = Math.min(i * R, top), z1 = Math.min((i + 1) * R, top), j, gx = 0, gy = 0;
      if (z1 - z0 < .5) break;   /* 天井より上の段は作らない */
      pg.forEach(function(p){ gx += p[0] / m; gy += p[1] / m; });
      var o0 = pg[0], el = Math.hypot(pg[1][0] - o0[0], pg[1][1] - o0[1]) || 1, rx = (pg[1][0] - o0[0]) / el, ry = (pg[1][1] - o0[1]) / el;
      var uv = function(p){ return [(-(p[0] - o0[0]) * ry + (p[1] - o0[1]) * rx) * K, ((p[0] - o0[0]) * rx + (p[1] - o0[1]) * ry) * K]; };
      for (j = 1; j + 1 < m; j++) AC(z1).tri(SMT, V(pg[0], z1), V(pg[j], z1), V(pg[j + 1], z1), [0, 1, 0], uv(pg[0]), uv(pg[j]), uv(pg[j + 1]), tag);
      for (j = 0; j < m; j++){
        var a = pg[j], b = pg[(j + 1) % m], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue;
        var nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L; if (((a[0] + b[0]) / 2 - gx) * nx + ((a[1] + b[1]) / 2 - gy) * ny < 0){ nx = -nx; ny = -ny; }   /* 外向き */
        if (j === 0){ if (z1 - z0 > .5) VQ(SMR, a, b, z0, z1, [nx, 0, ny], L, 0); }   /* 入口の辺＝蹴込み */
        else if (j === ex && i < n - 1 && z1 < top - .5) continue;                                                                                                                     /* 出口の辺：次の段の蹴込みが作る */
        else VQ("cloth", a, b, 0, z1, [nx, 0, ny], L, 1);                                          /* 外まわり：床から段の上まで */
      }
    }
    if (top >= H - .5){   /* 一番上（Fable 696）：階段框（上の階の床のふち。見付 36・奥行 110）と、その下の蹴込み。出口の辺の 62 内側（吹き抜けの壁の面のすぐ手前）に立てる */
      var lq = st.tr[n - 1], lp = lq.slice(1), ex2 = lq[0], E0 = lp[ex2], E1 = lp[(ex2 + 1) % lp.length], Le = Math.hypot(E1[0] - E0[0], E1[1] - E0[1]);
      if (Le > 1){
        var cgx = 0, cgy = 0; lp.forEach(function(p){ cgx += p[0] / lp.length; cgy += p[1] / lp.length; });
        var tx = (E1[0] - E0[0]) / Le, ty = (E1[1] - E0[1]) / Le, inx = -ty, iny = tx; if ((cgx - E0[0]) * inx + (cgy - E0[1]) * iny < 0){ inx = -inx; iny = -iny; }   /* inx, iny＝出口の辺から、段の中への向き */
        var fr2 = { a: [E0[0], E0[1]], ux: tx, uy: ty }, sgn = (-ty * inx + tx * iny) > 0 ? 1 : -1, a2 = [E0[0] + inx * 62, E0[1] + iny * 62], b2 = [E1[0] + inx * 62, E1[1] + iny * 62];
        VQ(SMR, a2, b2, n * R, H - 34, [inx, 0, iny], Le, 0);
        fbox(d.dn ? acc : AC(H), fr2, 0, Le, sgn > 0 ? -30 : -80, sgn > 0 ? 80 : 30, d.dn ? -37 : H - 34, d.dn ? 2 : H + 2, SMK, tag);   /* 上の階から見る時は、框の上の面を床の2mm上に（床のふちを框がおおう） */
      }
    }
    if (st.ub && st.ub.door && !d.dn) try { ubDoor976(acc, st.ub.door, R, tag); } catch(e){}   /* CAD-976：階段下の物入の扉 */
    if (d.hr && st.hole && !d.dn) d.hr.forEach(function(h){   /* 手すり（Fable 697）：径35の丸い木の棒。段の鼻の線から 800 上を、段と同じ勾配で。受け金物は両端から 150、間は 900 以下 */
      var A = [h[0] * K, ((h[4] + 1) * R + 800) * K, h[1] * K], B = [h[2] * K, ((h[4] + h[5] + 1) * R + 800) * K, h[3] * K], Ln = Math.hypot(h[2] - h[0], h[3] - h[1]), nb = Math.max(2, Math.ceil((Ln - 300) / 900) + 1), k;
      var zA = A[1] / K, zB = B[1] / K;
      if (UP && zA < ZC && zB > ZC){ var tc = (ZC - zA) / (zB - zA), Cc = [A[0] + (B[0] - A[0]) * tc, A[1] + (B[1] - A[1]) * tc, A[2] + (B[2] - A[2]) * tc]; rod(acc, "railW", A, Cc, 17.5 * K, tag); rod(UP, "railW", Cc, B, 17.5 * K, tag); nUP++; }   /* CAD-976：天井より上は「上から」で消す組へ */
      else rod(AC((zA + zB) / 2), "railW", A, B, 17.5 * K, tag);
      for (k = 0; k < nb; k++){
        var t = (150 + (Ln - 300) * k / (nb - 1)) / Ln, c = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - .014, A[2] + (B[2] - A[2]) * t];
        rod(AC(c[1] / K), "chrome", c, [c[0] + h[6] * 45 * K, c[1] - .03, c[2] + h[7] * 45 * K], 6 * K, tag);
      }
    });
    if (d.dn){   /* 上の階から見た階段（Fable 697）：穴のまわりの壁（床から下の階の床まで）と、落下防止の手すり（高さ 1000。柱は 900 以下ごと） */
      var hb = st.hx || st.hb, zb = -st.kh * K, W = function(xa, ya, xb, yb, nx, ny){ var L2 = Math.hypot(xb - xa, yb - ya) * K; acc.quad("cloth", [[xa * K, zb, ya * K], [xb * K, zb, yb * K], [xb * K, 0, yb * K], [xa * K, 0, ya * K]], [nx, 0, ny], [[0, zb], [L2, zb], [L2, 0], [0, 0]], tag); };
      edges1151(hb, st.cov, W);   /* CAD-1151：壁がある所は、壁の面が下の階の床まで伸びる（05）ので、白い壁は壁の無い所だけ */
      arr(d.gr).forEach(function(s){
        var L3 = Math.hypot(s[2] - s[0], s[3] - s[1]), np = Math.max(2, Math.ceil(L3 / 900) + 1), k2;
        rod(acc, "railW", [s[0] * K, 1, s[1] * K], [s[2] * K, 1, s[3] * K], .02, tag); rod(acc, "railW", [s[0] * K, .5, s[1] * K], [s[2] * K, .5, s[3] * K], .012, tag);
        for (k2 = 0; k2 < np; k2++){ var px = s[0] + (s[2] - s[0]) * k2 / (np - 1), py = s[1] + (s[3] - s[1]) * k2 / (np - 1); fbox(acc, FR0, px - 20, px + 20, py - 20, py + 20, 0, 1000, "railW", tag); }
      });
    }
    if (UP && nUP) d.__up976 = UP;
    return true;
  }
  /* CAD-976：階段下の物入の扉（翔伍 12/08）。段の外まわりの面の外に、枠（見付30）・扉・取っ手。高さは段の裏に当たらない高さ（2000 まで） */
  function ubDoor976(acc, dr, R, tag){
    var W = dr.W, ux = (dr.b[0] - dr.a[0]) / W, uy = (dr.b[1] - dr.a[1]) / W, sg = (-uy * dr.n[0] + ux * dr.n[1]) > 0 ? 1 : -1;
    var Hd = Math.min(2000, Math.round(dr.kLow * R - 180)); if (!(Hd >= 600) || !(W > 300)) return;
    var fr = { a: dr.a, ux: ux, uy: uy }, F = function(u0, u1, v0, v1, z0, z1, m){ fbox(acc, fr, u0, u1, Math.min(sg * v0, sg * v1), Math.max(sg * v0, sg * v1), z0, z1, m, tag); };
    F(0, 30, 0, 24, 0, Hd, "wframe"); F(W - 30, W, 0, 24, 0, Hd, "wframe"); F(30, W - 30, 0, 24, Hd - 30, Hd, "wframe");
    F(31, W - 31, 3, 20, 6, Hd - 31, "door");
    var hx = W - 90, p0 = [dr.a[0] + ux * hx + dr.n[0] * 20, dr.a[1] + uy * hx + dr.n[1] * 20];
    rod(acc, "chrome", [p0[0] * K, 900 * K, p0[1] * K], [(p0[0] + dr.n[0] * 40) * K, 900 * K, (p0[1] + dr.n[1] * 40) * K], 8 * K, tag);
  }
  /* CAD-1151：穴の4つの辺（上・右・下・左。02 の holeSnap1151 と同じ順）のうち、壁が無い所（cov に無い所）だけ W を呼ぶ */
  function edges1151(b, cov, W){
    var E = [[b[0], b[1], b[2], b[1], 0, 1, 0], [b[2], b[1], b[2], b[3], -1, 0, 1], [b[0], b[3], b[2], b[3], 0, -1, 0], [b[0], b[1], b[0], b[3], 1, 0, 1]];
    E.forEach(function(e, ei){
      var lo = e[6] ? e[1] : e[0], hi = e[6] ? e[3] : e[2], free = [[lo, hi]];
      ((cov && cov[ei]) || []).forEach(function(c){ var nx = []; free.forEach(function(v){ if (c[1] <= v[0] + .5 || c[0] >= v[1] - .5){ nx.push(v); return; } if (c[0] - v[0] > .5) nx.push([v[0], c[0]]); if (v[1] - c[1] > .5) nx.push([c[1], v[1]]); }); free = nx; });
      free.forEach(function(v){ if (v[1] - v[0] < 3) return; if (e[6]) W(e[0], v[0], e[2], v[1], e[4], e[5]); else W(v[0], e[1], v[1], e[3], e[4], e[5]); });
    });
  }
  /* 階段の吹き抜け（Fable 695）：天井の穴の上に、上の階の天井までの壁とふた。天井と同じ扱い（「上から」では消す・触っても拾わない） */
  function stairShaft(d){
    var st = d.st, acc = new Acc(), base = d.dz || 0, b = st.hx || st.hb, z0 = (d.ch - base) * K, z1 = (st.kh + st.ch2 - base) * K;
    if (!b || !(z1 - z0 > .05)) return null;
    var W = function(xa, ya, xb, yb, nx, ny){ var L = Math.hypot(xb - xa, yb - ya) * K; acc.quad("cloth", [[xa * K, z0, ya * K], [xb * K, z0, yb * K], [xb * K, z1, yb * K], [xa * K, z1, ya * K]], [nx, 0, ny], [[0, z0], [L, z0], [L, z1], [0, z1]], null); };
    edges1151(b, st.cov, W);   /* CAD-1151：壁がある所は、壁の面が上の階の天井まで伸びる（05）ので、白い壁は壁の無い所だけ */
    acc.quad("ceil", [[b[0] * K, z1, b[1] * K], [b[2] * K, z1, b[1] * K], [b[2] * K, z1, b[3] * K], [b[0] * K, z1, b[3] * K]], [0, -1, 0], [[b[0] * K, b[1] * K], [b[2] * K, b[1] * K], [b[2] * K, b[3] * K], [b[0] * K, b[3] * K]], null);
    return acc.mesh();
  }
  function fixture(acc, d, tag){
    if (d.k === "stair"){ try { return !!d.st && stairBuild(acc, d, tag); } catch(e){ return false; } }   /* 段の形が作れない時は、今までの台 */
    if (!FIXK[d.k]) return false;
    var rot = { n: 0, e: 1, s: 2, w: 3 }[d.dir] || 0, fr = { a: [d.x, d.y], ux: [1, 0, -1, 0][rot], uy: [0, 1, 0, -1][rot] }, sx = d.lr ? -1 : 1, ty = d.fb ? -1 : 1, w = d.w, dp = d.dd, k = d.k;
    if (!(w > 50) || !(dp > 50)) return false;
    function P(s, t, z){ return fpt(fr, sx * s, ty * t, z); }
    function box(s0, s1, t0, t1, z0, z1, mk){ fbox(acc, fr, Math.min(sx * s0, sx * s1), Math.max(sx * s0, sx * s1), Math.min(ty * t0, ty * t1), Math.max(ty * t0, ty * t1), z0, z1, mk, tag); }
    function skin3(mk, L0, L1, inward){   /* 2つの輪（同じ点の数）の間を、面でつなぐ */
      var n = L0.length, A = [], B = [], N = [], i, j, c = [0, 0, 0];
      for (i = 0; i < n; i++){ A.push(P(L0[i][0], L0[i][1], L0[i][2])); B.push(P(L1[i][0], L1[i][1], L1[i][2])); for (j = 0; j < 3; j++) c[j] += (A[i][j] + B[i][j]) / (2 * n); }
      for (i = 0; i < n; i++){
        j = (i + 1) % n;
        var ux = A[j][0] - A[i][0], uy = A[j][1] - A[i][1], uz = A[j][2] - A[i][2], vx = B[i][0] - A[i][0], vy = B[i][1] - A[i][1], vz = B[i][2] - A[i][2];
        if (Math.abs(ux) + Math.abs(uy) + Math.abs(uz) < 1e-7){ ux = B[j][0] - B[i][0]; uy = B[j][1] - B[i][1]; uz = B[j][2] - B[i][2]; }
        var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
        var mx = (A[i][0] + A[j][0] + B[i][0] + B[j][0]) / 4 - c[0], my = (A[i][1] + A[j][1] + B[i][1] + B[j][1]) / 4 - c[1], mz = (A[i][2] + A[j][2] + B[i][2] + B[j][2]) / 4 - c[2];
        if (((nx * mx + ny * my + nz * mz) < 0) !== !!inward){ nx = -nx; ny = -ny; nz = -nz; }
        N.push([nx, ny, nz]);
      }
      function mixN(a, b){ if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < .5) return a; var x = a[0] + b[0], y = a[1] + b[1], z = a[2] + b[2], L2 = Math.hypot(x, y, z) || 1; return [x / L2, y / L2, z / L2]; }   /* 角が立つ所は、なめらかにしない */
      for (i = 0; i < n; i++){
        j = (i + 1) % n; var na = mixN(N[i], N[(i + n - 1) % n]), nb = mixN(N[i], N[j]);
        acc.triN(mk, A[i], A[j], B[j], na, nb, nb, tag); acc.triN(mk, A[i], B[j], B[i], na, nb, na, tag);
      }
    }
    function skin(mk, R0, z0, R1, z1, inward){ skin3(mk, R0.map(function(p){ return [p[0], p[1], z0]; }), R1.map(function(p){ return [p[0], p[1], z1]; }), inward); }
    function flat(mk, R, holes, z, up){   /* 平らな面（穴あきも可） */
      var all = R.slice(), v2 = function(p){ return new T.Vector2(p[0], p[1]); }; holes = holes || []; holes.forEach(function(h){ all = all.concat(h); });
      T.ShapeUtils.triangulateShape(R.map(v2), holes.map(function(h){ return h.map(v2); })).forEach(function(q){
        var a = P(all[q[0]][0], all[q[0]][1], z), b = P(all[q[1]][0], all[q[1]][1], z), c = P(all[q[2]][0], all[q[2]][1], z);
        acc.tri(mk, a, b, c, [0, up ? 1 : -1, 0], [a[0], a[2]], [b[0], b[2]], [c[0], c[2]], tag);
      });
    }
    function rbox(mk, cs, ct, bw, bd, r, z0, z1, top){ var R = rrP(cs, ct, bw, bd, r, 3); skin(mk, R, z0, R, z1); if (top) flat(mk, R, null, z1, true); }
    function pipe(mk, p0, p1, r, cap){   /* 丸い棒（どの向きでも） */
      var ax = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], L = Math.hypot(ax[0], ax[1], ax[2]) || 1, h = Math.abs(ax[2]) > .9 * L ? [1, 0, 0] : [0, 0, 1];
      var e1 = [ax[1] * h[2] - ax[2] * h[1], ax[2] * h[0] - ax[0] * h[2], ax[0] * h[1] - ax[1] * h[0]], l1 = Math.hypot(e1[0], e1[1], e1[2]) || 1; e1 = [e1[0] / l1, e1[1] / l1, e1[2] / l1];
      var e2 = [(ax[1] * e1[2] - ax[2] * e1[1]) / L, (ax[2] * e1[0] - ax[0] * e1[2]) / L, (ax[0] * e1[1] - ax[1] * e1[0]) / L], n = 10, A = [], B = [], i;
      for (i = 0; i < n; i++){ var an = i / n * 6.283185, cx = Math.cos(an) * r, cy = Math.sin(an) * r, o = [e1[0] * cx + e2[0] * cy, e1[1] * cx + e2[1] * cy, e1[2] * cx + e2[2] * cy]; A.push([p0[0] + o[0], p0[1] + o[1], p0[2] + o[2]]); B.push([p1[0] + o[0], p1[1] + o[1], p1[2] + o[2]]); }
      skin3(mk, A, B, false);
      if (cap){ var nw = P(p1[0], p1[1], p1[2]), n0 = P(p0[0], p0[1], p0[2]), nn = [nw[0] - n0[0], nw[1] - n0[1], nw[2] - n0[2]], ln = Math.hypot(nn[0], nn[1], nn[2]) || 1; nn = [nn[0] / ln, nn[1] / ln, nn[2] / ln]; for (i = 1; i < n - 1; i++) acc.triN(mk, P(B[0][0], B[0][1], B[0][2]), P(B[i][0], B[i][1], B[i][2]), P(B[i + 1][0], B[i + 1][1], B[i + 1][2]), nn, nn, nn, tag); }
    }
    function faucet(s, t, z, reach, hgt){   /* 水栓：台・立ち上がり・手前へのびる吐水口・レバー */
      pipe("steel", [s, t, z], [s, t, z + 45], 22, false); pipe("steel", [s, t, z + 45], [s, t, z + hgt], 11, false);
      pipe("steel", [s, t, z + hgt], [s, t + reach * .55, z + hgt + 28], 11, false); pipe("steel", [s, t + reach * .55, z + hgt + 28], [s, t + reach, z + hgt - 12], 10, true);
      pipe("steel", [s + 20, t, z + 52], [s + 62, t + 8, z + 78], 6, true);
    }
    var tb = -dp / 2, i;
    if (k === "wc"){
      var bc = tb + 190 + Math.min(250, (dp - 200) / 2), bt = Math.min(250, (dp - 200) / 2), bs = Math.min(w / 2 - 12, 186), tw = Math.min(w - 16, 384);
      skin("porc", ovalP(0, bc + 10, bs * .7, bt * .78, 24), 0, ovalP(0, bc, bs * .96, bt * .97, 24), 385);                  /* 便器の胴（下ほど細い） */
      rbox("porc", 0, tb + 130, Math.min(tw, 260), 250, 60, 0, 385, false);                                               /* 胴の後ろ（タンクの下） */
      flat("porc", ovalP(0, bc, bs * .96, bt * .97, 24), null, 385, true);
      skin("seat", ovalP(0, bc, bs, bt, 24), 385, ovalP(0, bc, bs, bt, 24), 410);                                         /* 便座とふた（閉じた姿） */
      skin("seat", ovalP(0, bc, bs, bt, 24), 410, ovalP(0, bc - 5, bs * .9, bt * .92, 24), 430); flat("seat", ovalP(0, bc - 5, bs * .9, bt * .92, 24), null, 430, true);
      rbox("porc", 0, tb + 105, tw, 185, 45, 385, 765, true);                                                             /* タンク */
      rbox("porc", 0, tb + 105, tw + 14, 199, 50, 765, 792, true);
      pipe("steel", [tw * .22, tb + 105, 792], [tw * .22, tb + 105, 806], 21, true);
      pipe("steel", [-tw / 2 - 4, tb + 150, 690], [-tw / 2 - 34, tb + 190, 690], 7, true);                               /* レバー */
    } else if (k === "bath"){
      var R0 = rrP(0, 0, w, dp, 110, 4), R1 = rrP(0, 0, w - 140, dp - 140, 88, 4), R2 = rrP(0, 0, w - 300, dp - 250, 70, 4), zr = 520;
      skin("tub", R0, 0, R0, zr); flat("tubRim", R0, [R1], zr, true);                                                     /* 外側とふち */
      skin("tubIn", R1, zr, R2, 70, true); flat("tubIn", R2, null, 70, true);                                             /* 内側（下ほど細い） */
      flat("water", rrP(0, 0, w - 172, dp - 170, 80, 4), null, zr - 95, true);                                            /* お湯 */
      box(-w / 2 + 22, -w / 2 + 62, -70, 70, zr, zr + 26, "steel"); pipe("steel", [-w / 2 + 42, 0, zr + 26], [-w / 2 + 42, 0, zr + 70], 14, false); pipe("steel", [-w / 2 + 42, 0, zr + 70], [-w / 2 + 150, 0, zr + 58], 12, true);   /* 水栓（−s の端） */
    } else if (k === "senmen"){
      var top = rrP(0, 6, w + 10, dp + 12, 16, 2), bowl = ovalP(0, dp * .07, w * .31, dp * .29, 24), bot = ovalP(0, dp * .07, w * .19, dp * .17, 24), zc = 750;
      box(-w / 2, w / 2, tb, dp / 2 - 45, 0, 70, "kick"); box(-w / 2, w / 2, tb, dp / 2 - 14, 70, zc, "cab");
      for (i = 0; i < 2; i++){ var x0 = -w / 2 + i * w / 2; box(x0 + 3, x0 + w / 2 - 3, dp / 2 - 14, dp / 2, 78, zc - 6, "cabF"); box(x0 + (i ? 26 : w / 2 - 40), x0 + (i ? 40 : w / 2 - 26), dp / 2, dp / 2 + 15, zc - 250, zc - 110, "steel"); }
      skin("porc", top, zc, top, zc + 48); flat("porc", top, [bowl], zc + 48, true);                                      /* ボウル一体のカウンター */
      skin("porc", bowl, zc + 48, bot, zc - 70, true); flat("porc", bot, null, zc - 70, true); flat("drain", ovalP(0, dp * .07, 22, 22, 10), null, zc - 69, true);
      box(-w / 2, w / 2, tb, tb + 22, zc + 48, 1010, "porc");                                                            /* バックガード */
      faucet(0, tb + 78, zc + 48, dp * .3, 150);
      box(-w * .47, w * .47, tb, tb + 135, 1010, 1810, "cab"); box(-w * .47 + 14, w * .47 - 14, tb + 135, tb + 139, 1026, 1794, "mirror");   /* 鏡の収納 */
      box(-w * .3, w * .3, tb, tb + 105, 1836, 1872, "lamp");
    } else if (k === "tearai"){
      var Rt = rrP(0, 0, w, dp, Math.min(w, dp) * .3, 4), Ru = rrP(0, -dp * .12, w * .62, dp * .6, Math.min(w, dp) * .2, 4), bw2 = ovalP(0, dp * .06, w * .34, dp * .29, 20), bb = ovalP(0, dp * .06, w * .2, dp * .16, 20);
      skin("porc", Ru, 660, Rt, 770); skin("porc", Rt, 770, Rt, 820); flat("porc", Rt, [bw2], 820, true); skin("porc", bw2, 820, bb, 745, true); flat("porc", bb, null, 745, true); flat("drain", ovalP(0, dp * .06, 16, 16, 10), null, 746, true);
      faucet(0, tb + 45, 820, dp * .28, 110); pipe("steel", [0, tb + 60, 390], [0, tb + 60, 665], 17, false);
    } else if (k === "kitchen"){
      var cF = d.kc ? "kcab:" + d.kc : "cabF";   /* CAD-1038：扉・化粧パネルはカタログの色 */
      var zt = 850, nC = Math.max(2, Math.round(w / 520)), cw = w / nC, sc = -w * .22, sw = Math.min(760, w * .32), sd = Math.min(450, dp - 190), st = 14, hc = w * .22;
      var rim = rrP(sc, st, sw, sd, 55, 3), sb = rrP(sc, st, sw - 56, sd - 56, 48, 3), TOP = [[-w / 2 - 6, tb], [w / 2 + 6, tb], [w / 2 + 6, dp / 2 + 20], [-w / 2 - 6, dp / 2 + 20]];
      box(-w / 2, w / 2, tb, dp / 2 - 62, 0, 100, "kick"); box(-w / 2, w / 2, tb, dp / 2 - 18, 100, zt - 34, "cab");
      for (i = 0; i < nC; i++){ var c0 = -w / 2 + i * cw; [[108, 300], [308, 556], [564, zt - 40]].forEach(function(r){ box(c0 + 3, c0 + cw - 3, dp / 2 - 18, dp / 2, r[0], r[1], cF); box(c0 + cw * .18, c0 + cw * .82, dp / 2, dp / 2 + 17, r[1] - 36, r[1] - 24, "steel"); }); }   /* 引き出しと取っ手 */
      box(-w / 2 - 6, w / 2 + 6, tb, dp / 2 + 20, zt - 34, zt, ["ktop", "ktop", "ktop", "ktop", null, "ktop"]); flat("ktop", TOP, [rim], zt, true);   /* 天板（シンクの所は穴） */
      skin("sink", rim, zt, sb, zt - 185, true); flat("sink", sb, null, zt - 185, true); flat("drain", ovalP(sc, st - sd * .22, 46, 46, 14), null, zt - 184, true);
      faucet(sc, st - sd / 2 - 52, zt, 190, 270);
      box(hc - 300, hc + 300, -225, 255, zt, zt + 7, "hob");                                                            /* IH */
      [[-150, 70, 100], [150, 70, 100], [0, -125, 72]].forEach(function(q){ flat("hobRing", ovalP(hc + q[0], q[1], q[2], q[2], 28), [ovalP(hc + q[0], q[1], q[2] - 9, q[2] - 9, 28)], zt + 8, true); });
      box(hc - 110, hc + 110, 212, 240, zt + 7, zt + 8.5, "hobRing");
      var ch = d.ch || 2400;
      if (d.bw && !d.kf){   /* 壁付け：キッチンパネル・吊戸棚・レンジフード（CAD-929：形を対面・アイランドにしたら壁ぎわでも吊るすフード） */
        var u0 = Math.min(1500, ch - 900), u1 = Math.min(ch - 20, u0 + 700), e = hc - 470, nU = Math.max(1, Math.round((e + w / 2) / 450)), uw = (e + w / 2) / nU;
        box(-w / 2, w / 2, tb - 2, tb + 6, zt, u0, "kpanel");
        (function(){ var nj = Math.ceil(w / 910 - .05), j;   /* CAD-1166：キッチンパネルの見切り（上・両端）とジョイナー */
          box(-w / 2, w / 2, tb + 6, tb + 7.6, u0 - 6, u0, "aluI"); box(-w / 2, -w / 2 + 5, tb + 6, tb + 7.6, zt, u0, "aluI"); box(w / 2 - 5, w / 2, tb + 6, tb + 7.6, zt, u0, "aluI");
          for (j = 1; j < nj; j++){ var qx = -w / 2 + 910 * j; box(qx - 2.5, qx + 2.5, tb + 6, tb + 7.4, zt, u0, "aluI"); } })();
        if (e + w / 2 > 300){ box(-w / 2, e, tb, tb + 360, u0, u1, "cab"); for (i = 0; i < nU; i++) box(-w / 2 + i * uw + 3, -w / 2 + (i + 1) * uw - 3, tb + 360, tb + 376, u0 + 4, u1 - 4, cF); }
        box(hc - 450, Math.min(w / 2, hc + 450), tb, tb + 560, u0 + 60, u0 + 180, "steel"); box(hc - 170, hc + 170, tb, tb + 300, u0 + 180, ch - 2, "steel");
      } else {     /* 対面・アイランド：天井から下がるフード */
        var hz = Math.min(1790, ch - 500);
        box(hc - 450, Math.min(w / 2, hc + 450), -300, 300, hz, hz + 70, "steel"); box(hc - 160, hc + 160, -160, 160, hz + 70, ch - 2, "steel");
        if (d.kf){   /* CAD-929：対面・アイランドは、後ろ（ダイニング側）を化粧パネルで仕上げ、天板を250張り出す。アイランドは両わきも化粧パネル */
          /* CAD-1024（翔伍 12/08「天板が伸びて腰壁を突き抜けてる、あり得ない収まり」）：後ろに腰壁・壁がある時は化粧パネルなし。
             腰壁が天板より低い（フラット）→天板が腰壁の上にのって張り出す／腰壁が天板より高い（カウンター付き）・壁→天板は壁の手前で止める */
          var hasB = d.bg != null, gap = hasB ? (d.bg < 15 ? 0 : d.bg) : 0, bwLo = hasB && d.bwt2 > 0 && d.bwt2 <= zt - 30;   /* CAD-1025：後ろの壁・腰壁は、離れていても見る */
          if (!hasB){ box(-w / 2, w / 2, tb - 20, tb, 0, zt - 34, cF); box(-w / 2 - 6, w / 2 + 6, tb - 270, tb - 20, zt - 34, zt, "ktop"); }
          else if (bwLo) box(-w / 2 - 6, w / 2 + 6, tb - Math.min(450, gap + (d.bth || 120) + 150), tb, zt - 34, zt, "ktop");   /* 天板の下の腰壁（フラット）：天板が腰壁の上にのって張り出す */
          else if (gap > 0) box(-w / 2 - 6, w / 2 + 6, tb - gap, tb, zt - 34, zt, "ktop");   /* 天板より高い腰壁・壁：天板は壁の面まで（すき間は天板でふさぐ） */
          if (d.kf === "island"){ box(-w / 2 - 20, -w / 2, tb - 20, dp / 2, 0, zt - 34, cF); box(w / 2, w / 2 + 20, tb - 20, dp / 2, 0, zt - 34, cF); }
        }
      }
    } else if (k === "geta"){
      var sh = d.gs === "2" ? "2" : d.gs === "K" ? "K" : "I", tw2 = sh === "K" ? Math.min(455, w / 2) : 0;
      var gb = function(x0, x1, z0, z1){
        if (x1 - x0 < 60) return;
        var lo = z0 < 1, nd = Math.max(1, Math.ceil((x1 - x0) / 600)), dw = (x1 - x0) / nd, zm = Math.max(z0 + 160, Math.min(z1 - 120, 1020)), j;
        if (lo) box(x0, x1, tb, dp / 2 - 50, 0, 70, "kick");
        box(x0, x1, tb, dp / 2 - 16, lo ? 70 : z0, z1, "cab");
        for (j = 0; j < nd; j++){ box(x0 + j * dw + 3, x0 + (j + 1) * dw - 3, dp / 2 - 16, dp / 2, (lo ? 70 : z0) + 6, z1 - 5, "cabF"); box(x0 + (j + (j % 2 ? .12 : .88)) * dw - 7, x0 + (j + (j % 2 ? .12 : .88)) * dw + 7, dp / 2, dp / 2 + 14, zm - 65, zm + 65, "steel"); }
      };
      if (sh === "K") gb(-w / 2, -w / 2 + tw2, 0, 2140);
      gb(-w / 2 + tw2, w / 2, 0, 900); box(-w / 2 + tw2 - (tw2 ? 0 : 5), w / 2 + 5, tb, dp / 2 + 8, 900, 924, "wood");   /* カウンターの板 */
      if (sh !== "I") gb(-w / 2 + tw2, w / 2, 1500, 2140);
    } else {   /* senpan：洗濯機パン */
      var Rp = rrP(0, 0, w, dp, 40, 3), Ri = rrP(0, 0, w - 76, dp - 76, 24, 3);
      skin("porc", Rp, 0, Rp, 60); flat("porc", Rp, [Ri], 60, true); skin("porc", Ri, 60, Ri, 16, true); flat("porc", Ri, null, 16, true); flat("drain", ovalP(w / 2 - 120, dp / 2 - 120, 40, 40, 12), null, 17, true);
    }
    return true;
  }

  var AREAM = { kpanel: "kpanel1131", tile: "tileW839", eco: "ecoR839",   /* CAD-839：翔伍「エコカラットしょぼすぎ」→ 方眼の絵をやめ、本物の写真から作った凹凸の石目（wtRelief）。タイルも石目のタイル（wtStone） */
    board: "wood", waist: "wood", niche: "mark", shikkui: "shikkui", accent: "accent", under: "under", demo: "ghost" };
  var TKH = { kitchen: [0, 850], senmen: [0, 800], wc: [0, 420], bath: [0, 520], tearai: [650, 820], geta: [0, 900], senpan: [0, 60], makura: [1820, 1845], chudan: [850, 875], pillar: [0, -1], counter: [700, 735], stair: [0, 200], floor: [0, 6], yukaten: [0, 6], yukashu: [0, 6], dansa: [0, 6], ceil: [-1, -1], acout: [-1, -1] };
  /* CAD-839：翔伍「点検口ダサいしなにかわからない」→ 灰色の板をやめ、本物の点検口の見た目に。
     床下点検口：床から少し出るアルミの枠（18）＋ふたとのすき間（黒い線）＋取っ手（くぼみの中にステンの握り）。ふたは床材がそのまま見える（本物も床材を入れたふた）。
     天井点検口：天井から少し下がるアルミの枠（14）＋すき間＋押して開けるロックのつまみ。ふたは天井のクロスがそのまま見える */
  function hatch839(acc, d, tag){
    var hx = d.hx, hy = d.hy; if (!(hx > 60) || !(hy > 60)) return false;
    var x0 = d.x - hx, x1 = d.x + hx, y0 = d.y - hy, y1 = d.y + hy;
    function ring(z0, z1, mk, o, w){
      fbox(acc, FR0, x0 + o, x1 - o, y0 + o, y0 + o + w, z0, z1, mk, tag);
      fbox(acc, FR0, x0 + o, x1 - o, y1 - o - w, y1 - o, z0, z1, mk, tag);
      fbox(acc, FR0, x0 + o, x0 + o + w, y0 + o + w, y1 - o - w, z0, z1, mk, tag);
      fbox(acc, FR0, x1 - o - w, x1 - o, y0 + o + w, y1 - o - w, z0, z1, mk, tag);
    }
    if (d.k === "floor"){
      /* CAD-1166：取っ手は［回す］の向き（d.dir）の辺に。n＝下の辺（今までと同じ）→e＝左→s＝上→w＝右（押すたびに90°）。翔伍 12/16「回す押しても取手の位置かわらない」 */
      var F = 18, G = 3, SD = ({ n: [0, 1], e: [-1, 0], s: [0, -1], w: [1, 0] })[d.dir] || [0, 1], alongX = SD[1] !== 0, L = Math.min(140, (alongX ? hx : hy) * .5), OF = F + G + 55;
      ring(3, 4.8, "hatch839", 0, F);
      ring(3, 3.9, "cut", F, G);
      if (alongX){ var cy = SD[1] > 0 ? y1 - OF : y0 + OF; fbox(acc, FR0, d.x - L / 2, d.x + L / 2, cy - 16, cy + 16, 3, 3.9, "cut", tag); fbox(acc, FR0, d.x - L / 2 + 12, d.x + L / 2 - 12, cy - 6, cy + 6, 3, 4.3, "hatch839", tag); }
      else { var cx = SD[0] > 0 ? x1 - OF : x0 + OF; fbox(acc, FR0, cx - 16, cx + 16, d.y - L / 2, d.y + L / 2, 3, 3.9, "cut", tag); fbox(acc, FR0, cx - 6, cx + 6, d.y - L / 2 + 12, d.y + L / 2 - 12, 3, 4.3, "hatch839", tag); }
    } else {
      var c = d.ch; if (!(c > 1000)) return false;
      ring(c - 4, c - .4, "hatch839", 0, 14);
      ring(c - 2.4, c - .4, "cut", 14, 2.5);
      fbox(acc, FR0, d.x - 16, d.x + 16, y1 - 16.5 - 46, y1 - 16.5 - 14, c - 3.2, c - .4, "hatch839", tag);
      fbox(acc, FR0, d.x - 9, d.x + 9, y1 - 16.5 - 38, y1 - 16.5 - 22, c - 4, c - 3.2, "cut", tag);
    }
    return true;
  }
  var TKM = { kitchen: "cab", senmen: "cab", wc: "porc", bath: "porc", tearai: "porc", geta: "cab", senpan: "porc", makura: "wood", chudan: "wood", pillar: "wood", counter: "wood", stair: "wood" };
  function buildThing(d){
    var acc = new Acc(), tag = { k: "thing", id: d.id, list: d.list }, gh = d.state === "remove", pz6 = (d.fz || 0) * K + .006, oz = d.z || 0;
    if (d.list === "fx"){
      var fr = d, h = d.th / 2, sd = d.side, u = d.u, z = d.z || 0, L = d.wlen, top = d.top, k = d.k;
      var on = function(s0, s1, z0, z1, dep, mk){ fbox(acc, fr, s0, s1, sd > 0 ? h : -h - dep, sd > 0 ? h + dep : -h, Math.max(0, z0), Math.min(top, z1), (gh || mk === "ghost") ? "ghost" : mk, tag); };
      /* 壁に付く物の形（Fable 694）。of＝壁の面から d0〜d1 離れた箱。barS＝壁に沿う丸棒、barT＝壁から出る丸棒、barZ＝立つ丸棒（dc＝壁の面から芯までの離れ） */
      var MK = function(mk){ return (gh || mk === "ghost") ? "ghost" : mk; }, T0 = function(dd){ return sd > 0 ? h + dd : -h - dd; }, UV0 = [0, 0], UV4 = [UV0, UV0, UV0, UV0], NS = 10, sg = sd > 0 ? 1 : -1;
      var of = function(s0, s1, z0, z1, d0, d1, mk){ fbox(acc, fr, s0, s1, Math.min(T0(d0), T0(d1)), Math.max(T0(d0), T0(d1)), Math.max(0, z0), Math.min(top, z1), MK(mk), tag); };
      var barS = function(s0, s1, zc, dc, r, mk){
        var tc = T0(dc), i, a, b, m, P = function(s, q){ return fpt(fr, s, tc + r * Math.cos(q), zc + r * Math.sin(q)); };
        for (i = 0; i < NS; i++){
          a = i / NS * 6.2832; b = (i + 1) / NS * 6.2832; m = (a + b) / 2;
          acc.quad(MK(mk), [P(s0, a), P(s1, a), P(s1, b), P(s0, b)], [-fr.uy * Math.cos(m), Math.sin(m), fr.ux * Math.cos(m)], UV4, tag);
          acc.tri(MK(mk), fpt(fr, s0, tc, zc), P(s0, a), P(s0, b), [-fr.ux, 0, -fr.uy], UV0, UV0, UV0, tag); acc.tri(MK(mk), fpt(fr, s1, tc, zc), P(s1, a), P(s1, b), [fr.ux, 0, fr.uy], UV0, UV0, UV0, tag);
        }
      };
      var barT = function(sc, zc, d0, d1, r, mk){
        var ta = T0(d0), tb = T0(d1), i, a, b, m, P = function(t, q){ return fpt(fr, sc + r * Math.cos(q), t, zc + r * Math.sin(q)); };
        for (i = 0; i < NS; i++){
          a = i / NS * 6.2832; b = (i + 1) / NS * 6.2832; m = (a + b) / 2;
          acc.quad(MK(mk), [P(ta, a), P(tb, a), P(tb, b), P(ta, b)], [fr.ux * Math.cos(m), Math.sin(m), fr.uy * Math.cos(m)], UV4, tag);
          acc.tri(MK(mk), fpt(fr, sc, tb, zc), P(tb, a), P(tb, b), [-fr.uy * sg, 0, fr.ux * sg], UV0, UV0, UV0, tag);
        }
      };
      var barZ = function(sc, dc, z0, z1, r, mk){
        var tc = T0(dc), i, a, b, m, P = function(zz, q){ return fpt(fr, sc + r * Math.cos(q), tc + r * Math.sin(q), zz); };
        for (i = 0; i < NS; i++){
          a = i / NS * 6.2832; b = (i + 1) / NS * 6.2832; m = (a + b) / 2;
          acc.quad(MK(mk), [P(z0, a), P(z0, b), P(z1, b), P(z1, a)], [fr.ux * Math.cos(m) - fr.uy * Math.sin(m), 0, fr.uy * Math.cos(m) + fr.ux * Math.sin(m)], UV4, tag);
          acc.tri(MK(mk), fpt(fr, sc, tc, z1), P(z1, a), P(z1, b), [0, 1, 0], UV0, UV0, UV0, tag); acc.tri(MK(mk), fpt(fr, sc, tc, z0), P(z0, a), P(z0, b), [0, -1, 0], UV0, UV0, UV0, tag);
        }
      };
      var rim = function(w2, h2){ of(u - w2 - 3.5, u + w2 + 3.5, z - h2 - 3.5, z + h2 + 3.5, 0, 2, "plateS"); };   /* CAD-826：ふちを太く・濃く（白い壁紙と見分けやすく） */   /* 白い壁の上でも輪郭が分かるように、うすい影の縁 */
      var plate = function(){ rim(35, 60); on(u - 35, u + 35, z - 60, z + 60, 7, "plate"); };   /* スイッチ・コンセントの板（70×120） */
      var aircon = function(){   /* エアコン（室内機）：白い横長の箱（幅 800・高さ 290・出 230）。横から見た形 PR（壁からの出・真ん中からの高さ）を、壁に沿って伸ばす。下の斜めの面に、吹き出し口（黒い細い帯）と風向きの板（Fable 704） */
        var PR = [[0, 145], [150, 145], [205, 125], [230, 85], [230, -60], [205, -105], [120, -145], [0, -145]], s0 = u - 400, s1 = u + 400, i, a, b, l, nt, nz;
        var Q = function(s, t, zz){ return fpt(fr, s, T0(t), Math.max(0, Math.min(top, z + zz))); };
        var NW = function(t, zz){ return [-fr.uy * sg * t, zz, fr.ux * sg * t]; };
        var strip = function(mk, i0, p0, p1, off, sa, sb){   /* PR の i0 番目の面の上に、少し浮かせた帯（p0〜p1＝面に沿った割合） */
          var A = PR[i0], B = PR[i0 + 1], ln = Math.hypot(B[0] - A[0], B[1] - A[1]), n0 = -(B[1] - A[1]) / ln, n1 = (B[0] - A[0]) / ln;
          var at = function(pp){ return [A[0] + (B[0] - A[0]) * pp + n0 * off, A[1] + (B[1] - A[1]) * pp + n1 * off]; }, c = at(p0), e = at(p1);
          acc.quad(MK(mk), [Q(sa, c[0], c[1]), Q(sb, c[0], c[1]), Q(sb, e[0], e[1]), Q(sa, e[0], e[1])], NW(n0, n1), UV4, tag);
        };
        rim(400, 145);
        for (i = 0; i + 1 < PR.length; i++){   /* まわりの面（上・前の丸み・前・下の斜め・底）。壁に付く面は描かない */
          a = PR[i]; b = PR[i + 1]; l = Math.hypot(b[0] - a[0], b[1] - a[1]); nt = -(b[1] - a[1]) / l; nz = (b[0] - a[0]) / l;
          acc.quad(MK("plate"), [Q(s0, a[0], a[1]), Q(s1, a[0], a[1]), Q(s1, b[0], b[1]), Q(s0, b[0], b[1])], NW(nt, nz), UV4, tag);
        }
        [s0, s1].forEach(function(s, j){   /* 両はし */
          for (i = 1; i + 1 < PR.length; i++) acc.tri(MK("plate"), Q(s, PR[0][0], PR[0][1]), Q(s, PR[i][0], PR[i][1]), Q(s, PR[i + 1][0], PR[i + 1][1]), [fr.ux * (j ? 1 : -1), 0, fr.uy * (j ? 1 : -1)], UV0, UV0, UV0, tag);
        });
        strip("kick", 5, .14, .86, .8, u - 372, u + 372);    /* 吹き出し口（黒い細い帯） */
        strip("plate", 5, .36, .64, 1.6, u - 366, u + 366);  /* 風向きの板 */
        strip("plateS", 3, .72, .735, .6, u - 392, u + 392);  /* 前の板の合わせ目（うすい線） */
        strip("mark", 3, .88, .92, .6, u + 318, u + 342);     /* 運転の明かり */
      };
      if (d.shape === "pt"){
        if (k === "alarm") on(u - 50, u + 50, z - 50, z + 50, 25, "plate");
        else if (k === "sconce"){ on(u - 30, u + 30, z - 30, z + 30, 20, "plate"); on(u - 60, u + 60, z + 10, z + 110, 90, "lamp"); }
        else if (k === "hanger") on(u - 150, u + 150, z - 8, z + 8, 70, "steel");
        else if (k === "outlet"){ plate(); [[z + 10, z + 34], [z - 34, z - 10]].forEach(function(q){ of(u - 13, u + 13, q[0] - 3, q[1] + 3, 7, 7.8, "plateS"); of(u - 9, u - 4.5, q[0] + 3, q[1] - 3, 7, 8.4, "slot"); of(u + 4.5, u + 9, q[0] + 3, q[1] - 3, 7, 8.4, "slot"); }); }   /* CAD-826：差し込み口を黒い縦の穴2本に（灰色のかたまりだと白に紛れる） */                                  /* コンセント：差し込み口2つ */
        else if (k === "usb"){ plate(); of(u - 9, u + 9, z + 10, z + 34, 7, 8.2, "mark"); of(u - 8, u + 8, z - 30, z - 23, 7, 8.2, "kick"); of(u - 8, u + 8, z - 18, z - 11, 7, 8.2, "kick"); }   /* USB：差し込み口1つ＋USB2つ */
        else if (k === "switch" && (d.dz === "sq" || d.dz === "blk")){ var pk929 = d.dz === "blk" ? "blkP" : "plate"; rim(42, 42); on(u - 42, u + 42, z - 42, z + 42, 5, pk929); of(u - 38, u + 38, z - 38, z + 38, 5, 6.5, d.dz === "blk" ? "blkP" : "cap"); of(u - 38, u + 38, z - .8, z + .8, 6.5, 7, "plateS"); of(u - 9, u + 9, z + 30, z + 32, 6.5, 7.4, "lampG"); }   /* CAD-929：フラット角型（白・黒） */
        else if (k === "switch" && d.dz === "tog"){ rim(35, 60); on(u - 35, u + 35, z - 60, z + 60, 4, "brass"); barT(u, z, 4, 9, 10, "brass"); of(u - 3.5, u + 3.5, z + 2, z + 10, 9, 30, "brass"); }   /* CAD-929：トグル（真鍮） */
        else if (k === "switch"){ plate(); of(u - 24, u + 24, z - 43, z + 43, 7, 7.8, "plateS"); of(u - 21, u + 21, z - 40, z + 40, 7, 10.5, "cap"); of(u - 21, u + 21, z - 1, z + 1, 10.5, 11, "plateS"); of(u - 4, u + 4, z + 24, z + 31, 10.5, 11.5, "lampG"); }   /* CAD-826：押す所のふちと合わせ目を濃く、ほたるランプは緑 */                          /* スイッチ：広い押し面と、ほたるの窓 */
        else if (k === "dimmer"){ plate(); barT(u, z + 6, 7, 24, 17, "cap"); of(u - 1.5, u + 1.5, z + 12, z + 21, 24, 24.8, "mark"); of(u - 12, u + 12, z - 44, z - 36, 7, 9, "cap"); }   /* 調光：つまみ */
        else if (k === "sensor"){ plate(); barT(u, z + 12, 7, 17, 15, "kick"); of(u - 12, u + 12, z - 40, z - 30, 7, 9, "cap"); }                                                /* 人感センサー：黒い目 */
        else if (k === "tv"){ plate(); barT(u, z, 7, 15, 6.5, "chrome"); barT(u, z, 7, 9, 11, "cap"); }                                                                           /* テレビ端子：丸い端子 */
        else if (k === "lan"){ plate(); of(u - 8, u + 8, z - 7, z + 7, 7, 8.2, "kick"); of(u - 13, u + 13, z - 12, z + 12, 7, 7.8, "cap"); }                                      /* LAN：四角い口 */
        else if (k === "doorphone"){ rim(80, 95); on(u - 80, u + 80, z - 95, z + 95, 26, "plate"); of(u - 58, u + 58, z - 8, z + 70, 26, 27.4, "hob"); of(u - 42, u - 14, z - 70, z - 48, 26, 28.5, "mark"); of(u + 14, u + 42, z - 70, z - 48, 26, 28.5, "mark"); }   /* テレビドアホンの親機：画面とボタン */
        else if (k === "panel"){ rim(210, 160); on(u - 210, u + 210, z - 160, z + 160, 100, "plate"); of(u - 196, u + 196, z - 146, z + 146, 100, 102, "base"); of(u + 70, u + 176, z + 62, z + 116, 102, 103, "mark"); }   /* 分電盤：箱とふた・のぞき窓 */
        else if (k === "paper"){                                                                                                                                                /* 紙巻器：ふた・両側の腕・ペーパー */
          on(u - 76, u + 76, z + 20, z + 64, 5, "chrome"); of(u - 76, u + 76, z + 50, z + 64, 0, 118, "chrome");
          of(u - 76, u - 69, z - 22, z + 52, 0, 78, "chrome"); of(u + 69, u + 76, z - 22, z + 52, 0, 78, "chrome");
          barS(u - 69, u + 69, z - 2, 64, 8, "chrome"); barS(u - 57, u + 57, z - 2, 64, 50, "porc");
        }
        else if (k === "coat"){ on(u - 225, u + 225, z - 42, z + 42, 18, "wood"); [-165, -55, 55, 165].forEach(function(o){ of(u + o - 6, u + o + 6, z - 26, z - 14, 18, 72, "chrome"); of(u + o - 6, u + o + 6, z - 26, z + 8, 60, 72, "chrome"); }); }   /* コート掛け：板とフック4つ */
        else if (k === "tvwall"){ on(u - 150, u + 150, z - 100, z + 100, 24, "kick"); of(u - 562, u + 562, z - 322, z + 322, 24, 60, "kick"); of(u - 550, u + 550, z - 310, z + 310, 60, 61.5, "hob"); }                          /* 壁掛けテレビ：50型ほどの黒い画面 */
        else if (k === "spot"){ on(u - 30, u + 30, z - 30, z + 30, 14, "kick"); of(u - 7, u + 7, z - 46, z, 14, 60, "kick"); barT(u, z - 62, 34, 128, 32, "kick"); of(u - 24, u + 24, z - 86, z - 38, 128, 129.5, "lamp"); }   /* スポットライト：筒と光る面 */
        else if (k === "pendant"){ of(u - 2, u + 2, z + 60, top, 148, 152, "kick"); barZ(u, 150, z - 70, z + 60, 105, "plate"); barZ(u, 150, z - 73, z - 68, 60, "lamp"); barZ(u, 150, top - 22, top, 34, "plate"); }   /* ペンダントライト：天井の座・コード・笠 */
        else if (k === "aircon") aircon();                                                                                                                                      /* エアコン（室内機）：白い横長の箱・下に吹き出し口（Fable 704） */
        else { plate(); of(u - 14, u + 14, z - 22, z + 22, 7, 9, "mark"); }
      } else if (d.shape === "seg"){
        var len = d.len || 900, sa = Math.max(0, u), sb = Math.min(L, u + len), bi, nb;
        if (d.v){
          if (k === "rail"){ barZ(u, 52, z, z + len, 17.5, "railW"); [z + 90, z + len - 90].forEach(function(q){ of(u - 9, u + 9, q - 9, q + 9, 0, 40, "chrome"); on(u - 22, u + 22, q - 22, q + 22, 4, "chrome"); }); }   /* たての手すり */
          else on(u - 17, u + 17, z, z + len, 55, k === "rod" ? "steel" : "wood");
        }
        else if (k === "indirect") on(sa, sb, z - 35, z + 35, 100, "cap");
        else if (sb - sa < 60) on(sa, sb, z - 17, z + 17, 55, k === "rod" ? "steel" : "wood");
        else if (k === "rail"){                                                                                          /* 手すり：丸い木の棒（径35）と受け金物（両端から90、間は900以下） */
          barS(sa, sb, z, 52, 17.5, "railW"); nb = Math.max(2, Math.ceil((sb - sa - 180) / 900) + 1);
          for (bi = 0; bi < nb; bi++){ var bq = sa + 90 + (sb - sa - 180) * (nb > 1 ? bi / (nb - 1) : 0); of(bq - 9, bq + 9, z - 24, z - 12, 0, 60, "chrome"); of(bq - 9, bq + 9, z - 24, z - 6, 44, 60, "chrome"); on(bq - 22, bq + 22, z - 52, z - 6, 4, "chrome"); }
        }
        else if (k === "towel"){ barS(sa + 6, sb - 6, z, 62, 8, "chrome"); of(sa, sa + 14, z - 13, z + 13, 0, 74, "chrome"); of(sb - 14, sb, z - 13, z + 13, 0, 74, "chrome"); }   /* タオル掛け：メッキの棒と両端の座 */
        else if (k === "pipe"){                                                                                          /* ハンガーパイプ：壁から300の所に径32のパイプ。両端（長い時は真ん中も）に腕 */
          barS(sa, sb, z, 300, 16, "chrome"); nb = sb - sa > 1300 ? 3 : 2;
          for (bi = 0; bi < nb; bi++){ var pq = sa + 20 + (sb - sa - 40) * bi / (nb - 1); of(pq - 4, pq + 4, z + 10, z + 46, 0, 318, "chrome"); of(pq - 4, pq + 4, z - 4, z + 46, 290, 318, "chrome"); on(pq - 20, pq + 20, z - 6, z + 60, 4, "chrome"); }
        }
        else if (k === "shelf"){                                                                                         /* 可動棚：奥行300の板と、棚柱・棚受け */
          of(sa, sb, z, z + 20, 0, 300, "wood"); nb = sb - sa > 1300 ? 3 : 2;
          for (bi = 0; bi < nb; bi++){ var sq = sa + 60 + (sb - sa - 120) * bi / (nb - 1); on(sq - 8, sq + 8, Math.max(100, z - 620), Math.min(top - 60, z + 620), 9, "chrome"); of(sq - 3, sq + 3, z - 16, z, 9, 262, "chrome"); of(sq - 3, sq + 3, z - 60, z - 16, 9, 30, "chrome"); }
        }
        else if (k === "picrail"){ on(sa, sb, z - 13, z + 13, 15, "aluI"); of(sa, sb, z - 13, z - 6, 15, 19, "aluI"); }                                                    /* ピクチャーレール：細いアルミのレール */
        else if (k === "duct"){ on(sa, sb, z - 10, z + 10, 36, "kick"); of(sa, sb, z - 3, z + 3, 36, 37, "mark"); }                                                        /* ダクトレール：黒いレール */
        else if (k === "roll"){                                                                                          /* ロールスクリーン：巻き取りの筒・途中まで下ろした布・下の棒 */
          of(sa, sa + 10, z - 34, z + 34, 0, 76, "plate"); of(sb - 10, sb, z - 34, z + 34, 0, 76, "plate"); barS(sa + 10, sb - 10, z, 42, 24, "cap");
          of(sa + 16, sb - 16, z - 440, z - 8, 64, 65.2, "screen"); of(sa + 16, sb - 16, z - 462, z - 440, 54, 72, "aluI");
        }
        else if (k === "blind"){                                                                                         /* ブラインド：上の箱・途中まで下ろした羽根・下の棒 */
          of(sa, sb, z - 26, z + 14, 12, 62, "plate");
          for (bi = 0; bi < 16; bi++) of(sa + 12, sb - 12, z - 44 - bi * 24, z - 42 - bi * 24, 24, 50, "cap");
          of(sa + 12, sb - 12, z - 440, z - 426, 22, 52, "plate");
        }
        else on(sa, sb, z - 17, z + 17, k === "rod" ? 90 : 55, k === "rod" ? "steel" : "wood");
      } else {
        var a2 = Math.max(0, u), b2 = Math.min(L, u + (d.len || 600)), z1 = Math.min(top, z + (d.hgt || (d.shape === "wall" ? top : 600)));
        if (k === "counter" || k === "cshelf") on(a2, b2, z1 - 35, z1, k === "counter" ? 350 : 250, "wood");
        else if (k === "mirror"){ on(a2, b2, z, z1, 14, "aluI"); if (b2 - a2 > 60 && z1 - z > 60) of(a2 + 14, b2 - 14, z + 14, z1 - 14, 14, 15.4, "mirror"); }   /* 姿見：細い枠と鏡（Fable 694） */
        else if (k === "curtbox") on(a2, b2, top - Math.min(d.hgt || 150, 400), top, 140, "cap");
        else {   /* 窓・ドアの所をよけて張る（Fable 694）：開口の端で升目に切り、開口に入る升は張らない */
          var H = (d.cut || []).filter(function(c){ return c[0] < b2 - 1 && c[1] > a2 + 1 && c[2] < z1 - 1 && c[3] > z + 1; }), dp = k === "accent" ? 3 : 8, mk3 = d.mk || AREAM[k] || "under";
          if (k === "kpanel" && b2 - a2 > 40 && z1 - z > 40){   /* CAD-1166：キッチンパネルと分かるように、見積と同じ決まりで継ぎ目と見切りを描く（板 910×2420。枚数の少ない向き。
               継ぎ目＝ジョイナー（銀）かコーキング（白っぽい細い線）。上は天井・吊戸棚の下、下はカウンター・床ならコーキング、それ以外と両端は銀の見切り）。翔伍 12/16「キッチンパネルなのかクロスなのかわからない」 */
            var KW = b2 - a2, KH = z1 - z, kv = Math.ceil(KW / 910) * Math.ceil(KH / 2420) <= Math.ceil(KW / 2420) * Math.ceil(KH / 910), kc = kv ? Math.ceil(KW / 910) : Math.ceil(KW / 2420), kr = kv ? Math.ceil(KH / 2420) : Math.ceil(KH / 910), kj;
            var kin = function(q0, q1, r0, r1){ return !H.some(function(c){ return q1 > c[0] - 4 && q0 < c[1] + 4 && r1 > c[2] && r0 < c[3]; }); }, JM = d.kpj === "caulk" ? "cap" : "aluI", JD = d.kpj === "caulk" ? dp + .6 : dp + 1.4;
            var kBot = (z >= 780 && z <= 950) || z <= 5, kTop = z1 >= top - 20 || Math.abs(z1 - Math.min(1500, top - 900)) <= 30;
            on(a2, a2 + 5, z, z1, dp + 1.6, "aluI"); on(b2 - 5, b2, z, z1, dp + 1.6, "aluI");
            on(a2, b2, z1 - (kTop ? 2 : 6), z1, kTop ? dp + .6 : dp + 1.6, kTop ? "cap" : "aluI"); on(a2, b2, z, z + (kBot ? 2 : 6), kBot ? dp + .6 : dp + 1.6, kBot ? "cap" : "aluI");
            for (kj = 1; kj < kc; kj++){ var qx = a2 + Math.min(KW, kj * (kv ? 910 : 2420)); if (qx < b2 - 20 && kin(qx - 3, qx + 3, z, z1)) on(qx - 2.5, qx + 2.5, z, z1, JD, JM); }
            for (kj = 1; kj < kr; kj++){ var qz = z + kj * (kv ? 2420 : 910); if (qz < z1 - 20 && kin(a2, b2, qz - 3, qz + 3)) on(a2, b2, qz - 2.5, qz + 2.5, JD, JM); }
          }
          if (!H.length) on(a2, b2, z, z1, dp, mk3);
          else {
            var xs = [a2, b2], zs = [z, z1], xi, zi;
            H.forEach(function(c){ [c[0], c[1]].forEach(function(q){ if (q > a2 + 1 && q < b2 - 1) xs.push(q); }); [c[2], c[3]].forEach(function(q){ if (q > z + 1 && q < z1 - 1) zs.push(q); }); });
            xs.sort(function(p1, p2){ return p1 - p2; }); zs.sort(function(p1, p2){ return p1 - p2; });
            for (xi = 0; xi < xs.length - 1; xi++){
              var run = null;
              for (zi = 0; zi < zs.length - 1; zi++){
                var cx = (xs[xi] + xs[xi + 1]) / 2, cz = (zs[zi] + zs[zi + 1]) / 2, hole = H.some(function(c){ return cx > c[0] && cx < c[1] && cz > c[2] && cz < c[3]; });
                if (hole){ if (run){ on(xs[xi], xs[xi + 1], run[0], run[1], dp, mk3); run = null; } }
                else if (run) run[1] = zs[zi + 1]; else run = [zs[zi], zs[zi + 1]];
              }
              if (run) on(xs[xi], xs[xi + 1], run[0], run[1], dp, mk3);
            }
          }
        }
      }
    } else if (d.list === "lights"){
      if (!gh && d.k !== "rail" && d.rb){   /* 光の輪（部屋の中だけ） */
        var R2 = d.k === "ceil" ? 1500 : 800, px0 = Math.max(d.x - R2, d.rb[0] + 70), px1 = Math.min(d.x + R2, d.rb[2] - 70), py0 = Math.max(d.y - R2, d.rb[1] + 70), py1 = Math.min(d.y + R2, d.rb[3] - 70), uu = function(v, c){ return (v - c + R2) / (2 * R2); };
        if (px1 - px0 > 50 && py1 - py0 > 50) acc.quad("pool", [[px0 * K, pz6, py0 * K], [px1 * K, pz6, py0 * K], [px1 * K, pz6, py1 * K], [px0 * K, pz6, py1 * K]], [0, 1, 0], [[uu(px0, d.x), uu(py0, d.y)], [uu(px1, d.x), uu(py0, d.y)], [uu(px1, d.x), uu(py1, d.y)], [uu(px0, d.x), uu(py1, d.y)]], null);
      }
      if (d.k === "rail"){ var L2 = (d.len || 1500) / 2, hz = d.dir !== "v"; fbox(acc, FR0, d.x - (hz ? L2 : 17), d.x + (hz ? L2 : 17), d.y - (hz ? 17 : L2), d.y + (hz ? 17 : L2), d.ch - 30, d.ch - 1, gh ? "ghost" : "mark", tag); }
      else {
        var r = d.k === "ceil" ? 250 : 60, zc = (d.ch - (d.k === "ceil" ? 45 : 3)) * K, mk2 = gh ? "ghost" : "lamp", c0 = [d.x * K, zc, d.y * K], n = 20;
        for (var i = 0; i < n; i++){
          var a = i / n * 6.283185, b = (i + 1) / n * 6.283185, pa = [(d.x + r * Math.cos(a)) * K, zc, (d.y + r * Math.sin(a)) * K], pb = [(d.x + r * Math.cos(b)) * K, zc, (d.y + r * Math.sin(b)) * K];
          acc.tri(mk2, c0, pa, pb, [0, -1, 0], [0, 0], [0, 0], [0, 0], tag);
          if (d.k === "ceil") acc.quad(gh ? "ghost" : "plate", [pa, pb, [pb[0], (d.ch - 1) * K, pb[2]], [pa[0], (d.ch - 1) * K, pa[2]]], [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)], [[0, 0], [0, 0], [0, 0], [0, 0]], tag);
        }
      }
    } else if (d.list === "below"){   /* 下の階の階段（Fable 697）：下りていく段 */
      try { if (d.st) stairBuild(acc, d, tag); } catch(e){}
    } else if (d.list === "tenken"){
      var rg = TKH[d.k] || [0, 500], z0 = rg[0], zt = rg[1];
      if (z0 < 0){ z0 = d.ch - 8; zt = d.ch - 1; } else if (zt < 0) zt = d.ch;
      if (!gh && (d.k === "floor" || d.k === "ceil") && hatch839(acc, d, tag)){}   /* CAD-839：点検口は本物の形（枠・すき間・取っ手） */
      else if (gh || !fixture(acc, d, tag)) fbox(acc, FR0, d.x - d.hx, d.x + d.hx, d.y - d.hy, d.y + d.hy, z0, zt, gh ? "ghost" : (TKM[d.k] || "mark"), tag);   /* 形の決まっていない物と、撤去する物は箱 */
      if (!gh && d.se && (d.k === "makura" || d.k === "chudan")){   /* CAD-1044：棚の壁の無い端。エンド板＝壁に打ち付ける板（棚の下300〜棚の上・厚20・棚の内側。翔伍 12/09「壁に打ち付けるタイプ」）／袖壁＝床から天井（厚120・棚の外）／垂れ壁＝天井から棚の下まで（厚120・棚の外） */
        var ay44 = d.dir === "e" || d.dir === "w", ch44 = d.ch || 2400;
        d.se.forEach(function(t, j){ if (!t) return; var s0 = j ? 1 : -1, e0 = ay44 ? d.y + s0 * d.hy : d.x + s0 * d.hx, th = t === "plate" ? 20 : 120, e1 = e0 + s0 * (t === "plate" ? -th : th), a0 = Math.min(e0, e1), a1 = Math.max(e0, e1), zA = t === "tare" ? z0 : t === "plate" ? Math.max(0, z0 - 300) : 0, zB = t === "plate" ? zt : ch44, mk44 = t === "plate" ? "wood" : "cloth";
          if (ay44) fbox(acc, FR0, d.x - d.hx, d.x + d.hx, a0, a1, zA, zB, mk44, tag); else fbox(acc, FR0, a0, a1, d.y - d.hy, d.y + d.hy, zA, zB, mk44, tag); });
      }
      if (!gh && d.k === "makura" && d.hp){   /* CAD-1118：ハンガーパイプ（φ25・奥の壁から300）。棚の下＝棚の下50に端部・中間ブラケット／壁付け＝棚の下70・両端の壁にソケット */
        var DV18 = ({ n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] })[d.dir] || [0, -1], ay18 = d.dir === "e" || d.dir === "w", dep18 = ay18 ? 2 * d.hx : 2 * d.hy;
        var l0 = ay18 ? d.y - d.hy : d.x - d.hx, l1 = ay18 ? d.y + d.hy : d.x + d.hx, off18 = Math.min(300, dep18 - 40);
        var pc18 = ay18 ? d.x + DV18[0] * d.hx - DV18[0] * off18 : d.y + DV18[1] * d.hy - DV18[1] * off18, zp18 = z0 - (d.hp === "kabe" ? 70 : 50);
        var P18 = function(s){ return ay18 ? [pc18 * K, zp18 * K, s * K] : [s * K, zp18 * K, pc18 * K]; };
        var BX18 = function(s0, s1, q0, q1, za, zb){ if (ay18) fbox(acc, FR0, pc18 + q0, pc18 + q1, s0, s1, za, zb, "sill", tag); else fbox(acc, FR0, s0, s1, pc18 + q0, pc18 + q1, za, zb, "sill", tag); };
        rod(acc, "sill", P18(l0 + 2), P18(l1 - 2), 12.5 * K, tag);
        var L18 = l1 - l0, nm18 = L18 > 900 ? Math.ceil(L18 / 900) - 1 : 0, k18;
        if (d.hp === "shita"){ BX18(l0 + 20, l0 + 40, -8, 8, zp18, z0); BX18(l1 - 40, l1 - 20, -8, 8, zp18, z0); }
        else { BX18(l0, l0 + 8, -30, 30, zp18 - 30, zp18 + 30); BX18(l1 - 8, l1, -30, 30, zp18 - 30, zp18 + 30); }
        for (k18 = 1; k18 <= nm18; k18++){ var m18 = l0 + L18 * k18 / (nm18 + 1); BX18(m18 - 10, m18 + 10, -8, 8, zp18, z0); }
      }
    } else {
      var fk = FLOORS[d.k] ? d.k : "floorFin";
      var fx0 = Math.min(d.x0, d.x1), fx1 = Math.max(d.x0, d.x1), fy0 = Math.min(d.y0, d.y1), fy1 = Math.max(d.y0, d.y1), ft = oz + (d.list === "zones" ? 2 : d.zz || 3), ftag = d.tg || { k: "floor", id: d.id, list: d.list };   /* CAD-1077：ドアの下の床（dsl1077）は、元の床（範囲・部屋）を触ったのと同じ。ほかの床より 1 上 */
      var pz914 = function(mx, my){ if (!d.pcs) return ft; for (var i914 = 0; i914 < d.pcs.length; i914++){ var p914 = d.pcs[i914]; if (mx > p914[0] && mx < p914[2] && my > p914[1] && my < p914[3]) return p914[4] + 3; } return null; };   /* CAD-914：切り分けた床は、その場所の高さ（無い所は張らない） */
      if (d.pcs && !d.fho){ d.pcs.forEach(function(p){ quadF(acc, "fl:" + fk + (d.hex || ""), p[0], p[1], p[2], p[3], (p[4] + 3) * K, d.fr, ftag); }); }
      else if (d.fho){   /* 階段の穴をよけて、升目で張る（Fable 697） */
        var gxs = [fx0, fx1], gys = [fy0, fy1], gi, gj;
        if (d.pcs) d.pcs.forEach(function(p){ gxs.push(p[0], p[2]); gys.push(p[1], p[3]); });
        d.fho.forEach(function(c){ if (c[0] > fx0 && c[0] < fx1) gxs.push(c[0]); if (c[2] > fx0 && c[2] < fx1) gxs.push(c[2]); if (c[1] > fy0 && c[1] < fy1) gys.push(c[1]); if (c[3] > fy0 && c[3] < fy1) gys.push(c[3]); });
        gxs = uniq(gxs); gys = uniq(gys);
        for (gj = 0; gj + 1 < gys.length; gj++) for (gi = 0; gi + 1 < gxs.length; gi++){
          var mx2 = (gxs[gi] + gxs[gi + 1]) / 2, my2 = (gys[gj] + gys[gj + 1]) / 2;
          if (d.fho.some(function(c){ return mx2 > c[0] && mx2 < c[2] && my2 > c[1] && my2 < c[3]; })) continue;
          var zc914 = pz914(mx2, my2); if (zc914 === null) continue;
          quadF(acc, "fl:" + fk + (d.hex || ""), gxs[gi], gys[gj], gxs[gi + 1], gys[gj + 1], zc914 * K, d.fr, ftag);
        }
      } else if (!(fk === "tatami" && d.ins && tatamiDraw(acc, fx0, fy0, fx1, fy1, d.ins, ft, ftag, d.yz))) quadF(acc, "fl:" + fk + (d.hex || ""), fx0, fy0, fx1, fy1, ft * K, d.fr, ftag);   /* 畳は敷き、板は部屋の向きに流す（Fable 690） */
    }
    if (d.mke && !gh){   /* 見切り（Fable 701）：幅 28・床の仕上げの少し上に、アルミ色の細い帯 */
      var mz = ((d.z || 0) + 7) * K, mtag = { k: "floor", id: d.id, list: d.list };
      d.mke.forEach(function(e){ if (Math.abs(e[1] - e[3]) < 1) quadF(acc, "aluI", e[0], e[1] - 14, e[2], e[1] + 14, mz, 0, mtag); else quadF(acc, "aluI", e[0] - 14, e[1], e[0] + 14, e[3], mz, 0, mtag); });
    }
    var gm = acc.mesh();
    if (d.__up976){ var um976 = null; try { um976 = gm ? d.__up976.mesh() : null; } catch(e){ um976 = null; } d.__up976 = null; if (um976){ um976.userData.ceil = 1; um976.visible = CEILON; gm.add(um976); gm.userData.tris = (gm.userData.tris || 0) + (um976.userData.tris || 0); } }   /* CAD-976：1階の天井より上の段・手すり（「上から」では消す） */
    if (gm && d.st && d.st.hole && !gh && !d.dn){   /* 階段の吹き抜け（Fable 695） */
      var gs = null; try { gs = stairShaft(d); } catch(e){ gs = null; }
      if (gs){ gs.userData.ceil = 1; gs.visible = CEILON; gm.add(gs); gm.userData.tris = (gm.userData.tris || 0) + (gs.userData.tris || 0); }
    }
    if (gm && d.dz) gm.position.y = d.dz * K;   /* 土間や小上がりの上の器具（CAD-687） */
    return gm;
  }
  function build(u){ return u.kind === "room" ? buildRoom(u.d) : u.kind === "wall" ? buildWall(u.d) : u.kind === "door" ? buildDoor(u.d) : buildThing(u.d); }

