
/* ================= CAD-150：入口から全画面の作業場へ =================
   入口（壁を描く／選んで置く／床の仕様）を開いたら、全画面がその作業場になる。
   入口自身の onclick が処理し終わった後（document へのバブル）で開いた状態を
   判定するので、開くクリックでだけ入り、閉じるクリックでは入らない。
   作業場を出るのは「閉じる」だけ（__closeAll が fsExit を含む）。
   チュートリアル中は従来の表示を保つ（自動全画面も元々チュートリアルでは無効）。 */
(function(){
  "use strict";
  document.addEventListener("click", function(e){
    try {
      if (!HB.__pageM) return;
      if (document.body.classList.contains("nbtutRun")) return;
      var t = e.target;
      if (!t || !t.closest) return;
      /* 入口の onclick は #toolTabs を作り直すため、クリックされたボタンは
         バブルの時点では外れている事がある。祖先の判定は composedPath で行う */
      var path = e.composedPath ? e.composedPath() : [];
      var inTabs = path.some(function(n){ return n && (n.id === "toolTabs" || n.id === "grpSub"); })
        || !!(t.closest("#toolTabs") || t.closest("#grpSub"));
      if (!inTabs) return;
      var open = false;
      try { if (typeof toolOpen !== "undefined" && toolOpen) open = true; } catch(e2){}
      if (window.grp136) open = true;
      if (HB.__floorTab) open = true;
      if (open && HB.__fsEnterWork && !HB.__noAutoFs430) HB.__fsEnterWork();   /* CAD-430：道具を持っても画面の大きさを変えない */
    } catch(e){}
  }, false);
  HB.__workFs150 = true;
})();
