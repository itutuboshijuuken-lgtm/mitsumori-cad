  /* ===== 指で引っ張って決める（Fable 701。翔伍さんの指示 2026-11-27 夜〜11-28）=====
     立体の中で「場所」と「大きさ」を決める、ただ1つのやり方。記録は書かない（決まった数字を、頼んだ側へ返すだけ。保存は窓口の側）。
     ・RITTAI.rect＝新しい範囲（床・壁・天井の一部分）：① 起点の印（壁から・床からの寸法をずっと表示）→ 動かして［OK］ ② ななめに引っ張ると四角く広がる（横×縦を表示）→［OK］
     ・RITTAI.adjust＝置いてある物を動かす：物に印と寸法 → 引っ張る → ［OK］。その壁の面（床の物は床）の上だけを動く＝壁の裏へは行かない。別の壁へは、その壁をタップ（見えている面に付く）
     どちらも：［OK］は指を付けたまま別の指で押せる（指を離す時のずれを防ぐ）／数字を触ると数字で直せる／矢印（大きさは −＋）で 5mm ずつ／絵をなぞっても向きは変わらない（歩く・向きは棒で）。
     平面の座標 (p, q)：床・天井＝家の (x, y)／壁＝(壁に沿う u, 床からの高さ) */
  var SQ = null, SQSEQ = 0, SQC = "#2563B0", SQH = null;   /* SQH＝最後に知らせた「触った所」（壁の範囲を始める時、触った高さ・面をそのまま使う） */
  function sqF(v){ return Math.round(v).toLocaleString("ja-JP"); }
  function sqT(e){ return (e && e.timeStamp > 0) ? e.timeStamp : performance.now(); }   /* 指が動いた時刻（処理した時刻ではない。絵を描くのが遅い端末でも、タップ・離す直前の判定がずれない） */
  function sqGeo(room, ceil){   /* 部屋の壁の面（F）と、部屋のふちの芯の線（E＝壁の無い境の時に使う）。線分＝[ax, ay, bx, by, 部屋の側の向き nx, ny] */
    var F = [], E = [], bp = [], bq = [];
    MODEL.units.forEach(function(u){
      var d = u.d; if (u.kind !== "wall" || !d || d.ghost) return;
      if (ceil ? d.top < (room.ch || MODEL.ch) - 60 : d.z0 > 60) return;   /* 腰壁は天井の仕切りにならない／垂れ壁は床の仕切りにならない */
      [[1, d.sp], [-1, d.sm]].forEach(function(q){ arr(q[1]).forEach(function(g){
        if (g.room !== room.id) return;
        var t = q[0] * d.th / 2, ex = d.th / 2 + 2, s0 = g.q0 - ex, s1 = g.q1 + ex;   /* 角の柱の分だけ、面を両側へ延ばす */
        F.push([d.a[0] + d.ux * s0 - d.uy * t, d.a[1] + d.uy * s0 + d.ux * t, d.a[0] + d.ux * s1 - d.uy * t, d.a[1] + d.uy * s1 + d.ux * t, -d.uy * q[0], d.ux * q[0]]);
      }); });
    });
    [room.poly].concat(arr(room.holes)).forEach(function(P){
      for (var i = 0; i < P.length; i++){
        var a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey); if (!(l > 1)) continue;
        var nx = -ey / l, ny = ex / l, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        if (!inRoom(mx + nx * 20, my + ny * 20, room)){ nx = -nx; ny = -ny; }
        E.push([a[0], a[1], b[0], b[1], nx, ny]);
      }
    });
    F.concat(E).forEach(function(f){ bp.push(f[0], f[2]); bq.push(f[1], f[3]); });
    return { F: F, E: E, bp: uniq(bp), bq: uniq(bq) };
  }
  function sqCast(G, x, y, dx, dy){   /* (x, y) から (dx, dy) へ進んで、部屋を出る所までの長さ。[長さ, そこに壁があるか（1／0＝壁の無い境）] */
    function hit(L){
      var best = Infinity, i, f, ex, ey, den, t, s;
      for (i = 0; i < L.length; i++){
        f = L[i]; if (dx * f[4] + dy * f[5] > -1e-6) continue;   /* 部屋の中から外へ抜ける面だけ */
        ex = f[2] - f[0]; ey = f[3] - f[1]; den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
        t = ((f[0] - x) * ey - (f[1] - y) * ex) / den; s = ((f[0] - x) * dy - (f[1] - y) * dx) / den;
        if (t > -2 && s >= 0 && s <= 1 && t < best) best = t;
      }
      return best;
    }
    var a = hit(G.F), b = hit(G.E);
    return a <= b + 1 ? [Math.max(0, a), 1] : [Math.max(0, b), 0];
  }
  function sqLimF(G, p, q){ var w = sqCast(G, p, q, -1, 0), e = sqCast(G, p, q, 1, 0), n = sqCast(G, p, q, 0, -1), s = sqCast(G, p, q, 0, 1); return { p0: p - w[0], p1: p + e[0], q0: q - n[0], q1: q + s[0], wp0: w[1], wp1: e[1], wq0: n[1], wq1: s[1] }; }
  function sqLim(p, q){   /* その点から動ける範囲。rp0…＝壁の面そのもの／p0…＝物の大きさの分だけ内へ寄せた範囲（印＝物の基準の点が動ける範囲） */
    var o = SQ, b = o.box, L = o.G ? sqLimF(o.G, p, q) : b ? { p0: b.p0, p1: b.p1, q0: b.q0, q1: b.q1, wp0: 1, wp1: 1, wq0: 1, wq1: 1 } : { p0: -Infinity, p1: Infinity, q0: -Infinity, q1: Infinity, wp0: 0, wp1: 0, wq0: 0, wq1: 0 }, e = o.ext, m;
    L.rp0 = L.p0; L.rp1 = L.p1; L.rq0 = L.q0; L.rq1 = L.q1;
    L.p0 += e[0]; L.p1 -= e[1]; L.q0 += e[2]; L.q1 -= e[3];
    if (L.p0 > L.p1){ m = (L.p0 + L.p1) / 2; L.p0 = L.p1 = m; } if (L.q0 > L.q1){ m = (L.q0 + L.q1) / 2; L.q0 = L.q1 = m; }
    if (o.lockQ){ L.q0 = L.q1 = o.s[1]; }
    return L;
  }
  function sqSpan(a, b, fixed, axis){   /* axis 0＝p を a〜b に動かす間ずっと q の向きに動ける範囲／axis 1＝q を a〜b に動かす間の p の範囲（部屋の形の折れ目ごとに確かめる） */
    var lo = Math.min(a, b), hi = Math.max(a, b), xs = [a, b], B = !SQ.G ? [] : axis ? SQ.G.bq : SQ.G.bp, r0 = -Infinity, r1 = Infinity;
    B.forEach(function(v){ if (v > lo + 1 && v < hi - 1){ xs.push(v - 1); xs.push(v + 1); } });
    xs.forEach(function(v){ var L = axis ? sqLim(fixed, v) : sqLim(v, fixed); r0 = Math.max(r0, axis ? L.p0 : L.q0); r1 = Math.min(r1, axis ? L.p1 : L.q1); });
    return [r0, r1];
  }
  function sqSnap(v, lo, hi, guides, from, o0, o1){   /* 壁ぎわ・ほかの範囲のふちに吸い付く。そのほかは 5mm きざみ（from＝起点からの大きさ／null＝近い方の壁からの離れ。o0・o1＝芯で測る物の、ふちから芯まで） */
    var M = 60, i, g;
    if (!(hi > lo)) return lo;
    if (v - lo < M) return lo; if (hi - v < M) return hi;
    for (i = 0; i < guides.length; i++){ g = guides[i]; if (Math.abs(v - g) < M && g > lo + 1 && g < hi - 1) return g; }
    if (from !== null) return clamp(from + Math.round((v - from) / 5) * 5, lo, hi);
    if (!isFinite(lo) && !isFinite(hi)) return Math.round(v / 5) * 5;
    return clamp((isFinite(lo) && (v - lo <= hi - v)) ? lo - o0 + Math.round((v - lo + o0) / 5) * 5 : hi + o1 - Math.round((hi - v + o1) / 5) * 5, lo, hi);
  }
  function sqFit(tp, tq, ord){   /* 起点から (tp, tq) へ広げた四角を、部屋（壁の面）の中に収める。ord＝先に決める向き */
    var s = SQ.s, L = sqLim(s[0], s[1]), cp, cq, sp;
    if (!ord){
      cp = sqSnap(clamp(tp, L.p0, L.p1), L.p0, L.p1, SQ.gp, s[0], 0, 0); sp = sqSpan(s[0], cp, s[1], 0);
      cq = sqSnap(clamp(tq, sp[0], sp[1]), sp[0], sp[1], SQ.gq, s[1], 0, 0);
    } else {
      cq = sqSnap(clamp(tq, L.q0, L.q1), L.q0, L.q1, SQ.gq, s[1], 0, 0); sp = sqSpan(s[1], cq, s[0], 1);
      cp = sqSnap(clamp(tp, sp[0], sp[1]), sp[0], sp[1], SQ.gp, s[0], 0, 0);
    }
    return [cp, cq];
  }
  function sqMoveTo(tp, tq){   /* 指の先（平面の点）へ：印（起点・物）を動かす／引っ張る時は四角の角を動かす */
    var s = SQ.s, e = SQ.ext, cn = SQ.cen, L, np, nq, A, B;
    if (!fin(tp) || !fin(tq)) return;
    if (SQ.ph === "pt"){
      L = sqLim(s[0], s[1]); np = clamp(tp, Math.min(L.p0, s[0]), Math.max(L.p1, s[0])); L = sqLim(np, s[1]); nq = clamp(tq, Math.min(L.q0, s[1]), Math.max(L.q1, s[1]));
      var al72 = SQ.al && SQ.kind === "ceil" ? SQ.al : null;
      L = sqLim(np, nq); if (np >= L.p0 && np <= L.p1) np = sqSnap(np, L.p0, L.p1, al72 ? SQ.gp.concat(al72.x) : SQ.gp, null, cn[0] ? e[0] : 0, cn[0] ? e[1] : 0);
      L = sqLim(np, nq); if (nq >= L.q0 && nq <= L.q1) nq = sqSnap(nq, L.q0, L.q1, al72 ? SQ.gq.concat(al72.y) : SQ.gq, null, cn[1] ? e[2] : 0, cn[1] ? e[3] : 0);
      SQ.s = [np, nq]; SQ.c = [np, nq];
      if (al72){ var hk72 = (al72.x.indexOf(np) >= 0 ? "x" + np : "") + (al72.y.indexOf(nq) >= 0 ? "y" + nq : ""); if (hk72 && hk72 !== SQ.alHit){ try { if (window.SND1047 && SND1047.on()) SND1047.play("pita"); } catch(x){} } SQ.alHit = hk72; }   /* CAD-1172：通りにそろったら「ピタッ」 */
    } else {
      A = sqFit(tp, tq, 0); B = sqFit(tp, tq, 1);
      SQ.c = Math.hypot(A[0] - tp, A[1] - tq) <= Math.hypot(B[0] - tp, B[1] - tq) ? A : B;
    }
  }
  function sqPick(cx, cy){   /* 画面の点 → 平面の点 (p, q)。far＝平面に当たらない（水平線より上など）ので、その向きのうんと遠く */
    if (!SQ || !R || !fp || !V) return null;
    var rc = V.cvs.getBoundingClientRect(); if (!(rc.width > 0) || !(rc.height > 0)) return null;
    place(); cam.updateMatrixWorld(true);
    var ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2((cx - rc.left) / rc.width * 2 - 1, -((cy - rc.top) / rc.height * 2 - 1)), cam);
    var O = [ray.ray.origin.x / K, ray.ray.origin.z / K, ray.ray.origin.y / K], D = [ray.ray.direction.x, ray.ray.direction.z, ray.ray.direction.y], F = SQ.fr;
    var den = D[0] * F.n[0] + D[1] * F.n[1] + D[2] * F.n[2], num = (F.o[0] - O[0]) * F.n[0] + (F.o[1] - O[1]) * F.n[1] + (F.o[2] - O[2]) * F.n[2], t = Math.abs(den) > 1e-6 ? num / den : -1, far = 0, P, hl;
    if (!(t > 0)){
      if (SQ.kind === "wall") return null;
      hl = Math.hypot(D[0], D[1]); if (!(hl > 1e-6)) return null;
      P = [O[0] + D[0] / hl * 1e5, O[1] + D[1] / hl * 1e5, F.o[2]]; far = 1;
    } else { t = Math.min(t, 8e4); P = [O[0] + D[0] * t, O[1] + D[1] * t, O[2] + D[2] * t]; }
    var v = [P[0] - F.o[0], P[1] - F.o[1], P[2] - F.o[2]];
    return { p: v[0] * F.e1[0] + v[1] * F.e1[1] + v[2] * F.e1[2], q: v[0] * F.e2[0] + v[1] * F.e2[1] + v[2] * F.e2[2], far: far };
  }
  function sqAxes(){   /* 画面の右と奥が、家のどの向きか（mm の単位ベクトル） */
    var fx, fy; if (VIEW === "top" && TV){ fx = -Math.sin(TV.yaw); fy = -Math.cos(TV.yaw); } else { fx = Math.sin(fp.yaw); fy = -Math.cos(fp.yaw); }
    return { fx: fx, fy: fy, rx: -fy, ry: fx };
  }
  function sqScr(axis){   /* その軸が、画面でどう見えるか。hz＝左右の向き（でなければ 奥・手前／上・下）、ss＝軸の＋が 右（奥・上）なら +1 */
    var a = sqAxes(), F = SQ.fr, e = axis ? F.e2 : F.e1, r, f;
    if (SQ.kind === "wall") return axis ? { hz: false, ss: 1 } : { hz: true, ss: (a.rx * e[0] + a.ry * e[1]) >= 0 ? 1 : -1 };
    r = e[0] * a.rx + e[1] * a.ry; f = e[0] * a.fx + e[1] * a.fy;
    return (axis ? Math.abs(r) > Math.abs(f) : Math.abs(r) >= Math.abs(f)) ? { hz: true, ss: r >= 0 ? 1 : -1 } : { hz: false, ss: f >= 0 ? 1 : -1 };
  }
  function sqDims(){   /* 今の数字の札（2つ。左右の向きが先）。印を動かす時＝壁から（床から）の離れ／引っ張る時＝横と奥行（高さ）。{ label, v, axis, side, pos, hz, ss } */
    var s = SQ.s, c = SQ.c, e = SQ.ext, cn = SQ.cen, L = sqLim(s[0], s[1]), out = [], ax, sc, lo, hi, e0, e1, d0, d1, sd, wl, nm;
    for (ax = 0; ax < 2; ax++){
      sc = sqScr(ax);
      if (SQ.ph === "sz"){ out.push({ label: SQ.kind === "wall" ? (ax ? "高さ" : "横") : (sc.hz ? "横" : "奥行"), v: Math.abs(c[ax] - s[ax]), axis: ax, pos: 0, hz: sc.hz, ss: sc.ss }); continue; }
      lo = ax ? L.rq0 : L.rp0; hi = ax ? L.rq1 : L.rp1; e0 = cn[ax] ? 0 : e[ax * 2]; e1 = cn[ax] ? 0 : e[ax * 2 + 1];
      if (!isFinite(lo) || !isFinite(hi)){ out.push({ label: ax ? "南北" : "東西", v: s[ax], axis: ax, side: 0, pos: 1, abs: 1, hz: sc.hz, ss: sc.ss }); continue; }
      d0 = (s[ax] - e0) - lo; d1 = hi - (s[ax] + e1); sd = (SQ.kind === "wall" && ax) ? 0 : (d0 <= d1 ? 0 : 1); wl = ax ? (sd ? L.wq1 : L.wq0) : (sd ? L.wp1 : L.wp0);
      if (SQ.kind === "wall") nm = ax ? (SQ.lv ? "FLから" : "床から") : (((sd ? 1 : -1) * sc.ss > 0) ? "右" : "左") + "の端から";
      else nm = (sc.hz ? (((sd ? 1 : -1) * sc.ss > 0) ? "右" : "左") : (((sd ? 1 : -1) * sc.ss > 0) ? "奥" : "手前")) + "の" + (wl ? "壁" : "境") + "から";
      out.push({ label: nm, v: Math.max(0, sd ? d1 : d0), axis: ax, side: sd, pos: 1, hz: sc.hz, ss: sc.ss, lo: lo, hi: hi, e0: e0, e1: e1 });
    }
    return (out[1].hz && !out[0].hz) ? [out[1], out[0]] : out;
  }
  function sqOkSize(){ return !!SQ && SQ.ph === "sz" && Math.abs(SQ.c[0] - SQ.s[0]) >= SQ.min - .5 && Math.abs(SQ.c[1] - SQ.s[1]) >= SQ.min - .5; }
  function sqBandDraw(){   /* 下の帯（説明・数字の札・OK）。帯の高さは途中で変えない（引っ張っている間に、立体の絵が動かないように） */
    if (!SQ || !SQ.band) return;
    var B = SQ.band, dm = sqDims(), nm = SQ.name ? SQ.name : "", pad = typeof window.openPad === "function", ok = SQ.ph === "pt" || sqOkSize(), tip = "OK は、指を付けたまま別の指で押せます";
    if (SQ.mode === "move"){
      B.tx.textContent = (nm ? nm + "を動かします。" : "動かします。") + "指で引っ張る・矢印・数字 →［OK］";
      B.sub.textContent = SQ.stay ? "ドア・窓は、同じ壁の上を動かします" : SQ.kind === "wall" ? "別の壁へ移す時は、その壁をタップ（見えている面に付きます）" : SQ.kind === "ceil" ? "別の部屋へ移す時は、その天井をタップ" : "別の部屋へ移す時は、その床をタップ";
    } else if (SQ.ph === "pt"){
      B.tx.textContent = (nm ? nm + "：" : "") + "① はじめの角（起点）を決めます。印を指で動かして［OK］";
      B.sub.textContent = tip;
    } else {
      B.tx.textContent = SQ.edit ? (nm ? nm + "の大きさ：" : "大きさ：") + "角を指で引っ張って直します →［OK］" : (nm ? nm + "：" : "") + "② ななめに引っ張って下さい。四角く広がります →［OK］";
      B.sub.textContent = ok ? tip : "もう少し大きく（" + sqF(SQ.min) + "mm 以上）";
    }
    [B.ca, B.cb].forEach(function(c, i){
      var it = dm[i]; c.lab.textContent = it.label; c.num.textContent = sqF(it.v);
      c.l.textContent = it.pos ? (it.hz ? "◀" : "▼") : "−"; c.r.textContent = it.pos ? (it.hz ? "▶" : "▲") : "＋";
      c.l.style.visibility = c.r.style.visibility = (it.abs || (SQ.lockQ && it.axis === 1)) ? "hidden" : "visible";
      c.mid.style.textDecoration = "none"; c.num.style.textDecoration = (pad && !it.abs && !(SQ.lockQ && it.axis === 1)) ? "underline" : "none";
    });
    B.back.style.visibility = (SQ.mode === "rect" && SQ.ph === "sz") ? "visible" : "hidden";
    B.ok.style.opacity = ok ? "1" : ".45";
    /* CAD-942（L4・翔伍の実機テスト）：段が変わった時に3秒の案内。説明に下線、OK は青でゆっくり点滅（押せる時だけ） */
    if (SQ.mode === "rect"){
      if (SQ.g942 !== SQ.ph){ SQ.g942 = SQ.ph; if (!SQ.edit) say(SQ.ph === "pt" ? "まず起点を決めて［OK］を押してください" : "青い丸を指で引っぱって下さい", 3000, true); }
      if (B.tx.style.textDecoration !== "underline"){ B.tx.style.textDecoration = "underline"; B.tx.style.textUnderlineOffset = "3px"; }
      var bl = ok ? "ok942 1.6s ease-in-out infinite" : ""; if (B.ok.style.animation !== bl) B.ok.style.animation = bl;
    }
  }
  function sqBand(){
    if (!document.getElementById("ok942css")){ var cs = document.createElement("style"); cs.id = "ok942css"; cs.textContent = "@keyframes ok942{0%,100%{filter:none;outline:0 solid rgba(37,99,176,0)}50%{filter:brightness(1.45);outline:5px solid rgba(37,99,176,.32)}}"; document.head.appendChild(cs); }   /* CAD-942：OK の点滅 */
    var b = el("div", "display:flex;flex-direction:column;gap:6px;padding:0 0 6px;touch-action:none"), r1 = el("div", "display:flex;gap:6px;align-items:center"), r2 = el("div", "display:flex;gap:6px;align-items:stretch");
    var tw = el("div", "flex:1 1 auto;min-width:0;min-height:52px;display:flex;flex-direction:column;justify-content:center"), tx = el("div", "font-size:13px;font-weight:800;line-height:1.3;color:var(--ink,#18202A)"), sub = el("div", "font-size:11px;font-weight:700;line-height:1.3;color:var(--sub,#5B6673)");
    var bx = el("button", BTN + ";padding:0 12px;font-size:13px", "やめる"), bb = el("button", BTN + ";padding:0 8px;font-size:12px;visibility:hidden", "起点から"), ok = el("button", BTN + ";flex:0 0 84px;min-height:54px;font-size:18px;font-weight:800;background:" + SQC + ";color:#fff;border-color:" + SQC + ";touch-action:none", "OK");
    var SB = "flex:0 0 32px;min-width:0;padding:0;border:0;background:rgba(37,99,176,.10);color:" + SQC + ";font:inherit;font-size:15px;font-weight:800;touch-action:none", tm = 0;
    function stop(){ clearInterval(tm); clearTimeout(tm); tm = 0; }
    function chip(i){
      var c = el("div", "flex:1 1 0;min-width:0;min-height:54px;display:flex;align-items:stretch;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:var(--panel,#fff);overflow:hidden");
      var l = el("button", SB), r = el("button", SB), mid = el("button", "flex:1 1 0;min-width:0;padding:2px 2px;border:0;background:transparent;color:var(--ink,#18202A);font:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;white-space:nowrap");
      var lab = el("span", "font-size:11px;font-weight:700;color:var(--sub,#5B6673);line-height:1.2"), num = el("b", "font-size:18px;font-weight:800;line-height:1.2");
      mid.appendChild(lab); mid.appendChild(num); [l, mid, r].forEach(function(q){ q.type = "button"; c.appendChild(q); });
      mid.onclick = function(){ sqPad(i); };
      [[l, -1], [r, 1]].forEach(function(q){   /* 矢印（−＋）：押すたびに 5mm。押したままで続けて動く */
        q[0].addEventListener("pointerdown", function(e){ e.preventDefault(); e.stopPropagation(); stop(); sqNudge(i, q[1]); tm = setTimeout(function(){ tm = setInterval(function(){ if (!SQ){ stop(); return; } sqNudge(i, q[1]); }, 90); }, 380); });
        ["pointerup", "pointercancel", "pointerleave"].forEach(function(n){ q[0].addEventListener(n, stop); });
      });
      return { node: c, l: l, r: r, mid: mid, lab: lab, num: num };
    }
    var ca = chip(0), cb = chip(1);
    b.id = "rittaiRect"; ok.id = "rittaiRectOk"; bx.id = "rittaiRectX"; bb.id = "rittaiRectBack"; ca.node.id = "rittaiRectA"; cb.node.id = "rittaiRectB";
    [bx, bb, ok].forEach(function(q){ q.type = "button"; });
    bx.onclick = function(){ stop(); sqEnd("cancel"); };
    bb.onclick = function(){ if (SQ && SQ.mode === "rect" && SQ.ph === "sz" && SQ.ptr === null){ SQ.ph = "pt"; SQ.c = [SQ.s[0], SQ.s[1]]; sqBandDraw(); ask(); } };
    ok.addEventListener("pointerdown", function(e){ e.preventDefault(); e.stopPropagation(); stop(); sqOk(); });   /* 押した瞬間に決める（指を付けたまま、別の指で押せる） */
    tw.appendChild(tx); tw.appendChild(sub); r1.appendChild(tw); r1.appendChild(bb); r1.appendChild(bx); r2.appendChild(ca.node); r2.appendChild(cb.node); r2.appendChild(ok); b.appendChild(r1); b.appendChild(r2);
    return { node: b, tx: tx, sub: sub, ca: ca, cb: cb, back: bb, ok: ok, stop: stop };
  }
  function sqPad(i){   /* 数字の札を触った：数字で直す（アプリのテンキーがある時だけ） */
    if (!SQ || typeof window.openPad !== "function" || SQ.ptr !== null) return;
    var id = SQ.id, it = sqDims()[i]; if (!it || it.abs || (SQ.lockQ && it.axis === 1)) return;
    try { window.openPad({ title: it.label + "（mm）", unit: "mm", value: Math.round(it.v), done: function(v){ if (!SQ || SQ.id !== id || v == null || !(v >= 0)) return; sqNum(sqDims()[i], Math.round(v), false); } }); } catch(e){ warn("数字の入力を開けませんでした", e); }
  }
  function sqNum(it, v, quiet){   /* 数字で直す：印＝その壁からの離れ／引っ張る時＝大きさ（今の向きのまま）。部屋からはみ出す時は、収まる所まで */
    var s = SQ.s, c = SQ.c, a = it.axis, L, lo, hi, w, sg, sp, nv, got;
    if (!it || it.abs) return;
    if (it.pos){
      nv = it.side ? it.hi - v - it.e1 : it.lo + v + it.e0; L = sqLim(s[0], s[1]); lo = Math.min(a ? L.q0 : L.p0, s[a]); hi = Math.max(a ? L.q1 : L.p1, s[a]); nv = clamp(nv, lo, hi);
      if (a) SQ.s = [s[0], nv]; else SQ.s = [nv, s[1]];
      SQ.c = [SQ.s[0], SQ.s[1]]; got = it.side ? it.hi - nv - it.e1 : nv - it.lo - it.e0;
      if (!quiet && Math.abs(got - v) > .5) say("ここまでです（" + sqF(got) + "）。", 2400);
    } else {
      L = sqLim(s[0], s[1]); w = c[a] - s[a]; lo = a ? L.q0 : L.p0; hi = a ? L.q1 : L.p1; sg = Math.abs(w) > .5 ? (w > 0 ? 1 : -1) : ((hi - s[a]) >= (s[a] - lo) ? 1 : -1);
      sp = a ? sqSpan(s[0], c[0], s[1], 0) : sqSpan(s[1], c[1], s[0], 1);
      nv = clamp(s[a] + sg * v, sp[0], sp[1]);
      if (a) SQ.c = [c[0], nv]; else SQ.c = [nv, c[1]];
      if (!quiet && Math.abs(Math.abs(nv - s[a]) - v) > .5) say("部屋に収まる大きさにしました（" + sqF(Math.abs(nv - s[a])) + "）。", 2600);
    }
    sqBandDraw(); ask();
  }
  function sqNudge(i, dir){   /* 矢印：画面の向きへ 5mm（数字は 5 の倍数にそろう）。大きさの札は −＋ */
    if (!SQ || SQ.ptr !== null) return;
    var it = sqDims()[i], dv; if (!it || it.abs || (SQ.lockQ && it.axis === 1)) return;
    dv = it.pos ? (it.side ? -1 : 1) * dir * it.ss * 5 : dir * 5;
    sqNum(it, Math.max(0, Math.round((it.v + dv) / 5) * 5), true);
  }
  function sqOk(){   /* ［OK］：①→② へ／②・動かす → 決まり。指が付いたままなら、その指でそのまま引っ張れる */
    if (!SQ) return;
    if (SQ.mode === "move"){ sqEnd("ok", sqResultMove()); return; }
    if (SQ.ph === "pt"){
      SQ.ph = "sz"; SQ.c = [SQ.s[0], SQ.s[1]];
      if (SQ.ptr !== null && SQ.dn){ SQ.dn.g = sqPick(SQ.dn.lx, SQ.dn.ly); SQ.dn.base = [SQ.s[0], SQ.s[1]]; SQ.dn.far = Math.max(SQ.dn.far, 10); SQ.dn.hist = []; }
      sqBandDraw(); ask(); return;
    }
    if (!sqOkSize()){ say("もう少し大きく引っ張って下さい（" + sqF(SQ.min) + "mm 以上）。", 2600); return; }
    sqEnd("ok", sqResult());
  }
  function sqCut(lo, hi, cov){   /* 線分 lo〜hi から、おおわれた区間 cov を引いた残り */
    var out = [], at = lo; cov.sort(function(a, b){ return a[0] - b[0]; });
    cov.forEach(function(c){ if (c[1] <= at) return; if (c[0] > at + .5) out.push([at, Math.min(c[0], hi)]); at = Math.max(at, c[1]); });
    if (hi > at + .5) out.push([at, hi]);
    return out.filter(function(o){ return o[1] - o[0] >= 30; });
  }
  function sqResult(){   /* 決まった四角。open＝仕切りの無い所で終わる辺（見切りを聞く所）、same＝同じ材でつながる今の範囲（1つにまとめる相手） */
    var s = SQ.s, c = SQ.c, p0 = Math.min(s[0], c[0]), p1 = Math.max(s[0], c[0]), q0 = Math.min(s[1], c[1]), q1 = Math.max(s[1], c[1]), Rd = Math.round, o, open = [], same = [], TOL = 15, tot = 0;
    var others = [];   /* 今ある一部分の範囲 [p0, q0, p1, q1, 種類, 名札] */
    MODEL.units.forEach(function(u){
      var d = u.d; if (u.kind !== "thing" || !d || d.state === "remove" || u.key === SQ.skip) return;
      if (SQ.kind === "wall"){ if (d.list === "fx" && (d.shape === "area" || d.shape === "wall") && d.a === SQ.wd.a && d.side === SQ.side && fin(d.u) && d.len > 0 && d.hgt > 0) others.push([d.u, d.z || 0, d.u + d.len, (d.z || 0) + d.hgt, d.k, d.id]); }
      else if (SQ.kind === "floor" && d.list === "tatami" && [d.x0, d.y0, d.x1, d.y1].every(fin)) others.push([Math.min(d.x0, d.x1), Math.min(d.y0, d.y1), Math.max(d.x0, d.x1), Math.max(d.y0, d.y1), d.k, d.id]);
    });
    var sm = SQ.fk ? others.filter(function(r){ return r[4] === SQ.fk && r[0] < p1 + TOL && r[2] > p0 - TOL && r[1] < q1 + TOL && r[3] > q0 - TOL; }) : [];
    sm.forEach(function(r){ same.push(r[5]); });
    function edge(name, horiz, fixed, lo, hi, outN){   /* 四角の1辺：壁の面・同じ材の範囲に接している所を引いた残りが open */
      var cov = [], B = SQ.box;
      if (SQ.G) SQ.G.F.forEach(function(f){
        var par = horiz ? Math.abs(f[1] - f[3]) < 1 : Math.abs(f[0] - f[2]) < 1; if (!par) return;
        if (Math.abs((horiz ? f[1] : f[0]) - fixed) > TOL) return;
        cov.push(horiz ? [Math.min(f[0], f[2]), Math.max(f[0], f[2])] : [Math.min(f[1], f[3]), Math.max(f[1], f[3])]);
      });
      else if (B){ if (Math.abs(fixed - (horiz ? (outN < 0 ? B.q0 : B.q1) : (outN < 0 ? B.p0 : B.p1))) <= TOL) cov.push([-1e9, 1e9]); }   /* 壁：床・天井・壁の端 */
      sm.forEach(function(r){ var a0 = horiz ? r[1] : r[0], a1 = horiz ? r[3] : r[2]; if (fixed >= a0 - TOL && fixed <= a1 + TOL) cov.push(horiz ? [r[0], r[2]] : [r[1], r[3]]); });
      sqCut(lo, hi, cov).forEach(function(g){ var len = Rd(g[1] - g[0]); tot += len; open.push(SQ.kind === "wall" ? { side: name, u0: Rd(horiz ? g[0] : fixed), z0: Rd(horiz ? fixed : g[0]), u1: Rd(horiz ? g[1] : fixed), z1: Rd(horiz ? fixed : g[1]), len: len } : { side: name, x0: Rd(horiz ? g[0] : fixed), y0: Rd(horiz ? fixed : g[0]), x1: Rd(horiz ? g[1] : fixed), y1: Rd(horiz ? fixed : g[1]), len: len }); });
    }
    if (SQ.kind === "wall"){
      edge("bottom", true, q0, p0, p1, -1); edge("top", true, q1, p0, p1, 1); edge("left", false, p0, q0, q1, -1); edge("right", false, p1, q0, q1, 1);
      o = { kind: "wall", wall: SQ.wall, side: SQ.side, room: SQ.room, u0: Rd(p0), u1: Rd(p1), z0: Rd(q0), z1: Rd(q1), w: Rd(p1 - p0), h: Rd(q1 - q0), lv: SQ.lv, top: Rd(SQ.box.q1), end0: Rd(SQ.box.p0), end1: Rd(SQ.box.p1) };
    } else {
      edge("n", true, q0, p0, p1, -1); edge("s", true, q1, p0, p1, 1); edge("w", false, p0, q0, q1, -1); edge("e", false, p1, q0, q1, 1);
      o = { kind: SQ.kind, room: SQ.room, x0: Rd(p0), y0: Rd(q0), x1: Rd(p1), y1: Rd(q1), w: Rd(p1 - p0), d: Rd(q1 - q0), lv: SQ.lv, base: SQ.base };
    }
    if (SQ.edit) o.edit = { list: SQ.edit.list, id: SQ.edit.id };   /* 今ある範囲を直した時：どの記録か */
    o.fk = SQ.fk; o.name = SQ.name; o.open = open; o.openLen = tot; o.same = same; o.sameBase = !!(SQ.fk && SQ.base && SQ.fk === SQ.base);
    if (o.sameBase){ o.open = []; o.openLen = 0; }   /* まわりの床と同じ材：見切りは要らない */
    return o;
  }
  function sqResultMove(){   /* 動かした先。触った所の知らせ（RITTAI.touch の hit）と同じ形＋ずれた分（du・dz／dx・dy） */
    var o = SQ, m = o.mv, Rd = Math.round, F = o.fr, same = o.pkey === m.pkey, r;
    if (o.kind === "wall"){
      r = { kind: "wall", wall: o.wall, side: o.side, room: o.room, u: Rd(o.s[0]), z: Rd(o.s[1]), zf: Rd(o.s[1] - o.lv), lv: o.lv, x: Rd(F.o[0] + F.e1[0] * o.s[0]), y: Rd(F.o[1] + F.e1[1] * o.s[0]) };
      r.du = same ? Rd(o.s[0] - m.s[0]) : null; r.dz = Rd(o.s[1] - m.s[1]);
    } else {
      r = { kind: o.kind, room: o.room, x: Rd(o.s[0]), y: Rd(o.s[1]), lv: o.lv, dx: Rd(o.s[0] - m.s[0]), dy: Rd(o.s[1] - m.s[1]) };
    }
    r.list = m.list; r.id = m.id; r.name = o.name; r.samePlace = same; r.moved = !same || Math.abs(o.s[0] - m.s[0]) > .5 || Math.abs(o.s[1] - m.s[1]) > .5; r.fi = MODEL.fi || 0; r.floor = r.fi; r.view = VIEW;
    return r;
  }
  function sqDraw(){   /* 印・寸法の線・四角（立体の絵の上に重ねる線。毎コマ、今の見え方に合わせる） */
    if (!SQ || !SQ.svg || !R || !cam) return;
    var W = V.mid.clientWidth, H = V.mid.clientHeight, s = SQ.s, c = SQ.c, e = SQ.ext, F = SQ.fr, h = "", labs = [], NZ = -(cam.near * 1.05), i, m = SQ.mv;
    var LPP911 = []; SQ.lpp = LPP911;   /* CAD-911：虫眼鏡に写す線の控え（画面の点） */
    if (!(W > 0) || !(H > 0)) return;
    if (m && m.obj){   /* 動かす物そのものを、指に付いて動かす（同じ面の上にいる間。記録は変えない＝終わる時に必ず元へ戻す） */
      var on = SQ.pkey === m.pkey, dp = on ? s[0] - m.s[0] : 0, dq = on ? s[1] - m.s[1] : 0;
      m.obj.position.set(m.pos[0] + (F.e1[0] * dp + F.e2[0] * dq) * K, m.pos[1] + (F.e1[2] * dp + F.e2[2] * dq) * K, m.pos[2] + (F.e1[1] * dp + F.e2[1] * dq) * K);
      if (SQ.pv !== dp + "," + dq){ SQ.pv = dp + "," + dq; if (!SQ.rr){ SQ.rr = 1; requestAnimationFrame(function(){ if (SQ) SQ.rr = 0; ask(); }); } }
    }
    SQ.svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    function v3(p, q){ return new T.Vector3((F.o[0] + F.e1[0] * p + F.e2[0] * q) * K, (F.o[2] + F.e1[2] * p + F.e2[2] * q) * K, (F.o[1] + F.e1[1] * p + F.e2[1] * q) * K).applyMatrix4(cam.matrixWorldInverse); }
    function sc(v){ var w = v.clone().applyMatrix4(cam.projectionMatrix); return [(w.x + 1) / 2 * W, (1 - w.y) / 2 * H]; }
    function clip(vs, closed){   /* 目の後ろへ回る所は切る */
      var out = [], n = vs.length, mm = closed ? n : n - 1, k, a, b, t;
      for (k = 0; k < mm; k++){ a = vs[k]; b = vs[(k + 1) % n]; if (a.z <= NZ) out.push(a); if ((a.z <= NZ) !== (b.z <= NZ)){ t = (NZ - a.z) / (b.z - a.z); out.push(new T.Vector3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, NZ)); } }
      if (!closed && n && vs[n - 1].z <= NZ) out.push(vs[n - 1]);
      return out;
    }
    function path(pts, closed){ var vs = clip(pts.map(function(a){ return v3(a[0], a[1]); }), closed); return vs.length < 2 ? null : vs.map(sc); }
    function dOf(ps, closed){ return ps.map(function(a, k){ return (k ? "L" : "M") + a[0].toFixed(1) + " " + a[1].toFixed(1); }).join("") + (closed ? "Z" : ""); }
    function line(a, b, dash){ var ps = path([a, b], false); if (!ps) return null; LPP911.push([0, ps, dash ? 1 : 0]); var dd = dOf(ps, false); h += '<path d="' + dd + '" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/><path d="' + dd + '" fill="none" stroke="' + SQC + '" stroke-width="2.4" stroke-linecap="round"' + (dash ? ' stroke-dasharray="7 5"' : "") + "/>"; return [(ps[0][0] + ps[1][0]) / 2, (ps[0][1] + ps[1][1]) / 2]; }
    function pt(a){ var v = v3(a[0], a[1]); return v.z <= NZ ? sc(v) : null; }
    function quad(a, b, fill){ var poly = path([a, [b[0], a[1]], b, [a[0], b[1]]], true); if (poly && poly.length >= 3 && fill) LPP911.push([1, poly, +fill]); if (poly && poly.length >= 3 && fill) h += '<path d="' + dOf(poly, true) + '" fill="' + SQC + '" fill-opacity="' + fill + '" stroke="none"/>'; line(a, [b[0], a[1]]); line(a, [a[0], b[1]]); return [line([a[0], b[1]], b), line([b[0], a[1]], b)]; }
    if (SQ.ph === "pt"){
      if (e[0] + e[1] > 1 || e[2] + e[3] > 1) quad([s[0] - e[0], s[1] - e[2]], [s[0] + e[1], s[1] + e[3]], ".14");   /* 動かす物の外形 */
      if (SQ.al && SQ.kind === "ceil"){ var LA72 = sqLim(s[0], s[1]);   /* CAD-1172：ほかの照明とそろった通り（部屋の端から端まで、細い点線） */
        if (SQ.al.x.indexOf(s[0]) >= 0 && isFinite(LA72.q0) && isFinite(LA72.q1)) line([s[0], LA72.q0 - e[2]], [s[0], LA72.q1 + e[3]], true);
        if (SQ.al.y.indexOf(s[1]) >= 0 && isFinite(LA72.p0) && isFinite(LA72.p1)) line([LA72.p0 - e[0], s[1]], [LA72.p1 + e[1], s[1]], true); }
      sqDims().forEach(function(it){
        if (it.abs) return;
        var from = it.axis ? [s[0], it.side ? s[1] + it.e1 : s[1] - it.e0] : [it.side ? s[0] + it.e1 : s[0] - it.e0, s[1]], to = it.axis ? [s[0], it.side ? it.hi : it.lo] : [it.side ? it.hi : it.lo, s[1]], mp = line(from, to, true);
        if (mp && it.v >= .5) labs.push({ x: mp[0], y: mp[1], t: sqF(it.v), k: "d" + it.axis });   /* 壁ぎわ（0）の時は、印の上に数字を重ねない（下の札に 0 と出る） */
      });
    } else if (Math.abs(c[0] - s[0]) > .5 || Math.abs(c[1] - s[1]) > .5){
      var ms = quad(s, c, ".22"), pc = pt(c);
      if (ms[0] && Math.abs(c[0] - s[0]) > .5) labs.push({ x: ms[0][0], y: ms[0][1], t: sqF(Math.abs(c[0] - s[0])), k: "d0" });
      if (ms[1] && Math.abs(c[1] - s[1]) > .5) labs.push({ x: ms[1][0], y: ms[1][1], t: sqF(Math.abs(c[1] - s[1])), k: "d1" });
      [[s[0], c[1]], [c[0], s[1]]].forEach(function(q){ var pq = pt(q); if (pq) h += '<circle cx="' + pq[0].toFixed(1) + '" cy="' + pq[1].toFixed(1) + '" r="5" fill="#fff" stroke="' + SQC + '" stroke-width="2.2"/>'; });   /* ほかの角も、つかんで直せる */
      if (pc) h += '<circle cx="' + pc[0].toFixed(1) + '" cy="' + pc[1].toFixed(1) + '" r="7" fill="' + SQC + '" stroke="#fff" stroke-width="2.5"/>';
    }
    var ps0 = pt(s);
    if (ps0){   /* 印（起点・物の基準の点） */
      LPP911.push([2, [ps0[0], ps0[1]]]);
      var X = ps0[0].toFixed(1), Y = ps0[1].toFixed(1), x0 = ps0[0], y0 = ps0[1], cr = "M" + (x0 - 20).toFixed(1) + " " + Y + "H" + (x0 + 20).toFixed(1) + "M" + X + " " + (y0 - 20).toFixed(1) + "V" + (y0 + 20).toFixed(1);
      h += '<circle cx="' + X + '" cy="' + Y + '" r="13" fill="none" stroke="#fff" stroke-width="6" opacity=".9"/><circle cx="' + X + '" cy="' + Y + '" r="13" fill="' + SQC + '" fill-opacity=".18" stroke="' + SQC + '" stroke-width="3"/>';
      h += '<path d="' + cr + '" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/><path d="' + cr + '" stroke="' + SQC + '" stroke-width="2.2" stroke-linecap="round"/>';
      if (SQ.mode === "rect" && SQ.ph === "pt") labs.unshift({ x: x0, y: y0 - 30, t: "起点", k: "s", sm: 1 });
      labs.unshift({ x: x0, y: y0, t: "", k: "m", gh: 1 });   /* 印の場所（見えない札）：数字の札は、ここを避けて置く */
    }
    /* 数字の札：画面の中に収め、重なる時はずらす（文字が重ならない・切れない） */
    labs.forEach(function(a){ if (a.gh){ a.w = 30; a.h = 30; return; } a.w = a.sm ? 40 : Math.max(34, a.t.length * 9.6 + 14); a.h = a.sm ? 18 : 22; a.x = clamp(a.x, a.w / 2 + 3, W - a.w / 2 - 3); a.y = clamp(a.y, a.h / 2 + 3, H - a.h / 2 - 3); });
    for (i = 1; i < labs.length; i++){ for (var j = 0, guard = 0; j < i && guard < 12; j++){ var A = labs[j], Bq = labs[i]; if (Math.abs(A.x - Bq.x) < (A.w + Bq.w) / 2 + 2 && Math.abs(A.y - Bq.y) < (A.h + Bq.h) / 2 + 2){ Bq.y = A.y + (A.h + Bq.h) / 2 + 3; if (Bq.y > H - Bq.h / 2 - 3) Bq.y = A.y - (A.h + Bq.h) / 2 - 3; j = -1; guard++; } } }
    /* CAD-1011（翔伍 12/08「寸法が被って見えない」）：小さい図面・「歩く」「向き」の丸の下に札が入らない様に、その上（入らなければ横）へ出す */
    try { var sr1011 = SQ.svg.getBoundingClientRect(), KO1011 = [];
      if (sr1011.width > 0) [V && V.map, V && V.joyL, V && V.joyR].forEach(function(el){ if (!el || el.style.display === "none" || !el.offsetParent) return; var r = el.getBoundingClientRect(); if (!(r.width > 0)) return;
        KO1011.push({ x0: (r.left - sr1011.left) * W / sr1011.width - 4, x1: (r.right - sr1011.left) * W / sr1011.width + 4, y0: (r.top - sr1011.top) * H / sr1011.height - 4, y1: (r.bottom - sr1011.top) * H / sr1011.height + 4 }); });
      var hit1011 = function(a, k){ return a.x + a.w / 2 > k.x0 && a.x - a.w / 2 < k.x1 && a.y + a.h / 2 > k.y0 && a.y - a.h / 2 < k.y1; };
      if (KO1011.length) labs.forEach(function(a){ if (a.gh) return; for (var g = 0; g < 4; g++){ var k = KO1011.filter(function(q){ return hit1011(a, q); })[0]; if (!k) break;
          if (k.y0 - a.h / 2 - 2 >= a.h / 2 + 3) a.y = k.y0 - a.h / 2 - 2; else a.x = (k.x0 > W / 2) ? k.x0 - a.w / 2 - 2 : k.x1 + a.w / 2 + 2; } });
      for (i = 1; i < labs.length; i++){ if (labs[i].gh) continue; for (var j2 = 0; j2 < i; j2++){ var A2 = labs[j2], B2 = labs[i]; if (A2.gh) continue; if (Math.abs(A2.x - B2.x) < (A2.w + B2.w) / 2 + 2 && Math.abs(A2.y - B2.y) < (A2.h + B2.h) / 2 + 2) B2.y = A2.y - (A2.h + B2.h) / 2 - 3; } }
    } catch(e1011){}
    labs = labs.filter(function(a){ return !a.gh; });
    labs.forEach(function(a){
      h += '<g data-k="' + a.k + '"><rect x="' + (a.x - a.w / 2).toFixed(1) + '" y="' + (a.y - a.h / 2).toFixed(1) + '" width="' + a.w.toFixed(1) + '" height="' + a.h + '" rx="6" fill="#fff" fill-opacity=".96" stroke="' + SQC + '" stroke-width="' + (a.sm ? 1 : 1.6) + '"/><text x="' + a.x.toFixed(1) + '" y="' + (a.y + (a.sm ? 4 : 5)).toFixed(1) + '" text-anchor="middle" font-size="' + (a.sm ? 11 : 14) + '" font-weight="800" fill="#18202A" font-family="inherit">' + a.t + "</text></g>";
    });
    if (h !== SQ.h){ SQ.svg.innerHTML = h; SQ.h = h; }
    SQ.labs = labs.map(function(a){ return { k: a.k, t: a.t, x: Math.round(a.x), y: Math.round(a.y), w: Math.round(a.w), h: a.h }; });
    var sig = SQ.ph + "|" + s.join(",") + "|" + c.join(",") + "|" + SQ.pkey + "|" + (VIEW === "top" && TV ? TV.yaw.toFixed(2) : fp.yaw.toFixed(2)); if (sig !== SQ.bsig){ SQ.bsig = sig; sqBandDraw(); }
  }
  function sqDown(e){   /* 立体の絵に指が付いた（この間、絵をなぞっても向きは変わらない） */
    if (SQ.ptr !== null || POSE) return;
    SQ.ptr = e.pointerId; try { V.cvs.setPointerCapture(e.pointerId); } catch(x){}
    if (SQ.mode === "rect" && SQ.ph === "sz") sqGrab(e.clientX, e.clientY);
    SQ.dn = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: sqT(e), far: 0, g: sqPick(e.clientX, e.clientY), base: SQ.ph === "pt" ? [SQ.s[0], SQ.s[1]] : [SQ.c[0], SQ.c[1]], hist: [] };
  }
  function sqGrab(cx, cy){   /* 四角の4つの角のうち、指に近い角（画面で 44px 以内）を「動かす角」に、その対角を「動かない角」にする（どの角からでも直せる） */
    var s = SQ.s, c = SQ.c, F = SQ.fr, rc = V.cvs.getBoundingClientRect(), best = null;
    if (Math.abs(c[0] - s[0]) < 1 || Math.abs(c[1] - s[1]) < 1 || !(rc.width > 0)) return;
    place(); cam.updateMatrixWorld(true);
    [[c[0], c[1], s[0], s[1]], [s[0], c[1], c[0], s[1]], [c[0], s[1], s[0], c[1]], [s[0], s[1], c[0], c[1]]].forEach(function(q){
      var v = new T.Vector3((F.o[0] + F.e1[0] * q[0] + F.e2[0] * q[1]) * K, (F.o[2] + F.e1[2] * q[0] + F.e2[2] * q[1]) * K, (F.o[1] + F.e1[1] * q[0] + F.e2[1] * q[1]) * K).project(cam);
      if (!(v.z < 1)) return;
      var d = Math.hypot(rc.left + (v.x + 1) / 2 * rc.width - cx, rc.top + (1 - v.y) / 2 * rc.height - cy);
      if (d <= 44 && (!best || d < best[0] - .5)) best = [d, q];
    });
    if (best){ SQ.c = [best[1][0], best[1][1]]; SQ.s = [best[1][2], best[1][3]]; }
  }
  function sqMove(e){
    var d = SQ.dn, g, cur; if (!d) return;
    d.lx = e.clientX; d.ly = e.clientY; d.far = Math.max(d.far, Math.hypot(e.clientX - d.x, e.clientY - d.y));
    if (d.far < 9) return;   /* タップかもしれない間は、動かさない */
    g = sqPick(e.clientX, e.clientY); if (!g) return;
    if (!d.g || d.g.far || g.far) sqMoveTo(g.p, g.q); else sqMoveTo(d.base[0] + g.p - d.g.p, d.base[1] + g.q - d.g.q);
    cur = SQ.ph === "pt" ? SQ.s : SQ.c; d.hist.push([sqT(e), cur[0], cur[1], e.clientX, e.clientY, SQ.ph]); if (d.hist.length > 60) d.hist.shift();
    if (SQ.mode !== "move") lpShow911(e.clientX, e.clientY);   /* CAD-911：虫眼鏡（CAD-1022：範囲を引っぱる時だけ。物を動かす時は出さない） */
    ask();
  }
  function sqTap(cx, cy, g){   /* タップ（印を動かす時だけ）：同じ面ならそこへ。別の壁・別の部屋なら、その面（見えている側）へ移る */
    var h = hitOf(cx, cy, true), o = SQ, same, keep = o.s[1];   /* CAD-940：印を動かす時は、近くの物に吸い寄せない */
    if (h && h.kind === o.kind){
      same = o.kind === "wall" ? (h.wall === o.wall && h.side === o.side) : (h.room === o.room);
      if (!same){
        if (o.stay){ say("ドア・窓は、同じ壁の上で動かします。", 2600); return; }
        if (!sqPlane(o, { wall: h.wall, side: h.side, u: h.u, z: h.z, x: h.x, y: h.y, room: h.room })){ say("そこには移せません。", 2400); return; }
        if (o.mode === "move"){ o.s[0] -= (o.ext[1] - o.ext[0]) / 2; if (o.kind === "wall") o.s[1] = keep; else o.s[1] -= (o.ext[3] - o.ext[2]) / 2; }   /* 物の真ん中を、触った所に。壁を替えても、高さはそのまま */
        o.c = [o.s[0], o.s[1]]; if (o.mode === "rect") sqMoveTo(o.s[0], o.s[1]); else { var L = sqLim(o.s[0], o.s[1]); o.s = [clamp(o.s[0], L.p0, L.p1), clamp(o.s[1], L.q0, L.q1)]; o.c = [o.s[0], o.s[1]]; }
        o.h = null; o.bsig = null; return;
      }
    } else if (o.mode === "move" && h && (h.kind === "wall" || h.kind === "floor" || h.kind === "ceil")){ say(o.kind === "wall" ? "壁の物です。壁をタップして下さい。" : o.kind === "ceil" ? "天井の物です。天井をタップして下さい。" : "床の物です。床をタップして下さい。", 2600); return; }
    if (g && !g.far){ if (o.mode === "move") sqMoveTo(g.p - (o.ext[1] - o.ext[0]) / 2, g.q - (o.ext[3] - o.ext[2]) / 2); else sqMoveTo(g.p, g.q); }
  }
  function sqUp(e){
    if (!SQ || SQ.ptr !== e.pointerId) return;
    var d = SQ.dn, tu = sqT(e), i, h0 = null, last; SQ.ptr = null; SQ.dn = null; if (!d) return;
    var hold911 = SQ.hold911; SQ.hold911 = 0; lpHide911();
    if (hold911 && (e.type !== "pointerup" || d.far < 9)){   /* CAD-911：つまんだだけで動かさずに離した → タップと同じ（その物の帯）。指が外れた → やめる */
      var f911 = TOUCH, h911 = d.hit; sqEnd("cancel");
      if (e.type === "pointerup" && f911 && h911){ try { f911(h911, "tap"); } catch(x){ warn("触った場所の知らせ先で、うまくいきませんでした", x); } }
      return; }
    if (e.type === "pointerup" && d.far < 9 && tu - d.t < 600){ if (SQ.ph === "pt") sqTap(e.clientX, e.clientY, d.g); }   /* 引っ張る時のタップでは、四角を動かさない */
    else if (d.hist.length){   /* 指を離す時のずれ：離す直前に指がほぼ止まっていたなら、少し前の位置に戻す */
      last = d.hist[d.hist.length - 1];
      for (i = d.hist.length - 1; i >= 0; i--) if (tu - d.hist[i][0] >= 90){ h0 = d.hist[i]; break; }
      if (h0 && h0[5] === SQ.ph && Math.hypot(last[3] - h0[3], last[4] - h0[4]) < 14){ if (SQ.ph === "pt"){ SQ.s = [h0[1], h0[2]]; SQ.c = [h0[1], h0[2]]; } else SQ.c = [h0[1], h0[2]]; }
    }
    if (hold911){   /* CAD-911：つまんで動かした → 指を離した所に置く。置いた後、その物の帯をもう一度出す（細かい直しは帯の矢印で） */
      var g911 = TOUCH, k911 = d.hit; sqOk();
      if (g911 && k911 && !SQ){ try { g911(k911, "tap"); } catch(x){ warn("触った場所の知らせ先で、うまくいきませんでした", x); } }
      return; }
    sqBandDraw(); ask();
  }
  function sqPlane(o, sp){   /* 動く面を決める（壁の面／部屋の床・天井）。o.s＝その面の上の点。だめなら false（o は変えない） */
    var kind = o.kind, wu, sd, sg, ws, rm, u, nx, ny, bx, by, lv, top, G2, d0, d1, best = null, x = sp.x, y = sp.y;
    if (kind === "wall"){
      wu = sp.wall ? wallD(sp.wall) : null; sd = sp.side < 0 ? -1 : 1; u = sp.u;
      if (!wu && fin(x) && fin(y)){   /* 壁の名札が無い時：その点に一番近い壁の面（点は面の手前 200 以内） */
        MODEL.units.forEach(function(q){
          var d = q.d; if (q.kind !== "wall" || !d || d.ghost) return;
          var uu = (x - d.a[0]) * d.ux + (y - d.a[1]) * d.uy, tt = (x - d.a[0]) * -d.uy + (y - d.a[1]) * d.ux, dist = Math.abs(tt) - d.th / 2;
          if (uu < -5 || uu > d.len + 5 || dist > 200) return;
          if (!best || dist < best[0]) best = [dist, d, tt >= 0 ? 1 : -1, uu];
        });
        if (best){ wu = best[1]; sd = best[2]; u = best[3]; }
      }
      if (!wu || wu.ghost || !fin(u)) return false;
      ws = arr(sd > 0 ? wu.sp : wu.sm).filter(function(g){ return u >= g.q0 - 5 && u <= g.q1 + 5; });
      sg = ws.filter(function(g){ return sp.room && g.room === sp.room; })[0] || ws[0]; if (!sg) return false;
      rm = sg.room ? roomById(sg.room) : null; nx = -wu.uy * sd; ny = wu.ux * sd; u = clamp(u, sg.q0, sg.q1);
      bx = wu.a[0] + wu.ux * u + nx * (wu.th / 2 + 40); by = wu.a[1] + wu.uy * u + ny * (wu.th / 2 + 40); lv = lvOf(MODEL, bx, by);
      top = Math.max(300, rm ? rm.ch : (sg.ch || wu.top || MODEL.ch)); d0 = u - sg.q0; d1 = sg.q1 - u;   /* 高さは FL（床の基準）から＝記録の z と同じ。土間など床の低い部屋でも、記録とずれない */
      if (rm){ G2 = sqGeo(rm, false); d0 = Math.min(d0 + wu.th, sqCast(G2, bx, by, -wu.ux, -wu.uy)[0]); d1 = Math.min(d1 + wu.th, sqCast(G2, bx, by, wu.ux, wu.uy)[0]); }   /* 見えている面の端（となりの壁の面）まで */
      o.wall = wu.id; o.wd = wu; o.side = sd; o.room = sg.room || null; o.lv = lv; o.G = null; o.base = null;
      o.box = { p0: u - d0, p1: u + d1, q0: 0, q1: top };
      o.fr = { o: [wu.a[0] + nx * (wu.th / 2 + 7), wu.a[1] + ny * (wu.th / 2 + 7), 0], e1: [wu.ux, wu.uy, 0], e2: [0, 0, 1], n: [nx, ny, 0] };
      o.s = [u, clamp(fin(sp.z) ? sp.z : 0, 0, top)];
      o.gp = []; o.gq = [];
      MODEL.units.forEach(function(q){ var d = q.d; if (q.kind === "thing" && d && d.list === "fx" && d.a === wu.a && d.side === sd && (d.shape === "area" || d.shape === "wall") && fin(d.u) && d.len > 0 && d.hgt > 0 && o.skip !== q.key){ o.gp.push(d.u, d.u + d.len); o.gq.push(d.z || 0, (d.z || 0) + d.hgt); } });
      o.pkey = "w:" + wu.id + ":" + sd;
    } else {
      if (!fin(x) || !fin(y)) return false;
      rm = (sp.room && roomById(sp.room)) || roomAt(MODEL, x, y); lv = lvOf(MODEL, x, y);
      o.room = rm ? rm.id : null; o.lv = lv; o.base = rm ? rm.fk : null; o.G = rm ? sqGeo(rm, kind === "ceil") : null; o.box = null; o.wall = null; o.wd = null; o.side = 0;
      o.fr = { o: [0, 0, kind === "ceil" ? (rm ? rm.ch : MODEL.ch) - 8 : lv + 8], e1: [1, 0, 0], e2: [0, 1, 0], n: [0, 0, 1] };
      o.s = [x, y]; o.gp = []; o.gq = [];
      if (kind === "floor"){   /* 吸い付く相手：今ある床の範囲のふち。ただし、同じ材が向こう側に続いている辺（見えない継ぎ目）には吸い付かない */
        var RS = [];
        MODEL.units.forEach(function(q){ var d = q.d; if (q.kind === "thing" && d && d.list === "tatami" && d.state !== "remove" && [d.x0, d.y0, d.x1, d.y1].every(fin) && o.skip !== q.key) RS.push([Math.min(d.x0, d.x1), Math.min(d.y0, d.y1), Math.max(d.x0, d.x1), Math.max(d.y0, d.y1), d.k]); });
        RS.forEach(function(r){ [[0, r[0], r[1], r[3], -1], [0, r[2], r[1], r[3], 1], [1, r[1], r[0], r[2], -1], [1, r[3], r[0], r[2], 1]].forEach(function(e){
          var seam = RS.some(function(t){ if (t === r || t[4] !== r[4]) return false; var c = e[0] ? (e[4] < 0 ? t[3] : t[1]) : (e[4] < 0 ? t[2] : t[0]), lo = e[0] ? t[0] : t[1], hi = e[0] ? t[2] : t[3]; return Math.abs(c - e[1]) < 3 && Math.min(hi, e[3]) - Math.max(lo, e[2]) > 10; });
          if (!seam) (e[0] ? o.gq : o.gp).push(e[1]);
        }); });
      }
      o.pkey = kind + ":" + (o.room || "");
    }
    o.c = [o.s[0], o.s[1]];
    return true;
  }
  function sqOpen(o){   /* 画面に出す（重ねる線・下の帯）。帯が入る分だけ、立体の絵は縮む（絵に被らない） */
    SQ = o; TW = null; ringHide(); sheetShow(false); markAt(null); say(""); footBuild();   /* 足あとと、ほかの知らせの字は消す（タップで歩かない・字が重ならない） */
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("style", "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:hidden"); svg.id = "rittaiRectSvg";
    V.mid.insertBefore(svg, V.cvs.nextSibling); o.svg = svg;
    o.band = sqBand(); if (o.mode === "move") o.band.back.style.display = "none";
    if (HOLD911 && o.mode === "move"){ o.hold911 = 1; o.band.node.style.display = "none"; o.bare = null; }   /* CAD-911：つまんでいる間は、道具の帯を出さない・今の帯も隠さない（絵の大きさを変えない） */
    else { o.bare = BARE || null; if (o.bare) o.bare.style.display = "none"; }
    V.bot.insertBefore(o.band.node, V.bot.firstChild);
    if (o.kind === "wall" && VIEW === "top"){ say("壁の物は、目線で動かします。", 2600); setView("eye", -1); }
    sqBandDraw(); joyShow(); resize(); renderNow();
    return true;
  }
  function sqNew(mode, kind, opt, cb){ return { mode: mode, kind: kind, cb: cb, ph: "pt", ptr: null, dn: null, id: ++SQSEQ, name: String((opt && opt.name) || ""), fk: (opt && opt.fk) || null, min: (opt && fin(opt.min) && opt.min > 0) ? opt.min : 100, gp: [], gq: [], G: null, box: null, room: null, wall: null, wd: null, side: 0, lv: 0, base: null, h: null, bsig: null, labs: [], ext: [0, 0, 0, 0], cen: [false, false], lockQ: false, mv: null, pkey: "", skip: null, edit: null, stay: false }; }
  function sqStart(opt, cb){   /* 新しい範囲を決める。opt＝{ kind:"floor"|"wall"|"ceil", x, y（触った所）, room, wall, side, u, z, name（材の呼び名）, fk（材の種類）, min } */
    if (SQ) sqEnd("cancel");
    if (!opt || typeof cb !== "function" || !R || !MODEL || !fp || !V || !V.open || !T) return false;
    var o, ed = opt.edit, eu = null, ek = null, d, wu = null;
    if (ed && ed.id != null){   /* 今ある範囲（床の一部分・壁の面の物）の大きさを直す：今の四角から始めて、角をつかんで引っ張る */
      [(ed.list === "fx" ? "f:" : "t:") + ed.id, "t:" + ed.id, "f:" + ed.id].forEach(function(k){ if (!eu) MODEL.units.forEach(function(q){ if (!eu && q.key === k && q.kind === "thing"){ eu = q; ek = k; } }); });
      d = eu && eu.d; if (!d) return false;
      if (d.list === "fx"){
        if (!(d.len > 0) || !(d.hgt > 0) || !fin(d.u)) return false;
        MODEL.units.forEach(function(q){ if (q.kind === "wall" && q.d && q.d.a === d.a) wu = q.d; }); if (!wu) return false;
        o = sqNew("rect", "wall", opt, cb); o.skip = ek; if (!o.fk) o.fk = d.k;
        if (!sqPlane(o, { wall: wu.id, side: d.side, u: d.u + d.len / 2, z: (d.z || 0) + d.hgt / 2 })) return false;
        o.s = [d.u, d.z || 0]; o.c = [d.u + d.len, (d.z || 0) + d.hgt];
      } else {
        if (![d.x0, d.y0, d.x1, d.y1].every(fin)) return false;
        o = sqNew("rect", "floor", opt, cb); o.skip = ek; if (!o.fk) o.fk = d.k;
        if (!sqPlane(o, { x: (d.x0 + d.x1) / 2, y: (d.y0 + d.y1) / 2 })) return false;
        o.s = [Math.min(d.x0, d.x1), Math.min(d.y0, d.y1)]; o.c = [Math.max(d.x0, d.x1), Math.max(d.y0, d.y1)];
      }
      o.ph = "sz"; o.edit = { list: ed.list || d.list, id: ed.id };
      return sqOpen(o);
    }
    o = sqNew("rect", opt.kind === "wall" ? "wall" : opt.kind === "ceil" ? "ceil" : "floor", opt, cb);
    if (o.kind === "wall" && !fin(opt.z) && SQH && SQH.kind === "wall" && fin(SQH.z) && fin(SQH.u) && (opt.wall ? opt.wall === SQH.wall : (fin(opt.x) && fin(opt.y) && Math.hypot(opt.x - SQH.x, opt.y - SQH.y) < 350)))
      opt = { kind: "wall", wall: SQH.wall, side: SQH.side, u: SQH.u, z: SQH.z, room: SQH.room, name: opt.name, fk: opt.fk, min: opt.min };   /* 高さの無い頼み（図面の点だけ）：さっき触った壁の面・高さから始める（裏の面に付かない） */
    if (!sqPlane(o, opt)) return false;
    SQ = o; sqMoveTo(o.s[0], o.s[1]);   /* 壁ぎわなら吸い付ける・5mm きざみにそろえる */
    return sqOpen(o);
  }
  function sqMoveStart(opt, cb){   /* 置いてある物を動かす。opt＝{ list, id, name }（触った所の知らせの list・id のまま） */
    if (SQ) sqEnd("cancel");
    var o = sqMovePrep(opt, cb);
    return o ? sqOpen(o) : false;
  }
  function sqMoveDims(opt){   /* 道具を開かずに、その物の寸法の札だけ（道具を開いた時と同じ label・v） */
    var keep = SQ, o = null, out = null;
    try { o = sqMovePrep(opt, function(){}); if (o){ SQ = o; out = sqDims().map(function(d){ return { label: d.label, v: Math.round(d.v), axis: d.axis, side: d.side, hz: d.hz, ss: d.ss }; }); } } catch(e){ out = null; }
    SQ = keep; return out;
  }
  function sqMovePrep(opt, cb){   /* 動かす物の下ごしらえ（どの面の上を動くか・外形・基準の点）。画面には何も出さない。だめなら null */
    if (!opt || typeof cb !== "function" || !R || !MODEL || !fp || !V || !V.open || !T || opt.id == null) return null;
    var id = String(opt.id), list = String(opt.list || ""), sash = list === "sashes" || opt.kind === "sash", keys = list === "fx" ? ["f:" + id] : sash ? ["d:" + id] : ["t:" + id, "f:" + id, "d:" + id], u = null, key = null, op = null, d, bb, o, wu = null, sd, us, ex, an, i, t, g, sA, sB, mid;
    keys.forEach(function(k){ if (!u) MODEL.units.forEach(function(q){ if (!u && q.key === k){ u = q; key = k; } }); });
    if (!u && (sash || !list)) MODEL.units.forEach(function(q){ if (q.kind === "wall" && q.d && !q.d.ghost) arr(q.d.ops).forEach(function(c){ if (!op && String(c.id) === id && !c.gone){ op = c; wu = q.d; key = q.key; } }); });   /* 窓：壁の部品の中の開口 */
    if (!u && !op) return null;
    if (u && (!UNITS[key] || !UNITS[key].obj)) return null;
    d = u ? u.d : null;
    if (op || u.kind === "door"){
      g = op ? { s0: op.s0, s1: op.s1, z0: op.v0 !== undefined ? op.v0 : op.z0, z1: op.v1 !== undefined ? op.v1 : op.z1, ty: op.ty } : { s0: d.s0, s1: d.s1, z0: d.z0 || 0, z1: d.z1 || 0, ty: d.ty };
      if (!op) MODEL.units.forEach(function(q){ if (q.kind === "wall" && q.d && q.d.a === d.a) wu = q.d; });
      if (!wu || wu.ghost || !fin(g.s0) || !(g.s1 > g.s0)) return null;
      mid = (g.s0 + g.s1) / 2; t = VIEW === "top" ? 1 : (fp.x / K - wu.a[0]) * -wu.uy + (fp.z / K - wu.a[1]) * wu.ux; sd = t >= 0 ? 1 : -1;
      sA = arr(sd > 0 ? wu.sp : wu.sm).filter(function(q){ return mid >= q.q0 - 5 && mid <= q.q1 + 5; })[0]; sB = arr(sd > 0 ? wu.sm : wu.sp).filter(function(q){ return mid >= q.q0 - 5 && mid <= q.q1 + 5; })[0];
      if ((!sA || !sA.room) && sB && sB.room) sd = -sd;   /* 見ている側が外（部屋が無い）なら、部屋のある側の面で */
      an = [g.s0, g.z0 || 0]; ex = [0, g.s1 - g.s0, 0, (g.z1 || 0) - (g.z0 || 0)];
      o = sqNew("move", "wall", opt, cb); o.skip = key;
      if (!sqPlane(o, { wall: wu.id, side: sd, u: mid, z: an[1] })) return null;
      o.s = [an[0], an[1]]; o.stay = true; if (g.ty !== "win") o.lockQ = true;   /* ドア・窓は同じ壁の上だけ。戸は高さを動かさない（窓は、下端の高さも動かせる） */
    } else if (d.list === "fx"){
      bb = boxOf(key); if (!bb) return null;
      MODEL.units.forEach(function(q){ if (q.kind === "wall" && q.d && q.d.a === d.a) wu = q.d; }); if (!wu || wu.ghost) return null;
      sd = d.side < 0 ? -1 : 1; an = [d.u, d.z || 0]; us = [];
      [[bb.x0, bb.y0], [bb.x1, bb.y0], [bb.x0, bb.y1], [bb.x1, bb.y1]].forEach(function(c){ us.push((c[0] - wu.a[0]) * wu.ux + (c[1] - wu.a[1]) * wu.uy); });
      ex = [an[0] - Math.min.apply(null, us), Math.max.apply(null, us) - an[0], an[1] - bb.z0, bb.z1 - an[1]];
      o = sqNew("move", "wall", opt, cb); o.skip = key;
      if (!sqPlane(o, { wall: wu.id, side: sd, u: an[0], z: an[1] })) return null;
      o.s = [an[0], an[1]];
    } else if (d.list === "tatami" || d.list === "zones"){
      if (![d.x0, d.y0, d.x1, d.y1].every(fin)) return null;
      an = [Math.min(d.x0, d.x1), Math.min(d.y0, d.y1)]; ex = [0, Math.abs(d.x1 - d.x0), 0, Math.abs(d.y1 - d.y0)];
      o = sqNew("move", "floor", opt, cb); o.skip = key;
      if (!sqPlane(o, { x: an[0] + ex[1] / 2, y: an[1] + ex[3] / 2 })) return null;
      o.s = [an[0], an[1]];
    } else {
      bb = boxOf(key); if (!bb || !fin(d.x) || !fin(d.y)) return null;
      an = [d.x, d.y]; ex = [an[0] - bb.x0, bb.x1 - an[0], an[1] - bb.y0, bb.y1 - an[1]];
      o = sqNew("move", (d.list === "lights" || (d.list === "tenken" && TKH[d.k] && TKH[d.k][0] < 0)) ? "ceil" : "floor", opt, cb); o.skip = key;   /* CAD-1022（翔伍 12/08 動画「全然だめ。思う通りに動かない」）：天井点検口は天井の面で動かす（床の面で動かしていたので、見上げて指を動かしても付いてこなかった） */
      if (!sqPlane(o, { x: an[0], y: an[1] })) return null;
      if (d.list === "lights"){ try {   /* CAD-1172（翔伍 12/16「ダウンライトもバラバラに置けてしまうから通りとか自動で出して欲しい」）：同じ部屋のほかの照明と縦・横がそろう所に吸い付く */
        var th72 = (window.MADO && MADO.read().things) || [], me72 = th72.filter(function(t){ return t.list === "lights" && String(t.id) === String(opt.id); })[0];
        o.al = { x: [], y: [] }; th72.forEach(function(t){ if (t.list !== "lights" || t === me72 || t.state === "remove" || !fin(t.x) || !fin(t.y)) return; if (me72 && me72.room != null && t.room !== me72.room) return; o.al.x.push(t.x); o.al.y.push(t.y); });
      } catch(e){ o.al = null; } }
    }
    for (i = 0; i < 4; i++) ex[i] = Math.max(0, Math.round(ex[i]));
    var lt1023 = !!(d && d.list === "lights");   /* CAD-1023：照明は大きくても芯（引掛シーリングの位置）までの寸法 */
    o.ext = ex; o.cen = [lt1023 || ex[0] + ex[1] <= 200, lt1023 || ex[2] + ex[3] <= 200];   /* 小さい物（コンセント・照明など）は、芯までの寸法 */
    o.c = [o.s[0], o.s[1]];
    o.mv = { list: list || (sash || op || (u && u.kind === "door") ? "sashes" : (d && d.list) || ""), id: opt.id, key: key, s: [o.s[0], o.s[1]], pkey: o.pkey, obj: (u && u.kind !== "door") ? UNITS[key].obj : null, pos: null };
    if (o.mv.obj) o.mv.pos = [o.mv.obj.position.x, o.mv.obj.position.y, o.mv.obj.position.z];
    return o;
  }
  function sqEnd(why, res){   /* 終える：重ねた線と帯を外し、動かして見せていた物を元へ戻してから、頼んだ側へ (結果, わけ) を1回知らせる。わけ＝"ok"／"cancel"／"close"／"gone" */
    var o = SQ; if (!o) return;
    SQ = null;
    lpHide911();
    try { if (o.band) o.band.stop(); } catch(e){}
    try { if (o.mv && o.mv.obj && o.mv.pos) o.mv.obj.position.set(o.mv.pos[0], o.mv.pos[1], o.mv.pos[2]); } catch(e){}
    try { if (o.svg && o.svg.parentNode) o.svg.parentNode.removeChild(o.svg); } catch(e){}
    try { if (o.band && o.band.node.parentNode) o.band.node.parentNode.removeChild(o.band.node); } catch(e){}
    if (o.bare && o.bare === BARE) o.bare.style.display = "";
    if (o.pend911 && o.pend911.set){ var pn911 = o.pend911; o.pend911 = null; try { barSet(pn911.node); } catch(e){} }   /* CAD-911 */
    if (o.ptr !== null) try { V.cvs.releasePointerCapture(o.ptr); } catch(e){}
    joyShow();
    if (V && V.open && R && why !== "close"){ footBuild(); resize(); }
    try { o.cb(why === "ok" ? res : null, why); } catch(e){ warn("決めた数字の知らせ先で、うまくいきませんでした", e); }
    if (V && V.open && R && why !== "close") renderNow();
  }
  function sqSync(){   /* 家が描き直された時：部屋・壁・物が無くなっていたら終える。あれば、形を取り直す */
    var o = SQ, rm, c; if (!o) return;
    if (o.mv){ c = UNITS[o.mv.key]; if (!c || !c.obj){ sqEnd("gone"); return; } if (o.mv.obj && c.obj !== o.mv.obj){ o.mv.obj = c.obj; o.mv.pos = [c.obj.position.x, c.obj.position.y, c.obj.position.z]; } }
    if (o.kind === "wall"){ o.wd = wallD(o.wall); if (!o.wd){ sqEnd("gone"); return; } }
    else if (o.room){ rm = roomById(o.room); if (!rm){ sqEnd("gone"); return; } o.G = sqGeo(rm, o.kind === "ceil"); }
    o.h = null; o.bsig = null; ask();
  }
  function sqState(){   /* 今の様子（検査と、つなぐ側が見る用） */
    if (!SQ) return { on: false };
    var o = SQ, L = sqLim(o.s[0], o.s[1]);
    return { on: true, mode: o.mode, ph: o.ph, kind: o.kind, room: o.room, wall: o.wall, side: o.side, s: [o.s[0], o.s[1]], c: [o.c[0], o.c[1]], ext: o.ext.slice(), cen: o.cen.slice(), lockQ: o.lockQ, lim: { p0: L.p0, p1: L.p1, q0: L.q0, q1: L.q1, rp0: L.rp0, rp1: L.rp1, rq0: L.rq0, rq1: L.rq1 }, dims: sqDims().map(function(d){ return { label: d.label, v: Math.round(d.v * 10) / 10, axis: d.axis, side: d.side, hz: d.hz, ss: d.ss }; }), ok: o.ph === "pt" || sqOkSize(), edit: o.edit, holding: o.ptr !== null, labels: o.labs, lv: o.lv, min: o.min, pad: typeof window.openPad === "function", plane: o.pkey };
  }

  function watchSay(what){ WATCH.slice().forEach(function(f){ try { f(what); } catch(e){ warn("開いた・とじたの知らせ先で、うまくいきませんでした", e); } }); }
  function outInfo(){   /* 検査用：外まわりの材料ごとの外形（mm） */
    if (!OUTG) return null;
    OUTG.updateMatrixWorld(true);
    var res = { gl: OUTG.userData.gl, tris: OUTG.userData.tris, sky: false, on: OUTG.visible, parts: {} }, v = new T.Vector3();
    OUTG.traverse(function(o){
      if (o.name === "sky"){ res.sky = true; return; }
      var g = o.geometry, pa = g && g.attributes && g.attributes.position; if (!pa || !Array.isArray(o.material)) return;
      g.groups.forEach(function(q){
        var nm = o.material[q.materialIndex].name, bb = res.parts[nm] || (res.parts[nm] = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9, tris: 0 });
        for (var i = q.start; i < q.start + q.count; i++){ v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); bb.x0 = Math.min(bb.x0, v.x / K); bb.x1 = Math.max(bb.x1, v.x / K); bb.y0 = Math.min(bb.y0, v.z / K); bb.y1 = Math.max(bb.y1, v.z / K); bb.z0 = Math.min(bb.z0, v.y / K); bb.z1 = Math.max(bb.z1, v.y / K); }
        bb.tris += q.count / 3;
      });
    });
    Object.keys(res.parts).forEach(function(k){ var bb = res.parts[k]; ["x0", "x1", "y0", "y1", "z0", "z1"].forEach(function(f){ bb[f] = Math.round(bb[f] * 10) / 10; }); });
    return res;
  }
