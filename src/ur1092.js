// @block ur1092
/* ===== CAD-1092（翔伍 12/14「下の列の並べ替え」見本「9 下の列の案 小さい版」）=====
   ・図面の下の列：［壁］［床］［窓・ドア］［置く］｜［消しゴム］［つかむ］｜右端に［入室］
     ［壁を描く］は名前だけ［壁］（絵・働きは今のまま）。［窓・ドア］は新しい札＝［置く］の中の「窓・ドアを選ぶ所」を直に開く（中身は同じ）
   ・［戻す］［進める］は下の列から外して、図面の左上に小さく。立体も同じ場所・同じ絵・同じ大きさ（.ur1092 で1つの見た目）
     立体の「上から」の［屋根をのせる］は、戻す・進めるの右へずらす
   ・計算・置く物の中身・壁を押した時のパネル・立体の中身は変えない */
(function(){
  "use strict";
  if (window.UR1092) return;
  function U(x){ return ["#kakuUndo", "#kakuRedo", "#rUndo1039", "#rRedo1039"].map(function(id){ return "body .ur1092>button" + id + x; }).join(","); }
  var CSS = [
    /* 並び（505 の order より強く） */
    "body #kakuRow>*{order:5}",
    "body #kakuRow>#k2Wall{order:1!important}", "body #kakuRow>#fl888Btn{order:2!important}", "body #kakuRow>#win1092{order:3!important}", "body #kakuRow>#k2Door{order:4!important}",
    "body #kakuRow>.sep1092a{order:6!important}", "body #kakuRow>#k2Era{order:7!important}", "body #kakuRow>#k2Grab{order:8!important}",
    "body #kakuRow>.sep1092b{order:9!important}", "body #kakuRow>#in798{order:20!important;margin-left:auto!important}",
    ".sep1092{flex:0 0 1px;width:1px;height:46px;align-self:center;background:#D5D9DF;margin:0 3px}",
    "body #k2Wall::after{content:\"壁\"!important}",
    /* ［窓・ドア］と［床］も、ほかの札と同じ形（絵＋下に名前） */
    "body #win1092,body #fl888Btn{position:relative!important;flex:1 1 52px!important;min-width:38px!important;max-width:60px!important;height:64px!important;min-height:64px!important;margin:0!important;padding:0!important;font-size:0!important;overflow:hidden!important;border-radius:8px!important;border:1px solid #D5D9DF!important;background:#fff!important;box-shadow:none!important;color:#374151!important}",
    "body #win1092::before{content:\"\";position:absolute;inset:4px 4px 19px;background:var(--tool-art) center/contain no-repeat}",
    "body #win1092::after,body #fl888Btn::after{position:absolute;inset:auto 0 1px;text-align:center;color:#374151;font:600 11px/16px system-ui,-apple-system,sans-serif;white-space:nowrap;overflow:hidden}",
    "body #win1092::after{content:\"窓・ドア\";letter-spacing:-.5px}", "body #fl888Btn::after{content:\"床\"}",
    "body #fl888Btn .fl888ic{position:absolute!important;left:50%!important;top:7px!important;width:34px!important;height:34px!important;margin:0 0 0 -17px!important}",
    "body #fl888Btn>:not(.fl888ic){visibility:hidden!important}",
    "body #win1092[aria-pressed=\"true\"]::after,body #fl888Btn[aria-pressed=\"true\"]::after{background:#1F2937;color:#fff}",
    /* 戻す・進める（図面・立体で同じ）。今の札の決まり（#kakuUndo などの id 付き）より強くするため、id まで書く */
    ".ur1092{position:absolute;left:8px;top:8px;z-index:6;display:flex;gap:4px;pointer-events:none}",
    U("") + "{pointer-events:auto;position:relative!important;flex:0 0 44px!important;width:44px!important;min-width:44px!important;max-width:44px!important;height:48px!important;min-height:48px!important;margin:0!important;padding:0!important;font-size:0!important;overflow:hidden!important;border-radius:8px!important;border:1px solid #D5D9DF!important;background:rgba(255,255,255,.96)!important;box-shadow:0 1px 4px rgba(0,0,0,.14)!important;outline:0!important;color:#374151!important;touch-action:manipulation}",
    U(">*") + "{visibility:hidden!important}",
    U("::before") + "{content:\"\"!important;position:absolute!important;inset:3px 5px 15px!important;background:var(--tool-art) center/contain no-repeat!important}",
    U("::after") + "{position:absolute!important;inset:auto 0 1px!important;text-align:center!important;font:600 10px/13px system-ui,-apple-system,sans-serif!important;color:#374151!important;background:transparent!important;white-space:nowrap!important}",
    U(":disabled") + "," + U(".off1039") + "{opacity:.4!important}",
    /* 図面の上の文字は、戻す・進めるの下から出す（重ねない） */
    "#zumenRoot #k2Msg,#zumenRoot #k3Msg{top:62px!important}",
    /* 立体の「上から」の［屋根をのせる］は右へ */
    "#roof973b{left:104px!important;top:13px!important}"
  ].join("\n");
  function css(){ if (document.getElementById("ur1092css")) return; var st = document.createElement("style"); st.id = "ur1092css"; st.textContent = CSS; document.head.appendChild(st); }
  function art(k){ try { var I = window.ICONS325; if (I && I[k]) return 'url("' + I[k] + '")'; } catch(e){} return ""; }
  function zmid(){ var o = document.getElementById("k2Ov") || document.getElementById("obj813Btn"); return o && o.parentNode; }
  function tick(){
    css();
    var row = document.getElementById("kakuRow"); if (!row) return;
    /* ［窓・ドア］ */
    var w = document.getElementById("win1092"), door = document.getElementById("k2Door");
    if (!w && door){
      w = document.createElement("button"); w.type = "button"; w.id = "win1092"; w.className = "btn325i col325"; w.setAttribute("aria-label", "窓・ドア"); w.textContent = "窓・ドア";
      var a = art("mado"); if (a) w.style.setProperty("--tool-art", a);
      w.onclick = function(){
        try { if (!window.KAKU2 || !KAKU2.choose) return; var st = KAKU2.state && KAKU2.state(); if (st && !st.usable){ door.click(); return; } KAKU2.choose(); } catch(e){ try { door.click(); } catch(x){} }
      };
    }
    if (w && w.parentNode !== row) row.insertBefore(w, door || null);
    ["sep1092a", "sep1092b"].forEach(function(c){ if (!row.querySelector("." + c)){ var s = document.createElement("i"); s.className = "sep1092 " + c; s.setAttribute("aria-hidden", "true"); row.appendChild(s); } });
    /* 戻す・進める：下の列から図面の左上へ */
    var mid = zmid(), g = document.getElementById("ur1092z");
    if (g && g.r1092 && g.r1092 !== row) while (g.firstChild) g.removeChild(g.firstChild);   /* 下の列が作り直された＝古い札は捨てる（同じ名前の札が2つにならない） */
    var u = row.querySelector("#kakuUndo"), r = row.querySelector("#kakuRedo");
    if (mid && (u || r || (g && g.firstChild))){
      if (!g){ g = document.createElement("div"); g.id = "ur1092z"; g.className = "ur1092"; }
      if (g.parentNode !== mid) mid.appendChild(g);
      if (u) g.insertBefore(u, g.firstChild);
      if (r) g.appendChild(r);
      g.r1092 = row;
    }
  }
  setInterval(function(){ try { tick(); } catch(e){} }, 400);
  try { tick(); } catch(e){}
  window.UR1092 = { tick: tick };
})();
