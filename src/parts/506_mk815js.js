
/* ---------- CAD-815（翔伍 11/30「利益率とメーカー別の掛け率が分かりにくい。もっと目立つ所に設けてほしい」）----------
   今まで：利益率は［見積書・細かい設定］の奥、掛け率は［そのほか］→［単価表］→［掛率］の奥にあった。
   ・メニューの［見積］のすぐ下に「お金の決まり」の札（今の利益率・掛け率が見える。押すと1画面）
   ・見積の金額の札の中にも同じ行（押すと同じ1画面）
   ・1画面に 利益率（大工・材料／設備機器・外注）と メーカー別の掛け率 を全部出す（たたまない）。中身・保存先は今のまま（S.margin・S.marginEq・KAKE379）
   ・利益率を変えるのは有料版（CAD-97 の決まりのまま） */
(function(){
  "use strict";
  if (window.MK815) return;
  function fm(v){ return (Math.round(v * 10) / 10).toLocaleString("ja-JP"); }
  function mg(){ var a = 0, b = 15; try { a = +S.margin || 0; b = (S.marginEq == null ? 15 : +S.marginEq); } catch(e){} return [a, b]; }
  function kk(){ var all = 65, n = 0; try { all = KAKE379.all; n = Object.keys(KAKE379.by || {}).length; } catch(e){} return [all, n]; }
  function pro(){ try { if (HB.__betaOpen231 && HB.__betaOpen231()) return true; } catch(e){} try { if (HB.__goseiIsPro143) return !!HB.__goseiIsPro143(); } catch(e){} return true; }
  function say(t){ try { toast(t); } catch(e){} }
  var BOX = null, home = null;
  var css = document.createElement("style");
  css.textContent = "#mk815{position:fixed;inset:0;z-index:2147483120;display:none;flex-direction:column;background:#F3EBDD;color:#382E24;font-size:14px;line-height:1.5}"
    + "#mk815 .hd{padding:calc(env(safe-area-inset-top,0px) + 12px) 16px 10px;background:#3D2C1C;color:#F7EEDD;font-size:17px;font-weight:800}"
    + "#mk815 .sc{flex:1 1 auto;overflow:auto;padding:12px 12px 20px}"
    + "#mk815 h4{margin:14px 2px 6px;font-size:15px;font-weight:800;color:#5A4630}"
    + "#mk815 .ex{font-size:12.5px;color:#6B5B45;margin:0 2px 8px}"
    + "#mk815 .mg{display:flex;align-items:center;gap:10px;width:100%;min-height:64px;margin-bottom:8px;padding:10px 14px;border:1.5px solid #B8923F;border-radius:12px;background:#FFFDF7;font:inherit;color:#382E24;text-align:left}"
    + "#mk815 .mg .l{flex:1 1 auto}#mk815 .mg .l b{display:block;font-size:15px}#mk815 .mg .l small{font-size:12px;color:#6B5B45}#mk815 .mg .v{font-size:26px;font-weight:900}#mk815 .mg .c{flex:0 0 auto;white-space:nowrap;font-size:12px;font-weight:800;color:#8A6A3A;border:1px solid #B8923F;border-radius:999px;padding:3px 10px}"
    + "#mk815 #kakeList379{display:block!important}#mk815 #kakeList379 .set{min-height:52px}"
    + "#mk815 .ft{padding:10px 12px calc(env(safe-area-inset-bottom,0px) + 10px);background:#3D2C1C}#mk815 .ft button{width:100%;min-height:52px;border-radius:12px;border:1px solid #B8923F;background:#FFFDF7;font:inherit;font-size:16px;font-weight:800;color:#382E24}"
    + "body.mk815open #pad{z-index:2147483200!important}"
    + ".mk815card{display:flex;flex-direction:column;gap:6px}.mk815card button{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;padding:8px 14px;border:1.5px solid #B8923F;border-radius:12px;background:#FFFDF7;font:inherit;color:#382E24;text-align:left}"
    + ".mk815card .l{flex:1 1 auto;font-size:15px;font-weight:800}.mk815card .v{font-size:14px;font-weight:800;color:#5A4630;text-align:right;line-height:1.3}";
  document.head.appendChild(css);
  function draw(){
    var m = mg(), k = kk(), lk = pro() ? "" : "（変えるのは有料版）";
    BOX.querySelector(".sc").innerHTML =
      '<h4>利益率</h4><p class="ex">原価に乗せる利益の割合です。工事の種類ごとに2つあります' + lk + '</p>'
      + '<button type="button" class="mg" data-m="margin"><span class="l"><b>大工・材料</b><small>大工手間・材木・内装の材料など</small></span><span class="v">' + fm(m[0]) + '%</span><span class="c">変える</span></button>'
      + '<button type="button" class="mg" data-m="marginEq"><span class="l"><b>設備機器・外注</b><small>キッチン・トイレなどの機器、電気・水道などの外注</small></span><span class="v">' + fm(m[1]) + '%</span><span class="c">変える</span></button>'
      + '<h4>メーカー別の掛け率</h4><p class="ex">カタログから選んだ品の材料代＝メーカーの定価 × 掛け率。建材屋から仕入れる率をメーカーごとに入れてください。入れていないメーカーは「全体の掛率」を使います</p>'
      + '<div data-kk="1"></div>'
      + '<h4>単価表</h4><button type="button" class="mg" data-m="price"><span class="l"><b>単価表を開く</b><small>材料・工事の手間の単価を1行ずつ直す</small></span><span class="c">開く</span></button>';
    var slot = BOX.querySelector("[data-kk]"), el = document.getElementById("kakeList379");
    if (el){ if (!home) home = { p: el.parentNode, n: el.nextSibling }; slot.appendChild(el); try { window.__drawKake379(); } catch(e){} }
    else slot.innerHTML = '<p class="ex">掛け率の一覧を出せませんでした</p>';
  }
  function make(){
    BOX = document.createElement("div"); BOX.id = "mk815";
    BOX.innerHTML = '<div class="hd">利益率・掛け率</div><div class="sc"></div><div class="ft"><button type="button" data-x="1">閉じる</button></div>';
    document.body.appendChild(BOX);
    BOX.addEventListener("click", function(e){
      var t = e.target.closest ? e.target.closest("button") : null; if (!t) return;
      if (t.dataset.x){ close(); return; }
      var m = t.getAttribute("data-m"); if (!m) return;
      if (m === "price"){ close(); try { document.getElementById("priceBtn").click(); } catch(x){} return; }
      if (!pro()){ say("利益率を変えるのは有料版です"); return; }
      var cur = mg()[m === "margin" ? 0 : 1];
      openPad({ title: m === "margin" ? "利益率（大工・材料）" : "利益率（設備機器・外注）", unit: "%", value: cur, done: function(v){ if (v != null && v >= 0 && v < 90){ S[m] = v; try { save(); } catch(x){} try { drawEst(); } catch(x){} draw(); } } });
    });
    /* 掛け率を直すと単価表を描き直す（drawPrice）→ 一覧もこの画面の中で描き直される */
  }
  function open(){ if (!BOX) make(); draw(); BOX.style.display = "flex"; document.body.classList.add("mk815open"); }
  function close(){
    if (!BOX) return; BOX.style.display = "none"; document.body.classList.remove("mk815open");
    var el = document.getElementById("kakeList379"); if (el && home && home.p){ try { home.p.insertBefore(el, home.n && home.n.parentNode === home.p ? home.n : null); } catch(x){ home.p.appendChild(el); } }
    try { if (window.EST721 && EST721.isOpen()) EST721.open(); } catch(x){}
  }
  function menuCard(){
    var m = mg(), k = kk();
    return '<div class="mk815card"><button type="button" data-a="money"><span class="l">利益率</span><span class="v">大工・材料 ' + fm(m[0]) + '%<br>設備・外注 ' + fm(m[1]) + '%</span></button>'
      + '<button type="button" data-a="money"><span class="l">メーカー別の掛け率</span><span class="v">全体 ' + fm(k[0]) + '%<br>' + (k[1] ? "メーカー別 " + k[1] + "社" : "メーカー別はまだ無し") + '</span></button></div>';
  }
  function estRow(){
    var m = mg(), k = kk();
    return '<button type="button" data-mk815="1" style="display:flex;align-items:center;gap:8px;width:100%;margin-top:8px;padding:8px 10px;border-radius:8px;border:1px solid rgba(243,199,122,.7);background:rgba(255,250,240,.08);font:inherit;color:#F7EEDD;text-align:left">'
      + '<span style="flex:1 1 auto;font-size:12.5px;font-weight:700;line-height:1.45">利益率 大工・材料 <b>' + fm(m[0]) + '%</b>・設備・外注 <b>' + fm(m[1]) + '%</b><br>掛け率 全体 <b>' + fm(k[0]) + '%</b>' + (k[1] ? "・メーカー別 " + k[1] + "社" : "") + '</span>'
      + '<span style="flex:0 0 auto;font-size:12px;font-weight:800;color:#F3C77A;border:1px solid #F3C77A;border-radius:999px;padding:3px 10px">変える</span></button>';
  }
  document.addEventListener("click", function(e){ var t = e.target.closest ? e.target.closest("[data-mk815]") : null; if (t){ e.preventDefault(); open(); } }, true);
  window.MK815 = { v: 1, open: open, close: close, menuCard: menuCard, estRow: estRow };
})();
