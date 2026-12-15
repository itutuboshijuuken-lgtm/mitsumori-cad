  /* ===== 歩いて階段を上る・下りる（Fable 699）=====
     歩く記録（M.stw）：tr＝段の形（下から順）、R＝蹴上げ、kh＝階の高さ、off＝段の高さの土台（下りていく段は −kh）、seg＝横の辺（当たりの線）と廻りの角、
     gin＝1段目の入口の辺、gout＝最上段の出口の辺（どちらも nx・ny は段の外向き）、iU＝上りで階を替える段、iD＝下りで階を替える段。
     ONST＝階段の上にいる印 { s: 歩く記録, i: 段（0＝一番下）, M: その時の家 }。目の高さは、その段の高さ。
     スティック：門（上る階段＝1段目の入口、下りる階段＝最上段の出口）から入る。横へは出られない。足あと・道すじ・当たりの決まりは今までどおり（階段は通らない）。
     階の切り替え：上り＝目が上の階の床より 250 上に出る段で上の階へ。下り＝その2段下で下の階へ。アプリの「階を替える」（window.flSwitch）を呼ぶ。場所と向きはそのまま */
  /* 戸を開けて通る所の先に、床が無い戸（Fable 700。翔伍さんの決定：置けなくするのでなく警告）。rd＝MADO.read() の結果。立体を開いていなくても使える。
     見つける決まり：戸の「通る所」（片引き戸は開口の半分）の真ん中から、壁の両側へ 300 出た点が、下の階の階段の穴（below.stairs の箱の 60 内側）の中にある。
     間仕切りの戸だけ（窓・外壁・撤去は数えない）。fix＝通る所が床に向く flip（片引き戸で、あれば。戸が吹き抜けの側を走らない向きを先に選ぶ）。 */
  function doorWarnList(rd){
    var out = [], holes = [], wallBy = Object.create(null);
    if (!rd || typeof rd !== "object") return out;
    arr(rd.below && typeof rd.below === "object" ? rd.below.stairs : null).forEach(function(b){
      if (!b || typeof b !== "object" || !fin(b.x) || !fin(b.y)) return;
      var g = null; try { g = stairGeo((b.raw && typeof b.raw === "object") ? b.raw : b, b.x, b.y, String(b.dir || "n"), rd.ch, rd.base && rd.base.dosa, b.kh); } catch(e){ g = null; }
      if (g) holes.push(g.hb);
    });
    if (!holes.length) return out;
    var inH = function(x, y){ return holes.some(function(h){ return x > h[0] && x < h[2] && y > h[1] && y < h[3]; }); };
    arr(rd.walls).forEach(function(w){ if (w && w.id) wallBy[w.id] = w; });
    arr(rd.things).forEach(function(t){
      if (!t || t.list !== "sashes" || t.state === "remove" || !t.wall || !fin(t.u) || !(t.w > 0)) return;
      var w = wallBy[t.wall]; if (!w || w.t !== "p" || !fin(w.ux) || !fin(w.uy) || !Array.isArray(w.a)) return;
      var cat = String(t.kind || ""), ty = tyOf(cat, String(t.name || "")); if (ty === "win" || (t.sill || 0) > 300) return;
      var kata = cat === "室内ドア" && ty === "hiki", fl = t.flip || 0, d = (w.th || 120) / 2 + 300;
      var at = function(s, sd){ return [w.a[0] + w.ux * s - w.uy * d * sd, w.a[1] + w.uy * s + w.ux * d * sd]; };
      var face = function(f){ var o0 = t.u, o1 = t.u + t.w, mid = t.u + t.w / 2; if (kata){ if (f & 2) o0 = mid; else o1 = mid; } var m = (o0 + o1) / 2, p1 = at(m, 1), p2 = at(m, -1); return inH(p1[0], p1[1]) ? 1 : inH(p2[0], p2[1]) ? -1 : 0; };
      var bad = face(fl); if (!bad) return;
      var fix = null;
      if (kata){ var best = 9; [fl ^ 2, fl ^ 3, fl ^ 1].forEach(function(f){ if (face(f)) return; var mid = t.u + t.w / 2, pm = (f & 2) ? (t.u + mid) / 2 : (mid + t.u + t.w) / 2, n = (f & 1) ? -1 : 1, q = at(pm, n), sc = inH(q[0], q[1]) ? 1 : 0; if (sc < best){ best = sc; fix = f; } }); }
      out.push({ id: t.id || ("sashes#" + t.i), wall: t.wall, why: "void", side: bad, fix: fix, msg: "この戸を開けた先は、階段の吹き抜けです（床がありません）。" + (fix !== null ? "戸の向きを直すと通れます。" : "戸の場所を見直してください。") });
    });
    return out;
  }
  function stairRec(u){
    var st = u.d.st, n = st.tr.length, dn = u.d.dn ? 1 : 0, seg = [], cen = [], pv = Object.create(null), P, ex, m, i, k;
    if (!(n > 0) || !(st.kh > 0)) return null;
    for (i = 0; i < n; i++){
      ex = st.tr[i][0]; P = st.tr[i].slice(1); m = P.length; var gx = 0, gy = 0;
      for (k = 0; k < m; k++){ gx += P[k][0] / m; gy += P[k][1] / m; }
      cen.push([gx, gy]);
      for (k = 1; k < m; k++){ if (k === ex) continue; var a = P[k], b = P[(k + 1) % m]; seg.push([a[0], a[1], b[0], b[1], 60]); }   /* 入口の辺（0）と出口の辺（ex）のほかは、横の辺 */
      if (ex === m - 1 && m >= 3){ var pk = P[0][0] + "," + P[0][1]; if (!pv[pk]){ pv[pk] = 1; seg.push([P[0][0], P[0][1], P[0][0], P[0][1], 0]); } }   /* 廻りの角（段の幅が 0 になる所）には寄らない */
    }
    var gate = function(a, b, c){ var L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L, nx = ty, ny = -tx, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if ((mx - c[0]) * nx + (my - c[1]) * ny < 0){ nx = -nx; ny = -ny; } return { x: mx, y: my, tx: tx, ty: ty, nx: nx, ny: ny, half: L / 2 }; };
    var f = st.tr[0].slice(1), l = st.tr[n - 1].slice(1), ex2 = st.tr[n - 1][0], R = st.kh / (n + 1), iU = n - 1;
    for (i = 0; i < n; i++) if ((i + 1) * R + EYE >= st.kh + 250){ iU = i; break; }
    iU = Math.max(Math.min(1, n - 1), Math.min(n - 1, iU));
    return { id: u.d.sid || u.d.id, key: u.key, dn: dn, tr: st.tr.map(function(q){ return q.slice(1); }), n: n, R: R, kh: st.kh, off: dn ? -st.kh : 0, seg: seg, cen: cen, gin: gate(f[0], f[1], cen[0]), gout: gate(l[ex2], l[(ex2 + 1) % l.length], cen[n - 1]), iU: iU, iD: Math.max(0, iU - 2), bb: st.bb };
  }
  function recOf(M, key){ var a = (M && M.stw) || [], i; for (i = 0; i < a.length; i++) if (a[i].key === key) return a[i]; return null; }
  function gateAt(g, x, y){ return [(x - g.x) * g.nx + (y - g.y) * g.ny, (x - g.x) * g.tx + (y - g.y) * g.ty]; }   /* [門の外へ出た長さ, 門の真ん中からの横ずれ] */
  function gateOpen(M, key, x, y){ var s = recOf(M, key); if (!s) return false; var g = s.dn ? s.gout : s.gin, q = gateAt(g, x, y); return q[0] > -90 && q[0] < 470 && Math.abs(q[1]) <= Math.max(70, g.half - 250); }
  function treadAt(s, x, y, i0){   /* その点がどの段の上か（近い段から探す）。無ければ −1 */
    var n = s.n, k, i;
    if (x < s.bb[0] - 1 || x > s.bb[2] + 1 || y < s.bb[1] - 1 || y > s.bb[3] + 1) return -1;
    i0 = fin(i0) ? clamp(Math.round(i0), 0, n - 1) : 0;
    for (k = 0; k < n; k++){ i = i0 + k; if (i < n && inPoly(x, y, s.tr[i])) return i; if (k){ i = i0 - k; if (i >= 0 && inPoly(x, y, s.tr[i])) return i; } }
    return -1;
  }
  function segPush(x, y, sg){   /* 段の横の辺から離す（壁と同じ決まり：面から 250。辺の端の先は 120） */
    var RW = 250, it, i;
    for (it = 0; it < 3; it++) for (i = 0; i < sg.length; i++){
      var s = sg[i], ex = s[2] - s[0], ey = s[3] - s[1], L2 = ex * ex + ey * ey, tt = L2 > 0 ? ((x - s[0]) * ex + (y - s[1]) * ey) / L2 : 0, tc = clamp(tt, 0, 1), px = s[0] + ex * tc, py = s[1] + ey * tc, d = Math.hypot(x - px, y - py), nd = s[4] + ((L2 > 0 && (tt < 0 || tt > 1)) ? 120 : RW);
      if (d >= nd) continue;
      if (d < .01){ if (L2 > 0){ var Ln = Math.sqrt(L2); x += -ey / Ln * nd; y += ex / Ln * nd; } else x += nd; } else { x = px + (x - px) / d * nd; y = py + (y - py) / d * nd; }
    }
    return [x, y];
  }
  function stairEnter(x, y){   /* 門から入ったか：上る階段＝1段目、下りる階段＝最上段 */
    var a = (MODEL && MODEL.stw) || [], i, s, j;
    for (i = 0; i < a.length; i++){ s = a[i]; j = s.dn ? s.n - 1 : 0; if (x > s.bb[0] && x < s.bb[2] && y > s.bb[1] && y < s.bb[3] && inPoly(x, y, s.tr[j])) return { s: s, i: j, M: MODEL }; }
    return null;
  }
  function stairKeep(x, y){   /* 階段の上にいる印を、今の家・今の場所に合わせ直す（家が読み直された時・別の所へ移った時は外す） */
    if (!ONST) return;
    var s = ONST.s, j, k, Q = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]];
    if (ONST.M !== MODEL){ var r = s.carried ? s : recOf(MODEL, s.key); if (!r){ ONST = null; return; } s = r; ONST = { s: r, i: Math.min(ONST.i, r.n - 1), M: MODEL, sw: ONST.sw }; }
    for (k = 0, j = -1; k < Q.length && j < 0; k++) j = treadAt(s, x + Q[k][0], y + Q[k][1], ONST.i);
    if (j < 0){ ONST = null; return; }
    ONST.i = j;
  }
  function eyeLv(x, y){   /* 足もとの高さ（目の高さの土台）。階段の上にいる間は、その段の高さ */
    if (ONST && ONST.M === MODEL && VIEW === "eye"){ var s = ONST.s; if (x > s.bb[0] - 40 && x < s.bb[2] + 40 && y > s.bb[1] - 40 && y < s.bb[3] + 40) return (ONST.i + 1) * s.R + s.off; }
    if (VIEW === "eye" && !(MODEL.fi > 0) && sotoOutAt(x, y)) return GL;   /* CAD-1091：家の外は、地面の高さ */
    return lvOf(MODEL, x, y);
  }
  function floorGo(to){   /* 階を替えて、その階の家を読み直す。できたら true */
    var ok = false, r = null, from = MODEL ? MODEL.fi || 0 : 0;
    if (to !== 0 && (SOTO.show || SOTO.out)) sotoEnd("floor");   /* CAD-1091：2階へ替える時は、外の工事・外を歩くを終える */
    var sw = function(i){ try { if (typeof FLFN === "function") return FLFN(i) !== false; if (typeof window.flSwitch === "function"){ window.flSwitch(i); return true; } } catch(e){ warn("階を替えられませんでした", e); } return false; };
    if (!sw(to)) return false;
    clearTimeout(tmSync);
    try { r = sync(); } catch(e){ warn("階を替えた後の読み直しで、うまくいきませんでした", e); r = null; }
    if (!r || !r.ok || r.empty || !MODEL || (MODEL.fi || 0) !== to){   /* 行った先の階が読めない・空：元の階へ戻す */
      try { if (sw(from)){ clearTimeout(tmSync); r = sync(); if (r && r.ok && !r.empty && MODEL && fp) afterSync(); } } catch(e){ warn("元の階へ戻せませんでした", e); }
      return false;
    }
    fpPid = MODEL.pid; var rm = roomOfFp(); if (rm) fpRoom = rm;
    else if (fp && MODEL.rooms.length && sotoOutAt(fp.x / K, fp.z / K)){ stand(null); }   /* CAD-1091：外に立ったまま階を替えた時は、その階の部屋の中へ */
    try { labels(); chips(); footBuild(); doorsAim(); mapDraw(); } catch(e){ warn("階を替えた後の画面の直し", e); }
    try { window.dispatchEvent(new CustomEvent("rittai-floor", { detail: { fi: to, why: "stairs" } })); } catch(e){}
    return true;
  }
  function stairFloor(){   /* 決めた段まで来たら、階を替える。替えたら true */
    if (!ONST || !MODEL) return false;
    var s = ONST.s, fi = MODEL.fi || 0, up = !s.dn, to = (up && ONST.i >= s.iU) ? fi + 1 : (!up && ONST.i <= s.iD) ? fi - 1 : -1, k;
    if (to < 0 || s.stay) return false;
    var fl = (MODEL.fls || []).filter(function(f){ return f.i === to; })[0];
    if (!fl){ s.stay = 1; return false; }
    var i0 = ONST.i, lv0 = LVY;
    if (!floorGo(to)){ s.stay = 1; if (ONST && ONST.M !== MODEL) stairKeep(fp.x / K, fp.z / K); return false; }
    var a = MODEL.stw || [], r2 = null;
    for (k = 0; k < a.length && !r2; k++) if (!!a[k].dn === up && a[k].id === s.id) r2 = a[k];
    for (k = 0; k < a.length && !r2; k++) if (!!a[k].dn === up && a[k].n === s.n && Math.abs(a[k].bb[0] - s.bb[0]) < 2 && Math.abs(a[k].bb[1] - s.bb[1]) < 2 && Math.abs(a[k].bb[2] - s.bb[2]) < 2 && Math.abs(a[k].bb[3] - s.bb[3]) < 2) r2 = a[k];
    if (!r2){ r2 = {}; Object.keys(s).forEach(function(q){ r2[q] = s[q]; }); r2.dn = up ? 1 : 0; r2.off = up ? -s.kh : 0; r2.key = null; r2.carried = 1; r2.stay = 0; }   /* 新しい階に同じ階段の記録が無い時：段の形を持ち越して、そのまま歩き切る */
    ONST = { s: r2, i: Math.min(i0, r2.n - 1), M: MODEL, sw: 1 };
    LVY = lv0 + (up ? -s.kh : s.kh);   /* 目の高さを、新しい階の床からの高さに読み替える（見た目の高さは変わらない） */
    say((fl.name || ((to + 1) + "階")) + (up ? "へ上がります" : "へ下ります"), 1800);
    return true;
  }
  function stairStep(x0, y0, cx, cy){   /* 階段の上での一歩：横の辺から離し、段の上にいる間は進める。出口は門だけ。進めない時は null */
    var s = ONST.s, p = segPush(cx, cy, s.seg), j = treadAt(s, p[0], p[1], ONST.i), mx = cx - x0, my = cy - y0, ml = Math.hypot(mx, my) || 1, q, g;
    if (j < 0){ q = [p[0] + mx / ml * 2, p[1] + my / ml * 2]; j = treadAt(s, q[0], q[1], ONST.i); if (j >= 0) p = q; }
    if (j < 0){ q = [p[0] - mx / ml * 2, p[1] - my / ml * 2]; j = treadAt(s, q[0], q[1], ONST.i); if (j >= 0) p = q; }
    if (j >= 0){ if (j !== ONST.i){ ONST.i = j; stairFloor(); } return p; }
    g = gateAt(s.gout, p[0], p[1]);
    if (ONST.i >= s.n - 1 && g[0] > -3 && g[0] < 260 && Math.abs(g[1]) <= s.gout.half){   /* 最上段の出口の辺を越えた */
      if (s.dn){ ONST = null; posSave(); return p; }   /* 上の階の床へ出る */
      var t = performance.now(); if (t - STSAY > 4000){ STSAY = t; say("ここから上へは行けません（上の階がまだありません）。", 2800); }
      return null;
    }
    g = gateAt(s.gin, p[0], p[1]);
    if (ONST.i <= 0 && g[0] > -3 && g[0] < 260 && Math.abs(g[1]) <= s.gin.half){   /* 1段目の入口の辺を越えた */
      if (!s.dn){ ONST = null; posSave(); return p; }   /* 下の階の床へ下りる */
      return null;
    }
    return null;
  }
  function stairTrack(w, x, y){   /* 印をタップして階段を歩いている間：今いる段を追い、決めた段で階を替える */
    var s = w.st.s, on = !!(ONST && ONST.s === s && ONST.M === MODEL), j = treadAt(s, x, y, on ? ONST.i : (w.st.up ? 0 : s.n - 1));
    if (j < 0){ if (on) ONST = null; return; }
    if (on && ONST.i === j) return;
    ONST = { s: s, i: j, M: MODEL, sw: on ? ONST.sw : 0 };
    if (stairFloor()){ w.st.s = ONST.s; stairTail(w); }
  }
  function stairStand(M, gx, gy, nx, ny){   /* 門の先で立つ所（壁から 300 離れた所。無ければ 200）と向き（前が 1.3m 空いていれば null＝進む向きのまま、詰まっていれば広い方） */
    var D = [600, 500, 400, 300, 220], k, x = 0, y = 0, r = null;
    for (k = 0; k < D.length && !r; k++){ x = gx + nx * D[k]; y = gy + ny * D[k]; r = roomAt(M, x, y); if (!(r && okPt(M, x, y, k < 3 ? 300 : 200))) r = null; }
    if (!r) return null;
    return { x: x, y: y, yaw: okSeg(M, x, y, x + nx * 1300, y + ny * 1300, 150) ? null : wideYaw(x, y, r) };
  }
  function stairTail(w){   /* 階を替えた後：終点を、新しい階で立てる所に直す。前が壁で詰まる時は、着く手前から広い方を向く（速さはそのまま） */
    var s = w.st.s, g = w.st.up ? s.gout : s.gin, n = w.pts.length, k, L0 = w.L, L = 0, cum = [0], q = stairStand(MODEL, g.x, g.y, g.nx, g.ny);
    if (n < 3) return;
    if (q) w.pts[n - 1] = [q.x, q.y]; else { w.pts.pop(); n--; }
    for (k = 1; k < n; k++){ L += Math.hypot(w.pts[k][0] - w.pts[k - 1][0], w.pts[k][1] - w.pts[k - 1][1]); cum.push(L); }
    if (!(L > 30) || !(L0 > 30)) return;
    var u = clamp((w.sNow || 0) / L, 0, 1);
    w.cum = cum; w.L = L; w.dur = w.dur * L / L0; w.t = u < .06818 ? Math.sqrt(.2112 * u) : u > .93182 ? 1 - Math.sqrt(.2112 * (1 - u)) : .06 + .88 * u;   /* 今いる所は変えずに、道の長さだけ替える */
    if (q && q.yaw !== null) w.yaw1 = q.yaw;
  }
  function stairWalk(mk){   /* 階段の印をタップ：印まで道すじで歩き、段の真ん中を通って上り（下り）切る */
    if (!fp || !MODEL || POSE || !mk || VIEW !== "eye") return false;
    var s = recOf(MODEL, mk.key); if (!s) return false;
    sheetShow(false);
    var up = !s.dn, g0 = up ? s.gin : s.gout, g1 = up ? s.gout : s.gin, x0 = fp.x / K, y0 = fp.z / K, pts = null, i, cum = [0], L = 0, k;
    stairKeep(x0, y0);
    if (ONST && ONST.s === s){ pts = [[x0, y0]]; for (i = ONST.i + (up ? 1 : -1); i >= 0 && i < s.n; i += up ? 1 : -1) pts.push(s.cen[i]); }   /* もう階段の上にいる時：今の段から続ける */
    else {
      ONST = null; pts = routeXY(x0, y0, mk.x, mk.y);
      if (!pts || !pts.length){ fp.x = mk.x * K; fp.z = mk.y * K; pts = [[mk.x, mk.y]]; } else pts = pts.slice();   /* 道すじが無い時は、印の所から */
      pts.push([g0.x + g0.nx * 30, g0.y + g0.ny * 30]);
      for (i = up ? 0 : s.n - 1; i >= 0 && i < s.n; i += up ? 1 : -1) pts.push(s.cen[i]);
    }
    pts.push([g1.x + g1.nx * 160, g1.y + g1.ny * 160]); pts.push([g1.x + g1.nx * 600, g1.y + g1.ny * 600]);
    for (k = 1; k < pts.length; k++){ L += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); cum.push(L); }
    if (L < 30) return false;
    TW = { pts: pts, cum: cum, L: L, t: 0, dur: clamp(L / 1250 + .5, 1.2, 16), yaw1: null, free: false, node: -1, st: { s: s, up: up ? 1 : 0 }, end: 0 };
    ringHide(); kick();
    return true;
  }
  function tryMove(dx, dy){
    if (!fp || !MODEL) return;
    var x = fp.x / K, y = fp.z / K, n, i, p, e;
    stairKeep(x, y);
    if (ONST){ dx *= .62; dy *= .62; }   /* 階段の上は、ゆっくり（Fable 699） */
    n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 60));
    for (i = 0; i < n; i++){
      if (ONST){ p = stairStep(x, y, x + dx / n, y + dy / n); if (!p) break; x = p[0]; y = p[1]; }
      else { p = push(x + dx / n, y + dy / n); if (SOTO.out) p = sotoClamp(p[0], p[1]); x = p[0]; y = p[1]; e = stairEnter(x, y); if (e){ ONST = e; stairFloor(); } }   /* CAD-1091：外では、塀の内側まで */
    }
    fp.x = x * K; fp.z = y * K;
  }
  /* 動いている間だけ回す（止まっている間は描かない） */
  function kick(){ if (!LOOP && V && V.open && R){ LT = 0; LOOP = requestAnimationFrame(loop); } }
  function loop(ts){
    LOOP = 0; if (!V || !V.open || !R){ LOOPACT = false; return; }
    var dt = LT ? Math.min(.05, Math.max(.001, (ts - LT) / 1000)) : .016, act = false, moved = false; LT = ts;
    if (POSE){ POSE.t += dt / POSE.dur; act = true; if (POSE.t >= 1){ var fin2 = POSE.done; POSE = null; if (fin2) fin2(); } }
    if (TW && fp){ stepWalk(dt); act = true; moved = true; }
    if (VIEW === "eye" && fp && MODEL && !TW && !POSE){
      if (JL && JL.id !== null){ act = true; if (JL.x || JL.y){ var cy = Math.cos(fp.yaw), sy = Math.sin(fp.yaw), f = -JL.y * 2.2 * dt, s = JL.x * 2.2 * dt; tryMove((sy * f + cy * s) / K, (-cy * f + sy * s) / K); moved = true; } }
      if (JR && JR.id !== null){ act = true; fp.yaw += JR.x * Math.abs(JR.x) * 2.5 * dt; fp.p = clamp(fp.p - JR.y * Math.abs(JR.y) * .6 * dt, -1.2, 1.2); moved = true; }   /* CAD-829：翔伍「向きの早さも上げて」→ 横は 1.26→2.5（いっぱいに倒して1秒で約140°）、上下は .35→.6。少し倒した時はゆっくりのまま（倒した量の2乗） */
      if (!fovUser && FOVT && Math.abs(fp.fov - FOVT) > .15){ fp.fov += (FOVT - fp.fov) * (1 - Math.pow(.004, dt)); act = true; }
    }
    if (moved) onMove();
    if (doorsStep(dt)) act = true;
    if (ringStep(dt)) act = true;
    if (peerStep869()) act = true;   /* CAD-869：相手が歩いている間も、こまを回す */
    if (folStep1068()){ act = true; onMove(); }   /* CAD-1068：画面を見せてもらっている間は、相手の目に合わせる */
    if (selStep910(dt)) act = true;   /* CAD-910：枠が縮んで収まる間 */
    LOOPACT = act; mv();
    if (act){ renderNow(); LOOP = requestAnimationFrame(loop); } else renderNow();
  }
  function onMove(){ sotoSync(); doorsAim(); var r = roomOfFp(); if (r && r !== fpRoom){ fpRoom = r; chips(); if (!fovUser) FOVT = fovFor(roomById(r)); } try { nlChk1151(); } catch(e){} mapDraw(); }   /* CAD-1151：夜は、入った部屋の器具に光を割り当て直す・外に出たら器具の光を止める */
  function arrive(i){
    if (!fp || !MODEL) return;
    hereNode = (typeof i === "number" && i >= 0) ? i : nodeNear();
    fp.yaw = ((fp.yaw + 3.141593) % 6.283185 + 6.283185) % 6.283185 - 3.141593;
    var r = roomOfFp(); if (r) fpRoom = r; fpPid = MODEL.pid;
    var rm = roomById(fpRoom); if (rm) fp.y = Math.min(EYE, rm.ch - 200) * K;
    if (!fovUser){ FOVT = fovFor(rm); if (!LOOP) fp.fov = FOVT; }
    sotoSync(); try { nlChk1151(); } catch(e){} footBuild(); doorsAim(); chips(); mapDraw(); posSave(); kick(); ask();   /* CAD-1151 */
  }
  function jumpTo(x, y, yaw, node){
    if (!fp || !MODEL) return;
    TW = null; ringHide(); fp.x = x * K; fp.z = y * K; if (typeof yaw === "number") fp.yaw = yaw; fp.p = -.08;
    if (!fovUser){ FOVT = fovFor(roomAt(MODEL, x, y)); fp.fov = FOVT; }
    if (VIEW !== "eye"){ VIEW = "eye"; ceilShow(true); labels(); lensSync(); }
    arrive(node);
  }
  function jumpRoom(id){ if (!MODEL || POSE) return; folStop1068("room"); TW = null; ringHide(); stand(id); if (!fp) return; if (VIEW !== "eye"){ VIEW = "eye"; ceilShow(true); labels(); lensSync(); } arrive(-1); }
  function goHome(){
    if (!MODEL || POSE) return;
    var e = MODEL.entry;
    if (e && fp) jumpTo(e.x, e.y, lookYaw(e.x, e.y, e.yaw), -1); else jumpRoom(null);
  }
  /* 見方の切り替え：目線 ⇄ 上から（天井を消して、斜め上から） */
  function setView(v, node){
    if (!R || !MODEL || !fp || POSE || (v !== "eye" && v !== "top")) return VIEW;
    if (v === VIEW){ if (v === "eye" && typeof node === "number" && node >= 0) walkTo(node); return VIEW; }
    place(); var from = { p: [cam.position.x, cam.position.y, cam.position.z], q: pose().q, fov: cam.fov };
    TW = null; ringHide(); sheetShow(false);
    setTimeout(lensSync, 0);
    if (v === "top"){ topFit(); if (SOTO.show) sotoTopPose(); posSave(true); VIEW = "top"; ceilShow(false); POSE = { a: from, t: 0, dur: .75, done: null }; if (SOTO.show) say("外壁の面を押して選びます。なぞると家を回せます。", 4200); else if (!topHint){ topHint = true; say("部屋をタップすると、そこへ降ります。なぞると回せます。家の外をタップすると、外に出ます。", 4800); } }
    else {
      var nd = (typeof node === "number" && node >= 0) ? NODES[node] : null;
      var r = roomAt(MODEL, nd ? nd.x : fp.x / K, nd ? nd.y : fp.z / K);
      if (nd){ fp.x = nd.x * K; fp.z = nd.y * K; if (r) fp.yaw = wideYaw(nd.x, nd.y, r); }
      if (SOTO.show && !nd && !(MODEL.fi > 0) && !sotoOutAt(fp.x / K, fp.z / K)){ var qs1091 = sotoSpot(); if (qs1091){ var cs1091 = push(qs1091.x, qs1091.y); fp.x = cs1091[0] * K; fp.z = cs1091[1] * K; fp.yaw = qs1091.yaw; r = null; } }   /* CAD-1091：外の工事の間は、外に立つ */
      fp.p = -.1; if (!fovUser){ FOVT = fovFor(r); fp.fov = FOVT; }
      VIEW = "eye"; POSE = { a: from, t: 0, dur: .85, done: function(){ ceilShow(true); arrive(nd ? node : -1); } };
    }
    sotoSync(); labels(); footBuild(); doorsAim(); mapDraw(); kick();
    return VIEW;
  }
