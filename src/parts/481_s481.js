
/* ---------- CAD-828：壁・天井のカタログ（じゅうちゃんの枝 data/catalog：クロス・羽目板・腰壁パネル・内装タイル・エコカラット・天井材）。
   アプリには入れず、［選ぶ］を押した時に枝から読む（アプリは重くならない）。選んだ物は S.wcat827（部屋の中の1点＋壁 w／天井 c の商品・色・大きさ）に記録。
   立体の壁・天井は、その商品の色（クロスは色を選ぶ）。見積はまだ今まで通り ---------- */
(function(){
  "use strict";
  var MKN = window.MKJ1212 || {};   /* CAD-1212：名前の正本は 248 */
  var TX = { "クロス": "cloth", "羽目板": "wtPanel", "腰壁パネル": "wtPanel", "内装タイル": "wtStone", "エコカラット": "wtRelief", "天井材": "cloth" };   /* CAD-836：写真調の柄 */
  var idx = null, files = {};
  function base(){ return window.CAT705_BASE || "data/catalog/"; }
  function get(u){ return fetch(u, { cache: "no-cache" }).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function loadIdx(){ return idx ? Promise.resolve(idx) : get(base() + "index.json").then(function(j){ idx = Array.isArray(j) ? j : []; return idx; }); }
  function size(r){ if (r.size) return String(r.size); if (r.sizeW && r.sizeH) return r.sizeW + "×" + r.sizeH + (r.thickness ? "×" + r.thickness : "") + "mm"; if (r.sizeMeji) return String(r.sizeMeji); if (r.width) return "幅 " + r.width; return ""; }
  /* CAD-1212：㎡あたりの定価の出し方（正本）。㎡の値段 → 1枚の値段×1㎡の枚数 → 1梱（ケース）の値段÷1梱の面積。
     出せない物（幅10cmの帯・巾木・額縁・接着剤・1式のセット）は 0 ＝ 壁や天井の面には選ばせない。
     前は「色さえあれば選べる」だったので、1,332品のうち138品が、選ぶと材料0円で見積に入っていた（12/24 の点検。綾羅木も4行が0円） */
  function m2p1212(r){
    var t = +r.teika || 0, u = String(r.unit || ""), a = parseFloat(r.atari), as = String(r.atari == null ? "" : r.atari) + String(r.atariUnit || "");
    if (r.perUnit === "㎡" && +r.perPrice > 0) return +r.perPrice;
    if (!(t > 0)) return 0;
    if (/^㎡/.test(u)) return t;
    if (a > 0 && /(枚|シート)\/㎡/.test(as) && /^(枚|シート)/.test(u)) return Math.round(t * a);
    if (a > 0 && as.indexOf("/") < 0 && /^(梱|ケース|箱)/.test(u)) return Math.round(t / a);
    return 0;
  }
  var OYA1212 = /寒冷紗|下地|接着剤/;   /* ㎡の値段はあるが、仕上げではない物 */
  function rows(group){
    return loadIdx().then(function(I){
      var E = I.filter(function(e){ return e.group === group; });
      return Promise.all(E.map(function(e){ return files[e.file] ? Promise.resolve(files[e.file]) : get(base() + e.file).then(function(d){ return (files[e.file] = d); }).catch(function(){ return null; }); })).then(function(D){
        var out = [];
        D.forEach(function(d, i){ if (!d){ var mm = MKN[String(E[i].maker).toLowerCase()] || E[i].maker; (out.miss = out.miss || {})[mkJ1212(mm)] = 1; return; } var e = E[i],   /* CAD-1213：読めなかったメーカー（電波が弱い時など）を覚えておく */ mk = MKN[String(e.maker).toLowerCase()] || e.maker, SN = {};
          try { (Array.isArray(d.pick) ? d.pick : []).forEach(function(pk){ (pk && Array.isArray(pk.values) ? pk.values : []).forEach(function(v){ if (v && v.id && v.name) SN[v.id] = v.name; }); }); } catch(x){}   /* CAD-832：シリーズの英字の名前（deepbasalt）を日本語（ディープバサルト）に */
          (d.base || []).forEach(function(r){ if (!r || typeof r !== "object") return;
          var nm = r.name || [SN[r.series] || r.series, r.shape, r.rank ? "ランク" + r.rank : "", r.kind === "general" ? "一般壁紙" : ""].filter(Boolean).join(" ");
          var tx = TX[group] || "cloth"; if (group === "天井材" && /羽目|ウッド|木/.test(nm)) tx = "wtPanel"; if (group === "内装タイル" && /モザイク|25mm|角ネット|ネット張|小口/.test(nm + " " + (r.shape || ""))) tx = "wtMosaic";
          var part = /小端|役物|コーナー|見切|入隅|出隅|ジョイナー|笠木|部材|端部|廻り縁/.test(nm + " " + (r.shape || "")) && !(r.perUnit === "㎡" && r.perPrice > 0);   /* 角・端の部材は、壁の面には選ばせない */
          if (part) return;
          var m2 = m2p1212(r); if (!m2 || r.part || OYA1212.test(nm)) return;   /* CAD-1212：㎡の値段が出ない物・それだけでは貼らない部材（part）は、面には選ばせない */
          out.push({ g: group, maker: mk, ser: e.seriesName || d.series || "", name: nm, hb: r.hinban || "", price: m2, unit: "㎡", hex: /^#[0-9a-f]{6}$/i.test(r.colHex || "") ? r.colHex.toLowerCase() : "", size: size(r), col: r.color || "", tx: tx }); }); });
        return out;
      });
    });
  }
  /* CAD-1212：前に選んで現場に保存してある、㎡の値段が無い品（見積で0円になっていた物）の直し。
     同じメーカー・同じ品番の値段がカタログにあればそれ。無ければ、クロスは「そのメーカーの普通のクロス」、ほかは「同じメーカーの同じ種類の真ん中の値段」を仮で入れる。
     返す物：{p:㎡の定価, kari:仮か, msg:なぜその値段か}。カタログを読み終わる前は {wait:true}（読めたら見積を描き直す） */
  var HOS1212 = {}, ASK1212 = {};
  function drawEst1212(){ var m = document.getElementById("mat"); if (m && m.offsetParent && typeof drawEst === "function") drawEst(); if (window.EST721 && EST721.saiga) EST721.saiga(); }
  function hosei1212(it){
    if (!it || !it.g || !TX[it.g]) return { p: 0 };
    var L = HOS1212[it.g], g = it.g, mis = L && L.miss && L.miss[mkJ1212(it.maker)];   /* CAD-1213：そのメーカーのファイルだけ読めていない時は、よその品の真ん中の値段で「仮」にせず、読み直す */
    if (!L || mis){
      if (!ASK1212[g]){ ASK1212[g] = "yomi";
        rows(g).then(function(R){ if (!R.length) throw 0; HOS1212[g] = R; ASK1212[g] = R.miss ? "ng" : "ok"; if (R.miss) setTimeout(function(){ if (ASK1212[g] === "ng"){ ASK1212[g] = ""; try { drawEst1212(); } catch(e){} } }, 15000); try { drawEst1212(); } catch(e){} })["catch"](function(){ if (HOS1212[g]) return; ASK1212[g] = "ng"; setTimeout(function(){ if (ASK1212[g] === "ng") ASK1212[g] = ""; }, 15000); }); }
      return { p: 0, wait: ASK1212[g] === "yomi" || !!mis };
    }
    var mkI = mkJ1212(it.maker), A = L.filter(function(t){ return t.maker === mkI; }), hb = String(it.hb || ""), h = hb && A.filter(function(t){ return t.hb === hb; })[0] || hb && A.filter(function(t){ return String(t.hb).split(/[・／,、]/).indexOf(hb) >= 0; })[0];
    if (h) return { p: h.price };
    var P = (A.length ? A : L).filter(function(t){ return it.g !== "クロス" || /一般/.test(t.name); }).map(function(t){ return t.price; }).sort(function(a, b){ return a - b; });
    if (!P.length) return { p: 0 };
    return it.g === "クロス" ? { p: P[0], kari: true, msg: (hb ? "品番 " + hb + " は" : "この品は") + "面に貼るクロスではない（帯など）ので、普通のクロスの値段で仮に入れています。選び直してください" }
      : { p: P[P.length >> 1], kari: true, msg: "この品は㎡の値段がカタログに無いので、" + (A.length ? it.maker + "の" : "") + it.g + "の真ん中の値段で仮に入れています。選び直してください" };
  }
  /* クロスは品番ごとの色が無いので、よく使う色から選ぶ */
  var PAL = [["ホワイト", "#f4f2ed"], ["オフホワイト", "#eee8db"], ["ベージュ", "#e4d9c6"], ["ライトグレー", "#d8d8d4"], ["グレー", "#a7a8a5"], ["チャコール", "#5b5a57"], ["ブルーグレー", "#9aa6ae"], ["グリーン", "#a7b49b"], ["ピンクベージュ", "#e6d1c5"], ["木目調（明るい）", "#cfae84"], ["木目調（濃い）", "#7a5a43"]];
  /* CAD-1212：壁・天井の商品も、階ごとに持つ（FLOOR_KEYS）。前は家に1つで、1階のLDKの天井に選んだ品が、2階の同じ場所の部屋（洋室）の天井にも付き、リフォームの見積では2回数えていた。
     前の保存は、その点が部屋になっている階へ分ける。両方の階で部屋になっている時は、カタログのアクセントがある階（無ければ1階） */
  try { if (typeof FLOOR_KEYS !== "undefined" && FLOOR_KEYS.indexOf("wcat827") < 0) FLOOR_KEYS.push("wcat827"); } catch(e){}
  function kaiwake1212(){
    try {
      if (S.wcKai1212) return; S.wcKai1212 = 1;
      var L = Array.isArray(S.wcat827) ? S.wcat827 : []; if (!L.length || !Array.isArray(S.fl) || S.fl.length < 2) return;
      if (S.fl.some(function(f, i){ return i !== S.fi && f && f.snap && Array.isArray(f.snap.wcat827) && f.snap.wcat827.length; })) return;   /* もう階ごとに分かれている */
      var cat = function(X){ return (X || []).filter(function(q){ return q && q.k === "accent" && q.cat; }).length; };
      var n2 = Math.min(2, S.fl.length), A = []; for (var i = 0; i < n2; i++) A[i] = cat(i === S.fi ? S.fx : S.fl[i] && S.fl[i].snap && S.fl[i].snap.fx);
      var main = A[1] > A[0] ? 1 : 0, by = []; L.forEach(function(o){
        var on = []; for (var i = 0; i < n2; i++) on[i] = !!withFloor416(i + 1, function(){ try { return roomAt(o.x, o.y); } catch(e){ return null; } });
        var to = on[main] ? main : on[1 - main] ? 1 - main : main; (by[to] = by[to] || []).push(o); });
      S.fl.forEach(function(f, i){ if (i === S.fi) S.wcat827 = by[i] || []; else if (f && f.snap) f.snap.wcat827 = by[i] || []; });
    } catch(e){ console.warn("CAD-1212 階分け", e); }
  }
  kaiwake1212(); window.wcKaiwake1212 = kaiwake1212;   /* 今開いている現場。現場を替えた時は loadProject から */
  function list(){ if (!Array.isArray(S.wcat827)) S.wcat827 = []; return S.wcat827; }
  function recAt(cid){ var L = list(), hit = null; L.forEach(function(o){ try { var q = roomAt(o.x, o.y); if (q && q.cid === cid) hit = o; } catch(e){} }); return hit; }
  function set(r, part, item){ if (!r || !r.p) return; var o = recAt(r.cid); if (!o){ o = { x: r.p[0], y: r.p[1] }; list().push(o); } if (item) o[part] = item; else delete o[part]; if (!o.w && !o.c) S.wcat827 = list().filter(function(x){ return x !== o; }); }
  /* 立体：その部屋の壁・天井の材料の名前（"wc:柄:色"）。無ければ null */
  function mat(cid, part){ var o = recAt(cid), it = o && o[part]; return it && it.hex ? "wc:" + (it.tx || "cloth") + ":" + it.hex : null; }
  /* CAD-828：壁・天井の商品（カタログ）。種類 → メーカー → 商品（クロスは → 色）の順に小分け。選ばなくてもよい */
  var WG828 = { p: ["エコカラット", "内装タイル", "羽目板", "腰壁パネル"], w: ["クロス", "羽目板", "腰壁パネル", "内装タイル", "エコカラット"], c: ["クロス", "天井材", "羽目板"], a: ["エコカラット", "内装タイル", "クロス", "羽目板", "腰壁パネル"] }, pick828cb = null;
  function sw828(hex, n, tx){ var im = null; try { im = tx && window.RITTAI && RITTAI.swatchTx ? RITTAI.swatchTx(tx, hex, 96) : null; } catch(e){}
    if (im) return '<img src="' + im + '" alt="" style="flex:0 0 auto;width:' + n + 'px;height:' + n + 'px;border-radius:7px;border:1px solid rgba(0,0,0,.18);object-fit:cover;margin-right:6px">';   /* CAD-839：立体と同じ柄の見本 */
    return hex ? '<span style="flex:0 0 auto;display:inline-block;width:' + n + 'px;height:' + n + 'px;border-radius:5px;border:1px solid rgba(0,0,0,.18);background:' + hex + ';vertical-align:-3px;margin-right:6px"></span>' : ""; }
  function wcRow828(r){
    
    var o = recAt(r.cid) || {}, one = function(part, lb){ var it = o[part];
      return '<div style="display:flex;gap:8px;align-items:center;margin-top:6px"><div style="flex:0 0 40px;font-size:13px;font-weight:700;color:#6B5B45">' + lb + '</div><div style="flex:1;font-size:14px;font-weight:700">' + (it ? sw828(it.hex, 18) + esc(it.maker + " " + it.name) + (it.colName ? "（" + esc(it.colName) + "）" : "") + (it.size ? '<br><small style="font-weight:600;color:#6B5B45">' + esc(it.size) + "</small>" : "") : '<span style="color:#9C8F7C">選んでいません</span>') + '</div><button type="button" data-wc828="' + part + '" style="flex:0 0 auto;min-height:44px;padding:0 14px">' + (it ? "変える" : "選ぶ") + "</button></div>"; };
    return '<div style="margin-top:12px;padding:8px 10px;border:1px solid #D8CBB2;border-radius:6px;background:#FFFAF0"><div style="font-size:13px;font-weight:700;color:#6B5B45">壁・天井の商品（カタログ）</div>' + one("w", "壁") + one("c", "天井") + "</div>";
  }
  /* CAD-832：品の色違いを、色の欄（"DPB1 グレー／DPB2 ダークグレー"）から取り出す。色見本は代表色を色の名前で明るく・暗く */
  function shade832(hx, f){ var c = [1, 3, 5].map(function(i){ return parseInt(hx.slice(i, i + 2), 16); }); c = c.map(function(v){ return Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f); }); return "#" + c.map(function(v){ return ("0" + Math.max(0, Math.min(255, v)).toString(16)).slice(-2); }).join(""); }
  function vars832(t){
    var s = String(t.col || ""); if (!t.hex || !/[／\/、,]/.test(s)) return [];
    return s.split(/[／\/、,]/).map(function(x){ return x.trim(); }).filter(Boolean).slice(0, 12).map(function(nm){
      var f = /ダーク|ブラック|黒|チャコール|ディープ/.test(nm) ? -.38 : /ホワイト|白|アイボリー|ライト|ベージュ|クリーム/.test(nm) ? .42 : /グレー|ミディアム|ナチュラル/.test(nm) ? 0 : 0;
      return { name: nm, hex: f ? shade832(t.hex, f) : t.hex };
    });
  }
  /* CAD-1212：「WD3001〜WD3006」「LL-6001～6003」の様にまとめて書いてある品番は、間の番号でも見つかる様にほどく */
  function hbs1212(hb){ var s = String(hb || ""), out = s; s.replace(/([A-Za-z]+-?)?(\d{2,})\s*[〜～~]\s*([A-Za-z]+-?)?(\d{2,})/g, function(m, p, a, q, b){ var w = a.length, x = +a, y = +(b.length < w ? a.slice(0, w - b.length) + b : b); if (y > x && y - x < 200) for (var i = x; i <= y; i++) out += "," + (p || "") + ("0000000" + i).slice(-w); return m; }); return out; }
  function wcPick828(r, part, st, again, onPick){
    if (onPick !== undefined || !st || (!st.g && !st._in)) pick828cb = onPick || null;   /* CAD-832：アクセントの面など、選んだ物を別の所へ渡す時（CAD-839：種類から始める時も・戻るで消えない） */
    st = st || {}; var mb = $("mbox"), lb = part === "w" ? "壁" : part === "c" ? "天井" : "この面", title = part === "a" ? "この面（アクセント）：" : part === "p" ? "一部分に貼る：" : esc(roomLbl(r)) + "の" + lb + "：";
    var B = function(a, t, sub, hex, tx){ return '<button type="button" ' + a + ' style="display:flex;align-items:center;gap:10px;width:100%;text-align:left;min-height:48px;padding:6px 12px;margin-top:6px;font-size:15px">' + sw828(hex, tx ? 48 : 34, tx) + "<span>" + t + (sub ? '<br><small style="font-weight:600;color:#6B5B45">' + sub + "</small>" : "") + "</span></button>"; };
    var foot = function(){ return (st.g ? B('data-bk828="1"', "◀ 戻る") : "") + '<button type="button" id="wc828X" style="width:100%;margin-top:10px;min-height:44px">閉じる</button>'; };
    var done = function(it){ $("modal").hidden = true; if (pick828cb){ var cb = pick828cb; pick828cb = null; cb(it); return; } if (typeof again === "function") setTimeout(again, 0); pushUndo(); set(r, part, it); save(); toast(it ? lb + "を「" + it.maker + " " + it.name + (it.colName ? "・" + it.colName : "") + "」にしました（立体の" + lb + "がこの色になります）" : lb + "の商品を外しました"); };
    var wire = function(){ $("wc828X").onclick = function(){ $("modal").hidden = true; pick828cb = null; }; var bk = mb.querySelector("[data-bk828]"); if (bk) bk.onclick = function(){ wcPick828(r, part, st.it ? { g: st.g, m: st.m } : st.m ? { g: st.g } : { _in: 1 }, again); };   /* 色の画面から戻る＝商品の一覧 */ };
    if (!st.g){
      mb.innerHTML = "<h3>" + title + "種類</h3>" + WG828[part].map(function(g){ return B('data-g828="' + g + '"', g); }).join("") + B('data-none828="1"', "選ばない（今のまま）") + foot();
      $("modal").hidden = false; wire();
      mb.querySelectorAll("[data-g828]").forEach(function(b){ b.onclick = function(){ wcPick828(r, part, { g: b.dataset.g828 }, again); }; });
      mb.querySelector("[data-none828]").onclick = function(){ done(null); };
      return;
    }
    if (st.it && st.vs){   /* CAD-832：同じ品の色違い（例：DPB1 グレー／DPB2 ダークグレー）。色見本はカタログの代表色を、色の名前で明るく・暗くした目安 */
      mb.innerHTML = "<h3>" + title + "色</h3><p class='hint' style='margin:0 0 6px'>" + esc(st.it.name) + "　色見本は目安です</p>" + st.vs.map(function(v, i){ return B('data-v832="' + i + '"', esc(v.name), "", v.hex, st.it.tx || "cloth"); }).join("") + foot(); wire();
      mb.querySelectorAll("[data-v832]").forEach(function(b){ b.onclick = function(){ var v = st.vs[+b.dataset.v832]; done(Object.assign({}, st.it, { hex: v.hex, colName: v.name })); }; });
      return;
    }
    if (st.it){   /* クロス：色を選ぶ */
      mb.innerHTML = "<h3>" + title + "色</h3>" + PAL.map(function(c, i){ return B('data-c828="' + i + '"', c[0], "", c[1], (st.it && st.it.tx) || "cloth"); }).join("") + foot(); wire();
      mb.querySelectorAll("[data-c828]").forEach(function(b){ b.onclick = function(){ var c = PAL[+b.dataset.c828], it = Object.assign({}, st.it, { hex: c[1], colName: c[0] }); done(it); }; });
      return;
    }
    mb.innerHTML = "<h3>" + title + esc(st.g) + "</h3><p class='hint' id='wc828L'>カタログを読んでいます…</p>" + foot(); $("modal").hidden = false; wire();
    rows(st.g).then(function(R){
      if (!document.getElementById("wc828L")) return;
      if (!R.length){ $("wc828L").textContent = "カタログが読めませんでした（電波を確かめてください）"; return; }
      if (!st.m){
        var M = []; R.forEach(function(t){ if (M.indexOf(t.maker) < 0) M.push(t.maker); });
        if (M.length === 1){ wcPick828(r, part, { g: st.g, m: M[0] }, again); return; }
        $("wc828L").outerHTML = M.map(function(m){ return B('data-m828="' + esc(m) + '"', esc(m), R.filter(function(t){ return t.maker === m && (t.price || t.hex); }).length + "件"); }).join("");
        mb.querySelectorAll("[data-m828]").forEach(function(b){ b.onclick = function(){ wcPick828(r, part, { g: st.g, m: b.dataset.m828 }, again); }; });
        return;
      }
      var A = R.filter(function(t){ return t.maker === st.m && (t.price || t.hex); });   /* 入隅・出隅・見切などの部材（㎡の値段も色も無い行）は、ここでは出さない */
      /* CAD-1212：品が多い見本帳（シンコール500・東リ536 など）は、見本帳を見ながら品番で絞れる */
      $("wc828L").outerHTML = (A.length > 30 ? '<input type="search" id="wc828Q" placeholder="品番・名前で探す（例：' + esc(String(A[0].hb || A[0].name).split(/[・／〜～、,]/)[0].slice(0, 12)) + '）" autocomplete="off" style="width:100%;box-sizing:border-box;min-height:46px;font-size:16px;padding:8px 12px;border:1px solid #AB9479;border-radius:10px;margin:2px 0 4px"><p class="hint" id="wc828N" style="margin:0 0 2px">' + A.length + '品</p>' : "") + A.map(function(t, i){ return B('data-i828="' + i + '"', esc(t.name), [t.price ? "定価 " + fmt(t.price) + "円/㎡" : "", t.size, t.hb, t.col].filter(Boolean).map(esc).join("・"), t.hex, t.tx || "cloth"); }).join("");
      var q1212 = document.getElementById("wc828Q"); if (q1212) q1212.oninput = function(){ var w = String(q1212.value || "").normalize("NFKC").replace(/[\s\-]/g, "").toUpperCase(), n = 0;
        mb.querySelectorAll("[data-i828]").forEach(function(b){ var t = A[+b.dataset.i828], on = !w || (hbs1212(t.hb) + "|" + t.name + "|" + (t.col || "")).normalize("NFKC").replace(/[\s\-]/g, "").toUpperCase().indexOf(w) >= 0; b.style.display = on ? "flex" : "none"; if (on) n++; });
        document.getElementById("wc828N").textContent = n ? n + "品" : "見つかりません。品番の数字だけでも探せます"; };
      mb.querySelectorAll("[data-i828]").forEach(function(b){ b.onclick = function(){ var t = A[+b.dataset.i828], vs = vars832(t);
        if (t.g === "クロス" || !t.hex) wcPick828(r, part, { g: st.g, m: st.m, it: t }, again);
        else if (vs.length > 1) wcPick828(r, part, { g: st.g, m: st.m, it: t, vs: vs }, again);   /* 色が何種類かある品は、色を選ぶ */
        else done(t); }; });
    }).catch(function(){ var L = document.getElementById("wc828L"); if (L) L.textContent = "カタログが読めませんでした（電波を確かめてください）"; });
  }
  window.WCAT828 = { m2: m2p1212, hosei: hosei1212, hoseiMachi: function(){ return Object.keys(ASK1212).some(function(g){ return ASK1212[g] === "yomi"; }); }, vars: vars832, rows: rows, PAL: PAL, recAt: recAt, set: set, mat: mat, TX: TX, row: wcRow828, pick: wcPick828 };
  /* CAD-931：アクセントの「種類から探す」。種類＝柄（木目・石目タイル・柄）と、無地の色の系統。中身はカタログの実際の商品だけ */
  (function(){
    var GR = WG828.a;
    function hsl(hx){ var c = [1, 3, 5].map(function(i){ return parseInt(hx.slice(i, i + 2), 16) / 255; }), mx = Math.max.apply(null, c), mn = Math.min.apply(null, c), l = (mx + mn) / 2, d = mx - mn, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = 0;
      if (d){ h = mx === c[0] ? ((c[1] - c[2]) / d) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4; h = (h * 60 + 360) % 360; } return { h: h, s: s, l: l }; }
    var plain = function(t){ return /^#[0-9a-f]{6}$/i.test(t.hex || "") && !/wood|panel|stone|mosaic|relief|tile|pattern/i.test(t.tx || ""); };
    var C = [
      ["dark", "ダーク系", function(t, q){ return plain(t) && q.l < .35; }],
      ["gray", "グレー系", function(t, q){ return plain(t) && q.l >= .35 && q.l < .82 && q.s < .14; }],
      ["tile", "タイル調", function(t){ return /stone|mosaic|relief|tile/i.test(t.tx || ""); }],
      ["pattern", "柄物", function(t){ return /pattern/i.test(t.tx || ""); }],
      ["wood", "木目調", function(t){ return /wood|panel/i.test(t.tx || ""); }],
      ["white", "白・アイボリー系", function(t, q){ return plain(t) && q.l >= .82; }],
      ["beige", "ベージュ系", function(t, q){ return plain(t) && q.l >= .35 && q.l < .82 && q.s >= .14 && q.h >= 20 && q.h < 65; }],
      ["blue", "空色・青系", function(t, q){ return plain(t) && q.l >= .35 && q.l < .82 && q.s >= .14 && q.h >= 170 && q.h < 260; }],
      ["green", "グリーン系", function(t, q){ return plain(t) && q.l >= .35 && q.l < .82 && q.s >= .14 && q.h >= 65 && q.h < 170; }],
      ["pink", "ピンク系", function(t, q){ return plain(t) && q.l >= .35 && q.l < .82 && q.s >= .14 && (q.h >= 300 || q.h < 20); }]
    ];
    function load(){ return Promise.all(GR.map(function(g){ return rows(g).then(function(R){ return R.map(function(t){ return Object.assign({ g: g }, t); }); }, function(){ return []; }); })).then(function(L){ return [].concat.apply([], L).filter(function(t){ return t.price && /^#[0-9a-f]{6}$/i.test(t.hex || ""); }); }); }   /* 値段と色がある品だけ（部材の行や、色の分からない品は出さない） */
    function cats(A){ return C.map(function(c){ return { id: c[0], name: c[1], items: A.filter(function(t){ return c[2](t, hsl(t.hex)); }) }; }).filter(function(c){ return c.items.length; }); }
    function img(t){ try { return window.RITTAI && RITTAI.swatchTx ? RITTAI.swatchTx(t.tx || "cloth", t.hex, 96) : null; } catch(e){ return null; } }
    function list(c, pick, back, mk){
      var M = []; c.items.forEach(function(t){ if (M.indexOf(t.maker) < 0) M.push(t.maker); });
      if (!mk && M.length > 1 && c.items.length > 12){ var sh = window.sheet744 || null;
        say744(c.name + "：メーカー", M.map(function(m){ return { t: m, sub: c.items.filter(function(t){ return t.maker === m; }).length + "件", fn: function(){ list(c, pick, back, m); } }; }), back); return; }
      var I = c.items.filter(function(t){ return !mk || t.maker === mk; }), B = I.map(function(t){ return { t: t.name, sub: (M.length > 1 && !mk ? t.maker + "・" : "") + t.g + (t.price ? "・定価" + Math.round(t.price).toLocaleString("ja-JP") + "円/" + (t.unit || "㎡") : ""), img: img(t), fn: function(){ var vs = vars832(t); if (vs.length > 1) say744(t.name + "：色", vs.map(function(v){ return { t: v.name, img: img({ tx: t.tx, hex: v.hex }), fn: function(){ pick(Object.assign({}, t, { hex: v.hex, colName: v.name })); } }; }), function(){ list(c, pick, back, mk); }); else pick(t); } }; });
      say744(c.name + (mk ? "：" + mk : ""), B, function(){ if (mk && M.length > 1 && c.items.length > 12) list(c, pick, back); else back(); });
    }
    var say744 = function(title, B, back){ if (window.SHEET931) SHEET931(title, B, back); };
    window.ACCG931 = { load: load, cats: cats, img: img, list: list };
  })();
})();
