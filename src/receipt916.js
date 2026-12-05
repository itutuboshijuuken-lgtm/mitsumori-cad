// @block receipt916
/* CAD-916（Opus 12/05）：レシートから値段を入れる
   翔伍さん「お客さんのAIにレシート読み込ませて貼り付けたら自動入力はできる？」→「やって！」
   流れ：［AIへのお願い文をコピー］→ 自分のAIにレシートの写真と貼る → 返ってきた字を［貼り付け］→ 一覧で確かめて［この値段で入れる］
   ・サーバーは使わない（読み取りはお客さんのAI。アプリは字を読んで単価表と合わせるだけ。ネットなしでも動く）
   ・勝手に単価を変えない。一覧で1行ずつ「入れる／入れない」を選ばせる。前の値段は覚えておき［前回のレシートを取り消す］で戻せる
   ・iPhoneの「写真の文字をコピー」で写した字（AIを通さない）もできるだけ読む（その時は税込とみなす）
   ※ この部材は src/receipt916.js が元。index.html は tools/build.py でつないだ物（ここを直したら build.py を回す） */
(function(){
  var KEY = "gosei-receipt916";
  var PROMPT = [
    "このレシート（または納品書）の写真から、買った物を読み取ってください。",
    "次の形だけで返してください（説明や前置きは書かない）：",
    "店:店の名前（支店名まで）",
    "日付:YYYY-MM-DD",
    "品名,数量,1個あたりの税抜の値段",
    "",
    "決まり：",
    "・1行に1品。値段の数字にカンマや円は付けない",
    "・税込の値段しか書いていない時は 1.1 で割って、小数は四捨五入",
    "・値引きがある時は、値引き後の1個あたりの値段",
    "・寸法（厚み mm・大きさ 3×6 など）は品名に残す",
    "・袋代・ポイント・合計・小計・税の行は書かない",
    "例：",
    "店:ナフコ宇部店",
    "日付:2026-12-05",
    "石膏ボード 12.5mm 3×6,10,771",
    "針葉樹合板 12mm 910×1820,5,1618"
  ].join("\n");

  function $$(id){ return document.getElementById(id); }
  function E(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function F(v){ try { return fmt(v); } catch(e){ return String(Math.round(v)); } }
  function today(){ var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function mem(){ try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch(e){ return {}; } }
  function setMem(m){ try { localStorage.setItem(KEY, JSON.stringify(m)); } catch(e){} }
  function norm(s){ s = String(s || ""); try { s = s.normalize("NFKC"); } catch(e){} return s.toLowerCase().replace(/[\s　・\-_/（）()［］\[\]]/g, "").replace(/[×＊*]/g, "x"); }
  function thick(s){ var m = norm(s).match(/(?:t|厚)?(\d{1,2}(?:\.\d)?)mm/); return m ? +m[1] : 0; }

  /* ---- 字を読む：AIの形（店:・日付:・品名,数,値段）と、写真の文字をそのまま写した形 ---- */
  function parse(txt){
    var out = {shop: "", date: "", rows: [], fmtAI: false};
    String(txt || "").split(/\r?\n/).forEach(function(line){
      var L = line.trim(); try { L = L.normalize("NFKC"); } catch(e){}
      if (!L) return;
      var m;
      if ((m = L.match(/^店\s*[:：]\s*(.+)$/))){ out.shop = m[1].trim(); out.fmtAI = true; return; }
      if ((m = L.match(/^日付\s*[:：]\s*(\d{4})[-\/年.](\d{1,2})[-\/月.](\d{1,2})/))){ out.date = m[1] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[3]).slice(-2); out.fmtAI = true; return; }
      if (/合計|小計|お釣|おつり|お預|預り|税|ポイント|現金|クレジット|領収|レジ袋|釣銭|対象|値引計/.test(L)) return;
      if ((m = L.match(/^(.+?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d[\d,]*)\s*$/))){
        out.rows.push({name: m[1].trim(), qty: +m[2] || 1, price: +m[3].replace(/,/g, ""), tax: false}); out.fmtAI = true; return; }
      /* 写した字：「品名 … ¥1,234」「品名 2個 ×848 1,696」など。行の最後の金額を取る */
      if ((m = L.match(/^(.*?[^\d\s¥￥,.]{2,}.*?)\s*(?:(\d+)\s*(?:個|枚|本|点|コ)?\s*[x×@＠]\s*[¥￥]?\s*(\d[\d,]*)\s*)?[¥￥]?\s*(\d[\d,]{1,})\s*円?\s*[※*軽]?$/))){
        var name = m[1].replace(/[¥￥]\s*$/, "").trim(), q = +m[2] || 1, unit = m[3] ? +m[3].replace(/,/g, "") : +m[4].replace(/,/g, "") / q;
        if (name.length >= 2 && unit >= 10) out.rows.push({name: name, qty: q, price: Math.round(unit), tax: true});
      }
    });
    if (!out.fmtAI) out.rows.forEach(function(r){ r.tax = true; });
    return out;
  }

  /* ---- 単価表の材料と合わせる（字の重なり＋種類＋厚み） ---- */
  var KIND = [
    [/強化(石膏|せっこう)|強化pb/, "強化石膏ボード"], [/石膏|せっこう|ぷらすたー|^pb|pb\d/, "石膏ボード"],
    [/合板|こんぱね|コンパネ|osb|ラーチ|針葉樹/, "構造用合板"], [/ビス|ねじ|スクリュー|スレッド/, "ビス"], [/釘|くぎ/, "釘"],
    [/鋼製束|床束|プラ束/, "鋼製束"], [/ピン/, "断熱受けピン"]
  ];
  function kind(s){ var n = norm(s); for (var i = 0; i < KIND.length; i++) if (KIND[i][0].test(n)) return KIND[i][1]; return ""; }
  function bi(s){ var n = norm(s), a = {}; for (var i = 0; i < n.length - 1; i++) a[n.substr(i, 2)] = 1; return a; }
  function sim(a, b){ var A = bi(a), B = bi(b), k, inter = 0, na = 0, nb = 0; for (k in A){ na++; if (B[k]) inter++; } for (k in B) nb++; return na + nb ? 2 * inter / (na + nb) : 0; }
  function cands(r){
    var kd = kind(r.name), t = thick(r.name), list = [];
    (PR.items || []).forEach(function(it, i){
      if (it.cat === "カタログ" || it.cat === "mae") return;
      var s = sim(r.name, it.name);
      if (kd && it.cat === kd) s += 0.35; else if (kd && it.cat && kind(it.name) && kind(it.name) !== kd) s -= 0.3;
      var ti = it.t || thick(it.name);
      if (t && ti){ s += Math.abs(ti - t) < 0.6 ? 0.3 : -0.4; }
      if (s > 0.2) list.push({i: i, s: s});
    });
    list.sort(function(a, b){ return b.s - a.s; });
    return list.slice(0, 4);
  }

  /* ---- 画面 ---- */
  var box, st = null;
  function css(){
    if ($$("rcCss916")) return;
    var c = document.createElement("style"); c.id = "rcCss916";
    c.textContent = "#rc916{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.35);display:none;align-items:flex-end;justify-content:center}"
      + "#rc916 .pn{background:#fff;color:#111;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:16px 16px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom))}"
      + "#rc916 h3{margin:0 0 6px;font-size:17px}#rc916 p{margin:4px 0;font-size:13px;color:#555}"
      + "#rc916 .st{display:flex;gap:6px;align-items:flex-start;margin:10px 0 4px;font-size:14px;font-weight:600}#rc916 .st b{flex:0 0 22px;height:22px;border-radius:11px;background:#111;color:#fff;text-align:center;line-height:22px;font-size:12px}"
      + "#rc916 button{font:inherit}#rc916 .bt{border:1px solid #ccc;background:#fff;border-radius:10px;padding:10px 12px;font-size:15px}#rc916 .pri{background:#111;color:#fff;border-color:#111}"
      + "#rc916 textarea{width:100%;box-sizing:border-box;min-height:110px;border:1px solid #ccc;border-radius:10px;padding:8px;font-size:14px}"
      + "#rc916 input[type=text],#rc916 input[type=date]{border:1px solid #ccc;border-radius:8px;padding:6px 8px;font-size:14px}"
      + "#rc916 .rr9{display:block;border:1px solid #e3e3e3;border-radius:10px;padding:8px;margin:6px 0;font-size:14px}#rc916 .rr9.off{opacity:.45}"
      + "#rc916 .rr9 select{width:100%;margin-top:4px;font-size:14px;padding:5px;border:1px solid #ccc;border-radius:8px;background:#fff}"
      + "#rc916 .rp9{display:flex;justify-content:space-between;gap:8px;margin-top:4px;font-size:13px}#rc916 .up{color:#c0392b}#rc916 .dn{color:#1e7e34}"
      + "#rc916 .ft{display:flex;gap:8px;margin-top:10px}#rc916 .ft .bt{flex:1}#rc916 .msg{font-size:13px;color:#c0392b;margin-top:4px}";
    document.head.appendChild(c);
  }
  function open(){
    css();
    if (!box){ box = document.createElement("div"); box.id = "rc916"; document.body.appendChild(box);
      box.addEventListener("click", function(e){ if (e.target === box) close(); }); }
    st = null; drawA(); box.style.display = "flex";
  }
  function close(){ if (box) box.style.display = "none"; }

  function drawA(msg){
    var m = mem();
    box.innerHTML = '<div class="pn"><h3>🧾 レシートから値段を入れる</h3>'
      + '<p>自分のAI（ChatGPT・Claude など）にレシートを読ませて、返ってきた字を貼るだけです。</p>'
      + '<div class="st"><b>1</b><span>お願い文をコピーして、AIにレシートの写真と一緒に送る</span></div>'
      + '<button class="bt" id="rcCopy" type="button" style="width:100%">📋 AIへのお願い文をコピー</button>'
      + '<div class="st"><b>2</b><span>AIの返事をコピーして、ここに貼る</span></div>'
      + '<textarea id="rcTx" placeholder="店:ナフコ宇部店&#10;日付:2026-12-05&#10;石膏ボード 12.5mm 3×6,10,771"></textarea>'
      + '<button class="bt" id="rcPaste" type="button" style="width:100%;margin-top:6px">📥 貼り付け</button>'
      + (msg ? '<div class="msg">' + E(msg) + '</div>' : '')
      + '<p style="margin-top:8px">iPhoneの写真の文字をそのままコピーした物でも読めます（その時は税込として計算します）。</p>'
      + '<div class="ft"><button class="bt" id="rcX" type="button">とじる</button><button class="bt pri" id="rcGo" type="button">読み取る</button></div>'
      + (m.last ? '<button class="bt" id="rcUndo" type="button" style="width:100%;margin-top:8px">↩ 前回のレシート（' + E(m.last.shop || "") + ' ' + E(m.last.date || "") + '）を取り消す</button>' : '')
      + '</div>';
    $$("rcCopy").onclick = function(){ copy(PROMPT, $$("rcCopy")); };
    $$("rcPaste").onclick = function(){
      if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(function(t){ $$("rcTx").value = t; go(); }, function(){ $$("rcTx").focus(); });
      else $$("rcTx").focus();
    };
    $$("rcX").onclick = close; $$("rcGo").onclick = go;
    if ($$("rcUndo")) $$("rcUndo").onclick = undo;
  }
  function copy(t, b){
    var ok = function(){ var o = b.textContent; b.textContent = "✓ コピーしました。AIに貼ってください"; setTimeout(function(){ b.textContent = o; }, 2200); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function(){ fb(); });
    else fb();
    function fb(){ var a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); ok(); } catch(e){} a.remove(); }
  }
  function go(){
    var P = parse($$("rcTx").value), m = mem();
    if (!P.rows.length) return drawA("読み取れる行がありませんでした。AIの返事をそのまま貼ってください。");
    st = {shop: P.shop || m.shop || "", date: P.date || today(), tax: !P.fmtAI, rows: P.rows.map(function(r){
      var c = cands(r), best = c.length && c[0].s >= 0.55 ? c[0].i : -1;
      return {r: r, c: c, pick: best, on: true};
    })};
    drawB();
  }
  function unitOf(x){ var p = x.r.price; if (st.tax) p = Math.round(p / 1.1); return p; }
  function drawB(msg){
    var h = '<div class="pn"><h3>この値段で入れますか？</h3>'
      + '<p>AIは読み間違える事があります。違う所は直してから入れてください。</p>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0"><input type="text" id="rcShop" placeholder="店の名前" value="' + E(st.shop) + '" style="flex:1;min-width:140px">'
      + '<input type="date" id="rcDate" value="' + E(st.date) + '"></div>'
      + '<label style="font-size:13px"><input type="checkbox" id="rcTax"' + (st.tax ? " checked" : "") + '> レシートの値段は税込（÷1.1 して入れる）</label>';
    st.rows.forEach(function(x, k){
      var u = unitOf(x), cur = x.pick >= 0 ? PR.items[x.pick] : null, cu = cur ? Math.round((cur.price || 0) / (cur.qty || 1)) : 0;
      var opt = x.c.map(function(c){ var it = PR.items[c.i]; return '<option value="' + c.i + '"' + (c.i === x.pick ? " selected" : "") + '>' + E(it.name) + '（今 ' + F(Math.round((it.price || 0) / (it.qty || 1))) + '円）</option>'; }).join("");
      h += '<div class="rr9' + (x.on ? "" : " off") + '"><label style="display:flex;gap:6px;align-items:flex-start"><input type="checkbox" data-on="' + k + '"' + (x.on ? " checked" : "") + '><span><b>' + E(x.r.name) + '</b>　' + E(x.r.qty) + '個</span></label>'
        + '<select data-pk="' + k + '">' + opt + '<option value="-1"' + (x.pick < 0 ? " selected" : "") + '>＋ 新しい材料として入れる</option></select>'
        + '<div class="rp9"><span>' + (cur ? '今 ' + F(cu) + '円 → ' : '新しく ') + '<b>' + F(u) + '円</b>／' + E(cur ? (cur.unit || "個") : "個") + '</span>'
        + (cur && cu ? '<span class="' + (u > cu ? "up" : "dn") + '">' + (u > cu ? "+" : "") + F(u - cu) + '円</span>' : '') + '</div></div>';
    });
    h += (msg ? '<div class="msg">' + E(msg) + '</div>' : '')
      + '<div class="ft"><button class="bt" id="rcBack" type="button">もどる</button><button class="bt pri" id="rcOk" type="button">この値段で入れる</button></div></div>';
    box.innerHTML = h;
    var keep = function(){ st.shop = $$("rcShop").value.trim(); st.date = $$("rcDate").value || st.date; };
    box.querySelectorAll("[data-on]").forEach(function(b){ b.onchange = function(){ keep(); st.rows[+b.dataset.on].on = b.checked; drawB(); }; });
    box.querySelectorAll("[data-pk]").forEach(function(s){ s.onchange = function(){ keep(); st.rows[+s.dataset.pk].pick = +s.value; drawB(); }; });
    $$("rcTax").onchange = function(){ keep(); st.tax = $$("rcTax").checked; drawB(); };
    $$("rcBack").onclick = function(){ drawA(); };
    $$("rcOk").onclick = function(){ keep(); apply(); };
  }
  function apply(){
    var on = st.rows.filter(function(x){ return x.on; });
    if (!on.length) return drawB("入れる行を1つ以上えらんでください。");
    var src = (st.shop || "レシート") + "・" + st.date, undoL = [], used = {};
    on.forEach(function(x){
      var u = unitOf(x);
      if (x.pick >= 0 && !used[x.pick]){
        var it = PR.items[x.pick]; used[x.pick] = 1;
        undoL.push({name: it.name, price: it.price, my: it.my, kari: it.kari, rc: it.rc916});
        it.price = u * (it.qty || 1); it.my = 1; delete it.kari; it.rc916 = src;
      } else if (x.pick < 0){
        var n = {name: x.r.name, cat: kind(x.r.name) || "材料", sp: "", t: thick(x.r.name), w: 0, len: 0, unit: "個", qty: 1, price: u, my: 1, rc916: src};
        PR.items.push(n); undoL.push({name: n.name, add: 1});
      }
    });
    var m = mem(); m.shop = st.shop; m.last = {shop: st.shop, date: st.date, list: undoL}; setMem(m);
    try { saveP(); } catch(e){}
    try { drawPrice(); } catch(e){}
    box.innerHTML = '<div class="pn"><h3>✓ ' + undoL.length + '件の値段を入れました</h3><p>' + E(src) + '</p><p>単価表の各行に「' + E(src) + '」と出ます。違っていたら［前回のレシートを取り消す］で戻せます。</p>'
      + '<div class="ft"><button class="bt pri" id="rcEnd" type="button">とじる</button></div></div>';
    $$("rcEnd").onclick = close;
  }
  function undo(){
    var m = mem(); if (!m.last) return;
    m.last.list.forEach(function(u){
      var i = -1; (PR.items || []).forEach(function(it, k){ if (i < 0 && it.name === u.name && it.rc916) i = k; });
      if (i < 0) return;
      if (u.add){ PR.items.splice(i, 1); return; }
      var it = PR.items[i]; it.price = u.price; if (u.my) it.my = u.my; else delete it.my; if (u.kari) it.kari = u.kari; if (u.rc) it.rc916 = u.rc; else delete it.rc916;
    });
    delete m.last; setMem(m);
    try { saveP(); } catch(e){}
    try { drawPrice(); } catch(e){}
    drawA("前回のレシートの値段を取り消しました。");
  }

  /* 単価表の上にボタンを置く。単価表の行に「どこで買った値段か」を小さく出す */
  function mount(){
    var pl = $$("priceList"); if (!pl || $$("rcBtn916")) return;
    var b = document.createElement("button"); b.id = "rcBtn916"; b.type = "button"; b.className = "btn"; b.style.cssText = "width:100%;margin:6px 0";
    b.textContent = "🧾 レシートから値段を入れる"; b.onclick = open;
    pl.parentNode.insertBefore(b, pl);
  }
  function tag(){
    var pl = $$("priceList"); if (!pl) return;
    pl.querySelectorAll("[data-it]").forEach(function(row){
      var it = PR.items[+row.dataset.it]; if (!it || !it.rc916 || row.querySelector(".rc916")) return;
      var s = document.createElement("small"); s.className = "rc916"; s.style.cssText = "display:block;color:#1e7e34"; s.textContent = "🧾 " + it.rc916;
      (row.querySelector("span") || row).appendChild(s);
    });
  }
  try {
    if (typeof drawPrice === "function"){ var _dp = drawPrice; drawPrice = function(){ var r = _dp.apply(this, arguments); try { mount(); tag(); } catch(e){} return r; }; }
  } catch(e){}
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
  window.RECEIPT916 = {open: open, parse: parse, cands: cands, prompt: PROMPT};
})();
