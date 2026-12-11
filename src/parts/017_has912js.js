
/* ===== CAD-912（Fable。6番＝立体で歩くとカクつく）：body に付いた CSS の「:has(…)」を、body の印（class）に置き換えた分の世話 =====
   なぜ：CSS に body:has(…) の決まりが1つでもあると、画面のどこか（立体の中・隠れた欄の中でも）の中身や style を書き換えるたびに、
     ブラウザが画面ぜんたいの見た目を計算し直す（試験の機械で1回 約0.1秒。スマホでも毎回数ms〜）。立体で歩く・引っぱる・棒を動かす間は、指が動くたびにこれが起きていた。
   どうした：次の5つの条件を、同じ意味の body の印に置き換えた（決まりの強さ＝詳細度も同じにしてある）。この部品が、印をいつも正しく保つ。
     body:has(#st6:not([hidden]))               → body.hs912st6
     body:has(#stM:not([hidden]))               → body.hs912stM
     body:has(#st6.fsRoom.fsRm:not([hidden]))   → body.hs912rm
     body:has(#st6 .fs419drawer:not([hidden]))  → body.hs912drw
     body:has(.ov439)                           → body.hs912ov
   お願い：これからも CSS に「body:has(…)」「html:has(…)」は書かないこと（#stM:has(…) のように、部分に付ける :has は大丈夫）。 */
(function(){
  "use strict";
  var B = document.body, st6 = document.getElementById("st6"), stM = document.getElementById("stM");
  function set(c, on){ on = !!on; if (B.classList.contains(c) !== on) B.classList.toggle(c, on); }
  function upd(){
    var s6 = !!st6 && !st6.hasAttribute("hidden");
    set("hs912st6", s6);
    set("hs912stM", !!stM && !stM.hasAttribute("hidden"));
    set("hs912rm", s6 && st6.classList.contains("fsRoom") && st6.classList.contains("fsRm"));
    set("hs912drw", !!st6 && !!st6.querySelector(".fs419drawer:not([hidden])"));
    set("hs912ov", !!document.querySelector(".ov439"));
  }
  /* その場で効かせる：#st6・#stM の hidden と class を書いた、その場で印を直す（同じ処理の中ですぐ大きさを測る所があっても、ずれないように） */
  function hook(el){
    if (!el) return;
    try {
      var d = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "hidden");
      if (d && d.set) Object.defineProperty(el, "hidden", { configurable: true, enumerable: true, get: function(){ return d.get.call(this); }, set: function(v){ d.set.call(this, v); upd(); } });
      ["setAttribute", "removeAttribute", "toggleAttribute"].forEach(function(m){ var f = Element.prototype[m]; el[m] = function(n){ var r = f.apply(this, arguments); if (n === "hidden" || n === "class") upd(); return r; }; });
      var c = Object.getOwnPropertyDescriptor(Element.prototype, "className");
      if (c && c.set) Object.defineProperty(el, "className", { configurable: true, enumerable: true, get: function(){ return c.get.call(this); }, set: function(v){ c.set.call(this, v); upd(); } });
      var cl = el.classList; ["add", "remove", "toggle", "replace"].forEach(function(m){ var f = DOMTokenList.prototype[m]; cl[m] = function(){ var r = f.apply(this, arguments); upd(); return r; }; });
    } catch(e){}
  }
  hook(st6); hook(stM);
  /* 念のための見張り（上の口を通らない書き換え・図面の中の引き出し・重ねる画面 .ov439）。書き換えのあと、絵を出す前に必ず走る */
  try {
    var mo = new MutationObserver(upd);
    if (st6) mo.observe(st6, { attributes: true, attributeFilter: ["hidden", "class"], childList: true, subtree: true });
    if (stM) mo.observe(stM, { attributes: true, attributeFilter: ["hidden"] });
    mo.observe(B, { childList: true, subtree: true });
  } catch(e){}
  upd();
  window.HAS912 = { upd: upd };
})();
