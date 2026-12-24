
/* ---------- CAD-720：新しい画面に切り替え（2026-11-27 Claude/Opus）----------
   翔伍さん「前の版は動かない・使いにくいで全く使っていない。早く切り替えたい」。
   ・アプリを開いたら、新しい図面（ZUMEN）がすぐ出る（WALK2 の切が無い人＝標準で入）。
   ・図面の下の列：［とじる］を［メニュー］に替え、［見積］を足す。メニューから 仕様・屋根・完成図・新築/リフォームの切り替え・家の保存と読み込み・前の画面に戻す。
   ・見積・仕様などの前の画面に行った時は、右下の［◀ 図面］で新しい図面に戻る。
   ・前の画面の部品はそのまま呼ぶ（go(n)）。見積の計算・保存の形は変えない。保存キーは増やさない。 */
(function(){
  "use strict";
  if (window.HUB720) return;
  try { if (window.WALK2 && WALK2.isOn()){ window.TUT_AUTO_START = false; var cs = document.createElement("style"); cs.textContent = "#kindBox{z-index:2147483300!important}"; document.head.appendChild(cs); } } catch(e){}   /* 前の画面の練習は出さない／「何をつくりますか？」は新しい図面の上に */
  var BTN = "flex:0 0 auto;min-height:44px;padding:0 12px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:14px;font-weight:800;color:var(--ink,#18202A)";
  function on(){ try { return window.WALK2 && WALK2.isOn(); } catch(e){ return false; } }
  function zo(){ try { return window.ZUMEN && ZUMEN.isOpen(); } catch(e){ return false; } }
  var back = null;
  function showBack(v){
    if (!back){ back = document.createElement("button"); back.type = "button"; back.id = "hub720Back"; back.textContent = "◀ 図面";
      back.style.cssText = "position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 150px);z-index:2147482900;min-height:48px;padding:0 18px;border-radius:999px;border:1px solid var(--ai,#2563B0);background:#2563B0;color:#fff;font:inherit;font-size:15px;font-weight:800;box-shadow:0 3px 12px rgba(24,32,42,.25)";
      back.onclick = function(){ openPlan(); }; document.body.appendChild(back); }
    back.style.display = v ? "" : "none";
    /* CAD-801：屋根・完成図・単価表などを新しい図面から開いた時は、下に木目の帯［◀ 図面に戻る］（メニューと同じ見た目）。青い丸ボタンはやめる */
    if (v){ back.textContent = "◀ 図面に戻る"; back.removeAttribute("style"); back.className = "foot801"; } document.body.classList.toggle("sub801", !!v);
  }
  function openPlan(){ showBack(false); try { ZUMEN.open(); } catch(e){} }
  function toOld(n){ if (n === 4 && window.SPEC730 && !toOld.raw){ try { document.getElementById("modal").hidden = true; } catch(e){} SPEC730.open(); return; }
    if (n === 5 && window.EST721 && !toOld.raw){ try { document.getElementById("modal").hidden = true; } catch(e){} EST721.open(); return; } toOld.raw = false; try { if (window.KAKU2) KAKU2.off(); } catch(e){} try { document.getElementById("modal").hidden = true; } catch(e){} try { ZUMEN.close(); } catch(e){} try { go(n); } catch(e){} try { window.scrollTo(0, 0); } catch(e){} showBack(true); }
  function setMode(m){ try { if (typeof S === "undefined" || S.mode === m) return; S.mode = m; save(); go(typeof step !== "undefined" ? step : 1); document.querySelectorAll("[data-mode]").forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset.mode === S.mode)); }); } catch(e){} try { toast(m === "rf" ? "内装リフォームにしました" : "新築・増築にしました"); } catch(e){} }
  /* ---------- CAD-798（翔伍 11/29「メニュー2つあるから上の方にまとめて。下の列は全部のけて、入口は描き直すの横に。背景もそろえて」「メニューは全画面でいい。図面は見えなくていい」）----------
     ・右上の［…］を押すと、全画面のメニュー（題の帯の下を全部使う）。同じ場所が［✕］になり、もう一度押すと閉じる。下の［◀ 図面に戻る］でも閉じる。
     ・中身は、前の2つのメニュー（下の［メニュー］の紙と、右上の［…］の縦の列）を1つにまとめた物。前の［…］の中のボタンは消さずに残し、そのまま押す（有料版の鍵・保存の仕組みは今まで通り）。
     ・新しい図面の時に出さない物：練習をもう一度・円メニューの登録（古い描き方の画面の物）。「新しい歩く画面／立体／図面を見る」の3つは、入り口・古い描き方の画面にする と同じなので出さない。
     ・練習の最中（HB.__nbtut）は、今まで通りの［…］。 */
  var M798 = null, ovT798 = 0, OV798 = ["phWrap", "shoruiWrap", "proSheet"];
  function ic798(k){ try { return (window.ICONS325 && ICONS325[k]) || ""; } catch(e){ return ""; } }
  function press798(id){ var b = document.getElementById(id); if (!b) return false; b.click(); return true; }
  function mOpen798(){ return !!(M798 && M798.style.display !== "none"); }
  function mSum798(o){ var s = document.querySelector("details.mo > summary"); if (!s) return; s.textContent = o ? "✕" : "⋯"; s.setAttribute("aria-label", o ? "メニューを閉じる" : "メニュー"); }
  function mClose798(){ if (M798) M798.style.display = "none"; mSum798(false); if (window.PIN855) PIN855.editing = false; }
  function pOn798(){ var e = document.getElementById("stP"); return !!(e && !e.hidden); }   /* 単価表の画面が出ている（go("P") は step を変えない） */
  function under798(){ try { if (window.KAKU2) KAKU2.off(); } catch(e){} try { ZUMEN.close(); } catch(e){} try { window.scrollTo(0, 0); } catch(e){} showBack(true); }
  function over798(fn){   /* 写真・書類・有料版の案内＝前の画面の全画面の部品。図面の上に出す（閉じたら図面のまま）。単価表の画面へ進んだ時だけ、図面を閉じる */
    document.body.classList.add("m798over"); try { fn(); } catch(e){}
    clearInterval(ovT798); var n = 0, seen = false;
    ovT798 = setInterval(function(){ n++;
      var o = OV798.some(function(id){ var x = document.getElementById(id); return !!(x && !x.hidden && getComputedStyle(x).display !== "none"); });
      if (o) seen = true;
      if ((seen && !o) || (!seen && n > 8)){ clearInterval(ovT798); document.body.classList.remove("m798over"); }   /* CAD-801：単価表は押した時に図面を閉じる（ここでもう一度閉じると、戻った図面をまた閉じていた） */
    }, 200);
  }
  function mDraw798(){
    var m = (typeof S !== "undefined" && S) ? S.mode : "zo", cust = false, won = on(), plan = zo();
    try { cust = !!(window.SHARE722 && SHARE722.role() === "cust"); } catch(e){}
    var PE = !!window.PIN855 && PIN855.editing, pins = window.PIN855 ? PIN855.get() : [];
    var BG = function(a){ if (!PE || !PIN855.can(a)) return ""; var on = pins.indexOf(a) >= 0; return '<span class="pin855b' + (on ? " on" : "") + '">' + (on ? "✓" : "＋") + "</span>"; };   /* CAD-856：上の列に出す物を選ぶ時の印 */
    var T = function(a, ic, nm, sub, cls){ var u = ic798(ic); return '<button type="button" class="m798t' + (cls ? " " + cls : "") + '" data-a="' + a + '">' + BG(a) + (u ? '<img alt="" src="' + u + '">' : "") + '<span class="tx"><b>' + nm + "</b>" + (sub ? "<small>" + sub + "</small>" : "") + "</span></button>"; };
    var SEG = function(k, opts, cur){ return '<span class="m798seg" role="group">' + opts.map(function(o){ return '<button type="button" data-s="' + k + '" data-v="' + o[0] + '" aria-pressed="' + (o[0] === cur) + '">' + o[1] + "</button>"; }).join("") + "</span>"; };
    var A = [];
    /* CAD-856（翔伍 12/1）：一番上は打ち合わせで必ず使う3つ（見積・カタログ・図面集）を同じ大きさで。その下に仕様・屋根・完成図 */
    if (!cust){ A.push(["est", "genka", "見積", "金額を見る"]); if (window.CATV849) A.push(["cat849", "catalog", "カタログ", "商品と値段"]); }
    if (!cust && typeof dzOpen411 === "function") A.push(["dz", "plan", "図面集", "平面・立面・伏図"]);
    var A2 = []; if (!cust) A2.push(["spec", "shiage", "仕様", "床・壁・天井"]); if (!cust && m === "zo") A2.push(["roof", "kiri", "屋根", "形・こう配"]); A2.push(["kansei", "iso", "完成図", "外観・立体"]);
    var spN = function(n){ return n >= 3 ? 2 : n === 2 ? 3 : 6; };
    var hA = A.map(function(it){ return T(it[0], it[1], it[2], it[3], "s" + spN(A.length) + (cust ? "" : " hero top856")); }).join("") + A2.map(function(it, i){ return T(it[0], it[1], it[2], it[3], "s" + (A2.length === 3 ? 2 : A2.length === 2 ? 3 : 6)); }).join("");
    var B = [["save", "hozon", "保存"], ["list", "genba", "開く・新しい家"]];
    if (window.SHARE722) B.push(["share", "send", cust ? "業者さんに送り返す" : "お客さんに送る"]);
    if (!cust && window.WALK843) B.push(["walk", "iso", "一緒に歩く"]);   /* CAD-844：メニューの［この家］に（⋯の中だけだと見つからなかった） */
    B.push(["print", "pdf", "印刷"]); B.push(["photo", "photo", "写真"]); if (!cust) B.push(["doc", "shorui", "書類"]);
    /* CAD-855：この家は「家のファイル（保存・開く）」「お客さんと（送る・一緒に歩く）」「出す（印刷・写真・書類）」の3段。1つだけ余る段を作らない */
    var bOut = B.filter(function(it){ return ["print", "photo", "doc"].indexOf(it[0]) >= 0; }), bTop = B.filter(function(it){ return bOut.indexOf(it) < 0; });
    var spB = function(n, i){ return n % 2 === 0 ? 3 : (n === 3 ? 2 : (i === n - 1 ? 6 : 3)); };
    var hB = bTop.map(function(it, i){ return T(it[0], it[1], it[2], "", "s" + spB(bTop.length, i)); }).join("") + bOut.map(function(it, i){ return T(it[0], it[1], it[2], "", "s" + spB(bOut.length, i)); }).join("");
    var trade = ""; try { var tb = document.querySelector('#tradeRow [aria-pressed="true"]'); trade = tb ? (tb.dataset.trade || "") : ""; } catch(e){}
    var unit = "mm"; try { unit = unit319() === "shaku" ? "shaku" : "mm"; } catch(e){}
    var th = "std"; try { th = themeNow194() === "simple" ? "simple" : "std"; } catch(e){}
    var bs = document.body.classList.contains("btn325icon") ? "icon" : "text";
    var hC = '<div class="m798row"><span class="lb">工事の種類</span>' + SEG("mode", [["zo", "新築・増築"], ["rf", "内装リフォーム"]], m) + "</div>"
      + '<div class="m798row"><span class="lb">見る人</span>' + SEG("trade", [["", "すべて"], ["elec", "電気"], ["cross", "クロス"]], trade) + "</div>"
      + '<div class="m798row3"><div><label>単位</label>' + SEG("unit", [["mm", "mm"], ["shaku", "尺"]], unit) + "</div><div><label>ボタン</label>" + SEG("bs", [["icon", "絵"], ["text", "文字"]], bs) + "</div></div>";
    var E = function(a, ic, nm, cls){ var u = ic ? ic798(ic) : ""; return '<button type="button" data-a="' + a + '"' + (cls ? ' class="' + cls + '"' : "") + ">" + BG(a) + (u ? '<img alt="" src="' + u + '">' : "") + "<span>" + nm + "</span></button>"; };
    var hD = (cust ? "" : E("price", "tanka", "単価表")) + (won && !cust ? E("shitae", "kaku", "下絵（図面の写真をなぞる）") + E("redraw", "redraw", "描き直す（外形から）") : "") + (document.getElementById("proMenuBtn") ? E("pro", "pro", "有料版のご案内") : "")
      + (document.getElementById("bkMenuOut") ? E("bkout", "", "バックアップ保存") + E("bkin", "", "バックアップを読み込む") : "")
      + (document.getElementById("mic459") ? E("mic", "", "🎤 声で操作") : "")
      + (won ? E("tut802", "", "使い方を見る") : "") + (window.MIMAWARI && MIMAWARI.okashii ? E("okashii", "", "おかしい所を知らせる") : "")   /* CAD-1196：見回りの［おかしい］（その時の家と直前の手順を1つのファイルに） */ + (won ? "" /* CAD-798：古い描き方へ行くボタンは出さない（翔伍 11/29「まだ行き来する意味ある？」）。仕組みは残す */ : E("new", "redraw", "新しい図面にする") + E("tut", "", "練習をもう一度") + (document.getElementById("radSetBtn381") ? E("rad", "", "円メニューの登録") : ""));
    var pinBar = !window.PIN855 || !won ? "" : (PE ? '<div class="pin855bar on"><span>押すと、図面の上の列に出す／外す（' + PIN855.MAX + 'つまで）</span><button type="button" data-a="pinDone">完了</button></div>'
      : '<div class="pin855bar"><button type="button" data-a="pinEdit">図面の上に出す物を選ぶ</button></div>');
    M798.innerHTML = '<div class="m798sc">' + pinBar
      + '<h4>見積・カタログ・図面</h4><div class="m798tray m798g6">' + hA + "</div>"
      + (cust || !window.MK815 ? "" : '<h4>お金の決まり</h4>' + MK815.menuCard())   /* CAD-815：利益率・掛け率を目立つ所に（翔伍「分かりにくい。もっと目立つ所に」） */
      + (cust || !window.DAIKU1200 ? "" : '<h4>大工用</h4><div class="m798tray m798g6 m798b">' + T("daiku", "pillar", "大工用", "巻物・刻み・階段の欠き", "s6") + "</div>")   /* CAD-1200（翔伍 12/18「普通に現場やってる時にも見たい。大工用をメニューの中に」） */
      + '<h4>この家</h4><div class="m798tray m798g6 m798b">' + hB + "</div>"
      + '<h4>切り替え</h4><div class="m798card">' + hC + "</div>"
      + '<h4>そのほか</h4><div class="m798etc">' + hD + "</div></div>"
      + '<div class="m798foot"><button type="button" data-a="close">' + (plan ? "◀ 図面に戻る" : "閉じる") + "</button></div>";
  }
  function mAct798(e){
    var t = e.target && e.target.closest ? e.target.closest("button") : null; if (!t || !M798 || !M798.contains(t)) return;
    var s = t.getAttribute("data-s"), a = t.getAttribute("data-a"), v = t.getAttribute("data-v");
    if (s){   /* 切り替え：その場で変わる（メニューは開いたまま） */
      try {
        if (s === "mode") setMode(v);
        else if (s === "trade"){ var b = document.querySelector('#tradeRow [data-trade="' + v + '"]'); if (b) b.click(); }
        else if (t.getAttribute("aria-pressed") !== "true") press798(s === "unit" ? "unitBtn319" : s === "th" ? "themeBtn227" : "btnStyleBtn376");
      } catch(x){}
      var sc = M798.firstChild ? M798.firstChild.scrollTop : 0; mDraw798(); try { M798.firstChild.scrollTop = sc; } catch(x){}
      return;
    }
    if (!a) return;
    if (a === "pinEdit" || a === "pinDone" || (window.PIN855 && PIN855.editing && PIN855.can(a))){   /* CAD-856：上の列に出す物を選ぶ */
      if (a === "pinEdit") PIN855.editing = true; else if (a === "pinDone") PIN855.editing = false; else if (!PIN855.toggle(a)){ try { toast("上の列は" + PIN855.MAX + "つまでです。どれかを外してから選んでください"); } catch(x){} }
      var sc2 = M798.firstChild ? M798.firstChild.scrollTop : 0; mDraw798(); try { M798.firstChild.scrollTop = sc2; } catch(x){} return;
    }
    if (a === "old"){   /* CAD-764：押し間違いで新しい図面から出てしまわないよう、2回押し */
      if (!t.dataset.c764){ t.dataset.c764 = "1"; t.lastChild.textContent = "もう一度押すと、古い画面になります"; t.style.setProperty("color", "#B42318", "important"); setTimeout(function(){ try { delete t.dataset.c764; t.lastChild.textContent = "古い描き方の画面にする"; t.style.removeProperty("color"); } catch(x){} }, 4000); return; }
      mClose798(); try { WALK2.setOn(false); } catch(x){} try { ZUMEN.close(); } catch(x){} showBack(false); try { toast("古い描き方の画面にしました。上の［◀ 新しい図面に戻る］で、いつでも戻れます"); } catch(x){} return;
    }
    mClose798(); run798(a);
  }
  function run798(a){
    try {
      if (a === "shitae" || a === "redraw"){ if (window.PIN855) PIN855.act(a); return; }
      if (a === "cat849"){ if (window.CATV849) CATV849.open(); } else if (a === "est") toOld(5); else if (a === "spec") toOld(4); else if (a === "roof"){ if (window.roof805) roof805(); else toOld(3); } else if (a === "kansei"){ if (window.kansei806) kansei806(); else toOld(6); }
      else if (a === "dz"){ if (window.FAB763) FAB763.openDz(); else if (typeof dzOpen411 === "function") dzOpen411(); }
      else if (a === "daiku"){ if (window.DAIKU1200) DAIKU1200.open(); }   /* CAD-1200 */
      else if (a === "print"){ if (window.ZPRINT) ZPRINT.print(); }
      else if (a === "save") press798("saveBtn"); else if (a === "list") press798("newBtn");
      else if (a === "share"){ if (window.SHARE722) SHARE722.send(); }
      else if (a === "walk"){ if (window.WALK843) WALK843.host(); }
      else if (a === "photo") over798(function(){ press798("photoBtn"); }); else if (a === "doc") over798(function(){ press798("shoruiBtn"); });
      else if (a === "price") over798(function(){ press798("priceBtn"); });
      else if (a === "money"){ if (window.MK815) MK815.open(); }   /* CAD-807：単価表が出たら新しい単価表に切り替わる（下の見張り） */
      else if (a === "pro") over798(function(){ press798("proMenuBtn"); });
      else if (a === "mic") press798("mic459"); else if (a === "bkout") press798("bkMenuOut"); else if (a === "bkin") press798("bkMenuIn");
      else if (a === "okashii"){ if (window.MIMAWARI && MIMAWARI.okashii) MIMAWARI.okashii(); }
      else if (a === "tut802"){ try { localStorage.removeItem("gosei-tut802"); } catch(x){} window.TUT802.start(); } else if (a === "new"){ if (window.FAB763) FAB763.goNew(); } else if (a === "tut") press798("tutAgainBtn"); else if (a === "rad") press798("radSetBtn381");
    } catch(x){ try { console.warn("[CAD-798] メニュー", x); } catch(y){} }
  }
  window.RUN798 = run798;
  function menu(){
    if (mOpen798()){ mClose798(); return; }
    if (!M798){ M798 = document.createElement("div"); M798.id = "menu798"; M798.setAttribute("role", "dialog"); M798.setAttribute("aria-label", "メニュー"); M798.addEventListener("click", mAct798); document.body.appendChild(M798); }
    try { document.getElementById("modal").hidden = true; } catch(e){}
    mDraw798();
    var hb = 0; try { hb = Math.max(0, Math.round(document.querySelector("header.top").getBoundingClientRect().bottom)); } catch(e){}
    M798.style.top = hb + "px"; M798.style.display = "flex"; mSum798(true);
  }
  document.addEventListener("click", function(e){   /* 右上の［…］＝このメニュー（前の縦の列は開かない） */
    var t = e.target; if (!t || !t.closest || !t.closest("details.mo > summary")) return;
    try { if (typeof HB !== "undefined" && HB && HB.__nbtut === 1) return; } catch(x){}
    e.preventDefault(); e.stopPropagation(); menu();
  }, true);
  document.addEventListener("keydown", function(e){ if (e.key === "Escape" && mOpen798()) mClose798(); });
  /* 道具の列：［入り口］を［描き直す］の横へ（同じ絵の札）。下の列（メニュー・見積・全体・印刷）は出さない。道具の列が無い時（練習中など）は、今まで通り下の列 */
  var obs798 = null;
  function tools798(){
    var r = document.getElementById("zumenRoot"); if (!r) return;
    var bot = r.lastElementChild, row = document.getElementById("kakuRow"), rd = document.getElementById("kakuRedraw"), bin = document.getElementById("in798");
    if (!bot || !bot.dataset.h720) return;
    if (!bin){ bin = [].filter.call(bot.querySelectorAll("button"), function(b){ return /^入り口/.test((b.textContent || "").trim()); })[0]; if (!bin) return; bin.id = "in798"; }
    var u = ic798("iriguchi"); if (u && !bin.dataset.t798){ bin.dataset.t798 = "1"; bin.style.setProperty("--tool-art", 'url("' + u + '")'); }
    var kd = document.getElementById("k2Door"), u2 = ic798("oku"); if (kd && u2 && !kd.dataset.t798){ kd.dataset.t798 = "1"; kd.style.setProperty("--tool-art", 'url("' + u2 + '")'); }
    if (row && rd && r.contains(row)){
      if (bin.parentNode !== row || bin.previousElementSibling !== rd) rd.after(bin);
      var hide = rd.style.display === "none"; if ((bin.style.display === "none") !== hide) bin.style.display = hide ? "none" : "";
      if (!r.classList.contains("m798")){ r.classList.add("m798"); try { ZUMEN.home(); } catch(e){} }
      if (!obs798 || obs798._rd !== rd){ try { if (obs798) obs798.disconnect(); obs798 = new MutationObserver(function(){ try { tools798(); } catch(e){} }); obs798._rd = rd; obs798.observe(rd, { attributes: true, attributeFilter: ["style"] }); obs798.observe(bin, { childList: true, characterData: true, subtree: true }); } catch(e){} }
    } else { if (bin.parentNode !== bot) bot.appendChild(bin); bin.style.display = ""; r.classList.remove("m798"); }
    var nm = ""; try { var mm = (bin.textContent || "").replace(/\s+/g, "").match(/入り口：([^入]+)/); nm = mm ? mm[1] : ""; } catch(e){}
    if (nm){ if (bin.getAttribute("data-room798") !== nm) bin.setAttribute("data-room798", nm); } else if (bin.hasAttribute("data-room798")) bin.removeAttribute("data-room798");
  }
  /* 図面の下の列：［とじる］→［メニュー］、［見積］を足す */
  function bar(){
    var r = document.getElementById("zumenRoot"); if (!r) return;
    var bot = r.lastElementChild; if (!bot || bot.dataset.h720) return;
    var cl = [].filter.call(bot.querySelectorAll("button"), function(b){ return b.textContent.trim() === "とじる"; })[0]; if (!cl) return;
    bot.dataset.h720 = "1";
    cl.style.display = "none";
    var mn = document.createElement("button"); mn.type = "button"; mn.id = "h720Menu"; mn.textContent = "メニュー"; mn.style.cssText = BTN; mn.onclick = menu;
    var mt = document.createElement("button"); mt.type = "button"; mt.id = "h720Mitsu"; mt.textContent = "見積"; mt.style.cssText = BTN + ";border-color:var(--ai,#2563B0);color:var(--ai,#2563B0)"; mt.onclick = function(){ toOld(5); };
    bot.insertBefore(mt, cl); bot.insertBefore(mn, mt);
  }
  /* 開いたら新しい図面（WALK2 が入の人） */
  var started = false;
  function boot(){
    if (started) return; started = true;
    if (!on()){ try { window.__boot776done && window.__boot776done(); } catch(e){} return; }
    try { if (!zo()) ZUMEN.open(); } catch(e){}
    try { if (zo() && window.__boot776done) window.__boot776done(); } catch(e){}   /* CAD-776：新しい図面が開いたら幕を外す */
    bar();
  }
  setInterval(function(){ try { bar(); tools798(); if (back && back.style.display !== "none" && (zo() || !on())) showBack(false); } catch(e){} }, 700);
  window.addEventListener("load", function(){ setTimeout(boot, 300); });   /* CAD-776：900→300（幕で隠すので、待ち時間だけ短く） */
  if (document.readyState === "complete") setTimeout(boot, 300);
  /* CAD-800（翔伍 11/30「坪数を入れて四角から始める」も新しい図面に）：外形が無い時の［坪数から始める］。古い①描くの tsuboOpts と同じおすすめの縦横（910モジュール）から選ぶ */
  window.tsuboStart800 = function(){
    var pick = function(t){
      var ops = []; try { ops = tsuboOpts(t) || []; } catch(e){}
      var md = document.getElementById("modal"), mb = document.getElementById("mbox"); if (!md || !mb) return;
      var T = "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:86px;padding:6px;font:inherit";
      mb.innerHTML = "<h3>" + t + "坪：形を選んでください</h3>" + (ops.length ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' + ops.slice(0, 6).map(function(o, i){ var sc = 40 / Math.max(o.a, o.b); return '<button type="button" data-ts800="' + i + '" style="' + T + '"><svg viewBox="0 0 46 46" width="46" height="46"><rect x="' + (23 - o.b * sc / 2) + '" y="' + (23 - o.a * sc / 2) + '" width="' + (o.b * sc) + '" height="' + (o.a * sc) + '" fill="#EFE6D3" stroke="#5A3F2B" stroke-width="2"/></svg><b>' + kenL957(o.a) + " × " + kenL957(o.b) + "</b><small>" + fmt(o.a * 910) + " × " + fmt(o.b * 910) + "</small></button>"; }).join("") + "</div>" : '<p class="hint">この坪数では、910モジュールのちょうどいい形が見つかりません。</p>') + '<div class="row" style="margin-top:12px"><button type="button" class="btn" id="ts800x" style="width:100%;min-height:46px">やめる</button></div>';
      md.hidden = false; document.getElementById("ts800x").onclick = function(){ md.hidden = true; };
      mb.querySelectorAll("[data-ts800]").forEach(function(bt){ bt.onclick = function(){ var o = ops[+bt.dataset.ts800], W = o.b * MOD * 4, D = o.a * MOD * 4; md.hidden = true;
        try { if (S.edges) pushUndo(); S.edges = [{d:"R", v:W, set:true}, {d:"D", v:D, set:true}, {d:"L", v:W, set:false}, {d:"U", v:D, set:false}]; S.tsuboWant = t; S.house = -1; solve(); save(); } catch(e){ return; }
        try { if (window.KAKU) KAKU.cancel(); } catch(e){} try { ZUMEN.redraw(); ZUMEN.home(); } catch(e){} try { toast(kenL957(o.a) + "×" + kenL957(o.b) + "で作りました（形は描き直す・消しゴムで変えられます）"); } catch(e){} }; });
    };
    try { openPad({ title: "広さ（坪）", unit: "坪", value: S.tsuboWant || "", done: function(v){ if (v > 0) setTimeout(function(){ pick(v); }, 60); } }); } catch(e){}
  };
  /* CAD-802（翔伍 11/30「練習は新しい図面用に短く作り直す」）：はじめて新しい図面を開いた時だけ、4枚の短い案内。図面の上に小さい札で出し、指したい所を金の輪で囲む。
     操作はふさがない（札の外は普通に描ける）。［次へ］［とばす］。見終わったら gosei-tut802 に印。メニューの［使い方を見る］でいつでも見られる */
  var TUT802 = [
    ["mid", "家の形を、指でなぞります", "だいたいで大丈夫。描きながら、まっすぐに直ります。［坪数から四角で始める］でもOK"],
    ["#k2Wall", "壁・窓とドア・置く", "部屋を分ける壁は［壁］、窓・ドアは［窓・ドア］、設備は［置く］。間違えたら左上の［戻す］"],
    ["mid", "部屋をトンと押す", "名前・床の仕上げ・寸法を、その場で変えられます。2本指で拡大、2回トンで全体"],
    ["details.mo > summary", "見積・印刷・保存は右上の［…］", "金額はいつでも見られます。保存も、お客さんに送るのも、ここから"]
  ], tutEl802 = null, tutI802 = 0;
  function tutEnd802(){ if (tutEl802){ tutEl802.remove(); tutEl802 = null; } try { localStorage.setItem("gosei-tut802", "1"); } catch(e){} }
  function tutShow802(){
    if (!tutEl802){ tutEl802 = document.createElement("div"); tutEl802.id = "tut802"; tutEl802.innerHTML = '<div class="ring"></div><div class="card"><div class="no"></div><b></b><p></p><div class="bt"><button type="button" data-t="skip">とばす</button><button type="button" data-t="next">次へ</button></div></div>'; document.body.appendChild(tutEl802);
      tutEl802.addEventListener("click", function(e){ var t = e.target.closest("[data-t]"); if (!t) return; if (t.dataset.t === "skip" || tutI802 >= TUT802.length - 1) tutEnd802(); else { tutI802++; tutShow802(); } }); }
    var st = TUT802[tutI802], ring = tutEl802.querySelector(".ring"), card = tutEl802.querySelector(".card"), hb = 0;
    try { hb = Math.round(document.querySelector("header.top").getBoundingClientRect().bottom); } catch(e){}
    tutEl802.querySelector(".no").textContent = (tutI802 + 1) + " / " + TUT802.length; tutEl802.querySelector("b").textContent = st[1]; tutEl802.querySelector("p").textContent = st[2];
    tutEl802.querySelector('[data-t="next"]').textContent = tutI802 >= TUT802.length - 1 ? "はじめる" : "次へ";
    var el = null; try { el = st[0] === "mid" ? (document.getElementById("zumenRoot") || {}).children[1] : document.querySelector(st[0]); } catch(e){}
    var r = el && el.offsetParent !== null ? el.getBoundingClientRect() : null;
    if (r && r.width > 0){ var pd = st[0] === "mid" ? -6 : 4; ring.style.cssText = "display:block;left:" + (r.left - pd) + "px;top:" + (r.top - pd) + "px;width:" + (r.width + pd * 2) + "px;height:" + (r.height + pd * 2) + "px"; } else ring.style.display = "none";
    card.style.top = (hb + 54) + "px";
  }
  window.TUT802 = { start: function(){ tutI802 = 0; tutShow802(); }, end: tutEnd802 };
  setInterval(function(){ try {
    if (tutEl802){ if (!zo()) tutEnd802(); else tutShow802(); return; }
    if (navigator.webdriver) return;   /* 試験の自動操作の時は出さない（TUT802.start() で出せる） */
    if (!zo() || localStorage.getItem("gosei-tut802")) return;
    var kb = document.getElementById("kindBox"); if (kb && !kb.hidden && getComputedStyle(kb).display !== "none") return;
    if (typeof HB !== "undefined" && HB && HB.__nbtut === 1) return;
    window.TUT802.start();
  } catch(e){} }, 1200);
  /* ---------- CAD-805（翔伍 11/30「屋根は1から」）：屋根の画面を新しい図面の全画面に作り直し ----------
     ・上に断面／屋根伏図の絵（今の drawSec の絵をそのまま移して使う）、その下に 形 → 形ごとの項目 → 勾配 → 軒の出・ケラバ → 天井高 → 下屋 → 詳細。押すとすぐ絵が変わる
     ・決める物と書く先（S の項目）は古い③屋根と同じ（roof・riku412・iri446・k・noki・keraba・ch・ch2・high・parapet・paraH・ridge・muneStep・muneWin・iriR・geya・SETS）。見積の計算は変えない */
  var RF805 = null;
  function rClose805(){ if (RF805) RF805.style.display = "none"; }
  function rSet805(fn){ try { fn(); save(); } catch(e){ return; } try { drawSec(); } catch(e){} rDraw805(); }
  function rChips805(key, list, unit, title){
    var cur = S[key], has = list.indexOf(cur) >= 0;
    return '<div class="r805chips">' + list.map(function(v){ return '<button type="button" data-ck="' + key + '" data-cv="' + v + '" aria-pressed="' + (cur === v) + '">' + (unit === "寸" ? fmt(v, 1) : fmt(v)) + (unit || "") + "</button>"; }).join("")
      + '<button type="button" data-ck="' + key + '" data-cv="other" data-ct="' + title + '" data-cu="' + (unit === "寸" ? "寸" : "mm") + '" aria-pressed="' + (!has) + '">' + (has ? "ほか" : fmt(cur, 1) + (unit || "")) + "</button></div>";
  }
  function rSeg805(key, opts, cur){ return '<div class="r805seg">' + opts.map(function(o){ return '<button type="button" data-sk="' + key + '" data-sv="' + o[0] + '" aria-pressed="' + (String(cur) === String(o[0])) + '">' + o[1] + "</button>"; }).join("") + "</div>"; }
  function rDraw805(){
    if (!RF805) return;
    var body = RF805.querySelector(".r805body"), sc = body.scrollTop, h = "";
    var shape = S.riku412 && S.roof === "kata" ? "riku" : S.iri446 && S.roof === "yose" ? "iri" : S.roof;
    var SH = [["kata", "kata", "片流れ"], ["kiri", "kiri", "切妻"], ["yose", "yose", "寄棟"], ["mune", "mune", "招き屋根"], ["iri", "iri", "入母屋"], ["riku", "riku", "陸屋根"]];
    h += '<h4>屋根の形</h4><div class="r805tray">' + SH.map(function(o){ var u = ic798(o[1]); return '<button type="button" class="r805t" data-shape="' + o[0] + '" aria-pressed="' + (shape === o[0]) + '">' + (u ? '<img alt="" src="' + u + '">' : '<span class="nopic">' + o[2].slice(0, 1) + "</span>") + "<b>" + o[2] + "</b></button>"; }).join("") + "</div>";
    /* 形ごとの項目 */
    var hs = ""; try { hs = houseSide() || ""; } catch(e){}
    if (S.roof === "kata"){
      var hc = S.high === "auto" ? (hs || "U") : S.high;
      h += '<h4>高い側（図面の向き）</h4><div class="r805seg">' + ["U", "R", "D", "L"].map(function(d){ return '<button type="button" data-sk="high" data-sv="' + d + '" aria-pressed="' + (hc === d) + '">' + SIDE_NM[d] + (hs === d ? "<small>母屋側</small>" : "") + "</button>"; }).join("") + "</div>";
      h += "<h4>三方パラペット</h4>" + rSeg805("parapet", [["0", "なし"], ["1", "あり（下側だけ開ける）"]], S.parapet ? "1" : "0");
      if (S.parapet) h += '<div class="r805sub">天端までの高さ（桁の天端から）</div>' + rSeg805("paraH", [[1200, "1,200"], [1350, "1,350"], [1500, "1,500"], [1800, "1,800"]], S.paraH || 1350);
    } else if (S.roof === "mune"){
      h += "<h4>棟の向き（図面の向き）</h4>" + rSeg805("ridge", [["x", "横（←→）"], ["y", "縦（↑↓）"]], S.ridge);
      h += "<h4>棟の段差</h4>" + rSeg805("muneStep", [[300, "300"], [450, "450"], [600, "600"], [900, "900"], [1200, "1,200"]], S.muneStep) + '<p class="r805hint">段差から棟の位置を自動で決めます（' + (S.ridge === "x" ? "上" : "左") + "側が低い屋根）</p>";
      var mw = S.muneWin || {}, n0 = +mw.n || 0, w0 = +mw.w || 1690;
      h += "<h4>段差の高窓</h4>" + rSeg805("mwn", [[0, "なし"], [1, "1か所"], [2, "2か所"], [3, "3か所"], [4, "4か所"]], n0);
      if (n0) h += '<div class="r805sub">高窓の幅</div>' + rSeg805("mww", [[780, "780"], [1235, "1,235"], [1690, "1,690"]], w0);
      try { var st = Math.round(roof().step); if (st < (S.muneStep || 600) - 1) h += '<p class="r805hint warn">勾配' + fmt(S.k, 1) + "寸では、段差" + fmt(S.muneStep) + "まで上がりません（実際の段差 " + fmt(st) + "）。勾配を上げてください</p>"; } catch(e){}
    } else if (S.roof === "yose" && S.iri446){
      var rr = +S.iriR || 0.5; h += "<h4>妻（三角の壁）の大きさ</h4>" + rSeg805("iriR", [[0.67, "小さい"], [0.5, "ふつう"], [0.34, "大きい"]], [0.67, 0.5, 0.34].filter(function(v){ return Math.abs(rr - v) < 0.02; })[0] || "");
    } else if (S.roof === "yose"){
      h += '<p class="r805hint">寄棟は、棟を長手方向に自動で配置します。四方とも軒の出になります。</p>';
    } else {
      h += "<h4>棟の向き（図面の向き）</h4>" + rSeg805("ridge", [["x", "横（←→）"], ["y", "縦（↑↓）"]], S.ridge);
    }
    h += "<h4>屋根の勾配</h4>" + rChips805("k", KS, "寸", "勾配（寸）");
    h += "<h4>軒の出（桁芯から水平）</h4>" + rChips805("noki", [0, 300, 450, 600, 750, 900], "", "軒の出");
    if (S.roof !== "yose") h += "<h4>ケラバの出（妻側）</h4>" + rChips805("keraba", [0, 150, 300, 450, 600], "", "ケラバの出");
    h += "<h4>" + (S.floors === 2 ? "1階の天井高" : "天井高") + "</h4>" + rChips805("ch", CH, "", "天井高");
    if (S.floors === 2) h += "<h4>2階の天井高</h4>" + rChips805("ch2", CH, "", "2階の天井高");
    if (S.mode === "zo" && S.floors === 2){
      S.geya = S.geya || [];
      h += '<h4>下屋（1階の屋根）</h4><p class="r805hint">2階より外に出る1階部分の、片流れの屋根です</p>' + S.geya.map(function(g, i){
        return '<div class="r805card"><div class="r805cardh"><b>下屋 ' + (i + 1) + '</b><button type="button" data-gdel="' + i + '" aria-label="消す">×</button></div>' + '<div class="r805seg">' + ["U", "R", "D", "L"].map(function(sd){ return '<button type="button" data-gside="' + i + '" data-v="' + sd + '" aria-pressed="' + (g.side === sd) + '">' + SIDE_NM[sd] + "側</button>"; }).join("") + "</div>"
          + '<div class="r805fs"><button type="button" data-gf="' + i + '" data-k="d"><b>' + fmt(g.d) + '</b><small>出幅</small></button><button type="button" data-gf="' + i + '" data-k="len"><b>' + (g.len > 0 ? fmt(g.len) : "全長") + '</b><small>長さ</small></button><button type="button" data-gf="' + i + '" data-k="k"><b>' + fmt(g.k, 1) + "寸</b><small>勾配</small></button></div></div>"; }).join("")
        + '<button type="button" class="r805wide" data-gadd="1">＋ 下屋を足す</button>';
    }
    try { h += '<details class="r805det"' + (RF805._det ? " open" : "") + "><summary>詳しい設定（部材の寸法・間隔など）</summary>" + SETS.map(function(x){ return '<button type="button" class="r805set" data-set="' + x[0] + '"><span>' + x[1] + (x[2] ? "<small>" + String(x[2]).replace(/〇〇/g, fmt(S[x[0]])) + "</small>" : "") + "</span><b>" + fmt(S[x[0]]) + "</b></button>"; }).join("")
      + '<div class="r805sub">母屋・棟木の角</div>' + rSeg805("moya", [[90, "90角"], [105, "105角（標準）"]], S.moya) + '<div class="r805sub">小屋束の角</div>' + rSeg805("tsuka", [[90, "90角"], [105, "105角（標準）"]], S.tsuka)
      /* CAD-1210（翔伍 12/24「選択できるようにして。おすすめを標準にして」）：束が立たない母屋の納め方。屋根がゆるくて束の立たない母屋がある家だけ出す（古い③屋根・立体の小屋組の板と同じ名前・同じ記録 S.moyaOsame） */
      + (function(){ var I = null; try { I = typeof osameInfo1210 === "function" ? osameInfo1210() : null; } catch(e2){ I = null; } if (!I) return "";
          return '<div class="r805sub">' + OSAME_T1210 + "</div>" + rSeg805("moyaOsame", I.list, I.now) + I.pic + '<p class="r805hint">' + I.setsu + "</p>"; })()
      + "</details>"; } catch(e){}
    body.innerHTML = h; body.scrollTop = sc;
    var dt = body.querySelector(".r805det"); if (dt) dt.addEventListener("toggle", function(){ RF805._det = dt.open; });
  }
  function rAct805(e){
    var t = e.target && e.target.closest ? e.target.closest("button") : null; if (!t || !RF805 || !RF805.contains(t)) return;
    var d = t.dataset;
    if (d.back){ rClose805(); return; }
    if (d.shape){ var v = d.shape; rSet805(function(){ if (v === "iri"){ S.roof = "yose"; S.iri446 = true; S.riku412 = false; } else if (v === "riku"){ S.roof = "kata"; S.riku412 = true; S.iri446 = false; S.parapet = true; S.k = 0.5; S.roofW = "light"; } else { S.roof = v; S.riku412 = false; S.iri446 = false; } }); return; }
    if (d.ck){ var k = d.ck; if (d.cv === "other"){ openPad({ title: d.ct, unit: d.cu, value: S[k], done: function(n){ if (n !== null && n !== undefined && n !== "") rSet805(function(){ S[k] = +n; }); } }); } else rSet805(function(){ S[k] = +d.cv; }); return; }
    if (d.sk){ var sk = d.sk, sv = d.sv; rSet805(function(){
      if (sk === "parapet") S.parapet = sv === "1"; else if (sk === "high" || sk === "ridge" || sk === "moyaOsame") S[sk] = sv;
      else if (sk === "mwn") S.muneWin = Object.assign({ w: 1690 }, S.muneWin || {}, { n: +sv }); else if (sk === "mww") S.muneWin = Object.assign({ n: 1 }, S.muneWin || {}, { w: +sv });
      else S[sk] = +sv; }); return; }
    if (d.gdel){ rSet805(function(){ S.geya.splice(+d.gdel, 1); }); return; }
    if (d.gside){ rSet805(function(){ S.geya[+d.gside].side = d.v; }); return; }
    if (d.gadd){ rSet805(function(){ S.geya = S.geya || []; var used = S.geya.map(function(g){ return g.side; }); var sd = ["D", "R", "L", "U"].filter(function(x){ return used.indexOf(x) < 0; })[0] || "D"; S.geya.push({ side: sd, d: 1820, len: 0, k: 3 }); }); return; }
    if (d.gf){ var g = S.geya[+d.gf], gk = d.k; openPad({ title: { d: "下屋の出幅", len: "下屋の長さ（空で全長）", k: "下屋の勾配" }[gk], unit: gk === "k" ? "寸" : "mm", value: gk === "len" ? (g.len || "") : g[gk], done: function(n){ rSet805(function(){ if (gk === "len") g.len = n > 0 ? +n : 0; else if (n > 0) g[gk] = +n; }); } }); return; }
    if (d.set){ var x = SETS.filter(function(q){ return q[0] === d.set; })[0]; if (x) openPad({ title: x[1], value: S[x[0]], done: function(n){ if (n !== null && n >= 0) rSet805(function(){ S[x[0]] = +n; }); } }); return; }
  }
  window.roof805 = function(){
    if (!RF805){ RF805 = document.createElement("div"); RF805.id = "roof805"; RF805.innerHTML = '<div class="r805pv"></div><div class="r805body"></div><div class="m798foot"><button type="button" data-back="1">◀ 図面に戻る</button></div>'; RF805.addEventListener("click", rAct805); document.body.appendChild(RF805); }
    var pv = RF805.querySelector(".r805pv"), nav = document.getElementById("roofView556"), sec = document.getElementById("sec"), card = sec && sec.closest(".card"), res = document.getElementById("secRes");
    [nav, card, res].forEach(function(x){ if (x && x.parentNode !== pv) pv.appendChild(x); });   /* 断面・屋根伏図の絵は、今の部品をそのまま移して使う */
    var hb = 0; try { hb = Math.max(0, Math.round(document.querySelector("header.top").getBoundingClientRect().bottom)); } catch(e){}
    RF805.style.top = hb + "px"; RF805.style.display = "flex";
    try { drawSec(); } catch(e){} rDraw805();
  };
  /* ---------- CAD-806（古い画面からの完全移行）：完成図を新しい全画面に。立体は Fable の新しい立体（外から見る＝上から・中を歩く）、図面は図面集、材料の長さ・階段の発注図は今の表をそのまま移して出す ---------- */
  var KS806 = null;
  window.kansei806 = function(){
    var cust = false; try { cust = !!(window.SHARE722 && SHARE722.role() === "cust"); } catch(e){}
    if (!KS806){ KS806 = document.createElement("div"); KS806.id = "kansei806";
      KS806.innerHTML = '<div class="k806body"><h4>見る</h4><div class="m798tray m798g3 k806tiles"></div><div class="k806mat"><h4>材料の長さ</h4><div class="k806cut"></div><h4 class="k806sth">階段の発注図</h4><div class="k806pc"></div></div></div><div class="m798foot"><button type="button" data-k="back">◀ 図面に戻る</button></div>';
      KS806.addEventListener("click", function(e){ var t = e.target.closest && e.target.closest("[data-k]"); if (!t) return; var k = t.dataset.k;
        if (k === "back"){ KS806.style.display = "none"; return; }
        KS806.style.display = "none";
        try {
          if (k === "out"){ var r3 = window.RITTAI; if (r3) Promise.resolve(r3.open({})).then(function(){ try { r3.view("top"); } catch(x){} }); }
          else if (k === "in"){ if (window.RITTAI) RITTAI.open({}); }
          else if (k === "dz"){ if (window.FAB763) FAB763.openDz(); else if (typeof dzOpen411 === "function") dzOpen411(); }
          else if (k === "hone"){ if (window.IE968) IE968.open(); }   /* CAD-968：家の骨組み */
        } catch(x){ try { console.warn("[CAD-806]", x); } catch(y){} }
      }); document.body.appendChild(KS806); }
    var T = function(k, ic, nm, sub){ var u = ic798(ic); return '<button type="button" class="m798t" data-k="' + k + '">' + (u ? '<img alt="" src="' + u + '">' : "") + '<span class="tx"><b>' + nm + "</b><small>" + sub + "</small></span></button>"; };
    KS806.querySelector(".k806tiles").innerHTML = T("out", "iso", "外から見る", "立体・回して見る") + T("in", "iriguchi", "中を歩く", "家の中に入る") + ((!cust && typeof dzOpen411 === "function") ? T("dz", "plan", "図面集", "平面・立面・伏図") : "") + ((!cust && window.IE968) ? T("hone", "iso", "骨組み", "床・壁・天井の下地") : "");
    var mat = KS806.querySelector(".k806mat"); mat.style.display = cust ? "none" : "";
    if (!cust){
      var cb = document.getElementById("cutBox368"), pb = document.getElementById("pcBox377"), cs = KS806.querySelector(".k806cut"), ps = KS806.querySelector(".k806pc");
      if (cb && cb.parentNode !== cs) cs.appendChild(cb); if (pb && pb.parentNode !== ps) ps.appendChild(pb);   /* 今の表の部品をそのまま移して使う */
      try { HB.__cut368.render(); } catch(e){}
      var hasSt = false; try { hasSt = (S.things || []).some(function(t){ return t && /stair|kaidan|階段/.test(String(t.kind || t.k || "")); }) || (S.stairs && S.stairs.length > 0); } catch(e){}
      try { HB.__pc377.render(); } catch(e){}
      var txt = ps.textContent || ""; var show = hasSt || /階段\s*1/.test(txt);
      KS806.querySelector(".k806sth").style.display = show ? "" : "none"; ps.style.display = show ? "" : "none";
    }
    var hb = 0; try { hb = Math.max(0, Math.round(document.querySelector("header.top").getBoundingClientRect().bottom)); } catch(e){}
    KS806.style.top = hb + "px"; KS806.style.display = "flex"; KS806.querySelector(".k806body").scrollTop = 0;
  };
  /* ---------- CAD-807（古い画面からの完全移行）：単価表を新しい全画面に ----------
     ・上に「仮の値段」のお知らせ（翔伍の決まり：常に一番上）と検索。［材料］［掛率］［工事の手間］で切り替え
     ・中身（材料の行・掛率・手間の行と、直す画面）は今の部品（#priceList・#kakeList379・#workList・#itemAdd）をそのまま移して使う。有料版の鍵（見るだけ）もそのまま効く
     ・開く道は今まで通り #priceBtn（有料版の案内→見るだけ も含む）。古い単価表（#stP）が出た瞬間に、この画面に切り替える */
  var PR807 = null, prTab807 = "mat";
  function prFilter807(){
    if (!PR807) return; var q = (PR807.querySelector(".p807q").value || "").trim().toLowerCase();
    PR807.querySelectorAll(".p807pane .prow, .p807pane #workList .set").forEach(function(b){ b.style.display = !q || (b.textContent || "").toLowerCase().indexOf(q) >= 0 ? "" : "none"; });
    PR807.querySelectorAll(".p807pane .pgrp").forEach(function(g){ var n = g.nextElementSibling, any = false; while (n && !n.classList.contains("pgrp")){ if (n.style.display !== "none") any = true; n = n.nextElementSibling; } g.style.display = any ? "" : "none"; });
  }
  function prTabSet807(t){ prTab807 = t; PR807.querySelectorAll("[data-pt]").forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset.pt === t)); }); PR807.querySelectorAll(".p807pane").forEach(function(p){ p.style.display = p.dataset.pane === t ? "" : "none"; }); PR807.querySelector(".p807body").scrollTop = 0; }
  function note873(){   /* CAD-873：お知らせは今の状態（自分の単価が何件・仮が何件）と［仮だけ見る］ */
    var nb = PR807 && PR807.querySelector(".p807note"); if (!nb) return;
    var my = 0, kr = 0; try { PR.items.forEach(function(it){ if (it.kari) kr++; else if (it.my) my++; }); WORK.forEach(function(w){ if (!PR.work[w[0]]) kr++; else if (PR.myw && PR.myw[w[0]]) my++; }); } catch(e){}
    nb.innerHTML = '<b style="font-size:15px">単価はここで変えます</b><br>自分の単価：' + my + '件　／　<span class="kari">仮</span>（相場の目安）：' + kr + '件<br><span style="font-size:12px">行を押すと変えられます。木材は「立米単価」を入れると1本の値段を自動で出します。</span><div style="margin-top:6px"><button type="button" class="kr873" aria-pressed="' + (PR807.classList.contains("kari873") ? "true" : "false") + '">仮だけ見る</button></div>';
    nb.querySelector(".kr873").onclick = function(e){ e.stopPropagation(); PR807.classList.toggle("kari873"); note873(); };
  }
  window.price807 = function(){
    if (!PR807){ PR807 = document.createElement("div"); PR807.id = "price807";
      PR807.innerHTML = '<div class="p807top"><div class="p807note">このアプリの単価は、すべて仮の値段です。ネットで調べた全国の相場をもとにした目安で、正確な値段ではありません。ご自分の単価に変えてお使いください。</div>'
        + '<input class="p807q" type="search" placeholder="さがす（例：杉・フローリング・大工）" enterkeyhint="search"><div class="p807seg"><button type="button" data-pt="mat">材料</button><button type="button" data-pt="kake">掛率（定価×掛率）</button><button type="button" data-pt="work">工事の手間</button></div></div>'
        + '<div class="p807body"><div class="p807pane" data-pane="mat"></div><div class="p807pane" data-pane="kake"></div><div class="p807pane" data-pane="work"></div></div><div class="m798foot"><button type="button" data-pb="1">◀ 図面に戻る</button></div>';
      PR807.addEventListener("click", function(e){ var t = e.target.closest && e.target.closest("button"); if (!t) return; if (t.dataset.pt) prTabSet807(t.dataset.pt); else if (t.dataset.pb) PR807.style.display = "none"; });
      PR807.querySelector(".p807q").addEventListener("input", prFilter807);
      document.body.appendChild(PR807);
      try { new MutationObserver(function(){ prFilter807(); }).observe(PR807.querySelector(".p807body"), { childList: true, subtree: true }); } catch(e){}
    }
    var P = function(k){ return PR807.querySelector('[data-pane="' + k + '"]'); };
    [["mat", "priceList"], ["mat", "itemAdd"], ["kake", "kakeList379"], ["work", "workList"]].forEach(function(x){ var el = document.getElementById(x[1]); if (el && el.parentNode !== P(x[0])) P(x[0]).appendChild(el); });
    try { drawPrice(); } catch(e){}
    var hb = 0; try { hb = Math.max(0, Math.round(document.querySelector("header.top").getBoundingClientRect().bottom)); } catch(e){}
    try { note873(); } catch(e){}
    PR807.style.top = hb + "px"; PR807.style.display = "flex"; prTabSet807(prTab807); prFilter807();
  };
  (function(){   /* 古い単価表が出た瞬間に、新しい単価表へ（新しい図面の時） */
    var st = document.getElementById("stP"); if (!st || !window.MutationObserver) return;
    new MutationObserver(function(){ if (st.hidden || !on()) return; st.hidden = true; try { if (typeof step !== "undefined") document.getElementById("st" + step) && (document.getElementById("st" + step).hidden = false); } catch(e){} try { if (!zo()) ZUMEN.open(); } catch(e){} showBack(false); window.price807(); }).observe(st, { attributes: true, attributeFilter: ["hidden"] });
  })();
  window.turnNorth799 = function(){ try { S.north = (northDeg() + 90) % 360; save(); } catch(e){ return; } try { ZUMEN.redraw(); } catch(e){} var w = ["北", "東", "南", "西"][Math.round(northDeg() / 90) % 4]; try { toast("北を回しました（図面の上＝" + w + "）"); } catch(e){} };   /* CAD-799：新しい図面の北の印を押した時 */
  window.HUB720 = { v: 1, menu: menu, toOld: toOld, oldMitsu: function(){ toOld.raw = true; toOld(5); }, openPlan: openPlan, boot: boot };
})();
