
/* ---------- CAD-816（翔伍 11/30）図面の画面の並び替え ----------
   「1階の表示がこの画面だけで3か所ある。1F・2Fの切り替えボタンだけにして、今いる方を色を付けて」
   「坪表示を図面の下の 1/100 の所に本物の図面っぽく（→面積表は図面の中・ZUMEN の layout）」「空いた所に見積・屋根・仕様」「描き直すは上へ」「入り口→入室」
   「分かってる俺ですら、どうだっけ？ってなる」→ 題の札の右に［？］。押すと今見えているボタンに番号、真ん中に番号ごとの説明。道具を持っている時はその道具の手順を先に。
   ・題の札（見積即答CAD）は残す（宣伝・見た目）。札は縦横の比を保ったまま少し小さく、左に［1F］［2F］、右に［？］［…］
   ・2段目：小さい題の文字と坪の札は出さない。［下絵］［屋根（新築・増築の時）］［仕様］［図面集］［描き直す］
   ・下の列：［描き直す］の所に［見積］。［入り口］は［入室］ */
(function(){
  "use strict";
  if (window.UI816) return;
  function zr(){ return document.getElementById("zumenRoot"); }
  function zOn(){ var r = zr(); if (!r || r.style.display === "none" || !r.classList.contains("m798")) return false; var q = r.getBoundingClientRect(); return q.width > 50 && q.height > 50; }
  function ic(k){ try { return (window.ICONS325 && ICONS325[k]) || ""; } catch(e){ return ""; } }
  function closeModal(){ try { document.getElementById("modal").hidden = true; } catch(e){} }
  var ACT = {
    est: function(){ closeModal(); if (window.EST721) EST721.open(); },
    roof: function(){ if (window.roof805) roof805(); },
    spec: function(){ closeModal(); if (window.SPEC730) SPEC730.open(); },
    dz: function(){ if (window.FAB763 && FAB763.openDz) FAB763.openDz(); else if (typeof dzOpen411 === "function") dzOpen411(); },
    redraw: function(){ var b = document.getElementById("kakuRedraw"); if (b) b.click(); }
  };
  var css = document.createElement("style");
  css.textContent = [
    "body.z816 header.top .bar{display:flex;align-items:center;gap:6px}",
    "body.z816 #sh786Btn{display:none!important}",
    "#pin855row{display:flex;gap:6px;flex:1 1 auto;justify-content:flex-end;min-width:0;margin-left:auto}",
    "#pin855row .pin855{flex:0 1 88px;min-width:0;height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:2px 4px;border-radius:12px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:12px;font-weight:800;line-height:1.2;color:var(--ink,#18202A);white-space:nowrap}",
    "#pin855row .pin855 img{width:36px;height:36px;object-fit:contain;pointer-events:none}",
    "body.z816 #kakuRow>*{order:6}", "body.z816 #kakuRow>#kakuUndo{order:1}", "body.z816 #kakuRow>#kakuRedo{order:2}", "body.z816 #kakuRow>#k2Wall{order:3}", "body.z816 #kakuRow>#k2Era{order:4} #kakuRow>#k2Grab{order:4}", "body.z816 #kakuRow>#k2Door{order:5}",
    "body.z816 #kakuRow>#in798{order:9;margin-left:14px!important}",
    "body.z816 header.top h1{flex:1 1 auto;min-width:0}",
    "body.z816 header.top h1::after{background-size:contain!important;background-position:center!important}",
    "body.z816 .top h1[data-floor]::before{display:none!important}",
    "body.z816 #fl709,body.z816 #zumenRoot [data-area797],body.z816 #kakuRedraw{display:none!important}",
    "#fl816{display:none;flex:0 0 auto;gap:3px;margin-left:4px}body.z816 #fl816{display:flex}",
    "#fl816 button{min-width:40px;height:36px;padding:0 6px;border-radius:7px;border:1px solid #9C7A45;background:#F3E9D6;color:#3D2C1C;font:800 15px/1 system-ui,sans-serif}",
    "#fl816 button[aria-pressed=true]{background:#C9A257;border-color:#F3D58C;color:#2B1D10;box-shadow:inset 0 0 0 1px #FFF1C9}",
    "#fl816 button.add{font-size:12px;min-width:44px}",
    "#help816{display:none;flex:0 0 auto;width:36px;height:36px;border-radius:50%;border:1px solid #F3D58C;background:#C9A257;color:#2B1D10;font:900 19px/1 system-ui,sans-serif;padding:0}body.z816 #help816{display:block}",
    "body.z816 #in798::after{content:\"入室\"!important}",
    "#est816{position:relative;flex:1 1 52px;min-width:38px;max-width:60px;height:64px;min-height:64px;margin:0;padding:0;font-size:0;overflow:hidden;border-radius:3px;border:1px solid #988571;background:#d7ccbe var(--felt556) center/95px 32px;box-shadow:inset 0 1px 3px #67574850;color:#30271f;outline:2px solid #C9A257;outline-offset:-2px}",
    "#est816::before{content:\"\";position:absolute;inset:2px 2px 18px;background:var(--tool-art) center/contain no-repeat}",
    "#est816::after{content:\"見積\";position:absolute;inset:auto 0 1px;text-align:center;color:#30271f;font:600 11px/16px serif;white-space:nowrap}",
    "body:not(.z816) #est816{display:none}",
    ".row816{flex:0 0 auto}",
    "#help816ov{position:fixed;inset:0;z-index:2147483400;background:rgba(20,14,8,.62);font-family:system-ui,sans-serif}",
    "#help816ov .bd{position:absolute;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;background:#C9A257;border:2px solid #FFF6DD;color:#2B1D10;font:900 13px/20px system-ui,sans-serif;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.4)}",
    "#help816ov .hl{position:absolute;border:2px solid #F3D58C;border-radius:6px;pointer-events:none}",
    "#help816ov .pn{position:absolute;left:12px;right:12px;top:50%;transform:translateY(-50%);max-height:70vh;overflow:auto;background:#FFFAF0;border:2px solid #B8923F;border-radius:14px;padding:12px 14px;color:#382E24;font-size:13.5px;line-height:1.5}",
    "#help816ov .pn h5{margin:0 0 6px;font-size:15px;font-weight:900;color:#5A3F25}",
    "#help816ov .pn .it{display:flex;gap:8px;margin:3px 0}#help816ov .pn .it b{flex:0 0 22px;height:22px;border-radius:50%;background:#C9A257;color:#2B1D10;text-align:center;font:900 12px/22px system-ui,sans-serif}",
    "#help816ov .pn .tl{margin:0 0 10px;padding:8px 10px;border-radius:10px;background:#F3E2B3;font-weight:700}",
    "#help816ov .pn .ft{display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:12.5px;color:#6B5B45}",
    "#help816ov .pn .ft button{min-height:36px;padding:0 12px;border-radius:999px;border:1px solid #B8923F;background:#fff;font:inherit;font-weight:800;color:#5A3F25}"
  ].join("\n");
  document.head.appendChild(css);

  function floors(){
    var bar = document.querySelector("header.top .bar"), h1 = bar && bar.querySelector("h1"); if (!h1) return;
    var g = document.getElementById("fl816");
    if (!g){ g = document.createElement("div"); g.id = "fl816"; g.dataset.k = ""; }
    if (g.parentNode !== bar || g.nextSibling !== h1) bar.insertBefore(g, h1);
    var hp = document.getElementById("help816");
    if (!hp){ hp = document.createElement("button"); hp.type = "button"; hp.id = "help816"; hp.textContent = "？"; hp.setAttribute("aria-label", "使い方（今の画面のボタンの説明）"); hp.onclick = function(e){ e.stopPropagation(); help(); }; }
    var after = h1.nextElementSibling; if (after === hp) after = hp.nextElementSibling;
    if (hp.parentNode !== bar || hp.nextElementSibling !== after) bar.insertBefore(hp, after);
    var n = 1, fi = 0; try { flEnsure(); n = S.fl.length; fi = S.fi; } catch(e){}
    var key = n + "|" + fi; if (g.dataset.k === key) return; g.dataset.k = key; g.innerHTML = "";
    for (var i = 0; i < n; i++){ (function(i){ var b = document.createElement("button"); b.type = "button"; b.textContent = (i + 1) + "F"; b.setAttribute("aria-pressed", String(i === fi)); b.onclick = function(){ try { FLOOR709.go(i); } catch(x){} g.dataset.k = ""; setTimeout(floors, 200); }; g.appendChild(b); })(i); }
    if (n < 2){ var a = document.createElement("button"); a.type = "button"; a.className = "add"; a.textContent = "＋2F"; a.onclick = function(){ try { FLOOR709.go("add"); } catch(x){} g.dataset.k = ""; setTimeout(floors, 300); }; g.appendChild(a); }
  }
  function row2(){   /* CAD-856（翔伍 12/1「上は基本で選んで置けるように」「イラストつきで」）：上の列＝自分で選んだ物（基本は見積・カタログ・仕様）。メニューの［図面の上に出す物を選ぶ］で変える */
    var r = zr(), t = r && r.firstElementChild; if (!t || !window.PIN855) return;
    var cust = false, zo = false; try { cust = !!(window.SHARE722 && SHARE722.role() === "cust"); } catch(e){} try { zo = S.mode === "zo"; } catch(e){}
    var want = PIN855.get().filter(function(k){ return PIN855.ok(k, cust, zo); }), key = want.join(",");
    [].forEach.call(t.querySelectorAll(".row816"), function(b){ b.remove(); });
    var box = document.getElementById("pin855row");
    if (!box){ box = document.createElement("div"); box.id = "pin855row"; box.addEventListener("click", function(e){ var b = e.target.closest ? e.target.closest("button[data-a]") : null; if (!b) return; e.stopPropagation(); PIN855.act(b.dataset.a); }); }
    if (box.parentNode !== t) t.appendChild(box);
    if (box.dataset.k === key) return; box.dataset.k = key;
    box.innerHTML = want.map(function(k){ var it = PIN855.IT[k], u = ic(it[0]); return '<button type="button" class="pin855" data-a="' + k + '">' + (u ? '<img alt="" src="' + u + '">' : "") + "<span>" + it[1] + "</span></button>"; }).join("");
  }
  function row3(){ var e = document.getElementById("est816"); if (e) e.remove(); }   /* CAD-856：見積は上の列へ（下は描く道具と入室だけ） */
  function tick(){
    var on = zOn(); if (document.body.classList.contains("z816") !== on) document.body.classList.toggle("z816", on);
    if (!on) return;
    try { floors(); } catch(e){} try { row2(); } catch(e){} try { row3(); } catch(e){}
  }
  setInterval(tick, 500); window.addEventListener("mado-change", function(){ setTimeout(tick, 0); }); window.addEventListener("pin855", function(){ setTimeout(tick, 0); });

  /* ［？］：今見えているボタンに番号、真ん中に説明。道具を持っている時は、その手順を先に */
  var TIPS = [
    ["#fl816", "1F・2F", "押した階を描く。今いる階が濃い色"],
    [".pin855[data-a=est]", "見積", "金額を見る"],
    [".pin855[data-a=cat849]", "カタログ", "商品の値段・工事代・本物のページ"],
    [".pin855[data-a=spec]", "仕様", "床・壁・天井の仕上げを決める"],
    [".pin855[data-a=dz]", "図面集", "平面・立面・伏図を見る・印刷"],
    [".pin855[data-a=roof]", "屋根", "屋根の形・こう配"],
    [".pin855[data-a=kansei]", "完成図", "外から見る・回して見る"],
    [".pin855[data-a=shitae]", "下絵", "図面の写真を敷いて、上からなぞる"],
    [".pin855[data-a=redraw]", "描き直す", "外形を最初から描き直す"],
    ["#pin855row", "上の列", "メニューの［図面の上に出す物を選ぶ］で、ここに出す物を変えられる"],
    ["#obj813Btn", "物を隠す", "照明・設備・家具を一時的に隠す"],
    ["#kakuUndo", "戻す・進める", "図面の左上。1つ前に戻す（［進める］でやり直し）"],
    ["#k2Wall", "壁", "なぞって壁・間仕切りを描く"],
    ["#fl888Btn", "床", "押すと床だけを触る画面に。床を選んで、部屋をトン（部屋ぜんぶ）／なぞる（その所だけ）"],
    ["#win1092", "窓・ドア", "窓・ドアを選んで付ける（［置く］の中の窓・ドアと同じ）"],
    ["#k2Door", "置く", "ドア・窓・設備・電気。一番上に［おまかせで置く］"],
    ["#k2Era", "消しゴム", "なぞった所だけ消える。物は押すと丸ごと消える"],
    ["#k2Grab", "つかむ", "触った物（間仕切り・ドア・窓・置いた物）をつまんで、そのまま動かす"],
    ["#in798", "入室", "部屋に入って、立体で見ながら決める"],
    ["header.top details.mo", "メニュー", "保存・印刷・利益率と掛け率・単価表など"]
  ];
  function toolTip(){
    if (document.getElementById("k3RectBar")) return "床を持っています<br>① 押したまま指をずらして起点を合わせ、離す<br>② 起点から囲むようになぞる<br>③ 起点に戻って離すと決まる（数字で直せます）<br>部屋を素早くトン＝部屋ぜんぶ";
    var p = function(id){ var b = document.getElementById(id); return b && b.getAttribute("aria-pressed") === "true"; };
    if (p("k2Wall")) return "壁を描いています<br>なぞると、描きながら直線になります。なぞった線を戻るとその分が消えます";
    if (p("k2Door")) return "置いています<br>① 置きたい所をタップ（緑の点）② 候補か一覧から選ぶ<br>置いた物は、置いた直後は指で動かせます。少しすると固定され、長押しで動かせます";
    if (p("k2Era")) return "消しゴムを持っています<br>なぞった所だけ消えます。物は押すと丸ごと消えます";
    return "";
  }
  function help(){
    var old = document.getElementById("help816ov"); if (old){ old.remove(); return; }
    var ov = document.createElement("div"); ov.id = "help816ov"; var n = 0, items = "", W = innerWidth, H = innerHeight;
    TIPS.forEach(function(t){
      var el = document.querySelector(t[0]); if (!el) return; var r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > H || getComputedStyle(el).visibility === "hidden") return;
      n++; var hl = document.createElement("div"); hl.className = "hl"; hl.style.cssText = "left:" + (r.left - 2) + "px;top:" + (r.top - 2) + "px;width:" + (r.width + 4) + "px;height:" + (r.height + 4) + "px"; ov.appendChild(hl);
      var bd = document.createElement("div"); bd.className = "bd"; bd.textContent = n; bd.style.left = Math.min(W - 14, Math.max(14, r.right - 4)) + "px"; bd.style.top = Math.max(14, r.top + 4) + "px"; ov.appendChild(bd);
      items += '<div class="it"><b>' + n + "</b><span><strong>" + t[1] + "</strong>：" + t[2] + "</span></div>";
    });
    var tl = toolTip();
    var pn = document.createElement("div"); pn.className = "pn";
    pn.innerHTML = (tl ? '<div class="tl">' + tl + "</div>" : "") + "<h5>この画面のボタン</h5>" + items
      + '<div class="it"><b>✋</b><span><strong>図面</strong>：2本指で拡大・移動。下の凡例の床を押して、部屋をトン（全部）／なぞる（一部分）</span></div>'
      + '<div class="ft"><span>どこを押しても閉じます</span><button type="button" data-tut="1">最初から練習する</button></div>';
    ov.appendChild(pn); document.body.appendChild(ov);
    ov.addEventListener("click", function(e){ var b = e.target.closest ? e.target.closest("[data-tut]") : null; ov.remove(); if (b){ try { localStorage.removeItem("gosei-tut802"); } catch(x){} try { window.TUT802.start(); } catch(x){} } });
  }
  window.UI816 = { v: 1, help: help, tick: tick };
})();

/* ---------- CAD-819（翔伍 11/30「下絵を入れてなぞって、坪数だけ分かってたら比率で寸法出せる？」「写真読み込みでも、坪数とか1辺分かってれば自動で比率で」）----------
   なぞった形・AIが読んだ形の「比率」はそのままで、坪数か横幅か奥行の1つから縮尺を決め、全部の寸法を出す。角の点は455（半間）にそろえる（形は閉じたまま）。
   ・なぞった後：図面の下に［坪数で］［横幅で］［奥行で］［あとで］（間仕切り・窓を置く前だけ）
   ・図面の写真から作る（CAD-439）：③の上に同じ3つ。AIの答え（JSON）の座標をまとめて合わせてから、今まで通り確かめて入れる */
(function(){
  "use strict";
  if (window.SCALE819) return;
  var TSUBO = 3.305785, G = 455;
  try { var cs9 = document.createElement("style"); cs9.textContent = "body.hs912ov #pad{z-index:2147483645!important}"; document.head.appendChild(cs9); } catch(e){}   /* 図面の写真から作るの画面の上に数字の板を出す */
  function sn(v){ var g = (typeof MOD !== "undefined" && MOD) ? MOD * 2 : G; return Math.round(v / g) * g; }   /* CAD-957：半間（455／500）にそろえる */
  function polyA(P){ var a = 0; for (var i = 0; i < P.length; i++){ var u = P[i], v = P[(i + 1) % P.length]; a += u[0] * v[1] - v[0] * u[1]; } return Math.abs(a) / 2; }
  function bbox(P){ var xs = P.map(function(q){ return q[0]; }), ys = P.map(function(q){ return q[1]; }); return { w: Math.max.apply(null, xs) - Math.min.apply(null, xs), h: Math.max.apply(null, ys) - Math.min.apply(null, ys) }; }
  function say(t){ try { toast(t); } catch(e){} }
  /* どれで合わせるか → 倍率。P＝今の形の角（mm）、done(f, 説明) */
  function ask(P, kind, label, done){
    var A = polyA(P) / 1e6, B = bbox(P);
    if (!(A > 0) || !(B.w > 0) || !(B.h > 0)){ say("形が読めませんでした"); return; }   /* 手書きを読んだ時は小さい数字（画面の点）のこともあるので、大きさは問わない */
    var cfg = kind === "tsubo" ? { title: label || "この階の広さ（坪）", unit: "坪", f: function(v){ return Math.sqrt(v * TSUBO / A); } }
      : kind === "w" ? { title: "建物の横幅（mm）", unit: "mm", f: function(v){ return v / B.w; } }
      : { title: "建物の奥行（mm）", unit: "mm", f: function(v){ return v / B.h; } };
    openPad({ title: cfg.title, unit: cfg.unit, value: "", done: function(v){ if (!(v > 0)) return; var f = cfg.f(v); if (!(f > 1e-4 && f < 1e5)) { say("数字が合いません。もう一度入れてください"); return; } done(f, cfg.title.replace(/（.*$/, "") + " " + v.toLocaleString("ja-JP") + cfg.unit); } });
  }
  /* ---- なぞった外形を合わせる ---- */
  function busyParts(){ try { if ((S.parts2D || []).length) return true; if ((S.sashes || []).some(function(o){ return o && o.drawn; })) return true; } catch(e){} return false; }
  function applyEdges(f, why){
    if (busyParts()){ say("間仕切り・窓を置く前に使えます（今の形の寸法は、壁を押して数字で直してください）"); return false; }
    var P = pts(); if (!P || P.length < 3) return false; var o = P[0], n, i;
    var Q = P.map(function(p){ return [o[0] + sn((p[0] - o[0]) * f), o[1] + sn((p[1] - o[1]) * f)]; });
    var E = []; n = Q.length;
    for (i = 0; i < n; i++){ var a = Q[i], b = Q[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1]; if (!dx && !dy) continue;
      var d = !dy ? (dx > 0 ? "R" : "L") : !dx ? (dy > 0 ? "D" : "U") : "A", e = d === "A" ? { d: "A", dx: dx, dy: dy, v: Math.round(Math.hypot(dx, dy)), set: true } : { d: d, v: Math.abs(dx || dy), set: true };
      var L = E[E.length - 1]; if (L && L.d === e.d && d !== "A") L.v += e.v; else E.push(e); }
    if (E.length > 1 && E[0].d === E[E.length - 1].d && E[0].d !== "A"){ E[0].v += E.pop().v; }
    if (E.length < 3){ say("小さくなりすぎました。数字を確かめてください"); return false; }
    try { pushUndo(); } catch(e){} S.edges = E; try { solve(); } catch(e){} try { save(); } catch(e){}
    try { ZUMEN.redraw(); ZUMEN.home(); } catch(e){} try { window.dispatchEvent(new Event("mado-change")); } catch(e){}
    var a2 = Math.abs(areaMM()) / 1e6; say(why + "で寸法を出しました：" + a2.toFixed(2) + "㎡（" + (a2 * 0.3025).toFixed(1) + "坪）。455にそろえています（戻すで戻せます）");
    return true;
  }
  var BAR = null;
  function closeBar(){ if (BAR){ try { BAR.remove(); } catch(e){} BAR = null; } }
  function offer(){
    closeBar(); if (busyParts()) return;
    var sv = document.querySelector('#zumenRoot svg[aria-label="平面図"]'), mid = sv && sv.parentNode; if (!mid) return;
    BAR = document.createElement("div"); BAR.id = "scale819";
    BAR.style.cssText = "position:absolute;left:8px;right:8px;bottom:8px;z-index:6;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:10px;border-radius:12px;background:#FFFAF0;border:1.5px solid #B8923F;box-shadow:0 4px 14px rgba(0,0,0,.18);color:#382E24";
    BAR.innerHTML = '<div style="flex:1 1 100%;font-size:14px;font-weight:800">寸法を比率で出しますか？</div><div style="flex:1 1 100%;font-size:12px;color:#6B5B45;margin-bottom:2px">なぞった形はそのままで、坪数か1辺の長さから全部の寸法を出します（455にそろえます）</div>';
    var B = "flex:1 1 0;min-width:0;min-height:46px;border-radius:10px;border:1px solid #B8923F;background:#fff;font:inherit;font-size:14px;font-weight:800;color:#382E24";
    [["tsubo", "坪数で"], ["w", "横幅で"], ["h", "奥行で"], ["x", "あとで"]].forEach(function(k){ var b = document.createElement("button"); b.type = "button"; b.textContent = k[1]; b.style.cssText = B + (k[0] === "x" ? ";flex:0 0 64px;border-color:#ccc;color:#6B5B45" : "");
      b.addEventListener("pointerdown", function(e){ e.stopPropagation(); });
      b.onclick = function(e){ e.stopPropagation(); if (k[0] === "x"){ closeBar(); return; } var P = pts(); ask(P, k[0], "この階の広さ（坪）", function(f, why){ if (applyEdges(f, why)) closeBar(); }); };
      BAR.appendChild(b); });
    mid.appendChild(BAR);
  }
  /* CAD-953：なぞり終わった直後に、図面の下に「形ができました［描き直す］」。図面をさわる・15秒たつ・道具を持つと消える（開いたままにしない） */
  var MADE = null, madeT = 0;
  function closeMade(){ clearTimeout(madeT); if (MADE){ try { MADE.remove(); } catch(e){} MADE = null; } document.removeEventListener("pointerdown", madeAway, true); }
  function madeAway(e){ if (MADE && MADE.contains(e.target)) return; closeMade(); }
  function made(){
    closeBar(); closeMade(); if (busyParts()) return;
    var sv = document.querySelector('#zumenRoot svg[aria-label="平面図"]'), mid = sv && sv.parentNode; if (!mid) return;
    MADE = document.createElement("div"); MADE.id = "made953";
    MADE.style.cssText = "position:absolute;left:8px;right:8px;bottom:8px;z-index:6;display:flex;gap:8px;align-items:center;padding:8px 8px 8px 12px;border-radius:12px;background:#fff;border:1.5px solid #2E9E5B;box-shadow:0 4px 14px rgba(0,0,0,.16);color:#18202A";
    MADE.innerHTML = '<div style="flex:1 1 auto;min-width:0;line-height:1.35"><div style="font-size:14px;font-weight:800">形ができました</div><div style="font-size:12px;color:#5B6673">外壁を押しても直せます</div></div>';
    var B = "flex:0 0 auto;min-height:44px;border-radius:10px;font:inherit;font-size:14px;font-weight:800;padding:0 14px";
    /* CAD-1090（翔伍 12/13「書き始めてすぐ…辺の寸法変えたいのに、やりにくい」）：なぞった直後は寸法を直す事が多いので、ここから1回で辺の数字へ（1つ目の辺から。［次へ］でひと回り） */
    var d1090 = document.createElement("button"); d1090.type = "button"; d1090.id = "made1090Dim"; d1090.textContent = "寸法を直す"; d1090.style.cssText = B.replace("padding:0 14px", "padding:0 12px") + ";border:1.5px solid #185FA5;background:#E6F1FB;color:#0C447C";
    d1090.style.setProperty("border", "1.5px solid #185FA5", "important"); d1090.style.setProperty("background", "#E6F1FB", "important"); d1090.style.setProperty("color", "#0C447C", "important");
    d1090.onclick = function(e){ e.stopPropagation(); closeMade(); try { if (window.KAKU3 && KAKU3.open) KAKU3.open(0); } catch(x){} };
    MADE.appendChild(d1090);
    var r = document.createElement("button"); r.type = "button"; r.id = "made953Redraw"; r.textContent = "描き直す"; r.style.cssText = B.replace("padding:0 14px", "padding:0 12px") + ";border:1.5px solid #2E9E5B;background:#fff;color:#1F7A44";
    r.onclick = function(e){ e.stopPropagation(); closeMade(); var b = document.getElementById("kakuRedraw"); if (b) b.click(); };
    r.style.setProperty("border", "1.5px solid #2E9E5B", "important"); r.style.setProperty("color", "#1F7A44", "important"); r.style.setProperty("background", "#fff", "important");
    var x = document.createElement("button"); x.type = "button"; x.textContent = "×"; x.setAttribute("aria-label", "閉じる"); x.style.cssText = B + ";width:44px;padding:0;border:1px solid #DCE3EB;background:#fff;color:#5B6673";
    x.onclick = function(e){ e.stopPropagation(); closeMade(); };
    MADE.appendChild(r); MADE.appendChild(x); mid.appendChild(MADE);
    madeT = setTimeout(closeMade, 15000);
    setTimeout(function(){ if (MADE) document.addEventListener("pointerdown", madeAway, true); }, 300);
  }
  /* ---- 図面の写真から作る（AIの答え）を合わせる ---- */
  function scaleD(D, f){
    var o = (D.outline && D.outline[0]) ? D.outline[0].slice() : [0, 0];
    var X = function(v){ return o[0] + sn((v - o[0]) * f); }, Y = function(v){ return o[1] + sn((v - o[1]) * f); };
    var pt = function(p){ return Array.isArray(p) && p.length >= 2 ? [X(+p[0]), Y(+p[1])] : p; };
    var fl = function(L){ if (!L) return;
      if (Array.isArray(L.walls)) L.walls = L.walls.map(function(w){ return Array.isArray(w) && w.length >= 4 ? [X(+w[0]), Y(+w[1]), X(+w[2]), Y(+w[3])] : w; });
      if (Array.isArray(L.rooms)) L.rooms.forEach(function(r){ if (r && isFinite(r.x)){ r.x = Math.round(o[0] + (r.x - o[0]) * f); r.y = Math.round(o[1] + (r.y - o[1]) * f); } });
      if (Array.isArray(L.openings)) L.openings.forEach(function(q){ if (q && isFinite(q.x)){ q.x = Math.round(o[0] + (q.x - o[0]) * f); q.y = Math.round(o[1] + (q.y - o[1]) * f); } });   /* 窓・ドアの大きさ（w・h）は変えない。位置だけ */
      if (Array.isArray(L.floor_changes)) L.floor_changes.forEach(function(c){ if (c && Array.isArray(c.rect) && c.rect.length >= 4) c.rect = [X(+c.rect[0]), Y(+c.rect[1]), X(+c.rect[2]), Y(+c.rect[3])]; });
    };
    if (Array.isArray(D.outline)) D.outline = D.outline.map(pt);
    if (Array.isArray(D.outline2)) D.outline2 = D.outline2.map(pt);
    fl(D); fl(D.floors2);
    return D;
  }
  function importRow(bd, parse){
    var ta = bd.querySelector("#ta439"), host = bd.querySelector("#s3_445"); if (!ta || !host || bd.querySelector("#sc819")) return;
    var box = document.createElement("div"); box.id = "sc819"; box.style.cssText = "margin:10px 0 6px;padding:10px;border-radius:10px;background:#FFFAF0;border:1px solid #B8923F";
    box.innerHTML = '<p style="margin:0 0 6px;font-weight:800;font-size:14px">寸法が書いていない図（手書きなど）の時</p><p class="note" style="margin:0 0 8px">AIが読んだ形の比率はそのままで、坪数か1辺の長さから全部の寸法を出します（455にそろえます）</p>';
    var row = document.createElement("div"); row.style.cssText = "display:flex;gap:6px;flex-wrap:wrap"; box.appendChild(row);
    var out = document.createElement("p"); out.className = "ok"; out.style.cssText = "margin:8px 0 0;display:none"; box.appendChild(out);
    var bA = document.createElement("button"); bA.type = "button"; bA.textContent = "書いてある面積で（AIが読んだ1階の㎡）"; bA.style.cssText += ";flex:1 1 100%;min-height:44px";   /* CAD-820：AIの答えの area1 で、1回で合わせる */
    bA.onclick = function(){ var D; try { D = parse(ta.value); } catch(e){ toast("先に②の枠に、AIの答えを貼ってください"); return; }
      var P = (D.outline || []).map(function(p){ return [+p[0], +p[1]]; }), A0 = polyA(P); if (!(+D.area1 > 0)){ toast("AIの答えに1階の面積（area1）がありません。［1階の坪数で］を使ってください"); return; } if (!(A0 > 0)){ toast("AIの答えに外形（outline）がありません"); return; }
      var f = Math.sqrt(D.area1 * 1e6 / A0); scaleD(D, f); ta.value = JSON.stringify(D, null, 1); try { ta.dispatchEvent(new Event("input", { bubbles: true })); } catch(e){}
      var A1 = polyA((D.outline || []).map(function(p){ return [+p[0], +p[1]]; })) / 1e6; out.style.display = "block"; out.textContent = "✓ 書いてある1階の面積 " + D.area1 + "㎡で合わせました（今 " + A1.toFixed(2) + "㎡・455にそろえています）。このまま③の［中身を確かめる］へ"; toast("書いてある面積で寸法を合わせました"); };
    row.appendChild(bA);
    [["tsubo", "1階の坪数で"], ["nobe", "延べ坪で"], ["w", "横幅で"], ["h", "奥行で"]].forEach(function(k){ var b = document.createElement("button"); b.type = "button"; b.textContent = k[1]; b.style.cssText += ";flex:1 1 40%;min-height:44px";
      b.onclick = function(){ var D; try { D = parse(ta.value); } catch(e){ toast("先に②の枠に、AIの答えを貼ってください"); return; }
        var P = (D.outline || []).map(function(p){ return [+p[0], +p[1]]; }); if (P.length < 3){ toast("AIの答えに外形（outline）がありません"); return; }
        var two = (+D.floors === 2) || !!D.floors2, P2 = (D.outline2 || []).map(function(p){ return [+p[0], +p[1]]; });
        var kind = k[0] === "nobe" ? "tsubo" : k[0], label = k[0] === "nobe" ? "延べ床の広さ（坪）" : "1階の広さ（坪）";
        var PA = P; if (k[0] === "nobe" && two){ var a1 = polyA(P), a2 = P2.length >= 3 ? polyA(P2) : a1, r = Math.sqrt((a1 + a2) / a1); PA = P.map(function(p){ return [p[0] * r, p[1] * r]; }); }   /* 延べ坪＝1階＋2階。2階の形が無ければ1階と同じ */
        ask(PA, kind, label, function(f, why){   /* 延べ坪：PA の広さ＝1階＋2階なので、出た倍率をそのまま使う */
          scaleD(D, f); delete D.total_area; ta.value = JSON.stringify(D, null, 1); try { ta.dispatchEvent(new Event("input", { bubbles: true })); } catch(e){}
          var A1 = polyA((D.outline || []).map(function(p){ return [+p[0], +p[1]]; })) / 1e6; out.style.display = "block"; out.textContent = "✓ " + why + "で合わせました（1階 " + A1.toFixed(2) + "㎡・" + (A1 * 0.3025).toFixed(1) + "坪）。このまま③の［中身を確かめる］へ";
          toast(why + "で寸法を合わせました"); });
      }; row.appendChild(b); });
    host.parentNode.insertBefore(box, host.previousElementSibling || host);
  }
  /* 図面の写真から作るの画面が開いたら、③の上に足す */
  setInterval(function(){ try { var o = document.querySelector(".ov439"); if (!o || o.querySelector("#sc819") || !o.querySelector("#ta439") || !HB.__parse439) return; importRow(o.querySelector(".bd"), HB.__parse439); } catch(e){} }, 400);
  /* ---- CAD-820：図面の写真から入れた後、図面の帖数と今の部屋の広さを比べる（その階を開いた時に1回） ---- */
  function inP(P, x, y){ var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++){ if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; } return c; }
  setInterval(function(){
    try {
      var J = window.__jo820; if (!J || !window.ZUMEN || !ZUMEN.isOpen() || document.querySelector(".ov439")) return;
      var key = "f" + (S.fi || 0), list = J[key]; if (!list){ if (!J.f0 && !J.f1) window.__jo820 = null; return; }
      J[key] = null; if (!list.length) return;
      var rd = MADO.read(), R = (rd && rd.rooms) || [], bad = [];
      list.forEach(function(q){ var hit = null; R.forEach(function(r){ if (r.poly && inP(r.poly, q.p[0], q.p[1]) && (!hit || polyA(r.poly) < polyA(hit.poly))) hit = r; });
        if (!hit){ bad.push(q.name + "：部屋が見つかりません（壁で囲まれていないかも）"); return; }
        var a = polyA(hit.poly); (hit.holes || []).forEach(function(h){ if (Array.isArray(h) && h.length >= 3) a -= polyA(h); }); var jo = a / 1e6 / 1.6562;
        if (Math.abs(jo - q.jo) > Math.max(0.4, q.jo * 0.1)) bad.push(q.name + "：図面 " + q.jo + "帖 → 今 " + jo.toFixed(1) + "帖" + (jo > q.jo ? "（収納や隣の場所が、部屋に入っているかも）" : "（壁の位置がずれているかも）")); });
      if (!bad.length){ say((S.fi ? "2階" : "1階") + "の部屋の帖数は、図面とだいたい合っています"); return; }
      var md = document.getElementById("modal"), mb = document.getElementById("mbox"); if (!md || !mb) return;
      mb.innerHTML = "<h3>" + (S.fi ? "2階" : "1階") + "：図面の帖数と合わない部屋</h3><div style='font-size:14px;line-height:1.7;margin:6px 0 10px'>" + bad.map(function(t){ return "・" + String(t).replace(/[<>&]/g, ""); }).join("<br>") + "</div><p class='hint' style='margin:0 0 10px'>［壁］で収納を囲む・［消しゴム］で余分な壁を消すと直せます。部屋を押すと広さを数字で直せます</p><button type='button' class='btn pri' id='jo820ok' style='width:100%'>わかった</button>";
      md.hidden = false; document.getElementById("jo820ok").onclick = function(){ md.hidden = true; };
    } catch(e){}
  }, 1200);
  window.SCALE819 = { v: 1, offer: offer, made: made, closeMade: closeMade, close: closeBar, scaleD: scaleD, applyEdges: applyEdges };
})();
/* CAD-816：面積表の数字（1階・2階の外形の広さ。㎡） */
window.AREA816 = { get: function(){
  try {
    var ar = function(E){ var x = 0, y = 0, p = [[0, 0]]; (E || []).forEach(function(e){ if (e.d === "R") x += +e.v || 0; if (e.d === "L") x -= +e.v || 0; if (e.d === "D") y += +e.v || 0; if (e.d === "U") y -= +e.v || 0; if (e.d === "A"){ x += +e.dx || 0; y += +e.dy || 0; } p.push([x, y]); }); p.pop(); var a = 0; p.forEach(function(q, i){ var r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }); return Math.abs(a) / 2e6; };
    if (typeof S === "undefined" || !S || !S.edges || !S.edges.length) return null;
    try { flEnsure(); } catch(e){}
    var fl = S.fl || [], fi = S.fi || 0, A = [];
    for (var i = 0; i < Math.max(1, fl.length); i++) A.push(i === fi ? ar(S.edges) : ar(fl[i] && fl[i].snap ? fl[i].snap.edges : null));
    return { f1: A[0] || 0, f2: A[1] || 0, two: fl.length >= 2 };
  } catch(e){ return null; }
} };
