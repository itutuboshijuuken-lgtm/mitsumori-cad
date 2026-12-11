
/* ===== CAD-950（Opus）：巾木の切り寸（翔伍 12/07「巾木とか切るのに使えそう。入角はなんぼ引くとか自動でしてくれたらめっちゃ楽」）=====
   翔伍の切り方をそのまま計算の決まりにした：
     ・スタートを決めて、追っていきながら切る。どの壁も「ボード面で測った長さ − 10mm」（巾木キャップで隠れる）
     ・出隅もボード面までの寸法で −10mm（巾木の厚みは足さない。物を当てて測るのは手間）
     ・角まで伸ばす「差し込みタイプ」のキャップは引かない（−0mm）→ 上の［キャップ］で選ぶ
     ・定尺より長い壁は、壁の真ん中で突きつけで継ぐ（継ぎ目は引かない）。材は4mまで。定尺は床に合わせた巾木の商品の長さ
     ・ドア枠を隣の壁にぺったり付ける時（入隅にくっつくドア）は、枠が壁から出る分（ちり）だけ、隣の壁の巾木を引く（翔伍 12/07）。
       ちり＝（枠の見込み −（間柱＋ボード×2））÷2。例：枠155〜156・間柱105・ボード12.5 → 13mm。
       枠の見込みはノンケーシング枠の規格（LIXIL NC156／171／180：156が間柱105＋ボード12.5×2＝壁厚130用）。ケーシング枠は0。
       並び（測る順）で「ドアのすぐ前かすぐ後が入隅」なら角のドアと分かるので、ドアごとに選ぶ手間は無い
   部屋を描く手間をなくすため「測る →［入隅］か［出隅］→ 次を測る」で一周すると部屋の形ができる。
   どちら回りに歩いてもよい（入隅を右に曲がる形で描くので、逆回りなら絵が裏返るだけで切り寸は同じ）。
   部屋の形（S.hb950.seq）は、天井の下地・廻り縁にも同じ物を使う予定（翔伍 12/07「天井の次組みも対応できそう」）。
   入力は今の寸法パッド（距離計もそのまま使える）。 */
(function(){
  var $ = function(id){ return document.getElementById(id); };
  var C = function(n){ return n >= 1 && n <= 20 ? String.fromCharCode(0x245F + n) : "(" + n + ")"; };
  var F = function(v){ return Math.round(v).toLocaleString("ja-JP"); };
  var DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]], K = 5;   /* K：1本から2つ以上取る時の、1か所の刃・端の切りそろえ分 */
  var root = null, mode = "w";   /* mode："w"＝壁を測る／"d"＝ドアの幅 */
  function st(){ if (!S.hb950 || !Array.isArray(S.hb950.seq)) S.hb950 = {cap: "k", stock: 0, seq: [], done: false}; if (S.hb950.fw == null) S.hb950.fw = 156; return S.hb950; }
  /* 角のドアの枠が、ボード面から出る分（ちり） */
  function bdNow(){ var s = st(); if (s.bd > 0) return s.bd; try { return (gbParse(S.gbW)[1]) || 12.5; } catch(e){ return 12.5; } }
  function studNow(){ try { return mabaSecP()[1] || 105; } catch(e){ return 105; } }
  function chiri(){ var s = st(); return s.fw > 0 ? Math.max(0, Math.round((s.fw - studNow() - 2 * bdNow()) / 2 * 10) / 10) : 0; }
  function sv(){ try { save(); } catch(e){} }
  function mkKey(m){ m = String(m || "").toLowerCase(); return /大建|daiken/.test(m) ? "daiken" : /ノダ|noda/.test(m) ? "noda" : /朝日|asahi|woodtec|ウッドテック/.test(m) ? "asahi" : /panasonic|パナソニック/.test(m) ? "panasonic" : /永大|eidai/.test(m) ? "eidai" : /ウッドワン|woodone/.test(m) ? "woodone" : /lixil|リクシル/.test(m) ? "lixil" : "noda"; }
  /* 定尺：見積と同じく、床に合わせた巾木（選び直していればその巾木）の長さ。4mまで */
  function stocks(){
    var L = [], lab = "";
    try {
      var e = null;
      if (typeof tkEntry388 === "function"){ e = S.tk388 ? tkEntry388(S.tk388) : null;
        if (!e){ var c = {}, b = null; (S.tatami || []).forEach(function(r){ if (r && r.tk388 && tkEntry388(r.tk388)) c[r.tk388] = (c[r.tk388] || 0) + 1; }); Object.keys(c).forEach(function(k){ if (!b || c[k] > c[b]) b = k; }); e = b ? tkEntry388(b) : null; } }
      if (window.ZOU935){ var mk = e ? mkKey(e.maker) : "noda", z = ZOU935.pick("habaki", mk, e);
        if (!(z && z.fam && z.fam.length) && mk !== "noda") z = ZOU935.pick("habaki", "noda", e);
        if (z && z.fam && z.fam.length){ z.fam.forEach(function(f){ if (f.L > 0 && f.L <= 4000 && L.indexOf(f.L) < 0) L.push(f.L); }); lab = ((z.fam[0].t && z.fam[0].t.maker) || "") + " " + (z.label || ""); } }
    } catch(er){}
    if (!L.length) L = [4000, 3650, 3000];
    L.sort(function(a, b){ return b - a; });
    return {L: L, lab: lab};
  }
  function stockNow(){ var s = st(), o = stocks(); return o.L.indexOf(s.stock) >= 0 ? s.stock : o.L[0]; }
  /* 歩いた形：壁（続けて測った分は1枚にまとめる）・ドア・角 */
  function walk(){
    var s = st(), x = 0, y = 0, d = 0, segs = [], walls = [], tin = 0, tout = 0, doors = 0, cur = null, per = 0, pt = null;   /* pt：この次の壁・ドアの前にある角 */
    s.seq.forEach(function(it){
      if (it.t === "w" || it.t === "d"){
        var L = +it.L || 0, x2 = x + DIR[d][0] * L, y2 = y + DIR[d][1] * L; per += L;
        if (it.t === "w"){
          if (cur){ cur.parts.push(L); cur.L += L; cur.x2 = x2; cur.y2 = y2; }
          else { cur = {n: walls.length + 1, L: L, parts: [L], x1: x, y1: y, x2: x2, y2: y2, d: d}; walls.push(cur); segs.push({t: "w", o: cur, tb: pt}); pt = null; }
        } else { cur = null; doors++; segs.push({t: "d", o: {L: L, x1: x, y1: y, x2: x2, y2: y2, d: d}, tb: pt}); pt = null; }
        x = x2; y = y2;
      } else if (it.t === "in" || it.t === "out"){ cur = null; pt = it.t; d = (d + (it.t === "in" ? 1 : 3)) % 4; if (it.t === "in") tin++; else tout++; }
    });
    var gap = Math.hypot(x, y), back = (4 - d) % 4, wrap = false;
    /* 一周した時、最後の向きから最初の向きへ曲がる分＝スタートの角（入隅か出隅）。向きが同じならスタートは壁の途中 */
    if (s.done){ if (back === 1) tin++; else if (back === 3) tout++;
      if (segs.length && !segs[0].tb) segs[0].tb = pt || (back === 1 ? "in" : back === 3 ? "out" : null);   /* スタートの角 */
      if (back === 0 && walls.length > 1 && segs.length && segs[0].t === "w" && segs[segs.length - 1].t === "w" && cur){ wrap = true; } }
    return {x: x, y: y, d: d, segs: segs, walls: walls, tin: tin, tout: tout, doors: doors, gap: gap, per: per, wrap: wrap, last: s.seq[s.seq.length - 1]};
  }
  /* 切り寸：壁ごとに −10（差し込みは −0）。定尺より長ければ真ん中（3つ以上なら同じ長さ）で突きつけ */
  function cuts(w){
    var s = st(), ded = s.cap === "s" ? 0 : 10, sk = stockNow(), out = [], pcs = [], G = w.segs, N = G.length;
    /* 入隅をはさんで隣がドア（ドアが角にくっつく）なら、そのドアの枠が出る分を引く。一周していれば最初と最後もつながる */
    var at = function(j){ return s.done ? G[(j + N) % N] : G[j]; }, gi = function(W){ for (var j = 0; j < N; j++) if (G[j].o === W) return j; return -1; }, ch = chiri();
    var f1of = function(j){ var p = at(j - 1); return G[j].tb === "in" && p && p.t === "d" && p !== G[j] ? ch : 0; }, f2of = function(j){ var q = at(j + 1); return q && q.t === "d" && q.tb === "in" && q !== G[j] ? ch : 0; };
    w.walls.forEach(function(W, i){
      if (w.wrap && i === w.walls.length - 1) return;   /* スタートが壁の途中：最後の壁は最初の壁の続き */
      var j = gi(W), f1 = f1of(w.wrap && i === 0 ? N - 1 : j), f2 = f2of(j);
      var L = W.L + (w.wrap && i === 0 ? w.walls[w.walls.length - 1].L : 0), P = Math.max(0, Math.round(L - ded - f1 - f2)), n = Math.max(1, Math.ceil(P / sk - 1e-9)), a = [];
      for (var j = 0; j < n; j++) a.push(j < n - 1 ? Math.round(P / n) : P - Math.round(P / n) * (n - 1));
      out.push({W: W, L: L, P: P, a: a, fw: [f1, f2].filter(function(v){ return v > 0; })});
      a.forEach(function(v, j){ pcs.push({lab: C(W.n) + (n > 1 ? "-" + (j + 1) : ""), len: v}); });
    });
    /* 材の取り方：長い順に、いちばん残りが少なくなる材へ（2つ以上取る時は1か所 5mm を見る） */
    var bins = [];
    pcs.slice().sort(function(p, q){ return q.len - p.len; }).forEach(function(p){
      var best = null, bl = 1e9;
      bins.forEach(function(b){ var u = b.used + p.len + K * (b.items.length + 1); if (u <= sk && sk - u < bl){ bl = sk - u; best = b; } });
      if (!best){ best = {used: 0, items: []}; bins.push(best); }
      best.items.push(p); best.used += p.len;
    });
    /* キャップの数：壁と壁の角だけ（ドアにくっつく角は、巾木が枠で止まるので「ドア際の止め」） */
    var cin = 0, cout = 0, stop = 0;
    for (var j = s.done ? 0 : 1; j < N; j++){ var g = G[j], p = at(j - 1); if (!p || p === g) continue;
      if (g.tb){ if (p.t === "w" && g.t === "w"){ if (g.tb === "in") cin++; else cout++; } else if (p.t !== g.t) stop++; }
      else if (p.t !== g.t) stop++; }
    return {cin: cin, cout: cout, stop: stop, rows: out, bins: bins, sk: sk, ded: ded, total: pcs.reduce(function(a, p){ return a + p.len; }, 0), joints: pcs.length - out.length};
  }
  function typed(){ try { var v = evalExpr(padStr); return padStr !== "" && isFinite(v) && v > 0 ? Math.round(v) : null; } catch(e){ return null; } }
  function tol(w){ return Math.max(30, Math.min(150, w.per * 0.01)); }
  function autoClose(){ var s = st(), w = walk(); if (!s.done && w.walls.length >= 3 && w.gap <= tol(w)){ s.done = true; return true; } return false; }
  function act(k){
    var s = st(), v = typed();
    if (k === "undo"){ s.seq.pop(); s.done = false; mode = "w"; sv(); again(); return; }
    if (k === "close"){ if (v != null) s.seq.push({t: "w", L: v}); s.done = true; sv(); closePad(); render(); return; }
    if (k === "door"){ if (v != null) s.seq.push({t: "w", L: v}); mode = "d"; sv(); again(); return; }
    if (k === "in" || k === "out"){
      if (v != null) s.seq.push({t: "w", L: v});
      var last = s.seq[s.seq.length - 1];
      if (!last){ toast("先に1つ目の壁を測ってください"); again(); return; }
      if (last.t === "in" || last.t === "out") last.t = k; else s.seq.push({t: k});   /* 角を続けて押したら、押し直し */
    }
    sv(); if (autoClose()){ sv(); closePad(); render(); toast("一周しました"); return; } again();
  }
  function done(v){
    var s = st();
    if (mode === "fw"){ if (v >= 100 && v <= 300){ s.fw = Math.round(v); } mode = "w"; sv(); render(); return; }
    if (v > 0){ s.seq.push({t: mode === "d" ? "d" : "w", L: Math.round(v)}); }
    mode = "w"; sv();
    if (autoClose()){ sv(); render(); toast("一周しました"); return; }
    again();
  }
  /* パッドを開き直す（OK・角・ドアのあと、同じ画面のまま次へ） */
  function again(){
    var s = st(), w = walk(), last = w.last, n = w.walls.length, title, sub, ex;
    if (mode === "fw"){ title = "ドア枠の見込み（枠の幅）"; sub = "壁の厚み方向の枠の幅。ノンケーシング枠なら 156・171・180 など"; ex = [{label: "やめる", fn: function(){ mode = "w"; closePad(); render(); }}]; }
    else if (mode === "d"){ title = "🚪 ドアの幅"; sub = "巾木が止まる所から所まで（枠と枠の間）。角にくっつくドアは、隣の壁から枠の出る分を自動で引きます";
      ex = [{label: "やめる", fn: function(){ mode = "w"; again(); }}]; }
    else {
      if (last && last.t === "w"){ title = C(n) + " " + F(w.walls[n - 1].L) + " → 角を押す"; sub = "［入隅］か［出隅］（壁の続きを測ったなら数字を入れてOKで足す）"; }
      else { title = C(n + 1) + " の長さ"; sub = n ? "ボード面で測って［入隅］か［出隅］を押す（そのまま次の壁へ）" : "スタートの角（かドアの際）から、次の角までボード面で測る"; }
      ex = [{label: "↱ 入隅", fn: function(){ act("in"); }}, {label: "↰ 出隅", fn: function(){ act("out"); }}, {label: "🚪 ドア", fn: function(){ act("door"); }}];
      if (s.seq.length) ex.push({label: "↶ 1つ戻す", fn: function(){ act("undo"); }});
      if (n >= 3) ex.push({label: "✓ 一周した", fn: function(){ act("close"); }});
    }
    var head = '<div style="font-size:20px;font-weight:900;line-height:1.25;color:#18202A">' + title + '</div><div style="font-size:12px;font-weight:700;color:#5B6673">' + sub + "</div>";
    openPad({title: title, sub: sub, unit: "mm", value: "", std: false, hb950: true, hb950head: head, extra: ex, done: done});
    render();
  }
  /* 部屋の絵：測った壁＝黒、いま測った壁＝ピンク、ドア＝灰の点線。番号と長さは外側へ、重ならない所にずらす */
  function svg(H){
    var s = st(), w = walk(), W = 360, m = 46, P = [[0, 0], [w.x, w.y]];
    w.segs.forEach(function(g){ P.push([g.o.x1, g.o.y1], [g.o.x2, g.o.y2]); });
    var xs = P.map(function(q){ return q[0]; }), ys = P.map(function(q){ return q[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var sx = Math.max(x1 - x0, 1500), sy = Math.max(y1 - y0, 1500), k = Math.min((W - 2 * m) / sx, (H - 2 * m) / sy), ox = W / 2 - (x0 + x1) / 2 * k, oy = H / 2 - (y0 + y1) / 2 * k;
    var T = function(x, y){ return [Math.round((x * k + ox) * 10) / 10, Math.round((y * k + oy) * 10) / 10]; }, boxes = [], lab = "";
    var h = '<svg viewBox="0 0 ' + W + " " + H + '" style="width:100%;height:' + H + 'px;display:block;background:#fff;border:1px solid #DCE3EB;border-radius:10px">';
    if (s.done && w.segs.length > 1){ h += '<polygon points="' + w.segs.map(function(g){ return T(g.o.x1, g.o.y1).join(","); }).join(" ") + '" fill="#EEF4FB"/>'; }
    var label = function(t, mx, my, nx, ny, col, bg){ var tw = t.length * 7.4 + 12, th = 19, d = 15, lx, ly, ok = false;
      for (var i = 0; i < 9 && !ok; i++, d += 11){ lx = Math.max(tw / 2 + 2, Math.min(W - tw / 2 - 2, mx + nx * d)); ly = Math.max(th / 2 + 2, Math.min(H - th / 2 - 2, my + ny * d)); ok = !boxes.some(function(r){ return Math.abs(r[0] - lx) < (r[2] + tw) / 2 + 2 && Math.abs(r[1] - ly) < (r[3] + th) / 2 + 2; }); }
      boxes.push([lx, ly, tw, th]);
      lab += '<rect x="' + (lx - tw / 2) + '" y="' + (ly - th / 2) + '" width="' + tw + '" height="' + th + '" rx="9" fill="' + bg + '" stroke="' + col + '"/><text x="' + lx + '" y="' + (ly + 4.5) + '" text-anchor="middle" font-size="12.5" font-weight="800" fill="' + (bg === "#fff" ? col : "#fff") + '">' + t + "</text>"; };
    var lastW = !s.done && w.last && w.last.t === "w" ? w.walls[w.walls.length - 1] : null;
    w.segs.forEach(function(g){ var o = g.o, a = T(o.x1, o.y1), b = T(o.x2, o.y2), nx = DIR[o.d][1], ny = -DIR[o.d][0];   /* 外側＝進む向きの左（部屋は右） */
      if (g.t === "d"){ h += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="#9AA3AD" stroke-width="3" stroke-dasharray="5 4"/>'; }
      else { var on = o === lastW; h += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + (on ? "#FF00C8" : "#18202A") + '" stroke-width="' + (on ? 6 : 4) + '" stroke-linecap="round"/>'; } });
    w.segs.forEach(function(g){ var o = g.o, a = T(o.x1, o.y1), b = T(o.x2, o.y2), nx = DIR[o.d][1], ny = -DIR[o.d][0], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      if (g.t === "d") label("ドア " + F(o.L), mx, my, nx, ny, "#5B6673", "#fff");
      else { var on = o === lastW; label(C(o.n) + " " + F(o.L), mx, my, nx, ny, on ? "#FF00C8" : "#18202A", on ? "#FF00C8" : "#fff"); } });
    var st0 = T(0, 0); h += '<circle cx="' + st0[0] + '" cy="' + st0[1] + '" r="5" fill="#16A34A"/>';
    if (!s.done){ var p = T(w.x, w.y), dx = DIR[w.d][0], dy = DIR[w.d][1];
      h += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="7" fill="#FF00C8"/><line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + (p[0] + dx * 26) + '" y2="' + (p[1] + dy * 26) + '" stroke="#FF00C8" stroke-width="3" marker-end="url(#hb950a)"/>';
      h += '<defs><marker id="hb950a" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#FF00C8"/></marker></defs>';
      label(w.segs.length ? "いま" : "スタート", p[0], p[1], -dx * .7 + DIR[w.d][1] * .7, -dy * .7 - DIR[w.d][0] * .7, "#FF00C8", "#fff"); }
    return h + lab + "</svg>";
  }
  function render(){
    if (!root || root.hidden) return;
    var s = st(), w = walk(), c = cuts(w), o = stocks(), padOn = !$("pad").hidden && padCfg && padCfg.hb950;
    var bt = function(a, t, on, ex){ return '<button type="button" data-a="' + a + '" style="min-height:38px;padding:0 10px;border-radius:9px;border:1px solid ' + (on ? "#18202A" : "#C9D2DC") + ";background:" + (on ? "#18202A" : "#fff") + ";color:" + (on ? "#fff" : "#18202A") + ";font-weight:800;font-size:14px;" + (ex || "") + '">' + t + "</button>"; };
    $("hb950set").innerHTML = '<span style="align-self:center;font-size:12px;color:#5B6673;font-weight:700">キャップ</span>' + bt("ck", "かぶせる −10", s.cap !== "s") + bt("cs", "差し込み −0", s.cap === "s") +
      '<span style="flex:1"></span>' + bt("sk", "材 " + F(c.sk) + (o.L.length > 1 ? " ▾" : ""), false) +
      (w.doors ? '<div style="flex-basis:100%;display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span style="font-size:12px;color:#5B6673;font-weight:700">角のドア枠</span>' + bt("fw", s.fw > 0 ? "見込み " + s.fw + " ▾" : "ケーシング枠 ▾", false) + bt("bd", "ボード " + bdNow() + " ▾", false) +
        '<span style="font-size:12px;font-weight:800;color:#B45309">→ 枠が ' + chiri() + "mm 出る</span></div>" : "");
    var mp = $("hb950map"), top = mp.getBoundingClientRect().top, H = 240;
    if (padOn){ var pt = $("pad").getBoundingClientRect().top; H = Math.max(140, Math.min(320, Math.round(pt - top - 8))); }
    mp.innerHTML = svg(H);
    var L = $("hb950list"), r = "";
    if (!s.seq.length){
      r += '<div style="font-size:14px;line-height:1.7;color:#18202A;padding:6px 2px"><b>使い方</b><br>① スタートの角を決めて、次の角までボード面で測る<br>② ［入隅］か［出隅］を押す → そのまま次の壁へ<br>③ ドアは［ドア］で幅を入れる（巾木を止める所）<br>④ 一周すると、壁ごとの切り寸と材の本数が出ます<br><span style="color:#5B6673;font-size:12px">どちら回りでもOK。出隅もボード面までの寸法で大丈夫です。</span></div>';
      r += '<button type="button" data-a="go" style="width:100%;min-height:48px;border:0;border-radius:10px;background:#2563B0;color:#fff;font-weight:900;font-size:16px;margin-top:6px">▶ 測り始める</button>';
    } else {
      if (!padOn) r += '<div style="display:flex;gap:6px;margin:2px 0 8px">' + (s.done ? "" : bt("go", "▶ 続きを測る", true, "flex:1;background:#2563B0;border-color:#2563B0")) + bt("undo", "↶ 1つ戻す", false) + bt("clr", "最初から", false) + "</div>";
      if (s.done && w.gap > 10) r += '<div style="background:#FFF4E5;border:1px solid #F0B46B;border-radius:9px;padding:6px 8px;font-size:13px;font-weight:700;margin-bottom:6px">最初の所と ' + F(w.gap) + 'mm ずれています。測り間違いが無いか見てください</div>';
      r += '<div style="font-size:13px;color:#5B6673;font-weight:700;margin:2px 0 4px">切り寸（測った長さ → 切る長さ・' + (c.ded ? "どれも −" + c.ded + "mm" : "引かない") + '）</div><div style="border:1px solid #DCE3EB;border-radius:10px;overflow:hidden">';
      var row = function(a, b, grey){ return '<div style="display:flex;align-items:baseline;gap:8px;padding:8px 10px;border-top:1px solid #EEF1F5;' + (grey ? "color:#8A949F;font-size:13px" : "") + '">' + a + '<span style="margin-left:auto;text-align:right">' + b + "</span></div>"; };
      w.segs.forEach(function(g){
        if (g.t === "d"){ r += row("🚪 ドア " + F(g.o.L), "巾木なし", true); return; }
        var q = c.rows.filter(function(x){ return x.W === g.o; })[0]; if (!q) return;
        var L1 = '<b style="font-size:17px">' + C(g.o.n) + "</b> " + F(q.L) + (q.W.parts.length > 1 || (w.wrap && g.o.n === 1) ? '<small style="color:#8A949F">（足した長さ）</small>' : "");
        if (q.fw.length) L1 += '<br><small style="color:#B45309;font-weight:700">' + (c.ded ? "−" + c.ded + " " : "") + q.fw.map(function(v){ return "−" + v + "（角のドアの枠）"; }).join(" ") + "</small>";
        var R = q.a.length > 1 ? '<b style="font-size:18px">' + q.a.map(F).join(" ＋ ") + '</b><br><small style="color:#B45309;font-weight:700">' + (q.a.length === 2 ? "真ん中で突きつけ" : q.a.length + "本を突きつけ") + "</small>" : '<b style="font-size:18px">' + F(q.a[0]) + "</b>";
        r += row(L1 + " →", R);
      });
      r += "</div>";
      if (c.rows.length){
        r += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 4px">' +
          '<div style="flex:1 1 45%;background:#F3F7FC;border-radius:10px;padding:8px 10px"><div style="font-size:12px;color:#5B6673;font-weight:700">材</div><b style="font-size:20px">' + F(c.sk) + " × " + c.bins.length + '本</b><div style="font-size:12px;color:#5B6673">巾木 ' + (c.total / 1000).toFixed(2) + "m" + (c.joints ? "・継ぎ目 " + c.joints + "か所" : "") + "</div></div>" +
          '<div style="flex:1 1 45%;background:#F3F7FC;border-radius:10px;padding:8px 10px"><div style="font-size:12px;color:#5B6673;font-weight:700">キャップ</div><b style="font-size:16px">入隅 ' + c.cin + "・出隅 " + c.cout + "</b>" + (c.stop ? '<div style="font-size:12px;color:#5B6673">ドア際の止め ' + c.stop + "（使う時）</div>" : "") + (s.done ? "" : '<div style="font-size:12px;color:#5B6673">（一周すると最後の角も数えます）</div>') + "</div></div>";
        r += '<div style="font-size:13px;color:#5B6673;font-weight:700;margin:8px 0 4px">材の取り方</div><div style="font-size:14px;line-height:1.7">';
        c.bins.forEach(function(b, i){ r += "<div>" + (i + 1) + "本目：" + b.items.map(function(p){ return p.lab + " " + F(p.len); }).join("、") + ' <span style="color:#8A949F">（残り ' + F(c.sk - b.used) + "）</span></div>"; });
        r += "</div>";
        if (o.lab) r += '<div style="font-size:12px;color:#8A949F;margin-top:6px">材の長さは ' + o.lab + " の定尺から（見積と同じ巾木）</div>";
      }
    }
    L.innerHTML = r;
  }
  function onClick(e){
    var b = e.target.closest && e.target.closest("[data-a]"); if (!b) return; var a = b.dataset.a, s = st();
    if (a === "x"){ if (padCfg && padCfg.hb950) closePad(); root.hidden = true; document.body.classList.remove("hb950on"); return; }
    if (a === "ck" || a === "cs"){ s.cap = a === "cs" ? "s" : "k"; sv(); render(); return; }
    if (a === "sk"){ var o = stocks().L, i = o.indexOf(stockNow()); s.stock = o[(i + 1) % o.length]; sv(); render(); return; }
    if (a === "go"){ mode = "w"; again(); return; }
    if (a === "fw"){ var FW = [156, 171, 180, 0], k = FW.indexOf(s.fw); if (k === FW.length - 1){ mode = "fw"; again(); return; } s.fw = k < 0 ? 156 : FW[k + 1]; sv(); render(); return; }   /* 156→171→180→ケーシング→数字で入れる（155など） */
    if (a === "bd"){ s.bd = bdNow() === 12.5 ? 9.5 : 12.5; sv(); render(); return; }
    if (a === "undo"){ s.seq.pop(); s.done = false; sv(); render(); return; }
    if (a === "clr"){ if (!confirm950()) return; s.seq = []; s.done = false; sv(); render(); return; }
  }
  function confirm950(){ return window.confirm ? window.confirm("測った寸法を全部消して、最初から測りますか？") : true; }
  function open(){
    if (!root){ root = document.createElement("div"); root.id = "hb950";
      root.style.cssText = "position:fixed;left:0;right:0;top:0;bottom:0;z-index:2147483120;background:#fff;color:#18202A;display:flex;flex-direction:column;font-size:15px";
      root.innerHTML = '<div style="display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top,0px)) 10px 6px;border-bottom:1px solid #DCE3EB"><b style="font-size:18px;flex:1">巾木の切り寸</b><button type="button" data-a="x" style="min-height:38px;padding:0 12px;border-radius:9px;border:1px solid #C9D2DC;background:#fff;font-weight:800;font-size:14px;color:#18202A">← 戻る</button></div>' +
        '<div id="hb950set" style="display:flex;gap:6px;padding:6px 10px;flex-wrap:wrap"></div><div id="hb950map" style="padding:0 10px"></div><div id="hb950list" style="flex:1;overflow:auto;padding:8px 10px calc(24px + env(safe-area-inset-bottom,0px))"></div>';
      document.body.appendChild(root); root.addEventListener("click", onClick);
      var css = document.createElement("style"); css.textContent = "body.hb950on #pad{z-index:2147483160!important} body.hb950on .toast{z-index:2147483646!important;bottom:auto;top:calc(60px + env(safe-area-inset-top,0px))}"; document.head.appendChild(css);   /* 新しい図面（とても上の段）より上に、この画面 → その上にパッド */
      try { new MutationObserver(function(){ if (root && !root.hidden) setTimeout(render, 0); }).observe($("pad"), {attributes: true, attributeFilter: ["hidden"]}); } catch(e){}
    }
    root.hidden = false; document.body.classList.add("hb950on"); mode = "w"; render();
  }
  /* 入口：⋯メニュー */
  try { var mm = document.querySelector(".mm"); if (mm){ var b = document.createElement("button"); b.type = "button"; b.id = "hb950Btn"; b.textContent = "巾木の切り寸";
    b.onclick = function(){ var d = document.querySelector("details.mo"); if (d) d.removeAttribute("open"); open(); }; mm.insertBefore(b, mm.children[3] || null); } } catch(e){}
  window.HB950 = {open: open, walk: walk, cuts: function(){ return cuts(walk()); }, render: render};
})();
