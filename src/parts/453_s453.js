
/* ---------- CAD-669：新しい図面の「設備・電気の記号」（2026-11-27 Claude）----------
   この部品は「Claudeの持ち場」。他のAIは中を直さず、直してほしい所はドライブのメモで送ること。
   ・やること：新しい図面（ZUMEN）に、設備・照明・コンセントなどの記号を描く。読むのは窓口（MADO.read）だけ。保存データには触らない。
   ・描き方は「細い線で統一・そのまま印刷できる施工図」（翔伍基準）。線の太さは画面で何pxで決め、拡大しても細いまま。
     設備：キッチン（シンク・コンロ）・洗面化粧台・便器・浴槽・手洗い・下駄箱・洗濯機パン・点検口・床下収納・独立柱は、線画の記号で描く
           （今のアプリの水まわりは写真のような絵なので、印刷の図面には使わない）。
           階段・段差・枕棚・中段は、今のアプリの描き方（tenkenSvg。線画）をそのまま縮尺を合わせて使う。
     照明：DL＝小さい丸に黒丸、CL＝丸に十字、レール＝実寸の線（今のアプリと同じ形）。横に略号（DL・CL）。
     電気：コンセント＝丸に平行線2本、スイッチ＝黒丸、壁付け照明＝壁側を塗った丸、火災警報器＝丸に「警」、間接照明＝壁ぎわの破線。
           壁の部屋側の面に付けて描く（窓口の「面」の向きを使う）。
     撤去は赤、既存は灰色、新設は黒（図面の他の記号と同じ決まり）。
   ・ZUMEN の描き直しのたびに呼ばれる（ZUMEN.draw の中に、記号の段を1つだけ足した）。この部品が無ければ何も描かない。
   CAD-686：壁の物40種すべての記号（TV＝二重丸・LAN／ドアホン＝四角・分電盤＝半分塗りの四角・調光＝黒丸に矢・人感S・USB・
     手すり＝二重線・カーテンレール＝破線CR・可動棚＝点線の帯・板張りやタイル＝細い斜線の帯・ニッチ＝壁に彫り込み・アクセント＝壁1面の帯 ほか）。 */
(function(){
  "use strict";
  if (window.ZSYM) return;
  var VER = 1, NS = "http://www.w3.org/2000/svg", INK = "#18202A", SUB = "#7A8591", RED = "#C62828";
  (function(){ var c = document.createElement("style"); c.textContent = "#zumenRoot .zsym *{vector-effect:non-scaling-stroke}#zumenRoot .zsym text{vector-effect:none}"; document.head.appendChild(c); })();
  function warn(m, e){ try { console.warn("[ZSYM] " + m, e || ""); } catch(x){} }
  function fin(v){ return typeof v === "number" && isFinite(v); }
  function E(tag, at, par){ var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (par) par.appendChild(e); return e; }
  function colOf(st){ return st === "remove" ? RED : st === "exist" ? SUB : INK; }

  /* 設備1つの、壁を背にした向きの座標変換。dir：n＝北（上）の壁を背に、s＝南、e＝東、w＝西 */
  function frame(o){
    var dir = o.dir || "n", w = o.w || 600, d = fin(o.d) ? o.d : w, cx = o.x, cy = o.y;
    var T = function(x, y){   /* x：壁に沿って（-w/2〜w/2）、y：壁からの離れ（0〜d） */
      if (dir === "s") return [cx - x, cy + d / 2 - y];
      if (dir === "e") return [cx + d / 2 - y, cy + x];
      if (dir === "w") return [cx - d / 2 + y, cy - x];
      return [cx + x, cy - d / 2 + y];
    };
    return { T: T, w: w, d: d };
  }
  function poly(F, pts, at, g){ return E("path", Object.assign({ d: "M" + pts.map(function(p){ var q = F.T(p[0], p[1]); return q[0].toFixed(1) + " " + q[1].toFixed(1); }).join("L") + "Z", fill: "#fff", "stroke-width": .8 }, at), g); }
  function rectL(F, x0, y0, x1, y1, at, g){ return poly(F, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], at, g); }
  function ellL(F, x, y, rx, ry, at, g){   /* 楕円は、向きに合わせて rx／ry を入れ替える */
    var c = F.T(x, y), sw = /^[ew]$/.test(F.dir || ""); return E("ellipse", Object.assign({ cx: c[0].toFixed(1), cy: c[1].toFixed(1), rx: (sw ? ry : rx).toFixed(1), ry: (sw ? rx : ry).toFixed(1), fill: "#fff", "stroke-width": .8 }, at), g);
  }
  function lineL(F, a, b, at, g){ var p = F.T(a[0], a[1]), q = F.T(b[0], b[1]); return E("line", Object.assign({ x1: p[0].toFixed(1), y1: p[1].toFixed(1), x2: q[0].toFixed(1), y2: q[1].toFixed(1), "stroke-width": .7 }, at), g); }
  var RD1230 = null;   /* 今描いている階の家のデータ（MADO） */
  var LB = null;   /* CAD-1230：描いている間に書いた字の控え（最後に、重ならない所へ置き直す） */
  function text(g, x, y, s, size, col, mv){ var t = E("text", { x: x.toFixed(1), y: (y + size * .36).toFixed(1), "font-size": size.toFixed(1), "text-anchor": "middle", fill: col, stroke: "#fff", "stroke-width": (size * .16).toFixed(1), "stroke-linejoin": "round", "paint-order": "stroke" }, g); t.style.paintOrder = "stroke"; t.textContent = s; if (LB) LB.push({ t: t, s: String(s), x: x, y: y, z: size, mv: mv || null }); return t; }

  /* 箱の中に名前を収める：細長い箱は長い方向に字を回し、字の大きさは箱に合わせて小さくする */
  function boxText(g, F, str, lab, col){
    var c = F.T(0, F.d / 2), ew = /^[ew]$/.test(F.dir || ""), bw = ew ? F.d : F.w, bh = ew ? F.w : F.d, rot = bh > bw * 1.15, lng = rot ? bh : bw, sht = rot ? bw : bh;
    var size = Math.min(lab, lng * .82 / Math.max(1, str.length), sht * .62), t = text(g, c[0], c[1], str, size, col);
    if (rot){ t.setAttribute("transform", "rotate(-90 " + c[0].toFixed(1) + " " + c[1].toFixed(1) + ")"); if (LB) LB[LB.length - 1].rot = 1; }
    return t;
  }
  function tkOne(o, g, f){
    var col = colOf(o.state), at = { stroke: col }, F = frame(o), w = F.w, d = F.d, k = o.kind; F.dir = o.dir || "n";
    var lab = 150 * f;
    if (k === "kitchen"){
      rectL(F, -w / 2, 0, w / 2, d, at, g);
      lineL(F, [-w / 2, d - 40], [w / 2, d - 40], at, g);                                         /* 天板の前の縁 */
      var sw = Math.min(800, w * .32), sx = -w / 2 + Math.min(450, w * .12);
      rectL(F, sx, d * .18, sx + sw, d * .78, Object.assign({ rx: 40 }, at), g);                    /* シンク */
      E("circle", { cx: F.T(sx + sw / 2, d * .1)[0].toFixed(1), cy: F.T(sx + sw / 2, d * .1)[1].toFixed(1), r: 30, fill: "#fff", stroke: col, "stroke-width": .7 }, g);
      var cxk = w / 2 - Math.min(450, w * .18);                                                   /* コンロ（3口） */
      [[cxk - 130, d * .3], [cxk + 130, d * .3], [cxk, d * .66]].forEach(function(p){ var c = F.T(p[0], p[1]); E("circle", { cx: c[0].toFixed(1), cy: c[1].toFixed(1), r: Math.min(95, d * .14), fill: "none", stroke: col, "stroke-width": .7 }, g); });
    } else if (k === "senmen" || k === "tearai"){
      rectL(F, -w / 2, 0, w / 2, d, at, g);
      ellL(F, 0, d * .56, w * (k === "tearai" ? .32 : .3), d * .28, at, g);
      E("circle", { cx: F.T(0, d * .14)[0].toFixed(1), cy: F.T(0, d * .14)[1].toFixed(1), r: 22, fill: "#fff", stroke: col, "stroke-width": .7 }, g);
    } else if (k === "wc"){
      rectL(F, -w * .45, 0, w * .45, d * .27, Object.assign({ rx: 30 }, at), g);                  /* タンク */
      ellL(F, 0, d * .62, w * .4, d * .36, at, g);                                                /* 便座 */
      ellL(F, 0, d * .64, w * .25, d * .23, at, g);
    } else if (k === "bath"){
      rectL(F, -w / 2, 0, w / 2, d, at, g);
      rectL(F, -w / 2 + 90, 90, w / 2 - 90, d - 90, Object.assign({ rx: 110 }, at), g);
      var dc = F.T(-w / 2 + 230, d / 2); E("circle", { cx: dc[0].toFixed(1), cy: dc[1].toFixed(1), r: 35, fill: "none", stroke: col, "stroke-width": .7 }, g);
    } else if (k === "geta"){
      rectL(F, -w / 2, 0, w / 2, d, at, g);
      lineL(F, [-w / 2, 0], [w / 2, d], at, g);
      boxText(g, F, "下駄箱", lab, col);
    } else if (k === "senpan"){
      rectL(F, -w / 2, 0, w / 2, d, Object.assign({ rx: 60 }, at), g);
      var pc = F.T(w * .3, d * .7); E("circle", { cx: pc[0].toFixed(1), cy: pc[1].toFixed(1), r: 45, fill: "none", stroke: col, "stroke-width": .7 }, g);
      boxText(g, F, "洗濯機", lab, col);
    } else return false;
    return true;
  }
  /* 正方形の物（向きなし）：点検口・床下収納・独立柱 */
  function sqOne(o, g, f){
    var col = colOf(o.state), h = (o.ext && fin(o.ext[0])) ? o.ext[0] : (o.w || 600) / 2, hy = (o.ext && fin(o.ext[1])) ? o.ext[1] : h, x0 = o.x - h, y0 = o.y - hy, k = o.kind, lab = 140 * f;
    if (k === "pillar"){ E("rect", { x: x0, y: y0, width: 2 * h, height: 2 * hy, fill: col, stroke: col, "stroke-width": .8 }, g); return true; }
    if (k === "floor" || k === "ceil" || k === "yukaten" || k === "yukashu"){
      var dash = k === "ceil" ? "4 3" : null, at = { x: x0, y: y0, width: 2 * h, height: 2 * hy, fill: "#fff", stroke: col, "stroke-width": .8 }; if (dash) at["stroke-dasharray"] = dash;
      E("rect", at, g);
      var la = { stroke: col, "stroke-width": .6 }; if (dash) la["stroke-dasharray"] = dash;
      E("line", Object.assign({ x1: x0, y1: y0, x2: x0 + 2 * h, y2: y0 + 2 * hy }, la), g); E("line", Object.assign({ x1: x0 + 2 * h, y1: y0, x2: x0, y2: y0 + 2 * hy }, la), g);
      text(g, o.x, y0 + 2 * hy + lab * 1.1, k === "ceil" ? "天井点検口" : k === "yukashu" ? "床下収納" : "床下点検口", lab, col, { p: 1, own: o, must: 1, c: around1230(o.x, o.y, h, hy, tw2("天井点検口", lab), lab, lab * 1.1) });
      return true;
    }
    return false;
  }
  /* 今のアプリの線画（tenkenSvg）を、図面の縮尺に合わせて載せる：階段・段差・枕棚・中段・エアコン用コンセント ほか */
  function appOne(o, g, f){
    if (typeof tenkenSvg !== "function" || !o.raw) return false;
    var k = 22 * f, P = function(q){ return [q[0] / k, q[1] / k]; }, s = "";
    try { s = tenkenSvg(Object.assign({}, o.raw), -1, P); } catch(e){ warn("tenkenSvg " + o.kind, e); return false; }
    if (!s || /<image|url\(#/.test(s)) return false;   /* 絵（画像）を使う描き方は、印刷の図面には載せない */
    var wrap = E("g", { transform: "scale(" + k + ")" }, g);
    try { wrap.innerHTML = s; } catch(e){ wrap.remove(); return false; }
    if (o.kind === "stair") stairMark(wrap, false);
    return true;
  }
  /* CAD-733：階段の字は段の中に「上り」（下の階の階段を描く時は「下り」）。外に出すと壁の線に重なるため。
     下りは、歩く線の矢印を反対の端（上の階の側）に付け替える */
  function stairMark(wrap, down){
    try {
      var walk = [].slice.call(wrap.querySelectorAll('line,path')).filter(function(e){ return e.getAttribute("stroke-width") === "1.5"; });
      if (down && walk.length >= 2){
        var head = walk[walk.length - 1], wl = walk[walk.length - 2], hp = (head.getAttribute("d") || "").match(/-?[\d.]+(?:e-?\d+)?/g) || [];
        var r = hp.length >= 4 ? Math.hypot(hp[0] - hp[2], hp[1] - hp[3]) : 5, a, b;
        if (wl.tagName.toLowerCase() === "line"){ a = [+wl.getAttribute("x1"), +wl.getAttribute("y1")]; b = [+wl.getAttribute("x2"), +wl.getAttribute("y2")]; }
        else { var q = (wl.getAttribute("d") || "").match(/-?[\d.]+(?:e-?\d+)?/g) || []; a = [+q[0], +q[1]]; b = [+q[2], +q[3]]; }
        if (isFinite(a[0]) && isFinite(b[0]) && (a[0] !== b[0] || a[1] !== b[1])){
          var ang = Math.atan2(a[1] - b[1], a[0] - b[0]);
          head.setAttribute("d", "M" + (a[0] + Math.cos(ang + 2.6) * r) + " " + (a[1] + Math.sin(ang + 2.6) * r) + " L" + a[0] + " " + a[1] + " L" + (a[0] + Math.cos(ang - 2.6) * r) + " " + (a[1] + Math.sin(ang - 2.6) * r));
        }
      }
      if (down) [].slice.call(wrap.querySelectorAll("[data-ub]")).forEach(function(e){ e.remove(); });   /* CAD-976：階段下の物入は、2階の「下り」には描かない */
      var rc = wrap.querySelector("rect"), tx = [].slice.call(wrap.querySelectorAll("text")).filter(function(t){ return !t.hasAttribute("data-ub"); });   /* CAD-976：物入の字は残す */
      if (!rc || !tx.length) return;
      var cx = +rc.getAttribute("x") + +rc.getAttribute("width") / 2, cy = +rc.getAttribute("y") + +rc.getAttribute("height") / 2;
      if (!down && tx[0].hasAttribute("data-ux")){ cx = +tx[0].getAttribute("data-ux"); cy = +tx[0].getAttribute("data-uy"); }   /* CAD-976：物入がある時は、残った段の所に「上り」 */
      tx.forEach(function(t, i){ if (i){ t.remove(); return; } t.textContent = down ? "下り" : "上り"; t.setAttribute("x", cx); t.setAttribute("y", cy + 3); t.setAttribute("style", "font-size:8px;font-weight:700;fill:#3E4A57"); t.setAttribute("paint-order", "stroke"); t.setAttribute("stroke", "#fff"); t.setAttribute("stroke-width", "2.4"); });
    } catch(e){ warn("階段の字", e); }
  }
  function boxOne(o, g, f){   /* どの描き方も無い物：外形の四角と名前だけ */
    var col = colOf(o.state), h = (o.ext && fin(o.ext[0])) ? o.ext[0] : (o.w || 600) / 2, hy = (o.ext && fin(o.ext[1])) ? o.ext[1] : h;
    E("rect", { x: o.x - h, y: o.y - hy, width: 2 * h, height: 2 * hy, fill: "#fff", stroke: col, "stroke-width": .8 }, g);
    var nm = ""; try { nm = (typeof TKN !== "undefined" && TKN[o.kind]) ? TKN[o.kind] : o.kind; } catch(e){ nm = o.kind; }
    text(g, o.x, o.y, String(nm).slice(0, 8), 130 * f, col);
  }

  /* 照明 */
  function ltOne(t, g, f){
    var col = colOf(t.state === "swap" ? "new" : t.state), lab = 150 * f;
    if (t.kind === "rail"){
      var len = t.len || 1500, hz = t.dir !== "v", x1 = hz ? t.x - len / 2 : t.x, x2 = hz ? t.x + len / 2 : t.x, y1 = hz ? t.y : t.y - len / 2, y2 = hz ? t.y : t.y + len / 2;
      E("line", { x1: x1, y1: y1, x2: x2, y2: y2, stroke: col, "stroke-width": 2.2 }, g);
      [-.32, 0, .32].forEach(function(q){ E("circle", { cx: t.x + (hz ? q * len : 0), cy: t.y + (hz ? 0 : q * len), r: 55, fill: "#fff", stroke: col, "stroke-width": .8 }, g); });
      text(g, t.x, (hz ? t.y : y2) + lab * 1.4, "レール", lab, col, { p: 0, own: t, must: 1, c: around1230(t.x, t.y, hz ? (t.len || 1500) / 2 : 70, hz ? 70 : (t.len || 1500) / 2, tw2("レール", lab), lab, lab * 1.0) });
    } else {
      var dl = t.kind === "down", r = dl ? 85 : 190;
      E("circle", { cx: t.x, cy: t.y, r: r, fill: "#fff", stroke: col, "stroke-width": .9 }, g);
      if (dl) E("circle", { cx: t.x, cy: t.y, r: r * .38, fill: col }, g);
      else E("path", { d: "M" + (t.x - r * .7) + " " + t.y + "H" + (t.x + r * .7) + "M" + t.x + " " + (t.y - r * .7) + "V" + (t.y + r * .7), stroke: col, "stroke-width": .8, fill: "none" }, g);
      text(g, t.x, t.y + r + lab * .9, dl ? "DL" : "CL", lab, col, { p: 0, own: t, must: 1, c: around1230(t.x, t.y, r, r, tw2("DL", lab), lab, lab * .9) });
    }
    if (t.state === "remove"){ var rr = t.kind === "rail" ? 160 : 210; E("path", { d: "M" + (t.x - rr) + " " + (t.y - rr) + "L" + (t.x + rr) + " " + (t.y + rr) + "M" + (t.x + rr) + " " + (t.y - rr) + "L" + (t.x - rr) + " " + (t.y + rr), stroke: RED, "stroke-width": 1, fill: "none" }, g); }
  }

  /* 電気（壁の物）：壁の部屋側の面に付ける */
  /* 壁の物：壁の部屋側の面に付けて描く（CAD-686：40種すべて。電灯コンセント図の書き方） */
  function fxType(k){ try { return (typeof FK !== "undefined" && FK[k]) ? FK[k][1] : ""; } catch(e){ return ""; } }
  var PTL = { usb: "USB", tv: "TV", lan: "LAN", doorphone: "DH", sensor: "S", dimmer: "D", spot: "SP", pendant: "P", coat: "フック", hanger: "物干", paper: "紙巻", tvwall: "TV" };
  var SEGL = { rail: "手摺", rod: "CR", roll: "RS", blind: "BL", picrail: "PR", duct: "DR", indirect: "間接", towel: "タオル", shelf: "可動棚", pipe: "HP" };
  var AREAL = { board: "板張", tile: "タイル", eco: "エコカラット", shikkui: "漆喰", waist: "腰壁", under: "補強", niche: "ニッチ", kuri: "くりぬき", counter: "カウンター", cshelf: "棚", mirror: "姿見", curtbox: "CB", demo: "剥がし" };
  function fxFrame(t, W){
    var w = W[t.wall]; if (!w) return null;
    var side = t.side || w.inner || 1, nx = -w.uy * side, ny = w.ux * side, th = (w.th || 120) / 2;
    return { w: w, side: side, nx: nx, ny: ny, th: th, at: function(u, off){ return [w.a[0] + w.ux * u + nx * (th + off), w.a[1] + w.uy * u + ny * (th + off)]; } };
  }
  /* 壁の物の名前：壁から base 離した所に、字の幅（横書き）の分だけ部屋の内側へずらして置く（縦の壁でも壁にかぶらない） */
  function tw2(str, size){ var w = 0; for (var i = 0; i < str.length; i++) w += str.charCodeAt(i) < 128 ? size * .62 : size * 1.0; return w; }
  function fxLabel(g, F, u, base, str, size, col, o){
    if (!str) return; var ext = Math.abs(F.nx) * tw2(str, size) / 2 + Math.abs(F.ny) * size * .6;
    var c = F.at(u, base + ext + 20), L = F.w.len || 0, half = Math.abs(F.w.ux) * tw2(str, size) / 2 + Math.abs(F.w.uy) * size * .6, C = [];
    /* CAD-1230：置いてよい所の候補＝壁に沿って左右へ（その物の幅の中。小さい物は左右 700 まで）・少し部屋の内側へ */
    o = o || {}; var r0 = o.r ? o.r[0] + half : u - 700, r1 = o.r ? o.r[1] - half : u + 700, dn = Math.abs(F.ny) > .5 ? size * 1.15 : size * 1.4;
    for (var j = 0; j < 3; j++) for (var i = 0; i <= 40; i++){ var us = i ? [u - i * 130, u + i * 130] : [u]; us.forEach(function(q){ if (i && (q < Math.max(r0, half) || q > Math.min(r1, L - half))) return; var p = F.at(q, base + ext + 20 + j * dn), a = F.at(q, 40); C.push([p[0], p[1], a[0], a[1]]); }); }
    return text(g, c[0], c[1], str, size, col, { p: o.p == null ? 2 : o.p, own: o.t, must: o.must, key: o.key, c: C });
  }
  /* ---------- CAD-1230（翔伍 12/29「アクセント」などの小さい字が、ほかの字・記号に重なっていた →「なおして」）----------
     前は、字をそれぞれ決まった所に書くだけで、となりの字や記号を見ていなかった。
     全部描いた後で、動かしてよい字（照明 → 点検口 → 電気 → 床の一部分 → 壁の物 → アクセント の順）を、
     候補の中から「ほかの字・記号・壁に掛からない、いちばん近い所」へ置き直す。どこにも無ければ、字を少し小さく（0.85・0.7）→ それでも無ければ書かない（印の帯・記号は残る）。
     部屋名・広さ・寸法は動かさない（先に決まっている）。同じ壁の同じ面の「アクセント」は1回だけ書く */
  function around1230(x, y, hx, hy, w, z, gap){   /* 記号のまわり：下 → 上 → 右 → 左 → 斜め */
    var X = hx + w / 2 + z * .25, Y = hy + gap, C = [[0, Y], [0, -Y], [X, 0], [-X, 0]];
    [.5, 1].forEach(function(k){ C.push([k * X, Y], [-k * X, Y], [k * X, -Y], [-k * X, -Y]); }); [.5, 1].forEach(function(k){ C.push([X, k * hy], [X, -k * hy], [-X, k * hy], [-X, -k * hy]); });
    for (var i = 0; i < 4; i++) for (var y1 = -Y - z; y1 <= Y + z; y1 += z * .5) C.push([X + i * z * .6, y1], [-X - i * z * .6, y1]);   /* 右・左は、上下へ細かくずらす */
    for (var j = -4; j <= 4; j++) C.push([j * X / 3, Y + z], [j * X / 3, -Y - z], [j * X / 3, Y], [j * X / 3, -Y]);
    return C.map(function(q){ return [x + q[0], y + q[1], x, y]; });
  }
  /* アクセントの面が、壁のどこからどこまでか（貼った部屋に面している所） */
  function accR1230(t, F){
    var L = F.w.len || 0, r = t.raw || (typeof S !== "undefined" && S.fx && S.fx[t.i]) || {}, all = [0, L], Q = null;
    if (r.rm == null || !RD1230) return all; (RD1230.rooms || []).forEach(function(q){ if (q.id === "r" + r.rm) Q = q.poly; }); if (!Q || Q.length < 3) return all;
    var ins = function(p){ var c = false; for (var i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > p[1]) !== (Q[j][1] > p[1]) && p[0] < (Q[j][0] - Q[i][0]) * (p[1] - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c; return c; };
    var a = null, b = null; for (var u = 25; u < L; u += 25) if (ins(F.at(u, 60))){ if (a == null) a = u; b = u; }
    return a == null || b - a < 200 ? all : [a <= 50 ? 0 : a - 25, b >= L - 50 ? L : b + 25];
  }
  function symBox1230(rd, W){   /* 記号そのものの四角（字の分は入れない） */
    var out = [];
    (rd.things || []).forEach(function(t){ try {
      if (t.list === "tenken" && fin(t.x) && fin(t.y)){ var h = (t.ext && fin(t.ext[0])) ? t.ext[0] : (t.w || 600) / 2, hy = (t.ext && fin(t.ext[1])) ? t.ext[1] : h; out.push({ t: t, b: [t.x - h, t.y - hy, t.x + h, t.y + hy] }); }
      else if (t.list === "lights" && fin(t.x) && fin(t.y)){ var L = (t.len || 1500) / 2, r = t.kind === "down" ? 85 : 190, hz = t.dir !== "v"; if (t.kind === "rail") out.push({ t: t, b: hz ? [t.x - L, t.y - 70, t.x + L, t.y + 70] : [t.x - 70, t.y - L, t.x + 70, t.y + L] }); else out.push({ t: t, b: [t.x - r, t.y - r, t.x + r, t.y + r] }); }
      else if (t.list === "fx" && fxType(t.kind)){ var F = fxFrame(t, W), ty = fxType(t.kind), k = t.kind; if (!F) return;
        var a, b, q1, q2; if (ty === "pt"){ if (!fin(t.u)) return; var hw = k === "panel" ? 250 : k === "tvwall" ? 500 : k === "aircon" ? 400 : k === "alarm" ? 120 : k === "sconce" ? 95 : 80, dp = k === "panel" ? 140 : k === "tvwall" ? 70 : k === "aircon" ? 230 : k === "alarm" ? 250 : k === "switch" || k === "dimmer" ? 125 : k === "sconce" ? 200 : 175; a = t.u - hw; b = t.u + hw; q1 = F.at(a, 0); q2 = F.at(b, dp); }
        else if (ty === "wall"){ var aR = accR1230(t, F); q1 = F.at(aR[0], 0); q2 = F.at(aR[1], 45); }
        else { a = fin(t.u) ? t.u : 0; b = a + (fin(t.len) ? t.len : (F.w.len || 0)); if (k === "niche" || k === "kuri") return; q1 = F.at(a, 0); q2 = F.at(b, k === "counter" ? 450 : k === "cshelf" ? 250 : k === "pipe" || k === "shelf" ? 300 : k === "curtbox" ? 150 : 90); }
        out.push({ t: t, b: [Math.min(q1[0], q2[0]), Math.min(q1[1], q2[1]), Math.max(q1[0], q2[0]), Math.max(q1[1], q2[1])] }); }
    } catch(e){} });
    return out;
  }
  function bxOf1230(x, y, s, z, rot){ var w = tw2(s, z) / 2 + z * .06, h = z * .52; return rot ? [x - h, y - w, x + h, y + w] : [x - w, y - h, x + w, y + h]; }
  function tBox1230(t, k){ var z = parseFloat(t.style.fontSize || t.getAttribute("font-size") || 9) * k, x = +t.getAttribute("x") * k, y = +t.getAttribute("y") * k - z * .36, an = t.getAttribute("text-anchor") || t.style.textAnchor, w = tw2(t.textContent || "", z); if (an !== "middle") x += (an === "end" ? -1 : 1) * w / 2; return bxOf1230(x, y, t.textContent || "", z); }
  /* 部屋名を細かく探し直す時に避ける四角：記号そのもの（頭の上の枕棚は、点線の内側に字を書いてよいので除く）＋載せた絵の中の字（枕棚 H1,800 など） */
  function naka1230(rd, f){
    var W = Object.create(null), out; (rd.walls || []).forEach(function(w){ if (w.id) W[w.id] = w; });
    out = symBox1230(rd, W).filter(function(q){ return q.t.kind !== "makura"; }).map(function(q){ return q.b; });
    var k = 22 * (f || 1), P = function(q){ return [q[0] / k, q[1] / k]; };
    (rd.things || []).forEach(function(o){ if (o.list !== "tenken" || !o.raw || o.kind === "stair" || typeof tenkenSvg !== "function") return; try { var s = tenkenSvg(Object.assign({}, o.raw), -1, P); if (!s || s.indexOf("<text") < 0 || /<image|url\(#/.test(s)) return; var w = document.createElementNS(NS, "g"); w.innerHTML = s; [].slice.call(w.querySelectorAll("text")).forEach(function(t){ out.push(tBox1230(t, k)); }); } catch(e){} });
    return out;
  }
  function place1230(g, L, rd, W){
    var all = LB || [], keep = [], hitB = function(a, b, m){ return a[0] < b[2] + m && b[0] < a[2] + m && a[1] < b[3] + m && b[1] < a[3] + m; };
    var bxOf = bxOf1230;
    (L.labels || []).forEach(function(q){ if (q.bx) keep.push(q.bx); });
    all.forEach(function(o){ if (!o.mv) keep.push(bxOf(o.x, o.y, o.s, o.z, o.rot)); });
    var sym = symBox1230(rd, W), walls = (rd.walls || []).filter(function(w){ return w && w.a && w.len > 0; }), op = L.avoidOp || [];
    var onWall = function(b){ var cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, hw = (b[2] - b[0]) / 2, hh = (b[3] - b[1]) / 2; return walls.some(function(w){ var l = w.len / 2, t = (w.th || 120) / 2, dx = cx - (w.a[0] + w.ux * l), dy = cy - (w.a[1] + w.uy * l), ax = Math.abs(w.ux), ay = Math.abs(w.uy);
      return Math.abs(dx) < hw + ax * l + ay * t && Math.abs(dy) < hh + ay * l + ax * t && Math.abs(dx * w.ux + dy * w.uy) < l + hw * ax + hh * ay && Math.abs(dy * w.ux - dx * w.uy) < t + hw * ay + hh * ax; }); };
    var cross = function(c){ if (c.length < 4) return false; return walls.some(function(w){ var sd = function(x, y){ return (x - w.a[0]) * -w.uy + (y - w.a[1]) * w.ux; }, s0 = sd(c[0], c[1]), s1 = sd(c[2], c[3]); if (s0 * s1 >= 0) return false; var k = s0 / (s0 - s1), px = c[0] + (c[2] - c[0]) * k, py = c[1] + (c[3] - c[1]) * k, u = (px - w.a[0]) * w.ux + (py - w.a[1]) * w.uy; return u > 0 && u < w.len; }); };
    var done = Object.create(null), n = { ugoki: 0, kesu: 0 };
    /* 載せた絵の中の字（枕棚 H1,800 など）：戸の開く所・壁に掛かる時は、2行いっしょに空いた所へずらす。階段の「上り」は動かさない */
    try { [].slice.call(g.querySelectorAll("g[transform]")).forEach(function(w){ var k = +((w.getAttribute("transform") || "").match(/^scale\(([\d.]+)\)$/) || [])[1]; if (!(k > 0)) return; var T = [].slice.call(w.querySelectorAll("text")), B = T.map(function(t){ return tBox1230(t, k); }); if (!T.length) return;
        var mv = function(d){ return B.map(function(b){ return [b[0] + d[0], b[1] + d[1], b[2] + d[0], b[3] + d[1]]; }); }, ng = function(X){ return X.some(function(b){ return op.some(function(q){ return hitB(q, b, 0); }) || onWall(b) || keep.some(function(q){ return hitB(q, b, 12); }); }); };
        if (T.length <= 2 && !/^(上り|下り)$/.test(T[0].textContent || "") && ng(B)){ var C = []; for (var i = -10; i <= 10; i++) for (var j = -10; j <= 10; j++) C.push([i * 60, j * 60]); C.sort(function(p, q){ return Math.hypot(p[0], p[1]) - Math.hypot(q[0], q[1]); });
          var c = C.filter(function(d){ return !ng(mv(d)) && !cross([(B[0][0] + B[0][2]) / 2 + d[0], (B[0][1] + B[0][3]) / 2 + d[1], (B[0][0] + B[0][2]) / 2, B[0][1]]); })[0]; if (c){ T.forEach(function(t){ t.setAttribute("x", (+t.getAttribute("x") + c[0] / k).toFixed(2)); t.setAttribute("y", (+t.getAttribute("y") + c[1] / k).toFixed(2)); }); B = mv(c); n.ugoki++; } }
        B.forEach(function(b){ keep.push(b); }); }); } catch(e){ warn("絵の中の字", e); }
    /* 字は、自分の記号のいちばん近くに。ほかの名前のある記号の方が近い所には置かない（タオル掛けの字が、向かいの手摺の横へ行くと取り違える） */
    var own = all.filter(function(o){ return o.mv && o.mv.own && o.mv.p < 5; }).map(function(o){ return o.mv.own; }), nb = sym.filter(function(q){ return own.indexOf(q.t) >= 0; });
    var gapB = function(a, b){ return Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3])); };
    var chigau = function(b, m){ if (!m.own || m.p === 5) return false; var me = nb.filter(function(q){ return q.t === m.own; })[0]; if (!me) return false; var d = gapB(me.b, b); return nb.some(function(q){ return q.t !== m.own && q.t.kind !== m.own.kind && !hitB(q.b, me.b, 0) && gapB(q.b, b) < d - 30; }); };   /* 重なって付いている物どうし（天井点検口と床下点検口）は、となりに並べてよい */
    all.filter(function(o){ return o.mv; }).map(function(o, i){ o.i = i; return o; }).sort(function(a, b){ return a.mv.p - b.mv.p || a.i - b.i; }).forEach(function(o){
      var m = o.mv, best = null, bc = 1e18, bz = o.z;
      if (m.key){ if (done[m.key]){ o.t.remove(); return; } done[m.key] = 1; }
      [1, .85, .7].some(function(k){ var z = o.z * k; m.c.forEach(function(c){ var b = bxOf(c[0], c[1], o.s, z), d = Math.hypot(c[0] - o.x, c[1] - o.y); if (d >= bc) return;
          if (keep.some(function(q){ return hitB(q, b, 12); }) || sym.some(function(q){ return q.t !== m.own && hitB(q.b, b, 0); }) || onWall(b) || cross(c) || chigau(b, m)) return;
          if (op.some(function(q){ return hitB(q, b, 0); })){ if (m.p === 5) return; d += 500; } if (d < bc){ bc = d; best = c; bz = z; } }); return !!best; });
      if (!best && m.must) m.c.some(function(c){ var b = bxOf(c[0], c[1], o.s, o.z * .7); if (keep.some(function(q){ return hitB(q, b, 0); }) || onWall(b) || cross(c) || chigau(b, m) || sym.some(function(q){ return q.t !== m.own && !(q.t.list === "fx" && fxType(q.t.kind) === "pt") && hitB(q.b, b, 0); })) return false; best = c; bz = o.z * .7; return true; });   /* 照明・点検口・電気：コンセントなどの小さい記号に少し掛かっても、字どうしが重ならなければ書く（便器・点検口などの上には書かない） */
      if (!best){ o.t.remove(); n.kesu++; return; }
      if (best[0] !== o.x || best[1] !== o.y || bz !== o.z){ n.ugoki++; o.t.setAttribute("x", best[0].toFixed(1)); o.t.setAttribute("y", (best[1] + bz * .36).toFixed(1)); o.t.setAttribute("font-size", bz.toFixed(1)); o.t.setAttribute("stroke-width", (bz * .16).toFixed(1)); }
      keep.push(bxOf(best[0], best[1], o.s, bz)); if (o.t.parentNode) o.t.parentNode.appendChild(o.t);   /* 後から描いた記号の下に隠れないように、いちばん上へ */
    });
    window.JI1230 = n;
  }
  function band(g, F, u0, u1, d0, d1, at){ var a = F.at(u0, d0), b = F.at(u1, d0), c = F.at(u1, d1), e = F.at(u0, d1); return E("path", Object.assign({ d: "M" + a.join(" ") + "L" + b.join(" ") + "L" + c.join(" ") + "L" + e.join(" ") + "Z", "stroke-width": .7 }, at), g); }
  function fxOne(t, W, g, f){
    var F = fxFrame(t, W); if (!F) return;
    var w = F.w, col = colOf(t.kind === "demo" ? "remove" : t.state), k = t.kind, typ = fxType(k), lab = 130 * f, c;
    if (typ === "pt"){
      if (!fin(t.u)) return;
      if (k === "outlet" || k === "usb"){
        var r = 80; c = F.at(t.u, r + 15);
        E("circle", { cx: c[0], cy: c[1], r: r, fill: "#fff", stroke: col, "stroke-width": .8 }, g);
        [-28, 28].forEach(function(s2){ E("line", { x1: c[0] + w.ux * s2 - F.nx * r * .55, y1: c[1] + w.uy * s2 - F.ny * r * .55, x2: c[0] + w.ux * s2 + F.nx * r * .55, y2: c[1] + w.uy * s2 + F.ny * r * .55, stroke: col, "stroke-width": .7 }, g); });
        if (k === "usb") fxLabel(g, F, t.u, 2 * r + 15, "USB", lab * .8, col, { t: t, must: 1 });
      } else if (k === "switch" || k === "dimmer"){
        c = F.at(t.u, 70); E("circle", { cx: c[0], cy: c[1], r: 55, fill: col }, g);
        if (k === "dimmer"){ E("line", { x1: c[0] + w.ux * 40 + F.nx * 40, y1: c[1] + w.uy * 40 + F.ny * 40, x2: c[0] + w.ux * 110 + F.nx * 110, y2: c[1] + w.uy * 110 + F.ny * 110, stroke: col, "stroke-width": .8 }, g); fxLabel(g, F, t.u, 125, "D", lab * .8, col, { t: t, must: 1 }); }   /* 調光：黒丸に矢 */
      } else if (k === "sconce"){
        var rs = 95; c = F.at(t.u, rs + 10);
        E("circle", { cx: c[0], cy: c[1], r: rs, fill: "#fff", stroke: col, "stroke-width": .8 }, g);
        var a0 = [c[0] - w.ux * rs, c[1] - w.uy * rs], a1 = [c[0] + w.ux * rs, c[1] + w.uy * rs], sw = (F.side > 0) ? 0 : 1;
        E("path", { d: "M" + a0[0] + " " + a0[1] + "A" + rs + " " + rs + " 0 0 " + sw + " " + a1[0] + " " + a1[1] + "Z", fill: col }, g);   /* 壁側の半分を塗る */
      } else if (k === "alarm"){
        c = F.at(t.u, 130); E("circle", { cx: c[0], cy: c[1], r: 120, fill: "#fff", stroke: col, "stroke-width": .8 }, g); text(g, c[0], c[1], "警", 150 * f, col);
      } else if (k === "tv"){
        c = F.at(t.u, 95); E("circle", { cx: c[0], cy: c[1], r: 80, fill: "#fff", stroke: col, "stroke-width": .8 }, g); E("circle", { cx: c[0], cy: c[1], r: 40, fill: "none", stroke: col, "stroke-width": .7 }, g);   /* テレビ端子：二重丸 */
        fxLabel(g, F, t.u, 175, "TV", lab * .8, col, { t: t, must: 1 });
      } else if (k === "panel"){
        band(g, F, t.u - 250, t.u + 250, 0, 140, { fill: "#fff", stroke: col });
        var p1 = F.at(t.u - 250, 0), p2 = F.at(t.u + 250, 140), p3 = F.at(t.u + 250, 0);
        E("path", { d: "M" + p1.join(" ") + "L" + p2.join(" ") + "L" + p3.join(" ") + "Z", fill: col }, g);   /* 分電盤：四角の半分を塗る */
      } else if (k === "tvwall"){
        band(g, F, t.u - 500, t.u + 500, 0, 70, { fill: "#fff", stroke: col }); fxLabel(g, F, t.u, 70, "壁掛TV", lab * .8, col, { t: t, must: 1 });
      } else if (k === "aircon"){   /* CAD-760：エアコン（室内機）＝幅800・奥行230の四角に「AC」 */
        band(g, F, t.u - 400, t.u + 400, 0, 230, { fill: "#fff", stroke: col, "stroke-dasharray": "4 2" }); (function(){ var ca = F.at(t.u, 115); text(g, ca[0], ca[1], "AC", lab * .8, col); })();
      } else {
        var sq = k === "lan" || k === "doorphone"; c = F.at(t.u, 95);
        if (sq) band(g, F, t.u - 75, t.u + 75, 20, 170, { fill: "#fff", stroke: col });
        else E("circle", { cx: c[0], cy: c[1], r: 75, fill: "#fff", stroke: col, "stroke-width": .8 }, g);
        if (k === "spot"){ [0, 1, 2, 3].forEach(function(q){ var an = q * Math.PI / 2 + Math.PI / 4; E("line", { x1: c[0] + Math.cos(an) * 75, y1: c[1] + Math.sin(an) * 75, x2: c[0] + Math.cos(an) * 120, y2: c[1] + Math.sin(an) * 120, stroke: col, "stroke-width": .7 }, g); }); }
        var lb = PTL[k] || ""; if (lb){ if (/^[A-Z]{1,2}$/.test(lb) && !sq) text(g, c[0], c[1], lb, lab * .75, col); else fxLabel(g, F, t.u, 170, lb, lab * .8, col, { t: t, must: 1 }); }
      }
      return;
    }
    var L = w.len || 0, u0 = fin(t.u) ? t.u : 0, len = fin(t.len) ? t.len : L, u1 = u0 + len, um = (u0 + u1) / 2;
    if (typ === "wall"){   /* アクセントクロス：壁1面に帯 */
      var aR = accR1230(t, F);   /* CAD-1230：何部屋も続く長い壁は、その部屋の分だけ帯を描く（前は壁の端から端まで。となりの部屋までアクセントに見えた） */
      band(g, F, aR[0], aR[1], 0, 45, { fill: "rgba(24,32,42,.18)", stroke: col }); fxLabel(g, F, (aR[0] + aR[1]) / 2, 45, "アクセント", lab * .8, col, { t: t, p: 5, r: aR, key: "accent|" + t.wall + "|" + F.side + "|" + Math.round(aR[0] / 50) }); return;
    }
    if (typ === "seg"){
      var off = k === "pipe" ? 300 : k === "shelf" ? 0 : k === "picrail" ? 25 : 60, at0 = F.at(u0, off), at1 = F.at(u1, off);
      if (k === "rail"){ var b0 = F.at(u0, 40), b1 = F.at(u1, 40), c0 = F.at(u0, 85), c1 = F.at(u1, 85); E("line", { x1: b0[0], y1: b0[1], x2: b1[0], y2: b1[1], stroke: col, "stroke-width": .8 }, g); E("line", { x1: c0[0], y1: c0[1], x2: c1[0], y2: c1[1], stroke: col, "stroke-width": .8 }, g); }
      else if (k === "shelf") band(g, F, u0, u1, 0, 300, { fill: "none", stroke: col, "stroke-dasharray": "5 3" });
      else E("line", { x1: at0[0], y1: at0[1], x2: at1[0], y2: at1[1], stroke: col, "stroke-width": k === "duct" ? 2.2 : k === "indirect" ? 1.4 : .9, "stroke-dasharray": (k === "rod" || k === "indirect") ? "6 4" : k === "pipe" ? "10 3 2 3" : "none" }, g);
      fxLabel(g, F, um, (k === "pipe" || k === "shelf") ? 300 : 90, SEGL[k] || "", lab * .8, col, { t: t, p: 4, r: [u0 - 300, u1 + 300] });
      return;
    }
    /* 面の物 */
    var dep = k === "counter" ? 450 : k === "cshelf" ? 250 : k === "curtbox" ? 150 : k === "mirror" ? 30 : 40;
    if (k === "niche" || k === "kuri") band(g, F, u0, u1, -F.th * .8, 0, { fill: "#fff", stroke: col });   /* 壁の中へ彫り込む */
    else band(g, F, u0, u1, 0, dep, { fill: k === "under" || k === "demo" ? "none" : "#fff", stroke: col, "stroke-dasharray": (k === "under" || k === "demo" || k === "cshelf") ? "5 3" : "none" });
    if (/^(board|tile|eco|shikkui|waist)$/.test(k)){ for (var q = u0 + 150; q < u1 - 50; q += 300){ var h0 = F.at(q, 0), h1 = F.at(q + 60, dep); E("line", { x1: h0[0], y1: h0[1], x2: h1[0], y2: h1[1], stroke: col, "stroke-width": .5 }, g); } }   /* 仕上げは細い斜線 */
    fxLabel(g, F, um, Math.max(dep, 40), AREAL[k] || "", lab * .8, col, { t: t, p: 4, r: [u0 - 200, u1 + 200], key: "area|" + k + "|" + t.wall + "|" + F.side + "|" + Math.round(u0 / 50) });
  }

  function fill(g, L){
    if (!g || !L || !L.ok || L.empty) return 0;
    var m = window.MADO, rd = null; try { rd = m && m.read(); } catch(e){ rd = null; }
    if (!rd || !rd.ok || rd.empty) return 0;
    var f = L.f || 1, W = Object.create(null), n = 0; LB = []; RD1230 = rd;
    g.setAttribute("class", "zsym");
    (rd.walls || []).forEach(function(w){ if (w.id) W[w.id] = w; });
    /* CAD-745：浴室の入口（S.zones の k:"ub" の door）。新しい平面図に描いていなかったので、帯の［ずらす］［辺を替える］などを押しても変わらないように見えた */
    try { var UTY = { ore: 800, hiki: 800, hiraki: 700 }, LN = { stroke: "#3E4A57", "stroke-width": 1, fill: "none", "vector-effect": "non-scaling-stroke" };
      (S.zones || []).forEach(function(z){ var d = z && z.k === "ub" && z.door; if (!d) return;
        var r = { x0: Math.min(z.x0, z.x1), y0: Math.min(z.y0, z.y1), x1: Math.max(z.x0, z.x1), y1: Math.max(z.y0, z.y1) }, sd = d.side | 0, hz = sd === 0 || sd === 2, len = hz ? r.x1 - r.x0 : r.y1 - r.y0;
        var w = Math.min(d.w > 0 ? d.w : (UTY[d.type] || 800), Math.max(300, len)), c = Math.max(w / 2, Math.min(len - w / 2, d.pos == null ? len / 2 : d.pos)), A2, B2, n;
        if (sd === 0){ A2 = [r.x0 + c - w / 2, r.y0]; B2 = [r.x0 + c + w / 2, r.y0]; n = [0, 1]; } else if (sd === 2){ A2 = [r.x0 + c - w / 2, r.y1]; B2 = [r.x0 + c + w / 2, r.y1]; n = [0, -1]; }
        else if (sd === 3){ A2 = [r.x0, r.y0 + c - w / 2]; B2 = [r.x0, r.y0 + c + w / 2]; n = [1, 0]; } else { A2 = [r.x1, r.y0 + c - w / 2]; B2 = [r.x1, r.y0 + c + w / 2]; n = [-1, 0]; }
        var T = 75, pt = function(q){ return q[0].toFixed(1) + "," + q[1].toFixed(1); }, off = function(q, k){ return [q[0] + n[0] * k, q[1] + n[1] * k]; };
        E("polygon", { points: [off(A2, -T), off(B2, -T), off(B2, T), off(A2, T)].map(pt).join(" "), fill: "#fff", stroke: "none" }, g);   /* 壁を開ける */
        E("line", Object.assign({ x1: off(A2, -T)[0], y1: off(A2, -T)[1], x2: off(A2, T)[0], y2: off(A2, T)[1] }, LN), g); E("line", Object.assign({ x1: off(B2, -T)[0], y1: off(B2, -T)[1], x2: off(B2, T)[0], y2: off(B2, T)[1] }, LN), g);
        if (d.type === "hiraki"){ var L2 = [A2[0] - n[0] * w, A2[1] - n[1] * w]; E("line", Object.assign({ x1: A2[0], y1: A2[1], x2: L2[0], y2: L2[1] }, LN), g); E("path", Object.assign({ d: "M" + pt(B2) + " A" + w + " " + w + " 0 0 " + ((sd === 0 || sd === 1) ? 0 : 1) + " " + pt(L2) }, LN), g); }   /* 開き戸：脱衣室の側へ開く */
        else if (d.type === "hiki"){ var a3 = off(A2, 40), b3 = off(B2, 40); E("line", Object.assign({ x1: a3[0], y1: a3[1], x2: b3[0], y2: b3[1] }, LN, { "stroke-width": 2 }), g); var a4 = off(A2, -40), m4 = [(A2[0] + B2[0]) / 2 - n[0] * 40, (A2[1] + B2[1]) / 2 - n[1] * 40]; E("line", Object.assign({ x1: a4[0], y1: a4[1], x2: m4[0], y2: m4[1] }, LN, { "stroke-width": 2 }), g); }
        else { var zz = [], N = 4; for (var q = 0; q <= N; q++){ var t = q / N, base = [A2[0] + (B2[0] - A2[0]) * t, A2[1] + (B2[1] - A2[1]) * t]; zz.push(off(base, q % 2 ? 140 : 20)); } E("polyline", Object.assign({ points: zz.map(pt).join(" ") }, LN), g); }   /* 折れ戸：浴室の内側にジグザグ */
      }); } catch(e){ warn("浴室の入口", e); }
    /* CAD-744：床の一部分（S.tatami の part）は点線の四角と名前 */
    try { var FN = (typeof HB !== "undefined" && HB && HB.__FLN) || {}; (S.tatami || []).forEach(function(o){ if (!o || !o.part) return; var x0 = Math.min(o.x0, o.x1), y0 = Math.min(o.y0, o.y1), w = Math.abs(o.x1 - o.x0), h = Math.abs(o.y1 - o.y0);
      var cpts781 = (window.KCUT781 && o.cut781) ? KCUT781.poly(o) : null;   /* CAD-781：土間の角を斜めにした所は、その形で */
      if (cpts781) E("polygon", { points: cpts781.map(function(q){ return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" "), fill: "none", stroke: "#3A4552", "stroke-width": 1, "stroke-dasharray": "5 3", "vector-effect": "non-scaling-stroke" }, g);
      else E("rect", { x: x0, y: y0, width: w, height: h, fill: "none", stroke: "#3A4552", "stroke-width": 1, "stroke-dasharray": "5 3", "vector-effect": "non-scaling-stroke" }, g);
      var SH = { flCF: "CF", floorFin: "フロアタイル", flComp: "フローリング", flOki: "置き床", flDoma: "土間", flMuku: "無垢板", flMuku30: "無垢板30", flAge: "小上がり" }, nm = o.fk ? (SH[o.fk] || FN[o.fk] || o.fk) : "畳", sz = Math.min(150 * f, h * .3, w / Math.max(2, nm.length) * .9);
      var C1230 = [], hw1230 = tw2(nm, sz) / 2 + sz * .2; [0, 1, .5, .25, .75].forEach(function(j){ [.5, 0, 1, .25, .75].forEach(function(i){ C1230.push([x0 + hw1230 + Math.max(0, w - 2 * hw1230) * i, y0 + sz + Math.max(0, h - 2 * sz) * j]); }); });   /* CAD-1230：範囲の中の、上の端 → 下の端 → 真ん中 */
      text(g, x0 + w / 2, y0 + sz * 1.0, nm, sz, "#3A4552", { p: 3, c: C1230 }); }); } catch(e){ warn("床の一部分", e); }   /* 名前は短く、範囲の上の端に（部屋名と重ねない） */
    var gO813 = E("g", { "class": "zobj" }, g);   /* CAD-813：置いた物（設備・照明・電気）は1つの段に。［物を隠す］でこの段だけ隠す（階段・床の範囲・入口は残す） */
    ["tenken", "lights", "fx"].forEach(function(li){   /* 重ね順：設備 → 照明 → 電気（小さい記号を上に） */
      (rd.things || []).forEach(function(t){
        if (t.list !== li) return;
        var g = /stair|kaidan|階段/i.test(String(t.kind || "")) ? gO813.parentNode : gO813;
        try {
          if (li === "tenken"){ if (!(tkOne(t, g, f) || sqOne(t, g, f) || appOne(t, g, f))) boxOne(t, g, f); n++; }
          else if (li === "lights"){ ltOne(t, g, f); n++; }
          else if (fxType(t.kind)){ fxOne(t, W, g, f); n++; }
        } catch(e){ warn("記号 " + t.list + ":" + t.kind, e); }
      });
    });
    /* CAD-733：2階以上で、この階に自分の階段が無い時は、下の階の階段を「下り」として描く（前の版の CAD-578 と同じ。見るだけ・見積には関係しない） */
    belowStairs().forEach(function(o){
      try {
        if (typeof tenkenSvg !== "function") return;
        var k = 22 * f, s = tenkenSvg(Object.assign({}, o), -1, function(q){ return [q[0] / k, q[1] / k]; });
        if (!s || /<image|url\(#/.test(s)) return;
        s = s.replace(/ data-tk2="-1"/g, "");
        var wrap = E("g", { transform: "scale(" + k + ")", "class": "zsymDown" }, g); wrap.innerHTML = s; stairMark(wrap, true); n++;
      } catch(e){ warn("下の階の階段", e); }
    });
    /* CAD-754：吹き抜けへ通る・開く戸に赤い印（Fable 23:40・翔伍「警告にしよう」） */
    try { if (window.doorWarnObj752) (S.sashes || []).forEach(function(sa){ var w = doorWarnObj752(sa); if (!w || !w.c) return; var gw = E("g", {}, g); E("circle", { cx: w.c[0], cy: w.c[1], r: 380, fill: "rgba(220,38,38,.08)", stroke: "#DC2626", "stroke-width": 1.5, "stroke-dasharray": "6 4", "vector-effect": "non-scaling-stroke" }, gw); text(gw, w.c[0], w.c[1] + 380 + 140 * f, "⚠ 吹き抜け", 130 * f, "#DC2626"); }); } catch(e){ warn("戸の警告", e); }
    try { place1230(g, L, rd, W); } catch(e){ warn("字の置き直し", e); } LB = null;
    return n;
  }
  /* 下の階の階段（この階に自分の階段がある時は空） */
  function belowStairs(){
    try {
      if (typeof S === "undefined" || !Array.isArray(S.fl) || !(S.fi > 0)) return [];
      if ((S.tenken || []).some(function(o){ return o && o.k === "stair"; })) return [];
      var sn = S.fl[S.fi - 1] && S.fl[S.fi - 1].snap; if (!sn) return [];
      return (sn.tenken || []).filter(function(o){ return o && o.k === "stair" && fin(o.x) && fin(o.y); });
    } catch(e){ return []; }
  }

  /* 記号が占める範囲（図面のmm）。部屋名の置き場所を決める時に避けてもらう */
  function boxes(rd, f){
    var out = [], W = Object.create(null), lab = 150 * (f || 1); RD1230 = rd;
    belowStairs().forEach(function(o){ try { var e = (typeof tkExt === "function") ? tkExt(o) : [(o.w || 910) / 2, (o.d || 1820) / 2]; out.push([o.x - e[0], o.y - e[1], o.x + e[0], o.y + e[1]]); } catch(eB){} });
    (rd.walls || []).forEach(function(w){ if (w.id) W[w.id] = w; });
    (rd.things || []).forEach(function(t){
      try {
        if (t.list === "tenken" && fin(t.x) && fin(t.y)){
          var h = (t.ext && fin(t.ext[0])) ? t.ext[0] : (t.w || 600) / 2, hy = (t.ext && fin(t.ext[1])) ? t.ext[1] : h, under = /^(floor|ceil|yukaten|yukashu)$/.test(t.kind) ? lab * 1.8 : 0;
          out.push([t.x - h, t.y - hy, t.x + h, t.y + hy + under]);
        } else if (t.list === "lights" && fin(t.x) && fin(t.y)){
          if (t.kind === "rail"){ var L = t.len || 1500, hz = t.dir !== "v"; out.push(hz ? [t.x - L / 2, t.y - 70, t.x + L / 2, t.y + lab * 2] : [t.x - 70, t.y - L / 2, t.x + 70, t.y + L / 2 + lab * 2]); }
          else { var r = t.kind === "down" ? 85 : 190; out.push([t.x - r, t.y - r, t.x + r, t.y + r + lab * 1.5]); }
        } else if (t.list === "fx" && fxType(t.kind)){
          var F = fxFrame(t, W); if (!F) return; var typ = fxType(t.kind);
          if (typ === "pt"){ if (!fin(t.u)) return; var cc = F.at(t.u, 130); out.push([cc[0] - 150, cc[1] - 150, cc[0] + 150, cc[1] + 150]); return; }
          if (typ === "wall"){ var aR = accR1230(t, F), w1 = F.at(aR[0], 0), w2 = F.at(aR[1], 60); out.push([Math.min(w1[0], w2[0]), Math.min(w1[1], w2[1]), Math.max(w1[0], w2[0]), Math.max(w1[1], w2[1])]); return; }   /* CAD-1230：アクセントは帯の分だけ（字は空いた所へ動く） */
          var u0 = fin(t.u) ? t.u : 0, len = fin(t.len) ? t.len : (F.w.len || 0), dep = t.kind === "counter" ? 450 : t.kind === "pipe" || t.kind === "shelf" ? 300 : 90;
          var q1 = F.at(u0, 0), q2 = F.at(u0 + len, dep + lab * 1.6);
          out.push([Math.min(q1[0], q2[0]), Math.min(q1[1], q2[1]), Math.max(q1[0], q2[0]), Math.max(q1[1], q2[1])]);
        }
      } catch(e){}
    });
    return out;
  }
  window.ZSYM = { v: VER, fill: fill, boxes: boxes, naka: naka1230 };
})();
