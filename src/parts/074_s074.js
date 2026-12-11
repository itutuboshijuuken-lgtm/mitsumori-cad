
/* CAD-97: 利益率の変更は有料版だけ（販売前の必須変更・2026-11-07 本人指示）
   無料版では見積画面の利益率チップ（大工・材料／設備機器・外注）を押しても値は変わらず、
   案内を出す。有料版（gosei-pro-v1 = "1"）とチュートリアル中は今まで通り。
   あわせて、チュートリアル中は「描き足す」ボタンを出さない・開けないようにする。 */
(function(){
  "use strict";
  var KEY = "gosei-pro-v1";
  function isPro(){ try { if (HB.__betaOpen231 && HB.__betaOpen231()) return true; } catch(e){} try { if (HB.__goseiIsPro143) return HB.__goseiIsPro143(); } catch(e){} try { return localStorage.getItem(KEY) === "1"; } catch(e){ return false; } }   /* CAD-143：判定は CAD-22 の1か所に寄せた。CAD-231：試作の開放中は利益率も開ける（このブロック内の判定だけに効く。__goseiIsPro143 自体は変えない） */
  function inTut(){ try { return !!HB.__nbtut; } catch(e){ return false; } }
  function say(m){ try { toast(m); } catch(e){} }

  /* チュートリアル中は描き足すボタンを隠す（見た目）＋開けない（保険） */
  try {
    var st = document.createElement("style");
    st.textContent = "body.nbtutRun #zKaki{display:none!important}";
    document.head.appendChild(st);
  } catch(e){}
  if (typeof window.openKakitasu === "function"){
    var origKaki = window.openKakitasu;
    window.openKakitasu = function(){ if (inTut()) return; return origKaki.apply(this, arguments); };
  }

  /* 利益率チップのロック */
  var lastSay = 0;
  function lock(e){
    if (isPro() || inTut()) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    var now = Date.now();
    if (now - lastSay > 1200){ lastSay = now; say("利益率を変えるのは有料版です"); }
  }
  function paint(){
    var locked = !isPro() && !inTut();
    ["mgCh", "mgEqCh"].forEach(function(id){
      var el = document.getElementById(id);
      if (el) el.style.opacity = locked ? ".55" : "";
    });
  }
  function arm(){
    ["mgCh", "mgEqCh"].forEach(function(id){
      var el = document.getElementById(id);
      if (el && !el.__mgLock97){ el.__mgLock97 = true; el.addEventListener("click", lock, true); }
    });
    paint();
  }
  /* 有料版のご案内シートの文に「利益率を変える事」を足す（シートは開く時に作られる） */
  function patchSheet(){
    var sh = document.getElementById("proSheet");
    if (!sh || sh.__mgPatched97) return;
    /* CAD-125：innerHTML の書き換えは #proGo 等の onclick を消してしまう（合言葉が入れられなくなる）ので、要素を足すだけにする */
    var bs = sh.querySelectorAll("b");
    for (var i = 0; i < bs.length; i++){
      if (bs[i].textContent === "単価を自分の物に変える事"){
        var nb = document.createElement("b"); nb.textContent = "利益率を変える事";
        bs[i].after(document.createTextNode("・"), nb);
        sh.__mgPatched97 = true;
        break;
      }
    }
  }
  function tick(){ arm(); patchSheet(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tick);
  else tick();
  try {
    new MutationObserver(tick).observe(document.documentElement, {childList: true, subtree: true});
  } catch(e){}
  setInterval(paint, 1500);
})();
