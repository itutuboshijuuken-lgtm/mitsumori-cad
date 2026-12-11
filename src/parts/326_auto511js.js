
/* ===== CAD-511（Opus）：押した物で手順が自動で切り替わる（本人の決定「C＋B」の2回目） =====
   部屋を押す→②床（床のパネル）、壁・間仕切りを押す→①間仕切り、ドア・窓を押す→③ドア窓、置いた物・照明を押す→④置く物。
   どの手順の時でも、押した物はさわれる（CAD-443 の「その手順の物だけ」をやめる）。⑤見直しの時は切り替えない。
   物を置く構え・間仕切りを引く道具を持っている時は、今まで通りその作業が先（置く・引く）。チュートリアル中は今まで通り。データ・見積は触らない */
(function(){
  "use strict";
  HB.__auto511 = true;
  var MAP = {p: "part", r: "part", o: "ds", k: "put", lt: "put"};
  var lastKey = "", lastRoom = false;
  function tut(){ try { return document.body.classList.contains("nbtutRun") || !!HB.__nbtut; } catch(e){ return false; } }
  function tick(){
    try {
      if (tut() || !HB.__pageM || !HB.__step399 || !HB.__setStep399){ lastKey = ""; return; }
      var st = HB.__step399();
      var cur = (typeof sel !== "undefined" && sel) ? sel.t + ":" + sel.i : "";
      if (cur && cur !== lastKey){
        var want = MAP[sel.t];
        if (want && st !== "all" && st !== want){ HB.__noArm511 = want; setTimeout(function(){ if (HB.__noArm511 === want) HB.__noArm511 = null; }, 1500); HB.__setStep399(want); }
      }
      lastKey = cur;
      var rb = document.getElementById("roomBar176"), open = !!(rb && !rb.hidden && rb.innerHTML);
      if (open && !lastRoom && st !== "all" && st !== "floor" && !cur) HB.__setStep399("floor");
      lastRoom = open;
    } catch(e){}
  }
  setInterval(tick, 120);
  try { var od = window.drawPlan; if (typeof od === "function" && !od.__a511){ var w = function(){ var r = od.apply(this, arguments); try { tick(); } catch(e){} return r; }; w.__a511 = true; window.drawPlan = w; } } catch(e){}
})();
