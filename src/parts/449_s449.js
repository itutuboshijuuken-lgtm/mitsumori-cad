
/* ---------- CAD-662：新しい図面（zumen）1回目 ＝ 見るだけの平面図（2026-11-26 Claude）----------
   この部品は「Claudeの持ち場」。他のAIは中を直さず、直してほしい所はドライブのメモで送ること。
   ・やること：読む窓口 MADO.read() と、立体の形の一覧 RITTAI.plan() だけを読み、現場の図面と同じ描き方の平面図を見せる（見るだけ）。
     細い線（拡大しても太らない）／通り芯の一点鎖線と番付／外側に2段の寸法／部屋名と面積／図面名と縮尺の枠／既存・新設・撤去の描き分け。
   ・建具の記号は、今の図面と同じ決まりで描く（開く向き＝flip の1、吊元・戸袋の側＝flip の2、外壁のドアは内開きが基本、
     片引き戸は「開口の半分＋中方立＋戸袋の半分」、親子ドアは親7：子3、クローゼットは折れ戸の山形）。
   ・文字と寸法は重ならない置き方をする（重なる時は外の段へ送る）。文字の幅はその端末で実際に測る。文字は図面と一緒に拡大する。
   ・⋯の「新しい歩く画面（試験中）」が「入」の時だけ、⋯に「新しい図面を見る」が出る。切なら何も足さない・何も変わらない。
   ・1つの画面枠（#zumenRoot）の中だけで動く。「入り口」で新しい立体（RITTAI）を開き、立体の「とじる」で図面に戻る。
   ・保存データは読まない・書かない。保存キーは増やさない。見積・数量・耐力壁の計算には触れない。
   ・今回は見るだけ。設備・電気の記号、階の切り替え、描く・置くは次の回から。 */
(function(){
  "use strict";
  if (window.ZUMEN) return;
  var VER = 1, NS = "http://www.w3.org/2000/svg", V = null, G = null, vb = null, kNow = 0, sel = null, tmDraw = 0, wasOpen3d = false;
  var mctx = null, mfont = "", mcache = Object.create(null), mcount = 0;
  var TS = { dim: 150, room: 250, area: 175, bub: 185, title: 210, leg: 170 };   /* CAD-892（翔伍の指示 2026-12-03）：寸法の数字は小さいチップ側の大きさに統一（200→150） */   /* 文字の大きさ（図面のmm） */
  var TH_P0 = 120;   /* CAD-687：垂れ壁（別の記録）の厚み＝間仕切りと同じ（MADO の TH_P） */
  var ROW = 260, TXT = 150, IRO = "いろはにほへとちりぬるをわかよたれそつねならむうゐのおくやまけふこえて";
  var INK = "#18202A", SUB = "#5B6673", RED = "#C62828", NEWF = "#D5DAE0", ACC = "#2563B0";

  function mado(){ var m = window.MADO; return (m && typeof m.read === "function") ? m : null; }
  function rit(){ var r = window.RITTAI; return (r && typeof r.plan === "function") ? r : null; }
  function sw(){ try { return !!(window.WALK2 && window.WALK2.isOn()); } catch(e){ return false; } }
  function arr(a){ return Array.isArray(a) ? a : []; }
  function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }
  function warn(m, e){ try { console.warn("[ZUMEN] " + m, e || ""); } catch(x){} }
  function fam(){ if (!mfont){ try { mfont = getComputedStyle(document.body).fontFamily || "sans-serif"; } catch(e){ mfont = "sans-serif"; } } return mfont; }
  function tw(s, size, bold){   /* 文字の幅。その端末の字で実際に測る（測れない時だけ見積もり） */
    var key = (bold ? "b" : "n") + s, w = mcache[key], i, c;
    if (w === undefined){
      w = 0;
      try { if (!mctx) mctx = document.createElement("canvas").getContext("2d"); mctx.font = (bold ? "600" : "400") + " 100px " + fam(); if (String(mctx.font).indexOf("100px") < 0) throw 0; w = mctx.measureText(s).width / 100 * 1.04; } catch(e){ w = 0; }
      if (!(w > 0)){ w = 0; for (i = 0; i < s.length; i++){ c = s.charCodeAt(i); w += (c === 44 || c === 46) ? .34 : c < 128 ? .64 : 1.03; } }
      if (++mcount > 3000){ mcache = Object.create(null); mcount = 0; }
      mcache[key] = w;
    }
    return w * size;
  }
  function num(v){ var r = Math.round(v), s = Math.abs(v - r) > .05 ? (Math.round(v * 10) / 10).toFixed(1) : String(r), p = s.split("."); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ","); return p.join("."); }
  function polyArea(P){ var a = 0; for (var i = 0; i < P.length; i++){ var q = P[i], r = P[(i + 1) % P.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; }
  function inPoly(x, y, P){ var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++){ var xi = P[i][0], yi = P[i][1], xj = P[j][0], yj = P[j][1]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c; } return c; }
  function segD(x, y, a, b){ var ex = b[0] - a[0], ey = b[1] - a[1], L2 = ex * ex + ey * ey, t = L2 > 0 ? clamp(((x - a[0]) * ex + (y - a[1]) * ey) / L2, 0, 1) : 0; return Math.hypot(x - a[0] - ex * t, y - a[1] - ey * t); }
  function bbox(ps){ var b = [1e12, 1e12, -1e12, -1e12]; ps.forEach(function(p){ if (p[0] < b[0]) b[0] = p[0]; if (p[1] < b[1]) b[1] = p[1]; if (p[0] > b[2]) b[2] = p[0]; if (p[1] > b[3]) b[3] = p[1]; }); return b; }
  function hit(a, b, m){ return Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > m && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > m; }
  function M(p){ return p[0].toFixed(1) + " " + p[1].toFixed(1); }
  function ln(a, b){ return "M" + M(a) + "L" + M(b); }
  /* 建具の種類。今のアプリの typeOf と同じ見分け方（建具の無い開口だけ "gap" に分ける） */
  function tyOf(cat, name){
    if (cat === "クローゼット") return "closet";
    if (/玄関|勝手口/.test(cat)) return /引/.test(name) ? "hiki" : "door";
    if (cat === "室内ドア") return (name === "片引き戸" || /上吊り/.test(name)) ? "hiki" : name === "引違い戸" ? "chigai" : "door";
    return cat === "開口" ? "gap" : "win";
  }

  /* ===== 1. 置き方を決める（画面なしで動く。検査でそのまま見られる） ===== */
  /* 開口1つの記号。今の図面（drawPlan）と同じ決まり。cuts に「壁を抜く範囲」と「戸袋で壁が薄くなる範囲」を足す */
  function opSym(d, o, P, h, t, nIn, cuts){
    var cat = String(o.cat || ""), name = String(t.name || ""), raw = (t.raw && typeof t.raw === "object") ? t.raw : {}, ty = tyOf(cat, name), n = (o.flip & 1) ? -nIn : nIn,
        s0 = o.s0, s1 = o.s1, w = s1 - s0, mid = (s0 + s1) / 2, bx = [], j,
        sy = { id: o.id, k: ty, st: t.state === "exist" ? "ex" : "new", n: [-d.uy * n, d.ux * n], thin: "", bold: "", dash: "", dots: [], box: null, cut: null, leaf: [] };
    if (o.gone){ sy.k = "gone"; sy.st = "rm"; sy.dash = "M" + M(P(s0, -h)) + "L" + M(P(s1, -h)) + "L" + M(P(s1, h)) + "L" + M(P(s0, h)) + "Z"; return sy; }
    var kata = (cat === "室内ドア" && ty === "hiki") ? { out: raw.frame === "outset", pk: !!(o.flip & 2) } : null, c0 = s0, c1 = s1;
    if (kata){ if (kata.pk) c0 = mid; else c1 = mid; }   /* 片引き戸は、開口の半分だけ壁を抜く */
    cuts.push({ s0: c0, s1: c1, k: "open", n: 0 }); sy.cut = [P(c0, 0), P(c1, 0)];
    function leaf(hs, os, len){   /* 扉1枚：吊元から開いた扉の線と、開く軌跡の弧 */
      var H = P(hs, 0), T = P(hs, n * len), O = P(os, 0), sweep = (sy.n[0] * (O[1] - H[1]) - sy.n[1] * (O[0] - H[0])) > 0 ? 1 : 0;
      sy.bold += ln(H, T); sy.thin += "M" + M(T) + "A" + len.toFixed(1) + " " + len.toFixed(1) + " 0 0 " + sweep + " " + M(O);
      bx.push(H, T, O, P(os, n * len)); sy.leaf.push({ H: H, T: T, O: O });
    }
    if (ty === "door"){
      if (/親子/.test(name)){ var fl = !!(o.flip & 2), wp = Math.round(w * .7 / 5) * 5, hp = fl ? s1 : s0, hc = fl ? s0 : s1, mm = hp + (fl ? -1 : 1) * wp; leaf(hp, mm, wp); leaf(hc, mm, w - wp); }
      else if (o.flip & 2) leaf(s1, s0, w); else leaf(s0, s1, w);
    } else if (ty === "hiki" && kata){
      var oa = kata.pk ? mid : s0, pka = kata.pk ? s0 : mid, dir = kata.pk ? -1 : 1, cc = oa + w / 4;
      var arrow = function(off){ var t0 = cc - dir * w * .13, hd = cc + dir * w * .13; sy.thin += ln(P(t0, n * off), P(hd, n * off)) + "M" + M(P(hd - dir * 110, n * off + 48)) + "L" + M(P(hd, n * off)) + "L" + M(P(hd - dir * 110, n * off - 48)); };
      sy.thin += ln(P(mid, -55), P(mid, 55));   /* 中方立 */
      if (kata.out){ sy.bold += ln(P(s0, n * 110), P(s1, n * 110)); arrow(80); bx.push(P(s0, 0), P(s1, n * 130)); }   /* アウトセット：扉は壁の面の外を走る */
      else {
        var both = raw.tob581 === "both", off = both ? 0 : h / 2;
        cuts.push({ s0: pka, s1: pka + w / 2, k: both ? "pk2" : "pk1", n: n });
        sy.bold += ln(P(oa, n * 35), P(oa + w / 2, n * 35));                  /* 閉じた扉 */
        sy.dash += ln(P(pka, n * off), P(pka + w / 2, n * off));              /* 戸袋に入った扉 */
        arrow(90);
        sy.thin += ln(P(cc, -350), P(cc, 350)); sy.dots.push(P(cc, -350), P(cc, 350));   /* 有効開口のセンター（両端に丸） */
        bx.push(P(cc - 120, -380), P(cc + 120, 380), P(oa, 0), P(oa + w / 2, n * 120));
      }
    } else if (ty === "hiki" || ty === "chigai"){
      var half = ty === "chigai" ? w / 2 + 20 : w;
      sy.bold += ln(P(s0, n * 35), P(s0 + half, n * 35));
      if (ty === "chigai") sy.bold += ln(P(s1, -n * 35), P(s1 - half, -n * 35));
      bx.push(P(s0, -60), P(s1, 60));
    } else if (ty === "closet"){
      var k = w > 1200 ? 4 : 2, dd = w / k, pth = "M" + M(P(s0, 0));
      for (j = 1; j <= k; j++) pth += "L" + M(P(s0 + dd * (j - .5), n * dd * .5)) + "L" + M(P(s0 + dd * j, 0));
      sy.thin += pth; bx.push(P(s0, 0), P(s1, n * dd * .5));
    } else if (ty === "win"){
      sy.thin += ln(P(s0, -h), P(s1, -h)) + ln(P(s0, h), P(s1, h)) + ln(P(s0, 0), P(s1, 0));
      if (t.work === "ip") sy.thin += ln(P(s0, n * 110), P(s1, n * 110));   /* 内窓 */
      /* CAD-704：窓の付属（sa.acc）を外側に描く。雨戸＝細い四角（窓シャッターは中に点線）、面格子＝格子（150ごと）、霧除け＝窓の上の庇なので点線（上にある物の書き方） */
      if (raw.acc && typeof raw.acc === "object"){
        var oo = -nIn, AC = raw.acc, rc = function(a0, a1, b0, b1){ return ln(P(a0, oo * b0), P(a1, oo * b0)) + ln(P(a1, oo * b0), P(a1, oo * b1)) + ln(P(a1, oo * b1), P(a0, oo * b1)) + ln(P(a0, oo * b1), P(a0, oo * b0)); }, gx = h + 20;
        if (AC.amado){ sy.thin += rc(s0, s1, h + 20, h + 90); if (AC.amado === "e") sy.dash += ln(P(s0, oo * (h + 55)), P(s1, oo * (h + 55))); bx.push(P(s0, oo * (h + 90)), P(s1, oo * h)); gx = h + 110; }
        if (AC.koshi){ var g1 = gx + 70; sy.thin += ln(P(s0, oo * g1), P(s1, oo * g1)); for (j = 0; j * 150 <= w + .5; j++) sy.thin += ln(P(Math.min(s1, s0 + j * 150), oo * gx), P(Math.min(s1, s0 + j * 150), oo * g1)); bx.push(P(s0, oo * g1), P(s1, oo * h)); }
        if (AC.kiri){ var kd = h + 300; sy.dash += ln(P(s0 - 100, oo * kd), P(s1 + 100, oo * kd)) + ln(P(s0 - 100, oo * h), P(s0 - 100, oo * kd)) + ln(P(s1 + 100, oo * h), P(s1 + 100, oo * kd)); bx.push(P(s0 - 100, oo * kd), P(s1 + 100, oo * h)); }
      }
    }
    if (bx.length) sy.box = bbox(bx);
    return sy;
  }
  function pack(items, gap){   /* 重なる物を外の段へ送る。items は位置の順。[lo, hi] を持つ */
    var ends = []; items.forEach(function(it){ var r = 0; while (ends[r] !== undefined && ends[r] > it.lo - gap) r++; ends[r] = it.hi; it.row = r; });
    return Math.max(1, ends.length);
  }
  function layout(){
    var m = mado(), r3 = rit(); if (!m || !r3) return { ok: false, why: !m ? "no-mado" : "no-rittai" };
    var rd = m.read(); if (!rd || !rd.ok) return { ok: false, why: (rd && rd.why) || "read" };
    if (rd.empty) return { ok: true, empty: true };
    var rp = r3.plan(); if (!rp || !rp.ok || rp.empty) return { ok: false, why: "no-plan" };
    var B = rd.box, L = { ok: true, rev: rd.rev, pid: rd.pid, mode: rd.mode, box: B, walls: [], ghosts: [], ops: [], chains: [], dims: [], ticks: [], bubbles: [], labels: [], rooms: [], title: null, legend: null, ext: null };
    var wallBy = Object.create(null), sashBy = Object.create(null), xs = [], ys = [], hasEx = false, hasRm = false, avoid = [], legW = 0;
    var OUT = (Array.isArray(rd.outline) && rd.outline.length >= 3) ? rd.outline : null;
    /* 文字と寸法の段の大きさは、家の大きさに合わせる（紙の図面で、大きい家ほど縮尺を小さくして字の大きさは保つのと同じ。全体を見た時に字が読める） */
    var f = clamp(Math.max(B.x1 - B.x0 + 2600, (B.y1 - B.y0 + 3000) * .53) / 9000, .8, 1.6), ts = { dim: TS.dim * f, room: TS.room * f, area: TS.area * f, bub: TS.bub * f, title: TS.title * f, leg: TS.leg * f }, row = ROW * f, txt = TXT * f;
    L.f = f;
    arr(rd.walls).forEach(function(w){ if (w.id) wallBy[w.id] = w; });
    arr(rd.things).forEach(function(t){ if (t.list === "sashes" && t.id) sashBy[t.id] = t; });
    function axis(list, v){ if (!list.some(function(q){ return Math.abs(q - v) < 12; })) list.push(v); }
    function label(k, text, cx, cy, size, rot, extra){   /* 文字を1つ登録する。bx＝文字の占める四角 */
      var w = tw(text, size, k === "room" || k === "title"), hw = (rot ? size : w) / 2, hh = (rot ? w : size) / 2, o = { k: k, text: text, cx: cx, cy: cy, size: size, rot: rot ? 1 : 0, bx: [cx - hw, cy - hh, cx + hw, cy + hh] };
      if (extra) for (var e in extra) o[e] = extra[e];
      L.labels.push(o); return o;
    }
    /* CAD-785：斜めの外壁の角は、箱の端を伸ばす・止めるでは すき間や出っぱりが出るので、両方の壁を角の二等分線で切る（留め）。
       直角の角と一直線の続きは今まで通り（null を返す）。返すのは「壁の芯からのずれ t の線が、角で止まる位置 s」の関数 */
    function miter785(d, mw, atB){
      try {
        if (!mw || mw.t !== "e" || !OUT) return null;
        var n = OUT.length, j = atB ? (mw.i + 1) % n : (mw.i - 1 + n) % n, x = null;
        arr(rd.walls).forEach(function(w){ if (w.t === "e" && w.i === j && w.state !== "remove" && w.form !== "open" && isFinite(w.ux) && isFinite(w.uy)) x = w; });
        if (!x) return null;
        var dot = d.ux * x.ux + d.uy * x.uy; if (Math.abs(dot) < .02 || Math.abs(dot) > .98) return null;
        var C = atB ? [d.a[0] + d.ux * d.len, d.a[1] + d.uy * d.len] : d.a, Cx = atB ? x.a : [x.a[0] + x.ux * x.len, x.a[1] + x.uy * x.len];
        if (Math.hypot(C[0] - Cx[0], C[1] - Cx[1]) > 3) return null;
        var cr = function(a, b){ return a[0] * b[1] - a[1] * b[0]; }, u = [d.ux, d.uy], v = [x.ux, x.uy], den = cr(u, v), rt = (+x.th || +d.th) / (+d.th || 1);
        if (Math.abs(den) < 1e-6) return null;
        return function(t){ var q = [-x.uy * t * rt + d.uy * t, x.ux * t * rt - d.ux * t]; return (atB ? d.len : 0) + cr(q, v) / den; };
      } catch(e){ return null; }
    }
    /* 壁と開口（立体と同じ形）。開口の所で壁を切り、片引き戸の戸袋の所は壁を薄くする */
    arr(rp.units).forEach(function(u){
      if (u.kind !== "wall") return;
      var d = JSON.parse(u.sig.slice(4)), h = d.th / 2, P = function(s, t){ return [d.a[0] + d.ux * s - d.uy * t, d.a[1] + d.uy * s + d.ux * t]; };
      if (d.ghost){ hasRm = true; L.ghosts.push([P(0, -h), P(d.len, -h), P(d.len, h), P(0, h)]); return; }
      if (Math.abs(d.ux) < .01) axis(xs, d.a[0]); else if (Math.abs(d.uy) < .01) axis(ys, d.a[1]);
      else { axis(xs, d.a[0]); axis(ys, d.a[1]); axis(xs, d.a[0] + d.ux * d.len); axis(ys, d.a[1] + d.uy * d.len); }   /* CAD-785：斜めの壁は両端の位置に通り芯（横・縦のずれが寸法に出る） */
      var mw = wallBy[d.id] || {}, st = d.form === "tare" ? "hang" : d.form === "koshi" ? "low" : mw.state === "exist" ? "ex" : "new", nIn = 1, cuts = [], lo = -d.e0, hi = d.len + d.e1, bp = [lo, hi], prev = null, segsW = [], i;
      if (st === "ex") hasEx = true;
      /* 外壁のドアは内開きが基本：壁の真ん中から50mm入った点が家の中かで、内側の向きを決める（今の図面と同じ） */
      if (mw.t === "e" && OUT && !inPoly(d.a[0] + d.ux * d.len / 2 - d.uy * 50, d.a[1] + d.uy * d.len / 2 + d.ux * 50, OUT)) nIn = -1;
      d.ops.forEach(function(o){ var sy = opSym(d, o, P, h, sashBy[o.id] || {}, nIn, cuts); if (sy.k === "gone") hasRm = true; if (sy.box) avoid.push(sy.box); L.ops.push(sy); });
      cuts.forEach(function(c){ bp.push(clamp(c.s0, lo, hi), clamp(c.s1, lo, hi)); });
      bp.sort(function(a, b){ return a - b; });
      for (i = 0; i < bp.length - 1; i++){
        var a0 = bp[i], b0 = bp[i + 1]; if (b0 - a0 < .5) continue;
        var mid = (a0 + b0) / 2, kind = "full", cn = 0;
        cuts.forEach(function(c){ if (mid > c.s0 && mid < c.s1){ if (c.k === "open") kind = "open"; else if (kind !== "open"){ kind = c.k; cn = c.n; } } });
        if (kind === "open"){ prev = null; continue; }
        if (prev && prev.kind === kind && prev.cn === cn && Math.abs(prev.b - a0) < .5){ prev.b = b0; continue; }
        prev = { a: a0, b: b0, kind: kind, cn: cn }; segsW.push(prev);
      }
      var m0 = miter785(d, mw, false), m1 = miter785(d, mw, true);   /* CAD-785：斜めの角は留め（角の二等分線で切る） */
      segsW.forEach(function(q){
        var sA = function(t){ return (m0 && q.a <= lo + .5) ? Math.min(m0(t), q.b) : q.a; }, sB = function(t){ return (m1 && q.b >= hi - .5) ? Math.max(m1(t), q.a) : q.b; };
        var rect = function(t0, t1){ L.walls.push({ id: d.id, st: st, p: [P(sA(t0), t0), P(sB(t0), t0), P(sB(t1), t1), P(sA(t1), t1)] }); };
        if (q.kind === "full") rect(-h, h); else if (q.kind === "pk1") rect(Math.min(-q.cn * h, 0), Math.max(-q.cn * h, 0)); else { rect(-h, -28); rect(28, h); }
      });
    });
    /* CAD-687：垂れ壁（別の記録）。間仕切りの形の垂れ壁と同じ、細い点線の壁で描く */
    arr(rd.things).forEach(function(t){
      if (t.list !== "tare") return;
      var dx = t.x1 - t.x0, dy = t.y1 - t.y0, ln0 = Math.hypot(dx, dy); if (!(ln0 > 1)) return;
      var ux = dx / ln0, uy = dy / ln0, hh = TH_P0 / 2, Q = function(s0, t0){ return [t.x0 + ux * s0 - uy * t0, t.y0 + uy * s0 + ux * t0]; };
      var pp = [Q(0, -hh), Q(ln0, -hh), Q(ln0, hh), Q(0, hh)];
      L.walls.push({ id: "tare#" + t.i, st: "hang", p: pp }); avoid.push(bbox(pp));
    });
    L.ghosts.forEach(function(p){ avoid.push(bbox(p)); });   /* 撤去の壁（赤い点線）の上にも部屋名を置かない */
    /* 外へ開くドアなど、建物の外にはみ出す記号の大きさ。寸法の段・図面名の枠は、その外に置く */
    var out = { t: 0, l: 0, r: 0, b: 0 };
    L.ops.forEach(function(o){ if (!o.box) return; out.t = Math.max(out.t, B.y0 - o.box[1]); out.l = Math.max(out.l, B.x0 - o.box[0]); out.r = Math.max(out.r, o.box[2] - B.x1); out.b = Math.max(out.b, o.box[3] - B.y1); });
    axis(xs, B.x0); axis(xs, B.x1); axis(ys, B.y0); axis(ys, B.y1);
    xs = xs.filter(function(v){ return v >= B.x0 - 5 && v <= B.x1 + 5; }).sort(function(a, b){ return a - b; });
    ys = ys.filter(function(v){ return v >= B.y0 - 5 && v <= B.y1 + 5; }).sort(function(a, b){ return a - b; });

    /* 寸法2段と番付。上（横の寸法）と左（縦の寸法） */
    function side(vals, horiz){
      var base = horiz ? B.y0 : B.x0, segs = [], i, bubs = [], HT = ts.dim / 2, n = vals.length;
      for (i = 0; i < n - 1; i++){ var t = num(vals[i + 1] - vals[i]), w = tw(t, ts.dim), c = (vals[i] + vals[i + 1]) / 2; segs.push({ a: vals[i], b: vals[i + 1], c: c, text: t, lo: c - w / 2, hi: c + w / 2 }); }
      var rows1 = pack(segs, 70 * f), l1 = base - Math.max(480 * f, (horiz ? out.t : out.l) + 220), top1 = l1 - txt - (rows1 - 1) * row - HT, two = segs.length > 1, l2 = top1 - 130 * f, far = two ? l2 - txt - HT : top1;
      function put(text, c, off){ return horiz ? label("dim", text, c, off, ts.dim, 0) : label("dim", text, off, c, ts.dim, 1); }
      function dline(a, b, off){ L.dims.push(horiz ? [a, off, b, off] : [off, a, off, b]); }
      dline(vals[0], vals[n - 1], l1);
      vals.forEach(function(v){ L.ticks.push(horiz ? [v, l1] : [l1, v]); });
      segs.forEach(function(s){ put(s.text, s.c, l1 - txt - s.row * row); });
      if (two){
        dline(vals[0], vals[n - 1], l2); L.ticks.push(horiz ? [vals[0], l2] : [l2, vals[0]]); L.ticks.push(horiz ? [vals[n - 1], l2] : [l2, vals[n - 1]]);
        var big = segs.slice().sort(function(p, q){ return (q.b - q.a) - (p.b - p.a); })[0];
        put(num(vals[n - 1] - vals[0]), big.c, l2 - txt);   /* 全長の数字は、通り芯の線にかからないよう、いちばん広い区間の上に置く */
      }
      /* 番付：910の升目に乗る通りだけ、丸に入れる */
      var rb = ts.bub * .92, step = rb * 2 + 50 * f;
      var P957 = (typeof MOD !== "undefined" && MOD) ? MOD * 4 : 910; vals.forEach(function(v){ var g = (v - vals[0]) / P957, gi = Math.round(g);   /* CAD-957：モジュール（910／1000） */ if (Math.abs(g - gi) > .02) return; var t = horiz ? String(gi + 1) : (IRO.charAt(gi) || String(gi + 1)); bubs.push({ v: v, text: t, lo: v - rb, hi: v + rb }); });
      var rowsB = pack(bubs, 50 * f);
      bubs.forEach(function(b){ var c = far - 110 * f - rb - b.row * step; L.bubbles.push(horiz ? { x: b.v, y: c, r: rb } : { x: c, y: b.v, r: rb }); if (horiz) label("bub", b.text, b.v, c, ts.bub, 0); else label("bub", b.text, c, b.v, ts.bub, 0); });
      var tail = (horiz ? B.y1 : B.x1) + 420;
      vals.forEach(function(v){ var bb = null; bubs.forEach(function(b){ if (b.v === v) bb = b; }); var from = bb ? far - 110 * f - bb.row * step : far - 60 * f; L.chains.push(horiz ? [v, from, v, tail] : [from, v, tail, v]); });
      return far - 110 * f - rowsB * step - 60 * f;
    }
    var top = side(xs, true), left = side(ys, false);

    /* 部屋名と面積：部屋のいちばん広い所に置く。建具の記号（開く軌跡など）にかかる所は避ける */
    var naka = null, naka1230 = function(){ if (!naka){ try { naka = window.ZSYM && ZSYM.naka ? ZSYM.naka(rd, f) : []; } catch(eN){ naka = []; } } return naka; };
    L.avoidOp = avoid.slice();   /* CAD-1230：戸の開く所など（記号の字は、できれば避ける） */
    try { if (window.ZSYM && window.ZSYM.boxes) window.ZSYM.boxes(rd, f).forEach(function(b){ avoid.push(b); }); } catch(eZ){ warn("記号の範囲", eZ); }   /* CAD-669：部屋名は設備・照明・コンセントの記号も避ける */
    arr(rd.rooms).forEach(function(r){
      if (!Array.isArray(r.poly) || r.poly.length < 3) return;
      var P2 = r.poly, a = Math.abs(polyArea(P2)), xs2 = P2.map(function(q){ return q[0]; }), ys2 = P2.map(function(q){ return q[1]; }), x0 = Math.min.apply(null, xs2), x1 = Math.max.apply(null, xs2), y0 = Math.min.apply(null, ys2), y1 = Math.max.apply(null, ys2), best = null, i, j;
      var holes = arr(r.holes).filter(function(hh){ return Array.isArray(hh) && hh.length >= 3; }), rings = [P2].concat(holes);
      holes.forEach(function(hh){ a -= Math.abs(polyArea(hh)); });
      var name = String(r.disp || r.name || r.label || ""), m2 = a / 1e6, at = m2.toFixed(1) + "㎡", jo = "（" + jo958(m2).toFixed(1) + "帖）", nameW = Math.max(name ? tw(name, ts.room, true) : 0, tw(/帖|畳/.test(name) ? at : at + jo, ts.area)), nh = name ? (ts.room + ts.area) * .62 : ts.area * .6;
      for (i = 1; i < 12; i++) for (j = 1; j < 12; j++){
        var x = x0 + (x1 - x0) * i / 12, y = y0 + (y1 - y0) * j / 12; if (!inPoly(x, y, P2)) continue;
        if (holes.some(function(Q){ return inPoly(x, y, Q); })) continue;
        var dmin = 1e9; rings.forEach(function(Q){ for (var k = 0; k < Q.length; k++){ var dd = segD(x, y, Q[k], Q[(k + 1) % Q.length]); if (dd < dmin) dmin = dd; } });
        var hw = 1e9, k2; for (k2 = 0; k2 < P2.length; k2++){ var pa = P2[k2], pb = P2[(k2 + 1) % P2.length]; if (Math.abs(pa[0] - pb[0]) < 1 && ((pa[1] > y) !== (pb[1] > y))) hw = Math.min(hw, Math.abs(pa[0] - x)); }
        if (hw > 1e8) hw = dmin;
        var sc = dmin + Math.min(hw, 2500) * .35, nw = Math.min(nameW, Math.max(2 * Math.min(hw, 4000) - 240, 260)) / 2, bxc = [x - nw, y - nh, x + nw, y + nh];   /* 横に広い所を少し優先 */
        var hitAv = avoid.some(function(q){ return hit(q, bxc, 1); }); if (hitAv) sc *= .3;
        if (!best || sc > best.sc) best = { x: x, y: y, sc: sc, d: dmin, hw: hw, hit: hitAv };
      }
      if (!best) return;
      if (best.hit && /階段|吹抜|吹き抜け/.test(name)) return;   /* CAD-748：階段の絵で埋まった階段の部屋は、部屋名を出さない（絵の「上り／下り」で分かる。重ねると字が読めない） */
      /* CAD-1230：いちばん広い所でも記号・壁に掛かる時は、細かく探し直す（2段の四角が、記号にも壁にも掛からない所。無ければ字を 0.85・0.7 に小さく）。見つからなければ今まで通り */
      if (name){
        var bN = [best.x - Math.min(nameW, Math.max(2 * Math.min(best.hw, 4000) - 240, 260)) / 2, best.y - nh, best.x + Math.min(nameW, Math.max(2 * Math.min(best.hw, 4000) - 240, 260)) / 2, best.y + nh];
        var onW = function(b){ return rings.some(function(Q){ return Q.some(function(p, k){ var q = Q[(k + 1) % Q.length], m = 105, vx = q[0] - p[0], vy = q[1] - p[1], t0 = 0, t1 = 1, ok = [[-vx, p[0] - (b[0] - m)], [vx, b[2] + m - p[0]], [-vy, p[1] - (b[1] - m)], [vy, b[3] + m - p[1]]].every(function(e){ if (Math.abs(e[0]) < 1e-9) return e[1] > 0; var r = e[1] / e[0]; if (e[0] < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); return t0 < t1; }); return ok; }); }); };
        if (best.hit || onW(bN)){
          var AV = L.avoidOp.concat(naka1230()), fd = null, vs = [[1, at + jo], [1, at], [.85, at], [.7, at]]; if (/帖|畳/.test(name)) vs.shift();
          vs.some(function(v){ var w2 = Math.max(tw(name, ts.room * v[0], true), tw(v[1], ts.area * v[0])) / 2, h2 = (ts.room + ts.area) * .62 * v[0];
            for (var i3 = 1; i3 < 36; i3++) for (var j3 = 1; j3 < 36; j3++){ var x3 = x0 + (x1 - x0) * i3 / 36, y3 = y0 + (y1 - y0) * j3 / 36; if (!inPoly(x3, y3, P2) || holes.some(function(Q){ return inPoly(x3, y3, Q); })) continue;
              var b3 = [x3 - w2, y3 - h2, x3 + w2, y3 + h2]; if (AV.some(function(q){ return hit(q, b3, 1); }) || onW(b3)) continue;
              var d3 = 1e9; rings.forEach(function(Q){ for (var k4 = 0; k4 < Q.length; k4++) d3 = Math.min(d3, segD(x3, y3, Q[k4], Q[(k4 + 1) % Q.length])); }); if (!fd || d3 > fd.d) fd = { x: x3, y: y3, d: d3, k: v[0], t: v[1] }; }
            return !!fd; });
          if (fd){ var a1 = ts.room * fd.k, a2 = ts.area * fd.k; label("room", name, fd.x, fd.y - a2 * .62, a1, 0, { room: r.id }); label("area", fd.t, fd.x, fd.y + a1 * .62, a2, 0, { room: r.id });
            L.rooms.push({ id: r.id, name: name, poly: P2, holes: holes, area: Math.round(m2 * 100) / 100, at: [fd.x, fd.y] }); return; }
        }
      }
      var avail = Math.max(2 * Math.min(best.hw, 4000) - 240, 260);
      var s1 = name ? ts.room * clamp(avail / tw(name, ts.room, true), .5, 1) : 0, t2 = /帖|畳/.test(name) ? at : at + jo;
      if (tw(t2, ts.area) > avail) t2 = at;
      var s2 = ts.area * clamp(avail / tw(t2, ts.area), .5, 1), two = name && tw(t2, s2) <= avail + 1 && best.d * 2 > s1 + s2 + 140 * f;
      if (name) label("room", name, best.x, best.y - (two ? s2 * .62 : 0), s1, 0, { room: r.id });
      if (!name || two) label("area", t2, best.x, best.y + (name ? s1 * .62 : 0), s2, 0, { room: r.id });
      L.rooms.push({ id: r.id, name: name, poly: P2, holes: holes, area: Math.round(m2 * 100) / 100, at: [best.x, best.y] });
    });

    /* 図面名と縮尺の枠、凡例 */
    var fl = "1階"; arr(rd.floors).forEach(function(f){ if (f.cur && f.name) fl = String(f.name); });
    var t3 = "平面図　S=1:100", w1 = tw(fl, ts.title, true) + 260 * f, w3 = tw(t3, ts.title, true) + 300 * f, ty = B.y1 + Math.max(560, out.b + 260), hh = 440 * f;
    L.title = { x: B.x0, y: ty, w1: w1, w: w1 + w3, h: hh };
    label("title", fl, B.x0 + w1 / 2, ty + hh / 2, ts.title, 0); label("title", t3, B.x0 + w1 + w3 / 2, ty + hh / 2, ts.title, 0);
    /* CAD-816（翔伍 11/30「坪表示を図面の下の1/100の所に、本物の図面っぽく。建築面積とかの欄も作っておいて。今出せる延べ床だけ、1階2階別々に」）：
       図面名の枠のすぐ下に面積表。左：1階・2階・延べ床面積（㎡と坪）、右：敷地面積・建築面積・建ぺい率・容積率（今は「―」。あとで入れる） */
    var hT = hh, AR = (window.AREA816 && AREA816.get) ? AREA816.get() : null;
    if (AR){ try {
      var fa = function(v){ return v > 0 ? v.toFixed(2) + "㎡（" + (v * 0.3025).toFixed(2) + "坪）" : "―"; };
      var cL = [["1階床面積", fa(AR.f1)], ["2階床面積", AR.two ? fa(AR.f2) : "―"], ["延べ床面積", fa(AR.f1 + (AR.two ? AR.f2 : 0))], ["施工床面積", "―"]];
      var cR = [["敷地面積", "―"], ["建築面積", "―"], ["建ぺい率", "―"], ["容積率", "―"]];
      var pad = 200 * f, sz = ts.leg, mw = function(a, i){ return a.reduce(function(m, r){ return Math.max(m, tw(r[i], sz)); }, 0) + pad * 2; };
      var c1 = mw(cL, 0), c2 = mw(cL, 1), c3 = mw(cR, 0), c4 = Math.max(mw(cR, 1), 1400 * f), rh = Math.max(sz * 2.1, hh * .62), tw2 = c1 + c2 + c3 + c4;
      var x0 = B.x0, y0 = ty + hh;
      L.tbl = { x: x0, y: y0, w: tw2, h: rh * 4, rh: rh, cols: [c1, c1 + c2, c1 + c2 + c3] };
      cL.forEach(function(r, i){ var cy = y0 + rh * (i + .5); label("leg", r[0], x0 + c1 / 2, cy, sz, 0); label("leg", r[1], x0 + c1 + c2 / 2, cy, sz, 0); });
      cR.forEach(function(r, i){ var cy = y0 + rh * (i + .5); label("leg", r[0], x0 + c1 + c2 + c3 / 2, cy, sz, 0); label("leg", r[1], x0 + c1 + c2 + c3 + c4 / 2, cy, sz, 0); });
      hT = hh + rh * 4;
    } catch(eA){ warn("面積表", eA); } }
    if (rd.mode === "rf" || hasEx || hasRm){
      var lx = B.x0, ly = ty + hT + 330 * f, it = [];
      [["ex", "既存"], ["new", "新設"], ["rm", "撤去"]].forEach(function(q){ var w = tw(q[1], ts.leg); it.push({ k: q[0], x: lx, y: ly }); label("leg", q[1], lx + 520 * f + w / 2, ly, ts.leg, 0); lx += 520 * f + w + 330 * f; });
      L.legend = it; legW = lx;
    }
    /* CAD-789：床の仕上げを細い線の柄で（窓口の things の tatami＝部屋の床・床の一部分・畳）。使った柄は凡例に。翔伍「床の仕上げ決めてもどうなってるかわからない」 */
    var FP = window.FLPAT789, flBot = 0; L.floors = []; L.flLeg = [];
    if (FP) try {
      var used = [];
      var NM893 = {}, SW893 = {}; L.steps893 = [];
      arr(rd.things).forEach(function(t){ if (t.list !== "tatami" || t.state === "remove" || ![t.x0, t.y0, t.x1, t.y1].every(isFinite)) return; var k = String(t.kind || "tatami"); if (k.indexOf("tatami") >= 0) k = "tatami";
        /* CAD-895（翔伍 12/04）：置き床・座上げは図面に何も出ていなかった。上に張った仕上げの柄で描き、段差の線で囲み、凡例に「置き床（畳）FL+100」と書く */
        if (k === "flAge" || k === "flOki"){ var rw = (t.raw && typeof t.raw === "object") ? t.raw : {}, dt = rw.det || {}, fn = String(rw.fin || dt.fin || (k === "flAge" ? "tatami" : "")), hv = +(rw.h != null ? rw.h : dt.h) || (k === "flAge" ? 300 : 100); if (fn.indexOf("tatami") >= 0) fn = "tatami"; if (fn === "flSheet") fn = "flComp";
          var sx0 = Math.min(t.x0, t.x1), sx1 = Math.max(t.x0, t.x1), sy0 = Math.min(t.y0, t.y1), sy1 = Math.max(t.y0, t.y1); if (sx1 - sx0 >= 50 && sy1 - sy0 >= 50) L.steps893.push({ x0: sx0, y0: sy0, x1: sx1, y1: sy1 });
          var skey = "step:" + k + ":" + fn + ":" + hv; if (!FP.has(fn)) return; NM893[skey] = (k === "flAge" ? "小上がり" : "置き床") + "（" + (FP.names[fn] || fn) + "）FL+" + hv; SW893[skey] = fn;
          var sq = { k: fn, x0: sx0, y0: sy0, x1: sx1, y1: sy1 }; try { var hx893 = window.tkHex827 && tkHex827(rw.tk388); if (hx893 && fn !== "tatami") sq.hex = hx893; } catch(e){} if (sx1 - sx0 >= 50 && sy1 - sy0 >= 50){ L.floors.push(sq); if (used.indexOf(skey) < 0) used.push(skey); } return; }
        if (!FP.has(k)) return;
        var x0 = Math.min(t.x0, t.x1), x1 = Math.max(t.x0, t.x1), y0 = Math.min(t.y0, t.y1), y1 = Math.max(t.y0, t.y1); if (x1 - x0 < 50 || y1 - y0 < 50) return; var fq = { k: k, x0: x0, y0: y0, x1: x1, y1: y1 }; try { var hx827 = window.tkHex827 && t.raw && tkHex827(t.raw.tk388); if (hx827) fq.hex = hx827; } catch(e){} try { if (!fq.hex && k === "flCF" && t.raw && t.raw.pat888 && window.FL888 && FL888.cfHex){ var hc61 = FL888.cfHex(t.raw.pat888); if (hc61) fq.hex = hc61; } } catch(e){}   /* CAD-1162：CFは選んだ色み */ try { if (window.KCUT781 && KCUT781.at) fq.pts = KCUT781.at(x0, y0, x1, y1); } catch(e){} L.floors.push(fq);   /* CAD-795：角の斜め・R の形も持たせる */ if (used.indexOf(k) < 0) used.push(k); });
      /* 床を決めていない部屋は、家全体の標準の床（flType）の柄。浴室・階段・吹抜・玄関の土間には描かない（標準の床ではないため） */
      var base = String((rd.base && rd.base.flType) || "floorFin"); if (base === "flSheet") base = "flComp"; L.flDef = [];
      /* CAD-1108（翔伍 12/14「ここにヘリンボーンがでるということはどこかに使われてる」）：凡例は図面で見えている床だけ。
         標準の床は、部屋が床の範囲で全部埋まっていても下に敷いて描くので、見えている所（壁ぎわ120・階段の下・階段の穴を除いて、どの床の範囲にも入っていない所が0.1㎡以上）がある時だけ凡例に出す */
      var HID1108 = []; try { HID1108 = window.HIDE1108 ? HIDE1108(rd.fi, true) : []; } catch(eH){ HID1108 = []; }
      var seen1108 = function(P, H, b){
        if (!Array.isArray(P) || P.length < 3) return false; var n = 0, x, y, k, dm, dd, inR = function(q){ return x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1; };
        for (y = b[1] + 50; y < b[3]; y += 100) for (x = b[0] + 50; x < b[2]; x += 100){
          if (!inPoly(x, y, P) || arr(H).some(function(Q){ return Array.isArray(Q) && Q.length >= 3 && inPoly(x, y, Q); })) continue;
          dm = 1e9; for (k = 0; k < P.length; k++){ dd = segD(x, y, P[k], P[(k + 1) % P.length]); if (dd < dm) dm = dd; } if (dm < 120) continue;
          if (L.floors.some(inR) || HID1108.some(inR)) continue;
          if (++n >= 10) return true;
        }
        return false;
      };
      if (FP.has(base)) L.rooms.forEach(function(r){ if (!r.at || /浴|風呂|UB|ユニット|階段|吹抜|吹き抜け|玄関|土間|ポーチ/.test(r.name || "")) return; var rb = (r.poly || []).reduce(function(b, p){ return [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])]; }, [1e9, 1e9, -1e9, -1e9]); if (L.floors.some(function(q){ return !q.pts && q.x0 <= rb[0] + 5 && q.y0 <= rb[1] + 5 && q.x1 >= rb[2] - 5 && q.y1 >= rb[3] - 5; })) return;   /* CAD-795：床の一部分が部屋の真ん中に掛かっても、残りは標準の床の柄のまま（部屋ぜんぶを覆う時だけ描かない） */ L.flDef.push({ k: base, poly: r.poly, holes: r.holes || [], at: r.at }); if (used.indexOf(base) < 0 && seen1108(r.poly, r.holes, rb)) used.push(base); });
      if (used.length){
        var fy = ty + hT + (L.legend ? 750 : 380) * f, fx = B.x0, sw2 = 620 * f, sh2 = 340 * f, maxX = Math.max(B.x1, B.x0 + 6500);
        used.forEach(function(k){ var nm = NM893[k] || FP.names[k] || k, w = tw(nm, ts.leg); if (fx > B.x0 && fx + sw2 + 160 * f + w > maxX){ fx = B.x0; fy += 480 * f; } L.flLeg.push({ k: SW893[k] || k, nc893: !!SW893[k], x: fx, y: fy - sh2 / 2, w: sw2, h: sh2, lw: sw2 + 160 * f + w }); label("leg", nm, fx + sw2 + 160 * f + w / 2, fy, ts.leg, 0); try { L.labels[L.labels.length - 1].fl1097 = 1; } catch(e1097){} fx += sw2 + 160 * f + w + 360 * f; legW = Math.max(legW, fx); });
        flBot = fy + 300 * f;
      }
      /* CAD-810（翔伍 11/30「図面の下の床の説明を活かして床を選びたい」「畳がない」）：画面では、まだ使っていない床も凡例の下に薄く並べて選べるようにする（印刷では出さない） */
      L.flLegX = [];
      var X810 = ["flComp", "floorFin", "flCF", "flMuku", "tatami", "flDoma"].filter(function(k){ return FP.has(k) && used.indexOf(k) < 0; });   /* 置き床・座上げの凡例（step:…）は、ここの「まだ使っていない床」とは別 */
      if (X810.length){
        var fy2 = used.length ? fy + 480 * f : ty + hT + (L.legend ? 750 : 380) * f, fx2 = B.x0, sw3 = 620 * f, sh3 = 340 * f, mx3 = Math.max(B.x1, B.x0 + 6500);
        X810.forEach(function(k){ var nm = FP.names[k] || k, w = tw(nm, ts.leg); if (fx2 > B.x0 && fx2 + sw3 + 160 * f + w > mx3){ fx2 = B.x0; fy2 += 480 * f; } L.flLegX.push({ k: k, x: fx2, y: fy2 - sh3 / 2, w: sw3, h: sh3, lw: sw3 + 160 * f + w, nm: nm, tx: fx2 + sw3 + 160 * f + w / 2, ty: fy2, fs: ts.leg }); fx2 += sw3 + 160 * f + w + 360 * f; legW = Math.max(legW, fx2); });
        flBot = fy2 + 300 * f;
      }
    } catch(eF){ warn("床の柄", eF); }
    L.ext = [left - 150 * f, top - 150 * f, Math.max(B.x1 + Math.max(700, out.r + 300), B.x0 + Math.max(w1 + w3, L.tbl ? L.tbl.w : 0) + hh * 5, legW), Math.max(L.legend ? ty + hT + 590 * f : ty + hT + 200 * f, flBot)];
    L.n = { walls: L.walls.length, ghosts: L.ghosts.length, ops: L.ops.length, chains: L.chains.length, dims: L.dims.length, labels: L.labels.length, rooms: L.rooms.length, xs: xs.length, ys: ys.length };
    L.out = out; L.avoid = avoid;
    L.sum = { x: [xs[xs.length - 1] - xs[0], B.x1 - B.x0], y: [ys[ys.length - 1] - ys[0], B.y1 - B.y0] };
    return L;
  }
  /* 自己点検：文字どうしが重なっていないか。部屋名が建具の記号にかかっていないか（こちらは知らせるだけ） */
  function check(){
    var L = layout(); if (!L.ok) return L; if (L.empty) return { ok: true, empty: true, overlaps: [] };
    var ov = [], on = [], A = L.labels, i, j;
    for (i = 0; i < A.length; i++) for (j = i + 1; j < A.length; j++) if (hit(A[i].bx, A[j].bx, 1)) ov.push([A[i].k + ":" + A[i].text, A[j].k + ":" + A[j].text]);
    A.forEach(function(q){ if ((q.k === "room" || q.k === "area") && L.avoid.some(function(b){ return hit(b, q.bx, 1); })) on.push(q.text); });
    var bad = []; if (Math.abs(L.sum.x[0] - L.sum.x[1]) > 1 || Math.abs(L.sum.y[0] - L.sum.y[1]) > 1) bad.push("寸法の合計が外枠と合わない");
    return { ok: ov.length === 0 && bad.length === 0, overlaps: ov, issues: bad, onSymbol: on, n: L.n, roomNames: L.labels.filter(function(q){ return q.k === "room"; }).length, mode: L.mode };
  }

  /* ===== 2. 描く ===== */
  function S(tag, at, parent){ var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (parent) parent.appendChild(e); return e; }
  /* 線の太さは「画面で何px」で決め、拡大率が変わるたびに図面のmmへ直す（どの端末でも、拡大しても同じ細さ） */
  function pen(e, w, dash){ V.pens.push({ el: e, w: w, dash: dash || null }); return e; }
  function line(par, d, stroke, w, dash){ return pen(S("path", { d: d, fill: "none", stroke: stroke, "stroke-linecap": "butt", "stroke-linejoin": "miter" }, par), w, dash); }
  function pts(p){ return "M" + p.map(M).join("L") + "Z"; }
  function clear(e){ while (e && e.firstChild) e.removeChild(e.firstChild); }
  function draw(){
    if (!V) return;
    var L = layout(), svg = V.svg; G = L; V.pens = [];
    clear(svg); V.gSel = V.gMe = null;
    if (!L.ok){ say(L.why === "no-rittai" || L.why === "no-mado" ? "準備ができていません（窓口か立体の部品がありません）。" : "家のデータを読めませんでした。"); return; }
    if (L.empty){ say("まだ外枠がありません。①描く で外枠をなぞってください。"); return; }
    say("");
    var e = L.ext; S("rect", { x: e[0] - 30000, y: e[1] - 30000, width: e[2] - e[0] + 60000, height: e[3] - e[1] + 60000, fill: "#fff" }, svg);
    try { if (window.SHITAE786) window.SHITAE786.fill(svg); } catch(eT){ warn("下絵", eT); }   /* CAD-786：下絵の写真（白い紙のすぐ上・壁や部屋の下） */
    var gSel = S("g", {}, svg), gFl789 = S("g", {}, svg), gSym = S("g", {}, svg), g = S("g", {}, svg), dC = "", dW = { "new": "", ex: "", low: "", hang: "" }, dD = "", dGh = "", by = { thin: {}, bold: {}, dash: {} };
    V.gSel = gSel;
    /* CAD-791：画面では立体と同じ床の絵を敷く（印刷では消して、線の柄だけにする） */
    try { var FP4 = window.FLPAT789, flT = FP4 && FP4.tex && ((L.floors && L.floors.length) || (L.flDef && L.flDef.length));
      if (flT){
        var gT = S("g", { "data-fl789": "tex", opacity: .88 }, svg); svg.insertBefore(gT, gFl789);
        var dT = S("defs", {}, gT), pats = {}, pid = function(k, v){ var key = k + (v ? "v" : "h"); if (pats[key] !== undefined) return pats[key]; var t = FP4.tex(k); if (!t){ pats[key] = null; return null; } var id = "fl791" + key, pt = S("pattern", { id: id, patternUnits: "userSpaceOnUse", width: t.mm, height: t.mm }, dT); if (v) pt.setAttribute("patternTransform", "rotate(90)"); var im = S("image", { width: t.mm, height: t.mm, preserveAspectRatio: "none" }, pt); im.setAttribute("href", t.url); pats[key] = "url(#" + id + ")"; return pats[key]; };
        var BX = L.box || {}, houseH = ((BX.x1 - BX.x0) || 1) >= ((BX.y1 - BX.y0) || 0), dHeri = "";
        /* CAD-808（翔伍 11/30「貼り方向も長手になる様に」）：板の向きは、アプリ共通の物差し（judge582：床見切り「あり」＝部屋ごとの長手、「なし」＝家の長手）で決める。立体と同じ */
        var J808 = null; try { J808 = window.__judge582 ? window.__judge582() : null; } catch(e){}
        var vert808 = function(x, y, w, h){ try { if (J808){ var ri = J808.roomIdxAt(x, y); if (ri >= 0 && J808.infos[ri]) return !!J808.infos[ri].vert; if (J808.mode582 === "nashi") return !!J808.houseVert582; } } catch(e){} return h > w * 1.05; };
        (L.flDef || []).forEach(function(q){ var bb3 = (q.poly || []).reduce(function(b, p){ return [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])]; }, [1e9, 1e9, -1e9, -1e9]), at3 = q.at || [(bb3[0] + bb3[2]) / 2, (bb3[1] + bb3[3]) / 2], f3 = pid(q.k, vert808(at3[0], at3[1], bb3[2] - bb3[0], bb3[3] - bb3[1])); if (!f3) return; var ring = function(R){ return "M" + R.map(function(p){ return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L") + "Z"; }; S("path", { d: [q.poly].concat(q.holes || []).map(ring).join(""), "fill-rule": "evenodd", fill: f3 }, gT); });   /* 決めていない部屋＝家の長手（床見切りなし）。CAD-795：先に描き、決めた床を上に重ねる */
        (L.floors || []).forEach(function(q){
          if (q.pts && q.pts.length > 2 && q.k !== "tatami"){ var f4 = pid(q.k, vert808((q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, q.x1 - q.x0, q.y1 - q.y0)); if (f4) S("path", { d: "M" + q.pts.map(function(p){ return (+p[0]).toFixed(1) + " " + (+p[1]).toFixed(1); }).join("L") + "Z", fill: f4 }, gT); if (q.hex) S("path", { d: "M" + q.pts.map(function(p){ return (+p[0]).toFixed(1) + " " + (+p[1]).toFixed(1); }).join("L") + "Z", fill: q.hex, "fill-opacity": .62, "data-hex827": q.hex }, gT); return; }   /* CAD-795：角を斜め・R にした床は、その形で */
          if (q.k === "tatami"){ var M = FP4.mats(q.x0, q.y0, q.x1, q.y1); if (M){ M.forEach(function(m){ var f = pid("tatami", (m[3] - m[1]) > (m[2] - m[0])); if (f) S("rect", { x: m[0], y: m[1], width: m[2] - m[0], height: m[3] - m[1], fill: f }, gT); dHeri += "M" + m[0].toFixed(1) + " " + m[1].toFixed(1) + "H" + m[2].toFixed(1) + "V" + m[3].toFixed(1) + "H" + m[0].toFixed(1) + "Z"; }); return; } }
          var f2 = pid(q.k, vert808((q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, q.x1 - q.x0, q.y1 - q.y0)); if (f2) S("rect", { x: q.x0, y: q.y0, width: q.x1 - q.x0, height: q.y1 - q.y0, fill: f2 }, gT);
          if (q.hex) S("rect", { x: q.x0, y: q.y0, width: q.x1 - q.x0, height: q.y1 - q.y0, fill: q.hex, "fill-opacity": .62, "data-hex827": q.hex }, gT);   /* CAD-827：カタログで選んだ床は、その商品の色（柄はうすく残す） */   /* 部屋の床＝板は部屋の長手（Fable：床見切りあり＝部屋の長手） */
        });
        if (dHeri) line(gT, dHeri, "#4E4436", .9);   /* 畳の縁 */
        gFl789.setAttribute("data-fl789", "line"); gFl789.style.display = "none";
      }
    } catch(eT4){ warn("床の絵", eT4); }
    try { (L.steps893 || []).forEach(function(q){ pen(S("rect", { x: q.x0, y: q.y0, width: q.x1 - q.x0, height: q.y1 - q.y0, fill: "none", stroke: INK, "data-step893": "1" }, svg), 1); }); } catch(e893){ warn("段差の線", e893); }   /* CAD-895：置き床・座上げの段差（細い実線） */
    try { var FP2 = window.FLPAT789; if (FP2 && L.floors && L.floors.length){ var dF = ""; L.floors.forEach(function(q){ FP2.segs(q.k, q.x0, q.y0, q.x1, q.y1, 1).forEach(function(sg){ dF += "M" + sg[0].toFixed(1) + " " + sg[1].toFixed(1) + "L" + sg[2].toFixed(1) + " " + sg[3].toFixed(1); }); }); if (dF) line(gFl789, dF, FP2.color, .5); }
      if (FP2 && L.flDef && L.flDef.length){ var defs = S("defs", {}, gFl789); L.flDef.forEach(function(q, n){ var id = "fl789c" + n, cp = S("clipPath", { id: id }, defs), ring = function(R){ return "M" + R.map(function(p){ return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L") + "Z"; };
        S("path", { d: [q.poly].concat(q.holes).map(ring).join(""), "clip-rule": "evenodd" }, cp);
        var xs = q.poly.map(function(p){ return p[0]; }), ys = q.poly.map(function(p){ return p[1]; }), d2 = "";
        FP2.segs(q.k, Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys), 1).forEach(function(sg){ d2 += "M" + sg[0].toFixed(1) + " " + sg[1].toFixed(1) + "L" + sg[2].toFixed(1) + " " + sg[3].toFixed(1); });
        if (d2) line(S("g", { "clip-path": "url(#" + id + ")" }, gFl789), d2, FP2.color, .5); }); }
    } catch(eF2){ warn("床の柄", eF2); }   /* CAD-789：床の柄（壁・記号の下） */
    try { if (window.ZSYM) window.ZSYM.fill(gSym, L); } catch(eS){ warn("記号", eS); }
    try { if (window.KAN1140) window.KAN1140.plan(gSym); } catch(eK){ warn("間接照明の記号", eK); }   /* CAD-1141：間接照明（造作の外形・LED の一点鎖線） */   /* CAD-669：設備・電気の記号の段（壁と文字の下、選んだ部屋の色の上） */
    L.chains.forEach(function(c){ dC += "M" + c[0].toFixed(1) + " " + c[1].toFixed(1) + "L" + c[2].toFixed(1) + " " + c[3].toFixed(1); });
    line(g, dC, SUB, .6, [10, 3, 2, 3]);
    L.walls.forEach(function(w){ dW[w.st] += pts(w.p); });
    /* 壁：先に太めの線、上から塗り。となり合う壁の継ぎ目の線が消え、外まわりの線だけが細く残る */
    if (dW["new"] + dW.ex) line(g, dW["new"] + dW.ex, INK, 2.2);
    if (dW.low) line(g, dW.low, INK, 1.2);
    if (dW["new"]) S("path", { d: dW["new"], fill: NEWF }, g);
    if (dW.ex) S("path", { d: dW.ex, fill: "#fff" }, g);
    if (dW.low) S("path", { d: dW.low, fill: "#fff" }, g);
    if (dW.hang) line(g, dW.hang, INK, .7, [5, 3]);
    /* CAD-954：［壁の中］を壁ごとに決めた壁は、画面だけ色を変える（印刷では消す） */
    try { if (typeof walls954 === "function"){ var d954 = ""; walls954().forEach(function(w){ if (w.own) d954 += "M" + w.x1.toFixed(1) + " " + w.y1.toFixed(1) + "L" + w.x2.toFixed(1) + " " + w.y2.toFixed(1); });
      if (d954) S("path", { d: d954, fill: "none", stroke: "#E07B1F", "stroke-width": 46, "stroke-opacity": .55, "stroke-linecap": "butt", "data-wn954": "1" }, g); } } catch(e954){ warn("壁の中の色", e954); }
    L.ghosts.forEach(function(p){ dGh += pts(p); });
    if (dGh) line(g, dGh, RED, 1, [6, 4]);
    /* 建具の記号：新設は濃い線、既存は薄い線、撤去は赤い点線 */
    L.ops.forEach(function(o){ var col = o.st === "rm" ? RED : o.st === "ex" ? SUB : INK; ["thin", "bold", "dash"].forEach(function(k){ if (o[k]) by[k][col] = (by[k][col] || "") + o[k]; }); });
    Object.keys(by.thin).forEach(function(c){ line(g, by.thin[c], c, .8); });
    Object.keys(by.bold).forEach(function(c){ line(g, by.bold[c], c, 1.6); });
    Object.keys(by.dash).forEach(function(c){ line(g, by.dash[c], c, 1, c === RED ? [6, 4] : [4, 3]); });
    L.ops.forEach(function(o){ o.dots.forEach(function(p){ pen(S("circle", { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 30, fill: "#fff", stroke: o.st === "ex" ? SUB : INK }, g), .8); }); });
    /* CAD-783：斜めの外壁の長さ（芯々）。壁の外側に、壁と平行な寸法線と、壁の向きにそろえた数字 */
    try { (function(){
      var O = window.OUT783 ? window.OUT783.get() : null; if (!O) return; var E = O.E, P = O.P; if (!E.some(function(e){ return e && e.d === "A"; }) || P.length !== E.length) return;
      var dl = null; L.labels.forEach(function(q){ if (!dl && q.k === "dim") dl = q; }); var sz = dl ? dl.size : 150 * (L.f || 1), off = 420 * (L.f || 1);
      E.forEach(function(e, i){
        if (!e || e.d !== "A") return; var a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], Ln = Math.hypot(dx, dy); if (!(Ln > 1)) return;
        var nx = -dy / Ln, ny = dx / Ln, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (window.OUT783.inPoly([mx + nx * 60, my + ny * 60], P)){ nx = -nx; ny = -ny; }
        var A1 = [a[0] + nx * off, a[1] + ny * off], B1 = [b[0] + nx * off, b[1] + ny * off];
        L.dims.push([A1[0], A1[1], B1[0], B1[1]], [a[0] + nx * 120, a[1] + ny * 120, a[0] + nx * (off + 80), a[1] + ny * (off + 80)], [b[0] + nx * 120, b[1] + ny * 120, b[0] + nx * (off + 80), b[1] + ny * (off + 80)]);
        L.ticks.push([A1[0], A1[1]], [B1[0], B1[1]]);
        var ang = Math.atan2(dy, dx) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
        L.labels.push({ k: "dim", text: Math.round(Ln).toLocaleString("ja-JP"), cx: mx + nx * (off + sz * .75), cy: my + ny * (off + sz * .75), size: sz, ang: ang });
      });
    })(); } catch(eA){ warn("斜めの寸法", eA); }
    L.dims.forEach(function(q){ dD += "M" + q[0].toFixed(1) + " " + q[1].toFixed(1) + "L" + q[2].toFixed(1) + " " + q[3].toFixed(1); });
    line(g, dD, INK, .6);
    L.ticks.forEach(function(t){ S("circle", { cx: t[0], cy: t[1], r: 28 * L.f, fill: INK }, g); });
    L.bubbles.forEach(function(b){ pen(S("circle", { cx: b.x, cy: b.y, r: b.r, fill: "#fff", stroke: INK }, g), .7); });
    var T2 = L.title; pen(S("rect", { x: T2.x, y: T2.y, width: T2.w, height: T2.h, fill: "#fff", stroke: INK }, g), .8); line(g, "M" + (T2.x + T2.w1) + " " + T2.y + "v" + T2.h, INK, .8);
    if (L.tbl){ var TB = L.tbl; pen(S("rect", { x: TB.x, y: TB.y, width: TB.w, height: TB.h, fill: "#fff", stroke: INK }, g), .6);   /* CAD-816：面積表 */
      for (var ti = 1; ti < 4; ti++) line(g, "M" + TB.x + " " + (TB.y + TB.rh * ti) + "h" + TB.w, INK, .35);
      TB.cols.forEach(function(cx, k){ line(g, "M" + (TB.x + cx) + " " + TB.y + "v" + TB.h, INK, k === 1 ? .6 : .35); }); }
    /* CAD-799（翔伍 11/30「方位は要る（図面に北の印）」）：図面名の枠の右に北の印（印刷にも出る）。押すと北が90°回る（古い画面の［北を90°回す］と同じ S.north） */
    try { var nd = (typeof northDeg === "function") ? northDeg() : 0, nr = T2.h * .95, ncx = T2.x + Math.max(T2.w, L.tbl ? L.tbl.w : 0) + nr * 2.5, ncy = T2.y + (T2.h + (L.tbl ? L.tbl.h : 0)) / 2,
        gN = S("g", { "data-n799": "1", transform: "rotate(" + (-nd) + " " + ncx + " " + ncy + ")", style: "cursor:pointer" }, g);
      S("circle", { cx: ncx, cy: ncy, r: nr * 1.25, fill: "#fff", "fill-opacity": 0 }, gN);   /* 押せる所を少し広く */
      pen(S("circle", { cx: ncx, cy: ncy, r: nr, fill: "none", stroke: INK }, gN), .8);
      pen(S("path", { d: "M" + ncx + " " + (ncy - nr) + "L" + (ncx + nr * .38) + " " + (ncy + nr * .55) + "L" + ncx + " " + (ncy + nr * .25) + "Z", fill: INK, stroke: INK }, gN), .6);
      pen(S("path", { d: "M" + ncx + " " + (ncy - nr) + "L" + (ncx - nr * .38) + " " + (ncy + nr * .55) + "L" + ncx + " " + (ncy + nr * .25) + "Z", fill: "#fff", stroke: INK }, gN), .6);
      var nt = S("text", { x: ncx, y: ncy - nr * 1.18, "text-anchor": "middle", "font-size": (nr * .62).toFixed(0), "font-weight": "700", fill: INK, transform: "rotate(" + nd + " " + ncx + " " + (ncy - nr * 1.18 - nr * .2) + ")" }, gN); nt.textContent = "N";
      gN.addEventListener("click", function(e){ e.stopPropagation(); if (window.FLON1100 && FLON1100()) return;   /* CAD-1229：［床］がオンの間は、床だけ */ if (typeof window.turnNorth799 === "function") window.turnNorth799(); });
    } catch(e){ warn("北の印", e); }
    arr(L.legend).forEach(function(q){ pen(S("rect", { x: q.x, y: q.y - 90 * L.f, width: 420 * L.f, height: 180 * L.f, fill: q.k === "new" ? NEWF : q.k === "rm" ? "none" : "#fff", stroke: q.k === "rm" ? RED : INK }, g), q.k === "rm" ? 1 : 1.1, q.k === "rm" ? [6, 4] : null); });
    try { var FP3 = window.FLPAT789; if (FP3 && L.flLeg && L.flLeg.length){ var dL = "", gLT = null, gFL = S("g", { "data-flleg1097": "1" }, g);   /* CAD-1097：床の凡例は［床］を選んでいる時だけ画面に出す */ L.flLeg.forEach(function(q, n){ pen(S("rect", { x: q.x, y: q.y, width: q.w, height: q.h, fill: "#fff", stroke: INK }, gFL), .8);
        var tq = FP3.tex ? FP3.tex(q.k) : null; if (tq){ if (!gLT){ gLT = S("g", { "data-fl789": "tex" }, gFL); } var pidL = "fl791L" + n, pl = S("pattern", { id: pidL, patternUnits: "userSpaceOnUse", width: tq.mm * .35, height: tq.mm * .35, x: q.x, y: q.y }, gLT), iml = S("image", { width: tq.mm * .35, height: tq.mm * .35, preserveAspectRatio: "none" }, pl); iml.setAttribute("href", tq.url); pen(S("rect", { x: q.x, y: q.y, width: q.w, height: q.h, fill: "url(#" + pidL + ")", stroke: INK }, gLT), .8); }   /* CAD-791：凡例も画面は絵 */ FP3.segs(q.k, q.x, q.y, q.x + q.w, q.y + q.h, q.k === "tatami" ? .2 : .3).forEach(function(sg){ dL += "M" + sg[0].toFixed(1) + " " + sg[1].toFixed(1) + "L" + sg[2].toFixed(1) + " " + sg[3].toFixed(1); }); }); if (dL){ var lnL = line(gFL, dL, FP3.color, .5); if (gLT){ lnL.setAttribute("data-fl789", "line"); lnL.style.display = "none"; gFL.appendChild(gLT); } } } } catch(eF3){ warn("床の凡例", eF3); }   /* CAD-789：床の柄の凡例 */
    try { var FP5 = window.FLPAT789, ARM5 = window.FLARM810 || null;   /* CAD-810：凡例で床を選ぶ（押せる所・持っている床の金の枠・まだ使っていない床）。印刷では消える（data-sh786） */
      if (FP5 && L.flLegX && L.flLegX.length){ var gX5 = S("g", { "data-sh786": "1", "data-flleg1097": "1", opacity: .55 }, g);
        L.flLegX.forEach(function(q, n){ var tq = FP5.tex ? FP5.tex(q.k) : null;
          if (tq){ var pid5 = "fl810X" + n, pl5 = S("pattern", { id: pid5, patternUnits: "userSpaceOnUse", width: tq.mm * .35, height: tq.mm * .35, x: q.x, y: q.y }, gX5), im5 = S("image", { width: tq.mm * .35, height: tq.mm * .35, preserveAspectRatio: "none" }, pl5); im5.setAttribute("href", tq.url); pen(S("rect", { x: q.x, y: q.y, width: q.w, height: q.h, fill: "url(#" + pid5 + ")", stroke: INK }, gX5), .8); }
          else pen(S("rect", { x: q.x, y: q.y, width: q.w, height: q.h, fill: "#fff", stroke: INK }, gX5), .8);
          var t5 = S("text", { x: q.tx, y: q.ty + q.fs * .36, "font-size": q.fs, "text-anchor": "middle", fill: INK }, gX5); t5.textContent = q.nm; });
      }
      var gH5 = S("g", { "data-sh786": "1", "data-flleg1097": "1" }, g);
      (L.flLeg || []).concat(L.flLegX || []).forEach(function(q){
        if (q.k === ARM5) pen(S("rect", { x: q.x - 90, y: q.y - 90, width: (q.lw || q.w) + 180, height: q.h + 180, rx: 60, fill: "#F3E2B3", "fill-opacity": .45, stroke: "#B8923F" }, gH5), 3);
        if (q.nc893) return;   /* CAD-895：置き床・座上げの凡例は押しても持たない（仕上げと高さは［床］ボタンで必ず聞く） */
        S("rect", { x: q.x - 120, y: q.y - 150, width: (q.lw || q.w) + 240, height: q.h + 300, fill: "#fff", "fill-opacity": 0, "data-legfk": q.k, style: "cursor:pointer" }, gH5); });
    } catch(e5){ warn("凡例で選ぶ", e5); }
    L.labels.forEach(function(q){
      var at = { x: q.cx, y: q.cy + q.size * .36, "font-size": q.size, "text-anchor": "middle", fill: q.k === "area" ? SUB : INK, "font-weight": q.k === "room" || q.k === "title" ? 600 : 400 }, halo = q.k === "dim" || q.k === "room" || q.k === "area";
      if (halo){ at.stroke = "#fff"; at["stroke-width"] = (q.size * (q.k === "dim" ? .18 : .42)).toFixed(1);   /* CAD-698：部屋名・広さは白抜きを太く（通り芯の一点鎖線が字の間に見えないように） */ at["stroke-linejoin"] = "round"; at["paint-order"] = "stroke"; }   /* 文字のまわりを白く抜く（下の線が字にかからない） */
      if (q.k === "room" || q.k === "area") at["data-lk"] = q.k;   /* CAD-813：拡大した時に隠す目印 */
      if (q.fl1097) at["data-flleg1097"] = "1";   /* CAD-1097：床の凡例の名前 */
      var t = S("text", at, g);
      if (halo) t.style.paintOrder = "stroke";
      if (q.rot) t.setAttribute("transform", "rotate(-90 " + q.cx + " " + q.cy + ")");
      else if (q.ang) t.setAttribute("transform", "rotate(" + q.ang.toFixed(1) + " " + q.cx + " " + q.cy + ")");   /* CAD-783：斜めの壁の寸法は壁の向きに */
      t.textContent = q.text;
    });
    V.gMe = S("g", {}, svg);
    if (sel && !L.rooms.some(function(r){ return r.id === sel; })) sel = null;
    mark(); me(); if (!vb) home(); else view(true);
  }
  function mark(){   /* 選んだ部屋を、細い青い線で示す */
    if (!V) return;
    var r = null; if (G && G.rooms) G.rooms.forEach(function(q){ if (q.id === sel) r = q; });
    if (V.gSel){ V.pens = V.pens.filter(function(q){ return q.el.parentNode !== V.gSel; }); clear(V.gSel); if (r){ pen(S("path", { d: pts(r.poly) + r.holes.map(pts).join(""), fill: "#E6EFFA", "fill-rule": "evenodd", stroke: ACC }, V.gSel), 1.2); restroke(); } }
    V.bIn.textContent = r ? "入り口：" + (r.name || "この部屋") : "入り口";
  }
  function me(){   /* 立体で立っていた所と向き */
    if (!V || !V.gMe) return; V.pens = V.pens.filter(function(q){ return q.el.parentNode !== V.gMe; }); clear(V.gMe);
    var r3 = rit(), c = null; try { if (r3 && !r3.isOpen()) c = r3.cam(); } catch(e){}
    if (!c || !G || !G.box || !(c.x >= G.box.x0 - 100 && c.x <= G.box.x1 + 100 && c.y >= G.box.y0 - 100 && c.y <= G.box.y1 + 100)) return;
    var a = c.yaw * Math.PI / 180, fx = Math.sin(a), fy = -Math.cos(a), px = -fy, py = fx;
    S("path", { d: "M" + (c.x + fx * 420) + " " + (c.y + fy * 420) + "L" + (c.x + px * 150 + fx * 120) + " " + (c.y + py * 150 + fy * 120) + "L" + (c.x - px * 150 + fx * 120) + " " + (c.y - py * 150 + fy * 120) + "Z", fill: ACC }, V.gMe);
    pen(S("circle", { cx: c.x, cy: c.y, r: 130, fill: "#fff", stroke: ACC }, V.gMe), 1.4); restroke();
  }
  function home(){ if (!G || !G.ext) return; var e = G.ext; vb = [e[0], e[1], e[2] - e[0], e[3] - e[1]];
    /* CAD-1098：全体を見る時は、左上の［戻す］［進める］（CAD-1092）の分だけ上を空けて、図面（通り芯の丸など）が札の下に入らないようにする */
    try { var r = V && V.svg.getBoundingClientRect(), pad = 64; if (r && r.width > 0 && r.height > pad * 2){ var We = vb[2], He = vb[3], k = Math.max(We / r.width, He / (r.height - pad)); vb = [e[0] - (r.width * k - We) / 2, e[1] - pad * k, r.width * k, r.height * k]; } } catch(eH){}
    view(true); }
  function scale(){ if (!V || !vb) return 0; var r = V.svg.getBoundingClientRect(); return (r.width > 0 && r.height > 0) ? Math.max(vb[2] / r.width, vb[3] / r.height) : vb[2] / 390; }
  function restroke(){ var k = kNow; if (!V || !(k > 0)) return; V.pens.forEach(function(q){ q.el.setAttribute("stroke-width", (q.w * k).toFixed(2)); if (q.dash) q.el.setAttribute("stroke-dasharray", q.dash.map(function(x){ return (x * k).toFixed(1); }).join(" ")); }); }
  function view(force){ if (!V || !vb) return; V.svg.setAttribute("viewBox", vb.map(function(v){ return v.toFixed(1); }).join(" "));
    try { var ew = G && G.ext ? G.ext[2] - G.ext[0] : 0, zz = ew > 0 && vb[2] < ew * .6; if (V.svg.classList.contains("zz813") !== zz) V.svg.classList.toggle("zz813", zz); var hd = localStorage.getItem("hideObj813") === "1"; if (V.svg.classList.contains("hd813") !== hd) V.svg.classList.toggle("hd813", hd); } catch(eZ){}   /* CAD-813：拡大したら部屋名・広さを隠す（翔伍「ズームする時部屋名邪魔」）。［物］で置いた物を隠す */ var k = scale(); if (k > 0 && (force || Math.abs(k - kNow) > kNow * .01)){ kNow = k; restroke(); } }
  function toPlan(cx, cy){ var m = V.svg.getScreenCTM(); if (!m) return null; var p = V.svg.createSVGPoint(); p.x = cx; p.y = cy; p = p.matrixTransform(m.inverse()); return [p.x, p.y]; }
  function tap(cx, cy){
    var p = toPlan(cx, cy); if (!p || !G || !G.rooms) return;
    var got = null; G.rooms.forEach(function(r){ if (!got && inPoly(p[0], p[1], r.poly) && !r.holes.some(function(hh){ return inPoly(p[0], p[1], hh); })) got = r.id; });
    sel = (got && got !== sel) ? got : (got ? sel : null); mark();
  }
  function bind(svg){
    var ps = Object.create(null), n = 0, pin = 0, moved = 0, t0 = 0;
    function keys(){ return Object.keys(ps); }
    function dist(){ var k = keys(); return k.length < 2 ? 0 : Math.hypot(ps[k[0]][0] - ps[k[1]][0], ps[k[0]][1] - ps[k[1]][1]); }
    function zoom(f, cx, cy){ if (!vb || !G || !G.ext) return; var p = toPlan(cx, cy); if (!p) return; var full = Math.max(G.ext[2] - G.ext[0], G.ext[3] - G.ext[1]) * 1.6, nw = clamp(vb[2] * f, 600, full), k = nw / vb[2]; vb = [p[0] - (p[0] - vb[0]) * k, p[1] - (p[1] - vb[1]) * k, nw, vb[3] * k]; view(); }
    var pin0 = 0, zOn = false, mid2 = null;   /* CAD-818（翔伍「動かすのとズームが連動する」）：2本指は、まず動かすだけ。指の間が8%以上開く・閉じるまで拡大は変えない */
    function midp(){ var k = keys(); return k.length < 2 ? null : [(ps[k[0]][0] + ps[k[1]][0]) / 2, (ps[k[0]][1] + ps[k[1]][1]) / 2]; }
    svg.addEventListener("pointerdown", function(e){ ps[e.pointerId] = [e.clientX, e.clientY]; n = keys().length; try { svg.setPointerCapture(e.pointerId); } catch(x){} if (n === 1){ moved = 0; t0 = Date.now(); } pin = n === 2 ? dist() : 0; pin0 = pin; zOn = false; mid2 = n === 2 ? midp() : null; e.preventDefault(); });
    svg.addEventListener("pointermove", function(e){
      var p = ps[e.pointerId]; if (!p || !vb) return;
      var dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (n === 1){ var k = scale(); vb[0] -= dx * k; vb[1] -= dy * k; view(); }
      else if (n === 2){ var d2 = dist(), m2 = midp(); if (!m2) return;
        if (mid2){ var k3 = scale(); vb[0] -= (m2[0] - mid2[0]) * k3; vb[1] -= (m2[1] - mid2[1]) * k3; view(); } mid2 = m2;
        if (!zOn && pin0 > 0 && Math.abs(d2 / pin0 - 1) > .08){ zOn = true; pin = d2; }
        if (zOn && pin > 0 && d2 > 0) zoom(pin / d2, m2[0], m2[1]); pin = d2; }
    });
    function up(e){ if (!ps[e.pointerId]) return; var one = n === 1, x = e.clientX, y = e.clientY; delete ps[e.pointerId]; n = keys().length; pin = 0; if (one && moved < 8 && Date.now() - t0 < 500 && e.type === "pointerup") tap(x, y); }
    svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
    svg.addEventListener("wheel", function(e){ zoom(e.deltaY > 0 ? 1.12 : .89, e.clientX, e.clientY); e.preventDefault(); }, { passive: false });
  }

  /* ===== 3. 画面枠と入口 ===== */
  function el(tag, css, text){ var e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }
  var BTN = "min-height:44px;padding:0 14px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:var(--panel,#fff);color:var(--ink,#18202A);font:inherit;font-size:14px;font-weight:700;flex:0 0 auto;white-space:nowrap";
  function frame(){
    if (V) return V;
    var box = el("div", "position:fixed;inset:0;z-index:2147482990;display:none;flex-direction:column;background:var(--bg,#F7F9FC);color:var(--ink,#18202A);font-size:14px;line-height:1.4;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;overscroll-behavior:contain;touch-action:manipulation");
    box.id = "zumenRoot";
    var top = el("div", "padding:calc(env(safe-area-inset-top,0px) + 8px) 12px 8px;background:var(--panel,#fff);border-bottom:1px solid var(--line,#DCE3EB);font-size:12px;color:var(--sub,#5B6673);white-space:nowrap;overflow:hidden;text-overflow:ellipsis", "見るだけ・試験中　新しい図面");
    var mid = el("div", "flex:1;min-height:0;position:relative;background:#fff;overflow:hidden");
    var svg = document.createElementNS(NS, "svg"); svg.setAttribute("preserveAspectRatio", "xMidYMid meet"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "平面図");
    svg.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none";
    try { svg.style.fontFamily = fam(); } catch(e){}
    var msg = el("div", "position:absolute;left:16px;right:16px;top:38%;text-align:center;font-size:15px;font-weight:700;pointer-events:none");
    var bot = el("div", "display:flex;gap:8px;align-items:center;padding:6px 8px calc(env(safe-area-inset-bottom,0px) + 6px);background:var(--panel,#fff);border-top:1px solid var(--line,#DCE3EB);overflow-x:auto");
    var bClose = el("button", BTN, "とじる"), bHome = el("button", BTN, "全体"), sp = el("span", "flex:1"), bIn = el("button", BTN + ";border-color:var(--ai,#2563B0);color:var(--ai,#2563B0);max-width:62%;overflow:hidden;text-overflow:ellipsis", "入り口");
    bClose.type = bHome.type = bIn.type = "button";
    bClose.onclick = close; bHome.onclick = home;
    bIn.onclick = function(){ var r3 = rit(); if (!r3) return; wasOpen3d = true; try { r3.open(sel ? { room: sel } : {}); } catch(e){ warn("立体を開けませんでした", e); } };
    mid.appendChild(svg); mid.appendChild(msg); bot.appendChild(bClose); bot.appendChild(bHome); bot.appendChild(sp); bot.appendChild(bIn);
    box.appendChild(top); box.appendChild(mid); box.appendChild(bot); document.body.appendChild(box);
    V = { box: box, svg: svg, msg: msg, bIn: bIn, open: false, gSel: null, gMe: null, pens: [] };
    bind(svg);
    return V;
  }
  function say(t){ if (V) V.msg.textContent = t || ""; }
  function open(){
    if (!sw()) return { ok: false, why: "switch-off" };
    var v = frame(); v.box.style.display = "flex"; v.open = true; vb = null;
    try { draw(); } catch(e){ warn("図面を描けませんでした", e); say("図面を出せませんでした。とじて、今までの画面を使ってください。"); return { ok: false, why: "error", msg: String((e && e.message) || e) }; }
    return (G && G.ok) ? { ok: true, empty: !!G.empty, n: G.n || null } : { ok: false, why: (G && G.why) || "error" };
  }
  function close(){ if (!V) return; V.open = false; V.box.style.display = "none"; }
  function menu(){
    try {
      var mm = document.querySelector("details.mo .mm"), b = document.getElementById("zumenMenu"), on = sw();
      if (!on){ if (b) b.remove(); return; }
      if (!mm || b) return;
      b = document.createElement("button"); b.type = "button"; b.id = "zumenMenu"; b.textContent = "新しい図面を見る（見るだけ・試験中）";
      b.onclick = function(){ open(); };
      var after = document.getElementById("rittaiMenu") || document.getElementById("walk2Note");
      if (after && after.parentNode === mm) mm.insertBefore(b, after.nextSibling); else mm.appendChild(b);
    } catch(e){}
  }
  window.addEventListener("walk2-switch", function(e){ setTimeout(menu, 0); if (e && e.detail && !e.detail.on) close(); });
  window.addEventListener("mado-change", function(){ if (!(V && V.open)) return; clearTimeout(tmDraw); tmDraw = setTimeout(function(){ try { draw(); } catch(e){ warn("描き直し", e); } }, 80); });
  window.addEventListener("resize", function(){ if (V && V.open && vb) view(true); });
  setInterval(function(){
    menu();
    if (V && V.open && wasOpen3d){ var r3 = rit(); if (r3 && !r3.isOpen()){ wasOpen3d = false; try { me(); } catch(e){} } }   /* 立体から戻ったら、立っていた所を図面に出す */
  }, 700);
  menu();

  window.ZUMEN = {
    v: VER, stage: "図面1",
    open: open, close: close, isOpen: function(){ return !!(V && V.open); },
    layout: layout, check: check,
    select: function(id){ sel = id || null; if (V && V.open) mark(); return sel; },
    selected: function(){ return sel; },
    home: function(){ home(); return vb ? vb.slice() : null; },
    redraw: function(){ if (V && V.open){ try { draw(); } catch(e){ warn("描き直し", e); } } },
    ext: function(){ return (G && G.ext) ? G.ext.slice() : null; },   /* CAD-788：家全体の範囲（ダブルタップで全体に戻す時に使う） */   /* CAD-786：今の見え方のまま描き直す（下絵の見え方を変えた時） */
    view: function(v, quick){ if (Array.isArray(v) && v.length === 4){ vb = v.slice(); view(!quick); } return vb ? vb.slice() : null; }   /* CAD-777：quick＝指で拡大中（線の太さは変わった時だけ直す） */
  };
})();
