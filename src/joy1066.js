// @block joy1066
/* CAD-1066（翔伍 12/10 訓練校で2台で試した時）：向きのスティックから指を離しているのに、倒れっぱなしで回り続ける。
   スティックは「その丸に指を離した知らせ（pointerup）が届いたら戻す」作りだったので、知らせが別の所へ行くと戻らなかった。
   ・どこで指を離しても、その指を持っていたスティックは戻す（窓全体で先に受け取る）
   ・画面に指が1本も無くなったら、全部のスティックを戻す
   ・アプリから離れた（別のアプリ・画面を消した）時も戻す
   スティックの側は window.__joy1066 に { el, id(), end() } を入れておく（立体のスティック2つ・完成図のスティック2つ） */
(function(){
  "use strict";
  if (window.__joy1066on) return; window.__joy1066on = 1;
  function list(){ var a = (window.__joy1066 || []).filter(function(q){ return q && q.el && q.el.isConnected; }); window.__joy1066 = a; return a; }
  function rel(id){ list().forEach(function(q){ var c = null; try { c = q.id(); } catch(e){} if (c != null && (id == null || c === id)){ try { q.end(); } catch(e){} } }); }
  window.addEventListener("pointerup", function(e){ rel(e.pointerId); }, true);
  window.addEventListener("pointercancel", function(e){ rel(e.pointerId); }, true);
  function touchEnd(e){ if (!e.touches || e.touches.length === 0) rel(null); }
  window.addEventListener("touchend", touchEnd, { capture: true, passive: true });
  window.addEventListener("touchcancel", touchEnd, { capture: true, passive: true });
  window.addEventListener("blur", function(){ rel(null); });
  window.addEventListener("pagehide", function(){ rel(null); });
  document.addEventListener("visibilitychange", function(){ if (document.hidden) rel(null); });
})();
