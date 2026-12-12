
/* CAD-480（Opus）：図面の写真から入れた後、階段の上り口を人が1回タップで決める（AIは上り口を当てられないため）。
   1階：上り口（上り始める所）をタップ → その辺に建具なしの開口、階段（直階段）を置く（上る向きは上り口から離れる向き）。
   2階：下り口（DN）をタップ → その辺に開口だけ（階段の見積は1階の1つだけにする）。「あとで」で飛ばせる。 */
(function(){
  function stairLabel(){ return (S.roomNames || []).find(function(r){ return /階段/.test(r.name || ""); }); }
  function rectAround(p){
    var segs = [], P = pts();
    P.forEach(function(a, i){ var c = P[(i + 1) % P.length]; segs.push([a[0], a[1], c[0], c[1]]); });
    (S.parts2D || []).forEach(function(q){ try { if (pState(q) === "remove") return; } catch(e){} segs.push([q.x1, q.y1, q.x2, q.y2]); });
    var r = {x0: -Infinity, x1: Infinity, y0: -Infinity, y1: Infinity};
    segs.forEach(function(g){ var vt = Math.abs(g[0] - g[2]) < 1, hz = Math.abs(g[1] - g[3]) < 1;
      if (vt && p[1] > Math.min(g[1], g[3]) && p[1] < Math.max(g[1], g[3])){ if (g[0] > p[0]) r.x1 = Math.min(r.x1, g[0]); else if (g[0] < p[0]) r.x0 = Math.max(r.x0, g[0]); }
      if (hz && p[0] > Math.min(g[0], g[2]) && p[0] < Math.max(g[0], g[2])){ if (g[1] > p[1]) r.y1 = Math.min(r.y1, g[1]); else if (g[1] < p[1]) r.y0 = Math.max(r.y0, g[1]); } });
    if (!isFinite(r.x0 + r.x1 + r.y0 + r.y1)) return null; return r;
  }
  /* 別の階の記録（snap）で、点 p を囲む壁の四角（rectAround と同じ考え方。外形は今の階と同じ） */
  function rectIn747(sn, p){
    var lb2 = (sn.roomNames || []).find(function(r){ return /階段/.test(r.name || ""); }); var q = lb2 ? lb2.p : p;
    var segs = [], P = pts();
    P.forEach(function(a, i){ var c = P[(i + 1) % P.length]; segs.push([a[0], a[1], c[0], c[1]]); });
    (sn.parts2D || []).forEach(function(w){ if (w && w.st !== "remove") segs.push([w.x1, w.y1, w.x2, w.y2]); });
    var r = {x0: -Infinity, x1: Infinity, y0: -Infinity, y1: Infinity};
    segs.forEach(function(g){ var vt = Math.abs(g[0] - g[2]) < 1, hz = Math.abs(g[1] - g[3]) < 1;
      if (vt && q[1] > Math.min(g[1], g[3]) && q[1] < Math.max(g[1], g[3])){ if (g[0] > q[0]) r.x1 = Math.min(r.x1, g[0]); else if (g[0] < q[0]) r.x0 = Math.max(r.x0, g[0]); }
      if (hz && q[0] > Math.min(g[0], g[2]) && q[0] < Math.max(g[0], g[2])){ if (g[1] > q[1]) r.y1 = Math.min(r.y1, g[1]); else if (g[1] < q[1]) r.y0 = Math.max(r.y0, g[1]); } });
    if (!isFinite(r.x0 + r.x1 + r.y0 + r.y1)) return null; return r;
  }
  var MW748 = 910;
  function applyFloor(t, first){
    var lb = stairLabel(); if (!lb) return "この階に「階段」の部屋がありません";
    var R = rectAround(lb.p); if (!R) return "階段の部屋の壁が見つかりません";
    /* CAD-747：上の階の「階段」の部屋（吹き抜け）からはみ出さない。1階は壁が無くて部屋が長く読めても、2階の階段の部屋に収める（綾羅木：1階は4550まで続き、2階のトイレの壁を突き抜けた） */
    if (first){ try { var up = Array.isArray(S.fl) && S.fl[(S.fi || 0) + 1] && S.fl[(S.fi || 0) + 1].snap; if (up){ var R2 = rectIn747(up, lb.p); if (R2){ var I = { x0: Math.max(R.x0, R2.x0), y0: Math.max(R.y0, R2.y0), x1: Math.min(R.x1, R2.x1), y1: Math.min(R.y1, R2.y1) }; if (I.x1 - I.x0 >= 600 && I.y1 - I.y0 >= 600) R = I; } } } catch(e){} }
    var W = R.x1 - R.x0, H = R.y1 - R.y0;
    var ds = [["U", Math.abs(t[1] - R.y0)], ["D", Math.abs(t[1] - R.y1)], ["L", Math.abs(t[0] - R.x0)], ["R", Math.abs(t[0] - R.x1)]].sort(function(a, b){ return a[1] - b[1]; });
    var side = ds[0][0];
    var onRect = function(seg){ var a = seg[0], c = seg[1]; var onX = function(x){ return Math.abs(a[0] - x) < 2 && Math.abs(c[0] - x) < 2; }, onY = function(y){ return Math.abs(a[1] - y) < 2 && Math.abs(c[1] - y) < 2; }; return onX(R.x0) || onX(R.x1) || onY(R.y0) || onY(R.y1); };
    pushUndo();
    /* 今ある開口（取り込みで入った物）のうち、階段の部屋の壁にある物を外す */
    S.sashes = (S.sashes || []).filter(function(sa){ if (sa.cat !== "開口" || !sa.host) return true; var sg = hostSeg(sa.host); if (!sg) return true; var L = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]), u = [(sg[1][0] - sg[0][0]) / L, (sg[1][1] - sg[0][1]) / L], m = [sg[0][0] + u[0] * ((sa.pos || 0) + sa.w / 2), sg[0][1] + u[1] * ((sa.pos || 0) + sa.w / 2)]; var inR = m[0] >= R.x0 - 2 && m[0] <= R.x1 + 2 && m[1] >= R.y0 - 2 && m[1] <= R.y1 + 2; return !inR; });
    /* 選んだ辺の上（タップした所）に開口 */
    var hz = side === "U" || side === "D", len = hz ? W : H, w = Math.min(780, len - 60), c0 = hz ? Math.max(R.x0 + w / 2, Math.min(R.x1 - w / 2, t[0])) : Math.max(R.y0 + w / 2, Math.min(R.y1 - w / 2, t[1]));
    var pt = side === "U" ? [c0, R.y0] : side === "D" ? [c0, R.y1] : side === "L" ? [R.x0, c0] : [R.x1, c0];
    var nh = nearestHost(pt);
    if (nh && nh.d < 30){ var sg = hostSeg(nh.h), L = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]), u = [(sg[1][0] - sg[0][0]) / L, (sg[1][1] - sg[0][1]) / L], along = (pt[0] - sg[0][0]) * u[0] + (pt[1] - sg[0][1]) * u[1];
      S.sashes.push({cat: "開口", name: "建具なし", w: w, h: 2030, wall: nh.h.t === "e" ? nh.h.i : -1, n: 1, price: 0, drawn: true, host: nh.h, pos: Math.max(0, Math.min(L - w, Math.round(along - w / 2))), flip: 0, st: "new"}); }
    if (first){
      /* 階段（直階段）：上る向きは上り口から離れる向き。上り口の辺に直角の長さが短い（1820未満）時は、長い方向へ、上り口に近い端から上る */
      S.tenken = (S.tenken || []).filter(function(o){ return o.k !== "stair"; });
      var dir, sw, sd, perp = hz ? H : W, par = hz ? W : H;
      if (perp >= 1820 || par < 1820){ dir = {D: "n", U: "s", R: "w", L: "e"}[side]; sw = par; sd = perp; }
      else { if (hz){ dir = (t[0] - R.x0) > (R.x1 - t[0]) ? "w" : "e"; } else { dir = (t[1] - R.y0) > (R.y1 - t[1]) ? "n" : "s"; } sw = perp; sd = par; }
      /* CAD-747：長さは階高から出した段数の分だけ（上り口の側から）。階高は取り込んだ値（天井高＋胴差＋天井懐＋40）があればそれ */
      var kh = (S.fuko > 0) ? Math.round((S.ch || 2400) + (+S.dosa || 240) + S.fuko + 40) : 0, Hk = kh || ((S.ch || 2400) + (+S.dosa || 240)), need = Math.max(1, Math.ceil(Hk / 190)) * 227.5, bx = { x0: R.x0, y0: R.y0, x1: R.x1, y1: R.y1 };
      if (sd > need + 1){ if (dir === "e") bx.x1 = bx.x0 + need; else if (dir === "w") bx.x0 = bx.x1 - need; else if (dir === "s") bx.y1 = bx.y0 + need; else bx.y0 = bx.y1 - need; sd = need; }
      var so = {k: "stair", x: (bx.x0 + bx.x1) / 2, y: (bx.y0 + bx.y1) / 2, w: Math.round(sw), d: Math.round(sd), dir: dir, st: "s", isNew: true, state: "new"}; if (kh) so.kh = kh;
      /* CAD-748：あり得ない収まりを避ける（翔伍の指摘：外壁に向かってまっすぐ上がると、上がり切った所が壁で2階へ出られない）
         ・上り口が階段の長い辺の横（上り始めの端の近く）にある → 上り始めに廻り段（横から入って向きを変える）
         ・上がり切る先が外壁 → 上がり切る所に廻り段（向きを変えて2階へ出る）
         ・廻り段（3段・910角）の分だけ直の段を減らして、部屋の長さに収める。蹴上げが230を超える時は知らせる */
      try {
        var rv = {e: [1, 0], w: [-1, 0], s: [0, 1], n: [0, -1]}[dir], runH = dir === "e" || dir === "w", full = runH ? R.x1 - R.x0 : R.y1 - R.y0;
        var st0 = dir === "e" ? R.x0 : dir === "w" ? R.x1 : dir === "s" ? R.y0 : R.y1, far = dir === "e" ? R.x1 : dir === "w" ? R.x0 : dir === "s" ? R.y1 : R.y0;
        var OP = pts(), oMin = Math.min.apply(null, OP.map(function(q){ return runH ? q[0] : q[1]; })), oMax = Math.max.apply(null, OP.map(function(q){ return runH ? q[0] : q[1]; }));
        var pMin = Math.min.apply(null, OP.map(function(q){ return runH ? q[1] : q[0]; })), pMax = Math.max.apply(null, OP.map(function(q){ return runH ? q[1] : q[0]; }));
        var tAlong = runH ? t[0] : t[1], sideOn = runH ? (side === "U" || side === "D") : (side === "L" || side === "R");
        var bot = sideOn && Math.abs(tAlong - st0) <= 1200, top = Math.abs(far - oMin) < 5 || Math.abs(far - oMax) < 5;
        if (bot || top){
          var nTurn = (bot ? 1 : 0) + (top ? 1 : 0), nS = Math.floor((full - nTurn * MW748) / 227.5 + 1e-6);
          if (nS >= 1){
            var ev = side === "U" ? [0, 1] : side === "D" ? [0, -1] : side === "L" ? [1, 0] : [-1, 0];
            var turn = function(a, b2){ return (a[0] * b2[1] - a[1] * b2[0]) < 0 ? "L" : "R"; };
            var xv; if (runH){ var lo = R.y0, hi = R.y1; xv = Math.abs(lo - pMin) < 5 ? [0, 1] : Math.abs(hi - pMax) < 5 ? [0, -1] : (bot ? [-ev[0], -ev[1]] : [0, 1]); } else { var lo2 = R.x0, hi2 = R.x1; xv = Math.abs(lo2 - pMin) < 5 ? [1, 0] : Math.abs(hi2 - pMax) < 5 ? [-1, 0] : (bot ? [-ev[0], -ev[1]] : [1, 0]); }
            var parts = []; if (bot) parts.push({t: "m", kind: 3, dir: turn(ev, rv)}); parts.push({t: "s", n: nS}); if (top) parts.push({t: "m", kind: 3, dir: turn(rv, xv)});
            var len = nTurn * MW748 + nS * 227.5, b2 = { x0: R.x0, y0: R.y0, x1: R.x1, y1: R.y1 };
            if (len < full - 1){ if (top){ if (dir === "e") b2.x0 = b2.x1 - len; else if (dir === "w") b2.x1 = b2.x0 + len; else if (dir === "s") b2.y0 = b2.y1 - len; else b2.y1 = b2.y0 + len; } else { if (dir === "e") b2.x1 = b2.x0 + len; else if (dir === "w") b2.x0 = b2.x1 - len; else if (dir === "s") b2.y1 = b2.y0 + len; else b2.y0 = b2.y1 - len; } }
            so.parts = parts; so.x = (b2.x0 + b2.x1) / 2; so.y = (b2.y0 + b2.y1) / 2; so.d = Math.round(len); so.w = Math.round(Math.min(sw, Math.max(MW748, sw)));
            var c751 = (typeof stairCount750 === "function") ? stairCount750(so, Hk) : null, tot = c751 ? c751.n : nS + 3 * nTurn, rise = Hk / tot;   /* CAD-751：段数は蹴上げ200に一番近い数 */
            setTimeout(function(){ try { toast("階段を" + (bot && top ? "上下回り" : bot ? "下回り" : "上回り") + "（" + tot + "段・蹴上げ約" + Math.round(rise) + "mm）で置きました。" + (top ? "上がり切る先が外壁なので、上で向きを変える形にしています。" : "") + (rise > 230 ? "蹴上げが230を超えるので、段数か形を見直してください" : "") + "（階段をさわると変えられます）"); } catch(e){} }, 900);
          }
        }
      } catch(e){ try { console.warn("CAD-748 階段の形", e); } catch(x){} }
      S.tenken.push(so);
    }
    save(); try { solve(); } catch(e){} try { drawPlan(); } catch(e){}
    return null;
  }
  var banner = null, arm = null;
  function clear(){ if (banner){ banner.remove(); banner = null; } if (arm){ window.removeEventListener("pointerdown", arm, true); arm = null; } }
  function ask(fi, first, done){
    try { if (Array.isArray(S.fl) && S.fl.length > 1 && S.fi !== fi) flSwitch(fi); } catch(e){}
    if (!stairLabel()){ done(); return; }
    clear();
    banner = document.createElement("div");
    banner.style.cssText = "position:fixed;left:8px;right:8px;top:8px;z-index:2147483600;background:#1E3A8A;color:#fff;border-radius:12px;padding:10px 12px;font-size:15px;font-weight:800;box-shadow:0 4px 16px rgba(0,0,0,.3);display:flex;gap:8px;align-items:center";
    banner.innerHTML = '<span style="flex:1">' + (first ? "1階：階段の上り口（上り始める所）をタップしてください" : (S.fl && S.fl[fi] ? S.fl[fi].name : "2階") + "：階段の下り口（DN）をタップしてください") + '</span><button type="button" style="background:#fff;color:#1E3A8A;border:0;border-radius:8px;min-height:36px;padding:0 10px;font-weight:800">あとで</button>';
    document.body.appendChild(banner);
    banner.querySelector("button").onclick = function(){ clear(); toast("階段の上り口は、あとで階段を押して直せます"); };
    arm = function(e){
      var sv = document.getElementById("plan"); if (!sv || !e.target.closest || !e.target.closest("#plan")) return;
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      var t = toMM(planPt(e)); clear();
      var err = applyFloor(t, first); if (err){ toast(err); }
      else toast(first ? "1階の階段を置きました（種類は階段を押して変えられます）" : "下り口を決めました");
      setTimeout(done, 400);
    };
    window.addEventListener("pointerdown", arm, true);
  }
  HB.__stairApply747 = applyFloor;   /* 確かめ用 */
  /* CAD-1089：新しい図面の階段の質問（imp1089）が使う。applyFloor と同じ決め方の「階段の部屋の四角」 */
  HB.__stairRect1089 = function(first){
    var lb = stairLabel(); if (!lb) return null; var R = rectAround(lb.p); if (!R) return null;
    if (first){ try { var up = Array.isArray(S.fl) && S.fl[(S.fi || 0) + 1] && S.fl[(S.fi || 0) + 1].snap; if (up){ var R2 = rectIn747(up, lb.p); if (R2){ var I = { x0: Math.max(R.x0, R2.x0), y0: Math.max(R.y0, R2.y0), x1: Math.min(R.x1, R2.x1), y1: Math.min(R.y1, R2.y1) }; if (I.x1 - I.x0 >= 600 && I.y1 - I.y0 >= 600) R = I; } } } catch(e){} }
    return R;
  };
  HB.__stairAsk480 = function(){
    try {
      var stepBtn = [].slice.call(document.querySelectorAll(".steps button")).find(function(x){ return /間取り/.test(x.textContent); });
      if (stepBtn) stepBtn.click();
      var two = Array.isArray(S.fl) && S.fl.length > 1;
      setTimeout(function(){ ask(0, true, function(){ if (two) ask(1, false, function(){ try { flSwitch(0); } catch(e){} }); }); }, 300);
    } catch(e){}
  };
})();
