
/* CAD-165: 室内図（展開図）で、部屋の外接矩形の辺に無い壁（L字の凹みの壁など）の面も出す。
   従来の roomFaces は部屋の外接矩形の4辺だけで面を作るため、凹みの壁に付いた窓・ドアが
   どの部屋の展開図にも出なかった（probe165m で再現・161〜164 全版で同一）。
   ここでは roomFaces を包み直し、本来の面は一切変えず、「部屋に接しているのに
   既存の面に含まれない壁の区間」だけを検出して、その区間の面を末尾に足す。
   矩形の部屋では追加はゼロ。データ形式・計算は無変更。 */
(function(){
  "use strict";
  if (typeof roomFaces !== "function" || roomFaces.__v165) return;
  function extraFaces165(sr, faces){
    var R = roomsCalc(); if (!R || !R.rooms || !sr.cells) return [];
    var cellSet = new Set(sr.cells);
    var st = R.st, bx = R.b.x0, by = R.b.y0, NX = R.NX;
    function cellIn(x, y){
      var ix = Math.floor((x - bx) / st), iy = Math.floor((y - by) / st);
      if (ix < 0 || iy < 0 || ix >= NX) return false;
      return cellSet.has(iy * NX + ix);
    }
    var p = pts(), walls = [];
    p.forEach(function(a, i){ walls.push({ k: i, a: a, c: p[(i + 1) % p.length] }); });
    (S.parts2D || []).forEach(function(q, i){ if (pState(q) !== "remove") walls.push({ k: 100 + i, a: [q.x1, q.y1], c: [q.x2, q.y2] }); });
    var g = fxProj(), out = [];
    walls.forEach(function(w){
      var dx = w.c[0] - w.a[0], dy = w.c[1] - w.a[1], L = Math.hypot(dx, dy); if (L < 1) return;
      var ux = dx / L, uy = dy / L, nx = -uy, ny = ux, OFF = 95;
      var runs = [], cur = null, nSeg = Math.max(1, Math.round(L / st));
      for (var si = 0; si < nSeg; si++){
        var u0 = L * si / nSeg, u1 = L * (si + 1) / nSeg, um = (u0 + u1) / 2;
        var mx = w.a[0] + ux * um, my = w.a[1] + uy * um;
        var inP = cellIn(mx + nx * OFF, my + ny * OFF), inM = cellIn(mx - nx * OFF, my - ny * OFF);
        var bord = inP !== inM, sideSign = inP ? 1 : -1;
        if (bord && cur && cur.sideSign === sideSign && Math.abs(cur.u1 - u0) < 1) cur.u1 = u1;
        else if (bord){ cur = { u0: u0, u1: u1, sideSign: sideSign }; runs.push(cur); }
        else cur = null;
      }
      runs.forEach(function(run){
        if (run.u1 - run.u0 < 50) return;
        var ivs = [[run.u0, run.u1]];
        faces.concat(out).forEach(function(F){
          if (!F.r || !F.o) return;
          F.pieces.forEach(function(pc){
            if (pc.k !== w.k) return;
            var po = F.o[0] * F.r[0] + F.o[1] * F.r[1];
            var pa = w.a[0] * F.r[0] + w.a[1] * F.r[1];
            var sgnF = (ux * F.r[0] + uy * F.r[1]) >= 0 ? 1 : -1;
            var cu0 = (pc.x0 + po - pa) * sgnF, cu1 = (pc.x1 + po - pa) * sgnF;
            var clo = Math.min(cu0, cu1), chi = Math.max(cu0, cu1), nxt = [];
            ivs.forEach(function(iv){
              if (chi <= iv[0] + 25 || clo >= iv[1] - 25){ nxt.push(iv); return; }
              if (clo > iv[0] + 25) nxt.push([iv[0], clo]);
              if (chi < iv[1] - 25) nxt.push([chi, iv[1]]);
            });
            ivs = nxt;
          });
        });
        ivs.forEach(function(iv){
          if (iv[1] - iv[0] < 50) return;
          var nOut = [ -run.sideSign * nx, -run.sideSign * ny ];
          var r = [ -nOut[1], nOut[0] ];
          var A = [ w.a[0] + ux * iv[0], w.a[1] + uy * iv[0] ], B = [ w.a[0] + ux * iv[1], w.a[1] + uy * iv[1] ];
          var pr = function(q){ return q[0] * r[0] + q[1] * r[1]; };
          var o = pr(A) <= pr(B) ? A : B, po = pr(o);
          var xa = pr(A) - po, xb = pr(B) - po;
          var fw = fxWall(g, w.k);
          var side = w.k >= 100 ? (((-nOut[0]) * -fw.uy + (-nOut[1]) * fw.ux) >= 0 ? 1 : -1) : 0;
          var sgn = (fw.ux * r[0] + fw.uy * r[1]) >= 0 ? 1 : -1;
          out.push({ n: nOut, r: r, o: o, len: iv[1] - iv[0], name: posWord(nOut), pieces: [ { k: w.k, x0: Math.min(xa, xb), x1: Math.max(xa, xb), H: fw.H, side: side, sgn: sgn } ] });
        });
      });
    });
    return out;
  }
  /* CAD-189: 面のピースを「その部屋に実際に接している区間」だけに切り取る（build189 の trimFaces189 verbatim）。
     実体はこの IIFE の局所に置き（全域へ名前は漏れない）、統合側（blk02 の roomFaces）が HB 経由で呼べる様に登録だけ出す。
     統合側では blk75 後段（__roomFacesPost75）の適用後・return の前に try/catch で適用される。 */
    var trimFaces189 = function(faces){
      var sr = (typeof selRoom === "function") ? selRoom() : null;
      if (!sr || !faces || !faces.length) return faces;
      var R = roomsCalc(); if (!R || !R.comp) return faces;
      var st = R.st || 50;
      faces.forEach(function(F){
        if (!F || !F.pieces || !F.pieces.length || !F.r || !F.o || !F.n) return;
        var out = [];
        F.pieces.forEach(function(pc){
          var len = pc.x1 - pc.x0;
          if (!(len > 0)){ out.push(pc); return; }
          var nS = Math.max(1, Math.ceil(len / st)), stepW = len / nS, runs = [], cur = null;
          for (var i = 0; i < nS; i++){
            var tc = pc.x0 + (i + 0.5) * stepW;
            var px = F.o[0] + F.r[0] * tc - F.n[0] * 95, py = F.o[1] + F.r[1] * tc - F.n[1] * 95;
            var rm = roomAt(px, py), inside = !!rm && rm.cid === sr.cid;
            var r0 = tc - stepW / 2, r1 = tc + stepW / 2;
            if (inside){ if (cur && Math.abs(cur[1] - r0) < 1) cur[1] = r1; else { cur = [r0, r1]; runs.push(cur); } }
            else cur = null;
          }
          runs.forEach(function(rn){
            var a = Math.max(pc.x0, rn[0]), b = Math.min(pc.x1, rn[1]);
            if (b - a < 50) return;
            var np = {}; for (var k in pc) np[k] = pc[k]; np.x0 = a; np.x1 = b; out.push(np);
          });
        });
        F.pieces = out;
      });
      return faces;
    };
  HB.__roomFacesTrim189 = trimFaces189;
  /* 旧 roomFaces 差し替え（別名関数 wrapped165・後段で extraFaces165 の面を concat）は段階1で blk02 の統合
     roomFaces へ畳み込み済み（後段として取り込み）。実体はこの IIFE の局所関数 extraFaces165 を使うため、
     統合側が HB 経由で呼べる様に登録だけ残す（registry の94種には含めない HB 内部専用の口）。 */
  HB.__roomFacesPost75 = function(faces){
    try {
      var sr = (typeof selRoom === "function") ? selRoom() : null;
      if (sr && faces && faces.length){
        var ex = extraFaces165(sr, faces);
        if (ex.length) faces = faces.concat(ex);
      }
    } catch(e){}
    return faces;
  };
  HB.__v165 = { extra: extraFaces165 };
})();
